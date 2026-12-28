// 檢查每張地圖：每列一樣長、左右旋轉對稱、出生點沒被擋住、每個空地都走得到、馬路上沒有東西
import { G } from './load.mjs';
const { ALL_MAPS, MODES, T, TILE_OF, makeGrid, canWalk } = G;
let bad = 0;
for (const m of ALL_MAPS) {
  const w = m.rows[0].length, err = [];
  m.rows.forEach((r, i) => { if (r.length !== w) err.push(`第 ${i + 1} 列長度 ${r.length}，應該是 ${w}`); for (const c of r) if (!(c in TILE_OF)) err.push(`看不懂的符號 ${c}`); });
  if ([...m.rows[0]].reverse().join('') !== m.rows[0]) err.push('第一列（正中央那列）左右要對稱');
  const g = makeGrid(m), W = m.w, H = m.h, starts = m.starts.length ? m.starts : MODES[m.mode].seats, at = ([x, y]) => (y | 0) * W + (x | 0);
  for (const p of starts) if (!canWalk(g[at(p)]) || g[at(p)] === T.STEAM) err.push(`出生點被擋住 ${p}`);
  const seen = new Set([at(starts[0])]), todo = [...seen];
  while (todo.length) { const i = todo.pop(), x = i % W, y = i / W | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, j = b * W + a; if (a >= 0 && b >= 0 && a < W && b < H && canWalk(g[j]) && !seen.has(j)) { seen.add(j); todo.push(j); } } }
  if (m.road) for (const y of [m.road - 1, m.road, H - m.road - 1, H - m.road]) for (let x = 0; x < W; x++) if (g[y * W + x] !== T.FLOOR) err.push(`馬路上有東西：第 ${y + 1} 列第 ${x + 1} 格`);
  const walk = g.filter(canWalk).length; if (seen.size !== walk) err.push(`有 ${walk - seen.size} 格走不到`);
  console.log(`${m.id} ${MODES[m.mode].name}・${m.name}（${W}×${H}）`, err.length ? '✗ ' + err.join('；') : '✓'); bad += err.length;
}
process.exit(bad ? 1 : 0);
