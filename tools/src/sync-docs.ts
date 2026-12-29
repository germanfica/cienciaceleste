// tools/src/sync-docs.ts
// Ejemplo: node out/sync-docs.js --collection divinos-rollos --dry-run
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SOURCE = path.join(ROOT, "tools/public/docs");
const TARGET = path.join(ROOT, "frontend/public/docs");
const PAGES = "index/pages";
const DIVINO_ROLLO = "divino-rollo";
const DIVINO_MINIROLLO = "divino-minirollo";
const DIVINA_LEY = "divina-ley";

const LABELS = {
  [DIVINO_ROLLO]: "divinos rollos",
  [DIVINO_MINIROLLO]: "divinos minirollos",
  [DIVINA_LEY]: "divinas leyes",
} as const;

const COLLECTIONS = {
  "divinos-rollos": [DIVINO_ROLLO],
  "divinos-minirollos": [DIVINO_MINIROLLO],
  "divinas-leyes": [DIVINA_LEY],
  docs: [DIVINO_ROLLO, DIVINO_MINIROLLO, DIVINA_LEY],
} as const;

// Conservar los nombres de las carpetas que usan el generador y el frontend.
const DIRECTORIES = {
  [DIVINO_ROLLO]: "rollo",
  [DIVINO_MINIROLLO]: "divino-minirollo",
  [DIVINA_LEY]: "divinas-leyes",
} as const;

// Compatibilidad con las tareas de Gulp y los comandos anteriores.
const ALIASES = new Map([
  ["rollos", "divinos-rollos"],
  ["mini", "divinos-minirollos"],
  ["leyes", "divinas-leyes"],
]);

type Collection = (typeof COLLECTIONS)[keyof typeof COLLECTIONS][number];
type Files = Map<string, string>;
type Plan = { name: Collection; write: Files; remove: string[] };
type IndexRow = { id: string | number; titulo: string };
type DocumentJson = { id: string; bloques: Array<{ t: string; src?: string }> };
type Meta = { totalPages: number; pageSize: number; maxId: number };
type Page = { page: number; totalPages: number; pageSize: number; items: { id: number }[] };

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

// El HTML archivado usa el servidor original. Reemplazar su base únicamente
// si se proporciona --base-url. No modificar imágenes locales ni otras URLs.
const ARCHIVE = "http://www.alfayomega.pe/images/rollos/";

function parseBaseUrl(value?: string): string | undefined {
  if (value === undefined) return undefined;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Valor inválido para --base-url: se requiere una URL HTTP o HTTPS.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Valor inválido para --base-url: se requiere una URL HTTP o HTTPS.");
  }
  if (url.search || url.hash || url.username || url.password || url.href.includes("?") || url.href.includes("#")) {
    throw new Error("La opción --base-url no admite credenciales, parámetros ni fragmentos.");
  }

  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

