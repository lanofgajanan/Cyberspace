import * as T from "../map/vendor/three.js";
import { batch } from "../docs/megacity-models.js";
import { approach, deckLevel, gateX, gateZ } from "./cities/megacity-expressway.js";

const steel = [0x172f39, 0x5c8f9c],
  glass = [0x12242e, 0x91dce1];
const amber = [0xa55527, 0xffbd69],
  ice = [0x5fbabc, 0xadfcff];

// The viaduct's ribs progressively become shopfronts, then occupied wings.
// The lower 12 m of the central bay stay open all the way through.
function concourse(draw) {
  const c = Math.cos(approach),
    s = Math.sin(approach);
  const point = (u, h, v) => [gateX + u * c - v * s, deckLevel + h, gateZ + u * s + v * c];
  const box = (u, h, v, w, height, d, ink, bands = 0) =>
    draw.box(...point(u, h, v), w, height, d, approach, ink, bands);
  for (const sign of [-1, 1]) {
    box(0, -4, sign * 21, 372, 4, 24, steel);
    for (let i = -11; i <= 11; i++) {
      const u = i * 16;
      const height = 12 + Math.min(6, i + 11) * 1.5;
      box(u, 0, sign * 13, 1.25, height, 1.25, glass);
      box(u, height - 1, sign * 19, 1.2, 1, 14, glass);
      if (i < -7) continue;
      box(u, 0, sign * 23, 15.8, 10, 12, steel);
      box(u, 6.7, sign * 16, 15.6, 0.5, 3.7, glass);
      box(u, 5.1, sign * 16.9, 10, 0.7, 0.3, (i + sign) % 3 ? ice : amber);
      for (let k = -5; k <= 5; k += 2) {
        box(u + k, 1, sign * 16.92, 1.7, 3.4, 0.25, (k + i + sign) % 5 ? glass : amber);
      }
      for (let h = 12; h < 20; h += 4) box(u, h, sign * 22, 15.9, 3.8, 15, glass);
    }
    for (let i = 0; i < 4; i++) {
      const u = -83 + i * 71 + (sign + 1) * 10;
      const height = [92, 168, 114, 56][sign < 0 ? i : 3 - i];
      box(u, -23, sign * 30, 52, 44, 15, steel, 5);
      box(u, 21, sign * 25, 59, height, 33, glass, Math.floor(height / 5));
      box(u, height + 21, sign * 25, 42, 7, 25, steel);
      for (const side of [-1, 1]) box(u + side * 24, 22, sign * 42, 1.5, height, 1.5, steel);
      for (let floor = 23; floor < height + 18; floor += 5) {
        for (let k = -21; k <= 21; k += 6) {
          if (Math.sin(k * 47 + floor * 31 + u) > 0.18)
            draw.line(point(u + k, floor, sign * 41.6), point(u + k + 4, floor, sign * 41.6), 0xffbf80);
        }
      }
    }
    for (let u = -170; u < 178; u += 12) {
      draw.line(point(u, 1, sign * 10), point(u + 8, 1, sign * 10), 0x9affee);
    }
  }
  for (let i = -11; i <= 11; i++) {
    const h = 11 + Math.min(6, i + 11) * 1.5;
    box(i * 16, h, 0, i < -5 ? 1.3 : 15.99, 1, 28, steel);
    box(i * 16, h - 0.28, 0, 0.55, 0.28, 21, ice);
  }
  for (const u of [-44, 45, 126]) {
    box(u, 21, 0, 38, 13, 32, glass, 3);
    box(u, 54, 0, 16, 6, 29, steel);
    box(u, 54, 0, 16.2, 1, 29, amber);
  }
}

