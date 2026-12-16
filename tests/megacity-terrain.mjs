import assert from "node:assert/strict";
import {
  HALF,
  groundAt,
  channel,
  surface,
  gardenValley,
  rivers,
  sites,
  fracture,
  crossings,
} from "../js/cities/megacity-terrain.js";

assert.equal(HALF, 15000);
assert.equal(groundAt(HALF + 1, 0), null);
assert.equal(groundAt(0, -HALF - 1), null);
assert.deepEqual(sites.valley, [0, 0]);

// Use the same area and percentile comparison as the Chongqing reference.
const heights = [];
for (let z = -1500; z <= 1500; z += 40)
  for (let x = -2500; x <= 2500; x += 40) {
    const y = groundAt(x, z);
    heights.push(y);
    if (Math.hypot(x, z) <= 1740) assert.equal(y, gardenValley(x, z));
  }
heights.sort((a, b) => a - b);
const relief = heights[Math.floor(heights.length * 0.9)] - heights[Math.floor(heights.length * 0.1)];
assert.ok(relief > 90 && relief < 160);

assert.deepEqual(rivers[1].at(-1), sites.confluence);
assert.ok(rivers[0].some(([x, z]) => x === sites.confluence[0] && z === sites.confluence[1]));
for (const path of rivers)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [c, d] = path[i];
    for (let j = 0; j <= 6; j++) {
      const sample = surface(a + ((c - a) * j) / 6, b + ((d - b) * j) / 6);
      assert.ok(sample.shore < 0);
      assert.equal(sample.height, 0);
    }
  }
for (let z = -2740; z <= 2570; z += 10) assert.ok(surface(channel(z), z).shore < 0);

let clearance = Infinity,
  peak = 0;
for (let z = -HALF; z <= HALF; z += 25) {
  const [a, b] = fracture(z);
  assert.ok(a <= b && a > sites.station[0] && b < HALF);
  if (b > a) {
    assert.equal(groundAt((a + b) / 2, z), null);
    clearance = Math.min(clearance, surface(a, z).shore, surface(b, z).shore);
  }
  if (z % 250 === 0)
    for (let x = -HALF; x <= HALF; x += 250) {
      const y = groundAt(x, z);
      if (y === null) {
        assert.ok(x > a && x < b);
        continue;
      }
      assert.ok(Number.isFinite(y) && y >= 0);
      peak = Math.max(peak, y);
    }
}
assert.ok(peak > 1400);
assert.ok(clearance > 1000);
for (const z of crossings) {
  const [a, b] = fracture(z);
  assert.ok(b - a > 300);
  assert.ok(groundAt(a, z) > 0 && groundAt(b, z) > 0);
}
for (const [x, z] of [sites.extraction, sites.foundry]) {
  assert.ok(surface(x, z).shore > 0 && groundAt(x, z) < 80);
}
console.log(
  `Terrain passed · central relief ${relief.toFixed(1)} m · minimum sampled rift clearance ${Math.round(clearance)} m`,
);
