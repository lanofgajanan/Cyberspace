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
