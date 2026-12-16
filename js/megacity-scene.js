import * as T from "three";
import { buildBuildingMesh } from "./scene-builder.js";
import { nextRandom, resetSeed } from "./rng.js";
import { sampleRoute } from "./cities/megacity-transit.js";

// Draw all architectural lines from one buffer. The optional point view reuses
// their colors and caps samples per edge, even on a 30 km boundary segment.
function lineBatch(layers) {
  const count = layers.reduce((n, [verts]) => n + verts.length, 0);
  const positions = new Float32Array(count),
    colors = new Float32Array(count);
  let offset = 0;
  for (const [verts, hex] of layers) {
    const color = new T.Color(hex);
    positions.set(verts, offset);
    for (let i = 0; i < verts.length; i += 3) color.toArray(colors, offset + i);
    offset += verts.length;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  return new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true }));
}

function sampleEdges(source, optionalCount) {
  const { position, color } = source.attributes;
  const steps = new Uint8Array(position.count / 2);
  const a = new T.Vector3(),
    b = new T.Vector3();
  let count = 0,
    reducedCount = 0;
  for (let i = 0; i < steps.length; i++) {
    a.fromBufferAttribute(position, i * 2);
    b.fromBufferAttribute(position, i * 2 + 1);
    steps[i] = Math.min(20, Math.max(2, Math.ceil(a.distanceTo(b) / 8)));
    count += steps[i];
    if (i * 2 < position.count - optionalCount) reducedCount = count;
  }
  const positions = new Float32Array(count * 3),
    colors = new Float32Array(count * 3);
  let n = 0;
  const sample = new T.Vector3();
  for (let i = 0; i < steps.length; i++) {
    a.fromBufferAttribute(position, i * 2);
    b.fromBufferAttribute(position, i * 2 + 1);
    for (let j = 0; j < steps[i]; j++) {
      sample.lerpVectors(a, b, j / (steps[i] - 1)).toArray(positions, n);
      sample.fromBufferAttribute(color, i * 2).toArray(colors, n);
      n += 3;
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.userData.reducedCount = reducedCount;
  return geometry;
}

// One pool, one clock, no per-particle uploads. All points stay inside the
// water channel. A shorter draw range preserves the distribution on slow GPUs.
function dataRiver(size) {
  const positions = new Float32Array(24000 * 3);
  resetSeed(9173);
  for (let i = 0; i < positions.length; i++) positions[i] = nextRandom();
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(positions, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, extent: { value: size } },
    vertexShader: `
      uniform float time, extent;
      varying float brightness;
      void main(){
        float z=mod(position.z*extent+time*(44.+position.y*64.),extent)-extent*.5;
        float lane=floor(position.x*12.);
        float x=2880.+(lane-5.5)*33.+(fract(position.x*12.)-.5)*21.
                 +32.*sin(z*.004+time*.4+lane*.22);
        vec4 p=modelViewMatrix*vec4(x,-19.+position.y*3.,z,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(3200./max(1.,-p.z),1.,4.);
        brightness=(.12+.88*position.y)*clamp(1.-(-p.z/11500.),0.,1.);
      }`,
    fragmentShader: `varying float brightness;
      void main(){gl_FragColor=vec4(vec3(.17,.83,.99)*brightness,1.);}`,
  });
  const points = new T.Points(geom, mat);
  points.frustumCulled = false;
  return points;
}

