// 포켓몬 한글 퀴즈: quiz.txt에서 만든 data/pokemon-quiz.json 의 100문제 (쌍받침·겹받침 연습)
// 1장 빈칸 글자 고르기 · 2장 바른 낱말 고르기 · 3장 단어 받아쓰기 · 4장 문장 받아쓰기 · 5장 틀린 낱말 고치기 · 6장 띄어쓰기
App.pokemon = (function () {
  const art = App.art;
  const H = App.hangul;
  const esc = H.esc;
  const ROUNDS = 5;
  // 한 번에 맞힌 문제마다 주는 별: 고르기 1개, 단어 쓰기·고치기 2개, 문장 받아쓰기 3개
  const PER = { fill: 1, choose: 1, word: 2, sentence: 3, fix: 2, space: 2 };
  const COLORS = { fill: 'butter', choose: 'mint', word: 'sky', sentence: 'apricot', fix: 'pink', space: 'mint' };

  let data = null;
  async function load() {
    if (data) return data;
    const res = await fetch('data/pokemon-quiz.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('문항 파일을 찾지 못했어요');
    data = await res.json();
    return data;
  }

  const rnd = n => Math.floor(Math.random() * n);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const squash = s => H.normalize(s).replace(/\s+/g, '');
  const back = () => App.korean.home(true);

  /* ---------------- 단계 고르기 ---------------- */
  async function menu() {
    const app = document.getElementById('app');
    app.innerHTML = `<section class="busy">${art.dog(null, '몽이')}<p>문제를 준비하고 있어요…</p></section>`;
    let d;
    try { d = await load(); } catch (e) {
      app.innerHTML = `${App.ui.topbar({ back, title: '포켓몬 한글 퀴즈' })}<section class="busy">${art.dog(null, '몽이')}<p>${esc(e.message)}<br>data/pokemon-quiz.json 을 확인해 주세요.</p></section>`;
      return;
    }
    app.innerHTML = `
      ${App.ui.topbar({ back, title: '포켓몬 한글 퀴즈' })}
      <section class="menu">
        <p class="prompt">한 단계씩 올라가서 한글 마스터가 되어 보자!</p>
        <div class="menu-grid">
          ${d.chapters.map((c, i) => `
            <button class="menu-card poke-card" style="background:var(--${COLORS[c.id] || 'butter'})" data-c="${i}">
              <span class="medal m${i}" aria-hidden="true">${i + 1}</span>
              <span><span class="big">${esc(c.title)}</span><span class="small">${esc(c.rank)} · ${esc(c.how)} (${c.items.length}문제)</span>
              <span class="stars">모은 별 ${App.store.get('stars.poke-' + c.id, 0)}개${App.ui.perLabel(PER[c.id] || 1)}</span></span>
            </button>`).join('')}
        </div>
      </section>
      ${art.ground()}`;
    app.querySelectorAll('.menu-card').forEach(b => b.addEventListener('click', () => { App.sound.tap(); play(+b.dataset.c); }));
    App.sound.speak('포켓몬 한글 퀴즈! 어떤 단계를 해 볼까?');
  }

  /* ---------------- 한 판 ---------------- */
  function play(ci) {
    const ch = data.chapters[ci];
    const items = mix(ch.items).slice(0, ROUNDS);
    const app = document.getElementById('app');
    let i = 0, hits = 0;

    function frame(sayText) {
      const dots = items.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
      app.innerHTML = `
        ${App.ui.topbar({ back: menu, title: ch.title, extra: `<div class="dots" aria-label="${items.length}문제 중 ${i + 1}번째">${dots}</div>`, speaker: () => App.sound.speak(sayText()) })}
        <section class="bt poke">
          <div class="tip">${art.dog(null, '몽이')}<div class="bubble" id="say"></div></div>
          <div id="body" style="display:flex;flex-direction:column;align-items:center;gap:14px;width:100%"></div>
          <div class="build" id="build"></div>
          <button class="btn apricot" id="next" hidden style="min-width:200px;min-height:60px;font-size:24px">${i + 1 < items.length ? '다음 문제' : '다 했어요'}</button>
        </section>`;
      const nextBtn = app.querySelector('#next');
      nextBtn.addEventListener('click', () => { i++; if (i < items.length) round(); else finish(); });
      return { say: app.querySelector('#say'), body: app.querySelector('#body'), build: app.querySelector('#build'), next: nextBtn };
    }

    // 맞힌 뒤 공통 처리
    function solved(ui, missed, msg, speakText) {
      if (!missed) hits++;
      App.sound.ok();
      App.ui.toast(missed ? '잘했어!' : '딩동댕!');
      ui.say.innerHTML = msg;
      if (speakText) setTimeout(() => App.sound.speak(speakText), 350);
      ui.next.hidden = false;
      ui.next.focus();
    }
    function buildTile(ui, syl) {
      const j = H.jongJamo(syl);
      if (j) ui.build.innerHTML = `<span class="tile">${esc(H.withoutJong(syl))}</span><span style="font-size:24px">+ ${j} =</span><span class="tile" style="background:var(--butter)">${esc(syl)}</span>`;
    }
    // 정답과 처음 달라지는 글자 (받침 설명용)
    const keyChar = (answer, others) => [...answer].find((c, k) => others.some(o => o[k] !== c)) || answer[0];

    /* 1장·2장: 빈칸에 들어갈 글자/낱말 고르기 */
    function pickRound(it) {
      const full = it.q.replace('□', it.answer);
      const [before, after] = it.q.split('□');
      const ui = frame(() => full);
      let missed = false;
      ui.say.innerHTML = ch.id === 'fill' ? '빈칸에 들어갈 <b>글자</b>를 골라 봐! 받침을 잘 봐.' : '빈칸에 들어갈 바른 <b>낱말</b>을 골라 봐!';
      ui.body.innerHTML = `
        <div class="sent-card">${esc(before)}<span class="blank-word" id="blank" style="min-width:${Math.max(1.2, it.answer.length * 1.1)}em">&#160;</span>${esc(after)}</div>
        <div class="choices" id="opts">${mix(it.opts).map(o => `<button class="btn" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      App.sound.speak(full);
      const ch0 = keyChar(it.answer, it.opts.filter(o => o !== it.answer));
      ui.body.querySelectorAll('#opts .btn').forEach(btn => btn.addEventListener('click', () => {
        if (btn.dataset.o !== it.answer) {
          missed = true;
          btn.disabled = true; btn.classList.add('out');
          App.ui.shake(btn); App.sound.no();
          const k = H.kind(ch0);
          ui.say.innerHTML = k === 'ssang' ? '같은 자음 두 개가 나란히 있는 받침(<b>ㄲ</b>, <b>ㅆ</b>)일 수도 있어!'
            : k === 'gyeop' ? '받침 두 개가 함께 있을 수도 있어! (<b>ㄺ</b>, <b>ㄼ</b>, <b>ㄶ</b>처럼)'
              : '소리 나는 대로 쓰지 말고, <b>받침</b>을 살려서 써 볼까?';
          App.sound.speak(k === 'ssang' ? '같은 자음 두 개짜리 받침일 수도 있어!' : k === 'gyeop' ? '받침 두 개가 함께 있을 수도 있어!' : '받침을 잘 봐!');
          return;
        }
        ui.body.querySelectorAll('#opts .btn').forEach(b => { b.disabled = true; if (b !== btn) b.classList.add('out'); });
        btn.classList.add('mint', 'chosen');
        const blank = ui.body.querySelector('#blank');
        blank.textContent = it.answer; blank.style.minWidth = ''; blank.classList.add('filled', 'pop');
        const j = H.jongJamo(ch0);
        buildTile(ui, ch0);
        solved(ui, missed, `${missed ? '잘했어!' : '딩동댕!'} '<b>${esc(ch0)}</b>'에는 ${j ? `받침 <b>${j}</b>이 들어가요.` : '받침이 없어요.'}`, full);
      }));
    }

    /* 3장·4장: 듣고 자판으로 쓰기 */
    function writeRound(it) {
      const isWord = ch.id === 'word';
      const target = isWord ? it.word : H.normalize(it.sentence);
      const speakText = isWord ? `${it.word}. ${it.example}` : target;
      const ui = frame(() => speakText);
      let tries = 0;
      ui.say.innerHTML = isWord ? `잘 듣고 <b>낱말</b>만 써 봐! (문장은 힌트야)` : '잘 듣고 <b>문장</b>을 그대로 써 봐! 띄어쓰기도 잘 봐.';
      ui.body.innerHTML = `
        <div class="listen">
          <button class="btn apricot" id="hear" style="font-size:22px;min-height:56px">${art.icon('speaker', 28)}${isWord ? '낱말 듣기' : '문장 듣기'}</button>
          <button class="btn mint icon" id="slow" style="width:56px;min-height:56px" aria-label="천천히 듣기">${art.icon('turtle', 30)}</button>
        </div>
        <label class="sr" for="typeIn">들은 ${isWord ? '낱말' : '문장'}을 쓰기</label>
        <input id="typeIn" class="type-in" lang="ko" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="여기를 누르고 써 보세요">
        <div class="sent-box" id="answerBox" hidden></div>
        <button class="btn butter" id="done" style="font-size:22px;min-height:56px;min-width:200px">다 썼어요</button>`;
      const input = ui.body.querySelector('#typeIn');
      const done = ui.body.querySelector('#done');
      const box = ui.body.querySelector('#answerBox');
      ui.body.querySelector('#hear').addEventListener('click', () => App.sound.speak(speakText));
      ui.body.querySelector('#slow').addEventListener('click', () => App.sound.speak(speakText, { slow: true }));

      function submit() {
        const written = H.normalize(input.value);
        if (!written) { App.sound.no(); App.sound.speak('먼저 들은 것을 써 보자!'); input.focus(); return; }
        tries++;
        let ok, tipHtml = '', marked = '';
        if (isWord) {
          ok = squash(written) === squash(target);
          if (!ok) {
            const f = it.focus ? `<b>${esc(it.focus)}</b> 받침이 들어가요. ` : '';
            // 연습 문장은 소리로만 들려준다 (글자로 보여 주면 답이 보이니까)
            tipHtml = `${f}낱말과 문장을 다시 들어 보고 써 볼까?`;
          }
        } else {
          const g = H.grade(target, written);
          ok = g.perfect;
          if (!ok) {
            tipHtml = H.tips(g).join('<br>');
            g.W.chars.forEach((c, j) => {
              const k = g.mapWT[j];
              marked += (k === null || g.tStatus[k].state !== 'ok') ? `<span class="bad">${esc(c)}</span>` : esc(c);
              if (g.W.spaceAfter.has(j)) marked += ' ';
            });
          }
        }
        if (ok) {
          input.disabled = true; done.hidden = true;
          input.classList.add('right');
          const syl = [...target].find(c => H.kind(c));
          if (syl) buildTile(ui, syl);
          solved(ui, tries > 1, `${tries > 1 ? '잘했어!' : '딩동댕! 한 번에 맞혔어!'} <b>${esc(target)}</b>`, '맞았어!');
          return;
        }
        App.sound.no(); App.ui.shake(input);
        if (tries === 1) {
          ui.say.innerHTML = tipHtml || '조금 달라! 다시 들어 보고 써 볼까?';
          if (marked) { box.hidden = false; box.innerHTML = `<span class="label">내가 쓴 문장</span><span class="sent">${marked}</span>`; }
          App.sound.speak('아깝다! 몽이 힌트를 보고 다시 써 볼까?');
          input.focus();
          return;
        }
        // 두 번째도 틀리면 바른 답을 보여 주고 넘어간다
        input.disabled = true; done.hidden = true;
        box.hidden = false;
        box.innerHTML = `${marked ? `<span class="label">내가 쓴 문장</span><span class="sent">${marked}</span>` : `<span class="label">내가 쓴 낱말</span><span class="sent"><span class="bad">${esc(written)}</span></span>`}
          <span class="label" style="margin-top:6px">바른 ${isWord ? '낱말' : '문장'}</span><span class="sent"><span class="good">${esc(target)}</span></span>`;
        ui.say.innerHTML = '괜찮아! 바른 답을 눈으로 한 번 더 보고 다음에 꼭 맞혀 보자.';
        App.sound.speak(`괜찮아! 바르게 쓰면 ${target}`);
        ui.next.hidden = false;
      }
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } });
      done.addEventListener('click', submit);
      App.sound.speak(speakText);
      setTimeout(() => input.focus(), 50);
    }

    /* 5장: 로켓단이 바꾼 낱말 찾아 고치기 */
    function fixRound(it) {
      const words = it.sentence.split(' ');
      const wi = words.findIndex(w => w.includes(it.wrong));
      const fixed = words.map((w, k) => (k === wi ? w.replace(it.wrong, it.answer) : w)).join(' ');
      const ui = frame(() => fixed);
      let missed = false;
      ui.say.innerHTML = '로켓단이 낱말 하나를 엉망으로 바꿨어! <b>틀린 낱말</b>을 찾아 눌러 봐.';
      ui.body.innerHTML = `
        <div class="sent-card word-pick">${words.map((w, k) => `<button class="wbtn" data-k="${k}">${esc(w)}</button>`).join(' ')}</div>
        <div class="choices" id="opts" hidden></div>`;
      App.sound.speak('로켓단이 바꾼 틀린 낱말을 찾아 봐!');
      const btns = ui.body.querySelectorAll('.wbtn');
      btns.forEach(b => b.addEventListener('click', () => {
        if (+b.dataset.k !== wi) {
          missed = true; App.sound.no(); App.ui.shake(b);
          b.disabled = true; b.classList.add('out');
          ui.say.innerHTML = '그 낱말은 맞게 썼어! 받침이 이상한 낱말을 찾아봐.';
          return;
        }
        App.sound.tap();
        btns.forEach(x => { x.disabled = true; });
        b.classList.add('found');
        ui.say.innerHTML = `찾았다! <b>'${esc(it.wrong)}'</b>는 어떻게 고쳐야 할까?`;
        App.sound.speak('찾았다! 어떻게 고쳐야 할까?');
        const opts = ui.body.querySelector('#opts');
        opts.hidden = false;
        opts.innerHTML = mix(it.opts).map(o => `<button class="btn" data-o="${esc(o)}">${esc(o)}</button>`).join('');
        opts.querySelectorAll('.btn').forEach(ob => ob.addEventListener('click', () => {
          if (ob.dataset.o !== it.answer) {
            missed = true; ob.disabled = true; ob.classList.add('out');
            App.ui.shake(ob); App.sound.no();
            ui.say.innerHTML = ob.dataset.o === it.wrong ? '그건 로켓단이 바꾼 글자야!' : '소리 나는 대로가 아니라 <b>받침</b>을 살려서 써야 해!';
            App.sound.speak('받침을 살려서 써 볼까?');
            return;
          }
          opts.querySelectorAll('.btn').forEach(x => { x.disabled = true; if (x !== ob) x.classList.add('out'); });
          ob.classList.add('mint', 'chosen');
          b.textContent = words[wi].replace(it.wrong, it.answer);
          b.classList.remove('found'); b.classList.add('fixed', 'pop');
          const c0 = keyChar(it.answer, [it.wrong]);
          buildTile(ui, c0);
          solved(ui, missed, `${missed ? '잘했어!' : '딩동댕! 명탐정이야!'} <b>${esc(it.wrong)}</b> → <b>${esc(it.answer)}</b>`, fixed);
        }));
      }));
    }

    /* 6장: 붙여 쓴 문장에서 띄어 쓸 곳을 눌러 표시하기 */
    function spaceRound(it) {
      const target = H.normalize(it.sentence);
      const chars = [];
      const need = new Set();
      [...target].forEach(c => { if (c === ' ') need.add(chars.length - 1); else chars.push(c); });
      const ui = frame(() => target);
      const on = new Set();
      let tries = 0;
      ui.say.innerHTML = '로켓단이 띄어쓰기를 다 붙여 버렸어! 문장을 듣고, <b>띄어 쓸 곳</b>의 틈을 눌러 봐.';
      ui.body.innerHTML = `
        <div class="sent-card space-pick" id="sp">${chars.map((c, k) => `<span class="sch">${esc(c)}</span>${k < chars.length - 1 ? `<button class="gap" data-k="${k}" aria-label="${esc(c)} 다음 틈" aria-pressed="false"></button>` : ''}`).join('')}</div>
        <p class="hint" style="margin:0">글자 사이 틈을 누르면 ∨ 표시가 생겨요. 다시 누르면 지워져요.</p>
        <button class="btn butter" id="done" style="font-size:22px;min-height:56px;min-width:200px">다 했어요</button>`;
      App.sound.speak(target);
      const gaps = [...ui.body.querySelectorAll('.gap')];
      gaps.forEach(g => g.addEventListener('click', () => {
        const k = +g.dataset.k;
        if (on.has(k)) on.delete(k); else on.add(k);
        g.classList.toggle('on', on.has(k));
        g.classList.remove('bad');
        g.setAttribute('aria-pressed', on.has(k));
        App.sound.tap();
      }));
      const done = ui.body.querySelector('#done');
      done.addEventListener('click', () => {
        tries++;
        const ok = on.size === need.size && [...need].every(k => on.has(k));
        if (ok) {
          gaps.forEach(g => { g.disabled = true; });
          ui.body.querySelector('#sp').classList.add('solved');
          done.hidden = true;
          solved(ui, tries > 1, `${tries > 1 ? '잘했어!' : '딩동댕! 띄어쓰기 달인이야!'} <b>${esc(target)}</b>`, target);
          return;
        }
        App.sound.no();
        App.ui.shake(ui.body.querySelector('#sp'));
        const extra = [...on].filter(k => !need.has(k));
        if (tries === 1) {
          extra.forEach(k => gaps[k].classList.add('bad'));
          const missing = [...need].filter(k => !on.has(k)).length;
          ui.say.innerHTML = `띄어 쓸 곳은 모두 <b>${need.size}군데</b>야.${extra.length ? ' 빨간 곳은 붙여 써야 해.' : ''}${missing ? ` 아직 <b>${missing}군데</b>를 더 찾아야 해!` : ''}`;
          App.sound.speak(`아깝다! 띄어 쓸 곳은 모두 ${need.size}군데야. 문장을 다시 들어 볼까?`);
          setTimeout(() => App.sound.speak(target, { slow: true }), 2600);
          return;
        }
        // 두 번째도 틀리면 바른 띄어쓰기를 보여 준다
        gaps.forEach((g, k) => {
          g.disabled = true;
          g.classList.toggle('on', need.has(k));
          g.classList.toggle('bad', on.has(k) && !need.has(k));
          g.classList.toggle('miss', need.has(k) && !on.has(k));
        });
        done.hidden = true;
        ui.say.innerHTML = `괜찮아! 초록색이 띄어 쓸 곳이야. <b>${esc(target)}</b>`;
        App.sound.speak(`괜찮아! 바르게 띄어 쓰면, ${target}`);
        ui.next.hidden = false;
      });
    }

    function round() {
      const it = items[i];
      if (ch.id === 'space') { spaceRound(it); return; }
      if (ch.id === 'fill' || ch.id === 'choose') pickRound(it);
      else if (ch.id === 'word' || ch.id === 'sentence') writeRound(it);
      else fixRound(it);
    }

    function finish() {
      App.ui.finish({
        chars: art.dog(140, '몽이'), key: 'stars.poke-' + ch.id, hits, rounds: items.length, per: PER[ch.id] || 1,
        again: () => play(ci), other: menu, otherLabel: '다른 단계',
      });
    }

    round();
  }

  // 국어 첫 화면에서 한 단계로 바로 가기 (예: 'space' 띄어쓰기)
  async function playChapter(id) {
    try { await load(); } catch (e) { menu(); return; }
    const ci = data.chapters.findIndex(c => c.id === id);
    if (ci < 0) { menu(); return; }
    play(ci);
  }

  return { menu, playChapter };
})();
