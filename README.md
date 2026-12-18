# Net / Cyberspace — City.OS

A procedurally generated 3D city inspired by the **Net / Cyberspace sequences from *Cyberpunk 2077***.

The scene uses a monochrome **solid-geometry + glowing-edge** visual style. Roads grow organically outward from a rotated downtown grid, buildings orient themselves toward the streets they front, and building density transitions from tall stepped towers around the center to smaller structures toward the edges.

The project is built around procedural generation, deterministic world states, custom camera controls, GPU-conscious rendering, and an explicit scene lifecycle.

---

## City map and route authoring

In **Camera Replay**, open **City map editor**. The editor opens in a separate tab and starts with Legacy City and the recorded About Me stops at waypoints 7 and 9. It also works with the template city. A generator opts in with `supportsMap` and stable `buildingKey` and `pieceKey` values on its addressable solids. The editor groups solids by building and identifies each local wall under its parent ID.

Select a footprint, search by building name or ID, or click a facade in the camera view. Save a name and a district, using a slash for a subgroup. Add walls in tour order. Click a stop in the list to change its viewing distance, travel time, or order. **Generate preview route** frames the walls and checks the interpolated camera path against building solids. Scroll over the preview or scrub its timeline to inspect the flight. Use the route selector to compare it with the recording.

Drag in the camera view to look around, right-drag to pan, and use WASD to move or Q/E to descend and rise. On touchscreens, use two fingers to pan and pinch to move. **Fit wall** frames the selected facade. Moving the timeline resumes the route.

**Export map** saves the layout, building and wall catalog, annotations, ordered stops and reference recording. **Export preview route** produces a version 1 replay that opens in the existing recorder. Drafts live in browser storage for the selected layout. To use another browser or keep a backup, export the map. The ID regression check runs with `node tests/city-map.mjs`.

## Preview

<img src="image1" alt="Net / Cyberspace City">

<img src="image2" alt="Net / Cyberspace City">

<img src="image3" alt="Net / Cyberspace City">

---

## Running Locally

This project uses real ES modules (`import` / `export`), which browsers will not load from `file://` because of module and CORS security restrictions.

A local HTTP server is therefore required.

### Using `npx`

```bash
npx serve .
```

### Using Python

```bash
python3 -m http.server
```

Then open the `localhost` URL printed by the server.

### Important

Opening `index.html` directly by double-clicking it will **not work**.

The browser will block the ES modules and the result will usually be a blank page accompanied by CORS or module-loading errors in the console.

There is otherwise no build pipeline:

* No bundler
* No `npm install`
* No compilation step
* No framework
* No build configuration

The viewer and map editor share the checked-in **Three.js** r160 module at `map/vendor/three.js`. The interface uses fallback fonts when Google Fonts is unavailable.

The project can therefore be deployed directly to GitHub Pages or another static host.

---

# World Modes

The project currently has three world profiles.

### Legacy City

The original procedural city generator.

It generates the city from the procedural road, block and building systems, including the rotated downtown grid and density falloff toward the outskirts.

### Megacity

