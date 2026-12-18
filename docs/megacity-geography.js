import { cityLight, ambientTime } from "../js/megacity-light.js";
import * as T from "../map/vendor/three.js";
import { HALF, fracture, surface, flowCoordinates, pit } from "../js/cities/megacity-terrain.js";
import { cutUniforms, boreShader } from "./megacity-freight-track.js";

// Denser rows near the pilot channel. The eastern strip has two independent
// edges at every row. No top triangles cross the open rift.
function range(a, b, n) {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
}
export function geography(scene) {
  const x0 = [...range(-HALF, -700, 184), ...range(-700, 700, 70), ...range(700, 7100, 82)];
  const rows = [...range(-HALF, -3000, 155), ...range(-3000, 3000, 150), ...range(3000, HALF, 155), HALF];
  const pos = [],
    shore = [],
    water = [],
    indices = [],
    walls = [],
    lips = [[], []],
    dots = [];
  const cut = x0.length + 90;
  let stride;
  for (const [j, z] of rows.entries()) {
    const [west, east] = fracture(z);
    const xs = [...x0, ...range(7100, west, 90), west, ...range(east, HALF, 83), HALF];
    stride = xs.length;
    for (const [i, x] of xs.entries()) {
      const sample = surface(x, z),
        y = sample.height;
      pos.push(x, y, z);
      shore.push(sample.shore);
      if (sample.shore < 120) water.push(...flowCoordinates(x, z));
      else water.push(0, 0);
      const b = j * stride + i;
      if (i > 0 && j > 0 && i !== cut + 1)
        indices.push(b - stride - 1, b - 1, b, b - stride - 1, b, b - stride);
      if (i === cut || i === cut + 1) {
        const edge = lips[i - cut];
        if (j > 0) {
          const [u, h, v] = edge.at(-1);
          if (east > west || lips[0][j - 1][0] !== lips[1][j - 1][0]) {
            walls.push(u, h, v, x, y, z, x, -2600, z, u, h, v, x, -2600, z, u, -2600, v);
          }
        }
        edge.push([x, y, z]);
      }
      if (Math.max(Math.abs(x), Math.abs(z)) > 13400) dots.push(x, y, z);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("shore", new T.Float32BufferAttribute(shore, 1));
  geo.setAttribute("water", new T.Float32BufferAttribute(water, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...cutUniforms,
      cityLight,
      ambientTime,
      bore: {value: new T.Vector3(pit.x,pit.z,pit.radius)},
      excavated: {value:false},
      district: { value: false },
      section: { value: false },
      contours: { value: true },
      slope: { value: false },
    },
    vertexShader: `
    attribute float shore;
    attribute vec2 water;
    varying vec2 stream;
    varying vec3 p,n;
    varying float bank;
    void main(){stream=water;p=position;n=normal;bank=shore;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
   `,
    fragmentShader: `
    varying vec3 p,n;
    varying float bank;
    uniform bool contours,slope,section,district,excavated;
    uniform vec3 bore;
    varying vec2 stream;
    uniform float cityLight,ambientTime;
    ${boreShader}
    float line(float value,float size){
      float d=abs(fract(value+.5)-.5), w=max(.0001,fwidth(value));
      return (1.-smoothstep(0.,size*w,d))*(1.-smoothstep(.28,.85,w));
    }
    float hash(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.00584))));}
    void main(){
      if((section && p.z>210.) || insideRail(p))discard;
      if(excavated && distance(p.xz,bore.xy)<bore.z)discard;
      float edge=max(abs(p.x),abs(p.z));
      float erosion=smoothstep(13400.,15000.,edge);
      if(erosion>hash(floor(p.xz/33.)))discard;
      vec3 normal=normalize(n);
      float steep=1.-clamp(normal.y,0.,1.);
      float h=clamp(p.y/1900.,0.,1.);
      float sun=clamp(dot(normal,normalize(vec3(-.7,.52,-.44))),0.,1.);
      vec3 col=mix(vec3(.011,.060,.072),vec3(.058,.275,.261),sqrt(h));
      col=mix(col,vec3(.4,.68,.66),h*h);
      col*=.26+1.43*sun;
      if(slope)col=mix(vec3(.024,.154,.124),vec3(.95,.28,.08),smoothstep(.003,.116,steep))*(.35+sun);
      if(contours){
        float c=line(p.y/40.,1.04)*.30+line(p.y/200.,1.25)*.35;
        col+=vec3(.23,.66,.61)*c*smoothstep(3.,28.,p.y);
      }
      if(district){
        float dist=length(p.xz);
        col*=.12+.13*smoothstep(1440.,1560.,dist);
        col+=vec3(.006,.027,.032)*line(p.y/12.,.8)*smoothstep(.2,2.,p.y);
        col*=1.-(freightView?.46:.90)*smoothstep(1800.,9400.,dist);
      }
      if(bank<0.){
        col=vec3(.005,.084,.155)+vec3(.012,.16,.22)*exp(bank/130.);
        col+=vec3(.09,.30,.37)*line(bank/65.,1.15)*.5;
        // Keep the dark wireframe bank lines. Stagger bright heads and
        // softer tails by lane, fading out UV seams at the confluence.
        vec2 footprint=fwidth(stream);
        float span=1.-smoothstep(15.,72.,max(footprint.x,footprint.y));
        float lane=stream.y/9.;
        float seed=hash(vec2(floor(lane),17.));
        float u=stream.x-ambientTime*(5.+9.*seed);
        float pulse=fract(u/(54.+68.*seed)+seed*31.);
        float center=abs(fract(lane)-.5)*9.;
        float width=.31+min(3.,footprint.y*.55);
        float streak=(1.-smoothstep(0.,width,center))*smoothstep(.68,.99,pulse);
        float swell=sin(stream.x*.4-ambientTime*2.+stream.y*.23);
        float fine=sin(stream.y*3.6+sin(stream.x*.32)+swell+stream.x*.65-ambientTime*2.3)*.5+.5;
        col+=span*(vec3(.22,.86,1.)*streak + vec3(.005,.034,.046)*fine*(.6+.4*swell)*(1.-smoothstep(.1,1.4,footprint.y)));
      }
      col+=vec3(.22,.81,.92)*(1.-smoothstep(0.,max(2.,fwidth(bank)*1.35),abs(bank)));
      if(district && bank<0.) col*=.43;
      float weight=1.-smoothstep(9000.,9650.,p.x)*(1.-smoothstep(4050.,4700.,abs(p.z)));
      if(bank>=0.) col*=1.+weight*cityLight*(cityLight>0.?1.1:.64);
      col*=1.-.72*erosion;
      float haze=smoothstep(20000.,96000.,distance(cameraPosition,p));
      gl_FragColor=vec4(mix(col,vec3(.001,.004,.007),haze*.62),1.);
      #include <colorspace_fragment>
    }
   `,
  });
  scene.add(new T.Mesh(geo, mat));
  const wall = new T.BufferGeometry();
  wall.setAttribute("position", new T.Float32BufferAttribute(walls, 3));
  scene.add(
    new T.Mesh(
      wall,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: cutUniforms,
        vertexShader: `varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `
    varying vec3 p;
    ${boreShader}
    void main(){
      if(insideRail(p))discard;
      float fade=smoothstep(-1800.,220.,p.y);
      float band=fract(p.y/84.);
      float rib=fract((p.z+p.x*.23)/52.);
      float lit=.53+.22*sin(p.z*.021)+.19*cos(p.x*.009);
      vec3 col=vec3(.102,.117,.27)*lit*(.38+.45*step(.96,band)+.25*step(.96,rib));
      gl_FragColor=vec4(col*fade*fade,1.);
      #include <colorspace_fragment>
    }
   `,
      }),
    ),
  );
  for (const lip of lips)
    line(
      scene,
      lip.filter(([x, y, z]) => {
        const [a, b] = fracture(z);
        return a !== b;
      }),
      0xc0b6ff,
    );
  const cloud = new T.BufferGeometry();
  cloud.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  scene.add(
    new T.Points(cloud, new T.PointsMaterial({ color: 0x559693, size: 1.1, sizeAttenuation: false })),
  );
  return mat;
}
export function line(group, pts, color) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
  group.add(new T.Line(g, new T.LineBasicMaterial({ color })));
}
