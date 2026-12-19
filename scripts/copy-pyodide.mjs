import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "pyodide");
const dest = join(root, "public", "pyodide");
const CDN = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

if (!existsSync(src)) {
  console.warn("[copy-pyodide] node_modules/pyodide not found, skipping");
  process.exit(0);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
for (const entry of ["pyodide.mjs", "pyodide.js", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json", "package.json"]) {
  const from = join(src, entry);
  if (existsSync(from)) cpSync(from, join(dest, entry));
}

// Wheel filenames come from the lockfile; fetch the pandas dependency closure so the
// browser sandbox works offline (demo-day reliability) without bundling in git.
const lock = JSON.parse(await (await import("node:fs/promises")).readFile(join(src, "pyodide-lock.json"), "utf8"));
const wanted = new Set();
const visit = (name) => {
  if (wanted.has(name)) return;
  const pkg = lock.packages[name];
  if (!pkg) return;
  wanted.add(name);
  for (const dep of pkg.depends ?? []) visit(dep);
};
visit("pandas");

for (const name of wanted) {
  const file = lock.packages[name].file_name;
  const target = join(dest, file);
  const res = await fetch(CDN + file);
  if (!res.ok) {
    console.warn(`[copy-pyodide] failed to fetch ${file}: ${res.status}`);
    continue;
  }
  writeFileSync(target, Buffer.from(await res.arrayBuffer()));
}
console.log(`[copy-pyodide] runtime + ${wanted.size} wheels ready in public/pyodide`);