Select **Megacity** in the World Inspector or [open the Garden District](http://localhost:8000/?city=megacity). Legacy remains the default world. The main viewer loads the 30 × 30 km v2 terrain, district, monorail, freight yards and expressway together.

Click the **top-right quality setting** to change graphics in the City tab or the [standalone study](docs/Megacity-Streets.html#lanterns). Auto shows the level it is using. Manual choices from Economy to Cinematic persist when storage is available. Try Ultra at [Rift echoes](http://localhost:8000/?city=megacity&view=Rift+echoes) to catch a disappearing street. **LiDAR facades** is experimental and resets on reload. See [the plan](plan.md) for the full comparison.

In **City lighting**, choose **Cycle** for a 12-minute day, **Day** or **Night** for a fixed look, or **Original** to return to the previous brightness. The city clock runs independently of transit and the sky stays black.

In Megacity, choose [River ferry](http://localhost:8000/?city=megacity&view=River+ferry) or [Drone patrol](http://localhost:8000/?city=megacity&view=Drone+patrol) under **District views**. The [standalone river](docs/Megacity-Streets.html#ferry) and [tower patrol](docs/Megacity-Streets.html#patrol) are also available under **05 Growth**. Try **Office hours** at night to see individual rooms change. Reduced motion holds the new ambient effects still.

Explore [the Fracture by lift](docs/Megacity-Streets.html#shaft), [the hourly rebuild](docs/Megacity-Streets.html#rebuild) or [the north tower](docs/Megacity-Streets.html#atrium). These guided views are also available under District views in Megacity. Use the chapter picker to jump, or drag the playhead to pause.

Select [Follow C27](http://localhost:8000/?city=megacity&view=Follow+C27) or [09 Cargo in the standalone study](docs/Megacity-Streets.html#cargo) to follow a marked container from extraction to the ninth floor of a construction site. Jump to **Sky transfer** for the overhead crane or **Carrier 08** for the street handoff. Drag the timeline to pause and inspect. Run `node tests/megacity-cargo.mjs` to check the journey.

Try [Workshop run](http://localhost:8000/?city=megacity&view=Workshop+run) to follow Carrier 08 from gantry to gantry. The [standalone delivery](docs/Megacity-Streets.html#delivery) has pause, speed and timeline controls. Compare [Office hours](http://localhost:8000/?city=megacity&view=Office+hours) and [Lantern walk](http://localhost:8000/?city=megacity&view=Lantern+walk) in Day and Night to see shifts change. The [decision record](docs/approved-ideas.md) collects the project scope and deferred ideas.

The skyline and market details appear first. **STREETS** in the World Inspector tracks nearby and background street construction. Diagnostics reports whether the layout was generated or read from IndexedDB. Storage is optional. Run `node tests/megacity-stream.mjs` to check the cache and loading order. See [Phase 7](plan.md) for startup timings.

- [Lantern walk](http://localhost:8000/?city=megacity&view=Lantern+walk) takes you across Second Street to the tea counter. In the [06 Detail preview](docs/Megacity-Streets.html#lanterns), toggle **Details** to compare the shopfronts, visit the roof stalls, then choose [Wagon 27](docs/Megacity-Streets.html#transfer) to watch a crane load the train. Run `node tests/megacity-details.mjs` to check the new views and freight handoffs.
- [Ferry Reach](http://localhost:8000/?city=megacity&view=Ferry+Reach) looks across the new river crossing. [Second street](http://localhost:8000/?city=megacity&view=Second+street) enters the raised western market. In the [05 Growth study](docs/Megacity-Streets.html#basin), toggle **New blocks** to compare the same angle before and after expansion.
- **Low Quay** frames the station and both crossings. [Upper ramp](http://localhost:8000/?city=megacity&view=Upper+ramp) follows a van over the through lanes. **Drive east** stays on the main deck. [Inside](http://localhost:8000/?city=megacity&view=Inside) starts at the entrance to the sky concourse.
- **Garden** looks into the lawn. **Old market** takes you below the disk. **Rim Exchange** approaches the station inside an apartment block.
- **Track metro** and **Track freight** follow scheduled trains. Pan, start flying or select another view to release the camera. Hold Shift to boost in free flight.
- **Full map** shows the extent of the basin and the remaining expansion land. The growth test estimates 44% of developed neighborhood land is multilevel. See [the plan](plan.md) for the area calculation and exclusions.

The [standalone viewer](docs/Megacity-Streets.html) includes paused inspection, a distance slider and playback speeds. [Open 04C Road through the local server](http://localhost:8000/docs/megacity-terrain.html#expressway) or double-click the standalone file. Rebuild it with `node docs/build-megacity-preview.mjs` and a local esbuild CLI. The main viewer imports shared modules from `docs/` as well as `js/` and `map/vendor/`. Serve the entire repository root.

Traffic operates on the expressway and restarts at its endpoints. Routing between arbitrary streets is future work. The [build plan](plan.md) lists review stops and tests. Run `node tests/megacity-growth.mjs` to measure route gaps, lot spacing and stacked coverage. Run `node tests/megacity-expressway.mjs` to check the current profile, both carriageways and scene cleanup. `node tests/megacity.mjs` retains regression coverage of the archived v1 layout.

### Soviet Brutalist City

An authored, axial, and symmetric city generator with zero randomness.

It features:

* A monumental central axis: stepped House of Soviets monolith, Red Star obelisks, central civic square, 6-lane prospekt, river bridge, and monument roundabout with a colossal statue and colonnade
* Eight showpiece towers (tiered with spires or concrete ziggurats)
* Residential microraion superblocks with schools, shops, and kindergartens
* Industrial belt with wireframe cooling towers, factories, and chimneys
* Fenced perimeter ring road with radial watchtowers
* Cold pale grey edge/window palette with signature crimson red accents

---

# World Lifecycle

All world profiles implement the same lifecycle:

```js
init(ctx)
update(dt)
dispose()
```

This gives the application a common interface regardless of which world is active.

More importantly, switching profiles explicitly disposes of the previous world rather than simply replacing the scene reference.

That means GPU resources associated with the previous world can be released during a mode switch instead of accumulating across generations.

The lifecycle shell is handled by:

```text
js/lifecycle.js
```

while the application-level coordination happens through:

```text
js/main.js
```

---

# Cities Subsystem (`js/cities/`)

Cities are organized in `js/cities/` and registered in `js/cities/registry.js`.

The UI (segmented controls and select dropdown), World Card metadata, telemetry, and per-world color palettes are generated dynamically from this registry.

### Adding a New City

Adding a new procedural city requires no changes to HTML, CSS, or UI code:

1. Copy `js/cities/template.js` to `js/cities/<your-city>.js`.
2. Implement the generator returning the standard data contract (`buildingBoxes`, `edgeVerts`, `windowVerts`, `accentVerts`, `groundVerts`, `centerlineVerts`, `roadList`).
3. Register it in `js/cities/registry.js` by importing and adding it to `CITIES`.
4. Validate in terminal:
   ```bash
   node js/cities/validate.js <your-city-id>
   ```

---

# Procedural Generation

The original city is generated through several interdependent systems.

At a high level:

```text
Seed
 │
 ▼
Coordinate Frame
 │
 ▼
Road Growth
 │
 ├──► Spatial Hash
 │
 ▼
Blocks
 │
 ▼
Building Placement
 │
 ├──► Road Orientation
 ├──► Spatial Hash
 └──► Reserved Sites
       │
       ├── Parks
       └── Hospitals
 │
 ▼
Plain Generated Data
 │
 ▼
Three.js Scene Construction
```

The generator does **not** directly create Three.js objects.

`city-generator.js` produces plain generated data, which is then consumed by `scene-builder.js`.

This keeps the procedural logic independent from the rendering implementation.

---

# Road Generation

Roads grow outward from a rotated downtown grid rather than being generated as a simple axis-aligned grid.

The road system maintains spatial information about existing geometry so new segments can query their surroundings efficiently.

This is handled through:

```text
js/spatial-hash.js
```

The spatial hash is used during both:

* Road growth
* Building placement

This avoids repeatedly checking every existing road/building against every new candidate.

The coordinate system is also abstracted through:

```text
js/frame.js
```

which provides a local coordinate frame so the same generation logic can operate at arbitrary positions and rotations.

---

# Building Generation

Buildings are generated from the resulting road and block layout.

A building doesn't simply get placed at an arbitrary angle.

Its orientation is determined from the street it fronts, allowing the generated architecture to follow the road network.

The generator also reserves specific sites before road growth.

For example:

```text
Reserve landmark
       ↓
Road generation
       ↓
Roads route around reserved area
       ↓
Block generation
       ↓
Building placement
```

This allows features such as parks and hospitals to influence the surrounding road network rather than being placed after the fact.

---

## Architecture

The project deliberately separates **world generation** from **rendering**.

The project structure and module relationships are visualized in the generated GitDiagram below.

<img src="diagram.png" alt="GitDiagram showing the project architecture and file relationships">


The important boundary is:

> **Generation produces data. Rendering consumes data.**

`city-generator.js` contains no Three.js dependency.

`scene-builder.js` is responsible for turning the generated data into actual GPU-backed Three.js objects.

In principle, this means the procedural generation system could be connected to another renderer without rewriting the generation algorithms themselves.

---

# File Structure

```text
index.html
└── Markup, stylesheet link, import map and application entry

css/
└── style.css
    └── HUD, buttons and settings panel

js/
├── cities/
│   ├── registry.js
│   │   └── Central city registry driving dynamic UI and lifecycles
│   ├── template.js
│   │   └── Starter template for new city generators
│   ├── validate.js
│   │   └── Standalone Node CLI validation suite
│   ├── legacy.js
│   │   └── Legacy procedural city profile
│   ├── megacity.js
│   │   └── Megacity profile and named camera views
│   ├── megacity-layout.js
│   │   └── Archived v1 layout and shared orbital and boundary geometry
│   ├── megacity-transit.js
│   │   └── Archived v1 transit circuits
│   └── soviet.js
│       └── Soviet Brutalist city generator and profile
│
├── rng.js
│   └── Seeded random number generator
│
├── colors.js
│   └── Color constants + alpha-compositing blend helper
│
├── frame.js
│   └── Local coordinate frame for position / rotation independent generation
│
├── geometry.js
│   └── Pure geometry helpers:
│       box corners, face-local points and line-segment collectors
│
├── spatial-hash.js
│   └── Fast proximity queries used by road growth and building placement
│
├── city-generator.js
│   └── Core procedural generator:
│       roads, blocks and buildings
│       Returns plain data — no Three.js (re-exports from js/cities/legacy.js)
│
├── soviet-generator.js
│   └── Re-export for backward compatibility
│
├── glitch-cubes.js
│   └── Small cubes protruding from building walls
│       Currently an experimental / WIP effect
│
├── streaks.js
│   └── Converts line/fill data into vertical streak
│       dot-shader visuals
│
├── megacity-scene.js
│   └── Megacity v2 scene, animated rail and road traffic, display layers
│
├── scene-builder.js
│   └── Converts generated data into Three.js GPU objects
│       using instanced meshes and merged line batches
│
├── camera-controls.js
│   └── Hand-written orbit / pan / fly camera controls
│       No external OrbitControls dependency
│
├── camera-replay.js
│   └── Camera waypoint capture, validation and playback
│
├── ui.js
│   └── HUD buttons, dynamic world profile selector and settings controls
│
├── lifecycle.js
│   └── Explicit init / update / dispose world lifecycle
│
├── SKILL.md
│   └── Comprehensive architecture and engineering guide for devs & AI
│
└── main.js
    └── Application entry point and system coordination
```

---

# Why `city-generator.js` Is One Large File

`city-generator.js` is intentionally not split into many smaller modules.

The reason is that road growth, block placement and building generation are genuinely interdependent.

For example:

* Buildings need road information to avoid overlaps.
* Buildings need road information to orient themselves toward the correct street.
* Parks and hospitals must be reserved before roads grow so roads can route around them.
* Road growth and building placement both rely on the same spatial hashes.
* The generator uses a shared coordinate frame across these systems.

Splitting these pieces further would require threading the same state through numerous function boundaries without providing a meaningful improvement in readability.

The current split therefore follows **actual system boundaries**, rather than simply trying to make every file smaller.

---

# Camera Replay

The replay system records camera waypoints and reconstructs the camera path during playback.

Position interpolation uses a **Catmull–Rom spline**, while camera orientation uses **quaternion slerp**.
Each waypoint's duration is the travel time from that waypoint to the next one. The Replay menu's
`New Segment Travel` buttons select the duration stored on subsequently captured waypoints; they
do not change durations already in the route or in imported replay data. New captures default to
3 seconds and can be set from 0.5 to 30 seconds in 0.5-second steps.

`Return to Start` adds a smooth final segment from the last waypoint back to the first, using the
last waypoint's stored duration. When enabled, playback repeats from the first waypoint after that
segment; when disabled, playback stops at the last waypoint.

Conceptually:

```text
Waypoint A
    │
    │ Hermite interpolation
    ▼
Waypoint B
    │
    │ Hermite interpolation
    ▼
Waypoint C
```

Orientation is interpolated independently using quaternion spherical linear interpolation.

Replay data can also be exported and imported as JSON.

Imported replay data is validated before being accepted.
Imports must contain 2–1,000 waypoints, finite positions within ±1,000,000 world units, non-zero
finite quaternions, and positive per-segment durations no longer than 600 seconds. The total of
stored waypoint durations may not exceed one hour.

During playback:

```text
Normal Camera Controls
        │
        ▼
   Replay Starts
        │
        ▼
 Replay Owns Camera
        │
        ▼
 Replay Stops
        │
        ▼
Normal Camera Controls
```

Stopping a replay therefore returns control to the normal orbit/fly camera rather than leaving the camera in a replay-controlled state.

---

# Runtime Diagnostics

The HUD exposes several runtime values:

* FPS
* Renderer draw calls
* Road segment count
* Generation time
* Chunk readiness
* Worker readiness

Generation is also staged during mode changes.

If generation or scene setup fails, the selected world profile remains recoverable through the retry flow.

User-facing failures use stable error codes, including:

```text
E_GENERATION_FAILED
E_SCENE_BUILD_FAILED
E_REPLAY_IMPORT_INVALID
```

Stable error identifiers make failures easier to diagnose than relying only on free-form error messages.

---

# Rendering & Performance

A major goal of the renderer is to keep draw-call overhead low as the procedural city grows.

All building solids are rendered using a single:

```js
THREE.InstancedMesh
```

This allows the building geometry to be rendered as instances rather than requiring an individual draw call per building.

Edge, window, road and streak geometry is similarly combined into a small number of `LineSegments` batches.

Conceptually:

```text
Many Buildings
      │
      ▼
InstancedMesh
      │
      ▼
~1 building draw call


Many Lines
      │
      ▼
Merged LineSegments
      │
      ▼
Small fixed number of draw calls
```

The result is that total draw calls remain roughly constant as city size increases.

This is particularly useful on lower-end hardware, where **draw-call overhead can become a more significant bottleneck than raw triangle count**.

---

# Determinism

The procedural systems use seeded generation.

That means a given seed can reproduce the same generated world state rather than producing a completely different city on every run.

Deterministic generation also makes procedural changes easier to debug because the same input can be regenerated repeatedly.

The Soviet Brutalist city takes determinism a step further: it uses zero randomness and authored coordinate tables, making it perfectly reproducible and symmetric across every run.

---

# Known Rough Edges

This is still an active work in progress.

### Glitch Cubes

The glitch cubes are an early implementation and are intentionally toned down.

They're currently treated as a WIP visual effect rather than a finished part of the environment design.

### No Bloom / Glow Post-Processing Yet

The reference aesthetic relies heavily on bloom and atmospheric glow.

The current implementation does not yet use post-processing.

The most obvious future addition would be:

```text
EffectComposer
      +
UnrealBloomPass
```

This would likely produce the largest visual improvement relative to the current renderer.

However, it would also introduce additional GPU cost, particularly on older hardware, so it is intentionally treated as a separate rendering trade-off rather than simply enabling it by default.

### Browser Validation

The project was syntax/import checked during the file split, but the resulting version was not executed inside an actual browser from the environment where that refactor was performed because a headless browser was unavailable.

If the project fails to load, the browser console should therefore be checked first.

Import/module path errors are a more likely cause than a fundamental procedural-generation failure, since the generation logic itself was carried over from a previously tested and working version.

---

# Current Status

**Active WIP**

The current implementation has the core procedural city, Soviet brutalist city, modular cities subsystem, world profiles, explicit scene lifecycle, camera replay system, runtime diagnostics and GPU-conscious rendering architecture in place.

---

## License

MIT
