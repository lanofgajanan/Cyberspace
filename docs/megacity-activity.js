import * as T from "../map/vendor/three.js";
import { rivers } from "../js/cities/megacity-terrain.js";
import { batch, street, towers } from "./megacity-models.js";

const steel = [0x122833, 0x71abb9],
  glass = [0x073744, 0x5fcdde],
  orange = [0xb44d1e, 0xffad5c],
  mint = [0x55ebd8, 0xcffff9],
  white = [0x8bafb8, 0xdfeffc],
  amber = [0xffab42, 0xffe5af];
const vec = (x, z) => new T.Vector3(x, 0, z);
const tau = 2 * Math.PI;

// Each service runs on two lanes with a turning basin at either end.
// Offset from the survey line, never the outside bank of a tight bend.
function circuit(id, start, end, width) {
  const river = rivers[id];
  const points = [];
  for (const side of [1, -1]) {
    const last = side > 0 ? end : start;
    for (let i = side > 0 ? start : end; ; i += side) {
      const p = river[i],
        a = river[i - 1],
        b = river[i + 1];
      const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
      points.push(vec(p[0] - side * width * Math.sin(dir), p[1] + side * width * Math.cos(dir)));
      if (i === last) {
        for (let k = 1; k < 8; k++) {
          const angle = dir + Math.PI / 2 - (k * Math.PI) / 8;
          points.push(vec(p[0] + side * width * Math.cos(angle), p[1] + side * width * Math.sin(angle)));
        }
        break;
      }
    }
  }
  const curve = new T.CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = points.length * 10;
  return curve;
}

export function shippingLanes() {
  return [
    circuit(0, 68, 94, 78), // Ferry Reach
    circuit(0, 37, 65, 58),
    circuit(0, 10, 33, 75),
    circuit(0, 99, 124, 72),
    circuit(0, 131, 176, 65),
    circuit(1, 54, 91, 55),
    circuit(1, 98, 124, 48),
    circuit(1, 15, 49, 40),
  ];
}

