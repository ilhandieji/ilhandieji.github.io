// Sweep chamfered contours into separate metal and luminous layers.
import { writeFileSync } from "node:fs";
let obj = "# ID. / Ilhan Dieji\n",
  count = 0;
function ring(points, z) {
  return points.map(([x, y]) => {
    obj += "v " + [x, y, z].map((n) => Number(n.toFixed(5))).join(" ") + "\n";
    return ++count;
  });
}
function join(a, b, flip = false) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    const [p, q, r, s] = flip
      ? [a[j], a[i], b[i], b[j]]
      : [a[i], a[j], b[j], b[i]];
    obj += "f " + p + " " + q + " " + r + "\nf " + r + " " + s + " " + p + "\n";
  }
}
function outline(d, hole, t) {
  const w = hole ? -t : t;
  if (!d)
    return [
      [-1.42 + t, -1 + t],
      [-0.91 - t, -1 + t],
      [-0.91 - t, 1 - t],
      [-1.42 + t, 1 - t],
    ];
  const radius = (hole ? 0.45 : 1) - w,
    left = (hole ? -0.14 : -0.69) + w;
  return [
    [left, -radius],
    ...Array.from({ length: 41 }, (_, i) => {
      const a = Math.PI * (i / 40 - 0.5);
      return [0.28 + radius * Math.cos(a), radius * Math.sin(a)];
    }),
    [left, radius],
  ];
}
function part(d, name, back, front, b) {
  obj += "g " + (d ? "D" : "I") + "_" + name + "\n";
  let prev, inner;
  const steps = [
    [b, back],
    [b * 0.28, back + b * 0.28],
    [0, back + b],
    [0, front - b],
    [b * 0.28, front - b * 0.28],
    [b, front],
  ];
  for (const [t, z] of steps) {
    const a = ring(outline(d, false, t), z),
      h = d && ring(outline(d, true, t), z);
    if (prev) {
      join(prev, a);
      if (d) join(inner, h, true);
    }
    if (z === front || z === back) {
      if (d) join(a, h, z === back);
      else {
        const [p, q, r, s] = z === front ? a : a.reverse();
        obj +=
          "f " + p + " " + q + " " + r + "\nf " + r + " " + s + " " + p + "\n";
      }
    }
    prev = a;
    inner = h;
  }
}
for (const d of [false, true]) {
  part(d, "base", -0.47, -0.24, 0.037);
  part(d, "light", -0.226, -0.185, 0.009);
  part(d, "core", -0.17, 0.04, 0.026);
  part(d, "light2", 0.052, 0.079, 0.008);
  part(d, "face", 0.093, 0.47, 0.045);
}
writeFileSync("assets/models/id.obj", obj);
