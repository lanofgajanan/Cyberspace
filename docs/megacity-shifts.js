import * as T from "../map/vendor/three.js";
import { officeShift, marketShift } from "../js/megacity-light.js";
import { towers, street } from "./megacity-models.js";

// Twelve panels carry all three towers' office windows. Each tenant keeps a
// different number of late floors. The original unlit skin remains underneath.
export function officeWindows(offices) {
  const xyz = [],
    uv = [];
  for (const [i, a] of towers.entries()) {
    const c = Math.cos(a),
      s = Math.sin(a),
      h = [920, 702, 778][i];
    for (const side of [-1, 1])
      for (const axis of [0, 1]) {
        const width = axis ? 139 : 176;
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          const x = 520 + (axis ? (u - 0.5) * width : side * 71.85);
          const z = axis ? side * 90.35 : (u - 0.5) * width;
          xyz.push(x * c - z * s, street + 34 + v * (h - 38), x * s + z * c);
          uv.push((u * width) / 6 + 45 * i + 112 * axis + 230 * side, (v * (h - 38)) / 5);
        }
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { officeShift },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `varying vec2 bay;
      void main(){bay=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 bay;
      uniform float officeShift;
      float hash(vec2 id){return fract(sin(dot(id,vec2(37.2,91.4)))*15362.4);}
      void main(){
        vec2 cell=floor(bay);
        float tenant=hash(vec2(floor(cell.x/5.),cell.y));
        float desk=hash(cell);
        float openLevel=.69*tenant+.26*desk;
        float occupied=smoothstep(openLevel,openLevel+.08,officeShift);
        vec2 mask=abs(fract(bay)-.5);
        float glass=step(mask.x,.41)*step(mask.y,.20);
        float shade=mix(glass,.31,smoothstep(.45,1.45,fwidth(bay.y)));
        vec3 tint=mix(vec3(.32,.81,.94),vec3(1.,.64,.31),step(.86,desk));
        gl_FragColor=vec4(tint,shade*occupied*(.38+.44*tenant)*(1.-smoothstep(2300.,5700.,length(cameraPosition))));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.name = "Office shifts";
  offices.add(mesh);
}

// Tiny faceted figures stand in pairs by counters or wait for a drink.
// One instanced draw for the market, with a separate arrival time per guest.
export function marketVisitors() {
  const guests = [];
  function queue(point, end, angle, seed) {
    if (end < 8) return;
    for (const [i, [u, v]] of [
      [4.6, -2.24],
      [5.6, -2.6],
      [5.35, 2.5],
      [6.45, -2.1],
      [7.75, 0.88],
    ].entries()) {
      const variation = (seed * 17 + i * 0.37) % 1;
      guests.push({
        p: point(end - u, v + 0.19 * variation),
        a: angle + (variation - 0.5) * 0.8,
        threshold: i * 0.17 + 0.12 * variation,
        scale: 0.92 + 0.17 * variation,
      });
    }
  }
  function finish(parent) {
    if (!guests.length) return;
    const cube = new T.BoxGeometry().toNonIndexed();
    const pos = [],
      color = [];
    function part(x, y, z, w, h, d, hex) {
      const c = new T.Color(hex),
        v = cube.attributes.position;
      for (let i = 0; i < v.count; i++) {
        pos.push(x + w * v.getX(i), y + h * v.getY(i), z + d * v.getZ(i));
        color.push(c.r, c.g, c.b);
      }
    }
    for (const side of [-1, 1]) {
      part(0, 0.41, 0.112 * side, 0.19, 0.82, 0.15, 0x436c78);
      part(0.07, 1.14, 0.253 * side, 0.14, 0.45, 0.09, 0x518b96);
      part(0.15, 0.97, 0.25 * side, 0.26, 0.1, 0.09, 0x7cc5c6);
    }
    part(0, 1.03, 0, 0.29, 0.67, 0.41, 0x38747b);
    part(0, 1.39, 0, 0.32, 0.085, 0.45, 0xffbd74);
    part(0.025, 1.58, 0, 0.26, 0.3, 0.25, 0x85a8ab);
    part(0.014, 1.72, 0, 0.29, 0.09, 0.29, 0x254c57);
    part(0.158, 1.62, 0, 0.019, 0.048, 0.24, 0xaffaf7);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    geometry.setAttribute(
      "arrival",
      new T.InstancedBufferAttribute(
        Float32Array.from(guests, (g) => g.threshold),
        1,
      ),
    );
    const material = new T.ShaderMaterial({
      vertexColors: true,
      uniforms: { marketShift },
      transparent: true,
      vertexShader: `attribute float arrival;
      uniform float marketShift;
      varying vec4 tint;
      void main(){
        float presence=smoothstep(arrival,arrival+.12,marketShift);
        tint=vec4(color*mix(vec3(.65,1.,1.),vec3(1.6,.65,.34),step(.52,fract(arrival*27.))),presence);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec4 tint;
      void main(){if(tint.a<.01)discard;gl_FragColor=tint;
        #include <colorspace_fragment>
      }`,
    });
    const crowd = new T.InstancedMesh(geometry, material, guests.length);
    crowd.name = "Night market";
    const pose = new T.Object3D();
    guests.forEach(({ p, a, scale }, i) => {
      pose.rotation.y = -a;
      pose.position.set(...p);
      pose.scale.setScalar(scale);
      pose.updateMatrix();
      crowd.setMatrixAt(i, pose.matrix);
    });
    parent.add(crowd);
  }
  return { queue, finish };
}