function vessel(ferry) {
  const hull = new T.Group();
  const g = batch(hull, true);
  // Bevel the bow and taper the waterline. Forward is local +X.
  const deck = [
    [-17, -5.4],
    [10, -5.4],
    [15, -3.8],
    [19, -0.95],
    [19, 0.95],
    [15, 3.8],
    [10, 5.4],
    [-17, 5.4],
  ];
  const rim = deck.map(([x, z]) => [x, 2.35, z]);
  const keel = deck.map(([x, z]) => [x * 0.89, -0.6, z * 0.76]);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    g.quad(rim[i], rim[j], keel[j], keel[i], 0x173648);
    g.quad(rim[i], rim[j], [0, 2.35, 0], [0, 2.35, 0], 0x193441);
    g.line(rim[i], rim[j], 0xadf7ff);
    g.line(rim[i], keel[i], 0x589db2);
    g.line(
      rim[i].map((v, k) => v * 0.64 + keel[i][k] * 0.36),
      rim[j].map((v, k) => v * 0.64 + keel[j][k] * 0.36),
      0xfea755,
    );
  }
  const cabin = ferry ? 6 : -11;
  g.box(cabin, 2.35, 0, 8, 4.1, 7.5, 0, steel);
  g.box(cabin, 6.45, 0, 8.35, 0.32, 7.9, 0, white);
  g.box(cabin + 4.04, 4.75, 0, 0.09, 1.26, 6.84, 0, glass);
  for (let i = -2; i <= 2; i++) g.box(cabin + 4.12, 4.7, i * 1.38, 0.07, 1.24, 0.09, 0, white);
  g.box(cabin - 2, 6.76, 0, 0.21, 3.9, 0.21, 0, steel);
  g.box(cabin - 2, 10.66, 0, 0.34, 0.35, 0.34, 0, amber);
  g.box(cabin - 2, 9.14, 0, 0.27, 0.12, 3.5, 0, white);
  for (const s of [-1, 1]) {
    g.box(cabin, 4.78, s * 3.79, 7.8, 1.12, 0.13, 0, glass);
    g.box(cabin, 6.84, s * 3.48, 1.5, 0.31, 0.31, 0, s > 0 ? mint : [0xff4c35, 0xffb99e]);
    g.box(-17.07, 1.81, 3.64 * s, 0.18, 0.32, 1.58, 0, amber);
    g.box(14.9, 2.48, s * 2.6, 0.68, 0.36, 0.8, 0, mint);
    for (let i = -16; i <= 11; i += 3) g.box(i, 2.36, s * 5.21, 0.08, 0.88, 0.08, 0, white);
    g.line([-16, 3.24, s * 5.21], [11, 3.24, s * 5.21], 0xabf8ff);
    g.box(-14, 0, 3 * s, 6, 1.38, 1.64, 0, steel);
    if (!ferry)
      for (let i = 0; i < 3; i++) {
        const x = -3.9 + i * 6.08;
        g.box(x, 2.35, s * 2, 5.9, 3.22, 3.76, 0, (i === 1) === s > 0 ? orange : glass);
        for (let k = -2; k <= 2; k++) g.box(x + k, 2.61, s * 3.91, 0.09, 2.7, 0.09, 0, steel);
      }
  }
  if (ferry) {
    g.box(-7, 2.38, 0, 17, 3.06, 8.66, 0, steel);
    g.box(-7, 5.45, 0, 17.7, 0.38, 9.17, 0, orange);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++)
        g.box(-14.45 + i * 1.65, 3.34, 4.37 * s, 1.34, 1.56, 0.09, 0, i % 4 ? amber : glass);
      g.box(-6.9, 5.97, s * 2.9, 15.7, 0.34, 0.56, 0, glass);
      g.box(-7, 2.64, s * 4.39, 16.8, 0.17, 0.09, 0, mint);
    }
    // Vent banks, a raised escape hatch and life rings on both rails.
    for (const x of [-11.5, -5]) {
      g.box(x, 5.86, 0, 4.6, 0.35, 3.84, 0, steel);
      for (let k = -3; k <= 3; k++) g.box(x + k * 0.55, 6.22, 0, 0.23, 0.07, 3.2, 0, glass);
    }
    g.box(-0.46, 5.86, 0, 2.9, 0.18, 2.93, 0, white);
    for (const s of [-1, 1]) {
      for (const x of [-12, 2, 8]) {
        g.path(
          Array.from({ length: 21 }, (_, i) => [
            x + 0.54 * Math.cos((i * tau) / 20),
            3.02 + 0.54 * Math.sin((i * tau) / 20),
            s * 5.28,
          ]),
          0xff9037,
        );
        g.box(x, 3.44, s * 5.29, 0.26, 0.21, 0.13, 0, white);
      }
    }
    for (let i = -1; i <= 1; i++) g.box(-15.54, 3.34, i * 2.45, 0.1, 1.6, 2.1, 0, amber);
  }
  // Small angular wakes stay with the hull. The lead boat also leaves
  // two long trails that remember its actual path around each bend.
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const stripe = [];
      for (let i = 0; i <= 12; i++)
        stripe.push([
          13 - i * 3,
          0.32 + k * 0.04,
          s * (5 + k * 0.62 + Math.sqrt(i) * 1.32 + 0.38 * Math.sin(i)),
        ]);
      g.path(stripe, k === 0 ? 0x8aede3 : 0x328295);
    }
  g.finish();
  return hull;
}

