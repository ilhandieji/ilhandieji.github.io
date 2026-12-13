// Avatar: shows the images in [data-avatar] (tinted green by avatar.css) and animates them:
// pose cycling with a CRT flicker, next pose on hover/tap, and an occasional glitch.
// Falls back to the robot when no image loads.
const CYCLE_MS = 5200;
const GLITCH_MIN_MS = 6000;
const GLITCH_SPREAD_MS = 6000;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const loads = (img) => img.decode().then(() => true, () => false);

function restart(figure, cls) {
  figure.classList.remove(cls);
  void figure.offsetWidth;
  figure.classList.add(cls);
}

async function setupFigure(figure) {
  const poses = [...figure.querySelectorAll("[data-pose]")];
  const ok = await Promise.all(poses.map(loads));
  poses.filter((_, i) => !ok[i]).forEach((img) => img.remove());
  const available = poses.filter((_, i) => ok[i]);
  if (!available.length) return false;
  figure.style.setProperty("--mask", `url("${available[0].currentSrc || available[0].src}")`);
  let at = 0;
  const showPose = (index) => {
    at = (index + available.length) % available.length;
    available.forEach((img, i) => (img.hidden = i !== at));
    restart(figure, "is-switching");
  };
  showPose(0);
  figure.hidden = false;
  // tap on touch screens = the same hop as hover
  figure.addEventListener("click", () => restart(figure, "is-poked"));
  if (available.length > 1) {
    figure.addEventListener("pointerenter", () => showPose(at + 1));
    figure.addEventListener("click", () => showPose(at + 1));
    if (!reduced()) setInterval(() => figure.offsetParent && showPose(at + 1), CYCLE_MS);
  }
  return true;
}

/** `figures` is a live list: figures join it once their image has loaded. */
function glitchLoop(figures) {
  if (reduced()) return;
  const tick = () => {
    figures.filter((f) => f.offsetParent).forEach((f) => restart(f, "is-glitch"));
    setTimeout(tick, GLITCH_MIN_MS + Math.random() * GLITCH_SPREAD_MS);
  };
  setTimeout(tick, GLITCH_MIN_MS);
}

export function initAvatar() {
  const figures = [...document.querySelectorAll("[data-avatar]")];
  const live = [];
  // Each figure is handled on its own: a lazy image in a hidden panel only loads when that panel opens.
  figures.forEach((figure, i) => {
    setupFigure(figure).then((ok) => {
      if (!ok) return figure.remove();
      live.push(figure);
      if (i === 0) document.querySelectorAll("[data-avatar-fallback]").forEach((el) => (el.hidden = true));
    });
  });
  glitchLoop(live);
}
