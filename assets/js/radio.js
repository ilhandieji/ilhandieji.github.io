// RADIO tab: public-domain stations streamed from Wikimedia Commons, a Morse-code beacon and static,
// all routed through one AnalyserNode that drives the oscilloscope.
import { lang, t } from "./i18n.js";

const C = "https://upload.wikimedia.org/wikipedia/commons/transcoded";
const track = (path, title) => ({ src: `${C}/${path}.mp3`, title });

/** Every file is public domain or CC0 on Wikimedia Commons — see CREDITS.md. */
const STATIONS = [
  {
    id: "classical", name: { en: "Classical Radio", fa: "رادیو کلاسیک" },
    tracks: [
      track("9/90/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg", "Satie — Gymnopédie No. 1"),
      track("a/af/Bach%2C_Goldberg_Variations%2C_Aria_%28Musopen_version%29.ogg/Bach%2C_Goldberg_Variations%2C_Aria_%28Musopen_version%29.ogg", "Bach — Goldberg Variations: Aria"),
      track("b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg", "Debussy — Clair de lune"),
      track("5/56/Chopin_-_Nocturne_Op._15_no._1_in_F_major.ogg/Chopin_-_Nocturne_Op._15_no._1_in_F_major.ogg", "Chopin — Nocturne Op. 15 No. 1"),
    ],
  },
  {
    id: "jazz", name: { en: "Jazz Radio 1925", fa: "رادیو جاز ۱۹۲۵" },
    tracks: [
      track("f/f9/Yes_Sir%2C_That%27s_My_Baby%2C_Gene_Austin_recording_published_1925.ogg/Yes_Sir%2C_That%27s_My_Baby%2C_Gene_Austin_recording_published_1925.ogg", "Gene Austin — Yes Sir, That's My Baby (1925)"),
      track("5/58/I%27ll_See_You_In_My_Dreams_-_Isham_Jones_%26_Ray_Miller_Orch_%281924%29.ogg/I%27ll_See_You_In_My_Dreams_-_Isham_Jones_%26_Ray_Miller_Orch_%281924%29.ogg", "Isham Jones — I'll See You in My Dreams (1924)"),
      track("7/76/Charleston_%281925%29_-_Edison_51542-R.ogg/Charleston_%281925%29_-_Edison_51542-R.ogg", "Charleston (1925)"),
      track("9/93/Art_Gillham%2C_The_Whispering_Pianist_007_Columbia_328-D_Feb_25_1925_electric_You_May_Be_Lonesome.ogg/Art_Gillham%2C_The_Whispering_Pianist_007_Columbia_328-D_Feb_25_1925_electric_You_May_Be_Lonesome.ogg", "Art Gillham — You May Be Lonesome (1925)"),
      { src: "https://upload.wikimedia.org/wikipedia/commons/1/12/Manhattan_%281925%29_The_Knickerbockers_-_Columbia_422-D.mp3", title: "The Knickerbockers — Manhattan (1925)" },
      { src: "https://upload.wikimedia.org/wikipedia/commons/1/1e/1925_%28USA%29_Archives_1925_03_19_Ben_Bernie_Orchestra_-_Sweet_Georgia_Brown.mp3", title: "Ben Bernie Orchestra — Sweet Georgia Brown (1925)" },
      { src: "https://upload.wikimedia.org/wikipedia/commons/b/b2/Bessie_Smith_and_Louis_Armstrong_-_The_St._Louis_Blues_%281925%29.mp3", title: "Bessie Smith & Louis Armstrong — St. Louis Blues (1925)" },
    ],
  },
  { id: "morse", name: { en: "Distress Signal", fa: "سیگنال اضطراری" }, morse: "ILHAN DIEJI" },
  { id: "static", name: { en: "Mysterious Signal", fa: "سیگنال مرموز" }, noise: true, dim: true },
];

const MORSE = { A: ".-", D: "-..", E: ".", H: "....", I: "..", J: ".---", L: ".-..", N: "-.", " ": " " };
const DOT_S = 0.09;

let ctx = null, analyser = null, out = null, audio = null, mediaSource = null;
let current = null, stopCurrent = null;
const listeners = new Set();

function ensureAudio() {
  if (ctx) return;
  ctx = new AudioContext();
  analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  out = ctx.createGain();
  out.gain.value = 0.85;
  out.connect(analyser).connect(ctx.destination);
  audio = new Audio();
  audio.crossOrigin = "anonymous";
  audio.preload = "none";
  mediaSource = ctx.createMediaElementSource(audio);
  mediaSource.connect(out);
}

