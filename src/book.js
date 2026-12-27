// ============================================================
// 20. 帳本：每個角色和每種模式的戰績、單局最高紀錄、把紀錄搬到別台用的紀錄碼
// ============================================================
// 角色和模式各記一列：[局數, 贏, 擊倒, 倒下, 傷害]。最後一攤進前四算贏
const TOPS = { ko: ['擊倒', u => u.stats.ko], dmg: ['傷害', u => Math.round(u.stats.dmg)], token: ['代幣', u => u.stats.token], goal: ['進球', u => u.stats.goal], spot: ['占點秒數', u => Math.round(u.stats.spot)] };
const count0 = v => Number.isFinite(v) && v > 0 ? v : 0, rowOf = r => [0, 1, 2, 3, 4].map(i => count0(Array.isArray(r) ? r[i] : 0));
// 讀回來的帳本缺什麼就補 0。第一次開帳本時，之前玩過的局數放在 old，只算進總計
function loadBook(b, games = 0, wins = 0) {
  const has = !!b && typeof b === 'object' && !Array.isArray(b), out = { old: has && Array.isArray(b.old) ? [count0(b.old[0]), count0(b.old[1])] : [count0(games), Math.min(count0(games), count0(wins))], h: {}, m: {}, top: {}, run: 0, best: 0, first: 0 };
  if (!has) return out; for (const k of ['run', 'best', 'first']) out[k] = count0(b[k]);
  for (const h of HERO_IDS) if (b.h?.[h]) out.h[h] = rowOf(b.h[h]); for (const m of MODE_IDS) if (b.m?.[m]) out.m[m] = rowOf(b.m[m]);
  for (const k in TOPS) { const t = b.top?.[k]; if (Array.isArray(t) && count0(t[0]) && HEROES[t[1]]) out.top[k] = [t[0], t[1]]; } return out;
}
// 記一局，回傳這局破了哪些紀錄（第一次出現的不算破紀錄）
function writeBook(book, sim, me, win, draw) {
  const add = r => { r[0]++; r[1] += win ? 1 : 0; r[2] += me.stats.ko; r[3] += me.stats.down; r[4] += Math.round(me.stats.dmg); }, news = [];
  add(book.h[me.hero] ||= rowOf()); add(book.m[sim.mode] ||= rowOf()); if (sim.place === 1) book.first++;
  if (win) book.run++; else if (!draw) book.run = 0; if (book.run > book.best) { if (book.best >= 3) news.push(`${book.run} 連勝`); book.best = book.run; }
  for (const k in TOPS) { if (sim.safe && k === 'token') continue; const v = TOPS[k][1](me), was = book.top[k]?.[0] || 0; if (v > was) { if (was) news.push(`單局${TOPS[k][0]} ${k === 'dmg' ? kilo(v) : v}`); book.top[k] = [v, me.hero]; } }
  return news;
}
const kilo = n => n < 1000 ? n : (n / 1000).toFixed(1) + 'k';
const bookSum = b => { const s = [b.old[0], b.old[1]]; for (const r of Object.values(b.h)) { s[0] += r[0]; s[1] += r[1]; } return s; };

// 紀錄碼：只帶進度，不帶音量那些設定。後面跟著檢查碼，少複製一段就會認出來
const CARRY = ['hero', 'level', 'mode', 'maps', 'rank', 'games', 'wins', 'cards', 'wear', 'taught', 'superTip', 'ballTip', 'daily', 'book'];
const checkOf = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) >>> 0; return h.toString(36); };
function packCode(memo) { const o = {}; for (const k of CARRY) if (memo[k] !== undefined) o[k] = memo[k]; const s = btoa(JSON.stringify(o).replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))); return `YESHI1.${s}.${checkOf(s)}`; }
function readCode(text) {
  const m = /YESHI1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)/.exec(String(text).replace(/\s+/g, '')); if (!m || checkOf(m[1]) !== m[2]) return null;
  try { const d = JSON.parse(atob(m[1])), o = {}; if (!d || typeof d !== 'object' || Array.isArray(d)) return null; for (const k of CARRY) if (d[k] !== undefined) o[k] = d[k]; return o; } catch { return null; }
}
