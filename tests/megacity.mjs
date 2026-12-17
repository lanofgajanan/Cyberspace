import assert from "node:assert/strict";
// Archived v1 circuit and layout regression coverage.
import { generateMegacity } from "../js/cities/megacity-layout.js";
import { sampleRoute } from "../js/cities/megacity-transit.js";
import { localPoint } from "../js/geometry.js";

const city = generateMegacity();
assert.equal(city.worldSize, 30000);
assert.deepEqual(generateMegacity(), city, "The same profile must regenerate the same streets and buildings");
for (const b of city.buildingBoxes) {
  assert.ok(b.w > 0 && b.d > 0 && b.h > 0);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const [x, y, z] = localPoint(b, (u * b.w) / 2, 0, (v * b.d) / 2);
      assert.ok(Number.isFinite(y) && Math.max(Math.abs(x), Math.abs(z)) <= city.worldSize / 2);
    }
}
for (const name of ["ice", "white", "gold", "perimeter", "orbital"]) {
  const lines = city[name];
  assert.ok(lines.length && lines.length % 6 === 0 && lines.every(Number.isFinite), name);
}
assert.equal(city.towers.length, 3);
for (const tower of city.towers) {
  const [x, , z] = localPoint(tower, 0, 0, Math.hypot(tower.x, tower.z));
  assert.ok(Math.hypot(x, z) < 1e-6, "Tower front faces the common plaza");
}
const area = (regions) => regions.reduce((sum, r) => sum + r.width * r.depth, 0);
const stacked = city.districts.filter((r) => r.stacked);
const share = area(stacked) / area(city.districts);
assert.equal(stacked.length, 3);
assert.ok(share >= 0.4 && share <= 0.5);
for (const district of stacked) {
  const within = (r) =>
    r.pts.every(
      ([x, z]) => Math.abs(x - district.x) <= district.width / 2 && Math.abs(z - district.z) <= district.depth / 2,
    );
  assert.ok(city.roadList.some((r) => r.tag === "terrace" && r.y > 0 && within(r)));
  assert.ok(city.roadList.some((r) => r.tag === "street" && r.y === 0 && within(r)));
}

assert.deepEqual(city.routes.map((r) => r.kind).sort(), ["freight", "monorail", "road"]);
for (const route of city.routes) {
  const { lengths, segments, level, length, kind } = route;
  assert.equal(lengths.length, segments.length + 1);
  assert.deepEqual(sampleRoute(route, 0), sampleRoute(route, length));
  assert.deepEqual(sampleRoute(route, -3), sampleRoute(route, length - 3));
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i],
      next = segments[(i + 1) % segments.length];
    const d = lengths[i + 1] - lengths[i];
    assert.ok(d > 0);
    assert.ok(Math.hypot(s.x + s.dx * d - next.x, s.z + s.dz * d - next.z) < 1e-6);
    assert.ok(s.dx * next.dx + s.dz * next.dz > 0.99, "No instantaneous turns");
  }
  // Check the moving envelope against each solid at the train/vehicle level.
  // This includes rotated buildings, elevated decks and supports.
  const candidates = city.buildingBoxes.filter((b) => b.cy - b.h / 2 < level + 8 && b.cy + b.h / 2 > level + 0.1);
  for (let distance = 0; distance < length; distance += 4) {
    const { x, z } = sampleRoute(route, distance);
    for (const b of candidates) {
      const dx = x - b.x,
        dz = z - b.z;
      if (Math.abs(dx * b.c - dz * b.s) < b.w / 2 + 3 && Math.abs(dx * b.s + dz * b.c) < b.d / 2 + 3) {
        assert.fail(`${kind} obstructed at ${x},${z} by ${JSON.stringify(b)}`);
      }
    }
  }
}
console.log(
  `Archived Megacity v1 passed • ${(share * 100).toFixed(1)}% of neighborhood area in stacked districts • 3 clear circuits`,
);
