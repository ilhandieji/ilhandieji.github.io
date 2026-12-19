// Site-specific settings and commands for the terminal ported from UXU-Ilhan.
const BANNER = [
  "██╗██╗     ██╗  ██╗ █████╗ ███╗   ██╗",
  "██║██║     ██║  ██║██╔══██╗████╗  ██║",
  "██║██║     ███████║███████║██╔██╗ ██║",
  "██║██║     ██╔══██║██╔══██║██║╚██╗██║",
  "██║███████╗██║  ██║██║  ██║██║ ╚████║",
  "╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝",
];

const TABS = ["stat", "special", "inv", "data", "map", "radio"];
const SUBS = { status: "stat", perks: "stat", weapons: "inv", apparel: "inv", aid: "inv", repos: "inv", quests: "data", workshops: "data", stats: "data" };
const ALIAS = { repos: "aid" };
const seg = (text, tone) => ({ text, tone });

/** Reads the repo list straight from the rendered AID panel so the terminal and the page always agree. */
function reposFromPage() {
  return [...document.querySelectorAll("[data-repos] .detail > article")].map((a) => ({
    name: a.querySelector("h3")?.textContent ?? "",
    desc: a.querySelector(".detail__desc")?.textContent.trim() ?? "",
    url: a.querySelector("a")?.href ?? "",
  }));
}

export function terminalOptions({ go, radio, close, lang }) {
  const other = lang === "fa" ? "/pipboy/" : "/fa/pipboy/";
  const commands = {
    whoami: {
      group: "system", usage: "whoami", description: "who is Ilhan Dieji",
      run: () => [
        [seg("Ilhan Dieji", "accent"), seg("  ·  ایلحان دیه جی", "dim")],
        "Full-stack TypeScript web developer.",
        "Next.js · React · NestJS · Prisma · PostgreSQL · Persian-first (RTL) apps.",
        [seg("github  ", "dim"), seg("https://github.com/ilhandieji", "bright")],
      ],
    },
    repos: {
      group: "custom", usage: "repos", description: "list public repositories",
      run: () => reposFromPage().flatMap((r) => [[seg(r.name.padEnd(26), "accent"), seg(r.desc.length > 46 ? `${r.desc.slice(0, 45)}…` : r.desc, "dim")]]),
    },
    goto: {
      group: "navigation", usage: "goto <tab|section>", description: "open a tab, e.g. goto special",
      run: ([where = ""]) => {
        const w = ALIAS[where] ?? where;
        if (TABS.includes(w)) return close(), go(w);
        if (SUBS[where]) return close(), go(SUBS[where], w);
        return [[seg(`goto: unknown place '${where}'. Try: ${[...TABS, ...Object.keys(SUBS)].join(", ")}`, "error")]];
      },
    },
    radio: {
      group: "custom", usage: "radio [station|off]", description: "play a station: " + radio.stations().map((s) => s.id).join(", "),
      run: ([id]) => {
        if (!id) return radio.stations().map((s) => [seg(s.id.padEnd(12), "accent"), seg(s.name, "dim")]);
        if (id === "off") return radio.stop(), "radio off";
        radio.play(id);
        return `tuning to ${id}…`;
      },
    },
    contact: {
      group: "custom", usage: "contact", description: "how to reach me",
      run: () => [
        [seg("github   ", "dim"), seg("https://github.com/ilhandieji", "bright")],
        // EDIT: add email / LinkedIn / Telegram here when you want them public
      ],
    },
    lang: {
      group: "custom", usage: "lang en|fa", description: "switch site language",
      run: ([to]) => {
        if (to === lang) return `already in ${to}`;
        if (to !== "en" && to !== "fa") return [[seg("usage: lang en|fa", "error")]];
        location.assign(other);
      },
    },
    exit: { group: "system", usage: "exit", description: "close the terminal", run: () => close() },
  };

  return {
    theme: "pip",
    size: "md",
    user: "wanderer",
    host: "ilhandieji",
    cwd: "~",
    title: "ilhandieji@pipterm: ~",
    banner: BANNER,
    subtitle: "IL-OS terminal — type 'help'",
    boot: [{ label: "signal", value: "strong" }, { label: "radio", value: "3 stations" }],
    help: [
      { name: "whoami", description: "about me" },
      { name: "repos", description: "my repositories" },
      { name: "goto <tab>", description: "open a section" },
      { name: "radio", description: "music" },
    ],
    placeholder: "help · whoami · repos · goto special",
    site: { name: "ilhandieji.github.io", version: "v1.0.0", language: "HTML · CSS · JavaScript" },
    pages: [{ path: "/pipboy/", title: "english" }, { path: "/fa/pipboy/", title: "persian" }],
    fastfetchArt: BANNER,
    showcase: {
      ifconfig: ["pip0: flags=4163<UP,RUNNING>  mtu 1500", "        inet 10.0.0.101  (wasteland mesh)"],
      wifi: [{ essid: "WASTELAND_FREE", power: "-70 dBm", security: "OPEN" }],
      hosts: [{ ip: "10.0.0.1", mac: "00:00:00:00:00:01", host: "relay-tower", ports: "80" }],
    },
    commands,
    games: true,
    easterEggs: true,
    sound: { enabled: true, volume: 0.25, profile: "retro" },
  };
}
