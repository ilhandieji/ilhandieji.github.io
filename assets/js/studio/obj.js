export function parseOBJ(text) {
  const vertices = [],
    normals = [],
    faces = [],
    groups = new Map();
  let group = "";
  const idx = (v, list) => list[+v < 0 ? list.length + +v : +v - 1];
  const lo = [Infinity, Infinity, Infinity],
    hi = lo.map((n) => -n);
  for (const line of text.split("\n")) {
    const [type, ...args] = line.split("#")[0].trim().split(/\s+/);
    if (type === "g" || type === "o") group = args[0] || "";
    if (type === "v" || type === "vn") {
      const v = args.slice(0, 3).map(Number);
      if (v.length !== 3 || !v.every(Number.isFinite))
        throw Error("Invalid vector");
      if (type === "vn") normals.push(v);
      else {
        vertices.push(v);
        v.forEach((n, i) => {
          lo[i] = Math.min(lo[i], n);
          hi[i] = Math.max(hi[i], n);
        });
      }
    }
    if (type !== "f") continue;
    if (args.length !== 3) throw Error("Triangulate the OBJ");
    if (!groups.has(group)) groups.set(group, groups.size);
    const points = args.map((a) => {
      const [v, , vn] = a.split("/");
      return [idx(v, vertices), idx(vn, normals)];
    });
    faces.push({ points, group });
  }
  if (!faces.length) throw Error("Empty OBJ");
  const center = lo.map((x, i) => (x + hi[i]) / 2);
  const size = Math.max(...hi.map((x, i) => x - lo[i])) / 2;
  if (!size) throw Error("Zero extent");
  const data = [];
  for (const { points, group } of faces) {
    const [[p], [q], [r]] = points,
      a = q.map((v, i) => v - p[i]),
      b = r.map((v, i) => v - p[i]);
    const cross = a.map(
      (_, i) =>
        a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3],
    );
    const length = Math.hypot(...cross);
    if (!length) continue;
    const normal = cross.map((x) => x / length);
    const layer =
      groups.size === 1 ? 0 : groups.get(group) / (groups.size - 1) - 0.5;
    for (const [v, n] of points)
      data.push(
        ...v.map((x, i) => (x - center[i]) / size),
        ...(n || normal),
        layer,
        group.includes("_light") ? 1 : 0,
      );
  }
  if (!data.length) throw Error("Degenerate mesh");
  return new Float32Array(data);
}
