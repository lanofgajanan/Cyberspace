import { buildCargoJourney } from "../docs/megacity-cargo.js";
import { createManifest } from "../docs/megacity-manifest.js";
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
  const terrain = new T.Group();
  const underground = new T.Group();
  root.add(underground);
  root.add(terrain);
  const material = geography(terrain);
  material.uniforms.district.value = true;
  material.uniforms.contours.value = false;
  cutUniforms.freightView.value = true;
  const study = buildStreetStudy(buildingMesh, city.network, false);
  study.layers.plots.visible = false;
  const district = buildDistrict(new T.Group(), new T.Group(), city.network);
  const passenger = buildLine(city.network, city.corridor, true);
  underground.add(passenger.depths.root, passenger.boundary.root);
  const freight = buildFreight(city.network, city.corridor.freight);
  const highway = buildExpressway(city.corridor.highway);
  buildingMesh.add(district.ground, district.upper, highway.root, outline(city.orbital, 0x84ccdd));
  const delivery = buildDelivery(city.corridor.growth.lanes);
  let journey, manifest;
  let activityFocus;
  const journeyFocus = () => manifest.follow(controls.getCamera().aspect);
  function endTrace() {
    manifest?.close();
    manifest = null;
    activityFocus = null;
  }
  let deliveryTime = 0;
  trafficLine.add(highway.traffic, delivery.root, passenger.activity.root);
  for (const train of [passenger, freight]) {
    buildingMesh.add(train.town, train.rail, train.streetsGroup);
    trafficLine.add(train.train);
  }

  // Keep moving cranes attached to their pivots. Static batches can share
  // their position and color buffers between edge and point displays.
  const roads = new T.Group(),
    roadEdges = new T.Group(),
    buildingEdges = new T.Group();
  buildingMesh.add(roads);
  lineView.add(roadEdges, buildingEdges);
  roads.add(
    study.layers.roads,
    study.layers.paths,
    highway.root,
    passenger.rail,
    passenger.streetsGroup,
    freight.rail,
    freight.streetsGroup,
  );
  const lines = [];
  buildingMesh.traverseVisible((obj) => {
    if (obj.parent?.parent === freight.town) return;
    if (obj.isLineSegments) lines.push(obj);
  });
  const streakMat = new T.PointsMaterial({ vertexColors: true, size: 1.4, sizeAttenuation: false });
  function addLine(line) {
    let parent = line.parent;
    while (parent && parent !== roads) parent = parent.parent;
    if (parent) roadEdges.attach(line);
    else buildingEdges.attach(line);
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
    layers: {
      terrain,
      underground,
      buildingEdges,
      roads,
      roadEdges,
      buildings: [district.ground, district.upper, passenger.town, freight.town],
      traffic: trafficLine,
    },
    endTrace,
    get guidedPlayback() {
      return !!manifest;
    },
    buildingMesh,
    lineView,
    trafficLine,
    blackwallLine,
    sparseDotView,
    streakMat,
    stream: passenger.stream,
    quality: passenger.quality,
    follow({ follow }) {
      endTrace();
      if (follow === "ferry" || follow === "patrol") {
        activityFocus = () => passenger.activity.focus(follow, controls.getCamera().aspect);
        return activityFocus;
      }
      const route = passenger.journeys[follow];
      if (follow === "cargo" || route) {
        if (!route && !journey) {
          journey = buildCargoJourney(freight, delivery);
          trafficLine.add(journey.root);
        }
        manifest = createManifest(route ?? journey, () => {
          controls.applyPreset("overview");
          endTrace();
        });
        return journeyFocus;
      }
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
    // The portfolio can pause ambient activity independently of an explicit ride.
    update(dt, playbackDt = dt) {
      if (manifest && controls.isFollowing && !controls.isFollowing(journeyFocus)) endTrace();
      if (manifest) {
        manifest.tick(playbackDt);
        controls.lockFollowPose?.(journeyFocus());
      }
      material.uniforms.excavated.value = underground.visible;
      const radius = controls.isFlying() ? 0 : controls.getRadius();
      const eye = controls.getCamera().position;
      // A satellite may be close to the camera while the roofs below it
      // are kilometres away. Keep the city underneath the beacon field.
      const reach = Math.max(radius, eye.y);
      scene.fog.near = reach * 0.74 + 250;
      scene.fog.far = (6500 + reach * 1.48) * visibility;
      passenger.stream.advance(eye, economy, addLine);
      for (const chunk of passenger.town.children) {
        chunk.visible =
          !economy ||
          reach > 4500 ||
          chunk.boundingSphere.center.distanceTo(eye) < 4600 + chunk.boundingSphere.radius;
      }
      deliveryTime += dt;
      roadTime += dt;
      visualTime += dt;
      const tracingCargo = manifest && manifest.journey === journey;
      passenger.visuals(reduced?.matches && !activityFocus ? 0 : visualTime, eye, tracingCargo);
      if (activityFocus && controls.isFollowing?.(activityFocus)) controls.lockFollowPose(activityFocus());
      passengerTime += dt;
      freightTime += dt * 4;
      if (trafficLine.visible) {
        if (!tracingCargo) delivery.move(deliveryTime);
        highway.move(roadTime);
        // Preserve both timetables even when the train is beyond the fog.
        for (const train of [passenger, freight]) {
          if (tracingCargo && train === freight) continue;
          const time = train === freight ? freightTime : passengerTime;
          const p = train.line.at(train.clock.sample(time).m);
          train.train.visible = eye.distanceTo(p) < scene.fog.far + 510;
          if (train.train.visible) train.move(time);
        }
      }
    },
    dispose() {
      endTrace();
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
