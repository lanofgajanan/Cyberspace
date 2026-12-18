import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { deliveryRoute } from "../js/cities/megacity-delivery.js";

const frame = [0x163541, 0x68abb7],
  dark = [0x07151b, 0x345259],
  amber = [0xc65321, 0xffba56],
  glass = [0x08313d, 0x9effef],
  white = [0x85d9df, 0xe1ffff],
  red = [0xe03d1b, 0xff6132];

function part(parent, name, draw) {
  const group = new T.Group();
  group.name = name;
  const g = batch(group, true);
  draw(g);
  g.finish();
  parent.add(group);
  return group;
}
function place(group, p) {
  group.position.set(p.x, p.y + 0.04, p.z);
  group.rotation.set(0, -p.angle, p.pitch, "YXZ");
}

function carrier(root) {
  const truck = part(root, "Carrier 08", (g) => {
    g.box(0, 0.42, 0, 6.5, 0.59, 2.56, 0, frame);
    g.box(0, 1.01, 0, 4.26, 0.16, 2.47, 0, amber);
    for (const s of [-1, 1]) {
      g.box(s * 2.68, 1, 0, 1.05, 1.26, 2.51, 0, frame);
      g.box(s * 2.68, 1.45, 0, 1.12, 0.72, 2.57, 0, glass);
      g.box(s * 2.68, 2.19, 0, 1.15, 0.16, 2.62, 0, amber);
      g.box(s * 2.68, 2.35, 0, 0.32, 0.11, 1.01, 0, white);
      for (const v of [-1, 1]) {
        g.box(s * 2.16, 1.2, v * 1.14, 0.11, 1.1, 0.14, 0, amber);
      }
    }
  });
  for (const s of [-1, 1]) {
    const lamps = part(truck, s > 0 ? "Headlights" : "Tail lights", (g) => {
      for (const v of [-1, 1]) g.box(s * 3.26, 0.91, v * 0.88, 0.12, 0.19, 0.47, 0, white);
    });
    for (const obj of lamps.children) obj.material.vertexColors = false;
  }
  const tire = new T.CylinderGeometry(0.48, 0.48, 0.35, 16);
  tire.rotateX(Math.PI / 2);
  const wheels = new T.InstancedMesh(tire, new T.MeshBasicMaterial({ color: 0x071011 }), 8);
  let i = 0;
  for (const s of [-1, 1])
    for (const x of [-2.53, -1.42, 1.42, 2.53])
      wheels.setMatrixAt(i++, new T.Matrix4().makeTranslation(x, 0.48, s * 1.21));
  truck.add(wheels);
  return truck;
}

function dock(root, pose, side, crate) {
  const bay = part(root, side < 0 ? "Workshop" : "Receiving dock", (g) => {
    g.box(0, -0.48, side * 4.7, 7.3, 0.48, 3.4, 0, frame);
    g.box(0, 0, side * 4.7, 5.12, 1.17, 2.7, 0, dark);
    g.box(0, -0.35, 0, 7.98, 0.34, 11.4, 0, frame);
    for (const s of [-1, 1]) {
      for (const z of [-3.84, 6.36]) {
        g.box(s * 2.65, 0, side * z, 0.34, 6.6, 0.4, 0, frame, 3);
        g.box(s * 2.65, 0.38, side * z, 0.47, 1.03, 0.48, 0, amber);
      }
      g.box(s * 2.65, 6.52, side * 1.22, 0.46, 0.5, 10.7, 0, amber);
      g.box(s * 2.65, 6.41, 0, 0.17, 0.11, 2.6, 0, white);
      g.box(0, 6.66, s * 3.2, 5.32, 0.32, 0.3, 0, frame);
      g.line([s * 2.4, 0.08, -1.68], [s * 2.4, 0.08, 1.68], 0xffc75e);
    }
    for (let i = 0; i < 8; i++) g.box(-2.2 + i * 0.64, 0.79, side * 3.31, 0.31, 0.16, 0.08, 0, amber);
  });
  place(bay, pose);
  // The plinth is a goods lift. A box sinks into it after unloading, and
  // rises at the workshop while the empty carrier approaches.
  const lift = crate.clone();
  lift.name = "Dock lift";
  bay.add(lift);
  const trolley = part(bay, "Cross slide", (g) => {
    g.box(0, 6.25, 0, 5.18, 0.35, 0.42, 0, frame);
    g.box(0, 6.02, 0, 2.2, 0.25, 0.7, 0, amber);
  });
  const head = part(trolley, "Spreader", (g) => {
    g.box(0, 0, 0, 3.7, 0.24, 1.83, 0, frame);
    for (const s of [-1, 1]) g.box(s * 1.7, 0, 0, 0.2, 0.26, 1.95, 0, amber);
  });
  const cables = part(trolley, "Hoist", (g) => {
    for (const s of [-1, 1]) g.box(s * 0.89, 0, 0, 0.044, 1, 0.044, 0, white);
  });
  return (t, load, external) => {
    // Run the receiving operation backwards from the loading sequence.
    const smooth = T.MathUtils.smoothstep;
    const u = load ? t : 8 - t;
    lift.visible = !external && u < 0 && u > -5;
    lift.position.set(0, 1.17 - 2 * smooth(-u, 1.5, 5), side * 4.7);
    const z = side * 4.7 * (1 - smooth(u, 1.7, 4.4)) * (1 - smooth(-u, 5.5, 9));
    const y = 1.17 + 1.88 * (smooth(u, 0.3, 1.7) - smooth(u, 4.4, 6));
    const height = y + 1.84 + 2.02 * (smooth(u, 6, 7.8) + smooth(-u, 0, 1.5));
    trolley.position.z = z;
    head.position.y = cables.position.y = height;
    cables.scale.y = 6.08 - height;
    return { y, z };
  };
}

