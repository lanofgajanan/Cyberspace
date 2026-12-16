import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { point, localBox, orange, steel, gold } from "./megacity-freight-track.js";
import { surface, groundAt } from "../js/cities/megacity-terrain.js";

const cold = [0x155056, 0x6fe9d1],
  dark = [0x0b1921, 0x475f69];
const TAU = 2 * Math.PI;
function drum(draw, f, x, y, z, r, h, top, palette) {
  const P = (angle, height, radius) =>
    point(f, x + radius * Math.cos(angle), height, z + radius * Math.sin(angle));
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16,
      b = ((i + 1) * TAU) / 16;
    const p = P(a, y, r),
      q = P(b, y, r),
      u = P(a, y + h, top),
      v = P(b, y + h, top);
    draw.quad(p, q, v, u, palette[0], 0.7 + 0.3 * Math.sin(a));
    draw.line(u, v, palette[1]);
    draw.line(p, q, palette[1]);
    if (i % 2 === 0) draw.line(p, u, palette[1]);
  }
}

function works(draw, f, id, streams, hoists) {
  const box = localBox(draw, f),
    at = (...a) => point(f, ...a);
  const theme = [cold, gold, orange][id];
  const floor = -4;
  box(0, -10, 0, 1130, 6, 416, dark);
  for (let u = -510; u <= 510; u += 85) {
    for (const side of [-186, -84, 84, 186]) {
      const [x, , z] = at(u, 0, side),
        foot = surface(x, z).height - f.y - 10;
      if (foot < -10) box(u, foot, side, 12, -10 - foot, 12, steel);
    }
  }
  for (const v of [-197, -116, -36, -6, 6, 27, 105, 198])
    draw.line(at(-560, -3.7, v), at(560, -3.7, v), v === 6 || v === -6 ? 0xffbc72 : 0x4396a3);
  // Repeating portal cranes leave a clear train envelope underneath.
  for (const u of [-392, -200, -8, 184, 376]) {
    for (const v of [-29, 31]) {
      for (const d of [-6, 6]) box(u + d, floor, v, 2, 41, 3, theme);
      for (let y = 0; y < 32; y += 8) {
        draw.line(at(u - 6, y, v), at(u + 6, y + 8, v), theme[1]);
        draw.line(at(u + 6, y, v), at(u - 6, y + 8, v), theme[1]);
      }
    }
    for (const d of [-6, 6]) box(u + d, 36, 0, 3, 4, 86, theme);
    box(u + 6, 29, 24, 6, 7, 7, steel);
    box(u + 6, 32, 24, 6.4, 2, 7.4, cold);
    const crane = new T.Group(),
      parts = batch(crane);
    parts.box(0, 34, 0, 16, 2, 5, 0, orange);
    parts.box(0, 0, 0, 12, 1, 3, 0, gold);
    for (const x of [-5, 5]) parts.line([x, 0, 0], [x, 34, 0], 0xffdb96);
    parts.finish();
    hoists.push({ crane, f, u });
  }
  for (let j = 0; j < 7; j++) {
    const u = -450 + j * 150;
    // Above-ground feed conduit connecting the machines.
    box(u, 14, -123, 151, 5, 5, steel);
    box(u, 14, -109, 151, 3, 3, theme);
    for (const v of [-123, -109]) box(u, 1, v, 4, 18, 7, theme);
    if (id === 0) {
      // Open extraction headframes. The raw point cloud rises inside them.
      const h = 92 + 38 * Math.sin(j * 1.6) + j * 6;
      drum(draw, f, u, -4, -158, 36, 15, 30, steel);
      for (const x of [-18, 18])
        for (const v of [-18, 18]) {
          box(u + x, 8, -158 + v, 3, h, 3, steel);
          for (let y = 9; y < h - 12; y += 19) {
            draw.line(at(u + x, y, -158 + v), at(u - x, y + 19, -158 + v), cold[1]);
            draw.line(at(u + x, y, -158 + v), at(u + x, y + 19, -158 - v), cold[1]);
          }
        }
      for (let y = 8; y < h; y += 23) drum(draw, f, u, y, -158, 16, 2, 16, cold);
      box(u, h + 8, -158, 49, 7, 49, cold);
      box(u, h + 15, -158, 16, 8, 24, steel);
      box(u, h + 4, -128, 6, 4, 57, steel);
      box(u, 12, -101, 5, h - 7, 5, steel);
      streams.push({ origin: at(u, 8, -158), height: h, r: 10, hot: false });
    } else if (id === 1) {
      box(u, floor, -154, 121, 58, 62, steel, 5);
      for (let k = -48; k <= 48; k += 16) box(u + k, 54, -154, 10, 7, 64, dark);
      for (let k = -44; k <= 44; k += 22) box(u + k, 0, -122, 12, 20, 1, theme);
    } else {
      const h = 80 + 26 * Math.cos(j * 2);
      drum(draw, f, u, floor, -156, 42, 35, 33, steel);
      drum(draw, f, u, 31, -156, 33, h - 31, 20, orange);
      drum(draw, f, u, h, -156, 21, 6, 21, gold);
      box(u, h + 1, -126, 9, 8, 60, orange);
      box(u, 12, -100, 9, h - 10, 9, steel);
      drum(draw, f, u + 47, -4, -188, 10, h + 68, 6, steel);
      for (let k = 0; k < 4; k++) drum(draw, f, u + 47, h + 30 + k * 9, -188, 8, 3, 8, orange);
      streams.push({ origin: at(u, h + 6, -156), height: 100, r: 14, hot: true });
    }
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 6; k++) {
        const count = 1 + Math.floor((1 + Math.sin(3 * j + k + u)) * 1.9);
        for (let n = 0; n < count; n++)
          box(u - 47 + k * 19, floor + n * 5.2, 49 + j * 11, 17, 5, 8, (k + n) % 3 ? steel : theme);
      }
    for (const v of [133, 174]) {
      drum(draw, f, u - 40, -4, v, 17, 33, 17, steel);
      drum(draw, f, u - 40, 29, v, 17, 5, 2, theme);
    }
    box(u + 21, -4, 153, 67, 41, 80, steel, 3);
    box(u + 21, 37, 153, 60, 3, 73, theme);
  }
  if (id === 1) {
    // An asymmetric train shed over the curved siding. The straight bypass
    // remains visible on its north side.
    for (const v of [-44, 43]) box(0, floor, v, 344, 59, 3, steel, 5);
    for (let u = -168; u <= 168; u += 24) {
      box(u, 52, 0, 20, 3, 89, dark);
      for (const v of [-43, 43]) box(u, -4, v, 2, 61, 5, gold);
      box(u, 54, 0, 2, 3, 91, gold);
      box(u, 50, 0, 4, 1, 39, cold);
    }
  }
}

