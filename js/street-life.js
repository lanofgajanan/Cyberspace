import * as THREE from 'three';

// Cars and walkers share one instanced mesh. Distances along each street keep
// their speed consistent across bends and between closely spaced control points.
export function createStreetLife(routes) {
  const actors=[];
  for(const route of routes){
    const distances=[0];
    for(let i=1;i<route.points.length;i++){
      const [x,z]=route.points[i], [a,b]=route.points[i-1];
      distances.push(distances[i-1]+Math.hypot(x-a,z-b));
    }
    const length=distances.at(-1);
    const count=Math.max(2,Math.floor(length/38));
    function add(i,kind,speed,offset,y,w,h,d,color){
      actors.push({points:route.points,distances,length,phase:(i+.27)*length*1.618,
        speed,offset,y,w,h,d,color,kind});
    }
    for(let i=0;i<count;i++){
      add(i,'car',5+i%4,route.width*.24,.7,1.45,1.25,3.1,i%3?0x72b5c9:0xffbd76);
      add(i+count,'walker',.9+i%3*.18,route.width/2+.75,.78,.45,1.55,.43,0xeab897);
    }
    if(route.rail) add(0,'tram',9,0,10.6,3,3,13,0xffae65);
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),actors.length);
  const transform=new THREE.Object3D();
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  actors.forEach((actor,i)=>mesh.setColorAt(i,new THREE.Color(actor.color)));
  let time=0;
  function update(dt){
    time+=dt;
    actors.forEach((a,index)=>{
      const cycle=(a.phase+time*a.speed)%(2*a.length);
      const direction=cycle<a.length?1:-1;
      const travel=direction>0?cycle:2*a.length-cycle;
      let lo=0,hi=a.distances.length-1;
      while(hi-lo>1){const mid=(hi+lo)>>1;if(a.distances[mid]<=travel)lo=mid;else hi=mid;}
      const [x,z]=a.points[lo],[bx,bz]=a.points[hi];
      const dx=bx-x,dz=bz-z,len=a.distances[hi]-a.distances[lo];
      const t=(travel-a.distances[lo])/len;
      transform.position.set(x+t*dx+direction*a.offset*dz/len,a.y,z+t*dz-direction*a.offset*dx/len);
      transform.rotation.y=Math.atan2(dx,dz);
      transform.scale.set(a.w,a.h,a.d);
      transform.updateMatrix();mesh.setMatrixAt(index,transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {mesh,update};
}
