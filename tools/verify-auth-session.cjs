const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../assets/js/app.js'),'utf8');
new vm.Script(source);
assert(source.indexOf('let clearLocalAuthSession=')<source.indexOf('const authReady ='));
assert(source.indexOf('let authLogoutTask=')<source.indexOf('const authReady ='));
const routing=source.slice(source.indexOf('function nanumiBackendUrl('),source.indexOf('async function initializeAuth()'));
const context={URL,window:{nanumiBackendProxy:true},location:{href:'http://127.0.0.1:18084/',origin:'http://127.0.0.1:18084',hostname:'127.0.0.1'},authConfig:{url:'https://example.supabase.co'}};vm.createContext(context);vm.runInContext(routing,context);
assert.equal(context.nanumiBackendUrl('https://example.supabase.co/auth/v1/token?grant_type=password'),'http://127.0.0.1:18084/__nanumi_backend/auth/v1/token?grant_type=password');
assert.equal(context.nanumiBackendUrl(new URL('https://example.supabase.co/rest/v1/rpc/nanumi_current_profile')),'http://127.0.0.1:18084/__nanumi_backend/rest/v1/rpc/nanumi_current_profile');
assert.equal(context.nanumiBackendUrl('https://other.example/auth/v1/token'),'https://other.example/auth/v1/token');
context.window.nanumiBackendProxy=false;assert.equal(context.nanumiBackendUrl('https://example.supabase.co/auth/v1/token'),'https://example.supabase.co/auth/v1/token');
// Refresh tokens rotated by another tab must supersede this tab's memory cache.
const tokenValues=new Map();let rejectTokenWrite=false;
const tokenStorage={getItem:key=>tokenValues.get(key)??null,setItem(key,value){if(rejectTokenWrite)throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});tokenValues.set(key,value);},removeItem:key=>tokenValues.delete(key)};
const adapterSource=source.slice(source.indexOf('const authSessionMemory=new Map();'),source.indexOf('  clearLocalAuthSession=()=>{'))+';globalThis.adapter=authSessionStorage;';
const firstTab={localStorage:tokenStorage},secondTab={localStorage:tokenStorage};
for(const tab of [firstTab,secondTab]){vm.createContext(tab);vm.runInContext(adapterSource,tab);}
firstTab.adapter.setItem('session','initial');secondTab.adapter.setItem('session','rotated');assert.equal(firstTab.adapter.getItem('session'),'rotated');
const reopenedTab={localStorage:tokenStorage};vm.createContext(reopenedTab);vm.runInContext(adapterSource,reopenedTab);assert.equal(reopenedTab.adapter.getItem('session'),'rotated');
secondTab.adapter.removeItem('session');assert.equal(firstTab.adapter.getItem('session'),null);
firstTab.adapter.setItem('session','persisted');rejectTokenWrite=true;firstTab.adapter.setItem('session','memory-fallback');assert.equal(firstTab.adapter.getItem('session'),'memory-fallback');rejectTokenWrite=false;firstTab.adapter.setItem('session','persisted-again');assert.equal(reopenedTab.adapter.getItem('session'),'persisted-again');
assert(source.includes('persistSession:true,autoRefreshToken:true'));
console.log('PASS: cross-tab refresh, reopening session, explicit logout propagation, quota fallback, automatic refresh settings');
(async()=>{
 let release,cleared=false,signedIn=false;
 const logout={logoutClient:{auth:{signOut:()=>new Promise(resolve=>release=resolve)}},clearLocalAuthSession(){assert(!signedIn);cleared=true},console};vm.createContext(logout);
 const begin=source.indexOf('      authLogoutTask=(async()=>{');const end=source.indexOf('      break;',begin);assert(begin>=0);vm.runInContext(source.slice(begin,end),logout);
 const next=(async()=>{await logout.authLogoutTask;assert(cleared);signedIn=true})();await Promise.resolve();assert(!signedIn);release();await next;assert(signedIn);
 const profileSource=source.slice(source.indexOf('async function restoreServerProfile('),source.indexOf('async function loadArtistCatalog'));
 let saved;const profile={authClient:{rpc:async()=>({error:{code:'PGRST202'}}),from(){return{select(){return this},eq(key,value){assert.equal(value,'owner');return this},limit:async()=>({data:[{id:'owner',nickname:'Numi',photo_url:'',role:'receiver',marketing:false}],error:null})}}},write:(key,value)=>saved=value,Error};vm.createContext(profile);vm.runInContext(profileSource,profile);await profile.restoreServerProfile({id:'owner',email:'test@example.test'});assert.equal(saved.nickname,'Numi');
 const registrationSource=source.slice(source.indexOf('async function finishRegistration('),source.indexOf('const screens={'));
 let profileRow,metadataPayload;
 const registrationContext={registration:{terms:true,privacy:true,nickname:'Numi',photo:'data:image/png;base64,TEST_PHOTO',role:'receiver',marketing:false},validNickname:()=>true,isMockSocialUser:()=>false,demoAuth:false,user:'test@example.test',storagePrefix:'test:',authClient:{auth:{getUser:async()=>({data:{user:{id:'owner'}}}),updateUser:async payload=>{metadataPayload=payload;return {error:null};}},from:()=>({upsert:async row=>{profileRow=row;return {error:null};}})},write:()=>{},read:()=>({}),localStorage:{removeItem:()=>{}},Date,Error};
 vm.createContext(registrationContext);vm.runInContext(registrationSource,registrationContext);await registrationContext.finishRegistration([]);
 assert.equal(profileRow.photo_url,'data:image/png;base64,TEST_PHOTO');assert.equal(metadataPayload.data.nanumi_profile.photo,'');assert.equal(metadataPayload.data.nanumi_profile.nickname,'Numi');assert(source.includes('data.session?.access_token?.length>8192'));
 console.log('PASS: photo retained in profile, excluded from JWT metadata, legacy oversized token recovery');
 console.log('PASS: initialization order, local routing, production routing, logout/relogin ordering, own-profile fallback');
})().catch(error=>{console.error(error);process.exitCode=1});