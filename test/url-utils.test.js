const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildMarkdownLink,
  getSingleUrlCandidate,
  matchesExcludedDomain,
  normalizeUrl
} = require("../lib/url-utils");

test("accepts a single https URL", () => {
  assert.equal(getSingleUrlCandidate("https://example.com"), "https://example.com");
});

test("trims whitespace around a URL", () => {
  assert.equal(getSingleUrlCandidate("\n  https://example.com  \n"), "https://example.com");
});

test("rejects non-URL text", () => {
  assert.equal(getSingleUrlCandidate("see https://example.com"), null);
});

test("rejects multiple URLs", () => {
  assert.equal(getSingleUrlCandidate("https://example.com https://example.org"), null);
});

test("rejects empty input", () => {
  assert.equal(getSingleUrlCandidate(""), null);
});

test("rejects a non-string candidate", () => {
  assert.equal(getSingleUrlCandidate(null), null);
});

test("rejects an unsupported scheme", () => {
  assert.equal(getSingleUrlCandidate("ftp://example.com"), null);
});

test("rejects a malformed url", () => {
  assert.equal(getSingleUrlCandidate("https://exa mple.com"), null);
});

test("normalizes host case and trailing slash", () => {
  assert.equal(normalizeUrl("https://EXAMPLE.com"), "https://example.com/");
});

test("removes default https port", () => {
  assert.equal(normalizeUrl("https://example.com:443/path"), "https://example.com/path");
});

test("drops fragments while keeping query", () => {
  assert.equal(normalizeUrl("https://example.com/page?a=1#section"), "https://example.com/page?a=1");
});

test("returns null when normalizeUrl receives an invalid input", () => {
  assert.equal(normalizeUrl("not a url"), null);
});

test("matches excluded domain and subdomain", () => {
  assert.equal(matchesExcludedDomain("https://internal.example.com/page", ["example.com"]), true);
});

test("does not overmatch a different domain", () => {
  assert.equal(matchesExcludedDomain("https://badexample.com/page", ["example.com"]), false);
});

test("matches localhost regardless of port", () => {
  assert.equal(matchesExcludedDomain("http://localhost:3000/page", ["localhost"]), true);
});

test("matches an exact host and port entry", () => {
  assert.equal(matchesExcludedDomain("http://example.com:8080/page", ["example.com:8080"]), true);
});

test("does not match when an explicit excluded port differs", () => {
  assert.equal(matchesExcludedDomain("http://example.com:3000/page", ["example.com:8080"]), false);
});

test("matches an exact IP address", () => {
  assert.equal(matchesExcludedDomain("http://127.0.0.1:8080/page", ["127.0.0.1"]), true);
});

test("does not match a different IP address", () => {
  assert.equal(matchesExcludedDomain("http://127.0.0.2:8080/page", ["127.0.0.1"]), false);
});

test("returns false for an invalid url during excluded-domain matching", () => {
  assert.equal(matchesExcludedDomain("not a url", ["example.com"]), false);
});

test("builds a markdown link and escapes brackets", () => {
  assert.equal(
    buildMarkdownLink("Example [Doc]", "https://example.com"),
    "[Example \\[Doc\\]](https://example.com)"
  );
});

test("buildMarkdownLink trims and escapes markdown punctuation", () => {
  assert.equal(
    buildMarkdownLink("  Example (Doc)  ", "https://example.com"),
    "[Example \\(Doc\\)](https://example.com)"
  );
});
