import { marketVisitors, rooftopSignals } from "./megacity-shifts.js";
import { cityLight } from "../js/megacity-light.js";
import * as T from "../map/vendor/three.js";
import { shopDetail, servicePipes, roofMarket, roofServices } from "./megacity-market.js";
import { lightBank } from "./megacity-effects.js";
import { streetStream } from "./megacity-stream.js";
import { batch } from "./megacity-models.js";
import { landingBridge } from "./megacity-crossing.js";

// The old hill market has a continuous row of canopies along Second Street.
// Keep the fine trim local, so a distant station doesn't submit these bays.
const market = (p) => Math.hypot(p.x + 3970, p.z + 615) < 330;
const steel = [0x142f39, 0x77a7b2];
function shop(draw, b, point, end, angle) {
  const ink = b.style > 0.51 ? [0xac5c31, 0xffbb72] : [0x307079, 0x91e6e4];
  function box(u, v, h, w, d, height, palette) {
    const [x, y, z] = point(u, v);
    draw.box(x, y + h, z, w, height, d, angle, palette);
  }
  box(end - 1, 0, 0, 2.8, 7, 4.3, steel);
  box(end - 2.5, 0, 0, 0.25, 2.8, 3.3, [0x0a171a, 0x97d3cf]);
  box(end - 3, 0, 3.55, 3.4, 8, 0.24, ink);
  for (const sign of [-1, 1]) {
    box(end - 2.6, sign * 2.35, 0.8, 0.25, 1.55, 2.15, ink);
    for (let u = 3; u < end - 6.9; u += 4) box(u, sign * 1.55, 0, 0.09, 0.09, 1, steel);
    const a = point(2.6, sign * 1.55),
      c = point(end - 6.9, sign * 1.55);
    box(end - 6.9, sign * 1.55, 0, 0.09, 0.09, 1, steel);
    draw.line([a[0], a[1] + 1, a[2]], [c[0], c[1] + 1, c[2]], 0xb5e5d8);
  }
}

