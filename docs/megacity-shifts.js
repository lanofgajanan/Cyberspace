import * as T from "../map/vendor/three.js";
import { officeShift, marketShift, ambientTime, cityLight } from "../js/megacity-light.js";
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
      uniforms: { officeShift, ambientTime },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `varying vec2 bay;
      void main(){bay=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 bay;
      uniform float officeShift,ambientTime;
      float hash(vec2 id){return fract(sin(dot(id,vec2(37.2,91.4)))*15362.4);}
      void main(){
        vec2 cell=floor(bay);
        float tenant=hash(vec2(floor(cell.x/5.),cell.y));
        float desk=hash(cell);
        float openLevel=.69*tenant+.26*desk;
        // Adjoining offices share a switch. Overnight cleaners work their
        // way up each tower, leaving a short band of lit rooms behind.
        float cycle=fract(ambientTime*(.021+.041*desk)+17.*tenant);
        float switchOn=smoothstep(.02,.08,cycle)*(1.-smoothstep(.52,.59,cycle));
        float occupied=smoothstep(openLevel,openLevel+.08,officeShift+.22*(switchOn-.5));
        float sweep=fract((ambientTime*.87-cell.y)/43.+floor(cell.x/40.)*.29);
        float service=smoothstep(.01,.04,sweep)*(1.-smoothstep(.12,.16,sweep));
        occupied=max(occupied,service*step(.36,tenant)*smoothstep(0.,.18,officeShift));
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

// A single point batch keeps the skyline legible from the overview.
// Nearby towers share a slow pulse, with a small offset between roofs.
export function rooftopSignals(buildings) {
  const positions = [],
    extra = [];
  for (const { x, y, z, h, w, d, angle, kind, extension } of buildings) {
    if (h < 160 || kind === "works" || (x > 9500 && Math.abs(z) < 4100)) continue;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    (extension ? extra : positions).push(
      x - 0.12 * w * c - 0.07 * d * s,
      y + h + 8,
      z - 0.12 * w * s + 0.07 * d * c,
    );
  }
  for (const [i, a] of towers.entries()) {
    const x = 520 * Math.cos(a),
      z = 520 * Math.sin(a);
    for (const side of [-1, 1])
      positions.push(
        x + side * 24 * Math.cos(a),
        street + [1010, 810, 824][i] + 1,
        z + side * 24 * Math.sin(a),
      );
  }
  // Keep expansion signals at the end so the study can hide them in one draw range.
  const baseCount = positions.length / 3;
  positions.push(...extra);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const colors = [];
  for (let i = 0; i < positions.length; i += 3) colors.push(1, positions[i + 1] > 950 ? 0.44 : 0.19, 0.065);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const pixelRatio = { value: 1 };
  const signals = new T.Points(
    geometry,
    new T.ShaderMaterial({
      vertexColors: true,
      uniforms: { ambientTime, cityLight, pixelRatio },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float ambientTime,cityLight,pixelRatio;
      varying float pulse,night,distant;
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        tint=color;
        float offset=dot(position.xz,vec2(.00061,.00043))+.001*position.y;
        float wave=.5+.5*cos(ambientTime*1.7+offset*6.283185);
        night=smoothstep(0.,.8,-cityLight);
        distant=smoothstep(9000.,30000.,-p.z);
        float local=1.-smoothstep(4600.,7900.,-p.z);
        float beat=pow(wave,5.);
        pulse=mix((.13+.87*beat)*local,.58+.78*beat,night);
        gl_Position=projectionMatrix*p;
        // Preserve the daytime footprint. At night the lens and its halo
        // have a minimum screen size even in the 32 km map view.
        float size=clamp(11000./max(1.,-p.z),4.,14.);
        gl_PointSize=mix(size,pixelRatio*(10.+1.7*size+beat*2.-5.*distant),night);
      }`,
      fragmentShader: `
      varying float pulse,night,distant;
      varying vec3 tint;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float d=dot(uv,uv);
        float lamp=exp(-21.*d);
        float core=exp(-125.*d);
        float halo=max(0.,exp(-14.*d)-.031);
        vec3 dayColor=tint+vec3(0.,.54*lamp*lamp,0.);
        vec3 nightColor=mix(vec3(1.,.038,.004),vec3(1.,.66,.27),core);
        float opacity=mix(lamp,1.55*core+(.41-.12*distant)*halo,night);
        gl_FragColor=vec4(mix(dayColor,nightColor,night),min(1.,pulse*opacity));
        #include <colorspace_fragment>
      }`,
    }),
  );
  signals.name = "Roof beacons";
  signals.userData.baseCount = baseCount;
  signals.onBeforeRender = (renderer) => {
    pixelRatio.value = renderer.getPixelRatio();
  };
  return signals;
}
