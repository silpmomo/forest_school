// 색종이 느낌 그림: SVG 필터와 캐릭터를 한 번 정의해 두고 <use>로 재사용한다.
App.art = (function () {
  const INK = '#5B4A42';

  const DEFS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
<defs>
<filter id="torn"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.5"/></filter>
<filter id="cut"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" result="d"/><feDropShadow in="d" dx="3" dy="4" stdDeviation="0" flood-color="${INK}" flood-opacity="0.2"/></filter>
<g id="g-cat">
  <g filter="url(#cut)"><path d="M22 50 L28 12 L54 34Z" fill="#F4B183"/><path d="M98 50 L92 12 L66 34Z" fill="#F4B183"/><ellipse cx="60" cy="68" rx="46" ry="40" fill="#F4B183"/></g>
  <g filter="url(#torn)"><path d="M31 43 L34 23 L47 34Z" fill="#F9D3C9"/><path d="M89 43 L86 23 L73 34Z" fill="#F9D3C9"/><ellipse cx="60" cy="82" rx="22" ry="15" fill="#FFF8EF"/><ellipse cx="45" cy="64" rx="5" ry="6.5" fill="${INK}"/><ellipse cx="75" cy="64" rx="5" ry="6.5" fill="${INK}"/><path d="M55 76 h10 l-5 5z" fill="${INK}"/><ellipse cx="31" cy="78" rx="7" ry="4.5" fill="#F09C92"/><ellipse cx="89" cy="78" rx="7" ry="4.5" fill="#F09C92"/></g>
  <path d="M54 34 v8 M60 32 v10 M66 34 v8" stroke="#E0956A" stroke-width="3.5" stroke-linecap="round"/>
</g>
<g id="g-cat-open">
  <g filter="url(#cut)"><path d="M22 50 L28 12 L54 34Z" fill="#F4B183"/><path d="M98 50 L92 12 L66 34Z" fill="#F4B183"/><ellipse cx="60" cy="68" rx="46" ry="40" fill="#F4B183"/></g>
  <g filter="url(#torn)"><path d="M31 43 L34 23 L47 34Z" fill="#F9D3C9"/><path d="M89 43 L86 23 L73 34Z" fill="#F9D3C9"/><ellipse cx="60" cy="86" rx="18" ry="15" fill="${INK}"/><ellipse cx="60" cy="94" rx="10" ry="5" fill="#F09C92"/><ellipse cx="31" cy="78" rx="7" ry="4.5" fill="#F09C92"/><ellipse cx="89" cy="78" rx="7" ry="4.5" fill="#F09C92"/></g>
  <path d="M38 62 q7 -7 14 0 M68 62 q7 -7 14 0" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M54 34 v8 M60 32 v10 M66 34 v8" stroke="#E0956A" stroke-width="3.5" stroke-linecap="round"/>
</g>
<g id="g-rabbit">
  <g filter="url(#cut)"><ellipse cx="44" cy="32" rx="11" ry="28" fill="#FFFDF9"/><ellipse cx="76" cy="32" rx="11" ry="28" fill="#FFFDF9"/><ellipse cx="60" cy="76" rx="42" ry="36" fill="#FFFDF9"/></g>
  <g filter="url(#torn)"><ellipse cx="44" cy="32" rx="5" ry="19" fill="#F7C6C6"/><ellipse cx="76" cy="32" rx="5" ry="19" fill="#F7C6C6"/><ellipse cx="46" cy="72" rx="5" ry="6.5" fill="${INK}"/><ellipse cx="74" cy="72" rx="5" ry="6.5" fill="${INK}"/><ellipse cx="60" cy="84" rx="5" ry="3.5" fill="#F09C92"/><ellipse cx="34" cy="86" rx="7" ry="4.5" fill="#F7C6C6"/><ellipse cx="86" cy="86" rx="7" ry="4.5" fill="#F7C6C6"/></g>
  <path d="M60 88 v5 M60 93 q-5 4 -9 1 M60 93 q5 4 9 1" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
</g>
<g id="g-dog">
  <g filter="url(#cut)"><ellipse cx="60" cy="68" rx="40" ry="38" fill="#F2D3A6"/>
    <path d="M38 30 C22 26 9 40 10 64 C11 80 20 88 29 82 C35 66 40 48 46 34 Z" fill="#C99B72"/>
    <path d="M82 30 C98 26 111 40 110 64 C109 80 100 88 91 82 C85 66 80 48 74 34 Z" fill="#C99B72"/></g>
  <g filter="url(#torn)"><ellipse cx="77" cy="61" rx="12" ry="11" fill="#E2B88C"/><ellipse cx="60" cy="86" rx="22" ry="16" fill="#FFF8EF"/><ellipse cx="45" cy="62" rx="5" ry="6.5" fill="${INK}"/><ellipse cx="76" cy="62" rx="5" ry="6.5" fill="${INK}"/><ellipse cx="60" cy="78" rx="8" ry="6" fill="${INK}"/><path d="M54 92 q6 11 12 0z" fill="#F09C92"/><ellipse cx="38" cy="78" rx="5.5" ry="3.5" fill="#F09C92" opacity=".6"/><ellipse cx="82" cy="78" rx="5.5" ry="3.5" fill="#F09C92" opacity=".6"/></g>
</g>
<g id="g-catface"><path d="M-14 -4 L-12 -20 L-2 -11Z M14 -4 L12 -20 L2 -11Z" fill="#F4B183"/><circle r="15" fill="#F4B183"/><circle cx="-5" cy="-1" r="2.2" fill="${INK}"/><circle cx="5" cy="-1" r="2.2" fill="${INK}"/><path d="M-2 5 h4 l-2 2z" fill="${INK}"/></g>
<g id="g-bunface"><ellipse cx="-6" cy="-18" rx="4.5" ry="11" fill="#FFFDF9"/><ellipse cx="6" cy="-18" rx="4.5" ry="11" fill="#FFFDF9"/><circle r="14" fill="#FFFDF9"/><circle cx="-5" cy="0" r="2.2" fill="${INK}"/><circle cx="5" cy="0" r="2.2" fill="${INK}"/><ellipse cx="0" cy="5" rx="2.5" ry="1.8" fill="#F09C92"/></g>
<g id="g-cookie"><circle cx="22" cy="22" r="17" fill="#E9B47E"/><circle cx="16" cy="17" r="2.6" fill="#8A6248"/><circle cx="27" cy="24" r="2.6" fill="#8A6248"/><circle cx="19" cy="29" r="2.2" fill="#8A6248"/><circle cx="28" cy="14" r="1.8" fill="#8A6248"/></g>
<g id="g-star"><path d="M12 2 l3 6.5 7 .8 -5.2 4.8 1.5 7 -6.3 -3.6 -6.3 3.6 1.5 -7 -5.2 -4.8 7 -.8z" fill="#F8DB9A" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>
<g id="i-house"><path d="M4 12 L14 4 L24 12 V24 H4Z M11 24 v-7 h6 v7" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></g>
<g id="i-back"><path d="M17 5 L8 14 L17 23" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/></g>
<g id="i-next"><path d="M11 5 L20 14 L11 23" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/></g>
<g id="i-speaker"><path d="M5 11v6h5l6 5V6l-6 5z M19 10a5 5 0 0 1 0 8 M22 7a9 9 0 0 1 0 14" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>
<g id="i-turtle"><ellipse cx="13" cy="16" rx="9" ry="6" fill="none" stroke="${INK}" stroke-width="2.2"/><circle cx="24" cy="15" r="3" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M7 21 v3 M19 21 v3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>
<g id="i-lock"><rect x="6" y="12" width="16" height="12" rx="2" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M10 12 v-3 a4 4 0 0 1 8 0 v3" fill="none" stroke="${INK}" stroke-width="2.2"/></g>
<g id="i-music"><path d="M11 20 V7 L23 4 V17" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="8" cy="20.5" rx="3.6" ry="2.8" fill="${INK}"/><ellipse cx="20" cy="17.5" rx="3.6" ry="2.8" fill="${INK}"/></g>
<g id="i-music-off"><path d="M11 20 V7 L23 4 V17" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/><ellipse cx="8" cy="20.5" rx="3.6" ry="2.8" fill="${INK}" opacity=".45"/><ellipse cx="20" cy="17.5" rx="3.6" ry="2.8" fill="${INK}" opacity=".45"/><path d="M4 4 L24 24" stroke="#C0574A" stroke-width="2.8" stroke-linecap="round"/></g>
<g id="i-person"><circle cx="14" cy="9" r="5" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M5 24 c1 -6 5 -9 9 -9 s8 3 9 9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>
<g id="i-trash"><path d="M6 8 h16 M11 8 v-3 h6 v3 M8 8 l1 15 h10 l1 -15" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></g>
<g id="i-eraser"><path d="M5 19 L15 9 L22 16 L15 23 H9 Z M12 12 L19 19 M9 23 H23" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></g>
</defs>
</svg>`;

  function inject() {
    if (document.getElementById('art-defs')) return;
    const holder = document.createElement('div');
    holder.id = 'art-defs';
    holder.innerHTML = DEFS;
    document.body.prepend(holder);
  }

  function use(id, viewBox, size, label, cls) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    const s = size ? `width="${size}" height="${size}"` : '';
    return `<svg class="${cls || ''}" viewBox="${viewBox}" ${s} ${a11y}><use href="#${id}"/></svg>`;
  }

  const NAMES = { rabbit: '토토', fox: '여우', bird: '파랑 새', hedgehog: '고슴도치', bear: '흰 곰' };
  function pic(name, size, label) {
    const s = size ? ` style="width:${size}px;height:${size}px"` : '';
    return `<img class="pic" src="images/${name}.png" alt="${label || ''}"${label ? '' : ' aria-hidden="true"'}${s} draggable="false">`;
  }

  return {
    inject,
    cat: (size, label) => use('g-cat', '0 0 120 120', size, label, 'char'),
    catOpen: (size, label) => use('g-cat-open', '0 0 120 120', size, label, 'char'),
    rabbit: (size, label) => use('g-rabbit', '0 0 120 120', size, label, 'char'),
    dog: (size, label) => use('g-dog', '0 0 120 120', size, label, 'char'),
    cookie: () => use('g-cookie', '0 0 44 44', 44),
    star: (size) => pic('reward/star-big', size || 40),
    // 새 그림 세트(수채화) 조각: images/<이름>.png
    pic,
    // 말풍선 옆 얼굴, 끝 화면 환호: rabbit · fox · bird · hedgehog · bear
    face: (who, size) => pic(`char/${who}-face`, size, NAMES[who]),
    cheer: (who, size) => pic(`char/${who}-cheer`, size, NAMES[who]),
    think: (who, size) => pic(`char/${who}-think`, size, NAMES[who]),
    icon: (name, size) => use('i-' + name, '0 0 28 28', size || 26),
    ground() {
      return `<svg class="ground" viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 Q140 8 300 28 T620 24 T1000 20 V70 H0z" fill="#BFE3CC"/></svg>`;
    },
    // 주사위 눈
    dice(n, color) {
      const P = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
      const pips = P[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${INK}"/>`).join('');
      return `<svg viewBox="0 0 100 100" role="img" aria-label="주사위 ${n}"><rect filter="url(#cut)" x="6" y="6" width="86" height="86" rx="14" fill="${color || '#FFFBF5'}"/>${pips}</svg>`;
    },
  };
})();
