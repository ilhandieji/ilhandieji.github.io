// MAP tab easter egg: a rotating wireframe Earth. Real location: classified. Planet: confirmed.
const TILT = 0.41; // Earth's axial tilt, radians
const GRID = 15;   // degrees between grid lines

/** Very rough continent outlines (lon, lat) — just enough to recognise the planet. */
const LAND = [
  [[-168, 66], [-140, 70], [-95, 72], [-60, 60], [-55, 48], [-80, 25], [-97, 18], [-83, 9], [-105, 22], [-125, 40], [-150, 58]],
  [[-80, 10], [-50, 0], [-35, -8], [-40, -23], [-58, -38], [-70, -54], [-75, -40], [-72, -18], [-81, -4]],
  [[-10, 36], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [32, -28], [19, -35], [12, -18], [9, 4], [-8, 5], [-17, 15]],
  [[-10, 44], [0, 50], [10, 58], [30, 70], [60, 70], [100, 77], [140, 72], [170, 66], [160, 58], [140, 50], [122, 40], [120, 22], [105, 10], [80, 8], [72, 20], [56, 26], [48, 30], [36, 36], [26, 40], [12, 44], [-9, 39]],
  [[114, -22], [130, -12], [143, -11], [153, -28], [147, -38], [130, -32], [115, -34]],
];

export function initMap(canvas, clock) {
  const g = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let spin = 0, last = 0, visible = true;

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  const project = (lon, lat, r, cx, cy) => {
    const l = ((lon * Math.PI) / 180) + spin, p = (lat * Math.PI) / 180;
    let x = Math.cos(p) * Math.sin(l), y = Math.sin(p), z = Math.cos(p) * Math.cos(l);
    const y2 = y * Math.cos(TILT) - z * Math.sin(TILT), z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
    return { x: cx + x * r, y: cy - y2 * r, front: z2 > 0 };
  };

  const path = (points, r, cx, cy, close) => {
    let pen = false;
    g.beginPath();
    for (const [lon, lat] of points) {
      const p = project(lon, lat, r, cx, cy);
      if (!p.front) { pen = false; continue; }
      pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      pen = true;
    }
    if (close && pen) { const p = project(...points[0], r, cx, cy); if (p.front) g.lineTo(p.x, p.y); }
    g.stroke();
  };

  const draw = (ms) => {
    if (visible) {
      spin += reduce ? 0 : (ms - last) * 0.00012;
      const { width: w, height: h } = canvas, cx = w / 2, cy = h / 2, r = w * 0.36;
      g.clearRect(0, 0, w, h);
      g.shadowColor = "#1aff1a";
      g.shadowBlur = 6;
      g.strokeStyle = "rgba(26,255,26,0.9)";
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(26,255,26,0.22)";
      g.lineWidth = 1;
      for (let lat = -75; lat <= 75; lat += GRID) path(Array.from({ length: 73 }, (_, i) => [i * 5 - 180, lat]), r, cx, cy);
      for (let lon = -180; lon < 180; lon += GRID) path(Array.from({ length: 37 }, (_, i) => [lon, i * 5 - 90]), r, cx, cy);
      g.strokeStyle = "rgba(26,255,26,0.95)";
      g.lineWidth = 2;
      for (const shape of LAND) path(densify(shape), r, cx, cy, true);
      // the marker: "you are here" — somewhere on the visible side, which is always true
      const blink = Math.floor(ms / 500) % 2;
      g.fillStyle = "#1aff1a";
      if (blink) { g.beginPath(); g.moveTo(cx, cy - 10); g.lineTo(cx + 9, cy + 7); g.lineTo(cx - 9, cy + 7); g.fill(); }
      // moon
      const a = ms * 0.0004;
      g.beginPath(); g.arc(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 0.35, 6, 0, Math.PI * 2); g.stroke();
      g.shadowBlur = 0;
    }
    last = ms;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  const tick = () => clock.forEach((el) => (el.textContent = new Date().toLocaleTimeString(document.documentElement.lang, { hour: "2-digit", minute: "2-digit" })));
  tick();
  setInterval(tick, 15000);
}

/** Adds points between outline vertices so the curves follow the sphere. */
function densify(points, step = 4) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const [a, b] = [points[i], points[(i + 1) % points.length]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
