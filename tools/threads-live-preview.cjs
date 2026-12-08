'use strict';
// One-session loopback verification. Never writes tokens to disk or logs.
const http=require('node:http'),{randomBytes}=require('node:crypto');
const route='/'+randomBytes(24).toString('hex');
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=body=>'<!doctype html><meta charset="utf-8"><title>나누미 Threads 연결 확인</title><style>body{font:16px sans-serif;background:#faf7ef;max-width:750px;margin:40px auto;padding:20px}article{background:white;padding:20px;margin:12px 0;border-radius:16px}input{width:90%;padding:12px}button{padding:12px;margin:12px 0}p{white-space:pre-wrap}</style>'+body;
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
 if(req.url!==route||req.headers.host!=='127.0.0.1:18089'){res.writeHead(404).end();return;}
 if(req.method==='GET'){res.end(page('<h1>Threads 실제 게시글 연결 확인</h1><form method="post"><label>조회용 토큰<input name="token" type="password" autocomplete="off" required></label><br><button>내 게시글 불러오기</button></form>'));return;}
 if(req.method!=='POST'||!(req.headers.origin==='http://127.0.0.1:18089'||(req.headers.origin==='null'&&req.headers['sec-fetch-site']==='same-origin'))){res.writeHead(403).end();return;}
 try{
  let body='';for await(const chunk of req){body+=chunk;if(body.length>32768)throw Error('size');}
  const token=new URLSearchParams(body).get('token');if(!token)throw Error('token');
  const get=async(path)=>{const r=await fetch('https://graph.threads.com/v1.0/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('api '+r.status);return r.json();};
  const profile=await get('me?fields=id,username');
  if(profile.username!=='ddowo_on825')throw Error('wrong account');
  const posts=await get('me/threads?fields=id,text,username,timestamp,permalink&limit=50');
  const items=posts.data||[];
  res.end(page('<h1>Threads 연결 성공</h1><h2>@'+esc(profile.username)+'</h2><p>실제 게시글 '+items.length+'개 조회'+(posts.paging?.next?' · 다음 페이지 있음':'')+'</p>'+items.map(p=>'<article><small>'+esc(p.timestamp)+'</small><p>'+esc(p.text)+'</p>'+(p.permalink&&/^https:\/\/(www\.)?threads\.(com|net)\//.test(p.permalink)?'<a rel="noreferrer" target="_blank" href="'+esc(p.permalink)+'">Threads 원문 보기</a>':'')+'</article>').join('')));
  console.log(JSON.stringify({verified:true,username:profile.username,posts:items.length,hasMore:Boolean(posts.paging?.next)}));
 }catch(e){res.writeHead(502).end(page('<h1>조회 실패</h1><p>'+esc(e.message)+'</p>'));}
});
server.listen(18089,'127.0.0.1',()=>console.log('http://127.0.0.1:18089'+route));

