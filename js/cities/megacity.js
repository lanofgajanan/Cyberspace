import { generateMegacity, WORLD_SIZE } from "./megacity-layout.js";

const SEED = 4242;

// Meters. Orbit controls look toward the target from +Z at azimuth zero.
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
    "Three corporate towers face a shared plaza. Track a freight train from the foundry or fly through the elevated streets.",
  seed: String(SEED),
  seedNumber: SEED,
  chunks: "9 DISTRICTS",
  status: "MEGACITY ONLINE",
  loadingMessage: "Connecting the three cores",
  hasGlitchCubes: false,
  camera: {
    panLimit: WORLD_SIZE / 2,
    maxRadius: 86000,
    far: 109000,
    flyMultiplier: 5,
    presets: {
      overview: view(0, 445, 0, 1660, 0.12, 1.13, 0.71),
      street: view(0, 175, -230, 665, 0, 1.52),
      isometric: view(0, 150, 0, 6100, Math.PI / 4, 0.8),
      "High line": view(5760, 215, 0, 1120, -1.39, 1.36, 0.66),
      Fracture: view(-2880, -66, 0, 1370, 0.31, 1.14, 0.92),
      Foundry: view(-10300, 115, 1500, 1890, 0.6, 1.12),
      River: view(2880, 12, 0, 1820, -0.33, 1.04),
      Freight: view(-10400, 50, 1280, 720, -1.18, 1.28),
      "Sky decks": view(1050, 170, 130, 960, 1.13, 1.04),
      "Track train": { ...view(-10400, 50, 1280, 750, -1.61, 1.13), follow: "freight" },
      Orbital: view(-1200, 4680, -2472, 1060, 0.46, 1.05),
      "Full map": view(0, 0, 0, 32400, 0, 0.09, 1),
    },
  },
  generate: () => generateMegacity(SEED),
};

export default megacityCity;
