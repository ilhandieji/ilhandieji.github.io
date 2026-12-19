import { merge, row } from "./catalog.js";
import { listRepos, clean } from "./readme.js";
const request = async (path, html = false) => {
  const res = await fetch("https://api.github.com" + path, {
    headers: {
      Accept: html
        ? "application/vnd.github.html+json"
        : "application/vnd.github+json",
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("GitHub " + res.status);
  return res;
};
async function fresh(login) {
  const key = "archive-" + login;
  try {
    const item = JSON.parse(localStorage.getItem(key));
    if (item && Date.now() - item.at < 21600000) return item.repos;
  } catch {}
  const repos = await listRepos(login, request);
  try {
    localStorage.setItem(key, JSON.stringify({ repos, at: Date.now() }));
  } catch {}
  return repos;
}
export function archive(settings) {
  const { lang, generatedAt, login, config } = settings;
  const list = document.querySelector("#list"),
    [query, language, status] = document.querySelector(".filters").children;
  const rows = () => [...list.querySelectorAll("details[data-id]")];
  let live = new Map();
  function filter() {
    let any = false,
      archived = false;
    for (const el of rows()) {
      const hide =
        (language.value && language.value !== el.dataset.language) ||
        (status.value && status.value !== el.dataset.archived) ||
        !(el.dataset.id + " " + el.querySelector("summary").textContent)
          .toLowerCase()
          .includes(query.value.toLowerCase().trim());
      el.hidden = !!hide;
      if (!hide) {
        any = true;
        if (el.dataset.archived === "true") archived = true;
      }
    }
    document.querySelector("#empty").hidden = any;
    if (list.querySelector(".archived"))
      list.querySelector(".archived").hidden = !archived;
  }
  for (const field of [query, language, status]) field.oninput = filter;
  function populate() {
    const old = language.value;
    language.length = 1;
    for (const l of new Set(
      rows()
        .map((el) => el.dataset.language)
        .filter(Boolean),
    ))
      language.add(new Option(l, l));
    if ([...language.options].some((o) => o.value === old))
      language.value = old;
    filter();
  }
  async function load(el) {
    const area = el.querySelector(".readme"),
      r = live.get(el.dataset.id);
    if (!area || area.dataset.ready === "true" || !r) return;
    area.dataset.ready = "true";
    try {
      const endpoint = "/repos/" + login + "/" + r.name + "/readme";
      const html = await (await request(endpoint, true)).text();
      if (!html.trim().startsWith("<")) throw Error();
      const template = document.createElement("template");
      template.innerHTML = html;
      area.innerHTML = clean(template.content, r);
    } catch {
      area.dataset.ready = "false";
    }
  }
  function sync(scroll = true) {
    const id = new URLSearchParams(location.search).get("project");
    document.querySelector("#locale").search = location.search;
    const el = rows().find((item) => item.dataset.id === id);
    for (const item of rows()) item.open = item === el;
    if (!el) return;
    if (el.hidden) {
      query.value = language.value = status.value = "";
      filter();
    }
    load(el);
    if (scroll && !location.hash)
      el.scrollIntoView({ behavior: "instant", block: "start" });
  }
  list.onclick = (e) => {
    const summary = e.target.closest("details[data-id] > summary");
    if (!summary) return;
    e.preventDefault();
    const el = summary.parentElement;
    history.pushState(
      null,
      "",
      location.pathname +
        (el.open ? "" : "?project=" + encodeURIComponent(el.dataset.id)),
    );
    sync();
  };
  addEventListener("popstate", () => sync());
  populate();
  sync();
  if (location.search) document.fonts.ready.then(() => sync());
  if (Date.now() - Date.parse(generatedAt) < 172800000) return;
  fresh(login)
    .then((repos) => {
      const existing = new Map(rows().map((el) => [el.dataset.id, el]));
      const ordered = merge(repos, config, lang);
      live = new Map(ordered.map((r) => [r.id, r]));
      const fragment = document.createDocumentFragment();
      ordered.forEach((p, i) => {
        if (p.archived && !ordered[i - 1]?.archived) {
          const h = document.createElement("h2");
          h.className = "archived";
          h.textContent = lang === "fa" ? "بایگانی" : "Archived";
          fragment.append(h);
        }
        const prev = existing.get(p.id),
          template = document.createElement("template");
        const demo = prev?.querySelector(".links a:nth-child(2)")?.href;
        if (demo && p.homepage === demo) p.demo = p.live = demo;
        template.innerHTML = row(
          p,
          i,
          lang,
          prev?.querySelector("[data-ready=true]")?.innerHTML,
        );
        const el = template.content.firstElementChild;
        if (
          prev &&
          prev.dataset.pushed !== p.pushed_at &&
          el.querySelector(".readme")
        )
          el.querySelector(".readme").dataset.ready = "false";
        fragment.append(el);
      });
      settings.projects.splice(
        0,
        settings.projects.length,
        ...ordered.map((r) => [r.title, r.id]),
      );
      const selected = new URLSearchParams(location.search).get("project");
      list.replaceChildren(fragment);
      populate();
      sync(!!selected && !existing.has(selected));
    })
    .catch((e) => console.warn("Using static archive", e.message));
}
