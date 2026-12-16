// 棋型识别：位运算线扫描（每点沿 4 方向取 11 格线段，按 2 位/格打包成 22 位整数查表）
//
// 线段编码：每个格子 2 bit
//   00 = 空   01 = 我方   10 = 对方或墙
// 11 格线段：k = -5..+5，中心 k=0 为落子点（置为我方）。
// 先构造 22 位整数 code，再查表得到形状等级。
//
// 形状等级（越大越好）：
//  0 无  1 眠二  2 活二  3 眠三  4 活三(含跳活三)  5 冲四  6 活四(必杀)  7 连五

export const F = {
  NONE: 0, SLEEP2: 1, LIVE2: 2, SLEEP3: 3, LIVE3: 4, FOUR: 5, LIVE4: 6, FIVE: 7,
};
export const SHAPE_NAMES = ['无', '眠二', '活二', '眠三', '活三', '冲四', '活四', '连五'];

export const LINE_DEFS = [[1, 0], [0, 1], [1, 1], [1, -1]];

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
export function lineShape(board, x, y, p, dx, dy) {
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
export function dirShapes(board, x, y, p, out) {
  const res = out || [0, 0, 0, 0];
  res[0] = lineShape(board, x, y, p, 1, 0);
  res[1] = lineShape(board, x, y, p, 0, 1);
  res[2] = lineShape(board, x, y, p, 1, 1);
  res[3] = lineShape(board, x, y, p, 1, -1);
  return res;
}

const _sh = [0, 0, 0, 0];

// 综合形状
export function shapeAt(board, x, y, p) {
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

export const dirShape = lineShape;
export { DX, DY };
