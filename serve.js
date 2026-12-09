// Server lokal mini untuk uji: meniru cleanUrls Cloudflare. node serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index';
  const c = [p, p + '.html', p + '/index.html'].map((x) => path.join(D, x)).find((x) => x.startsWith(D) && fs.existsSync(x) && fs.statSync(x).isFile());
  if (!c) { r.writeHead(404); return r.end(fs.readFileSync(path.join(D, '404.html'))); }
  r.writeHead(200, { 'content-type': types[path.extname(c)] || 'application/octet-stream' }); r.end(fs.readFileSync(c));
}).listen(process.argv[2] || 8080, () => console.log('http://localhost:' + (process.argv[2] || 8080)));
