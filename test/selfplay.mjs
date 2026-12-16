// 自对弈 + 速度基准 + 战术局面测试
import { SIZE, EMPTY, BLACK, WHITE, createBoard, idx, makesFive, winningLine } from '../src/board.js';
import { chooseMove, Engine } from '../src/engine.js';

function playGame(seed) {
  const b = createBoard();
  let p = BLACK;
  const moves = [];
  let maxMs = 0, total = 0;
  for (let ply = 0; ply < 200; ply++) {
    const t0 = Date.now();
    const m = chooseMove(b, p);
    const dt = Date.now() - t0;
    maxMs = Math.max(maxMs, dt); total += dt;
    if (!m) return { moves, winner: 0, maxMs, total };
    if (b[idx(m.x, m.y)] !== EMPTY) throw new Error('illegal move');
    b[idx(m.x, m.y)] = p;
    moves.push({ ...m, ply });
    if (makesFive(b, m.x, m.y, p)) return { moves, winner: p, maxMs, total };
    p = 3 - p;
  }
  return { moves, winner: 0, maxMs, total };
}

for (let g = 0; g < 3; g++) {
  const r = playGame(g);
  console.log(`game ${g}: winner=${r.winner} plies=${r.moves.length} totalMs=${r.total} maxMs=${r.maxMs}`);
  if (g === 0) {
    const last = r.moves.slice(-12).map(m => `${m.p===1?'B':'W'}${String.fromCharCode(65+m.x)}${m.y+1}(${m.reason})`);
    console.log('  tail:', last.join(' '));
  }
}
