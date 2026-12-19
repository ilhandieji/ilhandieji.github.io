import { esc } from "../repo-render.mjs";
const tags = new Set(
  "article div p b strong em i del s sub sup mark kbd blockquote details summary ul ol li table thead tbody tfoot tr td th a img code pre samp span h1 h2 h3 h4 h5 h6 br hr dl dt dd ins".split(
    " ",
  ),
);
const discard = new Set(
  "script style iframe form input button object embed svg math template noscript".split(
    " ",
  ),
);
export function safeUrl(value, base) {
  if (!value) return "";
  try {
    const u = new URL(value, base);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}
// Rebuild the allowlisted tree from inert DOM (browser) or parse5 (build).
export function clean(root, repo) {
  const prefix = repo.name.toLowerCase() + "-";
  const branch = encodeURIComponent(repo.default_branch || "main");
  const folder = (repo.readmePath || "").split("/").slice(0, -1).join("/");
  const base =
    repo.html_url + "/blob/" + branch + "/" + (folder ? folder + "/" : "");
  const raw = base
    .replace("https://github.com/", "https://raw.githubusercontent.com/")
    .replace("/blob/", "/");
  const headings = new Map();
  function plain(node) {
    return node.nodeName === "#text"
      ? (node.value ?? node.nodeValue)
      : Array.from(node.childNodes || [], plain).join("");
  }
  function visit(node) {
    if (node.nodeName === "#text") return esc(node.value ?? node.nodeValue);
    const tag = node.tagName?.toLowerCase();
    if (discard.has(tag)) return "";
    const attr = (name) =>
      node.getAttribute?.(name) ??
      node.attrs?.find((a) => a.name === name)?.value ??
      "";
    if (attr("class").split(" ").includes("anchor")) return "";
    const body = Array.from(node.childNodes || [], visit).join("");
    if (!tags.has(tag)) return body;
    let id = attr("id").replace(/^user-content-/, "");
    if (!id && /^h[1-6]$/.test(tag)) {
      const slug = plain(node)
        .trim()
        .toLowerCase()
        .split(" · ")[0]
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replace(/ +/g, "-");
      const count = headings.get(slug) || 0;
      headings.set(slug, count + 1);
      id = slug + (count ? "-" + count : "");
    }
    let attrs = id ? ' id="' + esc(prefix + id) + '"' : "";
    if (tag === "a") {
      const v = attr("href");
      const url = v.startsWith("#")
        ? "#" + prefix + v.slice(1).replace(/^user-content-/, "")
        : safeUrl(v, base);
      if (!url) return body;
      attrs += ' href="' + esc(url) + '" rel="noopener noreferrer"';
    }
    if (tag === "img") {
      const url = safeUrl(attr("src"), raw);
      if (!url) return "";
      return (
        '<img loading="lazy" referrerpolicy="no-referrer" src="' +
        esc(url) +
        '" alt="' +
        esc(attr("alt")) +
        '">'
      );
    }
    if (tag === "br" || tag === "hr") return "<" + tag + ">";
    const out = tag === "h1" ? "h3" : tag;
    return (
      "<" +
      out +
      attrs +
      ' dir="' +
      (tag === "pre" || tag === "code" ? "ltr" : "auto") +
      '">' +
      body +
      "</" +
      out +
      ">"
    );
  }
  return visit(root);
}
export async function listRepos(login, request) {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await (
      await request(
        "/users/" + login + "/repos?per_page=100&sort=pushed&page=" + page,
      )
    ).json();
    if (!Array.isArray(batch)) throw Error("Invalid repo list");
    for (const r of batch) {
      if (
        r.owner?.login !== login ||
        r.private !== false ||
        !/^[-.\w]+$/.test(r.name)
      )
        throw Error("Invalid public repo");
      if (r.fork) continue;
      const keys = [
        "name",
        "description",
        "language",
        "stargazers_count",
        "fork",
        "archived",
        "homepage",
        "html_url",
        "pushed_at",
        "topics",
        "default_branch",
      ];
      repos.push(Object.fromEntries(keys.map((k) => [k, r[k]])));
    }
    if (batch.length < 100) return repos;
  }
}
