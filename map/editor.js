import {freeCamera} from './free-camera.js';
import * as T from 'three';
import { CITIES } from '../js/cities/registry.js';
import { templateCity } from '../js/cities/template.js';
import { resetSeed } from '../js/rng.js';
import { buildScene } from '../js/scene-builder.js';
import { generateGlitchCubes } from '../js/glitch-cubes.js';
import { createCameraReplay } from '../js/camera-replay.js';
import { indexCity, resolveStops } from '../js/city-map.js';
import { pickRecordedWall, generateRoute } from '../js/map-route.js';
const el = id => document.getElementById(id);
const report = message => el('status').textContent = message;
const profiles = [...CITIES, templateCity].filter(p => p.supportsMap);
const city = profiles.find(p => p.id === new URLSearchParams(location.search).get('city')) || profiles[0];
const layout = city.id + '/' + (city.seedNumber || city.seed);
const originalStorage = 'cyberspace-map-v1/' + layout;
const revisedStorage = originalStorage + '/outer-districts-2';
let storage = localStorage.getItem(revisedStorage) ? revisedStorage : originalStorage;
for (const profile of profiles) el('city').add(new Option(profile.name, profile.id));
el('city').value = city.id;
el('city').onchange = () => location.search = new URLSearchParams({
  city: el('city').value
});
resetSeed(city.seedNumber || 1337);
const data = city.generate();
const map = indexCity(layout, data.buildingBoxes);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, .5, 4200);
const renderer = new T.WebGLRenderer({
  canvas: el('scene'),
  antialias: true
});
const world = buildScene(scene, data, city.hasGlitchCubes ? generateGlitchCubes(data.buildingBoxes) : [], {
  palette: city.palette
});
const highlight = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
  color: 0xffcb69,
  transparent: true,
  opacity: .2,
  depthWrite: false
}));
scene.add(highlight);
const replay = createCameraReplay({
  clearReplayPose() {},
  setReplayPose(pose) {
    camera.position.copy(pose.position);
    camera.quaternion.copy(pose.quaternion);
  }
});
let editingStop = null;
let flyover = null;
let reference = null,
  generated = null,
  wall = null,
  stopY = 0,
  currentWaypoint = null;
let doc = {
  version: 1,
  layout,
  buildings: {},
  stops: []
};
const radius = data.CITY_RADIUS || 500;
let mapZoom = 1,
  mapX = 0,
  mapZ = 0;
