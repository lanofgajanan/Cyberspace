// Shared by the passenger and freight lines. Distances are measured along the graded curve.
const { sin, cos, hypot } = Math;
const distance = (a, b) => hypot(b.x - a.x, b.z - a.z);
const mix = (a, b, t) => a + (b - a) * t;
function tangent(knots, i) {
  const p = knots[i],
    a = knots[i - 1],
    b = knots[i + 1];
  const angle = p.straight ?? Math.atan2(b.z - a.z, b.x - a.x);
  return { x: cos(angle), z: sin(angle) };
}

export function railPath(knots, elevation, profile) {
  const points = [],
    stations = [];
  function add(x, z, name) {
    const prev = points.at(-1),
      s = prev ? prev.s + distance(prev, { x, z }) : 0;
    const y = elevation(x, z);
    const p = { x, z, y, s };
    points.push(p);
    if (name) stations.push({ point: p, name });
  }
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i],
      b = knots[i + 1],
      u = tangent(knots, i),
      v = tangent(knots, i + 1);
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
  const heights = profile(points, stations);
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
export function timetable(line, { speed = 32, ramp = 24, dwell = 8 } = {}) {
  const legs = [];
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
    return {
      m,
      dir,
      v,
      next: b.name,
      stopped: t === travel || t === 0,
      station: t === 0 ? a.name : b.name,
      dwellFraction: Math.max(0, (time - start - travel) / dwell),
    };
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
