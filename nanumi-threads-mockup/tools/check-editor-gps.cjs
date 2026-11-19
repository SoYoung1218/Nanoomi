const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function fixture(state='granted',selected=false){
  const callbacks=[],cleared=[],moves=[],markers=[],events={},message={};
  const permission={state,addEventListener(_,fn){this.change=fn;},removeEventListener(){}};
  const navigator={permissions:{query:async()=>permission},geolocation:{watchPosition(ok,error){callbacks.push({ok,error});return callbacks.length;},clearWatch:id=>cleared.push(id)}};
  const ctx=vm.createContext({window:{},navigator,document:{createElement:()=>({setAttribute(){}})}});
  vm.runInContext(fs.readFileSync('editor-location.js','utf8'),ctx);
  class Marker{constructor(){markers.push(this);}setLngLat(p){this.position=p;return this;}addTo(){return this;}remove(){this.removed=true;}}
  const map={on:(name,fn)=>events[name]=fn,easeTo:o=>moves.push(o),getZoom:()=>15};
  const location=ctx.window.NanumiEditorLocation.attach({map,lib:{Marker},node:{querySelector:()=>message},hasSelection:()=>selected});
  return {callbacks,cleared,moves,markers,events,permission,message,location};
}
(async()=>{
  const a=fixture();await Promise.resolve();
  assert.equal(a.callbacks.length,1,'already granted permission starts location');
  a.callbacks[0].ok({coords:{longitude:127.12,latitude:37.52}});
  assert.equal(a.markers.length,1);assert.equal(a.moves.length,1);
  a.callbacks[0].ok({coords:{longitude:127.121,latitude:37.521}});
  assert.equal(a.markers.length,1);assert.equal(a.moves.length,1,'updates do not repeatedly recenter');
  a.events.remove();assert.deepEqual(a.cleared,[1]);assert.ok(a.markers[0].removed);
  a.callbacks[0].ok({coords:{longitude:1,latitude:1}});assert.equal(a.moves.length,1,'late callbacks ignored after closing');
  const b=fixture('granted',true);await Promise.resolve();b.callbacks[0].ok({coords:{longitude:127,latitude:37}});
  assert.equal(b.moves.length,0,'saved selection keeps the camera');
  b.location.request();assert.deepEqual(b.cleared,[1]);
  b.callbacks[0].ok({coords:{longitude:1,latitude:1}});assert.equal(b.moves.length,0,'superseded callbacks ignored');
  b.callbacks[1].ok({coords:{longitude:127,latitude:37}});assert.equal(b.moves.length,1);
  const c=fixture('prompt');await Promise.resolve();assert.equal(c.callbacks.length,0,'no unsolicited permission request');
  c.location.request();c.callbacks[0].error({code:1});assert.match(c.message.textContent,/권한/);
  const d=fixture();await Promise.resolve();d.permission.state='denied';d.permission.change();assert.deepEqual(d.cleared,[1]);
  console.log('PASS: granted GPS auto-display, blue marker updates, manual recenter, existing selection preserved, denied permission fallback, watch cleanup and stale callbacks');
})().catch(e=>{console.error(e);process.exitCode=1;});
