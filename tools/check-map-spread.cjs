const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('map-interaction.js','utf8'),context);
const {Selection,spreadOffsets}=context.window.NanumiMapInteraction;
for(const count of [2,3,4,5])for(const width of [260,320,480])for(const height of [112,160,320]){
  const selection=new Selection(),ids=Array.from({length:count},(_,i)=>i+1);selection.expand(ids);
  const pins=ids.map((id,i)=>({point:{x:width/2+i*.5,y:height/2+i*.4},posts:[{id}]}));
  const before=JSON.stringify(pins),viewport={width,height};
  const offsets=spreadOffsets(pins,p=>p.point,p=>p,selection,viewport);
  const targets=pins.map(pin=>{const [dx,dy]=offsets.get(pin.posts[0].id);return {x:pin.point.x+dx,y:pin.point.y+dy};});
  for(let i=0;i<count;i++){
    assert(targets[i].x>=23.9&&targets[i].x<=width-23.9&&targets[i].y>=23.9&&targets[i].y<=height-23.9,'48px hit targets stay inside the available map');
    for(let j=i+1;j<count;j++)assert(Math.abs(targets[i].x-targets[j].x)>=59.9||Math.abs(targets[i].y-targets[j].y)>=59.9,'hit rectangles remain separate, including five overlapping giveaways');
  }
  assert.equal(JSON.stringify(pins),before,'registered coordinates are immutable');
  selection.choose(ids.at(-1));
  assert.deepEqual([...spreadOffsets(pins,p=>p.point,p=>p,selection,viewport)],[...offsets],'selection does not rearrange expanded gifts');
  selection.collapse();assert.equal(spreadOffsets(pins,p=>p.point,p=>p,selection).size,0);
}
const selection=new Selection();selection.expand([1,2]);
const apart=[{point:{x:40,y:40},posts:[{id:1}]},{point:{x:200,y:200},posts:[{id:2}]}];
assert.equal(spreadOffsets(apart,p=>p.point,p=>p,selection).size,0,'naturally separated gifts stay at their coordinates');
selection.expand([1,2,3,4,5,6]);assert.equal(selection.expanded.size,0,'six or more retain the existing full-place list');
const css=fs.readFileSync('map-spread.css','utf8');assert.match(css,/width:48px;height:48px/);assert.match(css,/pointer-events:none/);assert.match(css,/prefers-reduced-motion:reduce/);
console.log('PASS: 2–5 overlapping gifts separate into non-overlapping 48px touch targets; compact viewports; immutable coordinates; stable selection; zoom-out regroup; six-item list; reduced motion.');
