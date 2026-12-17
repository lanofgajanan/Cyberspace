// Phase 2. Surveyed in the same X/Z meters as the pilot and the terrain.
// The centerlines belong to the city. Three.js only consumes the result.
import { channel, surface, sites, crossings, fracture } from "./megacity-terrain.js";

const { hypot, cos, sin, PI } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const widths = { avenue: 24, street: 13, lane: 8, stairs: 5 };
export const grades = { avenue: 0.095, street: 0.13, lane: 0.16, stairs: 0.72 };
const lerp = (a, b, t) => a + t * (b - a);
const between = (a, b, t) => ({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Hermite tangents are bounded by the shorter neighboring block. Unequal
// approach lengths cannot push a short turn back across itself.
export function smooth(points) {
  const path = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b, c, d] = [points[i - 2] ?? points[i - 1], points[i - 1], points[i], points[i + 1] ?? points[i]];
    const length = distance(b, c),
      n = Math.ceil(length / 14);
    const tangent = (p, q, r) => Math.min(length, distance(p, q), distance(q, r)) / (distance(p, r) || 1);
    const u = i === 1 ? 1 : tangent(a, b, c),
      v = i === points.length - 1 ? 1 : tangent(b, c, d);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        m = t * (1 - t);
      const at = (k) =>
        lerp(b[k], c[k], t * t * (3 - 2 * t)) + m * ((1 - t) * u * (c[k] - a[k]) - t * v * (d[k] - b[k]));
      path.push({ x: at("x"), z: at("z") });
    }
  }
  path.push(points.at(-1));
  return path;
}

