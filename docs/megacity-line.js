import { buildCourier } from "./megacity-courier.js";
import { buildWalkers } from "./megacity-walkers.js";
import { buildCoaches } from "./megacity-coach.js";
import { buildAtrium } from "./megacity-atrium.js";
import { buildWorks } from "./megacity-rebuild.js";
import { buildBoundary } from "./megacity-boundary.js";
import { buildFracture } from "./megacity-fracture.js";
import { buildActivity } from "./megacity-activity.js";
import { ambientTime } from "../js/megacity-light.js";
import * as T from "../map/vendor/three.js";
import { monorail, timetable, carCount, carPitch } from "../js/cities/megacity-monorail.js";
import { growNeighborhoods } from "../js/cities/megacity-growth.js";
import { lightBank, districtEffects } from "./megacity-effects.js";
import { neighborhoods } from "./megacity-neighborhoods.js";
import { surface } from "../js/cities/megacity-terrain.js";
import { batch } from "./megacity-models.js";

const dark = [0x11212b, 0x5e8991],
  steel = [0x1b3441, 0x72b2bb],
  amber = [0x925027, 0xffca79],
  ice = [0x328487, 0x99fff1];
function local({ x, y, z, dx, dz }, u, h, v) {
  return [x + dx * u - dz * v, y + h, z + dz * u + dx * v];
}
function builder(draw, frame) {
  const at = (u, h, v) => local(frame, u, h, v);
  function box(u, h, v, w, height, d, palette, bands) {
    const [x, y, z] = at(u, h, v);
    draw.box(x, y, z, w, height, d, frame.angle, palette, bands);
  }
  return { at, box };
}

function guideway(draw, line, piers) {
  let last;
  for (const p of line.points) {
    const f = line.frame(p.m, 3),
      at = (v, h) => local(f, 0, h, v);
    const cross = [
      at(-2, -2.65),
      at(-2, -0.35),
      at(-0.72, -0.35),
      at(-0.72, 0),
      at(0.72, 0),
      at(0.72, -0.35),
      at(2, -0.35),
      at(2, -2.65),
    ];
    if (last)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        draw.quad(
          last[i],
          cross[i],
          cross[j],
          last[j],
          [0x16313c, 0x6a827d, 0x424955, 0xdba455, 0x424955, 0x6a827d, 0x16313c, 0x15252e][i],
        );
        if (i === 1 || i === 6 || i === 3 || i === 4)
          draw.line(last[i], cross[i], i === 1 || i === 6 ? 0xffc67b : 0xffedc2);
      }
    last = cross;
  }
  for (const p of piers) {
    const { box, at } = builder(draw, p);
    const h = p.y - p.foot;
    box(0, -h, 0, 4.1, h - 4, 4.1, steel);
    box(0, -5, 0, 6, 2.4, 7, dark);
    if (h > 55) {
      box(0, -h, 0, 7, h * 0.25, 7, dark);
      for (const v of [-2.2, 2.2]) draw.line(at(0, -h, v), at(0, -5, v), 0x70a6a5);
    }
  }
  // The long span over the tributary has two shore pylons. The stays end
  // at the curved deck, not on the chord joining the two abutments.
  const near = 13136,
    far = 14000;
  for (let m = near - 150; m < far + 150; m += 6) {
    const { box } = builder(draw, line.frame(m));
    box(0, -5.5, 0, 6.5, 2.9, 11, steel);
  }
  for (const [m, dir] of [
    [near, 1],
    [far, -1],
  ]) {
    const f = line.frame(m),
      { box, at } = builder(draw, f);
    for (const sign of [-1, 1]) {
      box(0, -f.y - 1, sign * 10, 11, f.y + 196, 8, steel, 18);
      box(0, 195, sign * 10, 11, 3, 8, amber);
      for (let i = 1; i <= 16; i++) {
        const head = at(0, 93 + i * 6, sign * 10);
        const end = local(line.frame(m + (dir * i * (far - near)) / 32), 0, -3, sign * 5);
        draw.line(head, end, 0x94bfc2);
        draw.line(head, local(line.frame(m - dir * i * 9), 0, -3, sign * 5), 0x578a92);
      }
    }
    box(0, 148, 0, 8, 12, 28, steel);
    box(0, -10, 0, 16, 6, 30, steel);
  }
  for (const stop of [line.stations[0], line.stations.at(-1)]) {
    const { box } = builder(draw, line.frame(stop === line.stations[0] ? 3 : line.length - 3));
    box(0, 0, 0, 2, 2, 4, amber);
  }
}

