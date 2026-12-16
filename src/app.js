// 主程序：对局状态机 + 界面绑定
import { SIZE, BLACK, WHITE, EMPTY, createBoard, idx, makesFive, winningLine, coordToName, isFull } from './board.js';
import { BoardRenderer } from './render.js';
import { decideAIMove, loadSettings, saveSettings, DEFAULT_ENGINE } from './ai.js';
import { PRESETS } from './llm.js';
import { idbGet, idbSet } from './store.js';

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
