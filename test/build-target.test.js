const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const { buildTarget } = require("../scripts/build-target");

test("buildTarget creates a minimal plugin output", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "browser-history-build-"));

  buildTarget({ outDir });

  const entries = fs.readdirSync(outDir).sort();
  assert.deepEqual(entries, ["main.js", "manifest.json", "versions.json"]);
});
