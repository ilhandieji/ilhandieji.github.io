// Shared by the browser (github.js) and the GitHub Action (scripts/refresh-data.mjs):
// turns GitHub repo data into the list/detail markup used on the AID and WORKSHOPS panels.

export const LABELS = {
  en: { language: "Language", stars: "Stars", updated: "Updated", open: "Open repository", demo: "Live demo", none: "No description yet.", repos: "Repositories", demos: "Live demos", empty: "No live demos yet.", archived: "archived" },
  fa: { language: "زبان", stars: "ستاره", updated: "به‌روزرسانی", open: "مشاهده‌ی مخزن", demo: "دموی زنده", none: "هنوز توضیحی ندارد.", repos: "مخزن‌ها", demos: "دموهای زنده", empty: "هنوز دموی زنده‌ای نیست.", archived: "بایگانی" },
};

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ESC[ch]);

/** Only http(s) links are rendered; anything else is dropped. */
const safeUrl = (url) => (/^https?:\/\//i.test(url ?? "") ? url : "");

/** Own (non-fork) repos, most recently pushed first; archived ones are kept but tagged. */
export function pickRepos(repos) {
  return repos
    .filter((r) => !r.fork)
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
}

function date(iso, lang) {
  return new Date(iso).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-GB", { year: "numeric", month: "short", day: "numeric" });
}

function detail(repo, idPrefix, lang) {
  const t = LABELS[lang];
  const home = safeUrl(repo.homepage);
  return `<article id="${idPrefix}-${esc(repo.name)}">
            <h3 class="ltr">${esc(repo.name)}</h3>
            <div class="rows">
              <div class="row"><span>${t.language}</span><span>${esc(repo.language ?? "—")}</span></div>
              <div class="row"><span>${t.stars}</span><span>${Number(repo.stargazers_count) || 0}</span></div>
              <div class="row"><span>${t.updated}</span><span>${esc(date(repo.pushed_at, lang))}</span></div>
              <div class="row"><a href="${esc(safeUrl(repo.html_url))}" rel="noopener">${t.open} ›</a><span></span></div>
              ${home ? `<div class="row"><a href="${esc(home)}" rel="noopener">${t.demo} ›</a><span></span></div>` : ""}
            </div>
            <p class="detail__desc">${repo.description ? esc(repo.description) : `<span class="muted">${t.none}</span>`}</p>
          </article>`;
}

function split(repos, idPrefix, lang, label) {
  const items = repos
    .map((r) => `<li><button class="item" role="option" aria-controls="${idPrefix}-${esc(r.name)}"><span class="ltr">${esc(r.name)}</span>${r.archived ? `<span class="tag">${LABELS[lang].archived}</span>` : r.stargazers_count ? `<span class="tag">★${Number(r.stargazers_count)}</span>` : ""}</button></li>`)
    .join("");
  const details = repos.map((r) => detail(r, idPrefix, lang)).join("");
  return `<div class="split">
          <ul class="list" role="listbox" aria-label="${esc(label)}">${items}</ul>
          <div class="detail">${details}</div>
        </div>`;
}

export function renderRepos(repos, lang) {
  return split(pickRepos(repos), "repo", lang, LABELS[lang].repos);
}

export function renderDemos(repos, lang) {
  const demos = pickRepos(repos).filter((r) => !r.archived && safeUrl(r.homepage));
  if (!demos.length) return `<p class="muted">${LABELS[lang].empty}</p>`;
  return split(demos, "demo", lang, LABELS[lang].demos);
}