function noiseSource(seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

/** Short burst of static while "tuning" between stations. */
function tuneBurst() {
  const src = noiseSource(0.5);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  src.connect(gain).connect(out);
  src.start();
}

function playTracks(station) {
  let index = Math.floor(Math.random() * station.tracks.length);
  const next = () => {
    const tr = station.tracks[index % station.tracks.length];
    index += 1;
    audio.src = tr.src;
    audio.play().catch(() => {});
    emit(t.nowPlaying(station.name[lang], tr.title));
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: tr.title, artist: station.name[lang], album: "ilhandieji.github.io" });
  };
  audio.onended = next;
  next();
  return () => { audio.onended = null; audio.pause(); };
}

function playMorse(station) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const osc = ctx.createOscillator();
  osc.frequency.value = 640;
  osc.connect(gain).connect(out);
  const code = [...station.morse].map((ch) => MORSE[ch] ?? "").join("  ");
  const schedule = (start) => {
    let time = start;
    for (const sym of code) {
      if (sym === " ") { time += DOT_S * 2; continue; }
      const len = sym === "." ? DOT_S : DOT_S * 3;
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.setValueAtTime(0, time + len);
      time += len + DOT_S;
    }
    return time + DOT_S * 10;
  };
  let end = schedule(ctx.currentTime + 0.2);
  const timer = setInterval(() => { if (ctx.currentTime > end - 1) end = schedule(end); }, 500);
  osc.start();
  emit(t.nowPlaying(station.name[lang], `· · · — — — · · ·  ${station.morse}`));
  return () => { clearInterval(timer); osc.stop(); };
}

function playNoise(station) {
  const src = noiseSource(2);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1400;
  const gain = ctx.createGain();
  gain.gain.value = 0.18;
  src.connect(filter).connect(gain).connect(out);
  src.start();
  emit(t.nowPlaying(station.name[lang], "…"));
  return () => src.stop();
}

function emit(text) { listeners.forEach((fn) => fn(text, current)); }

export function stop() {
  stopCurrent?.();
  stopCurrent = null;
  current = null;
  emit(t.radioOff);
}

export function play(id) {
  const station = STATIONS.find((s) => s.id === id) ?? STATIONS[0];
  ensureAudio();
  void ctx.resume();
  stopCurrent?.();
  current = station.id;
  tuneBurst();
  emit(t.tuning);
  stopCurrent = station.tracks ? playTracks(station) : station.morse ? playMorse(station) : playNoise(station);
}

export function toggle() { current ? stop() : play(STATIONS[0].id); }
export const isPlaying = () => current !== null;
export const stations = () => STATIONS.map((s) => ({ id: s.id, name: s.name[lang] }));

/** Renders the station list + oscilloscope and wires them up. */
export function initRadio({ list, scope, now }) {
  list.replaceChildren(...STATIONS.map((s) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.className = `item${s.dim ? " is-dim" : ""}`;
    btn.setAttribute("role", "option");
    btn.dataset.station = s.id;
    btn.textContent = s.name[lang];
    btn.addEventListener("click", () => (current === s.id ? stop() : play(s.id)));
    li.append(btn);
    return li;
  }));
  listeners.add((text, id) => {
    now.textContent = text;
    list.querySelectorAll("[data-station]").forEach((b) => b.classList.toggle("is-playing", b.dataset.station === id));
  });
  drawScope(scope);
}

function drawScope(canvas) {
  const g = canvas.getContext("2d");
  const data = new Uint8Array(2048);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = (ms) => {
    const { width: w, height: h } = canvas;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(26,255,26,0.35)";
    g.lineWidth = 1;
    g.beginPath(); // axis ticks like the in-game scope
    g.moveTo(w - 8, 0); g.lineTo(w - 8, h - 8); g.lineTo(0, h - 8);
    for (let x = 0; x < w; x += 10) { g.moveTo(x, h - 8); g.lineTo(x, h - (x % 50 ? 12 : 16)); }
    for (let y = 0; y < h; y += 10) { g.moveTo(w - 8, y); g.lineTo(w - (y % 50 ? 12 : 16), y); }
    g.stroke();
    g.strokeStyle = "#1aff1a";
    g.shadowColor = "#1aff1a";
    g.shadowBlur = 8;
    g.lineWidth = 2.5;
    g.beginPath();
    const mid = (h - 8) / 2;
    if (analyser && current) {
      analyser.getByteTimeDomainData(data);
      for (let i = 0; i < data.length; i += 4) {
        const x = (i / data.length) * (w - 10);
        const y = Math.max(2, Math.min(h - 10, mid + ((data[i] - 128) / 128) * mid * 3.2));
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    } else {
      for (let x = 0; x < w - 10; x += 3) {
        const y = mid + Math.sin(x / 14 + ms / 400) * mid * 0.55 * (x / w);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    }
    g.stroke();
    g.shadowBlur = 0;
    if (!reduce || current) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
