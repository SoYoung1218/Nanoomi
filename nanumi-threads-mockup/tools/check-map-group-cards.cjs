const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8'),window={};
vm.runInNewContext(fs.readFileSync('map-interaction.js','utf8'),{window});
const posts=Array.from({length:4},(_,i)=>({id:i+1,name:'나눔 '+(i+1),place:'동문 '+i,remaining:10-i,start:Date.now(),x:500+i*6,y:450+i*2}));
let cards=[],clovers=[],html='',fitted,sheetTitle='',sheetHtml='',closed=0;
const dock={scrollTop:0,getBoundingClientRect:()=>({top:100}),querySelectorAll:()=>cards,
  querySelector:selector=>cards.find(c=>selector.includes('"'+c.dataset.mapCard+'"')),
  scrollTo({top}){this.scrollTop=top;}
};
const app={querySelector(selector){
  if(selector==='.map-dock')return dock;
},querySelectorAll:selector=>selector==='[data-map-clover]'?clovers:cards};
const venue={id:'d1',venue:'KSPO DOME',round:'1회차',lat:37.51916,lng:127.127514};
const ctx=vm.createContext({window,app,mapSelection:new window.NanumiMapInteraction.Selection(),posts,selected:[],mapPosts:()=>posts,event:()=>venue,
  mapWishOnly:false,includeClosed:true,mapRadii:[100,300,500,1000],radius:500,mapCenterMode:'venue',
  esc:String,art:()=>'<img>',badge:()=>'<span>진행 중</span>',postNickname:()=> '누미팬',wishBtn:()=>'',clock:()=> '18:00',cloverIcon:()=>'<svg></svg>',icon:()=>'',
  showModal:(title,body)=>{sheetTitle=title;sheetHtml=body;},closeModal:()=>closed++,flash:()=>{},
  button:(label,action,style='',extra='')=>'<button data-action="'+action+'" '+extra+'>'+label+'</button>',pill:()=>'',mapView:()=>'',refreshButton:()=>'',heading:()=>'',empty:()=>'',
  matchMedia:()=>({matches:false}),Math,Date,
  pinCoordinates:(p,v)=>[v.lng+(p.x-500)/88000,v.lat-(p.y-450)/111320],
  liveMaps:new Map([['full',{venue,node:{clientHeight:520},map:{fitBounds:(bounds,options)=>fitted={bounds,options}}}]]),
});
ctx.render=()=>{
  html=ctx.mapScreen();
  cards=[{dataset:{mapCard:String(ctx.mapSelection.activeId)},getBoundingClientRect:()=>({top:100})}];
  clovers=Array.from(ctx.selected,id=>({dataset:{mapClover:String(id)},classList:{toggle(){}},setAttribute(key,value){this[key]=value;}}));
};
vm.runInContext(source.slice(source.indexOf('function mapGiveawayCard('),source.indexOf('function threadsShare(')),ctx);
vm.runInContext(source.slice(source.indexOf('function selectMapPost('),source.indexOf('function setZoom(')),ctx);
ctx.selectMapPost(1,{expand:[1,2,3,4]});
assert.equal((html.match(/data-map-card=/g)||[]).length,1);assert.equal((html.match(/data-map-clover=/g)||[]).length,4);assert.doesNotMatch(html,/map-card-counter|map-card-step/);
assert.equal(fitted.options.maxZoom,20);assert.ok(fitted.options.padding.bottom>220);
for(const id of [2,3,4,1]){
  ctx.selectMapPost(id);ctx.updateMapCardNavigation();
  assert.equal(ctx.mapSelection.activeId,id);assert.equal(ctx.selected.length,4);assert.equal(dock.scrollTop,0);
  assert.equal((html.match(/data-map-card=/g)||[]).length,1);assert.ok(html.includes('data-map-card="'+id+'"'));
  assert.equal(clovers.filter(c=>c['aria-pressed']==='true').length,1);assert.equal(clovers.find(c=>c['aria-pressed']==='true').dataset.mapClover,String(id));
  assert.equal((html.match(/map-result is-active/g)||[]).length,1);
}
assert.match(fs.readFileSync('map-home-experience.css','utf8'),/\.giveaway-map-screen \.map-dock\{[^}]*overflow:hidden/);
console.log('PASS: four clovers switch a single visible card; only the chosen giveaway is rendered, no card scroll or numeric controls, marker selection stays paired');
posts.push({...posts[0],id:5,name:'나눔 5',x:505,y:451});
ctx.selectMapPost(1,{expand:[1,2,3,4,5]});
assert.equal((html.match(/data-map-clover=/g)||[]).length,5);assert.doesNotMatch(html,/data-action="map-place-list"/);assert.equal(ctx.mapSelection.expanded.size,5);
posts.push({...posts[0],id:6,name:'나눔 6',x:509,y:452});
const previousFit=fitted;ctx.selectMapPost(1,{expand:[1,2,3,4,5,6]});
assert.equal((html.match(/data-map-clover=/g)||[]).length,0);assert.match(html,/data-action="map-place-list"/);assert.match(html,/이 장소 나눔 전체보기/);assert.match(html,/has-map-many/);
assert.equal(ctx.mapSelection.expanded.size,0,'large groups stay grouped');assert.equal(fitted,previousFit,'large groups do not scatter or zoom on expand');
ctx.openMapPlaceList();assert.equal(sheetTitle,'이 장소 나눔 전체보기');assert.equal((sheetHtml.match(/data-action="map-place-pick:/g)||[]).length,6);
ctx.selectMapPlacePost(6);assert.equal(closed,1);assert.equal(ctx.mapSelection.activeId,6);assert.equal((html.match(/data-map-card=/g)||[]).length,1);assert.ok(html.includes('data-map-card="6"'));
ctx.selectMapPlacePost(999);assert.equal(ctx.mapSelection.activeId,6,'cannot select outside the active location');assert.equal(closed,1);
const restored=new window.NanumiMapInteraction.Selection();restored.restore({activeId:6,expanded:[1,2,3,4,5,6],families:[[1,2,3,4,5,6]]},new Set([1,2,3,4,5,6]));assert.equal(restored.expanded.size,0);
console.log('PASS: exactly five clovers; six items use a complete location list; choosing the last item closes the list and displays only that card; large clusters and stale selection guards maintained');
