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
    deck.box(x, street, z, 196, 30, 254, a, office, 2);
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
