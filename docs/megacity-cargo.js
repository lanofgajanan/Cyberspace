import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { cargoClock, wagon, wagonOffset, relayM, carrierStart, smooth } from "../js/cities/megacity-cargo.js";

const steel = [0x102b37, 0x5a97a6],
  signal = [0x098a89, 0x62fff1],
  ink = [0x021018, 0x2a5362],
  gold = [0xb7491f, 0xffab53],
  ice = [0x8efaf2, 0xe6fff8];
const V = (x, y, z) => new T.Vector3(x, y, z);
function part(parent, name, draw) {
  const group = new T.Group();
  group.name = name;
  const g = batch(group, true);
  draw(g);
  g.finish();
  parent.add(group);
  return group;
}
function local(group, pos, angle = 0, pitch = 0) {
  group.position.copy(pos);
  group.rotation.set(0, -angle, pitch, "YXZ");
  return group;
}
function dockPose(p, side) {
  const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, -p.angle, p.pitch, "YXZ"));
  const at = (x, y, z) =>
    V(x, y, z * side)
      .applyQuaternion(rotation)
      .add(V(p.x, p.y + 0.04, p.z));
  return { at, rotation, p };
}

// Mark the actual 3.95 m road case. Both ends, both sides and the roof
// carry a mint double stripe and the same pixel shipment number.
function markCase(parent) {
  part(parent, "C27 seal", (g) => {
    for (const side of [-1, 1]) {
      g.box(0, 0.29, side * 1.21, 3.94, 1.26, 0.08, 0, ink);
      g.box(side * 2.057, 0.29, 0, 0.08, 1.26, 2.18, 0, ink);
      for (const d of [-1.52, -1.24]) {
        g.box(d, 0.02, side * 1.27, 0.13, 1.8, 0.05, 0, ice);
        g.box(d, 1.88, 0, 0.13, 0.06, 2.6, 0, ice);
      }
    }
    const digits = [
      [7, 1, 7, 4, 7],
      [7, 1, 2, 2, 2],
    ];
    for (let i = 0; i < 2; i++)
      digits[i].forEach((row, j) => {
        for (let k = 0; k < 3; k++)
          if (row & (4 >> k)) {
            const x = (4 * i + k - 3) * 0.192,
              y = 0.92 + (2 - j) * 0.191;
            for (const side of [-1, 1]) {
              g.box(side * x, y - 0.08, side * 1.265, 0.161, 0.16, 0.034, 0, ice);
              g.box(side * 2.115, y - 0.08, -side * x, 0.032, 0.16, 0.161, 0, ice);
            }
            g.box(x, 1.853, (j - 2) * 0.2, 0.167, 0.051, 0.167, 0, ink);
          }
      });
    for (let j = 0; j < 5; j++) g.box(1.05 + j * 0.15, 0.5, 1.27, 0.07, j % 2 ? 0.55 : 0.79, 0.03, 0, signal);
  });
}

