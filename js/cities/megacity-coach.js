// The two depots are addresses. Resolve their connecting avenues from
// junctions so a regenerated street graph cannot silently skip a crossing.
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const lerp = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) });
function index(points, key, n) {
  let i = 0,
    j = points.length - 1;
  while (i + 1 < j) {
    const mid = (i + j) >> 1;
    if (points[mid][key] <= n) i = mid;
    else j = mid;
  }
  return i;
}
export function coachRoute({ nodes, edges }) {
  const start = nodes.findIndex((p) => distance(p, { x: -8050, z: 2790 }) < 1);
  const end = nodes.findIndex((p) => distance(p, { x: 11750, z: -1047 }) < 1);
  const previous = new Map([[start, null]]);
  for (const id of previous.keys()) {
    if (id === end) break;
    for (const link of nodes[id].links) {
      const e = edges[link];
      if (e.walkOnly || e.kind !== "avenue") continue;
      const next = e.a === id ? e.b : e.a;
      if (!previous.has(next)) previous.set(next, id);
    }
  }
  if (!previous.has(end)) throw new Error("Coach depots disconnected");
  const ids = [];
  for (let i = end; i !== null; i = previous.get(i)) ids.push(i);
  const pts = ids.reverse().map((i) => nodes[i]);
  const path = [];
  let length = 0;
  function add(p, v = 23) {
    if (path.length) length += distance(path.at(-1), p);
    path.push({ ...p, m: length, speed: v });
  }
  const stops = [];
  let rift;
  for (const [i, p] of pts.entries()) {
    if (!i || i === pts.length - 1) {
      add(p, 0);
      continue;
    }
    if (p.rift && rift === undefined) rift = length;
    const a = pts[i - 1],
      b = pts[i + 1];
    const turn = Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          ((p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z)) / (distance(a, p) * distance(b, p)),
        ),
      ),
    );
    if (turn > 0.5) {
      const enter = blend(p, a, 0.79),
        exit = blend(p, b, 0.79);
      stops.push({ i: path.length, name: "North interchange" });
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        add(blend(blend(enter, p, u), blend(p, exit, u), u), k ? 5 : 0);
      }
    } else {
      const junction = p.links.length > 2;
      const halt = junction && p.links.some((link) => edges[link].title === "South crossing");
      if (halt) stops.push({ i: path.length, name: "South junction" });
      add(
        p,
        halt ? 0 : Math.min(junction ? 13 : 23, Math.sqrt((2.2 * distance(a, p)) / Math.max(0.001, turn))),
      );
    }
  }
  function limit(i, j) {
    const p = path[i],
      q = path[j];
    p.speed = Math.min(p.speed, Math.sqrt(q.speed ** 2 + 3.6 * Math.abs(p.m - q.m)));
  }
  for (let i = path.length - 2; i >= 0; i--) limit(i, i + 1);
  for (let i = 1; i < path.length; i++) limit(i, i - 1);
  let travel = 0;
  path.forEach((p, i) => {
    p.arrival = travel;
    if (!p.speed && i && i < path.length - 1) travel += 3.5;
    p.t = travel;
    const q = path[i + 1];
    if (q) travel += (2 * (q.m - p.m)) / (p.speed + q.speed);
  });
  const at = (m) => {
    const i = index(path, "m", m),
      a = path[i],
      b = path[i + 1];
    return blend(a, b, Math.min(1, Math.max(0, (m - a.m) / (b.m - a.m))));
  };
  function pose(m, reverse = false) {
    const a = at(m - 3.6),
      b = at(m + 3.6),
      p = at(m);
    const angle = Math.atan2(b.z - a.z, b.x - a.x) + (reverse ? Math.PI : 0);
    return {
      m,
      x: p.x - 3.1 * Math.sin(angle),
      z: p.z + 3.1 * Math.cos(angle),
      y: p.y + 0.26,
      angle,
      pitch: Math.atan2((b.y - a.y) * (reverse ? -1 : 1), distance(a, b)),
    };
  }
  function sample(time, reverse = false) {
    const t = Math.max(0, Math.min(travel, reverse ? travel - time : time));
    const i = index(path, "arrival", t),
      a = path[i],
      b = path[i + 1];
    const dt = Math.max(0, t - a.t),
      speed = lerp(a.speed, b.speed, dt / (b.arrival - a.t));
    return { ...pose(a.m + dt * (a.speed + speed) * 0.5, reverse), speed, waiting: t < a.t };
  }
  const chapters = [
    [0, "West depot"],
    ...stops.map(({ i, name }) => [Math.max(0, path[i].arrival - 6), name]),
    [path[index(path, "m", 8600)].t, "Under the disk"],
    [path[index(path, "m", rift - 220)].t, "Fracture bridge"],
    [travel - 22, "East depot"],
  ].sort((a, b) => a[0] - b[0]);
  return { ids, travel, length, pose, sample, chapters, stops: stops.map(({ i }) => path[i]) };
}
