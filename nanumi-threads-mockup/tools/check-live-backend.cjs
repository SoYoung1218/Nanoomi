// Public API checks only: never creates accounts, posts, or requests.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{}};vm.runInNewContext(fs.readFileSync('auth-config.js','utf8'),context);
const {url,publishableKey}=context.window.nanumiAuthConfig;
const headers={apikey:publishableKey,'content-type':'application/json'};
(async()=>{
 const results=[];
 for(const [name,table,select] of [['concerts','nanumi_events','*'],['artists','nanumi_artists','english_name,korean_name,aliases'],['giveaways','nanumi_giveaway_feed','*']]){
   const r=await fetch(url+'/rest/v1/'+table+'?select='+select+'&limit=1000',{headers});assert.equal(r.status,200,name);const rows=await r.json();assert.ok(rows.length>0,name);results.push({check:'public_'+name,passed:true,count:rows.length});
 }
 for(const table of ['nanumi_profiles','nanumi_wishes','nanumi_requests']){
   const r=await fetch(url+'/rest/v1/'+table+'?select=*&limit=1',{headers});assert.ok([401,403].includes(r.status),table);results.push({check:'guest_denied_'+table,passed:true});
 }
 const settingsResponse=await fetch(url+'/auth/v1/settings',{headers});assert.equal(settingsResponse.status,200);const settings=await settingsResponse.json();assert.equal(settings.external.email,true);results.push({check:'email_provider_enabled',passed:true},{check:'google_provider_enabled',passed:settings.external.google===true});
 const invalid=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers,body:JSON.stringify({email:'not-a-member@nanumi.invalid',password:'invalid-test-only-password'})});assert.ok([400,401].includes(invalid.status));results.push({check:'invalid_login_rejected',passed:true});
 const config=context.window.nanumiMapboxConfig;
 const style=await fetch('https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token='+encodeURIComponent(config.accessToken));assert.equal(style.status,200);assert.ok((await style.json()).layers.length>0);results.push({check:'mapbox_style_access',passed:true});
 fs.writeFileSync('tools/live-backend-results.json',JSON.stringify({checkedAt:new Date().toISOString(),results},null,2));console.log(JSON.stringify(results,null,2));
})().catch(error=>{console.error(error.message,error.cause?.code);process.exitCode=1;});

