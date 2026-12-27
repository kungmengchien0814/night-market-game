
// ============================================================
// 18. 流程：點菜單（選角、選場地、排位）→ 布簾 → 倒數 → 對戰 → 結帳單
// ============================================================
const STEP = 1 / 60, touchUI = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch', touchUI);
const memo = (() => { try { const m = JSON.parse(localStorage.getItem('yeshi') || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } })();
const remember = o => { Object.assign(memo, o); try { localStorage.setItem('yeshi', JSON.stringify(memo)); } catch { /* 無痕模式就不記 */ } };

const sound = new Sound(); sound.sfxOn = memo.sfx !== false; sound.musicOn = memo.music !== false;
const stage = (() => { try { return new Stage($('gl')); } catch (e) { $('go').textContent = '這個瀏覽器開不了 3D 畫面'; throw e; } })();
const input = new Input($('pad'));
const FACES = stage.thumbs(), faces = (ids, team) => ids.map(h => `<img src="${FACES[h][team]}" alt="${HEROES[h].name}">`).join('');
let mode = 'menu', paused = false, sim = null, me = null, acc = 0, last = performance.now(), intro = 0, stop = 0, ending = 0, covered = false;
let hero = HERO_IDS.includes(memo.hero) ? memo.hero : 'boba', level = LEVELS[memo.level] ? memo.level : 'easy', tab = memo.tab === 'rank' ? 'rank' : 'free';
let game = MODES[memo.mode] ? memo.mode : 'token', spot = (memo.maps ||= {})[game] || 'any';       // 自由對戰選的模式與地圖；any 是隨機
const rank = loadRank(memo.rank);
let ranked = false, tally = null, rankNote = '';                      // 這一局是不是排位、打完的加減分、要提醒的話
const LEVEL_NAME = { easy: '小辣', normal: '中辣', hard: '大辣' };

// ---- 小地圖：選單縮圖、排位預告、最後一攤的小地圖都用這個畫 ----
const MAP_INK = { [T.CRATE]: '#f59a2c', [T.CART]: '#e4ecee', [T.TABLE]: '#fbf3e0', [T.MACHINE]: '#e23b2e', [T.BOX]: '#8a4a22' }, MAP_BASE = { terrazzo: ['#4f9992', '#488f88'], turf: ['#58a466', '#4e985d'], tile: ['#cdbb93', '#c4b088'], asphalt: ['#60709a', '#586890'] };
function drawMap(c, map, S = 4) {
  const w = map.rows[0].length, h = map.rows.length * 2 - 1, g = c.getContext('2d'), at = (x, y) => TILE_OF[y >= map.rows.length - 1 ? map.rows[y - map.rows.length + 1][x] : map.rows[map.rows.length - 1 - y][w - 1 - x]]; c.width = w * S; c.height = h * S; const [a, b] = MAP_BASE[map.floor];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * S, y * S, S, S); }
  if (map.mode !== 'solo') for (const [y, t] of [[h - 2, 0], [0, 1]]) { g.globalAlpha = .75; g.fillStyle = TEAM_COLOR[t]; g.fillRect(4 * S, y * S, (w - 8) * S, 2 * S); g.globalAlpha = 1; }
  for (const [x, y, r] of map.spots || []) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x * S, y * S, r * S, 0, TAU); g.fill(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x * S, y * S, (r - .5) * S, 0, TAU); g.fill(); }
  if (map.mode === 'ball') for (const t of [0, 1]) { g.fillStyle = '#1c2230'; g.beginPath(); g.ellipse(POT.x * S, t ? 0 : h * S, (POT.rx + .4) * S, (POT.ry + .4) * S, 0, 0, TAU); g.fill(); g.fillStyle = TEAM_COLOR[t]; g.beginPath(); g.ellipse(POT.x * S, t ? 0 : h * S, POT.rx * S, POT.ry * S, 0, 0, TAU); g.fill(); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = at(x, y); if (t === T.FLOOR) continue; if (t === T.STEAM) { g.fillStyle = '#ffffffd9'; g.beginPath(); g.arc((x + .5) * S, (y + .5) * S, S * .68, 0, TAU); g.fill(); continue; }
    if (t === T.MACHINE) { g.fillStyle = '#1c2230'; g.beginPath(); g.arc((x + .5) * S, (y + .5) * S, S * 1.05, 0, TAU); g.fill(); g.fillStyle = MAP_INK[t]; g.beginPath(); g.arc((x + .5) * S, (y + .5) * S, S * .75, 0, TAU); g.fill(); continue; }
    g.fillStyle = '#1c223073'; g.fillRect(x * S, y * S + S * .3, S, S); g.fillStyle = MAP_INK[t]; g.fillRect(x * S, y * S, S, S * .82);
  }
}