function routes() {
  const paths = [];
  function district(name, origin) {
    return (kind, controls, title = "") => {
      const points = controls.map(([x, z]) => ({ x: x + origin[0], z: z + origin[1] }));
      paths.push({ kind, district: name, title, path: smooth(points) });
    };
  }
  const city = district("link", [0, 0]);
  const west = district("west", sites.steps),
    north = district("north", sites.station);
  const valley = district("valley", [0, 0]);

  // Three continuous approaches. The north road crosses the tributary
  // before climbing into the saddle below the station.
  city(
    "avenue",
    [
      [-8050, 2790],
      [-7440, 2690],
      [-6725, 2830],
      [-6280, 2660],
      [-5730, 2060],
      [-5140, 1570],
      [-4420, 1280],
      [-3750, 1150],
      [-2940, 870],
      [-2350, 870],
      [-1570, 620],
      [-970, 375],
      [-685, 55],
      [-595, -670],
      [-273, -868],
      [340, -889],
      [799, -731],
      [1310, -851],
      [1780, -1110],
      [2330, -1240],
      [2900, -1390],
      [3640, -1590],
      [4720, -1790],
      [5410, -2150],
      [5660, -2680],
      [5910, -3390],
      [6300, -3890],
      [6610, -4510],
      [6690, -4920],
    ],
    "Old trade road",
  );
  city(
    "avenue",
    [
      [-6550, 2750],
      [-6260, 3020],
      [-6150, 3490],
      [-6140, 3890],
      [-6260, 4330],
      [-6410, 4870],
      [-6600, 5450],
      [-6860, 5960],
      [-7450, 6480],
      [-8200, 6940],
      sites.extraction,
    ],
    "South crossing",
  );
  const z = crossings[0],
    [a, b] = fracture(z);
  city(
    "avenue",
    [
      [6690, -4920],
      [7030, -4900],
      [7410, -4630],
      [7860, -4190],
      [8310, -3470],
      [8660, -3100],
      [9080, -2680],
      [a - 300, z],
      [a, z],
      [b, z],
      [b + 170, z],
      [b + 335, z + 412],
      [b + 710, z + 878],
      [b + 1120, z + 1020],
    ],
    "East crossing",
  );

  // The old river streets follow the two banks. Offsets vary with the width
  // of each valley shoulder. Only the cross-slope cuts use steps.
  for (const side of [-1, 1]) {
    const bank = (offset, z) => [channel(z) + side * offset, z];
    const rows = [66, 142, 243, 357, 539, 766];
    for (const [i, r] of rows.entries()) {
      const points = [];
      for (let j = 0; j <= 22; j++) {
        const t = j / 22;
        const z = lerp(-1650 + 56 * i, 1640 - 45 * i, t);
        const offset = r + (6 + i * 7) * sin(j * 0.92 + side * i) + (i > 1 ? 21 * cos(j * 0.58 + side) : 0);
        points.push(bank(offset, z));
      }
      valley(i === 0 || i === 4 ? "street" : "lane", points);
    }
    for (const [n, base] of (side < 0
      ? [-1420, -1110, -610, -258, 145, 565, 870, 1270, 1480]
      : [-1485, -1220, -534, -204, 112, 402, 711, 1030, 1420]
    ).entries()) {
      const offset = (n % 2 ? -1 : 1) * side;
      const end = n % 3 === 0 ? 615 : n % 3 === 1 ? 920 : 431;
      valley("stairs", [
        bank(53, base),
        bank(160, base + offset * 18),
        bank(293, base + offset * 88),
        bank(400, base + offset * 62),
        bank(end, base + offset * 102),
      ]);
    }
    // A long descent lets vehicles reach the quays without the stair cuts.
    // Solve for the shoulder offset at each desired elevation, following the
    // slope instead of drawing a straight ramp across it.
    const descent = [];
    for (let i = 0; i <= 32; i++) {
      const z = side * lerp(465, -1170, i / 32);
      const height = lerp(140, 0, i / 32);
      let lo = 50,
        hi = 620;
      for (let j = 0; j < 12; j++) {
        const mid = (lo + hi) / 2;
        if (surface(...bank(mid, z)).height < height) lo = mid;
        else hi = mid;
      }
      descent.push(bank((lo + hi) / 2, z));
    }
    descent.unshift(bank(636, side * 550));
    valley("street", descent, "Quay descent");
    // Separated halves of the market follow the future disk rim. The
    // middle streets go under the disk, leaving the lawn to the upper level.
    for (const [j, r] of [1515, 1640].entries()) {
      const points = [];
      for (let i = 0; i <= 28; i++) {
        const angle = lerp(-1.33, 1.34, i / 28);
        const rad = r + sin(i * 0.96 + side) * 18 + cos(i * 0.39) * 14;
        points.push([side * rad * cos(angle), rad * sin(angle)]);
      }
      valley(j ? "lane" : "street", points, j ? "Outer stalls" : "Market rim");
    }
    for (const [i, angle] of [-1.18, -0.95, -0.68, -0.33, 0.02, 0.31, 0.56, 0.81, 1.1, 1.26].entries()) {
      const at = (r, a) => [side * r * cos(a), r * sin(a)];
      const controls = [
        at(791, angle + 0.09),
        at(915, angle),
        at(1140, angle - 0.072 * side),
        at(1530, angle),
        at(1710, angle + 0.02),
      ];
      valley(i % 3 === 0 ? "street" : "lane", Math.abs(angle) > 1.05 ? controls.slice(2) : controls);
    }
    valley(
      "lane",
      Array.from({ length: 20 }, (_, i) => {
        const t = lerp(-1.25, 1.29, i / 19),
          r = 1180 + 42 * sin(i * 1.45);
        return [side * r * cos(t), r * sin(t)];
      }),
    );
  }
  for (const z of [-1320, -315, 488, 1285]) {
    const x = channel(z);
    valley(
      "street",
      [
        [x - 183, z - 27],
        [x - 65, z],
        [x + 77, z],
        [x + 203, z + 41],
      ],
      "Quay bridge",
    );
  }
  valley(
    "stairs",
    [
      [-924, 1290],
      [-655, 1205],
      [-444, 1070],
      [-338, 992],
      [-193, 913],
      [-82, 785],
      [87, 722],
    ],
    "Old stairs",
  );

  // West Steps. The hillside determines the local lanes. A longer carriage
  // road doubles back between the stair cuts.
  west("street", [
    [-1250, 315],
    [-1010, -110],
    [-963, -458],
    [-678, -710],
    [-280, -792],
    [55, -679],
    [90, -505],
    [-269, -472],
    [-502, -263],
    [-379, 73],
    [-155, 436],
    [70, 825],
    [17, 1230],
    [-336, 1570],
  ]);
  west("street", [
    [-1322, 730],
    [-861, 442],
    [-486, 210],
    [12, 272],
    [329, 519],
    [443, 849],
    [652, 1160],
    [1023, 1176],
  ]);
  west("street", [
    [-932, 1330],
    [-550, 1082],
    [-128, 1035],
    [195, 918],
    [387, 563],
    [743, 393],
    [1022, 135],
    [1208, -505],
  ]);
  west("lane", [
    [-1064, -1024],
    [-659, -1107],
    [-235, -994],
    [83, -983],
    [270, -674],
    [372, -296],
    [723, -197],
    [1056, 84],
  ]);
  for (const cut of [
    [
      [-770, -1320],
      [-609, -863],
      [-706, -432],
      [-624, -121],
      [-742, 259],
      [-714, 612],
      [-866, 1049],
      [-708, 1412],
    ],
    [
      [-163, -1260],
      [-315, -841],
      [-253, -472],
      [-53, -105],
      [105, 313],
      [69, 606],
      [-100, 1004],
      [-79, 1428],
    ],
    [
      [572, -988],
      [325, -569],
      [277, -231],
      [64, -27],
      [-323, 35],
      [-564, 251],
      [-1040, 662],
    ],
    [
      [-985, 840],
      [-516, 683],
      [-230, 710],
      [132, 569],
      [513, 676],
      [883, 812],
      [1052, 1034],
    ],
    [
      [-1190, -404],
      [-816, -327],
      [-481, -167],
      [30, -423],
      [361, -470],
      [828, -671],
    ],
  ])
    west("stairs", cut);
  for (const path of contourLanes()) paths.push({ kind: "lane", district: "west", path, title: "Hill lane" });

  // A reserved station throat flares into a fan of streets on the lower
  // side of the ridge. Leave the north side of the concourse open.
  const fan = (angle, r) => [r * sin(angle) * 1.18 + 0.19 * r, r * cos(angle) + 84];
  for (const [i, r] of [173, 326, 493, 702, 946, 1220].entries()) {
    const arc = [];
    for (let j = 0; j <= 19; j++) {
      const angle = lerp(-1.54 + i * 0.1, 1.54 - i * 0.066, j / 19);
      arc.push(fan(angle, r + (10 + 4 * i) * sin(6 * angle + i)));
    }
    north(i === 0 || i === 3 ? "street" : "lane", arc);
  }
  for (const [i, t] of [-1.27, -0.957, -0.711, -0.39, 0.006, 0.31, 0.575, 0.827, 1.061, 1.34].entries()) {
    const rs = [i % 3 === 1 ? 290 : 125, 410, 630, 880, 1080, 1350];
    north(
      i === 2 || i === 8 ? "stairs" : "street",
      rs.map((r, j) => fan(t + 0.075 * sin(j * 1.4 + t), r)),
    );
  }
  north("street", [
    [100, 870],
    [350, 930],
    [705, 1180],
    [1070, 1260],
    [1320, 1045],
    [1220, 770],
    [962, 613],
    [1010, 350],
    [1050, 75],
  ]);
  north("lane", [
    [-1180, 282],
    [-1040, 548],
    [-797, 681],
    [-570, 1075],
    [-290, 1250],
    [-5, 1314],
    [332, 1213],
    [610, 998],
  ]);
  north(
    "street",
    [
      [-1220, 428],
      [-765, 216],
      [-420, 120],
      [-220, 62],
      [110, 107],
      [463, 106],
      [817, 23],
      [1175, -248],
    ],
    "Station forecourt",
  );
  north("lane", [
    [-720, 720],
    [-772, 320],
    [-581, -62],
    [-343, -118],
    [-19, -103],
    [240, -80],
    [532, 163],
    [901, 658],
  ]);
  return paths;
}

