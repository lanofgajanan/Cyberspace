import { batch } from "./megacity-models.js";

// The deck follows the surveyed elevation at each landing. The central
// span hangs from twin cables over a pair of inclined portal towers.
export function landingBridge(group, { from, to }) {
  const draw = batch(group),
    dx = to.x - from.x,
    dz = to.z - from.z;
  const length = Math.hypot(dx, dz),
    angle = Math.atan2(dz, dx);
  const steel = [0x152e39, 0x79b7c2],
    light = [0x496674, 0xb8ffef];
  const point = (t, v, h = 0) => [
    from.x + dx * t - (v * dz) / length,
    from.y + (to.y - from.y) * t + 17 * Math.sin(Math.PI * t) + h,
    from.z + dz * t + (v * dx) / length,
  ];
  const pylons = [0.26, 0.72];
  for (let i = 0; i < 144; i++) {
    const a = i / 144,
      b = (i + 1) / 144;
    draw.quad(point(a, -14), point(a, 14), point(b, 14), point(b, -14), 0x213846);
    draw.line(point(a, 0, 0.15), point(b, 0, 0.15), 0xffc68c);
    for (const side of [-1, 1]) {
      const v = 14 * side;
      draw.quad(point(a, v), point(b, v), point(b, v, -5), point(a, v, -5), 0x142730);
      draw.line(point(a, v), point(b, v), 0xd6fffb);
      draw.line(point(a, v, -5), point(b, v, -5), 0x619daa);
      draw.line(point(a, v, i % 2 ? -5 : 0), point(b, v, i % 2 ? 0 : -5), 0x46758a);
      if (i % 2 === 0) draw.line(point(a, v / 2, 0.2), point(b, v / 2, 0.2), 0x7ec4ca);
    }
  }
  for (const t of [0.065, 0.13, 0.875, 0.94, ...pylons]) {
    const tall = pylons.includes(t);
    const [x, y, z] = point(t, 0);
    draw.box(x, -6, z, tall ? 34 : 10, y - 4, tall ? 60 : 12, angle, steel);
    draw.box(x, y - 10, z, tall ? 37 : 14, 5, tall ? 62 : 28, angle, light);
    if (!tall) continue;
    for (const h of [64, 139, 175]) draw.box(...point(t, 0, h), 9, 6, h === 64 ? 42 : 35, angle, light);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        const v = side * (23 - k * 0.65);
        draw.box(...point(t, v, k * 19 - 5), 16 - k * 0.67, 19, 8, angle, steel, 2);
        draw.line(point(t - 0.004, v, k * 19 - 5), point(t - 0.004, v, k * 19 + 14), 0xa2fff6);
      }

      draw.box(...point(t, side * 17, 185), 5, 10, 5, angle, [0xd76c45, 0xff965c]);
    }
  }
  for (const side of [-1, 1]) {
    for (const [a, b, h1, h2, sag] of [
      [0, 0.26, 1, 182, 41],
      [0.26, 0.72, 182, 182, 153],
      [0.72, 1, 182, 1, 41],
    ]) {
      let last;
      for (let i = 0; i <= 52; i++) {
        const s = i / 52,
          t = a + (b - a) * s,
          h = (1 - s) * h1 + s * h2 - 4 * s * (1 - s) * sag;
        const top = point(t, side * 17, h);
        if (last) draw.line(last, top, 0xc8ffff);
        if (i % 2 === 1) draw.line(top, point(t, side * 14), 0x7dc4cd);
        last = top;
      }
    }
  }
  draw.finish();
}
