import { prepareGrowth } from "../js/cities/megacity-cache.js";
import { megacityCity } from "../js/cities/megacity.js";

// The standalone build embeds both renderers. No network requests are needed.
async function start() {
  try {
    if (location.hash !== "#map") {
      if (
        !location.hash ||
        Array.from(document.querySelectorAll("nav.phase-four [data-view]")).some(
          (b) => b.dataset.view === location.hash.slice(1),
        )
      ) {
        await prepareGrowth(megacityCity.seedNumber);
      }
      await import("./megacity-terrain.js");
      return;
    }
  } catch (error) {
    console.warn("3D view unavailable. Opening the street plan.", error);
  }
  const { streetMap } = await import("./megacity-map.js");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Megacity street plan");
  document.querySelector("main").replaceChildren(canvas);
  document.body.className = "streets map-only";
  const header = document.querySelector("header");
  const title = document.createElement("strong"),
    status = document.createElement("span");
  title.textContent = "MEGACITY / PLAN";
  status.setAttribute("aria-live", "polite");
  header.replaceChildren(title, status);
  const show = streetMap(canvas);
  const basinButton = document.querySelector('[data-view="basin"]');
  const districtButton = document.querySelector('[data-view="district"]');
  const lineButton = document.querySelector('[data-view="linemap"]');
  const freightButton = document.querySelector('[data-view="freightmap"]');
  freightButton.textContent = "Freight";
  lineButton.textContent = "Metro";
  document.querySelector("nav.phase-two").prepend(basinButton, freightButton, lineButton, districtButton);
  const buttons = document.querySelectorAll("nav.phase-two button");
  function select(id) {
    if (!Array.from(buttons).some((b) => b.dataset.view === id)) id = "streets";
    for (const b of buttons) {
      const active = b.dataset.view === id;
      b.setAttribute("aria-pressed", String(active));
      if (active) status.textContent = b.textContent + " · 2D";
    }
    show(id);
  }
  for (const b of buttons) {
    if (b.dataset.view === "trade") b.textContent = "Trade road";
    b.onclick = () => select(b.dataset.view);
  }
  document.getElementById("reset").onclick = () => select("streets");
  const id = location.hash.slice(1);
  const districtView = document.querySelector("nav.phase-three [data-view='" + CSS.escape(id) + "']");
  const freightView =
    !id || id === "transfer" || document.querySelector(".freight-views [data-view='" + CSS.escape(id) + "']");
  const transitView = document.querySelector("nav.phase-four [data-view='" + CSS.escape(id) + "']");
  const growthView =
    !id ||
    id === "map" ||
    (id !== "transfer" && document.querySelector(".detail-views [data-view='" + CSS.escape(id) + "']")) ||
    document.querySelector(".growth-views [data-view='" + CSS.escape(id) + "']");
  select(
    growthView
      ? "basin"
      : freightView
        ? "freightmap"
        : transitView
          ? "linemap"
          : districtView
            ? "district"
            : id,
  );
}
start().catch(() => {
  document.querySelector("main").textContent =
    "The street map could not load. Open the standalone Megacity-Streets.html file in your browser.";
});
