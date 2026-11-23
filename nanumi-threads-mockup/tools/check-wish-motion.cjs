const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
let now=0,next=0,reduced=false;
const timers=new Map(),finished=[];
const ctx=vm.createContext({window:{},Date,Map,Promise,setTimeout:(fn,delay)=>{const id=++next;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)});
vm.runInContext(fs.readFileSync('wish-motion.js','utf8'),ctx);
const motion=new ctx.window.NanumiWishMotion({now:()=>now,reduced:()=>reduced,onEnd:id=>finished.push(id)});
function advance(ms){now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn();}}
async function main(){
  motion.start(1,true);advance(60);motion.start(2,true);
  assert.equal((motion.particles(1).match(/class="wish-particle[ "]/g)||[]).length,7);
  const rising=motion.particles(1,true);
  assert.match(rising,/wish-card-particles/);
  const paths=[...rising.matchAll(/--x:(\d+)%;--dx:(-?\d+)px;--dy:(-?\d+)px/g)];
  assert.equal(paths.length,7);
  for(const [,x,dx,dy] of paths){
    assert(Number(dy)<0,'all card hearts travel upward');
    for(const t of [0,.25,.5,.75,1]){
      const px=320*Number(x)/100+Number(dx)*t,py=128-14+Number(dy)*t;
      assert(px>=5&&px<=315&&py>=5&&py<=123,'hearts remain inside a small card');
    }
  }
  assert.equal(motion.state(1).duration,420);assert.equal(motion.state(2).duration,420);
  assert.match(motion.attributes(1).style,/-60ms/);assert.match(motion.attributes(2).style,/-0ms/);
  advance(360);assert.equal(motion.locked(1),false);assert.equal(motion.locked(2),true);
  advance(60);assert.deepEqual(finished,[1,2]);
  motion.start(3,false);assert.match(motion.attributes(3).className,/wish-remove/);
  assert.equal((motion.particles(3).match(/class="wish-particle[ "]/g)||[]).length,3);
  assert.equal((motion.particles(3).match(/wish-spark/g)||[]).length,3,'removal uses fading sparkles instead of hearts');
  assert.equal(motion.state(3).duration,300);const pending=motion.finished(3);advance(300);await pending;
  reduced=true;motion.start(4,true);assert.equal(motion.particles(4),'');assert.equal(motion.state(4).duration,120);advance(120);reduced=false;
  let resolveRequest,calls=0;
  Object.assign(ctx,{user:'fan',authUserId:'uid',wishBusy:new Set(),wishMotion:motion,wishes:{},posts:[],app:{querySelectorAll:()=>[]},write:()=>{},isMockSocialUser:()=>false,
    feedStore:{wish:()=>{calls++;return new Promise(resolve=>{resolveRequest=resolve;});}},updateWishControls:()=>{}});
  vm.runInContext(source.slice(source.indexOf('async function setWish('),source.indexOf('function feedRecord(')),ctx);
  Object.assign(ctx,{art:()=>'',badge:()=>'',esc:String,postNickname:()=> 'fan',wishBtn:()=>''});
  vm.runInContext(source.slice(source.indexOf('function homeGiveawayCard('),source.indexOf('function card(')),ctx);
  const row={id:10,remote:true};
  const first=ctx.setWish(row,true);
  assert.equal(ctx.wishBusy.has(10),true);assert.equal(await ctx.setWish(row,true),false);assert.equal(calls,1);
  assert.equal(motion.locked(10),false,'no success effect before the server accepts the write');
  resolveRequest();assert.equal(await first,true);assert.deepEqual(Array.from(ctx.wishes.fan),[10]);assert.equal(motion.locked(10),true);
  assert.match(ctx.homeGiveawayCard(row),/wish-card-glow/);
  assert.doesNotMatch(ctx.homeGiveawayCard({id:11}),/wish-card-glow/);
  assert.equal(await ctx.setWish(row,false),false,'rapid follow-up taps cannot reverse an in-flight animation');
  advance(420);
  assert.doesNotMatch(ctx.homeGiveawayCard(row),/wish-card-glow/,'outline glow ends once and does not become a saved-state decoration');
  const remove=ctx.setWish(row,false);resolveRequest();assert.equal(await remove,true);assert.deepEqual(Array.from(ctx.wishes.fan),[]);assert.equal(motion.state(10).on,false);advance(300);
  ctx.feedStore.wish=async()=>{throw Error('offline');};
  await assert.rejects(()=>ctx.setWish(row,true));assert.deepEqual(Array.from(ctx.wishes.fan),[]);assert.equal(motion.locked(10),false);assert.equal(ctx.wishBusy.size,0);
  ctx.user='';assert.equal(await ctx.setWish(row,true),false);
  console.log('PASS: per-card 420/300ms effects; spreading hearts vs fading sparkles; one-shot outline glow on the tapped card; independent timers; reduced motion; request/motion locks; successful writes only.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
