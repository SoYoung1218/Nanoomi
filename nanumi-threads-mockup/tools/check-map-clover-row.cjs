const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
let width=320;
const context=vm.createContext({app:{clientWidth:480,querySelector:()=>({clientWidth:width})},Math,
  mapSelection:{activeId:1},cloverIcon:()=>'<svg/>',esc:String,
  button:(label,action,classes,attributes)=>'<button class="'+classes+'" data-action="'+action+'" '+attributes+'>'+label+'</button>'});
vm.runInContext(source.slice(source.indexOf('function mapCloverCapacity('),source.indexOf('function mapPlaceItems(')),context);
const items=Array.from({length:12},(_,i)=>({id:i+1,name:'나눔 '+(i+1)}));
for(width of [240,260,320,380,430]){
  const capacity=context.mapCloverCapacity();
  const buttonWidth=(width-60-8-(capacity-1)*4)/capacity;
  assert(buttonWidth>=36,'touch buttons stay at least 36px wide');
  assert(buttonWidth<47,'unused room becomes another clover when space allows');
  const html=context.mapCardNavigation(items);
  assert.equal((html.match(/data-map-clover=/g)||[]).length,capacity);
  assert.match(html,/이 장소 나눔 전체보기/);
  context.mapSelection.activeId=12;
  assert.match(context.mapCardNavigation(items),/data-map-clover="12"/,'selected item remains reachable at the end of the list');
  context.mapSelection.activeId=1;
  assert.doesNotMatch(context.mapCardNavigation(items.slice(0,capacity)),/이 장소 나눔 전체보기/);
}
assert.match(fs.readFileSync('map-home-experience.css','utf8'),/left:10px;right:50px/);
let reduced=false,calls=[],cancelled=0;
context.matchMedia=()=>({matches:reduced});
context.app.querySelector=selector=>{assert.equal(selector,'.map-clover-button.is-active>svg');return {animate:(frames,options)=>{calls.push({frames,options});return {cancel:()=>cancelled++};}};};
vm.runInContext(source.slice(source.indexOf('function pulseMapClover('),source.indexOf('function updateMapCardNavigation(')),context);
context.pulseMapClover();assert.equal(calls.length,1);assert.equal(calls[0].options.iterations,1);assert.equal(calls[0].options.duration,190);
context.pulseMapClover();assert.equal(calls.length,2);assert.equal(cancelled,1,'a new tap replaces the previous effect');
reduced=true;context.pulseMapClover();assert.equal(calls.length,2,'reduced motion does not bounce');
console.log('PASS: clovers fill available width before close button; responsive capacity; minimum hit width; overflow list and active selection remain accessible.');
