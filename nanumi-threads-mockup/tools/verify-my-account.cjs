const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{},crypto:require('node:crypto').webcrypto});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../my-account.js'),'utf8'),ctx);
const Service=ctx.window.NanumiAccount;
function client(){
  const state={user:{id:'own-user',email:'fan@example.test',identities:[{provider:'google'}],user_metadata:{nanumi_interests:['DAY6'],nanumi_notifications:{enabled:true,start:false,wishes:true,notices:false}}},available:true,updates:[],profile:null,owner:null,uploads:[],removed:[],failProfile:false,failSettings:false};
  return {state,auth:{getUser:async()=>({data:{user:state.user},error:null}),updateUser:async({data})=>{state.updates.push(data);return {error:state.failSettings?{message:'failed'}:null};}},rpc:async()=>({data:state.available,error:null}),storage:{from:()=>({upload:async(p)=>{state.uploads.push(p);return {error:null};},getPublicUrl:p=>({data:{publicUrl:'https://images.example/'+p}}),remove:async p=>{state.removed.push(...p);return {};}})},from:table=>{assert.equal(table,'nanumi_profiles');return {update:value=>{state.profile=value;return {eq:(column,id)=>{assert.equal(column,'id');state.owner=id;return {select:()=>({single:async()=>({data:state.failProfile?null:{id,...value,role:'receiver'},error:state.failProfile?{code:'42501'}:null})})};}};}};}};
}
async function main(){
  const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
  const ui=vm.createContext({user:'fan@example.test',requests:[],favorites:{},profile:{nickname:'누미팬',role:'receiver'},memberProfile:()=>ui.profile,sharingFan:()=>ui.profile.role==='giver',heading:s=>s,icon:()=>'',button:(s,a)=>'<button data-action="'+a+'">'+s+'</button>',esc:s=>String(s??'').replaceAll('<','&lt;'),notificationDraft:{enabled:false,start:false,wishes:true,notices:true},notificationSaving:false,settingsError:'',accountInfo:{email:'fan@example.test',providers:['google']}});
  vm.runInContext(app.slice(app.indexOf('function menu('),app.indexOf('function artistFields(')),ui);
  assert(!ui.my().includes('내가 등록한 나눔'));ui.profile.role='giver';assert(ui.my().includes('내가 등록한 나눔'));
  assert.equal((ui.accountSettings().match(/✓ 연결됨/g)||[]).length,1);assert.equal((ui.accountSettings().match(/연결되지 않음/g)||[]).length,3);
  assert.equal((ui.notificationSettings().match(/disabled/g)||[]).length,5);
  const api=client(),service=new Service(api);
  const account=await service.account();assert.deepEqual(Array.from(account.providers),['google']);assert.equal(account.notifications.start,false);
  const settings=await service.saveNotifications({enabled:false,start:false,wishes:true,notices:true});assert.equal(settings.enabled,false);assert.equal(settings.start,false);assert.deepEqual(Object.keys(api.state.updates[0]),['nanumi_notifications']);
  await service.saveProfile({nickname:'누미팬',currentPhoto:'https://old.example/avatar',id:'other-user',role:'giver'});
  assert.equal(api.state.owner,'own-user');assert.deepEqual(Object.keys(api.state.profile).sort(),['nickname','photo_url']);
  api.state.available=false;await assert.rejects(service.saveProfile({nickname:'중복닉네임'}),/이미 사용/);api.state.available=true;
  await assert.rejects(service.saveProfile({nickname:'a'}),/2~12/);
  await assert.rejects(service.saveProfile({nickname:'누미팬',file:{type:'image/svg+xml',size:30}}),/2MB/);assert.equal(api.state.uploads.length,0);
  api.state.failProfile=true;
  await assert.rejects(service.saveProfile({nickname:'누미팬',file:{type:'image/png',size:10},currentPhoto:'old-avatar'}),/저장하지/);
  assert.equal(api.state.uploads.length,1);assert.equal(api.state.removed[0],api.state.uploads[0]);assert(!api.state.removed.includes('old-avatar'));
  api.state.failSettings=true;await assert.rejects(service.saveNotifications({enabled:true}),/저장하지/);
  api.state.user=null;await assert.rejects(service.saveNotifications({enabled:true}),/로그인/);await assert.rejects(service.saveProfile({nickname:'누미팬'}),/로그인/);
  console.log('PASS: own-profile scope, nickname/photo validation, cleanup of failed new uploads, notification persistence/failure, identity truth and signed-out write guards.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
