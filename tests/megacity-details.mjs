import assert from "node:assert/strict";
import { megacityCity } from "../js/cities/megacity.js";
import { detailViews } from "../js/cities/megacity-views.js";
import { dwell, wagons } from "../js/cities/megacity-freight.js";
import { neighborhoods } from "../docs/megacity-neighborhoods.js";
import { buildFreight } from "../docs/megacity-freight.js";

const { network, corridor } = megacityCity.generate();
const { streetsGroup, showDetails, showExpansion } = neighborhoods(corridor.growth);
const market = streetsGroup.getObjectByName("Second Street"),
  roofs = streetsGroup.getObjectByName("District rooftops");
for (const layer of [market, roofs]) {
  assert.ok(layer.visible);
  const [mesh, edges] = layer.children;
  assert.ok(mesh.isMesh && edges.isLineSegments);
  for (const { geometry } of [mesh, edges]) {
    const { position, color } = geometry.attributes;
    assert.ok(position.count > 0 && position.count === color.count);
    assert.ok(position.array.every(Number.isFinite));
    geometry.computeBoundingBox();
  }
}
for (const [id, [eye, focus, , name]] of Object.entries(detailViews)) {
  const preset = megacityCity.camera.presets[id === "balconies" ? "Second street" : name];
  assert.deepEqual(Object.values(preset.target), focus);
  assert.ok(Math.abs(preset.radius - Math.hypot(...eye.map((v, i) => v - focus[i]))) < 1e-5, id);
  assert.ok(market.children[0].geometry.boundingBox.containsPoint(preset.target), id);
}
const beacons = streetsGroup.getObjectByName("Roof beacons");
showDetails(false, true);
assert.ok(beacons.visible && !roofs.visible);
showDetails(false);
assert.ok(!beacons.visible);
assert.ok(!market.visible && !roofs.visible && market.parent.visible);
showDetails(true);
showExpansion(false);
assert.ok(beacons.geometry.drawRange.count >= 6);
assert.ok(beacons.geometry.drawRange.count < beacons.geometry.attributes.position.count);
assert.ok(!market.parent.visible && market.visible);
showExpansion(true);
assert.equal(beacons.geometry.drawRange.count, Infinity);
assert.ok(market.parent.visible && roofs.visible);

const { town, train, clock, move } = buildFreight(network, corridor.freight);
for (const [station, loading] of [
  ["Extraction", true],
  ["Foundry", false],
]) {
  const leg = clock.legs.find((l) => l.b.name === station);
  for (const i of [3, 15, 27, 39, 51]) {
    const load = town.getObjectByName(station + " wagon " + i);
    const wagon = train.children[i];
    const handoff = leg.start + leg.travel + dwell * (loading ? i / wagons : 1 - i / wagons);
    // Seek in both directions across the contact frame, including the
    // preceding timetable cycle. A load must have exactly one owner.
    for (const offset of [0.001, -0.001, 0, -0.001 - clock.duration]) {
      move(handoff + offset);
      assert.ok(load.position.distanceTo(wagon.position) < 0.002, station + " " + i);
      assert.notEqual(load.visible, wagon.children[loading ? 2 : 3].visible);
      if (offset) assert.equal(load.visible, loading ? offset < 0 : offset > 0);
    }
    // The first crane can start lifting before the train has stopped.
    const berth = wagon.position.clone();
    move(handoff + (loading ? -2 : 2));
    assert.ok(load.visible && load.position.y > wagon.position.y + 9);
    move(handoff + (loading ? -4 : 4));
    assert.ok(load.visible && Math.abs(load.position.distanceTo(berth) - 19) < 0.001);
  }
}
console.log("Market details passed · " + Object.keys(detailViews).length + " cameras · 10 freight handoffs");
