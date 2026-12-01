// 작은 PNG 도구: RGBA 8bit 읽기/쓰기, 덩어리(연결 성분) 찾기
const fs = require('fs'), zlib = require('zlib');

function read(file) {
  const b = fs.readFileSync(file);
  let p = 8, w, h; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6 || d[12]) throw new Error('RGBA 8bit PNG만 읽어요'); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * 4, px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], o = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = (y && x >= bpp) ? px[(y - 1) * stride + x - bpp] : 0;
      let v = raw[o + x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += (pa <= pb && pa <= pc) ? a : pb <= pc ? up : c; }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, px };
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = buf => { let c = -1; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function write(file, w, h, px) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  // 줄마다 가장 잘 줄어드는 필터를 골라서 파일을 작게 (0 없음, 1 왼쪽, 2 위, 4 Paeth)
  const stride = w * 4, raw = Buffer.alloc((stride + 1) * h), tmp = Buffer.alloc(stride);
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  for (let y = 0; y < h; y++) {
    let best = null, bestSum = Infinity, bestF = 0;
    for (const f of [0, 1, 2, 4]) {
      let sum = 0;
      for (let x = 0; x < stride; x++) {
        const v = px[y * stride + x], a = x >= 4 ? px[y * stride + x - 4] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = (y && x >= 4) ? px[(y - 1) * stride + x - 4] : 0;
        const o = (v - (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : paeth(a, b, c))) & 255;
        tmp[x] = o; sum += o < 128 ? o : 256 - o;
      }
      if (sum < bestSum) { bestSum = sum; bestF = f; best = Buffer.from(tmp); }
    }
    raw[y * (stride + 1)] = bestF; best.copy(raw, y * (stride + 1) + 1);
  }
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

// 잘라 내기 (x,y,w,h), keep(x,y) 가 false인 픽셀은 투명으로
function crop(img, x0, y0, cw, ch, keep) {
  const out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const sx = x0 + x, sy = y0 + y;
    if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue;
    if (keep && !keep(sx, sy)) continue;
    img.px.copy(out, (y * cw + x) * 4, (sy * img.w + sx) * 4, (sy * img.w + sx) * 4 + 4);
  }
  return out;
}

// 불투명도 th 이상인 픽셀의 연결 성분 (gap 픽셀 안쪽 틈은 이어 붙임)
function components(img, th, gap) {
  const { w, h, px } = img;
  const on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) on[i] = px[i * 4 + 3] >= th ? 1 : 0;
  const lab = new Int32Array(w * h).fill(-1);
  const comps = [];
  const q = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!on[s] || lab[s] >= 0) continue;
    const id = comps.length; let qh = 0, qt = 0; q[qt++] = s; lab[s] = id;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0;
    while (qh < qt) {
      const i = q[qh++], x = i % w, y = (i / w) | 0; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -gap; dy <= gap; dy++) for (let dx = -gap; dx <= gap; dx++) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx; if (on[j] && lab[j] < 0) { lab[j] = id; q[qt++] = j; }
      }
    }
    comps.push({ id, x0, y0, x1, y1, n });
  }
  return { comps, lab };
}

module.exports = { read, write, crop, components };
