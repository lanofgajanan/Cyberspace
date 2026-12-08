import {frameX, frameZ, setFrame} from './frame.js';
import {addFrameLoop, addFrameSegment} from './geometry.js';

const districts = [
  {key:'projects', title:'Projects', angle:Math.PI/2, park:[-68,19,32,24]},
  {key:'records', title:'Records', angle:Math.PI, park:[-75,22,26,27]},
  {key:'contact', title:'Contact', angle:-Math.PI/2, park:[-47,13,29,24]}
];

const world = ([x,z]) => [frameX(x,z),frameZ(x,z)];
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Interpolate through the junctions so branches meet the avenue exactly.
function curve(knots) {
  const points = [];
  for (let i=0; i<knots.length-1; i++) {
    const a=knots[Math.max(0,i-1)], b=knots[i], c=knots[i+1], d=knots[Math.min(i+2,knots.length-1)];
    const steps=Math.ceil(distance(b,c)/2.5);
    for (let j=0; j<steps; j++) {
      const t=j/steps;
      points.push(b.map((v,k)=>.5*(2*v+(c[k]-a[k])*t+
        (2*a[k]-5*v+4*c[k]-d[k])*t*t+(3*v-a[k]-3*c[k]+d[k])*t*t*t)));
    }
  }
  return [...points,knots.at(-1)];
}

// Street junctions are shared control points. Each plan grows around a different use:
// fabrication yards and a busy spine, a civic campus, or a residential hillside.
function streets({key}) {
  const gate=[0,-120];
  const layouts={
    projects:[
      ['avenue',14,[gate,[-18,-60],[0,4],[18,78],[42,160],[70,244],[60,335]]],
      ['foundry',9,[[-18,-60],[-83,-84],[-150,-47],[-175,24],[-158,95],[-88,131],[18,78]]],
      ['exchange',10,[[0,4],[83,-14],[158,8],[203,61],[214,131],[166,174],[42,160]]],
      ['quay',8,[[-88,131],[-139,169],[-164,250],[-127,322],[-44,361],[60,335]]],
      ['railway',11,[[60,335],[140,367],[227,332],[271,255],[241,192],[166,174]]],
      ['station',7,[[70,244],[119,226],[170,238],[215,277],[227,332]]],
      ['works',6,[[-150,-47],[-207,-31],[-236,23],[-220,66],[-175,24]]],
      ['market',6,[[83,-14],[105,-53],[155,-64],[190,-44]]],
      ['promenade',6,[[-127,322],[-76,282],[-31,239],[70,244]]],
      ['arcade',6,[[203,61],[276,83],[306,127],[291,172],[241,192]]]
    ],
    records:[
      ['avenue',7,[gate,[-16,-70],[-33,-27],[-34,27],[-20,76],[12,128]]],
      ['cloister',5,[[-33,-27],[-76,-39],[-106,-18],[-116,26],[-96,63],[-59,72],[-20,76]]],
      ['library',6,[[-16,-70],[33,-75],[75,-50],[86,-10],[75,43],[39,61],[-34,27]]],
      ['gardens',4,[[12,128],[47,126],[78,91],[75,43]]],
      ['walk',4,[[-96,63],[-128,90],[-151,88],[-158,67]]]
    ],
    contact:[
      ['avenue',7,[gate,[44,-90],[74,-53],[62,-8],[23,23],[-21,64],[-37,114]]],
      ['terraces',5,[[44,-90],[14,-72],[-36,-63],[-72,-30],[-104,18],[-116,68],[-92,111],[-37,114]]],
      ['crescent',5,[[62,-8],[98,9],[116,41],[106,77],[76,93],[40,76],[23,23]]],
      ['steps',4,[[-21,64],[6,95],[28,132],[15,154],[-12,151]]],
      ['orchard',4,[[-36,-63],[-71,-83],[-111,-76],[-119,-55]]]
    ]
  };
  return layouts[key].map(([street,width,knots])=>({key:street,width,points:curve(knots)}));
}

// Trees use irregular polygon rings and branches in the city's existing line style.
function grove(lines,x,z,h,phase) {
  const crown=[];
  for(let i=0;i<7;i++){
    const angle=i*Math.PI*2/7+phase;
    const radius=h*(.29+.055*Math.sin(i*4+phase));
    crown.push([x+radius*Math.cos(angle),z+radius*Math.sin(angle)]);
  }
  addFrameSegment(lines,x,.03,z,x,h*.59,z);
  addFrameLoop(lines,crown,h*.62);
  for(const [px,pz] of crown){
    addFrameSegment(lines,px,h*.62,pz,x,h,z);
    addFrameSegment(lines,px,h*.62,pz,x,h*.37,z);
  }
}

