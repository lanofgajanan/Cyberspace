// An isolated massing study. Coordinates are meters relative to the valley floor.
import * as T from "../map/vendor/three.js";
import { channel as center } from "../js/cities/megacity-terrain.js";
import { street } from "./megacity-models.js";
import { buildDistrict, openings, gardenLevel } from "./megacity-district.js";
const canvas = document.querySelector("canvas");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new T.Scene();
const riverCamera = new T.PerspectiveCamera(63, 1, 1, 6000);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
const ground = new T.Group(),
  upper = new T.Group();
scene.add(ground, upper);
scene.background = new T.Color(0x091216);
buildDistrict(ground, upper);
const survivor = openings[3];
// Clip the foreground for a section through the valley and garden.
const cutPlane = new T.Plane(new T.Vector3(0, 0, -1), 210);
const views = {
  disk: [
    0,
    321,
    0,
    3170,
    0.18,
    0.8,
    "Corporate disk",
    "A three-kilometer district spans the valley. The old market follows its outer rim.",
  ],
  section: [
    0,
    334,
    0,
    975,
    0,
    0.175,
    "Across the valley",
    "The garden hangs between the river and the deck. The front of the model is cut away here.",
  ],
  valley: [
    center(495),
    58,
    495,
    520,
    0.31,
    -0.07,
    "Under the garden",
    "Terraced homes climb both banks. Look up between the piers to see the underside of the lawn.",
  ],
  garden: [
    0,
    gardenLevel,
    0,
    1120,
    0.02,
    0.97,
    "Raised garden",
    "Three narrow bridges descend to a separate lawn, 30 m below the offices.",
  ],
  survivor: [
    survivor.x,
    street + 19,
    survivor.z,
    590,
    -0.23,
    0.71,
    "The holdout",
    "The owners kept their flats. Their rooftop now stands 58 m above the corporate street.",
  ],
  gap: [
    openings[4].x,
    street - 48,
    openings[4].z,
    854,
    0.2,
    1.09,
    "Old stairs",
    "A long stair links the upper street to a lane on the hillside.",
  ],
  lift: [
    0,
    666,
    0,
    3310,
    0.23,
    0.46,
    "Two street levels",
    "Lift the deck and garden together. The old apartment and valley houses stay on their foundations.",
  ],
  below: [
    0,
    105,
    0,
    2950,
    0.12,
    1.05,
    "Downtown",
    "The river winds beneath the garden. The old market climbs both sides of the valley.",
  ],
};
const slider = document.querySelector("input");
let x, y, z, span, yaw, pitch, view;
function render() {
  const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
  if (view === "valley") {
    // Look around from a fixed point above the water so dragging or zooming
    // cannot put the camera inside a house or behind a retaining wall.
    riverCamera.aspect = aspect;
    riverCamera.fov = T.MathUtils.clamp(span * 0.12, 30, 90);
    riverCamera.position.set(x, y, z);
    riverCamera.lookAt(
      x - Math.sin(yaw) * Math.cos(pitch),
      y - Math.sin(pitch),
      z - Math.cos(yaw) * Math.cos(pitch),
    );
    riverCamera.updateProjectionMatrix();
    renderer.render(scene, riverCamera);
    return;
  }
  const h = span * Math.max(1, 1.33 / aspect);
  camera.top = h / 2;
  camera.bottom = -h / 2;
  camera.left = (-h * aspect) / 2;
  camera.right = (h * aspect) / 2;
  camera.position.set(
    x + 5000 * Math.sin(yaw) * Math.cos(pitch),
    y + 5000 * Math.sin(pitch),
    z + 5000 * Math.cos(yaw) * Math.cos(pitch),
  );
  camera.lookAt(x, y, z);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
function lift() {
  upper.position.y = Number(slider.value);
  document.querySelector("output").textContent = slider.value + " m";
  render();
}
function select(id) {
  view = id;
  [x, y, z, span, yaw, pitch] = views[id];
  renderer.clippingPlanes = id === "section" ? [cutPlane] : [];
  upper.visible = id !== "below";
  document.querySelector(".hint").textContent =
    (id === "valley" ? "Drag to look around" : "Drag to orbit") +
    " · Scroll or pinch to zoom · Double-click to reset";
  slider.disabled = !upper.visible;
  slider.value = id === "lift" ? 600 : 0;
  document.querySelector("h1").textContent = views[id][6];
  document.querySelector("#caption").textContent = views[id][7];
  document
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === id)));
  lift();
}
slider.oninput = lift;
for (const b of document.querySelectorAll("button"))
  b.onclick = () => {
    history.replaceState(null, "", "#" + b.dataset.view);
    select(b.dataset.view);
  };
const touches = new Map();
const distance = () => {
  const [a, b] = touches.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
};
canvas.onlostpointercapture = (e) => touches.delete(e.pointerId);
canvas.onpointermove = (e) => {
  const prev = touches.get(e.pointerId);
  if (!prev) return;
  const pinch = touches.size === 2 ? distance() : 0;
  touches.set(e.pointerId, e);
  if (pinch)
    span = T.MathUtils.clamp((span * pinch) / Math.max(1, distance()), 250, view === "valley" ? 750 : 4500);
  else {
    yaw += (e.x - prev.x) * (view === "valley" ? 0.004 : -0.006);
    pitch = T.MathUtils.clamp(
      pitch + (e.y - prev.y) * (view === "valley" ? -0.004 : 0.006),
      view === "valley" ? -1.55 : 0.08,
      1.55,
    );
  }
  render();
};
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    span = T.MathUtils.clamp(span * Math.exp(e.deltaY * 0.001), 250, view === "valley" ? 750 : 4500);
    render();
  },
  { passive: false },
);
canvas.ondblclick = () => select(view);
const initialView = location.hash.slice(1);
select(Object.hasOwn(views, initialView) ? initialView : "disk");
window.addEventListener("hashchange", () => {
  const next = location.hash.slice(1);
  if (Object.hasOwn(views, next)) select(next);
});
new ResizeObserver(() => {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  render();
}).observe(canvas);
