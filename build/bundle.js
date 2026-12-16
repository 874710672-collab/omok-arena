// Auto-generated bundle (single-file classic script, no build tools needed).
// Built from src/*.js by tools_build.py
(function(){
'use strict';
var __defs = {}, __cache = {};
function __req(name){ var c = __cache[name]; if (c) return c; var d = __defs[name]; if (!d) throw new Error('module missing: ' + name); var ex = {}; __cache[name] = ex; d(ex); return ex; }
__defs['board.js'] = function(ex){
// 五子棋规则与棋盘工具（15x15，无禁手，连五或以上即胜）
// 棋盘坐标：col 0..14 = A..O，row 0..14 = 1..15

const SIZE = 15;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

function idx(x, y) { return y * SIZE + x; }
function inBoard(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }

function opponent(p) { return p === BLACK ? WHITE : BLACK; }

function coordToName(x, y) {
  return String.fromCharCode(65 + x) + (y + 1);
}

function nameToCoord(s) {
  const m = /^\s*([A-Oa-o])\s*[,，\s]?\s*(\d{1,2})\s*$/.exec(String(s || ''));
  if (!m) return null;
  const x = m[1].toUpperCase().charCodeAt(0) - 65;
  const y = parseInt(m[2], 10) - 1;
  if (!inBoard(x, y)) return null;
  return { x, y };
}

function createBoard() {
  return new Int8Array(SIZE * SIZE);
}

function cloneBoard(b) { return new Int8Array(b); }

function isFull(board) {
  for (let i = 0; i < board.length; i++) if (board[i] === EMPTY) return false;
  return true;
}

// 判断在 (x,y) 落 p 子后是否连五（含长连，无禁手）
function makesFive(board, x, y, p) {
  for (const [dx, dy] of DIRS) {
    let count = 1;
    for (let s = 1; s <= 4; s++) {
      const nx = x + dx * s, ny = y + dy * s;
      if (inBoard(nx, ny) && board[idx(nx, ny)] === p) count++; else break;
    }
    for (let s = 1; s <= 4; s++) {
      const nx = x - dx * s, ny = y - dy * s;
      if (inBoard(nx, ny) && board[idx(nx, ny)] === p) count++; else break;
    }
    if (count >= 5) return true;
  }
  return false;
}

// 找到包含 (x,y) 的胜利连线（用于高亮），返回坐标数组或 null
function winningLine(board, x, y, p) {
  for (const [dx, dy] of DIRS) {
    const line = [{ x, y }];
    for (let s = 1; s <= 4; s++) {
      const nx = x + dx * s, ny = y + dy * s;
      if (inBoard(nx, ny) && board[idx(nx, ny)] === p) line.push({ x: nx, y: ny }); else break;
    }
    for (let s = 1; s <= 4; s++) {
      const nx = x - dx * s, ny = y - dy * s;
      if (inBoard(nx, ny) && board[idx(nx, ny)] === p) line.unshift({ x: nx, y: ny }); else break;
    }
    if (line.length >= 5) return line;
  }
  return null;
}

// 候选落点：已有棋子周围 2 格内的空位
function neighborhood(board, radius = 2) {
  const seen = new Uint8Array(SIZE * SIZE);
  const out = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (board[idx(x, y)] === EMPTY) continue;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx, ny = y + dy;
          if (!inBoard(nx, ny) || board[idx(nx, ny)] !== EMPTY) continue;
          const i = idx(nx, ny);
          if (seen[i]) continue;
          seen[i] = 1;
          out.push({ x: nx, y: ny });
        }
      }
    }
  }
  return out;
}

// 从 0 开始的落子序列 -> 棋盘
function boardFromMoves(moves) {
  const board = createBoard();
  for (const m of moves) board[idx(m.x, m.y)] = m.p;
  return board;
}

// 序列化 与 反序列化（存档 / 发送给 AI）
function serializeMoves(moves) {
  return moves.map(m => `${m.p === BLACK ? 'B' : 'W'}:${coordToName(m.x, m.y)}`).join(',');
}

function parseMoves(str) {
  if (!str) return [];
  const out = [];
  for (const part of str.split(',')) {
    const m = /^(B|W):([A-Oa-o])(\d{1,2})$/.exec(part.trim());
    if (!m) continue;
    const x = m[2].toUpperCase().charCodeAt(0) - 65;
    const y = parseInt(m[3], 10) - 1;
    if (inBoard(x, y)) out.push({ x, y, p: m[1] === 'B' ? BLACK : WHITE });
  }
  return out;
}

  try { ex['SIZE'] = SIZE; } catch(e) {}
  try { ex['EMPTY'] = EMPTY; } catch(e) {}
  try { ex['BLACK'] = BLACK; } catch(e) {}
  try { ex['WHITE'] = WHITE; } catch(e) {}
  try { ex['DIRS'] = DIRS; } catch(e) {}
  try { ex['idx'] = idx; } catch(e) {}
  try { ex['inBoard'] = inBoard; } catch(e) {}
  try { ex['opponent'] = opponent; } catch(e) {}
  try { ex['coordToName'] = coordToName; } catch(e) {}
  try { ex['nameToCoord'] = nameToCoord; } catch(e) {}
  try { ex['createBoard'] = createBoard; } catch(e) {}
  try { ex['cloneBoard'] = cloneBoard; } catch(e) {}
  try { ex['isFull'] = isFull; } catch(e) {}
  try { ex['makesFive'] = makesFive; } catch(e) {}
  try { ex['winningLine'] = winningLine; } catch(e) {}
  try { ex['neighborhood'] = neighborhood; } catch(e) {}
  try { ex['boardFromMoves'] = boardFromMoves; } catch(e) {}
  try { ex['serializeMoves'] = serializeMoves; } catch(e) {}
  try { ex['parseMoves'] = parseMoves; } catch(e) {}
};
__defs['patterns.js'] = function(ex){
// 棋型识别：位运算线扫描（每点沿 4 方向取 11 格线段，按 2 位/格打包成 22 位整数查表）
//
// 线段编码：每个格子 2 bit
//   00 = 空   01 = 我方   10 = 对方或墙
// 11 格线段：k = -5..+5，中心 k=0 为落子点（置为我方）。
// 先构造 22 位整数 code，再查表得到形状等级。
//
// 形状等级（越大越好）：
//  0 无  1 眠二  2 活二  3 眠三  4 活三(含跳活三)  5 冲四  6 活四(必杀)  7 连五

const F = {
  NONE: 0, SLEEP2: 1, LIVE2: 2, SLEEP3: 3, LIVE3: 4, FOUR: 5, LIVE4: 6, FIVE: 7,
};
const SHAPE_NAMES = ['无', '眠二', '活二', '眠三', '活三', '冲四', '活四', '连五'];

const LINE_DEFS = [[1, 0], [0, 1], [1, 1], [1, -1]];

// 4 个方向第 d 个方向的"线段码表"构造：对每个点需要从棋盘取 11 格
// 为了查询快，使用 3 进制码不现实（3^11=177147，可以接受） —— 但需要现场组装
// 这里用两段查表：线窗口 = 左右各 5 格
// 改用：预先把每行/列/斜线的 cell 状态打包成 2bit 数组，再按 (x,y) 折叠成 22 位码。
// 简单起见：直接按 (dx,dy) 从 board 收集 11 个值，组成 3 进制码（0 空,1 我,2 对/墙）查 Int8Array(3^11=177147)
//   —— 组装 11 位数约 11 次取数，比字符串快很多。

const POW3 = new Int32Array(12);
POW3[0] = 1; for (let i = 1; i < 12; i++) POW3[i] = POW3[i - 1] * 3;
const TBL_SIZE = POW3[11]; // 177147
const SHAPE_TBL = new Int8Array(TBL_SIZE);   // 形状等级

// ---- 预计算形状表 ----
(function buildTable() {
  // 给定线段状态数组 st[11]（0 空 1 我 2 他），中心 st[5]=1
  // 先解析成字符串做判定（初始化时跑一次，慢点没关系）
  const fiveGaps = (s) => {
    const gaps = new Set();
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '0') continue;
      const t = s.slice(0, i) + '1' + s.slice(i + 1);
      if (t.indexOf('11111') >= 0) gaps.add(i);
    }
    return gaps.size;
  };
  const baseClass = (s) => {
    if (s.indexOf('11111') >= 0) return F.FIVE;
    const g0 = fiveGaps(s);
    if (g0 >= 2) return F.LIVE4;
    if (g0 === 1) return F.FOUR;
    let three = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '0') continue;
      const t = s.slice(0, i) + '1' + s.slice(i + 1);
      if (t.indexOf('11111') >= 0) { three = Math.max(three, F.SLEEP3); continue; }
      const g = fiveGaps(t);
      if (g >= 2) { three = F.LIVE3; break; }
      if (g === 1) three = Math.max(three, F.SLEEP3);
    }
    return three;
  };
  const classifyStr = (s) => {
    const b = baseClass(s);
    if (b) return b;
    let two = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '0') continue;
      const t = s.slice(0, i) + '1' + s.slice(i + 1);
      const v = baseClass(t);
      if (v === F.LIVE3) return F.LIVE2;
      if (v === F.SLEEP3 || v === F.FOUR) two = F.SLEEP2;
    }
    return two;
  };

  let cache = new Map();
  for (let code = 0; code < TBL_SIZE; code++) {
    // 中心必须是 1（落子点）；否则形状无意义
    const center = Math.floor(code / POW3[5]) % 3;
    if (center !== 1) { SHAPE_TBL[code] = 0; continue; }
    let n = code, s = '';
    for (let i = 0; i < 11; i++) { const d = n % 3; n = (n - d) / 3; s = (d === 0 ? '0' : d === 1 ? '1' : '2') + s; }
    SHAPE_TBL[code] = classifyStr(s);
  }
})();

