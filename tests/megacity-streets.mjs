import assert from "node:assert/strict";
import { generateStreets, grades } from "../js/cities/megacity-streets.js";
import { crossings, surface } from "../js/cities/megacity-terrain.js";

const { nodes, edges, parcels } = generateStreets();
assert.deepEqual(generateStreets(), { nodes, edges, parcels });

function traverse(includePaths) {
  const visited = new Set([0]);
  for (const id of visited) {
    for (const index of nodes[id].links) {
      const e = edges[index];
      assert.ok(id === e.a || id === e.b);
      if (includePaths || e.kind !== "stairs") {
        visited.add(e.a);
        visited.add(e.b);
      }
    }
  }
  return visited;
}
assert.equal(traverse(true).size, nodes.length);
const cars = traverse(false);
const required = new Set([
  "Old trade road",
  "Market rim",
  "Quay descent",
  "Quay bridge",
  "Station forecourt",
  "East crossing",
  "South crossing",
]);
const reached = new Set(),
  quays = new Set();
let rift = false,
  previous = null,
  tradeLength = 0;
for (const [index, e] of edges.entries()) {
  const a = nodes[e.a],
    b = nodes[e.b];
  assert.ok(e.length > 0 && a.links.includes(index) && b.links.includes(index));
  assert.ok(Math.abs(a.y - b.y) <= grades[e.kind] * e.length + 0.0001);
  if (a.rift || b.rift) {
    assert.equal(e.title, "East crossing");
    assert.ok(Math.abs(a.z - crossings[0]) < 1);
    rift = true;
  }
  assert.equal(e.walkOnly, e.kind === "stairs" || !cars.has(e.a));
  if (e.kind === "street" || e.kind === "avenue" || required.has(e.title)) {
    assert.ok(cars.has(e.a) && cars.has(e.b) && !e.walkOnly, e.title);
    if (required.has(e.title)) reached.add(e.title);
  }
  if (e.title === "Old trade road") {
    if (previous !== null) assert.equal(e.a, previous);
    previous = e.b;
    tradeLength += e.length;
  }
  if (e.title === "Quay bridge" && a.water) quays.add(Math.round(a.z / 100));
}
assert.equal(quays.size, 4);
assert.ok(rift);
assert.deepEqual(reached, required);
for (const p of nodes) {
  assert.ok(Number.isFinite(p.y));
  if (!p.rift) assert.ok(p.y >= p.ground);
  if (p.water) assert.ok(p.y >= 9);
}

// Every lot faces a real segment. Check no water frontage intrudes into the
// channel and no two reservations overlap, including across district edges.
const cells = new Map();
for (const p of parcels) {
  const e = edges[p.edge],
    a = nodes[e.a],
    b = nodes[e.b];
  const r = Math.hypot(p.w, p.d) / 2;
  assert.ok(surface(p.x, p.z).shore > r);
  assert.ok(p.corners.every((c) => surface(c.x, c.z).shore > 0));
  const dx = p.x - (a.x + b.x) / 2,
    dz = p.z - (a.z + b.z) / 2;
  assert.ok(Math.abs(dx * (a.x - b.x) + dz * (a.z - b.z)) < 0.001);
  const key = Math.floor(p.x / 100) * 1000 + Math.floor(p.z / 100);
  for (const i of [-1000, 0, 1000])
    for (const j of [-1, 0, 1]) {
      for (const q of cells.get(key + i + j) ?? []) {
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= r + q.r);
      }
    }
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push({ ...p, r });
}
assert.ok(parcels.some((p) => p.market));
for (const name of ["north", "west", "valley"]) assert.ok(parcels.some((p) => p.district === name));

// Compare the dominant pair of perpendicular bearings over the central
// 10 x 6 km crop. A rotated square grid would still score 100%.
const bins = Array(90).fill(0);
let total = 0;
for (const e of edges) {
  const a = nodes[e.a],
    b = nodes[e.b];
  if (e.walkOnly || Math.abs(a.x + b.x) > 10000 || Math.abs(a.z + b.z) > 6000) continue;
  const angle = (Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI;
  total += e.length;
  for (let i = 0; i < 90; i++) if (Math.abs(((angle - i + 405) % 90) - 45) <= 10) bins[i] += e.length;
}
const fraction = Math.max(...bins) / total;
assert.ok(fraction < 0.65);
console.log(
  `Streets passed · ${parcels.length} parcels · ${(tradeLength / 1000).toFixed(2)} km trade road in plan · ${(fraction * 100).toFixed(1)}% aligned to a single grid`,
);
