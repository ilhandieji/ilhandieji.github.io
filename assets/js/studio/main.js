const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const settings = JSON.parse($("#settings").textContent);
const { root, lang, email, phone, projects, skills } = settings;
const t = (a, b) => (lang === "fa" ? b : a);
const html = document.documentElement;
if (/^#(stat|special|inv|data|map|radio)(\/|$)/.test(location.hash))
  location.replace(root + "pipboy/" + location.hash);
html.classList.add("js");
addEventListener("focusin", () => schedule());
const system = matchMedia("(prefers-reduced-motion: reduce)");
let manual = false;
try {
  manual = localStorage.motion === "off";
} catch {}
const reduced = () => manual || system.matches;
function motion(toggle = false) {
  if (toggle) {
    manual = !manual;
    try {
      localStorage.motion = manual ? "off" : "on";
    } catch {}
  }
  html.classList.toggle("reduce", reduced());
  $("#motion").textContent = system.matches
    ? t("Reduced motion · system", "حرکت محدود · سیستم")
    : manual
      ? t("Enable motion", "فعال‌سازی حرکت")
      : t("Reduce motion", "کاهش حرکت");
  $("#motion").disabled = system.matches;
  if (toggle && reduced()) document.getAnimations().forEach((a) => a.cancel());
  dispatchEvent(new Event("motionchange"));
}
motion();
system.onchange = () => motion();
$("#motion").onclick = () => motion(true);
const menu = $("#menu");
function toggleMenu(show) {
  $("#navlinks").classList.toggle("open", show);
  menu.setAttribute("aria-expanded", show);
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
let timer;
async function copy(value) {
  const toast = $("output");
  try {
    await navigator.clipboard.writeText(value);
    toast.textContent = t("Copied to clipboard", "کپی شد");
  } catch {
    toast.textContent = value;
  }
  clearTimeout(timer);
  timer = setTimeout(() => (toast.textContent = ""), 2600);
}
$$("[data-copy]").forEach((b) => (b.onclick = () => copy(b.dataset.copy)));
// Local adaptation of UXU-Ilhan's Vanilla Command Palette using a native dialog.
const dialog = $("dialog"),
  input = $("dialog input"),
  results = $("#results");
let selected = 0,
  commands = [];
const normalize = (v) =>
  v.toLowerCase().replaceAll("ي", "ی").replaceAll("ك", "ک").trim();
function activate(index) {
  const rows = results.querySelectorAll("[role=option]");
  if (!rows.length) {
    input.removeAttribute("aria-activedescendant");
    return;
  }
  selected = (index + rows.length) % rows.length;
  rows.forEach((item, i) => item.setAttribute("aria-selected", selected === i));
  input.setAttribute("aria-activedescendant", rows[selected].id);
  rows[selected].scrollIntoView({ block: "nearest" });
}
function run() {
  const action = commands[selected]?.[1];
  if (!action) return;
  dialog.close();
  if (typeof action === "function") action();
  else location.assign(action);
}
function render() {
  const q = normalize(input.value);
  const items = [
    [t("Home", "صفحه اصلی"), root, "home صفحه اصلی"],
    [t("About", "درباره من"), root + "#about", "about درباره"],
    [t("Projects", "پروژه‌ها"), root + "projects/", "projects پروژه"],
    ...(settings.resume
      ? [[t("Resume", "رزومه"), root + "resume/", "resume رزومه"]]
      : []),
    [t("Contact", "تماس"), root + "#contact", "contact تماس"],
    ...skills.map(([en, fa], i) => [
      t(en, fa),
      root + "#skill-" + i,
      en + " " + fa,
    ]),
    ...projects.map(([title, id]) => [
      title,
      root + "projects/?project=" + encodeURIComponent(id),
      id,
    ]),
    [t("Copy email", "کپی ایمیل"), () => copy(email), "email ایمیل"],
    [t("Copy phone", "کپی شماره"), () => copy(phone), "phone تلفن شماره"],
    [t("Switch language", "تغییر زبان"), $("#locale").href, "language زبان"],
    ...($("#motion").disabled
      ? []
      : [[$("#motion").textContent, () => motion(true), "motion حرکت"]]),
  ];
  if (q === "fallout")
    items.unshift(["Pip-Boy ↗", root + "pipboy/", "fallout"]);
  commands = items.filter(([label, , keywords]) =>
    normalize(label + " " + keywords).includes(q),
  );
  results.replaceChildren();
  if (!commands.length)
    results.textContent = t("No matches", "نتیجه‌ای یافت نشد");
  commands.forEach(([label], i) => {
    const option = document.createElement("div");
    option.setAttribute("role", "option");
    option.id = "result-" + i;
    option.textContent = label;
    option.onclick = () => {
      selected = i;
      run();
    };
    option.onpointermove = () => activate(i);
    results.append(option);
  });
  activate(0);
}
function open() {
  if (dialog.open) return dialog.close();
  toggleMenu(false);
  input.value = "";
  dialog.showModal();
  render();
  input.focus();
}
$("#command").onclick = open;
$("dialog button").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
input.oninput = render;
input.onkeydown = (e) => {
  if (e.isComposing) return;
  const keys = {
    ArrowDown: () => activate(selected + 1),
    ArrowUp: () => activate(selected - 1),
    Home: () => activate(0),
    End: () => activate(-1),
    Enter: run,
  };
  if (Object.hasOwn(keys, e.key)) {
    e.preventDefault();
    keys[e.key]();
  }
};
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    open();
  }
  if (e.key === "Escape") toggleMenu(false);
});
let scheduled = false;
const stage = $(".stage"),
  letters = $(".letters"),
  progress = $("#progress"),
  brand = $(".logo .brand");
