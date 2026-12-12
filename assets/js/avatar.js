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
  let at = 0;
  const showPose = (index) => {
    at = (index + available.length) % available.length;
    available.forEach((img, i) => (img.hidden = i !== at));
    restart(figure, "is-switching");
  };
  showPose(0);
  figure.hidden = false;
  if (available.length > 1) {
    figure.addEventListener("pointerenter", () => showPose(at + 1));
    figure.addEventListener("click", () => showPose(at + 1));
    if (!reduced()) setInterval(() => figure.offsetParent && showPose(at + 1), CYCLE_MS);
  }
  return true;
}

function glitchLoop(figures) {
  if (reduced()) return;
  const tick = () => {
    figures.filter((f) => f.offsetParent).forEach((f) => restart(f, "is-glitch"));
    setTimeout(tick, GLITCH_MIN_MS + Math.random() * GLITCH_SPREAD_MS);
  };
  setTimeout(tick, GLITCH_MIN_MS);
}

export async function initAvatar() {
  const figures = [...document.querySelectorAll("[data-avatar]")];
  const results = await Promise.all(figures.map(setupFigure));
  if (results[0]) document.querySelectorAll("[data-avatar-fallback]").forEach((el) => (el.hidden = true));
  figures.forEach((f, i) => { if (!results[i]) f.remove(); });
  glitchLoop(figures.filter((_, i) => results[i]));
}
