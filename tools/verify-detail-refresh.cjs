const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('assets/js/app.js','utf8');
const start=source.indexOf('async function refresh(scope)');
let row={id:1,remaining:0,ended:true},renders=0,messages=[];
const ctx={refreshBusy:false,feedLoading:false,offline:false,simulatedOffline:false,screen:'detail',current:1,concert:'e',feedEpoch:0,authUserId:'u',
 homeQueryKey:()=>'',feedAnchor:()=>({}),updateHomeTail:()=>{},app:{querySelector:()=>null},
 posts:[{id:1,remaining:5}],detailQuantityCheckedAt:new Map(),feedStore:{get:async()=>row},showRefreshComplete:time=>messages.push(String(time)),
 mergeFeed:items=>{ctx.posts=items},render:()=>renders++,restoreFeedAnchor:()=>{},flash:s=>messages.push(s)};
vm.createContext(ctx);vm.runInContext(source.slice(start,source.indexOf('const pullStatus',start)),ctx);
(async()=>{
 await ctx.refresh('detail');assert.equal(ctx.posts[0].remaining,0);assert.equal(ctx.posts[0].ended,true);assert.equal(renders,1);assert.ok(ctx.detailQuantityCheckedAt.get(1));assert.equal(ctx.refreshBusy,false);
 let resolve;ctx.feedStore.get=()=>new Promise(r=>resolve=r);const pending=ctx.refresh('detail');ctx.current=2;resolve({id:1,remaining:8});await pending;assert.equal(ctx.posts[0].remaining,0,'late response must not update another detail');assert.equal(renders,1);
 ctx.current=1;ctx.feedStore.get=async()=>{throw Error('offline')};await ctx.refresh('detail');assert.equal(ctx.posts[0].remaining,0,'failure must preserve visible data');assert.equal(ctx.refreshBusy,false);assert.match(messages.at(-1),/다시 시도/);
 ctx.feedStore.get=async()=>null;await ctx.refresh('detail');assert.equal(ctx.posts.length,0,'deleted giveaway must disappear');
 console.log('PASS: detail refresh updates quantity/status/timestamp, guards late responses, preserves data on failure, releases busy state, handles deletion');
})().catch(e=>{console.error(e);process.exitCode=1});
