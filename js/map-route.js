import * as T from 'three';
import { createCameraReplay } from './camera-replay.js';
export function pickRecordedWall(map, mesh, waypoint) {
  const camera = new T.PerspectiveCamera(55, 16 / 9, .5, 4200);
  camera.position.fromArray(waypoint.position);
  camera.quaternion.fromArray(waypoint.quaternion);
  camera.updateMatrixWorld();
  const ray = new T.Raycaster();
  for (const y of [0, -.08, -.16, -.3]) for (const x of [0, -.1, .1, -.22, .22]) {
    ray.setFromCamera({
      x,
      y
    }, camera);
    const hit = ray.intersectObject(mesh)[0];
    if (!hit || Math.abs(hit.face.normal.y) > .1) continue;
    const n = hit.face.normal;
    const face = n.z > 0 ? 'front' : n.z < 0 ? 'back' : n.x > 0 ? 'right' : 'left';
    const wall = map.instances[hit.instanceId]?.[face];
    if (wall) return {
      wall,
      y: hit.point.y
    };
  }
  throw Error('No registered wall in this view. Select a wall on the map.');
}
export function generateRoute(stops, map, boxes, entry = null, exit = null) {
  if (!stops.length || stops.length + Number(!!entry) + Number(!!exit) < 2) throw Error('Add at least two wall stops.');
  const inside = (p, margin) => boxes.some(b => {
    if (Math.abs(p.y - b.cy) > b.h / 2 + margin) return false;
    const x = p.x - b.x,
      z = p.z - b.z;
    return Math.abs(x * b.c - z * b.s) <= b.w / 2 + margin && Math.abs(x * b.s + z * b.c) <= b.d / 2 + margin;
  });
  const poses = stops.map(stop => {
    const wall = map.walls.get(stop.wall);
    const focus = new T.Vector3(...wall.center);
    focus.y = stop.y;
    const normal = new T.Vector3(...wall.normal);
    // Walk outward from the wall, stopping before the first obstruction.
    let clear = 0;
    const desired = Math.max(6, wall.width * 1.55 * (stop.distance ?? 1));
    for (let d = .5; d <= desired; d += .5) {
      if (inside(focus.clone().addScaledVector(normal, d), .15)) break;
      clear = d;
    }
    if (clear < wall.width * .64 || clear < 2) throw Error('Obstructed view at ' + wall.id);
    const camera = new T.PerspectiveCamera();
    camera.position.copy(focus).addScaledVector(normal, clear);
    camera.lookAt(focus);
    return {
      position: camera.position.toArray(),
      quaternion: camera.quaternion.toArray(),
      duration: stop.seconds ?? 2
    };
  });
  if (entry) poses.unshift(entry);
  if (exit) poses.push(exit);
  const ceiling = boxes.reduce((h, b) => Math.max(h, b.cy + b.h / 2), 0) + 10;
  function clearRoute(points) {
    const route = {
      version: 1,
      waypoints: points
    };
    let previous = null,
      safe = true;
    const probe = createCameraReplay({
      setReplayPose({
        position
      }) {
        const distance = previous?.distanceTo(position) || 0;
        const steps = Math.max(1, Math.ceil(distance / .45));
        for (let i = 1; i <= steps && safe; i++) {
          const p = previous ? previous.clone().lerp(position, i / steps) : position;
          safe = p.y > 1 && !inside(p, .8);
        }
        previous = position.clone();
      }
    });
    probe.importJSON(JSON.stringify(route));
    const end = probe.getStatus().duration;
    for (let i = 0; i <= Math.ceil(end * 30) && safe; i++) probe.seek(end * i / Math.ceil(end * 30));
    probe.dispose();
    return safe;
  }
  if (clearRoute(poses)) return {
    version: 1,
    waypoints: poses
  };
  // Raise intermediate poses in small increments to find a clear crossing.
  for (let lift = 6; lift <= ceiling + 12; lift += 6) {
    const points = [poses[0]];
    for (let i = 1; i < poses.length; i++) {
      const a = poses[i - 1],
        b = poses[i];
      const y = Math.max(a.position[1], b.position[1]) + lift;
      for (const p of [a, b]) points.push({
        ...p,
        position: [p.position[0], y, p.position[2]]
      });
      points.push(b);
    }
    if (clearRoute(points)) return {
      version: 1,
      waypoints: points
    };
  }
  throw Error('No clear route found between these walls. Choose an intermediate stop.');
}
