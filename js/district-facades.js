import {facePoint, pushSegment} from './geometry.js';

// All profiles share one solid mesh. Give each street its own elevation using
// the existing merged line buffers rather than a material per building.
export function drawDistrictFacade(box, lines, litWindows) {
  const district = box.buildingKey.split('/')[0];
  const seed = Math.round(Math.abs(box.x * 13 + box.z * 7));
  for (let face = 0; face < 4; face++) {
    const width = face < 2 ? box.w : box.d;
    if (width < 3) continue;
    const depth = (face < 2 ? box.d : box.w) / 2 + .06;
    const stroke = (u, y, v, h, lit = false) => {
      const a = facePoint(box, face, u, y-box.h/2, depth);
      const b = facePoint(box, face, v, h-box.h/2, depth);
      pushSegment(lit ? litWindows : lines, ...a, ...b);
    };
    const half = width * .44;
    if (district === 'projects' && box.h > 22) {
      // Offices have recessed horizontal ribbons; the towers carry vertical fins.
      const floors = Math.floor(box.h/3.8);
      for (let i=1; i<=floors; i++) {
        const y = i*box.h/(floors+1);
        stroke(-half,y,half,y);
        if ((seed+i+face)%4===0) stroke(-half*.78,y+.45,half*.22,y+.45,true);
      }
      if (seed%2 || box.h>70) {
        for(let u=-half;u<=half;u+=4.2) stroke(u,1,u,box.h-1);
      }
    } else if (district === 'projects') {
      // High clerestory panes above broad loading doors.
      stroke(-half,box.h*.74,half,box.h*.74);
      stroke(-half,box.h*.88,half,box.h*.88);
      for(let u=-half;u<=half;u+=3) stroke(u,box.h*.74,u,box.h*.88);
      if (face%2===0) {
        const bay=Math.min(half*.75,4), top=Math.min(box.h*.58,5);
        stroke(-bay,.2,-bay,top);stroke(-bay,top,bay,top);stroke(bay,top,bay,.2);
        for(let y=1;y<top;y+=1) stroke(-bay,y,bay,y);
      }
    } else {
      const archive=district==='records';
      const bays=Math.max(1,Math.floor(width/(archive?4.8:3.5)));
      const floors=Math.max(1,Math.floor(box.h/(archive?6:3.7)));
      for(let i=0;i<bays;i++) for(let j=0;j<floors;j++){
        const x=width*((i+.5)/bays-.5), sill=(j+.23)*box.h/floors;
        const w=Math.min(width/bays*.27,1.35),h=box.h/floors*.47;
        const lit=(seed+i*3+j+face)%5===0;
        stroke(x-w,sill,x+w,sill,lit);
        stroke(x-w,sill,x-w,sill+h);stroke(x+w,sill,x+w,sill+h);
        if(archive){
          for(let k=0;k<6;k++){
            const a=k*Math.PI/6,b=(k+1)*Math.PI/6;
            stroke(x+w*Math.cos(a),sill+h+w*Math.sin(a),x+w*Math.cos(b),sill+h+w*Math.sin(b),lit);
          }
        } else {
          stroke(x-w,sill+h,x+w,sill+h,lit);
          if(j>0 && i%2===0)stroke(x-w-.4,sill-.4,x+w+.4,sill-.4);
        }
      }
    }
  }
}
