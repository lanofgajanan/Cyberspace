import { batch, street } from "./megacity-models.js";
import { surface, channel } from "../js/cities/megacity-terrain.js";

const steel = [0x172e38, 0x668e97],
  gilt = [0x59432c, 0xffdf93],
  glass = [0x144147, 0x81f4eb];
export function walkway(draw, [x, y, z], [u, h, v], w) {
  const a = Math.atan2(v - z, u - x),
    dx = (Math.sin(a) * w) / 2,
    dz = (-Math.cos(a) * w) / 2;
  const p = [x + dx, y, z + dz],
    q = [u + dx, h, v + dz],
    r = [u - dx, h, v - dz],
    s = [x - dx, y, z - dz];
  draw.quad(p, q, r, s, 0x63432a);
  draw.line(p, q, 0xffd68e);
  draw.line(r, s, 0xffd68e);
}
export function drawEntrance(lower, deck, { x, z, bearing: a, angle, node }) {
  const c = Math.cos(a),
    s = Math.sin(a),
    foot = surface(x, z).height - 4;
  const floor = Math.max(node.y, foot + 5);
  walkway(lower, [node.x, node.y + 0.3, node.z], [x, floor, z], 13);
  lower.box(x, foot, z, 20, street - foot, 20, a, steel, 8);
  for (const sign of [-1, 1]) {
    lower.box(x - sign * 8 * s, floor, z + sign * 8 * c, 21, street - floor + 5, 3, a, glass);
    lower.line(
      [x - 10.6 * c - sign * 6 * s, floor, z - 10.6 * s + sign * 6 * c],
      [x - 10.6 * c - sign * 6 * s, street, z - 10.6 * s + sign * 6 * c],
      0xffde84,
    );
  }
  for (const y of [floor, street]) {
    lower.box(x, y - 1.3, z, 26, 1.3, 26, a, gilt);
    lower.box(x, y + 7, z, 25, 1, 24, a, glass);
  }
  const at = (t) => [1478 * Math.cos(t), street + 0.6, 1478 * Math.sin(t)];
  walkway(deck, [x, street + 0.5, z], at(a), 20);
  const count = Math.ceil(Math.abs(angle - a) * 60);
  for (let i = 0; i < count; i++)
    walkway(deck, at(a + ((angle - a) * i) / count), at(a + ((angle - a) * (i + 1)) / count), 20);
  walkway(deck, at(angle), [400 * Math.cos(angle), street + 0.65, 400 * Math.sin(angle)], 20);
}

// The painted crescent and constellations are attached to the lower skin of
// the garden. They never follow the camera or appear in the open sky.
export function paintSky(deck) {
  const star = (x, z, r) => {
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 4,
        dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      deck.line([x - dx, 184.4, z - dz], [x + dx, 184.4, z + dz], 0xffdc98);
    }
  };
  for (let i = 0; i < 130; i++) {
    const r = 310 * Math.sqrt((i + 1) / 130),
      a = i * 2.39996;
    star(r * Math.cos(a), r * Math.sin(a), 1 + (i % 5) * 0.55);
  }
  for (const bend of [42, 19]) {
    const arc = Array.from({ length: 49 }, (_, i) => [
      14 + bend * Math.sin((i * Math.PI) / 48),
      184.4,
      56 + 42 * Math.cos((i * Math.PI) / 48),
    ]);
    deck.path(arc, 0xffdb9c);
  }
  for (const [x, z] of [
    [-112, 55],
    [77, -100],
    [-60, -168],
  ]) {
    const points = [
      [0, 0],
      [20, -26],
      [56, -18],
      [69, 13],
      [97, 29],
      [115, 5],
    ].map(([u, v]) => [x + u, 184.4, z + v]);
    deck.path(points, 0x659bab);
    for (const [u, , v] of points) star(u, v, 5);
  }
}

