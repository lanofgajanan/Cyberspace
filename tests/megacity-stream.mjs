import assert from "node:assert/strict";
import { megacityCity } from "../js/cities/megacity.js";
import { packGrowth, unpackGrowth, prepareGrowth, takeGrowth } from "../js/cities/megacity-cache.js";
import { neighborhoods } from "../docs/megacity-neighborhoods.js";
import { streetStream } from "../docs/megacity-stream.js";
import { expressway } from "../js/cities/megacity-expressway.js";

const {
  seed,
  network,
  corridor: { growth, highway, line },
} = megacityCity.generate();
const packed = structuredClone(packGrowth(growth, seed));
assert.equal(unpackGrowth(packed, seed + 1), null);
assert.equal(unpackGrowth({ ...packed, revision: 0 }, seed), null);
assert.equal(unpackGrowth({ ...packed, lots: packed.lots.subarray(15) }, seed), null);
await prepareGrowth(seed); // Node has no IndexedDB.
assert.equal(takeGrowth(), null);
const restored = unpackGrowth(packed, seed);
assert.deepEqual(restored, growth);
assert.deepEqual(
  expressway(
    network,
    line,
    restored.lanes.filter((l) => !l.extension),
  ).piers,
  highway.piers,
);

// Prioritize both sides of tile seams. Moving east should select the next
// eastern tile ahead of a closer western tile, even in economy mode.
const order = [];
const fake = streetStream(
  [-120, 100, 2300, 8900].map((x) => ({ a: { x, z: 0 } })),
  [],
  (t) => order.push(t.x),
);
fake.advance({ x: 620, z: 0 });
assert.deepEqual(order, [800]);
fake.advance({ x: 710, z: 0 }, true);
assert.equal(order[1], 2400);
fake.finish();
assert.equal(new Set(order).size, 4);
const seam = [];
const jump = streetStream(
  [-120, 100, 2300, 8900].map((x) => ({ a: { x, z: 0 } })),
  [],
  (t) => seam.push(t.x),
);
jump.advance({ x: 0, z: 0 });
assert.deepEqual(seam, [-800, 800]);
jump.advance({ x: 8880, z: 0 });
assert.equal(seam[2], 8800);

const city = neighborhoods(restored, true);
const { stream, streetsGroup } = city;
assert.ok(streetsGroup.getObjectByName("Second Street").children[0].geometry.attributes.position.count > 0);
const lines = new Set();
function check(line) {
  assert.ok(line.isLineSegments && !lines.has(line));
  lines.add(line);
}
stream.advance({ x: -3960, z: -620 }, false, check);
assert.ok(stream.pending > 0 && stream.pending < stream.total);
city.showExpansion(false);
stream.advance({ x: 8240, z: 4210 }, true, check);
stream.finish(check);
city.showExpansion(true);
assert.equal(stream.pending, 0);
assert.equal(lines.size, stream.total);
stream.advance({ x: 0, z: 0 }, true, check);

// Compare each finished geometry buffer independent of the order the
// camera visited neighborhoods.
function signature(group) {
  const buffers = [];
  group.traverse((obj) => {
    if (!obj.geometry) return;
    const { position, color } = obj.geometry.attributes;
    assert.equal(position.count, color.count);
    assert.ok(position.array.every(Number.isFinite));
    const data = new Uint32Array(position.array.buffer, position.array.byteOffset, position.array.length);
    let hash = 0;
    for (const value of data) hash = Math.imul(hash ^ value, 16777619);
    buffers.push([obj.type, position.count, hash].join("/"));
  });
  return buffers.sort();
}
assert.deepEqual(signature(streetsGroup), signature(neighborhoods(growth).streetsGroup));
const abandoned = streetStream(growth.lanes, [], () => assert.fail("drew after disposal"));
abandoned.clear();
abandoned.advance({ x: 0, z: 0 });
assert.equal(abandoned.pending, 0);
console.log(
  "Streaming passed · " +
    stream.total +
    " tiles · cold and cached layouts match · " +
    (packed.lots.byteLength + packed.roads.byteLength) +
    " bytes of packed coordinates",
);
