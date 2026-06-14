const fs = require("fs");
const path = require("path");

const { rootDir } = require("./bundle");
const { buildTarget } = require("./build-target");

const manifestPath = path.join(rootDir, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const pluginId = manifest.id;
const version = manifest.version;
const releaseRoot = path.join(rootDir, "dist", "release");
const outDir = path.join(releaseRoot, pluginId);
const zipPath = path.join(releaseRoot, `${pluginId}-${version}.zip`);

buildTarget({ outDir, zipPath });
console.log(`Created release build at ${outDir}`);
console.log(`Created release archive at ${zipPath}`);
