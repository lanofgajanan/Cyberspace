import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";

// Both the terrain and the vertical rift faces use the same height mask.
// Only remove a corridor at track level, leaving the rock above it.
export const cutUniforms = { freightView: { value: false }, boreMap: { value: null } };
export const boreShader = `
 uniform bool freightView;
 uniform sampler2D boreMap;
 bool insideRail(vec3 p){
   vec2 uv=(p.xz-vec2(-10240.,2048.))/vec2(24576.,9216.);
   if(!freightView || min(uv.x,uv.y)<0. || max(uv.x,uv.y)>1.)return false;
   float y=texture2D(boreMap,uv).r*510.;
   return y>0. && p.y>y-6. && p.y<y+14.;
 }`;
function cutTexture(line) {
  const width = 4096,
    height = 1536,
    data = new Uint8Array(width * height);
  for (const p of line.points) {
    const u = (p.x + 10240) / 6,
      v = (p.z - 2048) / 6;
    for (let i = Math.floor(u) - 3; i <= u + 3; i++)
      for (let j = Math.floor(v) - 3; j <= v + 3; j++) {
        if ((i + 0.5 - u) ** 2 + (j + 0.5 - v) ** 2 < 4.8) data[i + j * width] = Math.round(p.y / 2);
      }
  }
  const texture = new T.DataTexture(data, width, height, T.RedFormat);
  texture.needsUpdate = true;
  return texture;
}
export const steel = [0x182f3a, 0x6097a7],
  orange = [0x984321, 0xff9d46],
  gold = [0xb7762d, 0xffdd92];
export function point(f, u, h, v) {
  return [f.x + u * f.dx - v * f.dz, f.y + h, f.z + u * f.dz + v * f.dx];
}
export function localBox(draw, f) {
  return (u, h, v, w, height, d, color, bands) => {
    const [x, y, z] = point(f, u, h, v);
    draw.box(x, y, z, w, height, d, f.angle, color, bands);
  };
}

function railSection(draw, a, b) {
  const A = (v, h) => point(a, 0, h, v),
    B = (v, h) => point(b, 0, h, v);
  draw.quad(A(-4, -0.35), A(4, -0.35), B(4, -0.35), B(-4, -0.35), 0x29383d);
  for (const sign of [-1, 1]) {
    const v = sign * 0.92;
    draw.quad(A(v - 0.12, 0), A(v + 0.12, 0), B(v + 0.12, 0), B(v - 0.12, 0), 0xd7e7df);
    draw.line(A(v, 0), B(v, 0), 0xf8db9d);
    draw.quad(A(sign * 4, -0.35), A(sign * 4, -3), B(sign * 4, -3), B(sign * 4, -0.35), 0x1f3943);
    draw.line(A(sign * 4, -0.25), B(sign * 4, -0.25), 0xdf8839);
  }
}
function tunnel(draw, f, g, lit) {
  const outline = [
    [-8, -4],
    [-8, 7],
    [-4, 11],
    [4, 11],
    [8, 7],
    [8, -4],
    [-8, -4],
  ];
  const at = (frame, [v, h]) => point(frame, 0, h, v);
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1],
      b = outline[i];
    draw.quad(at(f, a), at(f, b), at(g, b), at(g, a), i % 2 ? 0x0b161d : 0x132632);
    if (lit) draw.line(at(f, a), at(f, b), 0x467484);
  }
  for (const sign of [-1, 1]) {
    for (const h of [1.5, 6])
      draw.line(point(f, 0, h, sign * 7.8), point(g, 0, h, sign * 7.8), h > 3 ? 0x79fbe8 : 0xff9754);
    if (lit) localBox(draw, f)(0, 5.4, sign * 7.6, 3, 0.55, 0.6, [0x62dbd6, 0xb9fff5]);
  }
}

function span(draw, line, range) {
  const { start, end, kind } = range;
  const abyss = kind === "rift";
  const n = Math.ceil((end - start + 56) / 27);
  let prev;
  for (let i = 0; i <= n; i++) {
    const f = line.frame(start - 28 + ((end - start + 56) * i) / n);
    const box = localBox(draw, f);
    const depth = abyss ? 16 + 68 * Math.pow((2 * i) / n - 1, 2) : 18 + 7 * Math.sin((i * Math.PI) / 8) ** 2;
    for (const sign of [-1, 1]) {
      const v = sign * 5;
      box(0, -depth, v, 1.55, depth - 2, 1.45, steel);
      box(0, -2, v, 2, 3, 1, orange);
      if (!prev) continue;
      const a = point(prev.f, 0, -prev.depth, v),
        b = point(f, 0, -depth, v);
      const c = point(prev.f, 0, -2, v),
        d = point(f, 0, -2, v);
      draw.line(a, b, 0x89c3c5);
      draw.line(a, d, 0x76a1ae);
      draw.line(b, c, 0x76a1ae);
      draw.quad(a, b, point(f, 0, -depth + 2, v), point(prev.f, 0, -prev.depth + 2, v), 0x487885);
    }
    if (!abyss && i % 8 === 0) {
      box(0, -f.y - 2, 0, 15, f.y - depth + 5, 17, steel, 14);
      box(0, -depth - 6, 0, 23, 9, 24, steel);
    }
    prev = { f, depth };
  }
}

export function buildTrack(line) {
  const group = new T.Group(),
    draw = batch(group);
  cutUniforms.boreMap.value = cutTexture(line);
  let previous;
  for (const [i, p] of line.points.entries()) {
    const f = line.frame(p.m);
    if (previous) railSection(draw, previous, f);
    if (previous && p.gradeType === "bore") tunnel(draw, previous, f, i % 6 === 0);
    const box = localBox(draw, f);
    if (i % 2 === 0) draw.line(point(f, 0, -0.25, -2.1), point(f, 0, -0.25, 2.1), 0x847566);
    if (p.gradeType === "viaduct" && i % 17 === 0) {
      const h = p.y - p.ground + 6;
      box(0, -h, 0, 5, h - 3, 5, steel);
      box(0, -7, 0, 8, 4, 11, steel);
      if (h > 100) box(0, -h, 0, 11, h * 0.42, 11, steel, 6);
    }
    if (p.gradeType === "cut") {
      for (const v of [-10, 10]) box(0, -6, v, 4.2, Math.max(7, p.ground - p.y + 10), 3, steel);
    }
    previous = f;
  }
  for (const s of line.spans) {
    if (s.kind === "river" || s.kind === "rift") span(draw, line, s);
    if (s.kind === "bore")
      for (const m of [s.start, s.end]) {
        const f = line.frame(m),
          box = localBox(draw, f);
        box(0, 10, 0, 13, 3, 25, orange);
        for (const v of [-10, 10]) box(0, -6, v, 13, 16, 4, steel, 4);
      }
  }
  // A straight bypass connects both ends of the curved loading road.
  const plant = line.stations[1];
  for (let u = -1360; u < 1360; u += 10) {
    const f = { ...plant, x: plant.x + u, z: plant.z - 62 };
    railSection(draw, f, { ...f, x: f.x + 10 });
    if (u % 80 === 0) localBox(draw, f)(0, -170, 0, 6, 167, 6, steel);
  }
  draw.finish();
  return group;
}
