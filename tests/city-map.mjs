import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { indexCity, resolveStops } from '../js/city-map.js';
import { legacyCity } from '../js/cities/legacy.js';
import { templateCity } from '../js/cities/template.js';
import { resetSeed } from '../js/rng.js';
const saved = JSON.parse(readFileSync(new URL('../map/about-map.json', import.meta.url)));
resetSeed(legacyCity.seedNumber);
const boxes = legacyCity.generate().buildingBoxes;
const original = indexCity(saved.layout, boxes);
assert.equal(resolveStops(original, saved).length, 2);

// The renderer can reorder its instances and the author can add, name or regroup buildings.
const expanded = [...templateCity.generate().buildingBoxes, ...boxes.slice().reverse()];
const updated = indexCity(saved.layout, expanded);
const first = resolveStops(updated, saved)[0];
saved.buildings[first.building] = {
  name: 'Renamed',
  district: 'Projects / Archive'
};
assert.deepEqual(resolveStops(updated, saved), resolveStops(original, saved));
assert.throws(() => resolveStops(indexCity('template/RUNTIME', expanded), saved), /different layout/);
const edited = structuredClone(saved);
edited.stops[0].geometry[0][0] += 1;
assert.throws(() => resolveStops(updated, edited), /geometry changed/);
updated.walls.delete(first.id);
assert.throws(() => resolveStops(updated, saved), /Missing wall/);
console.log('Verified stable IDs, a second city, and detection of missing or moved walls.');

// The connector roads start on the legacy network. Check their full width
// against rotated solid footprints, including the original edge buildings.
resetSeed(legacyCity.seedNumber);
const expandedCity = legacyCity.generate();
const corePoints = new Set(expandedCity.roadList
  .filter(road => !['district-link','avenue','street'].includes(road.tag))
  .flatMap(road => road.dense.map(point => point.join(','))));
const links = expandedCity.roadList.filter(road => road.tag === 'district-link');
assert.equal(links.length,3);
for (const road of links) {
  assert.ok(corePoints.has(road.pts[0].join(',')));
  for (const [x,z] of road.dense) {
    const obstructed = boxes.some(b => {
      const dx=x-b.x, dz=z-b.z;
      return Math.abs(dx*b.c-dz*b.s)<(b.w+road.w)/2 &&
        Math.abs(dx*b.s+dz*b.c)<(b.d+road.w)/2;
    });
    assert.ok(!obstructed,'Blocked district connector');
  }
}
for (const key of Object.keys(expandedCity.districtBuildings)) {
  assert.ok(original.buildings.has(saved.layout+'/buildings/'+key));
}