const signs = new T.Group();
scene.add(signs);
function drawSigns() {
  for (const sign of [...signs.children]) {
    signs.remove(sign);
    sign.geometry.dispose();
    sign.material.map.dispose();
    sign.material.dispose();
  }
  for (const stop of doc.stops) {
    const surface = map.walls.get(stop.wall);
    const width = Math.min(surface.width * .94, surface.height * 2.8);
    const panel = document.createElement('canvas');
    panel.width = 1024;
    panel.height = 256;
    const ctx = panel.getContext('2d');
    ctx.fillStyle = '#06121b';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#8fe9ff';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(name(surface.building), 28, 112, 968);
    ctx.fillStyle = '#e3f9ff';
    ctx.font = '48px sans-serif';
    ctx.fillText(doc.buildings[surface.building]?.district || 'Route stop', 28, 209, 968);
    const texture = new T.CanvasTexture(panel);
    texture.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(new T.PlaneGeometry(width, width / 4), new T.MeshBasicMaterial({
      map: texture
    }));
    sign.position.fromArray(surface.center);
    sign.position.y = T.MathUtils.clamp(stop.y, surface.center[1] - surface.height / 2 + width / 8, surface.center[1] + surface.height / 2 - width / 8);
    const normal = new T.Vector3(...surface.normal);
    sign.position.addScaledVector(normal, .18);
    sign.lookAt(sign.position.clone().add(normal));
    signs.add(sign);
  }
  render();
}
const option = (text, value) => new Option(text, value);
const name = id => doc.buildings[id]?.name || id.split('/buildings/').pop();
function persist() {
  localStorage.setItem(storage, JSON.stringify({
    ...doc,
    recording: reference
  }));
}
function act(id, fn, event = 'onclick') {
  el(id)[event] = async () => {
    try {
      await fn();
    } catch (e) {
      report(e.message);
    }
  };
}
let mode = 'route';
let lensStops = [];
function routeLensStops(route, kind) {
  let time = 0;
  const result = [];
  for (const [i, pose] of route.waypoints.entries()) {
    const eye = new T.Vector3(...pose.position);
    const inverse = new T.Quaternion(...pose.quaternion).invert();
    for (const stop of doc.stops) {
      const surface = map.walls.get(stop.wall);
      const focus = new T.Vector3(...surface.center);
      focus.y = stop.y;
      const local = focus.sub(eye).applyQuaternion(inverse);
      const matches = kind === 'reference' ? stop.waypoint === i+1 :
        local.z < 0 && Math.hypot(local.x,local.y) < .001;
      if (!matches) continue;
      const side = new T.Vector3(surface.normal[2],0,-surface.normal[0]);
      let horizontal=0, vertical=0;
      for (const x of [-.5,.5]) for (const y of [-.5,.5]) {
        const corner = new T.Vector3(...surface.center).addScaledVector(side,x*surface.width);
        corner.y += y*surface.height;
        corner.sub(eye).applyQuaternion(inverse);
        if (corner.z >= -.5) continue;
        horizontal=Math.max(horizontal,Math.abs(corner.x/corner.z));
        vertical=Math.max(vertical,Math.abs(corner.y/corner.z));
      }
      result.push({time,horizontal,vertical});
    }
    time += pose.duration;
  }
  return result;
}
function previewFov() {
  const base=Math.tan(T.MathUtils.degToRad(55/2));
  const elapsed=replay.getStatus().elapsed;
  let tangent=base;
  for(const stop of lensStops) {
    const weight=1-T.MathUtils.smoothstep(Math.abs(stop.time-elapsed),0,1);
    const needed=1.23*Math.max(stop.horizontal/camera.aspect,stop.vertical);
    tangent=Math.max(tangent,T.MathUtils.lerp(base,needed,weight));
  }
  return T.MathUtils.radToDeg(2*Math.atan(tangent));
}

