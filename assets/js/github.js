// Live GitHub data: profile numbers, repo lists, languages, activity heatmap and the "online" signal.
// Unauthenticated API = 60 requests/hour per visitor, so responses are cached for an hour.
import { LABELS, renderDemos, renderRepos } from "./repo-render.mjs";
import { formatNumber, lang, t, timeAgo } from "./i18n.js";

const USER = "ilhandieji";
const API = "https://api.github.com";
const CACHE_MS = 60 * 60 * 1000;
const ONLINE_MS = 15 * 60 * 1000;
const AWAY_MS = 24 * 60 * 60 * 1000;
const HEATMAP_DAYS = 91;

function readCache(key) {
  try {
    const hit = JSON.parse(localStorage.getItem(key) ?? "null");
    return hit && Date.now() - hit.at < CACHE_MS ? hit.data : null;
  } catch {
    return null;
  }
}
function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* private mode */
  }
}

async function getJson(path) {
  const key = `gh:${path}`;
  const cached = readCache(key);
  if (cached) return cached;
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = await res.json();
  writeCache(key, data);
  return data;
}

async function loadSnapshot() {
  const res = await fetch("/assets/data/repos.json");
  return res.json();
}

const setAll = (selector, text) =>
  document.querySelectorAll(selector).forEach((el) => (el.textContent = text));

function renderNumbers(user, repos) {
  const own = repos.filter((r) => !r.fork);
  const stars = own.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  setAll('[data-stat="repos"]', formatNumber(user.public_repos ?? own.length));
  setAll('[data-stat="stars"]', formatNumber(stars));
  setAll('[data-stat="followers"]', formatNumber(user.followers ?? 0));
  setAll(
    '[data-stat="since"]',
    new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {
      year: "numeric",
    }).format(new Date(user.created_at)),
  );
  const last = own
    .map((r) => r.pushed_at)
    .sort()
    .at(-1);
  if (last) setAll('[data-stat="lastpush"]', timeAgo(last));
}

function renderLists(repos, onRender) {
  const aid = document.querySelector("[data-repos]");
  const demos = document.querySelector("[data-demos]");
  if (aid) replaceSplit(aid, renderRepos(repos, lang));
  if (demos) replaceSplit(demos, renderDemos(repos, lang));
  onRender?.();
}

/** Keeps the visually-hidden heading, swaps the rest (content comes from repo-render, which escapes it). */
function replaceSplit(section, markup) {
  section.querySelectorAll(":scope > :not(h2)").forEach((n) => n.remove());
  section.insertAdjacentHTML("beforeend", markup);
}

async function renderLanguages(repos) {
  const box = document.querySelector("[data-langs]");
  if (!box) return;
  const totals = {};
  const own = repos.filter((r) => !r.fork).slice(0, 10);
  const results = await Promise.allSettled(
    own.map((r) => getJson(`/repos/${USER}/${r.name}/languages`)),
  );
  for (const r of results)
    if (r.status === "fulfilled")
      for (const [k, v] of Object.entries(r.value))
        totals[k] = (totals[k] || 0) + v;
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  if (!sum) {
    for (const r of own)
      if (r.language) totals[r.language] = (totals[r.language] || 0) + 1;
  }
  const all = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const rows = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  box.replaceChildren(
    ...rows.map(([name, bytes]) => {
      const pct = Math.round((bytes / all) * 100);
      const row = document.createElement("div");
      row.className = "lang";
      const label = document.createElement("span");
      label.className = "ltr";
      label.textContent = name;
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.style.setProperty("--v", `${pct}%`);
      bar.append(document.createElement("i"));
      const value = document.createElement("span");
      value.textContent = `${formatNumber(pct)}%`;
      row.append(label, bar, value);
      return row;
    }),
  );
}

function renderHeatmap(events) {
  const box = document.querySelector("[data-heatmap]");
  if (!box) return;
  const counts = new Map();
  for (const ev of events) {
    const day = ev.created_at.slice(0, 10);
    const n = ev.type === "PushEvent" ? ev.payload?.size || 1 : 1;
    counts.set(day, (counts.get(day) || 0) + n);
  }
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (HEATMAP_DAYS - 1) - start.getUTCDay());
  const cells = [];
  for (
    let d = new Date(start);
    d <= new Date();
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const key = d.toISOString().slice(0, 10);
    const n = counts.get(key) || 0;
    const cell = document.createElement("i");
    cell.dataset.l = n === 0 ? "0" : n < 3 ? "1" : n < 8 ? "2" : "3";
    cell.title = `${key}: ${n}`;
    cells.push(cell);
  }
  box.replaceChildren(...cells);
}

function renderSignal(events) {
  const last = events[0]?.created_at;
  const age = last ? Date.now() - new Date(last).getTime() : Infinity;
  const state = age < ONLINE_MS ? "online" : age < AWAY_MS ? "away" : "offline";
  setAll("[data-online-label]", t[state]);
  document
    .querySelectorAll("[data-online-dot]")
    .forEach((dot) => dot.classList.toggle("is-on", state === "online"));
  setAll(
    "[data-online-text]",
    last ? t.activeAgo(timeAgo(last)) : t.noActivity,
  );
}

/** Loads everything; `onRender` re-binds list behaviour after the repo lists are replaced. */
export async function initGithub({ onRender } = {}) {
  let user, repos;
  try {
    [user, repos] = await Promise.all([
      getJson(`/users/${USER}`),
      getJson(`/users/${USER}/repos?per_page=100&sort=pushed`),
    ]);
  } catch {
    const snap = await loadSnapshot().catch(() => null);
    if (!snap) return;
    ({ user, repos } = snap);
    setAll("[data-online-text]", t.apiError);
  }
  renderNumbers(user, repos);
  renderLists(repos, onRender);
  void renderLanguages(repos);
  try {
    const events = await getJson(`/users/${USER}/events/public?per_page=100`);
    renderHeatmap(events);
    renderSignal(events);
  } catch {
    setAll("[data-online-label]", "—");
  }
}

export { LABELS };
