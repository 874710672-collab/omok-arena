// AI 决策：DeepSeek 直连（选点） + 本地引擎（兜底/校验）
// 原则：不放水。API 有战术性失误时，用本地引擎纠偏；纯战术必胜/必堵走本地引擎，不浪费 API 调用。
import { BLACK, WHITE, SIZE, EMPTY, makesFive, idx } from './board.js';
import { chooseMove } from './engine.js';
import { buildPrompt, callLLM, parseAnswer } from './llm.js';

export const DEFAULT_ENGINE = {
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

export function loadSettings() {
  try {
    const raw = localStorage.getItem('omok-arena-settings-v1');
    if (!raw) return { ...DEFAULT_ENGINE };
    return { ...DEFAULT_ENGINE, ...JSON.parse(raw) };
  } catch (e) { return { ...DEFAULT_ENGINE }; }
}

export function saveSettings(s) {
  try { localStorage.setItem('omok-arena-settings-v1', JSON.stringify(s)); } catch (e) {}
}

// 某方是否已有直成五点（一步获胜点）/ 成五威胁点（活四、双四）
export function quickThreats(board, p) {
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
export function localFacts(board, my) {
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
export async function decideAIMove(board, my, moves, settings, onStage, signal) {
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