// 取线段的 3 进制码。每次调用 11 次棋盘访问（中心用 1）
// 方向码表：pos = k + 5 (0..10)，权重 POW3[10-pos]
// 为了速度，把方向增量预先算好。
const DX = [1, 0, 1, 1], DY = [0, 1, 1, -1];

// (x,y) 为空，放 p 子后沿方向 d 的形状等级
function lineShape(board, x, y, p, dx, dy) {
  let code = 0;
  let nx = x - dx * 5, ny = y - dy * 5;
  for (let i = 0; i < 11; i++, nx += dx, ny += dy) {
    let v;
    if (nx < 0 || nx >= 15 || ny < 0 || ny >= 15) v = 2;
    else {
      const b = board[ny * 15 + nx];
      v = b === 0 ? 0 : (b === p ? 1 : 2);
    }
    if (i === 5) v = 1;
    code += v * POW3[10 - i];
  }
  return SHAPE_TBL[code];
}

// 4 个方向形状
function dirShapes(board, x, y, p, out) {
  const res = out || [0, 0, 0, 0];
  res[0] = lineShape(board, x, y, p, 1, 0);
  res[1] = lineShape(board, x, y, p, 0, 1);
  res[2] = lineShape(board, x, y, p, 1, 1);
  res[3] = lineShape(board, x, y, p, 1, -1);
  return res;
}

const _sh = [0, 0, 0, 0];

// 综合形状
function shapeAt(board, x, y, p) {
  dirShapes(board, x, y, p, _sh);
  const r = { five: 0, live4: 0, fours: 0, live3: 0, sleep3: 0, live2: 0, sleep2: 0, shapes: _sh.slice() };
  for (let i = 0; i < 4; i++) {
    const s = _sh[i];
    if (s === F.FIVE) r.five++;
    else if (s === F.LIVE4) { r.live4++; r.fours++; }
    else if (s === F.FOUR) r.fours++;
    else if (s === F.LIVE3) r.live3++;
    else if (s === F.SLEEP3) r.sleep3++;
    else if (s === F.LIVE2) r.live2++;
    else if (s === F.SLEEP2) r.sleep2++;
  }
  return r;
}

