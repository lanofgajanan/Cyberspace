---
name: cyberspace-city-builder
description: Use when designing, generating, rendering or testing Cyberspace cities, including Megacity districts, elevated transport and world-specific camera controls.
---

# Cyberspace city building

Start with the profile in `js/cities/registry.js`. Follow its `generate()` function to the geometry and check which renderer `js/main.js` selects. Paths below are relative to the Cyberspace repository root.

## Choose the change

- **Extend Megacity** in its existing profile and modules below. Districts share a world, coordinate system and transport network. Keep the `megacity` ID stable.
- **Extend Legacy or Soviet** through their profiles. `js/cities/legacy.js` delegates generation to `js/city-generator.js`. `js/cities/soviet.js` contains both the profile and generator. Both worlds use `js/scene-builder.js`.
- **Add a separate world** by copying `js/cities/template.js`. Give the profile a unique ID, update the export, display fields, seed and generator, then import it into `CITIES`. The first entry is the default and the fallback for unknown IDs. Check the template's `supportsMap` setting before registering.
- **Change shared behavior** where it is owned. Use `js/main.js` for world assembly, `js/lifecycle.js` for switching, `js/camera-controls.js` for navigation and `js/ui.js` for controls. Scope world-specific behavior to the profile or its renderer and preserve other worlds' defaults.

## Megacity

| File | Responsibility |
| --- | --- |
| `js/cities/megacity.js` | Registered world profile, seed, camera limits, fly speed and named views |
| `js/cities/megacity-layout.js` | World dimensions, terrain, streets, neighborhoods, landmarks and line layers |
| `js/cities/megacity-transit.js` | Guideways, supports, route lengths and distance-based sampling |
| `js/megacity-scene.js` | Instanced solids, line batches, moving traffic, river, fog and reduced detail |

### Design targets

Use these as design goals when expanding the city. Check the generated layout before reporting coverage or completion.

- The 30 × 30 km world leaves room for expansion. Work in meters with X/Z on the ground and Y up. A centered square extends ±15,000 m per axis. Its corner radius is about 21,213 m. Use the half-width for axis limits and the corner radius for `CITY_RADIUS`.
- Aim for 40–50% stacked neighborhoods across several connected clusters. To track this, compare their ground footprints with the developed district footprint, counting overlapping levels once. A tall tower on a single street level counts as ordinary development. Leave room for conventional streets, lower blocks and open space.
- Frame the shared central plaza with three distinct corporate towers. Give elevated routes believable destinations such as concourses inside buildings, rooftop streets and industrial loading bays. Preserve sightlines across the Fracture.
- Keep the sky black and silhouettes readable. Use sparse accents to distinguish routes and landmarks. Industrial production and freight can share a timetable without a resource economy.

### Add a district or route

1. Sketch the footprint, street elevations, adjoining connections and one useful camera view. Reserve space for approaches, turns, piers and building entrances before filling parcels.
2. Generate the district in world coordinates. Check both footprint and height intervals. A road under a deck can share its footprint if there is headroom. Build tunnels and gates from separate walls and decks so the opening is clear of solid geometry.
3. Use the same path for physical track and vehicle motion. Remove consecutive duplicate points, close circuits and check the seam. `sampleRoute(route, distance)` wraps distance along the circuit and returns X/Z and heading. Current routes carry one `level` each. For slopes, extend both track generation and vehicle sampling to use the same height profile.
4. Wire new line layers into the scene batch explicitly. Megacity has its own color assignments and draw ranges. Keep optional detail such as windows at the end when the reduced-detail mode trims that batch.
5. Inspect the approach from street level and from above. For a named view, set a target, radius, azimuth and polar angle in the profile. Check the view at narrow and wide aspect ratios.

## Generator contract

Keep generation independent of the DOM and Three.js so the Node validator can call `profile.generate()` directly. Return plain arrays for every required collection, including empty layers.

| Field | Shape and use |
| --- | --- |
| `buildingBoxes` | Solids with `{ x, cy, z, w, h, d, ry, c, s }`. Use positive dimensions, `cy = baseY + h / 2`, yaw `ry` in radians and its cosine `c` and sine `s`. |
| `edgeVerts`, `windowVerts`, `accentVerts`, `groundVerts`, `centerlineVerts` | Flat arrays of finite line segments. Each segment contributes six numbers `[x1, y1, z1, x2, y2, z2]`. |
| `roadList` | Roads commonly carry `{ pts, dense, w, tag }` with `[x, z]` points. Megacity also records `y` for road elevation. |
| `CITY_RADIUS` | Finite positive radial bound from the world origin. Include rotated corners and outlying structures. |
| `stats` | Human-readable summary displayed by the UI and printed by the validator. |

The table covers the shared data. Trace each renderer's additional inputs when changing its generator. Megacity also consumes `routes`, `worldSize` and the `ice`, `gold`, `white`, `perimeter` and `orbital` line arrays.

### Reproducibility and placement

- Seed generation consistently. The app resets `js/rng.js` before generation. The CLI calls the generator directly. For reproducible standalone output, initialize the seed inside the generator as Megacity does. Use `nextRandom()` and `randRange()` for seeded choices.
- Use `js/geometry.js` for segments, loops and box-local points. `js/frame.js` mutates a shared frame. Save its values before a temporary rotation and restore them even if generation fails.

```js
const { x, z, r } = currentFrame
try {
  setFrame(siteX, siteZ, yaw)
  buildBlock()
} finally {
  setFrame(x, z, r)
}
```

- For regular grids, subtract street widths and setbacks from parcel dimensions before sizing buildings. For irregular lots, use `js/spatial-hash.js` to find nearby candidates, then check the actual rotated footprints and height ranges.
- For map-enabled worlds, assign a stable `buildingKey` to each building and a distinct, stable `pieceKey` to each part within it. `js/city-map.js` uses these keys for saved building and wall references. Keep them stable when reordering generated boxes.

## Rendering and verification

Batch repeated solids and lines. Bound particle counts independently of the full world area. When performance drops, trim distant detail while keeping navigation cues and vehicle timing consistent. In `update(dt)`, reuse existing buffers where practical. In `dispose()`, detach scene objects and release owned geometries, materials and instance resources.

Run the relevant checks from the repository root.

```sh
node js/cities/validate.js megacity
node js/cities/validate.js all
node tests/city-map.mjs
```

- Run the first command with the intended city ID. Verify the printed ID because a typo can validate the default world. Run the second after shared changes. The last exercises saved map references using Legacy and template data.
- The validator checks generation, required arrays, the radius type and the five standard line arrays. Radius overruns produce warnings. The overlap count includes intentional joins and skips boxes away from axis alignment. A passing run can still contain blocked routes, invalid custom layers or misplaced rotated structures.
- For geometry or rendering changes, inspect a street, an elevated crossing and the full map in a browser. Follow a vehicle through a bend and a building opening. Check reduced detail, switch to another world and back, and look for stale objects, camera limits, fog or console errors. Compare generation time, frame rate and draw calls from the same view before and after performance work.
