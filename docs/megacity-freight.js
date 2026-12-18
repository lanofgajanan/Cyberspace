import * as T from "../map/vendor/three.js";
import { freightLine, freightClock, pitch, wagons, halfTrain } from "../js/cities/megacity-freight.js";
import { batch } from "./megacity-models.js";
import { buildTrack, point, steel, orange, gold } from "./megacity-freight-track.js";
import { buildIndustry } from "./megacity-industry.js";

import { growthViews } from "../js/cities/megacity-views.js";

const dark = [0x0c171a, 0x36505c];
function vehicle(sign = 0) {
  const group = new T.Group(),
    draw = batch(group, true);
  draw.box(0, 0.83, 0, 15.74, 0.57, 3.42, 0, steel);
  draw.box(0, 0.68, 0, 16.2, 0.31, 1.2, 0, dark);
  for (const x of [-5.4, 5.4]) {
    draw.box(x, 0.2, 0, 3.4, 0.7, 2.34, 0, dark);
    for (const side of [-1, 1])
      for (const offset of [-0.98, 0.98]) {
        const wheel = Array.from({ length: 11 }, (_, i) => [
          x + offset + 0.44 * Math.cos((i * Math.PI) / 5),
          0.47 + 0.44 * Math.sin((i * Math.PI) / 5),
          side * 1.19,
        ]);
        draw.path(wheel, 0x688694);
      }
  }
  if (sign) {
    draw.box(-sign * 1.8, 1.4, 0, 11.4, 3.05, 3, 0, orange);
    draw.box(sign * 5.7, 1.4, 0, 4.2, 3.35, 3.34, 0, gold);
    draw.box(sign * 5.74, 3.03, 0, 4.25, 1.35, 3.41, 0, dark);
    draw.box(sign * 5.68, 4.75, 0, 4.38, 0.19, 3.53, 0, steel);
    for (const side of [-1, 1]) {
      for (let x = -6; x < 3; x++) draw.box(x * sign, 2.2, side * 1.53, 0.73, 1.73, 0.1, 0, dark);
      draw.box(sign * 7.83, 2.4, side * 1.05, 0.1, 0.34, 0.72, 0, [0xf5e1a3, 0xffffff]);
      draw.line([sign * 7.9, 3.08, side * 0.1], [sign * 7.9, 4.34, side * 0.1], 0xffde94);
    }
    for (let i = -5; i <= 1; i += 3) draw.box(i * sign, 4.45, 0, 2.54, 0.35, 2.38, 0, steel);
  }
  draw.finish();
  return group;
}

function cargo(prefab) {
  const group = new T.Group(),
    draw = batch(group, true);
  if (prefab) {
    for (const sign of [-1, 1]) {
      for (const y of [1.45, 4.16]) draw.box(0, y, sign * 1.4, 14.5, 0.4, 0.35, 0, gold);
      for (let i = -7; i <= 7; i += 3.5) {
        draw.box(i, 1.45, sign * 1.4, 0.28, 3, 0.31, 0, orange);
        if (i < 7) draw.line([i, 1.7, sign * 1.4], [i + 3.5, 4.16, sign * 1.4], 0xffbc61);
      }
    }
    for (const u of [-6, 0, 6]) draw.box(u, 1.5, 0, 0.5, 2.85, 2.8, 0, steel);
  } else {
    draw.box(0, 1.4, 0, 14.7, 3, 3.14, 0, [0x155259, 0x72ffe4]);
    for (let u = -6; u <= 6; u += 1.5) {
      for (const v of [-1.59, 1.59]) draw.line([u, 1.6, v], [u, 4.2, v], 0x72b5af);
      draw.line([u, 4.45, -1.5], [u, 4.45, 1.5], 0x88dfd2);
    }
  }
  draw.finish();
  return group;
}