// Split the maintenance yards from the main loading deck. Each yard has
// its own fan of storage tracks, cranes, supply trunks and smaller outbuildings.
function serviceYard(draw, f, id) {
  const box = localBox(draw, f),
    at = (...a) => point(f, ...a);
  const side = id === 2 ? 1 : -1;
  const theme = [cold, gold, orange][id];
  box(0, -11, side * 282, 980, 6, 149, dark);
  for (let u = -455; u < 480; u += 75)
    for (const v of [231, 327]) {
      const [x, , z] = at(u, 0, v * side),
        foot = surface(x, z).height - f.y - 7;
      if (foot < -11) box(u, foot, v * side, 8, -11 - foot, 8, steel);
    }
  for (let j = 0; j < 4; j++) {
    const z = side * (227 + j * 16);
    for (const rail of [-1, 1]) {
      draw.path(
        [
          at(-490, -4.8, side * 217 + rail),
          at(-404 + j * 16, -4.8, z + rail),
          at(410, -4.8, z + rail),
          at(485, -4.8, side * 217 + rail),
        ],
        0x82aaaa,
      );
    }
    for (let k = 0; k < 9 + j * 5; k++) {
      const u = -310 + id * 92 + j * 31 + 16 * k;
      box(u, -4.7, z, 15, 1.1, 3.4, steel);
      box(u, -3.6, z, 13.6, 3, 3.2, (j + k) % 5 === 0 ? theme : dark);
    }
  }
  for (const u of [-308, 130, 327]) {
    for (const v of [211, 291]) box(u, -5, v * side, 4, 50, 5, theme);
    box(u, 45, side * 245, 6, 6, 128, theme);
    box(u, 39, side * 213, 7, 6, 9, cold);
    for (const h of [40, 44]) draw.line(at(u, h, side * 211), at(u, h, side * 296), 0xffbe70);
  }
  for (const u of [-395, -231, -112, 11, 163, 310, 423]) {
    const h = 28 + 16 * Math.cos(u * 1.1);
    box(u, -5, side * 322, 92, h, 49, steel, 3);
    box(u, h - 5, side * 322, 78, 3, 42, theme);
  }
  for (const v of [-1, 1]) {
    let prev;
    for (let i = 0; i < 11; i++) {
      const u = -595 + i * 118,
        offset = v * (395 + 42 * Math.sin(i / 2 + id));
      const [x, , z] = at(u, 0, offset);
      const land = surface(x, z);
      if (land.shore < 45) continue;
      const floor = land.height - f.y;
      const h = 74 + 26 * Math.cos(i * 4 + id);
      box(u, floor - 12, offset, 6, h + 12, 6, steel, 9);
      box(u, floor + h - 2, offset, 8, 3, 38, theme);
      if (prev) {
        for (const d of [-13, 13])
          draw.path(
            Array.from({ length: 13 }, (_, k) => {
              const t = k / 12;
              return at(
                prev.u + t * (u - prev.u),
                prev.top * (1 - t) + (floor + h) * t - 50 * t * (1 - t),
                prev.offset + t * (offset - prev.offset) + d,
              );
            }),
            0x78a6b3,
          );
      }
      prev = { u, offset, top: floor + h };
      const rows = 1 + ((i + id) % 4);
      for (let j = 0; j < rows; j++) {
        const a = u + 18 * Math.sin(j * 2.4 + i),
          b = offset + v * (75 + j * 109);
        const [x, , z] = at(a, 0, b),
          ground = surface(x, z);
        if (ground.shore < 70) continue;
        const height = 38 + Math.sin(i * 12 + j * 2) * 20,
          base = ground.height - f.y;
        box(a, base - 23, b, 64 + 12 * Math.sin(i), height + 23, 71, steel, 4);
        box(a, base + height, b, 33, 6, 43, j % 2 === 0 ? theme : dark);
        if ((i + j) % 3 === 0) drum(draw, f, a + 18, base + height, b - 25, 6, 52, 4, theme);
      }
    }
  }
}

