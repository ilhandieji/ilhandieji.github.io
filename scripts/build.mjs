import { readFile, writeFile, mkdir, cp, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { stamp } from "./stamp-assets.mjs";
import { merge } from "../assets/js/studio/catalog.js";
import { esc, renderRepos, renderDemos } from "../assets/js/repo-render.mjs";
import { page } from "../templates/studio.mjs";
const read = (path) => readFile(path, "utf8");
const json = async (path) => JSON.parse(await read(path + ".json"));
const p = await json("content/profile"),
  resume = await json("content/resume"),
  cfg = await json("content/projects");
const skills = await json("content/skills");
const { repos, generatedAt } = await json("assets/data/repos");
const readmes = {};
for (const r of repos)
  if (r.sha)
    readmes[r.cache || r.sha] = await read(
      "assets/data/readmes/" + (r.cache || r.sha) + ".html",
    );
function pip(template, { lang, all }) {
  const fa = lang === "fa",
    root = fa ? "/fa/" : "/";
  const tasks = [...all].sort(
    (a, b) =>
      Number(b.id === cfg.featured[0]) - Number(a.id === cfg.featured[0]),
  );
  const quests = `<div class="split"><ul class="list" role="listbox" aria-label="${fa ? "مأموریت‌ها" : "QUESTS"}">${tasks.map((r, i) => `<li><button class="item" role="option" aria-controls="q-${i}">${i ? "" : '<span class="q-mark">■</span>'}${esc(r.title)}</button></li>`).join("")}</ul><div class="detail">${tasks.map((r, i) => `<article id="q-${i}"><p class="muted">${fa ? (i ? "مأموریت فرعی" : "مأموریت اصلی") : i ? "Side quest" : "Main quest"}</p><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p><p class="detail__desc ltr">${esc(r.stack)}</p></article>`).join("")}</div></div>`;
  const tech = [...new Set(skills.flatMap((s) => s[2].split(" · ")))];
  const values = {
    TECH: tech.map(esc).join(" · "),
    NAME: p.name[lang],
    ROLE: p.role[lang],
    EXIT: `<a href="${root}">← ${fa ? "سایت اصلی" : "Portfolio"}</a>`,
    QUESTS: quests,
    REPOS: renderRepos(repos, lang),
    DEMOS: renderDemos(repos, lang),
  };
  return template.replace(/{{(\w+)}}/g, (_, k) => values[k]);
}
const urls = [];
const date = new Date().toISOString().slice(0, 10);
let codeDate = date;
try {
  codeDate =
    execFileSync(
      "git",
      [
        "log",
        "-1",
        "--format=%cs",
        "--",
        "content",
        "templates",
        "scripts",
        "assets/js",
        "assets/css",
      ],
      { encoding: "utf8" },
    ).trim() || date;
} catch {}
const updated = [codeDate, ...repos.map((r) => r.pushed_at.slice(0, 10))]
  .sort()
  .at(-1);
const pages = [];
async function emit(file, html) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    html
      .trimEnd()
      .concat("\n")
      .replace(/[ \t]+$/gm, ""),
  );
  pages.push(file);
}
for (const lang of ["en", "fa"]) {
  const root = lang === "en" ? "" : "fa/";
  const config = {
    ...cfg,
    entries: structuredClone(cfg.entries),
    external: resume.external.map((x) => ({ ...x, external: true })),
  };
  for (const [id, value] of Object.entries(resume.projects))
    config.entries[id] = { ...config.entries[id], ...value };
  const all = merge(repos, config, lang),
    featured = cfg.featured
      .map((id) => all.find((r) => r.id === id))
      .filter(Boolean);
  const ctx = {
    p,
    all,
    featured,
    otherResume: resume[lang === "fa" ? "en" : "fa"].pdf,
    config,
    skills: skills.filter((s) => all.some((r) => r.id === s[3])),
    lang,
    resume: resume[lang],
    readmes,
    generatedAt,
  };
  for (const kind of [
    "home",
    "projects",
    ...(ctx.resume.pdf ? ["resume"] : []),
  ]) {
    const path = root + (kind === "home" ? "" : kind + "/");
    urls.push(
      "<url><loc>" +
        p.site +
        "/" +
        path +
        "</loc><lastmod>" +
        updated +
        "</lastmod></url>",
    );
    await emit(path + "index.html", page(ctx, kind));
  }
  await emit(
    root + "pipboy/index.html",
    pip(await read("templates/pipboy/" + lang + ".html"), ctx),
  );
}
await emit(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join("\n") +
    "\n</urlset>\n",
);
await emit(
  "robots.txt",
  "User-agent: *\nAllow: /\n\nSitemap: " + p.site + "/sitemap.xml\n",
);
await emit(
  "site.webmanifest",
  JSON.stringify(
    {
      name: p.name.en,
      short_name: "ID.",
      start_url: "/",
      display: "standalone",
      background_color: "#0B0D10",
      theme_color: "#0B0D10",
      icons: [
        { src: "/favicon.png", sizes: "512x512", type: "image/png" },
        { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
      ],
    },
    null,
    2,
  ),
);
await emit(
  "404.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/favicon.png" type="image/png" sizes="512x512"><link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any"><title>404 — Ilhan Dieji</title><link rel="stylesheet" href="/assets/css/studio.css"><main class="wrap archive"><h1>404</h1><p>Page not found.</p><a href="/">← Ilhan Dieji</a> · <a href="/fa/" lang="fa">صفحه اصلی</a></main></html>',
);
if (p.verificationFile && !/^google[a-f0-9]+\.html$/.test(p.verificationFile))
  throw new Error("Invalid Google verification filename");
await rm("dist", { recursive: true, force: true });
for (const path of [
  ...pages,
  ...(p.verificationFile ? [p.verificationFile] : []),
  "assets",
  "favicon.png",
  "favicon.svg",
  "og-image.png",
  "CREDITS.md",
]) {
  await cp(path, "dist/" + path, {
    recursive: true,
    filter: (f) => f !== "assets/data/readmes",
  });
}
await stamp(pages.filter((f) => f.endsWith(".html")));
console.log("Built", urls.length, "indexed pages and both Pip-Boy locales");
