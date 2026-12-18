import assert from "node:assert/strict";
import { generateStreets } from "../js/cities/megacity-streets.js";
import { buildCoaches } from "../docs/megacity-coach.js";
import { groundAt } from "../js/cities/megacity-terrain.js";
const network = generateStreets();
const { route, journey, step, fleet } = buildCoaches(network);
assert.equal(route.stops.length, 2);
assert.ok(route.length > 25000 && route.length < 26000);
for (let i = 1; i < route.ids.length; i++) {
  const a = route.ids[i - 1],
    b = route.ids[i];
  assert.ok(
    network.nodes[a].links.some((link) => {
      const e = network.edges[link];
      return !e.walkOnly && e.kind === "avenue" && (e.a === b || e.b === b);
    }),
  );
}
for (const p of route.stops) {
  for (const time of [p.arrival + 0.05, p.t - 0.01]) {
    const q = route.sample(time);
    assert.equal(q.m, p.m);
    assert.equal(q.speed, 0);
    assert.ok(q.waiting);
  }
}
let min = Infinity;
for (const rev of [true, false]) {
  let prev = route.sample(0, rev);
  for (let i = 1; i < route.travel * 10; i++) {
    const p = route.sample(i / 10, rev);
    assert.ok(Math.hypot(p.x - prev.x, p.z - prev.z) < 2.5);
    assert.ok(Math.abs(p.speed - prev.speed) < 0.181);
    assert.ok(Math.cos(p.angle - prev.angle) > 0.98);
    const ground = groundAt(p.x, p.z);
    if (ground !== null) min = Math.min(min, p.y - ground);
    prev = p;
  }
}
console.log("Minimum sampled ground clearance", min);
assert.ok(min >= 0);
journey.set(141);
const pos = fleet[0].position.clone();
step(15);
assert.ok(fleet[0].position.equals(pos));
journey.release();
assert.ok(!fleet[0].position.equals(pos));
console.log("Cross-city coach passed · 2 depots, 2 stops, both directions.");
