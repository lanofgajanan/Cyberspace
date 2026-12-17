// Local coordinates use metres along the bridge, height above the deck,
// then distance across it. Roof terraces use the building's own axes.
const dark = [0x0b191e, 0x48666c],
  steel = [0x24424b, 0x7ca2aa],
  jade = [0x18746f, 0x80ffdf],
  ember = [0xb4432b, 0xff9666],
  honey = [0xcd863f, 0xffdf92];
const paper = 0xffedbb;
function frame(draw, [x, y, z], angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const at = (u, h, v) => [x + u * c - v * s, y + h, z + u * s + v * c];
  const box = (u, h, v, w, r, d, p) => draw.box(...at(u, h, v), w, r, d, angle, p);
  return { at, box };
}

// Small backlit signs made from the same geometry as the rest of the street.
// Each row is a three-bit mask, read from top to bottom.
const alphabet = {
  T: [7, 2, 2, 2, 2],
  E: [7, 4, 6, 4, 7],
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  O: [7, 5, 5, 5, 7],
  W: [5, 5, 5, 7, 5],
  L: [4, 4, 4, 4, 7],
  R: [6, 5, 6, 5, 5],
  I: [7, 2, 2, 2, 7],
  C: [7, 4, 4, 4, 7],
  H: [5, 5, 7, 5, 5],
  2: [7, 1, 7, 4, 7],
  4: [5, 5, 7, 1, 1],
};
function type(draw, at, word, size, color, vertical = false) {
  [...word].forEach((letter, i) => {
    const x0 = vertical ? -1.5 : (i - word.length / 2) * 4 + 0.5;
    const y0 = vertical ? (word.length / 2 - i) * 6 - 0.5 : 2.5;
    alphabet[letter].forEach((mask, row) => {
      for (let j = 0; j < 3; j++)
        if (mask & (4 >> j)) {
          const a = (x0 + j) * size,
            b = (y0 - row) * size,
            r = size * 0.92;
          draw.quad(at(a, b), at(a + r, b), at(a + r, b - r), at(a, b - r), color);
        }
    });
  });
}

function vending(draw, at, box, u, v, trim) {
  box(u, 0, v, 0.85, 2.16, 1.34, trim);
  const front = u - 0.44;
  box(front, 0.85, v, 0.05, 1.14, 1.19, dark);
  for (let i = 0; i < 3; i++) {
    const y = 0.92 + i * 0.36;
    box(front - 0.04, y, v, 0.07, 0.04, 1.12, steel);
    for (let j = 0; j < 6; j++) {
      const z = v + (j - 2.5) * 0.18;
      const ink = [jade, honey, ember][(j + 2 * i) % 3];
      box(front - 0.045, y + 0.05, z, 0.07, 0.16, 0.106, ink);
      draw.line(at(front - 0.085, y + 0.14, z - 0.05), at(front - 0.085, y + 0.14, z + 0.05), paper);
      draw.line(at(front - 0.085, y + 0.24, z - 0.03), at(front - 0.085, y + 0.24, z + 0.03), ink[1]);
    }
  }
  box(front, 0.22, v, 0.06, 0.31, 0.94, dark);
  box(front, 0.62, v + 0.34, 0.09, 0.18, 0.31, steel);
  box(front - 0.06, 0.71, v + 0.34, 0.04, 0.05, 0.19, jade);
  box(front, 2.03, v, 0.07, 0.06, 1.14, honey);
}