let fittedWall = null;
function setMode(next) {
  mode = next;
  el('free').setAttribute('aria-pressed', String(next === 'free'));
  if (next !== 'fit') fittedWall = null;
}
const wasCameraDrag = freeCamera(el('scene'), camera, () => setMode('free'), () => mode === 'free', render);
el('free').onclick = () => {
  if (mode === 'free' && replay.getStatus().count >= 2) { scrub(); return; }
  setMode('free');
  el('scene').focus();
  report('Drag to look · WASD to move · Q/E down/up · wheel to move forward/back · right-drag to pan');
};
el('frameWall').onclick = () => { if (wall) fitWall(wall); };
function fitWall(surface) {
  setMode('fit');
  fittedWall = surface;
  render();
}
function placeFitCamera(surface) {
  const center = new T.Vector3(...surface.center);
  const normal = new T.Vector3(...surface.normal);
  const halfExtent = Math.max(surface.height, surface.width / camera.aspect) * .62;
  const ideal = halfExtent / Math.tan(T.MathUtils.degToRad(55 / 2));
  // Stay in front of neighboring buildings that lie along the viewing axis.
  const ray = new T.Raycaster(center.clone().addScaledVector(normal,.15), normal);
  const obstruction = ray.intersectObject(world.buildingMesh)[0];
  const distance = Math.max(1, Math.min(ideal, (obstruction?.distance ?? Infinity) - .8));
  camera.position.copy(center).addScaledVector(normal, distance);
  camera.lookAt(center);
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(halfExtent / distance));
}
function render() {
  const canvas = el('scene');
  if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.width / canvas.height;
  if (mode === 'route') camera.fov=previewFov();
  if (mode === 'fit' && fittedWall) placeFitCamera(fittedWall);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
function drawMap() {
  const canvas = el('plan'),
    ctx = canvas.getContext('2d');
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
  const scale = mapZoom * Math.min(canvas.width, canvas.height) / (2 * radius + 12);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-mapX, -mapZ);
  ctx.lineWidth = 1 / scale;
  for (const park of data.parks || []) {
    ctx.beginPath();
    park.outline.forEach(([x,z],i)=>i ? ctx.lineTo(x,z) : ctx.moveTo(x,z));
    ctx.closePath();
    ctx.fillStyle='#23483e'; ctx.fill();
  }
  for (const rd of data.roadList || []) {
    const points = rd.dense || [];
    ctx.beginPath();
    points.forEach(([x, z], i) => i ? ctx.lineTo(x, z) : ctx.moveTo(x, z));
    ctx.strokeStyle = '#253645';
    ctx.stroke();
  }
  for (const b of map.buildings.values()) for (const p of b.pieces) {
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(-p.ry);
    ctx.fillStyle = b.id === wall?.building ? '#ffcb69' : doc.buildings[b.id]?.district ? '#64d3d5' : '#7891a2';
    ctx.fillRect(-p.w / 2, -p.d / 2, p.w, p.d);
    ctx.restore();
  }
  const route = previewRoute(el('source').value);
  if (route) {
    ctx.beginPath();
    route.waypoints.forEach(({
      position: [x,, z]
    }, i) => i ? ctx.lineTo(x, z) : ctx.moveTo(x, z));
    ctx.strokeStyle = '#d19066';
    ctx.stroke();
  }
}
function scrub() {
  setMode('route'); camera.fov=55;
  const t = replay.getStatus().duration * Number(el('time').value) / 1000;
  replay.seek(t);
  el('elapsed').textContent = t.toFixed(1) + ' s';
  render();
}
function previewRoute(kind) {
  if (kind === 'flyover') return flyover;
  return kind === 'generated' ? generated : reference;
}
function loadRoute(kind) {
  const route = previewRoute(kind);
  if (!route) return;
  lensStops=kind === 'flyover' ? [] : routeLensStops(route,kind);
  replay.importJSON(JSON.stringify(route));
  el('source').value = kind;
  el('time').value = 0;
  scrub();
  drawMap();
}
function listBuildings() {
  const q = el('search').value.toLowerCase();
  const options = [...map.buildings.keys()].filter(id => (id + ' ' + name(id)).toLowerCase().includes(q));
  el('building').replaceChildren(...options.map(id => option(name(id), id)));
  if (wall && options.includes(wall.building)) el('building').value = wall.building;
}
function selectWall(id, y, wp = null) {
  wall = map.walls.get(id);
  if (!wall) return;
  stopY = y ?? wall.center[1];
  currentWaypoint = wp;
  el('building').value = wall.building;
  el('face').replaceChildren(...map.buildings.get(wall.building).walls.map(k => option(k.split('/walls/')[1], k)));
  el('face').value = id;
  el('name').value = doc.buildings[wall.building]?.name || '';
  el('district').value = doc.buildings[wall.building]?.district || '';
  el('coords').textContent = id + ' · XYZ ' + wall.center.map(n => n.toFixed(1)).join(', ');
  highlight.position.fromArray(wall.center).addScaledVector(new T.Vector3(...wall.normal), .12);
  highlight.lookAt(highlight.position.clone().add(new T.Vector3(...wall.normal)));
  highlight.scale.set(wall.width, wall.height, 1);
  drawMap();
  render();
}
function inspect(id) {
  selectWall(id);
  fitWall(wall);
}
function recorded(n) {
  if (!reference || !Number.isInteger(n) || !reference.waypoints[n - 1]) throw Error('Choose a waypoint in the imported recording.');
  const picked = pickRecordedWall(map, world.buildingMesh, reference.waypoints[n - 1]);
  return {
    wall: picked.wall.id,
    y: picked.y,
    waypoint: n,
    geometry: [picked.wall.center, picked.wall.normal, picked.wall.width, picked.wall.height]
  };
}
function showRecorded(n) {
  const stop = recorded(n);
  loadRoute('reference');
  const time = reference.waypoints.slice(0, n - 1).reduce((s, p) => s + p.duration, 0);
  replay.seek(time);
  el('time').value = time / replay.getStatus().duration * 1000;
  el('elapsed').textContent = time.toFixed(1) + ' s';
  el('search').value = '';
  listBuildings();
  selectWall(stop.wall, stop.y, n);
}
function invalidate() {
  generated = null;
  el('source').options[1].disabled = true;
  el('exportRoute').disabled = true;
  if (el('source').value === 'generated') loadRoute('reference');
}
function showStops() {
  const active = doc.stops[editingStop];
  el('editStop').hidden = !active;
  if (active) {
    el('distance').value = active.distance ?? 1;
    el('seconds').value = active.seconds ?? 2;
    el('moveUp').disabled = editingStop === 0;
    el('moveDown').disabled = editingStop === doc.stops.length - 1;
  }
  drawSigns();
  el('stops').replaceChildren();
  doc.stops.forEach((s, i) => {
    const li = document.createElement('li'),
      choose = document.createElement('button'),
      remove = document.createElement('button');
    choose.textContent = name(map.walls.get(s.wall).building) + (s.waypoint ? ' · WP ' + s.waypoint : '');
    choose.onclick = () => {
      editingStop = i;
      showStops();
      el('search').value = '';
      listBuildings();
      inspect(s.wall);
      selectWall(s.wall, s.y, s.waypoint);
    };
    remove.textContent = 'Remove';
    remove.onclick = () => {
      editingStop = null;
      doc.stops.splice(i, 1);
      invalidate();
      persist();
      showStops();
    };
    li.append(choose, remove);
    el('stops').append(li);
  });
}
function validate(d) {
  resolveStops(map, d);
  if (!d.buildings || typeof d.buildings !== 'object') throw Error('Missing building annotations.');
  for (const [id, b] of Object.entries(d.buildings)) if (!map.buildings.has(id) || typeof b?.name !== 'string' || typeof b.district !== 'string') throw Error('Invalid building annotation: ' + id);
  if (d.recording) replay.importJSON(JSON.stringify(d.recording));
  const endpoints = d.endpoints || {};
  for (const n of Object.values(endpoints)) if (!Number.isInteger(n) || !d.recording?.waypoints[n - 1]) throw Error('Invalid recorded endpoint.');
  return {
    layout,
    version: 1,
    stops: d.stops,
    buildings: d.buildings,
    endpoints
  };
}
function download(file, content) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], {
    type: 'application/json'
  }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
