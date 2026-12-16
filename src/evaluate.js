// 全局静态估值：4 方向 5 格窗口的形状分求和（正值 = my 优）
import { F } from './patterns.js';

// 窗口内只有 my 子数 a（1..5）或只有 opp 子数 b 时的分值
const W = [0, 2, 12, 90, 900, 1800000];

export function evalBoard(board, my) {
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
