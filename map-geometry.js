'use strict';
window.NanumiMapGeometry = (()=>{
  const R=6371008.8,rad=Math.PI/180;
  function distance(a,b){const h=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2;return 2*R*Math.asin(Math.sqrt(Math.min(1,h)));}
  function destination(center,meters,bearing){
    const lat=center[1]*rad,lng=center[0]*rad,d=meters/R,angle=bearing*rad;
    const y=Math.asin(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(angle));
    const x=lng+Math.atan2(Math.sin(angle)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(y));
    return [x/rad,y/rad];
  }
  function ring(center,meters){const points=Array.from({length:128},(_,i)=>destination(center,meters,i*360/128));return [...points,[...points[0]]];}
  return {distance,destination,ring};
})();
