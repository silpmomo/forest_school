// 한글 음절 분해와 받아쓰기 채점
App.hangul = (function () {
  const BASE = 0xAC00;
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const SSANG = new Set([2, 20]);                              // ㄲ ㅆ
  const GYEOP = new Set([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]); // ㄳ ㄵ ㄶ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅄ

  function isSyllable(ch) {
    const c = ch.charCodeAt(0);
    return c >= BASE && c <= 0xD7A3;
  }
  function jongIndex(ch) {
    return isSyllable(ch) ? (ch.charCodeAt(0) - BASE) % 28 : 0;
  }
  function kind(ch) {
    const j = jongIndex(ch);
    if (SSANG.has(j)) return 'ssang';
    if (GYEOP.has(j)) return 'gyeop';
    return null;
  }
  function withoutJong(ch) {
    return isSyllable(ch) ? String.fromCharCode(ch.charCodeAt(0) - jongIndex(ch)) : ch;
  }
  function jongJamo(ch) { return JONG[jongIndex(ch)]; }

  // 받침 유무에 따라 조사 고르기: josa('익', '이', '가') → '이'
  function josa(word, withJong, noJong) {
    const last = word[word.length - 1];
    return jongIndex(last) ? withJong : noJong;
  }

  function normalize(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }

  // 문장 안 쌍받침·겹받침·띄어쓰기 개수
  function tags(sentence) {
    const s = normalize(sentence);
    let ssang = 0, gyeop = 0, space = 0;
    for (const ch of s) {
      if (ch === ' ') space++;
      const k = kind(ch);
      if (k === 'ssang') ssang++;
      if (k === 'gyeop') gyeop++;
    }
    return { ssang, gyeop, space };
  }

  // 글자(공백 제외) 단위 정렬: Levenshtein 역추적
  // 두 글자가 얼마나 다른지: 받침만 다르면(아↔았) 0.5, 첫소리만 같으면 0.8, 아주 다르면 1
  // → "삶았어요"를 "삶아요"로 쓰면 '아'를 '았'과 짝지어 "'았'인데 '아'로 썼고 '어'를 빠뜨렸다"고 알려 준다
  function subCost(x, y) {
    if (x === y) return 0;
    const cx = x.charCodeAt(0) - 0xAC00, cy = y.charCodeAt(0) - 0xAC00;
    if (cx < 0 || cx > 11171 || cy < 0 || cy > 11171) return 1;
    if (Math.floor(cx / 28) === Math.floor(cy / 28)) return 0.5;
    if (Math.floor(cx / 588) === Math.floor(cy / 588)) return 0.8;
    return 1;
  }
  const same = (p, q) => Math.abs(p - q) < 1e-9;

  function align(a, b) {
    const n = a.length, m = b.length;
    const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) d[i][0] = i;
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const sub = d[i - 1][j - 1] + subCost(a[i - 1], b[j - 1]);
        d[i][j] = Math.min(sub, d[i - 1][j] + 1, d[i][j - 1] + 1);
      }
    }
    const pairs = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && same(d[i][j], d[i - 1][j - 1] + subCost(a[i - 1], b[j - 1]))) {
        pairs.push([i - 1, j - 1]); i--; j--;
      } else if (i > 0 && same(d[i][j], d[i - 1][j] + 1)) {
        pairs.push([i - 1, null]); i--;
      } else {
        pairs.push([null, j - 1]); j--;
      }
    }
    return pairs.reverse();
  }

  // 공백을 빼고 글자 배열 + "이 글자 뒤에 띄어쓰기" 집합으로 나눈다
  function split(s) {
    const chars = [];
    const spaceAfter = new Set();
    for (const ch of normalize(s)) {
      if (ch === ' ') { if (chars.length) spaceAfter.add(chars.length - 1); }
      else chars.push(ch);
    }
    return { chars, spaceAfter };
  }

  function grade(target, written) {
    const T = split(target);
    const W = split(written);
    const pairs = align(T.chars, W.chars);

    const tStatus = T.chars.map(ch => ({ ch, state: 'missing', wrote: null }));
    const extras = [];             // 목표에 없는 글자를 더 쓴 경우: [쓴 위치 j, 글자]
    const mapTW = new Array(T.chars.length).fill(null);
    const mapWT = new Array(W.chars.length).fill(null);
    for (const [i, j] of pairs) {
      if (i !== null && j !== null) {
        mapTW[i] = j; mapWT[j] = i;
        tStatus[i].state = T.chars[i] === W.chars[j] ? 'ok' : 'wrong';
        tStatus[i].wrote = W.chars[j];
      } else if (j !== null) {
        extras.push(j);
      }
    }

    const missingSpaces = [];      // 목표 글자 i 뒤에 띄어야 하는데 안 띈 곳
    T.spaceAfter.forEach(i => {
      const j = mapTW[i];
      if (j === null || !W.spaceAfter.has(j)) missingSpaces.push(i);
    });
    const extraSpaces = [];        // 붙여 써야 하는데 띈 곳 (목표 글자 i 뒤)
    W.spaceAfter.forEach(j => {
      const i = mapWT[j];
      if (i !== null && i < T.chars.length - 1 && !T.spaceAfter.has(i)) extraSpaces.push(i);
    });

    const score = { ssang: [0, 0], gyeop: [0, 0], space: [0, T.spaceAfter.size] };
    tStatus.forEach(s => {
      const k = kind(s.ch);
      if (!k) return;
      score[k][1]++;
      if (s.state === 'ok') score[k][0]++;
    });
    score.space[0] = T.spaceAfter.size - missingSpaces.length;

    const letterErrors = tStatus.filter(s => s.state !== 'ok').length + extras.length;
    const perfect = letterErrors === 0 && missingSpaces.length === 0 && extraSpaces.length === 0;

    return { T, W, tStatus, extras, mapTW, mapWT, missingSpaces, extraSpaces: extraSpaces.sort((a, b) => a - b), score, perfect };
  }

  // 목표 글자 i 로 끝나는 어절
  function wordEndingAt(T, i) {
    let start = i;
    while (start > 0 && !T.spaceAfter.has(start - 1)) start--;
    return T.chars.slice(start, i + 1).join('');
  }

  const PUNCT = { '.': '마침표', ',': '쉼표', '?': '물음표', '!': '느낌표' };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 아이에게 보여줄 도움말 (최대 3개, HTML)
  function tips(g) {
    g = Object.assign({}, g, {
      tStatus: g.tStatus.map(s => ({ ch: esc(s.ch), state: s.state, wrote: s.wrote === null ? null : esc(s.wrote), raw: s.ch })),
      T: { chars: g.T.chars.map(esc), spaceAfter: g.T.spaceAfter },
    });
    const out = [];
    g.tStatus.forEach((s, i) => {
      if (out.length >= 3) return;
      if (s.state === 'wrong') {
        const j = jongJamo(s.raw);
        let t = `<b>'${s.wrote}'</b>${josa(s.wrote, '이', '가')} 아니라 <b>'${s.ch}'</b>${josa(s.raw, '이에요', '예요')}.`;
        if (j) t += ` ${withoutJong(s.raw)} + ${j} = ${s.ch}`;
        if (kind(s.raw) === 'ssang') t += ' (같은 자음 두 개짜리 받침!)';
        if (kind(s.raw) === 'gyeop') t += ' (받침 두 개가 함께 있어요)';
        out.push(t);
      } else if (s.state === 'missing') {
        const name = PUNCT[s.raw];
        out.push(name ? `${name}(${s.ch})를 빠뜨렸어요.` : `<b>'${s.ch}'</b>${josa(s.raw, '을', '를')} 빠뜨렸어요.`);
      }
    });
    g.missingSpaces.forEach(i => {
      if (out.length >= 3) return;
      out.push(`<b>'${wordEndingAt(g.T, i)}'</b> 다음에는 한 칸 띄어요.`);
    });
    g.extraSpaces.forEach(i => {
      if (out.length >= 3) return;
      out.push(`<b>'${g.T.chars[i]}'</b>${josa(g.T.chars[i], '과', '와')} <b>'${g.T.chars[i + 1]}'</b>${josa(g.T.chars[i + 1], '은', '는')} 붙여 써요.`);
    });
    if (out.length < 3 && g.extras.length) out.push('필요 없는 글자를 더 썼어요.');
    return out;
  }

  return { kind, jongIndex, tags, grade, tips, withoutJong, jongJamo, normalize, josa, esc };
})();
