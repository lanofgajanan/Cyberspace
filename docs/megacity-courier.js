import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { probe } from "./megacity-activity.js";

const steel = [0x0a1d2b, 0x567589],
  ice = [0x098c94, 0x94faf6],
  orange = [0xe66229, 0xffbf83];
const ramp = T.MathUtils.smoothstep;
function roof(buildings, x, z) {
  const candidates = buildings.filter((b) => Math.hypot(x - b.x, z - b.z) < 240 && Math.min(b.w, b.d) > 20);
  const b = candidates.sort((a, b) => b.y + b.h - a.y - a.h)[0];
  return b && new T.Vector3(b.x, b.y + b.h + 11, b.z);
}
export function buildCourier({ buildings }) {
  const a = roof(buildings, -3970, -615),
    b = roof(buildings, -4460, -380);
  if (!a || !b) return;
  const root = new T.Group();
  const g = batch(root, true);
  for (const p of [a, b]) {
    for (const x of [-4, 4])
      for (const z of [-4, 4]) {
        g.box(p.x + x, p.y - 12, p.z + z, 0.52, 12, 0.52, 0, steel);
        g.box(p.x + x, p.y, p.z + z, 0.22, 0.42, 0.22, 0, orange);
      }
    g.box(p.x, p.y - 1, p.z, 11, 1, 11, 0, steel);
    for (let i = 0; i < 4; i++) g.box(p.x, p.y, p.z - 3 + i * 2, 6, 0.07, 0.2, 0, ice);
    for (const s of [-1, 1]) g.box(p.x + 4.75 * s, p.y, p.z, 0.23, 0.25, 10, 0, orange);
  }
  g.finish();
  const drone = probe(true),
    crate = new T.Group(),
    c = batch(crate, true);
  c.box(0, 0, 0, 1.5, 0.83, 1.24, 0, orange, 3);
  for (const u of [-0.51, 0.51]) c.box(u, 0, 0, 0.18, 0.85, 1.27, 0, ice);
  c.finish();
  root.add(drone, crate);
  const rotors = drone.children.filter((o) => o.name === "Rotor");
  const ceiling = buildings.reduce(
    (v, p) =>
      Math.hypot(p.x - (a.x + b.x) / 2, p.z - (a.z + b.z) / 2) < 435 ? Math.max(v, p.y + p.h + 40) : v,
    Math.max(a.y, b.y) + 45,
  );
  const heading = Math.atan2(b.z - a.z, b.x - a.x);
  let watching = false,
    last = 0;
  const chapters = [
    [0, "Pick up"],
    [5, "Ascent"],
    [11, "West Hills"],
    [30, "Approach"],
    [37, "Delivery"],
  ];
  function place(t, reverse = false) {
    const start = reverse ? b : a,
      end = reverse ? a : b;
    const u = ramp(t, 10, 31);
    const up = ramp(t, 5, 11),
      down = ramp(t, 30, 37);
    const p = drone.position;
    p.lerpVectors(start, end, u);
    p.y =
      2.16 +
      start.y +
      (ceiling - start.y) * up +
      (end.y - ceiling) * down +
      4 * (1 - ramp(t, 0, 3) + ramp(t, 39, 44));
    drone.rotation.set(
      0.055 * Math.sin(u * 6.28),
      -heading + (reverse ? Math.PI : 0) + Math.PI * ramp(t, 39, 44),
      -0.17 * Math.sin(u * 6.28),
      "YXZ",
    );
    crate.position.copy(p);
    crate.position.y = t < 3 ? start.y + 0.11 : t > 39 ? end.y + 0.11 : p.y - 2.05;
    for (const [i, fan] of rotors.entries()) fan.rotation.y = (i % 2 ? 1 : -1) * t * 17;
    return {
      chapter: chapters.findLastIndex(([at]) => t >= at),
      status: Math.round(p.y) + " m  ·  " + (t < 3 ? "Locking" : t >= 39 ? "Released" : "Parcel secured"),
    };
  }
  function step(t, eye) {
    last = t;
    if (watching) return;
    root.visible = !eye || Math.hypot(eye.x - a.x, eye.z - a.z) < 2800;
    if (root.visible) place(t % 44, Math.floor(t / 44) % 2 === 1);
  }
  const journey = {
    code: "D04",
    name: "Roof courier",
    duration: 44,
    chapters,
    set(t) {
      watching = true;
      root.visible = true;
      return place(t);
    },
    follow(t, aspect = 1.5) {
      const { x, y, z } = drone.position;
      return {
        x,
        y: y - 1,
        z,
        heading: -heading - Math.PI / 2 + 0.76 * Math.cos(t * 0.083),
        polar: 1.23 - 0.23 * Math.sin((Math.PI * t) / 44),
        radius: (13 + 9 * Math.sin((Math.PI * t) / 44)) * Math.max(1, 0.8 / aspect),
      };
    },
    release() {
      watching = false;
      step(last);
    },
  };
  step(0);
  return { root, step, journey, drone, crate, a, b };
}
