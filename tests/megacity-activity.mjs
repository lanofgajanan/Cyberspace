import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { megacityCity } from "../js/cities/megacity.js";
import { flowCoordinates, rivers, surface } from "../js/cities/megacity-terrain.js";
import { buildActivity } from "../docs/megacity-activity.js";
import { rooftopSignals } from "../docs/megacity-shifts.js";
import { ambientTime, cityLight } from "../js/megacity-light.js";
import { buildStreetStudy } from "../docs/megacity-streets.js";

const { network, corridor } = megacityCity.generate();
const { growth } = corridor;
const activity = buildActivity(growth);
const { fleet, probes, step, focus } = activity;
assert.equal(fleet.length, 80);
assert.equal(probes.length, 11);
const lanes = new Set(fleet.map((f) => f.path));
assert.equal(lanes.size, 8);
for (const path of rivers) {
  // Avoid the fork where both UV strips meet.
  for (const i of [20, 55, 75, 100]) {
    const [m] = flowCoordinates(...path[i]);
    const [next] = flowCoordinates(...path[i + 1]);
    assert.ok(next > m, "Currents should run downstream");
  }
}
const { from, to } = growth.crossing;
const piers = [0.065, 0.13, 0.26, 0.72, 0.875, 0.94].map((u) => ({
  x: from.x + (to.x - from.x) * u,
  z: from.z + (to.z - from.z) * u,
  radius: 36,
}));
// Check submerged columns in the actual road mesh rather than assuming
// that every road crossing has the same support interval.
const streets = buildStreetStudy(new T.Group(), network, false);
const seen = new Set();
for (const group of [streets.layers.roads, streets.layers.paths]) {
  const pos = group.children[0].geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 12) continue;
    const x = pos.getX(i),
      z = pos.getZ(i);
    const key = x + "/" + z;
    if (seen.has(key)) continue;
    seen.add(key);
    if (surface(x, z).shore < -50) piers.push({ x, z, radius: 0 });
  }
}
let checks = 0;
for (const lane of lanes) {
  const length = lane.getLength();
  assert.ok(lane.getPointAt(0).distanceTo(lane.getPointAt(1)) < 0.001);
  for (let m = 0; m < length; m += 5) {
    const { x, z } = lane.getPointAt(m / length);
    assert.ok(surface(x, z).shore < -35, "Hull clearance at " + x + ", " + z);
    for (const p of piers) {
      if (Math.abs(x - p.x) > 65) continue;
      assert.ok(Math.hypot(x - p.x, z - p.z) > p.radius + 12, "Pier clearance at " + x + ", " + z);
    }
    checks++;
  }
}
const eye = new T.Vector3(1720, 12, 2840);
const start = focus("ferry"),
  drone = focus("patrol");
step(1, eye, 0);
assert.ok(Math.hypot(focus("ferry").x - start.x, focus("ferry").z - start.z) > 12);
assert.notEqual(drone.y, focus("patrol").y);
assert.ok(fleet[0].boat.visible && probes[0].drone.visible);
const count = fleet.filter((f) => f.boat.visible).length;
step(1, eye, 4);
assert.ok(fleet.filter((f) => f.boat.visible).length > count);
for (let t = 0; t < 140; t++) {
  step(t, null, 1);
  for (const p of probes) {
    assert.ok(Math.abs(p.drone.position.y - p.height) < p.amplitude + 1);
    assert.ok(Math.abs(Math.hypot(p.x - p.drone.position.x, p.z - p.drone.position.z) - p.radius) < 1e-6);
  }
}
step(0, eye, 0);
assert.deepEqual(focus("ferry"), start);
assert.deepEqual(focus("patrol"), drone);
const lights = rooftopSignals(growth.buildings);
assert.equal(lights.material.uniforms.ambientTime, ambientTime);
assert.ok(lights.geometry.attributes.position.count > 100);
assert.equal(lights.material.uniforms.cityLight, cityLight);
assert.equal(lights.material.depthTest, true);
assert.equal(lights.material.depthWrite, false);
lights.onBeforeRender({ getPixelRatio: () => 1.75 });
assert.equal(lights.material.uniforms.pixelRatio.value, 1.75);
// Both high cameras should frame populated rooftops, including the
// corporate cluster. The satellite used to face the empty mountains.
for (const name of ["Orbital", "Full map"]) {
  const { target, radius, azimuth, polar } = megacityCity.camera.presets[name];
  const camera = new T.PerspectiveCamera(55, 1.3, 0.5, megacityCity.camera.far);
  camera.position.setFromSphericalCoords(radius, polar, azimuth).add(target);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld();
  const points = lights.geometry.attributes.position;
  let count = 0,
    towers = 0;
  for (let i = 0; i < points.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(points, i).project(camera);
    if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) >= 1) continue;
    count++;
    if (points.getY(i) > 950) towers++;
  }
  assert.ok(count >= 15 && towers >= 2, name + " should overlook the beacon field");
}
console.log(
  "River and air patrols passed · " +
    checks +
    " channel samples · " +
    lights.geometry.attributes.position.count +
    " roof beacons.",
);

import { buildCourier } from "../docs/megacity-courier.js";
import { buildWalkers } from "../docs/megacity-walkers.js";
const courier = buildCourier(growth);
for (const [time, pad] of [
  [3, courier.a],
  [39, courier.b],
]) {
  courier.journey.set(time);
  assert.ok(Math.abs(courier.crate.position.y - pad.y - 0.11) < 1e-4);
  assert.equal(courier.crate.position.x, pad.x);
  assert.equal(courier.crate.position.z, pad.z);
}
courier.journey.set(44);
assert.equal(courier.crate.position.y, courier.b.y + 0.11);
courier.journey.release();
const walkers = buildWalkers(growth.lanes);
assert.ok(walkers.people.some((p) => p.robot));
walkers.step(1, { x: -3970, z: -615 });
assert.ok(walkers.root.count > 20);
assert.ok(walkers.root.instanceMatrix.array.every(Number.isFinite));
walkers.step(0, { x: 10000, z: 11000 });
assert.equal(walkers.root.count, 0);