// ---- 段位燈籠 ----
const lantern = p => {
  const r = rankOf(p), c = r.tier;
  return `<svg class="lamp" viewBox="0 0 64 72" role="img" aria-label="${r.label}"><path d="M32 2v7M32 62v8M27 64v5M37 64v5" stroke="#1c2230" stroke-width="3" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="28" ry="24" fill="${c.color}" stroke="#1c2230" stroke-width="3.5"/><path d="M18 16c-7 12-7 28 0 40M46 16c7 12 7 28 0 40" fill="none" stroke="${c.deep}" stroke-width="2.5"/><rect x="19" y="8" width="26" height="7" rx="2.5" fill="#1c2230"/><rect x="19" y="57" width="26" height="7" rx="2.5" fill="#1c2230"/>
  <text x="32" y="${r.top ? 45 : 42}" text-anchor="middle" font-size="${r.top ? 27 : 23}" fill="#fff6e0">${c.mark}</text>${[1, 2, 3].slice(0, r.star).map((_, i, a) => `<path transform="translate(${32 + (i - (a.length - 1) / 2) * 11} 50.5) scale(.52)" d="m0-9 2.7 5.6 6.1.8-4.5 4.2 1.2 6L0 4.7l-5.5 2.9 1.2-6-4.5-4.2 6.1-.8z" fill="#ffe27a" stroke="#1c2230" stroke-width="2.5" paint-order="stroke"/>`).join('')}</svg>`;
};

