'use strict';
(() => {
 const states=new WeakMap();
 function state(frame){
  if(!states.has(frame))states.set(frame,{scale:1,x:0,y:0,pointers:new Map(),gesture:null});
  return states.get(frame);
 }
 function draw(frame,s){
  const maxX=frame.clientWidth*(s.scale-1)/2,maxY=frame.clientHeight*(s.scale-1)/2;
  s.x=Math.max(-maxX,Math.min(maxX,s.x));s.y=Math.max(-maxY,Math.min(maxY,s.y));
  frame.style.setProperty('--photo-scale',s.scale);
  frame.style.setProperty('--photo-x',s.x+'px');frame.style.setProperty('--photo-y',s.y+'px');
  frame.classList.toggle('photo-is-magnified',s.scale>1.01);
 }
 function zoom(frame,s,next,cx,cy){
  const rect=frame.getBoundingClientRect(),x=cx-rect.left-rect.width/2,y=cy-rect.top-rect.height/2;
  next=Math.max(1,Math.min(5,next));const ratio=next/s.scale;
  s.x=x-(x-s.x)*ratio;s.y=y-(y-s.y)*ratio;s.scale=next;draw(frame,s);
 }
 function anchor(s){
  const p=[...s.pointers.values()];
  s.gesture=p.length>1?{distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}:p[0]?{x:p[0].x,y:p[0].y}:null;
 }
 document.addEventListener('wheel',e=>{
  const frame=e.target.closest('.detail-photo-open');if(!frame)return;
  e.preventDefault();const s=state(frame);zoom(frame,s,s.scale*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);
 },{passive:false});
 document.addEventListener('pointerdown',e=>{
  const frame=e.target.closest('.detail-photo-open');if(!frame||e.button!==0)return;
  const s=state(frame);s.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});frame.setPointerCapture(e.pointerId);anchor(s);
 });
 document.addEventListener('pointermove',e=>{
  const frame=e.target.closest('.detail-photo-open');if(!frame)return;const s=state(frame);
  if(!s.pointers.has(e.pointerId))return;e.preventDefault();
  s.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...s.pointers.values()],old=s.gesture;
  if(p.length>1&&old?.distance){const x=(p[0].x+p[1].x)/2,y=(p[0].y+p[1].y)/2,distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   s.x+=x-old.x;s.y+=y-old.y;zoom(frame,s,s.scale*distance/Math.max(1,old.distance),x,y);
  }else if(p.length===1&&old&&s.scale>1){s.x+=p[0].x-old.x;s.y+=p[0].y-old.y;draw(frame,s);}
  anchor(s);
 },{passive:false});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,e=>{
  const frame=e.target.closest('.detail-photo-open');if(!frame)return;const s=state(frame);s.pointers.delete(e.pointerId);anchor(s);
 });
 document.addEventListener('dblclick',e=>{const frame=e.target.closest('.detail-photo-open');if(!frame)return;e.preventDefault();const s=state(frame);zoom(frame,s,1,e.clientX,e.clientY);});
 document.addEventListener('keydown',e=>{const frame=e.target.closest('.detail-photo-open');if(!frame)return;
  if(!['+','=','-','0'].includes(e.key))return;e.preventDefault();const s=state(frame),r=frame.getBoundingClientRect();zoom(frame,s,e.key==='0'?1:s.scale*(e.key==='-'?.8:1.25),r.left+r.width/2,r.top+r.height/2);
 });
})();
