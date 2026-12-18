// The renderer keeps the live rail and road evaluators. Transfer just
// the expensive layout buffers and graph, never Three.js objects or callbacks.
import { generateStreets } from "./megacity-streets.js";
import { generateCorridor, megacityCity } from "./megacity.js";
import { packGrowth } from "./megacity-cache.js";

self.onmessage = () => {
  const network = generateStreets();
  const { growth } = generateCorridor(network);
  const data = packGrowth(growth, megacityCity.seedNumber);
  self.postMessage({ network, data }, [data.lots.buffer, data.roads.buffer]);
};
