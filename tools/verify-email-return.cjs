const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
let serve,confirmed=false,signUpOptions;
const id='11111111-1111-4111-8111-111111111111';
const client={
 rpc:async()=>({data:'approval'}),
 auth:{
  signUp:async options=>{signUpOptions=options;return {data:{user:{id,identities:[{provider:'email'}]},session:null}};},
  admin:{getUserById:async uid=>{assert.equal(uid,id);return {data:{user:{email_confirmed_at:confirmed?'2026-12-08':null}}};}}
 }
};
const ctx={Deno:{env:{get:k=>({SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'server-secret',SUPABASE_ANON_KEY:'public-key'}[k])},serve:fn=>serve=fn},createClient:()=>client,crypto,TextEncoder,TextDecoder,Uint8Array,Date,JSON,Set,URL,Response,Request,btoa,atob};vm.createContext(ctx);
vm.runInContext(stripTypeScriptTypes(fs.readFileSync('supabase/functions/nanumi-signup/index.ts','utf8').replace(/^import.*?;\r?\n/,'')),ctx);
const post=body=>serve(new Request('https://example.supabase.co/functions/v1/nanumi-signup',{method:'POST',body:JSON.stringify(body)}));
(async()=>{
 const response=await post({email:'new@example.test',password:'TestPass12!',redirectTo:'http://127.0.0.1:18085/'}),result=await response.json();
 assert.equal(signUpOptions.options.emailRedirectTo,'https://example.supabase.co/functions/v1/nanumi-signup/confirmed');assert(result.verificationCheck);assert.equal(result.data.session,null);
 let status=await post({action:'verification-status',verificationCheck:result.verificationCheck});assert.equal((await status.json()).verified,false);
 confirmed=true;status=await post({action:'verification-status',verificationCheck:result.verificationCheck});assert.equal((await status.json()).verified,true);
 assert.equal((await post({action:'verification-status',verificationCheck:result.verificationCheck+'bad'})).status,401);
 const page=await serve(new Request('https://example.supabase.co/functions/v1/nanumi-signup/confirmed'));assert.equal(page.status,200);assert((await page.text()).includes('앱으로 돌아가세요.'));
 assert.equal((await post({action:'verification-status',verificationCheck:''})).status,401);
 const source=fs.readFileSync('assets/js/app.js','utf8');assert(source.includes('이메일 인증이 완료됐어요!'));assert(source.includes("data-action=\"verification-login\""));
 console.log('PASS: separate return page, no auto-login session, signed confirmation check, pending/confirmed status, tamper rejection, exact app notice');
})().catch(e=>{console.error(e);process.exitCode=1});
