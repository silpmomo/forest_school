// quiz.txt(포켓몬 한글 마스터 100제)를 앱 문항 파일 data/pokemon-quiz.json 으로 바꾼다
// 실행: node tools/make-pokemon-quiz.js [저장할 파일 (기본: data/pokemon-quiz.json)] [--same-kind]
//  --same-kind: 틀린 보기도 쌍받침·겹받침으로 (새 세트 v2용). 없으면 예전처럼 홑받침 보기
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const text = fs.readFileSync(path.join(ROOT, 'quiz.txt'), 'utf8');

const rows = text.split(/\r?\n/).filter(l => /^\|\s*\d+\s*\|/.test(l))
  .map(l => l.split('|').slice(1, -1).map(c => c.trim().replace(/\~/g, '~')));
const byNo = {};
rows.forEach(r => { byNo[+r[0]] = r; });

// 받침 바꾸기: 아이들이 헷갈리는 받침 (쌍받침·겹받침 → 홑받침)
const SAME_KIND = process.argv.includes('--same-kind');
const OUT_FILE = process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(ROOT, 'data', 'pokemon-quiz.json');
const JONG_MIX = SAME_KIND
  ? { 2: [20, 3], 20: [2, 18], 3: [18, 9], 5: [6, 11], 6: [5, 15], 9: [10, 11], 10: [9, 11], 11: [9, 13], 12: [13, 11], 13: [12, 11], 14: [13, 11], 15: [6, 11], 18: [3, 11] }
  : { 2: [1, 24], 20: [19, 7], 3: [1, 19], 5: [4, 22], 6: [4, 27], 9: [1, 8], 10: [16, 8], 11: [8, 17], 12: [8, 19], 13: [8, 25], 14: [8, 26], 15: [8, 27], 18: [17, 19] };
const jong = ch => (ch.charCodeAt(0) - 0xAC00) % 28;
const swap = (ch, j) => String.fromCharCode(ch.charCodeAt(0) - jong(ch) + j);
// 낱말에서 처음 나오는 쌍받침·겹받침 글자를 다른 쌍받침·겹받침으로 바꾼 보기
const complexSwap = w => { const i = [...w].findIndex(c => JONG_MIX[jong(c)]); return i < 0 ? null : w.slice(0, i) + swap(w[i], JONG_MIX[jong(w[i])][0]) + w.slice(i + 1); };
const strip = s => s.replace(/\*\*/g, '');

