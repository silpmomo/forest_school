// 기기 안에 저장 (localStorage). 사생활 모드 등에서 실패해도 앱은 계속 동작한다.
// 집 PC 서버(serve.js)로 열었을 때는 "기록 이름"별로 서버에도 저장해서,
// 브라우저 기록이 지워지거나 주소가 바뀌어도(localhost ↔ 192.168.x.x) 다시 불러올 수 있다.
window.App = window.App || {};

App.store = (function () {
  const PREFIX = 'ona.';
  const memory = {};
  // 기기마다 따로 두는 값: 서버 기록에 넣지 않는다 (API 키는 절대 보내지 않음)
  const DEVICE_ONLY = new Set(['apiKey', 'saveSlot', 'savedAt', 'model', 'mute', 'kInput', 'bgm', 'bgmVol', 'localSaves']);

  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw !== null) return JSON.parse(raw);
    } catch (e) { /* 저장소를 못 쓰는 환경 */ }
    return key in memory ? memory[key] : fallback;
  }

  function rawSet(key, value) {
    memory[key] = value;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* 메모리에만 유지 */ }
  }

  function set(key, value) {
    rawSet(key, value);
    if (!DEVICE_ONLY.has(key)) changed();
  }

  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(PREFIX + key); } catch (e) { /* 무시 */ }
    if (!DEVICE_ONLY.has(key)) changed();
  }

  // start로 시작하는 저장 키 목록 (앞의 'ona.'는 뺀 이름)
  function keys(start) {
    const out = new Set(Object.keys(memory).filter(k => k.startsWith(start)));
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX + start)) out.add(k.slice(PREFIX.length));
      }
    } catch (e) { /* 무시 */ }
    return [...out];
  }

  /* ---------------- 기록 묶음 (백업 파일·서버 저장에 같이 씀) ---------------- */
  function snapshot() {
    const data = {};
    keys('').filter(k => !DEVICE_ONLY.has(k)).forEach(k => { data[k] = get(k); });
    return { app: 'ona', savedAt: get('savedAt', 0), data };
  }
  function apply(snap, fresh) {
    if (!snap || snap.app !== 'ona' || !snap.data || typeof snap.data !== 'object') throw new Error('놀이 학교 기록 파일이 아니에요');
    keys('').filter(k => !DEVICE_ONLY.has(k)).forEach(k => { delete memory[k]; try { localStorage.removeItem(PREFIX + k); } catch (e) { /* 무시 */ } });
    Object.entries(snap.data).forEach(([k, v]) => { if (!DEVICE_ONLY.has(k)) rawSet(k, v); });
    // fresh: 파일에서 불러온 기록은 지금 저장한 것으로 친다 (서버의 옛 기록에 덮이지 않게)
    rawSet('savedAt', fresh ? Date.now() : (Number(snap.savedAt) || Date.now()));
  }

  /* ---------------- 서버 저장 ---------------- */
  const SLOT_RE = /^[\p{L}\p{N}_-]{1,20}$/u;
  let timer = null;
  let serverOk = null; // null: 아직 모름, true/false

  const slot = () => { const s = get('saveSlot', ''); return SLOT_RE.test(s) ? s : ''; };
  const url = s => '/api/save?slot=' + encodeURIComponent(s);

  function changed() {
    rawSet('savedAt', Date.now());
    if (!slot() || serverOk === false) return;
    clearTimeout(timer);
    timer = setTimeout(push, 800);
  }
  function push(keepalive) {
    clearTimeout(timer);
    timer = null;
    const s = slot();
    if (!s || serverOk === false) return Promise.resolve(false);
    return fetch(url(s), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snapshot()), keepalive: !!keepalive })
      .then(r => r.ok).catch(() => false);
  }
  // 화면을 닫거나 다른 앱으로 갈 때 남은 기록을 바로 보낸다
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) push(true); });

  async function listSlots() {
    try {
      const r = await fetch('/api/saves', { cache: 'no-store' });
      if (!r.ok) { serverOk = false; return null; }
      serverOk = true;
      const j = await r.json().catch(() => null);
      if (!j || !Array.isArray(j.slots)) { serverOk = false; return null; }
      return j.slots;
    } catch (e) { serverOk = false; return null; }
  }

  // 시작할 때: 서버 기록이 이 기기보다 새것이면 불러온다. 불러왔으면 true
  async function pull() {
    const s = slot();
    if (!s) return false;
    // 먼저 집 PC 서버가 있는지 본다. 인터넷 주소(GitHub Pages)에는 서버가 없으니 브라우저 기록 그대로 쓴다
    const slots = await listSlots();
    if (slots === null) return false;
    // 서버에서 지운 기록이면 이 기기의 연결도 끊는다 (다시 만들지 않음) → 첫 화면에서 기록 이름을 다시 고른다
    if (!slots.includes(s)) { remove('saveSlot'); return false; }
    try {
      const r = await fetch(url(s), { cache: 'no-store' });
      if (!r.ok) return false;
      const snap = await r.json();
      if ((Number(snap.savedAt) || 0) > get('savedAt', 0)) { apply(snap); return true; }
      if ((Number(snap.savedAt) || 0) < get('savedAt', 0)) push();
      return false;
    } catch (e) { serverOk = false; return false; }
  }

  // 기록 이름을 정하거나 바꾼다. 서버에 그 이름 기록이 있으면 불러오고, 없으면 지금 기록으로 새로 만든다
  async function useSlot(name) {
    if (!SLOT_RE.test(name)) throw new Error('이름은 한글·영문·숫자로 20자까지 써 주세요');
    // 지금 기록 이름으로 아직 안 보낸 변경이 있으면 먼저 보낸다 (바꾸는 사이에 잃지 않게)
    if (timer && slot()) await push();
    rawSet('saveSlot', name);
    const r = await fetch(url(name), { cache: 'no-store' });
    if (r.ok) { apply(await r.json()); serverOk = true; return 'loaded'; }
    if (r.status !== 404) throw new Error('서버에 연결하지 못했어요');
    serverOk = true;
    await push();
    return 'created';
  }

  // 서버에서 기록 하나를 지운다. 이 기기가 그 이름을 쓰고 있었으면 연결만 끊는다 (이 기기의 별·친구는 그대로)
  async function deleteSlot(name) {
    if (!SLOT_RE.test(name)) throw new Error('이름이 올바르지 않아요');
    const r = await fetch(url(name), { method: 'DELETE' });
    if (!r.ok) throw new Error('지우지 못했어요');
    if (slot() === name) remove('saveSlot');
  }

  /* ---------------- 서버가 없을 때(인터넷 주소): 이 브라우저 안에 아이마다 따로 ----------------
     지금 노는 아이의 기록은 보통 저장 칸에, 다른 아이들 기록은 localSaves 에 넣어 둔다.
     처음 여는 이름이면 data/start-saves.json(집 PC 서버에서 가져온 시작 기록)으로 시작한다 */
  function localSaves() {
    const o = get('localSaves', {});
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  }
  async function startSaves() {
    try {
      const r = await fetch('data/start-saves.json', { cache: 'no-cache' });
      if (!r.ok) return {};
      const j = await r.json();
      const out = {};
      (j.saves || []).forEach(s => { if (SLOT_RE.test(s.name) && s.snapshot && s.snapshot.app === 'ona') out[s.name] = s.snapshot; });
      return out;
    } catch (e) { return {}; }
  }
  // 이름을 바꾸면: 지금 기록은 지금 이름으로 넣어 두고, 고른 이름의 기록(없으면 시작 기록, 그것도 없으면 빈 기록)을 꺼낸다
  function useLocal(name, seed) {
    if (!SLOT_RE.test(name)) throw new Error('이름은 한글·영문·숫자로 20자까지 써 주세요');
    const all = localSaves();
    const cur = slot();
    if (cur === name) return 'same';
    if (cur) all[cur] = snapshot();
    let result;
    if (all[name]) { apply(all[name]); result = 'loaded'; }
    else if (seed) { apply(seed, true); result = 'seeded'; }
    else if (!cur) { result = 'created'; }              // 이름 없이 놀던 기록에 이름만 붙인다
    else { apply({ app: 'ona', savedAt: Date.now(), data: {} }); result = 'created'; }
    delete all[name];
    rawSet('localSaves', all);
    rawSet('saveSlot', name);
    return result;
  }
  function deleteLocal(name) {
    const all = localSaves();
    delete all[name];
    rawSet('localSaves', all);
    if (slot() === name) remove('saveSlot');
  }

  // 브라우저가 저장소를 함부로 지우지 않게 부탁한다 (지원하는 브라우저만)
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* 무시 */ }

  return {
    get, set, remove, keys, snapshot, apply,
    sync: { slot, pull, push, listSlots, useSlot, deleteSlot, localSaves, startSaves, useLocal, deleteLocal, SLOT_RE, available: () => serverOk },
  };
})();
