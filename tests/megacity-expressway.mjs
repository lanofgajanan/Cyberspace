import { guidedViews } from "../js/cities/megacity-views.js";
import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { megacityCity } from "../js/cities/megacity.js";
import { surface } from "../js/cities/megacity-terrain.js";
import { deckLevel } from "../js/cities/megacity-expressway.js";
import { buildMegacityScene } from "../js/megacity-scene.js";
import { buildExpressway } from "../js/megacity-expressway.js";
import { cutUniforms } from "../docs/megacity-freight-track.js";

const city = megacityCity.generate();
const { highway, growth, line } = city.corridor;
const { road, at, vehicle, spans, branch, piers } = highway;
assert.equal(city.worldSize, 30000);
assert.equal(line.stations.length, 5);
assert.ok(growth.buildings.length > 9000 && growth.buildings.every(highway.clear));
const start = road.at(0),
  end = road.at(road.length);
assert.ok(
  city.network.edges.some((e) => {
    const p = city.network.nodes[e.a];
    return (
      e.title === "Old trade road" && p.x === start.x && p.z === start.z && Math.abs(p.y - start.y) < 0.3
    );
  }),
);
assert.ok(Math.abs(Math.hypot(end.x, end.z) - 1492) < 0.01);
assert.equal(end.y, deckLevel);
assert.ok(road.length > 3600 && road.length < 3650);

for (const p of spans) {
  for (const side of [-1, 0, 1]) {
    const q = at(p.m, p.upper, side * (p.upper ? 5 : 10));
    assert.ok(q.y > surface(q.x, q.z).height, "Pavement must clear the slope");
  }
  for (const r of line.points) {
    if (Math.abs(r.x - p.x) > 23 || Math.abs(r.z - p.z) > 23) continue;
    assert.ok(p.y - r.y > 28, "Leave room above Line 01");
  }
}
for (const p of piers) {
  if (!p.upper) continue;
  assert.ok(
    spans.every((q) => q.upper || Math.hypot(p.x - q.x, p.z - q.z) > 17),
    "Upper piers must miss the lower carriageway",
  );
}

let crossings = 0;
for (let i = 1; i < road.points.length; i++) {
  const a = road.points[i - 1],
    b = road.points[i];
  const f = branch(b.x);
  if (branch(a.x).side * f.side < 0) crossings++;
  if (b.x > -4100 && b.x < -3250 && Math.abs(f.side) < 16) assert.ok(f.lift > 14);
  for (const upper of [false, true]) {
    const p = vehicle(a.m, upper),
      q = vehicle(b.m, upper);
    const distance = Math.hypot(p.x - q.x, p.z - q.z);
    assert.ok(Math.abs(q.y - p.y) < distance * 0.095);
    assert.ok(Math.cos(q.angle - p.angle) > 0.985, "No sudden steering changes");
  }
}
assert.equal(crossings, 2);

// Check the rendered deck, including taper geometry, instead of relying
// solely on two coincident mathematical centerlines at a merge.
const mesh = buildExpressway(highway).root.children.find((o) => o.isMesh);
const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 6.5);
for (const upper of [false, true]) {
  for (let m = 5; m < road.length; m += 15) {
    const p = vehicle(m, upper);
    ray.ray.origin.set(p.x, p.y + 6, p.z);
    const hit = ray.intersectObject(mesh, false)[0];
    assert.ok(
      hit && Math.abs(hit.distance - 6) < 0.25,
      "Clear driving surface at " + m + " m, upper=" + upper,
    );
  }
}
const camera = new T.PerspectiveCamera();
const scene = new T.Scene();
const world = buildMegacityScene(scene, city, {
  isFlying: () => false,
  getCamera: () => camera,
  getRadius: () => 830,
});
world.setEconomy(true);
const { underground, buildingEdges, roads, roadEdges } = world.layers;
assert.ok(underground.children.length && buildingEdges.children.length && roadEdges.children.length);
assert.equal(world.guidedPlayback, false);
roads.position.y = roadEdges.position.y = 120;
const original = roadEdges.children.length;
for (let n = 0; n < 4; n++) world.update(0.01);
assert.ok(roadEdges.children.length > original);
assert.ok(roadEdges.children.slice(original).every((line) => line.position.y === 0));
roads.position.y = roadEdges.position.y = 0;
for (const preset of Object.values(megacityCity.camera.presets)) {
  if (!preset.follow) continue;
  const look = world.follow(preset);
  const p = look();
  world.update(0.1);
  const q = look();
  assert.ok([p.x, p.y, p.z, q.x, q.y, q.z].every(Number.isFinite));
  if (preset.follow === "cargo" || guidedViews.has(preset.follow)) assert.notDeepEqual(p, q);
  else assert.notEqual(p.x, q.x);
}
assert.ok(world.sparseDotView.children.length && cutUniforms.boreMap.value);
world.dispose();
assert.equal(scene.children.length, 0);
assert.equal(cutUniforms.boreMap.value, null);
console.log(
  "Megacity v2 passed. " +
    road.length.toFixed(1) +
    " m, " +
    crossings +
    " flyovers, " +
    piers.length +
    " supports, " +
    growth.buildings.length +
    " corridor buildings.",
);
