import { esc } from "../repo-render.mjs";
import { safeUrl } from "./readme.js";
export function merge(repos, config, lang) {
  const all = [...repos, ...config.external].map((repo) => {
    const id = repo.name.toLowerCase(),
      meta = config.entries[id] || {};
    return {
      ...repo,
      id,
      title: meta.title || repo.name,
      stack: meta.stack || repo.language || "—",
      image: meta.image,
      summary:
        meta[lang] ||
        (lang === "en" && repo.overview) ||
        repo.description ||
        "",
      url: safeUrl(repo.html_url),
      live: safeUrl(repo.demo),
    };
  });
  return all.sort(
    (a, b) =>
      Number(a.archived || false) - Number(b.archived || false) ||
      Date.parse(b.pushed_at) - Date.parse(a.pushed_at),
  );
}
export function preview(p) {
  const content = p.image
    ? '<img loading="lazy" src="' +
      esc(p.image) +
      '" alt="' +
      esc(p.title) +
      '" width="1440" height="900">'
    : '<div class="poster" dir="ltr"><strong>' +
      esc(p.title) +
      "</strong><small>" +
      esc(p.stack) +
      "</small></div>";
  return (
    '<div class="preview" style="view-transition-name:work-' +
    p.id.replace(/\W/g, "-") +
    '">' +
    content +
    "</div>"
  );
}
export function row(p, i, lang, html = "") {
  const fa = lang === "fa",
    t = (en, faText) => (fa ? faText : en);
  const date = p.pushed_at
    ? new Date(p.pushed_at).toLocaleDateString(fa ? "fa-IR" : "en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      })
    : "";
  return `<details name="projects" data-id="${esc(p.id)}" data-pushed="${esc(p.pushed_at)}" data-language="${esc(p.language || "")}" data-archived="${!!p.archived}">
 <summary><small>${String(i + 1).padStart(2, "0")}</small><b dir="ltr">${esc(p.title)}</b><span dir="ltr">${esc(p.language)}</span><i aria-hidden="true"></i></summary>
 <div class="inside">${preview(p)}
 <p dir="auto">${esc(p.summary)}</p>
 <div class="links">${p.url ? `<a href="${esc(p.url)}">${p.external ? t("Project", "پروژه") : "GitHub"} ↗</a>` : ""}
 ${p.live ? `<a href="${esc(p.live)}">${t("Live demo", "دموی زنده")} ↗</a>` : ""}
 <small>${date ? t("Updated ", "آخرین تغییر ") + date : ""}</small></div>
 ${p.external ? "" : `<h2 dir="ltr">README</h2><div class="readme" dir="ltr" data-ready="${!!html}">${html || t("README unavailable. Open the repository on GitHub.", "فایل راهنما در دسترس نیست. مخزن را در گیت‌هاب ببینید.")}</div>`}
 </div></details>`;
}
