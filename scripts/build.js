const { execFileSync } = require("child_process");
const path = require("path");

const scriptsDir = __dirname;

execFileSync("node", [path.join(scriptsDir, "build-dev.js")], { stdio: "inherit" });
execFileSync("node", [path.join(scriptsDir, "build-release.js")], { stdio: "inherit" });
