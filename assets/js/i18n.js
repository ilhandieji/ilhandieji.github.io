// UI strings that JavaScript renders (static text lives in the HTML of each language).
const STRINGS = {
  en: {
    online: "ONLINE", away: "AWAY", offline: "OFFLINE",
    activeAgo: (t) => `Last public GitHub activity ${t}.`,
    noActivity: "No recent public GitHub activity.",
    apiError: "GitHub is not answering right now — showing saved data.",
    radioOff: "Radio off", nowPlaying: (s, t) => `${s} — ${t}`, tuning: "Tuning…",
    boot: [
      "IL-OS (R) V2.0.87 · PERSONAL TERMINAL",
      "COPYRIGHT 2287 ILHAN DIEJI. NO RIGHTS RESERVED (THE MUSIC IS PUBLIC DOMAIN).",
      "",
      "> MEMORY CHECK ........ 64K OK",
      "> PHOSPHOR CALIBRATION  GREEN",
      "> LOADING PROFILE ..... ilhandieji",
      "> CONTACTING GITHUB ... OK",
      "> RADIO TUNER ......... 3 STATIONS",
      "",
      "WELCOME, WANDERER.",
    ],
  },
  fa: {
    online: "آنلاین", away: "دور", offline: "آفلاین",
    activeAgo: (t) => `آخرین فعالیت عمومی در گیت‌هاب: ${t}.`,
    noActivity: "فعالیت عمومی اخیری در گیت‌هاب نیست.",
    apiError: "گیت‌هاب فعلاً پاسخ نمی‌دهد؛ داده‌ی ذخیره‌شده نمایش داده می‌شود.",
    radioOff: "رادیو خاموش", nowPlaying: (s, t) => `${s} — ${t}`, tuning: "در حال تنظیم…",
    boot: [
      "IL-OS (R) V2.0.87 · PERSONAL TERMINAL",
      "ILHAN DIEJI · ایلحان دیه جی",
      "",
      "> MEMORY CHECK ........ 64K OK",
      "> PHOSPHOR CALIBRATION  GREEN",
      "> LOADING PROFILE ..... ilhandieji",
      "> CONTACTING GITHUB ... OK",
      "> RADIO TUNER ......... 3 STATIONS",
      "",
      "خوش آمدی، رهگذر.",
    ],
  },
};

export const lang = document.documentElement.lang === "fa" ? "fa" : "en";
export const t = STRINGS[lang];

const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
const UNITS = [["year", 31536e6], ["month", 2592e6], ["week", 6048e5], ["day", 864e5], ["hour", 36e5], ["minute", 6e4]];

/** "12 minutes ago" / "۱۲ دقیقه پیش" */
export function timeAgo(date) {
  const diff = new Date(date).getTime() - Date.now();
  for (const [unit, ms] of UNITS) if (Math.abs(diff) >= ms || unit === "minute") return rtf.format(Math.round(diff / ms), unit);
  return "";
}

export const formatNumber = (n) => new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(n);
