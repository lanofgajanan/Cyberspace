// Two loading aprons on existing industrial feeder streets. These are
// addresses, not waypoints. Lane IDs and object identity change on cache reads.
const workshop = [1688.468, 3760.491],
  receiving = [2255.582, 3712.968];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
const key = (p) => [p.x.toFixed(3), p.z.toFixed(3), p.y.toFixed(3)].join(",");
function streets(lanes) {
  const nodes = new Map();
  function node(p) {
    const id = key(p);
    if (!nodes.has(id)) nodes.set(id, { x: p.x, y: p.y, z: p.z, links: [], cost: Infinity });
    return nodes.get(id);
  }
  for (const { a, b, width, industrial, upper } of lanes) {
    if (!industrial || upper || width < 10 || a.x < 1400 || a.x > 2500 || a.z < 3500 || a.z > 4000) continue;
    const length = distance(a, b);
    if (length < 0.1 || Math.abs(a.y - b.y) / length > 0.092) continue;
    const start = node(a),
      end = node(b);
    start.links.push(end);
    end.links.push(start);
  }
  function dock([x, z]) {
    return [...nodes.values()].find((p) => distance(p, { x, z }) < 0.01);
  }
  const from = dock(workshop),
    to = dock(receiving);
  if (!from || !to) return null;
  const queue = new Set([from]);
  from.cost = 0;
  while (queue.size) {
    let p;
    for (const next of queue) if (!p || next.cost < p.cost) p = next;
    queue.delete(p);
    if (p === to) break;
    for (const q of p.links) {
      const cost = p.cost + distance(p, q);
      if (cost >= q.cost) continue;
      q.cost = cost;
      q.prev = p;
      queue.add(q);
    }
  }
  if (!to.prev) return null;
  const path = [];
  for (let p = to; p; p = p.prev) path.push({ x: p.x, y: p.y, z: p.z, junction: p.links.length >= 3 });
  return path.reverse();
}

// Round only the actual turning movements, within the two intersecting decks.
function centerline(path) {
  const points = [mix(path[0], path[1], 4 / distance(path[0], path[1]))],
    turns = [];
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1],
      p = path[i],
      b = path[i + 1];
    const l = distance(a, p),
      r = distance(p, b);
    const cosine = ((p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z)) / (l * r);
    if (cosine > 0.94) {
      points.push(p);
      continue;
    }
    const cut = Math.min(9, l * 0.68, r * 0.68),
      start = mix(p, a, cut / l),
      end = mix(p, b, cut / r);
    points.push(start);
    turns.push(points.length - 1);
    for (let j = 1; j <= 16; j++) {
      const t = j / 16;
      points.push(mix(mix(start, p, t), mix(p, end, t), t));
    }
  }
  points.push(mix(path.at(-1), path.at(-2), 4 / distance(path.at(-1), path.at(-2))));
  let length = 0;
  for (let i = 0; i < points.length; i++) {
    if (i) length += distance(points[i - 1], points[i]);
    points[i].m = length;
  }
  function at(m) {
    let lo = 0,
      hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].m < m) lo = mid;
      else hi = mid;
    }
    const a = points[lo],
      b = points[hi];
    return mix(a, b, Math.min(1, Math.max(0, (m - a.m) / (b.m - a.m))));
  }
  return { length, at, bends: turns.map((i) => [points[i].m, points[i + 16].m]) };
}

export function deliveryRoute(lanes) {
  const path = streets(lanes);
  if (!path) return null;
  const { at, length, bends } = centerline(path);
  // Speed limits apply to both directions. A backward pass budgets braking
  // distance, then a forward pass limits acceleration out of each bend.
  const count = Math.ceil(length),
    ds = length / count;
  const stops = bends.map(([m]) => Math.round((m - 4) / ds));
  const speeds = Array.from({ length: count + 1 }, (_, i) => {
    if (!i || i === count || stops.includes(i)) return 0;
    return bends.some(([a, b]) => i * ds >= a - 1 && i * ds <= b + 1) ? 3.5 : 14;
  });
  const next = (v) => Math.sqrt(v * v + 2 * 2.6 * ds);
  for (let i = count - 1; i >= 0; i--) speeds[i] = Math.min(speeds[i], next(speeds[i + 1]));
  for (let i = 1; i <= count; i++) speeds[i] = Math.min(speeds[i], next(speeds[i - 1]));
  const schedule = [],
    signals = [];
  let travel = 0;
  for (let i = 0; i < count; i++) {
    if (stops.includes(i)) {
      signals.push({ m: i * ds, start: travel, end: travel + 1.8 });
      schedule.push({ t: travel, m: i * ds, v: 0, a: 0, waiting: true });
      travel += 1.8;
    }
    const v = speeds[i],
      dt = (2 * ds) / (v + speeds[i + 1]);
    schedule.push({ t: travel, m: i * ds, v, a: (speeds[i + 1] - v) / dt });
    travel += dt;
  }
  const dwell = 8,
    duration = 2 * (dwell + travel);
  function pose(m) {
    const a = at(m - 1.8),
      b = at(m + 1.8);
    const angle = Math.atan2(b.z - a.z, b.x - a.x);
    return { ...at(m), angle, pitch: Math.atan2(b.y - a.y, distance(a, b)) };
  }
  function sample(seconds) {
    const t = ((seconds % duration) + duration) % duration;
    const loading = t < dwell,
      unloading = t >= travel + dwell && t < travel + 2 * dwell;
    const returning = t >= travel + 2 * dwell;
    const elapsed = returning ? duration - t : Math.max(0, Math.min(travel, t - dwell));
    let lo = 0,
      hi = schedule.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (schedule[mid].t <= elapsed) lo = mid;
      else hi = mid;
    }
    const leg = schedule[lo],
      dt = elapsed - leg.t;
    const m = loading ? 0 : unloading ? length : leg.m + dt * (leg.v + 0.5 * leg.a * dt);
    return {
      ...pose(m),
      m,
      elapsed,
      returning,
      loading,
      unloading,
      waiting: !!leg.waiting,
      dockTime: loading ? t : unloading ? t - travel - dwell : 0,
      speed: loading || unloading ? 0 : leg.v + leg.a * dt,
    };
  }
  return { path, pose, at, length, signals, travel, dwell, duration, sample };
}
