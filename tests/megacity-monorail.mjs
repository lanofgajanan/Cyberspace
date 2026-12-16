import assert from "node:assert/strict";
import { monorail, timetable, carCount, carPitch } from "../js/cities/megacity-monorail.js";
import { surface } from "../js/cities/megacity-terrain.js";
import { growNeighborhoods } from "../js/cities/megacity-growth.js";
import { generateStreets } from "../js/cities/megacity-streets.js";
import { buildLine } from "../docs/megacity-line.js";
import * as T from "../map/vendor/three.js";

const line = monorail(),
  clock = timetable(line),
  network = generateStreets();
const growth = growNeighborhoods(network, line);
const { buildings, lanes, piers } = growth;
assert.deepEqual(growNeighborhoods(network, line), growth);
assert.equal(line.stations.length, 5);
assert.equal(clock.legs.length, 8);
assert.ok(line.length > 17000);
for (const stop of line.stations) {
  const { m, y } = stop;
  assert.ok(piers.filter((p) => p.station && Math.abs(p.m - m) < 75).length >= 6);
  assert.ok(Math.abs(clock.sample(clock.seek(m)).m - m) < 1e-5);
  for (let i = -75; i <= 75; i++) {
    const f = line.frame(m + i);
    assert.ok(Math.abs(f.y - y) < 1e-5 && Math.abs(f.angle - stop.angle) < 1e-5);
  }
}
for (const leg of clock.legs) {
  const dwell = clock.sample(leg.start + leg.travel + 3);
  assert.equal(dwell.v, 0);
  assert.equal(dwell.m, leg.b.m);
  assert.equal(clock.sample(leg.start + leg.travel / 2).dir, leg.dir);
}
let previous = clock.sample(0);
for (let t = 0.25; t <= clock.duration; t += 0.25) {
  const state = clock.sample(t);
  assert.ok(Math.abs(state.m - previous.m) <= 8.001 && Math.abs(state.v - previous.v) < 0.34);
  previous = state;
}
let minCurve = Infinity,
  maxGrade = 0;
for (const p of line.points) {
  const f = line.frame(p.m);
  maxGrade = Math.max(maxGrade, Math.abs(Math.tan(f.pitch)));
  const a = line.frame(p.m - 2),
    b = line.frame(p.m + 2);
  minCurve = Math.min(minCurve, 4 / Math.hypot(a.dx - b.dx, a.dz - b.dz));
  for (const side of [-3, 0, 3]) {
    assert.ok(surface(p.x + f.dz * side, p.z - f.dx * side).height + 20 < p.y, "Terrain clearance");
  }
  assert.ok(Math.hypot(p.x, p.z) > 1750, "Keep the approved district clear");
}
assert.ok(minCurve > 300 && minCurve < 500);
assert.ok(maxGrade < 0.066 && maxGrade > 0.04);
assert.ok(lanes.every((l) => surface(l.a.x, l.a.z).shore >= 0));
assert.ok(piers.every((p) => surface(p.x, p.z).shore >= 4));
const cardinal = buildings.filter((b) => Math.abs(Math.sin(2 * b.angle)) < Math.sin(Math.PI / 9)).length;
assert.ok(cardinal / buildings.length < 0.32, "Avoid a dominant rectangular street grid");
let maxGap = 0;
for (let m = 0; m < line.length; m += 100) {
  const p = line.at(m);
  if (surface(p.x, p.z).shore <= 20) continue;
  const distance = Math.min(...buildings.map((b) => Math.hypot(p.x - b.x, p.z - b.z)));
  maxGap = Math.max(maxGap, distance);
}
assert.ok(maxGap < 220, "Empty land between stops");
// Every lot's bounding circle must stay outside the guideway reservation.
for (const p of line.points.filter((_, i) => i % 3 === 0)) {
  for (const b of buildings) {
    if (Math.abs(p.x - b.x) > 64 || Math.abs(p.z - b.z) > 64) continue;
    assert.ok(Math.hypot(p.x - b.x, p.z - b.z) > 18 + Math.hypot(b.w, b.d) / 2);
  }
}
const { rail, train, move } = buildLine(network);
rail.updateMatrixWorld();
for (const stop of line.stations) {
  const { x, y, z, dx, dz } = stop;
  // Shoot through the full platform hall along both sides of the car body.
  for (const h of [0.5, 2.5, 4.7])
    for (const v of [-1.8, 0, 1.8]) {
      const ray = new T.Raycaster(
        new T.Vector3(x - 78 * dx - v * dz, y + h, z - 78 * dz + v * dx),
        new T.Vector3(dx, 0, dz),
        0,
        156,
      );
      assert.ok(!ray.intersectObject(rail, true).some((hit) => hit.object.isMesh), "Blocked station portal");
    }
}
for (const m of [500, 2150, 6123, 6470, 9030, 13450, 15200, 17300]) {
  move(clock.seek(m));
  const cars = train.children.slice(0, carCount);
  for (const [i, car] of cars.entries()) {
    const m0 = m + carPitch * (i - (carCount - 1) / 2);
    car.updateMatrixWorld();
    for (const u of [-5, 5]) {
      const pos = car.localToWorld(new T.Vector3(u, 0, 0));
      assert.ok(pos.distanceTo(line.at(m0 + u)) < 0.02);
    }
  }
}
console.log(
  "Monorail passed · " +
    buildings.length +
    " buildings · max sampled distance " +
    maxGap.toFixed(1) +
    " m · " +
    ((100 * cardinal) / buildings.length).toFixed(1) +
    "% cardinal · max grade " +
    (100 * maxGrade).toFixed(2) +
    "%",
);
