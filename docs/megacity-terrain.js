import { ambientTime } from "../js/megacity-light.js";
import { buildCargoJourney } from "./megacity-cargo.js";
import { createManifest } from "./megacity-manifest.js";
import { graphicsMenu } from "../js/graphics.js";
import {
  growthViews,
  depthViews,
  worksViews,
  insideViews,
  guidedViews,
  detailViews,
  portraitLanterns,
} from "../js/cities/megacity-views.js";
import { freightViews } from "./megacity-freight.js";
import { geography, line } from "./megacity-geography.js";
import { cutUniforms } from "./megacity-freight-track.js";
import { rideController, rideViews, roadViews } from "./megacity-ride.js";
import * as T from "../map/vendor/three.js";
import { sites, fracture, groundAt, crossings, fromPlan } from "../js/cities/megacity-terrain.js";

import { buildStreetStudy } from "./megacity-streets.js";
import { buildDistrict } from "./megacity-district.js";
import { districtViews } from "./megacity-district-views.js";
import { scaleModels } from "./megacity-scale.js";

const $ = (s) => document.querySelector(s);
const canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(49, 1, 2, 110000);
scene.background = new T.Color(0x03070a);
const terrainLayers = { models: true, labels: true, contours: true, slope: false, routes: false };
const streetLayers = { roads: true, paths: true, plots: true, models: false, labels: true, contours: false };
const transitLayers = { buildings: true, guideway: true, streetsLayer: true };
let ride, passenger, freight;
let journey,
  manifest,
  traceFrame = 0,
  lastTrace = 0;
let expanded = true,
  detailed = true;
const tracking = () =>
  guidedViews.has(view) ||
  [
    "ferry",
    "patrol",
    "cargo",
    "delivery",
    "cab",
    "transit",
    "freight",
    "haulcab",
    "drive",
    "flyover",
    "arcade",
  ].includes(view);
const districtLayers = { deck: true, offices: true, homes: true, supports: true };
const districtIds = new Set(
  Array.from(document.querySelectorAll(".phase-three [data-view]"), (b) => b.dataset.view),
);
const cut = [new T.Plane(new T.Vector3(0, 0, -1), 210)];
const lift = $("#lift input");
let district,
  stops,
  stop = 0;
let layers = terrainLayers,
  study;

const material = geography(scene);
const routes = new T.Group();
scene.add(routes);
// These survey lines reserve approaches. Track profiles and grades come later.
function trace(points, color, start, end) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
  const path = curve.getPoints(560).map(({ x, z }) => [x, 40 + (groundAt(x, z) ?? 0), z]);
  if (start !== undefined) path[0][1] = start;
  if (end !== undefined) path.at(-1)[1] = end;
  line(routes, path, color);
}
trace(
  [
    [101, 205],
    [211, 267],
    [209, 487],
    [321, 442],
    [409, 394],
    [541, 384],
    [626, 264],
    [643, 136],
  ].map((p) => fromPlan(...p)),
  0xffe1a6,
);
const bridge = (z) => {
  const [a, b] = fracture(z);
  const y = 55 + Math.max(groundAt(a, z), groundAt(b, z));
  line(
    routes,
    [
      [a, y, z],
      [b, y, z],
    ],
    0xffaa70,
  );
  return [a, b, y];
};
const [north, south] = crossings;
bridge(north);
const [left, right, level] = bridge(south);
trace(
  [
    [-14700, 9560],
    sites.extraction,
    [-2500, 8000],
    [3500, 8500],
    [7800, 9600],
    [left - 700, 5950],
    [left, south],
  ],
  0xffaa70,
  undefined,
  level,
);
trace(
  [
    [right, south],
    [right + 700, 2550],
    [14980, 1900],
  ],
  0xffaa70,
  level,
);
line(
  routes,
  Array.from({ length: 161 }, (_, i) => [
    1500 * Math.sin((i * Math.PI) / 80),
    230,
    1500 * Math.cos((i * Math.PI) / 80),
  ]),
  0xffe1a6,
);
const riftCenter = (z) => {
  const [a, b] = fracture(z);
  return (a + b) / 2;
};
const models = new T.Group();
scene.add(models);
function tag(name, x, y, z, range) {
  const el = document.createElement("span");
  el.className = range ? "tag dimension" : "tag";
  el.textContent = name;
  $("#tags").append(el);
  return { el, pos: new T.Vector3(x, y, z), range };
}
const tags = scaleModels(models).map(({ name, x, y, z, range }) => tag(name, x, y, z, range));
tags.push(
  ...[
    ["GARDEN", ...sites.valley],
    ["NORTH STATION", ...sites.station],
    ["WEST STEPS", ...sites.steps],
    ["EXTRACTION", ...sites.extraction],
    ["FOUNDRY", ...sites.foundry],
    ["FRACTURE", riftCenter(north), north],
  ].map(([name, x, z]) => {
    return tag(name, x, (groundAt(x, z) ?? groundAt(fracture(z)[0], z)) + 40, z);
  }),
);

