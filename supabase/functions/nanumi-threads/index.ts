import {createClient} from 'npm:@supabase/supabase-js@2';
const env=(k:string)=>Deno.env.get(k)||'';
const base=env('SUPABASE_URL');
const callback=base+'/functions/v1/nanumi-threads/callback';
const admin=createClient(base,env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
const hotspotReturn='http://192.168.137.1:18085/';
const returns=()=>new Set([
 ...((env('THREADS_ALLOWED_RETURN_URLS')||'http://127.0.0.1:18085/').split(',').map(x=>x.trim())),
 hotspotReturn,
]);
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
const bytes=(s:string)=>new TextEncoder().encode(s);
const b64=(a:Uint8Array)=>btoa(String.fromCharCode(...a));
const unb64=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(){const raw=unb64(env('THREADS_TOKEN_KEY'));if(raw.length!==32)throw Error('setup');return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
async function seal(token:string){const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),bytes(token));return b64(iv)+'.'+b64(new Uint8Array(cipher));}
async function open(cipher:string){const [iv,data]=cipher.split('.');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},await key(),unb64(data)));}
async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),n=>n.toString(16).padStart(2,'0')).join('');}
async function graph(path:string,token:string){const r=await fetch('https://graph.threads.com/v1.0/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});if(!r.ok){const failure=await r.json().catch(()=>({}));const reason=String(failure.error?.message||'').replace(/[A-Za-z0-9_-]{60,}/g,'[redacted]').slice(0,240);throw Object.assign(Error(r.status===401||r.status===403?'reconnect':'upstream'),{reason,graphCode:Number(failure.error?.code||0)});}return r.json();}
async function account(uid:string){const {data,error}=await admin.from('nanumi_threads_accounts').select('*').eq('owner_id',uid).maybeSingle();if(error)throw Error('storage');if(!data||Date.parse(data.expires_at)<=Date.now())throw Error('reconnect');return {...data,token:await open(data.token_cipher)};}
const permalink=(s:string)=>/^https:\/\/(?:www\.)?threads\.(?:com|net)\/@[\w.]+\/post\/[\w-]+\/?$/.test(s)?s.replace('threads.net','threads.com').replace('https://threads.com','https://www.threads.com').replace(/\/$/,''):'';
const mediaFields='id,text,username,timestamp,permalink,media_type,media_url,children{media_type,media_url}';
function photos(p:any){return (p.media_type==='CAROUSEL_ALBUM'?p.children?.data||[]:[p]).filter((m:any)=>m.media_type==='IMAGE'&&typeof m.media_url==='string').slice(0,10);}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const url=new URL(req.url),action=url.pathname.split('/').pop();
 try{
  if(action==='callback'&&req.method==='GET'){
   const state=url.searchParams.get('state');if(!state||state.length>128)return reply(400,{message:'인증 요청이 유효하지 않아요.'});
   // Atomically consume the one-time state; never trust redirect URLs from the callback.
   const {data:pending,error}=await admin.from('nanumi_threads_oauth_states').delete().eq('state_hash',await hash(state)).gt('expires_at',new Date().toISOString()).select().maybeSingle();
   if(error||!pending||!returns().has(pending.return_url))return reply(400,{message:'연결 시간이 지났어요. 나누미에서 다시 연결해 주세요.'});
   const back=new URL(pending.return_url);
   if(url.searchParams.has('error')||!url.searchParams.get('code')){back.searchParams.set('threads','cancelled');return Response.redirect(back,303);}
   const r=await fetch('https://graph.threads.com/oauth/access_token',{method:'POST',body:new URLSearchParams({client_id:env('THREADS_APP_ID'),client_secret:env('THREADS_APP_SECRET'),grant_type:'authorization_code',redirect_uri:callback,code:url.searchParams.get('code')!}),signal:AbortSignal.timeout(15000)});
   if(!r.ok){const failure=await r.json().catch(()=>({}));throw Error('oauth_short_'+r.status+'_'+Number(failure.error?.code||failure.code||0));}const short=await r.json();if(!short.access_token)throw Error('upstream');
   const exchange=new URL('https://graph.threads.com/access_token');exchange.search=new URLSearchParams({grant_type:'th_exchange_token',client_secret:env('THREADS_APP_SECRET'),access_token:short.access_token}).toString();
   // Long-lived exchange is optional: a valid short-lived grant can still read posts.
   let long={access_token:short.access_token,expires_in:Number(short.expires_in)||3600};
   try{const lr=await fetch(exchange,{signal:AbortSignal.timeout(15000)});if(lr.ok){const candidate=await lr.json();if(candidate.access_token&&candidate.expires_in)long=candidate;}}catch{/* Keep the valid short-lived grant. */}
   let me;try{me=await graph('me?fields=id,username',long.access_token);}catch(e){throw Object.assign(Error('oauth_graph_failed'),{reason:(e as any)?.reason||'',graphCode:(e as any)?.graphCode||0});}
   let cipher;try{cipher=await seal(long.access_token);}catch{throw Error('oauth_encrypt_failed');}
   const {error:save}=await admin.from('nanumi_threads_accounts').upsert({owner_id:pending.owner_id,threads_user_id:me.id,username:me.username,token_cipher:cipher,expires_at:new Date(Date.now()+long.expires_in*1000).toISOString(),updated_at:new Date().toISOString()});if(save)throw Error('oauth_save_'+(save.code||'storage'));
   back.searchParams.set('threads','connected');return Response.redirect(back,303);
  }
  const auth=req.headers.get('Authorization')||'';
  const {data:{user},error}=await admin.auth.getUser(auth.replace(/^Bearer /,''));
  if(error||!user)return reply(401,{message:'로그인 후 다시 시도해 주세요.'});
  let input:any={};if(req.method==='POST'){const raw=await req.text();if(raw.length>16384)return reply(413,{message:'요청이 너무 커요.'});input=JSON.parse(raw||'{}');}
  if(action==='connect'&&req.method==='POST'){
   if(!env('THREADS_APP_ID')||!env('THREADS_APP_SECRET')||!env('THREADS_TOKEN_KEY'))throw Error('setup');
   if(!returns().has(input.returnUrl))return reply(400,{message:'허용된 나누미 주소에서 연결해 주세요.'});
   const state=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
   const {error:save}=await admin.from('nanumi_threads_oauth_states').insert({state_hash:await hash(state),owner_id:user.id,return_url:input.returnUrl,expires_at:new Date(Date.now()+600000).toISOString()});if(save)throw Error('storage');
   // Threads excludes the trailing-slash OAuth path and #weblink from iOS Universal Links.
   const target=new URL('https://threads.com/oauth/authorize');
   target.search=new URLSearchParams({client_id:env('THREADS_APP_ID'),redirect_uri:callback,scope:'threads_basic',response_type:'code',state}).toString();
   return reply(200,{url:target.href});
  }
  if(action==='posts'&&req.method==='GET'){
   const a=await account(user.id),after=url.searchParams.get('after')||'';if(after.length>1024)return reply(400,{message:'다시 불러와 주세요.'});
   const q=new URLSearchParams({fields:mediaFields,limit:'50'});if(after)q.set('after',after);
   const result=await graph('me/threads?'+q,a.token);
   return reply(200,{posts:(result.data||[]).filter((p:any)=>permalink(p.permalink||'')&&String(p.text||'').includes('나눔')).map((p:any)=>({id:p.id,text:p.text||'',author:a.username,published:p.timestamp,url:permalink(p.permalink),photoCount:photos(p).length})),after:result.paging?.next?result.paging?.cursors?.after||null:null});
  }
  if(action==='photo'&&req.method==='POST'){
   if(!/^[\w-]{1,100}$/.test(input.postId||'')||!Number.isInteger(input.index)||input.index<0||input.index>9)return reply(400,{message:'사진 요청을 확인해 주세요.'});
   const a=await account(user.id),p=await graph(encodeURIComponent(input.postId)+'?fields='+encodeURIComponent(mediaFields+',owner'),a.token);
   if(String(p.owner?.id||p.owner)!==String(a.threads_user_id)||p.username!==a.username)return reply(403,{message:'본인 게시글 사진만 가져올 수 있어요.'});
   const image=photos(p)[input.index];if(!image)return reply(404,{message:'사진을 찾지 못했어요.'});
   const target=new URL(image.media_url);if(target.protocol!=='https:'||!['fbcdn.net','cdninstagram.com'].some(host=>target.hostname===host||target.hostname.endsWith('.'+host)))throw Error('upstream');
   const response=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(20000)});
   const type=(response.headers.get('content-type')||'').split(';')[0];if(!response.ok||!['image/jpeg','image/png','image/webp','image/gif'].includes(type))throw Error('upstream');
   const reader=response.body!.getReader(),chunks:Uint8Array[]=[];let size=0;
   while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>10*1024*1024){await reader.cancel();return reply(413,{message:'사진이 너무 커요. 직접 추가해 주세요.'});}chunks.push(value);}
   const data=new Uint8Array(size);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
   let raw='';for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
   return reply(200,{dataUrl:'data:'+type+';base64,'+btoa(raw)});
  }
  if(action==='link'&&req.method==='POST'){
   if(!/^[\w-]{1,100}$/.test(input.postId||'')||typeof input.eventId!=='string'||input.confirmPublic!==true)return reply(400,{message:'공연 회차와 공개 안내에 동의해 주세요.'});
   const {data:event,error:ee}=await admin.from('nanumi_events').select('id').eq('id',input.eventId).maybeSingle();if(ee||!event)return reply(400,{message:'등록된 공연 회차를 선택해 주세요.'});
   const a=await account(user.id),p=await graph(encodeURIComponent(input.postId)+'?fields=id,text,username,timestamp,permalink,owner',a.token);
   // The browser cannot submit somebody else's permalink or author as its own.
   if(String(p.owner?.id||p.owner)!==String(a.threads_user_id)||p.username!==a.username||!permalink(p.permalink||''))return reply(403,{message:'연결된 본인 계정의 원문이 있는 글만 등록할 수 있어요.'});
   if(!/나눔|무료|giveaway|free\s*(?:gift|sharing)/i.test(p.text||''))return reply(400,{message:'나눔 안내가 있는 게시글을 선택해 주세요.'});
   const row={event_id:event.id,owner_id:user.id,threads_post_id:p.id,author:a.username,published_at:p.timestamp,summary:(p.text||'').slice(0,280),url:permalink(p.permalink)};
   const {data:existing}=await admin.from('nanumi_threads_posts').select('owner_id').eq('event_id',event.id).eq('url',row.url).maybeSingle();if(existing&&existing.owner_id!==user.id)return reply(409,{message:'이미 연결된 원문이에요.'});
   const {error:save}=await admin.from('nanumi_threads_posts').upsert(row,{onConflict:'event_id,url'});if(save)throw Error('storage');return reply(200,{linked:true});
  }
  return reply(404,{message:'요청을 찾지 못했어요.'});
 }catch(e){const code=e instanceof Error?e.message:'';return reply(code==='reconnect'?409:503,{...(code==='oauth_graph_failed'?{detail:(e as any)?.reason||'',graphCode:(e as any)?.graphCode||0}:{}),code:code==='reconnect'?'threads_connect_required':/^oauth_(short|long|save|graph|encrypt)_[a-zA-Z0-9_]+$/.test(code)?code:'threads_unavailable',message:code==='reconnect'?'내 Threads 계정을 먼저 연결해 주세요.':code==='setup'?'Threads 서버 연결 설정을 완료해야 해요.':'Threads 요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.'});}
});
