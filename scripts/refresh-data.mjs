import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { parseFragment } from "parse5";
import { clean, listRepos } from "../assets/js/studio/readme.js";
const { login } = JSON.parse(await readFile("content/profile.json"));
const approved = JSON.parse(await readFile("content/projects.json")).entries;
const file = "assets/data/repos.json",
  old = JSON.parse(await readFile(file));
const dir = "assets/data/readmes";
await mkdir(dir, { recursive: true });
async function request(path, html = false) {
  const headers = {
    Accept: html
      ? "application/vnd.github.html+json"
      : "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN)
    headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const r = await fetch("https://api.github.com" + path, {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok)
    throw Object.assign(Error(path + " " + r.status), { status: r.status });
  return r;
}
// Only a short, explicit Overview is eligible for an automatic summary.
function overview(html) {
  const plain = (node) =>
    node.nodeName === "#text"
      ? node.value
      : node.childNodes?.map(plain).join("") || "";
  const section = html.match(
    /<h[2-4][^>]*>Overview<\/h[2-4]>\s*(?:<\/div>)?\s*<p[^>]*>([\s\S]*?)<\/p>/i,
  );
  if (!section) return;
  const value = plain(parseFragment(section[1])).trim();
  if (value.length >= 10 && value.length <= 240) return value;
}
async function refresh() {
  const profile = await (await request("/users/" + login)).json();
  const user = Object.fromEntries(
    [
      "login",
      "name",
      "bio",
      "public_repos",
      "followers",
      "created_at",
      "hireable",
    ].map((k) => [k, profile[k]]),
  );
  const repos = await listRepos(login, request);
  if (user.login !== login || (!repos.length && user.public_repos))
    throw Error("Incomplete snapshot");
  for (const r of repos) {
    const prev = old.repos.find((x) => x.name === r.name);
    const api = "/repos/" + login + "/" + r.name + "/readme";
    try {
      const meta = await (await request(api)).json();
      if (!/^[a-f0-9]{40}$/.test(meta.sha)) throw Error("Invalid SHA");
      r.readmePath = meta.path;
      const path = dir + "/" + r.name + "-" + meta.sha + ".html";
      if (
        meta.sha !== prev?.sha ||
        prev?.default_branch !== r.default_branch ||
        !(await readFile(path).catch(() => null))
      ) {
        const html = await (await request(api, true)).text();
        if (!html.trim().startsWith("<"))
          throw Error("Unexpected README format");
        const safe = clean(parseFragment(html), r);
        if (!safe.trim()) throw Error("Empty README");
        await writeFile(path + ".tmp", safe);
        await rename(path + ".tmp", path);
      }
      r.sha = meta.sha;
      r.cache = r.name + "-" + meta.sha;
      const safe = await readFile(path, "utf8");
      r.overview = overview(safe);
    } catch (e) {
      if (e.status !== 404) {
        console.warn("README fallback", r.name, e.message);
        for (const k of ["sha", "cache", "readmePath", "overview"])
          r[k] = prev?.[k];
      }
    }
    if (
      r.homepage?.startsWith("https://") &&
      r.homepage === approved[r.name.toLowerCase()]?.demo
    ) {
      r.demo = await fetch(r.homepage, {
        method: "HEAD",
        signal: AbortSignal.timeout(7000),
      })
        .then((res) => (res.ok ? r.homepage : null))
        .catch(() => prev?.demo);
    }
  }
  const data = { generatedAt: new Date().toISOString(), user, repos };
  await writeFile(file + ".tmp", JSON.stringify(data, null, 2) + "\n");
  await rename(file + ".tmp", file);
  console.log("Fetched", repos.length, "repositories");
}
refresh().catch((e) => {
  console.warn("Keeping last snapshot", e);
  process.exitCode = 1;
});
