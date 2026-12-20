import { esc } from "../assets/js/repo-render.mjs";
import { preview, row } from "../assets/js/studio/catalog.js";
const paths = {
  arrow: "M5 19 19 5M5 5h14v14",
  down: "M12 3v18m-7-7 7 7 7-7",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z",
  copy: "M8 8h12v13H8zM15 5V3H4v13h1",
  github:
    "M9 22v-4c-4 1-4-2-6-2m12 6v-4c0-1-.2-1.6-.8-2.1 3.5-.4 6.8-1.7 6.8-7A5.5 5.5 0 0 0 19.5 5a5 5 0 0 0 0-3s-1.4-.5-4 1a14 14 0 0 0-7 0c-2.6-1.5-4-1-4-1a5 5 0 0 0 0 3A5.5 5.5 0 0 0 3 9c0 5.2 3.3 6.5 6.8 6.9C9.2 16.4 9 17 9 18",
  rotate: "M20 6v5h-5M20 11a8 8 0 1 0-1 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6",
};
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const json = (x) => JSON.stringify(x).replaceAll("<", "\\u003c");
const brand = '<span class="brand" dir="ltr">ID<span>.</span></span>';
export function page(ctx, kind) {
  const {
    lang,
    p,
    resume,
    all,
    featured,
    skills,
    generatedAt,
    config,
    readmes,
  } = ctx;
  const fa = lang === "fa",
    t = (en, f) => (fa ? f : en),
    home = kind === "home",
    archive = kind === "projects";
  const root = fa ? "/fa/" : "/",
    suffix = home ? "" : kind + "/",
    other = fa ? "/" : "/fa/",
    base = p.site;
  const name = p.name[lang],
    role = p.role[lang],
    github = "https://github.com/" + p.login;
  const title = home
    ? t(name + " — " + role, name + " (Ilhan Dieji) — توسعه‌دهنده فول‌استک")
    : archive
      ? t("Projects — " + name, "پروژه‌های " + name)
      : t("Resume — " + name, "رزومه " + name);
  const desc = archive
    ? t(
        "Browse Ilhan Dieji’s software projects, source code and documentation.",
        "پروژه‌ها، کد و مستندات نرم‌افزارهای ایلحان دیه جی.",
      )
    : t(
        "Ilhan Dieji, full-stack TypeScript developer building web applications and developer tools with React, Next.js, NestJS and PostgreSQL.",
        "اینجا نمونه‌کارهای ایلحان دیه جی (Ilhan Dieji)، برنامه‌نویس فول‌استک وب با TypeScript، React و NestJS را ببینید.",
      );
  const website = {
    "@id": base + "/#website",
    "@type": "WebSite",
    url: base + "/",
    name: p.name.en,
  };
  const person = {
    "@id": base + "/#person",
    "@type": "Person",
    name: p.name.en,
    alternateName: [p.name.fa, "ایلهان دیه جی", p.login],
    jobTitle: p.role.en,
    url: base + "/",
    sameAs: [github, ...Object.values(p.socials)],
    knowsAbout: [...new Set(skills.flatMap((s) => s[2].split(" · ")))],
  };
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      website,
      person,
      {
        "@type": archive ? "CollectionPage" : "ProfilePage",
        url: base + root + suffix,
        name: title,
        description: desc,
        inLanguage: lang,
        isPartOf: { "@id": website["@id"] },
        mainEntity: archive
          ? {
              "@type": "ItemList",
              itemListElement: all.map((r, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: r.title,
                url: r.url,
              })),
            }
          : { "@id": person["@id"] },
      },
    ],
  };
  const links = [
    [root + "#about", t("About", "درباره من")],
    [root + "projects/", t("Projects", "پروژه‌ها")],
    ...(resume.pdf ? [[root + "resume/", t("Resume", "رزومه")]] : []),
    [root + "#contact", t("Contact", "تماس")],
  ];
  const go = (id) => root + "projects/?project=" + encodeURIComponent(id);
  const kicker = (n, label) =>
    `<div class="kicker"><span>${n}</span> / ${label}</div>`;
  const cta = (href, label, primary = false) =>
    `<a class="magnet ${primary ? "primary" : ""}" href="${href}"><span>${label}${icon("arrow")}</span></a>`;
  const cv = [
    ["experience", t("Experience", "سوابق کاری")],
    ["education", t("Education", "تحصیلات")],
    ["certificates", t("Certificates", "گواهینامه‌ها")],
  ]
    .map(([key, label]) =>
      resume[key].length
        ? `<section class="block"><h2>${label}</h2>${resume[key].map((item) => "<p>" + esc(item) + "</p>").join("")}</section>`
        : "",
    )
    .join("");
  const singleResume = kind === "resume" && !ctx.otherResume;
  const langHref = other + (singleResume ? "" : suffix);
  const shared = {
    lang,
    root,
    generatedAt: archive ? generatedAt : undefined,
    login: p.login,
    phone: p.phone,
    email: p.email,
    model: home ? p.model : undefined,
    projects: all.map((a) => [a.title, a.id]),
    resume: !!resume.pdf,
    skills: skills.map((s) => s.slice(0, 2)),
    config: archive ? config : undefined,
  };
  function landing() {
    const letters = p.name.en
      .split(" ")
      .map(
        (word) =>
          "<span>" +
          [...word].map((c) => "<b>" + c + "</b>").join("") +
          "</span>",
      )
      .join(" ");
    return `<div class="story">
 <section class="hero">
 ${kicker("01", t("Introduction", "معرفی"))}
 <h1 aria-label="${esc(fa ? name + " — " + p.name.en : name)}"><span class="letters" dir="ltr">${letters}</span>${fa ? "<strong>" + name + "</strong>" : ""}</h1>
 <h2>${role}</h2>
 <p>${t("I build full-stack web applications, developer tools and interactive interfaces.", "وب‌اپلیکیشن‌های فول‌استک، ابزارهای توسعه و رابط‌های تعاملی می‌سازم.")}</p>
 <div class="actions">${cta("#work", t("Explore projects", "دیدن پروژه‌ها"), true)}${cta("#contact", t("Let’s talk", "تماس با من"))}</div>
 </section>
 <div class="stage" dir="ltr">
 <div class="drawing">
 <div class="guides" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
 <div class="orbit" aria-hidden="true"></div>
 <div class="object"><img src="/assets/images/id.svg" alt=""><canvas aria-hidden="true"></canvas></div>
 <small class="fig">FIG. 01 &nbsp; / &nbsp; ID</small>
 <button class="rotate js-only" aria-label="${t("Rotate model", "چرخش مدل")}">${icon("rotate")} ${t("Rotate", "چرخش")}</button>
 </div></div>
 <div class="herofoot">
 <a href="${github}">${icon("github")} GitHub</a><a href="mailto:${p.email}">${icon("mail")} ${t("Email", "ایمیل")}</a>
 <a href="#about">${t("Scroll to explore", "ادامه صفحه")} ${icon("down")}</a>
 </div>
 <section class="about" id="about">${kicker("02", t("About", "درباره من"))}
 <h2>${t("From interface to database.", "از رابط کاربری تا پایگاه داده")}</h2>
 <p>${t("I’m Ilhan Dieji, a full-stack TypeScript developer. I work on Persian-first web apps, data explorers and reusable UI components. I like making complex tasks feel simple, from booking a visit to querying racing history.", "من ایلحان دیه جی هستم، برنامه‌نویس فول‌استک TypeScript. روی وب‌اپلیکیشن‌های فارسی، ابزارهای کاوش داده و کامپوننت‌های قابل استفاده مجدد کار می‌کنم. از رزرو نوبت تا جست‌وجو در تاریخ مسابقات، دوست دارم انجام کارهای پیچیده را ساده کنم.")}</p>
 ${p.availability[lang] ? "<p>" + esc(p.availability[lang]) + "</p>" : ""}
 <div id="skills">${kicker("03", t("Expertise", "تخصص‌ها"))}
 ${skills.map(([en, f, stack, id], i) => `<a id="skill-${i}" href="${go(id)}"><b>${t(en, f)}</b><small dir="ltr">${stack}</small><span>${all.find((r) => r.id === id)?.title || ""} ${icon("arrow")}</span></a>`).join("")}
 </div></section></div>
 <section class="block" id="work">${kicker("04", t("Portfolio", "نمونه‌کارها"))}
 <div class="heading"><h2>${t("Selected projects", "پروژه‌های منتخب")}</h2><a href="${root}projects/">${t("All projects", "همه پروژه‌ها")} ${icon("arrow")}</a></div>
 ${featured.map((r, i) => `<a href="${go(r.id)}" class="feature"><small>0${i + 1}</small><div><h3 dir="ltr">${esc(r.title)} ${icon("arrow")}</h3><p>${esc(r.summary)}</p><small dir="ltr">${esc(r.stack)}</small></div>${preview(r)}</a>`).join("")}
 </section>${cv}
 <div class="secret"><a href="${root}pipboy/">${t("Explore mode", "حالت کاوش")} ${icon("arrow")}</a></div>
 <section class="block contact" id="contact">${kicker("05", t("Contact", "تماس"))}
 <h2>${t("Let’s talk.", "در تماس باشیم")}</h2>
 <p>${t("For a role on your team or a freelance project, reach me here.", "برای همکاری با تیم شما یا اجرای پروژه مستقل از این راه‌ها با من در تماس باشید.")}</p>
 ${[
   ["mailto:", p.email, p.email],
   ["tel:", p.phone, fa ? "0" + p.phone.slice(3) : "+98 996 111 4583"],
 ]
   .map(
     ([protocol, value, label]) =>
       `<div><a dir="ltr" href="${protocol + value}">${label}</a><button class="js-only" data-copy="${value}" aria-label="${t("Copy", "کپی")} ${label}">${icon("copy")}</button></div>`,
   )
   .join("")}
 ${Object.entries({ GitHub: github, ...p.socials })
   .map(
     ([label, url]) =>
       `<a href="${esc(url)}">${esc(label)} ${icon("arrow")}</a>`,
   )
   .join("")}
 <div class="signature" aria-hidden="true"><div class="object"><img src="/assets/images/id.svg" loading="lazy" alt=""><canvas></canvas></div></div></section>`;
  }
  function projects() {
    const search = t("Search projects", "جست‌وجوی پروژه‌ها");
    return `<section class="archive">${kicker("01", t("Portfolio", "نمونه‌کارها"))}<h1>${t("Projects", "پروژه‌ها")}</h1>
 <div class="filters js-only"><input type="search" aria-label="${search}" placeholder="${search}"><select aria-label="${t("Language", "زبان برنامه‌نویسی")}"><option value="">${t("All languages", "همه زبان‌ها")}</option></select><select aria-label="${t("Status", "وضعیت")}"><option value="">${t("All statuses", "همه وضعیت‌ها")}</option><option value="false">${t("Active", "فعال")}</option><option value="true">${t("Archived", "بایگانی")}</option></select></div>
 <div id="list">${all.map((p, i) => (p.archived && !all[i - 1]?.archived ? '<h2 class="archived">' + t("Archived", "بایگانی") + "</h2>" : "") + row(p, i, lang, readmes[p.cache || p.sha])).join("")}</div>
 <p id="empty" hidden>${t("No matching projects.", "پروژه‌ای یافت نشد.")}</p></section>`;
  }
  const search = t(
    "Search projects, pages and commands",
    "جست‌وجوی پروژه‌ها، صفحات و فرمان‌ها",
  );
  return `<!doctype html>
<html lang="${lang}" dir="${t("ltr", "rtl")}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">
<meta name="author" content="${p.name.en}"><meta name="theme-color" content="#0b0d10">
${p.verification ? '<meta name="google-site-verification" content="' + esc(p.verification) + '">' : ""}
<link rel="canonical" href="${base + root + suffix}">
${(singleResume ? [lang] : ["en", "fa", "x-default"]).map((l) => `<link rel="alternate" hreflang="${l}" href="${base + (l === "fa" ? "/fa/" : "/") + suffix}">`).join("\n")}
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:type" content="${home ? "profile" : "website"}"><meta property="og:url" content="${base + root + suffix}">
<meta property="og:image" content="${base}/og-image.png"><meta property="og:image:alt" content="Ilhan Dieji — Full-Stack TypeScript Developer">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.png" type="image/png" sizes="512x512"><link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/space.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="/assets/css/studio.css">
<script type="application/ld+json">${json(schema)}</script>
<script type="application/json" id="settings">${json(shared)}</script>
<script type="module" src="/assets/js/studio/main.js"></script>
</head>
<body><a class="skip" href="#main">${t("Skip to content", "پرش به محتوا")}</a>
<header><nav class="wrap"><a class="logo" href="${root}" aria-label="ID. ${name}">${brand}</a>
<div class="navlinks" id="navlinks">${links.map(([url, label]) => `<a href="${url}" ${url === root + suffix ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</div>
<div class="tools"><button id="command" class="js-only" aria-label="⌘ K · ${search}">${icon("search")} <kbd dir="ltr">⌘ K</kbd></button>
<a id="locale" href="${langHref}" hreflang="${t("fa", "en")}">${icon("globe")} ${t("FA", "EN")}</a>
<button id="menu" class="js-only" aria-controls="navlinks" aria-expanded="false" aria-label="${t("Menu", "منو")}">${icon("menu")}</button></div>
</nav><div id="progress"></div></header>
<main id="main" class="wrap">${home ? landing() : archive ? projects() : `<section class="archive"><h1>${name}</h1>${cta(resume.pdf, t("Download CV", "دانلود رزومه"), true)}${cv}</section>`}</main>
<footer class="wrap"><a href="${root}">${brand}</a><small>© ${new Date().getUTCFullYear()} ${name}</small><button class="js-only" id="motion"></button></footer>
<dialog aria-label="${search}"><div>${icon("search")}<input aria-label="${search}" role="combobox" aria-controls="results" aria-expanded="true" autocomplete="off" placeholder="${search}" autofocus><button aria-label="Esc · ${t("Close", "بستن")}">Esc</button></div><div role="listbox" id="results"></div></dialog>
<output role="status"></output></body></html>`;
}
