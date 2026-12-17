// Build each street tile once. Keep completed geometry until the world is
// disposed, so retracing a route never rebuilds or removes a shop.
const size = 1600;
export function streetStream(lanes, landings, drawTile) {
  const pending = new Map();
  function tile(p, extension) {
    const x = Math.floor(p.x / size),
      z = Math.floor(p.z / size);
    const id = x + 64 * z + (extension ? 4096 : 0);
    if (!pending.has(id))
      pending.set(id, {
        id,
        x: (x + 0.5) * size,
        z: (z + 0.5) * size,
        extension,
        lanes: [],
        landings: [],
      });
    return pending.get(id);
  }
  for (const lane of lanes) tile(lane.a, lane.extension).lanes.push(lane);
  for (const b of landings) tile(b, true).landings.push(b);

  const total = pending.size;
  let previous, last;
  const distance = (t, x, z) =>
    Math.hypot(Math.max(0, Math.abs(t.x - x) - size / 2), Math.max(0, Math.abs(t.z - z) - size / 2));
  function build(t, onLines) {
    drawTile(t, onLines);
    pending.delete(t.id);
  }
  // Draw the immediate surroundings before the first frame, even on jumps
  // between presets. A teleport must not prefetch past the destination.
  function advance(eye, economy = false, onLines) {
    if (!pending.size) return;
    const { x, z } = eye;
    const dx = previous ? x - previous.x : 0,
      dz = previous ? z - previous.z : 0;
    const step = Math.hypot(dx, dz);
    const lead = step > 600 ? 0 : Math.min(12, 1200 / (step || 1));
    previous = { x, z };
    const queue = [];
    for (const t of pending.values()) {
      const near = distance(t, x, z);
      if (near < 400) build(t, onLines);
      else {
        t.priority = Math.min(near, distance(t, x + dx * lead, z + dz * lead) + 150);
        queue.push(t);
      }
    }
    const now = performance.now(),
      interval = now - last;
    last = now;
    if (!Number.isFinite(interval) || !queue.length) return;
    queue.sort((a, b) => a.priority - b.priority);
    // Target a few ms between frames, with a ceiling for very slow devices.
    // Always finish a whole tile to avoid displaying half a bridge.
    const end = now + Math.min(22, Math.max(economy ? 2 : 5, interval * 0.07));
    for (const t of queue) {
      build(t, onLines);
      if (performance.now() >= end) break;
    }
  }
  return {
    total,
    get pending() {
      return pending.size;
    },
    advance,
    finish(onLines) {
      for (const t of pending.values()) build(t, onLines);
    },
    clear() {
      pending.clear();
    },
  };
}
