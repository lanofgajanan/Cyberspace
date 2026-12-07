import * as T from 'three';

// Input is scoped to the viewport so typing a building name never moves the camera.
export function freeCamera(canvas, camera, enter, isFree, render) {
  let drag = null, dragged = false, frame = 0, previous = 0;
  const keys = new Set();
  const touches = new Map();
  const rotation = new T.Euler(0, 0, 0, 'YXZ');
  const movement = new T.Vector3();
  function tick(now) {
    frame = 0;
    if (!isFree() || !keys.size) return;
    const distance = Math.min((now - previous) / 1000, .05) * (keys.has('Shift') ? 95 : 32);
    previous = now;
    movement.set(+keys.has('d') - +keys.has('a'), +keys.has('e') - +keys.has('q'), +keys.has('s') - +keys.has('w')).normalize();
    camera.translateOnAxis(movement, distance);
    render();
    frame = requestAnimationFrame(tick);
  }
  canvas.addEventListener('keydown', e => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!['w','a','s','d','q','e','Shift'].includes(key) || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); enter(); keys.add(key);
    if (!frame) { previous = performance.now(); frame = requestAnimationFrame(tick); }
  });
  canvas.addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  canvas.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, {x:e.clientX, y:e.clientY});
      canvas.setPointerCapture(e.pointerId);
      if (touches.size > 1) { drag=null; dragged=true; enter(); return; }
    }
    if (!e.isPrimary) return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    dragged = false;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, pan:e.button !== 0 || e.shiftKey};
  });
  canvas.addEventListener('pointermove', e => {
    const old = touches.get(e.pointerId);
    if (old) {
      const other = [...touches.entries()].find(([id]) => id !== e.pointerId)?.[1];
      touches.set(e.pointerId, {x:e.clientX, y:e.clientY});
      if (other) {
        const before = Math.hypot(old.x-other.x,old.y-other.y);
        const after = Math.hypot(e.clientX-other.x,e.clientY-other.y);
        camera.translateZ((before-after)*.18);
        camera.translateX((old.x-e.clientX)*.06);
        camera.translateY((e.clientY-old.y)*.06);
        render();
        return;
      }
    }
    if (drag?.id !== e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!dragged && Math.hypot(dx,dy)<4) return;
    enter(); dragged=true; drag.x=e.clientX; drag.y=e.clientY;
    if (drag.pan) {
      camera.translateX(-dx*.12); camera.translateY(dy*.12);
    } else {
      rotation.setFromQuaternion(camera.quaternion,'YXZ');
      rotation.y -= dx*.004;
      rotation.x = T.MathUtils.clamp(rotation.x-dy*.004,-1.55,1.55);
      camera.quaternion.setFromEuler(rotation);
    }
    render();
  });
  canvas.addEventListener('lostpointercapture', e => { touches.delete(e.pointerId); if (drag?.id === e.pointerId) drag=null; });
  return () => dragged;
}
