import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { generateStreets } from "../js/cities/megacity-streets.js";
import { surface } from "../js/cities/megacity-terrain.js";
import { segmentDistance, openings } from "../js/cities/megacity-pilot.js";
import { buildDistrict } from "../docs/megacity-district.js";
import { districtViews } from "../docs/megacity-district-views.js";

const network = generateStreets(),
  { nodes, edges } = network;
const scene = buildDistrict(new T.Group(), new T.Group(), network);
const { pilot, buildings, ground, upper } = scene;
const onRoad = (node, title) => node.links.some((i) => edges[i].title === title);
assert.equal(pilot.entrances.length, 3);
assert.equal(pilot.supports.filter((s) => s.lawn).length, 6);
assert.equal(pilot.supports.filter((s) => s.w === 49).length, 3);
assert.ok(onRoad(pilot.stair, "Old stairs"));
for (const entry of pilot.entrances) {
  assert.ok(onRoad(entry.node, "Market rim"));
  assert.ok(Math.hypot(entry.x, entry.z) > 1514);
  assert.ok(Math.hypot(entry.x - entry.node.x, entry.z - entry.node.z) < 55);
}
for (const { x, z, w } of pilot.supports) {
  assert.ok(surface(x, z).shore > w / Math.sqrt(2));
  for (const edge of edges) {
    const gap = segmentDistance(x, z, nodes[edge.a], nodes[edge.b]);
    assert.ok(gap > w / Math.sqrt(2) + edge.width / 2, "Support inside " + edge.title);
  }
}
assert.ok(buildings.length > 2400);
const shops = buildings.filter((b) => b.lot.market).length;
assert.ok(shops > 1000);
assert.equal(new Set(buildings.map((b) => b.lot)).size, buildings.length);
for (const { lot, floor, foot, floors, angle, front } of buildings) {
  const { x, z, w, d, corners } = lot;
  assert.equal(lot.district, "valley");
  assert.ok(corners.every((c) => foot < c.y && c.y < floor));
  const r = Math.hypot(w, d) / 2;
  const ceiling = Math.hypot(x, z) - r < 400 ? 182 : 216;
  assert.ok(floor + floors * 4 + 4 < ceiling);
  assert.ok((front.z - z) * Math.cos(angle) - (front.x - x) * Math.sin(angle) > d / 2);
  assert.ok(pilot.supports.every((p) => Math.hypot(x - p.x, z - p.z) > r + p.w / Math.sqrt(2)));
}
for (const layer of [upper, ground]) {
  layer.updateMatrixWorld();
  layer.traverse((obj) => {
    if (obj.geometry) assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
  });
}
// Cast through the actual mesh, including the upper offices. The eastern
// apartment intentionally fills the middle of one of the five openings.
function hit(layer, origin, direction) {
  return new T.Raycaster(new T.Vector3(...origin), new T.Vector3(...direction).normalize())
    .intersectObject(layer, true)
    .find((h) => h.object.isMesh);
}
assert.equal(openings.length, 5);
for (const { x, z } of openings) {
  assert.equal(hit(upper, [x, 1500, z], [0, -1, 0]), undefined);
}
const apartment = openings[3];
const roof = () => hit(ground, [apartment.x, 1500, apartment.z], [0, -1, 0]).point.y;
const original = roof();
assert.ok(original > 288);
const views = districtViews(scene);
assert.equal(views.terraces.length, 3);
for (const [eye, focus] of views.terraces) {
  const path = focus.map((v, i) => v - eye[i]);
  const first = hit(upper, eye, path);
  assert.ok(!first || first.distance > Math.hypot(...path), "Park sightline blocked");
}
upper.position.y = 930;
upper.updateMatrixWorld();
assert.equal(roof(), original);
assert.equal(hit(upper, [0, 2000, 0], [0, -1, 0]).point.y, 1130);
console.log(
  "Pilot passed · " +
    buildings.length +
    " plots, " +
    shops +
    " shops, " +
    pilot.supports.length +
    " supports and lifts",
);
