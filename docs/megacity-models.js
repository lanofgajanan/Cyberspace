// Shared by the district and terrain studies. All dimensions are meters.
import * as T from "../map/vendor/three.js";

export const street = 230;
export const towers = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];

// Merge solids and edges by layer so navigating doesn't require a draw call per lot.
export function batch(group) {
  const triangles = [],
    colors = [],
    lines = [],
    inks = [];
  function color(list, hex, count, shade = 1) {
    const c = new T.Color(hex).multiplyScalar(shade);
    for (let i = 0; i < count; i++) list.push(c.r, c.g, c.b);
  }
  function line(p, q, hex) {
    lines.push(...p, ...q);
    color(inks, hex, 2);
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
    triangles.push(...a, ...b, ...c, ...a, ...c, ...d);
    color(colors, face, 6, shade);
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
    for (const [p, c, solid] of [
      [triangles, colors, true],
      [lines, inks, false],
    ]) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      group.add(
        solid
          ? new T.Mesh(
              g,
              new T.MeshBasicMaterial({
                vertexColors: true,
                side: T.DoubleSide,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1,
              }),
            )
          : new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true })),
      );
    }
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
    deck.box(x, street, z, 196, 30, 254, a, office, 2);
    deck.box(x, street + 30, z, 143, h - 30, 180, a, tower, Math.floor(h / 21));
    if (i === 0) {
      for (const s of [-1, 1]) deck.box(x + s * 53, street + h, z, 120, 90, 65, a, tower, 6);
    } else if (i === 1) {
      for (let j = 0; j < 3; j++) deck.box(x, street + h + j * 36, z, 130 - j * 30, 36, 150 - j * 32, a, tower);
    } else {
      deck.box(x, street + h, z, 118, 32, 157, a, office);
      deck.box(x, street + h + 32, z, 162, 14, 201, a, tower);
    }
  }
  return roofs;
}
