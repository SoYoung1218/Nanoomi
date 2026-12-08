const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const threadsAccount=require('./threads-account.cjs').createThreadsAccount();
const upstream='https://hcvtcbdxzvyrdkfkbcvu.supabase.co';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff':'font/woff','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.zip':'application/zip'};
const loopback=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
http.createServer({maxHeaderSize:8*1024*1024},async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const local=loopback.has(req.socket.remoteAddress);
 if(await threadsAccount(req,res,url))return;
 if(url.pathname.startsWith('/__nanumi_backend/')){
  if(!local){res.writeHead(403).end();return;}
  const origin=req.headers.origin;if(origin&&origin!=='http://'+req.headers.host){res.writeHead(403).end();return;}
  const route=url.pathname.slice('/__nanumi_backend'.length);
  if(!/^\/(auth|rest|storage)\/v1\//.test(route)){res.writeHead(404).end();return;}
  try{
   const headers={};for(const name of ['apikey','authorization','content-type','accept','prefer','range','x-client-info','x-supabase-api-version','content-profile','accept-profile'])if(req.headers[name])headers[name]=req.headers[name];
   const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>12*1024*1024){res.writeHead(413).end();return;}chunks.push(chunk);}
   const response=await fetch(upstream+route+url.search,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks),redirect:'error',signal:AbortSignal.timeout(15000)});
   res.statusCode=response.status;res.setHeader('Cache-Control','no-store');for(const name of ['content-type','content-range','range-unit','preference-applied']){const value=response.headers.get(name);if(value)res.setHeader(name,value);}res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(502,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({message:'인증 서버 연결을 완료하지 못했어요.',code:'local_backend_unavailable'}));}return;
 }
 let p;try{p=decodeURIComponent(url.pathname)}catch{res.writeHead(400).end();return;}
 if(p==='/가'&&(req.method==='GET'||req.method==='HEAD')){
  res.writeHead(302,{Location:'/', 'Cache-Control':'no-store'}).end();return;
 }
 const f=path.resolve(root,'.'+p+(p.endsWith('/')?'index.html':''));if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 const type=types[path.extname(f)];
 if(!local){
  const name=path.relative(root,f).split(path.sep).join('/');
  const publicAsset=/^(assets|fonts|mock-goods|downloads)\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(name);
  if(name!=='index.html'&&!(publicAsset&&type)){res.writeHead(404).end();return;}
 }
 const canServeWebp=!local&&type===types['.png'];
 if(canServeWebp){
  res.setHeader('Vary','Accept');
  const acceptsWebp=req.headers.accept?.split(',').some(value=>{
   const [format,...params]=value.trim().split(';');
   return format.trim()==='image/webp'&&!params.some(param=>/^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(param));
  });
  if(acceptsWebp){
   const webp=await fs.promises.readFile(f.slice(0,-4)+'.webp').catch(()=>null);
   if(webp){
    res.writeHead(200,{'Content-Type':types['.webp'],'Cache-Control':'no-store'}).end(webp);
    return;
   }
  }
 }
 fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end();return;}if(local&&path.basename(f)==='index.html')b=Buffer.from(b.toString().replace('<head>','<head><script>window.nanumiBackendProxy=true;</script>'));res.writeHead(200,{'Content-Type':type||'application/octet-stream','Cache-Control':'no-store'});res.end(b);});
}).listen(Number(process.env.PORT||18084),process.env.NANUMI_LISTEN_HOST||'0.0.0.0');
