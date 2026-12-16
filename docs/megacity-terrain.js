import { freightViews } from "./megacity-freight.js";
import { cutUniforms, boreShader } from "./megacity-freight-track.js";
import { rideController, rideViews } from "./megacity-ride.js";
import * as T from "../map/vendor/three.js";
import {
  HALF,
  sites,
  fracture,
  groundAt,
  surface,
  crossings,
  fromPlan,
} from "../js/cities/megacity-terrain.js";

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
const tracking = () => ["cab", "transit", "freight", "haulcab"].includes(view);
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

// Denser rows near the pilot channel. The eastern strip has two independent
// edges at every row. No top triangles cross the open rift.
function range(a, b, n) {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
}
function geography() {
  const x0 = [...range(-HALF, -700, 184), ...range(-700, 700, 70), ...range(700, 7100, 82)];
  const rows = [...range(-HALF, -3000, 155), ...range(-3000, 3000, 150), ...range(3000, HALF, 155), HALF];
  const pos = [],
    shore = [],
    indices = [],
    walls = [],
    lips = [[], []],
    dots = [];
  const cut = x0.length + 90;
  let stride;
  for (const [j, z] of rows.entries()) {
    const [west, east] = fracture(z);
    const xs = [...x0, ...range(7100, west, 90), west, ...range(east, HALF, 83), HALF];
    stride = xs.length;
    for (const [i, x] of xs.entries()) {
      const sample = surface(x, z),
        y = sample.height;
      pos.push(x, y, z);
      shore.push(sample.shore);
      const b = j * stride + i;
      if (i > 0 && j > 0 && i !== cut + 1)
        indices.push(b - stride - 1, b - 1, b, b - stride - 1, b, b - stride);
      if (i === cut || i === cut + 1) {
        const edge = lips[i - cut];
        if (j > 0) {
          const [u, h, v] = edge.at(-1);
          if (east > west || lips[0][j - 1][0] !== lips[1][j - 1][0]) {
            walls.push(u, h, v, x, y, z, x, -2600, z, u, h, v, x, -2600, z, u, -2600, v);
          }
        }
        edge.push([x, y, z]);
      }
      if (Math.max(Math.abs(x), Math.abs(z)) > 13400) dots.push(x, y, z);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("shore", new T.Float32BufferAttribute(shore, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...cutUniforms,
      district: { value: false },
      section: { value: false },
      contours: { value: true },
      slope: { value: false },
    },
    vertexShader: `
    attribute float shore;
    varying vec3 p,n;
    varying float bank;
    void main(){p=position;n=normal;bank=shore;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
   `,
    fragmentShader: `
    varying vec3 p,n;
    varying float bank;
    uniform bool contours,slope,section,district;
    ${boreShader}
    float line(float value,float size){
      float d=abs(fract(value+.5)-.5), w=max(.0001,fwidth(value));
      return (1.-smoothstep(0.,size*w,d))*(1.-smoothstep(.28,.85,w));
    }
    float hash(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.00584))));}
    void main(){
      if((section && p.z>210.) || insideRail(p))discard;
      float edge=max(abs(p.x),abs(p.z));
      float erosion=smoothstep(13400.,15000.,edge);
      if(erosion>hash(floor(p.xz/33.)))discard;
      vec3 normal=normalize(n);
      float steep=1.-clamp(normal.y,0.,1.);
      float h=clamp(p.y/1900.,0.,1.);
      float sun=clamp(dot(normal,normalize(vec3(-.7,.52,-.44))),0.,1.);
      vec3 col=mix(vec3(.011,.060,.072),vec3(.058,.275,.261),sqrt(h));
      col=mix(col,vec3(.4,.68,.66),h*h);
      col*=.26+1.43*sun;
      if(slope)col=mix(vec3(.024,.154,.124),vec3(.95,.28,.08),smoothstep(.003,.116,steep))*(.35+sun);
      if(contours){
        float c=line(p.y/40.,1.04)*.30+line(p.y/200.,1.25)*.35;
        col+=vec3(.23,.66,.61)*c*smoothstep(3.,28.,p.y);
      }
      if(district){
        float dist=length(p.xz);
        col*=.12+.13*smoothstep(1440.,1560.,dist);
        col+=vec3(.006,.027,.032)*line(p.y/12.,.8)*smoothstep(.2,2.,p.y);
        col*=1.-(freightView?.46:.90)*smoothstep(1800.,9400.,dist);
      }
      if(bank<0.){
        col=vec3(.005,.084,.155)+vec3(.012,.16,.22)*exp(bank/130.);
        col+=vec3(.09,.30,.37)*line(bank/65.,1.15)*.5;
        vec2 cell=floor(p.xz/21.);
        col+=vec3(.23,.47,.58)*step(.82,hash(cell))*(1.-smoothstep(.04,.25,length(fract(p.xz/21.)-.5)));
      }
      col+=vec3(.22,.81,.92)*(1.-smoothstep(0.,max(2.,fwidth(bank)*1.35),abs(bank)));
      if(district && bank<0.) col*=.43;
      col*=1.-.72*erosion;
      float haze=smoothstep(20000.,96000.,distance(cameraPosition,p));
      gl_FragColor=vec4(mix(col,vec3(.001,.004,.007),haze*.62),1.);
      #include <colorspace_fragment>
    }
   `,
  });
  scene.add(new T.Mesh(geo, mat));
  const wall = new T.BufferGeometry();
  wall.setAttribute("position", new T.Float32BufferAttribute(walls, 3));
  scene.add(
    new T.Mesh(
      wall,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: cutUniforms,
        vertexShader: `varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `
    varying vec3 p;
    ${boreShader}
    void main(){
      if(insideRail(p))discard;
      float fade=smoothstep(-1800.,220.,p.y);
      float band=fract(p.y/84.);
      float rib=fract((p.z+p.x*.23)/52.);
      float lit=.53+.22*sin(p.z*.021)+.19*cos(p.x*.009);
      vec3 col=vec3(.102,.117,.27)*lit*(.38+.45*step(.96,band)+.25*step(.96,rib));
      gl_FragColor=vec4(col*fade*fade,1.);
      #include <colorspace_fragment>
    }
   `,
      }),
    ),
  );
  for (const lip of lips)
    line(
      scene,
      lip.filter(([x, y, z]) => {
        const [a, b] = fracture(z);
        return a !== b;
      }),
      0xc0b6ff,
    );
  const cloud = new T.BufferGeometry();
  cloud.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  scene.add(new T.Points(cloud, new T.PointsMaterial({ color: 0x559693, size: 1.1, sizeAttenuation: false })));
  return mat;
}
function line(group, pts, color) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
  group.add(new T.Line(g, new T.LineBasicMaterial({ color })));
}
const material = geography();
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
let view;
function render() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  camera.position.setFromSpherical(orbit).add(target);
  camera.lookAt(target);
  if (tracking()) ride.track(camera, view);
  camera.updateMatrixWorld();
  const inRide = layers === transitLayers;
  const isFreight = inRide && ride === freight;
  cutUniforms.freightView.value = isFreight;
  const pilot = layers === districtLayers || inRide;
  if (inRide) {
    ride.town.visible = layers.buildings;
    ride.streetsGroup.visible = layers.streetsLayer;
    if (view === "linemap" || view === "freightmap") ride.labels(camera, w, h);
    ride.rail.visible = layers.guideway;
    if (isFreight) {
      passenger.town.visible = passenger.streetsGroup.visible = layers.streetsLayer;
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
  models.visible = !!layers.models;
  routes.visible = !!layers.routes;
  material.uniforms.contours.value = !!layers.contours;
  material.uniforms.slope.value = !!layers.slope;
  renderer.render(scene, camera);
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
  stop = index;
  view = districtIds.has(id) || Object.hasOwn(views, id) ? id : "freight";
  const inDistrict = districtIds.has(view);
  const isFreight = Object.hasOwn(freightViews, view);
  const inRide = isFreight || Object.hasOwn(rideViews, view);
  const streets = Object.hasOwn(streetViews, view);
  if ((streets || inDistrict || inRide) && !study) study = buildStreetStudy(scene);
  if ((inDistrict || inRide) && !district) {
    district = buildDistrict(new T.Group(), new T.Group(), study.network);
    scene.add(district.ground, district.upper);
    stops = districtViews(district);
  }
  const next = isFreight ? freight : passenger;
  if (ride && (!inRide || ride !== next)) ride.select(null);
  if (inRide && !passenger) passenger = rideController(scene, study.network, render, renderer);
  if (isFreight && !freight) freight = rideController(scene, study.network, render, renderer, true);
  ride = isFreight ? freight : passenger;
  if (passenger) {
    passenger.root.visible = inRide;
    if (isFreight) passenger.marker.visible = passenger.overview.visible = false;
  }
  document.body.classList.toggle("freight", isFreight);
  $("#buildings").textContent = isFreight ? "Factories" : "Buildings";
  $("#guideway").textContent = isFreight ? "Tracks" : "Rail & stops";
  $("#streetsLayer").textContent = isFreight ? "Districts" : "Streets";
  document.body.classList.toggle("riding", inRide);
  document.body.classList.toggle("tracking", tracking());
  $("#ride").hidden = !inRide;
  if (inRide) ride.select(view, reset);
  else $("#stationLabels").hidden = true;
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
  camera.near = tracking() ? 0.12 : inDistrict ? 0.45 : 2;
  camera.updateProjectionMatrix();

  document.body.classList.toggle("streets", streets);
  $("#travel").hidden = view !== "trade";
  document
    .querySelectorAll("[data-phase]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(
          b.dataset.phase ===
            (isFreight
              ? "freight"
              : inRide
                ? "transit"
                : inDistrict
                  ? "district"
                  : streets
                    ? "streets"
                    : "terrain"),
        ),
      ),
    );
  for (const [key, visible] of Object.entries(layers))
    $("#" + key).setAttribute("aria-pressed", String(visible));
  legend();
  const [eye, focus, kicker, title] = currentView();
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
function size() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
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
let flying = false;

function zoom(mult) {
  orbit.radius = clamp(orbit.radius * mult, 30, 80000);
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
