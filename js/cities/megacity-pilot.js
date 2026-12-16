// District fit in terrain meters. Keep decisions about access and occupied
// ground independent of the preview renderer.
import { surface } from "./megacity-terrain.js";

const holeScale = 1500 / 1100;
export const openings = [
  // position, turn, irregular outline in local meters
  [
    -776,
    34,
    -0.34,
    [
      [-98, -88],
      [23, -112],
      [106, -47],
      [87, 91],
      [-10, 123],
      [-132, 47],
    ],
  ],
  [
    -451,
    -609,
    0.37,
    [
      [-174, -38],
      [-82, -108],
      [47, -74],
      [161, -98],
      [157, 39],
      [45, 105],
      [-133, 67],
    ],
  ],
  [
    471,
    -614,
    -0.3,
    [
      [-111, -80],
      [53, -102],
      [128, -18],
      [54, 81],
      [-56, 113],
      [-134, 41],
    ],
  ],
  [
    749,
    104,
    0.28,
    [
      [-121, -161],
      [20, -183],
      [132, -66],
      [92, 56],
      [99, 171],
      [-73, 143],
      [-138, 0],
    ],
  ],
  [
    -206,
    796,
    -0.45,
    [
      [-98, -101],
      [38, -141],
      [121, -28],
      [106, 103],
      [-38, 115],
      [-114, 6],
    ],
  ],
].map(([x, z, a, outline]) => ({
  x: x * holeScale,
  z: z * holeScale,
  points: outline.map(([u, v]) => [
    (x + u * Math.cos(a) - v * Math.sin(a)) * holeScale,
    (z + u * Math.sin(a) + v * Math.cos(a)) * holeScale,
  ]),
}));

export function segmentDistance(x, z, a, b) {
  const u = b.x - a.x,
    v = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a.x - t * u, z - a.z - t * v);
}

export function fitPilot(
  { nodes, edges, parcels },
  { approaches, openingDistance, stairTop, stairFoot, survivor },
) {
  const supports = [],
    entrances = [],
    buildings = [];
  const streets = edges.filter((e) => Math.max(Math.abs(nodes[e.a].x), Math.abs(nodes[e.a].z)) < 1800);
  function nearest(title, x, z) {
    const distance = (n) => Math.hypot(n.x - x, n.z - z);
    return streets
      .filter((e) => e.title === title)
      .flatMap((e) => [nodes[e.a], nodes[e.b]])
      .reduce((a, b) => (distance(a) < distance(b) ? a : b));
  }
  const stair = nearest("Old stairs", stairFoot.x, stairFoot.z);
  function clear(x, z, r) {
    if (
      surface(x, z).shore < r + 6 ||
      segmentDistance(x, z, stairTop, stairFoot) < r + 14 ||
      segmentDistance(x, z, stairFoot, stair) < r + 10 ||
      Math.hypot(x - survivor.x, z - survivor.z) < r + 80
    )
      return false;
    if (supports.some((p) => Math.hypot(p.x - x, p.z - z) < r + p.w + 10)) return false;
    return streets.every((e) => {
      const a = nodes[e.a],
        b = nodes[e.b],
        d = r + e.width / 2 + 2;
      if (Math.abs(x - a.x) > e.length + d || Math.abs(z - a.z) > e.length + d) return true;
      return segmentDistance(x, z, a, b) > d;
    });
  }

  // A lift sits outside the slab so its shaft never intersects the deck.
  // Follow the west bank to reach the south walk without blocking the channel.
  for (const [i, angle] of approaches.entries()) {
    const aim = i === 1 ? angle + 0.27 : angle;
    let entrance;
    for (let k = 0; k < 40 && !entrance; k++) {
      const turn = aim + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.008;
      const node = nearest("Market rim", 1515 * Math.cos(turn), 1515 * Math.sin(turn));
      const bearing = Math.atan2(node.z, node.x);
      const r = Math.max(1520, Math.hypot(node.x, node.z) + 25);
      const x = r * Math.cos(bearing),
        z = r * Math.sin(bearing);
      if (!clear(x, z, 15) || Math.hypot(node.x - x, node.z - z) > 55) continue;
      entrance = { x, z, w: 20, node, bearing, angle };
    }
    if (!entrance) throw new Error("No market access at approach " + i);
    supports.push(entrance);
    entrances.push(entrance);
  }
  function placePier(u, v, w, lawn) {
    const r = w / Math.sqrt(2);
    for (let radius = 0; radius <= 96; radius += 8) {
      const count = Math.max(1, Math.ceil(radius * 0.55));
      for (let i = 0; i < count; i++) {
        const x = u + radius * Math.cos((2 * Math.PI * i) / count),
          z = v + radius * Math.sin((2 * Math.PI * i) / count);
        const d = Math.hypot(x, z),
          head = 1.62 * r;
        if (lawn ? d + head > 336 : d - head < 400 || d + head > 1499 || openingDistance(x, z) < head + 4)
          continue;
        if (!clear(x, z, r)) continue;
        const pier = { x, z, w, lawn };
        supports.push(pier);
        return pier;
      }
    }
    return null;
  }
  function populate() {
    for (const lot of parcels) {
      if (lot.district !== "valley") continue;
      const { x, z, w, d, market, corners } = lot;
      const radius = Math.hypot(w, d) / 2;
      if (
        supports.some((p) => Math.hypot(x - p.x, z - p.z) < radius + p.w * 1.15 + 2) ||
        entrances.some((p) => segmentDistance(x, z, p, p.node) < radius + 8) ||
        segmentDistance(x, z, stairTop, stairFoot) < radius + 14 ||
        segmentDistance(x, z, stairFoot, stair) < radius + 10
      )
        continue;
      const edge = edges[lot.edge],
        a = nodes[edge.a],
        b = nodes[edge.b];
      let angle = Math.atan2(b.z - a.z, b.x - a.x);
      if ((a.z - z) * Math.cos(angle) - (a.x - x) * Math.sin(angle) < 0) angle += Math.PI;
      const heights = corners.map((c) => c.y);
      const floor = Math.max(...heights) + 1.3,
        foot = Math.min(...heights) - 3;
      const ceiling = Math.hypot(x, z) - radius < 400 ? 181 : 215;
      const variation = (lot.edge * 37 + Math.floor(Math.abs(x * 11 + z * 3))) % 101;
      const floors = Math.min(2 + (variation % (market ? 3 : 6)), Math.floor((ceiling - floor - 5) / 4));
      if (floors < 1) continue;
      buildings.push({
        lot,
        angle,
        floor,
        foot,
        floors,
        variation,
        curb: edge.width / 2,
        front: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (a.y + b.y) / 2 },
      });
    }
    return buildings;
  }
  return { stair, entrances, supports, placePier, populate };
}
