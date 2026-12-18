import { buildDelivery } from "./megacity-delivery.js";
import { buildFreight, freightViews } from "./megacity-freight.js";
import * as T from "../map/vendor/three.js";
import { buildLine } from "./megacity-line.js";

import { growthViews } from "../js/cities/megacity-views.js";
import { generateCorridor } from "../js/cities/megacity.js";
import { buildExpressway } from "../js/megacity-expressway.js";

export const roadViews = {
  delivery: [[0, 0, 0], [0, 0, 0], "08   /   WORKSHOP QUARTER", "Workshop run", ""],
  expressway: [
    [-3440, 775, 1870],
    [-3680, 224, 1410],
    "04C   /   LOW QUAY",
    "Two crossings",
    "The amber ramp passes above the through lanes twice. Follow either lane east to the Garden District.",
    1120,
  ],
  drive: [[0, 0, 0], [0, 0, 0], "TRADE ROAD   /   EASTBOUND", "Drive east", ""],
  flyover: [[0, 0, 0], [0, 0, 0], "LOW QUAY   /   UPPER RAMP", "Over the station", ""],
  concourse: [
    [-2650, 320, 1080],
    [-2350, 267, 885],
    "RIM APPROACH   /   LEVEL 230",
    "Sky concourse",
    "The same beams that carry the viaduct now support shops, apartments and overhead passages.",
    2470,
  ],
  arcade: [[0, 0, 0], [0, 0, 0], "CONCOURSE   /   EASTBOUND", "Under the shops", "", 2470],
  arrival: [
    [-1580, 415, 914],
    [-1510, 217, 567],
    "GARDEN DISTRICT   /   ARRIVAL",
    "At the rim",
    "The road reaches the outer promenade. Look below the deck for the old market.",
    3470,
  ],
};
export const rideViews = {
  ...roadViews,
  transit: [[0, 0, 0], [0, 0, 0], "LINE 01   /   ON BOARD", "Follow train", ""],
  cab: [[0, 0, 0], [0, 0, 0], "LINE 01   /   DRIVER VIEW", "Front window", ""],
  exchange: [
    [-1805, 225, -160],
    [-1787, 210, -308],
    "03   /   RIM EXCHANGE",
    "Homes over rails",
    "Look through the open station hall. Its upper floors are apartments.",
    6527 - 104,
  ],
  viaduct: [
    [4390, 503, -1110],
    [4130, 178, -2010],
    "04 — 05   /   TRIBUTARY",
    "River crossing",
    "The line curves across the river between two shore pylons.",
    13360,
  ],
  corridor: [
    [-3130, 654, 2150],
    [-3530, 170, 1110],
    "02   /   LOW QUAY",
    "Hillside streets",
    "Side streets branch from the trade road and turn along the slopes.",
    3370,
  ],
  terminus: [
    [6250, 538, -4380],
    [6650, 270, -4860],
    "05   /   TERMINUS",
    "North Station",
    "The line climbs out of the valley and meets the ridge above the station forecourt.",
    17540,
  ],
  linemap: [
    [40, 13800, 3010],
    [40, 0, -440],
    "LINE 01   /   FIVE STOPS",
    "West to north",
    "Choose a station to follow the train. Hide buildings to inspect the streets.",
  ],
};
const $ = (s) => document.querySelector(s);

