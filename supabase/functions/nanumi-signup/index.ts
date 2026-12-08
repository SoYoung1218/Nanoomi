import { createClient } from 'npm:@supabase/supabase-js@2';

const allowedRedirects = new Set([
 'http://172.20.10.2:18084/',
 'http://127.0.0.1:18085/',
 'http://127.0.0.1:18081/', 'http://127.0.0.1:18083/',
 'http://127.0.0.1:18084/', 'http://127.0.0.1:18088/',
 'http://localhost:18088/', 'kr.nanumi.app://login-callback/',
]);
const headers = {
 'Access-Control-Allow-Origin': '*',
 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
};
const encoded=(value:Uint8Array)=>btoa(String.fromCharCode(...value)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decoded=(value:string)=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function verificationKey(){return crypto.subtle.importKey('raw',new TextEncoder().encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!+'|nanumi-email-status-v1'),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function verificationTicket(id:string){const payload=encoded(new TextEncoder().encode(JSON.stringify({id,exp:Date.now()+24*60*60*1000})));return payload+'.'+encoded(new Uint8Array(await crypto.subtle.sign('HMAC',await verificationKey(),new TextEncoder().encode(payload))));}
async function verificationOwner(ticket:unknown){
 if(typeof ticket!=='string'||ticket.length>1024)throw Error('ticket');
 const [payload,signature,...extra]=ticket.split('.');if(!payload||!signature||extra.length||!await crypto.subtle.verify('HMAC',await verificationKey(),decoded(signature),new TextEncoder().encode(payload)))throw Error('ticket');
 const value=JSON.parse(new TextDecoder().decode(decoded(payload)));if(!/^[a-f0-9-]{36}$/i.test(value.id)||!Number.isFinite(value.exp)||value.exp<Date.now())throw Error('ticket');return value.id;
}
function confirmationPage(){return '앱으로 돌아가세요.\n\n이 창을 닫고 나누미 앱에서 이메일 인증 결과를 확인해 주세요.';}
function validPassword(value: unknown): value is string {
 return typeof value === 'string' && value.length >= 8 && value.length <= 256 &&
 /[A-Za-z]/.test(value) && /[0-9]/.test(value) && /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(value);
}
Deno.serve(async (request: Request) => {
 const reply = (status: number, body: object) => new Response(JSON.stringify(body), {status, headers});
 if (request.method === 'OPTIONS') return new Response(null, {status:204,headers});
 if(request.method==='GET'&&new URL(request.url).pathname.endsWith('/confirmed'))return new Response(confirmationPage(),{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
 if (request.method !== 'POST') return reply(405,{error:{code:'method_not_allowed'}});
 try {
  const raw = await request.text();
  if (raw.length > 8192) return reply(413,{error:{code:'invalid_request'}});
  const {email,password,redirectTo,validateOnly,action,verificationCheck,token} = JSON.parse(raw);
  if(action==='verify-code'||action==='resend-code'){
   let id;try{id=await verificationOwner(verificationCheck);}catch{return reply(200,{error:{code:'invalid_verification_check'}});}
   const url=Deno.env.get('SUPABASE_URL')!;
   const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
   const owner=await admin.auth.admin.getUserById(id);if(owner.error||!owner.data.user?.email)return reply(503,{error:{code:'verification_unavailable'}});
   const auth=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   if(action==='resend-code'){const {error}=await auth.auth.resend({type:'signup',email:owner.data.user.email});return reply(200,error?{error:{code:error.code||'resend_failed'}}:{sent:true});}
   if(typeof token!=='string'||!/^\d{6,10}$/.test(token))return reply(200,{error:{code:'invalid_code'}});
   const {data,error}=await auth.auth.verifyOtp({email:owner.data.user.email,token,type:'email'});
   if(error)return reply(200,{error:{code:error.code||'invalid_code'}});
   const verified=data.user?.id===id&&Boolean(data.user?.email_confirmed_at);
   if(data.session){const signedOut=await auth.auth.signOut({scope:'local'});if(signedOut.error)return reply(503,{error:{code:'verification_unavailable'}});}
   return reply(200,{verified});
  }
  if(action==='verification-status'){
   let id;try{id=await verificationOwner(verificationCheck);}catch{return reply(401,{error:{code:'invalid_verification_check'}});}
   const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data,error}=await admin.auth.admin.getUserById(id);if(error)return reply(503,{error:{code:'verification_unavailable'}});
   return reply(200,{verified:Boolean(data.user?.email_confirmed_at)});
  }
  if (!validPassword(password)) return reply(200,{error:{code:'weak_password',message:'영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.'}});
  // Password-only validation is useful for diagnostics and never creates an account.
  if (validateOnly === true) return reply(200,{valid:true,policy:'letters_digits_symbols_min8'});
  if (typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(200,{error:{code:'email_address_invalid'}});
  if (!allowedRedirects.has(redirectTo)) return reply(200,{error:{code:'redirect_not_allowed'}});
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:ticket,error:ticketError} = await admin.rpc('nanumi_prepare_signup',{candidate_email:email.toLowerCase().trim()});
  if (ticketError||!ticket) return reply(503,{error:{code:'signup_unavailable'}});
  // Keep Supabase email confirmation, duplicate protection and normal Auth storage.
  // The service key is never passed to the client or used for creating the user.
  const auth = createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error} = await auth.auth.signUp({email:email.toLowerCase().trim(),password,options:{emailRedirectTo:url+'/functions/v1/nanumi-signup/confirmed',data:{nanumi_onboarding:true,nanumi_signup_approval:ticket}}});
  if(error)return reply(200,{error:{code:error.code||'signup_failed',message:'회원가입을 완료하지 못했어요.'}});
  return reply(200,{data,verificationCheck:data.user?.id&&!data.session&&data.user.identities?.length?await verificationTicket(data.user.id):null});
 }catch{return reply(400,{error:{code:'invalid_request'}});}
});
