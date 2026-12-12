'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon'};
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Permissions-Policy','geolocation=(self)');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'');}catch{res.writeHead(400).end();return;}
 if(!name)name='index.html';
 const parts=name.split('/');const type=types[path.extname(name).toLowerCase()];
 if(parts.some(part=>!part||part.startsWith('.')||part.includes('\\'))||name!=='index.html'&&(!['assets','fonts','mock-goods'].includes(parts[0])||!type)){res.writeHead(404).end();return;}
 const file=path.resolve(root,name);if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 try{const real=await fs.promises.realpath(file);if(!real.startsWith(root+path.sep))throw Error('path');const content=await fs.promises.readFile(real);res.writeHead(200,{'Content-Type':name==='index.html'?'text/html; charset=utf-8':type});res.end(req.method==='HEAD'?undefined:content);}catch{res.writeHead(404).end();}
}).listen(18086,'127.0.0.1',()=>console.log('Public app assets listening on 127.0.0.1:18086'));
