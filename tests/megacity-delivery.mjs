import assert from "node:assert/strict";
import { megacityCity } from "../js/cities/megacity.js";
import { deliveryRoute } from "../js/cities/megacity-delivery.js";
import { buildDelivery } from "../docs/megacity-delivery.js";
import { packGrowth, unpackGrowth } from "../js/cities/megacity-cache.js";

const {
  corridor: { growth },
} = megacityCity.generate();
const delivery = buildDelivery(growth.lanes);
const { route, root, move, follow } = delivery;
const { path, length, signals, sample, dwell, travel, duration } = route;
const cached = unpackGrowth(packGrowth(growth, 4029), 4029);
assert.deepEqual(deliveryRoute(cached.lanes).path, path);
assert.equal(path.filter((p) => p.junction).length, 5);
assert.equal(signals.length, 2);
assert.ok(length > 670 && length < 674);
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.001;
const lanes = path.slice(1).map((p, i) => {
  const q = path[i];
  const lane = growth.lanes.find((l) => (near(l.a, q) && near(l.b, p)) || (near(l.a, p) && near(l.b, q)));
  assert.ok(lane.industrial && !lane.upper && lane.width >= 10);
  return lane;
});
assert.equal(deliveryRoute(lanes.slice(1)), null);
const sheds = growth.buildings.filter((b) => b.x > 1600 && b.x < 2350 && b.z > 3600 && b.z < 3900);
let grade = 0;
for (let m = 0; m < length; m += 0.25) {
  const p = route.at(m),
    q = route.at(m + 0.25);
  grade = Math.max(grade, Math.abs(p.y - q.y) / 0.25);
  // The carrier and its entire width must stay within an actual road.
  assert.ok(
    lanes.some(({ a, b, width }) => {
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
      return (
        Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) + 1.5 < width / 2 &&
        Math.abs(p.y - a.y - (b.y - a.y) * t) < 0.45
      );
    }),
    "Road clearance at " + m,
  );
  for (const b of sheds) assert.ok(Math.hypot(b.x - p.x, b.z - p.z) > Math.hypot(b.w, b.d) / 2 + 3.65);
}
assert.ok(grade < 0.092);
const crate = root.getObjectByName("Geometry crate");
const lifts = root.children.map((o) => o.getObjectByName("Dock lift")).filter(Boolean);
assert.equal(lifts.length, 2);
for (const { start, end, m } of signals) {
  for (const t of [dwell + (start + end) / 2, duration - (start + end) / 2]) {
    const s = move(t);
    assert.ok(s.waiting && s.speed === 0 && Math.abs(s.m - m) < 0.01);
    assert.ok(root.getObjectByName("Carrier 08"));
    assert.ok(root.children.some((o) => o.name === "Junction signal" && o.getObjectByName("Hold").visible));
  }
}
move(0);
assert.ok(crate.visible && crate.position.z < -4);
move(dwell);
assert.ok(Math.abs(crate.position.z) < 1e-6);
move(dwell + travel + dwell - 0.01);
assert.ok(crate.visible && crate.position.z > 4);
move(2 * dwell + travel + 0.2);
assert.ok(!crate.visible && lifts[1].visible);
move(duration - 0.2);
assert.ok(lifts[0].visible && !crate.visible);
for (let t = 0; t < duration; t += 0.1) {
  const p = sample(t),
    q = sample(t + 0.1);
  assert.ok(Math.abs(q.m - p.m) < 1.41 && Math.abs(q.speed - p.speed) < 0.27);
  assert.ok(Math.abs(sample(t - duration).m - p.m) < 0.001);
  move(t);
  assert.ok(Object.values(follow()).every(Number.isFinite));
}
console.log(
  "Workshop run passed · " +
    length.toFixed(1) +
    " m · 5 junctions · 2 signal stops · " +
    (100 * grade).toFixed(2) +
    "% peak grade · cached route and dock transfers verified",
);