function drawPark(district, gardenRoad, ground, leaves) {
  const [x,z,rx,rz]=district.park;
  function oval(cx,cz,w,d) {
    return Array.from({length:56},(_,i)=>{
      const t=i*Math.PI/28, ripple=1+.055*Math.sin(3*t+.7)+.04*Math.cos(2*t);
      return [cx+w*Math.cos(t)*ripple,cz+d*Math.sin(t)*ripple];
    });
  }
  const path=oval(x,z,rx,rz);
  addFrameLoop(ground,path,.03);
  addFrameLoop(ground,oval(x,z,rx-1.8,rz-1.8),.03);
  if(district.key==='projects'){
    // Stepped amphitheater seating faces a small outdoor stage.
    for(let row=0;row<5;row++) {
      const r=7+row*2.3;
      for(let j=0;j<28;j++){
        const a=.2+j*Math.PI/28,b=a+Math.PI/28;
        addFrameSegment(ground,x+r*Math.cos(a),.3+row*.55,z+r*Math.sin(a),x+r*Math.cos(b),.3+row*.55,z+r*Math.sin(b));
      }
    }
    addFrameLoop(ground,[[x-8,z-8],[x+8,z-8],[x+8,z-2],[x-8,z-2]],.9);
  } else if(district.key==='records'){
    addFrameLoop(leaves,oval(x-5,z+1,rx*.38,rz*.39),.04);
    addFrameLoop(ground,oval(x-5,z+1,rx*.31,rz*.31),.04);
  } else {
    addFrameLoop(ground,[[x-6,z-11],[x+6,z-11],[x+6,z+11],[x-6,z+11]],.04);
    addFrameSegment(ground,x-6,.04,z,x+6,.04,z);
    addFrameLoop(ground,oval(x,z,2.5,2.5),.04);
  }
  const entrance=path[28];
  const curb=gardenRoad.reduce((a,b)=>distance(a,entrance)<distance(b,entrance)?a:b);
  for(const offset of [-.8,.8])addFrameSegment(ground,entrance[0],.03,entrance[1]+offset,curb[0],.03,curb[1]+offset);
  for(let i=0;i<26;i++){
    const t=i*2.39996, r=.66+.18*Math.sin(i*1.9);
    grove(leaves,x+rx*r*Math.cos(t),z+rz*r*Math.sin(t),4+(i*7%6),t);
  }
  return {name:district.title+' park',outline:path.map(world)};
}

