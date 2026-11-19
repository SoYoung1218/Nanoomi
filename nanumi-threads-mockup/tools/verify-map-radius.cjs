const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../map-geometry.js'),'utf8'),ctx);
const geo=ctx.window.NanumiMapGeometry;
// Independent vector-based arc length, rather than the implementation's haversine.
const vector=p=>{const a=p[1]*Math.PI/180,b=p[0]*Math.PI/180;return [Math.cos(a)*Math.cos(b),Math.cos(a)*Math.sin(b),Math.sin(a)];};
function arc(a,b){a=vector(a);b=vector(b);const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return 6371008.8*Math.atan2(Math.hypot(...cross),a.reduce((s,v,i)=>s+v*b[i],0));}
let checked=0;
for(const center of [[127.127514,37.51916],[126.8671,37.4982],[129.0756,35.1796]]){
  for(const radius of [100,300,500,1000]){
    const points=geo.ring(center,radius);
    assert.equal(points.length,129);assert.equal(JSON.stringify(points[0]),JSON.stringify(points.at(-1)));
    for(const p of points){assert(Math.abs(arc(center,p)-radius)<.001);checked++;}
    assert(geo.distance(center,geo.destination(center,radius-.01,90))<radius);
    assert(geo.distance(center,geo.destination(center,radius+.01,90))>radius);
    assert(Math.abs(arc(geo.destination(center,radius,0),geo.destination(center,radius,180))-2*radius)<.001);
  }
}
console.log(`PASS: ${checked} circle vertices within 1mm; radius/diameter and just-inside/outside filtering at all 4 radii and 3 centres.`);
