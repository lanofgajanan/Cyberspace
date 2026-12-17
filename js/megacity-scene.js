import { buildDelivery } from "../docs/megacity-delivery.js";
import * as T from "../map/vendor/three.js";
import { buildDistrict } from "../docs/megacity-district.js";
import { buildStreetStudy } from "../docs/megacity-streets.js";
import { buildLine } from "../docs/megacity-line.js";
import { buildFreight } from "../docs/megacity-freight.js";
import { cutUniforms } from "../docs/megacity-freight-track.js";
import { geography } from "../docs/megacity-geography.js";
import { buildExpressway } from "./megacity-expressway.js";

function outline(positions, color) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  return new T.LineSegments(g, new T.LineBasicMaterial({ color }));
}

export function buildMegacityScene(scene, city, controls) {
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  const root = new T.Group(),
    buildingMesh = new T.Group(),
    lineView = new T.Group(),
    trafficLine = new T.Group(),
    sparseDotView = new T.Group();
  const blackwallLine = outline(city.perimeter, 0x9e3649);
  root.add(buildingMesh, lineView, trafficLine, sparseDotView, blackwallLine);
  const material = geography(root);
  material.uniforms.district.value = true;
  material.uniforms.contours.value = false;
  cutUniforms.freightView.value = true;
  const study = buildStreetStudy(buildingMesh, city.network, false);
  study.layers.plots.visible = false;
  const district = buildDistrict(new T.Group(), new T.Group(), city.network);
  const passenger = buildLine(city.network, city.corridor, true);
  const freight = buildFreight(city.network, city.corridor.freight);
  const highway = buildExpressway(city.corridor.highway);
  buildingMesh.add(district.ground, district.upper, highway.root, outline(city.orbital, 0x84ccdd));
  const delivery = buildDelivery(city.corridor.growth.lanes);
  let deliveryTime = 0;
  trafficLine.add(highway.traffic, delivery.root);
  for (const train of [passenger, freight]) {
    buildingMesh.add(train.town, train.rail, train.streetsGroup);
    trafficLine.add(train.train);
  }

  // Keep moving cranes attached to their pivots. Static batches can share
  // their position and color buffers between edge and point displays.
  const lines = [];
  buildingMesh.traverseVisible((obj) => {
    if (obj.parent?.parent === freight.town) return;
    if (obj.isLineSegments) lines.push(obj);
  });
  const streakMat = new T.PointsMaterial({ vertexColors: true, size: 1.4, sizeAttenuation: false });
  function addLine(line) {
    lineView.attach(line);
    const points = new T.Points(
      line.geometry,
      line.geometry.attributes.color
        ? streakMat
        : new T.PointsMaterial({ color: line.material.color, size: 1.4, sizeAttenuation: false }),
    );
    points.applyMatrix4(line.matrix);
    sparseDotView.add(points);
  }
  lines.forEach(addLine);
  sparseDotView.visible = false;
  scene.background = new T.Color(0x03070a);
  scene.fog = new T.Fog(0x03070a, 800, 6900);
  scene.add(root);
  let passengerTime = passenger.clock.seek(3010),
    freightTime = freight.clock.seek(22130),
    visualTime = 0,
    roadTime = 0;
  let visibility = 1,
    economy = false;

  return {
    scene,
    buildingMesh,
    lineView,
    trafficLine,
    blackwallLine,
    sparseDotView,
    streakMat,
    stream: passenger.stream,
    quality: passenger.quality,
    follow({ follow }) {
      if (follow === "delivery") {
        deliveryTime = 2.5;
        delivery.move(deliveryTime);
        return delivery.follow;
      }
      if (follow === "road" || follow === "ramp" || follow === "arcade") {
        const upper = follow === "ramp";
        // Slot zero takes the high road. Slot two stays on the through lanes.
        const offset = upper ? 0 : highway.throughOffset / highway.speed;
        roadTime = upper ? 6 : follow === "arcade" ? 2470 / highway.speed - offset : 0;
        return () => highway.follow(roadTime + offset, upper);
      }
      const train = follow === "freight" ? freight : passenger;
      return () => {
        const state = train.clock.sample(train === freight ? freightTime : passengerTime);
        const p = train.line.at(state.m);
        return { ...p, y: p.y + 3 };
      };
    },
    setFog(value) {
      visibility = 1 + (1 - value) * 2;
    },
    setEconomy(enabled) {
      economy = enabled;
    },
    update(dt) {
      const radius = controls.isFlying() ? 0 : controls.getRadius();
      scene.fog.near = radius * 0.74 + 250;
      scene.fog.far = (6500 + radius * 1.48) * visibility;
      const eye = controls.getCamera().position;
      passenger.stream.advance(eye, economy, addLine);
      for (const chunk of passenger.town.children) {
        chunk.visible =
          !economy ||
          radius > 5500 ||
          chunk.boundingSphere.center.distanceTo(eye) < 4600 + chunk.boundingSphere.radius;
      }
      deliveryTime += dt;
      roadTime += dt;
      visualTime += dt;
      passenger.visuals(reduced?.matches ? 0 : visualTime);
      passengerTime += dt;
      freightTime += dt * 4;
      if (trafficLine.visible) {
        delivery.move(deliveryTime);
        highway.move(roadTime);
        // Preserve both timetables even when the train is beyond the fog.
        for (const train of [passenger, freight]) {
          const time = train === freight ? freightTime : passengerTime;
          const p = train.line.at(train.clock.sample(time).m);
          train.train.visible = eye.distanceTo(p) < scene.fog.far + 510;
          if (train.train.visible) train.move(time);
        }
      }
    },
    dispose() {
      passenger.stream.clear();
      scene.remove(root);
      const resources = new Set();
      root.traverse((obj) => {
        if (obj.geometry) resources.add(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach((m) => resources.add(m));
        else if (obj.material) resources.add(obj.material);
        if (obj.isInstancedMesh) resources.add(obj);
      });
      for (const resource of resources) resource.dispose();
      cutUniforms.boreMap.value?.dispose();
      cutUniforms.boreMap.value = null;
      cutUniforms.freightView.value = false;
    },
  };
}
