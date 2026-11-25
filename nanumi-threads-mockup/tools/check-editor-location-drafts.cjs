const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const handlers={},venue={id:'d1',lat:37.52,lng:127.12};
const error={hidden:true},label={},hint={textContent:'위치를 골라 주세요.'};
const node={clientWidth:350,clientHeight:280,dataset:{map:'editor',venue:'d1'},querySelector:s=>s==='.venue-map-error'?error:{}};
let options,pins=0;
class MapStub{constructor(o){options=o;this.touchZoomRotate={disableRotation(){}};}on(k,fn){handlers[k]=fn;}resize(){}getCanvas(){return {};}}
const ctx=vm.createContext({window:{maplibregl:{Map:MapStub},mapboxgl:{Map:MapStub},nanumiMapboxConfig:{style:'mapbox://styles/test',accessToken:'public-test'}},venueMapStyle:'https://tiles.openfreemap.org/styles/liberty',styleVenueMap:(_old,next)=>next,document:{querySelectorAll:()=>[node]},events:[venue],liveMaps:new Map(),mapSelection:{pulse:0},formDraft:{x:null,y:null},longitudeMeters:()=>88000,mapCamera:null,initialMapZoom:15,
  app:{querySelector:s=>s==='.place-picked'?label:hint},mapPins:()=>pins++,removeMap(){},venueCenter:v=>[v.lng,v.lat],pinCoordinates:(p,v)=>[v.lng+(p.x-500)/88000,v.lat-(p.y-450)/111320],saveCurrentView(){},setTimeout:()=>1,clearTimeout(){},console});
vm.runInContext(app.slice(app.indexOf('function drawMaps()'),app.indexOf('function hideMapGiveaways()')),ctx);
vm.runInContext('drawMaps()',ctx);
assert.equal(options.style,ctx.venueMapStyle,'editor uses the same map style as the map tab');
handlers.click({lngLat:{lng:venue.lng+.001,lat:venue.lat+.001}});
assert.equal(ctx.formDraft.x,588);assert.equal(ctx.formDraft.y,339);
assert.equal(hint.textContent,'');assert.match(label.textContent,/지정했어요/);assert.ok(pins>=2);
ctx.window.maplibregl={Map:MapStub};delete ctx.window.mapboxgl;ctx.venueMapStyle='https://tiles.openfreemap.org/styles/liberty';ctx.liveMaps.clear();
vm.runInContext('drawMaps()',ctx);assert.equal(options.style,ctx.venueMapStyle,'missing Mapbox script still creates a fallback map');

const data=new Map();
// Structured cloning matches IndexedDB's File/Blob-preserving storage boundary.
const indexedDB={open(){const request={};queueMicrotask(()=>{request.result={
  transaction(){const tx={};tx.objectStore=()=>({
    put(value,key){data.set(key,structuredClone(value));queueMicrotask(()=>tx.oncomplete());return {};},
    get(key){const r={result:structuredClone(data.get(key))};queueMicrotask(()=>tx.oncomplete());return r;},
    delete(key){data.delete(key);queueMicrotask(()=>tx.oncomplete());return {};}
  });return tx;},close(){}
};request.onsuccess();});return request;}};
vm.runInContext(fs.readFileSync('post-drafts.js','utf8'),vm.createContext({window:ctx.window,indexedDB,Date,Promise,JSON,Error}));
(async()=>{
  const store=ctx.window.NanumiPostDrafts;
  const draft={...ctx.formDraft,name:'작성 중',remaining:NaN,photos:[{url:'photo.png',kind:'물품',file:new Blob(['goods'],{type:'image/png'})}]};
  await store.save('account-a',draft);draft.name='수정 중';
  const saved=await store.load('account-a');
  assert.equal(saved.draft.name,'작성 중');assert.equal(saved.draft.x,588);
  assert.ok(Number.isNaN(saved.draft.remaining));assert.equal(await saved.draft.photos[0].file.text(),'goods');
  assert.equal(await store.load('account-b'),undefined);
  assert.equal(await store.load('account-a',33),undefined);
  await store.save('account-a',{...draft,id:33});await store.remove('account-a');
  assert.equal(await store.load('account-a'),undefined);assert.equal((await store.load('account-a',33)).draft.id,33);
  console.log('PASS: inline map tap saves coordinates; drafts preserve images and incomplete fields, isolate accounts/posts, clear only after publishing');
})().catch(e=>{console.error(e);process.exitCode=1;});
