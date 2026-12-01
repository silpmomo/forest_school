// 토토와 글자 찾기 (쉬운 한글): 그림과 소리를 보고 낱말에서 빠진 한 글자를 고른다
// 예) 초 ? 새 → [롱] [파] [기]   — 고른 글자는 소리 내어 읽어 준다
App.easy = (function () {
  const art = App.art;
  const esc = App.hangul.esc;
  const INK = '#5B4A42';
  const ROUNDS = 6;

  // 새 그림 (몸 색, 날개 색)
  const bird = (body, wing, belly) => `<svg viewBox="0 0 120 120" aria-hidden="true">
    <g filter="url(#cut)"><path d="M92 70 L116 58 L112 80Z" fill="${wing}"/><ellipse cx="62" cy="72" rx="38" ry="30" fill="${body}"/><circle cx="40" cy="46" r="24" fill="${body}"/></g>
    <g filter="url(#torn)"><ellipse cx="58" cy="82" rx="24" ry="16" fill="${belly}"/><path d="M60 66 C76 54 96 62 94 78 C84 76 70 78 60 66Z" fill="${wing}"/><path d="M14 46 L24 40 L24 52Z" fill="#F4A261"/>
    <ellipse cx="36" cy="42" rx="4.5" ry="5.5" fill="${INK}"/><ellipse cx="46" cy="54" rx="6" ry="4" fill="#F09C92" opacity=".7"/></g>
    <path d="M52 100 v10 M64 100 v10" stroke="#E0956A" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  // 푸르니 어린이집
  const school = () => `<svg viewBox="0 0 120 120" aria-hidden="true">
    <g filter="url(#cut)"><circle cx="100" cy="62" r="16" fill="#A9D98C"/><rect x="97" y="74" width="6" height="30" fill="#B98C6A"/>
      <rect x="18" y="50" width="76" height="56" rx="4" fill="#FFF1DE"/><path d="M10 54 L56 18 L102 54Z" fill="#7FC8A9"/></g>
    <g filter="url(#torn)"><rect x="46" y="74" width="20" height="32" rx="3" fill="#F4B183"/><rect x="26" y="62" width="14" height="14" rx="2" fill="#C3DFF2"/><rect x="72" y="62" width="14" height="14" rx="2" fill="#C3DFF2"/>
      <circle cx="56" cy="40" r="7" fill="#FBE38E"/></g>
    <circle cx="61" cy="90" r="1.8" fill="${INK}"/></svg>`;
  const friend = id => () => { const f = App.friends.FRIENDS.find(x => x.id === id); return f ? App.friends.svg(f) : ''; };

  // core: 아이가 잘 아는 낱말 (어린이집 반 이름 등) — 더 자주 나온다
  const WORDS = [
    { w: '초롱새', pic: () => bird('#FBE38E', '#F2C14E', '#FFF6D8'), core: true },
    { w: '파랑새', pic: () => bird('#8EC5E8', '#4F86C6', '#DCEEF9'), core: true },
    { w: '종달새', pic: () => bird('#D9B48A', '#A87F5E', '#F3E6D2'), core: true },
    { w: '푸르니', pic: school, core: true },
    { w: '토끼', pic: () => art.pic('char/rabbit-stand', null, '토끼'), core: true },
    { w: '기린', pic: friend('giraffe'), core: true },
    { w: '사슴', pic: friend('deer'), core: true },
    { w: '병아리', pic: friend('chick'), core: true },
    { w: '개미', pic: friend('ant'), core: true },
    { w: '사자', pic: friend('lion') },
    { w: '여우', pic: friend('fox') },
    { w: '오리', pic: friend('duck') },
    { w: '고래', pic: friend('whale') },
    { w: '나비', pic: friend('butterfly') },
    { w: '하마', pic: friend('hippo') },
    { w: '돼지', pic: friend('pig') },
    { w: '코끼리', pic: friend('elephant') },
    { w: '거북이', pic: friend('turtle') },
    { w: '다람쥐', pic: friend('squirrel') },
    { w: '너구리', pic: friend('raccoon') },
    { w: '호랑이', pic: friend('tiger') },
    { w: '고양이', pic: friend('cat') },
    { w: '원숭이', pic: friend('monkey') },
    { w: '개구리', pic: friend('frog') },
  ];

  const rnd = n => Math.floor(Math.random() * n);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const ALL_SYL = [...new Set(WORDS.flatMap(x => [...x.w]))];

  // 이번 판 낱말: 잘 아는 낱말을 먼저 넉넉히, 나머지는 섞어서
  function pickWords() {
    const core = mix(WORDS.filter(x => x.core));
    const more = mix(WORDS.filter(x => !x.core));
    return mix(core.slice(0, 4).concat(more.slice(0, 2))).slice(0, ROUNDS);
  }

  function question(word, i) {
    const syl = [...word.w];
    // 처음 두 문제는 첫 글자(소리가 먼저 들리는 글자), 그다음은 아무 자리나
    const hole = i < 2 ? 0 : rnd(syl.length);
    const answer = syl[hole];
    const nOpts = i < 2 ? 2 : 3;
    // 헷갈리지 않게: 이 낱말에 있는 글자는 보기에서 뺀다
    const pool = mix(ALL_SYL.filter(s => !syl.includes(s)));
    return { word, syl, hole, answer, opts: mix([answer, ...pool.slice(0, nOpts - 1)]) };
  }

  function play() {
    const words = pickWords();
    const app = document.getElementById('app');
    let i = 0, hits = 0;

    function round() {
      const q = question(words[i], i);
      let missed = false, done = false;
      const dots = words.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
      app.innerHTML = `
        ${App.ui.topbar({ back: () => App.korean.home(true), title: '토토와 글자 찾기', extra: `<div class="dots" aria-label="${words.length}문제 중 ${i + 1}번째">${dots}</div>`, speaker: () => App.sound.speak(q.word.w) })}
        <section class="easy">
          <div class="easy-pic">${q.word.pic()}</div>
          <div class="easy-word" id="word">${q.syl.map((s, k) => k === q.hole
            ? `<span class="etile hole" id="hole">?</span>`
            : `<button class="etile" data-s="${esc(s)}" aria-label="${esc(s)}">${esc(s)}</button>`).join('')}</div>
          <div class="tip">${art.face('rabbit')}<div class="bubble" id="say">'<b>${esc(q.word.w)}</b>'! 빈칸에 들어갈 글자를 찾아 봐!</div></div>
          <div class="easy-opts" id="opts">${q.opts.map(o => `<button class="etile big" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        </section>`;
      App.sound.speak(`${q.word.w}! ${q.word.w}의 빈칸에 들어갈 글자를 찾아 봐!`);
      const say = app.querySelector('#say');
      // 낱말의 글자를 누르면 그 글자 소리를 들려준다
      app.querySelectorAll('#word button').forEach(b => b.addEventListener('click', () => App.sound.speak(b.dataset.s)));
      app.querySelectorAll('#opts button').forEach(b => b.addEventListener('click', () => {
        if (done) return;
        const o = b.dataset.o;
        if (o !== q.answer) {
          missed = true;
          b.disabled = true; b.classList.add('out');
          App.ui.shake(b); App.sound.no();
          say.innerHTML = `이건 '<b>${esc(o)}</b>'야. '<b>${esc(q.answer)}</b>'를 찾아볼까?`;
          App.sound.speak(`이건 ${o}야. ${q.word.w}, ${q.answer}! 를 찾아볼까?`);
          return;
        }
        done = true;
        if (!missed) hits++;
        b.classList.add('right');
        app.querySelectorAll('#opts button').forEach(x => { x.disabled = true; if (x !== b) x.classList.add('out'); });
        const hole = app.querySelector('#hole');
        hole.textContent = q.answer; hole.classList.remove('hole'); hole.classList.add('filled', 'pop');
        App.sound.ok();
        App.ui.toast(missed ? '잘했어!' : '딩동댕!');
        say.innerHTML = `${missed ? '잘했어!' : '딩동댕!'} '<b>${esc(q.answer)}</b>'! <b>${q.syl.map(esc).join(' · ')}</b>`;
        App.sound.speak(`${q.answer}! ${q.word.w}!`);
        setTimeout(() => { i++; if (i < words.length) round(); else finish(); }, 2200);
      }));
    }

    function finish() {
      App.ui.finish({
        chars: `<div class="chars">${art.cheer('rabbit')}</div>`, key: 'stars.easy', hits, rounds: words.length, per: 1,
        again: play, other: () => App.korean.home(true), otherLabel: '처음으로',
      });
    }
    round();
  }

  return { play, WORDS };
})();