// One reusable box per piece. Subdivide the draw list spatially so a cab
// looking up a street doesn't submit both ends of the whole valley.
export function neighborhoods({ buildings, lanes, crossing }, progressive = false) {
  const group = new T.Group(),
    streetsGroup = new T.Group(),
    expansion = new T.Group();
  const lights = lightBank();
  const visitors = marketVisitors();
  const details = new T.Group(),
    trim = batch(details);
  details.name = "Second Street";
  expansion.add(details);
  streetsGroup.add(expansion);
  const bridge = crossing && landingBridge(expansion, crossing);
  function lane(streets, { a, b, width, upper }) {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const dx = (b.x - a.x) / length,
      dz = (b.z - a.z) / length;
    const p = (pt, s, along) => [
      pt.x - (s * width * dz) / 2 + along * dx,
      pt.y,
      pt.z + (s * width * dx) / 2 + along * dz,
    ];
    const l = p(a, -1, -0.6),
      r = p(a, 1, -0.6),
      u = p(b, -1, 0.6),
      v = p(b, 1, 0.6);
    streets.quad(l, r, v, u, 0x14272d);
    streets.line(l, u, 0x587d82);
    streets.line(r, v, 0x587d82);
    if (upper) {
      const edge = (q, side, rise = 0, along = 0) => [
        q.x - dz * side * 2.6 + dx * along,
        q.y + 21 + rise,
        q.z + dx * side * 2.6 + dz * along,
      ];
      if (market(a)) servicePipes(trim, a, b, edge, Math.atan2(dz, dx));
      streets.quad(edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1), 0x38565f);
      for (const sign of [-1, 1]) {
        streets.line(edge(a, sign), edge(b, sign), 0x8eddd7);
        streets.quad(edge(a, sign), edge(a, sign, -0.82), edge(b, sign, -0.82), edge(b, sign), 0x27454d);
        if (market(a)) {
          // Short handrails leave the center of each bay open to a landing.
          for (const dir of [-1, 1]) {
            const q = dir === 1 ? a : b;
            const u = dir * Math.max(0, length * 0.5 - 1.9);
            streets.line(edge(q, sign, 1), edge(q, sign, 1, u), 0xabe0dc);
            streets.line(edge(q, sign, 1, u), edge(q, sign, 0, u), 0x82a8af);
          }
          streets.box(...edge(a, sign, -1), 0.17, 2.1, 0.17, 0, steel);
        }
      }
      // Portal frames leave the ordinary street open between the legs.
      if (Math.floor(a.x / 48) !== Math.floor(b.x / 48) || Math.floor(a.z / 48) !== Math.floor(b.z / 48)) {
        for (const sign of [-1, 1]) {
          const q = p(a, sign, 0);
          streets.line(q, edge(a, sign), 0x618c95);
          if (market(a)) {
            const angle = Math.atan2(dz, dx);
            streets.box(...q, 1, 20.2, 1, angle, steel);
            if (sign === 1) streets.box(a.x, a.y + 19.4, a.z, 1.3, 1, width + 1, angle, steel);
          }
          streets.line([q[0], q[1] + 16, q[2]], edge(a, sign), 0x86c1bd);
        }
      }
    }
  }
  // Catwalks connect the front door to the upper street at the same height.
  // Each landing is tied to its actual frontage, including on bends.
  function landing(streets, b) {
    const p = b.landing;
    const x = b.x - p.x,
      z = b.z - p.z,
      len = Math.hypot(x, z);
    const dx = x / len,
      dz = z / len;
    const point = (u, v) => [p.x + u * dx - v * dz, p.y + 0.15, p.z + u * dz + v * dx];
    const end = len - b.d / 2 + 1;
    streets.quad(point(0, -1.6), point(0, 1.6), point(end, 1.6), point(end, -1.6), 0x3f5458);
    for (const sign of [-1, 1]) streets.line(point(0, sign * 1.6), point(end, sign * 1.6), 0xbcd2bc);
    if (market(b) && b.style <= 0.84) {
      const angle = Math.atan2(dz, dx);
      shop(streets, b, point, end, angle);
      visitors.queue(point, end, angle, b.style);
      shopDetail(trim, b, point, end, angle, lights.emit);
      if (b.style < 0.53 && b.h <= 80 && b.w >= 22 && b.d >= 21) roofMarket(trim, b, lights.emit);
    }
    if (b.style > 0.84) {
      const [u, h, v] = point(end - 4, 0);
      streets.box(u, b.foot, v, 4, h - b.foot + 3, 4, b.angle, [0x1a353d, 0xc28d62], 3);
      streets.box(u, h + 3, v, 4.4, 1, 4.4, b.angle, [0xc6875a, 0xffc978]);
    }
  }
  // Keep all fine market geometry together, including the supporting
  // lanes. This also keeps the comparison toggle independent of streaming.
  const fronts = batch(expansion);
  const queuedLanes = [],
    queuedLandings = [];
  for (const l of lanes) {
    if (l.upper && market(l.a)) lane(fronts, l);
    else queuedLanes.push(l);
  }
  for (const b of buildings) {
    if (!b.landing) continue;
    if (market(b)) landing(fronts, b);
    else queuedLandings.push(b);
  }
  fronts.finish();
  trim.finish();
  const setLights = lights.finish(details);
  visitors.finish(details);
  const stream = streetStream(queuedLanes, queuedLandings, (tile, onLines) => {
    const layer = tile.extension ? expansion : streetsGroup;
    const streets = batch(layer);
    for (const l of tile.lanes) lane(streets, l);
    for (const b of tile.landings) landing(streets, b);
    const lines = streets.finish();
    onLines?.(lines);
  });
  if (!progressive) stream.finish();
  const services = new T.Group(),
    roofs = batch(services);
  services.name = "District rooftops";
  streetsGroup.add(services);
  for (const b of buildings) {
    if (b.w < 24 || b.d < 20 || b.landing) continue;
    if (
      b.kind === "works"
        ? b.style < 0.06
        : b.h >= 90 && (b.kind === "north" || b.kind === "avenue" || b.style < 0.16)
    )
      roofServices(roofs, b);
  }
  roofs.finish();
  const signals = rooftopSignals(buildings);
  streetsGroup.add(signals);
  const geometry = new T.BoxGeometry(),
    chunks = new Map();
  const uniforms = { cityLight, scan: { value: false }, interior: { value: false }, clock: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
     attribute float scheduled;
     varying vec3 local,size,n,ink,viewRay;
     varying float dist,clockWeight,block;
     void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       clockWeight=scheduled;
       block=fract(dot(instanceMatrix[3].xz,vec2(.073,.117)));
       local=position;
       size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       n=normal;
       ink=instanceColor;
       viewRay=(p.xyz-cameraPosition)*mat3(instanceMatrix)/size;
       dist=distance(p.xyz,cameraPosition);
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `
     uniform bool scan,interior;
     uniform float clock,cityLight;
     varying vec3 local,size,n,ink,viewRay;
     varying float dist,clockWeight,block;
     void main(){
       vec2 uv=(abs(n.x)>.5?local.zy:abs(n.y)>.5?local.xz:local.xy)+.5;
       vec2 pixels=max(fwidth(uv),vec2(.00001));
       vec2 edge=min(uv,1.-uv)/pixels;
       float trace=1.-smoothstep(.3,1.18,min(edge.x,edge.y));
       float lightLevel=cityLight*clockWeight;
       float ambient=1.+lightLevel*(lightLevel>0.?1.45:.76);
       vec3 col=ambient*ink*(.038+.065*max(n.y,0.)+.017*n.x-.012*n.z);
       vec2 m=uv*(abs(n.x)>.5?size.zy:abs(n.y)>.5?size.xz:size.xy);
       if(abs(n.y)<.5){
         vec2 bay=m/vec2(3.6,4.2);
         float room=fract(sin(dot(floor(bay),vec2(15.7,31.2))+block*53.)*335.19);
         vec2 f=fract(bay);
         float strip=step(.12,f.x)*step(f.x,.85)*step(.32,f.y)*step(f.y,.74);
         float fade=1.-smoothstep(.08,.62,fwidth(bay.y));
         // Each window has a stable switch-on threshold. Apartment lights
         // fade independently at dusk without changing the original palette.
         float lit=step(.67,room);
         float evening=smoothstep(.55+.29*lightLevel,.64+.29*lightLevel,room);
         float occupied=mix(lit,evening,abs(lightLevel));
         // A small subset of apartments change state together in pairs.
         // Slow fades leave factories and the rift on independent power.
         float flatID=fract(dot(floor(bay/vec2(2.,1.)),vec2(.317,.723))+block);
         float phase=fract(clock*(.025+.029*flatID)+fract(37.*flatID));
         float visit=smoothstep(.01,.065,phase)*(1.-smoothstep(.44,.51,phase));
         occupied=mix(occupied,visit,clockWeight*step(.73,flatID)*(1.-.38*lightLevel));
         float intensity=(.06+.45*occupied)*(1.-.43*lightLevel);
         col+=mix(ink,vec3(1.,.58,.24),step(.82,room))*strip*fade*intensity;
         // Trace a shallow room from the window through its local bay.
         // Only the near facades use the recessed side walls and partitions.
         if(interior && strip>.5 && dist<390.){
           vec3 ray=normalize(abs(n.x)>.5?viewRay.zyx:viewRay);
           vec2 start=(f-vec2(.12,.32))/vec2(.73,.42);
           vec2 travel=ray.xy/max(.06,abs(ray.z))*vec2(1.1,1.7);
           vec2 side=(step(vec2(0.),travel)-start)/(travel+vec2(.00001));
           float t=clamp(min(side.x,side.y),0.,1.);
           vec2 back=start+travel*t;
           float divider=step(.46,back.x)*step(back.x,.50);
           float sill=step(back.y,.32)*step(.22,back.x)*step(back.x,.9);
           float shade=(t<1.?.51:1.12)*(1.-.7*max(divider,sill));
           // Independent depth planes for the desk, monitor and passing figure.
           vec2 desk=start+travel*.52;
           float furniture=step(.14,desk.x)*step(desk.x,.78)*step(.24,desk.y)*step(desk.y,.31);
           float monitor=step(.32,desk.x)*step(desk.x,.55)*step(.34,desk.y)*step(desk.y,.55);
           vec2 actor=start+travel*.74-vec2(fract(clock*.072+flatID)*1.6-.3,.57);
           float head=1.-smoothstep(.058,.072,length(actor*vec2(1.,.76)));
           float body=step(abs(actor.x),.078)*step(-.55,actor.y)*step(actor.y,-.08);
           float silhouette=max(head,body)*step(.74,t)*step(.79,flatID)*occupied;
           float obstruction=max(furniture,monitor)*step(.52,t);
           shade*=1.-.88*max(obstruction,silhouette);
           col*=mix(shade,1.,smoothstep(230.,390.,dist));
         }
         col*=.52+.48*uv.y;
       }
       col=mix(col,ink*.74,trace*(1.-smoothstep(700.,5100.,dist)));
       float aerial=smoothstep(1100.,5500.,cameraPosition.y);
       vec3 fade=mix(col,vec3(.003,.01,.014),smoothstep(1100.,9700.,dist)*.89);
       vec3 result=mix(fade,ink*(.39*(1.+.56*lightLevel)+.38*trace),aerial);
       if(scan){
         // A procedural point lattice in facade metres keeps the scan
         // attached to the building while the camera moves.
         float spacing=.27*exp2(clamp(floor(log2(max(dist,35.)/35.)),0.,8.));
         vec2 grid=m/spacing;
         vec2 dd=max(fwidth(grid),vec2(.001));
         float d=length((fract(grid)-.5)/dd);
         float point=1.-smoothstep(.55,1.25,d);
         float sweep=1.-smoothstep(0.,2.8,abs(mod(m.y-clock*7.,48.)-24.));
         float strength=max(trace*.88,point*(.42+.58*sweep));
         vec3 scanInk=mix(ink,vec3(.45,.99,1.),.46);
         result=mix(vec3(.002,.006,.009),scanInk*strength+result*.23,1.-.88*smoothstep(800.,9700.,dist));
       }
       gl_FragColor=vec4(result,1.);
       #include <colorspace_fragment>
     }`,
  });

  for (const b of buildings) {
    const { x, y, z, w, d, angle, foot, h, style, kind } = b;
    const key = Math.floor(x / 1500) + 100 * Math.floor(z / 1500) + (b.extension ? 4096 : 0);
    if (!chunks.has(key)) chunks.set(key, { transforms: [], colors: [], schedules: [] });
    const chunk = chunks.get(key);
    const warm = kind === "west" || (kind !== "north" && style < 0.31);
    const col =
      kind === "works"
        ? 0x85959a
        : warm
          ? style < 0.2
            ? 0xe1aa78
            : 0xb29b88
          : style < 0.58
            ? 0x8bbbc7
            : 0x71a8aa;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function box(u, base, v, width, height, depth, color) {
      // Column-major transform for a box aligned with its street.
      chunk.transforms.push(
        c * width,
        0,
        s * width,
        0,
        0,
        height,
        0,
        0,
        -s * depth,
        0,
        c * depth,
        0,
        x + u * c - v * s,
        base + height / 2,
        z + u * s + v * c,
        1,
      );
      chunk.colors.push(color);
      chunk.schedules.push(kind === "works" || (x > 9500 && Math.abs(z) < 4100) ? 0 : 1);
    }
    if (kind === "works") {
      box(0, foot, 0, w, y + h - foot, d, col);
      const bays = style > 0.45 ? 3 : 2;
      for (let j = 0; j < bays; j++)
        box(0, y + h, ((j - (bays - 1) / 2) * d) / bays, w * 0.86, 2.8, (d / bays) * 0.6, 0x567c82);
      box(w * 0.34, y + h, d * 0.33, 3, 6 + style * 15, 3, 0xad8263);
      continue;
    }
    if (b.landing) {
      box(0, b.landing.y - 1.1, 0, w + 1.2, 1.3, d + 1.2, style > 0.66 ? 0xffba77 : 0x98ddd9);
      if (style > 0.46 && w > 20) box(0, y + h - 3, 0, w + 0.5, 0.8, d + 0.5, 0x769da6);
    }
    const split = h > 66 && style < 0.63;
    box(0, foot, 0, w, y - foot + (split ? h * 0.42 : h), d, col);
    if (split) box(w * 0.06, y + h * 0.42, 0, w * 0.7, h * 0.58, d * 0.8, col);
    if (style > 0.53 || h > 80) box(-w * 0.12, y + h, d * 0.07, w * 0.28, h > 80 ? 7 : 3, d * 0.45, 0x668789);
    if (h > 100) box(0, y + 12, 0, w + 1, 3, d + 1, 0xffc580);
  }
  const color = new T.Color();
  for (const [key, { transforms, colors, schedules }] of chunks) {
    // Per-instance flags belong to this chunk. Reuse the unit cube buffers.
    const boxGeometry = new T.BufferGeometry();
    boxGeometry.index = geometry.index;
    boxGeometry.attributes = { ...geometry.attributes };
    boxGeometry.setAttribute("scheduled", new T.InstancedBufferAttribute(new Float32Array(schedules), 1));
    const mesh = new T.InstancedMesh(boxGeometry, material, colors.length);
    mesh.instanceMatrix.array.set(transforms);
    for (let i = 0; i < colors.length; i++) mesh.setColorAt(i, color.set(colors[i]));
    mesh.userData.expansion = key > 2048;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  function showExpansion(visible) {
    expansion.visible = visible;
    signals.geometry.setDrawRange(0, visible ? Infinity : signals.userData.baseCount);
    for (const mesh of group.children) if (mesh.userData.expansion) mesh.visible = visible;
  }
  function showDetails(visible, showSignals = visible) {
    signals.visible = showSignals;
    details.visible = services.visible = visible;
  }
  function quality(level, lidar) {
    bridge?.quality(level);
    setLights(level);
    uniforms.scan.value = lidar;
    uniforms.interior.value = level >= 3;
  }
  function tick(seconds) {
    uniforms.clock.value = seconds;
    bridge?.tick(seconds);
  }
  return { group, streetsGroup, showExpansion, showDetails, stream, quality, tick };
}
