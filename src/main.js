
// ============================================================
// 22. 流程：點菜單（選角、選場地、排位）→ 布簾 → 倒數 → 對戰 → 結帳單
// ============================================================
const STEP = 1 / 60, touchUI = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch', touchUI);
const memo = (() => { try { const m = JSON.parse(localStorage.getItem('yeshi') || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } })();
const remember = o => { Object.assign(memo, o); try { localStorage.setItem('yeshi', JSON.stringify(memo)); } catch { /* 無痕模式就不記 */ } };

const sound = new Sound(); sound.vol = [0, 1].map(i => { const v = memo.vol?.[i]; return Number.isFinite(v) ? clamp(v, 0, 1) : 1; }); sound.sfxOn = memo.sfx !== false && sound.vol[0] > 0; sound.musicOn = memo.music !== false && sound.vol[1] > 0;
const stage = (() => { try { return new Stage($('gl')); } catch (e) { $('go').textContent = '這個瀏覽器開不了 3D 畫面'; throw e; } })();
const input = new Input($('pad'));
// 大頭照：用到才拍，拍過就留著。list 是 [角色, 隊伍, 口味]
const Faces = {
  done: {}, need(list) { const todo = list.filter(k => !this.done[k]); if (todo.length) stage.thumbs(todo).forEach((url, i) => { this.done[todo[i]] = url; }); },
  get(h, t = 0, f = 0) { const k = [h, t, f]; this.need([k]); return this.done[k]; },
  row(L) { this.need(L.map(r => [r.hero, r.team ? 1 : 0, r.flavor || 0])); return L.map(r => `<img src="${this.get(r.hero, r.team ? 1 : 0, r.flavor || 0)}" alt="${HEROES[r.hero].name}">`).join(''); }
};
// 集點卡與穿哪個口味
const cards = memo.cards && typeof memo.cards === 'object' ? memo.cards : {}, wear = memo.wear && typeof memo.wear === 'object' ? memo.wear : {};
const stampsOf = h => clamp(cards[h] | 0, 0, CARD), wearOf = h => { const f = wear[h] | 0; return f > 0 && f < openFlavors(stampsOf(h)) ? f : 0; };
let mode = 'menu', paused = false, sim = null, me = null, acc = 0, last = performance.now(), intro = 0, stop = 0, ending = 0, covered = false;
let hero = HERO_IDS.includes(memo.hero) ? memo.hero : 'boba', level = LEVELS[memo.level] ? memo.level : 'easy', tab = ['rank', 'daily'].includes(memo.tab) ? memo.tab : 'free';
let game = MODES[memo.mode] ? memo.mode : 'token', spot = (memo.maps ||= {})[game] || 'any';       // 自由對戰選的模式與地圖；any 是隨機
const rank = loadRank(memo.rank), book = loadBook(memo.book, memo.games, memo.wins);
let ranked = false, special = null, tally = null, rankNote = '', drill = false, stamped = null, look = 0;                      // 這一局是不是排位、是不是今日特餐、打完的加減分、要提醒的話

// ---- 小地圖：選單縮圖、排位預告、最後一攤的小地圖都用這個畫 ----
const MAP_INK = { [T.CRATE]: '#f59a2c', [T.CART]: '#e4ecee', [T.TABLE]: '#fbf3e0', [T.MACHINE]: '#e23b2e', [T.BOX]: '#8a4a22' }, MAP_BASE = { terrazzo: ['#4f9992', '#488f88'], turf: ['#58a466', '#4e985d'], tile: ['#cdbb93', '#c4b088'], asphalt: ['#60709a', '#586890'] };
function drawMap(c, map, S = 4) {
  const w = map.rows[0].length, h = map.rows.length * 2 - 1, g = c.getContext('2d'), at = (x, y) => TILE_OF[y >= map.rows.length - 1 ? map.rows[y - map.rows.length + 1][x] : map.rows[map.rows.length - 1 - y][w - 1 - x]]; c.width = w * S; c.height = h * S; const [a, b] = MAP_BASE[map.floor];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * S, y * S, S, S); }
  for (const y of map.road ? [map.road, h - map.road] : []) { g.fillStyle = '#3a456b'; g.fillRect(0, (y - 1) * S, c.width, S * 2); g.fillStyle = '#ffd23f'; for (let x = .5; x < w; x += 2) g.fillRect(x * S, (y - .14) * S, S, S * .28); }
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
// 倒下時的小提醒：怎麼對付打倒你的角色
const COUNTER = { boba: '貼近才痛，跟他保持距離打', tang: '射得遠但很脆，繞過去貼身打', tofu: '會隔牆丟，不要站著不動', sausage: '只能貼身打，邊退邊射就贏', mango: '被冰到會變慢，先閃再反擊', qball: '子彈會反彈，別躲在牆角', corn: '他連射時左右閃，別走直線', cotton: '護盾六秒就消失，等一下再打' };
const nums = []; let numI = 0; for (let i = 0; i < 22; i++) { const s = document.createElement('span'); s.className = 'num'; $('tags').append(s); nums.push(s); }
const pop = (el, from = 1.5, ms = 200) => el.animate([{ transform: `scale(${from})` }, { transform: 'scale(1)' }], ms);
const hud = {
  number([x, y], txt, cls) {
    const el = nums[numI++ % nums.length], jx = (Math.random() - .5) * 34; el.textContent = txt; el.className = 'num ' + cls; const T = (dy, s) => `translate(${x + jx}px,${y + dy}px) translate(-50%,-50%) scale(${s})`;
    el.getAnimations().forEach(a => a.cancel()); el.animate([{ transform: T(0, .5), opacity: 1 }, { transform: T(-20, cls === 'ko' ? 1.5 : 1.2), opacity: 1, offset: .2 }, { transform: T(-32, 1), opacity: 1, offset: .65 }, { transform: T(-46, .9), opacity: 0 }], { duration: cls === 'ko' ? 1100 : 720, easing: 'ease-out', fill: 'forwards' });
  },
  combo(n) { const el = $('combo'); el.textContent = ['', '', '買一送一！', '加量不加價！', '全場大賣！'][Math.min(n, 4)]; el.dataset.n = Math.min(n, 4); el.getAnimations().forEach(a => a.cancel()); el.animate([{ opacity: 0, transform: 'translateX(-50%) rotate(-9deg) scale(2.1)' }, { opacity: 1, transform: 'translateX(-50%) rotate(-4deg) scale(1)', offset: .14 }, { opacity: 1, transform: 'translateX(-50%) rotate(-4deg) scale(1)', offset: .78 }, { opacity: 0, transform: 'translateX(-50%) rotate(-4deg) scale(.9)' }], { duration: 1700, fill: 'forwards' }); },
  // 快倒下時畫面邊緣發紅、有心跳聲
  danger(dt) { const on = mode === 'play' && me.alive && me.hp < me.max * .3; if (this._d !== on) { this._d = on; $('low').hidden = !on; this._beat = .15; } if (on && (this._beat -= dt) <= 0) { this._beat = .95; sound.play('beat'); } },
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
  // 記分牌下面的布條：平常收起來，今日特餐會寫著規則
  ribbon() { const el = $('count'); el.hidden = !special; el.className = 'day'; el.textContent = special ? special.name : ''; this._bar = undefined; },
  // 湊滿代幣的倒數：直接用記分牌中間那一格，不要擋住打架的地方
  count(team, start, n = RULES.hold) {
    const el = $('count'), c = $('clock'); el.hidden = team < 0; if (start) this._bar = undefined; c.className = team < 0 ? '' : `run t${team}${n <= 5 ? ' last' : ''}`; this._c = null; if (team < 0) { this.ribbon(); if (start) this.toast('倒數中斷！', 'warn', 1300); return; }
    c.firstChild.textContent = n; el.className = 't' + team; el.textContent = team === 0 ? '守住！' : '去搶回來！'; if (!start) pop(c.firstChild, 1.4, 240); else this.toast(team === 0 ? '湊滿 10 枚！撐過 15 秒' : '敵方湊滿 10 枚了！', team === 0 ? 'ally' : 'foe');
  },
  clock() { if ($('clock').className.startsWith('run')) return; const t = Math.max(0, Math.ceil((sim.safe ? 123 : sim.rule.time) - sim.time)), s = sim.overtime ? '加時' : `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; if (this._c !== s) { this._c = s; $('clock').firstChild.textContent = s; $('clock').classList.toggle('hot', t <= 20); } },
  superBar() { const q = Math.round(me.super * 40) / 40; if (this._s !== q) { this._s = q; $('stickS').style.setProperty('--q', q); $('stickS').classList.toggle('ready', q >= 1); } },
  superReady() { $('stickS').animate([{ scale: 1.35 }, { scale: 1 }], 320); if (!memo.superTip && !drill) { remember({ superTip: 1 }); this.toast(input.say('大招好了！點黃色按鈕', '大招好了！按空白鍵', '大招好了！按 LT'), 'warn'); } },
  // 貢丸足球
  goal(e, u) { const s = sim.score; if (sim.phase === 'play') big(e.team === 0 ? '進球！' : '被進球…', e.team === 0 ? 'win' : 'lose'); this.toast(`${u ? (u === me ? '你' : u.h.name) + (e.own ? '踢進自家湯鍋' : '踢進了') + '，' : ''}${s[0]} 比 ${s[1]}`, e.team === 0 ? 'ally' : 'foe', 2000); input.reset(); },
  kickoff() { big('開踢！'); },
  gotBall() { input.held = false; if (!memo.ballTip) { remember({ ballTip: 1 }); this.toast(input.say('拿到貢丸了！右邊拖曳踢出去', '拿到貢丸了！左鍵踢出去', '拿到貢丸了！按 RT 踢出去'), 'warn'); } },
  kickIcon() { const h = sim.holds(me); if (this._h !== h) { this._h = h; $('stickR').classList.toggle('kick', h); $('stickS').classList.toggle('kick', h); } },
  // 最後一攤
  left(u, by) { const n = sim.units.filter(f => f.alive).length; if (me.alive && n > 1 && (by === me || n === 4 || n === 2)) this.toast(n === 2 ? '剩兩攤，最後對決！' : n === 4 ? '進前四名了！' : `你打倒了${u.h.name}，剩 ${n} 攤`, by === me ? 'ally' : 'warn', 1500); },
  mini() {
    const c = $('mini'); if (!this.base) { this.base = document.createElement('canvas'); } if (this._m !== sim) { this._m = sim; this._mt = 0; drawMap(this.base, { ...sim.map, rows: sim.map.rows.map(r => r.replace(/B/g, '.')) }, 4); }
    if (sim.time < this._mt) return; this._mt = sim.time + .15; const g = c.getContext('2d'), s = sim.safe, S = 4, X = W * S, Y = H * S; g.drawImage(this.base, 0, 0);
    g.fillStyle = '#8a4a22'; for (const i of sim.boxes.keys()) g.fillRect(i % W * S - 1, (i / W | 0) * S - 1, 6, 6); g.fillStyle = '#e0302b'; for (const i of sim.boxes.keys()) g.fillRect(i % W * S + 1, (i / W | 0) * S + 1, 2, 2);
    if (sim.time > 14) { const n = sim.safeAt(sim.time + 12); g.fillStyle = '#2a1f2bb8'; g.fillRect(0, 0, X, s.t * S); g.fillRect(0, s.b * S, X, Y); g.fillRect(0, s.t * S, s.l * S, (s.b - s.t) * S); g.fillRect(s.r * S, s.t * S, X, (s.b - s.t) * S); g.strokeStyle = '#fff6e0'; g.lineWidth = 2; g.strokeRect(n.l * S, n.t * S, (n.r - n.l) * S, (n.b - n.t) * S); }
    const q = sim.truck; if (q && (q.on || q.soon && sim.time % .5 < .3)) { const x = q.on ? q.x : q.dir > 0 ? 1.5 : W - 1.5; g.fillStyle = '#1c2230'; g.fillRect((x - 2.2) * S, (q.y - 1.4) * S, 4.4 * S, 2.8 * S); g.fillStyle = '#ffc62e'; g.fillRect((x - 1.8) * S, (q.y - 1) * S, 3.6 * S, 2 * S); }
    g.fillStyle = '#1c2230'; g.beginPath(); g.arc(me.x * S, me.y * S, 6.5, 0, TAU); g.fill(); g.fillStyle = '#7dff6a'; g.beginPath(); g.arc(me.x * S, me.y * S, 4.5, 0, TAU); g.fill();
  },
  // 重要的東西在畫面外就用箭頭指出來：貢丸、圈圈、安全的地方、帶最多代幣的敵人
  arrow() {
    const el = $('arrow'); let f = null, kind = '';
    if (sim.ball) { const b = sim.ball; kind = 'ball'; if (!b.sunk && !sim.holds(me)) f = b; }
    else if (sim.spots) { kind = 'spot'; if (me.alive) for (const s of sim.spots) { const d = hyp(s.x - me.x, s.y - me.y) + (s.own === 0 ? 8 : 0); if (!f || d < f.d) f = { x: s.x, y: s.y, d }; } }
    else if (sim.safe) { kind = 'spot'; if (me.alive && sim.time > 15) { const s = sim.safeAt(sim.time + 2.5); if (!sim.inSafe(me.x, me.y, s)) f = { x: clamp(me.x, Math.min(W / 2, s.l + 1.5), Math.max(W / 2, s.r - 1.5)), y: clamp(me.y, Math.min(H / 2, s.t + 1.5), Math.max(H / 2, s.b - 1.5)) }; } }
    else if (drill) { kind = 'spot'; const at = LESSONS[coach.i]?.at; if (at) f = { x: DRILL[at][0], y: DRILL[at][1] }; }
    else if (sim.count.team === 1 && me.alive) for (const u of sim.units) if (u.team === 1 && u.alive && u.tokens && sim.sees(0, u) && (!f || u.tokens > f.tokens)) f = u;
    if (this._k !== kind) { this._k = kind; el.className = kind; }
    const [x, y] = f ? stage.screen(wx(f.x), .6, wz(f.y)) : [0, 0], w = stage.w, h = stage.h, bar = $('top').offsetHeight ? (this._bar ??= $('top').getBoundingClientRect().bottom) : 50, half = el.offsetWidth / 2 || 27, top = sim.safe && w < h ? 200 : Math.abs(x - w / 2) < 200 ? bar + half + 8 : half + 12, bot = w < h ? h - 250 : h - 30; el.hidden = !f || (x > 12 && x < w - 12 && y > bar && y < bot); if (el.hidden) return;
    const e = 34 + (this.edge || 0), px = clamp(x, e, w - e), py = clamp(y, top, bot), a = Math.atan2(y - py || (y - h / 2) * .02, x - px || (x - w / 2) * .02); el.style.transform = `translate(${px}px,${py}px)`; el.firstElementChild.style.transform = `rotate(${a}rad)`; el.lastElementChild.textContent = kind ? '' : f.tokens;
  },
  // 倒下時放在下方，順便教怎麼對付那個角色
  dead(by, kind) { if (!sim.rule.respawn) return; const d = $('dead'); d.hidden = false; this._rt = me.respawn; d.querySelector('span').textContent = by ? `被${by.h.name}打倒了` : kind === 'truck' ? '被垃圾車撞倒了' : '被打倒了'; d.querySelector('small').textContent = by ? COUNTER[by.hero] || '' : kind === 'truck' ? '聽到音樂就快離開馬路' : ''; },
  wait() { const d = $('dead'); d.querySelector('b').textContent = Math.max(1, Math.ceil(me.respawn)); d.querySelector('i').style.setProperty('--q', clamp(me.respawn / (this._rt || 1), 0, 1).toFixed(2)); },
  // 誰打倒誰：角落留最近幾條，幾秒後淡掉
  feed(by, u, kind) {
    const box = $('feed'), p = document.createElement('p'), t = f => f.team ? 1 : 0, face = f => `<i class="t${t(f)}"><img src="${Faces.get(f.hero, t(f), f.flavor)}" alt=""></i>`; if (by === me || u === me) p.className = 'me'; p.innerHTML = (by ? face(by) : `<em>${kind === 'truck' ? '垃圾車' : '油煙'}</em>`) + '<svg viewBox="0 0 12 14"><path d="M1 1l10 6-10 6z"/></svg>' + face(u);
    box.append(p); while (box.children.length > (document.body.classList.contains('big') ? 4 : 3)) box.firstChild.remove(); p.animate([{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'scale(1)', offset: .05 }, { opacity: 1, transform: 'scale(1)', offset: .9 }, { opacity: 0, transform: 'scale(.95)' }], { duration: 5200, fill: 'forwards' }).onfinish = () => p.remove();
  },

  alive() { $('dead').hidden = true; }
};
const big = (txt, cls = '') => { const b = $('big'); b.textContent = txt; b.className = cls + (String(txt).length > 4 ? ' long' : ''); b.getAnimations().forEach(a => a.cancel()); b.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.9)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .75 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.85)' }], { duration: cls ? 1700 : 780, fill: 'forwards' }); };

// ---- 布簾轉場：一條布寫一個字，落下來遮住換場 ----
const wait = ms => new Promise(ok => setTimeout(ok, ms));
async function curtain(title, note, fn) {
  if (curtain.on) return; curtain.on = true; const box = $('curtain'); box.style.setProperty('--n', title.length); box.innerHTML = [...title].map(c => `<i><b>${c}</b></i>`).join('') + (note ? `<p>${note}</p>` : ''); box.hidden = false; const strips = [...box.querySelectorAll('i')], tail = box.querySelector('p');
  const run = (a, b, ease) => Promise.race([wait(900), Promise.all(strips.map((s, i) => s.animate([{ transform: `translateY(${a})` }, { transform: `translateY(${b})` }], { duration: calm ? 1 : 300, delay: calm ? 0 : i * 45, easing: ease, fill: 'both' }).finished))]);
  sound.play('drape'); tail?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: calm ? 0 : 300, fill: 'both' }); await run('-102%', '0', 'cubic-bezier(.2,.9,.3,1)');
  covered = true; await wait(30); try { fn(); } catch (e) { box.hidden = true; curtain.on = covered = false; throw e; } await wait(note ? 800 : 160);
  covered = false; stage.zoom = 1.5; last = performance.now(); sound.play('drape'); tail?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'both' }); await run('0', '-102%', 'cubic-bezier(.6,0,.9,.5)'); box.hidden = true; curtain.on = false;
}

// ---- 開局、暫停、結束 ----
const MIX = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 自由對戰：隊友和對手每局重抽；地圖選隨機就從這個模式裡抽一張
let lastMap = '';
function freeMatch() { const L = MAPS[game], pick = L.find(m => m.id === spot) || MIX(L.length > 1 ? L.filter(m => m.id !== lastMap) : L)[0]; return { mode: game, map: pick.id, pals: MIX(HERO_IDS).slice(0, 3), foes: MIX(HERO_IDS).slice(0, 3), tastes: rollTastes() }; }
function dailyMatch() { const d = dailyOf(); return { mode: d.mode, map: d.map, special: d, pals: MIX(HERO_IDS).slice(0, 3), foes: MIX(HERO_IDS).slice(0, 3), tastes: rollTastes() }; }
const nextMatch = () => tab === 'rank' ? rank.next : tab === 'daily' ? dailyMatch() : freeMatch();
function launch() { if (curtain.on) return; sound.unlock(); sound.play('ui'); for (const id in BOXES) $(id).hidden = true; const cfg = nextMatch(), map = mapById(cfg.map), day = cfg.special; curtain(day ? day.name : MODES[cfg.mode].name, day ? `${MODES[cfg.mode].name}・${map.name}` : `${tab === 'rank' ? '排位賽・' : ''}${map.name}`, () => startMatch(cfg)); }
function startMatch(cfg = nextMatch()) {
  ranked = tab === 'rank'; special = cfg.special || null; tally = null; lastMap = cfg.map; if (ranked) rank.live = true; remember({ hero, level, tab, rank, games: (memo.games || 0) + 1 });
  const foe = ranked ? foeSkill(rank.p) : level, pal = ranked ? allySkill(rank.p) : level === 'hard' ? skill(1.5) : 'normal', map = mapById(cfg.map), twin = special?.hero, mine = twin || hero;      // 同一鍋：全場都換成當天的角色
  enter(new Sim({ map, mod: special?.mod, seed: Date.now() % 1e9, roster: lineup(mine, cfg, wearOf(mine)).map(r => ({ ...r, hero: twin || r.hero, level: r.human ? undefined : r.team ? foe : pal })) }));
}
// 進場：正式對戰和試吃共用
function enter(next) {
  sim = next; drill = sim.mode === 'drill'; me = sim.units[0]; stage.start(sim, me); input.reset(); input.used = {}; mode = 'intro'; intro = drill ? .01 : 2.6; acc = stop = 0; paused = false; stamped = null;
  for (const m in MODES) document.body.classList.toggle('m-' + m, m === sim.mode);
  for (const id of ['menu', 'over', 'stand', 'pauseBox', ...Object.keys(BOXES), 'dead', 'count', 'arrow', 'low']) $(id).hidden = true; $('hud').hidden = $('tags').hidden = false; $('mini').hidden = !sim.safe; $('coach').hidden = !drill; call.start(); $('hud').dataset.hint = ''; hud._d = false;
  const [a, b] = sim.safe ? ['還剩', '辣椒'] : ['我方', '敵方']; $('s0').querySelector('small').textContent = a; $('s1').querySelector('small').textContent = b;
  for (const t of [0, 1]) $('s' + t)._n = -1; hud._c = hud._s = hud._h = null; hud.kickIcon(); hud.superBar(); if (!drill) { hud.score(); hud.clock(); } if (sim.safe) hud.mini(); $('tips').className = drill ? '' : 'show';
  $('feed').textContent = ''; for (const id of ['toast', 'combo']) $(id).getAnimations().forEach(a => a.cancel()); sound.truck(false); $('clock').className = ''; if (drill) special = null; hud.ribbon(); $('hud').classList.toggle('intro', !drill); if (!drill) lineUp(); else $('vs').hidden = true;
  sound.startMusic(sim.mode); $('big').textContent = '';
}
// 開場介紹兩隊。大頭照趁布簾還遮著的時候先拍好，打到一半才不會頓一下
function lineUp() {
  const U = sim.units, solo = !!sim.safe, box = $('vs'), t = u => u.team ? 1 : 0; Faces.need(U.map(u => [u.hero, t(u), u.flavor])); const card = u => `<span${u === me ? ' class="me"' : ''}><img src="${Faces.get(u.hero, t(u), u.flavor)}" alt=""><b>${u === me ? '你' : u.h.name}</b></span>`;
  box.className = solo ? 'solo' : ''; box.children[0].innerHTML = U.filter(u => u.team).map(card).join(''); box.children[1].innerHTML = U.filter(u => !u.team).map(card).join(''); box.hidden = false;
  [...box.children].forEach((d, i) => { d.getAnimations().forEach(a => a.cancel()); d.animate([{ transform: `translateX(${i ? '-' : ''}104%)` }, { transform: 'none' }], { duration: calm ? 1 : 420, delay: calm ? 0 : 260 + i * 90, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' }); });
}
function dismiss() { $('hud').classList.remove('intro'); [...$('vs').children].forEach((d, i) => { d.animate([{ transform: 'none' }, { transform: `translateX(${i ? '' : '-'}104%)` }], { duration: calm ? 1 : 240, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' }).onfinish = () => { if (mode !== 'intro') $('vs').hidden = true; }; }); }

// ---- 喊話 ----
// 點一下喇叭會打開四個選項；也可以按住滑過去，放開就喊。鍵盤是 1 到 4，手把是十字鍵
const call = {
  wait: 0, shut: 0, id: null,
  start() { $('call').hidden = drill || !!sim.safe; this.wait = this.used = 0; this.open(false); for (const b of $('calls').children) b.lastChild.textContent = callText(b.dataset.k, sim.ball)[0]; this.icons(); },
  icons() { const p = this.dev = input.dev, L = p === 'pad' ? '←↑↓→' : '1234'; [...$('calls').children].forEach((b, i) => { b.firstChild.textContent = L[i]; }); },
  open(on) { $('call').classList.toggle('open', on); $('callB').setAttribute('aria-expanded', on); this.shut = on ? 4 : 0; this.over(null); },
  over(b) { for (const x of $('calls').children) x.classList.toggle('on', x === b); },
  at: e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#calls button'),
  send(kind) { if (mode !== 'play' || paused || $('call').hidden) return; if (this.wait > 0 || !sim.call(me, kind)) { sound.play('empty'); return; } this.used = 1; this.wait = 2.5; if (!memo.callTip) remember({ callTip: 1 }); this.open(false); $('call').classList.add('wait'); },
  tick(dt) {
    if ($('call').hidden) return; if (this.dev !== input.dev) this.icons(); if (this.shut > 0 && this.id === null && (this.shut -= dt) <= 0) this.open(false); if (this.wait > 0 && (this.wait -= dt) <= 0) $('call').classList.remove('wait');
    if (!memo.callTip && sim.time > 26 && me.alive && !(sim.count.team >= 0)) { remember({ callTip: 1 }); hud.toast(input.say(`按${input.flip ? '右' : '左'}邊的喇叭，可以叫隊友配合`, '按 1 到 4，可以叫隊友配合', '按十字鍵，可以叫隊友配合'), 'warn', 3000); pop($('callB'), 1.5, 500); }
  }
};
input.onCall = n => call.send(CALLS[n][0]);
$('callB').addEventListener('pointerdown', e => { e.preventDefault(); sound.unlock(); if ($('call').classList.contains('open')) return call.open(false); call.open(true); call.id = e.pointerId; sound.play('ui'); });
addEventListener('pointermove', e => { if (e.pointerId === call.id) call.over(call.at(e)); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId !== call.id) return; call.id = null; const b = k === 'pointerup' && call.at(e); if (b) call.send(b.dataset.k); else call.over(null); });
$('calls').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); sound.unlock(); call.send(b.dataset.k); } });

// ---- 試吃：找幾張練習凳來打，第一次玩會一步一步帶 ----
const LESSONS = [
  { do: ['拖曳左邊，走進黃圈', '按 WASD 走進黃圈', '推左搖桿走進黃圈'], at: 'goal', hint: 'L', ok: () => hyp(me.x - DRILL.goal[0], me.y - DRILL.goal[1]) < DRILL.goal[2] },
  { do: ['點一下右邊，自動瞄準練習凳', '按滑鼠左鍵攻擊練習凳', '按 RT，自動瞄準練習凳'], hint: 'R', ok: ev => ev.some(e => e.t === 'hit' && e.by === me.id) },
  { do: ['按住右邊拖曳瞄準，放開就射', '移動滑鼠瞄準，打倒一張練習凳', '推右搖桿瞄準，再按 RT'], hint: 'R', ok: ev => input.dev !== 'mouse' ? coach.aimed && ev.some(e => e.t === 'hit' && e.by === me.id) : ev.some(e => e.t === 'ko' && e.by === me.id) },
  { do: ['大招好了！點黃色按鈕', '大招好了！按空白鍵', '大招好了！按 LT'], hint: 'S', on: () => { me.super = 1; }, ok: ev => ev.some(e => e.t === 'super' && e.u === me.id) },
  { do: ['躲進左邊的蒸氣，敵人就看不到你', '躲進左邊的蒸氣，敵人就看不到你', '躲進左邊的蒸氣，敵人就看不到你'], at: 'hide', ok: () => me.inSteam }
];
const coach = {
  start() { this.i = memo.taught ? LESSONS.length : 0; this.show(); },
  show() {
    const l = LESSONS[this.i], c = $('coach'), t = c.firstElementChild; this.aimed = false; this.dev = input.dev; stage.mark(l?.at ? DRILL[l.at] : null); l?.on?.(); $('hud').dataset.hint = l?.hint || ''; $('line').hidden = $('fight').hidden = !!l;
    t.querySelector('b').textContent = l ? input.say(...l.do) : `試吃${me.h.name}中`; t.querySelector('small').textContent = l ? '' : '大招會自動集滿，點頭像換角色';
    t.querySelector('i').innerHTML = l ? LESSONS.map((_, k) => `<u class="${k < this.i ? 'on' : k === this.i ? 'now' : ''}"></u>`).join('') : ''; pop(t, 1.08, 220);
    if (!l) $('line').innerHTML = HERO_IDS.map(id => `<button role="radio" aria-checked="${id === hero}" aria-label="${HEROES[id].name}" data-id="${id}"><img src="${Faces.get(id, 0, wearOf(id))}" alt=""></button>`).join('');
  },
  tick(ev) {
    if (this.dev !== input.dev) { const a = this.aimed; this.show(); this.aimed = a; } const l = LESSONS[this.i]; if (!l) return; if (input.used.aim) { input.used.aim = false; this.aimed = true; }
    if (!l.ok(ev)) return; sound.play('step'); this.i++; this.show(); if (this.i === LESSONS.length) { remember({ taught: 1, superTip: 1 }); document.body.classList.remove('fresh'); sound.play('unlock'); big('學會了！', 'win'); }
  }
};
const dish = () => new Sim({ map: DRILL, seed: 7, roster: [{ hero, team: 0, human: true, flavor: wearOf(hero) }, ...DRILL.dolls.map(() => ({ hero: 'stool', team: 1 }))] });
function tryOut() { if (curtain.on) return; sound.unlock(); sound.play('ui'); curtain('試吃', `${HEROES[hero].name}・${HEROES[hero].food}`, () => { ranked = false; enter(dish()); coach.start(); }); }
// 練習到一半換角色：站在原地直接換
function swap(id) {
  if (!drill || curtain.on || id === hero) return; const { x, y, face } = me, at = stage.focus.clone(); showHero(id); enter(dish()); Object.assign(me, { x, y, px: x, py: y, face }); stage.views[0].snap(); stage.focus.copy(at); stage.zoom = 1.06; stage.fx.ring(wx(x), wz(y), '#ffe14a', .3, 1.9, .45); coach.start();
}
const greet = () => document.body.classList.toggle('fresh', !memo.taught && (memo.games || 0) < 2);      // 還沒玩過幾局：選單上提醒可以先試吃
function toMenu() {
  greet();
  mode = 'menu'; paused = drill = false; sim = me = null; input.on = false; input.reset(); stage.clear(); sound.truck(false); sound.startMusic('menu'); $('hud').hidden = $('tags').hidden = $('over').hidden = $('stand').hidden = $('shareBox').hidden = $('pauseBox').hidden = true; $('menu').hidden = false; showHero(hero, true); showTab(tab, true); layout(); warmFaces();
}
const goMenu = () => { sound.play('ui'); curtain('夜市搶攤', '', toMenu); };
function setPause(p) {
  if (drill) { if (p && !document.hidden) goMenu(); return; } if (mode !== 'play' || paused === p) return; paused = p; input.on = !p; input.reset(); $('pauseBox').hidden = !p; $('redo').hidden = ranked; $('quit').textContent = ranked ? '放棄（算輸）' : '回點菜單'; $('quit')._sure = false; $('quit').parentElement.classList.toggle('one', ranked);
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
  mode = 'ending'; ending = 1.6; input.on = false; input.reset(); $('count').hidden = $('dead').hidden = $('arrow').hidden = $('call').hidden = true; $('clock').className = ''; sound.stopMusic(); sound.truck(false);
  const solo = !!sim.safe, win = solo ? sim.place <= 4 : e.team === 0, draw = !solo && e.team < 0;
  if (solo) big(sim.place === 1 ? '撐到最後！' : `第 ${sim.place} 名`, win ? 'win' : 'lose'); else big(draw ? '平手！' : win ? '大賣啦！' : '收攤了…', win ? 'win' : 'lose');
  sound.play(win ? 'win' : 'lose'); if (win) { sound.play('clap'); remember({ wins: (memo.wins || 0) + 1 }); for (const u of sim.units) if (u.team === 0 && u.alive) stage.fx.burst(wx(u.x), wz(u.y), ['#ffd23f', '#fff3d6', '#ff7a4a', '#2e9dff'], 16, { v: 3.5, up: 8, s: 1.2, life: 1.5, y: 1.2 }); }
  const best = solo ? sim.place === 1 : !draw && bestOf(sim.units.filter(u => u.team === 0)) === me, id = me.hero, gift = special && win && memo.daily !== special.day ? DAILY_GIFT : 0, had = stampsOf(id), got = Math.min(CARD - had, stampsFor({ win, best }) + gift); if (gift) remember({ daily: special.day }); cards[id] = had + got; stamped = { had, got, gift, news: writeBook(book, sim, me, win, draw) }; remember({ cards, book });
  $('low').hidden = true; if (ranked) { tally = applyRank(rank, solo ? { solo, place: sim.place } : { win, draw, mvp: bestOf(sim.units.filter(u => u.team === 0)) === me }); rollNext(rank); remember({ rank }); }
}
// 打完的結果：贏了沒、標題寫什麼
const ended = () => { const solo = !!sim.safe, win = solo ? sim.place <= 4 : sim.winner === 0, draw = !solo && sim.winner < 0; return { solo, win, draw, title: solo ? sim.place === 1 ? '撐到最後！' : `第 ${sim.place} 名` : draw ? '平手' : win ? '大賣啦！' : '收攤了…' }; };
// 先看頒獎台：自己這隊站上塑膠籃，最佳的站中間；最後一攤撐到最後就是前三名，不然只有自己
function showStand() {
  const { solo, win, draw, title } = ended(), U = sim.units, first = solo && sim.place === 1, team = solo ? first ? [...U].sort((a, b) => a.place - b.place).slice(0, 3) : [me] : U.filter(u => u.team === 0), top = first ? team[0] : bestOf(team), rest = team.filter(u => u !== top), tall = win ? first ? [3, 4, 2] : [2, 4, 2] : [1, 2, 1];
  mode = 'stand'; ending = calm ? 1.4 : 2.7; $('hud').hidden = $('tags').hidden = true; const b = $('stand'); b.hidden = false; b.className = win ? 'win' : draw ? '' : 'lose'; b.firstElementChild.textContent = title;
  b.lastElementChild.textContent = first ? '前三名出爐' : solo ? win ? '撐到前四名，不錯喔' : '下次再撐久一點' : `今晚最佳：${top === me ? '你' : top.h.name}`;
  const card = (u, i) => ({ hero: u.hero, team: u.team ? 1 : 0, flavor: u.flavor, name: u === me ? '你' : u.h.name, tag: first ? `第 ${i + 1} 名` : u === top && !solo ? '最佳' : '', layers: 0 }), L = team.length > 1 ? [rest[0], top, rest[1]] : [me];
  stage.stand({ list: L.map((u, i) => ({ ...card(u, first ? team.indexOf(u) : 0), layers: L.length > 1 ? tall[i] : win ? 3 : 1 })), win, sad: !win && !draw, floor: sim.map.floor }, standRoom());
}
// 頒獎台在畫面上的位置：直放在標題下面，橫放在標題右邊；帳單出來之後移到帳單上面剩下的地方，不夠大就留在後面當背景
function standRoom() {
  const w = stage.w, h = stage.h, tall = w < h, full = tall ? { x: w / 2, y: h * .56, w, h: h * .62 } : { x: w * .7, y: h * .5, w: w * .58, h: h * .82 }; if (mode !== 'over') return full;
  const o = $('over'), free = h - o.querySelector('.paper').offsetHeight - (parseFloat(getComputedStyle(o).paddingBottom) || 8), ok = free >= Math.max(104, h * .24); o.classList.toggle('low', ok); return ok ? { x: w / 2, y: free * .53 + 4, w, h: free * .9 } : { x: w / 2, y: h / 2, w, h: h * .8 };
}
stage.onLand = p => { sound.play('land', { v: .55 }); if (p.mid && stage.podium.win) { sound.play('clap'); sound.play('unlock', { v: .8 }); } };
function showResult() {
  const { solo, win, draw, title } = ended(), U = sim.units, sec = Math.round(sim.time); $('stand').hidden = true; if (!stage.onStand) showStand(), $('stand').hidden = true; mode = 'over';
  $('overT').textContent = title; $('over').className = 'sheet ' + (win ? 'win' : draw ? 'draw' : 'lose') + (solo ? ' solo' : '');
  $('overS').textContent = solo ? `撐了 ${sec} 秒，打倒 ${me.stats.ko} 個對手` : sim.ball ? `我方 ${sim.score[0]} 比 ${sim.score[1]} 敵方，共 ${sec} 秒` : sim.spots ? `我方占 ${Math.floor(sim.hold[0])}%，敵方占 ${Math.floor(sim.hold[1])}%，共 ${sec} 秒` : { hold: win ? '我方守住了 10 枚代幣' : '敵方守住了 10 枚代幣', time: win ? '時間到，我方代幣比較多' : '時間到，敵方代幣比較多', draw: '加時也分不出勝負' }[sim.reason] + `，共 ${sec} 秒`;
  Faces.need(U.map(u => [u.hero, u.team ? 1 : 0, u.flavor]));
  // 帳單：團體戰分兩隊列，最後一攤照名次列
  const mvp = solo ? [] : [0, 1].map(t => bestOf(U.filter(u => u.team === t))), col = solo ? ['辣椒', u => u.tokens] : sim.ball ? ['進球', u => u.stats.goal] : sim.spots ? ['占點', u => Math.round(u.stats.spot) + ' 秒'] : ['代幣', u => u.stats.token];
  const who = u => `<th><img src="${Faces.get(u.hero, u.team ? 1 : 0, u.flavor)}" alt=""><span>${u === me ? '你' : u.h.name}</span>${mvp.includes(u) ? '<mark>最佳</mark>' : ''}</th>`, row = u => `<tr class="t${u.team ? 1 : 0}${u === me ? ' me' : ''}">${solo ? `<td class="no">${u.place || '在場'}</td>` : ''}${who(u)}<td>${u.stats.ko}</td>${solo ? '' : `<td>${u.stats.down}</td>`}<td>${col[1](u)}</td><td>${kilo(u.stats.dmg)}</td></tr>`;
  $('bill').innerHTML = `<tr>${solo ? '<td class="no">名次</td>' : ''}<th>品項</th><td>擊倒</td>${solo ? '' : '<td>倒下</td>'}<td>${col[0]}</td><td>傷害</td></tr>` + (solo ? [...U].sort((a, b) => a.place - b.place || pts(b) - pts(a)).map(row).join('') : [0, 1].map(t => U.filter(u => u.team === t).map(row).join('')).join('<tr class="cut"><td colspan="5"></td></tr>'));
  $('news').hidden = !stamped.news.length; $('news').textContent = '新紀錄！' + stamped.news.join('、'); showStamps(); $('again').textContent = ranked ? `下一場：${MODES[rank.next.mode].name}` : '再來一局'; 
  $('rankUp').hidden = !ranked; if (ranked) countRank(tally); $('over').hidden = false; $('hud').hidden = $('tags').hidden = true; $('over').scrollTop = 0; $('over').style.pointerEvents = 'none'; setTimeout(() => { $('over').style.pointerEvents = ''; }, 380); stage.standAt = standRoom();      // 剛跳出來的瞬間先不能按，免得連點攻擊時誤按到再來一局
  if (!calm) $('over').firstElementChild.animate([{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' }); $('again').focus({ preventScroll: true });
}
// ---- 分享戰績 ----
const HEAT = { easy: '小辣', normal: '中辣', hard: '大辣' };
let shotFile = null;
async function shareCard() {
  sound.unlock(); sound.play('ui'); const { solo, win, draw, title } = ended(), s = me.stats, d = new Date(), note = ranked ? `排位賽・${rankOf(rank.p).label}・${rank.p} 分` : special ? `今日特餐・${special.name}` : HEAT[level], third = solo ? [String(me.tokens), '辣椒'] : sim.ball ? [String(s.goal), '進球'] : sim.spots ? [`${Math.round(s.spot)}秒`, '占點'] : [String(s.token), '代幣'];
  try { await Promise.all([document.fonts.load('900 60px "Yeshi Round"', title), document.fonts.load('60px "Yeshi Sign"', '夜市搶攤')]); } catch { /* 字型沒到就用系統的字 */ }
  const c = drawCard({ photo: stage.photo(1080, 866), title, win: win || draw, best: solo ? sim.place === 1 : !draw && bestOf(sim.units.filter(u => u.team === 0)) === me, lines: [`${me.h.name}（${me.h.food}）・${note}`, `${MODES[sim.mode].name}・${sim.map.name}・${Math.round(sim.time)} 秒`], stats: [[String(s.ko), '擊倒'], solo ? [`${sim.place}`, '名次'] : [String(s.down), '倒下'], third, [kilo(s.dmg), '傷害']], day: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` });
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')), img = $('shot'); if (img.src) URL.revokeObjectURL(img.src); img.src = $('save').href = URL.createObjectURL(blob); shotFile = new File([blob], '夜市搶攤戰績.png', { type: 'image/png' });
  let can = false; try { can = !!navigator.canShare?.({ files: [shotFile] }); } catch { /* 不支援就用存的 */ } $('send').hidden = !can; $('save').hidden = can && touchUI; $('send').textContent = '分享這張圖'; $('shareBox').hidden = false; $('shareBox').scrollTop = 0; (can ? $('send') : $('save')).focus({ preventScroll: true });
}
async function sendShot() { sound.play('ui'); try { await navigator.share({ files: [shotFile] }); } catch (e) { if (e.name !== 'AbortError') { $('send').hidden = true; $('save').hidden = false; } } }

