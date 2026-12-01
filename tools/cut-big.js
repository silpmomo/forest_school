// 크게 다시 받은 그림(토토·여우 4장, 간판, 섬, 색종이 한 장)을 잘라 v2/images 의 작은 조각을 바꾼다
// 실행: node tools/cut-big.js <그림.png>
const path = require('path');
const P = require('./png-lite');

const src = process.argv[2];
if (!src) { console.error('사용법: node tools/cut-big.js <그림.png>'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'v2', 'images');
const img = P.read(src);
// 거의 안 보이는 뿌연 테두리(불투명도 24 미만)는 완전히 투명하게
for (let i = 3; i < img.px.length; i += 4) if (img.px[i] < 24) img.px[i] = 0;
// 범위는 진한 부분(불투명도 100 이상)으로 찾고, 그 범위 안의 연한 가장자리는 그대로 살린다
const { comps } = P.components(img, 100, 3);

// [파일, x0, y0, x1, y1]
const BOXES = [
  ['char/rabbit-stand', 100, 15, 380, 405],
  ['char/rabbit-cheer', 405, 15, 760, 405],
  ['char/fox-stand', 760, 60, 1090, 400],
  ['char/fox-cheer', 1095, 70, 1490, 400],
  ['ui/board', 95, 405, 1400, 655],
  ['ui/island', 75, 655, 665, 1015],
  ['reward/confetti', 695, 640, 1480, 910],
];
for (const [name, x0, y0, x1, y1] of BOXES) {
  const keep = new Set();
  comps.forEach(c => {
    const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
    if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1 && c.n > 30) keep.add(c.id);
  });
  let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
  comps.forEach(c => { if (!keep.has(c.id)) return; bx0 = Math.min(bx0, c.x0); by0 = Math.min(by0, c.y0); bx1 = Math.max(bx1, c.x1); by1 = Math.max(by1, c.y1); });
  if (bx1 < bx0) { console.log(name + ': 못 찾음'); continue; }
  const pad = 6;
  bx0 = Math.max(x0, bx0 - pad); by0 = Math.max(y0, by0 - pad); bx1 = Math.min(x1, bx1 + pad); by1 = Math.min(y1, by1 + pad);
  const ok = (x, y) => x >= bx0 && x <= bx1 && y >= by0 && y <= by1;
  const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1;
  P.write(path.join(OUT, name + '.png'), cw, ch, P.crop(img, bx0, by0, cw, ch, ok));
  console.log(`${name}.png  ${cw}×${ch}`);
}
