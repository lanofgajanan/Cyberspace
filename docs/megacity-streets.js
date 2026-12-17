import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";
import { generateStreets } from "../js/cities/megacity-streets.js";

// A single draw batch per switchable layer. Ordinary lanes stay cool white,
// the long trade road is gold and the footways are copper.
export function buildStreetStudy(scene, network = generateStreets(), includePlots = true) {
  const { nodes, edges, parcels } = network;
  const layers = { roads: new T.Group(), plots: new T.Group(), paths: new T.Group() };
  scene.add(...Object.values(layers));
  const roads = batch(layers.roads),
    steps = batch(layers.paths),
    plots = batch(layers.plots);
  const marketWalks = new T.Group();
  scene.add(marketWalks);
  const paving = batch(marketWalks);
  const trade = [];
  const colors = { avenue: 0xffdb86, street: 0xd4fffb, lane: 0x8ecbd5, stairs: 0xff9568 };
  const concrete = [0x19313a, 0x598492];
  let spacing = 0;
  for (const edge of edges) {
    const a = nodes[edge.a],
      b = nodes[edge.b];
    const { kind, width, length, title } = edge;
    const path = edge.walkOnly;
    const group = path ? steps : roads;
    const dx = (b.x - a.x) / length,
      dz = (b.z - a.z) / length;
    const point = (p, side, y = 0, forward = 0) => [
      p.x + dx * forward - dz * side,
      p.y + y,
      p.z + dz * forward + dx * side,
    ];
    const r = width / 2;
    const ink = path ? colors.stairs : colors[kind];
    const fill = kind === "avenue" ? 0x61451d : path ? 0x623327 : 0x173442;
    const extend = Math.min(length * 0.2, 0.55);
    group.quad(
      point(a, -r, 0, -extend),
      point(a, r, 0, -extend),
      point(b, r, 0, extend),
      point(b, -r, 0, extend),
      fill,
    );
    for (const s of [-1, 1]) {
      const u = point(a, r * s),
        v = point(b, r * s);
      group.line(u, v, ink);
      group.quad(u, v, point(b, r * s, -1.55), point(a, r * s, -1.55), 0x19313a);
    }
    if (title === "Market rim" || title === "Outer stalls") {
      for (const side of [-1, 1]) {
        const inside = r * side,
          outside = (r + 4.2) * side;
        paving.quad(
          point(a, inside, 0.06, -extend),
          point(b, inside, 0.06, extend),
          point(b, outside, 0.06, extend),
          point(a, outside, 0.06, -extend),
          0x2b363d,
        );
        paving.line(point(a, outside, 0.12), point(b, outside, 0.12), 0xb4835c);
        if (edge.length > 8 && Math.abs(Math.round(a.x + a.z)) % 4 === 0) {
          const [x, y, z] = point(a, (r + 0.6) * side, 0.1);
          paving.line([x, y, z], [x, y + 6, z], 0x888274);
          paving.box(x, y + 4, z, 0.5, 1.8, 0.5, 0, [0xa4632c, 0xffd890]);
        }
      }
    }
    if (kind === "stairs") {
      const n = Math.ceil(length / 2);
      for (let j = 0; j < n; j++) {
        const p = {
          x: a.x + (dx * length * j) / n,
          z: a.z + (dz * length * j) / n,
          y: a.y + ((b.y - a.y) * j) / n,
        };
        group.line(point(p, -r, 0.1), point(p, r, 0.1), 0xffb185);
      }
    } else if (kind === "avenue" || edge.bridge) {
      group.line(point(a, 0, 0.15), point(a, 0, 0.15 + (b.y - a.y) * 0.55, length * 0.55), ink);
    }
    if (title === "Old trade road") {
      if (!trade.length) trade.push(new T.Vector3(a.x, a.y, a.z));
      trade.push(new T.Vector3(b.x, b.y, b.z));
    }
    spacing += length;
    // Keep the void completely open. The banks support the rift crossing.
    if (a.rift || a.y - a.ground < 4 || spacing < (edge.bridge ? 96 : 46)) continue;
    spacing = 0;
    if (
      title === "Old trade road" &&
      Math.abs(a.x) < 630 &&
      edges.some((other) => {
        if (other.title === title) return false;
        const p = nodes[other.a];
        return Math.hypot(p.x - a.x, p.z - a.z) < other.width / 2 + 13;
      })
    )
      continue;
    const h = a.y - a.ground;
    group.box(a.x, a.ground - 3, a.z, width * 0.31, h + 2, width * 0.31, 0, concrete);
  }
  for (const p of nodes) {
    if (p.links.length === 2) continue;
    const w = Math.max(...p.links.map((i) => edges[i].width));
    const group = p.links.every((i) => edges[i].walkOnly) ? steps : roads;
    if (p.links.length === 1 && p.y - p.ground > 5)
      group.box(p.x, p.ground - 3, p.z, w * 0.55, p.y - p.ground + 2, w * 0.55, 0, concrete);
    group.box(p.x, p.y - 1, p.z, w, 1.07, w, 0, [0x223d44, 0x94b8b7]);
  }
  for (const lot of includePlots ? parcels : []) {
    const { corners, market, district } = lot;
    const ink = market ? 0xffb46c : district === "north" ? 0x95d0fa : 0x63c8b5;
    const fill = market ? 0x724329 : district === "north" ? 0x2b5674 : 0x155049;
    const y = Math.max(...corners.map((p) => p.y)) + 1.5;
    const upper = corners.map((p) => [p.x, y, p.z]);
    plots.quad(...upper, fill);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        a = corners[i],
        b = corners[j];
      plots.line(upper[i], upper[j], ink);
      plots.quad(upper[i], upper[j], [b.x, b.y - 4, b.z], [a.x, a.y - 4, a.z], 0x12313a);
    }
  }
  for (const group of [roads, steps, plots, paving]) group.finish();
  const distances = [0];
  for (let i = 1; i < trade.length; i++) distances.push(distances.at(-1) + trade[i].distanceTo(trade[i - 1]));
  const length = distances.at(-1);
  function at(m) {
    if (m >= length) return trade.at(-1).clone();
    if (m <= 0) return trade[0].clone();
    const i = distances.findIndex((d) => d >= m);
    return trade[i - 1].clone().lerp(trade[i], (m - distances[i - 1]) / (distances[i] - distances[i - 1]));
  }
  return { layers, marketWalks, at, length, network: { nodes, edges, parcels } };
}
