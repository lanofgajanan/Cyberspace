// Generator keys identify a logical building and the solid that owns a facade.
// Instance indices are used only to translate a pick in the current render.
export function indexCity(layout, boxes) {
  const buildings = new Map(),
    walls = new Map(),
    instances = [];
  for (const [index, b] of boxes.entries()) {
    if (!b.buildingKey) continue;
    const id = layout + '/buildings/' + b.buildingKey;
    if (!buildings.has(id)) buildings.set(id, {
      id,
      pieces: [],
      walls: []
    });
    const building = buildings.get(id);
    const {
      x,
      cy,
      z,
      w,
      h,
      d,
      ry
    } = b;
    building.pieces.push({
      x,
      cy,
      z,
      w,
      h,
      d,
      ry
    });
    const faces = {};
    for (const [face, nx, nz] of [['front', 0, 1], ['back', 0, -1], ['right', 1, 0], ['left', -1, 0]]) {
      const normal = [nx * Math.cos(ry) + nz * Math.sin(ry), 0, nz * Math.cos(ry) - nx * Math.sin(ry)];
      const depth = nx ? w : d;
      const wall = {
        id: id + '/walls/' + b.pieceKey + '/' + face,
        building: id,
        center: [x + normal[0] * depth / 2, cy, z + normal[2] * depth / 2],
        normal,
        width: nx ? d : w,
        height: h
      };
      if (walls.has(wall.id)) throw Error('Duplicate wall ID: ' + wall.id);
      walls.set(wall.id, wall);
      building.walls.push(wall.id);
      faces[face] = wall;
    }
    instances[index] = faces;
  }
  return {
    layout,
    buildings,
    walls,
    instances
  };
}
export function resolveStops(map, document) {
  if (document.version !== 1 || document.layout !== map.layout) throw Error('Map belongs to a different layout or version.');
  if (!Array.isArray(document.stops)) throw Error('Map needs an ordered list of stops.');
  return document.stops.map(stop => {
    const wall = map.walls.get(stop.wall);
    if (!wall) throw Error('Missing wall: ' + stop.wall);
    const geometry = [...wall.center, ...wall.normal, wall.width, wall.height];
    const saved = stop.geometry?.flat();
    if (!saved || saved.length !== geometry.length || geometry.some((v, i) => !Number.isFinite(saved[i]) || Math.abs(v - saved[i]) > 1e-5)) throw Error('Wall geometry changed: ' + wall.id);
    if (!Number.isFinite(stop.y) || Math.abs(stop.y - wall.center[1]) > wall.height / 2 + .001) throw Error('Stop lies outside its wall: ' + wall.id);
    if (stop.distance !== undefined && (!Number.isFinite(stop.distance) || stop.distance < .5 || stop.distance > 4)) throw Error('Invalid viewing distance at ' + wall.id);
    if (stop.seconds !== undefined && (!Number.isFinite(stop.seconds) || stop.seconds < .5 || stop.seconds > 30)) throw Error('Invalid travel time at ' + wall.id);
    return wall;
  });
}
