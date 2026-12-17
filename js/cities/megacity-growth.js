// Branch secondary streets from the surveyed routes. No world-space grid
// controls lot locations. Buckets are only a proximity index.
import { surface } from "./megacity-terrain.js";

const { sin, cos, hypot, PI } = Math;
export function proximityIndex() {
  const cells = new Map();
  const key = (x, z) => Math.floor(x / 100) + Math.floor(z / 100) * 1000;
  function add(x, z, r) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push({ x, z, r });
  }
  function blocked(x, z, r) {
    const k = key(x, z);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = cells.get(k + i + j * 1000);
        if (cell?.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.r) ** 2)) return true;
      }
    return false;
  }
  return { add, blocked };
}

export function growNeighborhoods({ nodes, edges, parcels }, line, seed = 4029) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const roads = proximityIndex(),
    reserved = proximityIndex(),
    rail = proximityIndex(),
    lanes = [],
    buildings = [],
    piers = [];
  const sources = [];
  for (const e of edges) {
    const a = nodes[e.a],
      b = nodes[e.b];
    roads.add(a.x, a.z, e.width / 2 + 3);
    roads.add(b.x, b.z, e.width / 2 + 3);
    if (
      e.title === "Old trade road" ||
      e.title === "Outer stalls" ||
      e.district === "west" ||
      e.district === "north"
    )
      sources.push({ a, b, width: e.width, main: e.title === "Old trade road" });
  }
  for (const p of line.points) rail.add(p.x, p.z, 19);
  for (const s of line.stations)
    for (let i = -72; i <= 72; i += 12) reserved.add(s.x + s.dx * i, s.z + s.dz * i, 40);

  function placePier(m, side = 0, station = false) {
    const f = line.frame(m),
      x = f.x - side * f.dz,
      z = f.z + side * f.dx;
    if (roads.blocked(x, z, 5)) return false;
    const { height, shore } = surface(x, z);
    if (shore < 4) return false;
    piers.push({ ...f, x, z, m, foot: height - 5, station, side });
    reserved.add(x, z, 7);
    return true;
  }
  function link(a, b, width) {
    const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 14);
    let prev = a;
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t;
      const p = { x, z, y: j === n ? b.y : surface(x, z).height + 2 };
      roads.add(x, z, width / 2 + 3);
      lanes.push({ a: prev, b: p, width });
      prev = p;
    }
  }
  // At the new stops, bring a feeder street to the station from the nearest
  // existing road. Continue along both flanks to give the station a frontage.
  for (const s of line.stations.slice(1, 4)) {
    let closest;
    const d = (p) => hypot(p.x - s.x, p.z - s.z);
    for (const p of nodes) if (!p.water && (!closest || d(p) < d(closest))) closest = p;
    const side = Math.sign((closest.z - s.z) * s.dx - (closest.x - s.x) * s.dz) || 1;
    const x = s.x - side * s.dz * 31,
      z = s.z + side * s.dx * 31;
    const center = { x, z, y: surface(x, z).height + 2 };
    link(closest, center, 12);
    for (const dir of [-1, 1]) {
      const end = { x: x + s.dx * dir * 120, z: z + s.dz * dir * 120 };
      link(center, { ...end, y: surface(end.x, end.z).height + 2 }, 12);
    }
  }
  // Old quay roads fan out along the two banks and split at the ravine.
  // Anchor both ends to existing streets where the shoreline permits.
  function quay(points) {
    const nearest = ([x, z]) =>
      nodes.reduce((best, p) => (Math.hypot(x - p.x, z - p.z) < Math.hypot(x - best.x, z - best.z) ? p : best));
    let prev = nearest(points[0]);
    for (const [x, z] of points.slice(1)) {
      const next = { x, z, y: surface(x, z).height + 2 };
      link(prev, next, 10);
      prev = next;
    }
  }
  quay([
    [-3730, 1150],
    [-3570, 1315],
    [-3340, 1380],
    [-3110, 1450],
    [-2900, 1430],
    [-2670, 1300],
    [-2420, 1250],
    [-2110, 1020],
    [-1840, 710],
    [-1570, 620],
  ]);
  quay([
    [-1600, -280],
    [-1730, -420],
    [-1830, -640],
    [-1740, -910],
    [-1600, -1090],
    [-1370, -1310],
    [-1230, -1580],
    [-960, -1760],
    [-680, -1840],
    [-460, -1800],
    [-200, -1880],
  ]);
  quay([
    [1430, -850],
    [1660, -1110],
    [1950, -1370],
    [2040, -1640],
    [1860, -1850],
    [1580, -1910],
    [1330, -2080],
    [1080, -2160],
    [780, -2120],
    [610, -2010],
    [410, -1900],
    [330, -1695],
  ]);
  quay([
    [2900, -1390],
    [3050, -1650],
    [3290, -1760],
    [3400, -1920],
    [3490, -2010],
  ]);
  quay([
    [5400, -2150],
    [5230, -2050],
    [5060, -1940],
    [4770, -1900],
    [4710, -1750],
  ]);
  // Streets climb in irregular arcs. The steeper option loses to a route
  // along the contour. Later forks take their heading from their own parent.
  function branch(source, side, reach) {
    const { a, b } = source;
    let prev = a,
      angle = Math.atan2(b.z - a.z, b.x - a.x) + side * (0.72 + random() * 1.1);
    const width = reach > 480 ? 11 : 7;
    const phase = random() * 6,
      turn = (random() - 0.5) * 0.23;
    let traveled = 0;
    while (traveled < reach) {
      const step = 46 + random() * 33;
      const desired = angle + turn + 0.18 * sin(traveled / 105 + phase);
      let best,
        cost = Infinity;
      for (const off of [0, 0.31, -0.31, 0.59, -0.59]) {
        const az = desired + off,
          x = prev.x + cos(az) * step,
          z = prev.z + sin(az) * step;
        if (hypot(x, z) < 1710 || roads.blocked(x, z, 24) || reserved.blocked(x, z, 6)) continue;
        const { height, shore } = surface(x, z);
        const grade = Math.abs(height + 2 - prev.y) / step;
        if (shore < 30 || grade > 0.26 || surface((x + prev.x) / 2, (z + prev.z) / 2).shore < 14) continue;
        const score = grade * 3 + Math.abs(off) * 0.48;
        if (score < cost) {
          cost = score;
          best = { x, z, y: height + 2, az };
        }
      }
      if (!best) break;
      link(prev, best, width);
      traveled += step;
      angle = best.az;
      prev = best;
    }
  }
  for (const e of [...sources, ...lanes]) {
    if (e.main ? random() > 0.2 : random() > 0.047) continue;
    if (surface(e.a.x, e.a.z).shore < 25) continue;
    const side = random() < 0.5 ? -1 : 1;
    branch(e, side, 230 + random() * 940);
    if (e.main && random() < 0.44) branch(e, -side, 300 + random() * 670);
  }
  const first = lanes.length;
  for (let i = 0; i < first; i++)
    if (random() < 0.1) branch(lanes[i], random() < 0.5 ? -1 : 1, 145 + random() * 490);

  // Short dock roads occupy the dry shelves between the high crossing
  // and the older avenue. Leave the channel itself clear.
  quay([
    [3640, -1590],
    [3700, -1510],
    [3930, -1420],
    [4040, -1250],
    [3990, -960],
    [4030, -710],
  ]);
  quay([
    [3250, -1470],
    [3260, -1280],
    [3470, -1080],
    [3620, -930],
    [3790, -970],
    [3990, -960],
  ]);
  quay([
    [5410, -2150],
    [5260, -2360],
    [4980, -2440],
    [4740, -2320],
    [4700, -2100],
    [4800, -1950],
  ]);
  quay([
    [5660, -2680],
    [5330, -2840],
    [5040, -2900],
    [4680, -3020],
    [4290, -2940],
    [4040, -2870],
  ]);
  for (let m = 14; m < line.length; m += 54) {
    if (line.stations.some((s) => Math.abs(m - s.m) < 76) || Math.abs(m - 13543) < 405) continue;
    for (const shift of [0, 9, -9, 18, -18]) if (placePier(m + shift)) break;
  }
  for (const s of line.stations)
    for (const side of [-14, 14]) for (let i = -60; i <= 60; i += 20) placePier(s.m + i, side, true);

  function house(x, z, w, d, angle, kind) {
    const r = hypot(w, d) / 2;
    if (
      hypot(x, z) < 1715 + r ||
      rail.blocked(x, z, r) ||
      reserved.blocked(x, z, r + 1) ||
      roads.blocked(x, z, r)
    )
      return;
    const { height, shore } = surface(x, z);
    if (shore < r + 7) return;
    const c = cos(angle),
      s = sin(angle);
    let low = height,
      high = height;
    for (const u of [-w / 2, w / 2])
      for (const v of [-d / 2, d / 2]) {
        const h = surface(x + c * u - s * v, z + s * u + c * v).height;
        low = Math.min(low, h);
        high = Math.max(high, h);
      }
    if (high - low > Math.min(18, r * 0.65)) return;
    const station = Math.min(...line.stations.map((p) => hypot(x - p.x, z - p.z)));
    const cluster = (sin(x / 196 + z / 374) + cos(z / 208 - x / 447) + 2) / 4;
    const pull = Math.exp(-station / 500);
    const large = w > 21 && d > 17;
    const h =
      4 *
      Math.max(
        2,
        Math.round(
          (0.64 + random() * 0.7) *
            (2 + cluster * 6 + (large ? 26 : 11) * pull + (large && random() < 0.16 ? 16 * cluster : 0)),
        ),
      );
    reserved.add(x, z, r);
    buildings.push({ x, z, w, d, angle, foot: low - 5, y: high + 1, h, kind, style: random(), cluster });
  }
  // Retain actual frontage plots in the two established neighborhoods.
  for (const p of parcels) {
    if (p.district === "valley") continue;
    const e = edges[p.edge],
      a = nodes[e.a],
      b = nodes[e.b];
    house(p.x, p.z, p.w, p.d, Math.atan2(b.z - a.z, b.x - a.x), p.district);
  }
  const frontages = [...sources, ...lanes];
  for (let pass = 0; pass < 2; pass++)
    for (const { a, b, width, main } of frontages) {
      const az = Math.atan2(b.z - a.z, b.x - a.x);
      for (const side of [-1, 1]) {
        if (random() < 0.14) continue;
        const size = pass ? 0.59 : main ? 1.4 : 1;
        const w = (16 + random() * 28) * size,
          d = (15 + random() * 18) * size;
        const offset = (width / 2 + hypot(w, d) / 2 + 5 + random() * 10) * side;
        const x = (a.x + b.x) / 2 - sin(az) * offset,
          z = (a.z + b.z) / 2 + cos(az) * offset;
        house(x, z, w, d, az + 0.18 * (random() - 0.5), main ? "avenue" : "slope");
      }
    }
  return { lanes, buildings, piers };
}
