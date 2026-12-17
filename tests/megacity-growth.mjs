import assert from "node:assert/strict";
import { generateCorridor } from "../js/cities/megacity.js";
import { generateStreets } from "../js/cities/megacity-streets.js";
import { surface, groundAt } from "../js/cities/megacity-terrain.js";

const network = generateStreets();
const { growth, line, freight, highway } = generateCorridor(network);
const { buildings, lanes, crossing } = growth;
const added = buildings.filter((b) => b.extension);
assert.ok(added.length > 18000);
assert.deepEqual(
  generateCorridor(network).growth.buildings,
  buildings,
  "Repeatable footprints and upper entrances",
);
const axis = added.filter((b) => Math.abs(Math.sin(2 * b.angle)) < Math.sin(Math.PI / 9)).length;
assert.ok(axis / added.length < 0.31, "No dominant orthogonal grid");
const upper = new Set(
  lanes
    .filter((l) => l.upper)
    .map(({ a, b }) => [(a.x + b.x) / 2, (a.z + b.z) / 2, (a.y + b.y) / 2 + 21].join()),
);
const cells = new Map();
const key = (x, z) => Math.floor(x / 125) + 1000 * Math.floor(z / 125);
for (const b of buildings) {
  const r = Math.hypot(b.w, b.d) / 2,
    k = key(b.x, b.z);
  if (b.extension) {
    assert.ok(surface(b.x, b.z).shore > r && groundAt(b.x, b.z) !== null && highway.clear(b));
    assert.ok(b.foot < b.y && b.h > 0);
    if (b.landing) {
      assert.ok(upper.has([b.landing.x, b.landing.z, b.landing.y].join()));
      assert.ok(b.landing.y > b.y && b.landing.y + 3 <= b.y + b.h, "Mezzanine within a facade");
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = cells.get(k + i + j * 1000);
        if (cell)
          for (const p of cell)
            assert.ok((p.x - b.x) ** 2 + (p.z - b.z) ** 2 >= (r + p.r) ** 2, "No overlapping lots");
      }
  }
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push({ x: b.x, z: b.z, r });
}
for (const end of [crossing.from, crossing.to]) {
  assert.ok(
    lanes.some(({ a }) => a.x === end.x && a.z === end.z && a.y === end.y),
    "Bridge meets a street",
  );
}
const distances = [];
function gap(p) {
  if (surface(p.x, p.z).shore < 60 || Math.hypot(p.x, p.z) < 1740 || groundAt(p.x, p.z) === null) return;
  // Yard buildings are in the industrial renderer. Count housing and
  // workshops only on the urban approaches outside those reservations.
  if (freight.stations.some((s) => Math.abs(p.x - s.x) < 780 && Math.abs(p.z - s.z) < 970)) return;
  let d = Infinity;
  const k = key(p.x, p.z);
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const bucket = cells.get(k + i + 1000 * j);
      if (bucket) for (const b of bucket) d = Math.min(d, Math.hypot(p.x - b.x, p.z - b.z));
    }
  distances.push(d);
}
for (const e of network.edges)
  if (!e.bridge && ["Old trade road", "South crossing", "East crossing"].includes(e.title))
    gap(network.nodes[e.a]);
for (const rail of [line, freight])
  for (let m = 0; m < rail.length; m += 50) {
    const p = rail.at(m);
    if (surface(p.x, p.z).height < p.y + 13) gap(p);
  }
distances.sort((a, b) => a - b);
const p95 = distances[Math.floor(distances.length * 0.95)];
assert.ok(p95 < 140 && distances.at(-1) < 320, "No large breaks between neighborhoods along dry approaches");

// Estimate developed land by the union of the lots with a 36 m allowance
// for frontage and half streets. The annulus is the known stacked pilot.
// Exclude the central lawn, water, vacant slopes and factory parcels.
function share(step) {
  const area = new Map();
  function mark(i, j, level) {
    const k = i * 2000 + j;
    area.set(k, Math.max(area.get(k) ?? 0, level));
  }
  for (const b of buildings) {
    if (b.kind === "works") continue;
    const r = Math.hypot(b.w, b.d) / 2 + 36;
    for (let i = Math.floor((b.x - r) / step); i <= Math.floor((b.x + r) / step); i++)
      for (let j = Math.floor((b.z - r) / step); j <= Math.floor((b.z + r) / step); j++)
        if (Math.hypot((i + 0.5) * step - b.x, (j + 0.5) * step - b.z) < r) mark(i, j, b.landing ? 2 : 1);
  }
  for (let i = -Math.ceil(1500 / step); i < 1500 / step; i++)
    for (let j = -Math.ceil(1500 / step); j < 1500 / step; j++) {
      const r = Math.hypot(i + 0.5, j + 0.5) * step;
      if (r > 400 && r <= 1500) mark(i, j, 2);
    }
  let total = 0,
    stacked = 0;
  for (const [k, level] of area) {
    const i = Math.round(k / 2000),
      j = k - i * 2000;
    if (surface((i + 0.5) * step, (j + 0.5) * step).shore < 0) continue;
    total++;
    if (level === 2) stacked++;
  }
  return stacked / total;
}
const measured = share(25);
assert.ok(measured >= 0.4 && measured <= 0.5 && Math.abs(measured - share(50)) < 0.01);
console.log(
  `Growth passed · ${added.length} added · ${((axis / added.length) * 100).toFixed(1)}% cardinal · ${(measured * 100).toFixed(1)}% stacked estimate · ${distances.length} route samples · p95 ${p95.toFixed(1)} m · max ${distances.at(-1).toFixed(1)} m`,
);