export function shopDetail(draw, b, point, end, angle, emit) {
  const { at, box } = frame(draw, point(0, 0), angle);
  const seed = Math.floor(b.style * 100);
  const word = ["RICE", "24H", "TEA", "BOWL"][seed % 4];
  const trim = [ember, jade, honey, jade][seed % 4];
  const front = end - 2.83;
  // A wider apron gives the drinks machine and the queue their own space.
  box(front - 1.9, -0.31, 0, 5, 0.3, 7.9, steel);
  for (const side of [-1, 1]) {
    box(front - 2, 0, side * 3.7, 0.11, 3.56, 0.11, steel);
    box(front - 0.12, 0, side * 1.37, 0.16, 3.42, 0.16, dark);
    for (let i = 0; i < 4; i++) box(front - 0.03, 0.8, side * (1.65 + 0.46 * i), 0.06, 2.17, 0.044, dark);
    box(front - 0.08, 0.73, side * 2.36, 0.36, 0.1, 1.75, steel);
    draw.line(at(front - 2, 2.65, side * 3.7), at(front - 1.1, 3.55, side * 3.7), paper);
  }
  for (let j = -2; j <= 2; j++) box(front - 0.2, 2.11 + 0.06 * Math.cos(j), j * 0.51, 0.06, 1.05, 0.48, trim);
  box(front - 1.9, 3.04, 0, 0.17, 0.86, 4.3, dark);
  type(draw, (x, y) => at(front - 2, y + 3.47, x), word, 0.131, paper);
  // The service window, a lit menu and a row of cups on the sill.
  box(front - 0.12, 1.17, -2.38, 0.12, 1.45, 1.28, dark);
  for (let i = 0; i < 6; i++) {
    const h = 2.37 - i * 0.19;
    const length = 0.42 + 0.11 * ((seed + i) % 3);
    box(front - 0.195, h, -2.87 + length / 2, 0.03, 0.034, length, i === 0 ? trim : steel);
    box(front - 0.195, h, -1.95, 0.03, 0.035, 0.16, honey);
  }
  box(front - 0.44, 0, -2.38, 0.79, 0.92, 1.61, steel);
  box(front - 0.46, 0.92, -2.38, 0.92, 0.07, 1.72, honey);
  for (let i = -2; i <= 2; i++) {
    box(front - 0.65, 0.99, -2.38 + i * 0.28, 0.16, 0.21, 0.15, i % 2 ? trim : dark);
    box(front - 0.65, 1.2, -2.38 + i * 0.28, 0.17, 0.03, 0.17, honey);
  }
  for (const s of [-1, 1]) {
    box(front - 2.02, 3.44, s * 1.46, 0.05, 0.06, 0.68, trim);
    box(front - 0.05, 0.03, s * 0.69, 0.08, 2.1, 1.32, dark);
    box(front - 0.1, 0.87, s * 0.18, 0.07, 0.47, 0.054, honey);
  }
  // Steam rising above a cup, stitched across the centre curtain.
  const mark = (x, y) => at(front - 0.24, 2.64 + y, x);
  draw.path([mark(-0.18, 0), mark(-0.11, -0.17), mark(0.11, -0.17), mark(0.18, 0), mark(-0.18, 0)], paper);
  for (const x of [-0.12, 0, 0.12])
    draw.path([mark(x, 0.05), mark(x - 0.03, 0.13), mark(x + 0.02, 0.19)], paper);
  vending(draw, at, box, front - 1.04, 2.53, trim);
  emit(at(front - 2.05, 3.47, 0), paper, 2.5);
  emit(at(front - 1.61, 1.48, 2.53), trim[1], 1.7);
  // A two-sided blade on a cantilever faces both directions of foot traffic.
  const sign = seed % 2 ? 1.52 : -1.52;
  const top = 6.7 + (seed % 4) * 0.48;
  box(3.7, -0.15, sign, 0.43, 0.37, 0.42, dark);
  box(3.7, 0, sign, 0.15, top + 0.48, 0.15, steel);
  box(2.67, top + 0.33, sign, 2.23, 0.14, 0.17, steel);
  for (const u of [1.9, 3.1]) box(u, top, sign, 0.06, 0.39, 0.06, steel);
  const height = word.length * 1.13 + 0.42;
  box(2.5, top - height, sign, 1.51, height, 0.27, trim);
  for (const s of [-1, 1]) {
    box(2.5, top - height + 0.12, sign + s * 0.14, 1.27, height - 0.24, 0.05, dark);
    for (let j = 0; j < word.length; j++) emit(at(2.5, top - 0.75 - 1.13 * j, sign + s * 0.21), trim[1], 2.6);
    type(draw, (x, y) => at(2.5 + s * x, top - height / 2 + y, sign + s * 0.18), word, 0.188, trim[1], true);
  }
  const cable = (t) => at(3.7 + (front - 4) * t, top - 0.6 - 1.4 * t - 1.23 * Math.sin(t * Math.PI), sign);
  draw.path(
    Array.from({ length: 13 }, (_, j) => cable(j / 12)),
    steel[1],
  );
  box(front - 0.3, 3.6, sign, 0.12, top - 5.5, 0.12, steel);
  for (let i = 1; i <= 5; i++) {
    const [x, y, z] = cable(i / 6);
    emit([x, y - 0.31, z], i % 2 ? 0xff6534 : 0xffba4d, 2.1);
    draw.box(x, y - 0.55, z, 0.4, 0.5, 0.4, angle, i % 2 ? ember : honey);
    for (const h of [-0.43, -0.28, -0.13]) draw.box(x, y + h, z, 0.414, 0.021, 0.414, angle, honey);
    draw.box(x, y - 0.08, z, 0.32, 0.08, 0.32, angle, dark);
    draw.box(x, y - 0.62, z, 0.32, 0.08, 0.32, angle, dark);
  }
  // Riser turns into the underside of the bridge.
  for (const v of [-3.48, -3.13]) {
    box(front, -1.5, v, 0.24, 7.7, 0.24, steel);
    box(front + 0.8, 6, v, 1.8, 0.25, 0.25, steel);
    box(front - 1.6, -1.56, v, 3.4, 0.24, 0.24, steel);
    box(front - 3.2, -1.56, v + 1.25, 0.24, 0.24, 2.66, steel);
    box((front - 0.6) / 2, -1.56, v + 2.5, front - 5.6, 0.24, 0.24, steel);
    for (let j = -1; j < 7; j += 2) box(front, j, v, 0.31, 0.12, 0.31, trim);
  }
}

