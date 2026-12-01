// 집 PC 서버에 저장된 아이 기록(saves/*.json)을 "시작 기록" 파일로 만든다
// 인터넷 주소(GitHub Pages)에서 처음 열 때 이 기록으로 시작하고, 그 뒤로는 브라우저 안에 저장된다
// 실행: node tools/make-start-saves.js   → data/start-saves.json, v2/data/start-saves.json
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SAVES = path.join(ROOT, 'saves');
// 기기마다 다른 설정은 넣지 않는다 (API 키 등은 애초에 기록 파일에 없음)
const DEVICE_ONLY = new Set(['apiKey', 'saveSlot', 'savedAt', 'model', 'mute', 'kInput', 'bgm', 'bgmVol', 'localSaves']);

const saves = fs.readdirSync(SAVES).filter(f => f.endsWith('.json')).map(f => {
  const snap = JSON.parse(fs.readFileSync(path.join(SAVES, f), 'utf8'));
  const data = {};
  Object.entries(snap.data || {}).forEach(([k, v]) => { if (!DEVICE_ONLY.has(k)) data[k] = v; });
  return { name: f.slice(0, -5), snapshot: { app: 'ona', savedAt: snap.savedAt || Date.now(), data } };
});
const out = JSON.stringify({ note: '인터넷 주소에서 처음 시작할 때 쓰는 기록. node tools/make-start-saves.js 로 다시 만들 수 있어요.', madeAt: new Date().toISOString(), saves }, null, 1) + '\n';
for (const dir of ['data', path.join('v2', 'data')]) {
  if (!fs.existsSync(path.join(ROOT, dir))) continue;
  fs.writeFileSync(path.join(ROOT, dir, 'start-saves.json'), out);
}
saves.forEach(s => {
  const st = Object.entries(s.snapshot.data).filter(([k]) => k.startsWith('stars.')).reduce((t, [, v]) => t + (Number(v) || 0), 0);
  console.log(`${s.name}: 별 ${st}개(쓴 별 ${s.snapshot.data.spentStars || 0}), 친구 ${Object.keys(s.snapshot.data.friendCounts || {}).length}마리`);
});
console.log('완성: data/start-saves.json, v2/data/start-saves.json');
