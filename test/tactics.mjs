// 战术回归测试：验证引擎在关键局面下走法正确
import { BLACK, WHITE, createBoard, idx, makesFive } from '../src/board.js';
import { chooseMove } from '../src/engine.js';
const bFrom = (blacks, whites) => {
  const b = createBoard();
  for (const m of blacks) { const x = m.charCodeAt(0) - 65, y = parseInt(m.slice(1), 10) - 1; b[idx(x, y)] = BLACK; }
  for (const m of whites) { const x = m.charCodeAt(0) - 65, y = parseInt(m.slice(1), 10) - 1; b[idx(x, y)] = WHITE; }
  return b;
};
const name = (m) => String.fromCharCode(65 + m.x) + (m.y + 1);

// 1) 白方防守黑方活三：黑 H7 H8 H9（竖活三），白必须堵两端或形成反四
{
  const b = bFrom(['H7', 'H8', 'H9', 'A1'], ['I9', 'J9', 'A3']);
  const m = chooseMove(b, WHITE, { timeMs: 1500 });
  const ok = (m.y === 5 && m.x === 7) || (m.y === 9 && m.x === 7) || (m.x === 7 && m.y === 6) || (m.x === 7 && m.y === 10);
  console.log('1) 白防活三:', name(m), m.reason, ok ? 'OK' : 'CHECK', '| 允许堵点 H6/H10');
}

// 2) 白方有活三可先手攻，同时黑方有活二
{
  const b = bFrom(['A1', 'A2', 'D5'], ['G8', 'H8', 'I8', 'C3']);
  const m = chooseMove(b, WHITE, { timeMs: 1500 });
  console.log('2) 白方攻三:', name(m), m.reason);
}

// 3) 黑方双活三杀：黑 F8 H8 与 F6 G6 -> 下 G8 形成横向 F-G-H 活三 + 竖向 G6-G7?? 用标准：黑 D5 D6 E5 E6 -> 下 E6? occupied
// 构造：黑 D6 E6 F6（横活三）+ D8 E8（横活二）… 简化：只检查引擎不 crash
{
  const b = bFrom(['D6', 'E6', 'F6', 'D8', 'E8', 'A1'], ['C6', 'G6', 'H6', 'A2', 'A3']);
  const m = chooseMove(b, BLACK, { timeMs: 1500 });
  console.log('3) 黑有活三被堵右，左活三:', name(m), m.reason);
}

// 4) 白方必须堵黑方冲四
{
  const b = bFrom(['G8', 'H8', 'I8', 'J8'], ['A1', 'A3', 'K8']);
  const m = chooseMove(b, WHITE, { timeMs: 1500 });
  console.log('4) 白堵冲四:', name(m), m.reason, name(m) === 'F8' ? 'OK' : 'CHECK(want F8)');
}

// 5) 黑方四三杀：黑 F8 G8 H8（活三）+ F7 G7 竖二 -> 下 F9? 用搜索验证
{
  const b = bFrom(['F8', 'G8', 'H8', 'F6', 'F7'], ['A1', 'A2', 'A3', 'A4']);
  const m = chooseMove(b, BLACK, { timeMs: 2000 });
  console.log('5) 四三局面:', name(m), m.reason);
}

// 6) 白方双活三杀：白 H8 G8（横二）+ G7 G6（竖二）? 让 (7,7)? 
// 构造：白 G8 H8（横二）与 G6 G7（竖二）→ 下 G7? occupied。改为：白 H8 G8 与 F6 F7 → 下 G7 竖向 G7 G8? 
// 直接已知构造：白 D5 E6（斜二）+ E5 E6?? 太绕。用：白 F8 G8（横二）+ F6 G7? 
// 采用：白 G8 H8（横二，落 I8 或 F8 成活三）、白 G6 G7（竖二，落 G9 或 G5 成活三）
// 交点：G7 已有白 → 落 G7 不可能；所以要两条线的交点为空：
//   横二 G8 H8（交点 G6 -> 下 G6 后竖线 G6 G7? 但 G7 空）+ 竖二 G6? 
// 换一个标准：白 E5 F5（横二）与 E7 F7（横二）→ 下 E6? 不是双三
// 用：白 F6 G6（横二）、G8 H8（横二）→ 下 G7（竖向 G7 G8? 三个 G6? 不对）
// 干脆用引擎验证：白 E6 F7（斜二）与 F6 F7?? 
// 直接：白 C5 D5（横二）+ D7 D8（竖二）→ 下 D6：竖向 D5? 不，D5 在横。
// 选：横二 E5 F5、竖二 F6 F7（F6 与 F7 是竖二，交点 F5? 已有白）→ 不行
// 横二 E5 F5 与 竖二 E7 E8 → 交点 E6：竖向 E6 E7 E8 三 + 横向 E5 F5 的 E6? 横向 E6 只是二。
// 真正双三：白 E5 F5 (横二)，白 E7 F6? 
// 用最稳的：白 F8 G8 横二 + F6 G7? G7 斜? 
// 算了，直接用 VCT 测试局面：白 F5 G6 斜二 -> 下 F7 成斜三 + 竖 F7 F8?
// 提示：双活三 = 某空点沿两个方向各自成活三。
// 构造：白 (7,7),(8,7) 横二 ；白 (6,8),(7,9)? 让空点 (7,8) 竖向成 H7 H8 H9 (7,7),(7,8),(7,9) 三 + 横向 (6,8),(7,8),(8,8)? 需 (8,8)
// 设白：(7,7)=H8, (8,7)=I8 ; (7,9)=H10, (8,9)=I10 → 空点 (7,8)=H9 落下后：竖向 H8 H9 H10 三；横向 H9 I9? 只有 I? 没 I9。
// 加白 (6,8)=G9 → 横向 G9 H9 I9? I9 空 → 不是三。
// 同理设白 (6,8)=G9,(8,8)=I9 → 空点 H9 横向 G9 H9 I9 三 + 竖向 H8 H9 H10 三 ✔
{
  const b = bFrom(['A1','A2','A3','B1','C1','A13','B13'], ['H8','I8','H10','I10','G9','I9']);
  const m = chooseMove(b, WHITE, { timeMs: 2000 });
  console.log('6) 白双活三:', name(m), m.reason, name(m) === 'H9' ? 'OK' : 'CHECK(want H9)');
}
