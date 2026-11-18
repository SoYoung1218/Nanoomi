const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
const refreshSource=source.slice(source.indexOf('async function refresh(scope) {'),source.indexOf('const pullStatus'));
const row=(id,remaining=16)=>({id,remaining});
const initial=Array.from({length:5},(_,i)=>row(i+6));
let release,requests=0;
const gate=new Promise(r=>release=r);
const ctx=vm.createContext({
 refreshBusy:false,feedLoading:false,offline:false,simulatedOffline:false,screen:'home',concert:'d1',feedEpoch:1,
 feedRows:initial.slice(),homePage:2,homePageSize:5,homeRefreshedAt:null,posts:initial.slice(),feedReady:true,feedTotal:12,filter:'all',homeToday:false,
 homeQueryKey:()=> 'd1-all',homeFeedQuery:()=>({event:'d1',state:'all'}),homeEventIds:()=>['d1'],feedAnchor:()=>({scroll:500}),restoreFeedAnchor:s=>assert.equal(s.scroll,500),
 updateHomeTail:()=>{},updateRefreshButtons:()=>{},feedObserver:{disconnect(){}},bindHomeFeed:()=>{},isMockSocialUser:()=>false,
 fromFeed:x=>x,mergeFeed:rows=>{for(const row of rows){const i=ctx.posts.findIndex(p=>p.id===row.id);if(i<0)ctx.posts.push(row);else ctx.posts[i]=row;}},
 feedStore:{page:async opts=>{requests++;assert.equal(opts.size,5);assert.equal(opts.page,2);await gate;return{rows:[...initial.slice(0,4).map(p=>row(p.id,7)),row(11)],total:11,page:2};},byIds:async()=>initial.slice(0,4),todayCount:async()=>15},
 Date,flash:text=>ctx.message=text,render:()=>ctx.renders=(ctx.renders||0)+1
});
vm.runInContext(refreshSource,ctx);
(async()=>{
 const pending=ctx.refresh('home');assert.equal(ctx.refreshBusy,true);assert.equal(ctx.feedRows.length,5);
 await ctx.refresh('home');assert.equal(requests,1,'duplicate refresh blocked');release();await pending;
 assert.equal(ctx.refreshBusy,false);assert.equal(ctx.feedRows.length,5,'five-item page retained');
 assert.equal(ctx.feedRows.at(-1).id,11,'new post included');assert.equal(ctx.posts.find(p=>p.id===6).remaining,7);
 assert.ok(!ctx.posts.some(p=>p.id===10),'deleted/private post evicted');assert.equal(ctx.feedMore,true);
 assert.equal(ctx.feedCursor.id,11);assert.equal(ctx.homePage,2);assert.equal(ctx.renders,1);assert.ok(ctx.homeRefreshedAt);const refreshedAt=ctx.homeRefreshedAt;
 ctx.feedStore.page=async()=>{throw Error('offline')};const before=JSON.stringify(ctx.feedRows);
 await ctx.refresh('home');assert.equal(JSON.stringify(ctx.feedRows),before,'error retains cards');assert.equal(ctx.refreshBusy,false);
 assert.match(ctx.message,/다시 시도/);assert.equal(ctx.homeRefreshedAt,refreshedAt,'failed refresh retains previous time');
 ctx.feedStore.window=async()=>{ctx.feedEpoch++;return{rows:[],total:0}};
 await ctx.refresh('home');assert.equal(JSON.stringify(ctx.feedRows),before,'late response cannot overwrite new filter');
 console.log('PASS: bulk refresh retains loaded window; new/changed/deleted rows; duplicate guard; error retention; stale-filter response guard');
})().catch(e=>{console.error(e);process.exitCode=1;});