export function rideController(scene, network, render, freight = false) {
  const corridor = freight ? null : generateCorridor(network, true);
  const highway = corridor && buildExpressway(corridor.highway);
  const delivery = corridor && buildDelivery(corridor.growth.lanes);
  const data = freight ? buildFreight(network) : buildLine(network, corridor, true);
  if (highway) {
    data.streetsGroup.add(highway.root, delivery.root, data.activity.root);
    data.train.add(highway.traffic);
  }
  let driving = false,
    delivering = false;
  const views = freight ? freightViews : rideViews;
  const map = freight ? "freightmap" : "linemap";
  const home = freight ? "freight" : "transit";
  const { line, clock, rail, train, town, streetsGroup, move } = data;
  const root = new T.Group();
  const marker = new T.Mesh(
    new T.SphereGeometry(107, 12, 8),
    new T.MeshBasicMaterial({ color: 0xffda74, depthTest: false }),
  );
  marker.renderOrder = 20;
  const buttons = [];
  const overview = new T.Group(),
    route = new T.BufferGeometry();
  const verts = [],
    faces = [];
  for (const [i, p] of line.points.entries()) {
    const { dx, dz } = line.frame(p.m);
    for (const side of [-1, 1]) verts.push(p.x - side * dz * 30, p.y, p.z + side * dx * 30);
    const k = i * 2;
    if (i) faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  route.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  route.setIndex(faces);
  overview.add(
    new T.Mesh(route, new T.MeshBasicMaterial({ color: 0xffb747, depthTest: false, side: T.DoubleSide })),
  );
  overview.children[0].renderOrder = 17;
  for (const stop of line.stations) {
    const dot = new T.Mesh(
      new T.SphereGeometry(62, 12, 8),
      new T.MeshBasicMaterial({ color: 0xbffff3, depthTest: false }),
    );
    dot.position.copy(stop);
    dot.renderOrder = 19;
    overview.add(dot);
    const button = document.createElement("button");
    button.textContent = stop.name;
    button.className = "stationJump";
    button.title = "Follow the train at " + stop.name;
    button.onclick = () => {
      time = clock.seek(stop === line.stations[0] ? stop.m : stop.m - (freight ? 400 : 145));
      document.querySelector('[data-view="' + home + '"]').click();
    };

    buttons.push({ button, dot });
  }
  root.add(town, streetsGroup, rail, train, marker, overview);
  scene.add(root);
  const play = $("#ridePlay"),
    rate = $("#rideSpeed"),
    scrub = $("#ride input"),
    readout = $("#ride output");
  const start = line.stations[0].m,
    end = line.stations.at(-1).m;
  const statusText = $("#rideStatus");
  function bindUI() {
    $("#stationLabels").replaceChildren(...buttons.map((b) => b.button));
    $("#stationTicks").replaceChildren();
    scrub.setAttribute(
      "aria-label",
      delivering
        ? "Workshop delivery timeline"
        : driving
          ? "Distance from the old trade road"
          : "Train position from " + line.stations[0].name + " to " + line.stations.at(-1).name,
    );
    rate.textContent = speed + "×";
    for (const s of driving ? [] : line.stations) {
      const mark = document.createElement("option");
      mark.value = Math.round(((s.m - start) / (end - start)) * 10000);
      mark.label = s.name;
      $("#stationTicks").append(mark);
    }
    play.onclick = toggle;
    rate.onclick = cycle;
    scrub.oninput = seek;
  }
  const initial = freight ? line.stations[0].m + 1230 : line.stations[2].m - 505;
  let previous,
    active,
    time = clock.seek(initial),
    speed = freight ? 4 : 1,
    running = false,
    frame;
  let state = move(time);
  function update() {
    const job = delivery?.move(time);
    if (delivering) {
      highway.move(time);
      move(clock.seek(2970) + time);
      const action = job.loading
        ? "Loading"
        : job.unloading
          ? "Unloading"
          : job.waiting
            ? "Signal hold"
            : job.returning
              ? "Returning empty"
              : "To receiving";
      const label = action + " · " + Math.round(job.speed * 3.6) + " km/h";
      const value = Math.round(job.m) + " m";
      readout.textContent = value;
      statusText.textContent = label;
      scrub.value = ((time % delivery.route.duration) / delivery.route.duration) * 10000;
      scrub.setAttribute("aria-valuetext", value + " · " + label);
      return;
    }
    if (driving) {
      const length = corridor.highway.road.length;
      const m = (time * highway.speed) % length;
      const upper = active === "flyover" || active === "expressway";
      highway.move((m + (upper ? 0 : length - highway.throughOffset)) / highway.speed);
      move(clock.seek(2970) + time);
      state = { m, upper };
      const location =
        m < 500
          ? "Trade road"
          : m < 2100
            ? "Low Quay"
            : m < 2510
              ? "Approach"
              : m < 2900
                ? "Sky concourse"
                : "Garden rim";
      const value = (m / 1000).toFixed(2) + " km";
      readout.textContent = value;
      statusText.textContent = location + "  ·  3.61 km eastbound";
      scrub.value = (m / length) * 10000;
      scrub.setAttribute("aria-valuetext", value + " · " + location);
      return;
    }
    highway?.move(time);
    state = move(time);
    marker.position.copy(line.at(state.m));
    scrub.value = ((state.m - start) / (end - start)) * 10000;
    const value = ((state.m - start) / 1000).toFixed(2) + " km";
    readout.textContent = value;
    const status = state.stopped ? state.station : "To " + state.next;
    const kmh = Math.round(state.v * 3.6);
    const label = (state.description ? state.description + " · " : "") + status + "  ·  " + kmh + " km/h";
    if (statusText.textContent !== label) statusText.textContent = label;
    scrub.setAttribute("aria-valuetext", value + " · " + status);
  }
  function tick(t) {
    if (!running) return;
    if (previous != null) {
      const delta = t - previous;
      time += Math.min(0.35, delta / 1000) * speed;
    }
    previous = t;
    update();
    render();
    frame = requestAnimationFrame(tick);
  }
  function setRunning(on) {
    cancelAnimationFrame(frame);
    running = on;

    previous = null;
    play.textContent = on ? "Ⅱ" : "▶";
    play.setAttribute("aria-label", (on ? "Pause " : "Play ") + (driving ? "drive" : "train"));
    if (on) frame = requestAnimationFrame(tick);
  }
  function toggle() {
    setRunning(!running);
    render();
  }
  function cycle() {
    speed = { 1: 4, 4: 12, 12: 1 }[speed];
    rate.textContent = speed + "×";
  }
  function seek() {
    setRunning(false);
    time = delivering
      ? ((delivery.route.duration - 0.001) * Number(scrub.value)) / 10000
      : driving
        ? ((corridor.highway.road.length - 0.01) * Number(scrub.value)) / (10000 * highway.speed)
        : clock.seek(start + ((end - start) * Number(scrub.value)) / 10000);
    update();
    render();
  }
  function select(id, reset = false) {
    root.visible = Object.hasOwn(views, id);
    if (!root.visible) {
      if (active) {
        active = null;
        setRunning(false);
      }
      return;
    }
    if (id === "cargo") {
      setRunning(false);
      active = null;
      marker.visible = overview.visible = false;
      $("#stationLabels").hidden = true;
      return;
    }
    const wasDelivering = delivering;
    delivering = id === "delivery";
    const wasDriving = driving;
    driving = Object.hasOwn(roadViews, id);
    if (!active || wasDriving !== driving || wasDelivering !== delivering) bindUI();
    $("#stationLabels").hidden = id !== map;
    const jump = views[id][5];
    if (delivering) {
      time = 0;
      speed = 1;
      rate.textContent = "1×";
    } else if (driving) {
      if (jump != null || !active || reset || !wasDriving || wasDelivering)
        time = (jump ?? 112) / highway.speed;
    } else if (id === "shafts") time = clock.duration - 13;
    else if (id === "transfer") {
      time = clock.duration - 13;
      speed = 1;
      rate.textContent = "1×";
    } else if (jump != null) time = clock.seek(jump);
    else if ((!active || reset || wasDriving) && (id !== map || wasDriving)) time = clock.seek(initial);
    const keep = active && !reset && !delivering && !Object.hasOwn(growthViews, active);
    active = id;
    overview.visible = marker.visible = id === map;
    update();
    setRunning(
      !Object.hasOwn(growthViews, id) &&
        (keep ? running : !matchMedia("(prefers-reduced-motion: reduce)").matches),
    );
  }
  function track(camera, view) {
    if (delivering) {
      const { x, y, z, heading } = delivery.follow();
      const radius = camera.aspect < 1 ? 16 : 12;
      camera.position.set(x + radius * Math.sin(heading), y + radius * 0.55, z + radius * Math.cos(heading));
      camera.lookAt(x, y, z);
      return;
    }
    if (driving) {
      const { vehicle } = corridor.highway;
      const p = vehicle(Math.max(0, state.m - 15), state.upper);
      const q = vehicle(state.m + 14, state.upper);
      camera.position.set(p.x, p.y + 5, p.z);
      camera.lookAt(q.x, q.y + 1.5, q.z);
      return;
    }
    if (freight) return data.track(camera, state, view);
    const { m, dir } = state;
    const cab = view === "cab";
    const pos = m + dir * (cab ? 48.4 : -73);
    const a = line.frame(pos, 7);
    const near = Math.min(...line.stations.map((s) => Math.abs(s.m - pos)));
    const factor = T.MathUtils.smoothstep(near, 82, 166);
    const bridge = 1 - T.MathUtils.smoothstep(Math.abs(pos - 13568), 530, 675);
    const side = cab ? 0 : dir * factor * 12 * (1 - bridge);
    const height = cab ? 3.12 : 6.65 + factor * 5.7 - bridge * 4;
    const b = line.at(pos + dir * (cab ? 30 : 41));
    camera.position.set(a.x - a.dz * side, a.y + height, a.z + a.dx * side);
    camera.lookAt(b.x, b.y + (cab ? 2.94 : 2.9), b.z);
  }
  function labels(camera, width, height) {
    for (const [i, { button, dot }] of buttons.entries()) {
      const p = dot.position.clone().project(camera);
      let x = ((1 + p.x) * width) / 2,
        y = ((1 - p.y) * height) / 2;
      button.hidden = Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1;
      if (button.hidden) continue;
      if (width < 730) y += i % 2 ? 30 : -30;
      else y -= 25;
      button.style.left = clampTo(x, button.offsetWidth / 2, width) + "px";
      button.style.top = clampTo(y, 20, height) + "px";
    }
  }
  function clampTo(x, margin, w) {
    return Math.max(margin + 2, Math.min(x, w - margin - 2));
  }
  return {
    data,
    delivery,
    select,
    track,
    town,
    streetsGroup,
    rail,
    labels,
    root,
    overview,
    marker,
    showExpansion: data.showExpansion,
    showDetails: data.showDetails,
    stream: data.stream,
    quality: data.quality,
    visuals: data.visuals,
    get playing() {
      return running;
    },
  };
}
