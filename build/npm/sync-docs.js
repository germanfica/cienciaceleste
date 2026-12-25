// build/npm/sync-docs.js
const { series } = require("gulp");
const { npmRun, nodeOut } = require("./helpers");

const buildTS = npmRun("build");

function makeSync(collection) {
  const args = ["--collection", collection];

  if (process.argv.includes("--dry-run")) args.push("--dry-run");

  return series(buildTS, nodeOut("sync-docs.js", args));
}

module.exports = {
  syncRollos: makeSync("rollos"),
  syncMini: makeSync("mini"),
  syncLeyes: makeSync("leyes"),
  syncDocs: makeSync("docs"),
};
