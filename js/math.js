// 수학: 6~7세 모으기·가르기·덧셈 놀이 4가지 + 8세 도전 놀이 2가지 (문항지 기준)
App.math = (function () {
  const art = App.art;
  const INK = '#5B4A42';
  const NUM_WORD = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];
  const BALLOON_COLORS = ['#F4B183', '#C3DFF2', '#F7C6C6', '#F8DB9A'];

  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const w = n => NUM_WORD[n] || String(n);
  const j = App.hangul.josa;
  // 숫자 뒤 조사: 마지막 자리를 읽는 소리로 정한다 (영·일·삼·육·칠·팔·십은 받침이 있다)
  const hasJong = n => [0, 1, 3, 6, 7, 8].includes(n % 10);
  const nj = (n, withJong, noJong) => (hasJong(n) ? withJong : noJong);
  const ro = n => (hasJong(n) && ![1, 7, 8].includes(n % 10) ? '으로' : '로');
  const near = (c, max) => { const s = new Set([c]); while (s.size < 4) { const o = c + rand(-3, 3); if (o >= 1 && o <= max) s.add(o); } return shuffle([...s]); };
  const splitLines = `<svg class="split-lines" viewBox="0 0 224 44" aria-hidden="true"><path d="M112 4 L56 40 M112 4 L168 40" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;

  /* ---------------- ① 풍선 모으기·가르기 ---------------- */
  const balloonSvg = (n, color) => `
    <svg viewBox="0 0 100 160" aria-hidden="true">
      <path d="M50 100 C44 120 58 135 50 158" stroke="${INK}" stroke-width="2" fill="none"/>
      <ellipse class="ring" cx="50" cy="52" rx="46" ry="54" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="6 6"/>
      <g filter="url(#cut)"><ellipse cx="50" cy="52" rx="40" ry="48" fill="${color}"/><path d="M44 100 h12 l-6 -6z" fill="${color}"/></g>
      <ellipse cx="36" cy="34" rx="7" ry="11" fill="#FFFFFF" opacity=".45"/>
      <text x="50" y="66" text-anchor="middle" font-family="Jua, sans-serif" font-size="42" fill="${INK}">${n}</text>
    </svg>`;

  const balloon = {
    title: '풍선 모으기·가르기',
    desc: '두 수를 모으고, 한 수를 둘로 가르기',
    color: 'apricot',
    age: 6,
    rounds: 6,
    art: () => art.rabbit(90),
    make(i) {
      // 짝수 판은 모으기, 홀수 판은 가르기
      if (i % 2 === 1) {
        const t = rand(4, 10), a = rand(1, t - 1), b = t - a;
        const opts = new Set([b]);
        while (opts.size < 4) opts.add(rand(1, 9));
        return { mode: 'split', t, a, b, holeLeft: rand(0, 1) === 0, nums: shuffle([...opts]) };
      }
      for (;;) {
        const t = rand(3, 10);
        const a = rand(1, t - 1);
        const nums = [a, t - a, rand(1, 9), rand(1, 9)];
        let ok = true;
        for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) {
          if (!(x === 0 && y === 1) && nums[x] + nums[y] === t) ok = false;
        }
        if (ok) return { mode: 'join', t, nums: shuffle(nums) };
      }
    },
    mount(el, q, api) {
      const balloonsHtml = `<div class="balloons">
          ${q.nums.map((n, i) => `<button class="balloon" data-i="${i}" aria-label="풍선 ${n}" aria-pressed="false">${balloonSvg(n, BALLOON_COLORS[i])}</button>`).join('')}
        </div>`;
      if (q.mode === 'split') return mountSplit();

      el.innerHTML = `
        <div class="char-box">
          <div class="card-num" aria-label="만들 수 ${q.t}">${q.t}</div>
          ${art.rabbit(null, '토토')}
          <div class="equation" id="eq" style="font-size:34px;min-height:56px"></div>
        </div>
        ${balloonsHtml}`;
      api.prompt(`풍선 두 개를 모아서 ${q.t}${j(w(q.t), '을', '를')} 만들어 보자!`);

      let picked = [];
      let locked = false;
      el.querySelectorAll('.balloon').forEach(b => b.addEventListener('click', () => {
        if (locked) return;
        const i = +b.dataset.i;
        App.sound.tap();
        if (picked.includes(i)) {
          picked = picked.filter(x => x !== i);
          b.classList.remove('picked'); b.setAttribute('aria-pressed', 'false');
          return;
        }
        picked.push(i);
        b.classList.add('picked'); b.setAttribute('aria-pressed', 'true');
        if (picked.length < 2) return;

        const [x, y] = picked.map(k => q.nums[k]);
        const eq = el.querySelector('#eq');
        eq.textContent = `${x} + ${y} = ${x + y}`;
        locked = true;
        if (x + y === q.t) {
          picked.forEach(k => el.querySelector(`.balloon[data-i="${k}"]`).classList.add('fly'));
          api.correct();
        } else {
          picked.forEach(k => App.ui.shake(el.querySelector(`.balloon[data-i="${k}"]`)));
          api.wrong(`${w(x)} 더하기 ${w(y)}는 ${w(x + y)}${j(w(x + y), '이야', '야')}. 다시 골라 볼까?`);
          setTimeout(() => {
            picked.forEach(k => { const e = el.querySelector(`.balloon[data-i="${k}"]`); e.classList.remove('picked'); e.setAttribute('aria-pressed', 'false'); });
            picked = []; eq.textContent = ''; locked = false;
          }, 900);
        }
      }));

      function mountSplit() {
        const known = `<div><div class="split-cell">${q.a}</div></div>`;
        const hole = `<div><div class="split-cell hole active" id="hole">?</div></div>`;
        el.innerHTML = `
          <div class="char-box">
            <div class="split" aria-label="${q.t}를 ${q.a}와 몇으로 가르기">
              <div class="split-top">${q.t}</div>${splitLines}
              <div class="split-row">${q.holeLeft ? hole + known : known + hole}</div>
            </div>
            ${art.rabbit(null, '토토')}
          </div>
          ${balloonsHtml}`;
        api.prompt(`${q.t}${nj(q.t, '은', '는')} ${q.a}${nj(q.a, '과', '와')} 몇으로 가를 수 있을까? 알맞은 풍선을 골라 봐!`);
        let done = false;
        el.querySelectorAll('.balloon').forEach(b => b.addEventListener('click', () => {
          if (done) return;
          const n = q.nums[+b.dataset.i];
          App.sound.tap();
          if (n === q.b) {
            done = true;
            const h = el.querySelector('#hole');
            h.textContent = n; h.className = 'split-cell done pop';
            b.classList.add('fly');
            api.correct(`${q.t}${nj(q.t, '은', '는')} ${q.a}${nj(q.a, '과', '와')} ${q.b}${ro(q.b)} 가를 수 있어!`);
          } else {
            App.ui.shake(b);
            api.wrong(`${q.a}${nj(q.a, '과', '와')} ${n}${nj(n, '을', '를')} 모으면 ${q.a + n}${nj(q.a + n, '이야', '야')}. ${q.t}${nj(q.t, '이', '가')} 되려면 몇이 필요할까?`);
          }
        }));
      }
    },
  };

  /* ---------------- ② 쿠키 가르기: 맛·크기·모양 기준 ---------------- */
  const HEART = 'M22 39 C8 29 3 21 7 13 C11 5 19 7 22 13 C25 7 33 5 37 13 C41 21 36 29 22 39Z';
  const STAR = 'M22 3 L27.5 15.5 L41 16.5 L30.5 25.5 L34 39 L22 31.5 L10 39 L13.5 25.5 L3 16.5 L16.5 15.5Z';
  const cookieSvg = (ck, size, label) => {
    const body = ck.choco ? '#9A6B4F' : '#F2D3A6';
    const chip = ck.choco ? '#F8E7CF' : '#8A6248';
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg viewBox="0 0 44 44" width="${size}" height="${size}" ${a11y}><path d="${ck.heart ? HEART : STAR}" fill="${body}" filter="url(#cut)"/>`
      + `<circle cx="17" cy="20" r="2.2" fill="${chip}"/><circle cx="27" cy="21" r="2.2" fill="${chip}"/><circle cx="22" cy="28" r="2" fill="${chip}"/></svg>`;
  };
  // 기준마다 두 무리: 앞쪽(a)이 속성 true
  const CRITERIA = {
    taste: { by: '맛으로', key: 'choco', a: '초코 쿠키', b: '바닐라 쿠키', icon: v => ({ choco: v, heart: true }), size: () => 38 },
    size: { by: '크기로', key: 'big', a: '큰 쿠키', b: '작은 쿠키', icon: () => ({ choco: false, heart: true }), size: v => (v ? 40 : 26) },
    shape: { by: '모양으로', key: 'heart', a: '하트 쿠키', b: '별 쿠키', icon: v => ({ choco: false, heart: v }), size: () => 38 },
  };

  const cookie = {
    title: '쿠키 가르기',
    desc: '맛·크기·모양으로 나눠 가르기',
    color: 'butter',
    age: 6,
    rounds: 3,
    per: 2,
    art: () => art.cat(90),
    make() {
      const n = rand(5, 10);
      const crit = shuffle(Object.keys(CRITERIA));
      // 세 기준이 서로 다른 가르기가 되게 개수를 고른다
      const counts = shuffle(Array.from({ length: n - 1 }, (_, k) => k + 1)).slice(0, 3);
      const cookies = Array.from({ length: n }, () => ({}));
      crit.forEach((c, idx) => {
        shuffle([...Array(n).keys()]).forEach((p, r) => { cookies[p][CRITERIA[c].key] = r < counts[idx]; });
      });
      return { n, crit, counts, cookies };
    },
    mount(el, q, api) {
      let step = 0, box = 0, busy = false;
      const found = [];

      el.innerHTML = `
        <div class="cookie-jar" id="jar" aria-label="쿠키 ${q.n}개" style="--cols:${Math.min(5, q.n)}">
          ${q.cookies.map((ck, p) => `<div class="ck" data-p="${p}"><span class="tag"></span>${cookieSvg(ck, ck.big ? 64 : 40)}</div>`).join('')}
        </div>
        <div class="sort-side">
          <div class="split" id="tree"></div>
          <div class="found" id="found"></div>
          <div class="numpad">${Array.from({ length: 9 }, (_, k) => `<button class="btn sky" data-n="${k + 1}">${k + 1}</button>`).join('')}</div>
        </div>`;

      const C = () => CRITERIA[q.crit[step]];
      const groupCount = b => (b === 0 ? q.counts[step] : q.n - q.counts[step]);

      function drawStep() {
        const c = C();
        const col = b => `
          <div>
            <div class="split-cell hole ${b === box ? 'active' : ''}" id="ans${b}">?</div>
            <div class="split-label">${cookieSvg(c.icon(b === 0), c.size(b === 0))}<span>${b === 0 ? c.a : c.b}</span></div>
          </div>`;
        el.querySelector('#tree').innerHTML = `<div class="split-top">${q.n}</div>${splitLines}<div class="split-row">${col(0)}${col(1)}</div>`;
        el.querySelectorAll('.tag').forEach(t => { t.textContent = ''; t.classList.remove('show'); });
        const chips = found.map(f => `<span>${f}</span>`);
        while (chips.length < 3) chips.push('<span class="empty">?·?</span>');
        el.querySelector('#found').innerHTML = `<span style="background:none;padding:0">찾은 방법</span>${chips.join('')}`;
        api.prompt(`쿠키 ${q.n}개를 ${c.by} 가르기 해 볼까? ${c.a}는 몇 개, ${c.b}는 몇 개일까?`);
      }

      function countAlong(b) {
        const key = C().key;
        const want = b === 0;
        let k = 0;
        el.querySelectorAll('.ck').forEach(node => {
          const tag = node.querySelector('.tag');
          tag.textContent = ''; tag.classList.remove('show');
          if (q.cookies[+node.dataset.p][key] !== want) return;
          k++;
          const num = k;
          setTimeout(() => { tag.textContent = num; tag.classList.add('show'); }, 350 * num);
        });
      }

      el.querySelectorAll('.numpad .btn').forEach(btn => btn.addEventListener('click', () => {
        if (busy) return;
        const n = +btn.dataset.n;
        const cell = el.querySelector('#ans' + box);
        if (n !== groupCount(box)) {
          App.ui.shake(cell);
          countAlong(box);
          api.wrong(`${box === 0 ? C().a : C().b}를 하나씩 같이 세어 볼까?`);
          return;
        }
        App.sound.tap();
        cell.textContent = n; cell.className = 'split-cell done pop';
        if (box === 0) {
          box = 1;
          el.querySelector('#ans1').classList.add('active');
          return;
        }
        const a = groupCount(0), b = groupCount(1);
        found.push(`${a}·${b}`);
        step++; box = 0;
        if (step >= q.crit.length) {
          api.correct(`${q.n}${nj(q.n, '은', '는')} ${a}${nj(a, '과', '와')} ${b}, 여러 가지로 가를 수 있어!`);
          return;
        }
        busy = true;
        App.sound.ok();
        App.sound.speak(`${q.n}${nj(q.n, '은', '는')} ${a}${nj(a, '과', '와')} ${b}${ro(b)} 가를 수 있어!`);
        setTimeout(() => { busy = false; drawStep(); }, 2200);
      }));

      drawStep();
    },
  };

  /* ---------------- ③ 블록 탑: 모으기 탑과 가르기 탑 ---------------- */
  // 가르기 탑의 칸마다 [위의 수, 옆의 수]
  const SPLIT_REL = { m0: ['top', 'm1'], m1: ['top', 'm0'], c0: ['m0', 'c1'], c1: ['m0', 'c0'], c2: ['m1', 'c3'], c3: ['m1', 'c2'] };

  const tower = {
    title: '블록 탑 쌓기',
    desc: '모으기 탑과 가르기 탑 채우기',
    color: 'mint',
    age: 6,
    rounds: 4,
    per: 2,
    art: () => art.cat(90),
    make(i) {
      if (i % 2 === 1) {
        // 문항지처럼 위의 수를 둘로, 다시 둘씩 가르는 탑 (8 → 5·3 → 3·2·2·1)
        const N = rand(4, 10), a = rand(2, N - 2), b = N - a;
        const a1 = rand(1, a - 1), b1 = rand(1, b - 1);
        const val = { top: N, m0: a, m1: b, c0: a1, c1: a - a1, c2: b1, c3: b - b1 };
        const pool = [['m0', 'c2'], ['m0', 'c3'], ['m1', 'c0'], ['m1', 'c1'], ['c0', 'c2'], ['c1', 'c3'], ['c0', 'c3'], ['m0', 'c1'], ['m1', 'c2']];
        const blanks = pool[rand(0, pool.length - 1)].slice().sort((x, y) => (x[0] === y[0] ? 0 : x[0] === 'm' ? -1 : 1));
        return { mode: 'split', val, blanks };
      }
      let a, b, c;
      do { b = rand(1, 3); a = rand(1, 4); c = rand(1, 4); } while (a + 2 * b + c > 10);
      const val = { 'r3-0': a, 'r3-1': b, 'r3-2': c, 'r2-0': a + b, 'r2-1': b + c, 'r1-0': a + 2 * b + c };
      const easy = [['r2-0', 'r1-0'], ['r2-1', 'r1-0'], ['r2-0', 'r2-1']];
      const hard = [['r3-0', 'r1-0'], ['r3-2', 'r1-0'], ['r3-1', 'r1-0'], ['r3-0', 'r2-1'], ['r3-2', 'r2-0'], ['r3-0', 'r3-2']];
      const pool = i === 0 ? easy : hard;
      const blanks = pool[rand(0, pool.length - 1)].slice();
      // 아래 줄부터 채워야 풀 수 있다
      blanks.sort((x, y) => y.localeCompare(x));
      return { mode: 'join', val, blanks };
    },
    mount(el, q, api) {
      const split = q.mode === 'split';
      const filled = new Set();
      const current = () => q.blanks.find(k => !filled.has(k));
      const blockHtml = (key, cls) => {
        const isBlank = q.blanks.includes(key) && !filled.has(key);
        const active = isBlank && key === current();
        return `<div class="block ${cls} ${isBlank ? 'blank' : ''} ${active ? 'active' : ''}" data-key="${key}">${isBlank ? (active ? '?' : '') : q.val[key]}</div>`;
      };

      function hint(key) {
        const v = q.val;
        if (split) {
          const [p, s] = SPLIT_REL[key];
          return `${v[p]}${nj(v[p], '은', '는')} ${v[s]}${nj(v[s], '과', '와')} 몇으로 가를 수 있을까?`;
        }
        if (key === 'r1-0') return `아래 ${w(v['r2-0'])}${j(w(v['r2-0']), '과', '와')} ${w(v['r2-1'])}${j(w(v['r2-1']), '을', '를')} 모으면 얼마일까?`;
        if (key === 'r2-0') return `아래 ${w(v['r3-0'])}${j(w(v['r3-0']), '과', '와')} ${w(v['r3-1'])}${j(w(v['r3-1']), '을', '를')} 모으면 얼마일까?`;
        if (key === 'r2-1') return `아래 ${w(v['r3-1'])}${j(w(v['r3-1']), '과', '와')} ${w(v['r3-2'])}${j(w(v['r3-2']), '을', '를')} 모으면 얼마일까?`;
        const [parent, sib] = key === 'r3-0' ? ['r2-0', 'r3-1'] : key === 'r3-2' ? ['r2-1', 'r3-1'] : ['r2-0', 'r3-0'];
        return `위의 ${w(v[parent])}${j(w(v[parent]), '은', '는')} ${w(v[sib])}${j(w(v[sib]), '과', '와')} 몇을 모은 수일까?`;
      }

      const towerHtml = () => (split
        ? `<div class="row">${blockHtml('top', 'r1 w4')}</div>
           <div class="row">${blockHtml('m0', 'r2 w2')}${blockHtml('m1', 'r2 w2')}</div>
           <div class="row">${['c0', 'c1', 'c2', 'c3'].map(k => blockHtml(k, 'r3')).join('')}</div>`
        : `<div class="row">${blockHtml('r1-0', 'r1')}</div>
           <div class="row">${blockHtml('r2-0', 'r2')}${blockHtml('r2-1', 'r2')}</div>
           <div class="row">${blockHtml('r3-0', 'r3')}${blockHtml('r3-1', 'r3')}${blockHtml('r3-2', 'r3')}</div>`);

      function draw() {
        el.innerHTML = `
          <div class="char-box">${art.cat(null, '냥이')}</div>
          <div style="display:flex;flex-direction:column;gap:22px;align-items:center">
            <div class="pyramid" id="pyr">${towerHtml()}</div>
            <div class="numpad">${Array.from({ length: 10 }, (_, k) => `<button class="btn sky" data-n="${k + 1}">${k + 1}</button>`).join('')}</div>
          </div>`;
        el.querySelectorAll('.numpad .btn').forEach(btn => btn.addEventListener('click', () => {
          const key = current();
          if (!key) return;
          const n = +btn.dataset.n;
          if (n === q.val[key]) {
            filled.add(key);
            App.sound.tap();
            draw();
            el.querySelector(`[data-key="${key}"]`).classList.add('pop');
            if (!current()) api.correct();
            else App.sound.speak(hint(current()));
          } else {
            App.ui.shake(btn);
            api.wrong(hint(key));
          }
        }));
      }
      draw();
      api.prompt(split
        ? '위의 수를 아래 두 수로 가르기 해요. 빈칸에 알맞은 수는?'
        : '아래 두 수를 모으면 위의 수가 돼요. 빈칸에 알맞은 수는?', hint(current()));
    },
  };

  /* ---------------- ④ 동물 기차 덧셈 ---------------- */
  const train = {
    title: '동물 기차 덧셈',
    desc: '10칸 기차와 주사위로 덧셈',
    color: 'sky',
    age: 6,
    rounds: 5,
    art: () => art.rabbit(90),
    make(i) {
      const dice = i % 2 === 1;
      const a = dice ? rand(1, 6) : rand(1, 9);
      const b = dice ? rand(1, Math.min(6, 10 - a)) : rand(1, 10 - a);
      const c = a + b;
      const opts = new Set([c]);
      while (opts.size < 3) { const o = c + rand(-2, 2); if (o >= 1 && o <= 12) opts.add(o); }
      return { a, b, c, dice, opts: shuffle([...opts]) };
    },
    mount(el, q, api) {
      let picture;
      if (q.dice) {
        picture = `<div class="dice-row">${art.dice(q.a, '#F8DB9A')}<span class="prompt" style="font-size:44px">+</span>${art.dice(q.b, '#C3DFF2')}</div>`;
      } else {
        const win = p => (p < 5 ? 18 + p * 44 : 268 + (p - 5) * 44);
        let windows = '', faces = '', counts = '';
        for (let p = 0; p < 10; p++) {
          const seat = p < q.a ? '#FFFBF5' : p < q.a + q.b ? '#F7C6C6' : '#FFFBF5';
          windows += `<rect x="${win(p)}" y="42" width="38" height="50" rx="5" fill="${seat}"/>`;
          if (p < q.a + q.b) {
            faces += `<use href="#${p < q.a ? 'g-catface' : 'g-bunface'}" transform="translate(${win(p) + 19} ${p < q.a ? 74 : 76}) scale(.95)"/>`;
            counts += `<text class="cnt" data-p="${p}" x="${win(p) + 19}" y="30" text-anchor="middle" font-family="Jua, sans-serif" font-size="22" fill="${INK}" opacity="0">${p + 1}</text>`;
          }
        }
        picture = `
          <svg class="train" viewBox="0 0 500 140" role="img" aria-label="기차 열 칸에 고양이 ${q.a}마리, 토끼 ${q.b}마리">
            <path d="M0 128 H500" stroke="#C99B72" stroke-width="4"/>
            <g filter="url(#cut)">
              <rect x="8" y="34" width="230" height="76" rx="10" fill="#F8DB9A"/><rect x="258" y="34" width="230" height="76" rx="10" fill="#C3DFF2"/>
              <circle cx="50" cy="116" r="12" fill="${INK}"/><circle cx="196" cy="116" r="12" fill="${INK}"/><circle cx="300" cy="116" r="12" fill="${INK}"/><circle cx="446" cy="116" r="12" fill="${INK}"/>
            </g>
            <path d="M238 72 h20" stroke="${INK}" stroke-width="4"/>
            ${windows}<g filter="url(#torn)">${faces}</g>${counts}
          </svg>`;
      }
      el.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:16px;align-items:center;width:100%">
          ${picture}
          <div class="equation"><span>${q.a}</span><span>+</span><span>${q.b}</span><span>=</span><span class="slot" id="slot"></span></div>
          <div class="choices">${q.opts.map(o => `<button class="btn" data-o="${o}">${o}</button>`).join('')}</div>
        </div>`;
      api.prompt(q.dice
        ? '두 주사위의 눈을 모두 모으면 몇일까?'
        : `기차에 냥이 ${q.a}마리, 토토 ${q.b}마리가 탔어요. 모두 몇 마리일까?`);

      function countAlong() {
        const marks = el.querySelectorAll('.cnt');
        marks.forEach(m => m.setAttribute('opacity', '0'));
        marks.forEach((m, k) => setTimeout(() => m.setAttribute('opacity', '1'), 300 * (k + 1)));
      }
      el.querySelectorAll('.choices .btn').forEach(btn => btn.addEventListener('click', () => {
        const o = +btn.dataset.o;
        if (o === q.c) {
          const slot = el.querySelector('#slot');
          slot.textContent = o; slot.classList.add('filled', 'pop');
          api.correct();
        } else {
          App.ui.shake(btn);
          countAlong();
          api.wrong(q.dice ? '주사위 눈을 하나씩 같이 세어 볼까?' : '하나씩 같이 세어 볼까?');
        }
      }));
    },
  };

  /* ---------------- ⑤ 열 칸 상자 셈 (8세): 10을 만들어 더하고 빼기 ---------------- */
  const tens = {
    title: '열 칸 상자 셈',
    desc: '10을 만들어 더하고 빼기',
    color: 'pink',
    age: 8,
    rounds: 6,
    per: 2,
    art: () => art.catOpen(90),
    make(i) {
      if (i % 2 === 0) {
        const a = rand(6, 9), b = rand(11 - a, 9);
        return { op: '+', a, b, c: a + b, opts: near(a + b, 20) };
      }
      // 낱개보다 많이 빼서 10을 헐어야 하는 뺄셈
      const a = rand(11, 18), b = rand(Math.max(2, a - 9), 9);
      return { op: '−', a, b, c: a - b, opts: near(a - b, 20) };
    },
    mount(el, q, api) {
      const add = q.op === '+';
      const pos = p => { const k = p % 10; return { x: (p < 10 ? 0 : 236) + 8 + (k % 5) * 42, y: 8 + Math.floor(k / 5) * 42 }; };
      let cells = '', items = '', marks = '';
      for (let p = 0; p < 20; p++) {
        const { x, y } = pos(p);
        const bunny = add && p >= q.a && p < q.c;
        cells += `<rect x="${x}" y="${y}" width="38" height="38" rx="5" fill="${bunny ? '#F7C6C6' : '#FFFBF5'}"/>`;
        if (add) {
          if (p < q.c) items += `<use href="#${p < q.a ? 'g-catface' : 'g-bunface'}" transform="translate(${x + 19} ${y + (p < q.a ? 21 : 23)}) scale(.95)"/>`;
        } else if (p < q.a) {
          items += `<use href="#g-cookie" transform="translate(${x + 2} ${y + 2}) scale(.77)"/>`;
          if (p >= q.a - q.b) marks += `<path class="xmark" data-k="${q.a - 1 - p}" d="M${x + 6} ${y + 6} L${x + 32} ${y + 32} M${x + 32} ${y + 6} L${x + 6} ${y + 32}" stroke="#C0574A" stroke-width="4" stroke-linecap="round" opacity="0"/>`;
        }
      }
      const label = add ? `열 칸 상자 두 개에 고양이 ${q.a}마리, 토끼 ${q.b}마리` : `열 칸 상자 두 개에 쿠키 ${q.a}개`;
      el.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;align-items:center;width:100%">
          <svg class="tenframe" viewBox="0 -8 454 108" role="img" aria-label="${label}">
            <g filter="url(#cut)"><rect x="0" y="0" width="218" height="92" rx="10" fill="#F8DB9A"/><rect x="236" y="0" width="218" height="92" rx="10" fill="#C3DFF2"/></g>
            ${cells}<g filter="url(#torn)">${items}</g>${marks}
          </svg>
          <div class="equation"><span>${q.a}</span><span>${q.op}</span><span>${q.b}</span><span>=</span><span class="slot" id="slot"></span></div>
          <p class="steps" id="steps"></p>
          <div class="choices">${q.opts.map(o => `<button class="btn" data-o="${o}">${o}</button>`).join('')}</div>
        </div>`;
      api.prompt(add
        ? `냥이 ${q.a}마리와 토토 ${q.b}마리가 열 칸 상자에 탔어요. 모두 몇 마리일까?`
        : `쿠키 ${q.a}개 중에서 ${q.b}개를 먹었어요. 남은 쿠키는 몇 개일까?`);

      function showHelp() {
        const steps = el.querySelector('#steps');
        if (add) {
          const need = 10 - q.a, rest = q.b - need;
          steps.textContent = `${q.a} + ${q.b} = ${q.a} + ${need} + ${rest} = 10 + ${rest}`;
          return `${q.a}${nj(q.a, '은', '는')} ${need}${nj(need, '이', '가')} 더 있으면 10이 돼. ${q.b}${nj(q.b, '을', '를')} ${need}${nj(need, '과', '와')} ${rest}${ro(rest)} 갈라서 10을 먼저 만들어 볼까?`;
        }
        const ones = q.a - 10, more = q.b - ones;
        steps.textContent = `${q.a} − ${q.b} = ${q.a} − ${ones} − ${more} = 10 − ${more}`;
        el.querySelectorAll('.xmark').forEach(m => {
          m.setAttribute('opacity', '0');
          setTimeout(() => m.setAttribute('opacity', '1'), 300 * (+m.dataset.k + 1));
        });
        return `낱개 ${ones}개를 먼저 빼면 10이 돼. 10에서 ${more}개를 더 빼 볼까?`;
      }

      el.querySelectorAll('.choices .btn').forEach(btn => btn.addEventListener('click', () => {
        const o = +btn.dataset.o;
        if (o === q.c) {
          const slot = el.querySelector('#slot');
          slot.textContent = o; slot.classList.add('filled', 'pop');
          api.correct();
        } else {
          App.ui.shake(btn);
          api.wrong(showHelp());
        }
      }));
    },
  };

  /* ---------------- ⑥ 연필 묶음 세기 (8세): 몇십몇 ---------------- */
  const PENCIL = ['#F4B183', '#C3DFF2', '#BFE3CC', '#F8DB9A', '#F7C6C6'];
  const pencilBody = (x, c) => `<rect x="${x + 2}" y="16" width="12" height="58" rx="2" fill="${c}"/><path d="M${x + 2} 16 L${x + 8} 2 L${x + 14} 16Z" fill="#F2D3A6"/><path d="M${x + 6} 7.5 L${x + 8} 2 L${x + 10} 7.5Z" fill="${INK}"/><rect x="${x + 2}" y="72" width="12" height="8" rx="2" fill="#E9B4A8"/>`;
  const pencilSvg = c => `<svg class="pencil-one" viewBox="0 0 16 82" aria-hidden="true"><g filter="url(#cut)">${pencilBody(0, c)}</g></svg>`;
  const bundleSvg = () => `<svg class="pencil-bundle" viewBox="0 0 64 82" aria-hidden="true"><g filter="url(#cut)">${[0, 12, 24, 36, 48].map((x, k) => pencilBody(x, PENCIL[k])).join('')}</g><rect x="0" y="40" width="64" height="14" rx="3" fill="${INK}"/><text x="32" y="51" text-anchor="middle" font-family="Jua, sans-serif" font-size="12" fill="#FFFBF5">10</text></svg>`;

  const bundle = {
    title: '연필 묶음 세기',
    desc: '10자루씩 묶어 몇십몇 세기',
    color: 'apricot',
    age: 8,
    rounds: 5,
    per: 2,
    art: () => art.rabbit(90),
    make(i) {
      if (i < 3) { const t = rand(1, 9), o = rand(0, 9); return { kind: 'count', t, o, b: 0, ans: 10 * t + o }; }
      if (i === 3) { const t = rand(1, 8), o = rand(0, 8), b = rand(1, 9 - o); return { kind: 'add', t, o, b, ans: 10 * t + o + b }; }
      const t = rand(1, 9), o = rand(2, 9), b = rand(1, o);
      return { kind: 'sub', t, o, b, ans: 10 * t + o - b };
    },
    mount(el, q, api) {
      const start = 10 * q.t + q.o;
      // 묶음·낱개·더 산 연필을 무리별로 두어, 줄이 바뀌어도 무리가 흩어지지 않게 한다
      let bundles = '', singles = '', extra = '';
      for (let k = 0; k < q.t; k++) bundles += `<div class="pc"><span class="tag" data-n="${10 * (k + 1)}"></span>${bundleSvg()}</div>`;
      for (let k = 0; k < q.o; k++) {
        const gone = q.kind === 'sub' && k >= q.o - q.b;
        singles += `<div class="pc${gone ? ' give' : ''}"><span class="tag" ${gone ? '' : `data-n="${10 * q.t + k + 1}"`}></span>${pencilSvg(PENCIL[k % 5])}</div>`;
      }
      for (let k = 0; k < q.b && q.kind === 'add'; k++) extra += `<div class="pc"><span class="tag" data-n="${start + k + 1}"></span>${pencilSvg('#F7C6C6')}</div>`;
      const items = `<div class="pgroup">${bundles}</div>${singles ? `<div class="pgroup ones">${singles}</div>` : ''}`
        + (extra ? `<span class="plus">+</span><div class="pgroup ones">${extra}</div>` : '');
      const lhs = q.kind === 'count' ? '<span>모두</span>' : `<span>${start}</span><span>${q.kind === 'add' ? '+' : '−'}</span><span>${q.b}</span><span>=</span>`;
      el.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:16px;align-items:center;width:100%">
          <div class="pencils" aria-label="10자루 묶음 ${q.t}개와 낱개 ${q.o}자루">${items}</div>
          <div class="equation" id="eq">${lhs}<span class="slot digit" id="d0"></span><span class="slot digit" id="d1"></span>${q.kind === 'count' ? '<span>자루</span>' : ''}</div>
          <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button class="btn sky" data-n="${n}">${n}</button>`).join('')}</div>
        </div>`;
      api.prompt({
        count: '연필이 10자루씩 묶여 있어요. 연필은 모두 몇 자루일까?',
        add: `연필 ${start}자루에 ${q.b}자루를 더 샀어요. 모두 몇 자루일까?`,
        sub: `연필 ${start}자루 중에서 ${q.b}자루를 친구에게 줬어요. 남은 연필은 몇 자루일까?`,
      }[q.kind]);

      function countAlong() {
        const tags = [...el.querySelectorAll('.tag[data-n]')];
        tags.forEach(t => { t.textContent = t.dataset.n; t.classList.remove('show'); });
        tags.forEach((t, k) => setTimeout(() => t.classList.add('show'), 350 * (k + 1)));
        el.querySelectorAll('.pc.give').forEach(p => p.classList.add('gone'));
      }

      let digits = [], busy = false;
      const slots = [el.querySelector('#d0'), el.querySelector('#d1')];
      const show = () => slots.forEach((s, k) => { s.textContent = digits[k] ?? ''; s.classList.toggle('filled', digits[k] !== undefined); });
      el.querySelectorAll('.numpad .btn').forEach(btn => btn.addEventListener('click', () => {
        if (busy) return;
        App.sound.tap();
        digits.push(+btn.dataset.n);
        show();
        if (digits.length < 2) return;
        const v = digits[0] * 10 + digits[1];
        if (v === q.ans) {
          busy = true;
          api.correct(`${q.ans}자루!`);
          return;
        }
        busy = true;
        App.ui.shake(el.querySelector('#eq'));
        countAlong();
        api.wrong({
          count: '10자루 묶음은 십, 이십, 삼십 하고 세고, 낱개는 하나씩 이어서 세어 볼까?',
          add: `낱개끼리 모아 볼까? ${q.o}자루와 ${q.b}자루를 모으면 몇 자루일까?`,
          sub: `낱개 ${q.o}자루에서 ${q.b}자루를 빼 볼까?`,
        }[q.kind]);
        setTimeout(() => { digits = []; show(); busy = false; }, 900);
      }));
    },
  };

  const GAMES = { balloon, cookie, tower, train, tens, bundle };
  const GROUPS = [[6, '모으기와 가르기, 덧셈'], [8, '도전! 10을 넘는 셈과 몇십몇']];

  /* ---------------- 메뉴 ---------------- */
  function menu() {
    const app = document.getElementById('app');
    const keys = Object.keys(GAMES);
    const card = k => {
      const g = GAMES[k];
      return `
        <button class="menu-card" style="background:var(--${g.color})" data-k="${k}">
          ${g.art()}
          <span><span class="big">${'①②③④⑤⑥'[keys.indexOf(k)]} ${g.title}</span><span class="small">${g.desc}</span>
          <span class="stars">모은 별 ${App.store.get('stars.' + k, 0)}개${App.ui.perLabel(g.per || 1)}</span></span>
        </button>`;
    };
    app.innerHTML = `
      ${App.ui.topbar({ back: () => App.go('home'), title: '냥이와 토토의 숫자 놀이' })}
      <section class="menu">
        ${GROUPS.map(([age, label]) => `
          <h2 class="menu-group">${label}</h2>
          <div class="menu-grid">${keys.filter(k => GAMES[k].age === age).map(card).join('')}</div>`).join('')}
      </section>
      ${art.ground()}`;
    app.querySelectorAll('.menu-card').forEach(b => b.addEventListener('click', () => { App.sound.tap(); play(b.dataset.k); }));
    App.sound.speak('어떤 놀이를 할까?');
  }

  /* ---------------- 한 판 진행 ---------------- */
  function play(kind) {
    const game = GAMES[kind];
    const st = { i: 0, stars: 0 };

    function question() {
      const app = document.getElementById('app');
      const q = game.make(st.i);
      let missed = false;
      let promptText = '';
      let done = false;

      const dots = Array.from({ length: game.rounds }, (_, k) => `<span class="${k < st.i ? 'done' : k === st.i ? 'now' : ''}"></span>`).join('');
      app.innerHTML = `
        ${App.ui.topbar({ back: menu, title: game.title, extra: `<div class="dots" aria-label="${game.rounds}문제 중 ${st.i + 1}번째">${dots}</div>`, speaker: () => App.sound.speak(promptText) })}
        <section class="game">
          <p class="prompt" id="prompt"></p>
          <div class="play" id="play"></div>
        </section>`;

      const api = {
        prompt(text, extraSpeech) {
          promptText = text;
          app.querySelector('#prompt').textContent = text;
          App.sound.speak(extraSpeech ? text + ' ' + extraSpeech : text);
        },
        correct(say) {
          if (done) return;
          done = true;
          if (!missed) st.stars++;
          App.sound.ok();
          App.ui.toast(missed ? '잘했어!' : '딩동댕!');
          App.sound.speak(say || (missed ? '잘했어!' : '딩동댕! 맞았어!'));
          setTimeout(next, say ? 2200 : 1400);
        },
        wrong(hint) {
          missed = true;
          App.sound.no();
          if (hint) setTimeout(() => App.sound.speak(hint), 250);
        },
        nudge(text) {
          App.sound.no();
          App.sound.speak(text);
        },
      };
      game.mount(app.querySelector('#play'), q, api);
    }

    function next() {
      st.i++;
      if (st.i < game.rounds) question();
      else finish();
    }

    function finish() {
      App.ui.finish({
        chars: `<div class="chars">${art.cat(null, '냥이')}${art.rabbit(null, '토토')}</div>`,
        key: 'stars.' + kind, hits: st.stars, rounds: game.rounds, per: game.per || 1,
        again: () => play(kind), other: menu,
      });
    }

    question();
  }

  return { menu, play, games: GAMES };
})();
