// 화면 전환과 공통 UI
App.ui = (function () {
  let resizeHandler = null;
  let toastTimer = null;

  window.addEventListener('resize', () => { if (resizeHandler) resizeHandler(); });

  function topbar(opts) {
    // 버튼 핸들러는 렌더 직후 연결한다
    setTimeout(() => {
      const back = document.getElementById('tb-back');
      if (back && opts.back) back.onclick = () => { App.sound.tap(); App.sound.stop(); opts.back(); };
      const sp = document.getElementById('tb-speak');
      if (sp && opts.speaker) sp.onclick = opts.speaker;
      const who = document.getElementById('tb-who');
      if (who) who.onclick = () => { App.sound.tap(); App.chooseSave(true); };
    }, 0);
    return `
      <header class="topbar">
        ${opts.back ? `<button class="btn icon" id="tb-back" aria-label="뒤로">${App.art.icon('house', 28)}</button>` : ''}
        <h1 class="title">${opts.title || ''}</h1>
        ${whoChip()}
        ${opts.extra || ''}
        ${opts.speaker ? `<button class="btn icon apricot" id="tb-speak" aria-label="다시 듣기">${App.art.icon('speaker', 28)}</button>` : ''}
      </header>`;
  }

  // 누구의 기록으로 노는 중인지 (집 PC에 기록 이름을 정했을 때만). 누르면 다른 기록을 고를 수 있다
  function whoChip() {
    const name = App.store.sync.slot();
    if (!name) return '';
    return `<button class="who-chip" id="tb-who" aria-label="${App.hangul.esc(name)}의 기록. 눌러서 다른 기록 불러오기">${App.art.icon('person', 20)}<span>${App.hangul.esc(name)}</span></button>`;
  }

  function toast(text) {
    const t = document.getElementById('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1100);
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  /* 한 판 끝 화면 + 별 주기
     hits: 한 번에 맞힌 문제 수, per: 문제마다 주는 별 (쉬운 놀이 1, 손이 많이 가는 놀이 2, 받아쓰기 3) */
  function finish(o) {
    const art = App.art;
    const per = o.per || 1;
    const gained = o.hits * per;
    const total = App.store.get(o.key, 0) + gained;
    App.store.set(o.key, total);
    const app = document.getElementById('app');
    const row = Array.from({ length: o.rounds }, (_, k) => `<span style="opacity:${k < o.hits ? 1 : .25}">${art.star(46)}</span>`).join('');
    app.innerHTML = `
      <section class="finish">
        <img class="confetti" src="images/reward/confetti.png" alt="" aria-hidden="true">
        ${o.chars}
        <h2>참 잘했어요!</h2>
        <div class="star-row" aria-label="한 번에 맞힌 문제 ${o.hits}개">${row}</div>
        <p class="gain">별 <b>${gained}</b>개를 받았어요!${per > 1 ? ` <span class="per">한 번에 맞히면 문제마다 별 ${per}개</span>` : ''}</p>
        <p style="font-size:17px">지금까지 이 놀이에서 모은 별 ${total}개</p>
        <div class="row-btns">
          <button class="btn apricot" id="again" style="min-width:180px;min-height:64px;font-size:26px">한 번 더</button>
          <button class="btn mint" id="other" style="min-width:180px;min-height:64px;font-size:26px">${o.otherLabel || '다른 놀이'}</button>
        </div>
      </section>
      ${art.ground()}`;
    App.sound.cheer();
    App.sound.speak(gained ? `참 잘했어요! 별 ${gained}개를 받았어요.` : '참 잘했어요! 다음엔 한 번에 맞혀서 별을 받아 보자!');
    app.querySelector('#again').addEventListener('click', o.again);
    app.querySelector('#other').addEventListener('click', o.other);
  }

  // 메뉴 카드에 쓰는 "문제마다 별 N개" 표시
  const perLabel = per => (per > 1 ? ` · 문제마다 별 ${per}개` : '');

  /* ---------------- 지도 위 섬 메뉴 ----------------
     items: [{ title, sub, pic: 'char/fox-stand', who: '여우', stars, badge, onClick }]
     섬을 지그재그(뱀 모양)로 놓고, 노란 점선 길로 차례대로 잇는다 */
  function islandMap(items) {
    const esc = App.hangul.esc;
    return `
      <div class="imap" id="imap">
        <svg class="imap-path" id="imapPath" aria-hidden="true"></svg>
        ${items.map((it, i) => `
          <button class="isle" data-i="${i}" aria-label="${i + 1}번 섬, ${esc(it.title)}">
            <span class="isle-top">
              ${it.badge ? `<span class="isle-badge">${esc(it.badge)}</span>` : ''}
              <span class="isle-num">${i + 1}</span>
              <span class="isle-char">${App.art.pic(it.pic, null, it.who || '')}</span>
              <img class="isle-base" src="images/ui/island.png" alt="" aria-hidden="true" draggable="false">
            </span>
            <span class="isle-name">${esc(it.title)}</span>
            ${it.sub ? `<span class="isle-sub">${esc(it.sub)}</span>` : ''}
            ${it.stars != null ? `<span class="isle-stars">${App.art.star(18)} ${it.stars}</span>` : ''}
          </button>`).join('')}
      </div>`;
  }

  function bindIslandMap(root, items) {
    const map = root.querySelector('#imap');
    if (!map) return;
    const isles = [...map.querySelectorAll('.isle')];
    isles.forEach((b, i) => b.addEventListener('click', () => { App.sound.tap(); items[i].onClick(); }));

    function layout() {
      const cols = map.clientWidth < 560 ? 2 : 3;
      isles.forEach((b, i) => {
        const row = Math.floor(i / cols);
        const k = i % cols;
        const col = row % 2 ? cols - k : k + 1;   // 짝수 줄은 오른쪽에서 왼쪽으로
        b.style.gridRow = row + 1;
        b.style.gridColumn = col;
        b.classList.toggle('mid', cols === 3 && col === 2);
      });
      map.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      requestAnimationFrame(drawPath);
    }

    function drawPath() {
      const svg = map.querySelector('#imapPath');
      const box = map.getBoundingClientRect();
      if (!box.width) return;
      const pts = isles.map(b => {
        const r = b.querySelector('.isle-base').getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height * 0.45 - box.top];
      });
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      let d = '', coins = '';
      pts.forEach(([x, y], i) => {
        if (!i) { d = `M${x} ${y}`; return; }
        const [px, py] = pts[i - 1];
        const mx = (px + x) / 2, my = (py + y) / 2 + (Math.abs(py - y) < 20 ? 34 : 0);
        d += ` Q${mx} ${my} ${x} ${y}`;
        const cx = (px + 2 * mx + x) / 4, cy = (py + 2 * my + y) / 4;
        coins += `<image href="images/reward/star-big.png" x="${cx - 13}" y="${cy - 13}" width="26" height="26"/>`;
      });
      svg.innerHTML = `<path d="${d}" fill="none" stroke="#FFFBF5" stroke-width="14" stroke-linecap="round" opacity=".85"/>
        <path d="${d}" fill="none" stroke="#F2C14E" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/>${coins}`;
    }

    layout();
    onResizeFn = layout;
    // 섬 그림이 늦게 불러와지면 길을 다시 그린다
    map.querySelectorAll('img').forEach(im => { if (!im.complete) im.addEventListener('load', drawPath, { once: true }); });
  }

  // 받아쓰기처럼 고를 것이 있는 섬: 작은 창으로 띄운다
  function sheet(html, bind) {
    const layer = document.createElement('div');
    layer.className = 'reveal isle-sheet';
    layer.innerHTML = `<div class="reveal-card" role="dialog">${html}<button class="btn" id="sheetClose" style="min-width:140px">닫기</button></div>`;
    document.body.appendChild(layer);
    const close = () => layer.remove();
    layer.querySelector('#sheetClose').addEventListener('click', close);
    layer.addEventListener('click', e => { if (e.target === layer) close(); });
    bind(layer, close);
    return close;
  }
  let onResizeFn = null;

  return {
    topbar, toast, shake, finish, perLabel, whoChip, islandMap, sheet,
    bindIslandMap(root, items) { bindIslandMap(root, items); resizeHandler = onResizeFn; },
    onResize(fn) { resizeHandler = fn; },
    clearResize() { resizeHandler = null; },
  };
})();

App.go = function (screen) {
  App.ui.clearResize();
  window.scrollTo(0, 0);
  if (screen === 'math') return App.math.menu();
  if (screen === 'korean') return App.korean.home();
  return App.home();
};

App.home = function () {
  const art = App.art;
  const app = document.getElementById('app');
  app.innerHTML = `
    <header class="topbar"><span style="flex:1"></span>${App.store.sync.slot() ? '' : `<button class="who-chip" id="pickName">${art.icon('person', 20)}<span>이름 고르기</span></button>`}${App.ui.whoChip()}<button class="btn icon small" id="toMusic" aria-label="배경 음악 ${App.sound.bgm.enabled() ? '끄기' : '켜기'}" aria-pressed="${App.sound.bgm.enabled()}">${art.icon(App.sound.bgm.enabled() ? 'music' : 'music-off', 24)}</button><button class="btn icon small" id="toParent" aria-label="부모님 방">${art.icon('lock', 22)}</button></header>
    <section class="home">
      <h1>오늘은 뭐 하고 놀까?</h1>
      <div class="subjects">
        <button class="subject" style="background:var(--butter)" id="toMath">
          <span class="tiles"><span class="tile">1</span><span>+</span><span class="tile">2</span></span>
          <span class="chars">${art.face('fox')}${art.face('bird')}</span>
          <span class="name">수학</span>
        </button>
        <button class="subject" style="background:var(--sky)" id="toKorean">
          <span class="tiles"><span class="tile">가</span><span class="tile">나</span><span class="tile">다</span></span>
          <span class="chars">${art.face('rabbit')}${art.face('hedgehog')}</span>
          <span class="name">국어</span>
        </button>
      </div>
      <button class="btn home-friends" id="toFriends">동물 친구 뽑기 <span class="wallet-mini">${art.star(24)}${App.friends.wallet()}</span></button>
    </section>
    ${art.ground()}`;
  app.querySelector('#toMath').addEventListener('click', () => { App.sound.tap(); App.go('math'); });
  app.querySelector('#toKorean').addEventListener('click', () => { App.sound.tap(); App.go('korean'); });
  app.querySelector('#toFriends').addEventListener('click', () => { App.sound.tap(); App.friends.screen(); });
  app.querySelector('#toParent').addEventListener('click', () => { App.sound.tap(); App.korean.gate(); });
  const pickName = app.querySelector('#pickName') || app.querySelector('#tb-who');
  if (pickName) pickName.addEventListener('click', () => { App.sound.tap(); App.chooseSave(true); });
  app.querySelector('#toMusic').addEventListener('click', () => {
    const on = !App.sound.bgm.enabled();
    if (on && App.store.get('mute', false)) { App.ui.toast('부모님 방에서 소리 끄기를 풀어 주세요'); return; }
    App.sound.bgm.setEnabled(on);
    App.ui.toast(on ? '배경 음악 켰어요' : '배경 음악 껐어요');
    App.home();
  });
};

/* 기록 이름 고르기: 집 PC 서버에 기록을 저장해 두면 브라우저를 닫거나 기록이 지워져도 다시 불러온다 */
App.chooseSave = async function (fromParent) {
  const S = App.store.sync;
  const slots = await S.listSlots();
  if (slots === null) return App.chooseLocal(fromParent);
  const esc = App.hangul.esc;
  const cur = S.slot();
  const layer = document.createElement('div');
  layer.className = 'reveal save-pick';
  layer.innerHTML = `
    <div class="reveal-card" role="dialog" aria-label="기록 이름 고르기">
      <h2>누구의 기록일까요?</h2>
      <p class="hint">별과 동물 친구를 집 PC에 저장해 두면, 브라우저를 닫아도 그대로 남아요.<br>아이마다 다른 이름을 써 주세요.</p>
      ${slots.length ? `<div class="choices">${slots.map(s => `<button class="btn ${s === cur ? 'mint' : ''}" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <p class="hint" style="font-size:15px">이름을 누르면 그 이름으로 저장된 기록을 불러와요.</p>` : ''}
      <div class="field" style="width:100%"><label for="slotNew">새 이름 (예: 첫째, 둘째)</label><input id="slotNew" maxlength="20" autocomplete="off"></div>
      <p class="hint" style="font-size:15px">새 이름으로 만들면 이 기기의 지금 기록을 그 이름으로 저장해요.</p>
      <div class="row-btns">
        <button class="btn apricot" id="slotMake">새 이름으로 저장</button>
        <button class="btn" id="slotLater">${fromParent ? '닫기' : '나중에'}</button>
      </div>
      <p class="hint" id="slotMsg" style="color:var(--bad)"></p>
    </div>`;
  document.body.appendChild(layer);
  const done = msg => { layer.remove(); App.go('home'); if (msg) App.ui.toast(msg); };
  const use = async name => {
    try {
      const r = await S.useSlot(name);
      done(r === 'loaded' ? `'${name}' 기록을 불러왔어요` : `'${name}' 이름으로 저장했어요`);
    } catch (e) { layer.querySelector('#slotMsg').textContent = e.message; }
  };
  layer.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
    const name = b.dataset.s;
    if (name !== cur && !window.confirm(`'${name}' 기록을 불러올까요? 이 기기의 지금 기록 대신 그 기록으로 바뀌어요.`)) return;
    use(name);
  }));
  layer.querySelector('#slotMake').addEventListener('click', () => {
    const name = layer.querySelector('#slotNew').value.trim();
    if (slots.includes(name)) { layer.querySelector('#slotMsg').textContent = '이미 있는 이름이에요. 위에서 눌러 주세요.'; return; }
    use(name);
  });
  layer.querySelector('#slotLater').addEventListener('click', () => {
    try { sessionStorage.setItem('ona.slotLater', '1'); } catch (e) { /* 무시 */ }
    layer.remove();
  });
};

// 화면 종류에 맞춰 배경 그림과 덮는 막의 진하기를 고른다
(function watchScreen() {
  const app = document.getElementById('app');
  const pick = () => {
    const has = sel => app.querySelector(sel);
    let bg = 'yard', veil = 'high';
    if (has('.finish')) { bg = 'night'; veil = 'none'; }
    else if (has('section.home')) { veil = 'none'; }
    else if (has('section.menu') || has('section.k-home')) { bg = 'map'; veil = 'mid'; }
    else if (has('section.gacha')) { veil = 'mid'; }
    document.body.dataset.bg = bg;
    document.body.dataset.veil = veil;
  };
  new MutationObserver(pick).observe(app, { childList: true });
  pick();
})();

/* 인터넷 주소(서버 없음)에서 기록 고르기: 이 브라우저 안에 아이마다 따로 저장 */
App.chooseLocal = async function (fromParent) {
  const S = App.store.sync;
  const esc = App.hangul.esc;
  const seeds = await S.startSaves();
  const cur = S.slot();
  const names = [...new Set([...Object.keys(seeds), ...Object.keys(S.localSaves()), ...(cur ? [cur] : [])])];
  const layer = document.createElement('div');
  layer.className = 'reveal save-pick';
  layer.innerHTML = `
    <div class="reveal-card" role="dialog" aria-label="기록 이름 고르기">
      <h2>누구의 기록일까요?</h2>
      <p class="hint">별과 동물 친구는 이 기기의 브라우저에 아이마다 따로 저장돼요.</p>
      ${names.length ? `<div class="choices">${names.map(s => `<button class="btn ${s === cur ? 'mint' : ''}" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      <div class="field" style="width:100%"><label for="slotNew">새 이름</label><input id="slotNew" maxlength="20" autocomplete="off"></div>
      <div class="row-btns">
        <button class="btn apricot" id="slotMake">새 이름으로 시작</button>
        <button class="btn" id="slotLater">${fromParent ? '닫기' : '나중에'}</button>
      </div>
      <p class="hint" id="slotMsg" style="color:var(--bad)"></p>
    </div>`;
  document.body.appendChild(layer);
  const use = name => {
    try {
      const hasPlay = !cur && App.store.keys('stars.').length > 0;
      if (hasPlay && (seeds[name] || S.localSaves()[name]) && !window.confirm(`'${name}' 기록을 불러올까요? 이 기기에서 이름 없이 모은 별과 친구 대신 '${name}' 기록으로 바뀌어요.`)) return;
      const r = S.useLocal(name, seeds[name]);
      layer.remove();
      App.go('home');
      App.ui.toast(r === 'created' ? `'${name}' 기록을 시작해요` : `'${name}' 기록으로 놀아요`);
    } catch (e) { layer.querySelector('#slotMsg').textContent = e.message; }
  };
  layer.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => use(b.dataset.s)));
  layer.querySelector('#slotMake').addEventListener('click', () => {
    const name = layer.querySelector('#slotNew').value.trim();
    if (names.includes(name)) { layer.querySelector('#slotMsg').textContent = '이미 있는 이름이에요. 위에서 눌러 주세요.'; return; }
    use(name);
  });
  layer.querySelector('#slotLater').addEventListener('click', () => {
    try { sessionStorage.setItem('ona.slotLater', '1'); } catch (e) { /* 무시 */ }
    layer.remove();
  });
};

App.art.inject();
(async function start() {
  const S = App.store.sync;
  // 서버 기록이 더 새것이면 먼저 불러오고 첫 화면을 그린다 (서버가 없으면 2.5초 안에 그냥 시작)
  await Promise.race([S.pull(), new Promise(r => setTimeout(r, 2500))]);
  App.go('home');
  let later = false;
  try { later = sessionStorage.getItem('ona.slotLater') === '1'; } catch (e) { /* 무시 */ }
  if (!S.slot() && !later) App.chooseSave(false);
})();

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
