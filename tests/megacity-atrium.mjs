import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { buildAtrium } from "../docs/megacity-atrium.js";
import { batch, corporateTowers } from "../docs/megacity-models.js";
import { scaleModels } from "../docs/megacity-scale.js";
const group = new T.Group();
scaleModels(group);
const g = batch(group);
corporateTowers(g);
g.finish();
const { cabin, step, journey } = buildAtrium();
const ray = new T.Raycaster(new T.Vector3(0, 233, -392), new T.Vector3(0, 0, -1), 0, 45);
const solid = group.children.filter((o) => o.isMesh).at(-1);
assert.equal(ray.intersectObject(solid).length, 0, "lobby entrance");
ray.ray.set(new T.Vector3(0, 231, -436), new T.Vector3(0, 1, 0));
ray.far = 926;
assert.equal(ray.intersectObject(solid).length, 0, "shaft clearance");
for (let i = 0; i <= 530; i++) {
  const t = i / 10;
  const state = journey.set(t);
  const { x, y, z, radius, polar, heading } = journey.follow(t);
  const eye = new T.Vector3()
    .setFromSpherical(new T.Spherical(radius, polar, heading))
    .add(new T.Vector3(x, y, z));
  assert.ok(Math.abs(eye.y - cabin.position.y - 3.1) < 1e-6);
  if (t >= 19 && t <= 43) assert.ok(Math.abs(eye.z + 436) < 4);
  assert.equal(
    state.chapter,
    journey.chapters.findLastIndex(([at]) => at <= t),
  );
}
assert.equal(cabin.position.y, 1150);
assert.ok(journey.follow(53).polar < 0.5, "look down from the roof");
step(0);
assert.equal(cabin.position.y, 1150);
journey.release();
assert.equal(cabin.position.y, 230);
console.log("North tower, scale study, lobby and 920 m shaft clearance passed.");
