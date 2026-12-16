// 五子棋规则与棋盘工具（15x15，无禁手，连五或以上即胜）
// 棋盘坐标：col 0..14 = A..O，row 0..14 = 1..15

export const SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

export function idx(x, y) { return y * SIZE + x; }
export function inBoard(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }

export function opponent(p) { return p === BLACK ? WHITE : BLACK; }

export function coordToName(x, y) {
  return String.fromCharCode(65 + x) + (y + 1);
}

export function nameToCoord(s) {
  const m = /^\s*([A-Oa-o])\s*[,，\s]?\s*(\d{1,2})\s*$/.exec(String(s || ''));
  if (!m) return null;
  const x = m[1].toUpperCase().charCodeAt(0) - 65;
  const y = parseInt(m[2], 10) - 1;
  if (!inBoard(x, y)) return null;
  return { x, y };
}

export function createBoard() {
  return new Int8Array(SIZE * SIZE);
}

export function cloneBoard(b) { return new Int8Array(b); }

export function isFull(board) {
  for (let i = 0; i < board.length; i++) if (board[i] === EMPTY) return false;
  return true;
}

// 判断在 (x,y) 落 p 子后是否连五（含长连，无禁手）
export function makesFive(board, x, y, p) {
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
export function winningLine(board, x, y, p) {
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
export function neighborhood(board, radius = 2) {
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
export function boardFromMoves(moves) {
  const board = createBoard();
  for (const m of moves) board[idx(m.x, m.y)] = m.p;
  return board;
}

// 序列化 与 反序列化（存档 / 发送给 AI）
export function serializeMoves(moves) {
  return moves.map(m => `${m.p === BLACK ? 'B' : 'W'}:${coordToName(m.x, m.y)}`).join(',');
}

export function parseMoves(str) {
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