function station(draw, s, i) {
  const { box, at } = builder(draw, s);
  const block = i === 2;
  box(0, -5.5, 0, 148, 2.85, 37, steel);
  for (const sign of [-1, 1]) {
    box(0, -2.7, sign * 10.25, 145, 3.6, 15.5, dark);
    box(0, 0.9, sign * 2.85, 141, 0.1, 0.55, amber);
    box(0, 0.9, sign * 12, 140, 0.12, 10, steel);
    box(0, 8.5, sign * 10.5, 146, 1, 16, steel);
    box(0, 8.32, sign * 3.2, 144, 0.2, 0.4, ice);
    for (let k = -64; k <= 64; k += 8) {
      box(k, 0.9, sign * 9, 0.62, 7.6, 0.7, steel);
      draw.line(at(k, 7.9, sign * 3), at(k, 7.9, sign * 15), 0xe3fffa);
      if (k % 24 === 0) {
        box(k, 4, sign * 6, 4, 1.6, 0.4, dark);
        draw.line(at(k - 1.6, 4.7, sign * 5.74), at(k + 1.6, 4.7, sign * 5.74), 0xffca77);
      }
    }
    for (let k = -60; k <= 60; k += 24) box(k, 1, sign * 7.5, 5, 1, 0.86, amber);
    if (block) {
      // Residential wings flank an open two-story station hall.
      box(0, 1, sign * 16, 128, 19, 5, steel, 3);
      for (let k = -48; k <= 48; k += 32) {
        const h = 64 + (((k + 48) / 32 + sign * 2 + 2) % 4) * 18;
        box(k, 18, sign * 11, 30, h, 16, steel, Math.floor(h / 4));
        box(k, 18 + h, sign * 11, 19, 5, 12, dark);
        if (Math.abs(k) === 48) {
          const end = Math.sign(k) * 63.08;
          for (let f = 21; f < 17 + h; f += 4) {
            box(end, f, sign * 11, 2, 0.48, 15, steel);
            for (let j = 6; j <= 16; j += 4) {
              const point = (v, y) => at(end, y, sign * (v + j));
              draw.quad(
                point(-1.5, f + 0.72),
                point(1.5, f + 0.72),
                point(1.5, f + 3),
                point(-1.5, f + 3),
                Math.sin(f * 31 + j * 7 + sign) > 0.16 ? 0xffbc72 : 0x0b171e,
              );
            }
          }
        }
        for (let floor = 21; floor < 17 + h; floor += 4) {
          box(k, floor, sign * 19.4, 28, 0.44, 2.5, dark);
          for (let j = -12; j <= 12; j += 4) {
            const face = sign * 19.08;
            draw.quad(
              at(k + j - 1.45, floor + 0.9, face),
              at(k + j + 1.45, floor + 0.9, face),
              at(k + j + 1.45, floor + 3, face),
              at(k + j - 1.45, floor + 3, face),
              Math.sin(j * 32 + k + floor * 13) > 0.45 ? 0xecaf6f : 0x0a1a20,
            );
          }
        }
      }
    } else {
      box(0, 9.5, sign * 14, 62, 5, 8, dark);
      box(0, 15, sign * 14, 58, 0.6, 9, ice);
    }
  }
  if (block) {
    box(0, 11, 0, 130, 8, 38, steel, 2);
    for (const u of [-65, 65]) {
      box(u, 10.6, 0, 2, 1.1, 39, amber);
      for (const v of [-13, 13]) box(u, 0.9, v, 2, 10, 1.2, amber);
    }
    box(-19, 19, 0, 26, 58, 9, dark, 13);
    box(31, 34, 0, 12, 9, 9, ice, 1);
  }
  // Access cores sit on the platform flanks, outside the loading gauge.
  for (const sign of [-1, 1]) {
    const u = sign * 49,
      v = sign * 14;
    const p = at(u, 0, v);
    const bottom = surface(p[0], p[2]).height - s.y - 4;
    box(u, bottom, v, 8, 11 - bottom, 7, dark, 9);
    box(u, 0, v, 9, 1.3, 9, ice);
  }
}