const brick = [
  [0x413231, 0xbe8d71],
  [0x353437, 0xb7997a],
  [0x4b3327, 0xe4ae78],
  [0x2d373b, 0x8badaf],
];
const fabric = [
  [0xa4482b, 0xff985b],
  [0x976129, 0xffca79],
  [0x28726d, 0x90e8d4],
  [0x873a32, 0xff9076],
];
export function drawBuildings(group, buildings) {
  // Bound the size of the JS scratch arrays while retaining large render batches.
  for (let start = 0; start < buildings.length; start += 350) {
    const draw = batch(group);
    for (const building of buildings.slice(start, start + 350)) {
      const {
        lot: { x, z, w, d, market },
        floor,
        foot,
        floors,
        angle,
        variation: v,
        front,
      } = building;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const p = (u, y, b) => [x + u * c - b * s, floor + y, z + u * s + b * c];
      const h = floors * 4,
        face = brick[v % 4],
        awning = fabric[(v >> 2) % 4];
      const box = (u, y, b, width, height, depth, color) => {
        const [a, level, k] = p(u, y, b);
        draw.box(a, level, k, width, height, depth, angle, color);
      };
      box(0, foot - floor, 0, w, floor - foot, d, steel);
      box(0, 0, 0, w, h, d, face);
      if (v % 3) box(-w * 0.19, h, -d * 0.18, w * 0.37, 2 + (v % 3), d * 0.28, face);
      const f = d / 2 + 0.12;
      const distance = Math.hypot(front.x - x, front.z - z);
      const road = distance - building.curb + 0.2;
      const rise = front.y - floor + 0.14;
      if (market) {
        const half = w * 0.5;
        const left = p(-half, rise, road),
          right = p(half, rise, road);
        draw.quad(p(-half, 0.05, f), p(half, 0.05, f), right, left, 0x283239);
        for (const sign of [-1, 1]) {
          const u = half * sign;
          draw.quad(p(u, 0.05, f), p(u, rise, road), p(u, rise - 4, road), p(u, -5, f), 0x171e25);
          draw.line(p(u * 0.36, 0.12, f), p(u * 0.36, rise + 0.1, road), 0x967459);
        }
        draw.line(left, right, 0xe0ad77);
      } else walkway(draw, p(0, 0.1, f), p(0, rise, road), 2.8);
      for (let level = 1; level < floors; level++) {
        const y = 4 * level + 1.4;
        const a = -w * 0.38,
          b = w * 0.38;
        draw.quad(p(a, y, f), p(a, y + 1.65, f), p(b, y + 1.65, f), p(b, y, f), 0x0e1a20);
        for (let j = 0; j < 4; j++) {
          const u = a + (j * (b - a)) / 4;
          draw.line(
            p(u, y + 0.3, f + 0.12),
            p(u + w * 0.15, y + 0.3, f + 0.12),
            (v + j + level) % 3 ? 0xfab36c : 0x68959a,
          );
        }
      }
      if (market) {
        // Recessed shop, striped cloth canopy, counter and hanging sign.
        draw.quad(p(-w * 0.44, 0, f), p(-w * 0.44, 3.6, f), p(w * 0.44, 3.6, f), p(w * 0.44, 0, f), 0x151e22);
        for (let j = 0; j < 6; j++) {
          const u = w * (j / 6 - 0.5),
            k = u + w / 6;
          draw.quad(p(u, 4, f), p(k, 4, f), p(k, 3, f + 3.3), p(u, 3, f + 3.3), j % 2 ? awning[0] : 0xd7ad7b);
        }
        draw.line(p(-w / 2, 3, f + 3.3), p(w / 2, 3, f + 3.3), awning[1]);
        for (const sign of [-1, 1]) {
          const u = w * 0.455 * sign;
          draw.line(p(u, 0.1, f), p(u, 4, f), 0xffde9d);
          draw.line(p(u, 3, f + 3.3), p(u, 5.3, f), 0xaa8970);
          draw.line(p(u * 0.35, 0.1, f + 0.1), p(u * 0.35, 3.5, f + 0.1), 0xd79861);
          draw.line(p(u * 0.36, 2.9, f + 0.18), p(u * 0.91, 2.9, f + 0.18), 0xffdb8f);
        }
        box(w * 0.27, 0, f + 1, w * 0.34, 1.2, 1.55, awning);
        for (let j = 0; j < 4; j++) {
          const u = w * (0.12 + 0.08 * j);
          const y = 1.3 + ((v + j) % 4) * 0.12;
          draw.quad(
            p(u, 1.2, f + 1.5),
            p(u + 0.06 * w, 1.2, f + 1.5),
            p(u + 0.06 * w, y, f + 1.5),
            p(u, y, f + 1.5),
            j % 2 ? 0xffc771 : 0xd66338,
          );
        }
        if (v % 2) {
          const edge = f + 1.1;
          draw.quad(
            p(-w * 0.48, 4, f),
            p(-w * 0.48, 4, edge),
            p(w * 0.48, 4, edge),
            p(w * 0.48, 4, f),
            0x684836,
          );
          for (let j = -3; j <= 3; j++) draw.line(p(w * 0.15 * j, 4, edge), p(w * 0.15 * j, 5, edge), 0xffc27e);
          draw.line(p(-w * 0.45, 5, edge), p(w * 0.45, 5, edge), 0xf2b275);
        }
        box(-w * 0.4, 4.8, f + 1.1, 0.48, 3.1, 2.3, awning);
        for (let j = 0; j < 3; j++)
          draw.line(
            p(-w * 0.4 - 0.26, 5.35 + j * 0.9, f + 0.35),
            p(-w * 0.4 - 0.26, 5.35 + j * 0.9, f + 2),
            0xffebb9,
          );
      } else {
        box(0, 3.4, f + 0.45, w * 0.42, 0.42, 1.8, face);
        if (Math.abs(x - channel(z)) < 460) {
          const side = (channel(z) - x) * s < 0 ? 1 : -1;
          for (let y = 4; y < h; y += 8) {
            const edge = side * (f + 2);
            draw.quad(
              p(-w * 0.46, y, side * f),
              p(w * 0.46, y, side * f),
              p(w * 0.46, y, edge),
              p(-w * 0.46, y, edge),
              face[0],
            );
            draw.line(p(-w * 0.46, y + 1, edge), p(w * 0.46, y + 1, edge), 0xf4b170);
          }
        }
      }
    }
    draw.finish();
  }
}
