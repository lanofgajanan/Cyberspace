import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
const steel = [0x122536, 0x6592a1],
  amber = [0xbb5928, 0xffce79],
  mint = [0x3ba39e, 0xabffed];
const mix = T.MathUtils.smoothstep;
function piece(root, draw) {
  const group = new T.Group(),
    g = batch(group, true);
  draw(g);
  g.finish();
  root.add(group);
  return group;
}
export function buildAtrium() {
  const root = new T.Group();
  root.name = "North tower services";
  const cabin = piece(root, (g) => {
    g.box(0, -0.45, 0, 12, 0.6, 12, 0, steel);
    g.box(0, 7.5, 0, 12, 0.6, 12, 0, steel);
    for (const s of [-1, 1]) {
      for (const x of [-5.84, 5.84]) {
        g.box(x, 0, s * 5.8, 0.32, 7.6, 0.32, 0, amber);
        g.box(x, 0.18, s * 5.8, 0.35, 7, 0.35, 0, mint);
      }
      g.box(s * 5.88, 1.3, 0, 0.2, 0.14, 11.6, 0, mint);
      for (let j = -5; j <= 5; j++) g.box(s * 5.88, 0.14, j, 0.08, 1.2, 0.09, 0, steel);
      g.box(s * 4, 0.19, 0, 0.09, 0.05, 11.9, 0, amber);
      g.box(s * 4, 7.39, 0, 0.2, 0.09, 11.9, 0, mint);
    }
    g.box(0, 0.14, -5.94, 12, 7.5, 0.2, 0, steel, 4);
    g.box(0, 1.25, -5.75, 9.5, 4, 0.22, 0, steel);
    for (const y of [1.26, 5.15]) g.box(0, y, -5.6, 9.5, 0.08, 0.12, 0, amber);
    for (const y of [2.75, 3.64]) g.box(0, y, -5.54, 0.22, 0.22, 0.12, 0, mint);
    g.box(0, 6.6, 5.93, 11.7, 0.18, 0.2, 0, mint);
  });
  // Local wall time belongs to the visitor. It never follows the lighting cycle.
  const clockGeometry = new T.BoxGeometry(1, 1, 0.1);
  const digits = new T.InstancedMesh(clockGeometry, new T.MeshBasicMaterial({ color: 0x93fff4 }), 28);
  digits.frustumCulled = false;
  cabin.add(digits);
  let previousMinute = -1;
  function clock(date) {
    const minute = date.getHours() * 60 + date.getMinutes();
    if (previousMinute === minute) return;
    previousMinute = minute;
    const values = [
      Math.floor(date.getHours() / 10),
      date.getHours() % 10,
      Math.floor(date.getMinutes() / 10),
      date.getMinutes() % 10,
    ];
    const segments = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
    const layout = [
      [0, 1],
      [0.57, 0.5],
      [0.57, -0.5],
      [0, -1],
      [-0.57, -0.5],
      [-0.57, 0.5],
      [0, 0],
    ];
    let index = 0;
    values.forEach((d, i) =>
      layout.forEach(([x, y], j) => {
        if (!(segments[d] & (1 << j))) return;
        const transform = new T.Matrix4().makeScale(x ? 0.16 : 1.12, x ? 0.96 : 0.16, 1);
        transform.setPosition([-3, -1.23, 1.23, 3][i] + x, 3.26 + y, -5.49);
        digits.setMatrixAt(index++, transform);
      }),
    );
    digits.count = index;
    digits.instanceMatrix.needsUpdate = true;
  }
  const gates = [-1, 1].map((s) =>
    piece(cabin, (g) => {
      for (let i = 0; i < 4; i++) g.box(i * 1.42 * s, 0.17, 5.86, 0.085, 6.4, 0.12, 0, steel);
      g.box(2.86 * s, 1.3, 5.86, 5.72, 0.09, 0.14, 0, amber);
      g.box(2.86 * s, 0.2, 5.86, 5.72, 0.11, 0.14, 0, mint);
    }),
  );
  // Each gondola has a winch pair and a traveling brush on the glass side.
  const cleaners = [-63, -38, 43, 71].map((x) => {
    const gondola = piece(root, (g) => {
      g.box(0, 0, 0, 9, 0.68, 2.8, 0, amber);
      g.box(0, 0.68, 1.34, 9, 1, 0.18, 0, steel, 2);
      g.box(0, 1.7, 1.34, 9, 0.14, 0.24, 0, mint);
      for (const s of [-1, 1]) g.box(4 * s, 0, 0, 0.4, 2.6, 1.5, 0, steel);
    });
    const brush = piece(gondola, (g) => g.box(0, 0.9, -1.44, 2.2, 1.8, 0.32, 0, mint, 4));
    const line = piece(root, (g) => {
      for (const s of [-1, 1]) g.box(4 * s, 0, 0, 0.08, 1, 0.08, 0, steel);
    });
    return { x, gondola, brush, line };
  });
  const chapters = [
    [0, "Garden walk"],
    [7, "Reception"],
    [14, "Boarding"],
    [20, "Terrace"],
    [26, "Window crews"],
    [36, "Skyline"],
    [44, "Lookout"],
  ];
  let watching = false,
    last = 0;
  function place(t) {
    const u = mix(t, 19, 43);
    cabin.position.set(0, 230 + 920 * u, -436);
    const closed = mix(t, 17, 18.7) - mix(t, 43, 44);
    gates.forEach((g, i) => {
      g.scale.x = 0.09 + 0.91 * closed;
      g.position.x = (i ? 1 : -1) * 5.7 * (1 - g.scale.x);
    });
    return {
      chapter: chapters.findLastIndex(([at]) => at <= t),
      status:
        Math.round(cabin.position.y) +
        " m  ·  " +
        (t < 19 ? (t < 8 ? "Garden entrance" : "Local time aboard") : t < 43 ? "Ascending" : "Roof walk"),
    };
  }
  function step(t, eye) {
    last = t;
    root.visible = watching || !eye || Math.hypot(eye.x, eye.z + 520) < 3500;
    if (!root.visible) return;
    clock(new Date());
    if (!watching) place(53 - Math.abs((t % 106) - 53));
    for (const [i, { x, gondola, brush, line }] of cleaners.entries()) {
      const y =
        i === 0 ? 718 + 14 * Math.sin(0.14 * t) : 1125 - 811 * (0.5 + 0.5 * Math.sin(t * 0.022 + i * 1.61));
      gondola.position.set(x, y, -446.46);
      line.position.copy(gondola.position);
      line.scale.y = 1150 - y;
      brush.position.x = 2.7 * Math.sin(t * 0.8 + i);
    }
  }
  const journey = {
    code: "N01",
    name: "North tower",
    duration: 53,
    chapters,
    set(t) {
      watching = true;
      root.visible = true;
      clock(new Date());
      return place(t);
    },
    release() {
      digits.scale.x = 1;
      watching = false;
      step(last);
    },
    follow(t, aspect = 1.5) {
      const portrait = 1 - mix(aspect, 0.5, 1.45);
      digits.scale.x = 1 - 0.44 * portrait;
      const turn = mix(t, 11.6, 17);
      const heading =
        Math.PI * turn +
        0.035 * (1 - portrait) * Math.sin(t * 0.69) +
        0.46 * (mix(t, 24, 29) - mix(t, 31, 36));
      const polar = 1.63 - 0.18 * turn - 0.17 * mix(t, 21, 34) - 0.94 * mix(t, 46, 53);
      const radius = 6;
      const z =
        -392 -
        (45 - 4.3 * portrait) * mix(t, 0, 13) -
        4.3 * portrait * mix(t, 14, 18) +
        28.4 * mix(t, 44, 53);
      const height = cabin.position.y + 3.1;
      return {
        x: -radius * Math.sin(heading) * Math.sin(polar),
        y: height - radius * Math.cos(polar),
        z: z - radius * Math.cos(heading) * Math.sin(polar),
        heading,
        polar,
        radius,
      };
    },
  };
  step(0);
  return { root, cabin, step, journey };
}
