import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const manifest = JSON.parse(readFileSync(join(dist, ".vite", "manifest.json"), "utf8"));
const routes = {
  "#/ui": "src/pages/Gallery.tsx",
  "#/chakra": "src/pages/ChakraDemo.tsx",
  "#/mui": "src/pages/MuiDemo.tsx",
};
const entry = Object.keys(manifest).find((key) => manifest[key].isEntry && key === "index.html");
if (!entry) throw new Error("Vite manifest has no index.html entry. Run the lab build first.");

function staticPayload(entries) {
  const visited = new Set();
  const files = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Unknown manifest key: ${key}`);
    visited.add(key);
    for (const file of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) files.add(file);
    for (const dependency of chunk.imports ?? []) visit(dependency);
  }
  entries.forEach(visit);
  return files;
}

function listBuildFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    const path = join(directory, item.name);
    return item.isDirectory() ? listBuildFiles(path) : [relative(dist, path).replaceAll("\\", "/")];
  });
}

const rawPayloads = Object.fromEntries(Object.entries(routes).map(([route, key]) => {
  if (!manifest[key]?.isDynamicEntry) throw new Error(`Expected an independent lazy entry for ${route}: ${key}`);
  const files = staticPayload([entry, key]);
  files.add("index.html");
  return [route, files];
}));

const buildFiles = new Set(listBuildFiles(dist));
const byteSizes = new Map([...buildFiles].map((file) => {
  const buffer = readFileSync(resolve(dist, file));
  return [file, { raw: buffer.length, gzip: gzipSync(buffer).length }];
}));
const owners = new Map();
for (const files of Object.values(rawPayloads)) {
  for (const file of files) owners.set(file, (owners.get(file) ?? 0) + 1);
}

const kind = (file) => ({ ".js": "js", ".mjs": "js", ".css": "css", ".html": "html" })[extname(file)] ?? "other";
function measure(files) {
  let raw = 0;
  let gzip = 0;
  for (const file of files) {
    const bytes = byteSizes.get(file);
    if (!bytes) throw new Error(`Manifest references a missing build file: ${file}`);
    raw += bytes.raw;
    gzip += bytes.gzip;
  }
  return { files: files.length, raw, gzip };
}

const sizes = Object.fromEntries(Object.entries(rawPayloads).map(([route, payload]) => {
  const files = [...payload].sort();
  const assets = files.filter((file) => kind(file) === "other");
  const core = files.filter((file) => kind(file) !== "other");
  const exclusive = core.filter((file) => owners.get(file) === 1);
  const shared = core.filter((file) => owners.get(file) > 1);
  return [route, {
    cold: measure(core),
    js: measure(core.filter((file) => kind(file) === "js")),
    css: measure(core.filter((file) => kind(file) === "css")),
    html: measure(core.filter((file) => kind(file) === "html")),
    assets: measure(assets),
    exclusive: measure(exclusive),
    shared: measure(shared),
    exclusiveFiles: exclusive,
    sharedFiles: shared,
    assetFiles: assets,
  }];
}));
const total = measure([...buildFiles]);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ routes: sizes, total }, null, 2));
} else {
  console.log("Bytes, raw / gzip per file. Cold payload includes JS, CSS and index.html.");
  for (const [route, data] of Object.entries(sizes)) {
    console.log(`\n${route}`);
    for (const [label, key] of [
      ["Cold payload", "cold"], ["JS", "js"], ["CSS", "css"], ["HTML", "html"],
      ["Exclusive", "exclusive"], ["Shared", "shared"], ["Referenced assets (separate)", "assets"],
    ]) {
      const result = data[key];
      console.log(`  ${label}: ${result.raw} / ${result.gzip} bytes (${result.files} files)`);
    }
    console.log(`  Exclusive files: ${data.exclusiveFiles.join(", ") || "none"}`);
    console.log(`  Shared files: ${data.sharedFiles.join(", ")}`);
  }
  console.log(`\nComplete build including manifest: ${total.raw} / ${total.gzip} bytes (${total.files} files)`);
}
