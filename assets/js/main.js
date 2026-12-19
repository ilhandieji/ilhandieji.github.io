// Entry point: tab router, list selection, keyboard/swipe, boot screen, CRT noise, terminal overlay.
import { initAvatar } from "./avatar.js";
import { initGithub } from "./github.js";
import { lang, t } from "./i18n.js";
import { initMap } from "./map.js";
import * as radio from "./radio.js";

const TABS = {
  stat: ["status", "perks"],
  special: [],
  inv: ["weapons", "apparel", "aid"],
  data: ["quests", "workshops", "stats"],
  map: [],
  radio: [],
};
const TAB_KEYS = Object.keys(TABS);
// Only year and month are public on purpose; the day is fixed mid-month, so LEVEL/XP are close but not exact.
const BIRTH = { year: 2009, month: 11, day: 15 }; // LEVEL = age in years; XP bar = progress to the next birthday
const LEVEL_REFRESH_MS = 60_000;
const SWIPE_PX = 60;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const lastSub = {};

// ---------- router ----------
const REDIRECTS = { "stat/special": "special" }; // old URLs

function parseHash() {
  const raw = location.hash.slice(1);
  const [tab, sub] = (REDIRECTS[raw] ?? raw).split("/");
  const safeTab = TABS[tab] ? tab : "stat";
  const subs = TABS[safeTab];
  const safeSub = subs.length
    ? subs.includes(sub)
      ? sub
      : (lastSub[safeTab] ?? subs[0])
    : "";
  return { tab: safeTab, sub: safeSub };
}

function show({ tab, sub }) {
  const key = sub ? `${tab}/${sub}` : tab;
  if (sub) lastSub[tab] = sub;
  $$("[data-tab]").forEach((a) =>
    a.dataset.tab === tab
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current"),
  );
  $$("[data-subtabs]").forEach(
    (box) => (box.hidden = box.dataset.subtabs !== tab),
  );
  placeBracket();
  const subs = TABS[tab];
  $$(`[data-subtabs="${tab}"] [data-sub]`).forEach((a) => {
    a.dataset.dist = String(
      Math.abs(subs.indexOf(a.dataset.sub) - subs.indexOf(sub)),
    );
    if (a.dataset.sub === sub) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
  $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== key));
  const crt = $("#crt");
  crt.classList.remove("is-switching");
  void crt.offsetWidth; // restart the flash animation
  crt.classList.add("is-switching");
  blip();
}

/** Moves the tab bracket and the gap in the base line to the active tab. */
function placeBracket() {
  const bar = $(".tabs");
  const active = $('[data-tab][aria-current="page"]', bar);
  if (!bar || !active) return;
  const left = active.offsetLeft;
  bar.style.setProperty("--a-left", `${left}px`);
  bar.style.setProperty("--a-right", `${left + active.offsetWidth}px`);
  bar.classList.add("is-ready");
  if (bar.scrollWidth > bar.clientWidth)
    active.scrollIntoView({ block: "nearest", inline: "center" });
}
addEventListener("resize", placeBracket);
document.fonts?.ready.then(placeBracket);

const go = (tab, sub) => (location.hash = sub ? `${tab}/${sub}` : tab);

function stepTab(dir) {
  const { tab } = parseHash();
  const next =
    TAB_KEYS[(TAB_KEYS.indexOf(tab) + dir + TAB_KEYS.length) % TAB_KEYS.length];
  go(next, lastSub[next] ?? TABS[next][0]);
}

function stepSub(dir) {
  const { tab, sub } = parseHash();
  const subs = TABS[tab];
  if (!subs.length) return;
  go(tab, subs[(subs.indexOf(sub) + dir + subs.length) % subs.length]);
}

// ---------- list + detail panels ----------
function select(item) {
  const list = item.closest(".list");
  const split = item.closest(".split");
  $$(".item", list).forEach((i) =>
    i.setAttribute("aria-selected", String(i === item)),
  );
  const target = item.getAttribute("aria-controls");
  if (!target) return;
  $$(".detail > article", split).forEach((a) => (a.hidden = a.id !== target));
}

function initLists() {
  $$(".split").forEach((split) => {
    const first = $(".item[aria-controls]", split);
    if (first && !$('.item[aria-selected="true"]', split)) select(first);
  });
}

function moveSelection(dir) {
  const panel = $("[data-panel]:not([hidden])");
  const items = panel ? $$(".list .item", panel) : [];
  if (!items.length) return;
  const at = items.findIndex(
    (i) =>
      i.getAttribute("aria-selected") === "true" ||
      i === document.activeElement,
  );
  const next = items[(at + dir + items.length) % items.length];
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: "nearest" });
  if (next.hasAttribute("aria-controls")) select(next);
}

