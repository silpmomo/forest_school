// 소리: 한국어 음성 읽기(브라우저 TTS), 짧은 효과음, 잔잔한 배경 음악 (모두 WebAudio로 직접 만든 소리)
App.sound = (function () {
  let ctx = null;
  let voice = null;

  function audio() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended' && document.visibilityState !== 'hidden') ctx.resume();
    return ctx;
  }
  const muted = () => App.store.get('mute', false);

  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices();
    voice = voices.find(v => v.lang === 'ko-KR' && /female|여|Yuna|Sora|Heami/i.test(v.name))
      || voices.find(v => v.lang && v.lang.startsWith('ko'))
      || null;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }

  function speak(text, opts) {
    opts = opts || {};
    if (!('speechSynthesis' in window) || muted()) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      if (voice) u.voice = voice;
      u.rate = opts.slow ? 0.55 : 0.9;
      u.pitch = 1.1;
      bgm.duck(); // 말할 때는 음악을 작게
      speechSynthesis.speak(u);
    } catch (e) { /* 음성 미지원 */ }
  }

  function tone(freqs, dur, type) {
    if (muted()) return;
    try {
      const c = audio();
      let t = c.currentTime;
      freqs.forEach(f => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
        t += dur * 0.8;
      });
    } catch (e) { /* 오디오 미지원 */ }
  }

  /* ---------------- 배경 음악: 잔잔하지만 살짝 경쾌한 곡 ----------------
     조금 빠른 걸음(84)으로, 부드러운 화음 + 통통 튀는 베이스 + 오르골 가락. 매번 조금씩 다른 가락이 나온다. */
  const bgm = (function () {
    const BPM = 84;
    const BEAT = 60 / BPM;
    const BAR = BEAT * 4;
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    // 다장조: C△9 - Am7 - F△7 - G6sus / C△9 - Em7 - F△7 - G6sus (bass, 화음)
    const CHORDS = [
      [36, [55, 59, 62, 64]], [33, [55, 60, 64, 67]], [29, [57, 60, 64, 65]], [31, [57, 60, 62, 67]],
      [36, [55, 60, 64, 67]], [28, [55, 59, 64, 67]], [29, [57, 60, 65, 69]], [31, [55, 59, 62, 67]],
    ];
    // 가락에 쓰는 음: 화음마다 어울리는 5음 음계 음 (높은 음역)
    const MELODY = [
      [72, 74, 76, 79, 83], [72, 76, 79, 81, 84], [72, 76, 77, 81, 84], [74, 79, 81, 83, 86],
      [72, 74, 76, 79, 83], [71, 74, 76, 79, 83], [72, 76, 77, 81, 84], [74, 79, 81, 84, 86],
    ];
    // 박 단위 리듬 (0.5 = 반 박): 통통 튀는 느낌이 나게 반 박 리듬을 섞는다
    const RHYTHMS = [[0, 1, 1.5, 2, 3], [0, 0.5, 1, 2, 3], [0, 1.5, 2, 3], [0, 1, 2, 2.5, 3], [0, 2, 2.5, 3], [0, 1, 2, 3], [0.5, 1, 1.5, 2.5]];

    let master = null, duckGain = null, reverb = null, dry = null;
    let playing = false, timer = null, nextBar = 0, bar = 0, lastNote = 76, duckUntil = 0;

    const enabled = () => App.store.get('bgm', true) && !muted();
    const volume = () => Math.min(1, Math.max(0, Number(App.store.get('bgmVol', 0.5))));

    function build() {
      const c = audio();
      master = c.createGain();
      master.gain.value = 0;
      duckGain = c.createGain();
      duckGain.gain.value = 1;
      dry = c.createGain();
      dry.gain.value = 0.75;
      // 방 울림: 잡음으로 만든 3초 잔향
      reverb = c.createConvolver();
      const len = Math.floor(c.sampleRate * 3);
      const ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      reverb.buffer = ir;
      const wet = c.createGain();
      wet.gain.value = 0.35;
      dry.connect(duckGain);
      dry.connect(reverb).connect(wet).connect(duckGain);
      duckGain.connect(master).connect(c.destination);
    }

    function pad(note, t, len, gain) {
      const c = ctx;
      const f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.3;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.5);
      g.gain.setValueAtTime(gain, t + len - 0.6);
      g.gain.linearRampToValueAtTime(0.0001, t + len + 1.2);
      [-4, 4].forEach(det => {
        const o = c.createOscillator();
        o.type = 'triangle';
        o.frequency.value = midi(note);
        o.detune.value = det;
        o.connect(f);
        o.start(t); o.stop(t + len + 1.3);
      });
      f.connect(g).connect(dry);
    }

    function bell(note, t, gain) {
      const c = ctx;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      [[1, 1], [2, 0.18], [3, 0.06]].forEach(([mul, amp]) => {
        const o = c.createOscillator();
        const a = c.createGain();
        o.type = 'sine';
        o.frequency.value = midi(note) * mul;
        a.gain.value = amp;
        o.connect(a).connect(g);
        o.start(t); o.stop(t + 1.5);
      });
      g.connect(dry);
    }

    // 통통 튀는 베이스 한 음 (짧게)
    function pluck(note, t, gain) {
      const c = ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = midi(note);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(dry);
      o.start(t); o.stop(t + 0.5);
    }

    function scheduleBar(i, t) {
      const [bass, notes] = CHORDS[i % CHORDS.length];
      notes.forEach(n => pad(n, t, BAR, 0.016));
      // 베이스: 1박 근음, 3박 5도 (쿵-짝 느낌), 4박 끝에 살짝 이어 주기
      pluck(bass + 12, t, 0.16);
      pluck(bass + 19, t + 2 * BEAT, 0.12);
      if (i % 2) pluck(bass + 24, t + 3.5 * BEAT, 0.07);
      // 가락: 가끔 쉬고, 가까운 음으로 움직인다
      if (Math.random() < 0.1) return;
      const pool = MELODY[i % MELODY.length];
      const rhythm = RHYTHMS[Math.floor(Math.random() * RHYTHMS.length)];
      rhythm.forEach(beat => {
        const near = pool.slice().sort((a, b) => Math.abs(a - lastNote) - Math.abs(b - lastNote)).slice(0, 3);
        const n = near[Math.floor(Math.random() * near.length)];
        lastNote = n;
        bell(n, t + beat * BEAT + (Math.random() * 0.02), 0.06 + Math.random() * 0.025);
      });
    }

    function tick() {
      if (!playing) return;
      const now = ctx.currentTime;
      while (nextBar < now + 1.2) {
        scheduleBar(bar, nextBar);
        bar++;
        nextBar += BAR;
      }
      // 말하는 동안(또는 방금 말을 시작했으면) 음악을 작게
      const speaking = ('speechSynthesis' in window && speechSynthesis.speaking) || Date.now() < duckUntil;
      duckGain.gain.setTargetAtTime(speaking ? 0.28 : 1, now, speaking ? 0.08 : 0.6);
    }

    function start() {
      if (playing || !enabled()) return;
      try {
        const c = audio();
        if (!master) build();
        playing = true;
        nextBar = c.currentTime + 0.1;
        master.gain.cancelScheduledValues(c.currentTime);
        master.gain.setValueAtTime(master.gain.value, c.currentTime);
        master.gain.linearRampToValueAtTime(0.5 * volume(), c.currentTime + 3);
        timer = setInterval(tick, 250);
        tick();
      } catch (e) { playing = false; }
    }

    function stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(0, now + 0.8);
      } catch (e) { /* 무시 */ }
    }

    function setVolume(v) {
      App.store.set('bgmVol', v);
      if (playing && master) master.gain.setTargetAtTime(0.5 * volume(), ctx.currentTime, 0.2);
    }

    function setEnabled(on) {
      App.store.set('bgm', !!on);
      if (on) start(); else stop();
    }

    // 브라우저는 아이가 화면을 한 번 눌러야 소리를 낼 수 있게 한다 → 첫 터치에 시작
    const kick = () => { if (enabled()) start(); };
    window.addEventListener('pointerdown', kick, { passive: true });
    window.addEventListener('keydown', kick);
    // 다른 앱으로 가면 잠시 멈춘다 (배터리 아끼기)
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.visibilityState === 'hidden') ctx.suspend();
      else ctx.resume();
    });

    return {
      start, stop, setVolume, setEnabled, enabled, volume,
      playing: () => playing,
      duck() { duckUntil = Date.now() + 600; if (playing) duckGain.gain.setTargetAtTime(0.28, ctx.currentTime, 0.08); },
    };
  })();

  return {
    speak,
    stop() { try { speechSynthesis.cancel(); } catch (e) { /* */ } },
    tap() { tone([660], 0.06, 'triangle'); },
    ok() { tone([660, 880, 1175], 0.13, 'triangle'); },
    no() { tone([330, 262], 0.16, 'sine'); },
    cheer() { tone([523, 659, 784, 1047, 784, 1047], 0.12, 'triangle'); },
    bgm,
  };
})();
