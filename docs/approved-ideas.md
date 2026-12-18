# Megacity and portfolio · Approved ideas

**Decision record · 17 December 2026**

Collected from the “Review website improvements” conversation, the original 79-item feature picker, the planning questions, and 47 follow-up annotations. The latest explicit decision takes precedence. Use [plan.md](../plan.md) for build progress and technical checks.

**79 original ideas** · 49 marked approved on the board · 8 settled in full or in part by follow-up decisions · 16 saved for later · 1 still open · 5 declined.

**53 phase notes** · [P01–P53](#suggestions-after-each-phase) cover the first build through the Phase 12 preview. Some expand the original ideas, others record suggestions that still need a decision.

The **57 entries with a go-ahead** include conditional work and one decision left to the developer. Of the nine ideas originally marked for discussion, the owner gave further direction on skyline lighting (13), street lighting and trails (14), digital depth (15), day and night (17), rendering styles (18), district crossings (22), landmarks (42), and specific city stories (55). The choice of Aegis presentation (49) remains open.

**Start here** · [Phase suggestions](#suggestions-after-each-phase) · [Current shipment and next ideas](#phase-9) · [District schedules](#district-schedules) · [World and architecture](#world-and-architecture) · [Transport and industry](#transport-and-industry) · [Graphics](#graphics-and-performance) · [Portfolio](#portfolio-and-projects) · [Engineering](#engineering-and-tools) · [Later](#saved-for-later) · [Open and declined](#open-and-declined)

**Priority order**

Build and review Megacity in Cyberspace first. Continue portfolio integration in the portfolio project. Keep audio for last. Keep résumé and freelance access easy to find when that work starts.

## How to read this

- **Approved** means the owner agreed to the idea, selected an option, or endorsed a build containing it. Delivery and testing are separate questions.
- **Limited** records the part that got a yes. **Conditional** records a prerequisite. **Delegated** leaves the decision to the developer.
- **Later**, **open**, and **declined** stay separate from the approved work. The original picker numbers appear once each in the tables below. Additional decisions use descriptive headings.
- The design examples and dimensions below preserve the reviewed direction. Exact counts, timings, implementation methods, and working names can change unless the owner specifically fixed them.

## District schedules

**Approved after Phase 7C.** Make night a little darker. Keep the sky black. Let different parts of the city tell different stories at the same hour.

| Place | Daily behavior |
| --- | --- |
| Three corporate towers | Offices fill during working hours. Floors gradually go dark after work, with a few late occupants. |
| Second Street | The elevated shopping lanes are busiest after dark. Show more people around food stalls, drinks machines, and the tea counter. |
| Industrial outskirts | Keep the plants, cargo handling, and freight activity running across shifts. |
| The Fracture | Keep its lighting and activity independent of the city day. Its buried streets and falling data can follow their own rhythm. |

## Suggestions after each phase

These entries come from the phase handoffs, progress updates, and the replies that followed. Their **P** numbers are separate from the [original feature board](megacity-ideas.md). Some expand an earlier feature. A phase entry can explain how to experience or test an idea that also appears in the subject sections.

**Approved** means the owner selected the idea or directed the work. **Reviewed** means the detail appeared in a phase the owner accepted or moved on from. **In review** records a detail shown or described during development. **Proposed** preserves a suggestion without assuming a separate yes. **Conditional** records a limit the owner placed on it.

[First build and prototypes](#first-build-and-district-prototypes) · [Terrain through downtown](#phases-1-to-3) · [Transport](#phase-4) · [Growth and shop details](#phases-5-and-6) · [Graphics and loading](#phase-7) · [District schedules and traffic](#phase-8) · [Cargo and future phases](#phase-9)

### First build and district prototypes

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P01 | **Keep four goals from the v1 handoff.** Give districts distinct buildings, connect rooftop streets and internal stations, time production to freight arrivals, and route vehicles through real junctions beyond the three fixed circuits. | Approved direction. The owner kept the systems and requested a new street layout. |
| P02 | **Give the train camera an easy exit.** Orbit or zoom while tracking a real train. Pan to break away. Add direct links and quick jumps so a 30 km map stays easy to inspect. | Reviewed |
| P03 | **Judge the city against a real sample.** Compare equal areas of Chongqing and Megacity, looking at street bearings, relief, and bends. Use this check alongside the flythrough to catch a return to the square grid. | Approved direction |
| P04 | **See the same train twice.** Let it disappear into apartments and reappear below a rooftop market. A hillside shortcut would let someone see both ends of that train from different street levels. | Proposed staging. The rail, market, and shortcut references were selected together. |
| P05 | **The diagonal street survives.** An ancient street forces a corporate tower foundation to split into two enormous supports. Leave the gap wide enough to fly through. | Proposed. Separate from the approved holdout apartment. |
| P06 | **Let a flight explain the city’s history.** Start above the channel, pass under a footbridge, climb past balconies and market shops, find the old stairs through a deck opening, then descend from the corporate street into the garden. A tunnel exit could reveal the entire district hanging over the valley. | Proposed camera sequence |
| P07 | **Show what the corporations couldn’t buy.** Lift the deck while the holdout stays anchored to the hillside. Look for its aerial and the roof sticking 58 m above the corporate street. At normal height, show the old lanes through the five gaps. | Approved story, reviewed cutaway |
| P08 | **Hide a second sky.** Contrast the quiet private park with the crowded valley. Let visitors discover the moon and constellations painted on its underside only by flying below the garden. | Approved |

### Phases 1 to 3

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P09 | **Phase 1 · Read the landscape first.** Hide buildings, inspect contours and slopes, preview future transport corridors, and descend into the Fracture. Use the same valley channel and measurements in the district model and city map. | Reviewed |
| P10 | **Compare familiar objects at both banks.** Toggle a person, bus, house, apartment block, office tower, and the three corporate towers. Repeat the same 200 m tower on opposite sides of rivers and the rift to judge scale. | Approved scale review |
| P11 | **Phase 2 · Give each center its own street logic.** Use low riverside lanes in Garden Valley, winding contours at West Steps, and a fan of streets around North Station. Follow the continuous trade road with a distance slider. Inspect streets, paths, parcels, and reference models separately. | Reviewed |
| P12 | **Keep vehicles off stairs.** Carry the high road over the waterfront. Add longer vehicle descents on both banks, four low quay bridges, and short pedestrian stair alleys. Join roads only where they meet at the same elevation. | Reviewed |
| P13 | **Keep a preview that survives a stopped server.** Open the study from disk, retain the earlier phase views, and offer a 2D street plan when 3D fails. This applies to the city study. The separate portfolio fallback remains declined. | Reviewed after the broken preview |
| P14 | **Phase 3 · Preserve the walk downhill.** Set ramps back to the curb, connect the shopfront sidewalk, and lead the southern entrance along the west bank with a walk back to the garden. Keep piers, lift shafts, and terrace views clear. | Reviewed |
| P15 | **Make some parts of the old market more crowded.** Layer overlapping balconies, very narrow alleys, and shops occupying several floors. Leave occasional sightlines down into the valley. | Proposed at the Phase 3 handoff. The owner explicitly asked for natural infill between districts. |

### Phase 4

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P16 | **4A · Let the train shape the neighborhood.** Link West Steps, the market, and North Station by a five-stop curved line. Branch streets along the slopes and both riverbanks. Preserve the open cable-stayed river span. | Reviewed |
| P17 | **Make the ride inspectable.** Articulate six cars around bends and grades, brake and dwell at level platforms, and reverse at the ends. Offer a cab view, a follow camera that clears pylons, labeled station jumps, speed changes, pause, and scrubbing. | Reviewed |
| P18 | **Lay freight before filling out housing.** Reserve industrial sites, sidings, tunnels, and approach corridors first. Let the remaining neighborhoods grow around that infrastructure. | Approved next stage |
| P19 | **4B · A train longer than the bridge.** Put a tunnel at either end of the southern Fracture crossing. From inside the rift, see the 896 m train spanning the 615 m gap with both locomotives hidden in opposite mountains. | Reviewed |
| P20 | **Give each yard a job.** Load raw geometry at Extraction, collect fabricated frames at Assembly, unload at Foundry, and return empty. Show moving pumps, cranes, service buildings, stationary wagons, and the loading shed from the cab and trackside. | Reviewed |
| P21 | **4C · Turn the highway into a building in stages.** Climb from the old trade road, split around Low Quay station, cross twice above the through lanes, and let exposed structural ribs become a shopping concourse with apartments and footbridges overhead. Exit onto the Garden rim overlooking the market. | Approved concept, reviewed route |
| P22 | **Compare the two drives.** Pause on the expressway and switch between the upper ramp and through lanes at the same distance. Include a shortcut into the occupied concourse. Use the same city builders in the City tab and the standalone study. | Reviewed |

### Phases 5 and 6

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P23 | **5 · Fill the specific gaps.** Grow outward along Southern Freight, the eastern river bend, and the dry approaches to the Fracture. Make terraces near the ferry landing and lower workshops beside the yards. Measure gaps along dry routes and inspect them from street level. | Approved |
| P24 | **Reconnect the ferry landings.** Land the suspension bridge on actual streets on both banks. Add depth below elevated walkways and make their shop entrances readable from the street below. | Reviewed |
| P25 | **Compare without losing the angle.** Toggle New blocks or Details without moving the camera. Keep matched before-and-after shots for later reviews. Show the upper lane, a connected shop entrance, the original street 21 m below, and the aerial view. | Approved review format |
| P26 | **Second Street after Phase 5.** Add hanging shop signs, vending machines, exposed utility pipes that follow the slope, and tiny food stalls on the roofs. | Explicitly requested for Phase 6 |
| P27 | **6 · Give shops recognizable details.** Make signs readable from both approaches. Lead visitors with lantern strings. At the tea counter, add a menu, cups, a steaming-cup curtain motif, and a stocked drinks machine. Give the tea, bowl, and rice stalls different displays and seating. Frame the tea shop separately in portrait view. | Reviewed |
| P28 | **Identify neighborhoods from above.** Use hillside water tanks, rooftop antenna arrays, workshop stacks, and industrial chimneys. Retain the hand-built details when optimizing. | Reviewed |
| P29 | **Watch one container change hands.** At Wagon 27, follow the crane from the rollers to the wagon that leaves with the load. Synchronize five cranes at each terminal. Keep the transfer consistent through pause, replay, and backward seeks. | Reviewed |

### Phase 7

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P30 | **6 → 7A · Fly from the whole 30 km skyline to one tea shop.** Keep the descent continuous so details do not suddenly pop into view. Test both a fast approach and a direct link to the counter. | Proposed visual benchmark for the approved loading work |
| P31 | **Try distance bands only if profiling supports them.** The sketch kept individual drinks below 100 m, signs and lanterns at 100–300 m, canopies and pipes at 300–800 m, architecture at 800 m–2 km, simplified buildings and moving lines at 2–6 km, then landmark silhouettes beyond 6 km. | Conditional. Keep props unless profiling or a struggling device warrants a change. The distances were examples. |
| P32 | **7A · Make background work visible.** Show street-loading progress in the World Inspector. Indicate fresh or cached generation, prioritize the next stretch of flight, stop old work on world changes, and support browsers with storage disabled. | Approved loading strategy, reviewed implementation details |
| P33 | **Spend less time building the same geometry.** Write coordinates directly to rendering buffers, simplify building transforms, skip hidden parcel geometry, and adapt each batch to frame timing. Verify cached and fresh streets match. | Reported in the Phase 7 review |
| P34 | **7B · Keep one world across presets.** Show the active Auto level and resolution, remember manual quality, and keep the LiDAR warning and reset separate. Spend extra capacity on the [seven approved visual effects](#graphics-and-performance). | Approved direction |
| P35 | **Let the viewer compare individual effects.** Follow a maintenance drone along the Ferry Reach suspension cables. Visit Rift Echoes for a brief reconstruction of a lost street among falling particles. Check window depth and local light halos at Lantern Walk. | Approved effects, examples shown in review |
| P36 | **Test the upper and lower limits.** Compare draw distance, traffic and particle density, anti-aliasing, reflections, and ambient occlusion on real hardware. The owner’s machine was suggested as one reference device. | Proposed tests. No specific frame-rate guarantee or full effects matrix was approved. |
| P37 | **7C · Give each district a different evening.** Follow emptying office floors, a busier night market, continuous industry, and a time-independent Fracture. Preserve a few late shifts and make pavement and walls slightly darker. | Explicitly approved. See [district schedules](#district-schedules). |

**Performance targets proposed during the graphics review.** Test 24–30 fps on low-end phones, 30–60 on mid-range phones, 45–60 on integrated graphics, 60–90 on gaming laptops, and 90–144 on high-end desktops. Cinematic prioritizes recording quality. These are test targets, subject to measurement.

### Phase 8

| Ref | Suggestion made during the review | Decision |
| --- | --- | --- |
| P38 | **Start with one workshop delivery.** Follow a truck through actual intersections. The longer proposal merges onto the expressway and reaches a destination before the network expands citywide. | Approved direction. The expressway merge is a later extension. |
| P39 | **Use a two-ended carrier on narrow service roads.** Pick up one crate, slow before turns, stop on red, unload at the far dock, and return empty without a U-turn. Put goods lifts at the docks so cargo physically arrives and leaves. | Approved. The local route covers 672 m each way, five junctions, and two signals. |
| P40 | **Let a visitor study the handoff.** Follow Carrier 08, pause, change speed, or scrub between loading, the first red light, unloading, and the empty return. Compare occupied office floors and the market at the same hour. | Approved |
| P41 | **Follow the same crate from a freight wagon to a feeder vehicle.** Keep the cargo visible through the transfer. Later, let it reach a building or rooftop construction site. | Approved direction. [C27 is in review](../plan.md). |
| P42 | **Expand beyond the first timetable.** Connect more feeder streets, let crossing traffic negotiate junctions, and let people walk between the places where they currently gather. | Proposed follow-up within the approved living-city direction |

### Phase 9

**Chosen on 17 December** · Follow the same identifiable container through the production chain. [Review C27](Megacity-Streets.html#cargo) before extending the route or moving into the Fracture.

| Ref | Suggestion | Decision |
| --- | --- | --- |
| P43 | **Follow a component from raw geometry to construction.** Watch it rise through an extraction pipe, pass through processing, load onto a freight train, transfer to Carrier 08, and reach a construction site. Let its arrival help explain where the hourly rebuilding project gets its parts. | Approved direction. C27 reaches a ninth-floor berth. The hourly rebuild shares the receiving plot and runs on its own clock. |
| P44 | **Give each container a small illuminated identification pattern.** Carry the same mark across factory, wagon, gantry, carrier, and construction site so visitors can recognize their container throughout the journey. | Approved for the tracked case. Twin stripes and a luminous 27 identify it. |
| P45 | **Leave a trace in the building.** Open the case at level nine and let a crane install one brace. Its twin mint stripes stay visible on the finished facade after the empty case goes back down. | Suggested after the C27 preview. Awaiting feedback. |
| P46 | **Link the delivery route to the Fracture.** Give an abandoned maintenance span below the inhabited ledges the same stamped 27. Leave visitors to wonder how a modern factory supplied a bridge older than the city above. | Story suggestion only. Awaiting feedback. |

### Phase 9B

| Ref | Suggestion | Decision |
| --- | --- | --- |
| P47 | **Let the city move between trips.** Animate windows and rooftop signals, the currents in both rivers, ferry and cargo boat routes, and tower and roof patrols. | Requested. In review on [the river](Megacity-Streets.html#ferry) and [the tower route](Megacity-Streets.html#patrol). |
| P48 | **Make one landing a working stop.** Let a ferry slow at the old landing, light the gangway, exchange a few passengers and continue under the newer suspension bridge. | Proposed. The boats currently run continuous circuits. |

### Phases 10–12

| Ref | Suggestion | Decision |
| --- | --- | --- |
| P49 | Explore an inhabited, abandoned and finally unknowable Fracture. | In review. [Lift 03](Megacity-Streets.html#shaft) descends 1,082 metres. The [open bore](Megacity-Streets.html#bore) and [perimeter](Megacity-Streets.html#border) share the mystery. |
| P50 | Rebuild one tower hourly, then let a corrupted fragment strike it. | In review. [R24](Megacity-Streets.html#rebuild) uses C27’s receiving site. The clock is independent of the delivery replay and repository activity. |
| P51 | Let people enter selected landmarks and use working lifts. | In review. [N01](Megacity-Streets.html#atrium) connects the garden lobby to the roof. The cabin clock uses local time. |
| P52 | Give road vehicles destinations on opposite sides of the city. | [Coach X01](Megacity-Streets.html#coach) links two depots on the avenue graph. |
| P53 | Give rooftop drones cargo and put walking pedestrians on upper streets. | [Courier D04](Megacity-Streets.html#courier) delivers a parcel. Second Street and the garden approach have moving visitors. |

## World and architecture

### City shape and exploration

- **Build in Cyberspace first.** Replace the old Megacity slot, keep the City tab current, then integrate the result into the portfolio. Keep Legacy and Soviet available as separate worlds. Preserve the original portfolio city as a historical exhibit.
- **30 × 30 km** leaves room for future projects. Treat distance in metres for design and give free flight enough speed to cross the map quickly. Include familiar objects such as people, buses, houses, and towers to judge scale.
- **40–50% of developed neighborhoods should be multilevel.** Spread them across several connected clusters. Mix ordinary streets, towers, plazas, open ground, low housing, and industry across the rest. The exact density split remains flexible.
- **Use real geography as reference.** Combine measured street and elevation patterns from several cities into a fictional map. Draw on Chongqing’s slopes and rail, Hong Kong’s hillside shortcuts and markets, and Tokyo’s clusters around stations. Use the vertical shops and streets of cyberpunk districts as atmosphere and scale references.
- **Keep all five selected map ideas.** Two rivers and a ridge, islands of towers, markets climbing the hillside, a shortcut through the blocks, and a train passing through a building. Mix a developed hilly basin with more dramatic mountain ranges toward the edges.
- **Grow along roads, rivers, slopes, and rail.** Three irregular centers should spread into one another. Mix orientations and footprints. Fill gaps with workshops, houses, and local streets. Reserve intentional clearances for rivers, cliffs, roads, public spaces, and sightlines. Avoid the repeated square blocks and straight perimeter rail of v1.
- **Combine natural and built support.** Hills, ravines, terraces, artificial decks, and structural piers all create usable levels. A visitor can enter a building at street level, cross it, and discover another street far below.
- **Integrate infrastructure into architecture.** Connect rooftop streets, skybridges, hillside entrances, lifts, stairs, transit platforms, tunnels, stacked junctions, and elevated shops. Let some megastructures contain entire neighborhoods with homes, plazas, shops, smaller buildings, stations, and entrances on multiple levels.
- **Limit entry to selected landmarks.** Other buildings can look occupied through their windows. Keep fast exploration, scenic routes, and easy returns to the tour.

### The corporate disk and old town

The older city came first. The corporations built above it, and several pieces of the old street network survived. The reviewed [plan view](megacity-park.svg) and [cross-section](megacity-section.svg) show how these decisions fit together.

| Element | Latest direction |
| --- | --- |
| Skyline | Three large corporate towers face inward around an open center. Space them far enough apart to see down from their terraces. The single central Spire was dropped. |
| Corporate streets | Enlarge the disk to roughly 3 km across. Cluster the smaller offices unevenly. The reviewed tower circle has a 520 m radius. |
| Openings | Leave five irregular gaps that reveal downtown, alleys, and courtyards. Keep smaller worn buildings and workshops at their edges, with the taller offices farther back. |
| Garden | Lift the open lawn clear of the valley. Include winding paths and scattered wireframe trees. Three narrow bridges descend from the corporate streets. The study places the garden 30 m below the deck. |
| Market | Push the main market to the outer rim of the disk. Wrap it around the perimeter, deepen it downhill, and leave three broad entrances. Preserve older streets running underneath. |
| Valley | Run a channel beneath the garden. Step houses into the sides, with balconies, riverside lanes, stairs, and footbridges. Keep the lower neighborhood visible between the supports. |
| Holdout | Some owners refused to sell. The deck wraps around their properties. One older apartment block rises through the eastern opening, with its entrance still on the hillside and its rooftop aerial intact. |
| Painted sky | The residents below know the garden by its ceiling. They painted a crescent moon and constellations underneath it. Keep that discovery visible from below. |

### Fracture, outskirts, and orbital space

- **Eastern route C.** Bring the rift inland, southeast along the eastern side of the river system, separate from the rivers. Preserve views of both cuts. Cross the void by bridge and let some local routes terminate at the cliff.
- **Inhabited above, abandoned below, unexplained at depth.** Embed homes and infrastructure in the upper walls. Below them, place suspended maintenance decks, huge cables, unfinished or broken bridges, and older streets buried by later construction. Descend until the last traces disappear into darkness.
- **A glimpse of the lost city.** Let faint particles fall through the gap. Occasionally reconstruct a section of the old city along the wall, then let it vanish. Keep the event independent of the daylight cycle.
- **Beyond the outskirts.** Pass abandoned facilities, corrupted fragments of earlier cities, roads missing segments, and terrain dissolving into disconnected points. Leave isolated shapes in the void before the red Blackwall. Something occasionally moves behind it. Leave its identity unexplained.
- **Water is conditional on performance.** Use flowing data particles for rivers and reservoirs where affordable. Preserve the dark void around them.
- **Keep orbit sparse.** The approved direction allows satellites, a rotating ring, suspended data centers, or an elevator disappearing into the dark. Preserve broad areas of empty sky.

## Transport and industry

### What should actually move

| System | Approved direction and reviewed examples |
| --- | --- |
| Connected network | Build toward vehicles with real destinations that cross districts, negotiate junctions, and enter buildings. Start with a followable workshop delivery. Verify grades, clearances, turns, and handoffs before expanding traffic. |
| Passenger service | Use curving elevated monorail routes with articulated cars, braking, stops, and driver and follow cameras. Include a station inside an occupied apartment block, a river crossing, and connections at multiple heights. |
| Long-distance freight | Run very long conventional trains across the map through mountain tunnels, river bridges, the Fracture, industrial yards, and sidings. Keep loading cranes synchronized with actual wagon positions. |
| Highway into a building | Follow a highway into a structure where the road becomes part of a concourse with shops, homes, and branching access. Emerge at a different elevation without a loading screen. Keep the two Low Quay flyovers and vehicle tracking as reference examples. |
| Local connections | Expand from the old trade road, station approaches, curved hillside streets, ferry landings, the suspension bridge, and shortcuts on foot. Distinguish pedestrian-only routes from vehicle streets. |
| Second Street | Keep shopping lanes connected directly to adjacent buildings above the lower road. Add hanging signs, lanterns, vending machines, exposed pipes, detailed counters, rooftop food stalls and seating. Vary roof tanks, antennas, and chimneys by district. |
| Street life | Add geometric pedestrians, maintenance robots, rooftop delivery drones, flying vehicles on designated routes, rotating cranes, window-cleaning platforms, cargo lifts, and trains visible inside stations. |

### Production and construction

1. **Extract geometry.** Large factories and drilling installations belong on the outskirts. Raise raw geometry and data through pipes from beneath the terrain. At a deep excavation, let the terrain itself end, with no explanation of what lies below.
2. **Make and move components.** Connect extraction, processing, assembly, foundries, sorting yards, cranes, containers, freight rail, and delivery vehicles. Let a visitor trace a component toward a construction site. A truck crossing the Fracture and reaching a rooftop is a long-term example. A workshop departure, real junctions, an expressway merge, and a delivery stop form the proposed progression. The first route can be shorter.
3. **Show the return path.** Damaged structures can break into discarded geometry, feed a scrapyard, and return to the foundries as recycled material.
4. **Keep scope at option B.** Simulate production and connected freight visually and through timetables. Avoid resource shortages, production quotas, or economic gameplay controlling the city.
5. **Rebuild one tower roughly hourly.** Show foundations, a frame, cranes, an operating building, instability, then a corrupted piece of geometry falling from the void. Break the tower into wireframe sections and particles, then rebuild. Keep repository buildings safe from this event.

## Graphics and performance

### Rendering decisions

- Keep the black background and recognizable city style. Use restrained colors tied to the district and rendering style. Preserve recognizable landmarks across modes.
- Show the current preset in the **top right** and let visitors change it. Auto should reveal its effective level. Keep manual choices stable. The reviewed choices are Auto, Economy, Balanced, High, Ultra, and Cinematic.
- Make day and night a change in surface brightness and activity. Brighten terrain and architecture by day. Darken them at night while preserving important signs, paths, and the staggered lighting of windows. The reviewed controls offer Cycle, Day, Night, and Original with a 12-minute cycle. Keep this separate from the visitor’s local clock.
- Let stronger devices show richer detail. Keep costly effects optional. The seven approved visual directions follow.

| Effect | Scope |
| --- | --- |
| LiDAR facades | Separate opt-in with a performance warning. Concentrate scan points at edges, let reconstruction waves pass over them, and allow distant structures to dissolve into points. A quality preset alone must never force this look. |
| Selective neon glow | Shop signs, train windows, logos, traffic trails, extraction equipment, data conduits, and Blackwall interference can glow without brightening the background. |
| Data streams | Animate particles in underground pipes, corporate columns, and suspended cables. Let data fall into the Fracture and rise through extraction machinery. |
| Interior mapping | Suggest depth, corridors, desks, structural pillars, machinery, and occasional silhouettes behind windows. Reserve full interiors for selected landmarks. |
| Urban activity | Give spare rendering capacity to moving equipment, district traffic, inspection drones, maintenance crews, and visible transfers. |
| Digital depth | Suggest atmosphere with suspended fragments, falling scan points, sparse corrupted shapes, network discharges, unresolved points, and reconstruction sweeps. Keep the broader weather system in the later list. |
| Fracture | Add layered infrastructure, falling particles, and brief reconstructions of the buried city. Preserve the unexplained depth. |

### Loading order and limits

1. Show the skyline and main routes early. Fill in streets and detailed neighborhoods progressively, with the nearest batches first.
2. Stream districts in sections. During fast flight, predict what lies ahead. After a camera jump, prioritize the destination.
3. Keep the small props. Use distance-based simplification where profiling shows a meaningful gain or when a device struggles. For example, a train can progress from individual cars to lines to points, then use its timetable while out of view.
4. Adapt quality to sustained performance in both directions. Scale resolution, geometry, and drawing distance before sacrificing the city’s visual identity. Test on physical phones. The owner accepts reduced detail on low-end devices.
5. Reuse generated data on later visits. Invalidate stale layouts and allow generation to continue when storage is unavailable. Consider workers if generation still blocks interaction.
6. Keep a predictable clock for vehicle movement, replay, and timed activity. Revisit full performance tuning as the city grows.

## Portfolio and projects

The following tables retain the original feature IDs. Unless an entry says otherwise, the idea was approved. The city sections above document the later decisions in more detail.

### Interface and exploration

| ID | Feature | Decision |
| --- | --- | --- |
| 01 | Opening screen | Redesign the entrance and graphics. Show the creator’s name, email, and direct choices to explore the city or see projects. Let visitors skip the startup terminal. |
| 02 | Mobile redesign | Rework navigation, reader layout, landscape use, and touch targets. Use clear Open and Close controls in place of long hints. Keep project names visible in landscape and reserve space for controls. |
| 03 | Collapsible sidebar | Use a React Bits–inspired vertical stack of short horizontal ticks. Mark the current stop. Expand to reveal the timeline and jump to districts or projects. |
| 04 | Live minimap | Derive streets from the city data. Draw a seamless white path directly over the scene, without a box, border, or background. Show position, heading, and clickable stops. |
| 05 | Satellite view | Pull smoothly from street level to a city overview, choose a destination, and descend into it. |
| 08 | Free flight | Let visitors explore freely and return to the last tour stop with one button. Keep collisions off by default. |
| 09 | Ride transit | Offer automatic scenic rides, including trains and elevators, using camera tracking or replay. |
| 12 | Local clocks | Show the visitor’s local time on a building or station clock. Keep accelerated city time distinguishable. |
| 20 | Quieter titles | Play the letter-measurement animation once. Allow replay on hover or keyboard focus. |
| 21 | Cinematic camera | Prioritize authored routes, controlled acceleration, banking, smooth arrivals, close foreground passes, tracking shots, and wide reveals of stacked streets. |
| 39 | Adaptive HUD | Reveal controls when relevant and hide them during uninterrupted exploration. Keep Tab navigation and focus visible, offer shortcuts, and let visitors pause automatic motion. |
| 40 | Contact shortcuts | Place email and Copy address within easy reach of the entrance. |
| 45 | Lost-in-the-city 404 | Place a stranded visitor beyond the city boundary and give them an obvious way home. A still scene can be the first version. |

### City identity and interactive features

| ID | Feature | Decision |
| --- | --- | --- |
| 13 | Skyline lighting | **Limited.** Use purposeful windows, selective glow, and data activity against the fixed black sky. The exact states for every building remain open. |
| 14 | Street lights and trails | **Limited.** Keep short fading traffic trails and selective glow. Standalone street lamps versus pulsing junctions remains undecided. |
| 15 | Depth in null space | Use digital particles, distance fading, and geometry dissolving toward black. Keep the void readable. |
| 17 | Day and night | Change city brightness, window occupancy, and district activity. Keep the sky unchanged. See [district schedules](#district-schedules). |
| 18 | Rendering styles | **Limited.** Keep the recognizable default, allow district variation, and offer optional LiDAR with a warning. Other proposed rendering modes remain open. |
| 22 | District crossings | Use distinct architectural journeys, including rail through buildings, roads entering occupied structures, bridges, and descents between levels. Exact transitions for portfolio stops remain open. |
| 23 | Companion | Create a geometric intelligence with personality. It should scout, wait, catch up, investigate nearby objects, acknowledge returns, and guide visitors toward projects. Move closer in tunnels, enter standby during long pauses, and find a safe viewing position at the construction event. Use motion, orientation, sensors, and light to convey reactions. A maintenance drone alone does not fulfill this idea. |
| 24 | Living city | Build moving traffic and local activity around real routes. See [transport and industry](#transport-and-industry). |
| 25 | Hourly construction | Reserve one site for crane assembly, impact by corrupted geometry, destruction, and rebuilding. Keep GitHub progress separate. |
| 26 | Building from code | Transform source letters into architectural outlines, then reveal the finished building and its sign. Reserve this for one signature project. |
| 30 | Shader playground | Provide an isolated live preview with adjustable wireframe intensity, haze, distortion, glow, and color offset. Explain each control. |
| 31 | How the city works | Put inspection tools in Settings or the developer terminal. Pause the view and toggle generation layers, roads, buildings, traffic, routes, camera waypoints, and performance numbers. |
| 32 | Exploded city view | Separate underground infrastructure, terrain, roads, buildings, and traffic vertically. Reuse the effect for a cinematic reveal. |
| 42 | Distinct landmarks | Give each district a recognizable silhouette and architectural role across render styles. Keep vertical neighborhoods concentrated in connected clusters. |
| 55 | City lore | **Limited.** Preserve the approved individual stories about the holdout, painted sky, industrial extraction, Fracture, Blackwall, and corrupted impact. A naming system and full fictional history remain open. |

### Project presentation and personal content

| ID | Feature | Decision |
| --- | --- | --- |
| 41 | Aegis cleanup | Correct the development link, identify the concept stage, and reuse the local animation dependency. Its larger interactive presentation is still open. |
| 46 | Project artwork | **Conditional.** Give each carousel card a distinct screenshot, sketch, or illustration using the owner’s images when supplied. |
| 47 | Share previews | Create a skyline image and project-specific preview images for links shared in chats and social feeds. |
| 48 | Evil Duck workbench | Let visitors rotate the device, inspect components, and try a simulated dashboard and LED patterns. |
| 50 | WellCheck | Show application screenshots while development continues. Exclude the proposed interactive demo. |
| 52 | Career-driven city | Dedicate one district to GitHub contributions, repository buildings, and milestones. Grow it in place. |
| 58 | City history | Turn selected releases into city news or a chronological changelog with links to the relevant commits. |
| 59 | Developer commentary | **Delegated.** Optional technical explanations at selected stops. The developer can choose where they add value. |
| 60 | First prototype exhibit | Preserve an early screenshot or archived demo inside the city. The original portfolio city is an exhibit only. |
| 61 | Project teasers | Use a growing repository building as a construction teaser. Reveal only information cleared for publication. |
| 62 | Detailed project pages | Give important projects shareable case studies, images, a link back to the city, and links to available source or demos. Prepare the writing from accurate notes and project evidence. |
| 63 | Résumé and freelance availability | Make a current résumé downloadable. Show availability, the type of work wanted, and a clear route to email for prospective clients. |
| 65 | Skills through examples | Link skills to projects or writing that demonstrates them. |

**Case study outline.** Explain why the project started, the problem, personal contribution, constraints, architecture, technology choices, challenges, current results, lessons, and unfinished work. Show what a client can inspect. Keep plans distinct from working functionality.

**Portfolio destinations.** The owner approved the district concept. The proposed names remain working labels. The Gateway welcomes visitors, Origin covers About, the Foundry presents Projects, Arcade covers Games, the Archive holds Writing, the Vault holds Records, the Relay handles Contact, and the Grid tracks GitHub. The Undercity, Sector 404, and Outskirts provide space for experiments, missing pages, and exploration.

### Shared features and automation

| ID | Feature | Decision |
| --- | --- | --- |
| 66 | Live ghost visitors | Show real concurrent visitors as anonymous moving lights. Remove their positions on disconnect. Keep the experience useful when empty. This needs live presence infrastructure. |
| 67 | Visitor constellation | Let visitors leave a star. Exclude messages and public text. A shared constellation needs persistent storage. |
| 70 | Automatic milestones | Refresh a snapshot of public GitHub activity on a schedule and feed the results into 52 and 61. A scheduled job can publish static data. |

**GitHub growth design.** Keep the district stable so a new repository cannot rearrange existing streets or invalidate camera paths. The proposed mapping uses new sites for repositories, capped growth from active days and milestones, additions for releases or contributors, related designs for forks, subtle language accents, activity signals for recent work, and preserved buildings for archived projects. The formula and refresh interval remain flexible. Avoid one floor per commit and avoid exposing private project details.

## Engineering and tools

| ID | Feature | Decision |
| --- | --- | --- |
| 27 | Developer HUD | Expose coordinates, timing, draw calls, routes, seeds, and debugging overlays through a developer terminal command. Include district and connection status. Keep developer commands separate from visitor search. |
| 36 | Independent content recovery | If an article or fragment fails, show a local placeholder and leave the rest of the tour usable. |
| 37 | Adaptive graphics | Support lower-end devices and let powerful devices render more detail. Display and change quality from the top right. |
| 38 | Pause and performance tools | Pause unnecessary hidden rendering behind an open reader and refresh the view when needed. Give developers pause and profiling controls. |
| 71 | Browser regression tests | Exercise keyboard navigation, touch layouts, shared URLs, broken content, and route changes in a real browser. |
| 72 | Camera screenshot checks | Compare deterministic views of districts, project walls, transitions, mobile layouts, and quality levels against approved references with tolerance for rendering differences. |
| 73 | Navigation refactor | Separate browser history, input handling, district returns, and navigation from the rendering loop. |
| 74 | Reliable publishing | Automate asset versions and deployment preparation. Check that production includes policies, pages, styles, and required files. |
| 75 | Visual city editor | Provide private controls for waypoints, paths, buildings, district positions, signs, billboards, colors, collision visualization, and live settings. Export configuration as JSON. |
| 76 | Reusable Cyberspace engine | Separate generation, simulation, rendering, cameras, and navigation from portfolio content and UI. Consume tested engine versions in the portfolio. |
| 77 | Background generation | **Conditional.** Profile startup and move expensive generation into browser workers where blocking work warrants it. |
| 78 | Spatial streaming | Prioritize visible and nearby sections, prepare approaching streets, and reuse geometry and layouts. Apply the profiling limits above. |
| 79 | Independent simulation clock | Make traffic and events deterministic enough for consistent playback, seeking, slow motion, and future rewind experiments. |

## Saved for later

These are retained ideas, outside the active build. **Audio comes last.** Keep hidden discoveries and the technical evolution journey on the later list.

| ID | Idea | Revisit when |
| --- | --- | --- |
| 06 | Project search and shortcuts | Around ten or more projects. For now the sidebar handles discovery. Consider Ctrl/Cmd + K and a mobile equivalent. |
| 07 | Public command terminal | Evaluate as an alternative to project search. Choose one public discovery tool. Keep the developer terminal independent. |
| 10 | Hidden routes and secret rooftops | Final polish. Keep essential pages accessible independently of secrets. |
| 11 | Photo mode and postcards | After the city is ready. Hide UI, frame with field-of-view and composition controls, and export an image. |
| 16 | Weather and rare events | After the visual identity is established. The approved digital depth effects do not commit the city to a complete weather system, auroras, meteors, or power cuts. |
| 19 | Interactive scanner | Later visual polish. Touch or hover reveals structures and holding sends a scan ripple. |
| 28 | Mini city generator | Future Cyberspace experiment with shareable seed, height, and density controls. |
| 29 | Side-by-side city comparison | A Cyberspace tool to compare seeds or algorithms. |
| 33 | Race a previous visit | A local ghost of one recorded route can wait. Existing camera routes, free flight, and replay are enough for now. |
| 34 | Rewind the simulation | Revisit after core movement and replay. Allow scrubbing while controlling the camera. |
| 43 | Virtual desk | A room with a laptop for projects, notebook for writing, and drawers for experiments. |
| 44 | Ambient sound and radio | First after districts. Use original or licensed district loops and optional radio. Let visitors start playback. |
| 53 | Personal timeline | When older material is available, use a year slider to reconstruct the changing skyline from dated milestones. |
| 54 | Museum of failures | Collect future screenshots, abandoned experiments, and lessons before building the exhibit. |
| 56 | Stories hidden in scenery | Combine with the museum once source material exists. |
| 57 | Dated time capsule | Optional future letter. Keep unreleased personal content out of public files. |

## Open and declined

| ID | Decision | Reason |
| --- | --- | --- |
| 49 | Open · Aegis experience | The architecture diagram, simulated home network, and hardware showroom are alternatives. No presentation was chosen. |
| 35 | Declined · separate lightweight portfolio | Keep the main experience. Independent missing-content recovery remains approved. |
| 51 | Declined · playable Ab Kya? teaser | The project was still at the story-writing stage. |
| 64 | Declined · separate workbench feed | Use the existing blog for those updates. |
| 68 | Declined · community-built district | Avoid the added hosting, submission, and maintenance burden. |
| 69 | Declined · privately locked time capsule | The private storage and scheduled release system was considered excessive. |

**Other open details.** Examples such as a suspended train through the Fracture, a maglev system, a railway crossing the Blackwall, a separate reactor district, a server-farm district, or a complete suite of monochrome, blueprint, topology, depth, and X-ray modes were discussed. They were not individually selected. Treat them as options if those discussions resume.

## Review process and sources

- Keep [the development plan](../plan.md) current. After a major phase, provide an interactive build to fly through, useful viewpoints, and before-and-after comparisons. Collect feedback and make corrections before the next stage. Keep suggesting alternatives and ask about consequential choices in small batches.
- Keep the planning visualizer readable and commentable. The feature picker supports search, filtering, stars, notes, and exporting feedback. Keep feature numbers stable when revising decisions.
- Development order agreed in the conversation moves from geography and street layout through the corporate district, transit, growth, details, and graphics to connected street traffic. The later roadmap proposes Fracture settlements, selected interiors, construction and industry, environmental storytelling, and final performance tuning. [Phase 9](#phase-9) follows C27. The order beyond that remains provisional.
- **Source trail.** The parent conversation is “Review website improvements”. The original and revised Legacy City feature pickers establish the 79 IDs. The owner’s numbered responses, Q1–Q10 feedback, map choices, later annotations, and stage reviews determine scope. The [geography plan](../plan.md#decisions) supplies the reviewed layout details. No browser-only drafts or unsubmitted feedback are assumed.