function furnish(district, roads, box, annotations, leaves, edges, approach) {
  const [px,pz,rx,rz]=district.park;
  const occupied=[];
  const sites=[];
  const clearStreets = (point,r) => ![...roads,approach].some(s=>s.points.some(p=>distance(p,point)<s.width/2+r+1.5));
  for(const street of roads){
    let run=14, station=0;
    for(let i=1;i<street.points.length-1;i++){
      const a=street.points[i-1], b=street.points[i], len=distance(a,b);
      run+=len;
      const industrial=district.key==='projects';
      if(run<(industrial ? 22 : district.key==='records' ? 18 : 14))continue;
      run=0;station++;
      const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
      for(const side of [-1,1]){
        const n=station*17+street.key.length*11+(side+1)*13;
        const w=industrial ? 11+n%14 : district.key==='records' ? 10+n%9 : 5+n%6;
        const d=industrial ? 9+(n*3)%13 : 5+(n*3)%7;
        const r=Math.hypot(w,d)/2;
        const setback=street.width/2+r+2+n%4;
        const point=[b[0]-side*dz*setback,b[1]+side*dx*setback];
        if(Math.hypot((point[0]-px)/(rx+r+5),(point[1]-pz)/(rz+r+5))<1)continue;
        if(!clearStreets(point,r))continue;
        sites.push({point,w,d,r,street:street.key,h:industrial ? (street.key==='avenue' || street.key==='exchange' ? 25+n%43 : 8+n%13) : district.key==='records' ? 7+n%8 : 3+n%6,rotation:Math.atan2(-dz,dx),key:street.key+'-'+station+'-'+side});
      }
    }
  }
  function place(id,name,site,h,upper=false){
    const {point:[x,z],w,d,r,rotation}=site;
    occupied.push({point:site.point,r});
    box(id,x,z,w,h,d,0,rotation);
    if(upper)box(id,x,z,w*.7,Math.max(3,h*.18),d*.72,h,rotation);
    if (!upper && h<10 && district.key!=='projects') {
      const c=Math.cos(rotation), s=Math.sin(rotation);
      const ridge=h+Math.min(3,d*.28);
      for (const end of [-1,1]) {
        const ex=x+end*w*c/2, ez=z-end*w*s/2;
        for (const side of [-1,1]) {
          addFrameSegment(edges,ex+side*d*s/2,h,ez+side*d*c/2,ex,ridge,ez);
        }
      }
      addFrameSegment(edges,x-w*c/2,ridge,z+w*s/2,x+w*c/2,ridge,z-w*s/2);
    }
    annotations[id]={name,district:district.title};
  }
  function available(s){return occupied.every(o=>distance(o.point,s.point)>o.r+s.r+1);}
  function parcel(id,name,target,radius,build) {
    // Find a clear parcel near the intended junction without moving its street.
    for(let ring=0;ring<=70;ring+=3) {
      const samples=Math.max(1,Math.ceil(ring));
      for(let i=0;i<samples;i++) {
        const theta=i*2*Math.PI/samples;
        const x=target[0]+ring*Math.cos(theta), z=target[1]+ring*Math.sin(theta);
        const lot={point:[x,z],r:radius};
        if(!available(lot) || Math.hypot((x-px)/(rx+radius+3),(z-pz)/(rz+radius+3))<1)continue;
        if(!clearStreets(lot.point,radius))continue;
        occupied.push(lot);
        const address=district.key+'/'+id;
        annotations[address]={name,district:district.title};
        const solid=(part,ox,oz,w,h,d,base=0)=>box(address,x+ox,z+oz,w,h,d,base,0,part);
        const line=(ax,ay,az,bx,by,bz)=>addFrameSegment(edges,x+ax,ay,z+az,x+bx,by,z+bz);
        build(solid,line);return;
      }
    }
    throw Error('Cannot site '+name);
  }

  if(district.key==='projects'){
    parcel('block-3-1','Cyberspace',[36,-43],32,(solid,line)=>{
      solid('podium',0,0,50,9,31);
      solid('west',-13,0,17,92,20,9); solid('east',13,0,17,119,20,9);
      solid('skybridge',0,0,9,6,9,77);
      for(const x of [-13,13]){
        const h=x<0?101:128;
        for(const side of [-1,1])line(x+side*8,h,-9,x,h+13,0);
        line(x,h,0,x,h+24,0);
      }
    });
    parcel('block-3-4','Project studios',[65,91],30,(solid,line)=>{
      solid('hall',0,0,48,14,28);
      for(let x=-24;x<24;x+=8){
        for(const z of [-14,14]){line(x,14,z,x+6,22,z);line(x+6,22,z,x+8,14,z);}
        line(x+6,22,-14,x+6,22,14);
      }
    });
    parcel('central-station','Central station',[122,276],32,(solid,line)=>{
      solid('concourse',0,0,55,6,28);
      for(let x=-24;x<=24;x+=8)for(let a=0;a<12;a++){
        const t=a*Math.PI/12,u=(a+1)*Math.PI/12;
        line(x,6+14*Math.sin(t),14*Math.cos(t),x,6+14*Math.sin(u),14*Math.cos(u));
        if(x<24 && a%3===0)line(x,6+14*Math.sin(t),14*Math.cos(t),x+8,6+14*Math.sin(t),14*Math.cos(t));
      }
    });
    for(const [i,target] of [[0,[-102,213]],[1,[212,240]]]){
      parcel('gantry-'+i,'Assembly yard '+(i+1),target,28,(solid,line)=>{
        solid('shed',0,5,37,10,14);
        for(let bay=0;bay<3;bay++){
          solid('freight-'+bay,-14+bay*13,-7,9,3.2,4);
          if(bay===1)solid('freight-upper',-1,-7,9,3.2,4,3.2);
        }
        for(const x of [-22,22]){
          line(x,0,-12,x,31,-12);line(x,0,12,x,31,12);line(x,31,-12,x,31,12);
        }
        for(const z of [-12,12]){
          line(-22,31,z,22,31,z);line(-22,35,z,22,35,z);
          for(let x=-22;x<22;x+=5.5)line(x,31,z,x+5.5,35,z);
        }
        line(4,32,-12,4,18,-12);
      });
    }
  } else if(district.key==='records'){
    parcel('block-3-1','Reading room',[20,-34],26,(solid,line)=>{
      solid('base',0,0,38,9,23);
      for(let x=-17;x<=17;x+=4)solid('column-'+x,x,-15,1.2,9,1.2);
      solid('portico',0,-14,40,2,7,9);
      line(-20,11,-17,0,17,-17);line(0,17,-17,20,11,-17);
    });
    parcel('planetarium','Atlas pavilion',[-53,103],16,(solid,line)=>{
      solid('entry',0,0,20,5,18);
      // Latitude bands and meridians give the copper roof its domed silhouette.
      const point=(theta,phi)=>[12*Math.cos(phi)*Math.cos(theta),5+12*Math.sin(phi),12*Math.cos(phi)*Math.sin(theta)];
      for(let j=0;j<5;j++)for(let k=0;k<20;k++){
        const phi=j*Math.PI/10,theta=k*Math.PI/10,p=point(theta,phi);
        line(...p,...point(theta+Math.PI/10,phi));
        line(...p,...point(theta,phi+Math.PI/10));
      }
    });
    parcel('block-3-4','City archive',[26,87],28,(solid,line)=>{
      solid('west',-17,0,9,18,32);solid('east',17,0,9,18,32);
      solid('gallery',0,12,25,12,8);
      for(let a=0;a<24;a++){
        const t=a*Math.PI/12,u=(a+1)*Math.PI/12;
        line(8*Math.cos(t),.1,8*Math.sin(t),8*Math.cos(u),.1,8*Math.sin(u));
      }
    });
  } else {
    parcel('block-3-1','Exchange',[17,-41],20,(solid,line)=>{
      solid('hall',0,3,28,8,16);
      for(let x=-12;x<12;x+=6){line(x,7,-5,x+3,4,-13);line(x+3,4,-13,x+6,7,-5);line(x+3,4,-13,x+3,0,-13);}
    });
    parcel('market-square','Neighborhood market',[73,43],20,(solid,line)=>{
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const x=side*8,z=-10+i*6.5;
        solid('counter-'+side+'-'+i,x,z,4,1.2,3.5);
        for(const dx of [-2.7,2.7]) {
          line(x+dx,0,z-2.2,x+dx,3.1,z-2.2);
          line(x+dx,3.1,z-2.2,x+dx,4.8,z);line(x+dx,4.8,z,x+dx,3.1,z+2.2);
        }
        line(x-2.7,4.8,z,x+2.7,4.8,z);
      }
      for(const z of [-12,0,12]){
        line(-13,0,z,-13,6,z);line(13,0,z,13,6,z);
        for(let i=0;i<8;i++){
          const x=-13+i*3.25,h=4.8+1.2*(x/13)**2;
          line(x,h,z,x+3.25,4.8+1.2*((x+3.25)/13)**2,z);
          line(x,h,z,x,h-.45,z);
        }
      }
    });
    parcel('block-3-4','Relay tower',[24,104],18,(solid,line)=>{
      solid('exchange',0,0,20,7,16);
      for(let i=0;i<4;i++){
        const t=i*Math.PI/2+Math.PI/4,u=t+Math.PI/2;
        for(let j=0;j<8;j++){
          const r=8-j*.8,s=r-.8,h=7+j*7;
          line(r*Math.cos(t),h,r*Math.sin(t),s*Math.cos(t),h+7,s*Math.sin(t));
          line(r*Math.cos(t),h,r*Math.sin(t),s*Math.cos(u),h+7,s*Math.sin(u));
          line(r*Math.cos(t),h,r*Math.sin(t),r*Math.cos(u),h,r*Math.sin(u));
        }
      }
      line(0,62,0,0,78,0);
    });
  }
  for(let col=0;col<6;col++)for(let row=0;row<6;row++){
    if(col===3 && (row===1||row===4))continue;
    const anchor=[(col-3)*48+24,row*48-96];
    const candidates=sites.filter(available);
    const site=candidates.reduce((best,s)=>!best||distance(s.point,anchor)<distance(best.point,anchor)?s:best,null);
    if(!site)throw Error('No frontage for '+district.title);
    place(district.key+'/block-'+col+'-'+row,district.title+' '+(col+1)+'·'+(row+1),site,site.h+(row%3===0?6:0),col%3===0);
  }
  for(const site of sites.filter(s=>s.h%3!==0)){
    if(available(site))place(district.key+'/frontage-'+site.key,district.title+' · '+site.key,site,site.h);
  }
  if(district.key==='projects'){
    // Courtyards behind the street front contain smaller labs and service sheds.
    // Append these after assigning existing street addresses.
    for(const site of sites){
      const vector=[Math.sin(site.rotation),Math.cos(site.rotation)];
      for(const side of [-1,1]){
        const offset=side*(site.d+12);
        const point=[site.point[0]+vector[0]*offset,site.point[1]+vector[1]*offset];
        const w=site.w*.86,d=site.d*.78,r=Math.hypot(w,d)/2;
        if(!available({point,r}) || !clearStreets(point,r))continue;
        if(Math.hypot((point[0]-px)/(rx+r+5),(point[1]-pz)/(rz+r+5))<1)continue;
        const h=site.street==='exchange' ? 19+site.w : 5+site.d*.48;
        const id='projects/court-'+site.key+'-'+side;
        place(id,site.street==='exchange'?'Research annex':'Workshop annex',{...site,point,w,d,r},h,site.street==='exchange');
      }
    }
  }
  // Plant irregularly spaced street trees on unbuilt verges and keep junctions open.
  for (const street of roads) {
    for (let i=9; i<street.points.length-2; i+=7+i%5) {
      const [x,z]=street.points[i], next=street.points[i+1];
      const len=distance([x,z],next), side=i%2 ? 1 : -1;
      const offset=side*(street.width/2+3.2);
      const point=[x-offset*(next[1]-z)/len,z+offset*(next[0]-x)/len];
      if (!available({point,r:2.4})) continue;
      if (roads.some(other=>other!==street && other.points.some(p=>distance(p,point)<other.width/2+4))) continue;
      grove(leaves,...point,5+i%3,i);
    }
  }
}

