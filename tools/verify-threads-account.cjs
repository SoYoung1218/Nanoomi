const assert=require('node:assert/strict');
const {createThreadsAccount}=require('./threads-account.cjs');
function response(){return {headers:{},writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);return this;},setHeader(k,v){this.headers[k]=v;},end(body){this.body=body;}};}
async function main(){
 const req=(path,method='GET',uid='user1',cookie)=>({url:path,method,headers:{host:'127.0.0.1:18085',origin:'http://127.0.0.1:18085',authorization:'Bearer '+uid,cookie},socket:{remoteAddress:'127.0.0.1'}});
 async function call(handler,path,method,uid,cookie){const r=response();await handler(req(path,method,uid,cookie),r,new URL(path,'http://localhost'));return r;}
 const unavailable=createThreadsAccount({env:{}});let r=await call(unavailable,'/__nanumi_threads/posts');assert.equal(r.status,503);assert.equal(JSON.parse(r.body).code,'threads_setup_required');
 const env={THREADS_APP_ID:'test',THREADS_APP_SECRET:'test-secret',THREADS_REDIRECT_URI:'http://127.0.0.1:18085/__nanumi_threads/callback',NANUMI_SUPABASE_ANON_KEY:'test-public-key'};
 const fetcher=async(url,options)=>{
  if(String(url).includes('/auth/v1/user'))return {ok:true,json:async()=>({id:options.headers.Authorization.slice(7)})};
  if(String(url).includes('/oauth/access_token'))return {ok:true,json:async()=>({access_token:'private-threads-token',expires_in:3600})};
  assert.equal(new URL(url).pathname,'/v1.0/me/threads');assert.equal(options.headers.Authorization,'Bearer private-threads-token');
  return {ok:true,json:async()=>({data:[{id:'p1',text:'나눔해요',username:'fan',permalink:'https://www.threads.com/@fan/post/abc',timestamp:'2026-12-06'}]})};
 };
 const handler=createThreadsAccount({env,fetcher});r=await call(handler,'/__nanumi_threads/connect','POST');assert.equal(r.status,200);const state=new URL(JSON.parse(r.body).url).searchParams.get('state');
 const cookie='nanumi_threads_state='+state;r=await call(handler,'/__nanumi_threads/callback?state='+state+'&code=test','GET','user1',cookie);assert.equal(r.status,303);
 r=await call(handler,'/__nanumi_threads/posts','GET');assert.equal(r.status,200);assert.equal(JSON.parse(r.body).posts.length,1);assert.ok(!r.body.includes('private-threads-token'));
 r=await call(handler,'/__nanumi_threads/posts','GET','user2');assert.equal(r.status,409,'another app account cannot read the connected account');
 r=await call(handler,'/__nanumi_threads/callback?state='+state+'&code=test','GET','user1',cookie);assert.equal(r.status,400,'OAuth state cannot be replayed');
 const foreign=req('/__nanumi_threads/posts');foreign.headers.origin='https://foreign.example';r=response();await handler(foreign,r,new URL(foreign.url,'http://localhost'));assert.equal(r.status,403);
 console.log('PASS: setup-required, own-account OAuth, server-only tokens, account isolation, state replay rejection, foreign origin rejection');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
