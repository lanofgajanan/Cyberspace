# Megacity v2 · Build the city around the hill

[Current decisions and backlog](docs/approved-ideas.md) · [Original 79 ideas by effort and dependency](docs/megacity-ideas.md)

## Phase 12B · Daily routes and startup · In review

[Cross-city coach](docs/Megacity-Streets.html#coach) follows 25.3 km of connected avenues through two junctions, the disk and the Fracture. The fleet keeps a timetable. It yields at fixed signals, without a citywide traffic simulation. [Roof courier](docs/Megacity-Streets.html#courier) lands a parcel above West Hills. Look for the sweepers among pedestrians on [Second Street](docs/Megacity-Streets.html#lanterns). Nearby Ultra windows now include desks, monitors and passing silhouettes.

On a cold start in the City tab, a module worker builds the street graph and transfers two layout buffers. Cached visits skip the worker. If the worker fails, the synchronous generator remains available. The standalone HTML keeps its single-file generator. GPU upload, terrain and scene assembly remain on the main thread. Check the settings on real phones before drawing hardware conclusions from desktop browser previews.

## Phases 10–12 · Vertical journeys · In review

Use the stage menu, timeline and speed controls on each guided route. Exit to explore on your own. Reduced motion starts the replays paused.

| Route | What to look for | Regression check |
| --- | --- | --- |
| [12 · North tower](docs/Megacity-Streets.html#atrium) | Enter from the lawn, board behind reception, turn toward the garden and rise 920 m beside the office windows. The clock inside uses the visitor’s time. | `node tests/megacity-atrium.mjs` |
| [11 · Rebuild](docs/Megacity-Streets.html#rebuild) | Watch 24 floors rise at C27’s berth. At 1:09 look up. After impact the intake draws the fragments back. [Live site](docs/Megacity-Streets.html#yard) follows the hour. The replay compresses it to 90 seconds. C27 shows the delivery during framing. | `node tests/megacity-rebuild.mjs` |
| [10 · Fracture lift](docs/Megacity-Streets.html#shaft) | Descend six landings through homes, suspended works and a street 902 m below the river. Fly on past [the last cable](docs/Megacity-Streets.html#abyss). Visit the [open bore](docs/Megacity-Streets.html#bore) and [last road](docs/Megacity-Streets.html#border). | `node tests/megacity-depths.mjs` |

## Phase 9B · Life on the river and above the streets · In review

[Follow a ferry](docs/Megacity-Streets.html#ferry) · [Follow a drone](docs/Megacity-Streets.html#patrol) · [Watch the office towers](docs/Megacity-Streets.html#offices) · [See the river from above](docs/Megacity-Streets.html#landing)

In the City tab, select **River ferry** or **Drone patrol** under **District views**. In the standalone study, both appear in **05 Growth**. Leave the camera still in **Office hours** and try a fixed Night view to separate the changes in individual rooms from the day cycle.

- **Windows and roofs** · Apartments change in small groups. Office activity follows tenant schedules and a cleaning shift moves up the towers. The skyline has 174 slow rooftop beacons. At dusk the lights develop warm halos and keep a visible core between pulses. Choose **Night** under City lighting to compare [Orbital](index.html?city=megacity&view=Orbital) with the [32.4 km map view](index.html?city=megacity&view=Full+map). Factories and the Fracture keep their independent lighting.
- **Water** · A shader moves streaks along each surveyed channel. It shares the existing terrain surface. The two rivers and the garden channel have their own downstream coordinates.
- **Boats** · 80 passenger ferries and cargo boats circulate on eight two-way loops. The lead ferry leaves a curved wake on its way under the suspension bridge. These are continuous services without dock stops or cargo transfers.
- **Drones** · Three machines circle the corporate towers and eight patrol above local rooftops. The lead drone sweeps its scanner across the north tower. The earlier bridge inspection drone stays a separate high-detail effect.

The [activity controller](docs/megacity-activity.js) limits distant traffic at lower quality settings. Both follow views work on Economy. Reduced motion keeps the new effects still. The C27 timeline remains independent.

## Phase 9 · Follow C27 · In review

[Follow C27 in the City tab](index.html?city=megacity&view=Follow+C27) · [Open the standalone journey](docs/Megacity-Streets.html#cargo) · [Compare with the original crane](docs/Megacity-Streets.html#transfer) · [Compare with the original delivery](docs/Megacity-Streets.html#delivery)

Look for the twin mint stripes and the number **27** on the orange case. Use the stage menu to jump between handoffs. Scrubbing pauses playback. Choose **Play** to continue or cycle through 1×, 2×, 4× and 8×. The final shot holds until you replay or exit. Reduced motion starts paused.

| Time | What to inspect |
| --- | --- |
| 0:00 | Two extraction coils feed raw geometry into the roof port. |
| 0:10 | The existing gantry lowers C27 onto wagon 27. The train leaves at 0:21. |
| 1:22 | An assembly scanner crosses the case and the frame locks engage. |
| 1:34 | Follow the prefabricated frames out onto the viaduct. |
| 2:06 | The train stops over Workshop Quarter. A suspended trolley carries C27 about 270 m across the rooftops. |
| 2:28 | The lift descends about 192 m. Rollers pass the case to the loading gantry. |
| 2:50 | Carrier 08 takes over on its existing route, including both red lights. |
| 4:13 | The receiving crane unloads the case. The empty carrier heads back. |
| 4:21 | A construction lift takes the case to level nine. The journey ends at about 4:39. |

**Scope** · This is a selectable journey for one shipment. Its [clock](js/cities/megacity-cargo.js) compresses the long railway legs and holds the train for the transfer. The [scene](docs/megacity-cargo.js) keeps one marked container through the entire journey. The normal freight timetable, loading models and Workshop run resume outside this view. Construction currently ends at the receiving floor. The hourly rebuild, other shipments and additional routes remain separate ideas.

## Phase 8 · Workshop delivery and district schedules approved

[Follow Carrier 08 in the City tab](index.html?city=megacity&view=Workshop+run) · [Play or scrub the offline delivery](docs/Megacity-Streets.html#delivery) · [Office hours](index.html?city=megacity&view=Office+hours) · [Second Street](index.html?city=megacity&view=Lantern+walk)

The [delivery route](js/cities/megacity-delivery.js) connects two loading aprons using the generated Workshop Quarter feeder streets. The route covers 672 metres each way through five junctions with two signal stops. It peaks at an 8.22% grade. A two-ended [carrier](docs/megacity-delivery.js) brakes before turns, takes an eight-second handoff at each dock and returns empty. A full trip takes about 165 seconds. In the study, select **08 Delivery**, pause, drag the timeline or change playback speed. Loading starts at 0 seconds, the first red light appears near 16 seconds, unloading begins near 83 seconds and the return starts near 91 seconds. The City tab starts during the first transfer.

Night now darkens facades, streets and terrain a little further while retaining the black background. Under **City lighting**, compare Day and Night, then select Cycle. Office occupancy rises from 06:00 to 09:00 and drops between 17:00 and 22:00. The market fills between 16:00 and 20:00 and thins between 01:00 and 05:00. Small stationary figures appear by the shop counters as demand rises. Production buildings keep their own lighting. Freight, the carrier and the Fracture stay independent of the lighting clock.

**Scope** · One local delivery runs on a timetable. Phase 12B adds scheduled coaches and walking pedestrians. Cross-traffic negotiation remains open. Phase 9 connects the feeder vehicle to freight. Keep the industrial system visual and avoid a resource economy.

## Phase 7C · Day and night approved

Open [Lantern walk](index.html?city=megacity&view=Lantern+walk) and use **Graphics → City lighting**. Cycle maps 12 minutes of real time to one city day. Day holds noon, Night holds midnight and Original restores the previous brightness. A reduced-motion preference starts with Original unless you have already saved a choice. The clock runs independently of the quality preset and train playback. The 3D study shows these controls in the neighborhood views.

The [lighting clock](js/megacity-light.js) drives a shared brightness value from −1 to +1. At dawn and dusk it passes through the original palette. Day brings out terrain, walls and decks. After dark, more apartment windows light up and local halos grow stronger on High and above. The sky, HUD and district colors stay the same. Lighting is computed on the geometry, including newly loaded street batches.

## Phase 7B · Graphics controls approved

In the top right of the City tab and [standalone preview](docs/Megacity-Streets.html#lanterns), the [graphics menu](js/graphics.js) shows the active quality and render dimensions. The browser remembers your preset when local storage is available. The Megacity effects need the neighborhood layers in the study. Other city profiles use the resolution controls.

| Preset | What to look for in Megacity |
| --- | --- |
| Auto | Starts at Balanced. Four consecutive samples below 27 fps lower quality one step. Fourteen above 53 fps raise it up to Ultra. A failed High or Ultra attempt limits retries until the next activation. Samples are roughly half a second apart during continuous rendering. |
| Economy | Lower resolution, smaller street generation budget and shorter range for distant neighborhood buildings. |
| Balanced | Original colors, unlit edges and street props. |
| High | Higher sampling and local halos on market lights and train windows. |
| Ultra | Recessed windows, rising tower feeds, a cable inspection drone over Ferry Reach, drifting fragments and data falls inside the Fracture. |
| Cinematic | Maximum sampling and denser data streams. Manual only. |

All manual presets stay fixed. The drawing buffer respects per-preset area limits and device size limits. **LiDAR facades** is an independent experimental style with a performance warning. It draws a moving pattern of scan points on neighborhood surfaces, keeps district colors and resets on reload. No quality preset enables it.

Try [Lantern walk](index.html?city=megacity&view=Lantern+walk) at Balanced and Ultra, then toggle LiDAR. At [Rift echoes](index.html?city=megacity&view=Rift+echoes), an old street briefly reappears once per minute on Ultra and Cinematic. Reduced motion holds these new effects still. The interior shading and selective light halos are local approximations. Wider urban activity, furnished interiors and a citywide atmosphere remain future work. Run `node tests/megacity-graphics.mjs` for policy and layer checks. Physical GPU and phone measurements are still needed.

## Phase 7A · Faster startup approved

[Open Megacity](index.html?city=megacity) · [Start on Second Street](index.html?city=megacity&view=Lantern+walk) · [Open the standalone study](docs/Megacity-Streets.html#lanterns)

The City tab prepares the skyline, major roads, transit, shopfronts and rooftop props before the first view. The [street queue](docs/megacity-stream.js) splits secondary lanes and their upper entrances into 127 batches. Nearby batches load first. Flying prioritizes the route ahead, while a camera jump puts the destination first. The World Inspector shows **STREETS** progress until all batches have loaded. Streets stay in memory until you switch worlds. Distant streets can fill in during the first few seconds. No new distance cutoff removes signs or props.

The [layout cache](js/cities/megacity-cache.js) saves a single generated layout in IndexedDB. Two coordinate buffers occupy 11.3 MB in total plus junctions and pier records. When the seed or cache revision changes, the browser rebuilds the layout. Bump the revision after changes that affect geometry placement. If storage is unavailable or slow, generation still works. The City tab and the standalone study share the cache when served from the same origin.

| Local Chrome overview at 1280 × 780 | Phase 6 | Phase 7 fresh | Phase 7 cached |
| --- | ---: | ---: | ---: |
| Synchronous generation and scene setup | 3.34 s | 2.16 s | 1.27 s |
| Loading panel dismissed, sampled at the next frame | 4.03 s | 2.93 s | 2.27 s |
| Following animation frame | 5.14 s | 4.00 s | 3.40 s |

These are individual headless Chrome observations. They measure startup, excluding completion of the background queue. GPU frame rate and physical phone performance still need separate measurements. These measurements predate the Phase 7B quality controls.

## Phase 6 · Street detail approved

[Open Lantern walk in the City tab](index.html?city=megacity&view=Lantern+walk) · [Compare the street](docs/Megacity-Streets.html#lanterns) · [Watch the freight transfer](docs/Megacity-Streets.html#transfer)

In **06 Detail**, switch **Details** off and on to compare the same camera angle. The first five stops follow one stretch of Second Street. **Wagon 27** jumps to the extraction yard. Press **Reset** to replay loading there.

| Stop | What to look for |
| --- | --- |
| [Lantern walk](docs/Megacity-Streets.html#lanterns) and [Overlook](docs/Megacity-Streets.html#balconies) | Signs face both directions along the elevated lane. Strings of lanterns lead to the entrances. |
| [Tea shop](docs/Megacity-Streets.html#tea) | Look for a menu, cups on the sill, a drinks machine and a steaming cup on the curtain. |
| [Roof stalls](docs/Megacity-Streets.html#rooftop) | Above the shop, three striped awnings shelter tea, bowls and rice. |
| [Pipes](docs/Megacity-Streets.html#pipes) | The paired pipes rise and fall with the path over the lower street. |
| [Wagon 27](docs/Megacity-Streets.html#transfer) | The middle crane lifts a container from the rollers and lowers it onto the train. |

The [market models](docs/megacity-market.js) dress 68 existing shop bays and 9 roofs around Second Street. Selected rooftops elsewhere carry hill tanks, mast arrays or workshop stacks. The original parcels and street layout remain intact. Shop doors and roof access are visual details.

Five cranes at Extraction and five at Foundry transfer freight to or from wagons 3, 15, 27, 39 and 51. Other wagons change loads on the existing schedule. Assembly keeps its earlier animation. Run `node tests/megacity-details.mjs` to check camera positions, layer visibility and cargo transfers across seeks and timetable loops.

**Deferred** · Test physical phones before considering further reductions in detail.

## Phase 5 · Growth approved

[Open Ferry Reach in the City tab](index.html?city=megacity&view=Ferry+Reach) · [Compare the basin](docs/Megacity-Streets.html#basin) · [Visit Second Street](docs/Megacity-Streets.html#catwalk)

In **05 Growth**, select **Basin** and toggle **New blocks**. The camera stays fixed while the extensions, walkways and suspension bridge appear or disappear. The comparison preserves the original passenger corridor. It omits the old decorative workshop strips, which have been replaced by actual parcels in the new layout.

| Review stop | What to look for |
| --- | --- |
| [Ferry Reach](docs/megacity-terrain.html#landing) | A 2 km suspension bridge connects the old landings. Follow the far bank up toward the three corporate towers. |
| [Upper lanes](docs/megacity-terrain.html#stepside) and [Walkway](docs/megacity-terrain.html#catwalk) | Streets climb around the west hills. Walkways sit 21 m above the road, with short bridges to shops and lift towers. |
| [East bend](docs/megacity-terrain.html#eastbend) | The blocks turn with the river on the way to the northern rift crossing. |
| [Workshops](docs/megacity-terrain.html#yardtown) and [Southwest](docs/megacity-terrain.html#docks) | Repair sheds follow curved service roads. The residential streets thin out toward the railway yards. |

The [expansion generator](js/cities/megacity-expansion.js) adds 22,028 buildings to the original 9,184 corridor lots. This count excludes the Garden District models and factory equipment. It uses seeded side streets, frontage lots, local slope and dry ground. The elevated walkways, lifts and bridge are visible architecture. Street-to-street navigation and traffic on these new roads are still future work.

**How much is stacked?** The [growth test](tests/megacity-growth.mjs) estimates 44.0% of developed neighborhood land. It counts each 25 m cell once, using the union of lot envelopes plus 36 m for the adjacent street and frontage. The upper layer includes the corporate annulus and cells served by buildings with a physical upper walkway entrance. The test excludes water, the central lawn and industrial lots, and repeats the estimate at 50 m resolution. This is a planning estimate.

**Gap check.** The test samples dry sections of the three through roads and both rail lines, excluding the pilot, operating yards, tunnels and river spans. Across 2,441 samples, the 95th percentile distance to a building center was 89 m. The largest sampled distance was 193.3 m. Open rock, the rift and the floodplain interrupt development deliberately.

## Phase 4C · Low Quay expressway

[Open the City tab](index.html?city=megacity) · [Follow the upper ramp](index.html?city=megacity&view=Upper+ramp) · [Enter the concourse](index.html?city=megacity&view=Inside) · [Inspect the drive offline](docs/Megacity-Streets.html#expressway)

**Megacity in the World Inspector now loads v2.** The main app shows the Garden District, 9,184 buildings along the passenger corridor, both rail services and the new road together. Legacy remains the default. The portfolio is unchanged.

| Review stop | What to look for |
| --- | --- |
| [Low Quay](docs/megacity-terrain.html#expressway) | Look for the amber ramp above the through lanes at both crossings. Line 01 passes below. |
| [Drive east](docs/megacity-terrain.html#drive) and [Upper ramp](docs/megacity-terrain.html#flyover) | Pause the drive and switch between the two routes at the same distance along the main road. |
| [Concourse](docs/megacity-terrain.html#concourse) and [Inside](docs/megacity-terrain.html#arcade) | Follow the exposed ribs into a covered shopping street with apartments and footbridges overhead. |
| [Garden rim](docs/megacity-terrain.html#arrival) | The deck joins the outer promenade at 230.5 m. Look down toward the old market. |

The main alignment runs 3.61 km from the old trade road. The upper ramp shares its progress along that alignment so the two traffic streams rejoin in sequence. Vehicles run on a schedule and restart at the ends. Intersections across the wider city still need routing. The main camera stops at the rim. The standalone drive loops and supports 1×, 4× and 12× playback.

## Phase 4B · Southern freight

[Follow freight](docs/megacity-terrain.html#freight) · [Ride in the cab](docs/megacity-terrain.html#haulcab) · [Open the freight map](docs/megacity-terrain.html#freightmap) · [Open the offline build](docs/Megacity-Streets.html)

The 31.37 km line carries a train with two locomotives and 54 wagons. The consist measures 896 m. Both terminals have a straight section beyond the stop so the rear of the train stays on track. The distance control measures travel between yard centers, about 30.06 km. Freight playback defaults to 4×. Scrubbing pauses playback and seeks along the outbound run. Use 1× to watch the 15-second loading cycle.

| Review stop | What to inspect |
| --- | --- |
| [Extraction](docs/megacity-terrain.html#shafts) | Points rise through the wells. During loading, turquoise containers appear along the train in sequence. |
| [Assembly](docs/megacity-terrain.html#mill) | The train takes the curved loading road through the open shed. It exchanges containers for prefab frames during the stop. A straight bypass connects the turnouts. |
| [River](docs/megacity-terrain.html#riverhaul) | From the high crossing, watch the train round the bend while the last wagons are still on the approach. |
| [Fracture](docs/megacity-terrain.html#gorge) | A 615 m crossing at the southern route C alignment joins two tunnels. The train can span the entire opening with both locomotives inside the ridge. |
| [Foundry](docs/megacity-terrain.html#furnaces) | The wagons unload before the train reverses. The return journey carries empty flatcars. |

The [freight profile](js/cities/megacity-freight.js) and passenger line share [curve sampling and timetable calculations](js/cities/megacity-rail.js). The freight train follows a fixed schedule. The factories, lifting equipment and cargo changes are a visual simulation. The cranes run their own cycles, and the yard sidings have stationary wagons. There is no resource economy or dispatch system.

## Phase 4A · Line 01

[Ride the monorail](docs/megacity-terrain.html#transit) · [Open the offline viewer](docs/Megacity-Streets.html) · [See the line map](docs/megacity-terrain.html#linemap) · [Look out the front window](docs/megacity-terrain.html#cab)

The preview starts on the approach to Rim Exchange. The 17.83 km guideway covers 17.56 km between the first and last platform centers. The six-car train brakes into each station, waits eight seconds, then continues or reverses at the terminus. The clock runs at 1×, 4× or 12×. Drag the distance slider to pause and inspect any point on the outbound journey. Pick a station on the line map to jump to its approach. Camera tracking is automatic in Follow train and Cab. The other views allow orbit and free flight.

| Stop | What to look for |
| --- | --- |
| West Steps | Housing follows the crooked hill lanes as the route leaves the western neighborhood. |
| [Low Quay](docs/megacity-terrain.html#corridor) | Secondary streets branch from the old trade road. The line drops around the bluff before climbing toward the market. |
| [Rim Exchange](docs/megacity-terrain.html#exchange) | An open station hall passes through the base of an apartment block at the market edge. |
| East Bank | The line follows the river bend and turns out over the [cable-stayed bridge](docs/megacity-terrain.html#viaduct). |
| [North Station](docs/megacity-terrain.html#terminus) | The last climb clears the elevated station forecourt. The return trip uses the opposite cab. |

**Keep the city continuous.** Build out from actual roads, turn with the contours and leave space for waterways, steep ground and the guideway. The [growth generator](js/cities/megacity-growth.js) adds 9,237 buildings in the Transit view, including the neighborhoods at either end. With the current seed, 20.7% of new buildings lie within 10° of a cardinal axis. Along the rail line, the greatest sampled distance to a new building center is 193.3 m. This samples every 100 m where shoreline clearance exceeds 20 m. Both measurements describe this corridor only.

**Scope.** The standalone viewer isolates each phase for inspection. The new side streets show the shape of future neighborhoods. They do not yet support vehicle routing. The passenger service is available under 04A Rail. The freight service is available under 04B Freight. The earlier phase tabs preserve the less developed studies for comparison.

## Phase 3 · Garden district

[Open the standalone district](docs/Megacity-Streets.html) or [fly the pilot](docs/megacity-terrain.html#district) on the local server. The preview opens on the 3 km disk. Use the arrows under the caption for additional viewpoints. Drag to orbit, scroll to zoom, or fly with WASD and Q/E. Reset restores the selected stop and the district layers.

| Review stop | What to look for |
| --- | --- |
| [Market](docs/megacity-terrain.html#bazaar) | Compare both banks and the street under the west rim. Decide whether the shops feel close enough together. |
| [Entrances](docs/megacity-terrain.html#gates) | Three lift shafts connect to the market roads. The south gallery bends along the rim to keep the support out of the channel. |
| [Openings](docs/megacity-terrain.html#openings) | Inspect all five gaps. The first follows the old staircase. The second frames the apartment that stayed behind. |
| [Garden](docs/megacity-terrain.html#terraces) | Look over the lawn from each of the three inward-facing terraces. |
| [Underneath](docs/megacity-terrain.html#under) | Follow the river, look up at the painted ceiling, then turn toward the hillside homes. |
| [Section](docs/megacity-terrain.html#section) and [Lift deck](docs/megacity-terrain.html#lift) | Inspect the valley in section or slide the upper level away from the old town. |

The [pilot layout](js/cities/megacity-pilot.js) uses 2,686 of the valley frontage plots, including 1,309 market shops. The buildings face their original streets. The 91 piers and three lift shafts avoid the street corridors. The [district renderer](docs/megacity-district.js) shares the earlier disk geometry with the isolated study.

The lifts and stairs show physical connections. Passenger movement and routing between levels remain future work. The train is visible in the Transit phase.

## Phase 2 · Streets

[Open the standalone street viewer](docs/Megacity-Streets.html#streets) directly in a browser. It includes the 3D scene and a [2D street plan](docs/Megacity-Streets.html#map) for browsers without WebGL. After editing the viewer, refresh this copy with `node docs/build-megacity-preview.mjs` using a local esbuild CLI.

[Fly the street network](docs/megacity-terrain.html#streets) · [Follow the trade road](docs/megacity-terrain.html#trade) · [Inspect the quays](docs/megacity-terrain.html#quays) · [See the market](docs/megacity-terrain.html#market) · [West Steps](docs/megacity-terrain.html#west) · [North Station](docs/megacity-terrain.html#station)

The 30 × 30 km footprint is approved. This pass covers three neighborhoods and the routes between them. The wider basin stays open for later growth. The [street generator](js/cities/megacity-streets.js) uses the same local meters as the terrain. The City tab uses these same streets.

| Place | Street layout | What to check |
| --- | --- | --- |
| Garden valley | Four low bridges connect the quays. The trade road passes overhead. Long roads descend along the shoulders while stairs take shorter routes. | Follow the high crossing, then turn to look down at the lower streets. |
| Market rim | Two bands of small amber plots wrap around the edge of the future corporate deck. Older lanes cut diagonally down to the river. | Check the transition from narrow market plots to the open valley. |
| West Steps | Lanes follow terrain contours at 22 m vertical intervals. A winding street and stair alleys connect them. | Compare the hillside routes with the station approach. |
| North Station | A fan of streets opens to the south, leaving a station approach under the ridge. | Check room for the platforms before adding buildings. |

**How to review** · Select **02 Streets**. Toggle roads, footpaths, plots, scale models, place names and contours independently. **Follow road** uses measured 3D distance along the 18.48 km trade road. Scrub from West Steps to North Station. The [northern rift bridge](docs/megacity-terrain.html#crossing) leads east from the station. The southern rift crossing remains reserved for freight.

**Scope** · The 5,030 outlines mark candidate lots fitted to street frontages. The colored crossing surfaces and stair markings show proposed geometry. Final intersections, stair treads, structural supports, accessibility, traffic, buildings and transit still need detailed work. Temporary reference models can overlap the street study. They are hidden by default in this phase.

**Layout check** · The central 10 × 6 km sample now has 29.2% of mapped vehicle street length within 10° of one pair of perpendicular directions. The same diagnostic gave 100% for v1 and 31.2% for the Chongqing sample described below. This checks direction variety only. The roads are original designs, and the sample covers a partial network.

## Phase 1 · Terrain approved

[Fly the 30 × 30 km basin](docs/megacity-terrain.html#wide) · [Garden valley](docs/megacity-terrain.html#valley) · [The Fracture](docs/megacity-terrain.html#rift) · [Below the rim](docs/megacity-terrain.html#depth)

**Review gate** · Fly through each phase, collect feedback and revise the layout before expanding it. This preview loads the new [terrain generator](js/cities/megacity-terrain.js) in isolation. Serve the repository root over HTTP to open both studies.

- **Landscape D** combines a hilly central basin with mountain ranges at the edges. The two main rivers meet east of the future garden. A narrow channel links them through the central valley.
- **Controls** · Drag to orbit, scroll to zoom, use WASD to fly, Q/E to descend or climb and Shift to boost. On touchscreens, pinch to zoom and drag with two fingers to move. Reset restores the selected viewpoint.
- **Layers** · Contours mark 40 m intervals with heavier 200 m lines. Slope highlights steeper sites in amber. Routes shows the future disk rim, passenger corridor, freight corridor and two rift crossings. These lines reserve space only. Switch to **02 Streets** for the road study. Buildings, trains and the Blackwall remain future work.
- **Reference models** · Start at [Street](docs/megacity-terrain.html#scale) for a 12 m bus, two 1.8 m passengers, 8 m houses and a 40 m apartment building. Compare the same 200 m office at the valley, the confluence and both sides of the Fracture. [Towers](docs/megacity-terrain.html#skyline) uses the three corporate silhouettes from the disk study. Each height includes its crown and starts at the future deck. Toggle **Models** to see bare terrain from the same camera position. These are temporary comparisons, separate from the street layout and development density.
- **Scale check** · The terrain is fictional and deterministic. River paths and the rift follow the concept map. The central valley shares its height function with the district study. Compare its central 5 × 3 km relief with the earlier Chongqing sample below. The preview uses no imported elevation mesh.
- **Review questions** · Do the mountains leave enough room for the western neighborhoods? Does the river channel feel deep enough beneath the future garden? Can you tell the eastern rift apart from the river from both banks?

**First district** · A 3 km corporate disk spans a river valley. Houses climb both banks beneath it. The towers face a separate garden suspended over the water. Five irregular openings reveal downtown, including an apartment block whose owners refused to sell.

**District study** · [Open the interactive study](docs/megacity-disk.html#section) through the local Cyberspace server. Try **Valley** to look around from the river, **Garden** to see the three bridges, and **Old flats** to find the rooftop. Move the lift slider to see which structures belong to the ground. The lift is a viewing tool.

[Six real-world photo references and feedback board](docs/megacity-references.html) · [Street comparison](docs/megacity-streets.png) · [Disk plan](docs/megacity-park.svg) · [District section](docs/megacity-section.svg)

![Proposed 30 km map of the river confluence, the old market and station centers](docs/megacity-layout.svg)

This is an original schematic. The rivers, contours and rail paths show a proposal for discussion. The comparison below uses measured road geometry. Only the Chongqing sample has been measured so far.

## Decisions

| Chosen reference | What to bring into Megacity |
| --- | --- |
| A · Chongqing | Two winding data rivers meet below a steep ridge. Old trade routes climb from the river. Bridges land at different elevations. |
| C · Tokyo | Several concentrations of towers grow around stations. Lower houses, workshops, schools and open courts fill the space between them. |
| D · Hongyadong | Stacked shops wrap around a hillside, with housing above and service entrances below. |
| E · Central, Hong Kong | An uphill pedestrian shortcut threads through buildings, crosses streets and rejoins the slope. |
| F · Liziba | A monorail curves into an occupied apartment block. Leave a real void for the station, tracks, platform and approach. |

Combine all five references into one fictional city. The three tower terraces look into the central park. The old market starts at the outer edge of the corporate district. Streets built before the disk continue underneath it. The broad harbor in B is outside the current design. Borrow the changes in scale between districts from [Night City’s map](https://cyberpunkmap.com/map) and the proximity of shops, housing and transit in Japantown. Draw original streets, buildings and signage.

Keep the 30 × 30 km boundary, sparse orbital traces, black sky, restrained line colors, fast flight, adaptive quality and train tracking. Keep the three tower designs. Move their foundations and change their approach. Preserve Legacy and Soviet as separate worlds.

## Eastern rift · Route C

The Fracture moves inland from the northern boundary to the east side of North Station. It runs southeast, roughly parallel to the eastern river bends, and ends north of the foundry. Keep it separate from both rivers. From the neighborhood west of the split, the river and the rift should be visible as two distinct cuts.

- **Northern crossing** · Carry the eastbound avenue across the rift on a narrow bridge. The passenger line bends along the city side. Reserve space beside the bridge for a future branch.
- **Southern crossing** · Let the freight line cross the lower end of the rift on its way out of the industrial valley. From the train, the river crossing should come first, followed by a short stretch of land and the drop into black.
- **Local streets** · Turn smaller lanes along the cliff or end them at overlooks. Only the two designated crossings carry traffic over the void in the first layout.

### Life inside the Fracture

The terrain pass leaves the walls bare. In the architecture pass, build inhabited upper ledges with rooms cut into the wall, suspended maintenance platforms and utility cables. Farther down, the platforms empty out. Broken bridges lead toward buried streets from an older city. Let the last cables disappear into darkness. Leave the deepest layer unexplained.

## Corporate disk · The first district

![Three towers around the central park, clusters of offices, five openings and a separate perimeter market](docs/megacity-park.svg)

**The market wraps the rim.** Its old streets continue under the disk and turn into stepped lanes along the river. A visitor can pass beneath the entire garden without ever entering it. Reaching the lawn means climbing into the corporate district first.

These dimensions are proposed for the study. Widening the disk from 2.2 to 3 km moves the market 400 m outward on every side while keeping the towers close to the garden.

| Radius from the garden center | Use |
| --- | --- |
| 0–340 m | Raised lawn at +200 m with winding paths, scattered wireframe trees and open sky. The river passes underneath. |
| 340–400 m | A 60 m gap separates the garden from the deck. Only three narrow stair bridges cross it. |
| 400–1,500 m | Corporate streets at +230 m, office clusters, courtyards and five irregular openings into downtown. |
| 520 m | The three main towers face inward, 120° apart. Keep each terrace clear of the central opening. |
| 1,500–1,720 m | Main market at the disk edge. One row of shops uphill grows into two or three rows downhill. Preserve three broad entrances. |

**Valley homes** · Set each house on a level foundation cut into the hillside. Balconies face the channel. A pair of small footbridges connects the riverside paths. The garden sits 30 m below the corporate streets and about 31 m above the highest terrain in this study. Leave the old town visible between its supports.

**The painted sky** · Beneath the corporate garden, residents have painted their own sky onto the ceiling above their homes. Keep it visible only from the valley.

### How the openings work

1. Lay out the lower streets first. Preserve old intersections, stepped lanes and rooflines where the upper district was never built over them. The five outlines in the study are provisional.
2. Leave the edges irregular. Use a mix of long slots over lanes and wider openings over courtyards. Let older houses and workshops of two to four stories occupy the lip. Put the tallest office clusters back from the edge and keep other blocks clear.
3. Use the southern opening for the old stairs. Keep a low row of workshops beside the landing and preserve the sightline down to the older street. The stair should lead somewhere visible from the upper level.
4. Preserve **the holdout** in the eastern opening. The owners refused to sell, so the builders wrapped the disk around their apartment block. Its entrance stays on the hillside. The roof stands 58 m above the corporate street, with an aerial still on top.
5. Keep the main shopping lanes on the perimeter. The stalls can spread downhill toward the river. Keep the monorail in the upper market behind the towers. In the finished terrain, approach the deck from the ridge and step down through the district toward the water.

**Sightline checks** · From all three terraces, see the park. From the lift view, trace the three main approaches. At normal deck height, look through each gap and identify a lower lane or building. Walk back from the edge and see small worn roofs before the taller offices. Keep new foundations, bridges, supports and track out of the openings. When the deck lifts, the old apartment stays on the hillside.

## Why v1 feels repetitive

![Two 10 by 6 km street maps, showing the repeated Megacity grid beside Chongqing’s winding river and road network](docs/megacity-streets.png)

The [layout generator](js/cities/megacity-layout.js) repeats a 320 m street spacing around three equally spaced centers. Decorative hills sit outside the developed area. Houses vary in height but share the same four positions per block. The [transit generator](js/cities/megacity-transit.js) gives every route a rounded rectangle and one elevation. Removing the buildings makes the repetition especially obvious.

**Measured comparison** · Across matching 10 × 6 km windows, 100% of the sampled v1 road length and 31.2% of the sampled Chongqing road length align with a single grid. I tested pairs of perpendicular directions in one-degree increments and counted the length within 10° of either direction. This is a diagnostic for this particular crop. Preserve useful straight streets. Individual neighborhoods can have very different values.

The right-hand map uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik](https://download.geofabrik.de/asia/china/chongqing/), snapshot 9 December 2026, centered at 29.558° N, 106.566° E. It includes motorway through tertiary roads and their links, residential, living street and unclassified roads. Rail is shown separately. The left-hand map uses v1 ground streets and the expressway, centered at the plaza. The circles and stacked walkways are excluded.

**Design test** · Hide every building. The rivers, rail junctions, old market, industrial valley and corporate approach should still be distinguishable. Keep some orderly streets where a single project would have built them, such as a freight yard or the approaches to a tower.

## First flight · From the river to the park

![Section showing the outer market, offices on top, low buildings at the openings and downtown below](docs/megacity-section.svg)

The central 5 × 3 km sample of [Mapzen elevation data](https://registry.opendata.aws/terrain-tiles/) spans about 117 m between its 10th and 90th percentiles. The prototype uses a fictional valley with roughly 150 m of relief. The following flight is a design proposal with heights measured from the river. It includes future transit and street details.

Sample details · [Terrarium tile 12/3260/1695](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3260/1695.png), same center as the street comparison, 13,650 pixel centers. P10 ≈ 157 m and P90 ≈ 274 m. Terrain data via Mapzen, [source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

| Level | What the visitor sees | Why it connects |
| --- | --- | --- |
| 0 m | The channel passes under the disk. | Fly beneath a footbridge and look up at the beams supporting the garden. |
| +24 m | Balconies face each other across the water. | Follow the stepped houses uphill. |
| +150 m | Market streets meet the hillside. The future monorail enters a building behind the market. | Turn back under the disk toward the old stairs. |
| +230 m | Workshops and low roofs frame the opening onto the corporate street. | Look east for the old apartment roof, then cross to the towers. |
| +200 m | Three bridges descend to the garden. | Look down through the gap to find the river again. |

**The detail worth protecting** · One diagonal lane starts at the market and ducks beneath the deck. Follow it past the foot of the stairs, then look up. The old row of small workshops still follows the angle of the lane, even where the newer avenue above turns away.

## How the city spreads

1. **Terrain and water.** Trace the main river around a long ridge. Feed it with a narrower tributary. Reserve low banks for yards and workshops. Trace the Fracture along the eastern corridor shown in route C.
2. **Old settlements.** Start with a landing, a ridge crossing and a settlement at a bend upstream. Connect them with routes that favor gentle grades. Let short stair alleys take steeper paths. Keep old lanes when newer roads arrive.
3. **Housing and commerce.** Cut blocks from actual street edges. Divide lots by frontage and depth. Fit narrow shops along busy lanes, shared courtyards behind them and larger stepped apartment slabs along contours. Rotate buildings with their frontages. Leave unusable corners as stairs, small plazas or exposed rock.
4. **New centers.** Increase density with walking access to stations, crossings and employment. Fade toward ordinary housing as travel time rises. Let density climb again near a secondary station. Stop growth at cliffs, riverbanks and freight reservations.
5. **Corporate construction.** Reserve the old lanes, then fit the raised disk, three tower foundations, office clusters and lower edges around its openings. Concentrate upper streets at the market, the station and one more neighborhood across a crossing. Keep **40–50% of developed neighborhood area** in connected multilevel districts. Measure the union of their ground footprints once. Exclude water, empty expansion land and the industrial belt. A tall building alone does not qualify.
6. **Industrial edge.** Put factories on relatively flat land beside the rail approaches. Let a freight spur enter a loading shed and rejoin the main line. Leave room for open ground, fragments of an earlier city and a gradual loss of geometry before the Blackwall.

## How the trains should move

| Network | Route character | First proof |
| --- | --- | --- |
| Monorail | Follow a river bend, climb around a hillside, pass through apartments, then emerge above a lower neighborhood. | Track one train through a bend and a change of grade inside the city. |
| Freight | Link two industrial valleys with long straights, broad curves, a cutting, a bridge and a yard turnout. | A long train can occupy the bridge and the bend at the same time. |
| Expressway | Rise from ordinary avenues, braid through a station interchange, then merge into a building concourse. | One ramp connects two working street levels without a sudden jump. |

Use one 3D centerline for the guideway, vehicle positions and camera targets. Sample by accumulated 3D distance. Place each carriage from its front and rear bogies so it pitches on slopes and follows bends without gaps. Keep station platforms level. Check clearance along the complete swept width, including portals, bends, supports and adjacent decks. Connect crossing routes only where they share a junction at the same elevation.

## Real data and reproducibility

- **Chongqing** · Extract water, selected streets, rail, bridges, tunnels and stairs from [Geofabrik’s Chongqing OpenStreetMap extract](https://download.geofabrik.de/asia/china/chongqing/). Compare river geometry and road direction across the same ground area as v1. Read [Chongqing’s account of the hillside streets and Liziba station](https://english.scio.gov.cn/m/chinavoices/2019-04/16/content_74685730.htm) for the vertical relationships.
- **Terrain** · Use [Mapzen terrain tiles on AWS](https://registry.opendata.aws/terrain-tiles/) to measure broad relief. Smooth the height field before routing. Model individual retaining walls, ramps and street entrances separately. Keep [source attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) with any derived terrain.
- **Tokyo and Hong Kong** · Sample station catchments, small street frontages and paths at several elevations. Check coverage before using building footprints. Where source data lacks floor connections, author those links explicitly and mark them as designed.
- **Build process** · Convert source coordinates into local meters, clip each sample, retain its date and source and compute block area, street bearings, route curvature and density by distance to stations. Generate a new seeded layout from these measurements. Keep large source downloads outside the app. Ship compact local data and attribution with the preview. Review [OpenStreetMap’s ODbL terms](https://www.openstreetmap.org/copyright) before distributing derived databases.

## Build order

| Stage | Deliverable | Ready when |
| --- | --- | --- |
| 1 · Geography · Approved | Inspect the terrain, river forks, settlement sites and crossing locations in the flyable preview | The three centers have distinct shapes and reasons to occupy their sites. |
| 2 · Streets · Approved | Lay out old hillside lanes, river crossings, contour roads and frontage parcels around the three centers | The routes follow natural grades and leave room for stairs and future stations. |
| 3 · Pilot · Approved | Fit the 3 km disk into a 3.6 × 3.6 km valley pilot and build the old market along its rim | A continuous route reaches every level in the section. All three terraces overlook the lawn. Check the openings into downtown and all three entrances from the market. |
| 4 · Movement · Approved | One operating monorail corridor through the pilot, then the freight and expressway connections | Train tracking works through internal bends, grades, portals and junctions. |
| 5 · Growth · Approved | Extend the successful street and parcel rules to the remaining districts | No mirrored district copies. Housing thins toward the edge and clusters around stations. The stacked area check passes. |
| 6 · Detail · Approved | Shop bays, roof services, industrial transfers and neighborhood silhouettes | Review the street and rooftop comparisons, then watch a transfer at wagon 27. |
| 7 · Startup · Approved | Prioritize nearby streets, prepare the route ahead and cache neighborhood layouts | Check direct street links, repeat visits, blocked storage and world changes during loading. |
| 8 · Traffic · Approved | Connect two workshop docks on the feeder street graph | Follow a delivery through working junctions on a verified route. |
| 9 · Cargo · In review | Track C27 through extraction, rail, the transfer lift, Carrier 08 and construction | Seek both ways across the handoffs and confirm the seal stays with the same case. |
| 9B · Ambient activity · In review | Animate lights, water, boats and drones across the city | Follow both patrols, check river traffic from above and compare fixed Night with Cycle. |

**Pilot coordinates** · The pilot spans 108 × 108 drawing units at 30 units per kilometer. The river crosses the world origin beneath the garden. East is +X and south is +Z. Keep the three approaches, old diagonal street and five openings clear when placing the first station portal.

**Pilot and transit review** · Show a map with buildings hidden, a low flight up the market route, and a train-follow clip. Change the layout here before repeating it across 900 km².

## Implementation checks

- [x] Run `node tests/megacity-activity.mjs` to check channel direction, vessel clearance, patrol paths, visibility tiers, repeatability and roof signals.

- [x] Run `node tests/megacity-cargo.mjs` for C27 identity, camera and load continuity, hidden duplicates, backward seeks and restoration of normal freight.

- [x] Run `node tests/megacity-delivery.mjs` for cached topology, signal holds, gradients, street and building clearance, handoffs and playback continuity.
- [x] Run `node tests/megacity-graphics.mjs` for day and night, the two shift schedules, fixed industrial lighting, and graphics profiles.

- [x] Run `node tests/megacity-stream.mjs` to compare fresh and cached layouts, verify street priorities and check that progressive and immediate geometry agree.

- [x] Run `node tests/megacity-details.mjs` for close-up cameras, the detail switch and ten crane handoffs.

- [x] Run `node tests/megacity-growth.mjs` for deterministic expansion, plot separation, angle distribution, layered frontage, bridge endpoints and gaps along the main corridors.

- [x] Run `node tests/megacity-expressway.mjs` for both merges, crossover height, rail clearance, building setbacks, the rendered road surface, camera tracking and scene disposal.

- [x] Run `node tests/megacity-freight.mjs` for the freight route, station grades, wagon alignment, clearance through each shed, tunnel mask, crossing order and cargo changes.

- [x] Run `node tests/megacity-monorail.mjs` to check the [rail centerline and clock](js/cities/megacity-monorail.js), level stops, bogie positions, station portals, terrain clearance, dry support sites, reproducibility, orientation and distances between neighborhoods.
- [ ] Integrate the branch streets with the routable graph and validate all road junctions before routing traffic beyond the expressway. Recheck the swept clearance of trains and bridge stays on any route change.

- [x] Run `node tests/megacity-pilot.mjs` to check plot foundations, frontage orientation, street clearance, the three lift connections, the five deck openings, terrace sightlines and the holdout during deck lift.

- [x] Test street connectivity, vehicle grades, water and rift crossings, plot clearances, bearing distribution and deterministic regeneration with `node tests/megacity-streets.mjs`.

- [x] Test pilot elevations, river continuity, dry rift edges, industrial clearings and world bounds with `node tests/megacity-terrain.mjs`.

- [x] Use the [v2 profile](js/cities/megacity.js), terrain and frontage parcels in [the main renderer](js/megacity-scene.js). Keep the old layout and fixed circuits for regression tests.
- [x] Share 3D paths, station approaches, timetables and road positions between the standalone and main views.
- [x] Update [camera presets](js/cities/megacity.js) and [camera controls](js/camera-controls.js) to follow elevation and road bends.
- [ ] Update [Megacity tests](tests/megacity.mjs) to use irregular footprints, stacked street connectivity, gradient continuity, train clearance, repeatable seeds and accessible paths from the market to the park and terraces. Check that low buildings surround each opening, with clear views down to the older streets.
- [x] Run `node js/cities/validate.js all`, `node tests/megacity.mjs` and `node tests/city-map.mjs`. Check free flight, route tracking, dot view and world switching in a browser.

**Later** · Full production and freight timetables, selected interiors, the GitHub district, the companion, construction events and audio. The industrial simulation stays visual and timetable-based. Portfolio work follows the separate Cyberspace build.
