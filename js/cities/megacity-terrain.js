// Megacity v2. Horizontal coordinates are meters east / south of the garden.
// Elevations use the river as zero. This module also runs without WebGL.
export const HALF = 15000;
export const pit = {x:-9580,z:8830,radius:132};
export const fromPlan = (x, z) => [((x - 424) * 100) / 3, ((z - 418) * 100) / 3];

export const sites = {
  valley: [0, 0],
  station: fromPlan(626, 264),
  steps: fromPlan(222, 500),
  extraction: fromPlan(162, 657),
  foundry: fromPlan(785, 706),
  confluence: fromPlan(552, 463),
};

// Cubics from the two paths in docs/megacity-layout.svg. Extend their west
// ends past the translated map boundary. The tributary ends on the main stem.
const main = [
  [
    [-60, 515],
    [99, 485],
    [131, 613],
    [239, 574],
  ],
  [
    [239, 574],
    [347, 535],
    [316, 464],
    [398, 485],
  ],
  [
    [398, 485],
    [480, 506],
    [500, 513],
    [552, 463],
  ],
  [
    [552, 463],
    [604, 413],
    [688, 458],
    [670, 548],
  ],
  [
    [670, 548],
    [652, 638],
    [691, 695],
    [768, 669],
  ],
  [
    [768, 669],
    [845, 643],
    [853, 625],
    [919, 706],
  ],
];
const minor = [
  [
    [-60, 216],
    [-2, 253],
    [89, 263],
    [136, 227],
  ],
  [
    [136, 227],
    [182.67, 191],
    [227.33, 205],
    [270, 269],
  ],
  [
    [270, 269],
    [318, 381],
    [363, 346],
    [433, 333],
  ],
  [
    [433, 333],
    [503, 320],
    [601, 343],
    [552, 463],
  ],
];

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
const mix = (a, b, t) => a + (b - a) * t;
function hash(i, j) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
}
function noise(x, z, s) {
  x /= s;
  z /= s;
  const i = Math.floor(x),
    j = Math.floor(z),
    a = smooth(0, 1, x - i),
    b = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}

// Index only nearby segments. The bank influence ends within 2 km.
const bins = new Map();
const key = (x, z) => Math.floor(x / 1000) + 64 * Math.floor(z / 1000);
export const rivers = [];
function river(curves, width) {
  const path = [];
  let distance = 0;
  for (const curve of curves) {
    const pts = curve.map(([x, z]) => fromPlan(x, z));
    for (let i = path.length ? 1 : 0; i <= 32; i++) {
      const t = i / 32,
        u = 1 - t;
      const [x, z] = [0, 1].map(
        (k) =>
          u * u * u * pts[0][k] + 3 * t * u * u * pts[1][k] + 3 * t * t * u * pts[2][k] + t * t * t * pts[3][k],
      );
      if (path.length) {
        const [a, b] = path.at(-1),
          dx = x - a,
          dz = z - b;
        const length = Math.hypot(dx, dz);
        const line = { a, b, dx, dz, inv: 1 / (dx * dx + dz * dz), width, distance, length };
        distance += length;
        for (
          let m = Math.floor((Math.min(x, a) - 2600) / 1000);
          m <= Math.floor((Math.max(x, a) + 2600) / 1000);
          m++
        ) {
          for (
            let n = Math.floor((Math.min(z, b) - 2600) / 1000);
            n <= Math.floor((Math.max(z, b) + 2600) / 1000);
            n++
          ) {
            const id = m + n * 64;
            if (!bins.has(id)) bins.set(id, []);
            bins.get(id).push(line);
          }
        }
      }
      path.push([x, z]);
    }
  }
  rivers.push(path);
}
river(main, 510);
river(minor, 302);

// The district model and the landscape use one cross-section.
export function channel(z) {
  return 164 * Math.sin(z / 440) + 32 * Math.sin(z / 174);
}
export function gardenValley(x, z) {
  const delta = x - channel(z);
  const shoulder = delta > 0 ? 480 + 70 * Math.sin(z / 261) : 540 + 80 * Math.cos(z / 326);
  return (
    smooth(55, shoulder, Math.abs(delta)) *
    (151 + 11 * Math.sin(z / 167 + x / 200) + 7 * Math.sin(x / 96 - z / 398))
  );
}

// Signed distance to the shoreline. Negative values are water.
function banks(x, z, flow) {
  let nearest = 2200;
  const segments = bins.get(key(x, z));
  if (segments) {
    const scale = 1 + 0.21 * noise(x, z, 1450) + 0.09 * noise(x, z, 440) + 0.04 * noise(x, z, 133);
    for (const s of segments) {
      const u = x - s.a,
        v = z - s.b;
      const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) * s.inv));
      const dx = u - t * s.dx,
        dz = v - t * s.dz;
      const bank = Math.sqrt(dx * dx + dz * dz) - s.width * scale;
      if (bank < nearest) {
        nearest = bank;
        if (flow) {
          flow[0] = s.distance + t * s.length;
          flow[1] = (v * s.dx - u * s.dz) / s.length;
        }
      }
    }
  }
  return nearest;
}
// Sample once per wet terrain vertex. The shader advects marks in metres
// along each bend, including the narrow north-to-south garden channel.
export function flowCoordinates(x, z) {
  const flow = [0, 0];
  const offset = x - channel(z);
  if (Math.max(Math.abs(offset) - 26, z - 2570, -z - 2740) < banks(x, z, flow)) return [z, -offset];
  return flow;
}

