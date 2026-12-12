// Run by .github/workflows/refresh-data.yml (and by hand: `node scripts/refresh-data.mjs`).
// Fetches public GitHub data, writes assets/data/repos.json and bakes the repo lists into both HTML
// pages so search engines see them without running JavaScript. No dependencies.
import { readFile, writeFile } from "node:fs/promises";
import { renderDemos, renderRepos } from "../assets/js/repo-render.mjs";

const USER = "ilhandieji";
const PAGES = [{ file: "index.html", lang: "en" }, { file: "fa/index.html", lang: "fa" }];
const headers = { Accept: "application/vnd.github+json", "User-Agent": `${USER}-site` };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

const KEEP = ["name", "description", "language", "stargazers_count", "fork", "archived", "homepage", "html_url", "pushed_at", "topics"];
const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]));

function replaceBlock(html, name, content) {
  const pattern = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(\\s*<!-- ${name}:END -->)`);
  if (!pattern.test(html)) throw new Error(`marker ${name} not found`);
  return html.replace(pattern, `$1\n          ${content}$2`);
}

const user = await api(`/users/${USER}`);
const repos = (await api(`/users/${USER}/repos?per_page=100&sort=pushed`)).map((r) => pick(r, KEEP));
const data = {
  generatedAt: new Date().toISOString(),
  user: pick(user, ["login", "name", "bio", "public_repos", "followers", "created_at", "hireable"]),
  repos,
};
await writeFile("assets/data/repos.json", `${JSON.stringify(data, null, 2)}\n`);

for (const { file, lang } of PAGES) {
  let html = await readFile(file, "utf8");
  html = replaceBlock(html, "REPOS", renderRepos(repos, lang));
  html = replaceBlock(html, "DEMOS", renderDemos(repos, lang));
  await writeFile(file, html);
}
console.log(`Updated ${repos.length} repos`);
