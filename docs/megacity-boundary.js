import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { surface, pit } from "../js/cities/megacity-terrain.js";

const rib = [0x112336, 0x4c7686],
  dark = [0x030916, 0x243441],
  hot = [0xad441d, 0xff9b3b],
  red = [0x370410, 0x982d39];
const ring = (r, h, ox = 0, oz = 0) =>
  Array.from({ length: 81 }, (_, j) => {
    const a = (j * Math.PI) / 40;
    return [ox + r * Math.cos(a), h, oz + r * Math.sin(a)];
  });
function excavation(root) {
  const base = new T.Group();
  base.name = "Extraction bore";
  root.add(base);
  base.position.set(pit.x, 0, pit.z);
  const g = batch(base, true),
    r = pit.radius;
  for (let floor = 0; floor < 8; floor++) {
    const y = 81 - 64 * floor;
    const outer = ring(r + 2, y),
      inner = ring(r - 13, y);
    for (let i = 0; i < 80; i++) {
      g.quad(outer[i], outer[i + 1], inner[i + 1], inner[i], floor === 0 ? 0x1e3b43 : 0x081122);
      const [x, h, z] = outer[i],
        [u, , v] = outer[i + 1];
      g.quad(outer[i], outer[i + 1], [u, h - 69, v], [x, h - 69, z], floor % 2 ? 0x050810 : 0x0a1020);
      if (i % 4 === 0) g.box(x * 0.95, h - 60, z * 0.95, 2.3, 60, 2.3, 0, rib);
      if (i % 2 === 1) g.line(inner[i], inner[i + 1], floor > 4 ? 0x183443 : 0xe88639);
    }
    g.path(inner, floor > 3 ? 0x244559 : 0x92cadc);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.cos(a),
      z = Math.sin(a);
    g.box(x * 150, 22, z * 150, 28, 60, 35, a, rib, 5);
    g.box(x * 150, 82, z * 150, 30, 3, 39, a, hot);
    for (const s of [-1, 1]) {
      const u = x * 151 - z * 12 * s,
        v = z * 151 + x * 12 * s;
      g.box(u, 85, v, 3, 44, 3, a, rib);
      g.line([u, 129, v], [x * 40 - z * s * 3, 90, z * 40 + x * s * 3], 0xffbf86);
    }
    g.box(x * 91, 86, z * 91, 127, 5, 10, a, rib);
    g.box(x * 90, 91, z * 90, 124, 1, 2, a, hot);
    g.box(x * 31, -540, z * 31, 3, 631, 3, a, dark, 21);
  }
  g.finish();
  const rotor = new T.Group(),
    m = batch(rotor, true);
  for (const h of [64, 70, 78, 89]) m.path(ring(26, h), 0x84fff4);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    m.box(Math.cos(a) * 25, 63, Math.sin(a) * 25, 4, 27, 2, a, i % 4 ? rib : hot);
  }
  m.finish();
  base.add(rotor);
  const dust = new T.BufferGeometry();
  const size = 1300,
    points = new Float32Array(size * 3);
  dust.setAttribute("position", new T.BufferAttribute(points, 3));
  const stream = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0x63fff1, size: 0.83, transparent: true, opacity: 0.8 }),
  );
  stream.frustumCulled = false;
  base.add(stream);
  return (t) => {
    rotor.rotation.y = t * 0.24;
    for (let i = 0; i < size; i++) {
      const a = i * 5.31 + t * 0.26,
        r = 4 + (15 * ((i * 37) % 73)) / 73;
      points[3 * i] = Math.cos(a) * r;
      points[3 * i + 1] = 91 - 570 * ((1 + ((i * 0.618 - t * (0.05 + 0.008 * (i % 4))) % 1)) % 1);
      points[3 * i + 2] = Math.sin(a) * r;
    }
    dust.attributes.position.needsUpdate = true;
  };
}

export function buildBoundary() {
  const root = new T.Group(),
    g = batch(root, true);
  const updatePit = excavation(root);
  const xyz = [];
  for (const [x, z, angle] of [
    [13950, 4100, 0],
    [-14000, 8300, Math.PI],
    [3200, -13920, -Math.PI / 2],
    [-5310, 13900, Math.PI / 2],
  ]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const at = (d, v) => [x + c * d - s * v, z + s * d + c * v];
    const roadY = Math.max(...Array.from({ length: 8 }, (_, i) => surface(...at(i * 105, 0)).height)) + 62;
    for (let i = -3; i < 10; i++) {
      const [u, v] = at(i * 104, 0);
      if (i !== 2 && i !== 6 && i !== 8) {
        g.box(u, roadY - 5, v, 104, 5, 32, angle, dark);
        g.box(u, roadY - 252, v, 10, 247, 14, angle, rib);
        for (let j = -2; j <= 2; j++) g.box(u + c * j * 18, roadY, v + s * j * 18, 8, 0.26, 1.5, angle, hot);
      }
      for (const sign of [-1, 1]) {
        const [a, b] = at(i * 104, sign * (116 + 58 * Math.cos(i * 7)));
        const base = surface(a, b).height - 35;
        const h = 104 + 155 * Math.abs(Math.sin(i * 1.43 + sign));
        if (i < 6) g.box(a, base, b, 79, h, 83, angle, dark, 5);
        for (let k = 0; k < 8; k++) {
          const shift = (i + 4) * k;
          if (k % 3 !== 0)
            g.box(a + c * shift, base + h + k * 9, b + s * shift, 65, 4, 72, angle, k === 1 ? red : rib);
        }
        for (let j = 0; j < 180; j++) {
          const [u, v] = at(i * 104 + Math.sin(j * 76) * 60, sign * (75 + 160 * Math.sin(j * 2.8)));
          xyz.push(u, base + h + (j % 64) * 2, v);
        }
      }
    }
  }
  g.finish();
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  root.add(new T.Points(geo, new T.PointsMaterial({ color: 0x608997, size: 1.5 })));
  const veil = new T.Group(),
    wall = batch(veil, true);
  for (let i = -64; i <= 64; i++) {
    const z = 4100 + i * 32;
    wall.line([14992, 400, z], [14992, 1850 + 220 * Math.sin(i), z], i % 5 ? 0x48111f : 0xc9354b);
    wall.box(14992, 760, z, 1, 48, 6, 0, red);
  }
  for (let i = 0; i <= 13; i++) wall.line([14992, 900 + i * 45, 2052], [14992, 900 + i * 45, 6148], 0x421320);
  wall.finish();
  root.add(veil);
  // Behind the fence only a few interrupted contours can ever be seen.
  const trace = new T.Group(),
    ink = batch(trace, true);
  for (let k = -5; k < 6; k++) {
    const pts = Array.from({ length: 44 }, (_, i) => [
      15400 + k * 13,
      1160 - k * k * 5 + 120 * Math.sin(i * 0.13),
      i * 13,
    ]);
    ink.path(pts, 0xd92a42);
  }
  ink.finish();
  root.add(trace);
  function step(t, eye) {
    const u = t % 58;
    trace.visible = u < 12;
    trace.position.z = 5000 - 220 * u;
    trace.position.y = 48 * Math.sin(u * 0.4);
    if (!eye || Math.hypot(eye.x - pit.x, eye.z - pit.z) < 4500) updatePit(t);
  }
  step(0);
  return { root, step, trace };
}
