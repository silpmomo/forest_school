// 원고지 손글씨 인식 — Claude API를 이 기기에서 바로 호출한다.
// API 키는 부모님 방에서 입력하며 이 기기의 저장소에만 남는다.
App.recognize = (function () {
  const SDK_URL = 'https://esm.sh/@anthropic-ai/sdk';
  const COLS = 8;
  const CELL = 128;

  let sdkPromise = null;
  function loadSdk() {
    sdkPromise = sdkPromise || import(SDK_URL).then(m => m.default || m.Anthropic);
    return sdkPromise;
  }

  function enabled() {
    return !!App.store.get('apiKey', '');
  }

  // 칸들을 한 장의 PNG로: 흰 바탕, 연한 원고지 선, 검은 글씨
  function renderSheet(cells, count) {
    const rows = Math.ceil(count / COLS);
    const c = document.createElement('canvas');
    c.width = COLS * CELL;
    c.height = rows * CELL;
    const g = c.getContext('2d');
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#E8B4AA';
    g.lineWidth = 2;
    for (let k = 0; k < rows * COLS; k++) {
      const x = (k % COLS) * CELL, y = Math.floor(k / COLS) * CELL;
      g.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
      if (k < count) App.korean.drawStrokes(g, cells[k].strokes, x, y, CELL, '#111111');
    }
    return c.toDataURL('image/png').split(',')[1];
  }

  const SCHEMA = {
    type: 'object',
    properties: {
      cells: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            confident: { type: 'boolean' },
            candidates: { type: 'array', items: { type: 'string' } },
          },
          required: ['text', 'confident', 'candidates'],
          additionalProperties: false,
        },
      },
    },
    required: ['cells'],
    additionalProperties: false,
  };

  function prompt(count) {
    return [
      '이 이미지는 초등학교 1학년 아이가 원고지에 손가락으로 쓴 받아쓰기입니다.',
      `칸은 한 줄에 ${COLS}칸이고, 왼쪽에서 오른쪽, 위에서 아래 순서로 모두 ${count}칸을 읽으면 됩니다(그 뒤의 빈 칸은 무시).`,
      '각 칸에는 한글 한 글자, 문장부호(. , ? !) 하나, 또는 아무것도 없습니다.',
      '아이가 쓴 그대로 읽어 주세요. 맞춤법이 틀려 보여도 절대 고치지 마세요. 특히 받침(쌍받침 ㄲ ㅆ, 겹받침 ㄺ ㄼ ㄶ ㅀ ㅄ 등)은 보이는 그대로 적으세요.',
      '빈 칸은 text를 빈 문자열로 두세요.',
      '획이 애매해서 확실하지 않으면 confident를 false로 하고, 그럴듯한 글자 후보를 가능성 높은 순서로 최대 3개 candidates에 넣으세요(text도 후보 중 첫 번째). 확실하면 candidates는 빈 배열로 두세요.',
      `cells 배열은 정확히 ${count}개여야 합니다.`,
    ].join('\n');
  }

  // 한 칸에는 글자 하나만, 화면에 넣어도 안전한 문자만
  const clean = s => (s || '').replace(/[\s<>&"'`]/g, '').slice(0, 1);

  async function read(cells, count) {
    const apiKey = App.store.get('apiKey', '');
    const model = App.store.get('model', 'claude-opus-5-5');
    const Anthropic = await loadSdk();
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

    const response = await client.beta.messages.create({
      model,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: SCHEMA },
      },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: renderSheet(cells, count) } },
          { type: 'text', text: prompt(count) },
        ],
      }],
    });

    if (response.stop_reason === 'refusal') throw new Error('인식을 거절했어요.');
    const textBlock = response.content.find(b => b.type === 'text');
    if (!textBlock) throw new Error('인식 결과가 비어 있어요.');
    const parsed = JSON.parse(textBlock.text);
    const out = [];
    for (let k = 0; k < count; k++) {
      const r = parsed.cells[k] || { text: '', confident: false, candidates: [] };
      // 아무것도 안 쓴 칸은 인식 결과와 상관없이 빈칸
      if (!cells[k].strokes.length) out.push({ text: '', confident: true, candidates: [] });
      else out.push({ text: clean(r.text), confident: !!r.confident, candidates: (r.candidates || []).map(clean).filter(Boolean).slice(0, 3) });
    }
    return out;
  }

  return { enabled, read };
})();