// Ducted lift fans and navigation lamps share the same mesh on all probes.
export function probe(lead = false) {
  const drone = new T.Group(),
    g = batch(drone, true);
  g.box(0, -0.46, 0, 3.8, 0.98, 1.96, 0, steel);
  g.box(0.16, 0.52, 0, 2.6, 0.31, 1.64, 0, orange);
  g.box(-0.25, 0.84, 0, 1.46, 0.12, 1.28, 0, steel);
  for (let j = -2; j <= 2; j++) g.box(-0.25 + j * 0.27, 0.965, 0, 0.08, 0.05, 1.01, 0, glass);
  for (const s of [-1, 1]) {
    g.box(-0.28, -0.18, s * 1.02, 2.54, 0.45, 0.13, 0, glass);
    for (let i = 0; i < 4; i++) g.box(-1.26 + i * 0.36, -0.14, s * 1.11, 0.18, 0.36, 0.06, 0, white);
    g.box(0.93, -0.22, s * 1.08, 0.3, 0.61, 0.16, 0, orange);
    g.box(0.62, -0.36, s * 0.98, 0.26, 0.84, 0.19, 0, mint);
    g.box(0.32, -0.83, s * 0.61, 0.62, 0.28, 0.21, 0, mint);
    g.box(0.32, -0.76, s * 0.74, 0.29, 0.15, 0.09, 0, white);
  }
  for (const z of [-0.98, 0.98]) g.box(-1.44, -0.89, z, 0.23, 0.44, 0.27, 0, steel);
  g.box(-1.52, -0.98, 0, 1.26, 0.17, 2.45, 0, steel);
  g.box(1.98, -0.2, 0, 0.23, 0.39, 1.68, 0, mint);
  g.box(-1.96, -0.15, 0, 0.21, 0.25, 1.31, 0, amber);
  g.box(0, -0.96, 0, 1.57, 0.5, 1.04, 0, glass);
  for (const x of [-1.81, 1.81])
    for (const z of [-2.12, 2.12]) {
      g.box(x * 0.82, 0.02, z * 0.65, 0.31, 0.23, 1.37, 0.3 * Math.sign(-x * z), steel);
      for (const h of [0, 0.22])
        g.path(
          Array.from({ length: 25 }, (_, i) => [
            x + 1.06 * Math.cos((i * tau) / 24),
            h,
            z + 1.06 * Math.sin((i * tau) / 24),
          ]),
          h ? 0xb3ffff : 0x478394,
        );
      g.box(x, -0.08, z, 0.35, 0.42, 0.35, 0, orange);
      const fan = lead ? new T.Group() : drone;
      if (lead) {
        fan.position.set(x, 0, z);
        fan.name = "Rotor";
        drone.add(fan);
      }
      const blades = lead ? batch(fan, true) : g;
      for (let k = 0; k < 3; k++) {
        const a = (k * tau) / 3;
        if (lead) blades.box(0.55 * Math.cos(a), 0.11, 0.55 * Math.sin(a), 0.85, 0.04, 0.15, a, white);
        else g.line([x, 0.14, z], [x + Math.cos(a), 0.14, z + Math.sin(a)], 0x77bfca);
      }
      if (lead) blades.finish();
      g.box(x, 0.17, z + Math.sign(z), 0.52, 0.14, 0.16, 0, x < 0 ? amber : mint);
    }
  g.finish();
  return drone;
}

