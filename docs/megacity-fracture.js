import * as T from "../map/vendor/three.js";
import { fracture, surface } from "../js/cities/megacity-terrain.js";
import { batch } from "./megacity-models.js";

const steel = [0x102332, 0x426078],
  rust = [0x382123, 0xb16036],
  cyan = [0x106b77, 0x68edff],
  gold = [0xeb863a, 0xffd899],
  chalk = [0x487486, 0xa4daca],
  ruin = [0x080b16, 0x29364b];
const liftX = 10403,
  liftZ = -1220;
export const levels = [
  [0, 180, "Street entrance"],
  [11, 70, "Lantern homes"],
  [21, -12, "Exchange"],
  [31, -98, "Last residences"],
  [51, -443, "Maintenance"],
  [75, -902, "Old avenue"],
];
export function descent(t) {
  t = T.MathUtils.clamp(t, 0, 86);
  const i = levels.findLastIndex(([at]) => t >= at);
  const [at, h] = levels[i],
    [end, to] = levels[i + 1] ?? [90, h];
  const progress = T.MathUtils.smoothstep(t, at + 4, end);
  return { height: h + (to - h) * progress, chapter: i };
}

function ledges(draw, center, side, base, rows, width) {
  const s = side ? -1 : 1;
  for (let k = 0; k < rows; k++) {
    const y = base - 82 * k;
    let prev;
    for (let n = -width; n <= width; n++) {
      const z = center + n * 31;
      const wall = fracture(z)[side];
      const seed = Math.abs(Math.sin(z * 22.9 + k * 28.4));
      const front = wall + s * (42 + seed * 20);
      const levels = 2 + Math.floor(4 * seed);
      const x = wall + s * 9;
      // Floors are keyed into the cliff, with a continuous outer gallery.
      draw.box(x, y - 3, z, 115, 3, 32, 0, steel);
      draw.box(wall + s * 24, y - 11, z, 9, 8, 3, 0, steel);
      for (const j of [-1, 1])
        draw.line([wall - s * 10, y - 34, z + j * 11], [wall + s * 61, y - 3, z + j * 11], 0x608397);
      const p = [wall + s * 58, y + 0.6, z];
      if (prev) {
        draw.line(prev, p, 0x92ebdf);
        draw.line([prev[0], y - 2, prev[2]], [p[0], y - 2, z], 0xea9359);
      }
      prev = p;
      if (center === liftZ && n === 0) {
        // Through-passage from the lift, with a sheltered waiting bay.
        for (const side of [-1, 1]) {
          draw.box(wall + 25, y, z + side * 12, 65, 7, 1, 0, steel);
          draw.box(wall + 27, y + 0.4, z + side * 10, 36, 0.65, 1.3, 0, rust);
          draw.box(wall + 38, y + 4, z + side * 11, 25, 0.46, 0.2, 0, gold);
        }
        draw.box(wall + 28, y + 7, z, 67, 1, 25, 0, steel);
        continue;
      }
      if (n % 7 === -4) {
        draw.box(front - s * 11, y, z, 10, 58, 8, 0, steel, 8);
        for (let i = 0; i < 3; i++)
          draw.box(front - s * 5, y + 2, z + 2 * i, 1, 47, 0.67, 0, i === 1 ? cyan : rust);
        continue;
      }
      for (let i = 0; i < levels; i++) {
        const h = y + 8 * i,
          u = front - s * (7 + 3 * (i % 2));
        draw.box(u - s * 28, h, z, 56, 7.9, 26, 0, i % 2 || seed < 0.3 ? steel : [0x172634, 0x786e6a]);
        draw.box(u + s * 1.7, h, z, 3.6, 0.37, 25, 0, steel);
        draw.line([u + s * 3.4, h + 1.46, z - 12], [u + s * 3.4, h + 1.46, z + 12], 0x93b0b1);
        for (let j = -2; j <= 2; j++) {
          const hot = Math.sin(n * 3.4 + i * 7 + j * 2 + k) > -0.06;
          draw.box(
            u,
            h + 2.4,
            z + j * 4.9,
            0.3,
            2.6,
            3.8,
            0,
            hot ? (seed > 0.46 ? gold : cyan) : [0x04131f, 0x365667],
          );
          draw.box(u + s * 3.4, h + 0.29, z + j * 5.85, 0.11, 1.25, 0.11, 0, chalk);
        }
      }
      draw.box(front - s * 15, y + levels * 8, z + 4, 8, 3.2, 9, 0, steel, 2);
      if (seed > 0.43) {
        draw.box(front - s * 2, y + 4, z - 10, 0.56, 13, 2.4, 0, rust);
        for (let j = 0; j < 4; j++)
          draw.box(front - s * 1.7, y + 5 + j * 3, z - 10, 0.27, 1.2, 1.85, 0, j === k ? gold : cyan);
      }
      if (seed > 0.74)
        draw.line(
          [front - s * 17, y + levels * 8, z + 5],
          [front - s * 17, y + levels * 8 + 16, z + 5],
          0x8ce8e2,
        );
    }
  }
}
function cables(g, z) {
  const [a, b] = fracture(z);
  for (let i = 0; i < 5; i++) {
    const h = -212 - i * 4;
    const cable = Array.from({ length: 49 }, (_, j) => {
      const t = j / 48;
      return [
        a - 32 + t * (b - a + 64),
        h - (410 + i * 7) * t * (1 - t) - 80 * t,
        z + i * 3 + 22 * Math.sin(Math.PI * t),
      ];
    });
    g.path(cable, i === 0 ? 0xd57642 : 0x517285);
    for (let j = 2; j < 48; j += 3) {
      const [x, y, u] = cable[j];
      if (!i) g.box(x, y - 16, u + 6, 2, 18, 16, 0, steel);
      g.line([x, y, u], [x, y - 12, u], 0x456a78);
    }
  }
}
function skeleton(g, z, y) {
  const [a, b] = fracture(z);
  for (const s of [1, -1]) {
    const bank = s === 1 ? a : b;
    const n = Math.floor(((b - a) * (s === 1 ? 0.43 : 0.28)) / 26);
    for (let i = 0; i < n; i++) {
      const x = bank + i * 26 * s;
      const h = y - i * i * 0.035 - (s === 1 ? 0 : 21);
      g.box(x, h - 2, z, 26.5, 2, 24, 0, ruin);
      for (const k of [-1, 1]) {
        g.box(x, h - 11, z + k * 10, 26, 1, 2, 0, steel);
        g.line([x - 13, h - 10, z + k * 10], [x + 13, h - 2, z + k * 10], 0x405a6c);
        g.box(x, h, z + k * 10, 0.35, 1.8, 0.35, 0, rust);
        if (i < n - 1) g.line([x, h + 1.8, z + k * 10], [x + 26 * s, h + 1.8, z + k * 10], 0x716865);
      }
      if (i % 3 === 0) g.box(x, h - 90, z, 6, 79, 15, 0, ruin);
      if (i === n - 1)
        for (let j = -7; j < 9; j += 2)
          g.line([x + s * 11, h - 1, z + j], [x + s * (21 + j), h - 9 - Math.abs(j * 2), z + j], 0x6e5042);
    }
  }
}
function lowerCity(g, center) {
  for (const side of [0, 1]) {
    const s = side ? -1 : 1;
    let last;
    for (let i = -12; i <= 12; i++) {
      const z = center + i * 38,
        x = fracture(z)[side],
        y = -902;
      const h = 28 + Math.sin(i * 3.71 + side) * 22;
      g.box(x + s * 12, y, z, 122, h, 31, 0, ruin, Math.floor(h / 6));
      g.box(x + s * 48, y - 4, z, 114, 4, 40, 0, ruin);
      if (i % 4 === 0) g.box(x + s * 46, y + h, z, 9, 11, 14, 0, ruin);
      const p = [x + s * 87, y + 0.2, z];
      if (last) g.line(last, p, 0x725338);
      last = p;
      for (let j = 0; j < 4; j++)
        g.box(x + s * 73, y + 7, z - 9 + j * 6, 0.46, 6, 3, 0, [0x040609, 0x1e313a]);
      if (i % 3 === 0) {
        g.box(x + s * 97, y, z, 0.62, 11, 0.62, 0, ruin);
        g.box(x + s * 94, y + 11, z, 6, 0.45, 0.6, 0, steel);
      }
      if (i % 2 === 0) {
        const down = 115 + 140 * Math.abs(Math.sin(i));
        g.box(x + s * 55, y - down, z, 6, down - 4, 7, 0, ruin);
        g.line([x + s * 55, y - down, z], [x + s * 61, -1470, z + 54], 0x122032);
      }
    }
  }
}