function equipment(root, source, rail, inlet, outlet) {
  const press = part(root, "Geometry press", (g) => {
    // Two coils draw raw points up from below the roller bed. Their
    // channels turn inwards and converge at the container's roof port.
    for (const side of [-1, 1]) {
      const x = side * 3.45;
      g.box(x, 0, 0, 1.84, 0.36, 1.84, 0, steel);
      for (let i = 0; i < 12; i++) {
        const y = 0.44 + i * 0.35;
        g.path(
          Array.from({ length: 33 }, (_, j) => [
            x + 0.72 * Math.cos((j * Math.PI) / 16),
            y,
            0.72 * Math.sin((j * Math.PI) / 16),
          ]),
          i % 3 ? 0x286575 : 0x73ffe2,
        );
      }
      for (const k of [-1, 1]) {
        g.box(x, -0.12, k * 0.82, 0.13, 4.7, 0.13, 0, steel);
        g.box(x, 4.57, k * 0.82, 0.2, 0.2, 0.2, 0, gold);
      }
    }
  });
  press.position.copy(source);
  const particles = new Float32Array(560 * 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(particles, 3));
  const cloud = new T.Points(
    geometry,
    new T.PointsMaterial({ color: 0x7effe9, size: 0.068, transparent: true }),
  );
  cloud.frustumCulled = false;
  press.add(cloud);

  const terminal = inlet.at(0, 1.17, 10);
  const top = rail.y + 19;
  const crane = part(root, "Overhead transfer", (g) => {
    const x = terminal.x - rail.x,
      z = terminal.z - rail.z;
    const angle = Math.atan2(z, x),
      length = Math.hypot(x, z);
    for (const s of [-1, 1]) {
      const u = -s * 2.2 * Math.sin(angle),
        v = s * 2.2 * Math.cos(angle);
      g.box(x / 2 + u, 0, z / 2 + v, length + 9, 0.66, 0.51, angle, steel);
      g.line([u, 0, v], [x + u, 0, z + v], 0x88fff4);
    }
    for (let i = 0; i <= 24; i++) {
      g.box((x * i) / 24, 0.66, (z * i) / 24, 0.3, 0.34, 5.2, angle, i % 4 ? steel : gold);
    }
    for (const side of [-1, 1]) {
      g.box(
        -side * 5 * Math.sin(rail.angle),
        -22,
        side * 5 * Math.cos(rail.angle),
        0.8,
        23,
        0.85,
        rail.angle,
        steel,
      );
    }
    g.box(0, 1, 0, 1.4, 0.76, 11, rail.angle, gold);
  });
  crane.position.set(rail.x, top, rail.z);
  const trolley = part(root, "Cable carriage", (g) => {
    g.box(0, -1, 0, 5.9, 1.05, 3.15, 0, steel);
    for (const s of [-1, 1]) g.box(0, -0.9, s * 1.6, 4.6, 0.32, 0.12, 0, signal);
  });
  const cables = part(root, "Lift lines", (g) => {
    for (const s of [-1, 1]) for (const v of [-1, 1]) g.box(s * 1.45, 0, v * 0.87, 0.045, 1, 0.045, 0, ice);
  });
  const clamp = part(root, "Locking head", (g) => {
    g.box(0, 0, 0, 3.97, 0.26, 2.25, 0, steel);
    for (const s of [-1, 1]) g.box(s * 1.76, 0, 0, 0.2, 0.35, 2.27, 0, gold);
  });
  for (const [dock, side] of [
    [inlet, -1],
    [outlet, 1],
  ]) {
    const tower = part(root, side === 1 ? "Construction berth" : "Lift tower", (g) => {
      for (let i = 0; i < 16; i++)
        g.box(0, 0.91, side * (5.96 + i * 0.32), 4.7, 0.26, 0.23, 0, i % 4 ? steel : gold);
      g.box(0, -3, side * 9, 5.9, 3.9, 4.2, 0, steel);
      const height = side === 1 ? 48 : top - terminal.y;
      for (const k of [-1, 1])
        for (const j of [-1, 1]) {
          const x = k * 2.95,
            z = side * 10 + j * 1.98;
          g.box(x, -2, z, 0.35, height + 3, 0.35, 0, steel);
          for (let y = 0; y < height - 9; y += 9) {
            g.line([x, y, z], [x, y + 9, side * 10 - j * 1.98], 0x668c98);
            g.box(x, y, z, 0.43, 0.38, 0.43, 0, gold);
          }
        }
      if (side === 1) {
        // The receiving lift adjoins a half-built, open steel frame.
        for (const x of [-11, -3.4, 3.4, 11])
          for (const z of [13, 21]) {
            g.box(x, -8, z, 0.46, 60, 0.46, 0, steel);
            for (let y = 0; y <= 45; y += 5) g.box(x, y, 17, 0.38, 0.38, 8, 0, gold);
          }
        for (let y = 0; y <= 45; y += 5) {
          g.box(0, y, 17, 22, 0.38, 8, 0, steel);
          g.line([-11, y, 13], [11, y, 13], 0xffaa64);
        }
        for (const s of [-1, 1]) g.box(s * 3, 45, 10, 0.54, 0.38, 6, 0, steel);
        g.box(0, 45, 12.66, 6.1, 0.38, 0.62, 0, steel);
        g.box(-6, 0, 16, 1.2, 65, 1.2, 0, gold);
        g.box(0, 63, 13, 32, 1.05, 1.1, 0, gold);
        g.line([-15, 64, 13], [-6, 70, 16], 0xffcf82);
        g.line([-6, 70, 16], [15, 64, 13], 0xffcf82);
        g.box(-6, 64, 16, 0.36, 6, 0.36, 0, steel);
      }
    });
    tower.position.copy(dock.at(0, 0, 0));
    tower.rotation.y = -dock.p.angle;
  }
  const platform = part(root, "Building lift", (g) => {
    g.box(0, -0.28, 0, 5.28, 0.28, 3.25, 0, gold);
    for (const s of [-1, 1]) g.box(0, -0.18, s * 1.67, 5, 0.09, 0.1, 0, ice);
  });
  return { cloud, particles, clamp, cables, trolley, platform, top, terminal };
}

