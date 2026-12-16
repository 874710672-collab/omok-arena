// 棋型识别：纯函数，给定棋盘、候选落点、玩家 p，返回该点的威胁特性。
// 形状码来自 patterns.js（9 格窗口 3 进制码 -> F.* 等级）。
import { SIZE, EMPTY, inBoard, makesFive, opponent } from './board.js';
import { F, shapeAt, lineShape } from './patterns.js';

export { shapeAt };
// dirShape(board, x, y, p, d) —— 在 (x,y) 落 p 子后第 d 个方向的形状
export function dirShape(board, x, y, p, d) {
  const defs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  return lineShape(board, x, y, p, defs[d][0], defs[d][1]);
}

function scanDirs(board, x, y, p) {
  // 返回每个方向的形状等级
  const out = [0, 0, 0, 0];
  for (let d = 0; d < 4; d++) out[d] = dirShape(board, x, y, p, d);
  return out;
}

/**
 * 分析在空位 (x,y) 落 p 子后的威胁结构。
 */
export function pointInfo(board, x, y, p) {
  if (board[y * SIZE + x] !== EMPTY) return null;
  const s = shapeAt(board, x, y, p);
  const info = {
    x, y, p,
    shape: s,
    five: s.five > 0,
    // 成五相关
    four: s.fours >= 1,             // 至少一个冲四（含活四）
    open4: s.live4 >= 1,
    live3: s.live3,
    four3: s.fours >= 1 && s.live3 >= 1,
    double4: s.fours >= 2,
    double3: s.live3 >= 2,
    sleep3: s.sleep3,
    live2: s.live2,
  };
  info.winNow = info.five;
  // 威胁等级（用于排序/候选筛选）
  if (info.five) info.threat = 7;
  else if (info.double4 || info.open4) info.threat = 6;   // 活四 / 双冲四
  else if (info.four3) info.threat = 5;                     // 四三
  else if (info.double3) info.threat = 4;                   // 双活三
  else if (info.four) info.threat = 3;                      // 单冲四
  else if (info.live3 >= 1) info.threat = 2;                // 单活三
  else if (info.sleep3 >= 1 && info.live2 >= 1) info.threat = 1;
  else if (info.live2 >= 1) info.threat = 1;
  else info.threat = 0;
  return info;
}

// 在 (x,y) 落 p 后，p 是否直接连五
export function isWinMove(board, x, y, p) {
  return board[y * SIZE + x] === EMPTY && makesFive(board, x, y, p);
}

// 某点落下后，对手能否立即成五（防守必要性分析用）
export function wouldGiveWin(board, x, y, p) {
  const b = board.slice();
  b[y * SIZE + x] = p;
  // 只在周边找对手的成五点：简单遍历邻居
  const lo = Math.max(0, x - 1), hi = Math.min(SIZE - 1, x + 1);
  for (let yy = Math.max(0, y - 1); yy <= Math.min(SIZE - 1, y + 1); yy++)
    for (let xx = lo; xx <= hi; xx++)
      if (b[yy * SIZE + xx] === EMPTY && makesFive(b, xx, yy, 3 - p)) return { x: xx, y: yy };
  return null;
}
