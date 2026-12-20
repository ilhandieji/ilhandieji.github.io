import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir, access } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { parse, parseFragment } from "parse5";
import { parseOBJ } from "../assets/js/studio/obj.js";
import { clean, listRepos, safeUrl } from "../assets/js/studio/readme.js";
import { merge } from "../assets/js/studio/catalog.js";
const read = (path) => readFile("dist/" + path, "utf8");
const sitemap = await read("sitemap.xml");
const icons = JSON.parse(await read("site.webmanifest")).icons;
const iconLinks = [];
for (const [ext, type] of [["png", "image/png"], ["svg", "image/svg+xml"]]) {
  const src = "/favicon." + ext;
  assert.ok(icons.some((icon) => icon.src === src && icon.type === type));
  const version = createHash("sha256")
    .update(await readFile("dist" + src))
    .digest("hex")
    .slice(0, 8);
  iconLinks.push(`rel="icon" href="${src}?v=${version}"`);
}
function checkIcon(html) {
  const [png, svg] = iconLinks.map((link) => html.indexOf(link));
  assert.ok(png >= 0 && svg > png, "Expected PNG fallback followed by SVG favicon");
}
checkIcon(await read("404.html"));
const profile = JSON.parse(await readFile("content/profile.json"));
const resume = JSON.parse(await readFile("content/resume.json"));
const { repos } = JSON.parse(await read("assets/data/repos.json"));
assert.doesNotMatch(sitemap, /pipboy/);
if (profile.verificationFile) {
  const file = profile.verificationFile;
  assert.equal((await read(file)).trim(), "google-site-verification: " + file);
  assert.ok(!sitemap.includes(file));
}
assert.doesNotMatch(await read("robots.txt"), /Disallow:/);
function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes || []) yield* elements(child);
}
for (const lang of ["en", "fa"]) {
  const root = lang === "en" ? "" : "fa/";
  const pip = await read(root + "pipboy/index.html");
  checkIcon(pip);
  assert.match(pip, /noindex, follow/);
  assert.doesNotMatch(pip, /\{\{\w+\}\}/);
  for (const tab of ["stat", "special", "inv", "data", "map", "radio"])
    assert.ok(pip.includes('data-tab="' + tab + '"'));
  for (const suffix of [
    "",
    "projects/",
    ...(resume[lang].pdf ? ["resume/"] : []),
  ]) {
    const html = await read(root + suffix + "index.html");
    checkIcon(html);
    if (profile.verification)
      assert.ok(
        html.split("</head>")[0].includes(
          `<meta name="google-site-verification" content="${profile.verification}">`,
        ),
      );
    const url = profile.site + "/" + root + suffix;
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('lang="' + lang + '"'));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.equal(
      (html.match(/rel="alternate"/g) || []).length,
      suffix === "resume/" && !(resume.fa.pdf && resume.en.pdf) ? 1 : 3,
    );
    if (!resume[lang].pdf)
      assert.ok(!html.includes('href="/' + root + 'resume/"'));
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
    );
    assert.equal(graph["@graph"][1].name, profile.name.en);
    if (!suffix) {
      for (const token of [
        profile.name[lang],
        profile.phone,
        profile.email,
        'id="skills"',
        'id="work"',
      ])
        assert.ok(html.includes(token), token);
      assert.doesNotMatch(html, /WEAPONS|SPECIAL|Vault Boy/i);
    }
    if (suffix === "projects/")
      for (const repo of repos) {
        assert.ok(html.includes('data-id="' + repo.name.toLowerCase() + '"'));
        if (repo.sha) assert.ok(html.includes('data-ready="true"'));
      }
    for (const el of elements(parse(html))) {
      for (const { name, value } of el.attrs) {
        if (["src", "href"].includes(name) && /^\/(?!\/)/.test(value)) {
          const path = new URL(value, profile.site).pathname;
          await access(
            "dist" + path + (path.endsWith("/") ? "index.html" : ""),
          );
        }
      }
    }
  }
}
const sample = {
  name: "test",
  html_url: "https://github.com/test/test",
  default_branch: "main",
};
const markup = clean(
  parseFragment(
    '<h1>Hi</h1><a href="jav&#97;script:alert(1)">bad</a><script>hidden</script><img src="docs/image.png" onerror="evil"><table><tr><td>test</td></tr></table><pre>code</pre><form>spam</form><iframe srcdoc="oops"></iframe>',
  ),
  sample,
);
assert.doesNotMatch(markup, /script:|evil|<script|spam|oops|hidden|onerror/);
assert.match(
  markup,
  /raw.githubusercontent.com\/test\/test\/main\/docs\/image.png/,
);
assert.match(markup, /table/);
assert.equal(safeUrl("data:text/html,test"), "");
const fake = Array.from({ length: 101 }, (_, i) => ({
  ...sample,
  name: "r" + i,
  owner: { login: "test" },
  private: false,
  fork: i === 2,
}));
let calls = 0;
assert.equal(
  (
    await listRepos("test", async () => ({
      json: () => (calls++ ? fake.slice(100) : fake.slice(0, 100)),
    }))
  ).length,
  100,
);
await assert.rejects(
  listRepos("test", async () => {
    throw Error("HTTP 429");
  }),
);
assert.equal(
  merge(
    [sample],
    { entries: { test: { en: "override" } }, external: [] },
    "en",
  )[0].summary,
  "override",
);
const obj = await read(profile.model.path.slice(1));
assert.ok(Buffer.byteLength(obj) < 300 * 1024);
assert.ok(parseOBJ(obj).every(Number.isFinite));
const simple = parseOBJ(
  "v 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 1\nf -3//1 -2//1 -1//1",
);
assert.equal(simple.length, 24);
assert.equal(simple[6], 0);
assert.throws(() => parseOBJ("invalid"));
const scripts = await readdir("dist/assets/js/studio");
const bytes = gzipSync(
  (await Promise.all(scripts.map((f) => read("assets/js/studio/" + f)))).join(
    "",
  ) + (await read("assets/js/repo-render.mjs")),
).length;
assert.ok(bytes < 80 * 1024);
for (const [file, w, h] of [
  ["og-image.png", 1200, 630],
  ["favicon.png", 512, 512],
]) {
  const png = await readFile("dist/" + file);
  assert.equal(png.readUInt32BE(16), w);
  assert.equal(png.readUInt32BE(20), h);
}
console.log(
  "Passed: pages, SEO, links, README, catalog, mesh, assets.",
  bytes,
  "compressed JS bytes",
);
