const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs").promises;
const os = require("os");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const {
  extractHtmlTitle,
  fetchWebTitle,
  findHistoryPath,
  lookupHistoryTitle,
  resolveTitle
} = require("../lib/title-resolver");

test("extracts title text from html", () => {
  assert.equal(extractHtmlTitle("<html><head><title> Example Domain </title></head></html>"), "Example Domain");
});

test("returns null when html has no title", () => {
  assert.equal(extractHtmlTitle("<html><head></head></html>"), null);
});

test("findHistoryPath prefers an explicit path", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "history-path-"));
  const historyPath = path.join(dir, "History");
  await fs.writeFile(historyPath, "");

  assert.equal(await findHistoryPath(historyPath), historyPath);
});

test("can create a Chrome-like history database shape for lookup tests", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "history-db-"));
  const historyPath = path.join(dir, "History");
  const db = new DatabaseSync(historyPath);

  db.exec("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, last_visit_time INTEGER)");
  db.exec("INSERT INTO urls (url, title, last_visit_time) VALUES ('https://example.com/', 'Example Domain', 10)");
  const row = db.prepare("SELECT title FROM urls WHERE url = ?").get("https://example.com/");
  db.close();

  assert.equal(row.title, "Example Domain");
});

test("lookupHistoryTitle reads a normalized url from a copied history database", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "history-lookup-"));
  const historyPath = path.join(dir, "History");
  const db = new DatabaseSync(historyPath);

  db.exec("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, last_visit_time INTEGER)");
  db.exec("INSERT INTO urls (url, title, last_visit_time) VALUES ('https://example.com/', 'Example Domain', 10)");
  db.close();

  const title = await lookupHistoryTitle("https://EXAMPLE.com#fragment", historyPath);
  assert.equal(title, "Example Domain");
});

test("lookupHistoryTitle returns null for empty history title", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "history-empty-title-"));
  const historyPath = path.join(dir, "History");
  const db = new DatabaseSync(historyPath);

  db.exec("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, last_visit_time INTEGER)");
  db.exec("INSERT INTO urls (url, title, last_visit_time) VALUES ('https://example.com/', '   ', 10)");
  db.close();

  const title = await lookupHistoryTitle("https://example.com", historyPath);
  assert.equal(title, null);
});

test("lookupHistoryTitle returns null when configured history path is missing", async () => {
  const title = await lookupHistoryTitle("https://example.com", "/tmp/does-not-exist-history-db");
  assert.equal(title, null);
});

test("fetchWebTitle extracts title from an html response", async () => {
  const title = await fetchWebTitle(async () => ({
    headers: {
      "content-type": "text/html; charset=utf-8"
    },
    text: "<html><head><title>Web Title</title></head></html>"
  }), "https://example.com");

  assert.equal(title, "Web Title");
});

test("fetchWebTitle returns null for a non-html response", async () => {
  const title = await fetchWebTitle(async () => ({
    headers: {
      "content-type": "application/json"
    },
    text: "{\"ok\":true}"
  }), "https://example.com");

  assert.equal(title, null);
});

test("fetchWebTitle returns null when the request fails", async () => {
  const title = await fetchWebTitle(async () => {
    throw new Error("network error");
  }, "https://example.com");

  assert.equal(title, null);
});

test("resolveTitle prefers the history title and skips web fallback", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "resolve-history-"));
  const historyPath = path.join(dir, "History");
  const db = new DatabaseSync(historyPath);

  db.exec("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, last_visit_time INTEGER)");
  db.exec("INSERT INTO urls (url, title, last_visit_time) VALUES ('https://example.com/', 'History Title', 10)");
  db.close();

  let requestCalled = false;
  const result = await resolveTitle({
    url: "https://example.com",
    chromeHistoryPath: historyPath,
    requestUrl: async () => {
      requestCalled = true;
      return {
        headers: { "content-type": "text/html" },
        text: "<title>Web Title</title>"
      };
    },
    webFallbackEnabled: true
  });

  assert.deepEqual(result, { title: "History Title", source: "history" });
  assert.equal(requestCalled, false);
});

test("resolveTitle returns null when history misses and web fallback is disabled", async () => {
  const result = await resolveTitle({
    url: "https://example.com",
    chromeHistoryPath: "/tmp/does-not-exist-history-db",
    requestUrl: async () => {
      throw new Error("should not be called");
    },
    webFallbackEnabled: false
  });

  assert.equal(result, null);
});

test("resolveTitle falls back to the web when history misses", async () => {
  const result = await resolveTitle({
    url: "https://example.com",
    chromeHistoryPath: "/tmp/does-not-exist-history-db",
    requestUrl: async () => ({
      headers: { "content-type": "text/html" },
      text: "<title>Web Title</title>"
    }),
    webFallbackEnabled: true
  });

  assert.deepEqual(result, { title: "Web Title", source: "web" });
});

test("resolveTitle returns null when both history and web lookup miss", async () => {
  const result = await resolveTitle({
    url: "https://example.com",
    chromeHistoryPath: "/tmp/does-not-exist-history-db",
    requestUrl: async () => ({
      headers: { "content-type": "application/json" },
      text: "{}"
    }),
    webFallbackEnabled: true
  });

  assert.equal(result, null);
});