// Bars sit along the outside of broad bends and leave the centerline open.
const bars = [
  [0, 49, 205, 102, 435],
  [0, 148, -210, 105, 495],
  [1, 40, 115, 60, 326],
].map(([id, i, offset, w, l]) => {
  const r = rivers[id],
    [x, z] = r[i];
  const angle = Math.atan2(r[i + 1][1] - r[i - 1][1], r[i + 1][0] - r[i - 1][0]);
  return { x, z, c: Math.cos(angle), s: Math.sin(angle), offset, w, l };
});

// Route C, specified by west and east lip at successive north/south stations.
// Split the actual surface here so a camera can descend into an open void.
const lips = [
  [162, 672, 672],
  [201, 670, 682],
  [231, 679, 697],
  [252, 686, 712],
  [275, 695, 719],
  [294, 688, 711],
  [313, 704, 733],
  [335, 727, 744],
  [356, 721, 745],
  [382, 732, 750],
  [400, 729, 755],
  [437, 747, 777],
  [455, 770, 803],
  [470, 782, 802],
  [490, 772, 794],
  [520, 769, 789],
  [545, 778, 809],
  [560, 795, 812],
  [577, 801, 827],
  [592, 818, 818],
].map(([z, a, b]) => [fromPlan(a, z)[1], fromPlan(a, z)[0], fromPlan(b, z)[0]]);
export function fracture(z) {
  let i = 1;
  while (i < lips.length - 1 && lips[i][0] < z) i++;
  const [za, a, b] = lips[i - 1],
    [zb, c, d] = lips[i];
  const t = Math.max(0, Math.min(1, (z - za) / (zb - za)));
  const taper = smooth(0, 450, Math.min(z - lips[0][0], lips.at(-1)[0] - z));
  const jitter = (k) => taper * (96 * noise(k, z, 264) + 47 * noise(k, z, 96));
  return [mix(a, c, t) + jitter(123), mix(b, d, t) + jitter(774)];
}
export const crossings = [356, 520].map((z) => fromPlan(0, z)[1]);

function mountains(x, z) {
  // Folded ridges, with an urban basin and a low southern corridor.
  const u = x + 870 * noise(x, z, 3600),
    v = z + 760 * noise(z, x, 4100);
  const margin = Math.max(Math.abs(u) * 0.91, Math.abs(v)) + 850 * noise(x, z, 2400);
  const ridge = smooth(8400, 14600, margin);
  const fold = (scale) => 1 - Math.abs(noise(u + v * 0.47, v - u * 0.23, scale));
  const rock = 0.52 * fold(2850) ** 3 + 0.27 * fold(1310) ** 3 + 0.14 * fold(660) ** 3 + 0.07 * fold(270) ** 2;
  let h = 143 + 86 * noise(x, z, 2130) + 58 * noise(x, z, 961) + 27 * noise(x, z, 470) + 10 * noise(x, z, 172);
  h += ridge * (285 + 1800 * rock) + 125 * rock;
  // Secondary crests project into the basin between the settlements.
  const crest = (v + 6550 + 1650 * Math.sin(u / 3200)) / 970;
  h += 710 * Math.exp(-crest * crest - (u / 7800) ** 2) * (0.4 + rock);
  const spine = (v + 3750 + u * 0.24) / 1480;
  h += 370 * Math.exp(-spine * spine - (u / 8600) ** 2) * rock;
  // Level the lower industrial shelves, feathering their edges into the basin.
  for (const [a, b] of [sites.foundry, sites.extraction]) {
    const q = ((x - a) / 2400) ** 2 + ((z - b) / 1450) ** 2;
    h = mix(55 + 8 * noise(x, z, 780), h, smooth(0.28, 2.3, q));
  }
  return h;
}

// Returns terrain and bank distance even on a lip. Call groundAt for the void.
export function surface(x, z) {
  const delta = Math.abs(x - channel(z));
  const creek = delta - 26;
  // End the pilot channel inside each river.
  const link = Math.max(creek, z - 2570, -z - 2740);
  const bank = banks(x, z);
  let shore = Math.min(link, bank);
  let height = mountains(x, z);
  const radius = Math.sqrt(x * x + z * z);

  height *= smooth(0, 370, link) * 0.96 + 0.04 * smooth(0, 35, link);
  if (bank < 1900) height *= 0.18 * smooth(0, 175, bank) + 0.82 * smooth(0, 1550, bank);
  if (radius < 2420) {
    // Fade the pilot into the riverbank as well as the surrounding hills.
    const blend = smooth(1740, 2420, radius);
    const valley = gardenValley(x, z) * smooth(0, 100 + 420 * blend, bank);
    height = mix(valley, height, blend);
  }
  if (bank < 0)
    for (const bar of bars) {
      const dx = x - bar.x,
        dz = z - bar.z;
      const r =
        ((dx * bar.c + dz * bar.s) / bar.l) ** 2 + ((dz * bar.c - dx * bar.s - bar.offset) / bar.w) ** 2;
      if (r < 1) {
        shore = Math.max(shore, bar.w * (1 - r));
        height = 27 * (1 - r);
      }
    }
  return { height, shore };
}
export function groundAt(x, z) {
  const [left, right] = fracture(z);
  if (Math.abs(x) > HALF || Math.abs(z) > HALF || (x > left && x < right)) return null;
  return surface(x, z).height;
}
