// Настольная оболочка (Node SEA): встроенный локальный сервер отдаёт приложение из собственных ассетов
// и открывает его в окне Edge/Chrome (режим приложения) или в браузере по умолчанию.
// Порт фиксированный: адрес (origin) не меняется между запусками, поэтому localStorage с прогрессом сохраняется.
'use strict';
const http = require('node:http');
const { execFile, spawn } = require('node:child_process');
const path = require('node:path');
let sea = null;
try { sea = require('node:sea'); } catch { /* запуск из обычного node */ }

const PORT = 47831;
const HOST = '127.0.0.1';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// Ассеты: в SEA — встроенные файлы; при запуске из исходников — папка math-3d рядом с desktop/.
function readAsset(key) {
  if (sea && sea.isSea()) {
    try { return Buffer.from(sea.getAsset(key)); } catch { return null; }
  }
  try { return require('node:fs').readFileSync(path.join(__dirname, '..', key)); } catch { return null; }
}

function resolveKey(urlPath) {
  let p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  if (p === '/' || p === '') p = '/index.html';
  if (p.endsWith('/')) p += 'index.html';
  const key = p.replace(/^\/+/, '');
  if (key.includes('..') || key.startsWith('desktop/')) return null; // защита от выхода за пределы
  return key;
}

function serve(req, res) {
  const key = resolveKey(req.url || '/');
  if (!key) { res.writeHead(403).end('forbidden'); return; }
  const body = readAsset(key);
  if (!body) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found'); return; }
  const type = MIME[path.extname(key).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function openWindow(url) {
  if (process.platform === 'win32') {
    // Сначала Edge/Chrome в режиме приложения (окно без адресной строки), иначе — браузер по умолчанию.
    const tryApp = (cmd) => new Promise((ok) => execFile('cmd', ['/c', 'start', '""', cmd, `--app=${url}`], (e) => ok(!e)));
    return tryApp('msedge').then((ok) => ok || tryApp('chrome')).then((ok) => { if (!ok) spawn('cmd', ['/c', 'start', '""', url], { detached: true, stdio: 'ignore' }).unref(); });
  }
  const opener = process.platform === 'darwin' ? 'open' : 'xdg-open';
  execFile(opener, [url], () => {});
  return Promise.resolve();
}

function main() {
  const args = process.argv.slice(2);
  const server = http.createServer(serve);
  if (args.includes('--selftest')) {
    server.listen(0, HOST, async () => {
      const port = server.address().port;
      const get = (p) => new Promise((ok, bad) => http.get({ host: HOST, port, path: p }, (r) => { let n = 0; r.on('data', (c) => (n += c.length)); r.on('end', () => ok({ status: r.statusCode, bytes: n })); }).on('error', bad));
      const checks = {};
      for (const p of ['/', '/css/style.css', '/js/main.js', '/js/practice/generators.js', '/vendor/three/three.module.js', '/vendor/katex/katex.min.js', '/presentation/']) {
        checks[p] = await get(p);
      }
      const ok = Object.values(checks).every((c) => c.status === 200 && c.bytes > 0);
      console.log(JSON.stringify({ selftest: ok ? 'PASS' : 'FAIL', sea: !!(sea && sea.isSea()), checks }, null, 1));
      server.close();
      process.exit(ok ? 0 : 1);
    });
    return;
  }
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      // Порт занят: открываем уже запущенный экземпляр, а не второй.
      openWindow(`http://${HOST}:${PORT}/`);
      console.log('Приложение уже запущено — открыто окно.');
      process.exit(0);
    }
    throw e;
  });
  server.listen(PORT, HOST, () => {
    const url = `http://${HOST}:${PORT}/`;
    console.log(`Математика 1–11 запущена: ${url}\nЧтобы закрыть, закройте это окно консоли.`);
    if (!args.includes('--no-open')) openWindow(url);
  });
}

main();