// ---- 排位面板 ----
const rankBar = (p, note) => { const r = rankOf(p); return `${lantern(p)}<div><b>${r.label}<em>${p} 分</em></b><i><s style="width:${r.top ? 100 : r.into}%;background:${r.tier.color}"></s></i><small>${note}</small></div>`; };
const nextStar = p => { const r = rankOf(p); return r.top ? '最高段位，看你能衝到幾分' : `再 ${100 - r.into} 分升${r.star === 3 ? '上' + TIERS[r.t + 1].name : STARS[r.star + 1]}`; };
function showRank(note) {
  const n = rank.next, map = mapById(n.map), L = lineup(hero, n, wearOf(hero));
  $('rankNow').innerHTML = rankBar(rank.p, note || nextStar(rank.p) + (rank.w + rank.l ? `・${rank.w} 勝 ${rank.l} 敗` : '')); drawMap($('next').querySelector('canvas'), map, map.mode === 'solo' ? 3 : 4);
  $('next').querySelector('b').textContent = `下一場：${MODES[n.mode].name}・${map.name}`; $('next').querySelector('p').innerHTML = n.mode === 'solo' ? `<span>對手</span>${Faces.row(L.slice(1))}` : `<span>隊友</span>${Faces.row(L.slice(1, 3))}<span>對手</span>${Faces.row(L.slice(3))}`;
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

// ---- 集點卡 ----
// 結帳時一點一點蓋上去，解鎖新口味會提醒
function showStamps() {
  const { had, got, gift } = stamped, hero = me.hero, n = had + got, box = $('card'), was = openFlavors(had), now = openFlavors(n), F = FLAVORS[hero], next = UNLOCK[now];
  box.innerHTML = `<p><b>${HEROES[hero].name}集點卡</b><span></span></p><i>${Array.from({ length: CARD }, (_, i) => { const k = UNLOCK.indexOf(i + 1); return `<u class="${i < had ? 'on' : ''}${k > 0 ? ' gift' : ''}"${k > 0 ? ` style="--c:${F[k].dot}"` : ''}></u>`; }).join('')}</i>`;
  const say = box.querySelector('span'), dots = box.querySelectorAll('u'), id = showStamps.id = (showStamps.id || 0) + 1, t0 = ranked ? 1500 : 500, live = () => showStamps.id === id && mode === 'over'; say.textContent = got ? `+${got} 點${gift ? '，今日首勝' : ''}` : n >= CARD ? '集滿了！' : ''; box.classList.remove('glow');
  for (let i = 0; i < got; i++) setTimeout(() => { if (!live()) return; const d = dots[had + i]; d.classList.add('on'); pop(d, 2.4, 260); sound.play('stamp'); }, t0 + i * 230);
  setTimeout(() => {
    if (!live()) return; if (now === was) { if (next) say.textContent = `再 ${next - n} 點解鎖${F[now].name}`; return; }
    say.innerHTML = `解鎖${F[now - 1].name}口味！<button>換上</button>`; say.querySelector('button').onclick = e => { wear[hero] = now - 1; remember({ wear }); sound.play('pickHero'); e.target.replaceWith('已換上'); }; box.classList.add('glow'); sound.play('unlock');
  }, t0 + got * 230 + 420);
}

// ---- 點菜單 ----
const mark = (box, id, attr = 'aria-checked') => { for (const b of $(box).children) { const on = b.dataset.id === id; b.setAttribute(attr, on); b.tabIndex = on ? 0 : -1; } };
const pct = (v, a, b) => Math.round(28 + (v - a) / (b - a) * 72);
function showHero(id, quiet) {
  hero = id; look = wearOf(id); const h = HEROES[id]; stage.pick = HERO_IDS.indexOf(id); stage.menu.wear(stage.pick, look); mark('heroes', id); if (!quiet) { remember({ hero }); sound.unlock(); sound.play('pickHero'); const a = stage.menu.actors[stage.pick]; a.squash = .3; a.kick = 1; }
  $('hName').textContent = h.name; $('hFood').textContent = `${h.food}・${h.role}`;
  $('stats').innerHTML = [['血量', pct(h.hp, 3300, 5500)], ['速度', pct(h.speed, 2.75, 3.2)], ['射程', pct(h.range, 2.7, 9.4)]].map(([n, p]) => `<div><span>${n}</span><i><s style="width:${p}%"></s></i></div>`).join('');
  $('atk').innerHTML = `<b>${h.atk.name}</b>${h.atk.text}`; $('sup').innerHTML = `<b>${h.sup.name}</b>${h.sup.text}`; showTaste(); if (tab === 'rank' && rank.next) showRank(); layout();      // 招式說明長短不一，點菜單會變高變矮
}
// 口味色票：還沒解鎖的也可以先點來看
function showTaste() {
  const n = stampsOf(hero), open = openFlavors(n), F = FLAVORS[hero], f = F[look]; $('taste').querySelector('div').innerHTML = F.map((x, i) => `<button role="radio" aria-checked="${i === look}" aria-label="${x.name}${i < open ? '' : '，還沒解鎖'}" data-id="${i}" class="${i < open ? '' : 'shut-in'}"><i style="background:${x.dot}">${i < open ? '' : '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4.5" y="11" width="15" height="10" rx="2.5"/></svg>'}</i></button>`).join('');
  $('taste').querySelector('p').innerHTML = `<b>${f.name}</b><small>${look < open ? n >= CARD ? '集滿了' : `集點 ${n}／${CARD}` : `再 ${UNLOCK[look] - n} 點解鎖`}</small>`;
}
function pickTaste(i) {
  look = i; const at = HERO_IDS.indexOf(hero), open = i < openFlavors(stampsOf(hero)); if (open) { wear[hero] = i; remember({ wear }); $('heroes').children[at].querySelector('img').src = Faces.get(hero, 0, i); if (tab === 'rank') showRank(); }
  sound.unlock(); sound.play(open ? 'pickHero' : 'empty'); stage.menu.wear(at, i); stage.menu.actors[at].squash = .3; showTaste(); $('taste').querySelectorAll('button')[i].focus({ preventScroll: true });
}
const warmFaces = () => (window.requestIdleCallback || (f => setTimeout(f, 700)))(() => { if (mode === 'menu') { Faces.need(HERO_IDS.map(h => [h, 1, 0])); if (stage.w) stage.warm(); } });      // 閒著的時候先把敵方的大頭照拍好
function showLevel(l, quiet) { level = l; mark('levels', l); if (!quiet) { remember({ level }); sound.unlock(); sound.play('ui'); } }
const DICE = '<svg class="dice" viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="8" fill="#fff6e0" stroke="#1c2230" stroke-width="3"/><g fill="#d9362b"><circle cx="15.5" cy="15.5" r="3.6"/><circle cx="32.5" cy="15.5" r="3.6"/><circle cx="24" cy="24" r="3.6"/><circle cx="15.5" cy="32.5" r="3.6"/><circle cx="32.5" cy="32.5" r="3.6"/></g></svg>';
// 自由對戰現在選的場地
function showPlace() {
  const m = MAPS[game].find(x => x.id === spot), b = $('place'), c = b.querySelector('canvas'); b.querySelector('b').textContent = MODES[game].name; b.querySelector('small').textContent = m ? m.name : '隨機地圖'; c.hidden = !m; b.querySelector('.dice')?.remove(); if (m) drawMap(c, m, game === 'solo' ? 3 : 4); else c.insertAdjacentHTML('beforebegin', DICE);
}
// 今天的特餐
function showDish() {
  const d = dailyOf(), el = $('dish'), [name, text, where] = el.querySelectorAll('b,small'), won = memo.daily === d.day, tag = el.querySelector('em'); el.querySelector('i').innerHTML = d.hero ? `<img src="${Faces.get(d.hero)}" alt="">` : `<svg viewBox="0 0 24 24">${d.icon}</svg>`;
  name.textContent = d.name; text.textContent = d.text; where.textContent = `${MODES[d.mode].name}・${mapById(d.map).name}`; tag.className = won ? 'got' : ''; tag.innerHTML = won ? '首勝<br>拿到了' : `首勝<br>+${DAILY_GIFT} 點`; return d;
}
function showTab(t, quiet) {
  const note = rankNote; rankNote = ''; tab = t; mark('tabs', t, 'aria-selected'); $('free').hidden = t === 'rank'; $('place').hidden = t !== 'free'; $('dish').hidden = t !== 'daily'; $('ranked').hidden = t !== 'rank'; const day = t === 'daily' ? showDish() : null; if (t === 'rank') showRank(note); else if (!day) showPlace(); if (!quiet) { remember({ tab }); sound.unlock(); sound.play('ui'); }
  const m = t === 'rank' ? rank.next.mode : game; $('sub').textContent = day ? `明天：${dailyOf(day.day + 1).name}` : t === 'rank' ? '排位賽・' + rankOf(rank.p).label : `${m === 'solo' ? '8 人混戰' : '3 對 3'}・${MODES[m].name}`; stage.menu.setPlace(day ? mapById(day.map) : t === 'rank' ? mapById(rank.next.map) : MAPS[game].find(x => x.id === spot) || MAPS[game][0]); layout();
}
// 選場地的視窗：上面選模式，下面選地圖
function showMaps(m) {
  showMaps.mode = m; mark('modes', m, 'aria-selected'); $('modeRule').textContent = MODES[m].rule; const now = m === game ? spot : (memo.maps || {})[m] || 'any';
  $('maps').innerHTML = [...MAPS[m], { id: 'any', name: '隨機' }].map(x => `<button data-id="${x.id}" aria-pressed="${x.id === now}">${x.id === 'any' ? DICE : '<canvas></canvas>'}<span>${x.name}</span>${x.road ? '<em>垃圾車</em>' : ''}</button>`).join(''); $('maps').querySelectorAll('canvas').forEach((c, i) => drawMap(c, MAPS[m][i], m === 'solo' ? 4 : 6));
}
const openPlace = () => { sound.unlock(); sound.play('ui'); showMaps(game); $('placeBox').hidden = false; $('modes').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
// 視窗和打開它的按鈕；關掉之後焦點要回到那顆按鈕上
const BOXES = { setBox: 'set', bookBox: 'book', howBox: 'how', placeBox: 'place', shareBox: 'share' };
const shut = () => { const id = Object.keys(BOXES).find(k => !$(k).hidden); if (!id) return false; $(id).hidden = true; sound.unlock(); sound.play('ui'); $(id === 'setBox' && paused ? 'set2' : BOXES[id]).focus({ preventScroll: true }); return true; };
const openBox = (id, first) => { sound.unlock(); sound.play('ui'); $(id).hidden = false; $(id).scrollTop = 0; $(first)?.focus({ preventScroll: true }); };

// ---- 設定 ----
const opt = { stick: 'm', hand: 'l', gfx: 'auto', ...(memo.set && typeof memo.set === 'object' ? memo.set : {}) };
const stickK = () => +getComputedStyle($('hud')).getPropertyValue('--k') || 1;      // 搖桿現在放大幾倍（樣式表裡的 --k）
function applySet() {
  const c = document.body.classList; for (const k of ['s', 'l']) c.toggle('size-' + k, opt.stick === k); c.toggle('flip', input.flip = opt.hand === 'r'); input.size = stickK(); if ((stage.gfx || 'auto') !== opt.gfx) stage.setGfx(opt.gfx); if (paused && sim) stage.frame(0, 1, null);
  for (const g of document.querySelectorAll('[data-set]')) { const k = g.dataset.set, v = k === 'shake' ? String(+stage.shakeOn) : opt[k]; for (const b of g.children) b.setAttribute('aria-pressed', b.dataset.v === v); }
  toggles();
}
function toggles() {
  for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', b.dataset.toggle === 'sfx' ? sound.sfxOn : sound.musicOn);
  [$('volS'), $('volM')].forEach((r, i) => { const v = (i ? sound.musicOn : sound.sfxOn) ? Math.round(sound.vol[i] * 100) : 0; r.value = v; r.style.setProperty('--v', v + '%'); });
}
const keepSound = () => { remember({ sfx: sound.sfxOn, music: sound.musicOn, vol: sound.vol }); toggles(); };

// ---- 帳本 ----
const canSave = (() => { try { localStorage.setItem('yeshi-try', '1'); localStorage.removeItem('yeshi-try'); return true; } catch { return false; } })();
function showBook() {
  const [n, w] = bookSum(book), rate = r => r && r[0] ? Math.round(r[1] / r[0] * 100) : -1, face = id => `<img src="${Faces.get(id, 0, wearOf(id))}" alt="">`, top = book.top;
  Faces.need(HERO_IDS.map(id => [id, 0, wearOf(id)]));
  $('sums').innerHTML = [[n, '局'], [w, '贏'], [n ? Math.round(w / n * 100) + '%' : '—', '勝率'], [book.best || '—', '最長連勝']].map(([v, t]) => `<p><b>${v}</b>${t}</p>`).join('');
  $('tops').innerHTML = [['最多擊倒', top.ko?.[0]], ['最高傷害', top.dmg && kilo(top.dmg[0])], ['最多代幣', top.token?.[0]], ['最多進球', top.goal?.[0]], ['占點最久', top.spot && top.spot[0] + ' 秒'], ['混戰奪冠', book.first && book.first + ' 次']].map(([t, v]) => `<p>${t}<b>${v || '—'}</b></p>`).join('');
  const bar = r => { const q = rate(r); return q < 0 ? '<td class="none">—</td>' : `<td>${q}%<i><s style="width:${q}%"></s></i></td>`; }, per = (r, i) => r && r[0] ? `<td>${i === 4 ? kilo(Math.round(r[4] / r[0])) : (r[i] / r[0]).toFixed(1)}</td>` : '<td class="none">—</td>';
  const head = t => `<tr class="head"><th>${t}</th><td>局數</td><td>勝率</td><td>每局<br>擊倒</td><td>每局<br>傷害</td></tr>`;
  $('ledger').innerHTML = head('角色') + HERO_IDS.map(id => { const r = book.h[id]; return `<tr><th>${face(id)}${HEROES[id].name}</th><td${r ? '' : ' class="none"'}>${r ? r[0] : 0}</td>${bar(r)}${per(r, 2)}${per(r, 4)}</tr>`; }).join('')
    + head('模式') + MODE_IDS.map(m => { const r = book.m[m]; return `<tr><th>${MODES[m].name}</th><td${r ? '' : ' class="none"'}>${r ? r[0] : 0}</td>${bar(r)}${per(r, 2)}${per(r, 4)}</tr>`; }).join('');
  $('code').value = ''; $('copy').textContent = '複製我的紀錄'; const p = $('paste'); p.textContent = '帶入'; p._sure = null;
}
async function copyCode() {
  const t = $('code'), b = $('copy'); t.value = packCode(memo); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch { /* 不給複製就請玩家自己選 */ } }
  sound.play(ok ? 'coin' : 'empty'); b.textContent = ok ? '複製好了' : '請長按上面的字複製';
}
// 帶入會蓋掉這台的紀錄，所以先說清楚裡面有什麼，再按一次才算數
function pasteCode() {
  const b = $('paste'), d = readCode($('code').value); if (!d) { sound.play('empty'); b._sure = null; b.textContent = $('code').value.trim() ? '紀錄碼不完整' : '先把紀錄碼貼上來'; return; }
  if (!canSave) { b.textContent = '這裡沒辦法存紀錄'; return; } const key = JSON.stringify(d); if (b._sure !== key) { b._sure = key; sound.play('ui'); const r = loadRank(d.rank); b.textContent = `${rankOf(r.p).label}、${bookSum(loadBook(d.book, d.games, d.wins))[0]} 局，再按一次蓋過去`; return; }
  for (const k of CARRY) delete memo[k]; remember(d); location.reload();
}

// ---- 用手把選選單：十字鍵或左搖桿移動黃框，A 選、B 返回、LB 和 RB 換分頁、Start 開戰 ----
const nav = {
  wait: 0,
  root: () => ['shareBox', 'setBox', 'bookBox', 'howBox', 'placeBox', 'pauseBox'].map($).find(e => !e.hidden) || [$('over'), $('menu')].find(e => !e.hidden),
  go(dx, dy) {
    const box = this.root(); if (!box) return; const L = [...box.querySelectorAll('button,input,a')].filter(b => !b.disabled && b.offsetParent), now = document.activeElement, mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    if (!L.includes(now)) { (box.querySelector('.go:not(:disabled)') || L[0])?.focus(); return; } if (now.type === 'range' && dx) { now.value = +now.value + dx * 5; now.dispatchEvent(new Event('input')); return; }
    const [x, y] = mid(now); let best = null, bs = 1e9; for (const b of L) { const [bx, by] = mid(b), a = (bx - x) * dx + (by - y) * dy, c = Math.abs((bx - x) * dy) + Math.abs((by - y) * dx); if (b !== now && a > 5 && a + c * 2.4 < bs) { bs = a + c * 2.4; best = b; } }
    if (best) { best.focus(); sound.play('step', { v: .4 }); }
  },
  tick(dt) {
    input.readPad(); const h = input.hit, g = input.gl; if (!input.gp) return; if (mode === 'play' && !paused) { if (h[PAD.start]) setPause(true); else if (drill && !LESSONS[coach.i] && (h[PAD.left] || h[PAD.right])) swap(HERO_IDS[(HERO_IDS.indexOf(hero) + (h[PAD.left] ? 7 : 1)) % 8]); else ['left', 'up', 'down', 'right'].forEach((k, i) => { if (h[PAD[k]]) input.onCall(i); }); return; }
    if (mode === 'stand' && Object.keys(h).length) { skipStand(); return; } if (curtain.on || mode === 'intro' || mode === 'ending' || mode === 'stand') return; const any = Object.keys(h).length; if (any) sound.unlock();
    if (h[PAD.start]) { if (paused) { shut(); setPause(false); } else if (!shut()) launch(); return; } if (h[PAD.back]) { if (!shut()) { if (paused) setPause(false); else if (mode === 'over') goMenu(); } return; }
    if (h[PAD.ok]) { const e = document.activeElement, box = this.root(); if (box && box.contains(e) && e.click) e.click(); else this.go(0, 0); return; }
    if (mode === 'menu' && this.root() === $('menu') && (h[4] || h[5])) { const T = ['free', 'rank', 'daily']; showTab(T[(T.indexOf(tab) + (h[4] ? 2 : 1)) % 3]); return; }
    let d = h[PAD.up] ? [0, -1] : h[PAD.down] ? [0, 1] : h[PAD.left] ? [-1, 0] : h[PAD.right] ? [1, 0] : null; this.wait -= dt; if (d) this.wait = .35;
    const s = g && g.k > .45 ? Math.abs(g.x) > Math.abs(g.y) ? [Math.sign(g.x), 0] : [0, Math.sign(g.y)] : null; if (!s) this.lean = false; else if (!this.lean || this.wait <= 0) { this.wait = this.lean ? .14 : .35; this.lean = true; d = s; } if (d) this.go(...d);
  }
};

Faces.need(HERO_IDS.map(id => [id, 0, wearOf(id)]));
$('heroes').innerHTML = HERO_IDS.map(id => `<button role="radio" data-id="${id}"><img src="${Faces.get(id, 0, wearOf(id))}" alt="" draggable="false"><span>${HEROES[id].name}</span></button>`).join('');
const pickIn = (box, fn) => {       // 一排選項：點選，或用方向鍵換
  $(box).onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.id); };
  $(box).onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = [...$(box).children], n = k[(k.indexOf(document.activeElement) + d + k.length) % k.length]; n.focus(); n.click(); };
};
pickIn('heroes', id => showHero(id)); pickIn('levels', id => showLevel(id)); pickIn('tabs', id => showTab(id)); pickIn('modes', id => { sound.play('ui'); showMaps(id); });
$('maps').onclick = e => { const b = e.target.closest('button'); if (!b) return; game = showMaps.mode; spot = b.dataset.id; memo.maps = { ...memo.maps, [game]: spot }; remember({ mode: game }); showTab('free', true); shut(); };
$('taste').onclick = e => { const b = e.target.closest('button'); if (b) pickTaste(+b.dataset.id); }; $('try').onclick = tryOut; $('fight').onclick = launch; $('line').onclick = e => { const b = e.target.closest('button'); if (b) swap(b.dataset.id); };
$('place').onclick = openPlace; $('go').onclick = launch; $('again').onclick = launch; $('home').onclick = goMenu; $('pause').onclick = () => setPause(true); $('resume').onclick = () => { sound.play('ui'); setPause(false); }; $('quit').onclick = quit; $('redo').onclick = launch;
$('how').onclick = () => openBox('howBox', 'howOk'); $('set').onclick = $('set2').onclick = () => { applySet(); openBox('setBox', 'setOk'); }; $('book').onclick = () => { showBook(); openBox('bookBox'); $('bookBox').querySelector('.shut').focus({ preventScroll: true }); };
$('share').onclick = shareCard; $('send').onclick = sendShot; const skipStand = () => { if (mode === 'stand' && stage.podium.t > .5) showResult(); }; $('stand').onclick = skipStand; addEventListener('keydown', e => { if (mode === 'stand' && !e.repeat) { e.preventDefault(); skipStand(); } });
$('howOk').onclick = $('setOk').onclick = shut; document.querySelectorAll('[data-shut]').forEach(b => { b.onclick = shut; }); for (const id in BOXES) $(id).addEventListener('click', e => { if (e.target === $(id)) shut(); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-toggle]'), o = e.target.closest('[data-set] button'); if (t) { sound.unlock(); if (t.dataset.toggle === 'sfx') sound.setSfx(!sound.sfxOn); else sound.setMusic(!sound.musicOn); keepSound(); sound.play('ui'); }
  if (o) { const k = o.parentElement.dataset.set, v = o.dataset.v; if (k === 'shake') { stage.shakeOn = v === '1'; remember({ shake: stage.shakeOn }); if (stage.shakeOn) input.rumble(.6); } else { opt[k] = v; remember({ set: opt }); } applySet(); sound.unlock(); sound.play('ui'); }
});
[$('volS'), $('volM')].forEach((r, i) => { r.oninput = () => { sound.unlock(); sound.setVol(i, r.value / 100); keepSound(); if (!i) sound.play('coin', { v: .6 }); }; });
$('copy').onclick = copyCode; $('paste').onclick = pasteCode; $('code').onfocus = e => e.target.select(); $('code').oninput = () => { const b = $('paste'); b._sure = null; b.textContent = '帶入'; };
stage.shakeOn = memo.shake ?? !calm; stage.onShake = v => input.rumble(v); applySet();
addEventListener('keydown', e => { if (e.code !== 'Escape' && (e.code !== 'KeyP' || e.target.id === 'code')) return; if (!shut()) setPause(!paused); });
for (const k of ['pointerup', 'keydown']) addEventListener(k, () => sound.unlock());
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPause(true); sound.ctx?.suspend?.(); } else { last = performance.now(); sound.ctx?.resume?.(); } });