// Presets use camera and focus positions, so a valley view can sit below the rim.
const streetViews = {
  streets: [
    [360, 12500, 6800],
    [200, 150, -1220],
    "PHASE 02  /  STREET NETWORK",
    "Three centers",
    "Follow the gold trade road from West Steps through the valley to North Station. Copper marks paths and stairs.",
  ],
  quays: [
    [520, 1130, 1460],
    [0, 60, -210],
    "01  /  LOWER VALLEY",
    "The quays",
    "Four local bridges link the river streets. The high road crosses above them at the northern bend.",
  ],
  market: [
    [-2240, 905, 1850],
    [-1040, 135, 945],
    "01  /  DISK RIM",
    "Old market",
    "Small amber plots follow the outer rim. The diagonal stair lane cuts downhill toward the quays.",
  ],
  west: [
    [-5650, 2040, 4290],
    [-6750, 180, 2780],
    "03  /  HILLSIDE",
    "West Steps",
    "Lanes trace the hills at 22 m elevation intervals. The longer road doubles back while the stair alleys cut uphill.",
  ],
  station: [
    [7390, 1790, -2970],
    [6790, 202, -4600],
    "02  /  STATION APPROACH",
    "North Station",
    "Streets fan out below the ridge. The long gap at the top leaves space for the station and its tracks.",
  ],
  crossing: [
    [10400, 845, -824],
    [10320, 254, -2060],
    "ROUTE C  /  EAST AVENUE",
    "Rift crossing",
    "The avenue spans the rift without piers in the void. The southern crossing stays reserved for freight.",
  ],
  trade: [
    [0, 500, 0],
    [0, 0, 0],
    "WEST STEPS  →  NORTH STATION",
    "Old trade road",
    "Move the slider to trace the road through all three neighborhoods. Drag to inspect any stop.",
  ],
};
const views = {
  ...rideViews,
  ...freightViews,
  ...streetViews,
  wide: [
    [6000, 25700, 28200],
    [0, 0, 3400],
    "30 × 30 KM",
    "River basin",
    "Two rivers meet east of the garden. The mountains open into low industrial land to the south.",
  ],
  scale: [
    [-431, 173, 1238],
    [-452, 149, 1147],
    "REFERENCE MODELS",
    "Street scale",
    "Compare a 12 m bus with an 8 m house and a 40 m apartment block. The same 200 m office stands by the river and rift.",
  ],
  skyline: [
    [128, 727, 2230],
    [0, 513, 0],
    "DISTRICT 01",
    "Tower scale",
    "The three towers rise 810, 824 and 1,010 m from a deck 230 m above the river. Turn on Routes for the disk outline.",
  ],
  summit: [
    [-7400, 1380, -11450],
    [1600, 220, 1100],
    "NORTH RANGE",
    "Over the ridge",
    "Look south across the basin toward the lower banks and the mountain passes beyond.",
  ],
  delta: [
    [6250, 1570, 5650],
    [3950, 0, 1030],
    "EAST BANK",
    "The confluence",
    "The tributary curls around the peninsula before it joins the wider river.",
  ],
  valley: [
    [220, 129, 1120],
    [0, 100, -120],
    "DISTRICT 01",
    "Garden valley",
    "The future lawn sits 200 m above the channel. Turn on Routes to see the 3 km disk outline.",
  ],
  rift: [
    [11300, 1150, 300],
    [10300, 238, -2130],
    "ROUTE C",
    "The Fracture",
    "The northern crossing spans about 660 m. Compare the gap with a 200 m office on each side.",
  ],
  depth: [
    [riftCenter(-1820), -325, -1820],
    [riftCenter(-2300), -95, -2300],
    "BELOW THE RIM",
    "Inside the rift",
    "The walls fade into darkness. The inhabited ledges and older ruins will come in the architecture pass.",
  ],
};
const target = new T.Vector3(),
  orbit = new T.Spherical();
