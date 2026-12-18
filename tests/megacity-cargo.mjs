import assert from "node:assert/strict";
import { createManifest } from "../docs/megacity-manifest.js";
import { wagon, carrierStart, relayM, wagonOffset } from "../js/cities/megacity-cargo.js";
import { megacityCity } from "../js/cities/megacity.js";
import { buildCargoJourney } from "../docs/megacity-cargo.js";
import { buildDelivery } from "../docs/megacity-delivery.js";
import { buildFreight } from "../docs/megacity-freight.js";
const city = megacityCity.generate();
const freight = buildFreight(city.network, city.corridor.freight),
  delivery = buildDelivery(city.corridor.growth.lanes);
const journey = buildCargoJourney(freight, delivery);
const { tracked, root, site, duration, chapters } = journey;
const flat = freight.train.children[wagon];
const hook = freight.hoists.find((h) => h.id === 0 && h.wagon === wagon);
const dockCopies = [];
delivery.root.traverse((o) => {
  if (o.name === "Dock lift") dockCopies.push(o);
});
assert.equal(dockCopies.length, 2);
assert.equal(root.visible, false);
assert.equal(chapters.length, 10);
assert.equal(journey.sample(-1).t, 0);
assert.equal(journey.sample(duration + 1).t, duration);
const inspect = (t) => {
  const state = journey.set(t);
  assert.ok(root.visible && tracked.visible && root.getObjectByName("C27") === tracked);
  assert.ok(
    ![hook.cargo, flat.children[2], flat.children[3], delivery.crate, ...dockCopies].some((o) => o.visible),
  );
  assert.ok(state.status && !state.status.includes("NaN"));
  const pose = journey.follow(t);
  assert.ok(Object.values(pose).every(Number.isFinite));
  assert.ok(journey.follow(t, 0.47).radius > pose.radius);
  return { p: tracked.position.clone(), q: tracked.quaternion.clone(), pose, state };
};
for (const t of [...chapters.map(([t]) => t), 18, 132, 165, site + 4, site + 16]) {
  const a = inspect(Math.max(0, t - 1e-5)),
    b = inspect(t + 1e-5);
  assert.ok(a.p.distanceTo(b.p) < 0.005, "Cargo jumped at " + t);
  assert.ok(a.q.angleTo(b.q) < 0.001, "Cargo rotated at " + t);
  const d = a.pose.heading - b.pose.heading;
  assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.001, "Camera jumped at " + t);
  assert.ok(Math.abs(a.pose.polar - b.pose.polar) < 0.001 && Math.abs(a.pose.radius - b.pose.radius) < 0.001);
}
const snapshots = [];
for (let t = 0; t <= duration; t += 0.25) {
  const sample = inspect(t);
  const prev = snapshots.at(-1);
  if (prev) {
    const distance = sample.p.distanceTo(prev.p);
    assert.ok(
      distance < (t >= 21 && t <= 126 ? 46 : t >= 132 && t <= 148 ? 6.4 : 5),
      "Unexpected displacement at " + t,
    );
  }
  snapshots.push(sample);
}
for (let i = snapshots.length - 1; i >= 0; i -= 19) {
  assert.deepEqual(inspect(i * 0.25), snapshots[i], "Backward seek at " + i * 0.25);
}
assert.equal(freight.clock.sample(inspect(88).state.rail).station, "Assembly");
const { state } = inspect(126);
assert.ok(Math.abs(freight.clock.sample(state.rail).m + wagonOffset - relayM) < 0.001);
assert.ok(inspect(148).p.y - inspect(165).p.y > 180);
for (const t of [0, 4, 21, 49, delivery.route.travel + 14]) {
  const { p, q } = inspect(carrierStart + t);
  const carried = delivery.crate.position
    .clone()
    .applyQuaternion(delivery.truck.quaternion)
    .add(delivery.truck.position);
  assert.ok(p.distanceTo(carried) < 1e-6 && q.angleTo(delivery.truck.quaternion) < 1e-6);
}
const final = inspect(duration);
assert.ok(final.state.status.includes("Delivered"));
assert.ok(final.p.y - inspect(site).p.y > 44);
assert.ok(Number.isInteger(duration));
const player = createManifest(journey);
player.tick(duration + 10);
assert.equal(player.playing, false);
assert.deepEqual(tracked.position, final.p);
player.close();
assert.equal(root.visible, false);
assert.equal(hook.crane.scale.x, 1);
assert.equal(delivery.crate.visible, true);
freight.move(0);
assert.ok(flat.children[2].visible);
console.log(
  "C27 passed · 10 chapters, " + snapshots.length + " samples, reverse seeks, release and arrival.",
);
