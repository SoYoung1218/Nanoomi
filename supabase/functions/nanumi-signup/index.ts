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
 'Access-Control-Allow-Methods': 'POST, OPTIONS',
 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
};
function validPassword(value: unknown): value is string {
 return typeof value === 'string' && value.length >= 8 && value.length <= 256 &&
 /[A-Za-z]/.test(value) && /[0-9]/.test(value) && /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(value);
}
Deno.serve(async (request: Request) => {
 const reply = (status: number, body: object) => new Response(JSON.stringify(body), {status, headers});
 if (request.method === 'OPTIONS') return new Response(null, {status:204,headers});
 if (request.method !== 'POST') return reply(405,{error:{code:'method_not_allowed'}});
 try {
  const raw = await request.text();
  if (raw.length > 8192) return reply(413,{error:{code:'invalid_request'}});
  const {email,password,redirectTo,validateOnly} = JSON.parse(raw);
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
  const {data,error} = await auth.auth.signUp({email:email.toLowerCase().trim(),password,options:{emailRedirectTo:redirectTo,data:{nanumi_onboarding:true,nanumi_signup_approval:ticket}}});
  if(error)return reply(200,{error:{code:error.code||'signup_failed',message:'회원가입을 완료하지 못했어요.'}});
  return reply(200,{data});
 }catch{return reply(400,{error:{code:'invalid_request'}});}
});
