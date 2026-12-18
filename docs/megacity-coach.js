import * as T from "../map/vendor/three.js";
import { coachRoute } from "../js/cities/megacity-coach.js";
import { batch } from "./megacity-models.js";
const steel = [0x132332, 0x558098],
  gold = [0xc65322, 0xffc880],
  ice = [0x49c0ca, 0xb7ffff],
  glass = [0x07232e, 0x325466];
function model(parent, draw) {
  const part = new T.Group(),
    g = batch(part, true);
  draw(g);
  g.finish();
  parent.add(part);
  return part;
}
function depot(g) {
  for (const s of [-1, 1]) {
    g.box(0, -2, s * 9, 54, 2.9, 5, 0, steel);
    g.box(0, 0.9, s * 6.6, 54, 0.14, 0.32, 0, gold);
    g.box(0, 0, s * 12, 50, 13, 2, 0, steel, 5);
    g.box(0, 4, s * 10.6, 50, 1, 1, 0, ice);
    for (let i = -3; i <= 3; i++) {
      g.box(i * 7, 0.9, s * 10.3, 1, 11, 1, 0, gold);
      g.box(i * 7, 11, s * 7.3, 1, 1, 7, 0, ice);
      g.box(i * 7, 1, s * 8.7, 3, 0.7, 1, 0, glass);
    }
  }
  g.box(0, -2.4, 0, 55, 2.22, 18, 0, steel);
  g.box(0, 12, 0, 54, 2, 27, 0, steel, 2);
  g.box(0, 14, 0, 23, 14, 25, 0, glass, 3);
  for (const s of [-1, 1]) g.box(27 * s, 10, 0, 0.5, 2, 24, 0, gold);
}
export function buildCoaches(network) {
  const route = coachRoute(network);
  const root = new T.Group();
  root.name = "Cross-city coaches";
  const stops = [0, route.length].map((m) => {
    const p = route.pose(m);
    const d = model(root, depot);
    d.position.set(p.x + 3.1 * Math.sin(p.angle), p.y, p.z - 3.1 * Math.cos(p.angle));
    d.rotation.set(0, -p.angle, p.pitch, "YXZ");
    model(d, (g) => {
      const end = m ? 1 : -1;
      g.box(21 * end, 0, 0, 1, 11, 22, 0, steel, 7);
      for (let i = -5; i <= 5; i++)
        g.box(20 * end, 1, i * 1.8, 0.47, 1.5 + 3 * Math.abs(Math.cos(i * 0.6)), 1, 0, i % 3 ? ice : gold);
    });
    return d;
  });
  const signals = route.stops.map(({ m }) => {
    const p = route.pose(m);
    const signal = model(root, (g) => {
      g.box(0, 0, 6, 0.38, 7, 0.38, 0, steel);
      g.box(0, 6, 2, 0.39, 0.45, 8.3, 0, steel);
      g.box(0, 4.8, 0, 0.54, 1.48, 2.5, 0, glass);
      g.box(0, 0.04, 0, 0.27, 0.05, 5.5, 0, ice);
    });
    signal.position.set(p.x + 7 * Math.cos(p.angle), p.y, p.z + 7 * Math.sin(p.angle));
    signal.rotation.y = -p.angle;
    const lights = [gold, ice].map((c) => model(signal, (g) => g.box(-0.29, 5, 0, 0.07, 0.72, 1.85, 0, c)));
    return { m, lights };
  });
  const lead = model(root, (g) => {
    g.box(0, 0.46, 0, 10.8, 0.97, 2.55, 0, gold);
    g.box(0, 1.43, 0, 10.7, 1.55, 2.45, 0, glass);
    g.box(0, 2.98, 0, 10.84, 0.31, 2.55, 0, steel);
    g.box(-1, 3.29, 0, 5, 0.32, 1.7, 0, steel, 2);
    for (const s of [-1, 1]) {
      g.box(0, 1.23, s * 1.3, 10.69, 0.15, 0.05, 0, ice);
      for (let i = -4; i <= 4; i++) g.box(i, 1.8, s * 1.235, 0.77, 0.79, 0.04, 0, i % 3 ? steel : ice);
      for (const x of [-3.52, 3.52]) g.box(x, 0, s * 1.18, 1, 0.88, 0.31, 0, glass);
      g.box(5.42, 0.9, s * 0.85, 0.1, 0.23, 0.7, 0, ice);
      g.box(-5.42, 0.9, s * 0.85, 0.1, 0.5, 0.34, 0, gold);
      for (let j = 0; j < 9; j++)
        g.line(
          [-5.47 - j * 0.65, 0.92, s * 0.85],
          [-6.12 - j * 0.65, 0.92, s * 0.85],
          new T.Color(0xfa6842).multiplyScalar((1 - j / 9) ** 2).getHex(),
        );
    }
    g.box(5.42, 2.55, 0, 0.1, 0.29, 2, 0, ice);
    g.box(-5.4, 2.4, 0, 0.1, 0.5, 1, 0, ice);
    for (const s of [-1, 1]) g.box(-5.43, 0.96, s * 1.06, 0.12, 0.82, 0.17, 0, ice);
    for (let i = -4; i <= 4; i++) g.box(-5.46, 0.81, 0.18 * i, 0.05, 0.09, 0.1, 0, i % 2 ? glass : steel);
  });
  const fleet = Array.from({ length: 92 }, (_, i) => (i ? lead.clone() : lead));
  root.add(...fleet.slice(1));
  const period = route.travel + 16;
  let watching = false,
    last = 0,
    current;
  function move(seconds, eye) {
    for (const { lights } of signals) {
      lights[1].visible = false;
      lights[0].visible = true;
    }
    for (const [i, coach] of fleet.entries()) {
      const t = (seconds + (period * Math.floor(i / 2) * 2) / fleet.length) % period;
      const p = route.sample(t, !!(i % 2));
      if (!i) current = p;
      if (!(i % 2))
        for (const { m, lights } of signals)
          if (p.m >= m && !p.waiting && p.m < m + 39) {
            lights[1].visible = true;
            lights[0].visible = false;
          }
      coach.visible = !i || !eye || Math.hypot(eye.x - p.x, eye.z - p.z) < 3100;
      if (!coach.visible) continue;
      coach.position.set(p.x, p.y, p.z);
      coach.rotation.set(0, -p.angle, p.pitch, "YXZ");
    }
  }
  function step(t, eye) {
    last = t;
    if (!watching) move(t, eye);
  }
  const journey = {
    name: "Cross-city coach",
    code: "X01",
    duration: route.travel,
    chapters: route.chapters,
    set(t) {
      move(t);
      watching = true;
      return {
        chapter: route.chapters.findLastIndex(([at]) => at <= t),
        status:
          (current.m / 1000).toFixed(2) +
          " km  ·  " +
          (current.waiting
            ? "Yielding"
            : t === route.travel
              ? "East depot"
              : Math.round(current.speed * 3.6) + " km/h"),
      };
    },
    follow(t, aspect = 1.5) {
      const p = current;
      const arrive = T.MathUtils.smoothstep(route.length - p.m, 0, 110);
      return {
        x: p.x,
        y: p.y + 2,
        z: p.z,
        heading: -p.angle - Math.PI / 2 + 0.13 * Math.sin(t * 0.3),
        polar: 1.32 + 0.14 * (1 - arrive),
        radius: (11 + 10 * arrive) * Math.max(1, 0.81 / aspect),
      };
    },
    release() {
      watching = false;
      move(last);
    },
  };
  step(0);
  return { root, journey, step, stops, route, fleet };
}