act('search', () => {
  listBuildings();
  if (el('building').value) inspect(map.buildings.get(el('building').value).walls[0]);
}, 'oninput');
act('building', () => inspect(map.buildings.get(el('building').value).walls[0]), 'onchange');
act('face', () => inspect(el('face').value), 'onchange');
el('plan').onclick = e => {
  const canvas = e.currentTarget,
    scale = mapZoom * Math.min(canvas.clientWidth, canvas.clientHeight) / (2 * radius + 12);
  const x = mapX + (e.offsetX - canvas.clientWidth / 2) / scale,
    z = mapZ + (e.offsetY - canvas.clientHeight / 2) / scale;
  for (const b of map.buildings.values()) for (const p of b.pieces) {
    const dx = x - p.x,
      dz = z - p.z,
      c = Math.cos(p.ry),
      s = Math.sin(p.ry);
    if (Math.abs(dx * c - dz * s) <= p.w / 2 && Math.abs(dx * s + dz * c) <= p.d / 2) {
      el('search').value = '';
      listBuildings();
      inspect(b.walls[0]);
      return;
    }
  }
};
function zoom(factor) {
  mapZoom = T.MathUtils.clamp(mapZoom * factor, 1, 22);
  if (wall) {
    mapX = wall.center[0];
    mapZ = wall.center[2];
  }
  if (mapZoom === 1) {
    mapX = 0;
    mapZ = 0;
  }
  drawMap();
}
el('zoomIn').onclick = () => zoom(1.8);
el('zoomOut').onclick = () => zoom(1 / 1.8);
el('fit').onclick = () => zoom(0);
el('plan').onkeydown = e => {
  const step = radius * .15 / mapZoom;
  if (e.key === 'ArrowLeft') mapX -= step;else if (e.key === 'ArrowRight') mapX += step;else if (e.key === 'ArrowUp') mapZ -= step;else if (e.key === 'ArrowDown') mapZ += step;else return;
  e.preventDefault();
  drawMap();
};
el('scene').addEventListener('click', event => {
  if (wasCameraDrag()) return;
  const rect = el('scene').getBoundingClientRect();
  const ray = new T.Raycaster();
  ray.setFromCamera({
    x: (event.clientX - rect.left) / rect.width * 2 - 1,
    y: 1 - (event.clientY - rect.top) / rect.height * 2
  }, camera);
  const hit = ray.intersectObject(world.buildingMesh)[0];
  if (!hit || Math.abs(hit.face.normal.y) > .1) return;
  const n = hit.face.normal;
  const face = n.x > 0 ? 'right' : n.x < 0 ? 'left' : n.z > 0 ? 'front' : 'back';
  const picked = map.instances[hit.instanceId]?.[face];
  if (!picked) return;
  el('search').value = '';
  listBuildings();
  selectWall(picked.id, hit.point.y);
});
act('identify', () => showRecorded(Number(el('waypoint').value)));
act('save', () => {
  doc.buildings[wall.building] = {
    name: el('name').value.trim(),
    district: el('district').value.trim()
  };
  persist();
  listBuildings();
  showStops();
  drawMap();
  report('Building saved.');
});
act('add', () => {
  doc.stops.push({
    wall: wall.id,
    y: stopY,
    waypoint: currentWaypoint,
    geometry: [wall.center, wall.normal, wall.width, wall.height]
  });
  invalidate();
  persist();
  showStops();
});
for (const id of ['entry', 'exit']) act(id, () => {
  const n = Number(el(id).value);
  if (el(id).value && (!Number.isInteger(n) || !reference?.waypoints[n - 1])) throw Error('Choose a waypoint from the recording.');
  doc.endpoints ||= {};
  if (n) doc.endpoints[id] = n;else delete doc.endpoints[id];
  invalidate();
  persist();
}, 'onchange');
act('updateStop', () => {
  const stop = doc.stops[editingStop];
  if (!stop || !el('distance').reportValidity() || !el('seconds').reportValidity()) return;
  stop.distance = Number(el('distance').value) || 1;
  stop.seconds = Number(el('seconds').value) || 2;
  invalidate();
  persist();
  showStops();
  report('Stop settings saved. Generate a preview to see the change.');
});
for (const [id, step] of [['moveUp', -1], ['moveDown', 1]]) act(id, () => {
  const i = editingStop,
    j = i + step;
  if (i === null || j < 0 || j >= doc.stops.length) return;
  [doc.stops[i], doc.stops[j]] = [doc.stops[j], doc.stops[i]];
  editingStop = j;
  invalidate();
  persist();
  showStops();
});
act('generate', () => {
  const endpoint = id => {
    if (!el(id).value) return null;
    const n = Number(el(id).value);
    if (!Number.isInteger(n) || !reference?.waypoints[n - 1]) throw Error('Choose a valid ' + id + ' waypoint from the recording.');
    return reference.waypoints[n - 1];
  };
  generated = generateRoute(doc.stops, map, data.buildingBoxes, endpoint('entry'), endpoint('exit'));
  el('source').options[1].disabled = false;
  el('exportRoute').disabled = false;
  loadRoute('generated');
  report('Preview ready. Scroll over the camera view or use the timeline.');
});
act('source', () => loadRoute(el('source').value), 'onchange');
el('time').oninput = scrub;
el('scene').addEventListener('wheel', e => {
  e.preventDefault();
  if (mode !== 'route') {
    setMode('free');
    camera.translateZ(Math.sign(e.deltaY) * Math.min(15, Math.abs(e.deltaY) * .07));
    render();
    return;
  }
  el('time').value = Number(el('time').value) + Math.sign(e.deltaY) * 25;
  scrub();
}, {
  passive: false
});
act('exportRoute', () => download(city.id + '-preview.json', generated));
act('exportMap', () => download(city.id + '-map.json', {
  ...doc,
  recording: reference,
  catalog: [...map.buildings.values()],
  walls: [...map.walls.values()]
}));
act('recording', async () => {
  const route = JSON.parse(await el('recording').files[0].text());
  replay.importJSON(JSON.stringify(route));
  reference = route;
  el('source').options[0].disabled = false;
  invalidate();
  doc.endpoints = {};
  el('entry').value = '';
  el('exit').value = '';
  doc.stops.forEach(s => s.waypoint = null);
  currentWaypoint = null;
  persist();
  loadRoute('reference');
  showStops();
  report('Recording imported.');
}, 'onchange');
act('importMap', async () => {
  const payload = JSON.parse(await el('importMap').files[0].text());
  doc = validate(payload);
  reference = payload.recording || null;
  invalidate();
  el('entry').value = '';
  el('exit').value = '';
  persist();
  initialize();
  report('Map imported.');
}, 'onchange');
function initialize() {
  for (const [key,annotation] of Object.entries(data.districtBuildings || {})) {
    const id = layout + '/buildings/' + key;
    doc.buildings[id] ??= {...annotation};
  }
  editingStop = null;
  for (const id of ['entry', 'exit']) el(id).value = doc.endpoints?.[id] || '';
  el('source').options[0].disabled = !reference;
  el('exportRoute').disabled = !generated;
  listBuildings();
  showStops();
  if (reference) loadRoute('reference');
  const first = doc.stops[0];
  if (first) {
    inspect(first.wall);
    selectWall(first.wall, first.y, first.waypoint);
  } else if (map.buildings.size) inspect(map.buildings.values().next().value.walls[0]);
}
try {
  if (city.id === 'legacy') {
    flyover = await (await fetch('district-flyover.json')).json();
    el('source').add(new Option('District flyover','flyover'));
    reference = await (await fetch('about-replay.json')).json();
    doc = validate(await (await fetch('about-map.json')).json());
    for (const stop of doc.stops) {
      if (recorded(stop.waypoint).wall !== stop.wall) throw Error('Recorded view changed at waypoint ' + stop.waypoint);
    }
  }
  const saved = localStorage.getItem(storage);
  let draftWarning='';
  if (saved) {
    try {
      const payload = JSON.parse(saved);
      doc = validate(payload);
      reference = payload.recording || null;
    } catch (error) {
      if(city.id!=='legacy' || storage!==originalStorage)throw error;
      // Keep the original draft intact if it references a redeveloped parcel.
      storage=revisedStorage;
      draftWarning=' · Earlier draft retained separately: '+error.message;
    }
  }
  initialize();
  if (city.id === 'legacy' && !saved) showRecorded(7);
  if(flyover && new URLSearchParams(location.search).get('tour')==='districts')loadRoute('flyover');
  report(map.buildings.size + ' registered buildings · ' + map.walls.size + ' wall faces'+draftWarning);
} catch (e) {
  report(e.message);
}
new ResizeObserver(() => {
  render();
  drawMap();
}).observe(el('scene'));

// Authoring controls render on demand. Refresh the live streets while the preview is visible.
if (data.streetRoutes && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let previous=performance.now();
  renderer.setAnimationLoop(now=>{
    if(document.hidden || now-previous<50)return;
    world.update(Math.min((now-previous)/1000,.12));
    previous=now;
    renderer.render(scene,camera);
  });
}
