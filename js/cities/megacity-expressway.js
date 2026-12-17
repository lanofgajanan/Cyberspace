import { railPath } from "./megacity-rail.js";
import { surface } from "./megacity-terrain.js";

const clamp = (t) => Math.max(0, Math.min(1, t));
function ease(x, start, end) {
  const t = clamp((x - start) / (end - start));
  return t * t * (3 - 2 * t);
}
export const approach = -0.36;
export const deckLevel = 230.5;
export const gateX = -2350;
export const gateZ = gateX * Math.tan(approach);

// A continuous surveyed centerline. The upper branch shares the through
// lane's chainage, so both ends merge at the same speed and bearing.
export function expressway(network, rail, lanes) {
  const trade = network.edges.filter((e) => e.title === "Old trade road").map((e) => network.nodes[e.a]);
  const i = trade.findIndex((p) => p.x >= -4794);
  const start = trade[i],
    next = trade[i + 1];
  const knot = (x, z, straight) => ({ x, z, straight });
  const radial = (x) => knot(x, x * Math.tan(approach), approach);
  const road = railPath(
    [
      knot(start.x, start.z, Math.atan2(next.z - start.z, next.x - start.x)),
      knot(-4560, 1415, 0.17),
      knot(-3990, 1495, 0.085),
      knot(-3560, 1410),
      knot(-3070, 1100, -0.39),
      radial(-2730),
      radial(1492 * Math.cos(Math.PI + approach)),
    ],
    () => 0,
    (points) =>
      points.map(({ x }) => {
        // Short vertical easements either side of the climbing grade.
        const t = clamp((x - start.x) / (-4050 - start.x));
        const rise = t < 0.1 ? 5 * t * t : t > 0.9 ? 0.9 - 5 * (1 - t) ** 2 : t - 0.05;
        return (
          start.y + 0.2 + ((256 - start.y - 0.2) * rise) / 0.9 - (256 - deckLevel) * ease(x, -3600, -2670)
        );
      }),
  );
  function branch(x) {
    return {
      side:
        -112 * ease(x, -4670, -4190) +
        218 * ease(x, -4080, -3680) -
        211 * ease(x, -3680, -3260) +
        105 * ease(x, -3260, -2780),
      lift: 16 * (ease(x, -4100, -3850) - ease(x, -3290, -2860)),
    };
  }
  function at(m, upper = false, lane = 0) {
    const p = road.frame(m);
    const { side, lift } = upper ? branch(p.x) : { side: 0, lift: 0 };
    return { x: p.x - p.dz * (side + lane), y: p.y + lift, z: p.z + p.dx * (side + lane) };
  }
  function vehicle(m, upper, reverse = false) {
    const x = road.at(m).x;
    const taper = x < -4160 || x > -3180;
    const lane = reverse ? 2.5 : upper ? (taper ? -Math.max(0, 7.5 + branch(x).side / 2) : 0) : -2.5;
    const p = at(m, upper, lane);
    const a = at(m - 2.5, upper, lane),
      b = at(m + 2.5, upper, lane);
    const angle = Math.atan2(b.z - a.z, b.x - a.x) + (reverse ? Math.PI : 0);
    return {
      ...p,
      angle,
      pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * (reverse ? -1 : 1),
    };
  }
  const spans = [];
  for (const upper of [false, true]) {
    for (const p of road.points) {
      if (upper && (p.x < -4670 || p.x > -2780)) continue;
      spans.push({ ...at(p.m, upper), m: p.m, upper });
    }
  }

  // Keep legs off live lanes and rails, including the lower deck at a crossover.
  const obstacles = [];
  function obstacle(p, r) {
    if (p.x > -5300 && p.x < -1430 && p.z > 320 && p.z < 1820) obstacles.push({ ...p, r });
  }
  for (const e of network.edges) obstacle(network.nodes[e.a], e.width / 2 + 10);
  for (const l of lanes) {
    const steps = Math.ceil(Math.hypot(l.a.x - l.b.x, l.a.z - l.b.z) / 8);
    for (let i = 0; i <= steps; i++)
      obstacle(
        { x: l.a.x + ((l.b.x - l.a.x) * i) / steps, z: l.a.z + ((l.b.z - l.a.z) * i) / steps },
        l.width / 2 + 7,
      );
  }
  for (const p of rail.points) obstacle(p, 14);
  const piers = [];
  for (const upper of [false, true]) {
    let last = -Infinity;
    for (const p of spans) {
      if (
        p.upper !== upper ||
        p.m - last < 72 ||
        p.x > -1710 ||
        (upper && Math.abs(branch(road.at(p.m).x).side) < 28)
      )
        continue;
      const base = surface(p.x, p.z).height;
      if (p.y - base < 12 || obstacles.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < q.r ** 2)) continue;
      piers.push({ ...p, base });
      last = p.m;
    }
  }
  // The trade road runs directly below the concourse. Straddle it with
  // portal frames instead of planting columns in the middle of the avenue.
  for (const p of spans) {
    if (p.upper || p.x < -2515 || p.x > -1940 || piers.some((q) => Math.abs(p.x - q.x) < 66)) continue;
    const feet = [-32, 32].map((side) => ({ ...at(p.m, false, side), m: p.m, side }));
    if (feet.some((f) => obstacles.some((q) => (q.x - f.x) ** 2 + (q.z - f.z) ** 2 < q.r ** 2))) continue;
    for (const f of feet) piers.push({ ...f, base: surface(f.x, f.z).height });
  }
  function clear(b) {
    if (b.x < -5250 || b.x > -1330 || b.z < 300 || b.z > 1850) return true;
    const r = Math.hypot(b.w, b.d) / 2 + 3;
    const u = (b.x - gateX) * Math.cos(approach) + (b.z - gateZ) * Math.sin(approach);
    const v = (b.z - gateZ) * Math.cos(approach) - (b.x - gateX) * Math.sin(approach);
    if (Math.abs(u) < 190 + r && Math.abs(v) < 46 + r) return false;
    const near = (p, w) => Math.abs(p.x - b.x) < r + w && (p.x - b.x) ** 2 + (p.z - b.z) ** 2 < (r + w) ** 2;
    return (
      !piers.some((p) => near(p, 6)) && !spans.some((p) => b.y + b.h + 12 > p.y && near(p, p.upper ? 7 : 12))
    );
  }
  return { road, at, vehicle, spans, branch, piers, clear };
}