// Pipes follow each lane's changing grade, with the joint collars resting
// on the same portal frames as the deck.
export function servicePipes(draw, a, b, edge, angle) {
  for (const sign of [-1, 1]) {
    const p = (q, i) =>
      edge(
        q,
        sign * (0.72 + 0.105 * Math.cos((i * Math.PI) / 4)),
        -1.25 + 0.27 * Math.sin((i * Math.PI) / 4),
      );
    for (let i = 0; i < 8; i++) {
      draw.quad(
        p(a, i),
        p(a, i + 1),
        p(b, i + 1),
        p(b, i),
        sign > 0 ? 0x976042 : 0x33656b,
        0.7 + 0.28 * Math.sin((i * Math.PI) / 4),
      );
      if (i % 2 === 0) draw.line(p(a, i), p(b, i), sign > 0 ? 0xffb37a : 0x7cd6d1);
    }
    draw.box(...edge(a, sign * 0.72, -1.63), 0.24, 1.66, 0.68, angle, steel);
  }
  draw.box(...edge(a, 0, -1.79), 0.34, 0.17, 4.72, angle, dark);
}

function stall(draw, at, box, u, v, trim, kind) {
  for (const x of [-1.47, 1.47])
    for (const z of [-1.12, 1.12]) box(u + x, 0, v + z, 0.09, 2.63 - z * 0.16, 0.09, steel);
  for (let i = 0; i < 8; i++) {
    const x = u - 1.84 + 0.46 * i,
      ink = i % 2 ? trim[0] : 0xcab797;
    const a = at(x, 2.43, v + 1.56),
      b = at(x + 0.46, 2.43, v + 1.56);
    draw.quad(a, b, at(x + 0.46, 2.94, v - 1.51), at(x, 2.94, v - 1.51), ink);
    draw.quad(a, b, at(x + 0.46, 2.12, v + 1.56), at(x, 2.12, v + 1.56), ink, 0.7);
  }
  box(u, 0, v + 0.91, 3, 0.87, 0.78, dark);
  box(u, 0.87, v + 0.91, 3.4, 0.09, 0.94, trim);
  box(u, 0.16, v + 1.32, 2.4, 0.64, 0.08, steel);
  type(draw, (x, y) => at(u + x, y + 0.48, v + 1.38), kind, 0.093, paper);
  if (kind === "TEA") {
    for (let j = -2; j <= 2; j++) {
      const x = u + 0.54 * j;
      box(x, 0.96, v + 0.95, 0.32, 0.44, 0.31, j % 2 ? honey : steel);
      box(x, 1.4, v + 0.95, 0.24, 0.08, 0.24, trim);
    }
  } else if (kind === "BOWL") {
    for (const x of [u - 0.71, u + 0.71]) {
      box(x, 0.96, v + 0.9, 1.17, 0.2, 0.63, steel);
      for (let j = -2; j <= 2; j++) box(x + j * 0.22, 1.16, v + 0.9, 0.08, 0.04, 0.54, honey);
      draw.line(at(x, 1.17, v + 0.55), at(x, 1.66, v + 0.4), trim[1]);
    }
  } else
    for (let i = -1; i <= 1; i++) {
      box(u + 0.91 * i, 0.96, v + 0.91, 0.82, 0.11, 0.65, steel);
      for (let j = -1; j <= 1; j++)
        box(u + 0.91 * i + 0.21 * j, 1.07, v + 0.91, 0.17, 0.2, 0.25, [ember, honey, jade][i + 1]);
    }
  box(u, 2.32, v + 0.89, 2.64, 0.06, 0.09, honey);
  box(u, 0, v - 0.94, 2.86, 1.34, 0.41, steel);
}
export function roofMarket(draw, b, emit) {
  const split = b.h > 66;
  const w = b.w * (split ? 0.7 : 1),
    d = b.d * (split ? 0.8 : 1),
    lift = split ? b.w * 0.06 : 0;
  const { at, box } = frame(
    draw,
    [b.x + lift * Math.cos(b.angle), b.y + b.h, b.z + lift * Math.sin(b.angle)],
    b.angle,
  );
  box(0, 0.01, 0, w, 0.13, d, steel);
  for (const s of [-1, 1]) {
    box(0, 0.14, s * (d / 2 - 0.19), w, 0.74, 0.21, dark);
    box(s * (w / 2 - 0.19), 0.14, 0, 0.21, 0.74, d, dark);
  }
  const terrace = frame(draw, at(0, 0.14, 0), b.angle);
  box(-w * 0.34, 0.14, -d * 0.32, 3.5, 3.6, 3.8, steel);
  box(-w * 0.34, 0.14, -d * 0.32 + 1.93, 2.1, 2.66, 0.12, dark);
  box(-w * 0.34, 2.8, -d * 0.32 + 2, 2.31, 0.14, 0.19, jade);
  const first = Math.floor(b.style * 100) % 3;
  for (let i = -1; i <= 1; i++) {
    const x = i * 4.32;
    const index = (first + i + 1) % 3;
    stall(
      draw,
      terrace.at,
      terrace.box,
      x,
      -1.5,
      [jade, ember, honey][index],
      ["TEA", "BOWL", "RICE"][index],
    );
    box(x, 0.14, 3, 0.27, 0.89, 0.27, dark);
    box(x, 1.03, 3, 1.85, 0.09, 1.16, steel);
    for (const s of [-1, 1]) {
      box(x + s * 0.52, 0.14, 4.1, 0.28, 0.51, 0.28, dark);
      box(x + s * 0.52, 0.65, 4.1, 0.55, 0.08, 0.55, steel);
    }
    if (i !== 1) box(x + 0.36, 1.12, 3, 0.16, 0.24, 0.16, i ? jade : honey);
  }
  for (const x of [-7, 7]) box(x, 0.14, 1, 0.12, 4.85, 0.12, steel);
  const wire = (t) => at(14 * t - 7, 4.94 - 1.13 * Math.sin(Math.PI * t), 1);
  draw.path(
    Array.from({ length: 21 }, (_, i) => wire(i / 20)),
    steel[1],
  );
  for (let i = 1; i < 20; i++) {
    const [x, y, z] = wire(i / 20);
    emit([x, y - 0.2, z], i % 2 ? 0xffb651 : 0xff542f, 1.75);
    draw.box(x, y - 0.42, z, 0.28, 0.42, 0.28, b.angle, i % 2 ? honey : ember);
  }
}