export function addOuterDistricts(coreRoads,road,box,ground,edges) {
  const buildings={},parks=[],foliage=[],routes=[],streetLights=[];
  const originalPoints=coreRoads.flatMap(r=>r.dense);
  for(const district of districts){
    setFrame(510*Math.sin(district.angle),510*Math.cos(district.angle),district.angle);
    const roads=streets(district),gate=world(roads[0].points[0]);
    const junction=originalPoints.reduce((a,b)=>distance(a,gate)<distance(b,gate)?a:b);
    road([junction,gate],8,'district-link');
    for(const s of roads)road(s.points.map(world),s.width,s.key==='avenue'?'avenue':'street');
    for(const street of roads){
      const rail=district.key==='projects' && ['avenue','station'].includes(street.key);
      const route={points:street.points.map(world),width:street.width,rail};
      routes.push(route);
      for(let j=1;j<street.points.length;j++){
        const [x,z]=street.points[j], [ax,az]=street.points[j-1];
        const len=Math.hypot(x-ax,z-az), nx=(z-az)/len,nz=(ax-x)/len;
        if(rail){
          for(const side of [-1,1]) {
            addFrameSegment(edges,ax+side*1.4*nx,9,az+side*1.4*nz,x+side*1.4*nx,9,z+side*1.4*nz);
          }
          if(j%8===0){
            addFrameSegment(edges,x,0,z,x,8.8,z);
            addFrameSegment(edges,x-1.7*nx,8.8,z-1.7*nz,x+1.7*nx,8.8,z+1.7*nz);
          }
        }
        if(j%10===0){
          const side=j%20===0?1:-1, verge=side*(street.width/2+.8);
          const bx=x+nx*verge,bz=z+nz*verge;
          const h=district.key==='projects'?5.8:3.8;
          addFrameSegment(edges,bx,0,bz,bx,h,bz);
          addFrameSegment(streetLights,bx,h,bz,bx-side*1.7*nx,h,bz-side*1.7*nz);
        }
      }
    }
    parks.push(drawPark(district,roads[1].points,ground,foliage));
    const offsetX=junction[0]-510*Math.sin(district.angle);
    const offsetZ=junction[1]-510*Math.cos(district.angle);
    const localStart=[offsetX*Math.cos(district.angle)-offsetZ*Math.sin(district.angle),
      offsetX*Math.sin(district.angle)+offsetZ*Math.cos(district.angle)];
    const approach={width:8,points:curve([localStart,roads[0].points[0]])};
    furnish(district,roads,box,buildings,foliage,edges,approach);
  }
  setFrame(0,0,0);
  return {buildings,parks,foliage,routes,streetLights};
}
