import * as T from "../map/vendor/three.js";
import { shopDetail, servicePipes, roofMarket, roofServices } from "./megacity-market.js";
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
export function neighborhoods({ buildings, lanes, crossing }) {
  const group = new T.Group(),
    streetsGroup = new T.Group(),
    expansion = new T.Group();
  const details = new T.Group(),
    trim = batch(details);
  details.name = "Second Street";
  expansion.add(details);
  streetsGroup.add(expansion);
  if (crossing) landingBridge(expansion, crossing);
  // Keep geometry local so street-level views can cull the other banks.
  const tiles = new Map();
  function tile(p, extension) {
    const key = Math.floor(p.x / 2400) + 64 * Math.floor(p.z / 2400) + (extension ? 4096 : 0);
    if (!tiles.has(key)) tiles.set(key, batch(extension ? expansion : streetsGroup));
    return tiles.get(key);
  }
  for (const { a, b, width, upper, extension } of lanes) {
    const streets = tile(a, extension);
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
  for (const b of buildings) {
    if (!b.landing) continue;
    const streets = tile(b, true),
      p = b.landing;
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
      shopDetail(trim, b, point, end, angle);
      if (b.style < 0.53 && b.h <= 80 && b.w >= 22 && b.d >= 21) roofMarket(trim, b);
    }
    if (b.style > 0.84) {
      const [u, h, v] = point(end - 4, 0);
      streets.box(u, b.foot, v, 4, h - b.foot + 3, 4, b.angle, [0x1a353d, 0xc28d62], 3);
      streets.box(u, h + 3, v, 4.4, 1, 4.4, b.angle, [0xc6875a, 0xffc978]);
    }
  }
  trim.finish();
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
  for (const draw of tiles.values()) draw.finish();
  tiles.clear();
  const geometry = new T.BoxGeometry(),
    chunks = new Map();
  const material = new T.ShaderMaterial({
    vertexShader: `
     varying vec3 local,size,n,ink;
     varying float dist;
     void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       local=position;
       size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       n=normal;
       ink=instanceColor;
       dist=distance(p.xyz,cameraPosition);
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `
     varying vec3 local,size,n,ink;
     varying float dist;
     void main(){
       vec2 uv=(abs(n.x)>.5?local.zy:abs(n.y)>.5?local.xz:local.xy)+.5;
       vec2 pixels=max(fwidth(uv),vec2(.00001));
       vec2 edge=min(uv,1.-uv)/pixels;
       float trace=1.-smoothstep(.3,1.18,min(edge.x,edge.y));
       vec3 col=ink*(.038+.065*max(n.y,0.)+.017*n.x-.012*n.z);
       if(abs(n.y)<.5){
         vec2 m=uv*vec2(abs(n.x)>.5?size.z:size.x,size.y);
         vec2 bay=m/vec2(3.6,4.2);
         float room=fract(sin(dot(floor(bay),vec2(15.7,31.2)))*335.19);
         vec2 f=fract(bay);
         float strip=step(.12,f.x)*step(f.x,.85)*step(.32,f.y)*step(f.y,.74);
         float fade=1.-smoothstep(.08,.62,fwidth(bay.y));
         col+=mix(ink,vec3(1.,.58,.24),step(.82,room))*strip*fade*(.06+.45*step(.67,room));
         col*=.52+.48*uv.y;
       }
       col=mix(col,ink*.74,trace*(1.-smoothstep(700.,5100.,dist)));
       float aerial=smoothstep(1100.,5500.,cameraPosition.y);
       vec3 fade=mix(col,vec3(.003,.01,.014),smoothstep(1100.,9700.,dist)*.89);
       gl_FragColor=vec4(mix(fade,ink*(.39+.38*trace),aerial),1.);
       #include <colorspace_fragment>
     }`,
  });
  const temp = new T.Object3D();
  for (const b of buildings) {
    const { x, y, z, w, d, angle, foot, h, style, kind } = b;
    const key = Math.floor(x / 1500) + 100 * Math.floor(z / 1500) + (b.extension ? 4096 : 0);
    if (!chunks.has(key)) chunks.set(key, []);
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
    function box(u, base, v, width, height, depth, color) {
      temp.rotation.y = -angle;
      temp.position.set(
        x + u * Math.cos(angle) - v * Math.sin(angle),
        base + height / 2,
        z + u * Math.sin(angle) + v * Math.cos(angle),
      );
      temp.scale.set(width, height, depth);
      temp.updateMatrix();
      chunk.push({ matrix: temp.matrix.clone(), color });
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
  for (const [key, chunk] of chunks) {
    const mesh = new T.InstancedMesh(geometry, material, chunk.length);
    const color = new T.Color();
    for (const [i, { matrix, color: hex }] of chunk.entries()) {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(hex));
    }
    mesh.userData.expansion = key > 2048;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  function showExpansion(visible) {
    expansion.visible = visible;
    for (const mesh of group.children) if (mesh.userData.expansion) mesh.visible = visible;
  }
  function showDetails(visible) {
    details.visible = services.visible = visible;
  }
  return { group, streetsGroup, showExpansion, showDetails };
}
