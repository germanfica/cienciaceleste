/**
 * Convenciones de naming:
 * - *Core: pipeline base sin cleanInit / cleanPost.
 * - buildMd*: incluye cleanInit + Core + cleanPost.
 * - buildAll*: buildMd + pasos de rename / index / json / pages.
 * - buildAllDocs: orquestador global que usa los *Core* para evitar cleans intermedios.
 */

const { series } = require("gulp");
const rollos = require("./rollos");
const { cleanInit, cleanPost } = require("./clean");
const mini = require("./divinos-minirollos");
const leyes = require("./divinas-leyes");
const { installTools, installFrontend } = require("./install");

// Pipelines JSON -> HTML
const writeRolloHtml = rollos.writeHtml;
const writeMinirolloHtml = mini.writeHtml;
const writeLeyHtml = leyes.writeHtml;

const { genDocIds } = require("./gen-doc-ids");
const frontend = require("./frontend");
const { deployGhpages } = require("./deploy-ghpages");

// Pipelines para rollos
const buildMdRollosCore = series(rollos.convert, rollos.dedup, rollos.checkSequence);
const buildMdRollos = series(cleanInit, buildMdRollosCore, cleanPost);
const buildAllRollos = series(cleanInit, buildMdRollos, rollos.renameId, rollos.indexReadme, rollos.mdJson, rollos.indexPages, cleanPost);

// Pipelines para divinos mini rollos
const buildMdMiniRollosCore = series(mini.convert, mini.dedup, mini.checkSequence);
const buildMdMiniRollos = series(
  cleanInit,
  buildMdMiniRollosCore,
  cleanPost
);

const buildAllMini = series(
  cleanInit,
  buildMdMiniRollos,
  mini.renameId,
  mini.indexReadme,
  mini.mdJson,
  mini.indexPages,
  cleanPost
);

// Pipelines para divinas leyes
const buildMdLeyesCore = series(leyes.convert, leyes.dedup, leyes.checkSequence);
const buildMdLeyes = series(
  cleanInit,
  buildMdLeyesCore,
  cleanPost
);

const buildAllLeyes = series(
  cleanInit,
  buildMdLeyes,
  leyes.renameId,
  leyes.indexReadme,
  leyes.mdJson,
  leyes.indexPages,
  cleanPost
);

// corre Rollos + Mini + Divinas Leyes
const buildAllDocs = series(
  cleanInit,
  // Rollos
  buildMdRollosCore,
  rollos.renameId,
  rollos.indexReadme,
  rollos.mdJson,
  rollos.indexPages,
  // Mini-rollos
  buildMdMiniRollosCore,
  mini.renameId,
  mini.indexReadme,
  mini.mdJson,
  mini.indexPages,
  // Divinas Leyes
  buildMdLeyesCore,
  leyes.renameId,
  leyes.indexReadme,
  leyes.mdJson,
  leyes.indexPages,
  cleanPost
);

// const frontendStart = series(genDocIds, frontend.frontendStart);
// const frontendWatch = series(genDocIds, frontend.frontendWatch);
// const frontendTest = series(genDocIds, frontend.frontendTest);

// const frontendBuild = series(genDocIds, frontend.frontendBuild);
// const frontendBuildProd = series(genDocIds, frontend.frontendBuildProd);
// const frontendBuildProdGhpages = series(genDocIds, frontend.frontendBuildProdGhpages);
// const frontendDeployGhpages = series(genDocIds, deployGhpages);

const frontendStart = series(frontend.frontendStart);
const frontendWatch = series(frontend.frontendWatch);
const frontendTest = series(frontend.frontendTest);

const frontendBuild = series(frontend.frontendBuild);
const frontendBuildProd = series(frontend.frontendBuildProd);
const frontendBuildProdGhpages = series(frontend.frontendBuildProdGhpages);
const frontendDeployGhpages = series(deployGhpages);
// install frontend + tools
const installAll = series(installFrontend, installTools);

const { syncRollos, syncMini, syncLeyes, syncDocs } = require("./sync-docs");

module.exports = {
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
};
