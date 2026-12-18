import { lightSurfaces } from "../js/megacity-light.js";
// Shared by the district and terrain studies. All dimensions are meters.
import * as T from "../map/vendor/three.js";

export const street = 230;
export const towers = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];

// Merge solids and edges by layer so navigating doesn't require a draw call per lot.
export function batch(group, constantLight = false) {
  // Write straight into GPU-ready buffers instead of boxing millions of
  // coordinates, expanding spreads and copying both arrays at finish().
  function vertices() {
    let xyz = new Float32Array(768),
      rgb = new Float32Array(768),
      end = 0;
    function reserve(count) {
      if (end + 3 * count <= xyz.length) return;
      const p = new Float32Array(xyz.length * 2),
        c = new Float32Array(rgb.length * 2);
      p.set(xyz);
      c.set(rgb);
      xyz = p;
      rgb = c;
    }
    function point(p, c, shade) {
      xyz[end] = p[0];
      rgb[end++] = c.r * shade;
      xyz[end] = p[1];
      rgb[end++] = c.g * shade;
      xyz[end] = p[2];
      rgb[end++] = c.b * shade;
    }
    function geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(xyz.slice(0, end), 3));
      g.setAttribute("color", new T.BufferAttribute(rgb.slice(0, end), 3));
      return g;
    }
    return { reserve, point, geometry };
  }
  const faces = vertices(),
    lines = vertices(),
    palette = new Map();
  function color(hex) {
    let value = palette.get(hex);
    if (!value) {
      value = new T.Color(hex);
      palette.set(hex, value);
    }
    return value;
  }
  function line(p, q, hex) {
    const c = color(hex);
    lines.reserve(2);
    lines.point(p, c, 1);
    lines.point(q, c, 1);
  }
  function path(points, hex) {
    for (let i = 1; i < points.length; i++) line(points[i - 1], points[i], hex);
  }
  function rect(x, y, z, w, d, dir) {
    const c = Math.cos(dir),
      s = Math.sin(dir);
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [x + (i * w * c - j * d * s) / 2, y, z + (i * w * s + j * d * c) / 2]);
  }
  function quad(a, b, c, d, face, shade = 1) {
    const ink = color(face);
    faces.reserve(6);
    faces.point(a, ink, shade);
    faces.point(b, ink, shade);
    faces.point(c, ink, shade);
    faces.point(a, ink, shade);
    faces.point(c, ink, shade);
    faces.point(d, ink, shade);
  }
  function box(x, y, z, w, h, d, dir, [face, ink], bands = 0) {
    const low = rect(x, y, z, w, d, dir),
      high = rect(x, y + h, z, w, d, dir);
    const side = (a, b, c, d, f) => quad(a, b, c, d, face, f);
    side(...high, 1.6);
    side(...low, 0.43);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      side(low[i], low[j], high[j], high[i], [0.5, 0.72, 1, 0.85][i]);
      line(high[i], high[j], ink);
      line(low[i], high[i], ink);
    }
    for (let i = 1; i <= bands; i++) {
      const level = rect(x, y + (i * h) / (bands + 1), z, w + 0.4, d + 0.4, dir);
      path([...level, level[0]], 0x467283);
    }
  }
  function finish() {
    const solid = new T.Mesh(
      faces.geometry(),
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    if (!constantLight) solid.material.onBeforeCompile = lightSurfaces;
    const edges = new T.LineSegments(lines.geometry(), new T.LineBasicMaterial({ vertexColors: true }));
    group.add(solid, edges);
    return edges;
  }
  return { box, path, line, quad, finish };
}