function vehicles(routes, extractors) {
  const fleet = [];
  const packetsPerPipe = 10;
  const packetColor = new T.Color(0xffb155);
  let capacity = extractors.length * packetsPerPipe;
  for (const route of routes) {
    const freight = route.kind === "freight",
      road = route.kind === "road";
    const count = road ? 170 : freight ? 16 : 20;
    const coaches = road ? 1 : freight ? 72 : 8;
    for (let i = 0; i < count; i++) {
      fleet.push({
        route,
        coaches,
        phase: (i * route.length) / count + (freight ? 2130 : 0),
        speed: road ? 34 : freight ? 48 : 76,
        length: road ? 9 : freight ? 24 : 18,
        height: road ? 3 : freight ? 7 : 5,
        width: road ? 4 : freight ? 6 : 5,
        color: new T.Color(road ? (i % 3 ? 0xfec381 : 0x92e4ff) : freight ? 0xb86935 : 0x42cddd),
        light: new T.Color(freight ? 0xffcf86 : 0xe6ffff),
      });
      capacity += coaches * (road ? 1 : 2);
    }
  }
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const pose = new T.Object3D();
  let index = 0;
  function add(x, y, z, angle, w, h, d, color) {
    pose.position.set(x, y, z);
    pose.rotation.y = angle;
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    mesh.setMatrixAt(index, pose.matrix);
    mesh.setColorAt(index++, color);
  }
  mesh.userData.move = (time, camera, economy, far) => {
    index = 0;
    for (const train of fleet) {
      const { route, coaches, phase, speed, length, height, width, color, light } = train;
      const head = phase + time * speed;
      const pitch = length + 2;
      const center = sampleRoute(route, head - ((coaches - 1) * pitch) / 2);
      const distance = Math.hypot(camera.x - center.x, camera.z - center.z, camera.y - route.level);
      // Offscreen trains keep their timetable even when no instances are drawn.
      if (distance > far + (coaches * pitch) / 2) continue;
      const stride = economy && distance > 3100 ? (distance > 6200 ? 8 : 4) : 1;
      if (coaches === 1 && stride > 1 && distance > 5200) continue;
      for (let j = 0; j < coaches; j += stride) {
        const group = Math.min(stride, coaches - j);
        const p = sampleRoute(route, head - (j + (group - 1) / 2) * pitch);
        const y = route.level + 0.35;
        if (group > 1) {
          add(p.x, y + 3, p.z, p.angle, width, 3, group * pitch - 5, light);
          continue;
        }
        add(p.x, y + height / 2, p.z, p.angle, width, height, length, coaches > 1 && j % 5 === 0 ? light : color);
        if (coaches > 1 && distance < (economy ? 1700 : 3600)) {
          add(p.x, y + height * 0.72, p.z, p.angle, width + 0.25, 1, length * 0.86, j % 5 === 0 ? color : light);
        }
      }
    }
    // Reuse the traffic instance buffer for rising extraction packets.
    for (const { x, z, height } of extractors) {
      if (Math.hypot(camera.x - x, camera.z - z) > (economy ? 2600 : 4500)) continue;
      for (let i = 0; i < packetsPerPipe; i++) {
        const y = (time * 49 + (height * i) / packetsPerPipe + Math.abs(x)) % height;
        const angle = i * 2.4 + time * 0.55;
        add(x + 24 * Math.sin(angle), y, z + 24 * Math.cos(angle), angle, 4, 11, 4, packetColor);
      }
    }
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  mesh.userData.track = (kind, time, target) => {
    let chosen,
      best = Infinity;
    for (const train of fleet) {
      if (train.route.kind !== kind) continue;
      const p = sampleRoute(train.route, train.phase + time * train.speed);
      const distance = Math.hypot(p.x - target.x, p.z - target.z);
      if (distance < best) {
        chosen = train;
        best = distance;
      }
    }
    if (!chosen) return null;
    return (now) => sampleRoute(chosen.route, chosen.phase + now * chosen.speed);
  };
  return mesh;
}

export function buildMegacityScene(scene, city, controls) {
  scene.background = new T.Color(0);
  scene.fog = new T.Fog(0, 500, 5500);
  const buildingMesh = buildBuildingMesh(city.buildingBoxes);
  const lineView = lineBatch([
    [city.accentVerts, 0x407484],
    [city.groundVerts, 0x315c6b],
    [city.centerlineVerts, 0x407180],
    [city.edgeVerts, 0x508798],
    [city.ice, 0x81eafa],
    [city.gold, 0xffae65],
    [city.white, 0xeeffff],
    [city.orbital, 0x467783],
    [city.windowVerts, 0x204755],
  ]);
  const blackwallLine = lineBatch([[city.perimeter, 0xba343d]]);
  const trafficLine = vehicles(city.routes, city.extractors);
  const river = dataRiver(city.worldSize);
  const streakMat = new T.PointsMaterial({ vertexColors: true, size: 1.4, sizeAttenuation: false });
  const sparseDotView = new T.Points(new T.BufferGeometry(), streakMat);
  sparseDotView.visible = false;
  const objects = [buildingMesh, lineView, blackwallLine, trafficLine, river, sparseDotView];
  scene.add(...objects);
  let time = 0,
    visibility = 1,
    economy = false;
  return {
    scene,
    buildingMesh,
    lineView,
    trafficLine,
    blackwallLine,
    sparseDotView,
    streakMat,
    follow(preset) {
      const track = trafficLine.userData.track(preset.follow, time, preset.target);
      return track ? () => track(time) : null;
    },
    setFog(value) {
      visibility = 1 + (1 - value) * 2;
    },
    setEconomy(enabled) {
      economy = enabled;
      river.geometry.setDrawRange(0, enabled ? 6000 : Infinity);
      // Facade grids are last, so outlines and rail lines always survive.
      const end = lineView.geometry.attributes.position.count - city.windowVerts.length / 3;
      lineView.geometry.setDrawRange(0, enabled ? end : Infinity);
      sparseDotView.geometry.setDrawRange(
        0,
        enabled ? (sparseDotView.geometry.userData.reducedCount ?? Infinity) : Infinity,
      );
    },
    update(dt) {
      time += dt;
      const radius = controls.isFlying() ? 0 : controls.getRadius();
      scene.fog.near = radius * 0.74 + 180;
      scene.fog.far = (5600 + radius * 1.48) * visibility;
      if (sparseDotView.visible && !sparseDotView.geometry.attributes.position) {
        sparseDotView.geometry.dispose();
        sparseDotView.geometry = sampleEdges(lineView.geometry, city.windowVerts.length / 3);
        if (economy) sparseDotView.geometry.setDrawRange(0, sparseDotView.geometry.userData.reducedCount);
      }
      river.material.uniforms.time.value = time;
      if (trafficLine.visible)
        trafficLine.userData.move(time, controls.getCamera().position, economy, scene.fog.far);
    },
    dispose() {
      for (const obj of objects) {
        scene.remove(obj);
        obj.geometry.dispose();
        obj.material.dispose();
        if (obj.isInstancedMesh) obj.dispose();
      }
    },
  };
}
