import { sites, fracture, crossings, surface, groundAt } from "./megacity-terrain.js";
import { railPath, timetable } from "./megacity-rail.js";

export const dwell = 15,
  pitch = 16,
  wagons = 54;
export const halfTrain = ((wagons + 2) * pitch) / 2;
const [ex, ez] = sites.extraction,
  [fx, fz] = sites.foundry;
const south = crossings[1],
  [west, east] = fracture(south);
const millX = -1100,
  millZ = 4630;
const straight = (x, z, name, angle = 0) => ({ x, z, name, straight: angle });

// The central loading road is offset from the through line. The train takes
// both turnouts, entering the shed on a level section between them.
export function freightLine() {
  const knots = [
    straight(ex - 660, ez),
    straight(ex, ez, "Extraction"),
    straight(ex + 590, ez),
    [-7320, 7680],
    [-6080, 6860],
    [-5290, 6110],
    [-3920, 5210],
    straight(millX - 1360, millZ - 62),
    straight(millX - 640, millZ),
    straight(millX, millZ, "Assembly"),
    straight(millX + 640, millZ),
    straight(millX + 1360, millZ - 62),
    [1410, 4110],
    [2880, 3850],
    [4440, 4150],
    [5790, 4730],
    [6940, 4660],
    [8020, 4300],
    [9600, 3700],
    straight(west - 420, south),
    straight(east + 350, south),
    [13250, 3610],
    [13670, 4480],
    [13560, 5730],
    [13000, 7010],
    [12280, 8180],
    straight(fx, fz - 630, null, Math.PI / 2),
    straight(fx, fz, "Foundry", Math.PI / 2),
    straight(fx, fz + 650, null, Math.PI / 2),
  ].map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p));

  const line = railPath(
    knots,
    () => 0,
    (points, stops) => {
      const [a, b, c] = stops.map((s) => s.point.s);
      const closest = (x) => points.find((p) => p.x >= x).s;
      const grades = [
        [a + 570, 98],
        [b - 1430, 232],
        [b + 1430, 232],
        [closest(5300), 278],
        [closest(8850), 266],
        [closest(west), 331],
        [closest(east + 80), 331],
        [c - 570, 127],
      ];
      const elevation = (s) => {
        const i = grades.findIndex((g) => g[0] >= s);
        if (i < 0) return grades.at(-1)[1];
        if (i === 0) return grades[0][1];
        const [u, y] = grades[i - 1],
          [v, h] = grades[i];
        return y + ((s - u) * (h - y)) / (v - u);
      };
      return points.map((p) => {
        let total = 0;
        for (let j = -100; j <= 100; j += 5) total += elevation(p.s + j);
        return total / 41;
      });
    },
  );
  const spans = [];
  for (const p of line.points) {
    const { height, shore } = surface(p.x, p.z);
    const depth = height - p.y;
    const kind =
      groundAt(p.x, p.z) == null
        ? "rift"
        : shore < 0
          ? "river"
          : depth > 13
            ? "bore"
            : depth > -10
              ? "cut"
              : "viaduct";
    const prior = spans.at(-1);
    if (prior?.kind === kind) prior.end = p.m;
    else spans.push({ kind, start: p.m, end: p.m });
    p.gradeType = kind;
    p.ground = height;
  }
  const range = (kind) =>
    spans.filter((s) => s.kind === kind).sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  const rift = range("rift"),
    river = spans.find((s) => s.kind === "river");
  const yard = line.stations[1];
  return { ...line, spans, rift, river, bypass: [yard.m - 1360, yard.m + 1360] };
}

export function freightClock(line) {
  const clock = timetable(line, { speed: 27, ramp: 43, dwell });
  const raw = clock.sample;
  const [source, works, end] = line.stations;
  function sample(time) {
    const state = raw(time);
    let load = state.dir === 1 ? 1 : 0;
    if (state.m === source.m && state.dir === -1) load = state.dwellFraction;
    if (state.m === end.m && state.dir === 1) load = 1 - state.dwellFraction;
    const processed = state.m > works.m ? 1 : state.m === works.m ? state.dwellFraction : 0;
    return { ...state, load, processed };
  }
  return { ...clock, sample };
}
