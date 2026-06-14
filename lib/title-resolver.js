const fs = require("fs").promises;
const os = require("os");
const path = require("path");

const { normalizeUrl } = require("./url-utils");

let sqlPromise = null;

function getDefaultChromeRoots() {
  const home = os.homedir();
  const candidates = [];

  if (process.platform === "darwin") {
    candidates.push(path.join(home, "Library", "Application Support", "Google", "Chrome"));
  } else if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      candidates.push(path.join(localAppData, "Google", "Chrome", "User Data"));
    }
  } else {
    candidates.push(path.join(home, ".config", "google-chrome"));
  }

  return candidates;
}

function getProfileCandidates() {
  return ["Default", "Profile 1", "Profile 2", "Profile 3", "Profile 4", "Profile 5"];
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch (error) {
    return false;
  }
}

async function findHistoryPath(configuredPath) {
  if (configuredPath) {
    return (await fileExists(configuredPath)) ? configuredPath : null;
  }

  for (const root of getDefaultChromeRoots()) {
    for (const profile of getProfileCandidates()) {
      const candidate = path.join(root, profile, "History");
      if (await fileExists(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

async function loadSqlJs() {
  if (!sqlPromise) {
    const initSqlJs = require("../vendor/sql-wasm.js");
    try {
      const wasmBinaryBase64 = require("../vendor/sql-wasm-inline.js");
      const wasmBinary = Buffer.from(wasmBinaryBase64, "base64");
      sqlPromise = initSqlJs({ wasmBinary });
    } catch (error) {
      sqlPromise = fs
        .readFile(path.join(__dirname, "..", "vendor", "sql-wasm.wasm"))
        .then((wasmBinary) => initSqlJs({ wasmBinary }));
    }
  }
  return sqlPromise;
}

async function lookupHistoryTitle(urlValue, configuredPath) {
  const historyPath = await findHistoryPath(configuredPath);
  if (!historyPath) {
    return null;
  }

  const normalizedUrl = normalizeUrl(urlValue);
  if (!normalizedUrl) {
    return null;
  }

  const tempPath = path.join(os.tmpdir(), `obsidian-browser-history-${Date.now()}-${Math.random().toString(16).slice(2)}.sqlite`);
  let db = null;

  try {
    await fs.copyFile(historyPath, tempPath);
    const SQL = await loadSqlJs();
    const buffer = await fs.readFile(tempPath);
    db = new SQL.Database(buffer);

    const statement = db.prepare("SELECT title FROM urls WHERE url = ? ORDER BY last_visit_time DESC LIMIT 1");
    statement.bind([normalizedUrl]);

    if (!statement.step()) {
      statement.free();
      return null;
    }

    const row = statement.getAsObject();
    statement.free();

    const title = typeof row.title === "string" ? row.title.trim() : "";
    return title || null;
  } catch (error) {
    console.error("[Browser History Link Title] History lookup failed", error);
    return null;
  } finally {
    if (db) {
      db.close();
    }

    try {
      await fs.unlink(tempPath);
    } catch (error) {
      console.error("[Browser History Link Title] Failed to remove temp history copy", error);
    }
  }
}

function extractHtmlTitle(html) {
  if (typeof html !== "string") {
    return null;
  }

  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) {
    return null;
  }

  return match[1].replace(/\s+/g, " ").trim() || null;
}

async function fetchWebTitle(requestUrl, urlValue) {
  try {
    const response = await requestUrl({
      url: urlValue,
      method: "GET",
      throw: false,
      headers: {
        Accept: "text/html,application/xhtml+xml"
      }
    });

    const contentType = String(response.headers["content-type"] || "");
    if (!contentType.includes("text/html")) {
      return null;
    }

    return extractHtmlTitle(response.text);
  } catch (error) {
    console.error("[Browser History Link Title] Web title fetch failed", error);
    return null;
  }
}

async function resolveTitle(options) {
  const historyTitle = await lookupHistoryTitle(options.url, options.chromeHistoryPath);
  if (historyTitle) {
    return {
      title: historyTitle,
      source: "history"
    };
  }

  if (!options.webFallbackEnabled) {
    return null;
  }

  const webTitle = await fetchWebTitle(options.requestUrl, options.url);
  if (!webTitle) {
    return null;
  }

  return {
    title: webTitle,
    source: "web"
  };
}

module.exports = {
  extractHtmlTitle,
  fetchWebTitle,
  findHistoryPath,
  lookupHistoryTitle,
  resolveTitle
};
