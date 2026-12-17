import { surface, fracture } from "./megacity-terrain.js";
import { smooth } from "./megacity-streets.js";
import { proximityIndex } from "./megacity-growth.js";

const { sin, cos, hypot, abs, atan2, exp } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);

// Follow the two banks separately. These are local survey points, not
// boundaries. The streets that grow off them decide where the blocks end.
const feeders = [
  // Back roads from West Steps round the north shoulder of Low Quay.
  [
    [-7560, 2470],
    [-7050, 1590],
    [-6130, 1050],
    [-5370, 840],
    [-4540, 230],
    [-3710, 120],
    [-3130, 510],
    [-2400, 500],
    [-1580, 160],
  ],
  [
    [-5710, 2040],
    [-5750, 1140],
    [-5510, 550],
    [-4970, -100],
    [-3990, -615],
    [-3390, -530],
    [-2810, -750],
    [-2110, -1130],
    [-1640, -970],
  ],
  [
    [-3720, 1130],
    [-3930, 415],
    [-3750, -190],
    [-3830, -830],
    [-3630, -1420],
    [-2840, -1690],
    [-2120, -1580],
  ],
  // East bank streets turn along the narrow tongue at the confluence.
  [
    [1800, -1120],
    [2240, -520],
    [2100, -80],
    [2310, 620],
    [2010, 1110],
    [1340, 1350],
    [820, 1830],
  ],
  [
    [3050, -1430],
    [3270, -890],
    [3060, -510],
    [2980, 320],
    [3150, 700],
    [2910, 1060],
    [2150, 1510],
    [1470, 1780],
  ],
  [
    [5390, -2180],
    [5850, -1190],
    [6490, -760],
    [7460, -993],
    [7870, -1860],
    [8490, -2480],
    [8710, -3050],
  ],
  [
    [5710, -2730],
    [6470, -2440],
    [7200, -2700],
    [8020, -2370],
    [8650, -1640],
    [8450, -820],
    [8720, 260],
    [9450, 1020],
    [9610, 2120],
    [9380, 3590],
  ],
  [
    [6730, -4500],
    [7020, -3490],
    [6810, -2910],
    [6650, -1580],
    [6840, -470],
    [7580, 90],
    [7990, 750],
    [8200, 1760],
    [9050, 2200],
  ],
  [
    [5130, -1820],
    [5360, -960],
    [5750, -335],
    [6550, -140],
    [7110, 340],
    [7840, 470],
  ],
  [
    [2860, -930],
    [3490, -520],
    [3710, 240],
    [3530, 990],
    [3100, 1330],
    [2650, 1620],
    [1950, 1890],
    [1520, 1840],
    [1220, 1680],
  ],
  [
    [8060, -2440],
    [8900, -2200],
    [9470, -1290],
    [9420, -570],
    [9850, 480],
    [9700, 1270],
  ],
  // South of the main river, old ferry landings feed the workshop district.
  [
    [-6810, 5680],
    [-5840, 5330],
    [-5130, 4710],
    [-4230, 3960],
    [-3360, 3750],
    [-2130, 3920],
    [-1150, 3580],
    [90, 3550],
    [1350, 3440],
    [2240, 2880],
    [3090, 3020],
    [3910, 2400],
    [5100, 2120],
    [5670, 2610],
    [5960, 3380],
    [6780, 3800],
    [7170, 4240],
  ],
  [
    [-5910, 7570],
    [-5220, 7150],
    [-4190, 6280],
    [-3430, 6320],
    [-2380, 5980],
    [-1620, 6210],
    [-510, 5630],
    [820, 5570],
    [1780, 5080],
    [2720, 4840],
    [3590, 5230],
    [4590, 5750],
    [5650, 5620],
    [6560, 5410],
    [7280, 4870],
  ],
  [
    [-4800, 4710],
    [-4040, 4340],
    [-3260, 4360],
    [-2600, 4230],
    [-2100, 3880],
    [-1300, 3640],
    [-580, 3270],
    [510, 3500],
    [1620, 3550],
    [2450, 3390],
    [3100, 3550],
    [3650, 3050],
    [4630, 2920],
    [5540, 2440],
    [6330, 2380],
    [6950, 3290],
    [7450, 3580],
  ],
  [
    [-4430, 5760],
    [-4980, 5290],
    [-4790, 4560],
    [-4060, 4070],
    [-3370, 3260],
    [-2460, 3160],
  ],
  [
    [-1620, 3650],
    [-2340, 4130],
    [-2740, 4820],
    [-2460, 5290],
    [-2180, 5880],
  ],
  [
    [-310, 3680],
    [550, 4050],
    [1080, 4630],
    [1550, 5050],
    [2340, 5800],
  ],
  [
    [3970, 2180],
    [4140, 2970],
    [4750, 3500],
    [5010, 4380],
    [4770, 5250],
  ],
  [
    [6500, 4700],
    [6830, 5370],
    [6500, 6120],
    [6990, 6990],
    [7420, 7430],
  ],
  // Beyond the rift the line enters the mountain. The neighborhoods
  // descend into the sheltered valley on the approach to the foundry.
  [
    [11100, -1580],
    [11900, -820],
    [12400, 380],
    [12590, 1620],
    [13280, 2690],
    [13200, 3700],
  ],
  [
    [14000, 4010],
    [14200, 5230],
    [13810, 6500],
    [13450, 7280],
    [13720, 8060],
    [13400, 9090],
    [13030, 9790],
  ],
];