export function buildFreight(network, line = freightLine()) {
  const clock = freightClock(line);
  const rail = buildTrack(line),
    train = new T.Group();
  const flat = vehicle(),
    raw = cargo(false),
    beams = cargo(true);
  const works = buildIndustry(line, clock, raw, beams);
  const cars = Array.from({ length: wagons + 2 }, (_, i) => {
    const car = i === 0 ? vehicle(-1) : i === wagons + 1 ? vehicle(1) : flat.clone();
    if (i > 0 && i <= wagons) car.add(raw.clone(), beams.clone());
    train.add(car);
    return car;
  });
  function move(time) {
    const state = clock.sample(time);
    works.update(time, state);
    for (const [i, car] of cars.entries()) {
      const m = state.m + (i - (wagons + 1) / 2) * pitch;
      const f = line.frame(m, 5.4),
        a = line.at(m - 5.4),
        b = line.at(m + 5.4);
      car.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      car.rotation.set(0, -f.angle, f.pitch, "YXZ");
      if (i === 0 || i === wagons + 1) continue;
      const filled = state.load * wagons >= i,
        finished = state.processed * wagons >= i;
      car.children[2].visible = filled && !finished;
      car.children[3].visible = filled && finished;
    }
    const count = Math.floor(state.load * wagons);
    const status =
      state.stopped && state.station === "Extraction"
        ? "Loading"
        : state.stopped && state.station === "Foundry"
          ? "Unloading"
          : count === 0
            ? "Empty return"
            : state.processed >= 1
              ? "Prefab frames"
              : state.processed > 0
                ? "Fabricating"
                : "Raw geometry";
    return { ...state, description: status + " · " + count + "/" + wagons };
  }
  function track(camera, state, id) {
    const { m, dir } = state;
    const cab = id === "haulcab";
    const pos = m + dir * (cab ? halfTrain + 1 : -halfTrain - 46);
    const f = line.frame(pos);
    const close = line.spans
      .filter((s) => s.kind === "bore" || s.kind === "cut")
      .map((s) => Math.max(s.start - pos, pos - s.end));
    const near = Math.min(...close, ...line.stations.map((s) => Math.abs(pos - s.m) - 545));
    const mix = T.MathUtils.smoothstep(near, 80, 250);
    const side = cab ? 0 : dir * (2.4 + mix * 29);
    const h = cab ? 4.12 : 8.1 + mix * 20;
    const target = line.at(pos + dir * (cab ? 42 : 83));
    camera.position.set(...point(f, 0, h, side));
    camera.lookAt(target.x, target.y + (cab ? 4 : 2.8), target.z);
  }
  return {
    line,
    clock,
    move,
    train,
    rail,
    hoists: works.hoists,
    town: works.group,
    streetsGroup: new T.Group(),
    track,
  };
}

export const freightViews = {
  cargo: [[0, 0, 0], [0, 0, 0], "09   /   PRODUCTION", "Follow C27", ""],
  ...growthViews,
  transfer: [
    [-8706, 116, 7990],
    [-8741, 106, 7975],
    "06   /   EXTRACTION",
    "Wagon 27",
    "Follow the centre crane from the rollers to the train. Reset to replay loading.",
  ],
  freight: [[0, 0, 0], [0, 0, 0], "FREIGHT   /   54 WAGONS", "Southern line", ""],
  haulcab: [[0, 0, 0], [0, 0, 0], "FREIGHT   /   FRONT WINDOW", "Driver’s view", ""],
  shafts: [
    [-9330, 380, 8430],
    [-8740, 138, 7900],
    "01   /   EXTRACTION",
    "Geometry wells",
    "Raw points rise through the headframes. The overhead pipes carry them to the loading yard.",
    660,
  ],
  mill: [
    [-1530, 357, 4860],
    [-1100, 244, 4620],
    "02   /   ASSEMBLY",
    "The loading road",
    "A turnout takes the train into the workshop. The straight track behind it bypasses the shed.",
    9120,
  ],
  riverhaul: [
    [8950, 680, 5090],
    [8240, 207, 4210],
    "MAIN CHANNEL   /   EASTBOUND",
    "High crossing",
    "The rear locomotive rounds the bend as the first wagons reach the opposite bank.",
    19100,
  ],
  gorge: [
    [11960, 503, 3850],
    [11775, 302, 3400],
    "SOUTHERN CROSSING   /   615 M",
    "The Fracture",
    "Both ends of the train can disappear into the rock while its middle spans the void.",
    22615,
  ],
  furnaces: [
    [11290, 438, 9205],
    [12015, 184, 9580],
    "03   /   FOUNDRY",
    "Furnace row",
    "The frames come off here. The empty wagons travel back across the ridge.",
    30540,
  ],
  freightmap: [
    [1800, 20100, 11500],
    [1800, 0, 6150],
    "FREIGHT   /   31.4 KM",
    "Industrial belt",
    "Pick a yard to follow the freight train. The two ends of the line sit in separate river valleys.",
  ],
};