// March a triangulated height field at 22 m elevation intervals. Stitch
// triangle cuts into runs and drop tiny loops and steep, tightly packed cuts.
function contourLanes() {
  const [x, z] = sites.steps;
  const size = 46;
  const rows = Array.from({ length: size + 1 }, (_, j) =>
    Array.from({ length: size + 1 }, (_, i) => {
      const p = { x: x - 1260 + i * 54, z: z - 1100 + j * 54 };
      p.h = surface(p.x, p.z).height;
      return p;
    }),
  );
  const result = [];
  for (let level = 80; level < 304; level += 22) {
    const links = new Map();
    function cut(a, b, c) {
      const ends = [];
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (u.h < level === v.h < level) continue;
        const p = between(u, v, (level - u.h) / (v.h - u.h));
        const key = [p.x.toFixed(4), p.z.toFixed(4)].join();
        if (!links.has(key)) links.set(key, { ...p, neighbors: [] });
        ends.push(links.get(key));
      }
      if (ends.length) {
        ends[0].neighbors.push(ends[1]);
        ends[1].neighbors.push(ends[0]);
      }
    }
    for (let j = 1; j <= size; j++)
      for (let i = 1; i <= size; i++) {
        const a = rows[j - 1][i - 1],
          b = rows[j][i - 1],
          c = rows[j][i],
          d = rows[j - 1][i];
        cut(a, b, c);
        cut(c, d, a);
      }
    for (const start of [...links.values()].sort((a, b) => a.neighbors.length - b.neighbors.length)) {
      if (start.seen) continue;
      const line = [];
      let p = start;
      while (p) {
        p.seen = true;
        if (!line.length || distance(line.at(-1), p) > 50) line.push({ x: p.x, z: p.z });
        p = p.neighbors.find((n) => !n.seen);
      }
      if (line.length < 7) continue;
      if (distance(line[0], line.at(-1)) < 100) line.push(line[0]);
      result.push(smooth(line));
    }
  }
  return result;
}

