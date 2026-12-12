const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../assets/js/app.js'),'utf8');
const fresh={id:'member',email:'member@example.test',identities:[{provider:'google'}],user_metadata:{nanumi_profile:{completed:true}}};
const stale={...fresh,user_metadata:{}};
let oauthCalls=0,route='',restored,fail=false;
const status={textContent:''},button={disabled:false};
const context=vm.createContext({
 authClient:{auth:{getSession:async()=>({data:{session:{user:stale}}}),getUser:async()=>fail?{error:new Error('offline')}:{data:{user:fresh}},signInWithOAuth:async()=>{oauthCalls++;return {data:{url:'https://example.test'}};}}},
 loginStepTimeout:p=>p,authReady:Promise.resolve(),authLogoutTask:Promise.resolve(),authConfig:{},logoutRequested:false,socialLoginError:'',socialProviders:[{id:'google',name:'Google'}],document:{querySelector:()=>status},
 restoreArtistPreferences:account=>{restored=account;},restoreServerProfile:async()=>{},memberProfile:()=>({completed:true}),completeLogin:key=>{route=key;},
 authUserId:null,user:'',sessionStorage:{removeItem(){}},oauthReturnKey:'return',showKakaoLoginFailure(){},
});
vm.runInContext(source.slice(source.indexOf('async function latestAuthenticatedAccount('),source.indexOf('async function resumeSavedLogin(')),context);
vm.runInContext(source.slice(source.indexOf('async function startSocialLogin('),source.indexOf('const isMockSocialUser')),context);
(async()=>{
 assert.equal(await context.latestAuthenticatedAccount({user:stale}),fresh);
 await assert.rejects(context.latestAuthenticatedAccount({user:{id:'other'}}));
 await context.startSocialLogin('google',button);
 assert.equal(oauthCalls,0);assert.equal(route,fresh.email);assert.equal(restored.user_metadata.nanumi_profile.completed,true);
 fail=true;await assert.rejects(context.latestAuthenticatedAccount({user:stale}));
 const persistent=new Map([['token','current']]),tab=new Map([['token','stale']]);
 context.localStorage={getItem:k=>persistent.get(k)??null,setItem:(k,v)=>persistent.set(k,v),removeItem:k=>persistent.delete(k)};
 context.sessionStorage={getItem:k=>tab.get(k)??null,setItem:(k,v)=>tab.set(k,v),removeItem:k=>tab.delete(k)};
 vm.runInContext(source.slice(source.indexOf('const authSessionMemory=new Map();'),source.indexOf('  clearLocalAuthSession=()=>')),context);
 assert.equal(vm.runInContext("authSessionStorage.getItem('token')",context),'current');
 persistent.delete('token');assert.equal(vm.runInContext("authSessionStorage.getItem('token')",context),'stale');assert.equal(persistent.get('token'),'stale');assert.equal(tab.has('token'),false);
 vm.runInContext("authSessionStorage.removeItem('token')",context);assert.equal(persistent.has('token'),false);
 assert.ok(!source.includes("prompt:'select_account consent'"));
 assert.ok(source.includes("if(next==='home')showAppSplash();"));
 console.log('PASS: Google session reuse, fresh account metadata, account identity guard, offline rejection, persistent storage priority, tab-session migration and logout cleanup');
})().catch(error=>{console.error(error);process.exitCode=1;});
