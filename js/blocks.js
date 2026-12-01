// 한글 블록: 첫소리·가운데소리·받침 블록을 맞춰 글자 만들기
App.blocks = (function () {
  const art = App.art;
  const H = App.hangul;
  const esc = H.esc;

  const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  // 모음이 첫소리 아래에 붙는 모양 (ㅗ ㅛ ㅜ ㅠ ㅡ)
  const UNDER = new Set([8, 12, 13, 17, 18]);

  // 헷갈리기 쉬운 짝 (보기 만들 때 먼저 넣는다)
  const CHO_MIX = [['ㄱ', 'ㅋ', 'ㄲ'], ['ㄷ', 'ㅌ', 'ㄸ'], ['ㅂ', 'ㅍ', 'ㅃ'], ['ㅅ', 'ㅆ', 'ㅈ'], ['ㅈ', 'ㅊ', 'ㅉ'], ['ㄴ', 'ㄹ', 'ㅁ'], ['ㅇ', 'ㅎ']];
  const JUNG_MIX = [['ㅏ', 'ㅓ', 'ㅑ', 'ㅕ'], ['ㅗ', 'ㅜ', 'ㅛ', 'ㅠ'], ['ㅐ', 'ㅔ', 'ㅒ', 'ㅖ'], ['ㅡ', 'ㅣ', 'ㅜ'], ['ㅘ', 'ㅝ', 'ㅚ', 'ㅟ']];
  const JONG_MIX = {
    'ㄲ': ['ㄱ', 'ㅋ'], 'ㅆ': ['ㅅ', 'ㄷ'], 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄱ', 'ㄹ'],
    'ㄻ': ['ㅁ', 'ㄹ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'],
    'ㄱ': ['ㅋ', 'ㄲ'], 'ㄴ': ['ㄹ', 'ㅁ'], 'ㄷ': ['ㅅ', 'ㅌ'], 'ㄹ': ['ㄴ', 'ㄺ'], 'ㅁ': ['ㄴ', 'ㅂ'], 'ㅂ': ['ㅍ', 'ㅁ'], 'ㅅ': ['ㄷ', 'ㅆ'],
    'ㅇ': ['ㄴ', 'ㅁ'], 'ㅈ': ['ㅅ', 'ㅊ'], 'ㅊ': ['ㅈ', 'ㅅ'], 'ㅋ': ['ㄱ', 'ㄲ'], 'ㅌ': ['ㄷ', 'ㅅ'], 'ㅍ': ['ㅂ', 'ㅃ'], 'ㅎ': ['ㅇ', 'ㄶ'],
  };

  const LEVELS = [
    {
      title: '1단계 · 받침 없는 글자', desc: '첫소리 + 가운데소리', color: 'butter',
      // '낱말|문장': 소리를 잘 못 들어도 앞뒤 낱말로 짐작할 수 있게 문장 안에서 낸다
      words: [
        '나비|꽃에 나비가 앉았어요.', '하마|하마가 입을 크게 벌려요.', '기차|기차가 칙칙폭폭 달려요.', '우유|아침에 우유를 마셔요.',
        '모자|모자를 쓰고 나가요.', '오리|연못에서 오리가 헤엄쳐요.', '바다|여름에 바다에 갔어요.', '사자|사자가 어흥 하고 울어요.',
        '포도|보라색 포도가 달아요.', '토끼|토끼가 깡충깡충 뛰어요.', '가지|반찬으로 가지를 먹어요.', '다리|강 위에 다리가 있어요.',
        '소리|새 소리가 들려요.', '고기|저녁에 고기를 구워 먹어요.', '머리|거울을 보고 머리를 빗어요.', '나무|나무에 사과가 열렸어요.',
        '그네|놀이터에서 그네를 타요.', '두부|된장국에 두부를 넣어요.', '주머니|주머니에 사탕이 있어요.', '자두|빨간 자두가 새콤해요.',
        '비누|비누로 손을 씻어요.', '도토리|다람쥐가 도토리를 모아요.', '코끼리|코끼리는 코가 길어요.', '거미|거미가 줄을 쳐요.',
        '야구|아빠와 야구를 해요.', '버스|버스를 타고 학교에 가요.', '피아노|피아노를 쳐요.', '나라|우리나라 국기는 태극기예요.',
        '도시|도시에는 높은 건물이 많아요.', '치마|언니가 치마를 입었어요.',
      ],
      ok: j => j === 0,
    },
    {
      title: '2단계 · 받침 있는 글자', desc: '첫소리 + 가운데소리 + 받침', color: 'sky',
      words: [
        '사람|놀이공원에 사람이 많아요.', '수박|여름에는 수박이 맛있어요.', '연필|연필로 글씨를 써요.', '책상|책상 위에 공책이 있어요.',
        '김밥|소풍 갈 때 김밥을 싸요.', '강물|강물이 졸졸 흘러요.', '눈사람|마당에 눈사람을 만들었어요.', '달팽이|달팽이가 느릿느릿 기어가요.',
        '곰|숲속에 곰이 살아요.', '별|밤하늘에 별이 반짝여요.', '공|친구와 공을 차요.', '문|문을 똑똑 두드려요.',
        '산|주말에 산에 올라가요.', '밥|밥을 꼭꼭 씹어 먹어요.', '꽃|봄에 꽃이 피어요.', '옷|새 옷을 입었어요.',
        '빗|빗으로 머리를 빗어요.', '낮|낮에는 해가 떠요.', '부엌|엄마가 부엌에서 요리해요.', '밭|할머니 밭에 배추가 자라요.',
        '숲|숲에서 새가 노래해요.', '사탕|달콤한 사탕을 먹었어요.', '병원|아파서 병원에 갔어요.', '친구|친구와 함께 놀아요.',
        '선물|생일 선물을 받았어요.', '운동장|운동장에서 달리기를 해요.', '시장|엄마와 시장에 가요.', '팔|팔을 쭉 뻗어요.',
        '손|손을 깨끗이 씻어요.', '발|발이 시려요.', '책|재미있는 책을 읽어요.', '물|목이 말라서 물을 마셔요.',
        '달|밤하늘에 둥근 달이 떴어요.', '빵|아침에 빵을 먹어요.', '방울|방울이 딸랑딸랑 울려요.', '안경|할아버지가 안경을 써요.',
        '침대|침대에서 잠을 자요.', '컵|컵에 물을 따라요.', '솜사탕|솜사탕이 구름 같아요.', '강아지|강아지가 꼬리를 흔들어요.',
      ],
      ok: j => j !== 0 && !H.kind(String.fromCharCode(0xAC00 + j)),
    },
    {
      title: '3단계 · 쌍받침·겹받침', desc: '받침 두 개를 합쳐 만들기 (ㄴ + ㅎ = ㄶ)', color: 'pink',
      words: [
        '닭|닭이 꼬끼오 울어요.', '흙|화분에 흙을 담아요.', '밖|밖에 눈이 와요.', '낚시|아빠와 낚시를 해요.',
        '볶음밥|점심에 볶음밥을 먹어요.', '여덟|형은 여덟 살이에요.', '값|과자 값이 올랐어요.', '몫|이건 동생 몫이에요.',
        '앉아요|의자에 앉아요.', '많다|사과가 아주 많다.', '읽어요|동화책을 읽어요.', '밟지|잔디를 밟지 마세요.',
        '넓어요|운동장이 넓어요.', '짧아요|바지가 짧아요.', '끓어요|냄비에 물이 끓어요.', '핥아요|강아지가 손을 핥아요.',
        '없어요|지우개가 없어요.', '있어요|연필이 여기 있어요.', '갔어요|어제 바다에 갔어요.', '섞어요|물감을 섞어요.',
        '닦아요|이를 깨끗이 닦아요.', '깎아요|연필을 깎아요.', '묶어요|신발 끈을 묶어요.', '맑다|오늘은 하늘이 맑다.',
        '밝다|달빛이 아주 밝다.', '굵다|나무 기둥이 굵다.', '삶아요|엄마가 달걀을 삶아요.', '얇다|종이가 아주 얇다.',
        '싫다|나는 벌레가 싫다.', '잃어버렸어요|장갑을 잃어버렸어요.', '옳다|네 말이 옳다.', '괜찮다|넘어졌지만 괜찮다.',
        '앓아요|감기를 앓아요.', '흙탕물|흙탕물이 튀었어요.',
      ],
      ok: j => !!H.kind(String.fromCharCode(0xAC00 + j)),
    },
  ];

  // 3단계: 홑자음 두 개를 합쳐 쌍받침·겹받침을 만든다 (ㄴ + ㅎ = ㄶ)
  const PAIR = { 'ㄱㄱ': 'ㄲ', 'ㅅㅅ': 'ㅆ', 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  const SPLIT = Object.fromEntries(Object.entries(PAIR).map(([k, v]) => [v, [...k]]));
  const SINGLE = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const SINGLE_MIX = { 'ㄱ': ['ㅋ', 'ㄹ'], 'ㄴ': ['ㄹ', 'ㅁ'], 'ㄹ': ['ㄴ', 'ㅁ'], 'ㅁ': ['ㅂ', 'ㄴ'], 'ㅂ': ['ㅍ', 'ㅁ'], 'ㅅ': ['ㅈ', 'ㄷ'], 'ㅈ': ['ㅅ', 'ㅊ'], 'ㅎ': ['ㅇ', 'ㄱ'], 'ㅌ': ['ㄷ', 'ㅅ'], 'ㅍ': ['ㅂ', 'ㅎ'] };

  const rnd = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const parts = ch => { const c = ch.charCodeAt(0) - 0xAC00; return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 }; };
  const compose = (cho, jung, jong) => String.fromCharCode(0xAC00 + cho * 588 + jung * 28 + (jong || 0));

  // 정답 + 헷갈리는 것 + 아무거나로 보기 4개
  function options(answer, groups, all, extra) {
    const set = new Set([answer]);
    (extra || []).forEach(x => set.add(x));
    groups.filter(g => g.includes(answer)).forEach(g => mix(g.slice()).forEach(x => { if (set.size < 4) set.add(x); }));
    mix(all.slice()).forEach(x => { if (set.size < 4 && x) set.add(x); });
    return mix([...set].slice(0, 4));
  }

  function makeQuestion(level) {
    const L = LEVELS[level];
    for (;;) {
      const [word, sentence] = L.words[rnd(L.words.length)].split('|');
      const spots = [...word].map((ch, i) => [ch, i]).filter(([ch]) => L.ok(parts(ch).jong));
      const at = sentence.indexOf(word);
      if (!spots.length || at < 0) continue;
      const [ch, idx] = spots[rnd(spots.length)];
      const p = parts(ch);
      const q = { word, sentence, before: sentence.slice(0, at), after: sentence.slice(at + word.length), idx, ch, p, needJong: p.jong !== 0 };
      q.rows = [
        { key: 'cho', label: '첫소리', opts: options(CHO[p.cho], CHO_MIX, CHO) },
        { key: 'jung', label: '가운데소리', opts: options(JUNG[p.jung], JUNG_MIX, JUNG.filter((_, k) => k !== 9 && k !== 10 && k !== 15)) },
      ];
      const jj = JONG[p.jong];
      // 받침 블록: 2단계는 한 개, 3단계는 홑자음 두 개를 차례로 놓는다
      q.jongParts = !q.needJong ? [] : SPLIT[jj] || [jj];
      if (q.needJong) {
        const set = new Set(q.jongParts);
        q.jongParts.forEach(c => (SINGLE_MIX[c] || []).forEach(x => set.add(x)));
        (JONG_MIX[jj] || []).filter(x => SINGLE.includes(x)).forEach(x => set.add(x));
        mix(SINGLE.slice()).forEach(x => set.add(x));
        const want = q.jongParts.length > 1 ? 5 : 4;
        const opts = [...new Set(q.jongParts)];
        [...set].forEach(x => { if (opts.length < want && !opts.includes(x)) opts.push(x); });
        q.rows.push({ key: 'jong', label: '받침', opts: mix(opts) });
      }
      return q;
    }
  }

  // 단계마다 한 번에 맞힌 글자 하나에 주는 별 (받침 블록이 있는 단계는 2개)
  const PER = [1, 2, 2];

  /* ---------------- 단계 고르기 ---------------- */
  function menu() {
    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: () => App.korean.home(), title: '한글 블록' })}
      <section class="menu">
        <p class="prompt">블록을 맞춰서 글자를 만들어 보자!</p>
        <div class="menu-grid">
          ${LEVELS.map((L, i) => `
            <button class="menu-card" style="background:var(--${L.color})" data-l="${i}">
              ${art.dog(80)}
              <span><span class="big">${L.title}</span><span class="small">${L.desc}</span>
              <span class="stars">모은 별 ${App.store.get('stars.blocks' + i, 0)}개${App.ui.perLabel(PER[i])}</span></span>
            </button>`).join('')}
        </div>
      </section>
      ${art.ground()}`;
    app.querySelectorAll('.menu-card').forEach(b => b.addEventListener('click', () => { App.sound.tap(); play(+b.dataset.l); }));
    App.sound.speak('블록을 맞춰서 글자를 만들어 보자!');
  }

  /* ---------------- 한 판 ---------------- */
  function play(level) {
    const ROUNDS = 6;
    let i = 0, stars = 0;
    const app = document.getElementById('app');

    function round() {
      const q = makeQuestion(level);
      const pick = { cho: null, jung: null, j1: null, j2: null };
      let missed = 0, done = false;
      const under = UNDER.has(q.p.jung);
      const dots = Array.from({ length: ROUNDS }, (_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
      const answer = { cho: CHO[q.p.cho], jung: JUNG[q.p.jung], j1: q.jongParts[0] || null, j2: q.jongParts[1] || null };
      const two = q.jongParts.length > 1;
      const keys = ['cho', 'jung'].concat(q.needJong ? ['j1'] : [], two ? ['j2'] : []);
      const jongSlots = !q.needJong ? '' : `<div class="jong-area${two ? ' two' : ''}"><button class="slot s-j1" data-k="j1" aria-label="받침 블록"></button>${two ? '<button class="slot s-j2" data-k="j2" aria-label="두 번째 받침 블록"></button>' : ''}</div>`;

      app.innerHTML = `
        ${App.ui.topbar({ back: menu, title: LEVELS[level].title, extra: `<div class="dots" aria-label="${ROUNDS}문제 중 ${i + 1}번째">${dots}</div>`, speaker: () => App.sound.speak(q.sentence) })}
        <section class="blk">
          <div class="blk-sent" aria-label="문장">${esc(q.before)}<span class="blk-word" id="word">${[...q.word].map((c, k) => k === q.idx ? '<span class="hole" id="hole">?</span>' : `<span>${esc(c)}</span>`).join('')}</span>${esc(q.after)}</div>
          <div class="blk-main">
            <div class="blk-build">
              <div class="frame ${under ? 'under' : 'side'} ${q.needJong ? 'has-jong' : ''}" id="frame">
                <div class="slot s-cho" data-k="cho"></div>
                <div class="slot s-jung" data-k="jung"></div>
                ${jongSlots}
              </div>
              <span class="eq">=</span>
              <div class="made" id="made"></div>
            </div>
            <p class="blk-note" id="note">${two ? '받침 블록 두 개를 차례로 놓아 봐!' : ''}</p>
            <div class="palette">
              ${q.rows.map(r => `
                <div class="prow">
                  <span class="plabel">${r.label}</span>
                  ${r.opts.map(o => `<button class="jamo j-${r.key}" data-k="${r.key}" data-v="${o}" aria-label="${r.label} ${o}">${o}</button>`).join('')}
                </div>`).join('')}
            </div>
          </div>
        </section>`;
      App.sound.speak(`${q.sentence} 빈칸에 들어갈 글자를 블록으로 만들어 보자!`);

      const frame = app.querySelector('#frame');
      // 놓은 받침 블록으로 만든 받침 (ㄴ + ㅎ → ㄶ). 합칠 수 없는 짝이면 null
      function madeJong() {
        if (!pick.j1 && !pick.j2) return '';
        if (!two) return pick.j1;
        if (pick.j1 && pick.j2) return PAIR[pick.j1 + pick.j2] || null;
        return pick.j1 || pick.j2;
      }

      function paint() {
        ['cho', 'jung', 'j1', 'j2'].forEach(k => {
          const s = frame.querySelector(`.s-${k}`);
          if (!s) return;
          s.textContent = pick[k] || '';
          s.classList.toggle('filled', !!pick[k]);
        });
        app.querySelectorAll('.jamo').forEach(b => b.classList.toggle('on',
          b.dataset.k === 'jong' ? (pick.j1 === b.dataset.v || pick.j2 === b.dataset.v) : pick[b.dataset.k] === b.dataset.v));
        const made = app.querySelector('#made');
        const jg = madeJong();
        made.classList.toggle('odd', jg === null);
        if (pick.cho && pick.jung) {
          made.textContent = jg === null ? '?' : compose(CHO.indexOf(pick.cho), JUNG.indexOf(pick.jung), jg ? JONG.indexOf(jg) : 0);
        } else made.textContent = pick.cho || '';
        if (two) {
          const note = app.querySelector('#note');
          if (pick.j1 && pick.j2) {
            note.textContent = jg ? `${pick.j1} + ${pick.j2} = ${jg}`
              : PAIR[pick.j2 + pick.j1] ? '받침 블록 순서를 바꿔 볼까?' : `${pick.j1}과 ${pick.j2}은 합칠 수 없는 받침이야`;
          }
          else note.textContent = '받침 블록 두 개를 차례로 놓아 봐!';
        }
      }

      function check() {
        if (keys.some(k => !pick[k])) return;
        const bad = keys.filter(k => pick[k] !== answer[k]);
        if (!bad.length) {
          done = true;
          if (!missed) stars++;
          const hole = app.querySelector('#hole');
          hole.textContent = q.ch; hole.className = 'done pop';
          frame.classList.add('pop');
          App.sound.ok();
          App.ui.toast(missed ? '잘했어!' : '딩동댕!');
          app.querySelector('#made').classList.add('right');
          App.sound.speak(`${q.ch}! ${q.sentence}`);
          setTimeout(() => { i++; if (i < ROUNDS) round(); else finish(); }, two ? 2800 : 2200);
          return;
        }
        missed++;
        App.sound.no();
        bad.forEach(k => { App.ui.shake(frame.querySelector(`.s-${k}`)); });
        const names = { cho: '첫소리', jung: '가운데소리', j1: '받침', j2: '받침' };
        const said = [...new Set(bad.map(k => names[k]))];
        setTimeout(() => { bad.forEach(k => { pick[k] = null; }); paint(); }, 600);
        if (missed >= 2) {
          // 두 번 틀리면 만들 글자를 흐리게 보여 준다
          const hole = app.querySelector('#hole');
          hole.textContent = q.ch; hole.classList.add('peek');
        }
        App.sound.speak(`${said.join('하고 ')}${H.josa(said[said.length - 1], '을', '를')} 다시 골라 볼까? ${q.sentence}`);
      }

      let timer = null;
      const queueCheck = () => {
        // 빠르게 여러 번 눌러도 한 번만 확인한다
        clearTimeout(timer);
        timer = setTimeout(check, two ? 350 : 250);
      };
      app.querySelectorAll('.jamo').forEach(b => b.addEventListener('click', () => {
        if (done) return;
        App.sound.tap();
        const v = b.dataset.v;
        if (b.dataset.k !== 'jong') pick[b.dataset.k] = v;
        else if (!two) pick.j1 = v;
        else if (!pick.j1) pick.j1 = v;          // 받침 두 개: 빈 블록부터 차례로
        else if (!pick.j2) pick.j2 = v;
        else { pick.j1 = pick.j2; pick.j2 = v; }  // 둘 다 찼으면 밀어내기
        paint();
        queueCheck();
      }));
      // 놓은 받침 블록을 누르면 뺀다
      frame.querySelectorAll('.jong-area .slot').forEach(s => s.addEventListener('click', () => {
        if (done || !pick[s.dataset.k]) return;
        App.sound.tap();
        pick[s.dataset.k] = null;
        paint();
      }));
      paint();
    }

    function finish() {
      App.ui.finish({
        chars: art.dog(140, '몽이'), key: 'stars.blocks' + level, hits: stars, rounds: ROUNDS, per: PER[level],
        again: () => play(level), other: menu, otherLabel: '다른 단계',
      });
    }

    round();
  }

  return { menu, play, makeQuestion };
})();