// Cut every polyline at crossings and share one vertex per junction. Spatial
// bins keep intersection work local even on the long interdistrict roads.
function junctions(paths) {
  const cells = new Map(),
    segments = [];
  const cross = (x, z, u, v) => x * v - z * u;
  for (const road of paths)
    for (let i = 1; i < road.path.length; i++) {
      const a = road.path[i - 1],
        b = road.path[i];
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const segment = { road, a, b, cuts: [0, 1] };
      const candidates = new Set();
      for (let m = Math.floor(Math.min(a.x, b.x) / 60); m <= Math.floor(Math.max(a.x, b.x) / 60); m++) {
        for (let n = Math.floor(Math.min(a.z, b.z) / 60); n <= Math.floor(Math.max(a.z, b.z) / 60); n++) {
          const id = m + 1000 * n;
          if (!cells.has(id)) cells.set(id, []);
          const list = cells.get(id);
          for (const s of list) candidates.add(s);
          list.push(segment);
        }
      }
      for (const s of candidates) {
        if (s.b === a) continue;
        const u = s.b.x - s.a.x,
          v = s.b.z - s.a.z;
        const det = cross(dx, dz, u, v);
        if (Math.abs(det) < 1e-7) continue;
        const rx = s.a.x - a.x,
          rz = s.a.z - a.z;
        const t = cross(rx, rz, u, v) / det,
          k = cross(rx, rz, dx, dz) / det;
        if (t >= 0 && t <= 1 && k >= 0 && k <= 1) {
          // The high crossing passes over the quays, connecting only at its shoulders.
          if (
            (road.title === "Old trade road" || s.road.title === "Old trade road") &&
            Math.abs(a.x + dx * t - channel(a.z + dz * t)) < 385
          )
            continue;
          segment.cuts.push(t);
          s.cuts.push(k);
        }
      }
      segments.push(segment);
    }
  const nodes = [],
    keys = new Map();
  function node(p) {
    const key = [p.x.toFixed(3), p.z.toFixed(3)].join();
    if (!keys.has(key)) {
      keys.set(key, nodes.length);
      nodes.push({ ...p, links: [] });
    }
    return keys.get(key);
  }
  const edges = [];
  for (const { a, b, cuts, road } of segments) {
    cuts.sort((a, b) => a - b);
    let start = node(a);
    for (const t of cuts.slice(1)) {
      const end = node(between(a, b, t));
      if (start === end) continue;
      const length = distance(nodes[start], nodes[end]);
      const edge = {
        a: start,
        b: end,
        kind: road.kind,
        district: road.district,
        width: widths[road.kind],
        length,
        title: road.title,
      };
      nodes[start].links.push(edges.length);
      nodes[end].links.push(edges.length);
      edges.push(edge);
      start = end;
    }
  }
  // Only keep streets accessible from the trade road. Some isolines close
  // around uninhabited hilltops and never meet another street.
  const seen = new Set([0]);
  for (const id of seen)
    for (const i of nodes[id].links) {
      seen.add(edges[i].a);
      seen.add(edges[i].b);
    }
  // Trim short tails where a drawn alley overshot a corner. Do not trim
  // designated through routes or their terminals.
  const removed = new Set();
  for (const id of [...seen]) {
    if (nodes[id].links.length !== 1) continue;
    let current = id,
      prev = -1,
      run = 0;
    const tail = [];
    do {
      const i = nodes[current].links.find((i) => i !== prev);
      const edge = edges[i];
      if (edge.kind === "avenue" || edge.title) {
        run = Infinity;
        break;
      }
      run += edge.length;
      tail.push([current, i]);
      prev = i;
      current = edge.a === current ? edge.b : edge.a;
    } while (run < 42 && nodes[current].links.length === 2);
    if (run < 42)
      for (const [node, edge] of tail) {
        seen.delete(node);
        removed.add(edge);
      }
  }
  const used = edges.filter((e, i) => seen.has(e.a) && !removed.has(i));
  const remap = new Map([...seen].map((id, i) => [id, i]));
  const active = [...seen].map((id) => ({ ...nodes[id], links: [] }));
  used.forEach((e, i) => {
    e.a = remap.get(e.a);
    e.b = remap.get(e.b);
    active[e.a].links.push(i);
    active[e.b].links.push(i);
  });
  return { nodes: active, edges: used };
}