// 放在自己的網站上時：存一份在裝置裡，沒網路也能玩；還沒加到主畫面就在說明裡提醒可以加
if (location.protocol === 'https:' && self === top) {      // 嵌在別的頁面裡就不用離線功能
  navigator.serviceWorker?.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage(performance.getEntriesByType('resource').map(e => e.name))).catch(() => {});
  $('pin').hidden = !touchUI || navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
}

// 依畫面大小決定選單時角色要站在哪裡
function layout() {
  const app = $('app'), w = app.clientWidth || innerWidth, h = app.clientHeight || innerHeight, tall = w < h, low = !tall && h <= 480, roomy = Math.min(w, h) >= 600;      // 用版面真正的大小算；手機剛轉向時 innerWidth 可能還是舊的
  if (w !== stage.w || h !== stage.h) { stage.resize(w, h); if (paused && sim) stage.frame(0, 1, null); }
  stage.tagK = roomy ? ' scale(1.32)' : ''; document.body.classList.toggle('big', roomy); input.size = stickK(); hud._bar = undefined; hud.edge = Math.max(0, (parseFloat(getComputedStyle($('pause')).right) || 10) - 14);
  if (stage.onStand) stage.standAt = standRoom(); if ($('menu').hidden) return;
  const tabs = $('tabs'), t = $('taste'), box = el => el.getBoundingClientRect(), b = box($('board')); tabs.style.left = tall || low ? '' : b.right + 12 + 'px';      // 平板橫放：分頁排在招牌右邊；手機橫放在招牌下面，位置寫在樣式表
  const slip = box($('slip')), tb = box(tabs); t.classList.remove('row'); if (tall && b.left - t.offsetWidth < 10 && tb.top - b.bottom < t.offsetHeight + 10) t.classList.add('row'); const th = t.offsetHeight, tw = t.offsetWidth;      // 放不下兩排就排成一列
  if (tall) {      // 直放：角色在招牌和分頁中間，口味放角色左邊；招牌旁邊塞得下就往上靠
    const beside = b.left - tw >= 10, top = beside ? b.top : b.bottom; t.style.left = 8 - (beside && b.left < 95 ? 2 : 0) + 'px'; t.style.top = Math.max(top, Math.min((b.bottom + tb.top - th) / 2, tb.top - th - 6)) + 'px';
    stage.box = { x: w / 2, y: (b.bottom + tb.top) / 2, w, h: Math.max(90, tb.top - b.bottom) }; return;
  }
  const left = Math.max(14, parseFloat(getComputedStyle($(low ? 'pause' : 'board'))[low ? 'right' : 'marginLeft']) || 0), top = low ? tb.bottom : b.bottom; t.style.left = left + 'px'; t.style.top = (low ? Math.max(top + 6, Math.min(h - th - 8, (top + h - th) / 2)) : h - th - 18) + 'px';
  const from = low ? left + tw : 0, wide = slip.left - from; stage.box = { x: from + wide * (low ? .43 : .5), y: (top + h) / 2, w: wide * (low ? .86 : 1), h: h - top };      // 手機橫放時角色偏左一點，右邊的道具才不會被點菜單切到
}
new ResizeObserver(layout).observe($('app'));
// 手機轉向時尺寸會分幾次才到位，多算幾次；順便把被瀏覽器推歪的頁面拉回原位
for (const k of ['resize', 'orientationchange', 'pageshow']) addEventListener(k, () => { scrollTo(0, 0); layout(); setTimeout(layout, 120); setTimeout(layout, 500); });

