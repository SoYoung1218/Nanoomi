const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.json':'application/json','.woff2':'font/woff2','.zip':'application/zip'};
http.createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  const type = types[path.extname(name)];
  if ((!/^[a-z0-9./-]+$/i.test(name)||name.split('/').includes('..')) || !type) return res.writeHead(404).end();
  try {
    const content = await fs.readFile(path.join(__dirname, '..', name));
    res.writeHead(200, {'Content-Type':type,'Cache-Control':'no-store'}).end(content);
  } catch {
    res.writeHead(404).end();
  }
}).listen(18083, '127.0.0.1');
