import * as T from "../map/vendor/three.js";
import { batch } from "./megacity-models.js";

// One reusable box per piece. Subdivide the draw list spatially so a cab
// looking up a street doesn't submit both ends of the whole valley.
export function neighborhoods({ buildings, lanes }) {
  const group = new T.Group(),
    streetsGroup = new T.Group(),
    streets = batch(streetsGroup);
  for (const { a, b, width } of lanes) {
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
  }
  streets.finish();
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
    const key = Math.floor(x / 1000) + 100 * Math.floor(z / 1000);
    if (!chunks.has(key)) chunks.set(key, []);
    const chunk = chunks.get(key);
    const warm = kind === "west" || (kind !== "north" && style < 0.31);
    const col = warm ? (style < 0.2 ? 0xe1aa78 : 0xb29b88) : style < 0.58 ? 0x8bbbc7 : 0x71a8aa;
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
    const split = h > 66 && style < 0.63;
    box(0, foot, 0, w, y - foot + (split ? h * 0.42 : h), d, col);
    if (split) box(w * 0.06, y + h * 0.42, 0, w * 0.7, h * 0.58, d * 0.8, col);
    if (style > 0.53 || h > 80) box(-w * 0.12, y + h, d * 0.07, w * 0.28, h > 80 ? 7 : 3, d * 0.45, 0x668789);
    if (h > 100) box(0, y + 12, 0, w + 1, 3, d + 1, 0xffc580);
  }
  for (const chunk of chunks.values()) {
    const mesh = new T.InstancedMesh(geometry, material, chunk.length);
    const color = new T.Color();
    for (const [i, { matrix, color: hex }] of chunk.entries()) {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(hex));
    }
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return { group, streetsGroup };
}
