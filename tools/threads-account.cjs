'use strict';
const {randomBytes}=require('node:crypto');
// Local preview adapter. Tokens never enter browser storage or response bodies.
// A deployed app needs the same routes on its HTTPS backend and durable encrypted storage.
function createThreadsAccount({env=process.env,fetcher=fetch,now=Date.now}={}){
 const states=new Map(),accounts=new Map();
 const send=(res,status,data)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(data));
 const configured=()=>Boolean(env.THREADS_APP_ID&&env.THREADS_APP_SECRET&&env.THREADS_REDIRECT_URI&&env.NANUMI_SUPABASE_ANON_KEY);
 async function identity(req){
  if(!/^Bearer [\w.-]+$/.test(req.headers.authorization||''))throw Error('unauthorized');
  const r=await fetcher('https://hcvtcbdxzvyrdkfkbcvu.supabase.co/auth/v1/user',{headers:{Authorization:req.headers.authorization,apikey:env.NANUMI_SUPABASE_ANON_KEY},signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('unauthorized');const user=await r.json();if(!user.id)throw Error('unauthorized');return user.id;
 }
 return async function handle(req,res,url){
  if(!url.pathname.startsWith('/__nanumi_threads/'))return false;
  const remote=req.socket.remoteAddress;
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote)){send(res,403,{message:'이 연결은 로컬 미리보기 전용이에요.'});return true;}
  const expected='http://'+req.headers.host;
  if(req.headers.origin&&req.headers.origin!==expected){send(res,403,{message:'앱에서 다시 연결해 주세요.'});return true;}
  if(!configured()){send(res,503,{code:'threads_setup_required',message:'내 Threads 글을 가져오려면 Meta 개발자 앱 연결이 필요해요. 아직 연결 설정 전이에요.'});return true;}
  for(const [state,value] of states)if(value.expires<now())states.delete(state);
  for(const [uid,value] of accounts)if(value.expires<now())accounts.delete(uid);
  try{
   if(url.pathname==='/__nanumi_threads/callback'&&req.method==='GET'){
    const state=url.searchParams.get('state'),pending=states.get(state);states.delete(state);
    const cookie=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('nanumi_threads_state='))?.slice('nanumi_threads_state='.length);
    if(!pending||pending.expires<now()||cookie!==state||!url.searchParams.get('code')){send(res,400,{message:'Threads 연결을 취소했거나 시간이 지났어요. 앱에서 다시 연결해 주세요.'});return true;}
    const body=new URLSearchParams({client_id:env.THREADS_APP_ID,client_secret:env.THREADS_APP_SECRET,grant_type:'authorization_code',redirect_uri:env.THREADS_REDIRECT_URI,code:url.searchParams.get('code')});
    const response=await fetcher('https://graph.threads.net/oauth/access_token',{method:'POST',body,signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('upstream');const token=await response.json();if(!token.access_token)throw Error('upstream');
    accounts.set(pending.uid,{token:token.access_token,expires:now()+Number(token.expires_in||3600)*1000});
    res.writeHead(303,{Location:expected+'/?threads=connected','Cache-Control':'no-store','Set-Cookie':'nanumi_threads_state=; HttpOnly; SameSite=Lax; Path=/__nanumi_threads/; Max-Age=0'}).end();return true;
   }
   const uid=await identity(req);
   if(url.pathname==='/__nanumi_threads/connect'&&req.method==='POST'){
    const state=randomBytes(32).toString('hex');states.set(state,{uid,expires:now()+10*60000});
    const authorize=new URL('https://threads.net/oauth/authorize');authorize.search=new URLSearchParams({client_id:env.THREADS_APP_ID,redirect_uri:env.THREADS_REDIRECT_URI,scope:'threads_basic',response_type:'code',state}).toString();
    res.setHeader('Set-Cookie','nanumi_threads_state='+state+'; HttpOnly; SameSite=Lax; Path=/__nanumi_threads/; Max-Age=600');send(res,200,{url:authorize.href});return true;
   }
   if(url.pathname==='/__nanumi_threads/posts'&&req.method==='GET'){
    const account=accounts.get(uid);if(!account){send(res,409,{code:'threads_connect_required',message:'내 Threads 계정을 먼저 연결해 주세요.'});return true;}
    const endpoint=new URL('https://graph.threads.net/v1.0/me/threads');endpoint.searchParams.set('fields','id,text,username,timestamp,permalink');endpoint.searchParams.set('limit','50');
    const after=url.searchParams.get('after');if(after){if(after.length>1024)throw Error('cursor');endpoint.searchParams.set('after',after);}
    const response=await fetcher(endpoint,{headers:{Authorization:'Bearer '+account.token},signal:AbortSignal.timeout(12000)});
    if(response.status===401||response.status===403){accounts.delete(uid);send(res,409,{code:'threads_connect_required',message:'Threads 연결이 만료됐어요. 다시 연결해 주세요.'});return true;}
    if(!response.ok)throw Error('upstream');const data=await response.json();
    send(res,200,{posts:(data.data||[]).map(p=>({id:p.id,text:p.text||'',author:p.username||'',published:p.timestamp,url:p.permalink||''})),after:data.paging?.next?data.paging?.cursors?.after||null:null});return true;
   }
   send(res,404,{message:'요청한 연결을 찾지 못했어요.'});return true;
  }catch(error){send(res,error.message==='unauthorized'?401:502,{message:error.message==='unauthorized'?'다시 로그인한 뒤 내 Threads를 연결해 주세요.':'Threads에서 내 글을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.'});return true;}
 };
}
module.exports={createThreadsAccount};
