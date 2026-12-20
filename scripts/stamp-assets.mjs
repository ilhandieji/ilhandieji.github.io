// Cache-busting for GitHub Pages (browsers may keep files ~10 min after a deploy).
// Versions the favicon and /assets/ links in HTML and writes an import map so
// ES modules imported from other modules get versioned too. A file's version only changes when
// its content changes. Called on the deploy artifact by build.mjs.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const JS_DIR = "assets/js";
const HASH_LENGTH = 8;
const LINK =
  /((?:href|src|srcset)=")(\/assets\/[^"?\s]+|\/favicon\.(?:png|svg))(?:\?v=[a-f0-9]+)?(")/g;
const IMPORTMAP = /<!-- IMPORTMAP:START -->[\s\S]*?<!-- IMPORTMAP:END -->/;

const hashes = new Map();
async function version(path) {
  if (!hashes.has(path)) {
    const data = await readFile(`.${path}`);
    hashes.set(
      path,
      createHash("sha256").update(data).digest("hex").slice(0, HASH_LENGTH),
    );
  }
  return hashes.get(path);
}

async function listModules(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) => {
      const path = join(dir, e.name);
      if (e.isDirectory()) return listModules(path);
      return /\.m?js$/.test(e.name) ? [`/${path}`] : [];
    }),
  );
  return nested.flat();
}

async function importMap(pip) {
  const imports = {};
  for (const path of (await listModules(JS_DIR)).sort()) {
    if (path.includes("/studio/") === pip && !path.endsWith("/repo-render.mjs"))
      continue;
    imports[path] = `${path}?v=${await version(path)}`;
  }
  const json = JSON.stringify({ imports }, null, 2).replace(/\n/g, "\n  ");
  return `<!-- IMPORTMAP:START -->\n  <script type="importmap">\n  ${json}\n  </script>\n  <!-- IMPORTMAP:END -->`;
}

async function stampPage(file, map) {
  let html = await readFile(file, "utf8");
  const links = [...html.matchAll(LINK)];
  for (const [, , path] of links) await version(path);
  html = html.replace(
    LINK,
    (_, pre, path, post) => `${pre}${path}?v=${hashes.get(path)}${post}`,
  );
  if (IMPORTMAP.test(html)) html = html.replace(IMPORTMAP, map);
  else if (html.includes('<script type="module"'))
    html = html.replace(
      /<script type="module"|<\/head>/,
      (match) => map + "\n" + match,
    );
  await writeFile(file, html);
  return links.length;
}

export async function stamp(pages) {
  const main = await importMap(false),
    pip = await importMap(true);
  for (const file of pages)
    await stampPage("dist/" + file, file.includes("pipboy/") ? pip : main);
}
