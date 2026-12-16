import { railPath } from "./megacity-rail.js";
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
export { timetable } from "./megacity-rail.js";

export function monorail() {
  const elevation = (x, z) => Math.max(surface(x, z).height + 30, hypot(x - 6640, z + 4880) < 270 ? 289 : 0);
  return railPath(knots, elevation, (points, stations) => {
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
    return heights;
  });
}
