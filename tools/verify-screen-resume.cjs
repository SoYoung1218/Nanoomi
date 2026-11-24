const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const functions=source.slice(source.indexOf('function move(next,'),source.indexOf('function requireUser('));
async function main(){
  let saved;const events={};
  const context=vm.createContext({mapCloverDemo:false,read:()=>true,console,screen:'map',current:42,concert:'d1',artist:'DAY6',homeAgency:'JYP',filter:'live',homeToday:false,homePage:2,introPage:0,radius:300,includeClosed:true,mapWishOnly:false,mapCenterMode:'venue',nearby:null,mapCamera:{venue:'d1',center:{lng:127.12,lat:37.52},zoom:17.5},selected:[42],previous:{screen:'home',current:0},window:{scrollY:120,scrollTo:({top})=>{context.window.scrollY=top;},addEventListener:(key,fn)=>events[key]=fn},location:{hash:''},sessionStorage:{setItem:(_key,value)=>saved=value},currentViewKey:'test',requestAnimationFrame:fn=>fn(),render:()=>{},reloadedView:null,user:'',memberProfile:()=>null,resetMapCamera:()=>{},events:[{id:'d1'}],artists:[['DAY6','JYP']],agencies:['JYP'],mapRadii:[100,300,500,1000],posts:[{id:42,event:'d1'}],feedStore:{forEvent:async()=>[{id:42}]},replaceEventFeed:()=>{},reloadHomeFeed:async()=>{},changeHomePage:async()=>{},mergeFeed:()=>{}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../map-interaction.js'),'utf8'),context);
  context.mapSelection=new context.window.NanumiMapInteraction.Selection();
  context.mapSelection.expand([42]);
  vm.runInContext(functions,context);
  context.saveCurrentView();
  const original=JSON.parse(saved);
  assert.equal(original.radius,300);assert.equal(original.mapCamera.zoom,17.5);assert(!/password|token|email/.test(saved));
  context.reloadedView=original;context.screen='boot';context.radius=500;context.mapCamera=null;context.concert=null;
  assert.equal(await context.restoreReloadedView(),true);
  assert.equal(context.screen,'map');assert.equal(context.radius,300);assert.equal(context.mapCamera.zoom,17.5);assert.equal(context.window.scrollY,120);
  context.reloadedView={...original,screen:'my'};context.screen='boot';await context.restoreReloadedView();assert.equal(context.screen,'home');
  context.reloadedView={...original,radius:999,screen:'map',mapWishOnly:true};context.screen='boot';await context.restoreReloadedView();assert.equal(context.radius,500);assert.equal(context.mapWishOnly,false);
  context.screen='joinTerms';context.user='member';context.memberProfile=()=>({completed:false});assert.equal(await context.restoreReloadedView(),false);
  console.log('PASS: map screen/camera/radius/scroll resume; invalid radius fallback; guest permission guard; incomplete registration guard; no credentials stored.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