export function buildDelivery(lanes) {
  const route = deliveryRoute(lanes);
  if (!route) throw new Error("Missing Workshop Quarter delivery connection");
  const root = new T.Group();
  root.name = "Workshop shuttle";
  const truck = carrier(root);
  const front = truck.getObjectByName("Headlights"),
    rear = truck.getObjectByName("Tail lights");
  const crate = part(truck, "Geometry crate", (g) => {
    g.box(0, 0, 0, 3.95, 1.84, 2.19, 0, amber);
    for (const s of [-1, 1]) {
      g.box(0, 0.13, s * 1.11, 3.67, 1.55, 0.05, 0, frame);
      for (let i = -3; i <= 3; i++) g.box(i * 0.51, 0.18, s * 1.15, 0.08, 1.49, 0.09, 0, amber);
      g.box(s * 1.3, 1.84, 0, 0.16, 0.05, 2.14, 0, white);
      g.box(s * 1.99, 0.12, 0, 0.04, 1.6, 1.96, 0, dark);
      for (let i = -1; i <= 1; i++)
        g.box(s * 2.02, 0.96 + i * 0.25, 0, 0.04, 0.08, i === 0 ? 1.3 : 0.82, 0, white);
    }
  });
  const pick = dock(root, route.pose(0), -1, crate),
    drop = dock(root, route.pose(route.length), 1, crate);
  // Twin rows of pavement studs trace the lane through both bends.
  part(root, "Freight lane", (g) => {
    for (let m = 6; m < route.length - 6; m += 4) {
      const p = route.pose(m);
      for (const s of [-1, 1]) {
        const offset = s * 2.25;
        g.box(
          p.x - Math.sin(p.angle) * offset,
          p.y + 0.07,
          p.z + Math.cos(p.angle) * offset,
          0.65,
          0.033,
          0.105,
          p.angle,
          m % 12 === 6 ? amber : glass,
        );
      }
    }
  });
  // Each stop has two facing signals, one beyond each end of the carrier.
  const lights = route.signals.flatMap(({ m, start, end }) =>
    [1, -1].map((direction) => {
      const pole = part(root, "Junction signal", (g) => {
        g.box(0, 0, 4.6, 0.21, 4.6, 0.21, 0, frame);
        g.box(0, 4.45, 2.26, 0.15, 0.21, 4.9, 0, frame);
        g.box(0, 3.74, 0, 0.32, 0.83, 0.64, 0, dark);
        g.box(-0.37, 0.06, 0, 0.26, 0.03, 7.6, 0, white);
      });
      const p = route.pose(m + 4 * direction);
      if (direction < 0) {
        p.angle += Math.PI;
        p.pitch *= -1;
      }
      place(pole, p);
      const stop = part(pole, "Hold", (g) => g.box(0, 4.17, 0, 0.37, 0.24, 0.36, 0, red));
      const go = part(pole, "Proceed", (g) => g.box(0, 3.86, 0, 0.37, 0.24, 0.36, 0, [0x43ffd1, 0x77ffe5]));
      return (t) => {
        // The reverse trip traverses the outbound timetable backwards.
        stop.visible = direction > 0 ? t > start - 4 && t < end - 0.16 : t < end + 4 && t > start + 0.16;
        go.visible = !stop.visible;
      };
    }),
  );
  let state;
  function move(seconds, external = false) {
    state = route.sample(external ? Math.max(seconds, 0) : seconds);
    place(truck, state);
    const reversed =
      state.returning || (state.unloading && state.dockTime >= 4) || (state.loading && state.dockTime < 4);
    for (const mesh of front.children) mesh.material.color.set(reversed ? red[0] : white[1]);
    for (const mesh of rear.children) mesh.material.color.set(reversed ? white[1] : red[0]);
    const a = pick(
      external && seconds < 0
        ? Math.max(-5, seconds)
        : state.loading
          ? state.dockTime
          : state.returning
            ? -state.elapsed
            : 8,
      true,
      external,
    );
    const b = drop(
      state.unloading
        ? state.dockTime
        : state.returning
          ? 8 + Math.max(0.0001, route.travel - state.elapsed)
          : 0,
      false,
      external,
    );
    const { y, z } = state.unloading ? b : a;
    crate.visible = !external && !state.returning;
    crate.position.set(0, y, z);
    for (const signal of lights) signal(state.elapsed);
    return state;
  }
  function follow() {
    const { x, y, z, angle, loading, unloading, returning, dockTime } = state;
    const handover = loading || unloading;
    const turn = handover ? T.MathUtils.smoothstep(dockTime, 0, 8) : 0;
    const reverse = returning ? 1 : loading ? 1 - turn : unloading ? turn : 0;
    const heading = -Math.PI / 2 - angle + 0.39 + Math.PI * reverse;
    const offset = handover ? crate.position.z * 0.36 * Math.sin(Math.PI * turn) : 0;
    return { x: x - Math.sin(angle) * offset, y: y + 1.9, z: z + Math.cos(angle) * offset, heading };
  }
  move(0);
  return { root, route, move, follow, truck, crate };
}
