// Eyes and targets in survey meters, shared by the City tab and the study.
export const detailViews = {
  lanterns: [
    [-3970, 193.08, -618.35],
    [-3954, 193.7, -614.68],
    "06   /   SECOND STREET",
    "Lantern walk",
    "Hanging signs face the upper lane. Follow the lights along the footbridge to the tea shop.",
  ],
  tea: [
    [-3956.55, 192.03, -611.9],
    [-3954.45, 192.05, -603.6],
    "06   /   SHOPFRONT",
    "Tea counter",
    "A drinks machine sits beside the split curtains. Toggle Details to compare the original shop bay.",
  ],
  rooftop: [
    [-3945, 250.2, -573],
    [-3949, 248.47, -584],
    "06   /   ABOVE THE MARKET",
    "Roof stalls",
    "Three striped stalls share a terrace above the tea shop. The hillside keeps climbing beyond the roofs.",
  ],
  pipes: [
    [-4002, 178, -612],
    [-3920, 183, -623],
    "06   /   LOWER STREET",
    "Under the walk",
    "The service pipes follow the grade of the upper street, 21 metres above the road.",
  ],
  balconies: [
    [-4013, 200, -608],
    [-3923, 193, -625],
    "06   /   WEST HILLS",
    "Second Street overlook",
    "Look along the shop bridges. Switch off Details to compare this stretch with Phase 5.",
  ],
};
export const depthViews = {
  bore: [
    [-9320, 361, 9100],
    [-9580, 45, 8830],
    "10   /   EXTRACTION",
    "Open bore",
    "Eight supports surround a geometry intake. Fly down between them to find where the terrain stops.",
  ],
  border: [
    [13601, 1180, 4394],
    [14603, 979, 4100],
    "10   /   PERIMETER",
    "Last road",
    "The highway drops its last spans as the terrain breaks into points. Watch the fence beyond the abandoned facilities.",
  ],
  ledges: [
    [10534, 100, -1070],
    [10297, 5, -1210],
    "10   /   THE FRACTURE",
    "Lantern ledges",
    "Three streets cut into the west wall share a goods lift. Follow their blue railings to the exchange.",
  ],
  shaft: [
    [10434, 195, -1204],
    [10403, 182, -1220],
    "10   /   LIFT 03",
    "Fracture lift",
    "Descend from the upper street to the abandoned avenue.",
  ],
  hanging: [
    [10494, -389, -1160],
    [10370, -443, -1254],
    "10   /   UTILITIES",
    "Suspended works",
    "The last maintenance lights sit beneath the cable bundles.",
  ],
  severed: [
    [10569, -456, -1150],
    [10583, -555, -1380],
    "10   /   OLD ROUTE",
    "Severed span",
    "The surviving halves end at different heights. The last section of each deck has been torn away.",
  ],
  avenue: [
    [10428, -862, -1117],
    [10339, -884, -1272],
    "10   /   OLD AVENUE",
    "Buried avenue",
    "An older street runs along the wall. Look down past the final supports.",
  ],
  abyss: [
    [10586, -1168, -930],
    [10370, -1450, -1300],
    "10   /   BELOW SURVEY",
    "Last cable",
    "No lower landing was ever marked on this line.",
  ],
};
export const worksViews = {
  rebuild: [
    [2220, 94, 3740],
    [2273, 72, 3714],
    "11   /   RECEIVING YARD",
    "Rebuild",
    "Follow a full hour at the receiving yard in 90 seconds.",
  ],
  yard: [
    [2186, 145, 3760],
    [2273, 109, 3714],
    "11   /   RECEIVING YARD",
    "Receiving yard",
    "A crane raises a tower on the hour. Just before the next hour its roof loses signal. Choose Rebuild to see the entire cycle.",
  ],
};
export const insideViews = {
  courier: [
    [-3880, 361, -521],
    [-3902, 352, -521],
    "12   /   ROOF EXPRESS",
    "Roof courier",
    "Follow a parcel above the hillside shops, from lift-off to release.",
  ],
  coach: [
    [-8069, 182, 2793],
    [-8049, 178, 2793],
    "12   /   CROSS-CITY",
    "Cross-city coach",
    "West depot to the far side of the Fracture, via the Old trade road.",
  ],
  atrium: [
    [0, 233, -392],
    [0, 234, -436],
    "12   /   NORTH",
    "North tower",
    "Enter the north tower from the garden and ride to the lookout.",
  ],
  lobby: [
    [4, 234, -414],
    [0, 234, -436],
    "12   /   NORTH",
    "Garden lobby",
    "Gold ribs frame the reception desks. The public lift rises through the terrace, outside the offices.",
  ],
  lookout: [
    [0, 1154, -414],
    [0, 320, 170],
    "12   /   NORTH",
    "Roof walk",
    "From here, follow the three paths from the tower terraces down to the lawn.",
  ],
  cleaning: [
    [-46, 720, -398],
    [-55, 718, -448],
    "12   /   NORTH",
    "Glass crews",
    "Four suspended platforms take separate shifts along the garden facade.",
  ],
};
export const guidedViews = new Set(["shaft", "rebuild", "atrium", "coach", "courier"]);
export const growthViews = {
  ...depthViews,
  ...worksViews,
  ...insideViews,
  ferry: [
    [1669, 24, 2869],
    [1720, 3, 2840],
    "09   /   FERRY REACH",
    "River ferry",
    "Follow the passenger boat under the suspension bridge. The two lanes turn back at opposite ends of the reach.",
  ],
  patrol: [
    [28, 870, -360],
    [14, 866, -371],
    "09   /   CORPORATE DISTRICT",
    "Drone patrol",
    "A maintenance drone checks the tower face by face. Watch the mint scan follow the glass around each corner.",
  ],
  offices: [
    [164, 972, 779],
    [0, 714, -310],
    "07   /   CORPORATE DISTRICT",
    "Office hours",
    "Compare Day and Night under City lighting. Office floors go dark between 17:00 and 22:00.",
  ],
  ...detailViews,
  landing: [
    [4800, 750, 4000],
    [2450, 106, 2490],
    "05   /   RIVER DISTRICT",
    "Ferry Reach",
    "The old landings now share a suspension bridge. Switch off New blocks to see how the two riverbanks have grown.",
  ],
  basin: [
    [1560, 18200, 6890],
    [1700, 0, 1840],
    "05   /   DEVELOPMENT",
    "Across the basin",
    "Compare the older passenger corridor with the hills, riverbanks and southern freight settlements.",
  ],
  stepside: [
    [-4670, 595, 445],
    [-3920, 225, -355],
    "WEST   /   HILLSIDE",
    "Upper lanes",
    "Small shop bridges reach a second street above the hillside lanes. Follow the warmer lights to the lift towers.",
  ],
  catwalk: [
    [-4013, 200, -608],
    [-3923, 193, -625],
    "WEST   /   LEVEL 02",
    "Second street",
    "Look down the path between the shop entrances. The older road runs 21 metres below.",
  ],
  eastbend: [
    [9100, 810, -70],
    [7140, 120, -1310],
    "EAST   /   RIVER BEND",
    "The long bend",
    "Side streets descend from North Station, then turn between the river and the Fracture.",
  ],
  yardtown: [
    [1120, 506, 4990],
    [1760, 202, 4020],
    "SOUTH   /   RAIL APPROACH",
    "Workshop quarter",
    "Long sheds follow the freight line. The streets behind them climb toward the old ferry road.",
  ],
  docks: [
    [-5140, 610, 5790],
    [-6080, 105, 6110],
    "SOUTHWEST   /   EXTRACTION",
    "Shift change",
    "Look along the service roads toward the extraction yard. The buildings get lower as the freight line enters the valley.",
  ],
};
// Look across Second Street on narrow screens so the sign and shop fit.
export const portraitLanterns = [
  [-3964, 193, -626],
  [-3954, 193, -612],
];
function orbit([eye, [x, y, z]], fitWidth) {
  const dx = eye[0] - x,
    dy = eye[1] - y,
    dz = eye[2] - z;
  const radius = Math.hypot(dx, dy, dz);
  return {
    target: { x, y, z },
    radius,
    azimuth: Math.atan2(dx, dz),
    polar: Math.acos(dy / radius),
    fitWidth,
  };
}
export function growthPresets() {
  const presets = {};
  for (const [id, view] of Object.entries(growthViews)) {
    // The overlook reuses the original Second street camera for comparison.
    if (view === detailViews.balconies) continue;
    const name = view[3];
    const preset = orbit(view, view === growthViews.basin ? 1.46 : 0.94);
    if (view === detailViews.lanterns) preset.portrait = orbit(portraitLanterns, 0.94);
    if (guidedViews.has(id)) preset.follow = id;
    if (view === growthViews.ferry) preset.follow = "ferry";
    if (view === growthViews.patrol) preset.follow = "patrol";
    presets[name] = preset;
  }
  return presets;
}