function elevations(nodes, edges) {
  for (const p of nodes) {
    const s = surface(p.x, p.z);
    const [a, b] = fracture(p.z);
    p.rift = p.x > a && p.x < b;
    p.water = s.shore < 0;
    p.ground = p.rift ? null : s.height;
    p.y = p.rift ? 0 : p.water ? (Math.abs(p.x) < 300 ? 9 : 26) : s.height + 2;
  }
  for (const e of edges) {
    const a = nodes[e.a],
      b = nodes[e.b];
    e.bridge = a.rift || b.rift || a.water || b.water;
    // A hillside lane that would require a very high viaduct becomes a
    // pedestrian run. Keep the through routes continuous.
    if (e.kind === "lane" && !e.bridge && Math.abs(a.y - b.y) > e.length * 0.23) {
      e.kind = "stairs";
      e.width = widths.stairs;
    }
  }
  // Propagate minimum clearance back along every approach, respecting the
  // maximum grade of each street. Shared nodes get a single deck height.
  const pending = new Set(nodes.keys());
  while (pending.size) {
    const id = pending.values().next().value;
    pending.delete(id);
    const p = nodes[id];
    for (const i of p.links) {
      const e = edges[i],
        other = e.a === id ? e.b : e.a;
      const next = p.y - e.length * (p.rift || nodes[other].rift ? 0.025 : grades[e.kind]);
      if (next > nodes[other].y + 0.00001) {
        nodes[other].y = next;
        pending.add(other);
      }
    }
  }
}