// ---- 對戰中的介面 ----
const nums = []; let numI = 0; for (let i = 0; i < 22; i++) { const s = document.createElement('span'); s.className = 'num'; $('tags').append(s); nums.push(s); }
const pop = (el, from = 1.5, ms = 200) => el.animate([{ transform: `scale(${from})` }, { transform: 'scale(1)' }], ms);
const hud = {
  number([x, y], txt, cls) {
    const el = nums[numI++ % nums.length], jx = (Math.random() - .5) * 34; el.textContent = txt; el.className = 'num ' + cls; const T = (dy, s) => `translate(${x + jx}px,${y + dy}px) translate(-50%,-50%) scale(${s})`;
    el.getAnimations().forEach(a => a.cancel()); el.animate([{ transform: T(0, .5), opacity: 1 }, { transform: T(-20, cls === 'ko' ? 1.5 : 1.2), opacity: 1, offset: .2 }, { transform: T(-32, 1), opacity: 1, offset: .65 }, { transform: T(-46, .9), opacity: 0 }], { duration: cls === 'ko' ? 1100 : 720, easing: 'ease-out', fill: 'forwards' });
  },
  hurt() { $('ouch').animate([{ opacity: .8 }, { opacity: 0 }], 320); },
  freeze(t) { stop = Math.max(stop, t); },
  toast(txt, cls = '', ms = 2200) { const el = $('toast'); el.textContent = txt; el.className = cls; el.getAnimations().forEach(a => a.cancel()); el.animate([{ opacity: 0, transform: 'translate(-50%,-14px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: .1 }, { opacity: 1, transform: 'translate(-50%,0)', offset: .85 }, { opacity: 0, transform: 'translate(-50%,-6px)' }], { duration: ms, fill: 'forwards' }); },
  // 上方記分牌：每種模式看的東西不一樣
  score() {
    const v = sim.safe ? [sim.units.filter(u => u.alive).length, me.tokens] : sim.ball ? sim.score : sim.spots ? sim.hold.map(Math.floor) : [sim.teamTokens(0), sim.teamTokens(1)];
    for (const t of [0, 1]) {
      const n = v[t], el = $('s' + t); if (el._n === n) continue; const was = el._n; el._n = n; el.querySelector('b').textContent = sim.spots ? n + '%' : n;
      el.classList.toggle('full', sim.spots ? n >= 85 : !sim.ball && !sim.safe && n >= RULES.need); el.querySelectorAll('u').forEach((p, i) => p.classList.toggle('on', i < n)); if (sim.spots) el.querySelector('s').style.setProperty('--w', n + '%');
      if (n && was >= 0 && !sim.spots) pop(el.querySelector('b'));
    }
  },
  count(team, start, n = RULES.hold) {
    const el = $('count'); el.hidden = team < 0; if (team < 0) { if (start) this.toast('倒數中斷！', 'warn', 1300); return; }
    el.className = 't' + team; el.querySelector('b').textContent = n; if (!start) pop(el.querySelector('b'), 1.35, 240);
    el.querySelector('span').textContent = team === 0 ? '我方領先，守住！' : '敵方快贏了，去搶回來！'; if (start) this.toast(team === 0 ? '湊滿 10 枚！撐過 15 秒' : '敵方湊滿 10 枚了！', team === 0 ? 'ally' : 'foe');
  },
  clock() { const t = Math.max(0, Math.ceil((sim.safe ? 123 : sim.rule.time) - sim.time)), s = sim.overtime ? '加時' : `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; if (this._c !== s) { this._c = s; $('clock').textContent = s; $('clock').classList.toggle('hot', t <= 20); } },
  superBar() { const q = Math.round(me.super * 40) / 40; if (this._s !== q) { this._s = q; $('stickS').style.setProperty('--q', q); $('stickS').classList.toggle('ready', q >= 1); } },
  superReady() { $('stickS').animate([{ scale: 1.35 }, { scale: 1 }], 320); if (!memo.superTip) { remember({ superTip: 1 }); this.toast(input.touch ? '大招好了！點黃色按鈕' : '大招好了！按空白鍵', 'warn'); } },
  // 貢丸足球
  goal(e, u) { const s = sim.score; if (sim.phase === 'play') big(e.team === 0 ? '進球！' : '被進球…', e.team === 0 ? 'win' : 'lose'); this.toast(`${u ? (u === me ? '你' : u.h.name) + (e.own ? '踢進自家湯鍋' : '踢進了') + '，' : ''}${s[0]} 比 ${s[1]}`, e.team === 0 ? 'ally' : 'foe', 2000); input.reset(); },
  kickoff() { big('開踢！'); },
  gotBall() { input.held = false; if (!memo.ballTip) { remember({ ballTip: 1 }); this.toast(input.touch ? '拿到貢丸了！右邊拖曳踢出去' : '拿到貢丸了！左鍵踢出去', 'warn'); } },
  kickIcon() { const h = sim.holds(me); if (this._h !== h) { this._h = h; $('stickR').classList.toggle('kick', h); $('stickS').classList.toggle('kick', h); } },
  // 最後一攤
  left(u, by) { const n = sim.units.filter(f => f.alive).length; if (me.alive && n > 1) this.toast(by === me ? `你打倒了${u.h.name}，剩 ${n} 攤` : `${u.h.name}收攤了，剩 ${n} 攤`, by === me ? 'ally' : '', 1500); },
  mini() {
    const c = $('mini'); if (!this.base) { this.base = document.createElement('canvas'); } if (this._m !== sim) { this._m = sim; this._mt = 0; drawMap(this.base, { ...sim.map, rows: sim.map.rows.map(r => r.replace(/B/g, '.')) }, 4); }
    if (sim.time < this._mt) return; this._mt = sim.time + .15; const g = c.getContext('2d'), s = sim.safe, S = 4, X = W * S, Y = H * S; g.drawImage(this.base, 0, 0);
    g.fillStyle = '#8a4a22'; for (const i of sim.boxes.keys()) g.fillRect(i % W * S - 1, (i / W | 0) * S - 1, 6, 6); g.fillStyle = '#e0302b'; for (const i of sim.boxes.keys()) g.fillRect(i % W * S + 1, (i / W | 0) * S + 1, 2, 2);
    if (sim.time > 14) { const n = sim.safeAt(sim.time + 12); g.fillStyle = '#2a1f2bb8'; g.fillRect(0, 0, X, s.t * S); g.fillRect(0, s.b * S, X, Y); g.fillRect(0, s.t * S, s.l * S, (s.b - s.t) * S); g.fillRect(s.r * S, s.t * S, X, (s.b - s.t) * S); g.strokeStyle = '#fff6e0'; g.lineWidth = 2; g.strokeRect(n.l * S, n.t * S, (n.r - n.l) * S, (n.b - n.t) * S); }
    g.fillStyle = '#1c2230'; g.beginPath(); g.arc(me.x * S, me.y * S, 6.5, 0, TAU); g.fill(); g.fillStyle = '#7dff6a'; g.beginPath(); g.arc(me.x * S, me.y * S, 4.5, 0, TAU); g.fill();
  },
  // 重要的東西在畫面外就用箭頭指出來：貢丸、圈圈、安全的地方、帶最多代幣的敵人
  arrow() {
    const el = $('arrow'); let f = null, kind = '';
    if (sim.ball) { const b = sim.ball; kind = 'ball'; if (!b.sunk && !sim.holds(me)) f = b; }
    else if (sim.spots) { kind = 'spot'; if (me.alive) for (const s of sim.spots) { const d = hyp(s.x - me.x, s.y - me.y) + (s.own === 0 ? 8 : 0); if (!f || d < f.d) f = { x: s.x, y: s.y, d }; } }
    else if (sim.safe) { kind = 'spot'; if (me.alive && sim.time > 15) { const s = sim.safeAt(sim.time + 2.5); if (!sim.inSafe(me.x, me.y, s)) f = { x: clamp(me.x, Math.min(W / 2, s.l + 1.5), Math.max(W / 2, s.r - 1.5)), y: clamp(me.y, Math.min(H / 2, s.t + 1.5), Math.max(H / 2, s.b - 1.5)) }; } }
    else if (sim.count.team === 1 && me.alive) for (const u of sim.units) if (u.team === 1 && u.alive && u.tokens && sim.sees(0, u) && (!f || u.tokens > f.tokens)) f = u;
    if (this._k !== kind) { this._k = kind; el.className = kind; }
    const [x, y] = f ? stage.screen(wx(f.x), .6, wz(f.y)) : [0, 0], w = stage.w, h = stage.h, top = sim.safe && w < h ? 200 : 88, bot = w < h ? h - 250 : h - 30; el.hidden = !f || (x > 12 && x < w - 12 && y > 58 && y < bot); if (el.hidden) return;
    const px = clamp(x, 34, w - 34), py = clamp(y, top, bot), a = Math.atan2(y - py || y - h / 2, x - px || (x - w / 2) * .02); el.style.transform = `translate(${px}px,${py}px)`; el.firstElementChild.style.transform = `rotate(${a}rad)`; el.lastElementChild.textContent = kind ? '' : f.tokens;
  },
  dead(by) { if (!sim.rule.respawn) return; $('dead').hidden = false; $('dead').querySelector('span').textContent = by ? `被${by.h.name}打倒了` : '被打倒了'; },
  alive() { $('dead').hidden = true; }
};
const big = (txt, cls = '') => { const b = $('big'); b.textContent = txt; b.className = cls + (String(txt).length > 4 ? ' long' : ''); b.getAnimations().forEach(a => a.cancel()); b.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.9)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .75 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.85)' }], { duration: cls ? 1700 : 780, fill: 'forwards' }); };

// ---- 布簾轉場：一條布寫一個字，落下來遮住換場 ----
const wait = ms => new Promise(ok => setTimeout(ok, ms));
async function curtain(title, note, fn) {
  if (curtain.on) return; curtain.on = true; const box = $('curtain'); box.innerHTML = [...title].map(c => `<i><b>${c}</b></i>`).join('') + (note ? `<p>${note}</p>` : ''); box.hidden = false; const strips = [...box.querySelectorAll('i')], tail = box.querySelector('p');
  const run = (a, b, ease) => Promise.race([wait(900), Promise.all(strips.map((s, i) => s.animate([{ transform: `translateY(${a})` }, { transform: `translateY(${b})` }], { duration: calm ? 1 : 300, delay: calm ? 0 : i * 45, easing: ease, fill: 'both' }).finished))]);
  sound.play('drape'); tail?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: calm ? 0 : 300, fill: 'both' }); await run('-102%', '0', 'cubic-bezier(.2,.9,.3,1)');
  covered = true; await wait(30); try { fn(); } catch (e) { box.hidden = true; curtain.on = covered = false; throw e; } await wait(note ? 800 : 160);
  covered = false; stage.zoom = 1.5; last = performance.now(); sound.play('drape'); tail?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'both' }); await run('0', '-102%', 'cubic-bezier(.6,0,.9,.5)'); box.hidden = true; curtain.on = false;
}

// ---- 開局、暫停、結束 ----
const MIX = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 自由對戰：隊友和對手每局重抽；地圖選隨機就從這個模式裡抽一張
let lastMap = '';
function freeMatch() { const L = MAPS[game], pick = L.find(m => m.id === spot) || MIX(L.length > 1 ? L.filter(m => m.id !== lastMap) : L)[0]; return { mode: game, map: pick.id, pals: MIX(HERO_IDS).slice(0, 3), foes: MIX(HERO_IDS).slice(0, 3) }; }
function launch() { if (curtain.on) return; sound.unlock(); sound.play('ui'); const cfg = tab === 'rank' ? rank.next : freeMatch(), map = mapById(cfg.map); curtain(MODES[cfg.mode].name, `${tab === 'rank' ? '排位賽・' : ''}${map.name}`, () => startMatch(cfg)); }
function startMatch(cfg = tab === 'rank' ? rank.next : freeMatch()) {
  ranked = tab === 'rank'; tally = null; lastMap = cfg.map; if (ranked) rank.live = true; remember({ hero, level, tab, rank, games: (memo.games || 0) + 1 });
  const foe = ranked ? foeSkill(rank.p) : level, pal = ranked ? allySkill(rank.p) : 'normal', map = mapById(cfg.map);
  sim = new Sim({ map, seed: Date.now() % 1e9, roster: lineup(hero, cfg).map(r => ({ ...r, level: r.human ? undefined : r.team ? foe : pal })) });
  me = sim.units[0]; stage.start(sim, me); input.reset(); input.used = {}; mode = 'intro'; intro = 2.1; acc = stop = 0; paused = false;
  for (const m of MODE_IDS) document.body.classList.toggle('m-' + m, m === sim.mode);
  for (const id of ['menu', 'over', 'pauseBox', 'placeBox', 'howBox', 'dead', 'count', 'arrow']) $(id).hidden = true; $('hud').hidden = $('tags').hidden = false; $('mini').hidden = !sim.safe;
  const [a, b] = sim.safe ? ['還剩', '辣椒'] : ['我方', '敵方']; $('s0').querySelector('small').textContent = a; $('s1').querySelector('small').textContent = b;
  for (const t of [0, 1]) $('s' + t)._n = -1; hud._c = hud._s = hud._h = null; hud.kickIcon(); hud.score(); hud.clock(); hud.superBar(); if (sim.safe) hud.mini(); hud.toast(sim.rule.aim, '', 4600); $('tips').className = 'show';
  sound.speed = 1; sound.stopMusic(); sound.startMusic(sim.mode); $('big').textContent = '';
}
function toMenu() {
  mode = 'menu'; paused = false; sim = me = null; input.on = false; input.reset(); stage.clear(); sound.stopMusic(); $('hud').hidden = $('tags').hidden = $('over').hidden = $('pauseBox').hidden = true; $('menu').hidden = false; showTab(tab, true); layout();
}
const goMenu = () => { sound.play('ui'); curtain('夜市搶攤', '', toMenu); };
function setPause(p) {
  if (mode !== 'play' || paused === p) return; paused = p; input.on = !p; input.reset(); $('pauseBox').hidden = !p; $('redo').hidden = ranked; $('quit').textContent = ranked ? '放棄（算輸）' : '回點菜單'; $('quit')._sure = false; $('quit').parentElement.classList.toggle('one', ranked);
  if (p) { sound.stopMusic(); $('resume').focus({ preventScroll: true }); } else { sound.startMusic(sim.mode); last = performance.now(); }
}
function quit() {
  if (ranked) { const q = $('quit'); if (!q._sure) { const d = rankDelta(rank, { quit: true }).d; q._sure = true; q.textContent = d ? `再按一次就離開，扣 ${-d} 分` : '再按一次就離開'; return; } applyRank(rank, { quit: true }); rollNext(rank); remember({ rank }); }
  goMenu();
}

// 表現分數：拿來選最佳
const pts = u => u.stats.goal * 2600 + u.stats.ko * 900 + u.stats.dmg * .12 + (sim.safe ? 0 : u.stats.token * 260) + u.stats.spot * 130 + u.stats.heal * .15 - u.stats.down * 250;
const bestOf = L => L.reduce((a, b) => pts(b) > pts(a) ? b : a);
function finish(e) {
  mode = 'ending'; ending = 2.1; input.on = false; input.reset(); $('count').hidden = $('dead').hidden = $('arrow').hidden = true; sound.stopMusic();
  const solo = !!sim.safe, win = solo ? sim.place <= 4 : e.team === 0, draw = !solo && e.team < 0;
  if (solo) big(sim.place === 1 ? '撐到最後！' : `第 ${sim.place} 名`, win ? 'win' : 'lose'); else big(draw ? '平手！' : win ? '大賣啦！' : '收攤了…', win ? 'win' : 'lose');
  sound.play(win ? 'win' : 'lose'); if (win) { remember({ wins: (memo.wins || 0) + 1 }); for (const u of sim.units) if (u.team === 0 && u.alive) stage.fx.burst(wx(u.x), wz(u.y), ['#ffd23f', '#fff3d6', '#ff7a4a', '#2e9dff'], 16, { v: 3.5, up: 8, s: 1.2, life: 1.5, y: 1.2 }); }
  if (ranked) { tally = applyRank(rank, solo ? { solo, place: sim.place } : { win, draw, mvp: bestOf(sim.units.filter(u => u.team === 0)) === me }); rollNext(rank); remember({ rank }); }
}
const kilo = n => n < 1000 ? n : (n / 1000).toFixed(1) + 'k';
function showResult() {
  mode = 'over'; const U = sim.units, solo = !!sim.safe, win = solo ? sim.place <= 4 : sim.winner === 0, draw = !solo && sim.winner < 0, sec = Math.round(sim.time);
  $('overT').textContent = solo ? sim.place === 1 ? '撐到最後！' : `第 ${sim.place} 名` : draw ? '平手' : win ? '大賣啦！' : '收攤了…'; $('over').className = 'sheet ' + (win ? 'win' : draw ? 'draw' : 'lose') + (solo ? ' solo' : '');
  $('overS').textContent = solo ? `撐了 ${sec} 秒，打倒 ${me.stats.ko} 個對手` : sim.ball ? `我方 ${sim.score[0]} 比 ${sim.score[1]} 敵方，共 ${sec} 秒` : sim.spots ? `我方占 ${Math.floor(sim.hold[0])}%，敵方占 ${Math.floor(sim.hold[1])}%，共 ${sec} 秒` : { hold: win ? '我方守住了 10 枚代幣' : '敵方守住了 10 枚代幣', time: win ? '時間到，我方代幣比較多' : '時間到，敵方代幣比較多', draw: '加時也分不出勝負' }[sim.reason] + `，共 ${sec} 秒`;
  // 帳單：團體戰分兩隊列，最後一攤照名次列
  const mvp = solo ? [] : [0, 1].map(t => bestOf(U.filter(u => u.team === t))), col = solo ? ['辣椒', u => u.tokens] : sim.ball ? ['進球', u => u.stats.goal] : sim.spots ? ['占點', u => Math.round(u.stats.spot) + ' 秒'] : ['代幣', u => u.stats.token];
  const who = u => `<th><img src="${FACES[u.hero][u.team ? 1 : 0]}" alt=""><span>${u === me ? '你' : u.h.name}</span>${mvp.includes(u) ? '<mark>最佳</mark>' : ''}</th>`, row = u => `<tr class="t${u.team ? 1 : 0}${u === me ? ' me' : ''}">${solo ? `<td class="no">${u.place || '在場'}</td>` : ''}${who(u)}<td>${u.stats.ko}</td>${solo ? '' : `<td>${u.stats.down}</td>`}<td>${col[1](u)}</td><td>${kilo(u.stats.dmg)}</td></tr>`;
  $('bill').innerHTML = `<tr>${solo ? '<td class="no">名次</td>' : ''}<th>品項</th><td>擊倒</td>${solo ? '' : '<td>倒下</td>'}<td>${col[0]}</td><td>傷害</td></tr>` + (solo ? [...U].sort((a, b) => a.place - b.place || pts(b) - pts(a)).map(row).join('') : [0, 1].map(t => U.filter(u => u.team === t).map(row).join('')).join('<tr class="cut"><td colspan="5"></td></tr>'));
  $('wins').textContent = ranked ? `排位 ${rank.w} 勝 ${rank.l} 敗・最高 ${rank.best} 分` : `累計 ${memo.games || 1} 局，贏 ${memo.wins || 0} 局`; $('again').textContent = ranked ? `下一場：${MODES[rank.next.mode].name}` : '再來一局'; $('home').textContent = ranked ? '回點菜單' : '換角色或場地';
  $('rankUp').hidden = !ranked; if (ranked) countRank(tally); $('over').hidden = false; $('hud').hidden = $('tags').hidden = true; $('over').scrollTop = 0; $('again').focus({ preventScroll: true });
}

// ---- 排位面板 ----
const rankBar = (p, note) => { const r = rankOf(p); return `${lantern(p)}<div><b>${r.label}<em>${p} 分</em></b><i><s style="width:${r.top ? 100 : r.into}%;background:${r.tier.color}"></s></i><small>${note}</small></div>`; };
const nextStar = p => { const r = rankOf(p); return r.top ? '最高段位，看你能衝到幾分' : `再 ${100 - r.into} 分升${r.star === 3 ? '上' + TIERS[r.t + 1].name : STARS[r.star + 1]}`; };
function showRank(note) {
  const n = rank.next, map = mapById(n.map), L = lineup(hero, n);
  $('rankNow').innerHTML = rankBar(rank.p, note || nextStar(rank.p) + (rank.w + rank.l ? `・${rank.w} 勝 ${rank.l} 敗` : '')); drawMap($('next').querySelector('canvas'), map, map.mode === 'solo' ? 3 : 4);
  $('next').querySelector('b').textContent = `下一場：${MODES[n.mode].name}・${map.name}`; $('next').querySelector('p').innerHTML = n.mode === 'solo' ? `<span>對手</span>${faces(L.slice(1).map(r => r.hero), 1)}` : `<span>隊友</span>${faces(L.slice(1, 3).map(r => r.hero), 0)}<span>對手</span>${faces(n.foes, 1)}`;
}
// 結帳時分數慢慢加上去，升星升段會亮一下
function countRank({ from, to, d, why }) {
  const box = $('rankUp'), draw = p => { box.innerHTML = rankBar(p, why.map(([t, n]) => `${t} ${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`).join('・')); }; draw(from); const tag = document.createElement('strong'); tag.className = d < 0 ? 'down' : 'up'; tag.textContent = (d < 0 ? '−' : '+') + Math.abs(d); box.append(tag);
  const t0 = performance.now() + 500, D = calm ? 1 : 900, ticket = countRank.id = (countRank.id || 0) + 1; let was = rankOf(from), seen = from;
  const go = now => {
    if (countRank.id !== ticket || $('over').hidden && mode !== 'over') return; const q = clamp((now - t0) / D, 0, 1), p = Math.round(from + (to - from) * (1 - (1 - q) ** 2)), r = rankOf(p);
    if (p !== seen) { seen = p; if (r.label !== was.label) { box.querySelector('.lamp').outerHTML = lantern(p); if (p > from) { pop(box.querySelector('.lamp'), 1.5, 420); sound.play(r.t > was.t ? 'rankUp' : 'ready'); box.classList.add('glow'); } was = r; } box.querySelector('b').innerHTML = `${r.label}<em>${p} 分</em>`; const s = box.querySelector('s'); s.style.width = (r.top ? 100 : r.into) + '%'; s.style.background = r.tier.color; sound.play('point'); }
    if (q < 1) requestAnimationFrame(go); else if (rankOf(to).t > rankOf(from).t) box.querySelector('small').textContent = `升上${rankOf(to).tier.name}了！`; else if (rankOf(to).t < rankOf(from).t) box.querySelector('small').textContent = `掉回${rankOf(to).tier.name}，下一場贏回來`;
  }; box.classList.remove('glow'); requestAnimationFrame(go);
}

// ---- 點菜單 ----
const mark = (box, id, attr = 'aria-checked') => { for (const b of $(box).children) { const on = b.dataset.id === id; b.setAttribute(attr, on); b.tabIndex = on ? 0 : -1; } };
const pct = (v, a, b) => Math.round(28 + (v - a) / (b - a) * 72);
function showHero(id, quiet) {
  hero = id; const h = HEROES[id]; stage.pick = HERO_IDS.indexOf(id); mark('heroes', id); if (!quiet) { remember({ hero }); sound.unlock(); sound.play('pickHero'); const a = stage.menu.actors[stage.pick]; a.squash = .3; a.kick = 1; }
  $('hName').textContent = h.name; $('hFood').textContent = `${h.food}・${h.role}`;
  $('stats').innerHTML = [['血量', pct(h.hp, 3300, 5500)], ['速度', pct(h.speed, 2.75, 3.2)], ['射程', pct(h.range, 2.7, 9.4)]].map(([n, p]) => `<div><span>${n}</span><i><s style="width:${p}%"></s></i></div>`).join('');
  $('atk').innerHTML = `<b>${h.atk.name}</b>${h.atk.text}`; $('sup').innerHTML = `<b>${h.sup.name}</b>${h.sup.text}`; if (rank.next) showRank();
}
function showLevel(l, quiet) { level = l; mark('levels', l); if (!quiet) { remember({ level }); sound.unlock(); sound.play('ui'); } }
const DICE = '<svg class="dice" viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="8" fill="#fff6e0" stroke="#1c2230" stroke-width="3"/><g fill="#d9362b"><circle cx="15.5" cy="15.5" r="3.6"/><circle cx="32.5" cy="15.5" r="3.6"/><circle cx="24" cy="24" r="3.6"/><circle cx="15.5" cy="32.5" r="3.6"/><circle cx="32.5" cy="32.5" r="3.6"/></g></svg>';
// 自由對戰現在選的場地
function showPlace() {
  const m = MAPS[game].find(x => x.id === spot), b = $('place'), c = b.querySelector('canvas'); b.querySelector('b').textContent = MODES[game].name; b.querySelector('small').textContent = m ? m.name : '隨機地圖'; c.hidden = !m; b.querySelector('.dice')?.remove(); if (m) drawMap(c, m, game === 'solo' ? 3 : 4); else c.insertAdjacentHTML('beforebegin', DICE);
}
function showTab(t, quiet) {
  const note = rankNote; rankNote = ''; tab = t; mark('tabs', t, 'aria-selected'); $('free').hidden = t !== 'free'; $('ranked').hidden = t !== 'rank'; if (t === 'rank') showRank(note); else showPlace(); if (!quiet) { remember({ tab }); sound.unlock(); sound.play('ui'); }
  const m = t === 'rank' ? rank.next.mode : game; $('sub').textContent = t === 'rank' ? '排位賽・' + rankOf(rank.p).label : `${m === 'solo' ? '8 人混戰' : '3 對 3'}・${MODES[m].name}`; stage.menu.setPlace(t === 'rank' ? mapById(rank.next.map) : MAPS[game].find(x => x.id === spot) || MAPS[game][0]); layout();
}
// 選場地的視窗：上面選模式，下面選地圖
function showMaps(m) {
  showMaps.mode = m; mark('modes', m, 'aria-selected'); $('modeRule').textContent = MODES[m].rule; const now = m === game ? spot : (memo.maps || {})[m] || 'any';
  $('maps').innerHTML = [...MAPS[m], { id: 'any', name: '隨機' }].map(x => `<button data-id="${x.id}" aria-pressed="${x.id === now}">${x.id === 'any' ? DICE : '<canvas></canvas>'}<span>${x.name}</span></button>`).join(''); $('maps').querySelectorAll('canvas').forEach((c, i) => drawMap(c, MAPS[m][i], m === 'solo' ? 4 : 6));
}
const openPlace = () => { sound.unlock(); sound.play('ui'); showMaps(game); $('placeBox').hidden = false; $('modes').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
const shut = () => { const open = ['howBox', 'placeBox'].find(id => !$(id).hidden); if (!open) return false; $(open).hidden = true; sound.unlock(); sound.play('ui'); $(open === 'howBox' ? 'how' : 'place').focus({ preventScroll: true }); return true; };

$('heroes').innerHTML = HERO_IDS.map(id => `<button role="radio" data-id="${id}"><img src="${FACES[id][0]}" alt="" draggable="false"><span>${HEROES[id].name}</span></button>`).join('');
const pickIn = (box, fn) => {       // 一排選項：點選，或用方向鍵換
  $(box).onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.id); };
  $(box).onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = [...$(box).children], n = k[(k.indexOf(document.activeElement) + d + k.length) % k.length]; n.focus(); n.click(); };
};
pickIn('heroes', id => showHero(id)); pickIn('levels', id => showLevel(id)); pickIn('tabs', id => showTab(id)); pickIn('modes', id => { sound.play('ui'); showMaps(id); });
$('maps').onclick = e => { const b = e.target.closest('button'); if (!b) return; game = showMaps.mode; spot = b.dataset.id; memo.maps = { ...memo.maps, [game]: spot }; remember({ mode: game }); showTab('free', true); shut(); };
$('place').onclick = openPlace; $('go').onclick = launch; $('again').onclick = launch; $('home').onclick = goMenu; $('pause').onclick = () => setPause(true); $('resume').onclick = () => { sound.play('ui'); setPause(false); }; $('quit').onclick = quit; $('redo').onclick = launch;
$('how').onclick = () => { $('howBox').hidden = false; $('howOk').focus({ preventScroll: true }); }; $('howOk').onclick = shut; document.querySelectorAll('[data-shut]').forEach(b => { b.onclick = shut; }); for (const id of ['howBox', 'placeBox']) $(id).addEventListener('click', e => { if (e.target === $(id)) shut(); });
const toggles = () => { for (const b of document.querySelectorAll('[data-toggle]')) { const on = { sfx: sound.sfxOn, music: sound.musicOn, shake: stage.shakeOn }[b.dataset.toggle]; b.setAttribute('aria-pressed', on); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-toggle]'); if (!b) return; const k = b.dataset.toggle; sound.unlock(); if (k === 'sfx') sound.setSfx(!sound.sfxOn); else if (k === 'music') sound.setMusic(!sound.musicOn); else stage.shakeOn = !stage.shakeOn; remember({ sfx: sound.sfxOn, music: sound.musicOn, shake: stage.shakeOn }); toggles(); sound.play('ui'); });
stage.shakeOn = memo.shake ?? !calm; toggles();
addEventListener('keydown', e => { if ((e.code === 'KeyP' || e.code === 'Escape') && !shut()) setPause(!paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPause(true); sound.ctx?.suspend?.(); } else { last = performance.now(); sound.ctx?.resume?.(); } });

// 依畫面大小決定選單時角色要站在哪裡
function layout() {
  const w = innerWidth, h = innerHeight; stage.resize(w, h); if ($('menu').hidden) return; const b = $('board').getBoundingClientRect(); $('tabs').style.left = w < h ? '' : b.right + 12 + 'px'; const s = (w < h ? $('tabs') : $('slip')).getBoundingClientRect(), s2 = $('slip').getBoundingClientRect();
  stage.box = w < h ? { x: w / 2, y: (b.bottom + s.top) / 2, w, h: Math.max(90, s.top - b.bottom) } : { x: s2.left / 2, y: (b.bottom + h) / 2, w: s2.left, h: h - b.bottom };
}
new ResizeObserver(layout).observe($('app'));

function tick(now) {
  const ms = now - last; last = now; let dt = clamp(ms / 1000, 0, .1);
  if (paused) return;
  if (!covered) stage.watch(ms);
  if (mode === 'intro' && !covered) {
    const was = Math.ceil(intro / .7); intro -= dt; const n = Math.ceil(intro / .7);
    if (n !== was || !$('big').textContent) { if (n > 0 && n < 4) { big(n); sound.play('count'); } }
    if (intro <= 0) { mode = 'play'; input.on = true; big(sim.ball ? '開踢！' : sim.spots ? '占攤！' : sim.safe ? '開吃！' : '開搶！'); sound.play(sim.ball ? 'whistle' : 'go'); }
  }
  let k = 1;
  if (mode === 'play' || mode === 'ending') {
    let q = dt; if (stop > 0) { stop -= dt; q *= .08; } if (mode === 'ending') q *= .4;
    if (mode === 'play') input.poll(stage, me);
    acc = Math.min(acc + q, .2); while (acc >= STEP) { sim.step(STEP, input); acc -= STEP; }
    k = acc / STEP; const ev = sim.events.splice(0); stage.handle(ev, sound, hud);
    const over = ev.find(e => e.t === 'over'); if (over) finish(over);
    hud.score(); hud.clock(); hud.superBar(); hud.kickIcon(); if (sim.safe) hud.mini(); if (mode === 'play') hud.arrow(); if (!me.alive) $('dead').querySelector('b').textContent = Math.max(1, Math.ceil(me.respawn));
    if (mode === 'play') { const t = $('tips'); if (t.className && ((input.used.L && input.used.R) || sim.time > 14)) t.className = ''; }
    if (mode === 'ending' && (ending -= dt) <= 0) showResult();
  }
  stage.frame(dt, k, mode === 'play' ? input.aim : null);
}

if (rank.live) { const r = applyRank(rank, { quit: true }); rankNote = r.d ? `上一場中途離開，扣 ${-r.d} 分` : '上一場中途離開，算輸一場'; } if (!nextOk(rank.next)) rollNext(rank); remember({ rank });      // 打到一半關掉網頁，算輸一場
showHero(hero, true); showLevel(level, true); showTab(tab, true); layout(); stage.menu.x = stage.menu.at(stage.pick);
document.fonts?.load(`60px ${FONT_SIGN.split(',')[0]}`, SIGNS.map(s => s[0]).join('') + '貢丸湯攤').then(() => { stage.world.refreshSigns(); layout(); }).catch(() => {});
document.fonts?.ready.then(layout);
document.body.classList.add('ready'); $('go').disabled = false; $('go').textContent = '開戰';
stage.r.setAnimationLoop(() => tick(performance.now()));
