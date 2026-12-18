import * as T from "../map/vendor/three.js";
import { marketShift } from "../js/megacity-light.js";

// Chain contiguous raised sections in street order. No walker crosses a
// break between decks. Height follows the original grade under both feet.
export function walks(lanes) {
  const walks = [];
  let route;
  for (const { a, b, upper } of lanes) {
    if (!upper || Math.hypot(a.x + 3970, a.z + 615) > 320) continue;
    const last = route?.at(-1);
    if (!last || Math.hypot(a.x - last.x, a.y + 21 - last.y, a.z - last.z) > 0.01) {
      route = [{ x: a.x, y: a.y + 21, z: a.z, m: 0 }];
      walks.push(route);
    }
    route.push({ x: b.x, y: b.y + 21, z: b.z, m: route.at(-1).m + Math.hypot(b.x - a.x, b.z - a.z) });
  }
  for (const s of [-1, 1])
    walks.push([
      { x: s * 3.65, y: 230.1, z: -407, m: 0 },
      { x: s * 3.65, y: 230.1, z: -428, m: 21 },
    ]);
  return walks.filter((r) => r.at(-1).m > 17);
}
export function buildWalkers(lanes) {
  const routes = walks(lanes);
  const people = [];
  for (const path of routes) {
    const distance = path.at(-1).m - 3;
    const count = Math.max(1, Math.round(distance / 14));
    for (let i = 0; i < count; i++) {
      const id = people.length;
      people.push({
        path,
        distance,
        seed: id * 8.137,
        speed: 1.22 + 0.26 * Math.sin(id * 52),
        robot: id % 11 === 2,
        extra: i % 3 === 2,
      });
    }
  }
  const root = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), people.length * 10);
  root.name = "Foot traffic";
  root.frustumCulled = false;
  const pose = new T.Object3D(),
    color = new T.Color();
  let n;
  function step(t, eye) {
    n = 0;
    for (const { path, distance, seed, speed, robot, extra } of people) {
      if (eye && Math.hypot(eye.x - path[0].x, eye.z - path[0].z) > distance + 510) continue;
      if (extra && marketShift.value < 0.47) continue;
      const half = distance / speed + 2;
      const time = (t + seed) % (2 * half);
      const back = time >= half;
      const progress = speed * Math.min(half - 2, time % half);
      const m = 1.5 + (back ? distance - progress : progress);
      let i = 1;
      while (path[i].m < m) i++;
      const a = path[i - 1],
        b = path[i],
        u = (m - a.m) / (b.m - a.m);
      const angle = Math.atan2(b.z - a.z, b.x - a.x);
      const turn = T.MathUtils.smoothstep(time % half, half - 1.7, half - 0.2);
      const facing = angle + Math.PI * ((back ? 1 : 0) + turn);
      const c = Math.cos(facing),
        s = Math.sin(facing);
      const offset = 0.83 * (back ? -1 : 1) * Math.cos(Math.PI * turn);
      const x = a.x + (b.x - a.x) * u - offset * Math.sin(angle),
        y = a.y + (b.y - a.y) * u + 0.026,
        z = a.z + (b.z - a.z) * u + offset * Math.cos(angle);
      function part(l, h, r, w, height, d, ink, bend = 0) {
        pose.position.set(x + c * l - s * r, y + h, z + s * l + c * r);
        pose.rotation.set(0, -facing, bend, "YXZ");
        pose.scale.set(w, height, d);
        pose.updateMatrix();
        root.setMatrixAt(n, pose.matrix);
        root.setColorAt(n++, color.setHex(ink));
      }
      if (robot) {
        part(0, 0.18, 0, 0.9, 0.35, 0.66, 0x17313a);
        part(0, 0.52, 0, 0.7, 0.4, 0.53, 0xef8939);
        part(0.36, 0.62, 0, 0.08, 0.1, 0.42, 0xc6ffff);
        part(-0.31, 0.94, 0, 0.04, 0.49, 0.04, 0xb1e5eb);
        part(-0.31, 1.2, 0, 0.09, 0.12, 0.09, 0xffb355);
        for (const side of [-1, 1])
          part(0.44, 0.09, side * 0.24, 0.33, 0.1, 0.23, 0x7bcad4, ((side * t) % Math.PI) * 0.03);
        continue;
      }
      const swing =
        Math.sin(progress * 5.1) * 0.45 * (1 - T.MathUtils.smoothstep(time % half, half - 2.3, half - 2));
      const h = 0.82 - 0.03 * Math.abs(swing);
      part(0, h + 0.3, 0, 0.31, 0.67, 0.42, seed % 3 > 1.7 ? 0x337c82 : 0x9e5f36);
      part(0, h + 0.78, 0, 0.26, 0.3, 0.24, 0x75b4b8);
      part(0.135, h + 0.82, 0, 0.04, 0.06, 0.23, 0xaffff5);
      part(-0.17, h + 0.37, 0, 0.14, 0.34, 0.35, 0x142330);
      for (const side of [-1, 1]) {
        const angle = swing * side;
        part(
          0.39 * Math.sin(angle),
          h - 0.39 * Math.cos(angle),
          side * 0.119,
          0.17,
          0.81,
          0.15,
          0x446371,
          angle,
        );
        part(-0.31 * Math.sin(angle), h + 0.27, side * 0.265, 0.135, 0.63, 0.13, 0x65979e, -angle);
      }
    }
    root.count = n;
    root.visible = n > 0;
    if (n) {
      root.instanceMatrix.needsUpdate = true;
      root.instanceColor.needsUpdate = true;
    }
  }
  step(0);
  return { step, root, people };
}
