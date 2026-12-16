import { batch, corporateTowers, street } from "./megacity-models.js";
import { groundAt, fracture, sites, crossings } from "../js/cities/megacity-terrain.js";

// Temporary comparison models. One solid mesh and one line batch for the layer.
export function scaleModels(group) {
  const { box, line, finish } = batch(group);
  const tags = [];
  const foundation = [0x122731, 0x508493],
    warm = [0x6d4330, 0xffc083],
    glass = [0x183644, 0x97e6ef],
    window = [0x102230, 0x84b4be],
    trim = [0x45686f, 0xc9f8ee];
  function pad(x, z, w, d) {
    const samples = [];
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const y = groundAt(x + w * u, z + d * v);
        if (y === null) throw new Error("Scale reference crosses the rift");
        samples.push(y);
      }
    const top = Math.max(...samples) + 1,
      base = Math.min(...samples) - 5;
    box(x, base, z, w, top - base, d, 0, foundation);
    return top;
  }
  function label(name, x, y, z, range) {
    tags.push({ name, x, y, z, range });
  }

  // Full-height corporate silhouettes, supported at the planned deck elevation.
  for (const { x, z, height } of corporateTowers({ box })) {
    const foot = groundAt(x, z) - 45;
    box(x, foot, z, 94, street - 12 - foot, 98, 0, foundation);
    box(x, street - 12, z, 183, 12, 183, 0, foundation);
    label(height.toLocaleString("en-US") + " M", x, street + height, z, 6100);
  }
  // Common 200 m office design makes different sites directly comparable.
  function office(x, z) {
    const y = pad(x, z, 82, 70);
    box(x, y, z, 76, 12, 64, 0, glass, 2);
    box(x, y + 12, z, 51, 174, 43, 0, glass, 42);
    box(x, y + 186, z, 43, 14, 35, 0, trim, 2);
    for (const side of [-1, 1]) {
      box(x + side * 24, y + 12, z, 4, 178, 46, 0, trim);
      for (let u = -16; u <= 16; u += 8)
        line([x + u, y + 12, z + side * 21.6], [x + u, y + 186, z + side * 21.6], 0x5b9cac);
    }
    label("200 M", x, y + 200, z, 6800);
  }
  const z = crossings[0],
    [west, east] = fracture(z);
  for (const site of [
    [-570, 755],
    [2980, 1660],
    [3280, 3220],
    [west - 165, z],
    [east + 165, z],
    sites.station,
    sites.steps,
  ]) {
    office(...site);
  }
  function apartment(x, z) {
    const y = pad(x, z, 39, 25);
    box(x, y, z, 32, 40, 18, 0, glass, 11);
    for (const side of [-1, 1]) {
      box(x + side * 14, y, z, 3, 40, 20, 0, trim);
      for (let floor = 1; floor < 12; floor++) {
        const h = y + (floor * 40) / 12;
        box(x, h, z + side * 9.7, 25, 0.26, 2, 0, warm);
        line([x - 12.5, h + 1.1, z + side * 10.7], [x + 12.5, h + 1.1, z + side * 10.7], 0xffc78d);
      }
    }
    box(x, y, z + 9.3, 5, 40, 3, 0, trim);
    return y;
  }
  const roof = apartment(-427, 1129) + 40;
  label("40 M · 12 FLOORS", -427, roof, 1129, 570);
  function house(x, z, y = pad(x, z, 18, 15)) {
    box(x, y, z, 14, 7.5, 11, 0, warm);
    box(x, y + 7.5, z, 15, 0.5, 12, 0, trim);
    box(x, y, z + 5.55, 1.7, 2.6, 0.2, 0, window);
    for (const side of [-1, 1]) {
      for (const level of [1.1, 4.8]) {
        box(x + side * 4, y + level, z + 5.55, 3.2, 1.6, 0.2, 0, window);
        box(x + side * 7, y + level, z, 0.2, 1.6, 4, 0, window);
      }
    }
    return y;
  }
  const block = pad(-476, 1141, 42, 42);
  label("8 M · HOUSE", -466, house(-466, 1152, block) + 8, 1152, 310);
  for (const [x, z] of [
    [-487, 1152],
    [-484, 1129],
    [-462, 1129],
  ])
    house(x, z, block);
  for (const [x, z] of [
    [-444, 1094],
    [-421, 1096],
  ])
    house(x, z);
  // Lower terraces face the channel, leaving the river view open.
  for (const [x, z] of [
    [39, 935],
    [44, 905],
    [48, 877],
    [224, 870],
    [228, 840],
    [232, 810],
    [238, 780],
  ])
    house(x, z);
  apartment(-56, 830);
  apartment(313, 700);
  // A 12 m city bus, including the bumpers, on a level pull-off.
  const x = -449,
    bz = 1171,
    y = pad(-451, bz, 95, 16);
  for (let u = -495; u < -408; u += 7) line([u, y + 0.04, bz + 3], [u + 3, y + 0.04, bz + 3], 0x9fcbcb);
  for (const v of [-6, 7]) line([-498, y + 0.04, bz + v], [-404, y + 0.04, bz + v], 0x89acb2);
  for (let i = 0; i < 7; i++) box(x + 11, y, bz - 5 + 1.6 * i, 3, 0.04, 0.75, 0, trim);
  // Two passengers waiting beside the bus, 1.8 m tall.
  for (const u of [x + 7.3, x + 8.7]) {
    for (const dx of [-0.12, 0.12]) box(u + dx, y, bz - 1, 0.14, 0.79, 0.23, 0, window);
    box(u, y + 0.79, bz - 1, 0.48, 0.72, 0.28, 0, warm);
    box(u, y + 1.51, bz - 1, 0.25, 0.29, 0.25, 0, trim);
  }
  box(x, y + 0.44, bz, 12, 2.65, 2.55, 0, [0xb65a25, 0xffc770]);
  box(x, y + 3.09, bz, 11.8, 0.21, 2.5, 0, trim);
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) box(x + i, y + 1.53, bz + side * 1.29, 0.88, 1.2, 0.04, 0, window);
    for (const dx of [-3.7, 3.7]) box(x + dx, y, bz + side * 1.19, 1.03, 1, 0.32, 0, window);
    box(x + side * 6, y + 1.45, bz, 0.05, 1.35, 2.25, 0, window);
  }
  label("12 M · BUS", x, y + 3.3, bz, 260);
  finish();
  return tags;
}