function useFrontendImages(doc: DocumentJson, baseUrl?: string): void {
  if (!baseUrl) return;

  for (const block of doc.bloques) {
    if (block.t === "img" && block.src?.startsWith(ARCHIVE)) {
      block.src = baseUrl + block.src.slice(ARCHIVE.length);
    }
  }
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function list(dir: string): Promise<string[]> {
  try {
    return await fs.readdir(dir);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}

// El frontend consulta las divinas leyes directamente en las páginas del índice.
async function collect(name: Collection, baseUrl?: string): Promise<Files> {
  const src = path.join(SOURCE, DIRECTORIES[name]);
  const files = new Map<string, string>();
  const load = <T>(file: string) => readJson<T>(path.join(src, file));
  const include = (file: string, value: unknown) => files.set(file, JSON.stringify(value, null, 2));
  const check = (ok: boolean, file: string) => {
    if (!ok) throw new Error(`Datos incompletos o inconsistentes: ${DIRECTORIES[name]}/${file}`);
  };

  const index = await load<IndexRow[]>("docs-index.json");
  check(Array.isArray(index), "docs-index.json");
  const rows = index.filter(row => row.id !== "README");
  const ids = new Set(rows.map(row => String(row.id)));
  check(ids.size > 0 && ids.size === rows.length, "docs-index.json");

  if (name !== DIVINA_LEY) {
    include("docs-index.json", rows);
    for (const id of ids) {
      check(/^[1-9]\d*$/.test(id), "docs-index.json");
      const file = `${id}.json`;
      const doc = await load<DocumentJson>(file);
      check(String(doc.id) === id && Array.isArray(doc.bloques), file);
      if (name === DIVINO_ROLLO) useFrontendImages(doc, baseUrl);
      include(file, doc);
    }
  }

  const metaFile = `${PAGES}/meta.json`;
  const meta = await load<Meta>(metaFile);
  const { totalPages, pageSize, maxId } = meta;
  check([totalPages, pageSize, maxId].every(n => Number.isSafeInteger(n) && n > 0)
    && totalPages === Math.ceil(maxId / pageSize), metaFile);
  include(metaFile, meta);

  // Las divinas leyes usan nombres con ceros iniciales (0001.json).
  const pending = new Set(rows.map(row => Number(row.id)));
  check(pending.size === rows.length && Math.max(...pending) === maxId, metaFile);
  for (let page = 1; page <= totalPages; page++) {
    const file = `${PAGES}/${page}.json`;
    const data = await load<Page>(file);
    check(data.page === page && data.totalPages === totalPages && data.pageSize === pageSize, file);
    for (const { id } of data.items) {
      check(Math.ceil(id / pageSize) === page && pending.delete(id), file);
    }
    include(file, data);
  }
  check(pending.size === 0, "docs-index.json");
  return files;
}

async function plan(name: Collection, baseUrl?: string): Promise<Plan> {
  const dest = path.join(TARGET, DIRECTORIES[name]);
  const files = await collect(name, baseUrl);
  const managed: string[] = [];
  if (name !== DIVINA_LEY) {
    managed.push(...(await list(dest)).filter(f => /^(?:\d+|README)\.json$/.test(f)));
  }
  for (const f of await list(path.join(dest, PAGES))) {
    if (/^\d+\.json$/.test(f)) managed.push(`${PAGES}/${f}`);
  }

  const remove = managed.filter(f => !files.has(f));
  const write = new Map<string, string>();
  for (const [file, content] of files) {
    try {
      if (await fs.readFile(path.join(dest, file), "utf8") === content) continue;
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    write.set(file, content);
  }
  return { name, write, remove };
}

// Preparar una copia completa antes de reemplazar docs. Conservar los archivos
// ajenos al generador y restaurar el directorio anterior si falla el cambio.
async function publish(plans: Plan[]): Promise<void> {
  const parent = path.dirname(TARGET);
  await fs.mkdir(parent, { recursive: true });
  const temp = await fs.mkdtemp(path.join(parent, ".sync-docs-"));
  const next = path.join(temp, "next");
  const backup = path.join(temp, "previous");
  let restore = false;
  try {
    const exists = (await list(parent)).includes("docs");
    if (exists) {
      if (!(await fs.lstat(TARGET)).isDirectory()) throw new Error(`Destino inválido: ${TARGET}`);
      await fs.cp(TARGET, next, { recursive: true, filter: async file => {
        if ((await fs.lstat(file)).isSymbolicLink()) throw new Error(`Enlace simbólico: ${file}`);
        return true;
      } });
    }
    for (const { name, write, remove } of plans) {
      const dir = path.join(next, DIRECTORIES[name]);
      await fs.mkdir(path.join(dir, PAGES), { recursive: true });
      for (const [file, content] of write) await fs.writeFile(path.join(dir, file), content);
      for (const file of remove) await fs.unlink(path.join(dir, file));
    }
    if (exists) {
      await fs.rename(TARGET, backup);
      restore = true;
    }
    await fs.rename(next, TARGET);
    restore = false;
  } finally {
    if (restore) await fs.rename(backup, TARGET);
    await fs.rm(temp, { recursive: true, force: true });
  }
}

export async function syncDocs(collection?: string): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      collection: { type: "string" },
      "base-url": { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
  });
  for (const arg of positionals) {
    if (!collection || arg !== `sync:${collection}`) {
      throw new Error(`Argumento inesperado: ${arg}`);
    }
  }
  if (collection && values.collection !== undefined) {
    throw new Error("La tarea de Gulp ya define la colección.");
  }
  const requested = collection ?? values.collection;
  const key = requested && (ALIASES.get(requested) ?? requested);
  if (!key || !Object.hasOwn(COLLECTIONS, key)) {
    throw new Error("Usá --collection divinos-rollos|divinos-minirollos|divinas-leyes|docs");
  }
  const dryRun = values["dry-run"];
  const baseUrl = parseBaseUrl(values["base-url"]);
  const names = COLLECTIONS[key as keyof typeof COLLECTIONS];

  if (!baseUrl && names.some(name => name === DIVINO_ROLLO)) {
    console.warn("Advertencia: no se proporcionó --base-url. Se conservarán las URLs originales de las imágenes.");
  }

  const plans = await Promise.all(names.map(name => plan(name, baseUrl)));

  for (const { name, write, remove } of plans) {
    const prefix = dryRun ? "[Simulación] " : "";
    console.log(`${prefix}${LABELS[name]}: ${write.size} a escribir, ${remove.length} a eliminar`);
    if (dryRun) {
      for (const file of write.keys()) console.log(`+ ${DIRECTORIES[name]}/${file}`);
    }
    for (const file of remove) console.log(`- ${DIRECTORIES[name]}/${file}`);
  }

  if (dryRun || !plans.some(p => p.write.size || p.remove.length)) return;
  await publish(plans);
  console.log("Sincronización completada en frontend/public/docs");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  syncDocs().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