export function corporateTowers(deck) {
  const office = [0x17323e, 0x72afc1],
    tower = [0x193747, 0xb8f1fa];
  const roofs = [];
  for (const [i, a] of towers.entries()) {
    const [x, z] = [520 * Math.cos(a), 520 * Math.sin(a)],
      h = [920, 702, 778][i];
    roofs.push({ x, z, height: h + [90, 108, 46][i] });
    if (i === 0 && deck.line) northEntrance(deck, office);
    else deck.box(x, street, z, 196, 30, 254, a, office, 2);
    deck.box(x, street + 30, z, 143, h - 30, 180, a, tower, Math.floor(h / 21));
    if (i === 0) {
      for (const s of [-1, 1]) deck.box(x + s * 53, street + h, z, 120, 90, 65, a, tower, 6);
    } else if (i === 1) {
      for (let j = 0; j < 3; j++)
        deck.box(x, street + h + j * 36, z, 130 - j * 30, 36, 150 - j * 32, a, tower);
    } else {
      deck.box(x, street + h, z, 118, 32, 157, a, office);
      deck.box(x, street + h + 32, z, 162, 14, 201, a, tower);
    }
  }
  return roofs;
}

// The north face has a recessed entrance and a notch through the terrace.
// Keep the lift shaft outside the office skin, facing the garden.
function northEntrance(g, office) {
  const stone = [0x0a1d27, 0x316577],
    brass = [0xae5825, 0xffc076],
    light = [0x33969d, 0xb6fff7];
  g.box(0, 230, -533, 254, 30, 170, 0, office, 2);
  for (const sign of [-1, 1]) {
    g.box(sign * 76, 230, -435, 102, 30, 26, 0, office, 2);
    g.box(sign * 16, 257, -435, 18, 3, 26, 0, stone);
    g.box(sign * 16, 256.6, -422, 18, 0.45, 1, 0, light);
    g.box(sign * 6.8, 230, -442, 1, 922, 1, 0, brass);
    g.box(sign * 6.8, 230, -430, 0.5, 920, 0.5, 0, light);
    for (let floor = 1; floor < 92; floor++) {
      g.box(sign * 6.8, 230 + 10 * floor, -436, 0.64, 0.27, 12, 0, floor % 10 ? stone : brass);
    }
    for (let i = 0; i < 6; i++) {
      const x = (9 + i * 2.75) * sign;
      g.box(x, 230, -444, 1.15, 27, 1.2, 0, brass);
      g.box(x, 256.4, -433, 0.4, 0.5, 22, 0, light);
      g.box(x, 230.05, -430, 0.06, 0.08, 29, 0, stone);
    }
    for (let i = 0; i < 3; i++) {
      const x = sign * (10 + i * 4.2);
      g.box(x, 230, -429, 3.8, 1.32, 2.2, 0, stone);
      g.box(x, 231.32, -429, 3.9, 0.09, 2.3, 0, light);
      g.box(x, 231.44, -428.7, 1.7, 0.88, 0.14, 0, brass);
      g.box(x, 232.14, -428.59, 1.15, 0.07, 0.09, 0, light);
      g.box(sign * 17, 230, -420 + i * 6, 9, 0.64, 2, 0, office);
    }
    for (let k = 0; k < 8; k++) {
      const z = -425 + k * 4;
      g.box(sign * 5.2, 230.07, z, 0.21, 0.08, 2.9, 0, k % 3 ? light : brass);
    }
    g.box(sign * 5, 1150, -420, 1, 1.6, 19, 0, stone);
    g.box(sign * 5, 1151.6, -420, 1, 0.16, 19, 0, light);
    for (let y = 0; y < 5; y++) g.box(sign * 10, 1150 + y * 3, -436, 5, 0.28, 12, 0, brass);
  }
  g.box(0, 1148, -420, 13, 2, 20, 0, office);
  g.box(0, 1150, -410, 12, 1.25, 0.3, 0, stone);
  g.box(0, 1151.25, -410, 12, 0.09, 0.3, 0, brass);
  g.box(0, 1161, -436, 16, 1, 14, 0, office);
  for (let x = -4; x <= 4; x += 2) g.line([x, 230.11, -429], [x, 230.11, -403], 0x6bbcc4);
}
