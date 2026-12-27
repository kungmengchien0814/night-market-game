
// ============================================================
// 18. 排位賽：段位、加減分、電腦強度、下一場抽什麼
// ============================================================
// 每個段位有三顆星，每顆星 100 分；1500 分以上是夜市傳說。loss 是輸一場扣幾分。
const TIERS = [
  { name: '路邊攤', mark: '路', color: '#b0713a', deep: '#6b401d', loss: 8 },
  { name: '推車攤', mark: '車', color: '#7d97a5', deep: '#475c68', loss: 13 },
  { name: '固定攤', mark: '固', color: '#e3a318', deep: '#8f5f08', loss: 18 },
  { name: '人氣攤', mark: '旺', color: '#1f9d8c', deep: '#0f5c52', loss: 22 },
  { name: '排隊名店', mark: '名', color: '#8a52c9', deep: '#4f2c7b', loss: 25 },
  { name: '夜市傳說', mark: '傳', color: '#dc3127', deep: '#851510', loss: 28 }
];
const LEGEND = 1500, STARS = ['', '一星', '二星', '三星'];
function rankOf(p) {
  const t = Math.min(5, p / 300 | 0), top = t === 5, star = top ? 0 : (p % 300 / 100 | 0) + 1;
  return { t, star, tier: TIERS[t], label: TIERS[t].name + STARS[star], into: top ? p - LEGEND : p % 100, top };
}
const newRank = () => ({ p: 0, best: 0, w: 0, l: 0, streak: 0, bag: [], seen: {}, next: null, live: false });
// 讀回來的紀錄如果壞掉或地圖改過名字，就重抽下一場
const nextOk = n => !!n && !!MODES[n.mode] && MAPS[n.mode].some(m => m.id === n.map) && [n.pals, n.foes].every(L => Array.isArray(L) && L.length === 3 && L.every(h => HEROES[h]));
const loadRank = saved => { const r = Object.assign(newRank(), saved); return ['p', 'best', 'w', 'l', 'streak'].every(k => Number.isFinite(r[k]) && r[k] >= 0) ? r : newRank(); };

// 打完一場加減幾分。r：{ solo, place } 或 { win, draw }，另外有 mvp（自己是不是全隊最佳）
function rankDelta(rank, r) {
  const p = rank.p, loss = rankOf(p).tier.loss, why = [];
  let d;
  if (r.solo) { d = [40, 26, 14, 4, -.25, -.5, -.75, -1][r.place - 1]; if (d < 0) d = Math.round(d * loss); why.push([`第 ${r.place} 名`, d]); }
  else if (r.draw) { d = 5; why.push(['平手', 5]); }
  else if (r.win) {
    d = 30; why.push(['贏了', 30]); if (rank.streak >= 2) { d += 6; why.push([`${rank.streak + 1} 連勝`, 6]); } if (r.mvp) { d += 4; why.push(['最佳', 4]); }
  } else { d = -loss; why.push([r.quit ? '中途離開' : '輸了', -loss]); if (r.mvp) { d += 4; why.push(['最佳', 4]); } }
  const floor = Math.min(LEGEND, Math.floor(p / 300) * 300);        // 不會一次就掉段位：先停在門檻，再輸才會掉
  const least = p > floor ? floor : Math.min(p, Math.max(0, floor - 300)); if (d < 0 && p + d < least) { why.push(['保底', least - p - d]); d = least - p; }
  return { d, why };
}
function applyRank(rank, r) {
  const { d, why } = rankDelta(rank, r), from = rank.p, win = r.solo ? r.place <= 4 : !!r.win;
  rank.p += d; rank.best = Math.max(rank.best, rank.p); if (!r.draw) { if (win) { rank.w++; rank.streak++; } else { rank.l++; rank.streak = 0; } }
  rank.live = false; rank.next = null; return { from, to: rank.p, d, why };
}

// 段位越高，電腦反應越快、瞄得越準、越會躲。數字在三種難度之間平滑過渡，傳說再往上加一點。
const LADDER = [LEVELS.easy, LEVELS.normal, LEVELS.hard, { react: .11, err: .025, lead: 1, dodge: 1, gap: .27, think: .2, hold: .1 }];
function skill(x) { x = clamp(x, 0, 3); const i = Math.min(2, x | 0), q = x - i, a = LADDER[i], b = LADDER[i + 1], o = {}; for (const k of ['react', 'err', 'lead', 'dodge', 'gap', 'think', 'hold']) o[k] = a[k] + (b[k] - a[k]) * q; return o; }
const foeSkill = p => skill(p / 600 + .1), allySkill = p => skill(Math.max(.8, p / 640));

// 先抽好下一場：四種模式輪流出現，地圖避開上次玩過的那張
function rollNext(rank, rnd = Math.random) {
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  rank.bag = (rank.bag || []).filter(m => MODES[m]); if (!rank.bag.length) { rank.bag = mix(MODE_IDS); if (rank.bag[0] === rank.lastMode) rank.bag.push(rank.bag.shift()); }
  const mode = rank.bag.shift(), maps = MAPS[mode].filter(m => m.id !== (rank.seen || {})[mode]), map = maps[rnd() * maps.length | 0].id, all = mix(HERO_IDS);
  rank.lastMode = mode; (rank.seen ||= {})[mode] = map;
  return rank.next = { mode, map, pals: all.slice(0, 3), foes: mix(HERO_IDS).slice(0, 3), tastes: rollTastes(rnd) };        // 隊友多抽一個，免得跟玩家撞角色
}
const rollTastes = (rnd = Math.random) => Array.from({ length: 8 }, () => rnd() < .45 ? 0 : 1 + (rnd() * 3 | 0));      // 電腦角色隨機換口味，場上比較熱鬧
// 依照抽到的內容和玩家選的角色排出名單
function lineup(hero, next, flavor = 0) {
  const dress = L => L.map((r, i) => ({ ...r, flavor: i ? next.tastes?.[i] || 0 : flavor }));
  if (next.mode === 'solo') return dress([hero, ...HERO_IDS.filter(h => h !== hero)].map((h, i) => ({ hero: h, team: i, human: !i })));
  return dress([{ hero, team: 0, human: true }, ...next.pals.filter(h => h !== hero).slice(0, 2).map(h => ({ hero: h, team: 0 })), ...next.foes.map(h => ({ hero: h, team: 1 }))]);
}