export function roofServices(draw, b) {
  const offset = b.kind === "works" ? 0 : 0.21 * b.w;
  const { box, at } = frame(
    draw,
    [b.x + offset * Math.cos(b.angle), b.y + b.h, b.z + offset * Math.sin(b.angle)],
    b.angle,
  );
  if (b.kind === "works") {
    for (const u of [-0.29, -0.17]) {
      box(b.w * u, 0, 0, 2.8, 17, 2.8, steel);
      for (let j = 10; j <= 16; j += 3) box(b.w * u, j, 0, 3.2, 0.87, 3.2, ember);
    }
  } else if (b.kind === "north" || b.kind === "avenue") {
    const height = 11 + b.style * 16;
    box(0, 0, 0, 0.8, height, 0.8, steel);
    box(0, height, 0, 0.9, 1, 0.9, ember);
    for (const s of [-1, 1]) {
      draw.line(at(0, height * 0.72, 0), at(s * 4, 0, s * 5), steel[1]);
      box(s * 1.35, height * 0.64, 0, 0.47, 4.7, 0.58, jade);
      box(s * 0.65, height * 0.67, 0, 1.65, 0.35, 0.4, steel);
    }
  } else {
    for (const x of [-2, 2]) for (const z of [-2, 2]) box(x, 0, z, 0.35, 3, 0.35, steel);
    box(0, 3, 0, 5.25, 5.5, 5.25, dark);
    for (let y = 3; y < 9; y += 2.5) box(0, y, 0, 5.6, 0.24, 5.6, steel);
    box(0, 8.5, 0, 1.4, 0.65, 1.4, honey);
  }
}
