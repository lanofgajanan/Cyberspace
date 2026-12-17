import { localPoint, facePoint } from "../geometry.js";
import { resetSeed, randRange, nextRandom } from "../rng.js";
import { buildTransit } from "./megacity-transit.js";

export const WORLD_SIZE = 30000;
const PITCH = 320;
const TAU = Math.PI * 2;
const CORES = [-5760, 0, 5760];
const HALF = WORLD_SIZE / 2;

// Coordinates in meters. Terrain occupies negative Y, the lower street grid
// meets Y=0, and the express deck and monorail cross at 96 and 128 m.
export function generateMegacity(seed = 4242) {
  resetSeed(seed);
  const buildingBoxes = [],
    edgeVerts = [],
    windowVerts = [],
    accentVerts = [];
  const districts = [];
  const extractors = [];
  const groundVerts = [],
    centerlineVerts = [],
    roadList = [],
    towers = [];
  const gold = [],
    white = [],
    ice = [];
  function box(x, base, z, w, h, d, ry = 0, layer = edgeVerts) {
    const b = { x, cy: base + h / 2, z, w, h, d, ry, c: Math.cos(ry), s: Math.sin(ry) };
    buildingBoxes.push(b);
    const corners = Array.from({ length: 8 }, (_, i) =>
      localPoint(b, ((i & 1 ? 1 : -1) * w) / 2, ((i & 2 ? 1 : -1) * h) / 2, ((i & 4 ? 1 : -1) * d) / 2),
    );
    for (let i = 0; i < 8; i++) {
      for (const bit of [1, 2, 4]) if (!(i & bit)) line(layer, corners[i], corners[i | bit]);
    }
    return b;
  }

  function facade(b, floors, ribs, layer = windowVerts) {
    for (let f = 0; f < 4; f++) {
      const w = f >= 2 ? b.d : b.w;
      const at = (u, v) => facePoint(b, f, (u - 0.5) * w, (v - 0.5) * b.h, (f >= 2 ? b.w : b.d) / 2 + 0.16);
      for (let i = 1; i < floors; i++) line(layer, at(0.04, i / floors), at(0.96, i / floors));
      for (let i = 1; i < ribs; i++) line(layer, at(i / ribs, 0), at(i / ribs, 1));
    }
  }

  // Three inward-facing facades share a plaza. Each crown has a distinct
  // silhouette, with a consistent narrow ribbon of light on the inner face.
  function corporateTower(index, height, width, depth, light) {
    const angle = (index * TAU) / 3;
    const x = -Math.sin(angle) * 332,
      z = -Math.cos(angle) * 332;
    const podium = box(x, 0, z, width + 54, 44, depth + 52, angle, ice);
    facade(podium, 4, 10, accentVerts);
    const shaft = box(x, 44, z, width, height - 44, depth, angle, white);
    towers.push(shaft);
    facade(shaft, Math.floor(height / 16), index === 1 ? 14 : 6, accentVerts);
    function cap(dx, bottom, w, h, d) {
      const [cx, , cz] = localPoint(shaft, dx, 0, 0);
      return box(cx, bottom, cz, w, h, d, angle, light);
    }
    for (let f = 0; f < 4; f++) {
      const side = f >= 2 ? depth : width;
      const pt = (u, y) => facePoint(shaft, f, u * side, y - shaft.cy, (f >= 2 ? width : depth) / 2 + 0.5);
      for (const t of [-0.46, 0.46]) line(light, pt(t, 48), pt(t, height));
      for (let j = 0; j < 3; j++) {
        const y = height - 15 - j * 5;
        line(light, pt(-0.5, y), pt(0.5, y));
      }
      if (index === 2) {
        for (let k = 0; k < 7; k++) {
          const u = k % 2 ? 0.44 : -0.44;
          line(ice, pt(u, 50 + k * 98), pt(-u, 50 + (k + 1) * 98));
        }
      }
    }
    if (index === 0) {
      // Forked crown and an open slot, no central spire.
      for (const sign of [-1, 1]) {
        facade(cap(sign * 62, height, 88, 123, depth - 16), 8, 4, accentVerts);
        cap(sign * 86, height + 123, 5, 57, 5);
      }
    } else if (index === 1) {
      for (let i = 0; i < 4; i++) cap(15 * i, height + i * 34, width - i * 32, 34, depth - 16 * i);
    } else {
      cap(0, height, width - 28, 36, depth - 28);
      cap(0, height + 36, width + 12, 19, depth + 12);
    }
  }

  function road(x, z, endX, endZ, w, y = 0, tag = "street") {
    const pts = [
      [x, z],
      [endX, endZ],
    ];
    roadList.push({ pts, dense: pts, w, y, tag });
    const dx = x === endX ? w / 2 : 0,
      dz = z === endZ ? w / 2 : 0;
    for (const sign of [-1, 1]) {
      line(
        groundVerts,
        [x + sign * dx, y + 0.35, z + sign * dz],
        [endX + sign * dx, y + 0.35, endZ + sign * dz],
      );
    }
    line(centerlineVerts, [x, y + 0.38, z], [endX, y + 0.38, endZ]);
  }

  function neighborhood(cx, cz, cols, rows, stacked) {
    districts.push({ x: cx, z: cz, width: cols * PITCH, depth: rows * PITCH, stacked });
    const left = cx - (cols * PITCH) / 2,
      back = cz - (rows * PITCH) / 2;
    for (let i = 0; i <= cols; i++) {
      const x = left + i * PITCH;
      if (stacked && Math.abs(x - cx) <= PITCH) {
        road(x, back, x, -640, 32);
        road(x, 640, x, -back, 32);
        continue;
      }
      road(x, back, x, back + rows * PITCH, 32);
    }
    for (let j = 0; j <= rows; j++) {
      const z = back + j * PITCH;
      if (stacked && Math.abs(z) === PITCH) {
        road(left, z, cx - 640, z, 32);
        road(cx + 640, z, left + cols * PITCH, z, 32);
        continue;
      }
      road(left, z, left + cols * PITCH, z, 32);
    }
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = left + (i + 0.5) * PITCH,
          z = back + (j + 0.5) * PITCH;
        const distance = Math.hypot(x - cx, z - cz);
        if (stacked && Math.abs(x - cx) < 640 && Math.abs(z) < 640) continue;
        const high = stacked && distance < 1090;
        // Towers stand clear of the rail corridors. Streets continue under
        // alternating upper terraces, with bridges between the terrace edges.
        const y = stacked ? 96 : 0;
        if (stacked) {
          // Leave the center of each deck free for the upper-level streets.
          // The inner row stops short of the monorail and its supports.
          const inner = Math.abs(z) < 200;
          const midZ = inner ? z + Math.sign(z) * 22 : z;
          for (const dx of [-78, 78]) {
            const base = box(x + dx, 0, midZ, 92, y - 10, inner ? 180 : 230);
            facade(base, 4, 4);
          }
          box(x, y - 10, midZ, 264, 10, inner ? 220 : 264);
          const hasDeck = (u, v) =>
            Math.abs(u - cx) < (cols * PITCH) / 2 &&
            Math.abs(v) < (rows * PITCH) / 2 &&
            (Math.abs(u - cx) >= 640 || Math.abs(v) >= 640);
          if (hasDeck(x + PITCH, z)) {
            box(x + 160, y - 6, z, 56, 6, 20, 0, ice);
            road(x, z, x + PITCH, z, 18, y, "terrace");
          }
          if (hasDeck(x, z + PITCH) && z !== -160) {
            box(x, y - 6, z + 160, 20, 6, 56, 0, ice);
            road(x, z, x, z + PITCH, 18, y, "terrace");
          }
          if (inner) {
            const sign = Math.sign(z);
            box(x, y - 6, sign * 43.25, 20, 6, 57.5, 0, ice);
            road(x, z, x, 0, 18, y, "terrace");
          }
        }
        const vacant = !stacked && nextRandom() < 0.22;
        if (vacant) {
          ring(groundVerts, x, 1, z, 86, 10);
          continue;
        }
        for (const dx of [-65, 65])
          for (const dz of [-65, 65]) {
            if (Math.abs(z + dz) < 110 || Math.abs(z + dz - 1280) < 90) continue;
            const w = randRange(54, 106),
              d = randRange(52, 108);
            const h = Math.round(high ? randRange(82, 420) : randRange(22, stacked ? 200 : 112));
            const b = box(x + dx, y, z + dz, w, h, d);
            facade(b, Math.min(10, Math.floor(h / 18)), 2);
            if (h > 150) {
              // Service floors remain visible when finer window grids fade out.
              for (let band = 45; band < h - 16; band += 68) {
                for (let f = 0; f < 4; f++) {
                  const side = f >= 2 ? d : w;
                  const at = (u) => facePoint(b, f, side * u, band - h / 2, (f >= 2 ? w : d) / 2 + 0.3);
                  line(accentVerts, at(-0.5), at(0.5));
                }
              }
              box(b.x, y + h, b.z, w * 0.68, 14, d * 0.68, 0, groundVerts);
              if (nextRandom() > 0.5) line(ice, [b.x, y + h + 14, b.z], [b.x, y + h + 49, b.z]);
            }
          }
      }
  }

  // The deck and train pass through an actual opening between two piers.
  function gate(x, height) {
    for (const sign of [-1, 1]) {
      const b = box(x, 0, sign * 149, 184, 186, 154, 0, ice);
      facade(b, 12, 8, accentVerts);
    }
    facade(box(x, 186, 0, 184, height, 452, 0, ice), 21, 12, accentVerts);
    for (let j = 0; j < 4; j++) {
      facade(box(x, 186 + height, (j - 1.5) * 106, 142, 45 + j * 21, 84), 5, 6, accentVerts);
    }
    for (const dx of [-93, 93]) {
      // Vertical lift strips and diagonal braces frame the portal.
      for (const sign of [-1, 1]) {
        for (const z of [79, 84, 207]) line(white, [x + dx, 5, sign * z], [x + dx, 186 + height, sign * z]);
        for (let i = 0; i < 5; i++) {
          const y = 186 + (i * height) / 5;
          line(
            ice,
            [x + dx, y, sign * (i % 2 ? 207 : 84)],
            [x + dx, y + height / 5, sign * (i % 2 ? 84 : 207)],
          );
        }
      }
      for (let i = 0; i < 3; i++) {
        line(gold, [x + dx, 181 - i * 5, -72], [x + dx, 181 - i * 5, 72]);
      }
    }
  }

  // Stepped perimeter contours stop at a deep cut between the west and
  // central plateaus. A second, shallower channel carries the data river.
  const land = [
    [-15000, -3320],
    [-2440, 2640],
    [3120, 15000],
  ];
  for (const [lo, hi] of land) {
    box((lo + hi) / 2, -315, 0, hi - lo, 315, WORLD_SIZE, 0, groundVerts);
    for (let k = 0; k < 8; k++) {
      for (const x of [lo, hi]) line(groundVerts, [x, -k * 39, -HALF], [x, -k * 39, HALF]);
    }
  }
  // Broken vertical strata make the drop legible even with a black sky.
  for (const x of [-3320, -2440, 2640, 3120]) {
    const sign = x === -3320 || x === 2640 ? 1 : -1;
    const deep = x < 0;
    for (let z = -7300; z < 7300; z += 100) {
      const h = deep ? randRange(180, 740) : randRange(32, 115);
      const d = deep ? randRange(12, 112) : randRange(2, 8);
      box(x + (sign * d) / 2, -h, z, d, h, randRange(65, 99), 0, groundVerts);
      for (const offset of [18, 34, 76, 136]) {
        const u = x - sign * offset;
        line(offset === 18 ? ice : groundVerts, [u, 0.6, z - 50], [u, 0.6, z + 50]);
      }
      if (deep) line(z % 700 ? edgeVerts : gold, [x + sign * (d + 1), 0, z], [x + sign * (d + 1), -h, z]);
    }
  }

  // Survey contours in the undeveloped north and south. Vary the crest and
  // spacing along the ridge while keeping all the passes clear of the rails.
  for (const [lo, hi] of land)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 33; i++) {
        const t = i / 32;
        let prev;
        for (let x = lo + 180; x < hi - 120; x += 130) {
          const a = x * 0.0011 + side;
          const relief =
            0.58 + 0.22 * Math.cos(a) + 0.15 * Math.sin(2.6 * a) + 0.05 * Math.cos(a * 6 + t * 8);
          const height = 1 + Math.pow(Math.sin(Math.PI * t), 2) * relief * 1240;
          const z = side * (5550 + 7000 * t + 525 * Math.sin(a) + 135 * Math.cos(4 * a + t * 6));
          const pt = [x, height, z];
          if (prev) line(i % 5 ? groundVerts : edgeVerts, prev, pt);
          prev = pt;
        }
      }
    }
  for (const cx of CORES) neighborhood(cx, 0, 10, 8, true);
  for (const cx of CORES) {
    for (const side of [-1, 1]) {
      neighborhood(cx, side * 2880, 8, 6, false);
      road(cx, side * 1280, cx, side * 1920, 32);
    }
  }
  for (const side of [-1, 1]) {
    road(1600 * side, 0, (side < 0 ? 2440 : 2640) * side, 0, 32);
    road(side * (side < 0 ? 3320 : 3120), 0, 4160 * side, 0, 32);
    road(7360 * side, 0, 8050 * side, 0, 32);
    // Ground-level promenades connect the south grid with the plaza.
    road(side * 320, 640, side * 320, 450, 20);
    road(side * 320, 450, 0, 450, 20);
    for (const radius of [450, 466, 480]) {
      const at = (i) => [radius * Math.sin((i * TAU) / 120), 0.9, radius * Math.cos((i * TAU) / 120)];
      for (let i = 0; i < 60; i++) line(accentVerts, at(side * i), at(side * (i + 1)));
    }
  }
  road(0, 640, 0, 194, 20);
  corporateTower(0, 920, 226, 146, ice);
  corporateTower(1, 702, 194, 154, gold);
  corporateTower(2, 778, 188, 150, white);
  for (const r of [80, 87, 171, 182, 193]) ring(r === 182 ? ice : groundVerts, 0, 0.6, 0, r, 80);
  for (let i = 0; i < 72; i++) {
    const a = (i * TAU) / 72;
    line(
      i % 6 ? groundVerts : white,
      [147 * Math.sin(a), 1, 147 * Math.cos(a)],
      [168 * Math.sin(a), 1, 168 * Math.cos(a)],
    );
  }
  for (const x of [-5760, 5760]) gate(x, x < 0 ? 228 : 310);

  // Battery of refineries, loading bays and gantries beside the freight loop.
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = sx * (8700 + i * 440);
      facade(box(x, 0, 1780, 332, 140, 590, 0, ice), 8, 12, accentVerts);
      for (const dx of [-120, 0, 120]) {
        box(x + dx, 140, 1780, 70, 12, 520);
        const h = 230 + (i % 3) * 42;
        box(x + dx, 0, 2180, 29, h, 29);
        box(x + dx, h, 2180, 29, 9, 29, 0, gold);
      }
      for (const z of [1200, 1360]) box(x, 0, z, 22, 79, 22);
      box(x, 79, 1280, 27, 13, 278, 0, gold);
      // A central extraction pipe with illuminated collars sits inside
      // each open lattice tower.
      box(x, 0, 680, 35, 275, 35, 0, accentVerts);
      extractors.push({ x, z: 680, height: 275 });
      for (let k = 0; k < 4; k++) {
        const y = 32 + k * 53;
        ring(gold, x, y, 680, 29, 12);
        ring(ice, x, y, 680, 135);
        for (let n = 0; n < 12; n++) {
          const a = (n * TAU) / 12;
          line(
            edgeVerts,
            [x + 135 * Math.cos(a), y, 680 + 135 * Math.sin(a)],
            [x + 135 * Math.cos(a), y + 53, 680 + 135 * Math.sin(a)],
          );
        }
      }
    }
    road(sx * 8050, 0, sx * 8050, 2440, 38);
    road(sx * 8050, 1430, sx * 11700, 1430, 30);
  }
  const routes = buildTransit({ box, line, roadList, ice, gold, groundVerts });
  const { perimeter, orbital } = skyAndBoundary();
  return {
    buildingBoxes,
    edgeVerts,
    windowVerts,
    groundVerts,
    accentVerts,
    centerlineVerts,
    ice,
    gold,
    white,
    perimeter,
    orbital,
    routes,
    towers,
    roadList,
    seed,
    districts,
    extractors,
    CITY_RADIUS: Math.SQRT2 * HALF,
    worldSize: WORLD_SIZE,
    stats: `30 × 30 km · 3 cores · ${buildingBoxes.length} solids · ${roadList.length} roads`,
  };
}

