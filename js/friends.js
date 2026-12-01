// 친구 모으기: 놀이에서 모은 별 5개로 캡슐을 뽑아 동물 친구를 모은다
// 레벨 1 (20마리): 이미 뽑은 친구는 다시 나오지 않는다
// 레벨 2 (80마리): 레벨 1을 다 모으면 열린다. 뽑은 친구가 또 나올 수 있다
// 등급: 전설 10 · 레어 20 · 일반 70마리, 뽑힐 확률은 전설 2% · 레어 16% · 일반 82%
// 전설은 절대 겹치지 않고(다 모으면 전설은 더 나오지 않음), 레어는 아직 없는 친구가 더 잘 나온다
App.friends = (function () {
  const art = App.art;
  const INK = '#5B4A42';
  const COST = 5;

  const RANKS = {
    legend: { label: '전설', odds: 2, color: '#F2C14E' },
    rare: { label: '레어', odds: 16, color: '#A78BDA' },
    common: { label: '일반', odds: 82, color: '#BFAEA2' },
  };

  /* ---------------- 그림 도구 (색종이 느낌, 120×120) ---------------- */
  const eye = (x, y, r = 1) => `<ellipse cx="${x}" cy="${y}" rx="${5 * r}" ry="${6.5 * r}" fill="${INK}"/>`;
  const eyes = (y = 64, dx = 15, r = 1) => eye(60 - dx, y, r) + eye(60 + dx, y, r);
  const shut = (y = 64, dx = 15) => `<path d="M${53 - dx} ${y} q7 5 14 0 M${53 + dx} ${y} q7 5 14 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const cheeks = (y = 78, dx = 28, c = '#F09C92') => `<ellipse cx="${60 - dx}" cy="${y}" rx="7" ry="4.5" fill="${c}" opacity=".75"/><ellipse cx="${60 + dx}" cy="${y}" rx="7" ry="4.5" fill="${c}" opacity=".75"/>`;
  const nose = (y = 76, rx = 6, ry = 4.5, c = INK) => `<ellipse cx="60" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
  const smile = y => `<path d="M53 ${y} q3.5 4 7 0 q3.5 4 7 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const grin = (y, w = 10) => `<path d="M${60 - w} ${y} q${w} ${w * 0.8} ${w * 2} 0" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  const head = (c, rx = 42, ry = 38, cy = 68) => `<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
  const oval = (x, y, rx, ry, c, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const mirror = (d, c) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="${c}" transform="translate(120 0) scale(-1 1)"/>`;
  const smirror = (d, c, w = 3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(120 0) scale(-1 1)"/>`;
  const line = (d, c = INK, w = 3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const circ = (x, y, r, c) => dot(x, y, r, c) + dot(120 - x, y, r, c);
  const ell = (x, y, rx, ry, c, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${rot} ${x} ${y})"/><ellipse cx="${120 - x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${-rot} ${120 - x} ${y})"/>`;
  const dots = (list, c) => list.map(([x, y, r]) => dot(x, y, r, c)).join('');
  const rings = (list, c) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="2.6"/>`).join('');
  const whisk = (y = 80) => smirror(`M38 ${y - 2} h-14 M38 ${y + 4} h-12`, INK, 2);
  const pointEars = (c, inner) => ({ cut: mirror('M20 48 L26 10 L52 34Z', c), torn: inner ? mirror('M28 40 L30 20 L44 33Z', inner) : '' });
  const beakDown = (c, y = 74, w = 8, h = 11) => `<path d="M${60 - w} ${y} L${60 + w} ${y} L60 ${y + h}Z" fill="${c}"/>`;
  // 물고기 몸: 가운데(56,64), 꼬리는 오른쪽
  const fishBody = (c, tail) => `<path d="M88 64 L112 44 L108 64 L112 84Z" fill="${tail || c}"/><ellipse cx="54" cy="64" rx="40" ry="30" fill="${c}"/>`;

  /* ---------------- 레벨 1: 20마리 ---------------- */
  const LV1 = [
    { id: 'bear', kind: '곰', name: '뭉치', cut: circ(28, 32, 14, '#C99B72') + head('#C99B72'), torn: circ(28, 32, 7, '#E9C29E') + `<ellipse cx="60" cy="82" rx="18" ry="13" fill="#F2D9BE"/>` + eyes(62) + nose(76) + smile(82) },
    { id: 'panda', kind: '판다', name: '판판', rank: 'rare', cut: circ(28, 30, 14, INK) + head('#FFFDF9'), torn: ell(43, 64, 10, 12, INK, -20) + circ(44, 62, 3, '#FFFDF9') + nose(78) + smile(84) + cheeks(82, 30) },
    { id: 'fox', kind: '여우', name: '여름', rank: 'rare', cut: mirror('M20 46 L26 8 L52 34Z', '#EFA26B') + head('#EFA26B'), torn: mirror('M28 38 L30 18 L44 32Z', '#FFF8EF') + ell(44, 84, 17, 12, '#FFF8EF') + eyes(62) + nose(80, 5, 4) },
    { id: 'raccoon', kind: '너구리', name: '구리', cut: circ(30, 32, 12, '#A8988A') + head('#B8A99A'), torn: ell(42, 63, 14, 9, '#6E5D54', -10) + `<ellipse cx="60" cy="83" rx="16" ry="11" fill="#F3EDE6"/>` + circ(43, 63, 4, '#FFFDF9') + circ(43, 63, 2.2, INK) + nose(77) },
    { id: 'pig', kind: '돼지', name: '꿀꿀이', cut: mirror('M24 42 L28 16 L48 32Z', '#F2AFAF') + head('#F7C6C6'), torn: `<ellipse cx="60" cy="78" rx="14" ry="10" fill="#EE9F9F"/><ellipse cx="55" cy="78" rx="2.6" ry="3.6" fill="${INK}"/><ellipse cx="65" cy="78" rx="2.6" ry="3.6" fill="${INK}"/>` + eyes(60) + cheeks(80, 31, '#E88A8A') },
    { id: 'hamster', kind: '햄스터', name: '햄찌', cut: circ(32, 36, 10, '#EFC67E') + head('#F8DB9A'), torn: circ(32, 36, 5, '#F7C6C6') + ell(36, 82, 16, 13, '#FFF8EF') + eyes(62, 16) + `<ellipse cx="60" cy="74" rx="4" ry="3" fill="#F09C92"/>` + smile(79) },
    { id: 'chick', kind: '병아리', name: '삐약이', cut: head('#FBE38E', 42, 42, 66), torn: `<path d="M50 78 L60 71 L70 78 L60 86Z" fill="#F4A261"/>` + eyes(64, 16) + cheeks(80, 30), plain: `<path d="M56 26 q4 -14 8 0 M62 26 q6 -12 10 -2" stroke="#E2B94F" stroke-width="3" fill="none" stroke-linecap="round"/>` },
    { id: 'penguin', kind: '펭귄', name: '펭펭', cut: head('#6E7A8A'), torn: `<path d="M60 42 C40 32 22 50 26 76 C30 100 48 106 60 102 C72 106 90 100 94 76 C98 50 80 32 60 42Z" fill="#FFFDF9"/><path d="M52 76 L68 76 L60 86Z" fill="#F4A261"/>` + eyes(64, 14) + cheeks(80, 27) },
    { id: 'owl', kind: '부엉이', name: '부엉', rank: 'rare', cut: mirror('M20 42 L24 10 L46 30Z', '#A9805F') + head('#B98C6A'), torn: circ(42, 62, 14, '#FFF8EF') + circ(42, 62, 6, INK) + `<path d="M55 76 L65 76 L60 86Z" fill="#F4A261"/><path d="M44 92 q4 4 8 0 M56 94 q4 4 8 0 M68 92 q4 4 8 0" stroke="#8A6248" stroke-width="2.4" fill="none"/>` },
    { id: 'frog', kind: '개구리', name: '개굴이', cut: circ(36, 36, 16, '#A9D98C') + head('#BFE3A8', 46, 34, 72), torn: circ(36, 36, 10, '#FFFDF9') + circ(36, 37, 5, INK) + cheeks(84, 32), plain: `<path d="M38 80 Q60 98 82 80" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
    { id: 'lion', kind: '사자', name: '사랑', rank: 'legend', cut: Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; return `<circle cx="${(60 + 44 * Math.cos(a)).toFixed(1)}" cy="${(66 + 44 * Math.sin(a)).toFixed(1)}" r="14" fill="#E0956A"/>`; }).join('') + `<circle cx="60" cy="66" r="46" fill="#E0956A"/>` + circ(32, 36, 9, '#F8DB9A') + head('#F8DB9A', 36, 34, 68), torn: `<ellipse cx="60" cy="82" rx="15" ry="10" fill="#FFF8EF"/><path d="M55 74 h10 l-5 5z" fill="${INK}"/>` + eyes(62, 13) },
    { id: 'tiger', kind: '호랑이', name: '어흥이', rank: 'legend', cut: circ(28, 32, 12, '#F4B183') + head('#F4B183'), torn: circ(28, 32, 6, '#FFF8EF') + `<ellipse cx="60" cy="83" rx="18" ry="12" fill="#FFF8EF"/>` + `<path d="M52 30 L56 42 L60 30Z M60 30 L64 42 L68 30Z" fill="${INK}"/>` + mirror('M18 58 L34 63 L18 68Z M20 74 L34 76 L22 82Z', INK) + eyes(62) + nose(77) },
    { id: 'koala', kind: '코알라', name: '코코', rank: 'rare', cut: circ(22, 44, 20, '#B9B9C2') + head('#C9C9CF'), torn: circ(22, 44, 11, '#F3E6EC') + `<ellipse cx="60" cy="74" rx="9" ry="12" fill="${INK}"/>` + eyes(60, 20) + cheeks(84, 28) },
    { id: 'sheep', kind: '양', name: '몽실', cut: ell(18, 64, 14, 7, '#E8D9C4', -20) + head('#FFF1DE', 38, 36, 70) + [[34, 36], [48, 26], [62, 24], [76, 28], [88, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#FFFDF9"/>`).join(''), torn: eyes(68, 14) + `<ellipse cx="60" cy="80" rx="4" ry="3" fill="#F09C92"/>` + cheeks(82, 26) },
    { id: 'cow', kind: '소', name: '음매', cut: mirror('M32 32 q-10 -16 2 -24 q-1 12 8 20z', '#F8DB9A') + ell(18, 54, 13, 7, '#FFFDF9', -20) + head('#FFFDF9'), torn: `<ellipse cx="82" cy="46" rx="12" ry="10" fill="#6E5D54"/><ellipse cx="38" cy="40" rx="8" ry="7" fill="#6E5D54"/><ellipse cx="60" cy="86" rx="24" ry="15" fill="#F7C6C6"/><ellipse cx="52" cy="86" rx="3" ry="4" fill="#D98C8C"/><ellipse cx="68" cy="86" rx="3" ry="4" fill="#D98C8C"/>` + eyes(62) },
    { id: 'monkey', kind: '원숭이', name: '몽키', cut: circ(16, 64, 14, '#B98C6A') + head('#B98C6A'), torn: circ(16, 64, 7, '#F2D3B6') + `<path d="M60 54 C52 42 30 46 32 64 C30 76 36 98 60 100 C84 98 90 76 88 64 C90 46 68 42 60 54Z" fill="#F2D3B6"/>` + eyes(66) + `<circle cx="56" cy="80" r="2" fill="${INK}"/><circle cx="64" cy="80" r="2" fill="${INK}"/>` + smile(87) },
    { id: 'squirrel', kind: '다람쥐', name: '도토', cut: mirror('M24 44 L30 10 L48 34Z', '#D9A06B') + head('#D9A06B'), torn: ell(40, 82, 14, 11, '#FFF8EF') + eyes(62) + nose(76, 4.5, 3.5) + `<rect x="57" y="83" width="6" height="7" rx="1.5" fill="#FFFDF9" stroke="${INK}" stroke-width="1.5"/>` },
    { id: 'hedgehog', kind: '고슴도치', name: '따끔이', cut: `<path d="M10 72 L8 50 L20 52 L18 30 L32 38 L36 16 L48 30 L60 10 L72 30 L84 16 L88 38 L102 30 L100 52 L112 50 L110 72Z" fill="#A88B74"/>` + head('#F2D9BE', 40, 32, 76), torn: eyes(74, 14) + nose(86, 5, 4) + cheeks(88, 26) },
    { id: 'otter', kind: '수달', name: '달이', cut: circ(26, 42, 9, '#A87F5E') + head('#B98C6A'), torn: ell(51, 80, 12, 10, '#F3E3D2') + nose(74, 7, 5) + eyes(60), plain: `<path d="M38 80 h-12 M38 86 h-10 M82 80 h12 M82 86 h10" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` },
    { id: 'redpanda', kind: '레서판다', name: '레리', cut: mirror('M18 46 L26 12 L50 30Z', '#D9774B') + head('#D9774B'), torn: mirror('M26 40 L30 20 L42 31Z', '#FFFDF9') + ell(34, 78, 14, 10, '#FFFDF9') + ell(44, 50, 5, 3, '#FFFDF9') + `<ellipse cx="60" cy="82" rx="12" ry="9" fill="#FFFDF9"/>` + nose(78) + eyes(62) },
  ];

  /* ---------------- 레벨 2: 80마리 ---------------- */
  const pe = (c, inner) => pointEars(c, inner);
  const LV2 = [
    // 땅에 사는 친구들
    { id: 'cat', kind: '고양이', name: '야옹이', cut: pe('#B8B0A8').cut + head('#C9C2BA'), torn: pe(0, '#F7C6C6').torn + oval(60, 82, 16, 11, '#FFFDF9') + eyes(64) + nose(76, 4, 3, '#F09C92'), plain: whisk(80) },
    { id: 'puppy', kind: '강아지', name: '바둑이', cut: ell(20, 62, 12, 24, '#A07558', 14) + head('#F7EBDD', 40, 38, 68), torn: oval(76, 60, 12, 11, '#C99B72') + oval(60, 84, 18, 13, '#FFFDF9') + eyes(62) + nose(77, 7, 5) + `<path d="M55 88 q5 10 10 0z" fill="#F09C92"/>` },
    { id: 'bunny', kind: '토끼', name: '깡총이', cut: ell(44, 26, 10, 26, '#F3EDE6', -8) + head('#FFFDF9', 40, 36, 72), torn: ell(44, 26, 5, 18, '#F7C6C6', -8) + eyes(70) + nose(82, 4, 3, '#F09C92') + cheeks(84, 28, '#F7C6C6') + `<rect x="56" y="87" width="8" height="7" rx="1.5" fill="#FFFDF9" stroke="${INK}" stroke-width="1.5"/>` },
    { id: 'mouse', kind: '생쥐', name: '찍찍이', cut: circ(26, 38, 20, '#B9B9C2') + head('#C9C9CF', 38, 34, 72), torn: circ(26, 38, 12, '#F7C6C6') + eyes(70, 14) + dot(60, 84, 4.5, '#F09C92'), plain: whisk(84) },
    { id: 'horse', kind: '말', name: '히힝이', cut: mirror('M34 36 L36 10 L50 28Z', '#B07A55') + head('#C68B62', 34, 44, 66), torn: `<path d="M46 24 q14 -12 28 0 q-8 12 -14 14 q-6 -2 -14 -14Z" fill="#6E5D54"/>` + oval(60, 92, 24, 16, '#E9C29E') + dot(52, 92, 3, INK) + dot(68, 92, 3, INK) + eyes(58, 18) },
    { id: 'zebra', kind: '얼룩말', name: '줄무늬', rank: 'rare', cut: mirror('M34 36 L36 10 L50 28Z', '#E8E6EF') + head('#FFFDF9', 34, 44, 66), torn: `<path d="M46 24 q14 -12 28 0 q-8 12 -14 14 q-6 -2 -14 -14Z" fill="${INK}"/>` + smirror('M30 50 q8 4 12 -2 M28 64 q8 4 14 -2 M50 40 q4 6 10 4', INK, 4) + oval(60, 92, 24, 16, '#8E8590') + dot(52, 92, 3, INK) + dot(68, 92, 3, INK) + eyes(60, 18) },
    { id: 'giraffe', kind: '기린', name: '키다리', rank: 'rare', cut: mirror('M44 32 L45 12 L51 12 L52 32Z', '#C99B72') + circ(48, 12, 5, '#A07558') + ell(24, 50, 13, 6, '#F8DB9A', -20) + head('#F8DB9A', 34, 42, 66), torn: dots([[40, 44, 6], [78, 40, 5], [36, 66, 5], [84, 64, 6], [62, 38, 4]], '#D9A06B') + oval(60, 92, 22, 14, '#F2D3B6') + dot(53, 92, 2.6, INK) + dot(67, 92, 2.6, INK) + eyes(62, 16) },
    { id: 'deer', kind: '사슴', name: '꽃사슴', cut: ell(24, 52, 13, 7, '#C68B62', -25) + head('#C68B62', 36, 38, 70), torn: dots([[42, 46, 3], [52, 40, 2.6], [76, 44, 3], [70, 38, 2.6], [84, 54, 2.6]], '#FFF8EF') + oval(60, 88, 16, 12, '#F2D9BE') + nose(83, 5, 4) + eyes(66, 15), plain: smirror('M46 34 L40 14 M42 22 L32 16 M41 18 L46 8', '#8A6248', 4) },
    { id: 'reindeer', kind: '순록', name: '루돌', rank: 'legend', cut: ell(24, 54, 13, 7, '#A87F5E', -25) + head('#A87F5E', 36, 38, 70), torn: oval(60, 88, 18, 12, '#E9C29E') + dot(60, 84, 8, '#E5574F') + eyes(64, 15) + cheeks(80, 26), plain: smirror('M46 34 L36 10 M40 20 L26 16 M38 14 L44 4 M36 26 L24 30', '#7A5A44', 4.5) },
    { id: 'goat', kind: '염소', name: '매애', cut: smirror('M44 36 q-10 -20 -24 -14', '#B9B0A4', 7) + ell(20, 58, 14, 6, '#F3EDE6', -15) + head('#FFFDF9', 34, 38, 66), torn: `<path d="M52 98 L60 116 L68 98Z" fill="#E8E0D4"/>` + oval(60, 88, 14, 10, '#F7D9D9') + eyes(64, 15) + dot(56, 86, 2, INK) + dot(64, 86, 2, INK) },
    { id: 'alpaca', kind: '알파카', name: '뽀글', cut: ell(40, 26, 7, 15, '#F2E3CB', -10) + head('#FFF1DE', 34, 40, 70) + [[38, 36], [50, 28], [62, 26], [74, 30], [84, 40]].map(([x, y]) => dot(x, y, 12, '#FFFDF9')).join(''), torn: oval(60, 92, 16, 12, '#F7E7D0') + line('M60 88 v5 M60 93 q-4 3 -7 1 M60 93 q4 3 7 1', INK, 2.4) + eyes(68, 14) + cheeks(84, 24) },
    { id: 'camel', kind: '낙타', name: '사막이', cut: circ(30, 40, 8, '#C9A27A') + head('#D9B48A', 38, 40, 68), torn: oval(60, 90, 22, 14, '#E9CBA4') + dot(53, 88, 2.4, INK) + dot(67, 88, 2.4, INK) + shut(62, 15) + smirror('M40 56 l-3 -5 M45 55 l-1 -6', INK, 2) },
    { id: 'elephant', kind: '코끼리', name: '코순이', rank: 'rare', cut: ell(22, 62, 22, 28, '#AEB4C2') + head('#BFC5D2', 36, 36, 60), torn: ell(24, 62, 13, 18, '#F3D6DC') + `<path d="M50 70 Q48 100 60 108 Q72 112 74 100 Q66 102 64 92 L70 70Z" fill="#BFC5D2"/>` + eyes(56, 16) + cheeks(70, 26) },
    { id: 'hippo', kind: '하마', name: '하뭉', cut: circ(32, 36, 8, '#A898BC') + head('#B7A9C9', 42, 36, 66), torn: oval(60, 86, 34, 20, '#CBBEDA') + dot(50, 82, 3, INK) + dot(70, 82, 3, INK) + eyes(56, 16) + `<rect x="47" y="98" width="7" height="6" rx="1" fill="#FFFDF9"/><rect x="66" y="98" width="7" height="6" rx="1" fill="#FFFDF9"/>` },
    { id: 'rhino', kind: '코뿔소', name: '뿔뿔이', cut: mirror('M30 40 L32 22 L44 34Z', '#99A1AB') + head('#A9B0B8', 40, 38, 68), torn: oval(60, 90, 22, 14, '#BCC2C9') + `<path d="M52 82 L60 50 L68 82Z" fill="#F3EDE6"/>` + eyes(62, 22) + dot(52, 94, 2.4, INK) + dot(68, 94, 2.4, INK) },
    { id: 'gorilla', kind: '고릴라', name: '우람이', cut: circ(18, 66, 9, '#4F4A52') + head('#5E5A60', 40, 40, 66), torn: `<path d="M60 52 C46 40 28 48 30 66 C30 82 40 100 60 100 C80 100 90 82 90 66 C92 48 74 40 60 52Z" fill="#9C8F8A"/>` + eyes(64, 14) + dot(55, 80, 2.6, INK) + dot(65, 80, 2.6, INK) + line('M50 90 h20', INK, 3) },
    { id: 'orangutan', kind: '오랑우탄', name: '오랑이', cut: oval(26, 70, 16, 22, '#C26840') + oval(94, 70, 16, 22, '#C26840') + head('#D9774B', 36, 40, 66), torn: oval(60, 74, 22, 26, '#E9B48A') + eyes(64, 11) + dot(56, 78, 2, INK) + dot(64, 78, 2, INK) + grin(88, 8) },
    { id: 'sloth', kind: '나무늘보', name: '느릿', cut: head('#C9B091', 42, 38, 68), torn: oval(60, 70, 32, 26, '#F3E6D2') + ell(44, 64, 11, 6, '#7A5A44', 20) + eyes(63, 15) + nose(76, 6, 4) + smile(84) },
    { id: 'kangaroo', kind: '캥거루', name: '깡깡', cut: ell(38, 28, 9, 22, '#C99B72', -18) + head('#D9A877', 36, 36, 70), torn: ell(38, 28, 4, 14, '#F2D3B6', -18) + oval(60, 88, 18, 12, '#F2D3B6') + nose(83, 5, 4) + eyes(66, 14) + smile(90) },
    { id: 'polarbear', kind: '북극곰', name: '눈송이', rank: 'rare', cut: circ(28, 32, 14, '#EDEBF2') + head('#FFFDF9'), torn: circ(28, 32, 7, '#E3DDEA') + oval(60, 82, 18, 13, '#F6F1EA') + eyes(62) + nose(76) + smile(82) },
    { id: 'arcticfox', kind: '북극여우', name: '서리', rank: 'rare', cut: mirror('M20 46 L26 8 L52 34Z', '#EDEBF2') + head('#FFFDF9'), torn: mirror('M28 38 L30 18 L44 32Z', '#C3DFF2') + eyes(62) + nose(80, 5, 4) + cheeks(78, 30, '#C3DFF2') },
    { id: 'wolf', kind: '늑대', name: '아우', cut: pe('#7E8794').cut + head('#8E97A3'), torn: pe(0, '#C9CED6').torn + `<path d="M60 58 C48 70 30 76 32 90 C40 104 80 104 88 90 C90 76 72 70 60 58Z" fill="#E8EAEE"/>` + eyes(60) + nose(80, 6, 4.5) },
    { id: 'cheetah', kind: '치타', name: '번개', rank: 'rare', cut: circ(28, 36, 10, '#E9B65A') + head('#F2C46B'), torn: dots([[40, 42, 2.6], [56, 36, 2.6], [74, 40, 2.6], [86, 52, 2.6], [32, 56, 2.6], [88, 70, 2.4]], INK) + oval(60, 86, 16, 11, '#FFF8EF') + eyes(62) + nose(80, 5, 4) + smirror('M44 68 q-2 8 4 14', INK, 3) },
    { id: 'leopard', kind: '표범', name: '점박이', rank: 'rare', cut: circ(28, 34, 11, '#E6A54E') + head('#F0B45E'), torn: rings([[40, 44, 4], [58, 36, 4], [78, 42, 4], [88, 60, 3.5], [32, 62, 3.5]], '#8A6248') + oval(60, 84, 17, 12, '#FFF8EF') + eyes(62) + nose(78, 5, 4) },
    { id: 'snowleopard', kind: '눈표범', name: '설이', rank: 'legend', cut: circ(28, 34, 11, '#D9D9E0') + head('#EDEDF2'), torn: rings([[40, 44, 4], [58, 36, 4], [78, 42, 4], [88, 60, 3.5], [32, 62, 3.5]], '#8E8590') + oval(60, 84, 17, 12, '#FFFDF9') + eye(45, 62) + eye(75, 62) + circ(46, 60, 1.8, '#9FD3F0') + nose(78, 5, 4, '#E8A0A8') },
    { id: 'skunk', kind: '스컹크', name: '향기', cut: circ(30, 36, 10, '#4A4250') + head('#4A4250'), torn: `<path d="M60 26 C52 40 52 60 56 74 L64 74 C68 60 68 40 60 26Z" fill="#FFFDF9"/>` + oval(60, 84, 16, 11, '#6E6578') + eyes(62, 17) + circ(42, 60, 2, '#FFFDF9') + nose(80, 5, 4, '#F09C92') },
    { id: 'badger', kind: '오소리', name: '소리', cut: circ(28, 46, 8, '#4A4250') + head('#FFFDF9', 40, 38, 68), torn: `<path d="M38 34 C32 50 36 72 46 90 L52 88 C46 70 44 50 48 32Z" fill="#4A4250"/><path d="M82 34 C88 50 84 72 74 90 L68 88 C74 70 76 50 72 32Z" fill="#4A4250"/>` + eyes(64, 17) + circ(43, 62, 1.8, '#FFFDF9') + nose(84, 6, 4.5) },
    { id: 'weasel', kind: '족제비', name: '날쌘이', cut: circ(30, 40, 9, '#A06E4C') + head('#B07A55', 36, 40, 68), torn: oval(60, 88, 22, 16, '#FFF8EF') + eyes(62, 14) + nose(80, 5, 4) + smile(86) },
    { id: 'beaver', kind: '비버', name: '뚝딱이', cut: circ(28, 36, 9, '#86593F') + head('#9C6B4E'), torn: oval(60, 82, 20, 13, '#D9B48A') + nose(74, 7, 5) + eyes(60) + `<rect x="54" y="84" width="6" height="11" rx="1.5" fill="#FFFDF9" stroke="${INK}" stroke-width="1.4"/><rect x="60" y="84" width="6" height="11" rx="1.5" fill="#FFFDF9" stroke="${INK}" stroke-width="1.4"/>` },
    { id: 'seaotter', kind: '해달', name: '조개', cut: circ(24, 52, 7, '#A07A5C') + head('#B98C6A'), torn: oval(60, 70, 32, 28, '#F3E6D2') + eyes(62, 14) + nose(74, 7, 5) + smile(82), plain: whisk(78) },
    { id: 'seal', kind: '물범', name: '동글이', cut: head('#B8C4D0', 42, 40, 66), torn: dots([[36, 44, 3], [84, 50, 3.5], [74, 34, 2.4], [30, 70, 2.4]], '#8E9BA8') + oval(60, 82, 18, 12, '#D4DCE5') + eyes(60, 16) + nose(76, 5, 4) + dots([[50, 84, 1.6], [46, 88, 1.6], [70, 84, 1.6], [74, 88, 1.6]], INK) },
    { id: 'walrus', kind: '바다코끼리', name: '수염이', cut: head('#B98C6A', 42, 38, 64), torn: `<path d="M50 88 L48 114 L56 112 L56 90Z M70 88 L72 114 L64 112 L64 90Z" fill="#FFFDF9"/>` + oval(50, 82, 13, 11, '#D9B48A') + oval(70, 82, 13, 11, '#D9B48A') + nose(72, 6, 4) + eyes(56, 16) + dots([[46, 82, 1.6], [52, 86, 1.6], [68, 86, 1.6], [74, 82, 1.6]], INK) },
    { id: 'bat', kind: '박쥐', name: '밤톨', cut: `<path d="M20 70 L2 54 L8 80 L0 92 L22 86Z" fill="#6E5D7E"/><path d="M100 70 L118 54 L112 80 L120 92 L98 86Z" fill="#6E5D7E"/>` + mirror('M24 50 L22 8 L52 34Z', '#7E6B8F') + head('#8C7A9C', 38, 36, 70), torn: mirror('M30 42 L30 20 L44 34Z', '#E3C8F0') + eyes(66, 14) + nose(78, 4, 3) + `<path d="M52 84 l3 6 l3 -6Z M62 84 l3 6 l3 -6Z" fill="#FFFDF9"/>` },
    { id: 'mole', kind: '두더지', name: '땅굴이', cut: head('#5E5A60', 42, 38, 66), torn: `<ellipse cx="60" cy="80" rx="12" ry="9" fill="#F4A3B0"/>` + dot(46, 62, 3, INK) + dot(74, 62, 3, INK) + `<path d="M22 100 l6 -10 l4 10 l4 -10 l4 10Z M98 100 l-6 -10 l-4 10 l-4 -10 l-4 10Z" fill="#F4A3B0"/>` + cheeks(74, 26) },
    { id: 'chinchilla', kind: '친칠라', name: '솜뭉치', cut: circ(24, 34, 18, '#B9B9C2') + head('#CFCFD6', 40, 36, 70), torn: circ(24, 34, 10, '#F7C6C6') + eyes(68, 15, 1.15) + dot(60, 80, 3.5, '#F09C92') + cheeks(84, 26), plain: whisk(82) },
    { id: 'guineapig', kind: '기니피그', name: '뀨뀨', cut: ell(26, 44, 11, 8, '#C99B72', -20) + head('#FFF1DE', 42, 36, 68), torn: `<path d="M60 34 C40 30 20 44 20 66 L44 66 C48 50 54 40 60 34Z" fill="#E9A66B"/><path d="M60 34 C80 30 100 44 100 66 L80 66 C76 50 70 40 66 34Z" fill="#8A6248"/>` + eyes(64, 15) + dot(60, 78, 3.5, '#F09C92') + smile(83) },
    { id: 'meerkat', kind: '미어캣', name: '망보기', cut: circ(26, 58, 7, '#8A6248') + head('#E2C49A', 34, 42, 66), torn: ell(46, 60, 9, 11, '#8A6248', 15) + eyes(60, 14) + nose(84, 6, 4.5) + oval(60, 96, 12, 6, '#F2DFC2') },
    { id: 'capybara', kind: '카피바라', name: '느긋이', cut: circ(30, 34, 8, '#9C6B4E') + `<rect x="20" y="34" width="80" height="72" rx="30" fill="#B8875F"/>`, torn: oval(60, 90, 26, 14, '#9C6B4E') + oval(60, 86, 12, 5, INK) + shut(58, 16) },
    { id: 'armadillo', kind: '아르마딜로', name: '단단이', cut: `<path d="M12 74 C12 34 108 34 108 74Z" fill="#B9A7A0"/>` + head('#E9D3C4', 28, 30, 84), torn: line('M30 54 q30 -16 60 0 M22 66 q38 -18 76 0', '#8E7C74', 3.5) + circ(36, 66, 6, '#E9D3C4') + eyes(80, 11) + nose(98, 5, 4, '#D98C8C') },
    { id: 'anteater', kind: '개미핥기', name: '쭉쭉이', cut: circ(30, 40, 8, '#8E7C6E') + head('#B8A99A', 36, 32, 56) + `<path d="M50 76 L54 114 L66 114 L70 76Z" fill="#B8A99A"/>`, torn: dot(60, 112, 5, INK) + ell(40, 54, 10, 4, INK, 25) + eyes(54, 14) + cheeks(68, 26) },
    { id: 'platypus', kind: '오리너구리', name: '납작이', rank: 'legend', cut: head('#A87F5E', 40, 36, 60), torn: oval(60, 90, 30, 14, '#6E7A8A') + dot(54, 86, 2, INK) + dot(66, 86, 2, INK) + eyes(56, 16) + cheeks(70, 28) },
    { id: 'boar', kind: '멧돼지', name: '우당탕', cut: mirror('M26 40 L28 16 L46 30Z', '#6E5544') + head('#8A6A52', 40, 38, 68) + line('M50 30 l4 -10 M60 28 v-10 M70 30 l-4 -10', '#6E5544', 4), torn: oval(60, 82, 16, 12, '#C79A7E') + dot(55, 82, 2.6, INK) + dot(65, 82, 2.6, INK) + `<path d="M42 88 q-6 -4 -6 -14 l6 6Z M78 88 q6 -4 6 -14 l-6 6Z" fill="#FFFDF9"/>` + eyes(60, 16) },
    { id: 'fennec', kind: '사막여우', name: '모래', rank: 'rare', cut: mirror('M30 56 L10 4 L56 40Z', '#EBC49A') + head('#F2C9A0', 36, 34, 74), torn: mirror('M30 48 L18 14 L48 40Z', '#F7C6C6') + oval(60, 90, 16, 10, '#FFF8EF') + eyes(70, 13) + nose(86, 5, 3.6) },
    { id: 'wombat', kind: '웜뱃', name: '통통이', cut: circ(30, 38, 8, '#8E7C6E') + head('#A8988A', 44, 36, 70), torn: oval(60, 82, 16, 10, '#6E5D54') + eyes(64, 18) + cheeks(80, 32) + smile(92) },

    // 새 친구들
    { id: 'duck', kind: '오리', name: '꽥꽥이', cut: head('#FFFDF9', 40, 40, 64), torn: oval(60, 84, 22, 9, '#F4A261') + eyes(62, 15) + cheeks(76, 30), plain: line('M60 24 q-4 -12 6 -14', '#E3DDEA', 4) },
    { id: 'swan', kind: '백조', name: '하양이', cut: `<path d="M86 112 C96 80 70 70 66 54" stroke="#FFFDF9" stroke-width="18" fill="none" stroke-linecap="round"/>` + head('#FFFDF9', 26, 24, 44), torn: `<path d="M38 46 L58 40 L58 54Z" fill="#F4A261"/>` + dot(56, 47, 4, INK) + eye(66, 40, 0.8) + oval(70, 50, 5, 3, '#F09C92') },
    { id: 'flamingo', kind: '플라밍고', name: '분홍이', rank: 'legend', cut: `<path d="M74 114 C90 84 64 74 62 56" stroke="#F7A8BE" stroke-width="16" fill="none" stroke-linecap="round"/>` + head('#F7B2C4', 28, 26, 44), torn: `<path d="M40 46 Q32 54 38 66 L46 60 Q44 54 50 50Z" fill="#FFFDF9"/><path d="M38 66 L46 60 L44 70Z" fill="${INK}"/>` + eye(66, 40, 0.8) + oval(72, 50, 5, 3, '#F09C92') },
    { id: 'parrot', kind: '앵무새', name: '말순이', rank: 'rare', cut: head('#8FD18A', 40, 40, 66), torn: `<path d="M24 50 C30 26 90 26 96 50 C80 40 40 40 24 50Z" fill="#E5574F"/>` + circ(42, 62, 11, '#FFFDF9') + circ(42, 62, 4.5, INK) + `<path d="M50 72 C50 64 70 64 70 72 C70 86 60 94 56 90 C62 86 62 80 58 78Z" fill="#F8DB9A"/>` },
    { id: 'eagle', kind: '독수리', name: '날개', rank: 'rare', cut: `<path d="M10 120 C10 90 30 84 60 84 C90 84 110 90 110 120Z" fill="#8A6248"/>` + head('#FFFDF9', 38, 36, 56), torn: `<path d="M50 62 C50 54 72 52 74 62 C74 74 66 82 60 80 C64 74 62 70 56 70Z" fill="#F2C14E"/>` + eye(46, 52) + eye(74, 52) + line('M38 44 L52 48 M82 44 L68 48', INK, 3.5) },
    { id: 'sparrow', kind: '참새', name: '짹짹이', cut: head('#C99B72', 40, 40, 66), torn: `<path d="M24 56 C26 30 94 30 96 56 C82 46 38 46 24 56Z" fill="#8A6248"/>` + ell(34, 76, 12, 10, '#FFFDF9') + oval(60, 92, 10, 6, INK) + beakDown(INK, 72, 6, 8) + eyes(64, 15) },
    { id: 'magpie', kind: '까치', name: '까까', cut: head('#4A4250', 40, 40, 66), torn: `<path d="M26 84 C34 106 86 106 94 84 C80 92 40 92 26 84Z" fill="#FFFDF9"/>` + ell(36, 50, 10, 4, '#7EA6D8', 20) + beakDown('#2F2A33', 70, 7, 11) + circ(44, 62, 7, '#FFFDF9') + circ(44, 62, 4, INK) },
    { id: 'pigeon', kind: '비둘기', name: '구구', cut: head('#AEB4C2', 40, 40, 64), torn: `<path d="M22 86 C30 104 90 104 98 86 C80 96 40 96 22 86Z" fill="#8FC9A8"/><path d="M26 94 C40 108 80 108 94 94 C80 102 40 102 26 94Z" fill="#B19CD9"/>` + beakDown('#5E5A60', 70, 6, 9) + circ(44, 60, 6, '#F4A261') + circ(44, 60, 3.4, INK) },
    { id: 'peacock', kind: '공작', name: '화려', rank: 'legend', cut: Array.from({ length: 9 }, (_, k) => { const a = Math.PI + k * Math.PI / 8; const x = (60 + 50 * Math.cos(a)).toFixed(1), y = (78 + 50 * Math.sin(a)).toFixed(1); return `<circle cx="${x}" cy="${y}" r="14" fill="#7FC8A9"/>`; }).join('') + head('#4F86C6', 28, 30, 80), torn: Array.from({ length: 9 }, (_, k) => { const a = Math.PI + k * Math.PI / 8; const x = (60 + 50 * Math.cos(a)).toFixed(1), y = (78 + 50 * Math.sin(a)).toFixed(1); return `<circle cx="${x}" cy="${y}" r="7" fill="#3E6FB0"/><circle cx="${x}" cy="${y}" r="3.5" fill="#F2C14E"/>`; }).join('') + beakDown('#F2C14E', 86, 5, 8) + eyes(78, 11) + cheeks(90, 20), plain: line('M60 50 v-10 M54 52 l-4 -9 M66 52 l4 -9', '#3E6FB0', 2.5) + dots([[60, 39, 3], [50, 42, 3], [70, 42, 3]], '#3E6FB0') },
    { id: 'rooster', kind: '닭', name: '꼬꼬', cut: [[46, 30], [58, 24], [70, 30]].map(([x, y]) => dot(x, y, 10, '#E5574F')).join('') + head('#FFFDF9', 38, 40, 68), torn: beakDown('#F2C14E', 70, 8, 11) + oval(60, 90, 6, 9, '#E5574F') + eyes(62, 15) + cheeks(78, 26) },
    { id: 'toucan', kind: '큰부리새', name: '부리부리', cut: head('#3E3A44', 38, 40, 58), torn: oval(60, 54, 24, 20, '#FFF1C9') + `<path d="M40 72 C40 60 80 60 84 72 C82 98 60 112 52 108 C58 96 50 80 40 72Z" fill="#F4A261"/><path d="M52 108 C58 96 50 80 40 72 C46 86 50 98 52 108Z" fill="#E5574F"/>` + eyes(52, 12) + circ(48, 52, 1.6, '#FFFDF9') },
    { id: 'kiwi', kind: '키위새', name: '키키', rank: 'rare', cut: head('#A87F5E', 46, 40, 70), torn: line('M60 72 Q60 98 74 112', '#E9CBA4', 5) + eyes(62, 14) + cheeks(76, 26) + line('M30 52 l6 4 M90 52 l-6 4 M40 96 l4 -4 M80 96 l-4 -4', '#8A6248', 2.5) },
    { id: 'hummingbird', kind: '벌새', name: '붕붕', cut: ell(20, 56, 18, 8, '#BFE3CC', -30) + head('#7FC8A9', 32, 32, 64), torn: `<path d="M56 74 L64 74 L60 116Z" fill="${INK}"/>` + oval(60, 84, 16, 10, '#E5574F') + eyes(60, 12) },
    { id: 'woodpecker', kind: '딱따구리', name: '딱딱이', cut: head('#FFFDF9', 38, 40, 68), torn: `<path d="M26 52 C26 26 94 26 94 52 C80 42 40 42 26 52Z" fill="#E5574F"/>` + ell(30, 70, 8, 16, INK) + `<path d="M50 72 L70 72 L60 96Z" fill="#8E8590"/>` + eyes(62, 15) },

    // 물가와 땅 위의 비늘 친구들
    { id: 'turtle', kind: '거북이', name: '느림보', cut: `<path d="M10 74 C10 24 110 24 110 74Z" fill="#6FAE6E"/>` + head('#BFE3A8', 26, 24, 88), torn: `<path d="M44 40 L60 32 L76 40 L72 58 L48 58Z" fill="#8FC98A"/>` + `<path d="M22 64 L36 44 L44 58Z M98 64 L84 44 L76 58Z" fill="#8FC98A"/>` + eyes(84, 10) + cheeks(94, 18) + smile(96) },
    { id: 'croc', kind: '악어', name: '쩍쩍이', cut: circ(40, 34, 12, '#6FAE6E') + head('#7FB77E', 40, 30, 58) + `<rect x="28" y="70" width="64" height="40" rx="18" fill="#7FB77E"/>`, torn: circ(40, 32, 6, '#FFFDF9') + circ(40, 33, 3, INK) + `<path d="M34 92 l5 -7 l5 7 l5 -7 l5 7 l5 -7 l5 7 l5 -7 l5 7 l5 -7 l5 7Z" fill="#FFFDF9"/>` + dot(52, 78, 2.6, INK) + dot(68, 78, 2.6, INK) },
    { id: 'chameleon', kind: '카멜레온', name: '변신이', rank: 'rare', cut: `<path d="M24 60 C20 20 70 14 86 30 C96 40 104 60 100 78 C90 100 40 104 28 84Z" fill="#9AD18B"/>`, torn: line('M40 40 q20 -12 40 0', '#B19CD9', 5) + line('M34 56 q26 -10 52 0', '#B19CD9', 5) + dot(48, 66, 13, '#7FB77E') + dot(48, 66, 6, INK) + dot(50, 64, 2, '#FFFDF9') + grin(86, 14), plain: line('M26 96 q-12 8 -6 18 q8 6 12 -2', '#7FB77E', 5) },
    { id: 'snake', kind: '뱀', name: '스르르', cut: oval(60, 98, 46, 16, '#8FD18A') + oval(60, 80, 34, 14, '#9AD99A') + head('#8FD18A', 26, 22, 50), torn: dots([[28, 98, 3], [44, 104, 3], [76, 104, 3], [92, 98, 3], [42, 82, 2.6], [78, 82, 2.6]], '#5E9E5E') + eyes(48, 10) + cheeks(58, 18), plain: line('M60 64 v12 l-4 5 M60 76 l4 5', '#E5574F', 2.4) },
    { id: 'axolotl', kind: '우파루파', name: '우파', rank: 'legend', cut: ell(20, 50, 12, 5, '#F09CB0', -30) + ell(16, 64, 12, 5, '#F09CB0', 0) + ell(20, 78, 12, 5, '#F09CB0', 30) + head('#F7C6D3', 38, 32, 66), torn: dot(46, 60, 5, INK) + dot(74, 60, 5, INK) + grin(76, 10) + cheeks(74, 26, '#F09CB0') },

    // 바다 친구들
    { id: 'dolphin', kind: '돌고래', name: '돌돌이', rank: 'rare', cut: `<path d="M56 20 L70 4 L72 26Z" fill="#7FB7E0"/>` + head('#8EC5E8', 40, 38, 58) + oval(60, 96, 16, 12, '#8EC5E8'), torn: oval(60, 76, 28, 18, '#DCEEF9') + oval(60, 98, 9, 6, '#DCEEF9') + eyes(56, 16) + grin(88, 8) },
    { id: 'whale', kind: '고래', name: '푸푸', rank: 'rare', cut: `<path d="M98 70 L118 54 L116 86Z" fill="#6C8EBF"/>` + oval(56, 72, 46, 34, '#6C8EBF'), torn: `<path d="M14 80 C30 104 80 108 100 84 C80 94 30 94 14 80Z" fill="#C9DAF0"/>` + line('M24 84 h70 M28 92 h62', '#A8BEE0', 2) + eye(36, 64) + cheeks(76, 18), plain: line('M50 36 q-2 -16 -12 -22 M50 36 q2 -18 12 -24 M50 36 v-26', '#8EC5E8', 4) },
    { id: 'orca', kind: '범고래', name: '흑백이', rank: 'legend', cut: `<path d="M54 30 L66 4 L72 32Z" fill="#3E3A44"/>` + oval(56, 70, 46, 36, '#3E3A44'), torn: oval(34, 56, 11, 6, '#FFFDF9', -15) + `<path d="M14 80 C30 106 84 108 100 84 C80 96 30 96 14 80Z" fill="#FFFDF9"/>` + eye(42, 66, 0.8) + cheeks(80, 22) },
    { id: 'shark', kind: '상어', name: '뚜루', cut: `<path d="M48 34 L62 2 L74 34Z" fill="#8E9BA8"/>` + head('#9FADBA', 46, 36, 66), torn: `<path d="M22 80 C30 104 90 104 98 80 C80 90 40 90 22 80Z" fill="#FFFDF9"/>` + `<path d="M36 84 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6Z" fill="#FFFDF9" stroke="${INK}" stroke-width="1.4"/>` + eyes(60, 18, 0.9) },
    { id: 'octopus', kind: '문어', name: '여덟이', rank: 'rare', cut: [24, 40, 56, 72, 88].map((x, k) => `<path d="M${x} 74 q${k % 2 ? 6 : -6} 20 ${k % 2 ? -2 : 2} 36" stroke="#F09CB0" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('') + head('#F7B2C4', 40, 38, 52), torn: dots([[40, 30, 4], [80, 34, 3], [66, 22, 2.6]], '#F09CB0') + eyes(56, 14) + cheeks(68, 26) + smile(70) },
    { id: 'jelly', kind: '해파리', name: '말랑이', cut: `<path d="M16 64 C16 14 104 14 104 64 Q93 72 82 64 Q71 72 60 64 Q49 72 38 64 Q27 72 16 64Z" fill="#D6C5EE"/>`, torn: oval(60, 34, 22, 10, '#ECE2F8') + eyes(50, 14) + cheeks(58, 26), plain: [30, 46, 60, 74, 90].map((x, k) => line(`M${x} 72 q${k % 2 ? 6 : -6} 12 0 22 q${k % 2 ? -6 : 6} 10 0 20`, '#B19CD9', 3)).join('') },
    { id: 'crab', kind: '게', name: '집게', cut: circ(20, 34, 14, '#E5574F') + oval(60, 78, 44, 28, '#EE7A6A'), torn: mirror('M14 34 L26 30 L20 22Z', '#FBE6DE') + smirror('M44 56 v-20 M18 82 l-12 6 M20 94 l-12 10', '#E5574F', 5) + circ(44, 34, 6, '#FFFDF9') + circ(44, 34, 3, INK) + smile(84) + cheeks(80, 26, '#F7C6C6') },
    { id: 'starfish', kind: '불가사리', name: '반짝이', cut: `<path d="M60 6 L74 44 L114 46 L82 70 L94 110 L60 86 L26 110 L38 70 L6 46 L46 44Z" fill="#F4A261"/>`, torn: dots([[60, 26, 2.6], [96, 52, 2.6], [84, 96, 2.6], [36, 96, 2.6], [24, 52, 2.6]], '#FFF1C9') + eyes(60, 9) + smile(72) },
    { id: 'seahorse', kind: '해마', name: '꼬불이', rank: 'legend', cut: `<path d="M44 22 C70 10 88 30 80 46 C74 58 62 60 66 74 C70 88 84 90 80 104 C76 116 58 116 56 104 C60 108 68 106 66 98 C62 90 48 88 48 70 C48 58 60 52 58 42 L30 46 L32 36Z" fill="#F8D06B"/>` + mirror('M50 22 L52 10 L58 20Z', '#F2B84A'), torn: line('M58 66 q8 4 12 0 M56 78 q8 4 12 0 M60 90 q8 4 10 0', '#E2A63C', 3) + eye(62, 32, 0.9) + oval(70, 40, 5, 3, '#F09C92') },
    { id: 'puffer', kind: '복어', name: '빵빵이', cut: Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; const x = (60 + 50 * Math.cos(a)).toFixed(1), y = (62 + 50 * Math.sin(a)).toFixed(1); const x1 = (60 + 38 * Math.cos(a - 0.2)).toFixed(1), y1 = (62 + 38 * Math.sin(a - 0.2)).toFixed(1); const x2 = (60 + 38 * Math.cos(a + 0.2)).toFixed(1), y2 = (62 + 38 * Math.sin(a + 0.2)).toFixed(1); return `<path d="M${x1} ${y1} L${x} ${y} L${x2} ${y2}Z" fill="#E9C25A"/>`; }).join('') + head('#F8DB7A', 42, 42, 62), torn: oval(60, 82, 28, 16, '#FFF6D8') + eyes(54, 15) + oval(60, 76, 7, 5, '#E5926A') + cheeks(68, 28) },
    { id: 'goldfish', kind: '금붕어', name: '금순이', cut: fishBody('#F4A261', '#F7C19A'), torn: `<path d="M44 34 Q56 20 66 36Z" fill="#F7C19A"/>` + eye(32, 58) + dot(30, 56, 1.8, '#FFFDF9') + oval(18, 70, 4, 3, '#E5574F') },
    { id: 'clownfish', kind: '흰동가리', name: '줄줄이', cut: fishBody('#F4935A'), torn: `<path d="M38 36 C32 50 32 78 38 92 L48 92 C42 78 42 50 48 36Z M64 34 C58 50 58 78 64 94 L74 94 C68 78 68 50 74 34Z" fill="#FFFDF9" stroke="${INK}" stroke-width="1.6"/>` + eye(26, 58) + line('M14 72 q4 4 8 0', INK, 2.6) },

    // 작은 곤충 친구들
    { id: 'bee', kind: '꿀벌', name: '윙윙이', cut: ell(30, 38, 18, 12, '#EAF4FB', -30) + oval(60, 72, 40, 36, '#F8D06B'), torn: `<path d="M24 72 h72 v10 h-72Z M28 92 h64 v9 h-64Z" fill="${INK}" opacity=".85"/>` + eyes(58, 14) + cheeks(66, 26), plain: smirror('M50 40 q-4 -16 -12 -22', INK, 2.6) + circ(38, 18, 3.5, INK) },
    { id: 'ladybug', kind: '무당벌레', name: '점순이', cut: oval(60, 72, 46, 38, '#E5574F') + `<path d="M28 40 C34 18 86 18 92 40 C80 34 40 34 28 40Z" fill="#3E3A44"/>`, torn: dots([[40, 58, 7], [80, 58, 7], [36, 88, 6], [84, 88, 6], [60, 98, 6]], '#3E3A44') + line('M60 38 v72', '#3E3A44', 2.4) + circ(44, 30, 4, '#FFFDF9') + circ(44, 30, 2, INK), plain: smirror('M50 22 q-4 -10 -12 -14', INK, 2.4) },
    { id: 'butterfly', kind: '나비', name: '팔랑이', rank: 'rare', cut: ell(32, 40, 26, 22, '#F7B2C4', -20) + ell(36, 84, 20, 18, '#C3DFF2', 20), torn: ell(30, 40, 11, 9, '#FFFDF9', -20) + ell(36, 84, 8, 7, '#FFFDF9', 20) + oval(60, 62, 7, 34, INK) + dot(60, 30, 9, INK) + circ(57, 29, 1.8, '#FFFDF9'), plain: smirror('M56 24 q-6 -12 -14 -16', INK, 2.4) },
    { id: 'snail', kind: '달팽이', name: '달달이', cut: `<path d="M8 104 C8 92 30 88 60 90 L112 92 C116 104 104 108 80 108 L20 108Z" fill="#F2D9BE"/>` + dot(62, 60, 34, '#D9A06B'), torn: line('M62 60 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0 a22 22 0 1 1 -44 0', '#A87F5E', 3.5) + eye(100, 80, 0.7) + oval(106, 90, 4, 3, '#F09C92'), plain: line('M98 92 l-4 -22 M106 92 l4 -22', '#C99B72', 3) + dot(94, 70, 3, '#C99B72') + dot(110, 70, 3, '#C99B72') },
    { id: 'ant', kind: '개미', name: '영차', cut: dot(60, 46, 26, '#8A5A44') + oval(60, 82, 16, 12, '#8A5A44') + oval(60, 106, 22, 14, '#8A5A44'), torn: eyes(44, 10) + cheeks(54, 18) + smile(56), plain: smirror('M50 22 q-6 -12 -16 -12', INK, 3) + smirror('M44 82 l-18 -8 M44 88 l-20 4 M42 96 l-16 14', INK, 3) },
  ];
  LV1.forEach(f => { f.lv = 1; f.rank = f.rank || 'common'; });
  LV2.forEach(f => { f.lv = 2; f.rank = f.rank || 'common'; });
  const FRIENDS = LV1.concat(LV2);

  function svg(f, size, label) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg class="friend" viewBox="0 0 120 120" ${size ? `width="${size}" height="${size}"` : ''} ${a11y}><g filter="url(#cut)">${f.cut}</g><g filter="url(#torn)">${f.torn}</g>${f.plain || ''}</svg>`;
  }

  /* ---------------- 별 지갑과 도감 ---------------- */
  // 모은 별 = 모든 놀이의 stars.* 합, 쓴 별은 따로 센다
  const earned = () => App.store.keys('stars.').reduce((t, k) => t + (Number(App.store.get(k, 0)) || 0), 0);
  const spent = () => App.store.get('spentStars', 0);
  const wallet = () => Math.max(0, earned() - spent());
  // 친구마다 몇 번 만났는지 { id: 횟수 }. 예전 기록(friends 배열)도 읽는다
  function counts() {
    const c = App.store.get('friendCounts', null);
    const out = c && typeof c === 'object' && !Array.isArray(c) ? Object.assign({}, c) : {};
    const old = App.store.get('friends', []);
    if (Array.isArray(old)) old.forEach(id => { if (!out[id]) out[id] = 1; });
    return out;
  }
  const owned = () => Object.keys(counts()).filter(id => counts()[id] > 0);
  const level = () => (LV1.every(f => counts()[f.id] > 0) ? 2 : 1);

  function resetStars() {
    App.store.keys('stars.').forEach(k => App.store.remove(k));
    App.store.remove('spentStars');
  }
  function resetFriends() { App.store.remove('friends'); App.store.remove('friendCounts'); }
  const summary = () => {
    const c = counts();
    return {
      earned: earned(), spent: spent(), wallet: wallet(), owned: FRIENDS.filter(f => c[f.id] > 0).length, total: FRIENDS.length, level: level(),
      lv1: LV1.filter(f => c[f.id] > 0).length, lv2: LV2.filter(f => c[f.id] > 0).length,
    };
  };

  // 등급을 확률로 먼저 정하고, 그 등급 안에서 하나를 고른다. 고를 친구가 없는 등급은 빼고 다시 나눈다
  function draw(pool) {
    const c = counts();
    // 전설은 아직 없는 친구만 후보 → 전설은 절대 겹치지 않는다
    const byRank = r => pool.filter(f => f.rank === r && (r !== 'legend' || !(c[f.id] > 0)));
    const ranks = Object.keys(RANKS).filter(r => byRank(r).length);
    const sum = ranks.reduce((t, r) => t + RANKS[r].odds, 0);
    let x = Math.random() * sum;
    let rank = ranks[ranks.length - 1];
    for (const r of ranks) { if ((x -= RANKS[r].odds) < 0) { rank = r; break; } }
    const list = byRank(rank);
    // 레어는 아직 없는 친구가 5배 더 잘 나온다 (레어 중복을 줄이기)
    const weight = f => (rank === 'rare' && !(c[f.id] > 0) ? RARE_NEW_WEIGHT : 1);
    let y = Math.random() * list.reduce((t, f) => t + weight(f), 0);
    for (const f of list) { if ((y -= weight(f)) < 0) return f; }
    return list[list.length - 1];
  }
  const RARE_NEW_WEIGHT = 5;

  /* ---------------- 뽑기 화면 ---------------- */
  let tab = null;
  function screen(justGot) {
    const app = document.getElementById('app');
    const c = counts();
    const lv = level();
    if (!tab || (tab === 2 && lv < 2)) tab = lv;
    const w = wallet();
    const lv1Left = LV1.filter(f => !(c[f.id] > 0));
    const canPull = w >= COST;
    const capsules = lv === 2 ? ['#E3C8F0', '#C3DFF2', '#F2C14E', '#B19CD9', '#BFE3CC', '#F7C6C6'] : ['#F4B183', '#C3DFF2', '#F7C6C6', '#F8DB9A', '#BFE3CC', '#E3C8F0'];
    const balls = [[42, 58], [62, 50], [80, 60], [50, 76], [70, 76], [36, 92], [58, 94], [80, 92]]
      .map(([x, y], k) => `<g transform="translate(${x} ${y})"><circle r="11" fill="${capsules[k % capsules.length]}"/><path d="M-11 0 h22" stroke="#FFFBF5" stroke-width="2"/></g>`).join('');
    const list = tab === 1 ? LV1 : LV2;
    const got = list.filter(f => c[f.id] > 0).length;
    const msg = w < COST ? `별 ${COST - w}개를 더 모으면 뽑을 수 있어요. 놀이에서 한 번에 맞히면 별을 받아요!`
      : lv === 1 ? `손잡이를 돌려 볼까? 레벨 1 친구가 ${lv1Left.length}마리 남았어요.`
        : '레벨 2! 이미 만난 친구가 또 나올 수도 있어요.';

    app.innerHTML = `
      ${App.ui.topbar({ back: () => App.go('home'), title: '동물 친구 뽑기', extra: `<div class="wallet" aria-label="쓸 수 있는 별 ${w}개">${art.star(30)}<b>${w}</b></div>` })}
      <section class="gacha">
        <div class="machine-side">
          <span class="lv-badge lv${lv}">레벨 ${lv}</span>
          <svg class="machine" id="machine" viewBox="0 0 120 170" role="img" aria-label="캡슐 뽑기 기계">
            <g filter="url(#cut)">
              <rect x="18" y="104" width="84" height="58" rx="10" fill="${lv === 2 ? '#B19CD9' : '#F4B183'}"/>
              <circle cx="60" cy="72" r="44" fill="#FFFDF9" opacity=".9"/>
            </g>
            ${balls}
            <circle cx="60" cy="72" r="44" fill="none" stroke="${INK}" stroke-width="2.5" opacity=".35"/>
            <rect x="44" y="134" width="32" height="20" rx="5" fill="${INK}" opacity=".8"/>
            <g class="knob" id="knob"><circle cx="86" cy="124" r="10" fill="#F8DB9A" stroke="${INK}" stroke-width="2"/><rect x="84" y="116" width="4" height="16" rx="2" fill="${INK}"/></g>
          </svg>
          <div class="capsule-out" id="out"></div>
          <button class="btn apricot" id="pull" ${canPull ? '' : 'disabled'} style="min-width:220px;min-height:64px;font-size:24px">${art.star(28)} ${COST}개로 뽑기</button>
          <p class="hint" style="text-align:center;font-size:16px">${msg}</p>
          <p class="odds">${Object.values(RANKS).map(r => `<span><i style="background:${r.color}"></i>${r.label} ${r.odds}%</span>`).join('')}</p>
        </div>
        <div class="book">
          <div class="book-tabs" role="tablist">
            <button role="tab" data-tab="1" aria-selected="${tab === 1}">레벨 1 <small>${LV1.filter(f => c[f.id] > 0).length}/${LV1.length}</small></button>
            <button role="tab" data-tab="2" aria-selected="${tab === 2}" ${lv < 2 ? 'disabled' : ''}>${lv < 2 ? art.icon('lock', 18) : ''}레벨 2 <small>${LV2.filter(f => c[f.id] > 0).length}/${LV2.length}</small></button>
          </div>
          <h2>친구 도감 <span>${got} / ${list.length}</span></h2>
          ${tab === 2 && lv < 2 ? '' : `
          <div class="book-grid">
            ${list.map(f => c[f.id] > 0
              ? `<div class="card r-${f.rank} ${justGot === f.id ? 'new' : ''}">${f.rank !== 'common' ? `<em class="rank">${RANKS[f.rank].label}</em>` : ''}${c[f.id] > 1 ? `<b class="cnt">×${c[f.id]}</b>` : ''}${svg(f, null, `${f.kind} ${f.name}`)}<span>${f.kind} ${f.name}</span></div>`
              : `<div class="card locked r-${f.rank}">${f.rank !== 'common' ? `<em class="rank">${RANKS[f.rank].label}</em>` : ''}${svg(f, null)}<span>?</span></div>`).join('')}
          </div>`}
          ${lv < 2 ? '<p class="hint" style="margin-top:10px">레벨 1 친구 20마리를 모두 모으면 레벨 2 친구 80마리가 열려요!</p>' : ''}
        </div>
      </section>`;

    App.sound.speak(w >= COST ? `별이 ${w}개 있어! 친구를 뽑아 볼까?` : `별을 ${COST - w}개 더 모으면 친구를 뽑을 수 있어!`);
    app.querySelector('#pull').addEventListener('click', pull);
    app.querySelectorAll('.book-tabs button').forEach(b => b.addEventListener('click', () => { tab = +b.dataset.tab; App.sound.tap(); screen(); }));
  }

  function pull() {
    if (wallet() < COST) return;
    const lv = level();
    const c = counts();
    // 레벨 1: 아직 없는 친구 중에서, 레벨 2: 80마리 모두 중에서 (또 나올 수 있음)
    const pool = lv === 1 ? LV1.filter(f => !(c[f.id] > 0)) : LV2;
    const f = draw(pool);
    const before = c[f.id] || 0;
    c[f.id] = before + 1;
    // 먼저 저장해서, 캡슐을 열기 전에 나가도 친구는 남는다
    App.store.set('spentStars', spent() + COST);
    App.store.set('friendCounts', c);
    App.store.remove('friends');
    const unlocked = lv === 1 && level() === 2;

    const app = document.getElementById('app');
    app.querySelector('#pull').disabled = true;
    app.querySelector('#knob').classList.add('turn');
    app.querySelector('#machine').classList.add('shake');
    App.sound.tap();
    const color = f.rank === 'legend' ? '#F2C14E' : f.rank === 'rare' ? '#B19CD9' : ['#F4B183', '#C3DFF2', '#F7C6C6', '#BFE3CC'][Math.floor(Math.random() * 4)];
    setTimeout(() => {
      const out = app.querySelector('#out');
      out.innerHTML = `
        <button class="capsule drop ${f.rank !== 'common' ? 'glow-' + f.rank : ''}" id="cap" aria-label="캡슐 열기">
          <span class="top" style="background:${color}"></span><span class="bottom"></span>
        </button>`;
      App.sound.ok();
      App.sound.speak(f.rank === 'legend' ? '우와! 반짝반짝 금색 캡슐이야! 눌러서 열어 봐!' : f.rank === 'rare' ? '보라색 캡슐이야! 눌러서 열어 봐!' : '캡슐이 나왔어! 눌러서 열어 봐!');
      out.querySelector('#cap').addEventListener('click', () => open(f, before + 1, unlocked), { once: true });
    }, 900);
  }

  function open(f, count, unlocked) {
    const app = document.getElementById('app');
    const cap = app.querySelector('#cap');
    cap.classList.remove('drop');
    cap.classList.add('opening');
    App.sound.cheer();
    const rank = RANKS[f.rank];
    setTimeout(() => {
      const layer = document.createElement('div');
      layer.className = 'reveal';
      const again = count > 1;
      layer.innerHTML = `
        <div class="reveal-card r-${f.rank}">
          <div class="rays"></div>
          ${f.rank !== 'common' ? `<span class="rank-big" style="background:${rank.color}">${rank.label}</span>` : ''}
          ${svg(f, null, `${f.kind} ${f.name}`)}
          <h2>${f.kind} <b>${f.name}</b></h2>
          <p>${again ? `또 만났어요! 이제 ${count}마리예요.` : '새 친구가 생겼어요!'}</p>
          ${unlocked ? '<p><b>레벨 1 친구를 모두 모았어요! 레벨 2가 열렸어요!</b></p>' : ''}
          <button class="btn apricot" id="ok" style="min-width:180px;min-height:60px;font-size:24px">도감에 넣기</button>
        </div>`;
      document.body.appendChild(layer);
      const who = `${f.kind} ${f.name}${App.hangul.josa(f.name, '이', '가')}`;
      App.sound.speak((f.rank === 'legend' ? '전설 친구! ' : f.rank === 'rare' ? '레어 친구! ' : '') + (again ? `${who} 또 나왔어!` : `와! ${who} 나왔어!`) + (unlocked ? ' 레벨 2가 열렸어!' : ''));
      layer.querySelector('#ok').addEventListener('click', () => { layer.remove(); if (unlocked) tab = 2; screen(f.id); });
    }, 500);
  }

  return { screen, wallet, svg, FRIENDS, RANKS, COST, summary, resetStars, resetFriends };
})();