function update() {
  scheduled = false;
  progress.style.transform =
    "scaleX(" + scrollY / Math.max(1, html.scrollHeight - innerHeight) + ")";
  if (!stage) return;
  const compact = !reduced() && innerWidth > 800;
  const ratio = compact ? Math.min(1, scrollY / (innerHeight * 0.56)) : 0;
  letters.style.transform =
    "translateY(" + -ratio * 40 + "px) scale(" + (1 - 0.38 * ratio) + ")";
  const foot = $(".herofoot");
  foot.style.opacity =
    compact && !foot.matches(":focus-within")
      ? Math.max(0, 1 - scrollY / 135)
      : 1;
  brand.style.transform = "scale(" + (1 + ratio * 0.1) + ")";
  stage.style.opacity = compact
    ? Math.min(
        1,
        Math.max(0, ($("#work").getBoundingClientRect().top - 80) / 310),
      )
    : 1;
}
function schedule() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(update);
  }
}
for (const event of ["scroll", "resize", "motionchange"])
  addEventListener(event, schedule, { passive: true });
update();
if (stage) {
  import("./model.js")
    .then(({ mount }) => {
      const start = (el) =>
        mount(el, settings.model).catch((e) =>
          console.warn("Using static ID", e.message),
        );
      start(stage);
      const contact = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          contact.disconnect();
          start(entry.target);
        }
      });
      contact.observe($(".signature"));
    })
    .catch((e) => console.warn("Using static ID", e.message));
  if (!reduced()) {
    $$(".letters b").forEach((el, i) =>
      el.animate(
        [
          { opacity: 0.3, transform: "translateY(.16em)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420, delay: i * 32, easing: "ease-out", fill: "backwards" },
      ),
    );
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          if (!reduced())
            entry.target.animate(
              [
                { transform: "translateY(25px)", opacity: 0.42 },
                { transform: "none", opacity: 1 },
              ],
              { duration: 550, easing: "ease-out" },
            );
        }
    });
    $$(".feature,.secret,#skills a").forEach((el) => observer.observe(el));
  }
  $$("#skills a").forEach((el, i) => {
    for (const type of ["pointerenter", "focus"])
      el.addEventListener(type, () => (stage.dataset.step = i + 1));
    for (const type of ["pointerleave", "blur"])
      el.addEventListener(type, () => (stage.dataset.step = 0));
  });
  // UXU magnetic-button proximity test, with a stationary hit area.
  const buttons = $$(".magnet");
  function release() {
    for (const b of buttons) b.firstChild.style.transform = "";
  }
  window.addEventListener("blur", release);
  html.addEventListener("pointerleave", release);
  window.addEventListener(
    "pointermove",
    (e) => {
      if (reduced() || e.pointerType !== "mouse") return release();
      for (const b of buttons) {
        const r = b.getBoundingClientRect(),
          dx = e.clientX - r.left - r.width / 2,
          dy = e.clientY - r.top - r.height / 2;
        const distance = Math.hypot(
          Math.max(0, Math.abs(dx) - r.width / 2),
          Math.max(0, Math.abs(dy) - r.height / 2),
        );
        b.firstChild.style.transform =
          distance < 24
            ? "translate(" + dx * 0.07 + "px," + dy * 0.11 + "px)"
            : "";
      }
    },
    { passive: true },
  );
}
if ($("#list")) import("./projects.js").then((m) => m.archive(settings));