// 1장: 빈칸 글자 (□)
const fill = [];
for (let n = 1; n <= 20; n++) {
  const [, q, a, focus] = byNo[n];
  const opts = [a, ...(JONG_MIX[jong(a)] || []).map(j => swap(a, j))];
  fill.push({ no: n, q, answer: a, focus, opts });
}
// 2장: 보기 고르기 — 정답은 quiz.txt에 "정답 보기"로만 되어 있어 여기 적어 둔다
const ANS2 = { 21: '밖', 22: '앉아요', 23: '읽어요', 24: '많아요', 25: '맑아요', 26: '넓은', 27: '없어요', 28: '있어요', 29: '갔어요', 30: '잃었어요', 31: '싫어요', 32: '핥아요', 33: '삶아요', 34: '여덟', 35: '밟아요', 36: '않아요', 37: '먹었어요', 38: '깎아요', 39: '값', 40: '싶어요' };
const choose = [];
for (let n = 21; n <= 40; n++) {
  const [, q, o] = byNo[n];
  const opts = o.split('/').map(x => x.trim());
  if (!opts.includes(ANS2[n])) throw new Error(n + '번 정답이 보기에 없어요');
  // 새 세트: quiz.txt 보기에 정답과 같은 종류(쌍받침·겹받침)의 틀린 보기를 하나 더한다
  const extra = SAME_KIND ? complexSwap(ANS2[n]) : null;
  if (extra && !opts.includes(extra)) opts.push(extra);
  choose.push({ no: n, q: q.replace(/\(\s*[　 ]*\s*\)/, '□'), answer: ANS2[n], opts });
}
// 3장: 단어 받아쓰기
const word = [];
for (let n = 41; n <= 60; n++) {
  const [, w, focus, ex] = byNo[n];
  word.push({ no: n, word: w, focus, example: ex });
}
// 4장: 문장 받아쓰기
const sentence = [];
for (let n = 61; n <= 85; n++) {
  const [, s, focus] = byNo[n];
  sentence.push({ no: n, sentence: s, focus, level: n <= 70 ? 1 : n <= 80 ? 2 : 3 });
}
// 5장: 틀린 글자 고치기 — 바른 글자를 적어 둔다
const FIX = { 86: '밖', 87: '앉아요', 88: '읽어요', 89: '많아요', 90: '맑아요', 91: '넓은', 92: '없어요', 93: '있어요', 94: '잃었어요', 95: '싫어요', 96: '삶아요', 97: '여덟', 98: '밟아요', 99: '않아요', 100: '깎아요' };
// 틀린 보기 하나 더: 2장 보기에서 같은 정답의 다른 틀린 말을 빌려 온다
const fix = [];
for (let n = 86; n <= 100; n++) {
  const raw = byNo[n][1];
  const wrong = (raw.match(/\*\*(.+?)\*\*/) || [])[1];
  if (!wrong) throw new Error(n + '번에 굵은 글자가 없어요');
  const answer = FIX[n];
  const c2 = choose.find(c => c.answer === answer);
  const more = c2 ? c2.opts.filter(o => o !== answer && o !== wrong) : [];
  const extraFix = SAME_KIND ? complexSwap(answer) : null;
  fix.push({ no: n, sentence: strip(raw), wrong, answer, opts: [...new Set([answer, wrong, ...(extraFix ? [extraFix] : []), ...more])].slice(0, SAME_KIND ? 4 : 3) });
}

// 6장: 띄어쓰기 — 붙여 쓴 문장에서 띄어 쓸 곳을 누르기 (4장 문장 + 1장 완성 문장, 두 어절 이상만)
const seenS = new Set();
const space = [];
const addSpace = (s, from) => {
  s = s.replace(/\s+/g, ' ').trim();
  if (s.split(' ').length < 3 || seenS.has(s)) return;
  seenS.add(s);
  space.push({ no: space.length + 1, sentence: s, from });
};
sentence.forEach(it => addSpace(it.sentence, it.no));
fill.forEach(it => addSpace(it.q.replace('□', it.answer), it.no));

const out = {
  title: '포켓몬 한글 마스터 100제',
  note: 'quiz.txt에서 만든 파일이에요. quiz.txt를 고친 뒤 node tools/make-pokemon-quiz.js 를 실행하면 다시 만들어져요.',
  chapters: [
    { id: 'fill', title: '사라진 글자를 찾아라', rank: '새싹 트레이너', how: '빈칸에 들어갈 글자 고르기', items: fill },
    { id: 'choose', title: '포켓몬 맞춤법 대결', rank: '초급 트레이너', how: '올바른 낱말 고르기', items: choose },
    { id: 'word', title: '포켓몬 단어 받아쓰기', rank: '중급 트레이너', how: '듣고 낱말 쓰기', items: word },
    { id: 'sentence', title: '포켓몬 문장 받아쓰기', rank: '상급 트레이너', how: '듣고 문장 쓰기', items: sentence },
    { id: 'fix', title: '포켓몬 맞춤법 탐정단', rank: '한글 마스터', how: '틀린 낱말 찾아 고치기', items: fix },
    { id: 'space', title: '포켓몬 띄어쓰기 대결', rank: '띄어쓰기 달인', how: '붙은 문장에서 띄어 쓸 곳 누르기', items: space },
  ],
};
fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 1) + '\n');
console.log('완성:', OUT_FILE, SAME_KIND ? '(같은 종류 보기)' : '', out.chapters.map(c => `${c.title} ${c.items.length}`).join(', '));
