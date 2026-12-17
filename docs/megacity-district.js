import { officeWindows } from "./megacity-shifts.js";
import * as T from "../map/vendor/three.js";
import { channel as center, gardenValley as terrain } from "../js/cities/megacity-terrain.js";

import { batch, corporateTowers, towers, street } from "./megacity-models.js";

import { fitPilot, openings } from "../js/cities/megacity-pilot.js";
import { drawBuildings, drawEntrance, walkway, paintSky } from "./megacity-frontages.js";
const TAU = Math.PI * 2;
const rim = 1500,
  inner = 400,
  gardenLevel = 200;
const slabDepth = 14;
const footprint = rim + 240;

const point = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const random = () => T.MathUtils.seededRandom();
const office = [0x17323e, 0x72afc1];
const historic = [0x423329, 0xe8ba84],
  market = [0x4a281f, 0xff925c];
const down = [0x362f2e, 0xbd916d],
  concrete = [0x13252b, 0x436572];

export { openings, gardenLevel };
export function buildDistrict(ground, upper, network = null) {
  T.MathUtils.seededRandom(712);

  const homes = new T.Group(),
    offices = new T.Group(),
    structure = new T.Group();
  ground.add(homes, structure);
  upper.add(offices);
  const base = batch(homes),
    deck = batch(upper),
    columns = batch(structure),
    blocks = batch(offices);
  function circle(r, y = 0) {
    return Array.from({ length: 181 }, (_, i) => [
      r * Math.cos((i * TAU) / 180),
      y,
      r * Math.sin((i * TAU) / 180),
    ]);
  }
  if (!network) {
    // The old settlement follows a winding valley. The channel, banks, foundations,
    // paths and supports all sample this same surface in world meters.
    function valleyFloor() {
      const pos = [],
        indices = [],
        colors = [];
      const segments = 400,
        layers = 175;
      for (let j = 0; j <= layers; j++)
        for (let i = 0; i < segments; i++) {
          const [x, z] = point((footprint * j) / layers, (TAU * i) / segments);
          const y = terrain(x, z);
          pos.push(x, y, z);
          const shade = new T.Color(0x122b34).lerp(new T.Color(0x19262a), y / 170);

          colors.push(shade.r, shade.g, shade.b);
          if (!j) continue;
          const a = j * segments + i,
            b = j * segments + ((i + 1) % segments);
          indices.push(a, b, b - segments, a, b - segments, a - segments);
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      ground.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));

      const river = [];
      for (let z = -footprint; z < footprint; z += 5) {
        const x = center(z);
        if (Math.hypot(Math.abs(x) + 26, z) > footprint) continue;
        river.push(x - 26, 0.35, z, x + 26, 0.35, z);
      }
      const water = new T.BufferGeometry();
      water.setAttribute("position", new T.Float32BufferAttribute(river, 3));
      const strip = [];
      for (let i = 2; i < river.length / 3; i += 2) strip.push(i - 2, i - 1, i, i - 1, i + 1, i);
      water.setIndex(strip);
      ground.add(new T.Mesh(water, new T.MeshBasicMaterial({ color: 0x124558, side: T.DoubleSide })));
      const bank = circle(footprint).map(([x, , z]) => [x, terrain(x, z), z]);
      base.path(bank, 0x466574);
      for (let i = 1; i < bank.length; i++) {
        const [x, y, z] = bank[i],
          [a, b, c] = bank[i - 1];
        const edge = new T.Vector2(a - x, c - z);
        const h = (y + b) / 2 + 35;
        // Inset retaining segments close off the study's exposed outer cut.
        base.box(
          (x + a) * 0.498,
          -35,
          (z + c) * 0.498,
          edge.length() + 0.3,
          h,
          16,
          Math.atan2(c - z, a - x),
          [0x0f1c23, 0x203841],
        );
      }
      for (const offset of [
        -503, -447, -391, -335, -279, -223, -167, -111, -55, -26, 26, 55, 111, 167, 223, 279, 335, 391, 447,
        503,
      ]) {
        const line = [];
        for (let z = -footprint; z <= footprint; z += 9) {
          const x = center(z) + offset;
          if (Math.hypot(x, z) < footprint) line.push([x, terrain(x, z) + 1.1, z]);
        }
        base.path(line, Math.abs(offset) < 30 ? 0x6de0ec : 0x365864);
      }
    }
    valleyFloor();

    // A stepped footbridge links the two low towpaths below the garden.
    function crossing(z) {
      const x = center(z);
      const yAt = (dx) => 2 + 8 * Math.cos((dx * Math.PI) / 106);
      for (let dx = -52; dx <= 52; dx += 2) {
        const y = yAt(dx);
        base.box(x + dx, y - 1.2, z, 2.1, 1.2, 7, 0, historic);
        for (const side of [-1, 1]) {
          const a = z + side * 3.5;
          if (dx % 4 === 0) base.line([x + dx, y, a], [x + dx, y + 2, a], 0xe6ae78);
          if (dx < 52) base.line([x + dx, y + 2, a], [x + dx + 2, yAt(dx + 2) + 2, a], 0xe6ae78);
        }
        if (Math.abs(dx) === 30) base.box(x + dx, 0, z, 3, y, 7, 0, concrete);
      }
    }
    crossing(216);
    crossing(-492);
  }
  function garden() {
    // The garden belongs to the suspended structure. A reveal around its rim
    // separates it from the disk and lets visitors see down to the channel.
    const lawn = new T.Mesh(new T.CylinderGeometry(340, 337, 15, 128), [
      new T.MeshBasicMaterial({ color: 0x1b4641 }),
      new T.MeshBasicMaterial({ color: 0x154632 }),
      new T.MeshBasicMaterial({ color: 0x10262a }),
    ]);
    lawn.position.y = gardenLevel - 7.5;
    upper.add(lawn);
    // The concentric beams and radial joints are visible from the river.
    for (const r of [86, 164, 253, 330]) deck.path(circle(r, gardenLevel - 15.3), 0x487c76);
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24;
      const [x, z] = point(211, a);
      deck.box(x, gardenLevel - 18, z, 248, 3, 4, a, [0x172f36, 0x335559]);
    }
    for (const y of [gardenLevel, gardenLevel - 5, gardenLevel - 15])
      deck.path(circle(y === gardenLevel ? 340 : 338, y + 0.3), 0x84dab5);
  }
  garden();
  const disk = new T.Shape();
  disk.absarc(0, 0, rim, 0, TAU, false);
  const park = new T.Path();
  park.absarc(0, 0, inner, 0, TAU, true);
  disk.holes.push(park);
  for (const { points } of openings) {
    const hole = new T.Path(points.map(([x, z]) => new T.Vector2(x, -z)));
    hole.closePath();
    disk.holes.push(hole);
    for (const y of [street, street - slabDepth]) {
      deck.path(
        [...points, points[0]].map(([x, z]) => [x, y + 0.25, z]),
        0xffd59a,
      );
    }
  }
  const slab = new T.Mesh(
    new T.ExtrudeGeometry(disk, { depth: slabDepth, curveSegments: 96, bevelEnabled: false }),
    new T.MeshBasicMaterial({
      color: 0x203842,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = street - slabDepth;
  upper.add(slab);
  for (const r of [inner, rim]) deck.path(circle(r, street + 0.25), 0x8abdc6);

  function openingDistance(x, z) {
    let nearest = Infinity;
    for (const { points } of openings) {
      let inside = false;
      points.forEach(([a, b], i) => {
        const [c, d] = points[(i + 1) % points.length];
        const u = c - a,
          v = d - b;
        if (b > z !== d > z && x < a + ((z - b) * u) / v) inside = !inside;
        const t = T.MathUtils.clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1);
        nearest = Math.min(nearest, Math.hypot(a + t * u - x, b + t * v - z));
      });
      if (inside) return 0;
    }
    return nearest;
  }
  // Thread service lanes around the voids, stopping at their balustrades.
  for (const [radius, wave] of [
    [426, 3],
    [560, 9],
    [700, 12],
    [843, 12],
    [980, 7],
    [1117, 7],
    [1250, 10],
    [1386, 4],
    [1492, 2],
  ]) {
    for (const offset of [-6, 6]) {
      let last;
      for (let step = 0; step <= 360; step++) {
        const a = (step * TAU) / 360;
        const [x, z] = point(radius + offset + wave * Math.cos(5 * a + radius), a);
        const pt = [x, street + 0.45, z];
        if (openingDistance(x, z) < 6) {
          last = null;
          continue;
        }
        if (last) deck.line(last, pt, 0x436570);
        last = pt;
      }
    }
  }
  for (const gap of openings) {
    const { points, x, z } = gap;
    const lip = points.map(([u, v]) => [x + (u - x) * 1.1, street + 0.6, z + (v - z) * 1.1]);
    deck.path([...lip, lip[0]], 0xa68c68);
  }
  // A public stair follows the long wall of the southern opening.
  const [start, end] = openings[4].points;
  const stairAngle = Math.atan2(end[1] - start[1], end[0] - start[0]);
  function stepAt(t, offset) {
    return [
      start[0] + (end[0] - start[0]) * t - Math.sin(stairAngle) * offset,
      start[1] + (end[1] - start[1]) * t + Math.cos(stairAngle) * offset,
    ];
  }
  const bottom = stepAt(0.85, 16);
  const approaches = towers.map((a) => a + Math.PI / 3);
  const survivor = openings[3];

  const [tx, tz] = stepAt(0.15, 16);
  const pilot =
    network &&
    fitPilot(network, {
      approaches,
      openingDistance,
      stairTop: { x: tx, z: tz },
      stairFoot: { x: bottom[0], z: bottom[1] },
      survivor,
    });
  const stairY = pilot ? Math.max(terrain(...bottom) + 1, pilot.stair.y) - 1 : terrain(...bottom);
  if (pilot) {
    walkway(
      columns,
      [bottom[0], stairY + 1, bottom[1]],
      [pilot.stair.x, pilot.stair.y + 0.2, pilot.stair.z],
      12,
    );
    for (const entry of pilot.entrances) drawEntrance(columns, deck, entry);
    paintSky(deck);
  }
  const steps = Math.ceil((street - stairY) / 1.75);
  for (const offset of [7, 25]) {
    const a = stepAt(0.15, offset),
      b = stepAt(0.85, offset);
    deck.line([a[0], street + 3, a[1]], [b[0], stairY + 3, b[1]], 0xffeacc);
  }
  const run = 0.7 * Math.hypot(start[0] - end[0], start[1] - end[1]);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const [x, z] = stepAt(0.15 + 0.7 * t, 16);
    const y = T.MathUtils.lerp(street, stairY + 1, t);
    deck.box(x, y - 2, z, run / (steps - 1), 2, 19, stairAngle, historic);
    if (!pilot && i % 12 === 0 && y > terrain(x, z) + 6)
      base.box(x, terrain(x, z) - 2, z, 5, y - terrain(x, z), 14, stairAngle, concrete);
  }
  const [landingX, landingZ] = stepAt(0.15, 11);
  deck.box(landingX, street - 2, landingZ, 20, 2, 37, stairAngle, historic);

  const nearApproach = (a, r, w) =>
    approaches.some((t) => Math.cos(t - a) > 0 && Math.abs(Math.sin(t - a)) * r < w);

  // Three narrow garden bridges descend from the corporate streets. Nothing
  // runs directly from the lawn down to the old market.
  for (const angle of approaches) {
    for (const sign of [-1, 1]) {
      deck.path(
        Array.from({ length: 41 }, (_, i) => {
          const r = (340 * i) / 40;
          const [x, z] = point(r, angle + 0.35 * Math.sin(r / 86) * Math.max(0, 1 - r / 340));
          return [x - sign * 7 * Math.sin(angle), gardenLevel + 0.5, z + sign * 7 * Math.cos(angle)];
        }),
        0xc7dfce,
      );
      const [x, z] = point((inner + rim) / 2, angle);
      deck.box(
        x - sign * 32 * Math.sin(angle),
        street,
        z + sign * 32 * Math.cos(angle),
        rim - inner - 6,
        1,
        3,
        angle,
        concrete,
      );
    }
    for (let i = 0; i < 31; i++) {
      const [x, z] = point(339 + 2 * i, angle);
      deck.box(x, gardenLevel + i - 4, z, 2.05, 4, 24, angle, [0x275154, 0x96cec4]);
    }
    for (const sign of [-1, 1]) {
      const rail = [339, 400].map((r, i) => {
        const [x, z] = point(r, angle);
        return [x - sign * 12 * Math.sin(angle), gardenLevel + 4 + i * 30, z + sign * 12 * Math.cos(angle)];
      });
      deck.line(...rail, 0xc8f5e8);
    }
  }
  for (let i = 0; i < 58; i++) {
    const a = random() * TAU,
      r = 105 + 214 * random();
    if (nearApproach(a, r, 40)) continue;
    const [x, z] = point(r, a),
      h = 18 + 21 * random();
    deck.line([x, gardenLevel, z], [x, gardenLevel + h, z], 0x8fc3a4);
    const crown = Array.from({ length: 7 }, (_, j) => [
      x + 12 * Math.cos((j * TAU) / 6),
      gardenLevel + h * 0.8,
      z + 12 * Math.sin((j * TAU) / 6),
    ]);
    deck.path(crown, 0x73c9a2);
    for (const pt of crown)
      deck.path([[x, gardenLevel + h * 0.38, z], pt, [x, gardenLevel + h * 1.23, z]], 0x83ddb4);
  }

  // Keep the old apartment block anchored to the valley, even when the disk
  // moves. Its upper floors project through the eastern opening.
  const oldRoof = street + 58;
  const colonnade = [];
  function pier(x, z, top, w) {
    if (pilot) {
      const site = pilot.placePier(x, z, w, top === gardenLevel - 15);
      if (!site) return;
      ({ x, z } = site);
    }
    const foot = terrain(x, z) - 12;
    columns.box(x, foot, z, w, top - foot - 6, w, 0, concrete);
    columns.box(x, top - 6, z, w * 1.62, 6, w * 1.62, 0, concrete);
    colonnade.push([x, z, w]);
  }
  for (const a of towers) {
    const [x, z] = point(510, a);
    pier(x, z, street - slabDepth, 49);
  }
  for (const a of [0, Math.PI / 4, -Math.PI / 4, Math.PI, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]) {
    const [x, z] = point(253, a);
    pier(x, z, gardenLevel - 15, 25);
  }
  for (const radius of [705, 940, 1220, 1450]) {
    const n = Math.floor((TAU * radius) / 263);
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + radius * 0.012;
      const [x, z] = point(radius, a);
      if (Math.abs(x - center(z)) < 75 || nearApproach(a, radius, 62) || openingDistance(x, z) < 48) continue;
      pier(x, z, street - slabDepth, 22);
    }
  }
  // Level plinths hold houses upright even on the steep sides of the ravine.
  function plinth(x, z, w, d, angle) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      corners = [];
    for (const a of [-w / 2, w / 2])
      for (const b of [-d / 2, d / 2]) {
        corners.push(terrain(x + a * c - b * s, z + a * s + b * c));
      }
    const y = Math.max(...corners) + 1.5,
      bottom = Math.min(...corners) - 2;
    base.box(x, bottom, z, w + 1, y - bottom, d + 1, angle, concrete);
    return y;
  }
  function apartment() {
    const { x, z } = survivor;
    const angle = 0.28;
    const y = plinth(x, z, 106, 71, angle);
    const brick = [0x704437, 0xffca89];
    base.box(x, y, z, 102, oldRoof - y, 68, angle, brick);
    for (let h = oldRoof - 5; h > y + 3; h -= 5) {
      for (const sign of [-1, 1]) {
        const dx = sign * Math.sin(angle),
          dz = -sign * Math.cos(angle);
        base.box(x + dx * 36, h, z + dz * 36, 99, 1.1, 6, angle, brick);
        base.box(x + dx * 34, h + 1, z + dz * 34, 91, 2.4, 1.5, angle, [0x18242d, 0x895e4c]);
      }
    }
    for (const u of [-43, -16, 16, 43]) {
      base.box(x + u * Math.cos(angle), y, z + u * Math.sin(angle), 5, oldRoof - y + 2, 80, angle, brick);
    }
    base.box(x, oldRoof, z, 110, 3, 75, angle, historic);
    base.box(x, oldRoof + 3, z, 31, 7, 20, angle, brick);
    base.line([x, oldRoof + 10, z], [x, oldRoof + 29, z], 0xffc28a);
    for (let k = 0; k < 3; k++)
      base.line([x - 6, oldRoof + 18 + 4 * k, z], [x + 6, oldRoof + 18 + 4 * k, z], 0xffc28a);
  }
  apartment();

  let buildings;
  if (pilot) {
    buildings = pilot.populate();
    drawBuildings(homes, buildings);
  } else {
    function occupied(x, z, w) {
      if (Math.hypot(x - survivor.x, z - survivor.z) < 80 + w) return true;
      if (colonnade.some(([u, v, size]) => Math.hypot(x - u, z - v) < size * 1.1 + w)) return true;
      const dx = x - start[0],
        dz = z - start[1];
      const t = dx * Math.cos(stairAngle) + dz * Math.sin(stairAngle);
      return (
        t > -35 &&
        t < run + 92 &&
        Math.abs(-dx * Math.sin(stairAngle) + dz * Math.cos(stairAngle) - 16) < w + 21
      );
    }
    function house(x, z, dir, palette, small) {
      const w = small ? 20 + random() * 12 : 25 + random() * 16;
      const d = small ? 19 + random() * 10 : 20 + random() * 13;
      // Keep the gap under the suspended garden and its beams clear.
      if (Math.hypot(x, z) < 367 && terrain(x, z) > 129) return;
      const y = plinth(x, z, w, d, dir);
      const h = 9 + Math.floor(random() * (small ? 4 : 6)) * 4;
      const shade = small && random() < 0.44 ? historic : palette;
      base.box(x, y, z, w, h, d, dir, shade);
      if (small) {
        const sign = x > center(z) ? -1 : 1;
        const u = x + Math.cos(dir) * sign * w * 0.5,
          v = z + Math.sin(dir) * sign * w * 0.5;
        base.box(u, y + h * 0.55, v, 7, 1.6, d * 0.89, dir, shade);
        base.box(x, y + h, z, w + 1.8, 1.4, d + 1.8, dir, shade);
        // Window strips and balcony rails face the river. Keep this detail in
        // the valley, where the camera can get close enough to read it.
        const c = Math.cos(dir),
          s = Math.sin(dir);
        const local = (i, j, k) => [x + c * i - s * k, y + j, z + s * i + c * k];
        const rail = (j, k) => local(sign * (w / 2 + 3.5), j, k);
        const level = h * 0.55 + 1.6;
        for (const k of [-0.43, -0.22, 0, 0.22, 0.43]) {
          base.line(rail(level, k * d), rail(level + 1.4, k * d), shade[1]);
        }
        base.line(rail(level + 1.4, -d * 0.43), rail(level + 1.4, d * 0.43), shade[1]);
        for (let j = h - 3; j >= 3; j -= 4.5) {
          for (let i = -w * 0.35; i <= w * 0.36; i += 5) {
            for (const side of [-1, 1]) {
              const k = side * (d * 0.5 + 0.1);
              base.line(local(i, j, k), local(i + 3, j, k), j > 8 ? 0xe8bc86 : 0x967d68);
            }
          }
          for (let k = -d * 0.36; k < d * 0.36; k += 5)
            base.line(local(sign * (w * 0.5 + 0.1), j, k), local(sign * (w * 0.5 + 0.1), j, k + 3), 0xffcf8d);
        }
      }
      if (random() < 0.55) base.box(x, y + h + (small ? 1.4 : 0), z, 10, 3, 13, dir, shade);
    }
    // Contour lanes bend with the water. Vary the setback, spacing and height
    // of the frontages, and let entire stretches of exposed rock show through.
    for (const side of [-1, 1]) {
      for (let row = 0; row < 10; row++) {
        const setback = 83 + row * 56;
        for (let z = -footprint + random() * 100; z < footprint; z += 43 + random() * 13) {
          const x = center(z) + side * (setback + 6 * Math.sin(z / 125 + row));
          const r = Math.hypot(x, z);
          if (
            r > rim - 29 ||
            occupied(x, z, 26) ||
            random() < 0.17 ||
            Math.cos(z / 119 + side * row * 0.7) < -0.88
          )
            continue;
          const a = -Math.atan((center(z + 6) - center(z - 6)) / 12);
          house(x, z, a, down, true);
        }
      }
    }
    for (let i = -29; i <= 29; i++)
      for (let j = -29; j <= 29; j++) {
        const x = i * 52 + j * 10 + 57 * Math.sin(j * 0.29),
          z = j * 55 - i * 9 + 37 * Math.sin(i * 0.4);
        const r = Math.hypot(x, z);
        if (
          r > rim - 32 ||
          Math.abs(x - center(z)) < 647 ||
          occupied(x, z, 29) ||
          i % 6 === 0 ||
          j % 7 === 0 ||
          random() < 0.16
        )
          continue;
        if (nearApproach(Math.atan2(z, x), r, 42)) continue;
        house(x, z, -0.17 + 0.23 * Math.cos(0.4 * i), openingDistance(x, z) < 12 ? historic : down, false);
      }
    for (let row = 0; row < 3; row++) {
      const r = rim + 37 + row * 72,
        n = Math.round((TAU * r) / 52);
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n;
        if (
          nearApproach(a, r, 110) ||
          (row > 0 && Math.sin(a) < -0.24) ||
          (row === 2 && Math.sin(a) < 0.28) ||
          random() < 0.12
        )
          continue;
        const [x, z] = point(r, a);
        if (Math.abs(x - center(z)) < 64) continue;
        const w = 44 + 15 * random(),
          d = 28 + 17 * random();
        const y = plinth(x, z, w, d, a),
          h = 13 + random() * 26;
        base.box(x, y, z, w, h, d, a, market);
        if (random() < 0.48) base.box(x, y + h, z, 23, 4, 19, a, market);
      }
    }
  }
  corporateTowers(blocks);
  officeWindows(offices);
  if (pilot) {
    // Recessed bands distinguish the three facades from the smaller offices.
    // The open terrace is on the park side of each 30 m podium.
    for (const [i, angle] of towers.entries()) {
      const c = Math.cos(angle),
        s = Math.sin(angle),
        height = [920, 702, 778][i];
      const local = (u, y, v) => [(520 + u) * c - v * s, street + y, (520 + u) * s + v * c];
      for (const sign of [-1, 1]) {
        for (const j of [-1, 0, 1]) {
          const x = sign * 72,
            z = sign * 91;
          const band = 0x8fdcdc;
          blocks.line(local(x, 32, j * 60), local(x, height, j * 60), band);
          blocks.line(local(j * 48, 32, z), local(j * 48, height, z), band);
        }
        for (let y = 95 + i * 36; y < height - 26; y += 154) {
          blocks.quad(
            local(sign * 72, y, -88),
            local(sign * 72, y + 13, -88),
            local(sign * 72, y + 13, 88),
            local(sign * 72, y, 88),
            0x0a232c,
          );
          blocks.line(local(sign * 72.2, y, -89), local(sign * 72.2, y, 89), 0xa0ebea);
        }
        const [x, y, z] = local(-86, 30, sign * 97);
        blocks.box(x, y, z, 19, 4, 48, angle, [0x23564c, 0x7edaad]);
      }
      for (const j of [-1, 1]) {
        const [x, y, z] = local(-95, 30, j * 57);
        blocks.box(x, y, z, 4, 1.6, 107, angle, concrete);
      }
    }
  }
  // Cluster new construction. Smaller, older frontages survive beside each opening.
  for (const [row, r] of [493, 628, 772, 915, 1040, 1185, 1317, 1441].entries()) {
    const count = Math.floor((TAU * r) / 111);
    const phase = random() * TAU;
    for (let i = 0; i < count; i++) {
      const a = phase + (TAU * i) / count;
      if (nearApproach(a, r, 104)) continue;
      const [x, z] = point(r + random() * 18 - 9, a);
      if (towers.some((t) => Math.hypot(x - 520 * Math.cos(t), z - 520 * Math.sin(t)) < 240)) continue;
      const gap = openingDistance(x, z);
      const w = gap < 125 ? 47 : 55 + random() * 30,
        d = gap < 125 ? 67 : 58 + random() * 24;
      if (gap < Math.hypot(w, d) / 2 + 7) continue;
      const old = gap < 125;
      const density = (1 + Math.sin(a * 5 + row * 0.58) + 0.45 * Math.cos(3 * a)) / 2;
      if (!old && random() > 0.56 + density * 0.4) continue;
      const h = old ? 10 + random() * 11 : 40 + Math.max(0.1, density) * (35 + random() * 145);
      const dir = a + 0.17 * (random() - 0.5);
      if (old) {
        for (const sign of [-1, 1]) {
          const a = x - sign * 17 * Math.sin(dir),
            b = z + sign * 17 * Math.cos(dir);
          const roof = h + sign * 3;
          blocks.box(a, street, b, w, roof, 29, dir, historic);
          blocks.box(a, street + roof, b, 17, 2, 11, dir, historic);
          blocks.box(a + 24 * Math.cos(dir), street + 6, b + 24 * Math.sin(dir), 6, 1.2, 27, dir, market);
        }
      } else if (pilot && (row + i) % 3 === 1) {
        const setback = h * 0.56;
        blocks.box(x, street, z, w, setback, d, dir, office, Math.floor(setback / 18));
        blocks.box(
          x,
          street + setback,
          z,
          w * 0.74,
          h - setback,
          d * 0.76,
          dir,
          [0x203f4b, 0x91c3c1],
          Math.floor(h / 52),
        );
      } else blocks.box(x, street, z, w, h, d, dir, office, Math.floor(h / 25));
      if (!old) blocks.box(x, street + h, z, w * 0.6, 6 + random() * 9, d * 0.64, dir, office);
    }
  }
  base.finish();
  deck.finish();

  blocks.finish();
  columns.finish();
  return { ground, upper, offices, homes, structure, pilot, buildings };
}