// Small repair shops and apartment clusters follow the train approaches.
// Keep development away from the open spans, cliffs and main works.
function outskirts(draw, line) {
  let seed = 196;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const sign of [-1, 1]) {
    let prev;
    for (let m = 0; m < line.length; m += 42 + 32 * rng()) {
      const f = line.frame(m);
      if (f.x > 9800 || line.stations.some((s) => Math.abs(s.m - m) < 740)) {
        prev = null;
        continue;
      }
      const offset = sign * (168 + 60 * Math.sin(m / 383) + 22 * Math.cos(m / 165));
      const [x, , z] = point(f, 0, 0, offset);
      const ground = surface(x, z);
      if (ground.shore < 55 || groundAt(x, z) === null) {
        prev = null;
        continue;
      }
      const now = [x, ground.height + 3, z];
      if (prev) {
        for (const d of [-5, 5])
          draw.line(
            [prev[0] - d * f.dz, prev[1], prev[2] + d * f.dx],
            [x - d * f.dz, now[1], z + d * f.dx],
            0x4a7b82,
          );
      }
      prev = now;
      const rows = Math.round(2.6 + Math.sin(m / 333) + Math.cos(m / 1400));
      for (let j = 0; j < rows; j++) {
        if (rng() < 0.12) continue;
        const v = offset + sign * (47 + j * 77 + 19 * rng());
        const [u, , w] = point(f, 0, 0, v),
          s = surface(u, w);
        if (s.shore < 45 || groundAt(u, w) === null) continue;
        const h = 13 + rng() * (j === 0 ? 25 : 64),
          a = f.angle + 0.29 * (rng() - 0.5);
        const width = 23 + 15 * rng(),
          depth = 24 + 30 * rng();
        draw.box(u, s.height - 18, w, width, 18 + h, depth, a, steel, Math.floor(h / 14));
        if (rng() < 0.54)
          draw.box(u, s.height + h, w, width * 0.63, 5, depth * 0.58, a, rng() < 0.3 ? orange : dark);
      }
    }
  }
}

