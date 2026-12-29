// build/npm/sync-docs.js
const { series } = require("gulp");
const { npmRun, nodeModule } = require("./helpers");

const buildTS = npmRun("build");

function makeSync(collection) {
  return series(buildTS, nodeModule("sync-docs.js", "syncDocs", collection));
}

module.exports = {
  syncRollos: makeSync("rollos"),
  syncMini: makeSync("mini"),
  syncLeyes: makeSync("leyes"),
  syncDocs: makeSync("docs"),
};
