// GPT가 만든 통 그림(1536×1024, 투명 배경)을 조각으로 잘라 images/ 폴더에 넣는다
// 실행: node tools/cut-sheet.js <통그림.png>
// - 칸마다 정해 둔 범위 안에서, 가운데가 그 칸 안에 있는 덩어리만 남긴다 (옆 칸 조각·이름표 글자 제외)
// - 큰 그림을 따로 받으면 같은 파일 이름으로 덮어쓰면 된다
const path = require('path');
const fs = require('fs');
const P = require('./png-lite');

const src = process.argv[2];
if (!src) { console.error('사용법: node tools/cut-sheet.js <통그림.png>'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'images');
const img = P.read(src);
const { comps, lab } = P.components(img, 24, 2);

// [파일, x0, y0, x1, y1]  (통 그림 픽셀 좌표, 이름표 줄은 뺀 범위)
const CHAR_COLS = [[700, 815], [817, 935], [937, 1055], [1057, 1172], [1174, 1290], [1290, 1405], [1406, 1532]];
const CHAR_ROWS = [[188, 300], [326, 430], [456, 552], [576, 670], [694, 786]];
const CHARS = [
  ['rabbit', ['stand', 'cheer', 'thumbs', 'think', 'face', 'face-excited', 'face-surprised']],
  ['fox', ['stand', 'cheer', 'thumbs', 'think', 'face', 'face-excited', 'face-focus']],
  ['bird', ['stand', 'cheer', 'thumbs', 'think', 'face', 'face-excited', 'face-curious']],
  ['hedgehog', ['stand', 'cheer', 'thumbs', 'think', 'face', 'face-excited', 'face-memo']],
  ['bear', ['stand', 'cheer', 'thumbs', 'think', 'face', 'face-sleepy', 'face-calm']],
];
const BOXES = [
  // 배경 (작아서 임시용)
  ['bg/bg-yard-wide', 8, 6, 263, 162], ['bg/bg-yard-tall', 265, 6, 379, 162],
  ['bg/bg-map-wide', 381, 6, 650, 162], ['bg/bg-map-tall', 652, 6, 758, 162],
  ['bg/bg-night-wide', 760, 6, 1032, 162], ['bg/bg-night-tall', 1034, 6, 1140, 162],
  ['bg/bg-rest-wide', 1144, 6, 1414, 162], ['bg/bg-rest-tall', 1416, 6, 1532, 162],
  // 설정 시트: 다섯 친구만 (제목과 이름표 제외)
  ['sheet/character-sheet', 18, 256, 690, 422],
  // 화면 부품 (U4 걸이 간판은 그림에 글자가 박혀 있어서 뺌)
  ['ui/board', 18, 530, 322, 616], ['ui/ribbon', 340, 540, 665, 620], ['ui/island', 10, 640, 182, 742],
  ['ui/bridge', 360, 648, 495, 738], ['ui/flag', 510, 636, 580, 742], ['ui/signpost', 588, 650, 680, 742],
  // 보상
  ['reward/star-big', 10, 805, 140, 908], ['reward/sticker-rabbit', 150, 808, 250, 905], ['reward/sticker-fox', 252, 815, 350, 905],
  ['reward/sticker-bird', 352, 815, 442, 905], ['reward/sticker-hedgehog', 443, 815, 538, 905], ['reward/sticker-bear', 539, 808, 638, 905],
  ['reward/sticker-leaf', 650, 815, 755, 905], ['reward/sticker-book', 760, 815, 865, 905], ['reward/badge', 878, 800, 1025, 908],
  ['reward/gift-closed', 1040, 815, 1170, 905], ['reward/gift-open', 1175, 805, 1328, 905], ['reward/confetti', 1340, 812, 1530, 905],
  // 꾸밈 소품
  ['deco/cloud', 15, 948, 155, 1000], ['deco/flowers', 180, 940, 335, 1000], ['deco/mushroom', 370, 940, 485, 1000],
  ['deco/rocks', 505, 945, 660, 1000], ['deco/stump', 685, 940, 815, 1000], ['deco/fence', 835, 940, 985, 1000],
  ['deco/bush', 1020, 940, 1150, 1000], ['deco/sparkle', 1175, 935, 1305, 1000], ['deco/tree', 1360, 935, 1460, 1000],
];
CHARS.forEach(([name, poses], r) => poses.forEach((pose, c) => {
  BOXES.push([`char/${name}-${pose}`, CHAR_COLS[c][0], CHAR_ROWS[r][0], CHAR_COLS[c][1], CHAR_ROWS[r][1]]);
}));

const PAD = 4;
const report = [];
for (const [name, x0, y0, x1, y1] of BOXES) {
  const isBg = name.startsWith('bg/');
  // 이 칸에 속하는 덩어리: 가운데가 칸 안에 있고, 칸 안 넓이가 덩어리의 절반 넘게
  const keep = new Set();
  if (!isBg) {
    comps.forEach(c => {
      const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
      if (cx < x0 || cx > x1 || cy < y0 || cy > y1) return;
      const ix = Math.max(0, Math.min(c.x1, x1) - Math.max(c.x0, x0) + 1), iy = Math.max(0, Math.min(c.y1, y1) - Math.max(c.y0, y0) + 1);
      const area = (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1);
      if (ix * iy >= area * 0.5) keep.add(c.id);
    });
  }
  const inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const ok = isBg ? inside : (x, y) => inside(x, y) && keep.has(lab[y * img.w + x]);
  // 남긴 픽셀만으로 꼭 맞는 범위 찾기
  let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!ok(x, y) || img.px[(y * img.w + x) * 4 + 3] < 8) continue;
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
  if (bx1 < bx0) { report.push(`${name}: 비어 있음`); continue; }
  const pad = isBg ? 0 : PAD;
  const cx0 = bx0 - pad, cy0 = by0 - pad, cw = bx1 - bx0 + 1 + pad * 2, ch = by1 - by0 + 1 + pad * 2;
  const px = P.crop(img, cx0, cy0, cw, ch, isBg ? null : ok);
  const file = path.join(OUT, name + '.png');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  P.write(file, cw, ch, px);
  report.push(`${name}.png  ${cw}×${ch}`);
}
console.log(report.join('\n'));
console.log(`\n${report.length}개를 ${OUT} 에 저장했어요.`);
