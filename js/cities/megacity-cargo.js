// The film clock compresses long railway legs. The consist stays on its
// own timetable, including both yard stops. Local street time runs 1:1.
import { pitch, wagons, dwell } from "./megacity-freight.js";
export const wagon = 27;
export const wagonOffset = (wagon - (wagons + 1) / 2) * pitch;
export const relayM = 12243;
export const carrierStart = 170;
export const smooth = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function cargoClock(freight, route) {
  const { clock } = freight;
  const pickup = clock.duration - dwell * (1 - wagon / wagons);
  const mill = clock.legs[0].travel;
  const depart = clock.legs[1].start;
  const relay = clock.seek(relayM - wagonOffset);
  const site = carrierStart + route.travel + 2 * route.dwell;
  const duration = Math.ceil(site + 18); // Keep the scrubber endpoint exactly representable.
  const chapters = [
    [0, "Extraction"],
    [10, "Gantry"],
    [21, "Wagon 27"],
    [82, "Assembly"],
    [94, "Viaduct"],
    [126, "Sky transfer"],
    [148, "Freight lift"],
    [carrierStart, "Carrier 08"],
    [carrierStart + route.travel + route.dwell, "Receiving"],
    [site, "Construction"],
  ];
  function sample(value) {
    const t = Math.max(0, Math.min(duration, value));
    let rail;
    if (t < 10) rail = pickup - 4;
    else if (t < 18) rail = pickup - 4 + smooth(10, 18, t) * 4;
    else if (t < 21) rail = pickup + ((clock.duration - pickup) * (t - 18)) / 3;
    else if (t < 82) rail = (mill * (t - 21)) / 61;
    else if (t < 94) rail = mill + ((depart - mill) * (t - 82)) / 12;
    else if (t < 126) rail = depart + (relay - depart) * (1 - (1 - (t - 94) / 32) ** 2);
    else rail = relay + Math.max(0, t - 140) ** 2 / (duration - 140);
    const truck = t - carrierStart;
    return { t, rail, truck, chapter: chapters.findLastIndex(([start]) => start <= t) };
  }
  return { sample, duration, site, chapters };
}
