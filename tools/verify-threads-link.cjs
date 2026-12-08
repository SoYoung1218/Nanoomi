'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
let handler,owned=true,eventFound=true,saved=null;
const tables={};
function table(name){let filters={};const q={select(){return q;},eq(k,v){filters[k]=v;return q;},gt(){return q;},delete(){return q;},async maybeSingle(){if(name==='nanumi_threads_accounts')return {data:{threads_user_id:'user-one',username:'owner',token_cipher:await encrypt('secret-token'),expires_at:new Date(Date.now()+60000).toISOString()}};if(name==='nanumi_events')return {data:eventFound?{id:filters.id}:null};return {data:null};},async upsert(row){saved=row;return {error:null};},async insert(){return {error:null};}};return q;}
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'service',THREADS_TOKEN_KEY:Buffer.alloc(32,7).toString('base64'),THREADS_APP_ID:'app',THREADS_APP_SECRET:'secret'};
async function encrypt(text){const iv=crypto.getRandomValues(new Uint8Array(12)),key=await crypto.subtle.importKey('raw',Buffer.alloc(32,7),'AES-GCM',false,['encrypt']);return Buffer.from(iv).toString('base64')+'.'+Buffer.from(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text))).toString('base64');}
const source=stripTypeScriptTypes(fs.readFileSync('supabase/functions/nanumi-threads/index.ts','utf8').replace(/^import .*?;\r?\n/,''));
const ctx={createClient:()=>({auth:{getUser:async token=>({data:{user:token==='valid'?{id:'owner-id'}:null},error:token!=='valid'})},from:table}),Deno:{env:{get:k=>env[k]},serve:fn=>handler=fn},crypto,TextEncoder,TextDecoder,Uint8Array,Date,URL,URLSearchParams,Response,Request,AbortSignal,btoa,atob,fetch:async(url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer secret-token');
 return Response.json({id:'post1',username:owned?'owner':'stranger',owner:{id:owned?'user-one':'user-two'},text:'나눔 안내',timestamp:'2026-12-08T00:00:00Z',permalink:'https://www.threads.com/@owner/post/abc'});
}};
vm.runInNewContext(source,ctx);
const request=(payload,token='valid')=>new Request('https://example.supabase.co/functions/v1/nanumi-threads/link',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload)});
(async()=>{
 const body={postId:'post1',eventId:'event-two',confirmPublic:true};
 assert.equal((await handler(request(body,'invalid'))).status,401);
 assert.equal((await handler(request({...body,confirmPublic:false}))).status,400);
 eventFound=false;assert.equal((await handler(request(body))).status,400);eventFound=true;
 owned=false;assert.equal((await handler(request(body))).status,403);assert.equal(saved,null);owned=true;
 assert.equal((await handler(request(body))).status,200);assert.equal(saved.event_id,'event-two');assert.equal(saved.owner_id,'owner-id');assert.equal(saved.author,'owner');assert.equal(saved.url,'https://www.threads.com/@owner/post/abc');
 const expired=new Request('https://example.supabase.co/functions/v1/nanumi-threads/callback?state=invalid&code=x');assert.equal((await handler(expired)).status,400);
 console.log('PASS: authentication, consent, valid round, own-account ownership, exact round link, invalid OAuth state');
})().catch(e=>{console.error(e);process.exitCode=1;});