function tick(now) {
  const ms = now - last; last = now; let dt = clamp(ms / 1000, 0, .1); nav.tick(dt);
  if (paused) return;
  if (!covered) stage.watch(ms);
  if (mode === 'intro' && !covered) {
    const was = Math.ceil(intro / .7); intro -= dt; const n = Math.ceil(intro / .7);
    if (!drill && (n !== was || !$('big').textContent)) { if (n > 0 && n < 4) { big(n); sound.play('count'); } }
    if (intro <= 0) { mode = 'play'; input.on = true; if (!drill) { dismiss(); const s = sim, aim = () => { if (sim === s && mode === 'play') hud.toast(s.rule.aim, '', 3800); }; if (special) { hud.toast(`${special.name}：${special.text}`, 'warn', 2700); setTimeout(aim, 2800); } else aim(); } if (!drill) big(sim.ball ? '開踢！' : sim.spots ? '占攤！' : sim.safe ? '開吃！' : '開搶！'); if (!drill) sound.play(sim.ball ? 'whistle' : 'go'); }
  }
  let k = 1;
  if (mode === 'play' || mode === 'ending') {
    let q = dt; if (stop > 0) { stop -= dt; q *= .08; } if (mode === 'ending') q *= .4;
    if (mode === 'play') input.poll(stage, me);
    acc = Math.min(acc + q, .2); while (acc >= STEP) { sim.step(STEP, input); acc -= STEP; }
    k = acc / STEP; const ev = sim.events.splice(0); stage.handle(ev, sound, hud);
    const over = ev.find(e => e.t === 'over'); if (over) finish(over);
    if (sim.truck) sound.truckAt(hyp(stage.world.truck.x + W / 2 - me.x, sim.truck.y - me.y), stage.world.truck.x + W / 2 - me.x);
    if (drill) coach.tick(ev); else { hud.score(); hud.clock(); if (mode === 'play') call.tick(dt); } hud.danger(dt); hud.superBar(); hud.kickIcon(); if (sim.safe) hud.mini(); if (mode === 'play') hud.arrow(); if (!me.alive) hud.wait();
    if (mode === 'play') { const t = $('tips'); if (t.className && ((input.used.L && input.used.R) || sim.time > 14)) t.className = ''; }
    if (mode === 'ending' && (ending -= dt) <= 0) showStand();
  }
  if (mode === 'stand' && (ending -= dt) <= 0) showResult();
  stage.frame(dt, k, mode === 'play' ? input.aim : null);
}

