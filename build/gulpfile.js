// build/gulpfile.js (Gulp 5, CommonJS)
const { task } = require("gulp");
const { clean } = require("./npm/rollos");
const { cleanInit, cleanPost } = require("./npm/clean");
const {
    installAll,
    writeRolloHtml,
    writeMinirolloHtml,
    writeLeyHtml,
    buildMdRollos,
    buildAllRollos,
    buildMdMiniRollos,
    buildAllMini,
    buildMdLeyes,
    buildAllLeyes,
    buildAllDocs,
    syncRollos,
    syncMini,
    syncLeyes,
    syncDocs,
    genDocIds,
    frontendStart,
    frontendWatch,
    frontendTest,
    frontendBuild,
    frontendBuildProd,
    frontendBuildProdGhpages,
    frontendDeployGhpages,
} = require("./npm/pipelines");
const { stripAngularScriptsGhpages } = require("./npm/deploy-ghpages");

// Clean tasks
task("clean:init", cleanInit);
task("clean:post", cleanPost);
task("clean", clean);

// Install
task("install:all", installAll);

// Rollos
task("build:md:rollos", buildMdRollos);
task("build:all:rollos", buildAllRollos);

// Mini rollos
task("build:md:mini", buildMdMiniRollos);
task("build:all:mini", buildAllMini);

// Divinas Leyes
task("build:md:leyes", buildMdLeyes);
task("build:all:leyes", buildAllLeyes);

// Rollos + Mini + Divinas Leyes
task("build:all:docs", buildAllDocs);

// Generar doc IDs
task("gen:doc-ids", genDocIds);

// Frontend
task("frontend:start", frontendStart);
task("frontend:build", frontendBuild);
task("frontend:build:prod", frontendBuildProd);
task("frontend:build:prod:ghpages", frontendBuildProdGhpages);
task("frontend:watch", frontendWatch);
task("frontend:test", frontendTest);
task("frontend:strip:angular-scripts", stripAngularScriptsGhpages);
task("frontend:deploy:ghpages", frontendDeployGhpages);

// Write: JSON -> HTML
task("write:rollo", writeRolloHtml);
task("write:minirollo", writeMinirolloHtml);
task("write:ley", writeLeyHtml);

// Sync generated documents
task("sync:rollos", syncRollos);
task("sync:mini", syncMini);
task("sync:leyes", syncLeyes);
task("sync:docs", syncDocs);

// Default: full rollos
task("default", buildAllRollos);

const { mediaIndex, mediaImport } = require("./npm/media");
task("media:index", mediaIndex);
task("media:import", mediaImport);
