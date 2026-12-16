// 引擎门面：对外提供 chooseMove / Engine，内部用 search.js 的 VCF + alpha-beta
import { opponent } from './board.js';
import { genCandidates, fivePts, forkPts, vcf, Searcher, isFiveAt, WIN } from './search.js';

export { vcf, fivePts as findFivePoints, genCandidates as candidates };


let _searcher = null;

export class Engine {
  findFivePoints(board, p) { return fivePts(board, p, 0); }
  findVCF(board, p, maxDepth = 12, timeMs = 300) { return vcf(board, p, maxDepth, timeMs); }
}

// 对外接口：返回 { x, y, p, reason, ... }
export function chooseMove(board, p, opts = {}) {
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