if (rank.live) { const r = applyRank(rank, { quit: true }); rankNote = r.d ? `上一場中途離開，扣 ${-r.d} 分` : '上一場中途離開，算輸一場'; } if (!nextOk(rank.next)) rollNext(rank); remember({ rank });      // 打到一半關掉網頁，算輸一場
greet(); showHero(hero, true); showLevel(level, true); showTab(tab, true); layout(); stage.menu.x = stage.menu.at(stage.pick);
// 招牌是畫在圖上的，字型到了要重畫一次。單獨打開 index.html、旁邊沒有 fonts 資料夾時，改用 Google Fonts 的同一套字
const signText = SIGNS.map(s => s[0]).join('') + '貢丸湯攤試吃區', repaint = f => document.fonts.load(`60px "${f}"`, signText).then(() => { stage.world.refreshSigns(); layout(); });
if (document.fonts) repaint('Yeshi Sign').catch(() => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;700;900&family=WDXL+Lubrifont+TC&display=swap'; l.onload = () => repaint('WDXL Lubrifont TC').catch(() => {}); document.head.append(l);
});
document.fonts?.ready.then(layout);
sound.startMusic('menu'); warmFaces();
document.body.classList.add('ready'); $('go').disabled = false; $('go').textContent = '開戰';
stage.r.setAnimationLoop(() => tick(performance.now()));
