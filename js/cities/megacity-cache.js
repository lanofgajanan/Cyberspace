// One replaceable browser-local entry. Bump revision when the street,
// terrain, growth or transport layout changes. No GPU state is persisted.
const revision = 1;
const kinds = ["west", "north", "avenue", "slope", "terrace", "works"];
const lotSize = 15,
  laneSize = 12;

// A flat buffer avoids structured-cloning hundreds of thousands of objects
// on the render thread. Keep double precision for slope and clearance tests.
export function packGrowth({ buildings, lanes, piers, crossing }, seed) {
  const lots = new Float64Array(buildings.length * lotSize);
  const roads = new Float64Array(lanes.length * laneSize);
  const junctions = [];
  let i = 0;
  for (const b of buildings) {
    const p = b.landing;
    lots.set(
      [
        b.x,
        b.z,
        b.w,
        b.d,
        b.angle,
        b.foot,
        b.y,
        b.h,
        b.style,
        b.cluster,
        kinds.indexOf(b.kind),
        +!!b.extension,
        p?.x ?? NaN,
        p?.y ?? NaN,
        p?.z ?? NaN,
      ],
      i,
    );
    i += lotSize;
  }
  function point(p) {
    roads[i++] = p.x;
    roads[i++] = p.y;
    roads[i++] = p.z;
    roads[i++] = p.links ? junctions.push(p) : p.az != null ? -1 : p.angle != null ? -2 : 0;
    roads[i++] = p.az ?? p.angle ?? 0;
  }
  i = 0;
  for (const lane of lanes) {
    point(lane.a);
    point(lane.b);
    roads[i++] = lane.width;
    roads[i++] =
      (lane.extension ? 1 : 0) |
      (lane.upper ? 2 : 0) |
      (lane.industrial == null ? 0 : lane.industrial ? 4 : 8);
  }
  return {
    revision,
    seed,
    lots,
    roads,
    lotCount: buildings.length,
    laneCount: lanes.length,
    piers,
    crossing,
    junctions,
  };
}

export function unpackGrowth(data, seed) {
  if (data?.revision !== revision || data.seed !== seed) return null;
  const { lots, roads, piers, crossing, junctions } = data;
  if (
    !(lots instanceof Float64Array) ||
    !(roads instanceof Float64Array) ||
    !lots.length ||
    !roads.length ||
    lots.length !== data.lotCount * lotSize ||
    roads.length !== data.laneCount * laneSize ||
    !Array.isArray(junctions) ||
    !Array.isArray(piers) ||
    !piers.length ||
    !crossing?.from ||
    !crossing.to
  )
    return null;
  const buildings = [],
    lanes = [];
  for (let i = 0; i < lots.length; i += lotSize) {
    const b = {
      x: lots[i],
      z: lots[i + 1],
      w: lots[i + 2],
      d: lots[i + 3],
      angle: lots[i + 4],
      foot: lots[i + 5],
      y: lots[i + 6],
      h: lots[i + 7],
      style: lots[i + 8],
      cluster: lots[i + 9],
      kind: kinds[lots[i + 10]],
    };
    if (!b.kind || !Number.isFinite(b.x + b.z + b.h + b.y + b.w + b.d + b.foot + b.angle + b.style))
      return null;
    if (lots[i + 11]) b.extension = true;
    if (!Number.isNaN(lots[i + 12])) b.landing = { x: lots[i + 12], y: lots[i + 13], z: lots[i + 14] };
    buildings.push(b);
  }
  function point(i) {
    const tag = roads[i + 3];
    if (tag > 0) return junctions[tag - 1];
    const p = { x: roads[i], z: roads[i + 2], y: roads[i + 1] };
    if (tag === -1) p.az = roads[i + 4];
    if (tag === -2) p.angle = roads[i + 4];
    return p;
  }
  for (let i = 0; i < roads.length; i += laneSize) {
    const a = point(i),
      b = point(i + 5),
      width = roads[i + 10],
      flags = roads[i + 11];
    if (!a || !b || !Number.isFinite(a.x + a.y + a.z + b.x + b.y + b.z + width)) return null;
    const l = { a, b, width };
    if (flags & 1) {
      l.industrial = flags & 4 ? true : flags & 8 ? false : undefined;
      l.extension = true;
    }
    if (flags & 2) l.upper = true;
    lanes.push(l);
  }
  return { buildings, lanes, piers, crossing };
}

function access(write) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("cyberspace-megacity", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("layouts");
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction("layouts", write ? "readwrite" : "readonly");
        const store = tx.objectStore("layouts");
        const result = write ? store.put(write, "growth") : store.get("growth");
        tx.oncomplete = () => resolve(result.result);
        tx.onabort = () => reject(tx.error);
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}

// The generator remains the fallback on file URLs, denied storage, quota
// errors, stale revisions and slow database opens.
let prepared = null;
export async function prepareGrowth(seed) {
  prepared = null;
  let timer;
  try {
    const data = await Promise.race([
      access(),
      new Promise((r) => {
        timer = setTimeout(() => r(null), 350);
      }),
    ]);
    prepared = unpackGrowth(data, seed);
  } catch {
    /* storage is optional */
  } finally {
    clearTimeout(timer);
  }
}
export function takeGrowth() {
  const growth = prepared;
  prepared = null;
  return growth;
}
export function saveGrowth(growth, seed) {
  const save = async () => {
    try {
      await access(packGrowth(growth, seed));
    } catch {
      /* keep rendering without a cache */
    }
  };
  if (globalThis.requestIdleCallback) requestIdleCallback(save, { timeout: 4000 });
  else setTimeout(save, 500);
}