export function buildExpressway({ road, branch, vehicle, piers }) {
  const root = new T.Group(),
    draw = batch(root);
  for (const upper of [false, true]) {
    let prev;
    for (const [i, p] of road.points.entries()) {
      const b = branch(p.x);
      // The diverging strip widens from the edge of the main carriageway.
      // Draw only its exposed portion until it has enough width for a kerb.
      const taper = p.x < -4160 || p.x > -3180;
      const left = upper ? b.side - 5 : -10,
        right = upper ? (taper ? Math.min(-10, b.side + 5) : b.side + 5) : 10;
      if (left >= right) {
        prev = null;
        continue;
      }
      const f = road.frame(p.m);
      const v = (d, h = 0) => [p.x - f.dz * d, p.y + (upper ? b.lift : 0) + h, p.z + f.dx * d];
      const row = {
        l: v(left),
        r: v(right),
        a: v(left, -3),
        b: v(right, -3),
        center: v(upper ? b.side : 0, 0.09),
        split: taper && b.side < -0.1,
        kerb: v(right, 1.2),
        rail: v(left, 1.2),
      };
      if (prev) {
        draw.quad(prev.l, prev.r, row.r, row.l, upper ? 0x28343b : 0x182b36);
        draw.quad(prev.a, prev.b, row.b, row.a, 0x0b171e);
        draw.quad(prev.l, prev.a, row.a, row.l, 0x284152);
        draw.quad(prev.r, prev.b, row.b, row.r, 0x284152);
        if (!row.split || upper) {
          draw.line(prev.l, row.l, upper ? 0xffad5c : 0x89ebed);
          draw.line(prev.rail, row.rail, upper ? 0xffda8e : 0xa7f7ff);
        }
        if (!row.split || !upper || b.side < -16) {
          draw.line(prev.r, row.r, 0x95c3d6);
          draw.line(prev.kerb, row.kerb, 0xc3fcff);
        }
        if (!upper && i % 3 === 1) draw.line(prev.center, row.center, 0xf9e8bb);
        if (!upper && i % 3 === 1)
          for (const side of [-5, 5])
            draw.line(
              v(side, 0.12),
              v(side, 0.12).map((k, j) => k + [f.dx * 3, 0, f.dz * 3][j]),
              0x94b3b6,
            );
        if (i % 4 === 0) {
          if (!row.split || upper) draw.line(row.l, row.rail, 0x80a7b6);
          if (!row.split || !upper || b.side < -16) draw.line(row.r, row.kerb, 0x80a7b6);
        }
      }
      prev = row;
    }
  }
  for (const p of piers) {
    const f = road.frame(p.m),
      h = p.y - p.base,
      w = p.upper ? 10 : 20;
    if (p.side === 32) draw.box(f.x, p.y - 9, f.z, 8, 6, 68, f.angle, steel);
    draw.box(p.x, p.base - 5, p.z, 5, h - 2, 5, f.angle, steel);
    draw.box(p.x, p.y - 7, p.z, 7, 4, w, f.angle, steel);
    for (const side of [-1, 1]) {
      for (const k of [-2, 2])
        draw.line(
          [p.x + f.dx * k, p.y - 21, p.z + f.dz * k],
          [p.x + f.dx * k - (f.dz * side * w) / 2, p.y - 7, p.z + f.dz * k + (f.dx * side * w) / 2],
          0x68a2ae,
        );
    }
  }
  concourse(draw);
  draw.finish();

  // Alternate vehicles take the flyover. Every slot stays separated on
  // the shared approach and on re-entry, even when the frame rate drops.
  const count = 44;
  const throughOffset = (2 * road.length) / count;
  const traffic = new T.Group(),
    temp = new T.Object3D();
  const fleet = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), count * 23);
  fleet.frustumCulled = false;
  traffic.add(fleet);
  const color = new T.Color();
  const speed = 32;
  function move(time) {
    let n = 0;
    for (let i = 0; i < count; i++) {
      const reverse = i % 2 === 1,
        upper = i % 4 === 0;
      const distance = (time * speed + (road.length * i) / count) % road.length;
      const m = reverse ? road.length - distance : distance;
      const p = vehicle(m, upper, reverse);
      const van = i % 7 === 0;
      const len = van ? 8 : 4.9;
      temp.rotation.set(0, -p.angle, p.pitch, "YXZ");
      function part(x, y, z, w, h, d, hex) {
        temp.position.set(x, y, z).applyQuaternion(temp.quaternion);
        temp.position.x += p.x;
        temp.position.y += p.y;
        temp.position.z += p.z;
        temp.scale.set(w, h, d);
        temp.updateMatrix();
        fleet.setMatrixAt(n, temp.matrix);
        fleet.setColorAt(n++, color.setHex(hex));
      }
      part(0, 0.68, 0, len, 0.98, 2.25, upper ? 0xb77c47 : 0x658893);
      part(-0.3, 1.5, 0, len - 1.7, van ? 1.85 : 0.8, 2, 0x254651);
      part(-0.3, van ? 2.42 : 1.91, 0, len - 1.9, 0.1, 2, upper ? 0xffbe74 : 0xaffeef);
      const rear = -len / 2;
      part(rear, 0.41, 0, 0.21, 0.24, 2.3, 0x12252d);
      part(rear - 0.03, 0.83, 0, 0.08, 0.26, 0.54, 0xffdda1);
      if (van) {
        for (const side of [-1, 1]) {
          part(-3.47, 1.72, side * 0.49, 0.09, 1.28, 0.91, 0x825132);
          part(-3.53, 1.84, side * 0.49, 0.05, 0.65, 0.68, 0x0b222c);
          part(-3.56, 2.2, side * 0.49, 0.04, 0.05, 0.68, 0x93e2dc);
          part(-1, 1.43, side * 1.01, 4.92, 0.18, 0.05, 0xffc184);
        }
        part(-3.55, 1.24, 0, 0.08, 0.11, 1.92, 0xffc184);
      } else {
        part(-1.94, 1.74, 0, 0.1, 0.09, 1.45, 0x95cfd9);
        part(rear + 0.2, 1.2, 0, 0.34, 0.09, 2.12, 0x1a3240);
      }
      for (const side of [-1, 1])
        for (const end of [-1, 1]) part(end * (len / 2 - 1), 0.39, side * 1.08, 0.86, 0.75, 0.29, 0x091318);
      part(len / 2, 0.83, 0, 0.18, 0.24, 2, 0xc2ffff);
      for (const k of [-0.8, 0.8]) part(-len / 2, 0.85, k, 0.18, 0.32, 0.58, 0xff6842);
    }
    fleet.count = n;
    fleet.instanceMatrix.needsUpdate = true;
    fleet.instanceColor.needsUpdate = true;
  }
  function follow(time, upper) {
    const m = Math.min(road.length - 8, time * speed);
    const p = vehicle(m, upper);
    return { x: p.x, y: p.y + 1.8, z: p.z, heading: -Math.PI / 2 - p.angle };
  }
  return { root, traffic, move, follow, speed, throughOffset };
}
