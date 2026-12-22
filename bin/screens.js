// Serves the screens to a browser on this computer, and nowhere else.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', woff2: 'font/woff2' };

export function open(port = 4040) {
  const server = createServer(async (req, res) => {
    const path = req.url.split(/[?#]/)[0].replace(/^\/$/, '/screens/index.html');
    if (path === '/screens/index.html' && req.url === '/') { res.writeHead(302, { location: '/screens/index.html' }); return res.end(); }
    // Only our own files, by plain name.
    if (!/^\/(?:screens|src|src\/lang)\/[a-z0-9-]+\.(?:html|css|js|woff2)$/.test(path)) { res.writeHead(404); return res.end('Not here'); }
    try { const body = await readFile(new URL('..' + path, import.meta.url)); res.writeHead(200, { 'content-type': TYPE[path.split('.').pop()], 'cache-control': 'no-cache' }); res.end(body); } catch { res.writeHead(404); res.end('Not here'); }
  });
  let tries = 0;
  return new Promise((ok, no) => {
    server.on('error', e => e.code === 'EADDRINUSE' && tries++ < 10 ? server.listen(++port, '127.0.0.1') : no(e));
    server.on('listening', () => { console.log(`\nOpen this in your browser: http://localhost:${port}\nPress Ctrl C to stop.\n`); ok({ server, port }); });
    server.listen(port, '127.0.0.1');
  });
}
