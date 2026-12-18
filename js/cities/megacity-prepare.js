import { prepareGrowth, takeGrowth, unpackGrowth, saveGrowth } from "./megacity-cache.js";

// File previews, blocked module workers and denied storage still have the
// synchronous path. A late reply cannot replace a newly selected city.
export async function prepareLayout(seed, url = new URL("./megacity-worker.js", import.meta.url)) {
  await prepareGrowth(seed);
  const cached = takeGrowth();
  if (cached) return { growth: cached, cached: true };
  if (typeof Worker === "undefined" || location.protocol === "file:") return;
  let worker, timer;
  try {
    worker = new Worker(url, { type: "module", name: "Megacity streets" });
    const { network, data } = await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 20000);
      worker.onerror = (e) => {
        e.preventDefault();
        reject(e);
      };
      worker.onmessageerror = reject;
      worker.onmessage = (e) => resolve(e.data);
      worker.postMessage(seed);
    });
    const growth = unpackGrowth(data, seed);
    if (!growth || !network?.edges?.length) return;
    saveGrowth(growth, seed);
    return { growth, network, cached: false };
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    worker?.terminate();
  }
}
