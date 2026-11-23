const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function fixture(){
  const handlers={},capture={};let selected='DAY6';
  const rail={scrollLeft:50,isConnected:true,classList:{add(){},remove(){}},setPointerCapture(){},hasPointerCapture:()=>false,contains:target=>target===child};
  const child={closest:selector=>selector==='[data-drag-rail]'?rail:null};
  const ctx=vm.createContext({Date,window:{addEventListener(){}},document:{addEventListener:(name,fn,options)=>{(options===true?capture:handlers)[name]=fn;}}});
  vm.runInContext(fs.readFileSync('artist-rail.js','utf8'),ctx);ctx.window.NanumiArtistRail.install();
  const pointer=(name,x,type='mouse')=>handlers[name]({target:child,pointerId:1,pointerType:type,isPrimary:true,button:0,clientX:x,cancelable:true,preventDefault(){}});
  const click=()=>{let stopped=false;capture.click({target:child,detail:1,preventDefault(){},stopImmediatePropagation(){stopped=true;}});if(!stopped)selected='TWICE';return stopped;};
  return {rail,pointer,click,selected:()=>selected};
}
const drag=fixture();drag.pointer('pointerdown',200);drag.pointer('pointermove',130);drag.pointer('pointerup',130);
assert.equal(drag.rail.scrollLeft,120);assert.equal(drag.click(),true);assert.equal(drag.selected(),'DAY6');
const click=fixture();click.pointer('pointerdown',200);click.pointer('pointerup',200);assert.equal(click.click(),false);assert.equal(click.selected(),'TWICE');
const touch=fixture();touch.pointer('pointerdown',200,'touch');touch.pointer('pointermove',100,'touch');assert.equal(touch.rail.scrollLeft,50,'touch is left to native browser scrolling');
const nextClick=fixture();nextClick.pointer('pointerdown',200);nextClick.pointer('pointermove',130);nextClick.pointer('pointerup',130);nextClick.pointer('pointerdown',180);nextClick.pointer('pointerup',180);assert.equal(nextClick.click(),false,'a fresh short click is not swallowed by a preceding drag');
console.log('PASS: mouse drag scrolls without changing selection, short clicks select, touch uses native scrolling');
