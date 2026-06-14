const fs = require("fs");
const path = require("path");

function emptyDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyFileIntoDir(sourcePath, targetDir, targetName) {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(sourcePath, path.join(targetDir, targetName || path.basename(sourcePath)));
}

module.exports = {
  copyFileIntoDir,
  emptyDir
};