export function generateStreets(seed = 4242) {
  const { nodes, edges } = junctions(routes());
  elevations(nodes, edges);
  // Mark short pedestrian-only lanes beyond a stair cut explicitly. They
  // must never become destinations for the later traffic simulation.
  const reachable = new Set([0]);
  for (const id of reachable)
    for (const i of nodes[id].links) {
      const e = edges[i];
      if (e.kind !== "stairs") {
        reachable.add(e.a);
        reachable.add(e.b);
      }
    }
  for (const e of edges) e.walkOnly = e.kind === "stairs" || !reachable.has(e.a);
  return { nodes, edges, parcels: frontages(nodes, edges, seed) };
}

// Fit lots along actual street tangents. Conservative clearance circles
// leave corner courts and keep a second frontage from occupying the same land.
function frontages(nodes, edges, seed) {
  const random = randomSource(seed),
    parcels = [],
    cells = new Map();
  const key = (x, z) => Math.floor(x / 80) + 1000 * Math.floor(z / 80);
  function reserve(x, z, r) {
    const id = key(x, z);
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push({ x, z, r });
  }
  function clear(x, z, r) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = cells.get(key(x, z) + i + 1000 * j);
        if (cell?.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.r) ** 2)) return false;
      }
    return true;
  }
  for (const e of edges) {
    const a = nodes[e.a],
      b = nodes[e.b];
    const radius = hypot(e.width / 2, e.length / 2) + 1;
    reserve(a.x, a.z, radius);
    reserve(b.x, b.z, radius);
  }
  const reserves = [
    [0, -520, 110],
    [-450, 260, 110],
    [450, 260, 110],
    [1021, 142, 89],
    [-570, 755, 63],
    [-450, 1140, 82],
    [...sites.station, 110],
    [...sites.steps, 65],
  ];
  for (const [index, e] of edges.entries()) {
    if (e.bridge || e.district === "link" || e.length < 4) continue;
    const a = nodes[e.a],
      b = nodes[e.b];
    const dx = (b.x - a.x) / e.length,
      dz = (b.z - a.z) / e.length;
    const mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2;
    const market = e.district === "valley" && hypot(mx, mz) > 1450;
    const scale = market ? 0.67 : e.district === "north" ? 1.2 : 1;
    for (const side of [-1, 1]) {
      if (random() < 0.12) continue;
      const w = (13 + random() * 18) * scale,
        d = (17 + random() * 14) * scale;
      const r = hypot(w, d) / 2;
      const offset = r + e.width / 2 + 3 + random() * 6;
      const x = mx - side * dz * offset,
        z = mz + side * dx * offset;
      if (!clear(x, z, r) || reserves.some(([u, v, size]) => hypot(x - u, z - v) < size + r)) continue;
      const s = surface(x, z);
      if (s.shore < r + 4 || Math.abs(s.height - (a.y + b.y) / 2) > 16) continue;
      const corners = [];
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const u = x + (dx * i * w - dz * j * d) / 2,
          v = z + (dz * i * w + dx * j * d) / 2;
        corners.push({ x: u, z: v, y: surface(u, v).height });
      }
      const levels = corners.map((c) => c.y);
      if (Math.max(...levels) - Math.min(...levels) > 13) continue;
      reserve(x, z, r);
      parcels.push({ x, z, w, d, corners, edge: index, district: e.district, market });
    }
  }
  return parcels;
}
