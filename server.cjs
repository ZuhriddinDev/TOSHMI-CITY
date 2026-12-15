const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

const BLOCKED = new Set(['.git', 'node_modules', '.single-block-test', '.test-build']);

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":true}');
  }
  if (urlPath === '/campus-start.bin' && req.url.includes('?part=')) {
    const index = Number(new URL(req.url, 'http://localhost').searchParams.get('part'));
    if (!Number.isInteger(index) || index < 0 || index >= 16) {
      res.writeHead(400);
      return res.end();
    }
    const file = path.join(ROOT, 'campus-start.bin');
    const size = fs.statSync(file).size;
    const start = Math.floor(size * index / 16);
    const end = Math.floor(size * (index + 1) / 16) - 1;
    res.writeHead(200, {'Content-Type':'application/octet-stream','Content-Length':end-start+1,'X-Part':String(index)});
    return fs.createReadStream(file,{start,end}).pipe(res);
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const topSegment = relPath.split('/')[0];
  if (BLOCKED.has(topSegment) || path.basename(fullPath).startsWith('.')) {
    res.writeHead(404);
    return res.end('Not found');
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    };

    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TOSHMI CITY server listening on http://0.0.0.0:${PORT}`);
});
