const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
let values={},profile=null,route='',returns=0,failure=false;
const context=vm.createContext({Date,Set,Number,window:{},user:'fan',demoAuth:false,localMapPreview:false,previewInterestsKey:'preview',minute:60000,
  sessionStorage:{getItem:()=>null,removeItem(){}},read:(key,fallback)=>key in values?values[key]:fallback,write:(key,value)=>values[key]=value,
  memberProfile:()=>profile,registration:null,move:screen=>{route=screen;},openInterests:()=>{route='interests';context.signupFlow=false;},showLoginWelcome:()=>{route='welcome';},authReturn:{screen:'home'},
  interestDraft:[],favorites:{},favoriteAgencies:{},artists:[['DAY6','JYP']],events:[],interestsSaving:false,signupFlow:false,
  app:{querySelectorAll:()=>[]},document:{querySelector:()=>({textContent:''})},
  authClient:{auth:{updateUser:async()=>({error:failure?Error('offline'):null})}},isMockSocialUser:()=>false,returnAfterAuth:()=>returns++,changeEvent(){},finishRegistration:async()=>{throw Error('must not finish a profile before required terms');}});
vm.runInContext(source.slice(source.indexOf('function completeLogin('),source.indexOf('async function localPasswordVerifier(')),context);
const start=source.indexOf("    case 'interests-finish': {");
vm.runInContext("async function finishChoice(arg){switch('interests-finish'){"+source.slice(start,source.indexOf("    case 'post-preview':",start))+"}}",context);
async function main(){
  context.completeLogin('fan');assert.equal(route,'interests','a new authenticated account sees artists first');
  context.interestDraft=['DAY6'];failure=true;await context.finishChoice('save');assert.equal(values['onboarded:fan'],undefined,'failed persistence never marks onboarding complete');
  failure=false;await context.finishChoice('save');assert.equal(values['onboarded:fan'],true);assert.equal(route,'joinTerms');assert.equal(context.registration.interestsChosen,true);
  context.completeLogin('fan');assert.equal(route,'joinTerms','unfinished required profile resumes without asking for artists again');
  profile={completed:true};context.completeLogin('fan');assert.equal(route,'welcome','finished members go to the normal welcome/home path');
  values={};context.favorites={};context.interestDraft=[];context.completeLogin('fan');assert.equal(route,'interests');await context.finishChoice('');assert.equal(values['onboarded:fan'],true);assert.equal(returns,1,'skip completes the step for a member with a profile');
  context.completeLogin('fan');assert.equal(route,'welcome','skip is also remembered');
  console.log('PASS: first sign-in opens artists; save failure stays incomplete; save/skip persist; required profile resumes afterward; returning members bypass selection.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
