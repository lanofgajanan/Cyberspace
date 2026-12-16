// Use the same polyline for the physical guideway and the timetable.
// Long straights are split for culling, fog and evenly spaced piers.
function circuit(extent, top, bottom, radius) {
  const points = [];
  const corners = [
    [extent - radius, top + radius],
    [extent - radius, bottom - radius],
    [-extent + radius, bottom - radius],
    [-extent + radius, top + radius],
  ];
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i];
    const [px, pz] = corners[(i + 3) % 4];
    const count = Math.ceil(Math.hypot(x - px, z - pz) / 190);
    const start = ((i - 1) * Math.PI) / 2;
    for (let j = 0; j < count; j++) {
      points.push([
        px + ((x - px) * j) / count + radius * Math.cos(start),
        pz + ((z - pz) * j) / count + radius * Math.sin(start),
      ]);
    }
    for (let j = 0; j < 16; j++) {
      const a = start + (j * Math.PI) / 32;
      points.push([x + radius * Math.cos(a), z + radius * Math.sin(a)]);
    }
  }
  points.push(points[0]);
  return points;
}

export function buildTransit({ box, line, roadList, ice, gold, groundVerts }) {
  const routes = [];
  function route(kind, points, level, width) {
    const lengths = [0],
      segments = [];
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i];
      const len = Math.hypot(u - x, v - z),
        angle = Math.atan2(u - x, v - z);
      segments.push({ x, z, dx: (u - x) / len, dz: (v - z) / len, angle });
      lengths.push(lengths.at(-1) + len);
      const layer = kind === "freight" ? gold : ice;
      box((x + u) / 2, level - 5, (z + v) / 2, width, 5, len, angle, groundVerts);
      for (const offset of [-width / 2, width / 2]) {
        const ox = (offset * (v - z)) / len,
          oz = (offset * (x - u)) / len;
        line(layer, [x + ox, level + 1, z + oz], [u + ox, level + 1, v + oz]);
      }
      if (kind === "road") {
        const pts = [
          [x, z],
          [u, v],
        ];
        roadList.push({ pts, dense: pts, w: width, y: level, tag: "express" });
        line(groundVerts, [x, level + 0.4, z], [u, level + 0.4, v]);
      }
      // Cantilever across the cut and river, with no piers in the void.
      if (len > 100 && Math.abs(x + 2880) > 450 && Math.abs(x - 2880) > 255) {
        // Straddle lower streets, leaving the plaza and both portals open.
        const acrossCore = z === 0 || z === -44;
        if (acrossCore && [-5760, 0, 5760].some((cx) => Math.abs(x - cx) < 205)) continue;
        if (acrossCore && Math.abs(Math.abs(x % 320) - 160) < 16) continue;
        if (z === 0 || z === 1280) {
          for (const side of [-1, 1]) box(x, 0, z + side * 22, 8, level - 10, 8, 0, groundVerts);
          box(x, level - 10, z, 8, 5, 52, 0, groundVerts);
        } else box(x, 0, z, 8, level - 5, 8, 0, groundVerts);
      }
    }
    routes.push({ kind, level, segments, lengths, length: lengths.at(-1) });
  }
  route("road", circuit(7950, -1600, 0, 290), 96, 29);
  route("monorail", circuit(7660, -1440, -44, 192), 128, 5);
  route("freight", circuit(12400, 1280, 4600, 380), 38, 10);

  // Cable stays frame the western span. Both tracks pass between the pylons.
  for (const x of [-3350, -2410]) {
    for (const z of [-62, 23]) {
      box(x, 0, z, 12, 318, 12, 0, ice);
      for (let j = -6; j <= 6; j++) {
        if (!j) continue;
        line(groundVerts, [x, 306, z], [x + j * 63, 96, z]);
      }
    }
    box(x, 318, -19.5, 15, 9, 97, 0, gold);
  }
  return routes;
}

export function sampleRoute(route, distance) {
  const d = ((distance % route.length) + route.length) % route.length;
  let a = 0,
    b = route.segments.length;
  while (b - a > 1) {
    const mid = (a + b) >> 1;
    if (route.lengths[mid] <= d) a = mid;
    else b = mid;
  }
  const s = route.segments[a],
    along = d - route.lengths[a];
  return { x: s.x + s.dx * along, z: s.z + s.dz * along, angle: s.angle };
}