// Connect the works to the southern avenue. The banks keep their setbacks,
// and the buildings follow the tangent of each bend at different depths.
function workshops(draw, { nodes, edges }, line) {
  let next = 0;
  for (const edge of edges) {
    if (edge.title !== "South crossing") continue;
    const a = nodes[edge.a],
      b = nodes[edge.b];
    next -= edge.length;
    if (next > 0 || edge.bridge || a.z < 3960 || a.z > 7110) continue;
    next = 80 + 21 * Math.sin(a.x * 0.01);
    const heading = Math.atan2(b.z - a.z, b.x - a.x);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const bias = side * (68 + i * 89 + 14 * Math.cos(a.z / 59 + i));
        const x = a.x - bias * Math.sin(heading),
          z = a.z + bias * Math.cos(heading);
        const land = surface(x, z);
        if (land.shore < 56 || line.points.some((p) => Math.abs(p.x - x) < 95 && Math.abs(p.z - z) < 95))
          continue;
        const direction = heading + 0.17 * Math.sin(z / 64);
        const h = 19 + 34 * (1 + Math.cos(x / 261 + z / 357)) * 0.5;
        draw.box(x, land.height - 14, z, 41, h + 14, 60, direction, steel, 3);
        draw.box(x, land.height + h, z, 24, 5, 33, direction, i === 1 ? orange : dark);
      }
  }
}
export function buildIndustry(line, network) {
  const group = new T.Group(),
    draw = batch(group),
    streams = [],
    hoists = [];
  line.stations.forEach((s, i) => {
    works(draw, s, i, streams, hoists);
    serviceYard(draw, s, i);
  });
  draw.finish();
  group.add(...hoists.map((h) => h.crane));
  const town = new T.Group(),
    shops = batch(town);
  outskirts(shops, line);
  workshops(shops, network, line);
  shops.finish();
  const positions = new Float32Array(streams.length * 120 * 3),
    colors = [];
  for (const stream of streams)
    for (let i = 0; i < 120; i++) colors.push(...(stream.hot ? [1, 0.3, 0.05] : [0.2, 1, 0.81]));
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const dust = new T.Points(geo, new T.PointsMaterial({ vertexColors: true, size: 1.6 }));
  dust.frustumCulled = false;
  group.add(dust);
  function update(time) {
    for (const { crane, f, u } of hoists) {
      const t = time * 0.37 + u;
      const v = 10 + 10 * Math.cos(t);
      const h = 5.8 + 15 * Math.sin(t) ** 2;
      crane.position.set(...point(f, u, h, v));
      crane.rotation.y = -f.angle;
      crane.scale.y = (35 - h) / 34;
    }
    let k = 0;
    for (const {
      origin: [x, y, z],
      height,
      r,
      hot,
    } of streams) {
      for (let i = 0; i < 120; i++) {
        const t = (i * 0.618 + time * (0.1 + 0.017 * (i % 6))) % 1;
        const a = i * 3.3 + t * 4,
          d = r * (0.3 + (0.7 * (i % 7)) / 6) * (hot ? 1 - t * 0.86 : 1);
        positions[k++] = x + Math.cos(a) * d;
        positions[k++] = y + t * height;
        positions[k++] = z + Math.sin(a) * d;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }
  return { group, town, update };
}
