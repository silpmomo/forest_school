// 집 안 와이파이에서 태블릿·폰으로 열기 위한 간단한 서버
// 실행: node serve.js   → 화면에 나오는 주소를 아이 기기 브라우저에서 열기
// 아이들 기록(별, 동물 친구 등)은 saves 폴더에 "기록 이름.json"으로 저장된다.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const SAVES = path.join(ROOT, 'saves');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
// 바깥에 보여 주지 않는 폴더 (문항지 사진, 아이 기록)
const BLOCKED = ['reference', 'saves'];
const SLOT_RE = /^[\p{L}\p{N}_-]{1,20}$/u;
const MAX_BODY = 2 * 1024 * 1024;

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(obj === undefined ? '' : JSON.stringify(obj));
}

function api(req, res, url) {
  if (url.pathname === '/api/saves' && req.method === 'GET') {
    fs.readdir(SAVES, (err, names) => {
      const slots = err ? [] : names.filter(n => n.endsWith('.json')).map(n => n.slice(0, -5)).filter(n => SLOT_RE.test(n));
      json(res, 200, { slots });
    });
    return;
  }
  if (url.pathname !== '/api/save') { json(res, 404, { error: 'not found' }); return; }
  const slot = url.searchParams.get('slot') || '';
  if (!SLOT_RE.test(slot)) { json(res, 400, { error: 'bad slot' }); return; }
  const file = path.join(SAVES, slot + '.json');

  if (req.method === 'GET') {
    fs.readFile(file, 'utf8', (err, data) => {
      if (err) { json(res, 404, { error: 'none' }); return; }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(data);
    });
    return;
  }
  if (req.method === 'PUT') {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { json(res, 413, { error: 'too big' }); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (size > MAX_BODY) return;
      let snap;
      try { snap = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) { json(res, 400, { error: 'bad json' }); return; }
      if (!snap || snap.app !== 'ona' || typeof snap.data !== 'object') { json(res, 400, { error: 'bad save' }); return; }
      fs.mkdirSync(SAVES, { recursive: true });
      // 쓰는 도중 끊겨도 기존 기록이 망가지지 않게 임시 파일에 쓰고 바꿔 끼운다
      const tmp = file + '.tmp';
      fs.writeFile(tmp, JSON.stringify(snap), err => {
        if (err) { json(res, 500, { error: 'write failed' }); return; }
        fs.rename(tmp, file, err2 => (err2 ? json(res, 500, { error: 'write failed' }) : json(res, 200, { ok: true })));
      });
    });
    return;
  }
  if (req.method === 'DELETE') {
    fs.unlink(file, err => (err && err.code !== 'ENOENT' ? json(res, 500, { error: 'delete failed' }) : json(res, 200, { ok: true })));
    return;
  }
  json(res, 405, { error: 'method' });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) { api(req, res, url); return; }
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); res.end(); return; }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  const rel = path.relative(ROOT, file);
  if (!file.startsWith(ROOT) || BLOCKED.some(b => rel === b || rel.startsWith(b + path.sep))) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`놀이 학교 서버가 켜졌어요: http://localhost:${PORT}`);
  Object.values(os.networkInterfaces()).flat()
    .filter(n => n && n.family === 'IPv4' && !n.internal)
    .forEach(n => console.log(`  같은 와이파이의 태블릿·폰에서: http://${n.address}:${PORT}`));
  console.log(`  아이들 기록은 ${SAVES} 폴더에 저장돼요.`);
});
