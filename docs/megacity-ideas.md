# Original 79-item planning board

[Current decisions](approved-ideas.md) · [Implementation and review](../plan.md) · [Browser work](#browser-work) · [Art and sound](#art-and-sound) · [Writing and data](#writing-and-data) · [Hosted services](#hosted-services) · [Developer tools](#developer-tools)

This archive preserves the original IDs, estimates and decisions from the feature picker. S, M and L describe relative effort. For current scope, follow the [decision record](approved-ideas.md), which includes the later discussions and annotations.

### Browser work

| ID | Idea | Board decision | Size | Scope |
| ---: | --- | --- | --- | --- |
| 1 | Opening screen redesign | Approved | S | Introduce your work and make the city entrance clear. Keep the terminal skippable. |
| 2 | Mobile redesign | Approved | S | Rethink phone navigation, reader controls and landscape layouts with space for touch controls. |
| 3 | Collapsible district menu | Approved | S | Collapse the sidebar to a vertical stack of horizontal ticks. Expand to reveal districts and projects. |
| 4 | Live city map | Approved | M | Trace a white path directly over the scene without a background or border. |
| 5 | Satellite view | Approved | M | Zoom out seamlessly from street level, select a district and descend back into the city. |
| 6 | Project search and shortcuts | Later | M | Revisit around ten projects. The sidebar can handle discovery for now. |
| 7 | Public terminal | Later | M | Consider this instead of project search. Keep developer commands separate. |
| 8 | Free flight | Approved | M | Free movement with collision detection off by default. Offer a shortcut back to the tour. |
| 9 | Ride a train or elevator | Approved | M | Start with one automatic scenic route using the camera replay system. |
| 10 | Hidden routes and rooftops | Later | M | Leave secret rooftops and hidden routes for the final polish. |
| 11 | Photo mode and postcards | Later | M | Hide the interface, frame the skyline and save a picture. Start with the 3D scene alone. |
| 12 | Local city clocks | Approved | S | Show the visitor’s local time on a building or station clock. |
| 13 | Skyline in the black void | Discuss | M | Could activity travel along building edges without lighting the sky? Keep the LiDAR look. |
| 14 | Street lighting and trails | Discuss | M | Traffic trails are approved. Discuss whether intersections should pulse instead of using street lamps. |
| 15 | Depth in null space | Discuss | M | Try thinning distant lines into points and fading them to black. Would that preserve the sense of distance? |
| 16 | Weather and rare events | Later | M | Start with digital rain. Later try lightning, auroras, meteor showers or power cuts. |
| 17 | Day and night in cyberspace | Discuss | M | Would a network activity cycle fit better than changing the sky? Keeping the environment fixed is also an option. |
| 18 | Rendering styles | Discuss | M | Compare wireframe, LiDAR points and a hybrid. Consider monochrome, blueprint and diagnostic views as optional modes. |
| 19 | Interactive scanner | Later | M | Light up a building on hover or tap. Hold to send a ripple through the grid. |
| 20 | Quieter title animation | Approved | S | Run the letter measurement effect once. Replay it on hover or keyboard focus. |
| 21 | Cinematic camera movement | Approved | M | Prioritize authored camera paths, banking and smooth arrivals. Use open views to reveal the stacked districts. |
| 22 | District crossings | Discuss | L | Design a different crossing for each route, such as a train through a building or a bridge dropping down to ordinary streets. |
| 23 | Companion drone | Approved | M | Give it a personality. Let it scout, wait, catch up and react to the visitor rather than simply follow the camera. |
| 24 | A busier city | Approved | L | Start with one delivery route. Add geometric pedestrians, repair robots, trains and flying traffic. |
| 25 | Hourly construction cycle | Approved | L | A crane builds one tower. A falling fragment breaks it apart, then construction restarts. Keep this separate from GitHub buildings. |
| 26 | Buildings made from code | Approved | L | Reserve the source-code reveal for one signature project. |
| 27 | Developer HUD | Approved | S | Show coordinates, performance and route details only through a developer command. |
| 28 | Mini city generator | Later | M | Let visitors change a seed, density and height, then share settings in a link. |
| 29 | Compare two cities | Later | M | Reserve the side-by-side seed and algorithm comparison for the Cyberspace project. |
| 30 | Shader playground | Approved | M | Give visitors sliders for fog, glow, line strength and distortion in a small preview. |
| 31 | See how the city works | Approved | M | Put layer controls for traffic, buildings and camera paths in Settings or the developer terminal. |
| 32 | Exploded city view | Approved | L | Separate roads, terrain, towers and traffic vertically. Reuse the effect for a cinematic reveal. |
| 33 | Race your previous visit | Later | M | Existing routes, free flight and Cyberspace replay cover most of this already. |
| 34 | Rewind the city | Later | L | Record a short simulation and scrub traffic backwards while moving the camera independently. |
| 35 | Lightweight portfolio and fallback | Skipped | M | Skip the separate lightweight portfolio. Keep individual content failures isolated under #36. |
| 36 | Recover from missing content | Approved | M | If one article fails, put a placeholder on its wall and keep the other stops working. |
| 37 | Adaptive graphics | Approved | M | Offer low, balanced and high settings. Lower resolution if frames consistently take too long. |
| 38 | Pause hidden animation | Approved | M | Add pause and performance controls to the developer tools. |
| 39 | Adaptive HUD and keyboard controls | Approved | S | Show controls when useful and hide them while exploring. Keep keyboard focus visible. |
| 40 | Contact shortcuts | Approved | S | Put email and Copy address within one tap of the entrance. |
| 41 | Aegis cleanup | Approved | S | Correct the development link, show the concept status and use the existing local animation library. |

### Art and sound

| ID | Idea | Board decision | Size | Scope |
| ---: | --- | --- | --- | --- |
| 42 | Distinct district landmarks | Discuss | M | Landmarks identify districts in every rendering mode. Reserve stacked streets for 40–50% of the city. |
| 43 | A virtual desk | Later | M | Build a room where the laptop opens projects, a notebook opens writing and a drawer hides experiments. |
| 44 | Ambient sound and radio | Later | M | Plan audio after the districts are built and before the rest of the later ideas. |
| 45 | Lost in the city 404 page | Approved | M | Build a scene outside the city boundary with a clear route home. A still image is enough to start. |
| 46 | Project card artwork | Approved | S | Waiting for your images. Give each project a distinct cover. |
| 47 | Share preview images | Approved | S | Create a skyline cover and individual project images for links shared in chats. |
| 48 | Evil Duck workbench | Approved | L | Create a rotatable device model with an illustrative dashboard and simulated LED effects. |
| 49 | Aegis presentation | Discuss | M | Which best fits the current concept stage? An architecture diagram, simulated home or hardware showroom. |
| 50 | WellCheck screenshots | Approved | M | Use screenshots while the app is in development. Skip the interactive demo. |
| 51 | Ab Kya? playable teaser | Skipped | L | The game is still in the story-writing stage. |

### Writing and data

| ID | Idea | Board decision | Size | Scope |
| ---: | --- | --- | --- | --- |
| 52 | City that grows with your career | Approved | M | Use GitHub activity to grow buildings in place. Cap heights and preserve camera routes. See #61 and #70. |
| 53 | Travel through your timeline | Later | L | Revisit when enough historical material is available. |
| 54 | Museum of failures | Later | M | Collect screenshots and stories of future experiments before building the exhibit. |
| 55 | City lore and street names | Discuss | M | Give streets names and histories drawn from real projects. Decide how much fictional lore belongs in the city. |
| 56 | Stories hidden in the scenery | Later | M | Introduce scenery tied to earlier experiments alongside the museum of failures. |
| 57 | Time capsule | Later | S | Publish a dated letter to your future self. Keep secret entries out of public files until release. |
| 58 | City history and changelog | Approved | S | Turn selected releases into city news and link to the corresponding commits. |
| 59 | Developer commentary | Approved | M | Optional technical notes at selected stops, such as how the camera fits a wall on mobile. |
| 60 | Preserved first prototype | Approved | S | Put a screenshot or archived demo of an early version inside the city. |
| 61 | Project teasers | Approved | S | Use a growing repository building to hint at a future project without revealing unpublished details. |
| 62 | Detailed project pages | Approved | M | Cover the problem, your role, decisions, constraints, evidence and lessons. Use screenshots and a shareable link. |
| 63 | Résumé and availability | Approved | S | Provide a current résumé, availability for freelance work and an easy way to email you. |
| 64 | Workbench updates | Skipped | S | Use the existing blog for workbench updates. |
| 65 | Skills through examples | Approved | S | Link each skill to a project or note that demonstrates it. |

### Hosted services

| ID | Idea | Board decision | Size | Scope |
| ---: | --- | --- | --- | --- |
| 66 | Live ghost visitors | Approved | L | Show anonymous live visitors only when someone else is actually present. |
| 67 | Visitor constellation | Approved | M | Let visitors leave a star. No messages or public text. |
| 68 | Community-built district | Skipped | L | Save visitor-designed buildings. Limit submissions and review public designs before placing them. |
| 69 | Truly locked time capsule | Skipped | M | Store unpublished letters privately and release them on schedule. A scheduled publishing job can replace a server. |
| 70 | Automatic milestone updates | Approved | M | Refresh a static snapshot of public GitHub activity on a schedule to drive #52. |

### Developer tools

| ID | Idea | Board decision | Size | Scope |
| ---: | --- | --- | --- | --- |
| 71 | Browser regression tests | Approved | M | Check keyboard navigation, mobile layouts, shared links and missing content in a real browser. |
| 72 | Camera screenshot checks | Approved | M | Save fixed camera views and compare them after changes to catch clipped walls and overlapping controls. |
| 73 | Simpler navigation code | Approved | M | Separate browser history, input and district returns from the main rendering loop. |
| 74 | Reliable publishing | Approved | S | Generate file versions consistently and include policy pages and styles in deployment checks. |
| 75 | Visual city editor | Approved | L | Edit camera paths, buildings, signs, colors and district positions, then export the settings. |
| 76 | Reusable Cyberspace engine | Approved | L | Keep the engine and portfolio content separate and release tested versions of the engine. |
| 77 | Background city generation | Approved | L | Measure startup first. If generating the city blocks interaction, move that work to a browser worker. |
| 78 | Load the city in sections | Approved | L | Use more detail near the camera and simpler geometry in distant areas as the city grows. |
| 79 | Independent simulation clock | Approved | L | Run traffic and weather at predictable time steps so replay, slow motion and rewind stay consistent. |
