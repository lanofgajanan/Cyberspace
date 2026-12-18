import * as T from "../map/vendor/three.js";
import { deliveryRoute } from "../js/cities/megacity-delivery.js";
import { batch } from "./megacity-models.js";

const frame = [0x122533, 0x598393],
  brass = [0x9c4518, 0xffb665],
  stripe = [0xff732e, 0xffe098],
  glass = [0x083743, 0x52e4dd],
  hot = [0x570729, 0xff3258];
const smooth = T.MathUtils.smoothstep;
const chapters = [
  [0, "Foundation"],
  [6, "Steel frame"],
  [24, "Level nine"],
  [42, "Cladding"],
  [53, "Occupied"],
  [64, "Signal fault"],
  [69, "Incoming fragment"],
  [73, "Impact"],
  [82, "Recovery"],
];
const storeys = 24;
function part(parent, name, draw) {
  const obj = new T.Group();
  obj.name = name;
  const g = batch(obj, true);
  draw(g);
  g.finish();
  parent.add(obj);
  return obj;
}
// Spend most of the hour occupied. Play the falling fragment and impact at
// their real speed. The replay uses the same clock with the long waits removed.
export function siteTime(seconds) {
  const keys = [
    [0, 0],
    [120, 6],
    [1200, 53],
    [3560, 64],
    [3565, 69],
    [3578, 82],
    [3600, 90],
  ];
  const t = ((seconds % 3600) + 3600) % 3600;
  const i = keys.findLastIndex(([s]) => s <= t);
  const [s, a] = keys[i],
    [e, b] = keys[i + 1];
  return a + ((b - a) * (t - s)) / (e - s);
}
export function buildWorks(lanes, epoch = Date.now() / 1000) {
  const route = deliveryRoute(lanes);
  const p = route.pose(route.length);
  const root = new T.Group();
  root.name = "Receiving yard";
  root.position.set(p.x - 17 * Math.sin(p.angle), p.y, p.z + 17 * Math.cos(p.angle));
  root.rotation.y = -p.angle;
  part(root, "Footings", (g) => {
    g.box(0, -7, 0, 24, 7.1, 10, 0, frame, 3);
    for (const x of [-11, -4, 4, 11]) for (const z of [-4, 4]) g.box(x, -8, z, 1, 10, 1, 0, brass);
    for (let i = -9; i <= 9; i++) g.box(i, 0, -4.9, 0.54, 0.35, 0.36, 0, i % 2 ? frame : stripe);
    for (let i = 0; i < 10; i++) g.box(0, 0, 5.3 + i * 0.6, 10, 0.48, 0.28, 0, i % 3 ? frame : glass);
    g.box(0, 0, 11.8, 11, 1, 2.1, 0, brass);
    for (const x of [-5, 5]) g.box(x, 1, 11.8, 0.45, 3, 1.2, 0, brass);
    g.box(0, 4, 11.8, 10, 0.36, 1.2, 0, glass);
  });
  const unit = part(root, "Module", (g) => {
    for (const x of [-10.8, -3.6, 3.6, 10.8])
      for (const z of [-4, 4]) g.box(x, 0, z, 0.36, 5, 0.35, 0, frame);
    g.box(0, 4.6, 0, 22, 0.4, 8.4, 0, frame);
    for (const s of [-1, 1]) {
      g.line([10.8 * s, 0, -4], [10.8 * s, 5, 4], 0xffb567);
      g.box(0, 4.6, s * 4.25, 22, 0.22, 0.17, 0, brass);
    }
  });
  const skin = part(unit, "Occupied", (g) => {
    g.box(0, 0.25, 0, 21, 4.21, 7.75, 0, frame);
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++)
        g.box(i * 2.95, 1.33, s * 3.95, 2.38, 1.64, 0.18, 0, i === 1 ? stripe : glass);
      g.box(10.68 * s, 1.2, 0, 0.23, 1.8, 5.5, 0, glass);
    }
  });
  const floors = Array.from({ length: storeys }, (_, i) => {
    const obj = i === 0 ? unit : unit.clone();
    if (i) root.add(obj);
    obj.getObjectByName("Occupied").rotation.y = i % 3 ? 0 : Math.PI;
    return obj;
  });
  const cladding = floors.map((o) => o.getObjectByName("Occupied"));
  const crane = part(root, "Climbing crane", (g) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a, 0, b, 0.32, 1, 0.32, 0, brass);
    for (let i = 0; i < 27; i++)
      for (const s of [-1, 1]) g.line([s, i / 27, -1], [-s, (i + 1) / 27, -1], 0xfeac65);
  });
  const jib = part(root, "Jib", (g) => {
    g.box(5, 0, 0, 31, 0.72, 1.4, 0, brass);
    g.box(0, 0, 0, 1.2, 6, 1.4, 0, brass);
    g.box(-8, 0, 0, 4, 2, 3, 0, frame, 3);
    g.box(2, 0, 0, 2.7, 2.45, 2, 0, glass);
    for (const x of [-10, 20]) g.line([x, 0.5, 0], [0, 6, 0], 0xffec99);
    for (let i = 0; i < 15; i++) g.box(-9 + 2 * i, 0.72, 0, 0.82, 0.21, 1, 0, i % 2 ? brass : stripe);
  });
  const cable = part(jib, "Winch", (g) => {
    for (const s of [-1, 1]) g.box(0, -1, s, 0.09, 1, 0.09, 0, glass);
  });
  const load = part(jib, "Suspended truss", (g) => {
    g.box(0, -0.52, 0, 8, 0.52, 2.52, 0, stripe);
    for (const x of [-4, 4]) g.line([0, 1, 0], [x, 0, 0], 0xffb66b);
  });
  const shard = part(root, "Unresolved geometry", (g) => {
    for (let i = -6; i <= 6; i++) {
      g.box(Math.sin(i * 16) * 2, i * 1.9, 0, 21 - Math.abs(i) * 2, 1.3, 14 - Math.abs(i), i * 0.08, hot);
      g.line([-15, i * 2, 0], [10, i * 2, 0], 0xff628b);
    }
  });
  const geo = new T.BufferGeometry(),
    xyz = new T.Float32BufferAttribute(new Float32Array(1800 * 3), 3);
  geo.setAttribute("position", xyz);
  const sparks = new T.Points(geo, new T.PointsMaterial({ color: 0xff9965, size: 0.47 }));
  sparks.frustumCulled = false;
  root.add(sparks);
  let watching = false,
    ambient = 56;
  function move(t) {
    const chapter = chapters.findLastIndex(([s]) => s <= t);
    const built = Math.min(storeys, Math.max(0, (t - 6) / 1.65));
    const impact = t - 73;
    const height = 5 * built;
    const fallen = 1 - smooth(t, 73, 80);
    const top = height * fallen;
    floors.forEach((obj, i) => {
      const elapsed = Math.max(0, impact - (storeys - i - 1) * 0.115);
      const fall = 4.905 * elapsed ** 2;
      const fault = (smooth(t, 64, 69) - smooth(t, 72, 73)) * Math.sin(t * 8 + i) * 0.6;
      obj.visible = built > i && fall < 5 * (i + 1);
      cladding[i].visible = t > 37 + i * 0.65 && elapsed === 0;
      obj.scale.y = Math.min(1, Math.max(0.001, built - i));
      obj.position.set(fault + Math.sin(i * 57) * elapsed * 2.4, 5 * i - fall, Math.cos(i * 8) * elapsed * 2);
      obj.rotation.set(elapsed * 0.13, elapsed * Math.sin(i) * 0.34, elapsed * Math.cos(i) * 0.1);
    });
    const mast = 16 + top;
    crane.position.set(-13, 0, 0);
    crane.scale.y = mast;
    jib.position.set(-13, mast, 0);
    const lift = built % 1;
    jib.rotation.y =
      t < 45.6
        ? 1.14 * (1 - smooth(lift, 0.16, 0.53) + smooth(lift, 0.76, 1))
        : 1.14 + smooth(t, 45.6, 53) * 0.31;
    cable.position.x = 13;
    cable.scale.y =
      6 +
      9 *
        (1 -
          smooth(lift, 0, 0.2) +
          smooth(lift, 0.51, 0.68) -
          smooth(lift, 0.68, 0.83) +
          smooth(lift, 0.89, 1));
    load.position.set(13, -cable.scale.y, 0);
    cable.visible = t >= 6 && t < 45.6;
    load.visible = cable.visible && lift < 0.68;
    shard.visible = t >= 68 && impact < 0.85;
    shard.position.set(
      6 * (73 - t),
      132 + 4.905 * (16 - (t - 69) ** 2) - Math.max(0, impact) * 64,
      2 * (t - 73),
    );
    shard.rotation.set(t * 0.44, t * 1.3, 0.47);
    shard.scale.setScalar(smooth(t, 68, 69) * (1 - smooth(impact, 0, 0.85)));
    sparks.visible = t >= 73 && t < 89;
    if (sparks.visible) {
      for (let i = 0; i < xyz.count; i++) {
        const delay = (i % 90) / 34,
          dt = Math.max(0, impact - delay),
          r = 3 + Math.min(dt, 4) * (i % 11) * 0.64;
        const collect = smooth(t, 80 + (i % 32) * 0.13, 84 + (i % 32) * 0.15);
        const y = Math.max(0.6, 120 - delay * 42 + dt * (i % 17) - 4.905 * dt * dt);
        xyz.setXYZ(
          i,
          Math.sin(i * 9) * r * (1 - collect),
          y * (1 - collect) + 2 * collect,
          Math.cos(i * 9) * r * (1 - collect) + 11.8 * collect,
        );
      }
      xyz.needsUpdate = true;
    }
    return {
      chapter,
      status:
        t < 6
          ? "Anchoring piles"
          : t < 46
            ? "Floor " + Math.max(1, Math.ceil(built)) + " / " + storeys
            : t < 53
              ? "Sealing floors"
              : t < 64
                ? "24 floors online"
                : t < 73
                  ? "Signal lost  ·  Roof"
                  : t < 82
                    ? "Structure offline"
                    : "Reclaiming fragments",
    };
  }
  function step(seconds, eye) {
    ambient = seconds === 0 ? 56 : siteTime(epoch + seconds);
    if (watching) return;
    root.visible = !eye || Math.hypot(eye.x - root.position.x, eye.z - root.position.z) < 4900;
    if (root.visible) move(ambient);
  }
  const journey = {
    code: "R24",
    name: "Rebuild",
    duration: 90,
    chapters,
    set(t) {
      watching = true;
      root.visible = true;
      return move(t);
    },
    release() {
      watching = false;
      move(ambient);
    },
    follow(t, aspect = 1.5) {
      const height = 120 * smooth(t, 3, 47) * (1 - smooth(t, 74, 83));
      const approach = smooth(t, 63, 69) - smooth(t, 73, 77);
      return {
        x: root.position.x,
        y: p.y + 11 + height * 0.53 + approach * 33,
        z: root.position.z,
        heading: -p.angle + Math.PI + 0.28 + 0.37 * Math.sin(t * 0.08),
        polar: 1.16 + 0.2 * smooth(t, 7, 36),
        radius: (53 + height * 0.82 + approach * 68) * Math.max(1, 0.75 / aspect),
      };
    },
  };
  step(0);
  return { root, step, journey, floors, shard, sparks };
}