export function buildCargoJourney(freight, delivery) {
  const { line, hoists } = freight;
  const { route, truck, crate } = delivery;
  const timeline = cargoClock(freight, route);
  const root = new T.Group();
  root.name = "C27 / Material route";
  const tracked = crate.clone();
  tracked.name = "C27";
  tracked.visible = true;
  markCase(tracked);
  const hatch = part(tracked, "Fill port", (g) => {
    g.box(0.98, 1.85, 0, 0.57, 0.12, 0.63, 0, steel);
    g.box(0.98, 1.98, 0, 0.36, 0.04, 0.42, 0, signal);
  });
  const sealed = part(tracked, "Assembly locks", (g) => {
    for (const x of [-1.88, 1.88]) {
      g.box(x, 1.89, 0, 0.1, 0.08, 2.52, 0, ice);
      for (const s of [-1, 1]) g.box(x, 0.02, s * 1.27, 0.1, 1.93, 0.065, 0, ice);
    }
  });
  root.add(tracked);
  const flat = freight.train.children[wagon];
  const loader = hoists.find((h) => h.id === 0 && h.wagon === wagon);
  const mill = hoists.find((h) => h.id === 1 && h.wagon === wagon);
  const source = V(line.stations[0].x + wagonOffset, line.stations[0].y + 1.4, line.stations[0].z + 19);
  const inlet = dockPose(route.pose(0), -1),
    outlet = dockPose(route.pose(route.length), 1);
  const relay = line.frame(relayM);
  const eq = equipment(root, source, relay, inlet, outlet);
  const scanner = part(root, "Assembly scanner", (g) => {
    for (const s of [-1, 1]) g.box(0, 0, s * 1.72, 0.13, 2.35, 0.12, 0, signal);
    g.box(0, 2.35, 0, 0.14, 0.11, 3.6, 0, ice);
    for (let i = 0; i < 10; i++) g.line([0, 2.34, -1.46 + i * 0.32], [0, 1.88, -1.46 + i * 0.32], 0x40ffb8);
  });
  const position = tracked.position;
  const arrive = V(relay.x, relay.y, relay.z);
  const relayQ = new T.Quaternion();
  const liftTop = eq.top - 5.4;
  const site = timeline.site;
  const lineY = eq.top - 1;
  function set(seconds) {
    const { t, rail, truck: roadTime, chapter } = timeline.sample(seconds);
    root.visible = true;
    freight.train.visible = true;
    const trainState = freight.move(rail);
    const street = delivery.move(roadTime, true);
    loader.crane.scale.x = 0.4;
    // One persistent mesh owns the shipment. Suppress only its normal
    // stand-ins while this manifest is selected, including on backward seeks.
    flat.children[2].visible = flat.children[3].visible = loader.cargo.visible = false;
    const { cloud, particles, clamp, trolley, cables, platform, terminal } = eq;
    cloud.visible = t < 8;

    cloud.material.opacity = 1 - smooth(7, 8, t);
    hatch.visible = t < 10;
    sealed.visible = t >= 93;
    if (cloud.visible) {
      for (let i = 0; i < particles.length / 3; i++) {
        const phase = (t * 0.44 + i * 0.618) % 1;
        const turn = smooth(0.48, 1, phase),
          side = i % 2 ? 1 : -1;
        const r = (0.28 + (0.32 * ((i * 13) % 71)) / 71) * (1 - turn);
        const a = i * 2.4 + phase * 11;
        particles[3 * i] = side * 3.45 * (1 - turn) + 0.98 * turn + r * Math.cos(a);
        particles[3 * i + 1] =
          0.3 + 4.1 * Math.min(1, phase / 0.5) + 1.25 * Math.sin(turn * Math.PI) - 2.4 * turn;
        particles[3 * i + 2] = r * Math.sin(a);
      }
      cloud.geometry.attributes.position.needsUpdate = true;
    }
    tracked.quaternion.identity();
    if (t < 18) {
      position.copy(loader.cargo.position);
      position.y += 1.4;
      // Keep the hook above the feed until the case is sealed.
      const h = position.y + 1.89 + 7 * (1 - smooth(7.8, 10, t));
      loader.crane.position.y = h;
      loader.crane.scale.y = (loader.f.y + 35 - h) / 34;
    } else if (t < 126) {
      position.set(0, 1.4, 0).applyQuaternion(flat.quaternion).add(flat.position);
      tracked.quaternion.copy(flat.quaternion);
    } else if (t < carrierStart) {
      // Cache the stopped wagon pose analytically, even when a seek skips it.
      const up = smooth(126, 132, t),
        across = smooth(132, 148, t),
        down = smooth(148, 165, t);
      position.lerpVectors(arrive, terminal, across);
      position.y = arrive.y + (liftTop - arrive.y) * up + (terminal.y - liftTop) * down;
      if (t >= 165) position.lerp(inlet.at(0, 1.17, 4.7), smooth(165, carrierStart, t));
      tracked.quaternion.slerpQuaternions(relayQ, inlet.rotation, across);
    } else if (t < site) {
      position.copy(crate.position).applyQuaternion(truck.quaternion).add(truck.position);
      tracked.quaternion.copy(truck.quaternion);
    } else {
      position.copy(outlet.at(0, 1.17, 4.7)).lerp(outlet.at(0, 1.17, 10), smooth(site, site + 4, t));
      position.y += 44.49 * smooth(site + 4, site + 16, t);
      tracked.quaternion.copy(outlet.rotation);
    }
    if (t >= 18 && t < 21) {
      const h = position.y + 1.89;
      loader.crane.position.y += (h - loader.crane.position.y) * (1 - smooth(18, 19, t));
      loader.crane.scale.y = (loader.f.y + 35 - loader.crane.position.y) / 34;
    }
    const arm = smooth(126, 132, t),
      span = smooth(132, 148, t),
      lower = smooth(148, 165, t) - smooth(165, 181, t);
    const hookHeight =
      liftTop - (liftTop - arrive.y) * (smooth(121, 126, t) - arm) - (liftTop - terminal.y) * lower;
    trolley.position.lerpVectors(arrive, terminal, span);
    trolley.position.y = eq.top;
    clamp.position.copy(trolley.position);
    clamp.position.y = hookHeight + 1.9;
    cables.position.copy(clamp.position);
    cables.scale.y = lineY - clamp.position.y;
    for (const o of [clamp, cables, trolley]) o.quaternion.slerpQuaternions(relayQ, inlet.rotation, span);
    platform.position.copy(outlet.at(0, 1.17, 10));
    platform.position.y += 44.49 * smooth(site + 4, site + 16, t);
    platform.quaternion.copy(outlet.rotation);
    scanner.visible = t >= 82 && t <= 94;
    scanner.position.copy(flat.position).add(V(-2.25 + 4.5 * smooth(83, 93, t), 1.42, 0));
    if (scanner.visible) {
      mill.crane.position.y = mill.f.y + 15;
      mill.crane.scale.y = 20 / 34;
    }
    let status;
    if (t < 10) status = t < 8 ? "Raw geometry  ·  " + Math.floor((100 * t) / 8) + "%" : "Intake sealed";
    else if (t < 21) status = t < 18 ? "Loading wagon 27" : "Secured on wagon 27";
    else if (t < 82 || (t >= 94 && t < 126)) {
      const target = t < 82 ? mill.f.m : relayM - wagonOffset;
      status =
        (Math.max(0, target - trainState.m) / 1000).toFixed(2) +
        " km to " +
        (t < 82 ? "Assembly" : "transfer");
    } else if (t < 94) status = t < 93 ? "Fitting frame locks" : "Frame locks engaged";
    else if (t < 132) status = "Hoisting from wagon 27";
    else if (t < 148)
      status = Math.round(Math.hypot(terminal.z - position.z, terminal.x - position.x)) + " m to lift";
    else if (t < 165) status = Math.round(position.y - terminal.y) + " m above the dock";
    else if (t < 178) status = "Loading Carrier 08";
    else if (t < site - route.dwell)
      status =
        (street.waiting ? "Red signal  ·  " : "") + "Dock in " + Math.round(route.length - street.m) + " m";
    else if (t < site + 4) status = "Unloading at site";
    else if (t < site + 16) status = "Rising  ·  " + Math.round(position.y - outlet.at(0, 1.17, 10).y) + " m";
    else status = "Delivered  ·  Level 09";
    return { t, chapter, rail, roadTime, status };
  }
  const a = line.at(relayM - 5.4),
    b = line.at(relayM + 5.4);
  arrive.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const f = line.frame(relayM, 5.4);
  relayQ.setFromEuler(new T.Euler(0, -f.angle, f.pitch, "YXZ"));
  arrive.add(V(0, 1.4, 0).applyQuaternion(relayQ));
  function follow(t, aspect = 1.5) {
    const p = position;
    const travel = t >= 18 && t < 126;
    let heading = 0.7,
      radius = 11,
      polar = 1.18;
    if (travel) {
      const direction = V(1, 0, 0).applyQuaternion(flat.quaternion);
      const angle = Math.atan2(direction.z, direction.x);
      heading = 0.7 - angle;
      radius = 11 + 5 * smooth(21, 33, t) * (1 - smooth(71, 82, t));
    } else if (t >= 126 && t < carrierStart) {
      const span = smooth(126, 135, t) - smooth(146, 154, t);
      const landing = smooth(146, 154, t);
      const dock = smooth(163, 170, t);
      heading = (0.7 - relay.angle) * (1 - landing) + 0.25 * landing - 0.39 * span;
      heading += (delivery.follow().heading - heading) * dock;
      polar = 1.18 + 0.24 * span - 0.12 * dock;
      radius = 11 + 6 * (smooth(128, 136, t) - smooth(151, 164, t)) + dock;
    } else if (t >= carrierStart && t < site) {
      heading = delivery.follow().heading + 0.55 * (smooth(178, 185, t) - smooth(site - 15, site - 8, t));
      radius = 12;
      polar = 1.06;
    } else if (t >= site) {
      heading = Math.PI / 2 - outlet.p.angle + 0.39 + 0.74 * smooth(site, site + 5, t);
      polar = 1.06 + 0.21 * smooth(site, site + 12, t);
      radius = 12 + 4 * smooth(site + 4, site + 14, t);
    }
    if (t < 10) {
      heading = 0.06 + 0.64 * smooth(0, 10, t);
      polar = 1.18 - 0.14 * (1 - smooth(7, 10, t));
    }
    return {
      x: p.x,
      y: p.y + 1.05,
      z: p.z,
      heading,
      radius: radius * Math.max(1, Math.min(1.5, 0.9 / aspect)),
      polar,
    };
  }
  function release() {
    root.visible = false;
    loader.crane.scale.x = 1;
    freight.move(0);
    delivery.move(0);
  }
  root.visible = false;
  return { root, tracked, set, follow, release, ...timeline };
}
