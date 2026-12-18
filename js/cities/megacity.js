import { skyAndBoundary, WORLD_SIZE } from "./megacity-layout.js";
import { generateStreets } from "./megacity-streets.js";
import { monorail } from "./megacity-monorail.js";
import { growNeighborhoods } from "./megacity-growth.js";
import { expressway } from "./megacity-expressway.js";
import { extendDistricts } from "./megacity-expansion.js";
import { freightLine } from "./megacity-freight.js";
import { takeGrowth, saveGrowth } from "./megacity-cache.js";
import { growthPresets } from "./megacity-views.js";

const SEED = 4029;

export function generateCorridor(network, useCache = false, layout) {
  const line = monorail();
  const cached = layout?.growth ?? (useCache && takeGrowth());
  const growth = cached || growNeighborhoods(network, line, SEED);
  // Piers were placed before the feeder streets grew around them.
  const baseLanes = cached ? growth.lanes.filter((l) => !l.extension) : growth.lanes;
  const highway = expressway(network, line, baseLanes);
  const freight = freightLine();
  if (!cached) {
    growth.buildings = growth.buildings.filter(highway.clear);
    extendDistricts(network, growth, line, freight, highway, SEED);
    if (useCache) saveGrowth(growth, SEED);
  }
  return { line, growth, highway, freight, cached: layout?.cached ?? !!cached };
}

function generate(useCache = false, layout) {
  const network = layout?.network ?? generateStreets();
  const corridor = generateCorridor(network, useCache, layout);
  const { buildings, lanes } = corridor.growth;
  const buildingBoxes = buildings.map(({ x, z, w, d, y, h, foot, angle }) => ({
    x,
    z,
    w,
    d,
    cy: (foot + y + h) / 2,
    h: y + h - foot,
    ry: -angle,
    c: Math.cos(angle),
    s: -Math.sin(angle),
  }));
  const roadList = network.edges.map((e) => {
    const a = network.nodes[e.a],
      b = network.nodes[e.b];
    return {
      pts: [
        [a.x, a.z],
        [b.x, b.z],
      ],
      width: e.width,
      tag: e.kind,
      y: a.y,
    };
  });
  for (const { a, b, width } of lanes)
    roadList.push({
      pts: [
        [a.x, a.z],
        [b.x, b.z],
      ],
      width,
      tag: "lane",
      y: a.y,
    });
  const { from, to } = corridor.growth.crossing;
  roadList.push({
    pts: [
      [from.x, from.z],
      [to.x, to.z],
    ],
    width: 28,
    tag: "bridge",
    y: from.y,
  });
  const centerlineVerts = [];
  for (const { a, b } of network.edges) {
    for (const index of [a, b]) {
      const p = network.nodes[index];
      centerlineVerts.push(p.x, p.y, p.z);
    }
  }
  return {
    network,
    corridor,
    ...skyAndBoundary(),
    roadList,
    buildingBoxes,
    centerlineVerts,
    edgeVerts: [],
    windowVerts: [],
    accentVerts: [],
    groundVerts: [],
    worldSize: WORLD_SIZE,
    CITY_RADIUS: WORLD_SIZE / 2,
    seed: SEED,
    stats: buildings.length.toLocaleString("en-US") + " corridor buildings · 5 stations · 3 freight yards",
  };
}

// Orbit controls look toward the target from +Z at azimuth zero.
function view(x, y, z, radius, azimuth, polar, fitWidth = 0) {
  return { target: { x, y, z }, radius, azimuth, polar, fitWidth };
}
export const megacityCity = {
  id: "megacity",
  name: "Megacity",
  shortName: "MEGACITY",
  badge: "02",
  kicker: "30 × 30 KM",
  description:
    "Cross Ferry Reach, explore the hillside walkways or follow Southern Freight through the workshop quarter.",
  seed: String(SEED),
  seedNumber: SEED,
  chunks: "5 REGIONS",
  status: "MEGACITY ONLINE",
  loadingMessage: "Surveying the Garden District",
  hasGlitchCubes: false,
  camera: {
    panLimit: WORLD_SIZE / 2,
    maxRadius: 86000,
    far: 109000,
    flyMultiplier: 5,
    presets: {
      overview: view(0, 380, 0, 2780, 0.29, 1.04, 0.94),
      street: view(-1010, 155, 1110, 306, -1.22, 1.05),
      isometric: view(-900, 150, 0, 6900, -0.75, 0.8),
      "Follow C27": { ...view(-8741,100,7986,11,.15,1.18), follow:"cargo" },
      "Workshop run": { ...view(1689.44,67.73,3764.37,14,0,1.07), follow:"delivery" },
      ...growthPresets(),
      "Low Quay": view(-3680, 226, 1410, 710, 0.34, 0.71, 0.88),
      Concourse: view(-2340, 265, 880, 390, -0.85, 1.27),
      "Drive east": { ...view(-4790, 198, 1400, 13, -1.2, 1.38), follow: "road" },
      "Upper ramp": { ...view(-4560, 215, 1415, 16, -1.6, 1.36), follow: "ramp" },
      Inside: { ...view(-2530, 232, 952, 15, -1.21, 1.35), follow: "arcade" },
      Garden: view(0, 212, 0, 680, 0.11, 0.75),
      "Old market": view(-1510, 150, 205, 175, -3.05, 1.53),
      "Rim Exchange": view(-1787, 210, -308, 150, -0.12, 1.47),
      "Track metro": { ...view(-3690, 194, 1320, 96, -0.96, 1.29), follow: "passenger" },
      "North Station": view(6650, 270, -4860, 680, -0.7, 1.14),
      Extraction: view(-8740, 138, 7900, 825, -0.84, 1.27),
      "Track freight": { ...view(8140, 190, 4210, 280, 0.75, 1.19), follow: "freight" },
      Fracture: view(11775, 302, 3400, 524, 0.39, 1.18),
      "Rift echoes": view(11565, -70, 3400, 330, 1.2, 1.29),
      Foundry: view(12015, 184, 9580, 850, -2.05, 1.26),
      Orbital: view(-1200, 4680, -2472, 1060, 3.88, 0.78),
      "Full map": view(0, 0, 0, 32400, 0, 0.09, 1),
    },
  },
  generate,
};
export default megacityCity;