let view,
  flying = false;
let streamFrame = 0,
  lastStreamPaint = 0;
function fillStreets() {
  streamFrame = 0;
  if (layers !== transitLayers || !passenger?.stream.pending) return;
  passenger.stream.advance(camera.position, graphics.level === 0);
  if (passenger.stream.pending) streamFrame = requestAnimationFrame(fillStreets);
  // Reduced motion can leave the view without a continuous frame loop.
  if (!passenger.stream.pending || performance.now() - lastStreamPaint >= 180) render();
}
function render() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const inRide = layers === transitLayers;
  const seconds = reduced.matches ? 0 : performance.now() / 1000;
  if (inRide) passenger.visuals(seconds, camera.position, view === "cargo");
  else ambientTime.value = seconds;
  camera.position.setFromSpherical(orbit).add(target);
  camera.lookAt(target);
  const waterOrAir = view === "ferry" || view === "patrol";
  if (manifest) {
    const now = performance.now();
    manifest.tick(lastTrace ? Math.min(0.35, (now - lastTrace) / 1000) : 0);
    lastTrace = now;
    if (!traceFrame && manifest.playing)
      traceFrame = requestAnimationFrame(() => {
        traceFrame = 0;
        if (manifest) render();
      });
  }
  if (manifest || waterOrAir) {
    const { x, y, z, heading, polar, radius } = manifest
      ? manifest.follow(camera.aspect)
      : passenger.data.activity.focus(view, camera.aspect);
    camera.position.setFromSpherical(new T.Spherical(radius, polar, heading)).add(new T.Vector3(x, y, z));
    camera.lookAt(x, y, z);
  } else if (tracking()) ride.track(camera, view);
  camera.updateMatrixWorld();
  const isFreight = inRide && ride === freight;
  cutUniforms.freightView.value = isFreight;
  const pilot = layers === districtLayers || inRide;
  if (inRide) {
    if (passenger.stream.pending && !streamFrame) {
      passenger.stream.advance(camera.position, graphics.level === 0);
      streamFrame = requestAnimationFrame(fillStreets);
    }
    const growth = Object.hasOwn(growthViews, view);
    const closeup = Object.hasOwn(detailViews, view);
    passenger.showExpansion(!growth || closeup || expanded);
    // Keep skyline signals in wide views where rooftop props are hidden.
    passenger.showDetails(closeup ? detailed : !growth, layers.buildings && (!closeup || detailed));
    ride.town.visible = layers.buildings;
    ride.streetsGroup.visible = layers.streetsLayer;
    if (view === "linemap" || view === "freightmap") ride.labels(camera, w, h);
    ride.rail.visible = layers.guideway;
    if (isFreight) {
      passenger.town.visible = growth ? layers.buildings : layers.streetsLayer;
      passenger.streetsGroup.visible = layers.streetsLayer;
      passenger.rail.visible = layers.guideway;
    }
  }
  if (study) study.marketWalks.visible = pilot && (!inRide || layers.streetsLayer);
  if (study)
    for (const [key, layer] of Object.entries(study.layers))
      layer.visible = pilot ? key !== "plots" && (!inRide || layers.streetsLayer) : !!layers[key];
  if (district) {
    district.ground.visible = pilot && (!inRide || (isFreight ? layers.streetsLayer : layers.buildings));
    district.upper.visible =
      pilot && (isFreight ? layers.streetsLayer : inRide ? layers.buildings : layers.deck);
    district.homes.visible = inRide || !!layers.homes;
    district.structure.visible = inRide || !!layers.supports;
    district.offices.visible = inRide || !!layers.offices;
    const rise = view === "lift" ? Number(lift.value) : 0;
    district.upper.position.y = rise;
    $("#lift output").textContent = "+" + rise + " m";
  }
  renderer.clippingPlanes = view === "section" ? cut : [];
  material.uniforms.section.value = view === "section";
  material.uniforms.district.value = pilot;
  material.uniforms.excavated.value = inRide && layers.streetsLayer;
  models.visible = !!layers.models;
  routes.visible = !!layers.routes;
  material.uniforms.contours.value = !!layers.contours;
  material.uniforms.slope.value = !!layers.slope;
  lastStreamPaint = performance.now();
  // Neighborhood and terrain studies have no running train clock.
  // Keep currents, patrols and room lighting moving there as well.
  if (!manifest && !fxFrame && !ride?.playing && !flying && !reduced.matches) {
    fxFrame = requestAnimationFrame(() => {
      fxFrame = 0;
      if (!manifest && !ride?.playing && !flying) render();
    });
  }
  graphics.updateLight();
  renderer.render(scene, camera);
  if (inRide && (manifest?.playing || ride.playing || flying || fxFrame)) {
    const now = performance.now();
    if (!sampleTime) sampleTime = now;
    samples++;
    if (now - sampleTime >= 500) {
      const fps = (samples * 1000) / (now - sampleTime);
      sampleTime = now;
      samples = 0;
      graphics.sample(fps);
    }
  } else sampleTime = samples = 0;
  if (inRide) {
    for (const { el } of tags) if (!el.hidden) el.hidden = true;
    return;
  }
  const captionBottom = $("#info").getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
  const placed = [];
  for (const { el, pos, range } of tags) {
    const v = pos.clone().project(camera);
    const x = (w * (v.x + 1)) / 2,
      y = (h * (1 - v.y)) / 2;
    el.hidden =
      !layers.labels ||
      (range && (!layers.models || camera.position.distanceTo(pos) > range)) ||
      camera.position.y < 0 ||
      v.z < -1 ||
      v.z > 1 ||
      x < 46 ||
      x > w - 46 ||
      y < 54 ||
      y > h - 48 ||
      (y < captionBottom + 44 && x < Math.min(w * 0.72, 350) + 30) ||
      (w > 760 && y < 120 && x > w - 220) ||
      placed.some(([u, t]) => Math.abs(u - x) < (range ? (w < 760 ? 61 : 85) : 100) && Math.abs(t - y) < 40);
    if (!el.hidden) {
      el.style.left = x + "px";
      el.style.top = y + "px";
      placed.push([x, y]);
    }
  }
  const { x, y, z } = camera.position;
  $("#status").textContent =
    "Y  " +
    Math.round(y).toLocaleString("en-US") +
    " m\nX  " +
    (x / 1000).toFixed(1) +
    "   Z  " +
    (z / 1000).toFixed(1) +
    " km";
}
const clamp = T.MathUtils.clamp;
const wideFactor = (aspect) => clamp(1.23 / aspect, 1, 2.12);
function referenceFit(id, aspect) {
  if (Object.hasOwn(growthViews, id)) return clamp((id === "basin" ? 1.5 : 1) / aspect, 1, 2.6);
  if (id === "freightmap") return clamp(1.48 / aspect, 1, 3.65);
  if (id === "gorge") return clamp(1.37 / aspect, 1, 3.0);
  if (["shafts", "mill", "furnaces", "riverhaul"].includes(id)) return clamp(1.1 / aspect, 1, 2.24);
  if (id === "linemap") return clamp(1.38 / aspect, 1, 3.6);
  if (["exchange", "viaduct", "corridor", "terminus"].includes(id)) return clamp(0.94 / aspect, 1, 1.95);
  if (id === "district" || id === "lift") return clamp(1.32 / aspect, 1, 2.5);
  if (id === "section") return clamp(1.14 / aspect, 1, 2.1);
  if (id === "openings" || id === "gates") return clamp(0.88 / aspect, 1, 1.65);
  if (id === "streets") return clamp(1.53 / aspect, 1, 3.35);
  if (Object.hasOwn(streetViews, id) && id !== "trade") return clamp(1.35 / aspect, 1, 2.65);
  if (id === "scale") return clamp(1.16 / aspect, 1, 2.65);
  if (id === "skyline") return clamp(0.86 / aspect, 1, 1.95);
  return 1;
}
function currentView() {
  return layers === districtLayers ? stops[view][stop] : views[view];
}
function updateCaption() {
  const modelView = view === "scale" || view === "skyline";
  if (view === "rift" && !layers.models) {
    $("#caption").textContent =
      "Two future crossings span the cut. The higher walls will hold homes, with abandoned levels farther down.";
    return;
  }
  $("#caption").textContent =
    modelView && !layers.models
      ? "Turn on Models to restore the scale references at this viewpoint."
      : currentView()[4];
}
const travel = $("#travel input");
function followRoad() {
  const m = (Number(travel.value) / 1000) * study.length;
  const focus = study.at(m),
    direction = study.at(m + 120).sub(study.at(m - 120));
  direction.y = 0;
  direction.normalize();
  const back = direction.clone().multiplyScalar(-285);
  back.y = 193;
  orbit.setFromVector3(back);
  target.copy(focus);
  $("#travel output").textContent = (m / 1000).toFixed(2) + " km";
  render();
}
travel.oninput = followRoad;
function legend() {
  if (layers === districtLayers) {
    $(".key").textContent = "COPPER · OLD TOWN   /   GOLD · GARDEN WALKS";
    $("#offices").disabled = !layers.deck;
    return;
  }
  $(".key").textContent =
    layers === streetLayers
      ? "GOLD · AVENUES   /   COPPER · FOOTWAYS"
      : layers.slope
        ? "TEAL · FLAT   /   AMBER · STEEP"
        : layers.routes
          ? "PROPOSED CORRIDORS   /   DISK RIM"
          : "RIVER LEVEL   0 M";
}
function select(id, index = 0, reset = false) {
  if (manifest) {
    cancelAnimationFrame(traceFrame);
    traceFrame = lastTrace = 0;
    manifest.close();
    manifest = null;
  }
  stop = index;
  view = districtIds.has(id) || Object.hasOwn(views, id) ? id : "lanterns";
  const inDistrict = districtIds.has(view);
  const isFreight = Object.hasOwn(freightViews, view);
  const inRide = isFreight || Object.hasOwn(rideViews, view);
  graphics.setNeighborhoods(inRide);
  const streets = Object.hasOwn(streetViews, view);
  if ((streets || inDistrict || inRide) && !study) study = buildStreetStudy(scene);
  if ((inDistrict || inRide) && !district) {
    district = buildDistrict(new T.Group(), new T.Group(), study.network);
    scene.add(district.ground, district.upper);
    stops = districtViews(district);
  }
  const next = isFreight ? freight : passenger;
  if (ride && (!inRide || ride !== next)) ride.select(null);
  if (inRide && !passenger) {
    passenger = rideController(scene, study.network, render);
  }
  if (inRide) passenger.quality(graphics.level, graphics.lidar);
  if (isFreight && !freight) freight = rideController(scene, study.network, render, true);
  ride = isFreight ? freight : passenger;
  if (passenger) {
    passenger.root.visible = inRide;
    if (isFreight) passenger.marker.visible = passenger.overview.visible = false;
  }
  const driving = Object.hasOwn(roadViews, view);
  const growth = Object.hasOwn(growthViews, view);
  const detail = Object.hasOwn(detailViews, view) || view === "transfer";
  document.body.classList.toggle("detail", detail);
  if (reset) detailed = true;
  $("#detail-toggle").hidden = view === "transfer";
  $("#detail-toggle").setAttribute("aria-pressed", String(detailed));
  document.body.classList.toggle("growth", growth);
  if (reset) expanded = true;
  $("#new-blocks").setAttribute("aria-pressed", String(expanded));
  document.body.classList.toggle("driving", driving);
  document.body.classList.toggle("freight", isFreight);
  $("#buildings").textContent = isFreight && !growth ? "Factories" : "Buildings";
  $("#guideway").textContent = isFreight ? "Tracks" : "Rail & stops";
  $("#streetsLayer").textContent = isFreight && !growth ? "Districts" : driving ? "Roads" : "Streets";
  document.body.classList.toggle("riding", inRide);
  document.body.classList.toggle("tracking", tracking());
  const inside = Object.hasOwn(insideViews, view);
  document.body.classList.toggle("inside", inside);
  const works = Object.hasOwn(worksViews, view);
  document.body.classList.toggle("works", works);
  const depths = Object.hasOwn(depthViews, view);
  document.body.classList.toggle("depths", depths);
  document.body.classList.toggle("manifest", view === "cargo" || guidedViews.has(view));
  $("#ride").hidden = !inRide || growth || view === "cargo";
  if (inRide) ride.select(view, reset);
  else $("#stationLabels").hidden = true;
  if (view === "ferry" || view === "patrol") {
    transitLayers.streetsLayer = transitLayers.buildings = true;
    expanded = true;
    $("#new-blocks").setAttribute("aria-pressed", "true");
  }
  if (view === "cargo" || guidedViews.has(view)) {
    // The press and both docks live on different study layers.
    Object.assign(transitLayers, { buildings: true, guideway: true, streetsLayer: true });
    if (view === "cargo" && !journey) {
      journey = buildCargoJourney(freight.data, passenger.delivery);
      scene.add(journey.root);
    }
    manifest = createManifest(
      passenger.data.journeys[view] ?? journey,
      () =>
        $(
          view === "coach"
            ? '[data-view="eastbend"]'
            : inside
              ? '[data-view="lobby"]'
              : works
                ? '[data-view="yard"]'
                : depths
                  ? '[data-view="ledges"]'
                  : '[data-view="freight"]',
        ).click(),
      () => {
        lastTrace = 0;
        render();
      },
    );
  }
  layers = inRide ? transitLayers : inDistrict ? districtLayers : streets ? streetLayers : terrainLayers;
  document.body.classList.toggle("district", inDistrict);
  $("#lift").hidden = view !== "lift";
  if (view === "lift") lift.value = 950;
  const count = inDistrict ? stops[view].length : 0;
  $("#stops").hidden = count < 2;
  if (count) $("#stops output").textContent = stop + 1 + " / " + count;
  camera.fov = tracking()
    ? view === "cab" || view === "haulcab"
      ? 74
      : 57
    : ["terraces", "under", "bazaar"].includes(view)
      ? 72
      : 49;
  camera.near = tracking() || detail ? 0.12 : inDistrict ? 0.45 : 2;
  camera.updateProjectionMatrix();

  document.body.classList.toggle("streets", streets);
  $("#travel").hidden = view !== "trade";
  const phase =
    view === "cargo" || view === "delivery"
      ? view
      : inside
        ? "atrium"
        : works
          ? "rebuild"
          : depths
            ? "ledges"
            : detail
              ? "lanterns"
              : growth
                ? "landing"
                : driving
                  ? "expressway"
                  : isFreight
                    ? "freight"
                    : inRide
                      ? "transit"
                      : inDistrict
                        ? "district"
                        : streets
                          ? "streets"
                          : "terrain";
  for (const b of document.querySelectorAll("[data-phase]"))
    b.setAttribute("aria-pressed", String(b.dataset.phase === phase));
  const selectedPhase = document.querySelector('[data-phase][aria-pressed="true"]');
  if (selectedPhase) selectedPhase.scrollIntoView({ block: "nearest", inline: "nearest" });
  for (const [key, visible] of Object.entries(layers))
    $("#" + key).setAttribute("aria-pressed", String(visible));
  legend();
  // In portrait, look across the street so both the blade and counter fit.
  const [defaultEye, defaultFocus, kicker, title] = currentView();
  const [eye, focus] =
    view === "lanterns" && camera.aspect < 1.2 ? portraitLanterns : [defaultEye, defaultFocus];
  target.fromArray(focus);
  orbit.setFromVector3(new T.Vector3(...eye).sub(target));
  if (view === "wide") orbit.radius *= wideFactor(camera.aspect);
  orbit.radius *= referenceFit(view, camera.aspect);
  $("#kicker").textContent = kicker;
  $("h1").textContent = title;
  updateCaption();
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  if (view === "trade") {
    travel.value = 507;
    followRoad();
  } else render();
}
for (const b of document.querySelectorAll("[data-view],[data-phase]")) {
  b.onclick = () => {
    const id = b.dataset.view ?? (b.dataset.phase === "terrain" ? "wide" : b.dataset.phase);
    history.replaceState(null, "", "#" + id);
    select(id);
  };
}
for (const key of Object.keys({ ...terrainLayers, ...streetLayers, ...districtLayers, ...transitLayers })) {
  $("#" + key).onclick = (e) => {
    layers[key] = !layers[key];
    updateCaption();
    e.currentTarget.setAttribute("aria-pressed", String(layers[key]));
    legend();
    render();
  };
}
$("#detail-toggle").onclick = () => {
  detailed = !detailed;
  $("#detail-toggle").setAttribute("aria-pressed", String(detailed));
  render();
};
$("#new-blocks").onclick = () => {
  expanded = !expanded;
  $("#new-blocks").setAttribute("aria-pressed", String(expanded));
  render();
};
lift.oninput = render;
for (const [i, b] of [...document.querySelectorAll("#stops button")].entries()) {
  b.onclick = () => {
    const count = stops[view].length;
    select(view, (stop + count + (i ? 1 : -1)) % count);
  };
}
$("#reset").onclick = () => {
  if (layers === districtLayers || layers === transitLayers)
    for (const key of Object.keys(layers)) layers[key] = true;
  select(view, stop, true);
};
let fxFrame = 0,
  sampleTime = 0,
  samples = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
