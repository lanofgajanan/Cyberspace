import { channel } from "../js/cities/megacity-terrain.js";
import { towers } from "./megacity-models.js";
import { openings } from "./megacity-district.js";

// Each stop stores the eye and the point of interest in the same meter space
// as the street graph. The arrows on a view cycle through related stops.
export function districtViews({ pilot }) {
  return {
    district: [
      [
        [990, 2110, 2970],
        [0, 132, 0],
        "PHASE 03   /   3 KM ACROSS",
        "Garden district",
        "Three towers face a suspended park. Switch off the deck to see the streets that came before it.",
      ],
    ],
    bazaar: [
      [
        [-1260, 308, 1200],
        [-1010, 155, 1110],
        "WEST BANK   /   MARKET RIM",
        "The old market",
        "The shopfronts turn with the road. Look uphill for the outer row of stalls and downhill for the older lanes.",
      ],
      [
        [-1525, 154, 31],
        [-1510, 160, 205],
        "WEST BANK   /   STREET LEVEL",
        "Under the awnings",
        "Painted canopies, rooftop rooms and projecting signs line the street at the edge of the disk.",
      ],
      [
        [1350, 253, 962],
        [1250, 142, 877],
        "EAST BANK   /   MARKET RIM",
        "Across the river",
        "The rim roads split at the water. Short lanes cut back down the slope toward the quays.",
      ],
    ],
    gates: pilot.entrances.map(({ x, z, bearing }, i) => [
      [x + 180 * Math.cos(bearing + 0.64), 315, z + 180 * Math.sin(bearing + 0.64)],
      [x, 201, z],
      "MARKET LIFT   /   +230 M",
      ["East gate", "South gate", "West gate"][i],
      i === 1
        ? "The lift stands on the west bank. Follow the gold gallery around the rim to the southern garden steps."
        : "A lift rises from the market. Its landing meets the gold walk leading to the garden steps.",
    ]),
    openings: [4, 3, 0, 1, 2].map((i, j) => {
      const { x, z } = openings[i];
      return [
        [x + (j === 1 ? -82 : 48), j === 1 ? 505 : 595, z + (j === 1 ? 160 : 105)],
        [x, 196, z],
        "DOWNTOWN   /   OPENING " + (j + 1),
        ["Old stairs", "The holdout", "West court", "North arcade", "East cut"][j],
        [
          "Follow the copper staircase through the southern opening to the old hillside lane.",
          "The owners kept their flats. The building rises from the old town to 58 m above the deck.",
          "The deck splits around an older street. Low workshops line its edge.",
          "Small roofs survive between the opening and the office blocks.",
          "The uneven edge leaves the hillside visible through the corporate district.",
        ][j],
      ];
    }),
    terraces: towers.map((a, i) => [
      [431 * Math.cos(a), 274, 431 * Math.sin(a)],
      [0, 205, 0],
      "GARDEN   /   +200 M",
      ["North terrace", "East terrace", "West terrace"][i],
      "The three bridges descend 30 m from the corporate walks. The river runs beneath the lawn.",
    ]),
    under: [
      [
        [channel(295), 38, 295],
        [channel(-80), 91, -80],
        "VALLEY   /   RIVER LEVEL",
        "Under the garden",
        "The quays pass beneath the lawn. Homes step down the banks between the supports.",
      ],
      [
        [channel(124), 15, 124],
        [0, 184, 38],
        "VALLEY   /   LOOKING UP",
        "A painted sky",
        "Residents painted a crescent and constellations on the underside of the garden.",
      ],
      [
        [channel(725), 61, 725],
        [channel(444), 79, 444],
        "SOUTH BANK   /   LOWER TOWN",
        "Hillside homes",
        "The houses turn with their lanes. Level foundations carry them down the slope toward the water.",
      ],
    ],
    section: [
      [
        [0, 306, 1190],
        [0, 224, 0],
        "SECTION   /   FACING NORTH",
        "Across the valley",
        "The foreground is cut away. Trace the river, the ceiling of the old town and the three terraces above it.",
      ],
    ],
    lift: [
      [
        [1260, 1880, 4290],
        [0, 700, 0],
        "EXPLODED VIEW   /   METERS",
        "Two street levels",
        "Raise the district to uncover the older streets. The apartment, lifts and piers stay on the ground.",
      ],
    ],
  };
}