// ---------- UI sound: a tiny click (only after the visitor has interacted) ----------
let uiAudio = null;
function blip() {
  if (!uiAudio || reducedMotion()) return;
  const osc = uiAudio.createOscillator();
  const gain = uiAudio.createGain();
  const now = uiAudio.currentTime;
  osc.type = "square";
  osc.frequency.setValueAtTime(1800, now);
  gain.gain.setValueAtTime(0.025, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(gain).connect(uiAudio.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}
addEventListener("pointerdown", () => (uiAudio ??= new AudioContext()), {
  once: true,
});

// ---------- terminal (ported from UXU-Ilhan) ----------
let term = null;
async function toggleTerminal(force) {
  const overlay = $("#term");
  const open = force ?? overlay.hidden;
  overlay.hidden = !open;
  if (!open) return;
  if (!term) {
    const { createTerminal } = await import("./terminal/terminal.js");
    const { terminalOptions } = await import("./terminal-setup.js");
    term = createTerminal(
      $("[data-terminal]"),
      terminalOptions({ go, radio, close: () => toggleTerminal(false), lang }),
    );
  }
  term.focus();
}

// ---------- keyboard + swipe ----------
function onKey(e) {
  if (e.target.closest?.("input, textarea, [contenteditable]")) {
    if (e.key === "Escape") toggleTerminal(false);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const rtl = lang === "fa" ? -1 : 1;
  const actions = {
    q: () => stepTab(-1),
    e: () => stepTab(1),
    a: () => stepSub(-rtl),
    d: () => stepSub(rtl),
    arrowleft: () => stepSub(-rtl),
    arrowright: () => stepSub(rtl),
    w: () => moveSelection(-1),
    s: () => moveSelection(1),
    arrowup: () => moveSelection(-1),
    arrowdown: () => moveSelection(1),
    t: () => toggleTerminal(),
    "`": () => toggleTerminal(),
    r: () => radio.toggle(),
    escape: () => toggleTerminal(false),
  };
  const run = actions[e.key.toLowerCase()];
  if (!run) return;
  e.preventDefault();
  run();
}

function initSwipe(el) {
  let start = null;
  el.addEventListener(
    "touchstart",
    (e) => (start = [e.touches[0].clientX, e.touches[0].clientY]),
    { passive: true },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start[0];
      const dy = e.changedTouches[0].clientY - start[1];
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5)
        stepTab((dx < 0 ? 1 : -1) * (lang === "fa" ? -1 : 1));
      start = null;
    },
    { passive: true },
  );
}

// ---------- CRT noise ----------
function initNoise(canvas) {
  if (reducedMotion()) return;
  const g = canvas.getContext("2d");
  const img = g.createImageData(canvas.width, canvas.height);
  let last = 0;
  const frame = (ms) => {
    if (ms - last > 70) {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v * 0.4;
        img.data[i + 1] = v;
        img.data[i + 2] = v * 0.4;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      last = ms;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ---------- boot screen (once per session, only on the plain home URL) ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot() {
  let seen = false;
  try {
    seen = sessionStorage.getItem("booted") === "1";
    sessionStorage.setItem("booted", "1");
  } catch {
    /* storage blocked: just boot */
  }
  if (seen || reducedMotion() || location.hash) return;
  const screen = document.createElement("div");
  screen.className = "boot";
  screen.setAttribute("aria-hidden", "true");
  const text = document.createElement("div");
  const hint = document.createElement("p");
  hint.className = "boot__hint";
  hint.textContent =
    lang === "fa" ? "برای رد شدن یک کلید بزنید" : "Press any key to skip";
  screen.append(text, hint);
  $("#crt").append(screen);
  let skipped = false;
  const skip = () => (skipped = true);
  addEventListener("keydown", skip, { once: true });
  screen.addEventListener("pointerdown", skip, { once: true });
  for (const line of t.boot) {
    if (skipped) break;
    text.textContent += `${line}\n`;
    await wait(line ? 170 : 90);
  }
  if (!skipped) await wait(500);
  screen.classList.add("is-done");
  setTimeout(() => screen.remove(), 450);
}

// ---------- level / xp (years on GitHub) ----------
/** Age and progress to the next birthday, from the visitor's local clock. */
function levelAt(now) {
  const birthdayIn = (year) => new Date(year, BIRTH.month - 1, BIRTH.day);
  const thisYear = now.getFullYear();
  const passed = now >= birthdayIn(thisYear);
  const last = birthdayIn(passed ? thisYear : thisYear - 1);
  const next = birthdayIn(passed ? thisYear + 1 : thisYear);
  return {
    age: last.getFullYear() - BIRTH.year,
    progress: (now - last) / (next - last),
  };
}

function initLevel() {
  const fmt = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US");
  const update = () => {
    const { age, progress } = levelAt(new Date());
    $$("[data-level]").forEach((el) => (el.textContent = fmt.format(age)));
    $$("[data-xp]").forEach((el) =>
      el.parentElement.style.setProperty(
        "--v",
        `${(progress * 100).toFixed(1)}%`,
      ),
    );
  };
  update();
  setInterval(update, LEVEL_REFRESH_MS);
}

// ---------- start ----------
document.addEventListener("click", (e) => {
  const item = e.target.closest(".item[aria-controls]");
  if (item) select(item);
  const cmd = e.target.closest("[data-cmd]")?.dataset.cmd;
  if (cmd === "terminal") toggleTerminal();
  else if (cmd === "radio") radio.toggle();
  else if (cmd === "next-tab") stepTab(1);
  else if (cmd === "next-sub") stepSub(1);
});
document.addEventListener("mouseover", (e) => {
  const item = e.target.closest(".item[aria-controls]");
  if (item && matchMedia("(hover: hover)").matches) select(item);
});
addEventListener("hashchange", () => show(parseHash()));
addEventListener("keydown", onKey);

initLists();
show(parseHash());
initLevel();
initSwipe($(".viewport"));
initNoise($(".crt__noise"));
initMap($("[data-globe]"), $$("[data-localtime]"));
radio.initRadio({
  list: $("[data-stations]"),
  scope: $("[data-scope]"),
  now: $("[data-now]"),
});
void boot();
void initAvatar();
void initGithub({ onRender: initLists });