export function buildFracture() {
  const root = new T.Group();
  root.name = "The Fracture";
  const g = batch(root, true);
  // Leave the two surface crossings and the intermittent reconstruction clear.
  for (const [z, side, rows, w] of [
    [-5770, 1, 2, 6],
    [-4380, 0, 2, 5],
    [-2920, 1, 2, 6],
    [-1220, 0, 3, 12],
    [-1070, 1, 2, 9],
    [125, 1, 2, 4],
    [1790, 0, 2, 8],
    [2630, 1, 2, 7],
    [4040, 0, 2, 4],
  ]) {
    const top =
      z === liftZ
        ? 70
        : Math.min(
            ...Array.from({ length: 2 * w + 1 }, (_, i) => {
              const u = z + 31 * (i - w);
              return surface(fracture(u)[side], u).height;
            }),
          ) - 61;
    ledges(g, z, side, top, rows, w);
  }
  for (const z of [-5640, -3170, -1460, -995, 370, 1560, 2780, 4020]) cables(g, z);
  for (const z of [-4420, -1380, 1600, 3760]) skeleton(g, z, -555);
  lowerCity(g, liftZ);
  const x = liftX,
    z = liftZ;
  const entrance = fracture(z)[0] - 32;
  for (let i = 0; i < 90; i++) {
    const u = entrance - i * 0.66;
    g.box(u, 178 - i * 0.31, z, 0.68, 2, 13, 0, steel);
    if (i % 8 === 0)
      for (const side of [-1, 1]) g.box(u, 180 - i * 0.31, z + side * 6, 0.17, 1.6, 0.17, 0, cyan);
  }
  for (const d of [-1, 1]) {
    g.box(entrance + 5, 145, z + 6 * d, 4, 35, 3, 0, steel);
    g.line([entrance, 181.5, z + 6 * d], [entrance - 59, 153.8, z + 6 * d], 0x91efed);
  }
  for (const [, y] of levels) {
    const a = fracture(z)[0] - 32;
    g.box((a + x - 6) / 2, y - 2, z, x - 6 - a, 2, 15, 0, y < -500 ? ruin : steel);
    for (const side of [-1, 1]) {
      g.line([a, y + 1.4, z + side * 7], [x - 6, y + 1.4, z + side * 7], y < 0 ? 0x43667c : 0x99ffe8);
      g.box(x - 10, y, z + side * 7, 2, 4, 0.8, 0, y < -500 ? ruin : gold);
    }
    if (y > -500) {
      for (let i = 0; i < 10; i++) {
        for (const side of [-1, 1]) g.box(x - 12 - i * 7, y, z + side * 7, 0.21, 1.3, 0.21, 0, chalk);
        g.box(x - 13 - i * 7, y + 0.03, z, 1, 0.055, 0.6, 0, rust);
      }
    }
    if (y === -443) {
      g.box(x - 34, y - 5, z - 37, 49, 4.8, 64, 0, steel);
      for (const d of [-56, -14])
        for (const u of [-61, -14])
          g.line([x + u, y, z + d], [fracture(z + d)[0] - 8, -235, z + d], 0x98aebe);
      for (let j = 0; j < 6; j++) g.box(x - 42 + j * 4, y, z - 36, 3, 5, 16, 0, j === 1 ? rust : ruin);
    }
  }
  for (const s of [-1, 1]) {
    g.box(x, -925, z + s * 6, 0.66, 1120, 0.76, 0, steel);
    g.line([x, -1610, z + s * 6], [x, -925, z + s * 6], 0x132536);
    for (let i = 0; i < 55; i++) g.box(x, -901 + i * 20, z + s * 6, 1, 0.6, 1, 0, i % 5 ? steel : rust);
  }
  g.box(x, 194, z, 15, 4, 18, 0, steel);
  g.box(x, 198, z, 15, 0.52, 18, 0, gold);
  g.finish();
  const cabin = new T.Group(),
    c = batch(cabin, true);
  root.add(cabin);
  c.box(0, -1, 0, 12, 1, 11, 0, steel);
  c.box(0, 6, 0, 12, 0.6, 11, 0, steel);
  for (const k of [-1, 1]) {
    c.box(0, 5.56, 5.41 * k, 12, 0.39, 0.25, 0, gold);
    c.box(5.82, 0.38, 0, 0.24, 0.18, 10.8, 0, cyan);
    for (const j of [-1, 1]) c.box(k * 5.75, 0, j * 5.3, 0.45, 6, 0.43, 0, rust);
  }
  for (let i = -5; i <= 5; i++) {
    c.box(5.86, 0.01, i, 0.1, 1.64, 0.12, 0, chalk);
    c.box(5.9, 4.4, i, 0.21, 1.6, 0.16, 0, cyan);
  }
  c.box(5.86, 1.6, 0, 0.24, 0.16, 10.9, 0, gold);
  const gate = new T.Group(),
    shutter = batch(gate, true);
  shutter.box(-5.9, 0, 0, 0.22, 5.8, 10.9, 0, steel, 9);
  shutter.box(-5.76, 0.2, 0, 0.12, 0.23, 10, 0, gold);
  shutter.finish();
  cabin.add(gate);
  for (let i = 0; i < 5; i++) c.box(-5.6, 4.7, -4 + i * 2, 0.27, 0.93, 0.09, 0, cyan);
  c.finish();
  const lines = new T.Group(),
    l = batch(lines, true);
  root.add(lines);
  for (const side of [-1, 1]) l.box(0, 0, side * 3, 0.22, 1, 0.22, 0, chalk);
  l.finish();
  let watching = false,
    now = 0;
  function move(t) {
    const { height: y, chapter } = descent(t);
    const dwell = t - levels[chapter][0];
    const open = T.MathUtils.smoothstep(dwell, 0, 1) * (1 - T.MathUtils.smoothstep(dwell, 3, 4));
    gate.scale.y = 1 - 0.96 * open;
    gate.position.y = 5.8 * (1 - gate.scale.y);
    cabin.position.set(x, y, z);
    lines.position.set(x, y + 6.6, z);
    lines.scale.y = 194 - y - 6.6;
    return {
      chapter,
      status:
        (y > 0 ? "+" : "") +
        Math.round(y) +
        " m  ·  " +
        (t < levels[chapter][0] + 4 || chapter === 5 ? "At landing" : "Descending"),
    };
  }
  function step(seconds) {
    now = seconds;
    if (!watching) move(86 - Math.abs((seconds % 172) - 86));
  }
  const journey = {
    code: "L03",
    name: "Fracture lift",
    duration: 86,
    chapters: levels.map(([t, , label]) => [t, label]),
    set(t) {
      watching = true;
      return move(t);
    },
    release() {
      watching = false;
      step(now);
    },
    follow(t, aspect = 1.5) {
      const far = T.MathUtils.smoothstep(t, 34, 48) - T.MathUtils.smoothstep(t, 63, 75);
      return {
        x,
        y: cabin.position.y + 2.5,
        z,
        heading: 1.12 + 0.23 * Math.sin(t * 0.13),
        radius: (35 + 48 * far) * Math.max(1, 0.95 / aspect),
        polar: 1.26 - 0.15 * far,
      };
    },
  };
  step(0);
  return { root, cabin, step, journey };
}