const line = (layer, a, b) => layer.push(...a, ...b);

function ring(layer, x, y, z, radius, n = 48) {
  const point = (i) => [x + radius * Math.cos((i * TAU) / n), y, z + radius * Math.sin((i * TAU) / n)];
  for (let i = 0; i < n; i++) line(layer, point(i), point(i + 1));
}

export function skyAndBoundary() {
  const perimeter = [],
    orbital = [];
  for (const sign of [-1, 1]) {
    for (const offset of [-2, 2]) {
      const x = sign * (HALF - 4);
      line(perimeter, [x, offset, -HALF], [x, offset, HALF]);
      line(perimeter, [-HALF, offset, x], [HALF, offset, x]);
    }
    for (let j = -HALF; j <= HALF; j += 500) {
      line(perimeter, [sign * HALF, 0, j], [sign * HALF, 520, j]);
      line(perimeter, [j, 0, sign * HALF], [j, 520, sign * HALF]);
    }
  }
  // Only a few disconnected traces remain overhead.
  for (let i = 0; i < 5; i++) {
    const x = -9400 + i * 4100,
      z = -5200 + Math.sin(i) * 3000,
      y = 3400 + i * 640;
    ring(orbital, x, y, z, 91, 24);
    ring(orbital, x, y + 18, z, 91, 24);
    line(orbital, [x - 220, y, z], [x + 220, y, z]);
    line(orbital, [x, y - 82, z], [x, y + 95, z]);
    for (const sign of [-1, 1]) {
      for (let j = 0; j <= 9; j++) {
        const u = x + sign * (101 + 13 * j);
        line(orbital, [u, y - 22, z], [u, y + 22, z]);
      }
      for (const dy of [-22, 22]) line(orbital, [x + sign * 101, y + dy, z], [x + sign * 218, y + dy, z]);
    }
  }
  return { perimeter, orbital };
}
