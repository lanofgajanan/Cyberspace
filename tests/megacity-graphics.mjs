import { updateLighting, officeShift, marketShift } from "../js/megacity-light.js";
import assert from "node:assert/strict";
import * as T from "../map/vendor/three.js";
import { qualityPolicy, pixelScale, levels } from "../js/graphics.js";
import { neighborhoods } from "../docs/megacity-neighborhoods.js";
import { cityLight, lightAt, cityTime, cycleMs, lightSurfaces } from "../js/megacity-light.js";
import { districtEffects } from "../docs/megacity-effects.js";

for (const [fraction, value, label] of [
  [0, -1, "00:00"],
  [0.25, 0, "06:00"],
  [0.5, 1, "12:00"],
  [0.75, 0, "18:00"],
  [1, -1, "00:00"],
]) {
  const now = fraction * cycleMs;
  assert.ok(Math.abs(lightAt("Cycle", now) - value) < 1e-9);
  assert.equal(cityTime(now), label);
  assert.equal(lightAt("Day", now), 1);
  assert.equal(lightAt("Night", now), -1);
  assert.equal(lightAt("Original", now), 0);
}
assert.equal(cityTime(cycleMs - 1), "23:59");
assert.ok(Math.abs(lightAt("Cycle", cycleMs - 1) - lightAt("Cycle", 0)) < 1e-8);
const shader = {
  uniforms: {},
  vertexShader: T.ShaderLib.basic.vertexShader,
  fragmentShader: T.ShaderLib.basic.fragmentShader,
};
lightSurfaces(shader);
assert.equal(shader.uniforms.cityLight, cityLight);
assert.match(shader.fragmentShader, /diffuseColor.rgb \*=/);

updateLighting("Day", 0);
const dayOffice = officeShift.value,
  dayMarket = marketShift.value;
updateLighting("Night", 0);
assert.ok(officeShift.value > 0 && officeShift.value < dayOffice && marketShift.value > dayMarket);
updateLighting("Cycle", (cycleMs * 6) / 24);
const dawn = marketShift.value;
updateLighting("Cycle", (cycleMs * 18) / 24);
assert.ok(marketShift.value > dawn);
updateLighting("Cycle", (cycleMs * 21) / 24);
assert.ok(officeShift.value < dayOffice);
updateLighting("Original", 0);
assert.equal(officeShift.value + marketShift.value + cityLight.value, 0);
const q = qualityPolicy("unknown");
function samples(n, fps) {
  for (let i = 0; i < n; i++) q.sample(fps);
}
assert.equal(q.mode, "Auto");
assert.equal(q.level, "Balanced");
samples(3, 12);
q.sample(40);
samples(3, 12);
assert.equal(q.level, "Balanced");
q.sample(12);
assert.equal(q.level, "Economy");
samples(42, 60);
assert.equal(q.level, "Ultra");
samples(14, 120);
assert.equal(q.level, "Ultra");
samples(4, 23);
samples(28, 60);
assert.equal(q.level, "High");
for (const mode of levels) {
  q.choose(mode);
  samples(20, 10);
  samples(50, 110);
  assert.equal(q.level, mode);
}
for (const [w, h, dpr] of [
  [390, 844, 3],
  [1440, 900, 1],
  [6016, 3384, 2],
  [8800, 280, 1],
]) {
  let last = 0;
  for (const level of levels) {
    const scale = pixelScale(level, dpr, w, h, 4096);
    assert.ok(scale > 0 && scale >= last);
    assert.ok(Math.max(w, h) * scale <= 4096 && w * h * scale ** 2 <= 12000001);
    last = scale;
  }
}

const town = neighborhoods({
  buildings: [{ x: 30, y: 5, z: 10, foot: 0, style: 0.32, w: 18, d: 14, h: 45, angle: 0 }],
  lanes: [],
  crossing: { from: { x: 0, y: 10, z: 0 }, to: { x: 900, y: 18, z: 100 } },
});
const works = neighborhoods({
  buildings: [{ x: 20, y: 3, z: 10, foot: 0, style: 0.2, w: 24, d: 21, h: 23, angle: 0, kind: "works" }],
  lanes: [],
});
assert.ok(works.group.children[0].geometry.attributes.scheduled.array.every((value) => value === 0));
assert.ok(town.group.children[0].geometry.attributes.scheduled.array.every((value) => value === 1));
const { scan, interior } = town.group.children[0].material.uniforms;
const glow = town.streetsGroup.getObjectByName("Local lights");
assert.equal(glow.material.uniforms.cityLight, cityLight);
assert.equal(town.group.children[0].material.uniforms.cityLight, cityLight);
town.quality(2, false);
assert.ok(glow.visible && !scan.value && !interior.value);
town.quality(3, false);
assert.ok(interior.value && !scan.value);
town.tick(0);
const probe = town.streetsGroup.getObjectByName("Cable inspection");
const start = probe.position.clone();
town.tick(2);
assert.ok(probe.position.distanceTo(start) > 1);
town.quality(1, true);
assert.ok(scan.value && !interior.value && !glow.visible && !probe.visible);
town.quality(4, false);
assert.ok(!scan.value && probe.visible);

const group = new T.Group(),
  fx = districtEffects(group);
fx.setLevel(2);
assert.equal(group.children.length, 0);
fx.setLevel(3);
fx.update(0);
const street = group.getObjectByName("Buried street");
assert.ok(street.visible);
fx.update(20);
assert.ok(!street.visible);
fx.update(60);
assert.ok(street.visible);
fx.setLevel(1);
fx.update(60);
assert.ok(group.children.every((o) => !o.visible));
fx.setLevel(4);
assert.equal(group.children.length, 2);
for (const obj of group.children) assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
console.log(
  "Graphics presets, adaptive quality, day and night, independent LiDAR and district effects passed.",
);
