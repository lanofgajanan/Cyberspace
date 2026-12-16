import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { freightLine, halfTrain, pitch, wagons } from "../js/cities/megacity-freight.js";
import { crossings, groundAt, surface } from "../js/cities/megacity-terrain.js";
import { generateStreets } from "../js/cities/megacity-streets.js";
import { buildFreight } from "../docs/megacity-freight.js";
import { cutUniforms } from "../docs/megacity-freight-track.js";

const { line, clock, move, train, town, rail } = buildFreight(generateStreets());
assert.deepEqual(line.points, freightLine().points);
assert.deepEqual(
  line.stations.map((p) => p.name),
  ["Extraction", "Assembly", "Foundry"],
);
assert.equal(train.children.length, wagons + 2);
assert.ok(line.stations[0].m > halfTrain + 50 && line.length - line.stations.at(-1).m > halfTrain + 50);
for (const s of line.stations) {
  for (let u = -halfTrain; u <= halfTrain; u += 4) {
    const f = line.frame(s.m + u);
    assert.ok(Math.abs(f.y - s.y) < 1e-5 && Math.abs(f.angle - s.angle) < 1e-5, "Level yard");
  }
  assert.ok(Math.abs(s.m - clock.sample(clock.seek(s.m)).m) < 1e-5);
}
const [inlet, outlet] = line.bypass.map((m) => line.at(m));
assert.ok(Math.abs(inlet.z - outlet.z) < 0.01);
assert.ok(Math.abs(inlet.z - line.stations[1].z) > 54);
const cross = line.spans.filter((s) => s.kind === "rift");
assert.equal(cross.length, 1);
assert.ok(line.river.end < line.rift.start && line.rift.end - line.rift.start < 2 * halfTrain);
const middle = (line.rift.start + line.rift.end) / 2;
for (const dir of [-1, 1]) {
  const end = line.at(middle + dir * halfTrain);
  assert.ok(groundAt(end.x, end.z) > end.y + 12, "Both locomotives must fit inside tunnel entrances");
}
let maxGrade = 0,
  minRadius = Infinity;
const mask = cutUniforms.boreMap.value.image;
for (const p of line.points) {
  const f = line.frame(p.m);
  const a = line.frame(p.m - 2),
    b = line.frame(p.m + 2);
  maxGrade = Math.max(maxGrade, Math.abs(Math.tan(f.pitch)));
  minRadius = Math.min(minRadius, 4 / Math.hypot(a.dx - b.dx, a.dz - b.dz));
  if (p.gradeType === "rift") assert.ok(Math.abs(p.z - crossings[1]) < 0.01);
  if (p.gradeType === "viaduct") assert.ok(groundAt(p.x, p.z) != null && surface(p.x, p.z).shore >= 0);
  // Check the actual cut mask on the centerline and both sides of the vehicles.
  for (const v of [-2, 0, 2]) {
    const x = Math.floor((p.x - f.dz * v + 10240) / 6);
    const z = Math.floor((p.z + f.dx * v - 2048) / 6);
    assert.ok(Math.abs(mask.data[z * mask.width + x] * 2 - p.y) < 2);
  }
}
assert.ok(maxGrade < 0.03 && minRadius > 580);
for (const group of [town, rail]) {
  group.updateMatrixWorld();
  group.traverse((child) => {
    if (child.geometry) assert.ok(child.geometry.attributes.position.array.every(Number.isFinite));
  });
}
// Verify a clear loading gauge under each crane and along the shed.
for (const s of line.stations) {
  for (const v of [-1.9, 0, 1.9]) {
    for (const h of [0.2, 4.95]) {
      const start = new T.Vector3(s.x - 500 * s.dx - v * s.dz, s.y + h, s.z - 500 * s.dz + v * s.dx);
      const ray = new T.Raycaster(start, new T.Vector3(s.dx, 0, s.dz), 0, 1000);
      assert.ok(!ray.intersectObject(town, true).some((h) => h.object.isMesh), "Yard obstructed");
    }
  }
}
for (const [i, leg] of clock.legs.entries()) {
  const mid = move(leg.start + leg.travel + 7.5);
  assert.equal(mid.v, 0);
  assert.ok(Math.abs(mid.load - [1, 0.5, 0, 0.5][i]) < 1e-6);
  assert.ok(Math.abs(mid.processed - [0.5, 1, 0.5, 0][i]) < 1e-6);
  const cars = train.children.slice(1, -1);
  const count = cars.filter((c) => c.children[2].visible || c.children[3].visible).length;
  assert.ok(Math.abs(count - mid.load * wagons) <= 1);
}
for (const m of [1270, 4400, 9250, 13500, middle, 27190, 30500]) {
  move(clock.seek(m));
  for (const [i, car] of train.children.entries()) {
    const center = m + pitch * (i - (wagons + 1) / 2);
    car.updateMatrixWorld();
    for (const u of [-5.4, 5.4]) {
      const p = car.localToWorld(new T.Vector3(u, 0, 0));
      assert.ok(p.distanceTo(line.at(center + u)) < 0.025);
    }
  }
}
console.log(
  "Freight passed · " +
    line.length.toFixed(0) +
    " m · " +
    2 * halfTrain +
    " m train · " +
    (100 * maxGrade).toFixed(2) +
    "% max grade · " +
    minRadius.toFixed(0) +
    " m min curve",
);
