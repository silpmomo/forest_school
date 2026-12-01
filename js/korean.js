// 국어 (초1 받아쓰기): 원고지 손글씨 → 인식 확인 → 채점(쌍받침·겹받침·띄어쓰기)
App.korean = (function () {
  const art = App.art;
  const H = App.hangul;
  const esc = H.esc;
  const COLS = 8;
  const DICT_STARS = 3;

  const DEFAULT_SENTENCES = [
    '밖이 밝아서 책을 읽었어요.',
    '연필을 깎아서 썼어요.',
    '하늘이 맑고 넓어요.',
    '잔디를 밟지 마세요.',
    '할머니 댁에 갔어요.',
    '친구와 같이 놀았어요.',
    '신발 끈이 짧아요.',
    '닭이 알을 낳았어요.',
    '물이 너무 많아요.',
    '라면이 보글보글 끓었어요.',
    '무릎을 꿇고 앉았어요.',
    '엄마와 방을 닦았어요.',
    '볶음밥을 맛있게 먹었어요.',
    '감기를 앓아서 쉬었어요.',
    '우리 집 마당은 넓어요.',
    '구멍이 뚫린 양말이 있어요.',
    '길 잃은 고양이가 가엾어요.',
    '가방 안에 아무것도 없어요.',
    '밖에서 손을 깨끗이 씻었어요.',
    '동생과 함께 노래를 불렀어요.',
  ];

  /* ---------------- 문장 저장소 ---------------- */
  function load() {
    let list = App.store.get('sentences', null);
    if (!Array.isArray(list)) {
      list = DEFAULT_SENTENCES.map((text, i) => ({ id: 'd' + i, text, tries: 0, wrong: 0, lastOk: null, lastAt: 0 }));
      App.store.set('sentences', list);
    }
    return list;
  }
  function save(list) { App.store.set('sentences', list); }

  function pick(mode, excludeId) {
    let list = load();
    if (mode === 'review') list = list.filter(s => s.lastOk === false);
    if (list.length > 1) list = list.filter(s => s.id !== excludeId);
    if (!list.length) return null;
    const rank = s => (s.tries === 0 ? 0 : s.lastOk === false ? 1 : 2);
    list.sort((a, b) => rank(a) - rank(b) || a.lastAt - b.lastAt);
    // 같은 순위 안에서는 조금 섞는다
    const top = list.filter(s => rank(s) === rank(list[0]) && s.lastAt === list[0].lastAt);
    return top[Math.floor(Math.random() * top.length)];
  }

  function record(id, ok) {
    const list = load();
    const s = list.find(x => x.id === id);
    if (!s) return;
    s.tries++;
    if (!ok) s.wrong++;
    s.lastOk = ok;
    s.lastAt = Date.now();
    save(list);
  }

  /* ---------------- 획 그리기 (인식용 그림에도 사용) ---------------- */
  function drawStrokes(g, strokes, x, y, size, color) {
    g.save();
    g.strokeStyle = color || '#5B4A42';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(2, size * 0.06);
    strokes.forEach(st => {
      if (!st.length) return;
      g.beginPath();
      g.moveTo(x + st[0][0] * size, y + st[0][1] * size);
      if (st.length === 1) g.lineTo(x + st[0][0] * size + 0.1, y + st[0][1] * size + 0.1);
      for (let k = 1; k < st.length; k++) g.lineTo(x + st[k][0] * size, y + st[k][1] * size);
      g.stroke();
    });
    g.restore();
  }

  function paintCanvas(canvas, strokes) {
    const dpr = window.devicePixelRatio || 1;
    const size = canvas.clientWidth;
    if (!size) return;
    if (canvas.width !== Math.round(size * dpr)) { canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr); }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    drawStrokes(g, strokes, 0, 0, size);
  }

  /* ---------------- 국어 첫 화면 ---------------- */
  function home(quiet) {
    const list = load();
    const done = list.filter(s => s.lastOk === true).length;
    const review = list.filter(s => s.lastOk === false).length;
    const how = inputMethod();
    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: () => App.go('home'), title: '몽이와 국어 놀이', extra: `<button class="btn icon small" id="parent" aria-label="부모님 방">${art.icon('lock', 22)}</button>` })}
      <section class="k-home">
        ${art.dog(130, '몽이')}
        <div class="k-cards">
          <button class="k-card" id="easy" style="background:var(--butter)">
            <span class="big">토토와 글자 찾기</span>
            <span class="small">그림을 보고 빠진 글자 하나 찾기 (쉬운 한글)</span>
            <span class="small">모은 별 ${App.store.get('stars.easy', 0)}개</span>
          </button>
          <div class="k-card" style="background:var(--apricot)">
            <span class="big">받아쓰기</span>
            <span class="small">잘 듣고 원고지에 써 보자!</span>
            <span class="small">문장 ${list.length}개 중 ${done}개 맞힘${review ? ` · 다시 볼 문장 ${review}개` : ''}</span>
            <span class="small">모은 별 ${App.store.get('stars.dictation', 0)}개 · 모두 맞히면 별 ${DICT_STARS}개</span>
            <div class="seg" role="group" aria-label="쓰는 방법">
              <button data-how="hand" aria-pressed="${how === 'hand'}">손글씨</button>
              <button data-how="type" aria-pressed="${how === 'type'}">자판</button>
            </div>
            <div class="row-btns">
              <button class="btn" id="go">시작</button>
              ${review ? '<button class="btn pink" id="review">틀린 문장 다시</button>' : ''}
            </div>
          </div>
          <button class="k-card" id="batchim" style="background:var(--mint)">
            <span class="big">받침 쏙쏙</span>
            <span class="small">빈칸에 들어갈 바른 받침 낱말 고르기</span>
            <span class="small">모은 별 ${App.store.get('stars.batchim', 0)}개</span>
          </button>
          <button class="k-card" id="blocks" style="background:var(--sky)">
            <span class="big">한글 블록</span>
            <span class="small">첫소리·가운데소리·받침 블록으로 글자 만들기</span>
            <span class="small">모은 별 ${[0, 1, 2].reduce((t, l) => t + App.store.get('stars.blocks' + l, 0), 0)}개</span>
          </button>
          <button class="k-card" id="space" style="background:var(--mint)">
            <span class="big">띄어쓰기</span>
            <span class="small">붙어 버린 문장에서 띄어 쓸 곳 찾기</span>
            <span class="small">모은 별 ${App.store.get('stars.poke-space', 0)}개 · 문제마다 별 2개</span>
          </button>
          <button class="k-card" id="poke" style="background:var(--pink)">
            <span class="big">포켓몬 한글 퀴즈</span>
            <span class="small">쌍받침·겹받침·띄어쓰기, 6단계로 한글 마스터 되기</span>
            <span class="small">모은 별 ${App.store.keys('stars.poke-').reduce((t, k) => t + App.store.get(k, 0), 0)}개</span>
          </button>
        </div>
        ${how === 'hand' && !App.recognize.enabled() ? '<p class="hint" style="max-width:460px">손글씨 자동 채점을 쓰려면 부모님 방에서 설정해 주세요. 지금은 정답과 비교해서 스스로 확인해요.</p>' : ''}
      </section>
      ${art.ground()}`;
    if (quiet !== true) App.sound.speak('몽이와 국어 놀이 하자!');
    app.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
      App.store.set('kInput', b.dataset.how);
      App.sound.tap();
      home(true);
    }));
    app.querySelector('#go').addEventListener('click', () => start('all'));
    const rv = app.querySelector('#review');
    if (rv) rv.addEventListener('click', () => start('review'));
    app.querySelector('#batchim').addEventListener('click', () => { App.sound.tap(); batchimGame(); });
    app.querySelector('#blocks').addEventListener('click', () => { App.sound.tap(); App.blocks.menu(); });
    app.querySelector('#easy').addEventListener('click', () => { App.sound.tap(); App.easy.play(); });
    app.querySelector('#poke').addEventListener('click', () => { App.sound.tap(); App.pokemon.menu(); });
    app.querySelector('#space').addEventListener('click', () => { App.sound.tap(); App.pokemon.playChapter('space'); });
    app.querySelector('#parent').addEventListener('click', gate);
  }

  const inputMethod = () => (App.store.get('kInput', 'hand') === 'type' ? 'type' : 'hand');

  function start(mode, excludeId) {
    const s = pick(mode, excludeId);
    if (!s) { home(); return; }
    dictation(s, mode);
  }

  // 부모님/아이가 고른 쓰는 방법대로 연다
  function dictation(s, mode) {
    if (inputMethod() === 'type') typeDictation(s, mode);
    else handDictation(s, mode);
  }
  const switchBtn = to => `<button class="btn small" id="switch">${to === 'type' ? '자판으로 쓰기' : '손글씨로 쓰기'}</button>`;
  function bindSwitch(app, s, mode, to) {
    app.querySelector('#switch').addEventListener('click', () => {
      App.store.set('kInput', to);
      App.sound.tap();
      dictation(s, mode);
    });
  }

  /* ---------------- ①-가 듣고 자판으로 쓰기 ---------------- */
  function typeDictation(s, mode) {
    const target = H.normalize(s.text);
    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: '듣고 써 보세요', extra: switchBtn('hand') })}
      <section class="tdict">
        <div class="listen">
          <button class="btn apricot" id="hear" style="font-size:24px;min-height:60px">${art.icon('speaker', 30)}문장 듣기</button>
          <button class="btn mint icon" id="slow" style="width:60px;min-height:60px" aria-label="천천히 듣기">${art.icon('turtle', 32)}</button>
        </div>
        <div class="wongoji-box"><div class="typed-row" id="preview" aria-hidden="true"></div></div>
        <label class="sr" for="typeIn">들은 문장을 자판으로 쓰기</label>
        <input id="typeIn" class="type-in" lang="ko" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="여기를 누르고 써 보세요">
        <p class="hint" style="text-align:center">띄어 쓸 곳에서는 스페이스를 한 번 눌러요. 원고지에서 빈 칸이 띄어쓰기예요.</p>
        <button class="btn butter" id="done" style="font-size:24px;min-height:60px">다 썼어요</button>
      </section>`;

    const input = app.querySelector('#typeIn');
    const preview = app.querySelector('#preview');
    function paint() {
      // 앞 공백은 무시하고, 연속 공백은 한 칸으로 본다
      const v = input.value.replace(/^\s+/, '').replace(/\s+/g, ' ');
      const total = Math.max(COLS, Math.ceil((Math.max(v.length, target.length) + 1) / COLS) * COLS);
      preview.innerHTML = Array.from({ length: total }, (_, k) => {
        const ch = v[k];
        return ch && ch !== ' ' ? `<span>${esc(ch)}</span>` : `<span class="blankc">${k === v.length ? '<i class="caret"></i>' : '&#160;'}</span>`;
      }).join('');
    }
    input.addEventListener('input', paint);
    const submit = () => {
      const written = H.normalize(input.value);
      if (!written) { App.sound.no(); App.sound.speak('먼저 들은 문장을 써 보자!'); input.focus(); return; }
      input.blur();
      result(s, mode, null, 0, written);
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } });
    app.querySelector('#done').addEventListener('click', submit);
    app.querySelector('#hear').addEventListener('click', () => App.sound.speak(target));
    app.querySelector('#slow').addEventListener('click', () => App.sound.speak(target, { slow: true }));
    bindSwitch(app, s, mode, 'hand');
    paint();
    App.sound.speak(target);
  }

  /* ---------------- ①-나 듣고 손으로 쓰기 ---------------- */
  function handDictation(s, mode) {
    const target = H.normalize(s.text);
    const total = Math.max(COLS, Math.ceil((target.length + 2) / COLS) * COLS);
    const cells = Array.from({ length: total }, () => ({ strokes: [] }));
    let cur = 0;

    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: '듣고 써 보세요', extra: switchBtn('type') })}
      <section class="dict">
        <div class="left">
          <div class="listen">
            <button class="btn apricot" id="hear" style="font-size:24px;min-height:60px">${art.icon('speaker', 30)}문장 듣기</button>
            <button class="btn mint icon" id="slow" style="width:60px;min-height:60px" aria-label="천천히 듣기">${art.icon('turtle', 32)}</button>
          </div>
          <div class="wongoji-box">
            <div class="wongoji" id="grid">
              ${cells.map((_, k) => `<button class="wcell" data-k="${k}" aria-label="${k + 1}번째 칸"><canvas></canvas></button>`).join('')}
            </div>
          </div>
          <button class="btn butter" id="done" style="font-size:24px;min-height:60px">다 썼어요</button>
        </div>
        <div class="right">
          <p class="pad-label" id="padLabel"></p>
          <canvas class="pad" id="pad" aria-label="손가락으로 글자를 쓰는 칸"></canvas>
          <div class="pad-btns">
            <button class="btn small icon" id="prev" aria-label="이전 칸">${art.icon('back', 24)}</button>
            <button class="btn small" id="erase">${art.icon('eraser', 22)}지우기</button>
            <button class="btn small sky" id="blank">빈칸</button>
            <button class="btn small icon butter" id="next" aria-label="다음 칸">${art.icon('next', 24)}</button>
          </div>
        </div>
      </section>`;

    const pad = app.querySelector('#pad');
    const grid = app.querySelector('#grid');
    const thumbs = [...grid.querySelectorAll('canvas')];

    function select(k) {
      cur = Math.max(0, Math.min(total - 1, k));
      grid.querySelectorAll('.wcell').forEach((c, i) => c.classList.toggle('now', i === cur));
      app.querySelector('#padLabel').textContent = `${cur + 1}번째 칸에 쓰는 중`;
      paintCanvas(pad, cells[cur].strokes);
    }
    function refreshThumb(k) { paintCanvas(thumbs[k], cells[k].strokes); }
    function refreshAll() { thumbs.forEach((_, k) => refreshThumb(k)); paintCanvas(pad, cells[cur].strokes); }

    // 손가락 그리기
    let drawing = null;
    function pos(e) {
      const r = pad.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
    }
    pad.addEventListener('pointerdown', e => {
      if (drawing) return;
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      drawing = { id: e.pointerId, stroke: [pos(e)] };
      cells[cur].strokes.push(drawing.stroke);
      paintCanvas(pad, cells[cur].strokes);
    });
    pad.addEventListener('pointermove', e => {
      if (!drawing || e.pointerId !== drawing.id) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      evs.forEach(ev => drawing.stroke.push(pos(ev)));
      paintCanvas(pad, cells[cur].strokes);
    });
    const end = e => {
      if (!drawing || e.pointerId !== drawing.id) return;
      drawing = null;
      refreshThumb(cur);
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);

    grid.querySelectorAll('.wcell').forEach(c => c.addEventListener('click', () => select(+c.dataset.k)));
    app.querySelector('#prev').addEventListener('click', () => select(cur - 1));
    app.querySelector('#next').addEventListener('click', () => { App.sound.tap(); select(cur + 1); });
    app.querySelector('#erase').addEventListener('click', () => { cells[cur].strokes = []; refreshThumb(cur); paintCanvas(pad, []); });
    app.querySelector('#blank').addEventListener('click', () => {
      cells[cur].strokes = []; refreshThumb(cur);
      grid.querySelectorAll('.wcell')[cur].classList.add('space');
      App.sound.tap();
      select(cur + 1);
    });
    app.querySelector('#hear').addEventListener('click', () => App.sound.speak(target));
    app.querySelector('#slow').addEventListener('click', () => App.sound.speak(target, { slow: true }));
    app.querySelector('#done').addEventListener('click', () => {
      let last = -1;
      cells.forEach((c, k) => { if (c.strokes.length) last = k; });
      if (last < 0) { App.sound.no(); App.sound.speak('먼저 원고지에 문장을 써 보자!'); return; }
      // 빈칸 표시는 그린 칸에서 지운다
      grid.querySelectorAll('.wcell').forEach((c, k) => { if (cells[k].strokes.length) c.classList.remove('space'); });
      check(s, mode, cells, last + 1);
    });
    pad.addEventListener('pointerdown', () => grid.querySelectorAll('.wcell')[cur].classList.remove('space'));
    bindSwitch(app, s, mode, 'type');

    App.ui.onResize(refreshAll);
    requestAnimationFrame(() => { select(0); refreshAll(); });
    App.sound.speak(target);
  }

  /* ---------------- ② 인식하고 확인하기 ---------------- */
  function check(s, mode, cells, count) {
    if (!App.recognize.enabled()) { selfCheck(s, mode, cells, count); return; }
    const app = document.getElementById('app');
    app.innerHTML = `<section class="busy">${art.dog(null, '몽이')}<p>몽이가 글씨를 읽고 있어요…</p></section>`;
    App.recognize.read(cells, count).then(rec => {
      confirm(s, mode, cells, count, rec);
    }).catch(err => {
      console.error(err);
      app.innerHTML = `
        <section class="busy">${art.dog(null, '몽이')}
          <p>글씨를 읽지 못했어요.</p>
          <p class="hint">인터넷 연결이나 부모님 방의 API 키를 확인해 주세요. (${esc(err && err.message ? err.message : '알 수 없는 오류')})</p>
          <div class="row-btns">
            <button class="btn apricot" id="retry">다시 읽기</button>
            <button class="btn mint" id="self">정답 보고 스스로 확인</button>
          </div>
        </section>`;
      app.querySelector('#retry').addEventListener('click', () => check(s, mode, cells, count));
      app.querySelector('#self').addEventListener('click', () => selfCheck(s, mode, cells, count));
    });
  }

  function thumbGrid(cells, count, extraClass) {
    const total = Math.ceil(count / COLS) * COLS;
    return `<div class="wongoji ${extraClass || ''}">${Array.from({ length: total }, (_, k) => `<span class="wcell" data-k="${k}"><canvas></canvas></span>`).join('')}</div>`;
  }
  function paintThumbs(root, cells, count) {
    root.querySelectorAll('.wcell canvas').forEach((c, k) => paintCanvas(c, k < count ? cells[k].strokes : []));
  }

  function confirm(s, mode, cells, count, rec) {
    const app = document.getElementById('app');
    const total = Math.ceil(count / COLS) * COLS;
    let sel = rec.findIndex(r => !r.confident && r.candidates.length);

    function render() {
      const typed = Array.from({ length: total }, (_, k) => {
        if (k >= count) return '<span class="blankc"></span>';
        const r = rec[k];
        const cls = !r.text ? 'blankc' : (!r.confident ? 'unsure' : '');
        return `<button class="${cls}" data-k="${k}" aria-label="${k + 1}번째 칸 ${r.text ? esc(r.text) : '빈칸'}">${r.text ? esc(r.text) : '&#160;'}${!r.confident && r.text ? '?' : ''}</button>`;
      }).join('');
      const r = sel >= 0 ? rec[sel] : null;
      const opts = r ? [...new Set([r.text, ...r.candidates].filter(Boolean))] : [];
      app.innerHTML = `
        ${App.ui.topbar({ back: home, title: '이렇게 읽었어, 맞아?' })}
        <section class="result">
          <div class="tip">${art.dog(null, '몽이')}<div class="bubble">몽이가 이렇게 읽었어. 다르게 읽은 칸이 있으면 눌러서 고쳐 줘!</div></div>
          <div class="wongoji-box" style="width:100%">
            <p class="hint">내 글씨</p>
            ${thumbGrid(cells, count)}
            <p class="hint" style="margin-top:8px">몽이가 읽은 글자</p>
            <div class="typed-row">${typed}</div>
          </div>
          ${r ? `
          <div class="picker" style="width:100%">
            <p>${sel + 1}번째 칸은 어떤 글자야?</p>
            <div class="choices">
              ${opts.map(o => `<button class="btn ${o === r.text ? 'butter' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}
              <button class="btn sky small" data-o="">빈칸</button>
            </div>
            <div class="field"><label for="other">목록에 없으면 직접 입력</label><input id="other" maxlength="1" autocomplete="off"></div>
          </div>` : ''}
          <button class="btn apricot" id="grade" style="width:100%;min-height:60px;font-size:24px">맞아요, 채점해 줘</button>
        </section>`;
      paintThumbs(app, cells, count);
      app.querySelectorAll('.typed-row button').forEach(b => b.addEventListener('click', () => {
        sel = +b.dataset.k;
        if (!rec[sel].candidates.length) rec[sel].candidates = [];
        render();
      }));
      app.querySelectorAll('.picker .choices .btn').forEach(b => b.addEventListener('click', () => {
        rec[sel] = { text: b.dataset.o, confident: true, candidates: [] };
        App.sound.tap();
        sel = rec.findIndex(x => !x.confident && x.candidates.length);
        render();
      }));
      const other = app.querySelector('#other');
      if (other) other.addEventListener('change', () => {
        const v = other.value.replace(/[\s<>&"'`]/g, '').slice(0, 1);
        if (!v) return;
        rec[sel] = { text: v, confident: true, candidates: [] };
        sel = rec.findIndex(x => !x.confident && x.candidates.length);
        render();
      });
      app.querySelector('#grade').addEventListener('click', () => {
        const written = H.normalize(rec.map(x => x.text || ' ').join(''));
        result(s, mode, cells, count, written);
      });
    }
    render();
    App.ui.onResize(() => paintThumbs(app, cells, count));
    App.sound.speak('몽이가 이렇게 읽었어. 맞는지 봐 줘!');
  }

  /* ---------------- 인식 없이: 정답 보고 스스로 확인 ---------------- */
  function selfCheck(s, mode, cells, count) {
    const app = document.getElementById('app');
    const target = H.normalize(s.text);
    const total = Math.ceil(Math.max(count, target.length) / COLS) * COLS;
    const answer = Array.from({ length: total }, (_, k) => `<span class="${target[k] && target[k] !== ' ' ? '' : 'blankc'}">${target[k] && target[k] !== ' ' ? esc(target[k]) : '&#160;'}</span>`).join('');
    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: '정답과 비교해 보자' })}
      <section class="result">
        <div class="wongoji-box" style="width:100%">
          <p class="hint">내 글씨</p>
          ${thumbGrid(cells, Math.max(count, target.length))}
          <p class="hint" style="margin-top:8px">바른 문장 (빈 칸은 띄어쓰기)</p>
          <div class="typed-row">${answer}</div>
        </div>
        <div class="tip">${art.dog(null, '몽이')}<div class="bubble">글자, <b>받침</b>, <b>띄어쓰기</b>까지 똑같은지 한 칸씩 비교해 봐!</div></div>
        <div class="row-btns">
          <button class="btn mint" id="same" style="min-width:200px">모두 똑같아요</button>
          <button class="btn pink" id="diff" style="min-width:200px">틀린 곳이 있어요</button>
        </div>
      </section>`;
    paintThumbs(app, cells, Math.max(count, target.length));
    App.ui.onResize(() => paintThumbs(app, cells, Math.max(count, target.length)));
    App.sound.speak('정답과 비교해 보자!');
    const finish = ok => {
      record(s.id, ok);
      if (ok) { App.sound.cheer(); App.ui.toast('참 잘했어!'); App.sound.speak('참 잘했어!'); }
      else App.sound.speak('괜찮아! 다시 써 보면 더 잘할 수 있어.');
      setTimeout(() => after(s, mode, ok), 1200);
    };
    app.querySelector('#same').addEventListener('click', () => finish(true));
    app.querySelector('#diff').addEventListener('click', () => finish(false));
  }

  function after(s, mode, ok) {
    const app = document.getElementById('app');
    app.innerHTML = `
      <section class="finish">
        ${art.dog(140, '몽이')}
        <h2>${ok ? '참 잘했어요!' : '다음엔 꼭 맞힐 수 있어!'}</h2>
        <div class="row-btns">
          ${ok ? '' : '<button class="btn pink" id="again" style="min-width:180px">다시 쓰기</button>'}
          <button class="btn apricot" id="next" style="min-width:180px">다음 문장</button>
          <button class="btn" id="home" style="min-width:180px">처음으로</button>
        </div>
      </section>`;
    const again = app.querySelector('#again');
    if (again) again.addEventListener('click', () => dictation(s, mode));
    app.querySelector('#next').addEventListener('click', () => start(mode, s.id));
    app.querySelector('#home').addEventListener('click', home);
  }

  /* ---------------- ③ 채점과 도움말 ---------------- */
  function result(s, mode, cells, count, written) {
    const g = H.grade(s.text, written);
    record(s.id, g.perfect);

    // 내가 쓴 문장: 틀린 글자, 더 쓴 글자, 빠진 띄어쓰기(∨) 표시
    const missAfterW = new Set(g.missingSpaces.map(i => g.mapTW[i]).filter(j => j !== null));
    let mine = '';
    g.W.chars.forEach((ch, j) => {
      const i = g.mapWT[j];
      const bad = i === null || g.tStatus[i].state !== 'ok';
      mine += bad ? `<span class="bad">${esc(ch)}</span>` : esc(ch);
      if (missAfterW.has(j)) mine += '<span class="miss">∨</span>';
      if (g.W.spaceAfter.has(j)) mine += (i !== null && g.extraSpaces.includes(i)) ? '<span class="bad">&#160;</span>' : ' ';
    });
    let right = '';
    g.T.chars.forEach((ch, i) => {
      right += g.tStatus[i].state !== 'ok' ? `<span class="good">${esc(ch)}</span>` : esc(ch);
      if (g.T.spaceAfter.has(i)) right += ' ';
    });

    const box = (label, [ok, all]) => all === 0
      ? `<div class="score none"><span class="k">${label}</span><span class="v">—</span></div>`
      : `<div class="score ${ok < all ? 'weak' : ''}"><span class="k">${label}</span><span class="v">${ok}/${all}</span></div>`;

    const tips = H.tips(g);
    const firstBad = g.tStatus.find(t => t.state === 'wrong' && H.kind(t.ch));
    const build = firstBad
      ? `<div class="build"><span class="tile">${esc(H.withoutJong(firstBad.ch))}</span><span style="font-size:24px">+ ${H.jongJamo(firstBad.ch)} =</span><span class="tile" style="background:var(--butter)">${esc(firstBad.ch)}</span></div>`
      : '';

    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: g.perfect ? '모두 맞았어!' : '거의 다 왔어!' })}
      <section class="result">
        <div class="sent-box">
          <span class="label">내가 쓴 문장</span><span class="sent">${mine}</span>
          <span class="label" style="margin-top:6px">바른 문장</span><span class="sent">${right}</span>
        </div>
        <div class="scores">${box('쌍받침', g.score.ssang)}${box('겹받침', g.score.gyeop)}${box('띄어쓰기', g.score.space)}</div>
        <div class="tip">${art.dog(null, '몽이')}<div class="bubble">${g.perfect ? '완벽해! 받침도 띄어쓰기도 모두 맞았어!' : tips.join('<br>')}</div></div>
        ${build}
        <div class="row-btns" style="margin-top:auto">
          <button class="btn" id="again" style="min-width:160px">다시 쓰기</button>
          <button class="btn apricot" id="next" style="min-width:160px">다음 문장</button>
        </div>
      </section>`;
    if (g.perfect) {
      // 자동 채점(자판·손글씨 인식)으로 모두 맞히면 별 3개 (시간과 노력이 많이 드는 놀이)
      App.store.set('stars.dictation', App.store.get('stars.dictation', 0) + DICT_STARS);
      App.sound.cheer(); App.ui.toast(`별 ${DICT_STARS}개!`); App.sound.speak(`완벽해! 모두 맞았어! 별 ${DICT_STARS}개를 받았어!`);
    }
    else App.sound.speak('거의 다 왔어! 몽이가 알려 줄게.');
    app.querySelector('#again').addEventListener('click', () => dictation(s, mode));
    app.querySelector('#next').addEventListener('click', () => start(mode, s.id));
  }

  /* ---------------- ④ 받침 쏙쏙: 빈칸에 바른 받침 낱말 고르기 ---------------- */
  // 틀린 보기도 정답처럼 쌍받침·겹받침으로 만든다 (홑받침 보기만 있으면 "받침 두 개짜리"를 고르면 그냥 맞으니까)
  // → 낡았어요 / 낢았어요 / 낣았어요 처럼 어떤 두 받침인지 알아야 맞힐 수 있다
  const JONG_MIX = {
    2: [20, 3],   // ㄲ → ㅆ ㄳ
    20: [2, 18],  // ㅆ → ㄲ ㅄ
    3: [18, 9],   // ㄳ → ㅄ ㄺ
    5: [6, 11],   // ㄵ → ㄶ ㄼ
    6: [5, 15],   // ㄶ → ㄵ ㅀ
    9: [10, 11],  // ㄺ → ㄻ ㄼ
    10: [9, 11],  // ㄻ → ㄺ ㄼ
    11: [9, 13],  // ㄼ → ㄺ ㄾ
    12: [13, 11], // ㄽ → ㄾ ㄼ
    13: [12, 11], // ㄾ → ㄽ ㄼ
    14: [13, 11], // ㄿ → ㄾ ㄼ
    15: [6, 11],  // ㅀ → ㄶ ㄼ
    18: [3, 11],  // ㅄ → ㄳ ㄼ
  };
  // 소리 힌트: 뒤 글자가 ㅇ으로 시작하면 받침 소리가 뒤로 넘어가는 대로 두 글자를 읽어 준다 (밖에 → [바께], 낡았 → [날갔], 많아 → [마나])
  const JONG_TO_CHO = { 1: 0, 2: 1, 4: 2, 7: 3, 8: 5, 16: 6, 17: 7, 19: 9, 20: 10, 22: 12, 23: 14, 24: 15, 25: 16, 26: 17, 27: 18 };
  const GYEOP_PARTS = { 3: [1, 19], 5: [4, 22], 6: [4, 27], 9: [8, 1], 10: [8, 16], 11: [8, 17], 12: [8, 19], 13: [8, 25], 14: [8, 26], 15: [8, 27], 18: [17, 19] };
  const withCho = (ch, cho) => String.fromCharCode(0xAC00 + cho * 588 + ((ch.charCodeAt(0) - 0xAC00) % 588));
  function soundHint(ch, next) {
    const j = H.jongIndex(ch);
    if (!next || !/[가-힣]/.test(next) || Math.floor((next.charCodeAt(0) - 0xAC00) / 588) !== 11) return '';
    let a, b;
    if (j === 2 || j === 20) { a = swapJong(ch, 0); b = withCho(next, JONG_TO_CHO[j]); }
    else if (GYEOP_PARTS[j]) {
      const [j1, j2] = GYEOP_PARTS[j];
      if (j2 === 27) { a = swapJong(ch, 0); b = withCho(next, JONG_TO_CHO[j1]); }   // ㄶ·ㅀ: ㅎ은 소리가 안 남
      else { a = swapJong(ch, j1); b = withCho(next, JONG_TO_CHO[j2]); }
    } else return '';
    return a + b;
  }
  const rnd = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const swapJong = (ch, j) => String.fromCharCode(ch.charCodeAt(0) - H.jongIndex(ch) + j);

  /* 문항 하나 = { sentence, answer?, wrong? }
     - answer가 없으면 쌍받침·겹받침이 든 낱말 하나를 골라 빈칸으로
     - wrong이 없으면 헷갈리는 받침으로 틀린 보기를 자동으로 만든다 */
  function makeBlank(it) {
    const sentence = it.sentence;
    let answer = it.answer;
    let wrong = (it.wrong || []).filter(w => w && w !== answer);
    if (!answer) {
      const words = sentence.split(' ').map(w => w.replace(/[.,!?~]+$/, ''));
      const cands = words.filter(w => [...w].some(ch => JONG_MIX[H.jongIndex(ch)]));
      if (!cands.length) return null;
      answer = cands[rnd(cands.length)];
    }
    const idx = sentence.indexOf(answer);
    if (idx < 0) return null;
    let ch;
    if (!wrong.length) {
      const spots = [...answer].map((c, i) => [c, i]).filter(([c]) => JONG_MIX[H.jongIndex(c)]);
      if (!spots.length) return null;
      const [c, ci] = spots[rnd(spots.length)];
      ch = c;
      wrong = JONG_MIX[H.jongIndex(c)].map(j => answer.slice(0, ci) + swapJong(c, j) + answer.slice(ci + 1));
    } else {
      // 직접 쓴 보기: 정답과 처음 달라지는 글자를 설명에 쓴다
      ch = [...answer].find((c, i) => wrong.some(w => w[i] !== c)) || answer[0];
    }
    wrong = [...new Set(wrong)].filter(w => w !== answer).slice(0, 3);
    const ci2 = answer.indexOf(ch);
    const next = ci2 >= 0 ? (answer[ci2 + 1] || sentence[idx + answer.length]) : '';
    return { sentence, before: sentence.slice(0, idx), after: sentence.slice(idx + answer.length), word: answer, ch, sound: ci2 >= 0 ? soundHint(ch, next) : '', opts: mix([answer, ...wrong]) };
  }

  // "잔디를 [밟지/밥지/발지] 마세요." 같은 한 줄, 또는 { sentence, answer, wrong } 를 문항으로
  function parseEntry(e) {
    let sentence, answer = null, wrong = [];
    if (typeof e === 'string') {
      const m = e.match(/\[([^\]]+)\]/);
      if (m) {
        const parts = m[1].split('/').map(x => x.trim()).filter(Boolean);
        if (!parts.length) return { error: '[ ] 안이 비어 있어요' };
        answer = parts[0]; wrong = parts.slice(1);
        sentence = e.replace(m[0], answer);
      } else sentence = e;
    } else if (e && typeof e === 'object') {
      sentence = e.sentence || e.text;
      if (typeof sentence === 'string' && sentence.includes('[') && !e.answer) return parseEntry(sentence);
      answer = e.answer ? String(e.answer).trim() : null;
      wrong = Array.isArray(e.wrong) ? e.wrong.map(w => String(w).trim()) : [];
    }
    if (typeof sentence !== 'string' || !H.normalize(sentence)) return { error: '문장이 없어요' };
    const it = { sentence: H.normalize(sentence), answer, wrong: wrong.filter(Boolean) };
    if (answer && !it.sentence.includes(answer)) return { error: `'${answer}'가 문장 안에 없어요` };
    if (!makeBlank(it)) return { error: answer ? `'${answer}'에 쌍받침·겹받침이 없어요. [정답/틀린 보기]로 보기를 직접 써 주세요` : '쌍받침·겹받침이 든 낱말이 없어요' };
    return it;
  }

  // data 폴더의 문항 파일: 고치면 모든 기기에 반영된다 (형식은 data/README.md)
  const BATCHIM_FILES = [
    { path: 'data/batchim.json', label: '기본 문항' },
    { path: 'data/my-batchim.json', label: '내 문항 (json)', mine: true },
    { path: 'data/my-batchim.txt', label: '내 문항 (txt)', mine: true },
  ];
  function loadBatchimFiles() {
    return Promise.all(BATCHIM_FILES.map(async f => {
      const out = Object.assign({}, f, { items: [], errors: [], missing: false });
      let entries;
      try {
        const res = await fetch(f.path, { cache: 'no-cache' });
        if (!res.ok) { out.missing = true; return out; }
        const raw = (await res.text()).replace(/^﻿/, '');
        if (f.path.endsWith('.json')) {
          try { entries = JSON.parse(raw); } catch (err) { out.errors.push('JSON 형식이 틀렸어요 (쉼표, 따옴표, 대괄호를 확인해 주세요)'); return out; }
          if (!Array.isArray(entries)) { out.errors.push('전체를 [ ]로 감싼 배열이어야 해요'); return out; }
        } else {
          entries = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
        }
      } catch (err) { out.missing = true; return out; }
      entries.forEach((e, k) => {
        const it = parseEntry(e);
        if (it.error) out.errors.push(`${k + 1}번째 문항: ${it.error}`);
        else out.items.push(it);
      });
      return out;
    }));
  }

  async function batchimGame() {
    const ROUNDS = 5;
    const app = document.getElementById('app');
    app.innerHTML = `<section class="busy">${art.dog(null, '몽이')}<p>문제를 준비하고 있어요…</p></section>`;
    const files = await loadBatchimFiles();
    const onlyMine = App.store.get('bOnlyMine', false);
    let entries = files.filter(f => !onlyMine || f.mine).flatMap(f => f.items);
    if (!onlyMine) entries = entries.concat(load().map(s => ({ sentence: H.normalize(s.text) })));
    // 같은 문장은 한 번만 (파일에서 빈칸을 정한 문항이 먼저)
    const seen = new Set();
    entries = entries.filter(e => (seen.has(e.sentence) ? false : seen.add(e.sentence)));
    const items = mix(entries).map(makeBlank).filter(Boolean).slice(0, ROUNDS);
    if (!items.length) {
      app.innerHTML = `
        ${App.ui.topbar({ back: home, title: '받침 쏙쏙' })}
        <section class="busy">${art.dog(null, '몽이')}<p>낼 문제가 없어요.<br>data 폴더의 문항 파일이나 부모님 방을 확인해 주세요.</p></section>`;
      return;
    }
    let i = 0, stars = 0;

    function round() {
      const it = items[i];
      let missed = false;
      const dots = items.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
      app.innerHTML = `
        ${App.ui.topbar({ back: home, title: '받침 쏙쏙', extra: `<div class="dots" aria-label="${items.length}문제 중 ${i + 1}번째">${dots}</div>`, speaker: () => App.sound.speak(it.sentence) })}
        <section class="bt">
          <div class="tip">${art.dog(null, '몽이')}<div class="bubble" id="say">문장을 듣고, 빈칸에 들어갈 낱말을 골라 봐! <b>받침</b>을 잘 봐.</div></div>
          <div class="sent-card">${esc(it.before)}<span class="blank-word" id="blank" style="min-width:${it.word.length * 1.1}em">&#160;</span>${esc(it.after)}</div>
          <div class="choices" id="opts">${it.opts.map(o => `<button class="btn" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
          <div class="build" id="build"></div>
          <button class="btn apricot" id="next" hidden style="min-width:200px;min-height:60px;font-size:24px">${i + 1 < items.length ? '다음 문제' : '다 했어요'}</button>
        </section>`;
      App.sound.speak(it.sentence);

      const say = app.querySelector('#say');
      app.querySelectorAll('#opts .btn').forEach(btn => btn.addEventListener('click', () => {
        if (btn.dataset.o !== it.word) {
          missed = true;
          btn.disabled = true;
          btn.classList.add('out');
          App.ui.shake(btn);
          App.sound.no();
          const k = H.kind(it.ch);
          // 보기가 모두 쌍받침·겹받침이라, 소리로 어떤 받침인지 떠올리게 돕는다
          const sound = it.sound ? `소리 내어 읽으면 <b>[${esc(it.sound)}]</b>처럼 들려요. 그 소리가 나는 받침을 찾아봐!` : '';
          say.innerHTML = sound || (k === 'ssang' ? '같은 자음 두 개짜리 받침이야. <b>ㄲ</b>일까, <b>ㅆ</b>일까? 낱말 뜻을 떠올려 봐!'
            : k === 'gyeop' ? '받침 두 개가 함께 있어. 어떤 두 받침일까? 뒤에 <b>이</b>나 <b>아</b>를 붙여 소리 내 봐! (몫이, 읽어)'
            : '소리 나는 대로가 아니라, <b>받침</b>을 살려서 써야 할 때가 많아!');
          App.sound.speak(it.sound ? '소리를 잘 들어 봐. ' + it.sound : k === 'gyeop' ? '어떤 두 받침일까? 잘 생각해 봐!' : '받침을 잘 봐!');
          return;
        }
        if (!missed) stars++;
        app.querySelectorAll('#opts .btn').forEach(b => { b.disabled = true; if (b !== btn) b.classList.add('out'); });
        btn.classList.add('mint', 'chosen');
        const blank = app.querySelector('#blank');
        blank.textContent = it.word;
        blank.style.minWidth = '';
        blank.classList.add('filled', 'pop');
        const jamo = H.jongJamo(it.ch);
        say.innerHTML = `${missed ? '잘했어!' : '딩동댕!'} '<b>${esc(it.ch)}</b>'에는 ${jamo ? `받침 <b>${jamo}</b>이 들어가요.` : '받침이 없어요.'}`;
        if (jamo) app.querySelector('#build').innerHTML = `<span class="tile">${esc(H.withoutJong(it.ch))}</span><span style="font-size:24px">+ ${jamo} =</span><span class="tile" style="background:var(--butter)">${esc(it.ch)}</span>`;
        App.sound.ok();
        App.ui.toast(missed ? '잘했어!' : '딩동댕!');
        App.sound.speak(it.sentence);
        const next = app.querySelector('#next');
        next.hidden = false;
        next.addEventListener('click', () => { i++; if (i < items.length) round(); else finish(); });
      }));
    }

    function finish() {
      App.ui.finish({
        chars: art.dog(140, '몽이'), key: 'stars.batchim', hits: stars, rounds: items.length, per: 1,
        again: batchimGame, other: home, otherLabel: '처음으로',
      });
    }

    round();
  }

  /* ---------------- 부모님 방 ---------------- */
  function gate() {
    const a = 11 + Math.floor(Math.random() * 9);
    const b = 3 + Math.floor(Math.random() * 7);
    const app = document.getElementById('app');
    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: '부모님 방' })}
      <section class="gate">
        ${art.icon('lock', 48)}
        <p style="font-size:20px">부모님만 들어올 수 있어요</p>
        <label for="ans" style="font-family:var(--title);font-size:32px">${a} × ${b} = ?</label>
        <input id="ans" inputmode="numeric" autocomplete="off">
        <button class="btn ink" id="ok">들어가기</button>
      </section>`;
    const input = app.querySelector('#ans');
    const tryOpen = () => {
      if (+input.value === a * b) parentRoom();
      else { App.ui.shake(input); input.value = ''; }
    };
    app.querySelector('#ok').addEventListener('click', tryOpen);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') tryOpen(); });
    input.focus();
  }

  function tagHtml(text) {
    const t = H.tags(text);
    return `<span class="tags">${t.ssang ? `<span class="t-ssang">쌍받침 ${t.ssang}</span>` : ''}${t.gyeop ? `<span class="t-gyeop">겹받침 ${t.gyeop}</span>` : ''}${t.space ? `<span class="t-space">띄어쓰기 ${t.space}</span>` : ''}</span>`;
  }

  function parentRoom() {
    const app = document.getElementById('app');
    const list = load();
    const key = App.store.get('apiKey', '');
    const model = App.store.get('model', 'claude-opus-5-5');
    const status = s => s.tries === 0 ? '아직 안 함' : `${s.tries}번 연습 · ${s.wrong}번 틀림 · 최근 ${s.lastOk ? '맞음' : '틀림'}`;

    app.innerHTML = `
      ${App.ui.topbar({ back: home, title: '부모님 방' })}
      <section class="parent">
        <div class="panel">
          <h3>받아쓰기 문장 추가</h3>
          <div class="field">
            <label for="newS">새 문장 (학교 급수표 문장을 그대로 입력하세요)</label>
            <input id="newS" autocomplete="off" placeholder="예) 하늘이 맑고 넓어요.">
          </div>
          <div id="preview" class="hint">입력하면 쌍받침·겹받침·띄어쓰기를 자동으로 찾아요.</div>
          <button class="btn ink" id="add">문장 추가</button>
        </div>

        <div class="panel">
          <h3>연습 목록 (${list.length}개)</h3>
          <div class="s-list">
            ${list.map(s => `
              <div class="s-item">
                <div class="txt">${esc(s.text)}${tagHtml(s.text)}<span class="meta">${status(s)}</span></div>
                <button class="btn icon small" data-del="${esc(s.id)}" aria-label="${esc(s.text)} 삭제">${art.icon('trash', 22)}</button>
              </div>`).join('')}
          </div>
          <div class="row-btns" style="justify-content:flex-start">
            <button class="btn small" id="defaults">기본 문장 다시 넣기</button>
            <button class="btn small" id="resetStats">기록 지우기</button>
          </div>
        </div>

        <div class="panel">
          <h3>별과 친구 도감</h3>
          ${(() => { const s = App.friends.summary(); return `<p style="font-size:17px">지금까지 모은 별 <b>${s.earned}</b>개 · 뽑기에 쓴 별 <b>${s.spent}</b>개 · 남은 별 <b>${s.wallet}</b>개<br>모은 친구 <b>${s.owned}</b> / ${s.total}마리 (레벨 1: ${s.lv1}/20 · 레벨 2: ${s.lv2}/80) · 지금 레벨 ${s.level}</p>`; })()}
          <p class="hint">별 주는 기준: 한 번에 맞힌 문제마다 쉬운 고르기 놀이 1개, 여러 단계가 있는 놀이(쿠키·탑·열 칸·연필·블록·단어 쓰기·고치기) 2개, 받아쓰기 문장 3개. 뽑기 확률: 전설 2%(겹치지 않음) · 레어 16%(겹침 적게) · 일반 82%.</p>
          <p class="hint">별 지우기: 모든 놀이의 별 기록과 남은 별이 0이 돼요. 모은 친구는 그대로예요.</p>
          <div class="row-btns" style="justify-content:flex-start">
            <button class="btn small" id="resetStars">별 모두 지우기</button>
            <button class="btn small" id="resetFriends">친구 도감 비우기</button>
          </div>
        </div>

        <div class="panel">
          <h3>기록 저장</h3>
          <p class="hint">별, 동물 친구, 받아쓰기 기록을 지키는 방법이에요.</p>
          <p style="font-size:17px" id="slotInfo">${App.store.sync.slot() ? `이 기기의 기록 이름: <b>${esc(App.store.sync.slot())}</b> — 자동으로 저장돼요.` : '기록 이름을 정하지 않았어요. 위 버튼으로 이름을 고르면 아이마다 따로 저장돼요.'}</p>
          <div class="row-btns" style="justify-content:flex-start">
            <button class="btn small ink" id="slotPick">기록 이름 정하기·바꾸기</button>
            <button class="btn small" id="backupOut">기록 파일로 내려받기</button>
            <label class="btn small" for="backupIn" style="cursor:pointer">기록 파일 불러오기</label>
            <input type="file" id="backupIn" accept=".json,application/json" hidden>
          </div>
          <div id="slotList" class="b-files hint"></div>
          <p class="hint">집 PC 서버로 열면 기록이 PC에, 인터넷 주소로 열면 이 기기의 브라우저에 아이마다 따로 저장돼요. 기록 파일은 어디서나 쓸 수 있어요.</p>
        </div>

        <div class="panel">
          <h3>받침 쏙쏙 문항</h3>
          <p class="hint">서버를 켠 PC의 <b>data</b> 폴더에서 <b>my-batchim.txt</b>나 <b>my-batchim.json</b>을 고치면 모든 기기에 반영돼요. 쓰는 법은 data/README.md에 있어요. 받아쓰기 문장도 함께 나와요.</p>
          <div id="bFiles" class="b-files hint">불러오는 중…</div>
          <label style="display:flex;gap:10px;align-items:center;font-size:18px;min-height:44px">
            <input type="checkbox" id="onlyMine" ${App.store.get('bOnlyMine', false) ? 'checked' : ''} style="width:24px;height:24px"> 내 파일 문항만 내기
          </label>
        </div>

        <div class="panel">
          <h3>손글씨 자동 채점</h3>
          <p class="hint">Claude API 키를 넣으면 원고지 글씨를 자동으로 읽어요. 키는 이 기기에만 저장되고 Anthropic에만 보내져요. 키가 없으면 정답을 보고 스스로 확인하는 방식으로 연습해요.</p>
          <div class="field">
            <label for="key">API 키 ${key ? '(저장되어 있음)' : '(없음)'}</label>
            <input id="key" type="password" autocomplete="off" placeholder="${key ? '새 키로 바꾸려면 입력' : 'sk-ant-...'}">
          </div>
          <div class="field">
            <label for="model">인식 모델</label>
            <select id="model">
              <option value="claude-opus-5-5" ${model === 'claude-opus-5-5' ? 'selected' : ''}>Claude Opus 5.5 (더 정확)</option>
              <option value="claude-haiku-5-5" ${model === 'claude-haiku-5-5' ? 'selected' : ''}>Claude Haiku 5.5 (훨씬 저렴)</option>
            </select>
          </div>
          <div class="row-btns" style="justify-content:flex-start">
            <button class="btn ink small" id="saveKey">저장</button>
            ${key ? '<button class="btn small" id="delKey">키 지우기</button>' : ''}
          </div>
        </div>

        <div class="panel">
          <h3>소리</h3>
          <label style="display:flex;gap:10px;align-items:center;font-size:18px;min-height:44px">
            <input type="checkbox" id="mute" ${App.store.get('mute', false) ? 'checked' : ''} style="width:24px;height:24px"> 소리 끄기 (말소리·효과음·음악 모두)
          </label>
          <label style="display:flex;gap:10px;align-items:center;font-size:18px;min-height:44px">
            <input type="checkbox" id="bgmOn" ${App.store.get('bgm', true) ? 'checked' : ''} style="width:24px;height:24px"> 배경 음악 (잔잔하고 경쾌한 음악)
          </label>
          <label style="display:flex;gap:10px;align-items:center;font-size:18px;min-height:44px">
            음악 크기 <input type="range" id="bgmVol" min="0" max="1" step="0.05" value="${App.sound.bgm.volume()}" style="flex:1;max-width:260px">
          </label>
          <p class="hint">말소리가 나올 때는 음악이 저절로 작아져요. 첫 화면 오른쪽 위 음표 버튼으로도 켜고 끌 수 있어요.</p>
        </div>
      </section>`;

    const newS = app.querySelector('#newS');
    newS.addEventListener('input', () => {
      app.querySelector('#preview').innerHTML = newS.value.trim() ? tagHtml(newS.value) || '받침 연습 글자가 없어요.' : '입력하면 쌍받침·겹받침·띄어쓰기를 자동으로 찾아요.';
    });
    app.querySelector('#add').addEventListener('click', () => {
      const text = H.normalize(newS.value);
      if (!text) return;
      const l = load();
      if (l.some(s => H.normalize(s.text) === text)) { App.ui.toast('이미 있어요'); return; }
      l.unshift({ id: 'u' + Date.now(), text, tries: 0, wrong: 0, lastOk: null, lastAt: 0 });
      save(l);
      parentRoom();
      App.ui.toast('추가했어요');
    });
    app.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const l = load();
      const s = l.find(x => x.id === b.dataset.del);
      if (!s || !window.confirm(`"${s.text}" 문장을 지울까요?`)) return;
      save(l.filter(x => x.id !== s.id));
      parentRoom();
    }));
    app.querySelector('#defaults').addEventListener('click', () => {
      const l = load();
      DEFAULT_SENTENCES.forEach((text, i) => { if (!l.some(s => s.text === text)) l.push({ id: 'd' + i + '-' + Date.now(), text, tries: 0, wrong: 0, lastOk: null, lastAt: 0 }); });
      save(l);
      parentRoom();
    });
    app.querySelector('#resetStats').addEventListener('click', () => {
      if (!window.confirm('모든 문장의 연습 기록을 지울까요?')) return;
      save(load().map(s => Object.assign(s, { tries: 0, wrong: 0, lastOk: null, lastAt: 0 })));
      parentRoom();
    });
    app.querySelector('#saveKey').addEventListener('click', () => {
      const v = app.querySelector('#key').value.trim();
      if (v) App.store.set('apiKey', v);
      App.store.set('model', app.querySelector('#model').value);
      parentRoom();
      App.ui.toast('저장했어요');
    });
    const del = app.querySelector('#delKey');
    if (del) del.addEventListener('click', () => { App.store.remove('apiKey'); parentRoom(); });
    app.querySelector('#mute').addEventListener('change', e => {
      App.store.set('mute', e.target.checked);
      if (e.target.checked) App.sound.bgm.stop(); else App.sound.bgm.start();
    });
    app.querySelector('#bgmOn').addEventListener('change', e => App.sound.bgm.setEnabled(e.target.checked));
    app.querySelector('#bgmVol').addEventListener('input', e => App.sound.bgm.setVolume(Number(e.target.value)));
    app.querySelector('#onlyMine').addEventListener('change', e => App.store.set('bOnlyMine', e.target.checked));
    app.querySelector('#resetStars').addEventListener('click', () => {
      if (!window.confirm('이 기기의 별을 모두 지울까요? 모든 놀이의 별 기록과 남은 별이 0이 돼요. 되돌릴 수 없어요.')) return;
      App.friends.resetStars();
      parentRoom();
      App.ui.toast('별을 지웠어요');
    });
    app.querySelector('#resetFriends').addEventListener('click', () => {
      if (!window.confirm('친구 도감을 비울까요? 모은 동물 친구가 모두 사라져요. 되돌릴 수 없어요.')) return;
      App.friends.resetFriends();
      parentRoom();
      App.ui.toast('도감을 비웠어요');
    });
    app.querySelector('#slotPick').addEventListener('click', () => App.chooseSave(true));
    // 집 PC에 저장된 기록 목록과 지우기
    App.store.sync.listSlots().then(slots => {
      const box = app.querySelector('#slotList');
      if (!box || slots === null) return;
      const cur = App.store.sync.slot();
      box.innerHTML = slots.length
        ? `<p style="margin:0">집 PC에 저장된 기록</p>${slots.map(s => `
          <div class="b-file"><span><b>${esc(s)}</b>${s === cur ? ' <span class="meta">(이 기기)</span>' : ''}</span>
            <button class="btn small" data-delslot="${esc(s)}">${art.icon('trash', 18)}지우기</button></div>`).join('')}`
        : '<p style="margin:0">집 PC에 저장된 기록이 없어요.</p>';
      box.querySelectorAll('[data-delslot]').forEach(b => b.addEventListener('click', async () => {
        const name = b.dataset.delslot;
        if (!window.confirm(`집 PC에 저장된 '${name}' 기록을 지울까요? 되돌릴 수 없어요.\n(이 기기 화면에 있는 별과 친구는 그대로 남아요)`)) return;
        try { await App.store.sync.deleteSlot(name); parentRoom(); App.ui.toast(`'${name}' 기록을 지웠어요`); }
        catch (err) { window.alert(err.message); }
      }));
    });
    app.querySelector('#backupOut').addEventListener('click', () => {
      const snap = App.store.snapshot();
      const blob = new Blob([JSON.stringify(snap)], { type: 'application/json' });
      const a = document.createElement('a');
      const d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = `놀이학교-기록-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    app.querySelector('#backupIn').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const snap = JSON.parse(await file.text());
        if (!window.confirm('이 파일의 기록으로 바꿀까요? 이 기기의 지금 별·친구·기록 대신 파일의 기록이 들어가요.')) return;
        App.store.apply(snap, true);
        App.store.sync.push();
        parentRoom();
        App.ui.toast('기록을 불러왔어요');
      } catch (err) { window.alert('불러오지 못했어요: ' + (err && err.message ? err.message : '파일을 확인해 주세요')); }
    });
    loadBatchimFiles().then(files => {
      const box = app.querySelector('#bFiles');
      if (!box) return;
      box.innerHTML = files.map(f => `
        <div class="b-file">
          <span><b>${esc(f.label)}</b> <span class="meta">${esc(f.path)}</span></span>
          <span>${f.missing ? '파일 없음' : `${f.items.length}문항`}${f.errors.length ? ` · <span style="color:var(--bad)">${f.errors.length}개 건너뜀</span>` : ''}</span>
          ${f.errors.length ? `<ul>${f.errors.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
        </div>`).join('');
    });
  }

  return { home, drawStrokes, gate };
})();
