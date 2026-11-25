const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({window:{}});
for(const file of ['map-geometry.js','map-interaction.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const {distance,destination}=context.window.NanumiMapGeometry,{groups,Selection}=context.window.NanumiMapInteraction;
const origin=[127.127514,37.51916];
const rows=[0,30,31,59].map((metres,i)=>({id:i+1,point:destination(origin,metres,90)}));
assert.deepEqual(Array.from(groups(rows,p=>p.point,distance),g=>Array.from(g.posts,p=>p.id)),[[1,2],[3,4]]);
const state=new Selection();assert.deepEqual(Array.from(state.expand([1,2])),[1,2]);
assert.equal(state.activeId,1);state.choose(2);assert.equal(state.activeId,2);state.choose(1);assert.equal(state.activeId,1);
assert.equal(groups(rows,p=>p.point,distance,state.expanded).filter(g=>g.posts.length===1).length,2);
state.clear();assert.equal(state.activeId,null);assert.equal(state.expanded.size,2);
const restored=new Selection();restored.restore(state.snapshot(),new Set([1,2,3,4]));assert.equal(restored.expanded.size,2);

class Element{
  constructor(tag){this.tag=tag;this.className='';this.children=[];this.style={};this.dataset={};this.attributes={};this.classList={
    add:value=>{this.className+=' '+value;},toggle:(value,on)=>{this.className=this.className.split(' ').filter(c=>c&&c!==value).concat(on?[value]:[]).join(' ');}
  };}
  append(child){this.children.push(child);}setAttribute(k,v){this.attributes[k]=v;}
}
class Marker{constructor({element}){this.element=element;}setLngLat(p){this.point=p;return this;}addTo(){return this;}remove(){this.removed=true;}}
const source=fs.readFileSync('app.js','utf8'),venue={lat:origin[1],lng:origin[0]},posts=[
  {id:10,x:500,y:450,state:'live',name:'포토카드',remaining:18},
  {id:11,x:511,y:450,state:'away',name:'스티커',remaining:8},
  {id:12,x:585,y:450,state:'upcoming',name:'엽서',remaining:12}
];
const point=(p,v)=>[v.lng+(p.x-500)/(111320*Math.cos(v.lat*Math.PI/180)),v.lat-(p.y-450)/111320];
const ctx=vm.createContext({window:context.window,mapSelection:new Selection(),mapCenterMode:'none',formDraft:null,nearby:null,
  document:{createElement:tag=>new Element(tag)},mapPosts:()=>posts,pinCoordinates:point,status:p=>p.state,icon:()=>'',selected:[],JSON,
  updateMapRadius(){},mapSearchCenter:()=>({x:500,y:450}),pickedPoint:null,posts,
  esc:String,art:()=>'<img>',badge:p=>p.state,postNickname:()=> '누미',wishBtn:()=>'',clock:()=> '18:00',button:(label,action)=>'<button data-action="'+action+'">'+label+'</button>'
});
vm.runInContext(source.slice(source.indexOf('function mapPins('),source.indexOf('function updateMapRadius(')),ctx);
vm.runInContext(source.slice(source.indexOf('function mapGiveawayCard('),source.indexOf('function mapScreen(')),ctx);
const entry={node:new Element('div'),map:{getZoom:()=>16,isStyleLoaded:()=>false,project(p){return {x:180+(p[0]-origin[0])*10000,y:180-(p[1]-origin[1])*10000};}},mode:'full',venue,lib:{Marker},markers:[],lastPulse:0};
ctx.mapPins(entry);assert.equal(entry.markers.length,2);assert.match(entry.markers[0].element.children[0].className,/multiple/);
ctx.mapSelection.expand([10,11]);ctx.mapPins(entry);assert.equal(entry.markers.length,3);
assert.equal(entry.markers.filter(m=>m.element.children[0].className.includes('map-spread-pop')).length,2,'only newly expanded gifts pop');
for(const id of [11,10,11]){
  ctx.mapSelection.choose(id);ctx.mapPins(entry);
  const active=entry.markers.filter(m=>m.element.children[0].attributes['aria-pressed']==='true');
  assert.equal(entry.markers.filter(m=>m.element.children[0].className.includes('map-spread-pop')).length,0,'choosing another giveaway never replays expansion');
  assert.equal(active.length,1);assert.equal(active[0].element.children[0].dataset.mapPost,id);
  assert.deepEqual(Array.from(active[0].point),point(posts.find(p=>p.id===id),venue));
  assert.equal(entry.markers.filter(m=>m.element.children[0].className.includes('map-pulse')).length,1);
  const cards=posts.slice(0,2).map(ctx.mapGiveawayCard).join('');assert.equal((cards.match(/map-result is-active/g)||[]).length,1);assert.ok(cards.includes('map-result is-active" data-map-card="'+id+'"'));
  const same=entry.markers;ctx.mapPins(entry);assert.equal(entry.markers,same,'camera redraw must keep marker nodes and avoid replaying pulse');
}
ctx.mapSelection.collapse();ctx.mapPins(entry);
assert.equal(ctx.mapSelection.activeId,11,'regrouping preserves the selected giveaway/card');
const grouped=entry.markers.find(m=>m.element.children[0].className.includes('multiple'));
assert.ok(grouped);assert.equal(grouped.element.children[0].attributes['aria-pressed'],'false');
assert.doesNotMatch(grouped.element.children[0].className,/selected|map-pulse/);
assert.equal(grouped.element.style.zIndex,'2');
const ordinaryGroupClass=grouped.element.children[0].className;
ctx.mapSelection.clear();ctx.mapPins(entry);assert.equal(entry.markers.filter(m=>m.element.children[0].attributes['aria-pressed']==='true').length,0);
assert.equal(entry.markers.find(m=>m.element.children[0].className.includes('multiple')).element.children[0].className,ordinaryGroupClass,'group looks exactly the same before and after closing the card');

const home=vm.createContext({app:{clientWidth:360},homeLogoPill:(name,action,active,pinned)=>'<button data-pinned="'+pinned+'">'+name+'</button>',artistLabel:String,cloverIcon:()=>'<svg></svg>',icon:()=>'',esc:String,button:(name,action)=>'<button data-action="'+action+'">'+name+'</button>'});
vm.runInContext(source.slice(source.indexOf('function homeArtistList('),source.indexOf('function home()')),home);
const rail=home.homeArtistList(['DAY6','BTS'],['DAY6','TWICE','BTS'],'DAY6');
assert.match(rail,/home-fixed-artists/);assert.match(rail,/pinned-artists/);assert.match(rail,/data-drag-rail/);assert.doesNotMatch(rail,/data-action="artists"/);
const interests=['BTS','DAY6','TWICE','Stray Kids','NMIXX','aespa'];
const jyp=home.homeArtistList(interests,['DAY6','TWICE','Stray Kids','NMIXX','ITZY'],'DAY6','JYP');
assert.doesNotMatch(jyp,/BTS|aespa/,'other agencies must not leak into fixed favorites');
assert.equal((jyp.match(/data-pinned="true"/g)||[]).length,4,'every matching favorite is directly available');
assert.match(jyp,/data-pinned="false">ITZY/);assert.match(jyp,/data-filter-rail="pinned-JYP"/);
assert.doesNotMatch(jyp,/home-pinned-more|data-action="pinned-artists"|\+\d/,'no collapsed +N button');
const sm=home.homeArtistList(interests,['aespa','EXO'],'aespa','SM');
assert.match(sm,/data-pinned="true">aespa/);assert.doesNotMatch(sm,/DAY6|TWICE|Stray Kids|NMIXX|BTS/);
const yg=home.homeArtistList(interests,['BLACKPINK','TREASURE'],'','YG');
assert.doesNotMatch(yg,/home-fixed-artists/);assert.match(yg,/data-pinned="false">BLACKPINK/);
const allPinned=home.homeArtistList(interests,['DAY6','TWICE'],'DAY6','JYP');
assert.match(allPinned,/only-pinned/);assert.doesNotMatch(allPinned,/home-artist-scroll/);
const first=home.concertTicket({name:'콘서트',artist:'DAY6',date:'11.23 · 18:00',round:'1회차',venue:'KSPO DOME'}),second=home.concertTicket({name:'콘서트',artist:'DAY6',date:'11.24 · 19:00',round:'2회차',venue:'KSPO DOME'});
assert.match(first,/data-ticket-date>11.23/);assert.match(first,/data-ticket-round><span class="ticket-round-number">1<\/span>회차/);assert.match(second,/data-ticket-date>11.24/);assert.match(second,/data-ticket-round><span class="ticket-round-number">2<\/span>회차/);
console.log('PASS: 30m geographic groups, persistent expansion, exclusive marker/card selection, exact coordinates, one-shot pulse on redraw, fixed favorites and date/round ticket updates');
