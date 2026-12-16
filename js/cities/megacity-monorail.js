// Line 01. Local meters, +Z south. Only a single shared centerline owns the
// station positions, guideway, train poses and camera samples.
import { surface } from "./megacity-terrain.js";

const { hypot, cos, sin } = Math;
export const carPitch = 16,
  carCount = 6;
const station = (name, x, z, bearing) => {
  const a = (bearing * Math.PI) / 180;
  return [-135, 0, 135].map((offset) => ({
    x: x + offset * cos(a),
    z: z + offset * sin(a),
    name: offset === 0 ? name : null,
    straight: a,
  }));
};
const knots = [
  ...station("West Steps", -6730, 2660, -15),
  [-6060, 2310],
  [-5500, 1920],
  [-4860, 1820],
  [-4330, 1530],
  ...station("Low Quay", -3690, 1320, -7),
  [-3100, 1340],
  [-2550, 1220],
  [-2130, 940],
  [-1860, 410],
  ...station("Rim Exchange", -1785, -315, -76),
  [-1510, -995],
  [-1090, -1455],
  [-600, -1710],
  [10, -1800],
  [780, -2030],
  [1410, -2160],
  [2020, -1940],
  ...station("East Bank", 2600, -1580, 18),
  [3100, -1570],
  [3630, -1850],
  [4370, -2030],
  [4810, -2040],
  [5250, -2320],
  [5490, -3020],
  [5890, -3560],
  [6440, -4230],
  ...station("North Station", 6640, -4880, -81),
].map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p));
const distance = (a, b) => hypot(b.x - a.x, b.z - a.z);
const mix = (a, b, t) => a + (b - a) * t;
function tangent(i) {
  const p = knots[i],
    a = knots[i - 1],
    b = knots[i + 1];
  const angle = p.straight ?? Math.atan2(b.z - a.z, b.x - a.x);
  return { x: cos(angle), z: sin(angle) };
}

export function monorail() {
  const points = [],
    stations = [];
  function add(x, z, name) {
    const prev = points.at(-1),
      s = prev ? prev.s + distance(prev, { x, z }) : 0;
    // Clear the station forecourt viaduct above the natural hillside.
    const y = Math.max(surface(x, z).height + 30, hypot(x - 6640, z + 4880) < 270 ? 289 : 0);
    const p = { x, z, y, s };
    points.push(p);
    if (name) stations.push({ point: p, name });
  }
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i],
      b = knots[i + 1],
      u = tangent(i),
      v = tangent(i + 1);
    const length = distance(a, b),
      n = Math.ceil(length / 4);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const coord = (k) =>
        mix(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * length * ((1 - t) * u[k] - t * v[k]);
      add(coord("x"), coord("z"), j === 0 ? a.name : null);
    }
  }
  add(knots.at(-1).x, knots.at(-1).z);
  // A grade-limited upper envelope of the terrain. Freeze chainage near
  // stations before smoothing so every platform stays perfectly horizontal.
  let run = 0;
  for (const [i, p] of points.entries()) {
    if (i && !stations.some((st) => Math.abs(st.point.s - p.s) < 160)) run += p.s - points[i - 1].s;
    p.run = run;
  }
  for (const dir of [1, -1]) {
    let prev;
    for (const p of dir === 1 ? points : [...points].reverse()) {
      if (prev) p.y = Math.max(p.y, prev.y - 0.064 * Math.abs(p.run - prev.run));
      prev = p;
    }
  }
  const heights = points.map((p, i) => {
    let sum = 0;
    for (let j = -14; j <= 14; j++) sum += points[Math.max(0, Math.min(points.length - 1, i + j))].y;
    return sum / 29;
  });
  let length = 0;
  for (const [i, p] of points.entries()) {
    p.y = heights[i];
    if (i) length += hypot(distance(p, points[i - 1]), p.y - points[i - 1].y);
    p.m = length;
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
      b = points[hi],
      t = Math.max(0, Math.min(1, (m - a.m) / (b.m - a.m)));
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t) };
  }
  function frame(m, span = 5) {
    const a = at(m - span),
      b = at(m + span),
      flat = distance(a, b);
    const dx = (b.x - a.x) / flat,
      dz = (b.z - a.z) / flat;
    return { ...at(m), dx, dz, pitch: Math.atan2(b.y - a.y, flat), angle: Math.atan2(dz, dx) };
  }
  for (const stop of stations) Object.assign(stop, frame(stop.point.m), { m: stop.point.m });
  return { points, stations, length, at, frame };
}

// Symmetric acceleration, cruising, braking and dwell. Only reverse at a
// terminus, so dragging the time slider never teleports a car or flips a bogie.
export function timetable(line) {
  const speed = 32,
    ramp = 24,
    dwell = 8,
    legs = [];
  let duration = 0;
  const stops = line.stations;
  for (const dir of [1, -1]) {
    for (let i = dir === 1 ? 0 : stops.length - 1; stops[i + dir]; i += dir) {
      const a = stops[i],
        b = stops[i + dir],
        travel = Math.abs(b.m - a.m) / speed + ramp;
      legs.push({ dir, a, b, travel, start: duration });
      duration += travel + dwell;
    }
  }
  function sample(time) {
    time = ((time % duration) + duration) % duration;
    const leg = legs.findLast((l) => l.start <= time);
    const { a, b, dir, travel, start } = leg,
      t = Math.min(travel, time - start);
    const v = Math.min(1, t / ramp, (travel - t) / ramp) * speed;
    const m =
      t < ramp
        ? a.m + (dir * speed * t * t) / (2 * ramp)
        : travel - t < ramp
          ? b.m - (dir * speed * (travel - t) ** 2) / (2 * ramp)
          : a.m + dir * speed * (t - ramp / 2);
    return { m, dir, v, next: b.name, stopped: t === travel || t === 0, station: t === 0 ? a.name : b.name };
  }
  // Map a location back to the outbound schedule for direct station jumps.
  function seek(m) {
    const leg = legs.find((l) => l.dir === 1 && l.b.m >= m) ?? legs[stops.length - 2];
    const d = Math.max(0, m - leg.a.m),
      remaining = Math.max(0, leg.b.m - m);
    const accel = (x) => Math.sqrt((2 * x * ramp) / speed);
    return (
      leg.start +
      (d < (speed * ramp) / 2
        ? accel(d)
        : remaining < (speed * ramp) / 2
          ? leg.travel - accel(remaining)
          : d / speed + ramp / 2)
    );
  }
  return { sample, seek, duration, legs };
}
