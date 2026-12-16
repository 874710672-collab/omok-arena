// 搜索与威胁工具：候选生成、成五点、VCF、alpha-beta
import { EMPTY, opponent, neighborhood } from './board.js';
import { F, lineShape } from './patterns.js';
import { evalBoard } from './evaluate.js';

export const WIN = 1 << 24;
const SHP = [0, 2600, 6000, 30000, 90000, 400000, 9000000, 60000000];

export function dirs(board, x, y, p) {
  return [
    lineShape(board, x, y, p, 1, 0),
    lineShape(board, x, y, p, 0, 1),
    lineShape(board, x, y, p, 1, 1),
    lineShape(board, x, y, p, 1, -1),
  ];
}

// 汇总形状 -> {five, live4, four, live3, sleep3, live2}
export function summ(sh) {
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

export function rankOf(s) {
  if (s.five) return 7;
  if (s.live4 || s.four >= 2) return 6;
  if (s.four >= 1 && s.live3 >= 1) return 5;
  if (s.live3 >= 2) return 4;
  if (s.four >= 1) return 3;
  if (s.live3 >= 1) return 2;
  if (s.sleep3 >= 1 && s.live2 >= 1) return 1;
  return 0;
}

export function scoreOf(s) {
  return SHP[rankOf(s)] + s.live2 * 15 + s.sleep3 * 6 + s.live3 * 20 + s.four * 60;
}

// 直接成五点（先查邻域内已有棋子的 2 格范围）
export function fivePts(board, p, max = 0) {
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

export function isFiveAt(board, x, y, p) {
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
export function genCandidates(board, my, limit = 12, radius = 2) {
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
export function forkPts(board, p) {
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
export function vcf(board, p, depth = 10, budgetMs = 300) {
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

export function zkey(board) {
  let s = 0;
  for (let i = 0; i < 225; i++) {
    const v = board[i];
    if (v) s = (s * 31 + v * (i + 1) + i) | 0;
    if (v) s = (s ^ (v * 0x9E3779B1)) | 0;
  }
  return s;
}

export class Searcher {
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