reduced.addEventListener("change", render);
const graphics = graphicsMenu($("header"), renderer, {
  study: true,
  onChange(level, lidar) {
    passenger?.quality(level, lidar);
    if (view) render();
  },
});
graphics.activate(true);
// Refresh the slow lighting cycle even when the ambient loop is paused.
setInterval(() => {
  if (graphics.cycling && !document.hidden && performance.now() - lastStreamPaint >= 950) render();
}, 1000);
function size() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  graphics.resize();
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
}
size();
select(location.hash.slice(1));
new ResizeObserver(() => {
  const oldAspect = camera.aspect;
  size();
  orbit.radius *= referenceFit(view, camera.aspect) / referenceFit(view, oldAspect);
  if (view === "wide" && orbit.radius > 30000)
    orbit.radius = clamp((orbit.radius * wideFactor(camera.aspect)) / wideFactor(oldAspect), 30000, 80000);
  render();
}).observe(canvas);
window.addEventListener("hashchange", () => select(location.hash.slice(1)));

const held = new Set(),
  touches = new Map();

function zoom(mult) {
  orbit.radius = clamp(orbit.radius * mult, Object.hasOwn(detailViews, view) ? 1 : 30, 80000);
}
function move(right, up, forward) {
  const delta = new T.Vector3(right, up, -forward).applyQuaternion(camera.quaternion);
  target.add(delta);
  target.x = clamp(target.x, -70000, 70000);
  target.z = clamp(target.z, -70000, 70000);
  target.y = clamp(target.y, -2450, 70000);
}
canvas.onpointerdown = (e) => {
  if (tracking()) return;
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
};
canvas.onlostpointercapture = (e) => touches.delete(e.pointerId);
canvas.onpointermove = (e) => {
  const old = touches.get(e.pointerId);
  if (!old) return;
  const dx = e.clientX - old.clientX,
    dy = e.clientY - old.clientY;
  const other = [...touches.values()].find((p) => p.pointerId !== e.pointerId);
  const scale = orbit.radius / canvas.clientHeight;
  if (other) {
    const dist = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
    zoom(Math.max(1, dist(old)) / Math.max(1, dist(e)));
    move(-dx * scale * 0.5, dy * scale * 0.5, 0);
  } else if (e.shiftKey || e.buttons === 2) move(-dx * scale, dy * scale, 0);
  else {
    orbit.theta -= dx * 0.005;
    orbit.phi = clamp(orbit.phi - dy * 0.005, 0.02, Math.PI - 0.02);
  }
  touches.set(e.pointerId, e);
  render();
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  if (tracking()) return;
  e.preventDefault();
  zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0012, -0.5, 0.5)));
  render();
};
let last = 0;
function fly(t) {
  if (!held.size) {
    flying = false;
    if (layers === transitLayers && !ride.playing) render();
    return;
  }
  const axis = (a, b) => Number(held.has(a)) - Number(held.has(b));
  const speed =
    Math.min(0.06, Math.max(0, (t - last) / 1000)) *
    clamp(Math.max(orbit.radius * 0.66, Math.abs(camera.position.y) * 0.5), 165, 4200) *
    (held.has("shift") ? 4 : 1);
  last = t;
  // Fly about the eye, keeping a short focus distance for steering.
  if (orbit.radius > 100) {
    orbit.radius = 100;
    target.copy(camera.position).addScaledVector(camera.getWorldDirection(new T.Vector3()), orbit.radius);
  }
  target.y += speed * axis("e", "q");
  move(speed * axis("d", "a"), 0, speed * axis("w", "s"));
  render();
  requestAnimationFrame(fly);
}
window.addEventListener("keydown", (e) => {
  if (tracking()) return;
  const k = e.key.toLowerCase();
  if (e.metaKey || e.altKey || e.ctrlKey || !["w", "a", "s", "d", "q", "e", "shift"].includes(k)) return;
  if (k === "shift" && !held.size) return;
  if (!flying) {
    flying = true;
    last = performance.now();
    requestAnimationFrame(fly);
  }
  held.add(k);
  if (e.shiftKey) held.add("shift");
});
window.addEventListener("keyup", (e) => {
  held.delete(e.key.toLowerCase());
  if (held.size === 1 && held.has("shift")) held.clear();
});
window.addEventListener("blur", () => held.clear());