function carriage(end, lightSettings) {
  const lights = lightBank();
  const group = new T.Group(),
    draw = batch(group);
  const shell = [0xa3c8ce, 0xd6fcff],
    glass = [0x081b26, 0x375266];
  const box = (u, h, v, w, height, d, palette) => draw.box(end < 0 ? -u : u, h, v, w, height, d, 0, palette);
  const length = end ? 13.4 : 15.55,
    center = end ? -1 : 0;
  box(0, 0.16, 0, 13, 0.56, 2.16, dark);
  box(center, 0.72, 0, length, 3.36, 3.26, shell);
  box(center, 4.08, 0, length - 0.45, 0.25, 3, steel);
  box(0, 4.33, 0, 7, 0.29, 2.32, dark);
  for (const sign of [-1, 1]) {
    box(sign * 5, 0.02, 0, 2, 0.5, 1.8, steel);
    const z = sign * 1.64;
    box(center, 1.98, z, length - 0.06, 1.65, 0.04, glass);
    box(center, 1.39, z, length - 0.05, 0.34, 0.05, amber);
    for (let j = -6; j <= 6; j += 2) {
      if (end && j === 6) continue;
      box(j, 2.14, z * 1.02, 1.73, 1.25, 0.05, Math.abs(j) === 4 ? steel : glass);
      lights.emit([end < 0 ? -j : j, 3.24, z * 1.09], 0x80f9fb, 2.6);
      box(j, 3.24, z * 1.04, 1.48, 0.048, 0.045, ice);
      if (Math.abs(j) === 4) box(j, 0.88, z * 1.04, 0.045, 2.74, 0.06, dark);
    }
  }
  if (end) {
    const pt = (u, y, v) => [end * u, y, v];
    const profile = [
      [5.7, 0.72],
      [7.55, 1.05],
      [7.72, 1.9],
      [7.48, 2.45],
      [6.18, 3.94],
      [5.7, 4.08],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = profile[i - 1],
        [u, v] = profile[i];
      draw.quad(
        pt(a, b, -1.63),
        pt(a, b, 1.63),
        pt(u, v, 1.63),
        pt(u, v, -1.63),
        i === 4 ? 0x0a1a26 : i === 2 ? 0xcf7527 : 0xa3c8ce,
      );
      for (const s of [-1.63, 1.63]) {
        draw.quad(pt(a, b, s), pt(u, v, s), pt(5.7, v, s), pt(5.7, b, s), i > 2 ? 0x183545 : 0xe3eff1);
        draw.line(pt(a, b, s), pt(u, v, s), 0xc6f7f7);
      }
    }
    for (const z of [-1, 1]) box(7.74, 1.72, z, 0.06, 0.19, 0.84, [0xf8ffff, 0xffffff]);
  }
  draw.finish();
  lightSettings.push(lights.finish(group));
  return group;
}

export function buildLine(network, corridor, progressive = false) {
  const line = corridor?.line ?? monorail(),
    clock = timetable(line),
    growth = corridor?.growth ?? growNeighborhoods(network, line);
  const {
      group: town,
      streetsGroup,
      showExpansion,
      showDetails,
      stream,
      quality: marketQuality,
      tick,
    } = neighborhoods(growth, progressive),
    rail = new T.Group(),
    draw = batch(rail);
  guideway(draw, line, growth.piers);
  line.stations.forEach((s, i) => station(draw, s, i));
  draw.finish();
  const train = new T.Group();
  const lightSettings = [];
  const effects = districtEffects(streetsGroup);
  const activity = buildActivity(growth);
  const depths = buildFracture();
  const boundary = buildBoundary();
  const walkers = buildWalkers(growth.lanes);
  const courier = buildCourier(growth);
  if (courier) activity.root.add(courier.root);
  const coaches = buildCoaches(network);
  const atrium = buildAtrium();
  // The isolated rail study omits the workshop feeder streets.
  const works = corridor && buildWorks(growth.lanes);
  activity.root.add(depths.root, boundary.root, atrium.root, coaches.root, walkers.root);
  if (works) activity.root.add(works.root);
  const journeys = {
    shaft: depths.journey,
    ...(works && { rebuild: works.journey }),
    atrium: atrium.journey,
    coach: coaches.journey,
    ...(courier && { courier: courier.journey }),
  };
  let detailLevel = 1;
  const cars = Array.from({ length: carCount }, (_, i) =>
    carriage(i === 0 ? -1 : i === carCount - 1 ? 1 : 0, lightSettings),
  );
  train.add(...cars);
  const joints = Array.from(
    { length: carCount - 1 },
    () => new T.Mesh(new T.BoxGeometry(1.4, 2.9, 2.84), new T.MeshBasicMaterial({ color: 0x172d34 })),
  );
  train.add(...joints);
  function move(time) {
    const state = clock.sample(time);
    function pose(obj, m) {
      const f = line.frame(m);
      const a = line.at(m - 5),
        b = line.at(m + 5);
      obj.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      obj.rotation.set(0, -f.angle, f.pitch, "YXZ");
    }
    cars.forEach((car, i) => pose(car, state.m + carPitch * (i - (carCount - 1) / 2)));
    joints.forEach((joint, i) => pose(joint, state.m + carPitch * (i - (carCount - 2) / 2)));
    return state;
  }
  function quality(level, lidar) {
    detailLevel = level;
    marketQuality(level, lidar);
    for (const set of lightSettings) set(level);
    effects.setLevel(level);
  }
  function visuals(seconds, eye, tracingCargo = false) {
    ambientTime.value = seconds;
    activity.step(seconds, eye, detailLevel);
    depths.step(seconds);
    atrium.step(seconds, eye);
    coaches.step(seconds, eye);
    walkers.step(seconds, eye);
    courier?.step(seconds, eye);
    boundary.step(seconds, eye);
    if (works && tracingCargo) works.root.visible = false;
    else works?.step(seconds, eye);
    tick(seconds);
    effects.update(seconds);
  }
  return {
    line,
    clock,
    town,
    streetsGroup,
    rail,
    train,
    move,
    showExpansion,
    showDetails,
    stream,
    quality,
    visuals,
    activity,
    depths,
    boundary,
    journeys,
    works,
  };
}
