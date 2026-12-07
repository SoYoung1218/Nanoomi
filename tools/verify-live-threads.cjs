const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('assets/js/app.js','utf8');
function fn(name,next){return source.slice(source.indexOf('async function '+name+'('),source.indexOf(next,source.indexOf('async function '+name+'(')));}
async function main(){
 const post={id:1,remote:true,remaining:5,ended:false};let rows=[{...post,remaining:0,ended:true}],renders=0,restores=0,queries=0;
 const ctx={document:{hidden:false},offline:false,simulatedOffline:false,modal:{open:false},refreshBusy:false,feedLoading:false,isMockSocialUser:()=>false,screen:'detail',authUserId:'u',current:1,
  posts:[post],wishes:{},user:'u',feedTotal:1,feedRows:[],homeQueryKey:()=>'',feedAnchor:()=>({}),restoreFeedAnchor:()=>restores++,render:()=>renders++,updateRefreshedHome:()=>renders++,
  mergeFeed:items=>{for(const item of items){const i=ctx.posts.findIndex(p=>p.id===item.id);if(i<0)ctx.posts.push(item);else ctx.posts[i]=item;}},
  feedStore:{byIds:async()=>{queries++;return rows;}}};
 vm.createContext(ctx);vm.runInContext('let liveFeedBusy=false;'+fn('syncLiveFeed','setInterval(()=>void syncLiveFeed()'),ctx);
 await ctx.syncLiveFeed();assert.equal(ctx.posts[0].remaining,0);assert.equal(ctx.posts[0].ended,true);assert.equal(renders,1);assert.equal(restores,1);
 await ctx.syncLiveFeed();assert.equal(renders,1,'unchanged data must not repaint');
 ctx.document.hidden=true;await ctx.syncLiveFeed();assert.equal(queries,2,'background tabs must not poll');ctx.document.hidden=false;
 rows=[];await ctx.syncLiveFeed();assert.equal(ctx.posts.length,0,'deleted remote row must disappear');
 let resolve;ctx.feedStore.byIds=()=>new Promise(r=>resolve=r);ctx.posts=[post];const pending=ctx.syncLiveFeed();ctx.screen='home';resolve([{...post,remaining:2}]);await pending;assert.equal(ctx.posts[0].remaining,5,'late response must not overwrite a different screen');
 const threads={events:[{id:'e1'}],threadsSearch:new Map(),render:()=>{},isMockSocialUser:()=>false,screen:'communityThreads',communityConcert:'e1',threadsPermalink:value=>/^https:\/\/www\.threads\.com\/@fan\/post\/[\w-]+$/.test(value)?value:'',authClient:{from:table=>{assert.equal(table,'nanumi_threads_posts');return {select(){return this},eq(key,id){assert.equal(key,'event_id');assert.equal(id,'e1');return this},order(){return this},limit:async()=>({data:[{event_id:'e1',author:'fan',published_at:'2026-12-06',summary:'나눔',url:'https://www.threads.com/@fan/post/abc'},{url:'javascript:alert(1)'}]})}}}};
 vm.createContext(threads);vm.runInContext(fn('loadThreads','function threadsFeed'),threads);await threads.loadThreads('e1');assert.equal(threads.threadsSearch.get('e1').posts.length,1);assert.equal(threads.threadsSearch.get('e1').posts[0].event,'e1');
 threads.authClient.from=()=>{throw Error('offline')};await threads.loadThreads('e1');assert.equal(threads.threadsSearch.get('e1').error,true);assert.equal(threads.threadsSearch.get('e1').loading,false);
 console.log('PASS: live quantity/status, deletion, unchanged/background suppression, stale response guard, round filtering, unsafe URL rejection, retry state');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
