import assert from "node:assert/strict";
import { buildFracture, descent, levels } from "../docs/megacity-fracture.js";
import { buildBoundary } from "../docs/megacity-boundary.js";
import { depthViews } from "../js/cities/megacity-views.js";
import { fracture, pit, surface } from "../js/cities/megacity-terrain.js";

const { root, cabin, journey, step } = buildFracture();
const edge = buildBoundary();
for (const group of [root, edge.root])
  group.traverse((o) => {
    if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  });
function inside(x, z) {
  const [a, b] = fracture(z);
  assert.ok(a < x && x < b, `Camera outside the cut at ${x}, ${z}`);
}
for (const [[x, y, z]] of Object.values(depthViews)) if (y < 0) inside(x, z);
assert.equal(levels.length, 6);
assert.deepEqual(
  journey.chapters,
  levels.map(([t, , label]) => [t, label]),
);
for (const [at, h] of levels) {
  assert.equal(descent(at).height, h);
  assert.equal(descent(at + 4).height, h);
}
let previous = Infinity;
for (let i = 0; i <= journey.duration * 10; i++) {
  const t = i / 10;
  const { chapter } = journey.set(t);
  assert.equal(chapter, descent(t).chapter);
  assert.ok(cabin.position.y <= previous);
  previous = cabin.position.y;
  for (const ratio of [0.49, 1.7]) {
    const { x, z, radius, heading, polar } = journey.follow(t, ratio);
    inside(
      x + radius * Math.sin(polar) * Math.sin(heading),
      z + radius * Math.sin(polar) * Math.cos(heading),
    );
  }
}
assert.equal(previous, -902);
step(11);
assert.equal(cabin.position.y, -902);
journey.release();
assert.equal(cabin.position.y, 70);
step(172);
assert.equal(cabin.position.y, 180);
assert.ok(Number.isFinite(surface(pit.x, pit.z).height));
edge.step(5);
assert.ok(edge.trace.visible);
edge.step(31);
assert.ok(!edge.trace.visible);
edge.step(63);
assert.ok(edge.trace.visible);
console.log("Six landings, camera clearance, ambient return and boundary passed.");
