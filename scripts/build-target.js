const fs = require("fs");
const childProcess = require("child_process");
const path = require("path");

const { createBundle, rootDir } = require("./bundle");
const { copyFileIntoDir, emptyDir } = require("./utils");

function buildTarget(options) {
  emptyDir(options.outDir);
  createBundle(path.join(options.outDir, "main.js"));
  copyFileIntoDir(path.join(rootDir, "manifest.json"), options.outDir);
  copyFileIntoDir(path.join(rootDir, "versions.json"), options.outDir);

  if (!options.zipPath) {
    return;
  }

  fs.rmSync(options.zipPath, { force: true });
  childProcess.execFileSync("zip", ["-rq", options.zipPath, path.basename(options.outDir)], {
    cwd: path.dirname(options.outDir),
    stdio: "inherit"
  });
}

module.exports = {
  buildTarget
};
