// Lightweight plan view for browsers without WebGL. Use the same street
// graph, parcels and shoreline as the flight, in local meters.
import { generateStreets } from "../js/cities/megacity-streets.js";
import { sites, surface, fracture } from "../js/cities/megacity-terrain.js";

import { openings } from "../js/cities/megacity-pilot.js";

import { monorail } from "../js/cities/megacity-monorail.js";
import { generateCorridor } from "../js/cities/megacity.js";
import { freightLine } from "../js/cities/megacity-freight.js";
const frames = {
  basin: [1700, 1900, 26100, 17400],
  freightmap: [1800, 3700, 26100, 16500],
  linemap: [0, -1100, 17700, 10800],
  district: [0, 0, 3850, 3700],
  streets: [1400, -1050, 22600, 12800],
  quays: [0, 0, 4100, 4000],
  market: [-960, 980, 1970, 1610],
  west: [...sites.steps, 3220, 2990],
  station: [sites.station[0], sites.station[1] + 575, 3350, 2250],
  crossing: [10100, -2210, 3900, 3660],
  trade: [-400, -970, 17400, 10000],
};

export function streetMap(canvas) {
  const ctx = canvas.getContext("2d");
  const network = generateStreets();
  const { nodes, edges, parcels } = network;
  const line = monorail(),
    freight = freightLine();
  let growth;
  const paths = { lane: new Path2D(), foot: new Path2D(), avenue: new Path2D(), trade: new Path2D() };
  for (const e of edges) {
    const a = nodes[e.a],
      b = nodes[e.b];
    const path =
      e.title === "Old trade road"
        ? paths.trade
        : e.walkOnly
          ? paths.foot
          : e.kind === "avenue"
            ? paths.avenue
            : paths.lane;
    path.moveTo(a.x, a.z);
    path.lineTo(b.x, b.z);
  }
  const lots = new Path2D();
  for (const { corners } of parcels) {
    lots.moveTo(corners[0].x, corners[0].z);
    for (const p of corners.slice(1)) lots.lineTo(p.x, p.z);
    lots.closePath();
  }
  let view = "streets";
  // Resolve theme functions such as light-dark() before painting the canvas.
  function color(name) {
    canvas.style.color = "var(--" + name + ")";
    return getComputedStyle(canvas).color;
  }
  function draw() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const [cx, cz, spanX, spanZ] = frames[view];
    const scale = Math.min(width / spanX, height / spanZ);
    const left = cx - width / (2 * scale),
      top = cz - height / (2 * scale);
    const ink = color("foreground"),
      base = color("background");
    const water = color("viz-series-1"),
      roads = color("viz-series-2"),
      foot = color("viz-series-3");
    ctx.scale(ratio, ratio);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    // Rasterize the relief in screen space so this path has bounded memory
    // even for the whole basin and a high pixel density.
    const step = Math.max(2, Math.ceil(width / 430));
    for (let y = 0; y < height; y += step) {
      const z = top + y / scale;
      const [a, b] = fracture(z);
      for (let x = 0; x < width; x += step) {
        const u = left + x / scale;
        const { height: h, shore } = surface(u, z);
        const rift = u > a && u < b;
        ctx.fillStyle = rift ? foot : shore < 0 ? water : ink;
        ctx.globalAlpha = rift ? 0.42 : shore < 0 ? 0.32 : 0.035 + Math.min(0.14, h * 0.0003);
        ctx.fillRect(x, y, step, step);
      }
    }
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-left, -top);
    ctx.lineJoin = ctx.lineCap = "round";
    function stroke(path, c, w, opacity) {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = w / scale;
      ctx.strokeStyle = c;
      ctx.stroke(path);
    }
    if (scale > 0.05) stroke(lots, ink, 0.8, 0.36);
    stroke(paths.lane, ink, scale > 0.05 ? 1.25 : 0.85, 0.8);
    stroke(paths.foot, foot, scale > 0.05 ? 1.45 : 0.7, 0.85);
    stroke(paths.avenue, roads, 2.4, 0.94);
    stroke(paths.trade, roads, 3, 1);
    if (view === "linemap" || view === "freightmap" || view === "basin") {
      growth ??= generateCorridor(network).growth;
      const { from, to } = growth.crossing;
      const bridge = new Path2D();
      bridge.moveTo(from.x, from.z);
      bridge.lineTo(to.x, to.z);
      stroke(bridge, ink, 2.5, 1);
      ctx.globalAlpha = 0.53;
      ctx.fillStyle = ink;
      for (const { x, z, w, d, angle } of growth.buildings) {
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate(angle);
        ctx.fillRect(-w / 2, -d / 2, w, d);
        ctx.restore();
      }
      for (const route of view === "basin" ? [freight, line] : [view === "freightmap" ? freight : line]) {
        const linePath = new Path2D();
        for (const { x, z } of route.points) linePath.lineTo(x, z);
        stroke(linePath, base, 6, 1);
        stroke(linePath, roads, 3, 1);
      }
    }
    if (view === "district") {
      const slab = new Path2D();
      for (const r of [1500, 400]) {
        slab.moveTo(r, 0);
        slab.arc(0, 0, r, 0, Math.PI * 2);
      }
      for (const { points } of openings) {
        slab.moveTo(...points[0]);
        for (const p of points.slice(1)) slab.lineTo(...p);
        slab.closePath();
      }
      ctx.fillStyle = "#112732";
      ctx.fill(slab, "evenodd");
      stroke(slab, ink, 1.3, 0.95);
      ctx.beginPath();
      ctx.arc(0, 0, 340, 0, Math.PI * 2);
      ctx.fillStyle = "#216045";
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.fillStyle = ink;
        ctx.fillRect(-127, -618, 254, 196);
        ctx.fillStyle = roads;
        ctx.fillRect(-16, 315, 32, 1185);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    const overview = view === "streets" || view === "trade" || view === "basin";
    const labels =
      view === "freightmap"
        ? freight.stations.map((s) => [s.name, s.x, s.z])
        : view === "linemap"
          ? line.stations.map((s) => [s.name, s.x, s.z])
          : view === "district"
            ? [
                ["Garden", 0, 0],
                ["Market", -1080, 1100],
                ["Holdout", 1021, 142],
              ]
            : overview
              ? [
                  ["West Steps", ...sites.steps],
                  ["Garden", 0, 0],
                  ["North Station", ...sites.station],
                ]
              : view === "crossing"
                ? [["Rift crossing", 10300, -2067]]
                : view === "market"
                  ? [["Market rim", -1140, 1070]]
                  : view === "west"
                    ? [["West Steps", ...sites.steps]]
                    : view === "station"
                      ? [["North Station", ...sites.station]]
                      : [["Garden valley", 0, 0]];
    ctx.font = "500 12px system-ui,sans-serif";
    ctx.textAlign = "center";
    for (const [label, x, z] of labels) {
      const u = (x - left) * scale,
        v = (z - top) * scale;
      const w = ctx.measureText(label).width + 16;
      const tx = Math.max(w / 2 + 3, Math.min(width - w / 2 - 3, u)),
        ty = Math.max(13, v - 25);
      ctx.fillStyle = base;
      ctx.fillRect(tx - w / 2, ty - 12, w, 23);
      ctx.fillStyle = ink;
      ctx.fillText(label, tx, ty + 4);
      ctx.beginPath();
      ctx.arc(u, v, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  new ResizeObserver(draw).observe(canvas);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
  return (id) => {
    view = Object.hasOwn(frames, id) ? id : "streets";
    draw();
  };
}
