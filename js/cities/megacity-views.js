// Eyes and targets in survey meters, shared by the City tab and the study.
export const growthViews = {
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
export function growthPresets() {
  return Object.fromEntries(
    Object.values(growthViews).map(([eye, [x, y, z], , name]) => {
      const dx = eye[0] - x,
        dy = eye[1] - y,
        dz = eye[2] - z;
      const radius = Math.hypot(dx, dy, dz);
      return [
        name,
        {
          target: { x, y, z },
          radius,
          azimuth: Math.atan2(dx, dz),
          polar: Math.acos(dy / radius),
          fitWidth: name === "Across the basin" ? 1.46 : 0.94,
        },
      ];
    }),
  );
}