function dry(x, z, r, ground) {
  if (
    ground.shore < r + 18 ||
    ground.height > 480 ||
    hypot(x, z) < 1725 + r ||
    Math.max(abs(x), abs(z)) > 14450 - r
  )
    return false;
  if (x < 7450) return true;
  const [a, b] = fracture(z);
  return a === b || x < a - 65 - r || x > b + 65 + r;
}

// District centers pull taller buildings toward busy terraces. A freight
// frontage elsewhere can have workshops and housing on the same bend.
const centers = [
  [-5810, 820, 900],
  [-6660, 2310, 1160],
  [-3790, -180, 930],
  [-2390, -1070, 710],
  [2450, 130, 1280],
  [6390, -3650, 1230],
  [7230, -1480, 1300],
  [8950, 840, 930],
  [-4730, 4460, 890],
  [-1750, 3640, 900],
  [3310, 3150, 1130],
  [5740, 4580, 1020],
  [220, 4230, 820],
  [6520, 5900, 920],
  [12560, 6820, 940],
];
function attraction(x, z) {
  let nearest = Infinity;
  for (const [u, v, r] of centers) nearest = Math.min(nearest, ((x - u) ** 2 + (z - v) ** 2) / (r * r));
  return exp(-nearest);
}

export function extendDistricts({ nodes, edges }, growth, metro, freight, highway, seed) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { buildings, lanes } = growth;
  const obstacles = proximityIndex(),
    streets = proximityIndex(),
    lots = proximityIndex();
  const newStreets = [],
    fronts = [];
  for (const b of buildings) lots.add(b.x, b.z, hypot(b.w, b.d) / 2);
  for (const e of edges) {
    const a = nodes[e.a],
      b = nodes[e.b];
    streets.add(a.x, a.z, e.width / 2 + 3);
    streets.add(b.x, b.z, e.width / 2 + 3);
    if (
      !e.bridge &&
      (e.title === "South crossing" || e.title === "East crossing" || e.title === "Old trade road")
    )
      fronts.push({ a, b, width: e.width });
  }
  for (const l of lanes) streets.add(l.a.x, l.a.z, l.width / 2 + 3);
  for (const p of metro.points) obstacles.add(p.x, p.z, 22);
  for (const s of metro.stations)
    for (let i = -85; i <= 85; i += 10) obstacles.add(s.x + i * s.dx, s.z + i * s.dz, 42);
  for (const p of highway.spans) obstacles.add(p.x, p.z, 16);
  for (const p of freight.points) obstacles.add(p.x, p.z, 48);
  function yard(x, z, r) {
    for (const s of freight.stations) {
      const u = x - s.x,
        v = z - s.z;
      if (abs(u * s.dx + v * s.dz) < 710 + r && abs(v * s.dx - u * s.dz) < 910 + r) return true;
    }
    return false;
  }
  function site(x, z, r) {
    if (obstacles.blocked(x, z, r) || lots.blocked(x, z, r) || yard(x, z, r)) return null;
    const land = surface(x, z);
    return dry(x, z, r, land) ? land : null;
  }
  function street(a, b, width, industrial) {
    const e = { a, b, width, industrial, extension: true };
    streets.add(a.x, a.z, width / 2 + 3);
    streets.add(b.x, b.z, width / 2 + 3);
    newStreets.push(e);
    lanes.push(e);
  }
  function spine(coords, industrial) {
    let prev,
      run = [];
    function flush() {
      if (run.length >= 5) for (let i = 1; i < run.length; i++) street(run[i - 1], run[i], 16, industrial);
      run = [];
    }
    for (const { x, z } of smooth(coords.map(([x, z]) => ({ x, z })))) {
      const land = site(x, z, 11);
      if (!land) {
        flush();
        prev = null;
        continue;
      }
      const p = { x, z, y: land.height + 2.5 };
      if (prev && abs(p.y - prev.y) > distance(p, prev) * 0.19) flush();
      run.push(p);
      prev = p;
    }
    flush();
  }
  // A single suspension crossing joins the ferry landings. Its profile
  // touches both shore roads, with a shallow crown for clearance.
  const bank = (x, z) => ({ x, z, y: surface(x, z).height + 2.5 });
  const from = bank(1950, 1890),
    to = bank(3100, 3550);
  growth.crossing = { from, to };
  for (let i = 0; i <= 144; i++) {
    const t = i / 144,
      x = from.x + t * (to.x - from.x),
      z = from.z + t * (to.z - from.z);
    streets.add(x, z, 16);
  }
  for (const coords of feeders) spine(coords, false);
  // Service roads bend independently of the track. They thin out over
  // bluffs and restart on the next usable shelf beyond each yard.
  for (const sign of [-1, 1]) {
    const path = [];
    for (let m = 0; m < freight.length; m += 165) {
      const p = freight.frame(m);
      const offset = sign * (178 + 53 * sin(m / 353 + sign) + 29 * cos(m / 211));
      path.push([p.x - p.dz * offset, p.z + p.dx * offset]);
    }
    spine(path, true);
  }

  // Grow side streets in two generations. Limit steering between steps
  // and prefer the gentler contour when the natural continuation climbs.
  function branch(edge, side, reach, width) {
    let p = edge.a;
    let heading = atan2(edge.b.z - p.z, edge.b.x - p.x) + side * (0.85 + random() * 1.2);
    const drift = (random() - 0.5) * 0.24,
      phase = random() * 6.28;
    for (let walked = 0; walked < reach;) {
      const stride = 57 + random() * 30;
      const aim = heading + drift + sin(phase + walked / 128) * 0.15;
      let best,
        score = Infinity;
      for (const off of [0, 0.31, -0.31, 0.57, -0.57]) {
        const angle = aim + off,
          x = p.x + stride * cos(angle),
          z = p.z + stride * sin(angle);
        if (streets.blocked(x, z, 32)) continue;
        const land = site(x, z, 13);
        if (!land) continue;
        const grade = abs(land.height + 2.5 - p.y) / stride;
        const cost = grade * 3.5 + abs(off) * 0.46;
        if (grade > 0.175 || cost >= score) continue;
        score = cost;
        best = { x, z, y: land.height + 2.5, angle };
        if (cost < 0.12) break;
      }
      if (!best) break;
      const count = Math.ceil(stride / 22),
        path = [p];
      for (let j = 1; j < count; j++) {
        const x = p.x + ((best.x - p.x) * j) / count,
          z = p.z + ((best.z - p.z) * j) / count;
        const land = site(x, z, width / 2 + 3);
        if (!land || (j > 1 && streets.blocked(x, z, 8))) return;
        path.push({ x, z, y: land.height + 2.5 });
      }
      path.push(best);
      for (let i = 1; i < path.length; i++) {
        if (abs(path[i].y - path[i - 1].y) > distance(path[i], path[i - 1]) * 0.24) return;
        street(path[i - 1], path[i], width, edge.industrial);
      }
      p = best;
      heading = best.angle;
      walked += stride;
    }
  }
  const roots = [...fronts, ...newStreets];
  const first = newStreets.length;
  for (const e of roots) {
    if (random() > 0.19 || !site(e.a.x, e.a.z, 6)) continue;
    const side = random() > 0.5 ? 1 : -1;
    branch(e, side, 400 + random() * 1050, 11);
    if (random() < 0.36) branch(e, -side, 300 + random() * 1020, 11);
  }
  const second = newStreets.length;
  for (let i = first; i < second; i++) {
    if (random() < 0.155) branch(newStreets[i], random() < 0.5 ? 1 : -1, 150 + random() * 480, 7);
  }

  // Short return routes around interior gaps. The rail approach leaves
  // a floodplain in the west and the steep eastern lip stays unbuilt.
  const infillStart = newStreets.length;
  for (const points of [
    [
      [-5440, 400],
      [-5040, -470],
      [-4670, -960],
      [-4080, -1350],
      [-3730, -1400],
    ],
    [
      [-2050, -540],
      [-2290, -10],
      [-2070, 410],
      [-1620, 970],
    ],
    [
      [-5250, 2150],
      [-4760, 2550],
      [-4750, 3140],
      [-5190, 3730],
    ],
    [
      [7210, -4060],
      [7740, -3650],
      [8010, -3190],
      [7580, -2920],
      [7090, -2910],
    ],
    [
      [9050, -2570],
      [9570, -1780],
      [9590, -1090],
      [10030, -390],
    ],
    [
      [7490, 1160],
      [7800, 1900],
      [7720, 2580],
      [8210, 3120],
      [8700, 3690],
    ],
    [
      [-4170, 6440],
      [-3450, 6700],
      [-2590, 6700],
      [-1920, 6340],
      [-760, 6360],
      [-120, 6590],
      [570, 6240],
      [1130, 5450],
    ],
    [
      [2150, 5850],
      [2900, 6330],
      [3940, 6270],
      [4890, 6530],
      [5680, 6370],
      [6580, 6020],
    ],
  ])
    spine(points, false);
  const infillEnd = newStreets.length;
  for (let i = infillStart; i < infillEnd; i++) {
    if (random() < 0.16) branch(newStreets[i], random() < 0.5 ? 1 : -1, 140 + random() * 450, 7);
  }

  // An elevated street must have a continuous run and actual frontage.
  // Keep ordinary lanes below it. Forks inherit the same 21 m deck level.
  let run = [];
  function terrace() {
    if (run.length >= 8) for (const e of run) e.upper = true;
    run = [];
  }
  for (const e of newStreets) {
    if (run.length && run.at(-1).b !== e.a) terrace();
    if (attraction(e.a.x, e.a.z) > 0.06 && !e.industrial) run.push(e);
    else terrace();
  }
  terrace();

  // Subdivide a frontage using the direction of the local street. Taller
  // blocks favor hubs, smaller infill plots take the gaps left in pass two.
  function frontage(e, side, small) {
    const { a, b, width } = e;
    const angle = atan2(b.z - a.z, b.x - a.x);
    const heavy = e.industrial && random() < 0.52;
    const scale = small ? 0.62 : heavy ? 1.32 : 1;
    const w = (21 + random() * 29) * scale,
      d = (17 + random() * 23) * scale;
    const r = hypot(w, d) / 2;
    const offset = (r + width / 2 + 5 + random() * (small ? 18 : 10)) * side;
    const x = (a.x + b.x) / 2 - sin(angle) * offset,
      z = (a.z + b.z) / 2 + cos(angle) * offset;
    if (streets.blocked(x, z, r)) return;
    const land = site(x, z, r + 1);
    if (!land) return;
    const dir = angle + 0.13 * (random() - 0.5),
      c = cos(dir),
      s = sin(dir);
    let low = land.height,
      high = low;
    for (const i of [-w / 2, w / 2])
      for (const j of [-d / 2, d / 2]) {
        const u = x + i * c - j * s,
          v = z + i * s + j * c;
        const g = surface(u, v);
        if (!dry(u, v, 0, g)) return;
        low = Math.min(low, g.height);
        high = Math.max(high, g.height);
      }
    if (high - low > Math.min(19, r * 0.72)) return;
    const pull = attraction(x, z),
      cluster = (2 + sin(x / 235 + z / 113) + cos(x / 153 - z / 238)) / 4;
    const style = random();
    const floors = (2 + cluster * 6 + pull * (small ? 7 : 18)) * (0.64 + random() * 0.72);
    const h = heavy
      ? 12 + 4 * Math.floor(random() * 5)
      : Math.max(e.upper ? 28 : 8, 4 * Math.round(floors + (!small && style > 0.81 ? 23 * pull : 0)));
    const building = {
      x,
      z,
      w,
      d,
      angle: dir,
      foot: low - 5,
      y: high + 1,
      h,
      style,
      cluster,
      kind: heavy ? "works" : e.upper ? "terrace" : "slope",
      extension: true,
    };
    if (!highway.clear(building)) return;
    if (e.upper && Math.abs((a.y + b.y) / 2 - building.y) < 10) {
      // The mezzanine entrance faces the exact segment that owns the lot.
      building.landing = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (a.y + b.y) / 2 + 21 };
      building.h = Math.max(h, 4 * Math.ceil((building.landing.y + 4 - building.y) / 4));
    }
    buildings.push(building);
    lots.add(x, z, r);
  }
  const all = [...fronts, ...newStreets];
  for (const small of [false, true])
    for (const e of all) for (const side of [-1, 1]) if (random() > 0.14) frontage(e, side, small);
}