const dirShape = lineShape;


  try { ex['F'] = F; } catch(e) {}
  try { ex['SHAPE_NAMES'] = SHAPE_NAMES; } catch(e) {}
  try { ex['LINE_DEFS'] = LINE_DEFS; } catch(e) {}
  try { ex['POW3'] = POW3; } catch(e) {}
  try { ex['TBL_SIZE'] = TBL_SIZE; } catch(e) {}
  try { ex['SHAPE_TBL'] = SHAPE_TBL; } catch(e) {}
  try { ex['DX'] = DX; } catch(e) {}
  try { ex['lineShape'] = lineShape; } catch(e) {}
  try { ex['dirShapes'] = dirShapes; } catch(e) {}
  try { ex['_sh'] = _sh; } catch(e) {}
  try { ex['shapeAt'] = shapeAt; } catch(e) {}
  try { ex['dirShape'] = dirShape; } catch(e) {}
  try { ex['DY'] = DY; } catch(e) {}
};
__defs['evaluate.js'] = function(ex){
  var { F: F } = __req('patterns.js');
// 全局静态估值：4 方向 5 格窗口的形状分求和（正值 = my 优）

// 窗口内只有 my 子数 a（1..5）或只有 opp 子数 b 时的分值
const W = [0, 2, 12, 90, 900, 1800000];

function evalBoard(board, my) {
  let score = 0;
  const opp = 3 - my;
  const win = my, lose = opp;
  // 水平
  for (let y = 0; y < 15; y++) {
    const r = y * 15;
    const pm = new Int16Array(16), po = new Int16Array(16);
    for (let x = 0; x < 15; x++) {
      const v = board[r + x];
      pm[x + 1] = pm[x] + (v === win);
      po[x + 1] = po[x] + (v === lose);
    }
    for (let x = 0; x <= 10; x++) {
      const a = pm[x + 5] - pm[x], b = po[x + 5] - po[x];
      if (a && b) continue;
      if (a) score += W[a]; else if (b) score -= W[b];
    }
  }
  // 竖直
  for (let x = 0; x < 15; x++) {
    const pm = new Int16Array(16), po = new Int16Array(16);
    for (let y = 0; y < 15; y++) {
      const v = board[y * 15 + x];
      pm[y + 1] = pm[y] + (v === win);
      po[y + 1] = po[y] + (v === lose);
    }
    for (let y = 0; y <= 10; y++) {
      const a = pm[y + 5] - pm[y], b = po[y + 5] - po[y];
      if (a && b) continue;
      if (a) score += W[a]; else if (b) score -= W[b];
    }
  }
  // 对角 (1,1) 与 (1,-1)
  for (let y = 0; y <= 10; y++) {
    for (let x = 0; x <= 10; x++) {
      let a = 0, b = 0;
      for (let k = 0; k < 5; k++) { const v = board[(y + k) * 15 + x + k]; if (v === win) a++; else if (v === lose) b++; }
      if (a && b) continue;
      if (a) score += W[a] + (a >= 4 ? 400 : 0); else if (b) score -= W[b] + (b >= 4 ? 400 : 0);
    }
  }
  for (let y = 0; y <= 10; y++) {
    for (let x = 4; x < 15; x++) {
      let a = 0, b = 0;
      for (let k = 0; k < 5; k++) { const v = board[(y + k) * 15 + x - k]; if (v === win) a++; else if (v === lose) b++; }
      if (a && b) continue;
      if (a) score += W[a] + (a >= 4 ? 400 : 0); else if (b) score -= W[b] + (b >= 4 ? 400 : 0);
    }
  }
  return score;
}

  try { ex['W'] = W; } catch(e) {}
  try { ex['evalBoard'] = evalBoard; } catch(e) {}
};
__defs['llm.js'] = function(ex){
  var { SIZE: SIZE, BLACK: BLACK, WHITE: WHITE, coordToName: coordToName, nameToCoord: nameToCoord, makesFive: makesFive, idx: idx, EMPTY: EMPTY } = __req('board.js');
// 大模型 API 接入：OpenAI 兼容接口（DeepSeek / 豆包 / 任意自定义）+ 提示词构造 + 走子解析
// 全程浏览器直连（这些服务端都允许 CORS）。API Key 只存在 localStorage 或内存，不上传。


const PRESETS = {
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
function boardToText(board) {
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

function movesText(moves) {
  const b = moves.filter(m => m.p === BLACK).map(m => coordToName(m.x, m.y)).join(' ');
  const w = moves.filter(m => m.p === WHITE).map(m => coordToName(m.x, m.y)).join(' ');
  return { black: b, white: w };
}

// ---------- 提示词 ----------
function buildPrompt(board, moves, myColor, opts = {}) {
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
async function callLLM(cfg, signal) {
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
function parseAnswer(text, reasoning, board) {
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
function tacticalHint(board, myColor) {
  const opp = 3 - myColor;
  const empties = [];
  for (let i = 0; i < 225; i++) if (board[i] === EMPTY) empties.push(i);
  const wins = [];
  for (const i of empties) { const x = i % 15, y = Math.floor(i / 15); if (makesFive(board, x, y, myColor)) wins.push({ x, y }); }
  const blocks = [];
  for (const i of empties) { const x = i % 15, y = Math.floor(i / 15); if (makesFive(board, x, y, opp)) blocks.push({ x, y }); }
  return { wins, blocks };
}

  try { ex['PRESETS'] = PRESETS; } catch(e) {}
  try { ex['boardToText'] = boardToText; } catch(e) {}
  try { ex['movesText'] = movesText; } catch(e) {}
  try { ex['buildPrompt'] = buildPrompt; } catch(e) {}
  try { ex['callLLM'] = callLLM; } catch(e) {}
  try { ex['parseAnswer'] = parseAnswer; } catch(e) {}
  try { ex['tacticalHint'] = tacticalHint; } catch(e) {}
};
__defs['store.js'] = function(ex){
// 轻量存储：设置（含 API Key）写入 IndexedDB（不只是 localStorage），并提供内存回退
const DB_NAME = 'omok-arena';
const STORE = 'kv';
const mem = {};

function open() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('no idb'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await open();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const r = tx.objectStore(STORE).get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  } catch (e) { return mem[key]; }
}

async function idbSet(key, value) {
  mem[key] = value;
  try {
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) { /* 回退到内存 */ }
}

  try { ex['DB_NAME'] = DB_NAME; } catch(e) {}
  try { ex['STORE'] = STORE; } catch(e) {}
  try { ex['mem'] = mem; } catch(e) {}
  try { ex['open'] = open; } catch(e) {}
  try { ex['idbGet'] = idbGet; } catch(e) {}
  try { ex['idbSet'] = idbSet; } catch(e) {}
};
__defs['search.js'] = function(ex){
  var { EMPTY: EMPTY, opponent: opponent, neighborhood: neighborhood } = __req('board.js');
  var { F: F, lineShape: lineShape } = __req('patterns.js');
  var { evalBoard: evalBoard } = __req('evaluate.js');
// 搜索与威胁工具：候选生成、成五点、VCF、alpha-beta

const WIN = 1 << 24;
const SHP = [0, 2600, 6000, 30000, 90000, 400000, 9000000, 60000000];

function dirs(board, x, y, p) {
  return [
    lineShape(board, x, y, p, 1, 0),
    lineShape(board, x, y, p, 0, 1),
    lineShape(board, x, y, p, 1, 1),
    lineShape(board, x, y, p, 1, -1),
  ];
}

// 汇总形状 -> {five, live4, four, live3, sleep3, live2}
function summ(sh) {
  let five = 0, live4 = 0, four = 0, live3 = 0, sleep3 = 0, live2 = 0;
  for (let i = 0; i < 4; i++) {
    const s = sh[i];
    if (s === F.FIVE) five++;
    else if (s === F.LIVE4) { live4++; four++; }
    else if (s === F.FOUR) four++;
    else if (s === F.LIVE3) live3++;
    else if (s === F.SLEEP3) sleep3++;
    else if (s === F.LIVE2) live2++;
  }
  return { five, live4, four, live3, sleep3, live2 };
}

function rankOf(s) {
  if (s.five) return 7;
  if (s.live4 || s.four >= 2) return 6;
  if (s.four >= 1 && s.live3 >= 1) return 5;
  if (s.live3 >= 2) return 4;
  if (s.four >= 1) return 3;
  if (s.live3 >= 1) return 2;
  if (s.sleep3 >= 1 && s.live2 >= 1) return 1;
  return 0;
}

function scoreOf(s) {
  return SHP[rankOf(s)] + s.live2 * 15 + s.sleep3 * 6 + s.live3 * 20 + s.four * 60;
}

// 直接成五点（先查邻域内已有棋子的 2 格范围）
function fivePts(board, p, max = 0) {
  const out = [];
  const seen = new Uint8Array(225);
  for (let i = 0; i < 225; i++) {
    if (board[i] === 0) continue;
    const x = i % 15, y = (i / 15) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx > 14 || ny < 0 || ny > 14) continue;
      const ni = ny * 15 + nx;
      if (board[ni] !== 0 || seen[ni]) continue;
      seen[ni] = 1;
      if (isFiveAt(board, nx, ny, p)) { out.push({ x: nx, y: ny }); if (max && out.length >= max) return out; }
    }
  }
  return out;
}

function isFiveAt(board, x, y, p) {
  const D = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (let d = 0; d < 4; d++) {
    const dx = D[d][0], dy = D[d][1];
    let n = 1;
    for (let s = 1; s <= 4; s++) { const nx = x + dx * s, ny = y + dy * s; if (nx < 0 || nx > 14 || ny < 0 || ny > 14 || board[ny * 15 + nx] !== p) break; n++; }
    for (let s = 1; s <= 4; s++) { const nx = x - dx * s, ny = y - dy * s; if (nx < 0 || nx > 14 || ny < 0 || ny > 14 || board[ny * 15 + nx] !== p) break; n++; }
    if (n >= 5) return true;
  }
  return false;
}

// 候选点（带双方落点后的形状汇总）
function genCandidates(board, my, limit = 12, radius = 2) {
  const opp = 3 - my;
  const nb = neighborhood(board, radius);
  const out = [];
  for (let k = 0; k < nb.length; k++) {
    const { x, y } = nb[k];
    const i = y * 15 + x;
    if (board[i] !== 0) continue;
    const m = summ(dirs(board, x, y, my));
    const o = summ(dirs(board, x, y, opp));
    out.push({ x, y, myRank: rankOf(m), oppRank: rankOf(o), score: scoreOf(m) + scoreOf(o) * 0.92 - (Math.abs(x - 7) + Math.abs(y - 7) * 0.5) });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

// 必胜杀点（无禁手规则下能强制获胜的单步）：
//   成五 / 活四 / 双四 / 四三 / 双活三
function forkPts(board, p) {
  const out = [];
  const nb = neighborhood(board, 2);
  for (let k = 0; k < nb.length; k++) {
    const { x, y } = nb[k];
    if (board[y * 15 + x] !== 0) continue;
    const s = summ(dirs(board, x, y, p));
    let r = 0;
    if (s.five) r = 9;
    else if (s.live4 || s.four >= 2) r = 8;
    else if (s.four >= 1 && s.live3 >= 1) r = 6;
    else if (s.live3 >= 2) r = 5;
    if (r) out.push({ x, y, rank: r });
  }
  out.sort((a, b) => b.rank - a.rank);
  return out;
}

// VCF（连续冲四）：返回取胜首手或 null
function vcf(board, p, depth = 10, budgetMs = 300) {
  const deadline = Date.now() + budgetMs;
  const r = _vcf(board, p, depth, deadline);
  return r;
}

function _vcf(board, a, depth, deadline) {
  if (Date.now() > deadline) return null;
  const d = 3 - a;
  const mine = fivePts(board, a, 1);
  if (mine.length) return mine[0];
  if (depth <= 0) return null;
  if (fivePts(board, d, 1).length) return null; // 对手先成五
  const nb = neighborhood(board, 2);
  const fours = [];
  for (let k = 0; k < nb.length; k++) {
    const { x, y } = nb[k];
    if (board[y * 15 + x] !== 0) continue;
    const s = summ(dirs(board, x, y, a));
    if (s.five) return { x, y };
    if (s.four >= 1) fours.push({ x, y, rank: s.live4 ? 9 : s.four >= 2 ? 8 : s.live3 ? 6 : 4 });
  }
  if (!fours.length) return null;
  fours.sort((u, v) => v.rank - u.rank);
  for (let k = 0; k < fours.length; k++) {
    const mv = fours[k];
    const b2 = board.slice();
    b2[mv.y * 15 + mv.x] = a;
    const gaps = fivePts(b2, a, 3);
    if (gaps.length >= 2) {
      if (!fivePts(b2, d, 1).length) return { x: mv.x, y: mv.y };
      continue;
    }
    if (gaps.length !== 1) continue;
    const df = gaps[0];
    if (isFiveAt(b2, df.x, df.y, d)) continue;
    b2[df.y * 15 + df.x] = d;
    if (depth > 1 && _vcf(b2, a, depth - 2, deadline)) return { x: mv.x, y: mv.y };
  }
  return null;
}

// ---------- alpha-beta ----------
let seed = 1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };

function zkey(board) {
  let s = 0;
  for (let i = 0; i < 225; i++) {
    const v = board[i];
    if (v) s = (s * 31 + v * (i + 1) + i) | 0;
    if (v) s = (s ^ (v * 0x9E3779B1)) | 0;
  }
  return s;
}

class Searcher {
  constructor() {
    this.tt = new Map();
    this.nodes = 0;
    this.deadline = 0;
    this.aborted = false;
    this.killers = [];
  }
  // 返回与走子方 toMove 相关的分数
  negamax(board, toMove, depth, alpha, beta, ply) {
    if (this.aborted) return 0;
    if ((++this.nodes & 255) === 0 && Date.now() > this.deadline) { this.aborted = true; return 0; }
    const my = toMove, opp = 3 - my;
    const key = zkey(board) * 2 + (my - 1);
    const e = this.tt.get(key);
    let ttm = null;
    if (e) {
      ttm = e.move;
      if (e.depth >= depth) {
        if (e.flag === 0) return e.value;
        if (e.flag === 1 && e.value >= beta) return e.value;
        if (e.flag === 2 && e.value <= alpha) return e.value;
      }
    }
    if (fivePts(board, my, 1).length) return WIN - ply;
    const oppF = fivePts(board, opp, 2);
    if (oppF.length >= 2) return -(WIN - ply); // 对无法全堵 (近似判负)
    if (depth <= 0) {
      return evalBoard(board, my);
    }
    let moves;
    if (oppF.length === 1) {
      moves = [{ x: oppF[0].x, y: oppF[0].y, score: 0 }];
    } else {
      moves = genCandidates(board, my, depth >= 4 ? 12 : 8, 2);
      if (!moves.length) return evalBoard(board, my);
      // 必须处理的：对方有活四/双四威胁点（若我们自己没有同等级）
      const myFork = moves.filter(m => m.myRank >= 6);
      const oppMust = moves.filter(m => m.oppRank >= 6);
      if (oppMust.length && !myFork.length) moves = oppMust.slice(0, 3).concat(moves.filter(m => m.oppRank < 6).slice(0, 3));
      const km = this.killers[ply];
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        if (ttm && m.x === ttm.x && m.y === ttm.y) m.score += 1e9;
        if (km && km.length) for (const k of km) if (k.x === m.x && k.y === m.y) { m.score += 1e6; break; }
      }
      moves.sort((a, b) => b.score - a.score);
      if (moves.length > (depth >= 4 ? 12 : 8)) moves.length = depth >= 4 ? 12 : 8;
    }
    let best = -Infinity, bestMove = moves[0], origA = alpha;
    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      board[mv.y * 15 + mv.x] = my;
      let val;
      if (mv.x > -1 && isFiveAt(board, mv.x, mv.y, my)) val = WIN - ply - 1;
      else val = -this.negamax(board, opp, depth - 1, -beta, -alpha, ply + 1);
      board[mv.y * 15 + mv.x] = 0;
      if (this.aborted) return 0;
      if (val > best) { best = val; bestMove = mv; }
      if (val > alpha) alpha = val;
      if (alpha >= beta) {
        if (!this.killers[ply]) this.killers[ply] = [];
        const kl = this.killers[ply];
        kl.unshift({ x: mv.x, y: mv.y });
        if (kl.length > 2) kl.length = 2;
        break;
      }
    }
    if (this.tt.size < 300000) {
      const flag = best <= origA ? 2 : best >= beta ? 1 : 0;
      this.tt.set(key, { depth, value: best, flag, move: bestMove });
    }
    return best;
  }
  search(board, p, timeMs, maxDepth) {
    this.tt.clear(); this.killers = [];
    this.nodes = 0; this.aborted = false; this.deadline = Date.now() + timeMs;
    let root = genCandidates(board, p, 16, 2);
    if (!root.length) return null;
    let best = root[0], bestScore = 0, reached = 0;
    for (let d = 2; d <= maxDepth; d += 2) {
      let alpha = -Infinity, curBest = null, curScore = -Infinity;
      // 上一轮最佳置顶
      if (best) for (let i = 0; i < root.length; i++) if (root[i].x === best.x && root[i].y === best.y) root[i].score += 1e12;
      root.sort((a, b) => b.score - a.score);
      let completed = true;
      for (let i = 0; i < root.length; i++) {
        const mv = root[i];
        board[mv.y * 15 + mv.x] = p;
        let val;
        if (isFiveAt(board, mv.x, mv.y, p)) val = WIN - 1;
        else val = -this.negamax(board, 3 - p, d - 1, -Infinity, -alpha, 1);
        board[mv.y * 15 + mv.x] = 0;
        if (this.aborted) { completed = false; break; }
        if (i === 0) mv.first = val;
        else mv.first = val;
        // 记录本轮价值（用于下轮排序权重）
        mv.prev = (mv.prev || 0) + val * 1e-9;
        if (val > curScore) { curScore = val; curBest = mv; }
        if (val > alpha) alpha = val;
      }
      if (completed && curBest) { best = curBest; bestScore = curScore; reached = d; }
      // 排序键：上一轮价值 dominant
      for (let i = 0; i < root.length; i++) { const m = root[i]; m.score += (m.prev || 0); }
      if (this.aborted) break;
      if (Math.abs(bestScore) > WIN - 1000) break;
    }
    return { move: { x: best.x, y: best.y }, score: bestScore, depth: reached, nodes: this.nodes };
  }
}

  try { ex['WIN'] = WIN; } catch(e) {}
  try { ex['SHP'] = SHP; } catch(e) {}
  try { ex['dirs'] = dirs; } catch(e) {}
  try { ex['summ'] = summ; } catch(e) {}
  try { ex['rankOf'] = rankOf; } catch(e) {}
  try { ex['scoreOf'] = scoreOf; } catch(e) {}
  try { ex['fivePts'] = fivePts; } catch(e) {}
  try { ex['isFiveAt'] = isFiveAt; } catch(e) {}
  try { ex['genCandidates'] = genCandidates; } catch(e) {}
  try { ex['forkPts'] = forkPts; } catch(e) {}
  try { ex['vcf'] = vcf; } catch(e) {}
  try { ex['_vcf'] = _vcf; } catch(e) {}
  try { ex['seed'] = seed; } catch(e) {}
  try { ex['rnd'] = rnd; } catch(e) {}
  try { ex['zkey'] = zkey; } catch(e) {}
  try { ex['Searcher'] = Searcher; } catch(e) {}
};
__defs['engine.js'] = function(ex){
  var { opponent: opponent } = __req('board.js');
  var { genCandidates: genCandidates, fivePts: fivePts, forkPts: forkPts, vcf: vcf, Searcher: Searcher, isFiveAt: isFiveAt, WIN: WIN } = __req('search.js');
// 引擎门面：对外提供 chooseMove / Engine，内部用 search.js 的 VCF + alpha-beta




let _searcher = null;

class Engine {
  findFivePoints(board, p) { return fivePts(board, p, 0); }
  findVCF(board, p, maxDepth = 12, timeMs = 300) { return vcf(board, p, maxDepth, timeMs); }
}

// 对外接口：返回 { x, y, p, reason, ... }
function chooseMove(board, p, opts = {}) {
  const timeMs = opts.timeMs || 1200;
  const maxDepth = opts.depth || 12;
  const opp = opponent(p);
  let count = 0;
  for (let i = 0; i < 225; i++) if (board[i] !== 0) count++;
  if (count === 225) return null;
  if (count === 0) return { x: 7, y: 7, p, reason: 'joseki' };

  // 1) 直接成五
  const myF = fivePts(board, p, 1);
  if (myF.length) return { x: myF[0].x, y: myF[0].y, p, reason: 'win' };
  // 2) 必须堵对方的成五点
  const oppF = fivePts(board, opp, 2);
  if (oppF.length) return { x: oppF[0].x, y: oppF[0].y, p, reason: 'block' };

  // 3) 我方福杀（活四/双四）直接下
  const myFork = forkPts(board, p);
  if (myFork.length) return { x: myFork[0].x, y: myFork[0].y, p, reason: 'fork' };
  // 4) 对方福杀点：先看能否 VCF 抢先
  const oppFork = forkPts(board, opp);
  if (oppFork.length) {
    const v = vcf(board, p, 10, 250);
    if (v) return { x: v.x, y: v.y, p, reason: 'vcf' };
    return { x: oppFork[0].x, y: oppFork[0].y, p, reason: 'block-fork' };
  }
  // 5) 我方 VCF 必胜
  const myV = vcf(board, p, 12, 300);
  if (myV) return { x: myV.x, y: myV.y, p, reason: 'vcf' };
  // 6) 对方有 VCF：尝试找堵点（先下对方 VCF 路线中能成四的那步的堵点）
  //    交给搜索即可，它在第一层会看到对方成五/福杀点并应对。
  // 7) alpha-beta 搜索
  if (!_searcher) _searcher = new Searcher();
  const r = _searcher.search(board, p, timeMs, maxDepth);
  if (!r || !r.move) {
    const c = genCandidates(board, p, 1);
    if (c.length) return { x: c[0].x, y: c[0].y, p, reason: 'fallback' };
    return null;
  }
  return { x: r.move.x, y: r.move.y, p, reason: 'search:' + r.depth, score: r.score, nodes: r.nodes };
}

  try { ex['_searcher'] = _searcher; } catch(e) {}
  try { ex['Engine'] = Engine; } catch(e) {}
  try { ex['chooseMove'] = chooseMove; } catch(e) {}
  try { ex['vcf'] = vcf; } catch(e) {}
  try { ex['findFivePoints'] = fivePts; } catch(e) {}
  try { ex['candidates'] = genCandidates; } catch(e) {}
};
__defs['ai.js'] = function(ex){
  var { BLACK: BLACK, WHITE: WHITE, SIZE: SIZE, EMPTY: EMPTY, makesFive: makesFive, idx: idx } = __req('board.js');
  var { chooseMove: chooseMove } = __req('engine.js');
  var { buildPrompt: buildPrompt, callLLM: callLLM, parseAnswer: parseAnswer } = __req('llm.js');
// AI 决策：DeepSeek 直连（选点） + 本地引擎（兜底/校验）
// 原则：不放水。API 有战术性失误时，用本地引擎纠偏；纯战术必胜/必堵走本地引擎，不浪费 API 调用。

const DEFAULT_ENGINE = {
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/chat/completions',
  model: 'deepseek-v4-pro',
  apiKey: '',
  think: 'disabled',
  engineGuard: 'on',
  timeoutSec: 60,
  name: 'DeepSeek',
  bgy: '',
};

function loadSettings() {
  try {
    const raw = localStorage.getItem('omok-arena-settings-v1');
    if (!raw) return { ...DEFAULT_ENGINE };
    return { ...DEFAULT_ENGINE, ...JSON.parse(raw) };
  } catch (e) { return { ...DEFAULT_ENGINE }; }
}

function saveSettings(s) {
  try { localStorage.setItem('omok-arena-settings-v1', JSON.stringify(s)); } catch (e) {}
}

// 某方是否已有直成五点（一步获胜点）/ 成五威胁点（活四、双四）
function quickThreats(board, p) {
  const wins = [];
  const forced = [];
  for (let i = 0; i < 225; i++) {
    if (board[i] !== EMPTY) continue;
    const x = i % 15, y = (i / 15) | 0;
    if (makesFive(board, x, y, p)) { wins.push({ x, y }); continue; }
  }
  return { wins };
}

// 需要的本地引擎计算（只做战术判断：必胜/必堵/必胜杀点），很快
function localFacts(board, my) {
  const opp = 3 - my;
  const move = chooseMove(board, my, { timeMs: 1200, depth: 12 });
  return { move };
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/**
 * 计算 AI 一步。
 * @param {Int8Array} board
 * @param {number} my   BLACK/WHITE
 * @param {Array} moves 历史
 * @param {object} settings
 * @param {function} onStage  (text) => void  进度更新
 * @param {AbortSignal} signal
 * @returns {Promise<{x,y,source,reason,ms,detail}>}
 */
async function decideAIMove(board, my, moves, settings, onStage, signal) {
  const t0 = performance.now();
  const opp = 3 - my;
  const stage = (s) => { try { onStage && onStage(s); } catch (e) {} };

  // 1. 空盘：天元
  let occupied = 0;
  for (let i = 0; i < 225; i++) if (board[i]) occupied++;
  if (occupied === 0) {
    return { x: 7, y: 7, source: 'engine', reason: '天元开局', ms: 0, detail: '首手固定天元' };
  }

  // 2. 立刻能赢 / 必须堵：直接本地引擎（0 延迟，绝不错）
  const myWins = [];
  for (let i = 0; i < 225; i++) {
    if (board[i] !== EMPTY) continue;
    const x = i % 15, y = (i / 15) | 0;
    if (makesFive(board, x, y, my)) myWins.push({ x, y });
  }
  if (myWins.length) {
    return { x: myWins[0].x, y: myWins[0].y, source: 'engine', reason: '一步成五', ms: Math.round(performance.now() - t0), detail: '我方有成五点，直接取胜' };
  }
  const oppWins = [];
  for (let i = 0; i < 225; i++) {
    if (board[i] !== EMPTY) continue;
    const x = i % 15, y = (i / 15) | 0;
    if (makesFive(board, x, y, opp)) oppWins.push({ x, y });
  }
  if (oppWins.length === 1) {
    return { x: oppWins[0].x, y: oppWins[0].y, source: 'engine', reason: '堵成五', ms: Math.round(performance.now() - t0), detail: '对手仅有唯一成五点，必须堵' };
  }
  if (oppWins.length >= 2) {
    // 双成五点：我若没有成五点就已经输了，选一个拖延
    return { x: oppWins[0].x, y: oppWins[0].y, source: 'engine', reason: '无力回天', ms: Math.round(performance.now() - t0), detail: '对手双成五，无法全堵' };
  }

  // 3. 本地引擎：算出候选（含必胜杀点等战术）
  stage('本地引擎审局中…');
  const engineMove = chooseMove(board, my, { timeMs: 1500, depth: 12 });
  const engineStrong = engineMove && (engineMove.reason === 'win' || engineMove.reason === 'block' || engineMove.reason === 'fork' || engineMove.reason === 'block-fork' || engineMove.reason === 'vcf');
  // 自身有必胜杀（双活三/四三/活四/双四）或对方有 => 本地引擎必胜手，直接下，不给模型放水机会
  if (engineStrong && settings.engineGuard !== 'strict') {
    let desc = engineMove.reason;
    if (engineMove.reason === 'fork') desc = '必胜杀点（活四/双四/四三/双活三）';
    else if (engineMove.reason === 'block-fork') desc = '堵对方必胜杀点';
    else if (engineMove.reason === 'vcf') desc = 'VCF 连续冲四必胜';
    return { x: engineMove.x, y: engineMove.y, source: 'engine', reason: desc, ms: Math.round(performance.now() - t0), detail: '本地战术引擎直接判定，无需等待 API' };
  }

  // 4. 调用 DeepSeek
  if (!settings.apiKey) {
    // 没 key：直接用本地引擎
    if (!engineMove) return null;
    return { x: engineMove.x, y: engineMove.y, source: 'engine', reason: '本地引擎（未配置 API Key）', ms: Math.round(performance.now() - t0), detail: 'engine:' + engineMove.reason };
  }

  stage('DeepSeek 思考中…');
  const { system, user } = buildPrompt(board, moves, my);
  const bodyExtra = {};
  if (settings.think && settings.think !== 'disabled') {
    bodyExtra.reasoning = { effort: settings.think };
  } else {
    bodyExtra.thinking = { type: 'disabled' };
  }
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  if (signal) signal.addEventListener('abort', onAbort);
  const timeoutMs = (settings.timeoutSec || 60) * 1000;
  const timer = setTimeout(() => ctrl.abort('timeout'), timeoutMs);

  let apiResult = null, apiErr = null;
  try {
    apiResult = await callLLM({
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: settings.model,
      system, user,
      temperature: 0.15,
      maxTokens: 300,
      extraBody: bodyExtra,
    }, ctrl.signal);
  } catch (e) {
    apiErr = (e && e.name === 'AbortError') ? '超时或已取消' : (e && e.message ? e.message : String(e));
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }

  if (apiErr) {
    // 失败：本地引擎兜底
    if (engineMove) {
      return { x: engineMove.x, y: engineMove.y, source: 'fallback', reason: 'API 失败，本地引擎接手', ms: Math.round(performance.now() - t0), detail: apiErr };
    }
    return null;
  }

  const parsed = parseAnswer(apiResult.text, apiResult.reasoning, board);

  // 5. 校验：
  //    a) API 落到非法点 -> 用本地
  //    b) API 点明显失误（丢掉对方一步成五的威胁、或自己有必胜杀点没走）-> 用本地并记录
  //    c) 否则采用 API 落点
  if (!parsed) {
    if (engineMove) return { x: engineMove.x, y: engineMove.y, source: 'fallback', reason: 'API 返回无法解析，本地引擎接手', ms: Math.round(performance.now() - t0), detail: JSON.stringify(apiResult.text).slice(0, 120) };
    return null;
  }

  let accepted = { x: parsed.x, y: parsed.y };
  let override = null;

  // a) 对手下一步是否一步成五（新局面）
  const b2 = board.slice();
  b2[idx(parsed.x, parsed.y)] = my;
  // 对手直成五点（API 点之后，对手的成五点）
  let oppNextWins = 0, firstOppWin = null;
  for (let i = 0; i < 225; i++) {
    if (b2[i] !== EMPTY) continue;
    const x = i % 15, y = (i / 15) | 0;
    if (makesFive(b2, x, y, opp)) { oppNextWins++; if (!firstOppWin) firstOppWin = { x, y }; }
  }
  if (oppNextWins >= 2) {
    // 走哪都会输，无所谓（本地有 VCF 的话优先）
  } else if (oppNextWins === 1) {
    // API 点导致对手下一步有成五点 => 若是它自己能成五的（当前局面本应已判 myWins），肯定错
    override = engineMove ? { x: engineMove.x, y: engineMove.y } : null;
    if (override) {
      override.reason = '纠正：API 落点会被对手一步成五';
    }
  }
  // b) 引擎有必胜杀点而 API 没走同类点：比较引擎走的点的威胁等级
  if (!override && engineMove && settings.engineGuard !== 'strict') {
    const er = engineMove.reason;
    if (er === 'fork' || er === 'block-fork' || er === 'vcf' || er === 'block') {
      // 引擎的战术手 > API 的普通手：采用引擎（除非 API 也走到同一个点）
      if (engineMove.x !== parsed.x || engineMove.y !== parsed.y) {
        // fork：我方必胜杀点没走 -> 纠正
        // block-fork：对方有必胜杀点没堵 -> 纠正
        override = { x: engineMove.x, y: engineMove.y, reason: '纠正：' + (er === 'fork' ? '漏走了自己的必胜杀点' : er === 'block-fork' ? '未封堵对方的必胜杀点' : '漏走了 VCF 必胜线') };
      }
    }
  }

  if (override) {
    // 进一步：直接用 decide 前的引擎战术（不重复搜索）
    return {
      x: override.x, y: override.y, source: 'engine-check', reason: override.reason,
      ms: Math.round(performance.now() - t0),
      detail: `API 原选：${String.fromCharCode(65 + parsed.x)}${parsed.y + 1}（${apiResult.ms}ms，${apiResult.model}），被本地引擎纠偏`,
      apiModel: apiResult.model, apiMs: apiResult.ms, apiRaw: apiResult.text,
    };
  }

  return {
    x: parsed.x, y: parsed.y, source: 'api', reason: 'DeepSeek 落点',
    ms: Math.round(performance.now() - t0),
    detail: `模型 ${apiResult.model} · ${apiResult.ms}ms · ${apiResult.usage ? apiResult.usage.completion_tokens + ' tokens' : ''}`,
    apiModel: apiResult.model, apiMs: apiResult.ms,
  };
}

  try { ex['DEFAULT_ENGINE'] = DEFAULT_ENGINE; } catch(e) {}
  try { ex['loadSettings'] = loadSettings; } catch(e) {}
  try { ex['saveSettings'] = saveSettings; } catch(e) {}
  try { ex['quickThreats'] = quickThreats; } catch(e) {}
  try { ex['localFacts'] = localFacts; } catch(e) {}
  try { ex['sleep'] = sleep; } catch(e) {}
  try { ex['decideAIMove'] = decideAIMove; } catch(e) {}
};
__defs['render.js'] = function(ex){
  var { SIZE: SIZE, BLACK: BLACK, WHITE: WHITE, EMPTY: EMPTY, idx: idx, coordToName: coordToName } = __req('board.js');
// 棋盘渲染：Canvas 2D，高 DPI 适配

class BoardRenderer {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.size = 0;
    this.pad = 0;
    this.cell = 0;
    this.hover = null;        // {x,y} 悬停（桌面）
    this.lastMove = null;     // {x,y}
    this.hint = null;         // {x,y} 闪烁提示（对手思考时的光标/或无效点击抖动）
    this.winLine = null;      // [{x,y}...]
    this.stars = [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]];
    this._raf = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) {
      // 只监听卡片容器；画布尺寸由 resize() 自己写入，不监听画布避免反馈回环
      const wrapEl = canvas.closest('.board-wrap') || canvas.parentElement;
      let raf = 0;
      new ResizeObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; this.resize(); }); }).observe(wrapEl);
    }
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }

  resize() {
    const parent = this.canvas.parentElement;
    const wrap = this.canvas.closest('.board-wrap') || parent;
    const wr = wrap.getBoundingClientRect();
    const wcs = getComputedStyle(wrap);
    const padX = (parseFloat(wcs.paddingLeft) || 0) + (parseFloat(wcs.paddingRight) || 0) + (parseFloat(wcs.borderLeftWidth) || 0) + (parseFloat(wcs.borderRightWidth) || 0);
    const padY = (parseFloat(wcs.paddingTop) || 0) + (parseFloat(wcs.paddingBottom) || 0) + (parseFloat(wcs.borderTopWidth) || 0) + (parseFloat(wcs.borderBottomWidth) || 0);
    const statusEl = wrap.querySelector('.status');
    const statusCS = statusEl ? getComputedStyle(statusEl) : null;
    // 横屏时状态行改成绝对定位浮层，不占高度
    const statusH = (statusEl && statusCS.position !== 'absolute') ? statusEl.getBoundingClientRect().height + (parseFloat(statusCS.marginBottom) || 0) : 0;
    // 可用宽度：卡片内宽（或容器宽）。取容器宽度——它由 CSS grid 决定，不随画布变化
    // 可用宽度：卡片内宽（而不是 .board-container 的宽度——后者会被 canvus 自身撑住/锁死）
    const availW = wr.width - padX;
    // 竖屏（W <= H）：卡片是块级元素且宽度 auto，但卡片宽会被画布宽撑住；用页面可用宽度作为上限
    const pageW = Math.min(document.documentElement.clientWidth, window.innerWidth || document.documentElement.clientWidth) - 24;
    // 可用高度：卡片内高 - 状态行；卡片本身按视口撑开（横屏/桌面）
    let availH = wr.height - padY - statusH;
    const W = document.documentElement.clientWidth, H = window.innerHeight || document.documentElement.clientHeight;
    let limitW = availW;
    if (W <= H) {
      // 竖屏（手机）：卡片是 auto 高度，按视口剩余来算；宽度按页面宽度 - 卡片左右 padding
      const top = wrap.getBoundingClientRect().top;
      availH = Math.max(240, H - top - 160);
      limitW = pageW - padX;
    }
    // 横屏时棋盘可以比卡片内宽略大（卡片 max-width 已由 CSS 限制在高度附近）
    const cssSize = Math.max(220, Math.floor(Math.min(limitW, availH)));
    this._avail = { availW, availH, limitW, wrW: wr.width, wrH: wr.height };
    if (cssSize === this.size && Math.abs((this._dpr || 0) - (window.devicePixelRatio || 1)) < 1e-3) { this.redraw(); return; }
    this.size = cssSize;
    this._dpr = window.devicePixelRatio || 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(cssSize * this.dpr);
    this.canvas.height = Math.round(cssSize * this.dpr);
    this.canvas.style.width = cssSize + 'px';
    this.canvas.style.height = cssSize + 'px';
    this.canvas.style.maxWidth = 'none';
    this.canvas.style.maxHeight = 'none';
    this.pad = cssSize * 0.058;
    this.cell = (cssSize - this.pad * 2) / (SIZE - 1);
    this.redraw();
  }

  // 屏幕坐标 -> 棋盘坐标；返回 null 或 {x,y}
  hitTest(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const px = (clientX - r.left) * (this.size / r.width);
    const py = (clientY - r.top) * (this.size / r.height);
    const fx = (px - this.pad) / this.cell;
    const fy = (py - this.pad) / this.cell;
    const x = Math.round(fx), y = Math.round(fy);
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return null;
    // 命中半径：约 0.48 格以内
    const dx = Math.abs(fx - x), dy = Math.abs(fy - y);
    if (dx > 0.5 || dy > 0.5) return null;
    return { x, y };
  }

  gx(x) { return this.pad + x * this.cell; }
  gy(y) { return this.pad + y * this.cell; }

  redraw(board) {
    if (board) this.board = board;
    const ctx = this.ctx, s = this.size, d = this.dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, s, s);

    // 木纹底
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#e0bb85');
    g.addColorStop(0.5, '#d6ab73');
    g.addColorStop(1, '#c8985c');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, s, s, s * 0.02);
    ctx.fill();

    // 轻微木纹
    ctx.save();
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 26; i++) {
      const yy = (i / 26) * s + (i % 3) * 2;
      ctx.strokeStyle = '#5b3d1a';
      ctx.lineWidth = 1 + (i % 3) * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(s * 0.3, yy + 6, s * 0.6, yy - 8, s, yy + 2);
      ctx.stroke();
    }
    ctx.restore();

    // 网格
    const pad = this.pad, cell = this.cell;
    ctx.strokeStyle = 'rgba(74,52,24,.82)';
    ctx.lineWidth = Math.max(1, s * 0.0014);
    for (let i = 0; i < SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(this.gx(0), this.gy(i));
      ctx.lineTo(this.gx(SIZE - 1), this.gy(i));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.gx(i), this.gy(0));
      ctx.lineTo(this.gx(i), this.gy(SIZE - 1));
      ctx.stroke();
    }
    // 粗边框
    ctx.lineWidth = Math.max(1.4, s * 0.0022);
    ctx.strokeRect(this.gx(0), this.gy(0), cell * (SIZE - 1), cell * (SIZE - 1));

    // 星位
    ctx.fillStyle = 'rgba(60,40,16,.9)';
    for (const [sx, sy] of this.stars) {
      ctx.beginPath();
      ctx.arc(this.gx(sx), this.gy(sy), Math.max(2, s * 0.0062), 0, Math.PI * 2);
      ctx.fill();
    }

    // 坐标
    const fs = Math.max(9, s * 0.025);
    ctx.font = `600 ${fs}px -apple-system, "PingFang SC", sans-serif`;
    ctx.fillStyle = 'rgba(70,48,20,.78)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < SIZE; i++) {
      ctx.fillText(String.fromCharCode(65 + i), this.gx(i), pad * 0.45);
      ctx.fillText(String(i + 1), pad * 0.42, this.gy(i));
    }

    if (!this.board) return;
    // 棋子
    const r = cell * 0.435;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const v = this.board[idx(x, y)];
      if (v === EMPTY) continue;
      this._stone(ctx, this.gx(x), this.gy(y), r, v);
    }
    // 最后一手标记
    if (this.lastMove && this.board[idx(this.lastMove.x, this.lastMove.y)] !== EMPTY) {
      const lx = this.gx(this.lastMove.x), ly = this.gy(this.lastMove.y);
      ctx.strokeStyle = 'rgba(255, 92, 92, .95)';
      ctx.lineWidth = Math.max(1.5, s * 0.0035);
      ctx.beginPath(); ctx.arc(lx, ly, r * 0.42, 0, Math.PI * 2); ctx.stroke();
    }
    // 胜利连线
    if (this.winLine && this.winLine.length) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 80, 80, .9)';
      ctx.lineWidth = Math.max(2.5, s * 0.006);
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,60,60,.6)'; ctx.shadowBlur = 12;
      const a = this.winLine[0], b = this.winLine[this.winLine.length - 1];
      ctx.beginPath();
      ctx.moveTo(this.gx(a.x), this.gy(a.y));
      ctx.lineTo(this.gx(b.x), this.gy(b.y));
      ctx.stroke();
      ctx.restore();
    }
    // 悬停提示
    if (this.hover && this.board[idx(this.hover.x, this.hover.y)] === EMPTY) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#1b2436';
      ctx.beginPath(); ctx.arc(this.gx(this.hover.x), this.gy(this.hover.y), r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // hint 闪烁圈
    if (this.hint && this.board[idx(this.hint.x, this.hint.y)] === EMPTY) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 170, 255, .95)';
      ctx.lineWidth = Math.max(2, s * 0.004);
      ctx.setLineDash([s * 0.012, s * 0.01]);
      ctx.beginPath(); ctx.arc(this.gx(this.hint.x), this.gy(this.hint.y), r * 1.02, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  _stone(ctx, cx, cy, r, color) {
    // 阴影
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = r * 0.5;
    ctx.shadowOffsetY = r * 0.16;
    const g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.4, r * 0.1, cx, cy, r);
    if (color === BLACK) {
      g.addColorStop(0, '#6d7686'); g.addColorStop(0.35, '#2b313d'); g.addColorStop(1, '#0b0d12');
    } else {
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f1f3f8'); g.addColorStop(1, '#c3cad8');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 高光
    ctx.save();
    if (color === WHITE) {
      ctx.strokeStyle = 'rgba(120,130,150,.35)'; ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath(); ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
    } else {
      const hg = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.36, 0, cx - r * 0.32, cy - r * 0.36, r * 0.55);
      hg.addColorStop(0, 'rgba(255,255,255,.35)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}



  try { ex['BoardRenderer'] = BoardRenderer; } catch(e) {}
  try { ex['roundRect'] = roundRect; } catch(e) {}
  try { ex['coordToName'] = coordToName; } catch(e) {}
};
__defs['app.js'] = function(ex){
  var { SIZE: SIZE, BLACK: BLACK, WHITE: WHITE, EMPTY: EMPTY, createBoard: createBoard, idx: idx, makesFive: makesFive, winningLine: winningLine, coordToName: coordToName, isFull: isFull } = __req('board.js');
  var { BoardRenderer: BoardRenderer } = __req('render.js');
  var { decideAIMove: decideAIMove, loadSettings: loadSettings, saveSettings: saveSettings, DEFAULT_ENGINE: DEFAULT_ENGINE } = __req('ai.js');
  var { PRESETS: PRESETS } = __req('llm.js');
  var { idbGet: idbGet, idbSet: idbSet } = __req('store.js');
// 主程序：对局状态机 + 界面绑定

const $ = (id) => document.getElementById(id);

const state = {
  board: createBoard(),
  moves: [],            // [{x,y,p}]
  human: BLACK,         // 人类执黑
  turn: BLACK,
  over: false,          // 对局结束
  winner: 0,            // BLACK/WHITE/0
  thinking: false,      // AI 思考中
  animId: 0,
  abort: null,
  settings: loadSettings(),
  // 统计
  aiMs: 0, aiSource: '—', aiDepth: '—',
};

const renderer = new BoardRenderer($('board'));
renderer.board = state.board;

function aiColor() { return 3 - state.human; }

// ---------- 状态显示 ----------
function setStatus(kind, text) {
  const el = $('status');
  el.className = 'status ' + (kind || '');
  $('status-text').textContent = text;
}

function updateUI() {
  $('st-moves').textContent = state.moves.length;
  $('st-source').textContent = state.aiSource;
  $('st-ms').textContent = state.aiMs ? state.aiMs + 'ms' : '—';
  $('st-depth').textContent = state.aiDepth;
  const youBlack = state.human === BLACK;
  $('you-role').textContent = youBlack ? '执黑' : '执白';
  $('ai-role').textContent = youBlack ? '执白' : '执黑';
  $('you-stone').className = 'stone ' + (youBlack ? 'black' : 'white');
  $('ai-stone').className = 'stone ' + (youBlack ? 'white' : 'black');
  const aiName = state.settings.name || 'DeepSeek';
  $('ai-name').textContent = aiName;
  $('brand-ai').textContent = aiName;
  $('btn-undo').disabled = state.thinking || state.moves.length === 0;
  $('btn-swap').disabled = state.thinking || state.moves.length > 0;

  if (!state.over) {
    if (state.thinking) {
      $('turn-hint').textContent = 'DeepSeek 正在思考落点…';
    } else if (state.turn === state.human) {
      $('turn-hint').textContent = '轮到你了，点击棋盘落子（你执' + (youBlack ? '黑' : '白') + '）';
    } else {
      $('turn-hint').textContent = 'AI 回合';
    }
  } else {
    $('turn-hint').textContent = state.winner === state.human ? '你赢了！点击「新对局」再来一盘' :
      state.winner === aiColor() ? 'AI 获胜。点击「新对局」再战' : '和棋';
  }
  renderer.lastMove = state.moves.length ? state.moves[state.moves.length - 1] : null;
  renderer.redraw();
}

function logItem({ who, text, meta, kind }) {
  const box = $('log');
  if (box.querySelector('.log-empty')) box.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'log-item ' + (kind || 'api');
  div.innerHTML = `<div class="who">${who} <span>${text}</span></div><div class="meta">${meta || ''}</div>`;
  box.prepend(div);
  while (box.children.length > 40) box.removeChild(box.lastChild);
}

function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

// ---------- 对局流程 ----------
function newGame() {
  if (state.abort) { state.abort.abort(); state.abort = null; }
  stopAnim();
  state.board = createBoard();
  state.moves = [];
  state.turn = BLACK;
  state.over = false; state.winner = 0;
  state.thinking = false;
  state.hint = null;
  state.aiMs = 0; state.aiSource = '—'; state.aiDepth = '—';
  renderer.board = state.board;
  renderer.winLine = null;
  renderer.hint = null;
  $('log').innerHTML = '<div class="log-empty">AI 落地后将在此显示决策来源</div>';
  setStatus('', '对局开始');
  updateUI();
  // 若 AI 执黑先手
  if (aiColor() === BLACK) scheduleAI();
}

function placeStone(x, y, p) {
  if (state.board[idx(x, y)] !== EMPTY) return false;
  state.board[idx(x, y)] = p;
  state.moves.push({ x, y, p });
  renderer.board = state.board;
  // 胜负判定
  const wl = winningLine(state.board, x, y, p);
  if (wl) {
    state.over = true; state.winner = p;
    renderer.winLine = wl;
    stopAnim();
    setStatus(p === state.human ? 'win' : 'lose', p === state.human ? '你赢了 🎉' : 'AI 获胜');
    updateUI();
    onGameEnd();
    return true;
  }
  if (isFull(state.board)) {
    state.over = true; state.winner = 0;
    stopAnim();
    setStatus('', '和棋');
    updateUI();
    return true;
  }
  state.turn = 3 - p;
  return true;
}

function onGameEnd() {
  // 简单音效（可选：WebAudio 短促）
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = state.winner === state.human ? 660 : 220;
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch (e) {}
}

function humanMove(x, y) {
  if (state.over || state.thinking) return;
  if (state.turn !== state.human) return;
  if (state.board[idx(x, y)] !== EMPTY) return;
  placeStone(x, y, state.human);
  if (state.over) { updateUI(); return; }
  updateUI();
  scheduleAI();
}

function scheduleAI() {
  if (state.over) return;
  if (state.turn !== aiColor()) { updateUI(); return; }
  state.thinking = true;
  setStatus('thinking', 'DeepSeek 正在思考…');
  startAnim();
  updateUI();
  runAI();
}

function startAnim() {
  stopAnim();
  let tick = 0;
  const step = () => {
    tick++;
    // hint 在候选空位间跳动
    if (state.thinking) {
      const empties = [];
      for (let i = 0; i < 225; i++) if (state.board[i] === EMPTY) empties.push(i);
      if (empties.length) {
        const i = empties[(tick * 7 + (tick >> 2)) % empties.length];
        renderer.hint = { x: i % 15, y: (i / 15) | 0 };
        renderer.redraw();
      }
      state.animId = requestAnimationFrame(() => setTimeout(step, 420));
    }
  };
  state.animId = requestAnimationFrame(step);
}
function stopAnim() {
  if (state.animId) { cancelAnimationFrame(state.animId); state.animId = 0; }
  renderer.hint = null;
}

async function runAI() {
  const my = aiColor();
  const ctrl = new AbortController();
  state.abort = ctrl;
  const t0 = performance.now();
  let result = null;
  try {
    result = await decideAIMove(state.board, my, state.moves.slice(), state.settings, (stage) => {
      setStatus('thinking', stage);
    }, ctrl.signal);
  } catch (e) {
    result = null;
  }
  // 如果这期间开了新局/悔棋，丢弃
  if (state.abort !== ctrl) return;
  state.abort = null;
  if (ctrl.signal.aborted && !result) { state.thinking = false; updateUI(); return; }

  state.thinking = false;
  stopAnim();
  if (!result) {
    // 极端情况兜底
    toast('AI 无可用落点');
    updateUI();
    return;
  }
  const coord = coordToName(result.x, result.y);
  state.aiMs = Math.round(performance.now() - t0);
  state.aiSource = result.source === 'api' ? 'DeepSeek API' :
    result.source === 'engine' ? '本地引擎' :
    result.source === 'engine-check' ? 'API + 引擎纠偏' : 'API 失败→引擎';
  state.aiDepth = (result.reason || '').startsWith('search') ? result.reason.replace('search', 'αβ ') : '—';
  // 写入日志
  const reasonLabel = (result.reason || '').startsWith('search') ? ('α-β 搜索 ' + result.reason.replace('search', '') + ' 层') : result.reason;
  logItem({
    who: 'AI',
    text: coord,
    meta: `${reasonLabel} · ${result.source} · ${state.aiMs}ms${result.detail ? ' · ' + result.detail : ''}`,
    kind: result.source === 'api' ? 'api' : result.source === 'engine-check' ? 'api' : 'engine',
  });
  // 落子
  if (state.board[idx(result.x, result.y)] === EMPTY) {
    placeStone(result.x, result.y, my);
  }
  if (state.over) { updateUI(); return; }
  state.turn = state.human;
  setStatus('yourturn', '轮到你了');
  updateUI();
}

function undo() {
  if (state.thinking) return;
  if (!state.moves.length) return;
  // 撤销一整回合（回到人类刚走之前）
  // 如果最后一步是 AI，先撤 AI 再撤人类；如果是人类（AI 还没走），撤人类
  let n = 0;
  while (state.moves.length && n < 2) {
    const m = state.moves[state.moves.length - 1];
    if (m.p === state.human) { state.moves.pop(); state.board[idx(m.x, m.y)] = EMPTY; n++; break; }
    state.moves.pop(); state.board[idx(m.x, m.y)] = EMPTY; n++;
    if (state.moves.length === 0) break;
    const prev = state.moves[state.moves.length - 1];
    if (prev.p === state.human) { state.moves.pop(); state.board[idx(prev.x, prev.y)] = EMPTY; break; }
  }
  state.over = false; state.winner = 0;
  renderer.winLine = null;
  state.turn = state.human;
  setStatus('yourturn', '已悔棋');
  if (state.moves.length === 0 && aiColor() === BLACK) {
    // AI 执黑的话，撤完空盘轮到 AI
    updateUI();
    scheduleAI();
    return;
  }
  updateUI();
}

// ---------- 事件 ----------
const canvas = $('board');

canvas.addEventListener('pointerdown', (e) => {
  const e2 = e;
  const pt = renderer.hitTest(e2.clientX, e2.clientY);
  if (!pt) return;
  if (state.over || state.thinking || state.turn !== state.human) return;
  humanMove(pt.x, pt.y);
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const pt = renderer.hitTest(e.clientX, e.clientY);
  const changed = (!!pt !== !!renderer.hover) || (pt && renderer.hover && (pt.x !== renderer.hover.x || pt.y !== renderer.hover.y));
  if (changed) { renderer.hover = pt; renderer.redraw(); }
});
canvas.addEventListener('pointerleave', () => { if (renderer.hover) { renderer.hover = null; renderer.redraw(); } });

$('btn-new').addEventListener('click', () => { newGame(); });
$('btn-undo').addEventListener('click', () => { undo(); });
$('btn-swap').addEventListener('click', () => {
  if (state.moves.length > 0 || state.thinking) return;
  state.human = 3 - state.human;
  toast(state.human === BLACK ? '你执黑先行' : '你执白后行，AI 先手');
  newGame();
});

// ---------- 设置 ----------
function openSettings() {
  const s = state.settings;
  const provSel = $('in-provider');
  provSel.innerHTML = '';
  for (const [k, v] of Object.entries(PRESETS)) {
    const o = document.createElement('option'); o.value = k; o.textContent = v.label; provSel.appendChild(o);
  }
  provSel.value = PRESETS[s.provider] ? s.provider : 'deepseek';
  $('in-url').value = s.baseUrl;
  $('in-model').value = s.model;
  $('in-key').value = s.apiKey;
  $('in-think').value = s.think;
  $('in-engine').value = s.engineGuard;
  $('in-timeout').value = s.timeoutSec;
  $('in-name').value = s.name || 'DeepSeek';
  fillModels(provSel.value);
  $('test-result').textContent = '';
  $('settings-modal').hidden = false;
}
function fillModels(prov) {
  const p = PRESETS[prov];
  const dl = $('model-list');
  dl.innerHTML = '';
  if (!p) return;
  for (const m of (p.models || [])) { const o = document.createElement('option'); o.value = m; dl.appendChild(o); }
}
$('btn-settings').addEventListener('click', openSettings);
$('btn-close-settings').addEventListener('click', () => { $('settings-modal').hidden = true; });
$('settings-modal').addEventListener('click', (e) => { if (e.target === $('settings-modal')) $('settings-modal').hidden = true; });
$('in-provider').addEventListener('change', (e) => {
  const p = PRESETS[e.target.value];
  if (!p) return;
  fillModels(e.target.value);
  if (e.target.value !== 'custom') {
    $('in-url').value = p.baseUrl;
    $('in-model').value = p.defaultModel;
  }
});
function collectSettings() {
  const cur = state.settings;
  return {
    ...cur,
    provider: $('in-provider').value,
    baseUrl: $('in-url').value.trim(),
    model: $('in-model').value.trim(),
    apiKey: $('in-key').value.trim(),
    think: $('in-think').value,
    engineGuard: $('in-engine').value,
    timeoutSec: Math.max(5, Math.min(300, parseInt($('in-timeout').value, 10) || 60)),
    name: ($('in-name').value.trim() || 'DeepSeek').slice(0, 16),
  };
}
$('btn-save').addEventListener('click', () => {
  state.settings = collectSettings();
  saveSettings(state.settings);
  idbSet('settings', state.settings);
  $('settings-modal').hidden = true;
  toast('设置已保存');
  updateUI();
});
$('btn-test').addEventListener('click', async () => {
  const s = collectSettings();
  const box = $('test-result');
  box.className = 'test-result'; box.textContent = '正在测试…';
  try {
    const t0 = performance.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort('timeout'), 30000);
    const r = await fetch(s.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.apiKey },
      body: JSON.stringify({ model: s.model, messages: [{ role: 'user', content: '只输出两个字：可用' }], max_tokens: 20, thinking: { type: 'disabled' } }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error('HTTP ' + r.status + (j.error ? ' ' + j.error.message : ''));
    }
    const j = await r.json();
    const txt = j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
    box.className = 'test-result ok';
    box.textContent = `连接成功（${Math.round(performance.now() - t0)}ms）模型：${j.model || s.model}，返回：${String(txt).slice(0, 40)}`;
  } catch (e) {
    box.className = 'test-result err';
    box.textContent = '连接失败：' + (e && e.message ? e.message : String(e));
  }
});

// ---------- 启动 ----------
(async function boot() {
  // 优先从 IndexedDB 读设置（Key 存这里），再合并 localStorage
  try {
    const stored = await idbGet('settings');
    if (stored && stored.apiKey) state.settings = { ...state.settings, ...stored };
  } catch (e) {}
  newGame();
})();
newGame();
// 让用户第一次看到设置提示（如果没 key）
if (!state.settings.apiKey) {
  setTimeout(() => { toast('首次使用：点击右上角 ⚙︎ 填入 DeepSeek API Key（只保存在本机）', 4200); }, 600);
}

// 暴露调试
window.__omok = { state, newGame, renderer };

// 视口变化（旋转、Safari 工具栏收起、进入全屏）时重算棋盘尺寸
window.addEventListener('resize', () => { if (renderer.resize) renderer.resize(); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (renderer.resize) renderer.resize(); });

// 注册 Service Worker（离线可用；不缓存 API 请求）
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

  try { ex['state'] = state; } catch(e) {}
  try { ex['renderer'] = renderer; } catch(e) {}
  try { ex['aiColor'] = aiColor; } catch(e) {}
  try { ex['setStatus'] = setStatus; } catch(e) {}
  try { ex['updateUI'] = updateUI; } catch(e) {}
  try { ex['logItem'] = logItem; } catch(e) {}
  try { ex['toast'] = toast; } catch(e) {}
  try { ex['newGame'] = newGame; } catch(e) {}
  try { ex['placeStone'] = placeStone; } catch(e) {}
  try { ex['onGameEnd'] = onGameEnd; } catch(e) {}
  try { ex['humanMove'] = humanMove; } catch(e) {}
  try { ex['scheduleAI'] = scheduleAI; } catch(e) {}
  try { ex['startAnim'] = startAnim; } catch(e) {}
  try { ex['stopAnim'] = stopAnim; } catch(e) {}
  try { ex['runAI'] = runAI; } catch(e) {}
  try { ex['undo'] = undo; } catch(e) {}
  try { ex['canvas'] = canvas; } catch(e) {}
  try { ex['openSettings'] = openSettings; } catch(e) {}
  try { ex['fillModels'] = fillModels; } catch(e) {}
  try { ex['collectSettings'] = collectSettings; } catch(e) {}
};
__req('app.js');
})();