function glowTrail(count, color) {
  const geo = new T.BufferGeometry();
  const attr = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute("position", attr);
  const colors = [];
  for (let i = 0; i < count; i++)
    colors.push(...new T.Color(color).multiplyScalar((1 - i / count) ** 1.45).toArray());
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const trail = new T.Line(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  trail.frustumCulled = false;
  return trail;
}

export function buildActivity(growth) {
  const root = new T.Group();
  root.name = "Water and air traffic";
  const fleet = [],
    probes = [],
    templates = [vessel(true), vessel(false)];
  const lanes = shippingLanes();
  for (const [j, path] of lanes.entries()) {
    const length = path.getLength(),
      count = Math.ceil(length / 1340);
    for (let k = 0; k < count; k++) {
      const boat = templates[(k + j) % 2].clone();
      const offset = (j === 0 ? 1700 : 100 + j * 173) + (k * length) / count;
      boat.name = (k + j) % 2 ? "Container lighter" : "River ferry";
      root.add(boat);
      const wake = k === 0 && j === 0 ? [-1, 1].map(() => glowTrail(40, 0x8efbf7)) : [];
      if (wake.length) root.add(...wake);
      fleet.push({ boat, path, length, offset, speed: j % 2 ? 10 : 13, wake });
    }
  }
  const model = probe();
  function patrol(x, z, radius, height, amplitude, phase, tower) {
    const drone = probes.length ? model.clone() : probe(true);
    drone.name = tower ? "Facade survey" : "Roof patrol";
    const trail = glowTrail(22, 0xff9a54);
    root.add(drone, trail);
    probes.push({ drone, trail, x, z, radius, height, amplitude, phase, tower });
  }
  towers.forEach((a, i) =>
    patrol(Math.cos(a) * 520, Math.sin(a) * 520, 150, street + 510, 126, 1.48 + i * 2.3, true),
  );
  // Route a patrol above the tallest roof in each local group.
  for (const [x, z] of [
    [-3920, -540],
    [2500, 3650],
    [6520, -4890],
    [-6700, 2740],
    [-3500, 1210],
    [1670, 1600],
    [-1430, -1820],
    [4400, 820],
  ]) {
    let ceiling = 0;
    for (const b of growth.buildings)
      if ((x - b.x) ** 2 + (z - b.z) ** 2 < 410 ** 2) ceiling = Math.max(ceiling, b.y + b.h);
    if (ceiling) patrol(x, z, 222, ceiling + 48, 19, x * 0.023, false);
  }
  const survey = probes[0];
  const rotors = survey.drone.children.filter((c) => c.name === "Rotor");
  const scan = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0x80ffef, transparent: true, opacity: 0.62 }),
  );
  const rays = new T.BufferAttribute(new Float32Array(18), 3);
  scan.geometry.setAttribute("position", rays);
  scan.frustumCulled = false;
  root.add(scan);
  // A faint moving sheet and a bright contact line meet the facade.
  const sheet = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      color: 0x2ef8de,
      transparent: true,
      opacity: 0.09,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sheet.geometry.setAttribute("position", rays);
  sheet.geometry.setIndex([0, 1, 3]);
  sheet.frustumCulled = false;
  root.add(sheet);
  const point = new T.Vector3(),
    dir = new T.Vector3();
  function step(seconds, eye, level = 1) {
    const rangeSquared = [2400, 3700, 5200, 6900, 8800][level] ** 2;
    for (const [i, { boat, path, length, offset, speed, wake }] of fleet.entries()) {
      const distance = offset + seconds * speed;
      const fraction = (m) => (((m % length) + length) % length) / length;
      const u = fraction(distance);
      path.getPointAt(u, point);
      boat.visible = i === 0 || !eye || eye.distanceToSquared(point) < rangeSquared;
      if (!boat.visible) continue;
      path.getTangentAt(u, dir);
      boat.position.copy(point);
      boat.position.y = 0.1 * Math.sin(seconds * 1.8 + i);
      boat.rotation.set(
        0.012 * Math.sin(seconds + i),
        -Math.atan2(dir.z, dir.x),
        0.008 * Math.sin(seconds * 1.7 + i),
        "YXZ",
      );
      for (const [side, line] of wake.entries()) {
        const attr = line.geometry.attributes.position;
        for (let k = 0; k < attr.count; k++) {
          const w = fraction(distance - 16 - k * 1.85);
          path.getPointAt(w, point);
          path.getTangentAt(w, dir);
          const v = (side ? 1 : -1) * (3.5 + k * 0.28 + 0.46 * Math.sin(k * 0.83 - seconds * 4));
          attr.setXYZ(k, point.x - dir.z * v, 0.28, point.z + dir.x * v);
        }
        attr.needsUpdate = true;
      }
    }
    for (const [i, p] of probes.entries()) {
      const { drone, trail, x, z, radius, height, amplitude, phase, tower } = p;
      const speed = tower ? 0.094 : 0.121;
      const angle = phase + seconds * speed;
      const altitude = (t) =>
        height + amplitude * Math.sin(t * 0.077 + phase) + Math.sin(t * 1.6 + phase) * 0.5;
      drone.position.set(x + radius * Math.cos(angle), altitude(seconds), z + radius * Math.sin(angle));
      drone.rotation.set(-0.09, -angle - Math.PI / 2, 0.049 * Math.sin(seconds * 0.77 + phase), "YXZ");
      drone.visible = trail.visible =
        i === 0 || !eye || eye.distanceToSquared(drone.position) < (level ? 3700 : 1700) ** 2;
      if (!drone.visible) continue;
      const attr = trail.geometry.attributes.position;
      for (let k = 0; k < attr.count; k++) {
        const dt = k * 0.072 + 0.12,
          a = angle - dt * speed;
        attr.setXYZ(k, x + radius * Math.cos(a), altitude(seconds - dt), z + radius * Math.sin(a));
      }
      attr.needsUpdate = true;
    }
    for (const [i, rotor] of rotors.entries())
      rotor.rotation.y = (i === 0 || i === 3 ? 1 : -1) * seconds * 13.7;
    const p = survey.drone.position;
    const dx = p.x - survey.x,
      dz = p.z - survey.z;
    const wall = 1 / Math.max(Math.abs(dx) / 90.5, Math.abs(dz) / 72);
    for (const [i, h] of [-4, 4].entries()) {
      rays.setXYZ(2 * i, p.x, p.y - 0.87, p.z);
      rays.setXYZ(
        2 * i + 1,
        survey.x + dx * wall,
        p.y + h + 6 * Math.sin(seconds * 1.7),
        survey.z + dz * wall,
      );
    }
    rays.copyAt(4, rays, 1);
    rays.copyAt(5, rays, 3);
    rays.needsUpdate = true;
  }
  function focus(id, aspect = 1.5) {
    const ferry = id === "ferry";
    const { position: p, rotation } = ferry ? fleet[0].boat : survey.drone;
    const heading = ferry ? rotation.y - 1.01 : rotation.y + Math.PI + 0.81;
    return {
      x: p.x,
      y: p.y + (ferry ? 3 : 0),
      z: p.z,
      heading,
      polar: ferry ? 1.21 : 1.34,
      radius: (ferry ? 61 : 18) * Math.max(1, Math.min(1.74, 1 / aspect)),
    };
  }
  step(0, null, 1);
  return { root, step, focus, fleet, probes };
}
