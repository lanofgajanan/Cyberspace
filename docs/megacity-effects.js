import { cityLight } from "../js/megacity-light.js";
import * as T from "../map/vendor/three.js";
import { fracture } from "../js/cities/megacity-terrain.js";
import { towers } from "./megacity-models.js";

// Only authored light sources get halos. Depth testing keeps a wall between
// the camera and a sign opaque. Nothing brightens the background.
export function lightBank() {
  const positions = [],
    colors = [],
    diameters = [];
  function emit(p, hex, diameter) {
    positions.push(...p);
    colors.push(...new T.Color(hex).toArray());
    diameters.push(diameter);
  }
  function finish(parent) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute("diameter", new T.Float32BufferAttribute(diameters, 1));
    const strength = { value: 0 },
      viewport = { value: 1 };
    const material = new T.ShaderMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { strength, viewport, cityLight },
      vertexShader: `
        attribute float diameter;
        uniform float viewport;
        varying vec3 tint;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float pixels=diameter*viewport*projectionMatrix[1][1]/max(0.1,-2.*p.z);
          tint=color*smoothstep(1.,6.,pixels);
          gl_PointSize=clamp(pixels,1.,240.);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        uniform float strength,cityLight;
        varying vec3 tint;
        void main(){
          vec2 v=2.*gl_PointCoord-1.;
          float r=dot(v,v);
          float a=max(0.,exp(-4.8*r)-.009)+.3*exp(-26.*r);
          gl_FragColor=vec4(tint,a*strength*(1.-.55*cityLight));
          #include <colorspace_fragment>
        }`,
    });
    const lights = new T.Points(geometry, material);
    lights.name = "Local lights";
    lights.visible = false;
    lights.onBeforeRender = (renderer) => {
      viewport.value = renderer.domElement.height;
    };
    parent.add(lights);
    return (level) => {
      lights.visible = level >= 2;
      strength.value = level >= 3 ? 0.55 : 0.36;
    };
  }
  return { emit, finish };
}

// The same particle paths run at both high-end settings. More samples are
// shown in Cinematic. All movement is computed on the GPU from one clock.
function makeStreams(parent, clock) {
  const xyz = [],
    span = [],
    rgb = [];
  let seed = 37;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function column(x, y, z, width, height, speed, count, hex) {
    const c = new T.Color(hex);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2,
        r = width * Math.sqrt(rand());
      xyz.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
      span.push(height, speed * (0.75 + 0.5 * rand()), rand());
      rgb.push(c.r, c.g, c.b);
    }
  }
  for (const [i, a] of towers.entries()) {
    for (const side of [-1, 1])
      for (const v of [-70, 70]) {
        const x = side * 77,
          h = [920, 702, 778][i];
        column(
          (520 + x) * Math.cos(a) - v * Math.sin(a),
          260,
          (520 + x) * Math.sin(a) + v * Math.cos(a),
          3.1,
          h - 34,
          0.09,
          330,
          side === 1 ? 0x64e7f7 : 0xffb56b,
        );
      }
  }
  for (const z of [-2050, 3400]) {
    for (let j = -12; j <= 12; j++) {
      const at = z + 42 * j,
        [west, east] = fracture(at);
      if (east - west < 120) continue;
      const x = j % 2 ? west + 54 : east - 54;
      const lip = z > 0 ? 438 : 195;
      column(x, lip, at, 15, -1440, 0.052, 220, 0x71dfea);
      // Slow, widely scattered fragments mark the depth of the open channel.
      column((west + east) / 2, lip, at, (east - west) * 0.31, -1650, 0.013, 74, 0x336774);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute("flow", new T.Float32BufferAttribute(span, 3));
  const density = { value: 1 };
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { clock, density },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float clock,density;
      attribute vec3 flow;
      varying vec3 tint;
      void main(){
        float p=fract(flow.z+clock*flow.y);
        vec3 pos=position+vec3(0.,flow.x*p,0.);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(3000./max(1.,-mv.z),1.2,6.);
        float fade=smoothstep(0.,.06,p)*(1.-smoothstep(.58,1.,p))*(1.-smoothstep(4100.,8000.,-mv.z));
        tint=color*fade*step(fract(flow.z*491.),density);
      }`,
      fragmentShader: `
      varying vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,.83*(1.-smoothstep(.15,.5,r)));
        #include <colorspace_fragment>
      }`,
    }),
  );
  points.name = "Tower feeds and Fracture falls";
  points.frustumCulled = false;
  parent.add(points);
  return (level) => {
    points.visible = level >= 3;
    density.value = level === 4 ? 1 : 0.58;
  };
}

// Reconstruct fragments of a buried street against the western wall for
// a few seconds each minute. Follow the irregular lip of the actual rift.
function oldStreet(parent) {
  const lines = [];
  function segment(a, b) {
    lines.push(...a, ...b);
  }
  let prev;
  for (const [i, h] of [64, 90, 76, 116, 54, 78, 133, 97, 64, 83, 55, 78].entries()) {
    const z = 3200 + i * 36,
      x = fracture(z)[0] + 61,
      base = -124 + 12 * Math.floor(i / 3);
    const corner = (side, y, depth = 0) => [x - depth, base + y, z + side * 14];
    for (const side of [-1, 1]) {
      segment(corner(side, 0), corner(side, h));
      segment(corner(side, h), corner(side, h, 55));
    }
    for (let y = 0; y < h; y += 8) {
      for (const side of [-1, 1]) segment(corner(side, y), corner(side * 0.34, y));
    }
    segment(corner(-1, h), corner(1, h));
    // Aerials, roof tanks and projecting galleries survived the collapse.
    if (i % 3 === 0) {
      segment(corner(0.48, h), corner(0.48, h + 21));
      segment(corner(0.12, h + 18), corner(0.84, h + 18));
      segment(corner(0.31, h + 13), corner(0.65, h + 13));
    } else {
      segment(corner(-0.72, h), corner(-0.72, h + 7));
      segment(corner(-0.72, h + 7), corner(0.16, h + 7));
      segment(corner(0.16, h + 7), corner(0.16, h));
    }
    for (let y = 10; y < h - 8; y += 24) {
      const end = i % 2 ? 1 : -1;
      segment(corner(end, y), corner(end, y, -5));
      segment(corner(end, y, -5), corner(0, y, -5));
      segment(corner(0, y, -5), corner(0, y));
    }
    const step = corner(-1, 0, -7);
    if (prev) segment(prev, step);
    prev = corner(1, 0, -7);
    segment(step, prev);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  const street = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ color: 0xffb475, transparent: true, depthWrite: false }),
  );
  street.name = "Buried street";
  parent.add(street);
  return street;
}

export function districtEffects(parent) {
  let streams, street, enabled;
  const clock = { value: 0 };
  return {
    setLevel(level) {
      enabled = level >= 3;
      if (enabled) {
        streams ??= makeStreams(parent, clock);
        street ??= oldStreet(parent);
      }
      if (street) street.visible = enabled;
      streams?.(level);
    },
    update(seconds) {
      clock.value = seconds;
      if (!enabled) return;
      const time = (seconds + 3) % 60;
      street.material.opacity =
        0.53 * T.MathUtils.smoothstep(time, 0, 2) * (1 - T.MathUtils.smoothstep(time, 6, 10));
      street.visible = street.material.opacity > 0;
    },
  };
}
