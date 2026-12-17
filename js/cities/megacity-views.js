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
export const growthViews = {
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
  for (const view of Object.values(growthViews)) {
    // The overlook reuses the original Second street camera for comparison.
    if (view === detailViews.balconies) continue;
    const name = view[3];
    const preset = orbit(view, view === growthViews.basin ? 1.46 : 0.94);
    if (view === detailViews.lanterns) preset.portrait = orbit(portraitLanterns, 0.94);
    presets[name] = preset;
  }
  return presets;
}
