const path = require("path");

const { rootDir } = require("./bundle");
const { buildTarget } = require("./build-target");

const manifest = require(path.join(rootDir, "manifest.json"));
const outDir = path.join(rootDir, "dist", "dev", manifest.id);

buildTarget({ outDir });
console.log(`Created dev plugin build at ${outDir}`);
