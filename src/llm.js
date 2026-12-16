// 大模型 API 接入：OpenAI 兼容接口（DeepSeek / 豆包 / 任意自定义）+ 提示词构造 + 走子解析
// 全程浏览器直连（这些服务端都允许 CORS）。API Key 只存在 localStorage 或内存，不上传。

import { SIZE, BLACK, WHITE, coordToName, nameToCoord, makesFive, idx, EMPTY } from './board.js';

export const PRESETS = {
  deepseek: {
    label: 'DeepSeek（官方）',
    baseUrl: 'https://api.deepseek.com/chat/completions',
    models: ['deepseek-v4-pro', 'deepseek-flash'],
    defaultModel: 'deepseek-v4-pro',
    note: '非思考模式直连（thinking disabled）：约 1 秒出招，稳定且强。',
  },
  custom: {
    label: '自定义（OpenAI 兼容）',
    baseUrl: '',
    models: [],
    defaultModel: '',
    note: '填写完整的 chat/completions 地址与模型名。',
  },
};

// ---------- 棋盘文本 ----------
// 12x12 大字版：每行 15 个位置（黑● 白○ 空＋）；坐标参考：上方 A-O，左侧 1-15
export function boardToText(board) {
  const rows = [];
  let head = '    ';
  for (let x = 0; x < SIZE; x++) head += String.fromCharCode(65 + x) + ' ';
  rows.push(head);
  for (let y = 0; y < SIZE; y++) {
    let line = String(y + 1).padStart(2, ' ') + ' ';
    for (let x = 0; x < SIZE; x++) {
      const v = board[idx(x, y)];
      line += v === BLACK ? '●' : v === WHITE ? '○' : '＋';
      line += ' ';
    }
    rows.push(line);
  }
  return rows.join('\n');
}

export function movesText(moves) {
  const b = moves.filter(m => m.p === BLACK).map(m => coordToName(m.x, m.y)).join(' ');
  const w = moves.filter(m => m.p === WHITE).map(m => coordToName(m.x, m.y)).join(' ');
  return { black: b, white: w };
}

// ---------- 提示词 ----------
export function buildPrompt(board, moves, myColor, opts = {}) {
  const aiName = myColor === BLACK ? '黑' : '白';
  const humanName = myColor === BLACK ? '白' : '黑';
  const last = moves.length ? moves[moves.length - 1] : null;
  const { black, white } = movesText(moves);
  const sys = [
    '你是一名五子棋职业棋手，正在和对手进行一盘认真的对局。规则：15×15 棋盘，黑先，任意一方先连成五子（横、竖、斜均可，无禁手）即获胜。',
    '坐标：列 A~O 对应从左到右，行 1~15 对应从上到下，例如 H8 是中央天元落点，A1 是左上角。',
    '你执' + aiName + '棋，对手执' + humanName + '棋。轮到你走。',
    '思考要求：你必须认真计算，绝不能放水或随意让子。优先检查：',
    '1）自己是否有一步成五的点，有则必走；2）对手是否有一成五点，有则必堵；3）自己能否走出活四/双四/四三/双活三的必胜杀，有则必走；',
    '4）对手是否形成活三、冲四或活四迹象，必须正确封堵；5）否则选择能形成双重威胁或限制对手的最佳点。',
    '回答格式：只输出你的落点坐标，形如 <move>H9</move>，不要在标签外写任何分析或其它内容。坐标必须在棋盘范围内且该点为空。',
  ].join('\n');

  const parts = [];
  parts.push('当前棋盘（●=' + aiName + '方 你的子，○=' + humanName + '方 对手的子，＋=空位）：');
  parts.push(boardToText(board));
  parts.push('');
  parts.push('对局记录：');
  parts.push('黑方棋子：' + (black || '（无）'));
  parts.push('白方棋子：' + (white || '（无）'));
  if (last) parts.push('对手上一手落在：' + coordToName(last.x, last.y) + '。');
  parts.push('现在轮到你执' + aiName + '棋，请给出你的落点。');
  return { system: sys, user: parts.join('\n') };
}

// ---------- 调用 ----------
// 返回 { text, reasoning, raw, ms, model }
export async function callLLM(cfg, signal) {
  const messages = [{ role: 'system', content: cfg.system }, { role: 'user', content: cfg.user }];
  const body = {
    model: cfg.model,
    messages,
    temperature: cfg.temperature ?? 0.2,
    max_tokens: cfg.maxTokens ?? 1600,
    stream: false,
  };
  if (cfg.extraBody) Object.assign(body, cfg.extraBody);
  const t0 = performance.now();
  const res = await fetch(cfg.baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let msg = 'HTTP ' + res.status;
    try { const j = await res.json(); if (j.error) msg += ': ' + (j.error.message || JSON.stringify(j.error)); } catch (e) {}
    throw new Error(msg);
  }
  const json = await res.json();
  const choice = json.choices && json.choices[0];
  if (!choice) throw new Error('API 返回为空');
  const m = choice.message || {};
  return {
    text: m.content || '',
    reasoning: m.reasoning_content || m.reasoning || '',
    finish: choice.finish_reason,
    usage: json.usage || null,
    ms: Math.round(performance.now() - t0),
    model: json.model || cfg.model,
  };
}

// ---------- 解析落点 ----------
// 从模型回答中提取坐标；返回 { x, y } 或 null
export function parseAnswer(text, reasoning, board) {
  const sources = [];
  // 优先 <move> 标签
  const tag = /<\s*move\s*>([^<]+)<\s*\/\s*move\s*>/i.exec(text || '');
  if (tag) sources.push(tag[1]);
  if (text) sources.push(text);
  if (reasoning) sources.push(reasoning);
  for (const src of sources) {
    // 找出所有候选坐标（字母+数字，或 字母,数字）
    const re = /\b([A-Oa-o])\s*[,，]?\s*(\d{1,2})\b/g;
    let m;
    const found = [];
    while ((m = re.exec(src))) found.push({ x: m[1].toUpperCase().charCodeAt(0) - 65, y: parseInt(m[2], 10) - 1 });
    for (const c of found) {
      if (c.x >= 0 && c.x < SIZE && c.y >= 0 && c.y < SIZE && board[idx(c.x, c.y)] === EMPTY) return c;
    }
  }
  // 最后一招：回答里只有一个数字 1-225 时
  const num = /\b(\d{1,3})\b/.exec(text || '');
  if (num) {
    const n = parseInt(num[1], 10);
    if (n >= 1 && n <= 225 && board[n - 1] === EMPTY) return { x: (n - 1) % 15, y: Math.floor((n - 1) / 15) };
  }
  return null;
}

// 判断某点对 AI 是否直接获胜 / 必须堵（用于校验模型回答是否明显失误）
export function tacticalHint(board, myColor) {
  const opp = 3 - myColor;
  const empties = [];
  for (let i = 0; i < 225; i++) if (board[i] === EMPTY) empties.push(i);
  const wins = [];
  for (const i of empties) { const x = i % 15, y = Math.floor(i / 15); if (makesFive(board, x, y, myColor)) wins.push({ x, y }); }
  const blocks = [];
  for (const i of empties) { const x = i % 15, y = Math.floor(i / 15); if (makesFive(board, x, y, opp)) blocks.push({ x, y }); }
  return { wins, blocks };
}
