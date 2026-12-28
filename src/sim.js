
// ============================================================
// 2. 規則與角色數值（想改平衡，改這一段就好）
// ============================================================
const RULES = {
  need: 10,      // 搶代幣：湊滿幾枚開始倒數
  hold: 15,      // 搶代幣：要守住幾秒
  every: 5.2,    // 搶代幣：代幣機幾秒吐一枚
  goals: 2,      // 貢丸足球：先進幾球贏
  claim: 40,     // 搶地盤：一個圈要占幾秒才滿 100%
  box: 2400,     // 最後一攤：食材箱的血量
  chiliHp: 350,  // 最後一攤：每根辣椒加多少血量上限
  chiliDmg: .08, // 最後一攤：每根辣椒加多少攻擊力（8%）
  shield: 1.8    // 重生後的無敵秒數
};

// 八個角色。atk 是普通攻擊，sup 是大招；need 是集滿大招要打出的傷害量。
// burst 是連發：發數、間隔秒數、左右搖擺。
const HEROES = {
  boba: {
    name: '波波', food: '珍珠奶茶', role: '近距離爆發', hp: 5000, speed: 2.85, reload: 1.5, cool: .32, range: 6.2, need: 4600,
    atk: { name: '珍珠連噴', text: '一次噴 5 顆珍珠，貼得越近越痛。', kind: 'pearl', n: 5, spread: .5, dmg: 282, spd: 11.5, r: .17 },
    sup: { name: '特大波霸', text: '滾出巨大波霸，撞飛敵人和塑膠籃。', kind: 'bigpearl', dmg: 1050, spd: 9.5, r: .6, range: 9.5 },
    ai: { keep: 2.0, mid: 2.4, fear: .75 }
  },
  tang: {
    name: '糖葫', food: '糖葫蘆', role: '遠距離狙擊', hp: 3300, speed: 2.8, reload: 1.6, cool: .4, range: 9.4, need: 5200,
    atk: { name: '竹籤飛射', text: '射得又快又遠，飛越遠傷害越高。', kind: 'skewer', n: 1, spread: 0, dmg: 875, far: 510, spd: 15.5, r: .2 },
    sup: { name: '滿天糖串', text: '灑出 9 支糖串，黏到就變慢。', kind: 'lance', n: 9, spread: .95, dmg: 580, spd: 13, r: .22, range: 8.6, slow: 1.6 },
    ai: { keep: 7.0, mid: 5.2, fear: 1.35 }
  },
  tofu: {
    name: '阿臭', food: '臭豆腐', role: '隔牆投擲', hp: 4200, speed: 2.75, reload: 1.68, cool: .45, range: 7.2, need: 4600,
    atk: { name: '現炸臭豆腐', text: '拋過牆砸下去，還留下一灘臭氣。', kind: 'tofu', dmg: 830, r: 1.42, zone: { r: 1.4, t: 2.2, dmg: 225 } },
    sup: { name: '百年老滷', text: '砸出大片臭霧，讓敵人又痛又慢。', kind: 'pot', dmg: 600, r: 2.3, range: 7.6, zone: { r: 2.4, t: 5, dmg: 270, slow: true } },
    ai: { keep: 5.4, mid: 4.6, fear: 1.2 }
  },
  sausage: {
    name: '包哥', food: '大腸包小腸', role: '貼身坦克', hp: 5300, speed: 2.95, reload: 1.12, cool: .5, range: 2.7, need: 5200,
    atk: { name: '蒜頭連環拳', text: '貼身連打四拳，旁邊的人一起打。', kind: 'fist', n: 4, dmg: 268, spd: 12, r: .46, burst: .085 },
    sup: { name: '香腸衝撞', text: '往前猛衝撞暈敵人，還能撞破籃子。', kind: 'dash', dmg: 750, spd: 13.5, range: 6.2, stun: .75 },
    ai: { keep: .9, mid: 1.9, fear: .45 }
  },
  mango: {
    name: '芒冰', food: '芒果冰', role: '控場補血', hp: 4400, speed: 2.8, reload: 1.35, cool: .36, range: 7.4, need: 4200,
    atk: { name: '碎冰彈', text: '丟出冰球，打中的敵人會變慢。', kind: 'ice', n: 1, spread: 0, dmg: 870, spd: 11.5, r: .27, slow: 1.1 },
    sup: { name: '消暑大碗公', text: '擺出大碗冰，幫圈內的隊友回血。', kind: 'heal', r: 2.5, range: 5, zone: { r: 2.5, t: 4.5, heal: 560 } },
    ai: { keep: 5.2, mid: 3.8, fear: 1.05 }
  },
  qball: {
    name: 'Q球', food: '地瓜球', role: '彈跳刺客', hp: 4400, speed: 3.2, reload: 1.25, cool: .3, range: 7.6, need: 4400,
    atk: { name: '彈彈連發', text: '射出兩顆會撞牆反彈的地瓜球。', kind: 'bounce', n: 2, spread: .13, dmg: 465, spd: 12.5, r: .2, bounce: 2 },
    sup: { name: '一躍而起', text: '跳過牆壓下去，砸傷並彈開敵人。', kind: 'leap', dmg: 950, r: 1.5, range: 6.4 },
    ai: { keep: 2.9, mid: 2.6, fear: .85 }
  },
  corn: {
    name: '阿玉', food: '烤玉米', role: '連射砲手', hp: 4000, speed: 2.8, reload: 1.62, cool: .55, range: 8.2, need: 4900,
    atk: { name: '玉米連珠砲', text: '一口氣連射 6 粒玉米，打得很遠。', kind: 'kernel', n: 6, dmg: 290, spd: 14, r: .17, burst: .065, sway: .05 },
    sup: { name: '爆米花炸彈', text: '射出整根玉米，一碰就爆開。', kind: 'cob', dmg: 520, spd: 10.5, r: .34, range: 7.6, pop: { kind: 'pop', n: 10, dmg: 370, spd: 9, r: .22, range: 3 } },
    ai: { keep: 5.8, mid: 4.2, fear: 1.1 }
  },
  cotton: {
    name: '棉棉', food: '棉花糖', role: '護盾輔助', hp: 4300, speed: 2.85, reload: 1.45, cool: .36, range: 6.4, need: 4300,
    atk: { name: '黏黏糖雲', text: '飄出三團會穿過敵人的大糖雲。', kind: 'fluff', n: 3, spread: .46, dmg: 405, spd: 7.8, r: .33, pierce: true },
    sup: { name: '軟綿綿護盾', text: '幫自己和身邊的隊友套上護盾。', kind: 'armor', r: 4.2, range: 0, armor: 1640, keep: 6 },
    ai: { keep: 3.6, mid: 3, fear: .95 }
  }
};
const HERO_IDS = Object.keys(HEROES);
// 每種模式吃香的角色不一樣，所以血量再微調一次：數字是讓電腦互打幾千場調出來的。最後一攤大家都比較耐打
const BULK = {
  token: { fist: 1.05, pearl: 1.04, skewer: 1.04, kernel: 1.03, fluff: 1.03, ice: .96, tofu: .95, bounce: .96 },
  ball: { fist: .98, pearl: .96, skewer: 1.08, bounce: .96, fluff: 1.03, kernel: 1.02 },
  zone: { fist: .92, pearl: .95, skewer: 1.09, tofu: 1.12, kernel: .95, ice: 1.02 },
  solo: { fist: 1.25, bounce: 1.76, pearl: 1.46, skewer: 1.3, tofu: 1.26, ice: 1.25, fluff: 1.44 }
};
const DUMMY = { name: '練習凳', food: '', role: '', hp: 4200, speed: 1.6, reload: 1, cool: 1, range: 0, need: 1, atk: {}, sup: {}, ai: {} };      // 試吃用的假人

// 難度只影響電腦的反應、準度、走位，不改血量和傷害。
const LEVELS = {
  easy:   { name: '輕鬆', react: .55, err: .20, lead: .30, dodge: 0,   gap: .85, think: .45, hold: 1.8 },
  normal: { name: '普通', react: .32, err: .11, lead: .70, dodge: .5,  gap: .52, think: .32, hold: .8 },
  hard:   { name: '拚場', react: .17, err: .05, lead: .95, dodge: 1,   gap: .34, think: .24, hold: .25 }
};

// ============================================================
// 3. 遊戲核心：只管規則和數字，不管畫面（所以可以單獨測試）
// ============================================================
const TAU = Math.PI * 2, BODY = .36, HITBOX = .46;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;
const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
function makeRandom(seed) {               // 可重現的亂數
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// 今日特餐會改的數字；平常全部照原樣
const PLAIN = { hp: 1, dmg: 1, speed: 1, reload: 1, charge: 1, bounce: 0, size: 1, steam: 0 };

class Sim {
  // roster: [{hero, team, human, flavor}]，team 0 是我方（下方），1 是敵方（上方）；最後一攤每個人自成一隊（0~7）
  constructor({ seed = 1, roster, foeLevel = 'normal', allyLevel = 'normal', map = ALL_MAPS[0], mod = null }) {
    this.rnd = makeRandom(seed); this.map = map; this.mode = map.mode; this.rule = MODES[map.mode];
    this.grid = makeGrid(map); useSize(map.w, map.h); this.mod = { ...PLAIN, ...mod }; this.box = HITBOX * this.mod.size; if (this.mod.steam) this.addSteam(this.mod.steam);
    this.time = 0; this.phase = 'play'; this.winner = null; this.reason = ''; this.place = 0; this.restart = 0;
    this.nextToken = 1.6; this.count = { team: -1, t: RULES.hold }; this.overtime = false;
    this.shots = []; this.lobs = []; this.zones = []; this.tokens = []; this.events = [];
    const teams = this.teams = Math.max(...roster.map(r => r.team)) + 1, field = () => new Float32Array(W * H);
    this.threat = Array.from({ length: teams }, field); this.threatAt = -1; this.dist = field(); this.from = new Int16Array(W * H); this.uid = 1;
    const seat = [0, 0], starts = map.starts.map(p => [this.rnd(), p]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    this.units = roster.map((r, id) => {
      const h = HEROES[r.hero] || DUMMY, solo = this.mode === 'solo', doll = r.team && map.dolls, p = solo ? starts[id % starts.length] : (doll || map.seats || this.rule.seats)[seat[r.team]++];
      const home = r.team && !solo && !doll ? { x: W - p[0], y: H - p[1] } : { x: p[0], y: p[1] };
      const lv = typeof r.level === 'object' ? r.level : LEVELS[r.level || (r.team ? foeLevel : allyLevel)], face = home.y < H / 2 ? Math.PI / 2 : -Math.PI / 2, hp = Math.round(h.hp * this.bulk(h) * this.mod.hp / 50) * 50;
      return {
        id, team: r.team, hero: r.hero, flavor: r.flavor || 0, h, human: !!r.human, sway: doll ? p[2] : 0, home, field: field(),
        x: home.x, y: home.y, px: home.x, py: home.y, vx: 0, vy: 0, mx: 0, my: 0, face, faceLock: 0,
        max: hp, hp, run: h.speed * this.mod.speed, load: h.reload * this.mod.reload, ammo: 3, super: 0, cool: 0, alive: true, respawn: 0, shield: this.mode === 'solo' ? 3 : 1, armor: 0, armorT: 0, calm: 9, healTick: 0, place: 0,
        slow: 0, stun: 0, reveal: 0, dash: null, leap: null, push: null, burst: null, tokens: 0, hidden: false, seen: 0,
        stats: { ko: 0, down: 0, dmg: 0, heal: 0, token: 0, goal: 0, spot: 0 },
        ai: r.human ? null : { lv, think: id * .05, path: [], foe: null, seen: {}, strafe: id % 2 ? 1 : -1, strafeT: 0, fire: .5, sup: 0, flee: false, goal: 'mid', dx: 0, dy: 0, steerT: 0, stuckT: 0, sx: home.x, sy: home.y, jig: 0, ja: 0 }
      };
    });
    this.ball = this.spots = this.safe = null;
    if (this.mode === 'ball') this.setupBall(); else if (this.mode === 'zone') this.setupZone(); else if (this.mode === 'solo') this.setupSolo(); this.truck = this.order = null; if (map.road) this.setupTruck();
  }

  bulk(h) { return (BULK[this.mode] || {})[h.atk.kind] || (this.mode === 'solo' ? 1.35 : 1); }

  // 蒸籠全開：在空地上多冒幾團蒸氣，上下對稱，避開出生點、代幣機、湯鍋和圈圈
  addSteam(n) {
    const seats = this.map.starts.length ? this.map.starts : this.map.seats || this.rule.seats, m = this.mode, near = (x, y, L, r) => L.some(([a, b]) => hyp(x - a, y - b) < r);
    const ok = (x, y) => x >= 0 && x < W && y >= H / 2 - .5 && y < H && this.grid[y * W + x] === T.FLOOR && !(this.map.road && Math.abs(y + .5 - this.map.road) < 1.2) && !near(x + .5, y + .5, seats, m === 'solo' ? 1.4 : 2) && !(m === 'token' || m === 'ball' ? near(x + .5, y + .5, [[W / 2, H / 2]], 2.6) : near(x + .5, y + .5, (this.map.spots || []).map(s => [s[0], s[1]]), 3)) && !(m === 'ball' && near(x + .5, y + .5, [[W / 2, H]], 3.4));
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) {
      const x = this.rnd() * W | 0, y = (H / 2 | 0) + (this.rnd() * (H / 2 + .5) | 0); if (!ok(x, y)) continue; i++;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (ok(x + a, y + b)) { const j = (y + b) * W + x + a; this.grid[j] = this.grid[W * H - 1 - j] = T.STEAM; }
    }
  }

  // ---------- 地圖查詢 ----------
  at(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.CART : this.grid[(y | 0) * W + (x | 0)]; }
  // 子彈路線有沒有被擋住
  clearShot(x0, y0, x1, y1) {
    const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / .2);
    for (let i = 1; i < n; i++) if (stopsShot(this.at(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))) return false;
    return true;
  }
  // 身體能不能直直走過去
  clearWalk(x0, y0, x1, y1) {
    const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / .25), r = BODY - .04;
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (!canWalk(this.at(x - r, y - r)) || !canWalk(this.at(x + r, y - r)) || !canWalk(this.at(x - r, y + r)) || !canWalk(this.at(x + r, y + r))) return false;
    }
    return true;
  }
  // team 這隊看不看得到 u：躲在蒸氣裡只有靠得很近的人看得到
  sees(team, u) { return u.team === team || !u.hidden || (u.seen >> team & 1) === 1; }
  teamTokens(team) { let n = 0; for (const u of this.units) if (u.team === team) n += u.tokens; return n; }

  // ---------- 每一步（固定 1/60 秒） ----------
  step(dt, input) {
    for (const u of this.units) { u.px = u.x; u.py = u.y; }
    if (this.phase !== 'play') { this.moveShots(dt); return; }
    if (this.truck) this.tickTruck(dt); if (this.phase !== 'play') return;
    if (this.ball && this.pauseForGoal(dt)) return;
    this.time += dt;
    if (this.mode === 'token' && (this.nextToken -= dt) <= 0) {
      this.nextToken += RULES.every;
      this.dropToken(W / 2, H / 2, 1.25, 2.1, true);
    }
    // 每一步輪流從頭或從尾開始處理，兩隊才不會有先手優勢
    const n = this.units.length; this.flip = !this.flip;
    for (let i = 0; i < n; i++) this.tickUnit(this.units[this.flip ? i : n - 1 - i], dt, input);
    this.separate();
    this.moveShots(dt); this.moveLobs(dt); this.tickZones(dt);
    this.updateHidden();
    if (this.mode === 'drill') return; if (this.ball) this.tickBall(dt); else if (this.spots) this.tickZone(dt); else { this.pickTokens(dt); if (this.safe) this.tickSolo(dt); else this.checkWin(dt); }
  }

  tickUnit(u, dt, input) {
    if (!u.alive) {
      if (this.rule.respawn && (u.respawn -= dt) <= 0) {
        Object.assign(u, { alive: true, hp: u.max, ammo: 3, armor: 0, leap: null, x: u.home.x, y: u.home.y, px: u.home.x, py: u.home.y, vx: 0, vy: 0, shield: RULES.shield, calm: 9, slow: 0, stun: 0, dash: null, push: null, burst: null });
        if (u.ai) { u.ai.path = []; u.ai.think = 0; u.ai.flee = false; u.ai.foe = null; u.ai.sx = u.x; u.ai.sy = u.y; u.ai.stuckT = u.ai.wish = 0; }
        this.events.push({ t: 'respawn', u: u.id });
      }
      return;
    }
    u.shield = Math.max(0, u.shield - dt); u.slow = Math.max(0, u.slow - dt); u.stun = Math.max(0, u.stun - dt);
    u.reveal = Math.max(0, u.reveal - dt); u.cool = Math.max(0, u.cool - dt); u.faceLock = Math.max(0, u.faceLock - dt);
    u.calm += dt; if (u.armor > 0 && (u.armorT -= dt) <= 0) u.armor = 0;
    if (u.ammo < 3) u.ammo = Math.min(3, u.ammo + dt / u.load);
    if (u.super < 1) this.charge(u, dt * (this.mode === 'drill' && u.human ? .16 : .01));
    // 三秒沒打架就開始回血
    if (u.calm > 3 && u.hp < u.max) {
      if ((u.healTick -= dt) <= 0) { u.healTick = 1; this.heal(u, u.max * .13, null); }
    } else u.healTick = 0;

    u.mx = u.my = 0;
    if (u.leap) return this.moveLeap(u, dt);
    if (u.stun <= 0 && !u.dash) {
      if (u.human) this.readHuman(u, input); else if (u.h === DUMMY) this.runDummy(u); else this.runAI(u, dt);
    }
    if (u.burst) this.runBurst(u, dt);
    this.moveUnit(u, dt);
  }

  // 練習凳：左右慢慢晃，一下子沒被打就補滿血
  runDummy(u) { if (u.sway) u.mx = clamp(u.home.x + Math.sin(this.time * 1.1) * u.sway - u.x, -1, 1); if (u.calm > 1.8 && u.hp < u.max) this.heal(u, u.max, null); }

  readHuman(u, input) {
    if (!input) return;
    const l = hyp(input.mx, input.my);
    if (l > .12) { const k = Math.min(1, l) / l; u.mx = input.mx * k; u.my = input.my * k; }
    if (input.super) { const a = input.super; input.super = null; if (u.super >= 1) { const s = a.auto ? this.autoAim(u, true) : a; this.useSuper(u, s.ang, s.dist); } }
    if (input.fire) {
      const a = input.fire;
      if (u.cool <= .02 || a.age > .25) input.fire = null;            // 冷卻中按下，先記著 0.25 秒
      else a.age = (a.age || 0) + 1 / 60;
      if (u.cool <= .02) { const s = a.auto ? this.autoAim(u, false) : a; if (!this.attack(u, s.ang, s.dist)) this.events.push({ t: 'empty', u: u.id }); }
    }
  }

  // 點一下就放開：自動瞄準最近的敵人；沒人就往面前打
  autoAim(u, isSuper) {
    if (this.holds(u)) return this.autoKick(u, isSuper);
    const k = isSuper ? u.h.sup : u.h.atk, range = isSuper ? k.range : u.h.range;
    if (k.kind === 'heal' || k.kind === 'armor') return { ang: u.face, dist: 0 };
    const lob = k.kind === 'tofu' || k.kind === 'pot' || k.kind === 'leap';
    let best = null, bs = 1e9;
    for (const f of this.units) {
      if (f.team === u.team || !f.alive || !this.sees(u.team, f)) continue;
      const d = hyp(f.x - u.x, f.y - u.y);
      let s = d; if (!lob && !this.clearShot(u.x, u.y, f.x, f.y)) s += 6;
      if (d < range + 1.2 && s < bs) { bs = s; best = f; }
    }
    if (!best && this.safe) { const b = this.nearBox(u, range, lob); if (b) return { ang: Math.atan2(b.y - u.y, b.x - u.x), dist: hyp(b.x - u.x, b.y - u.y) }; }
    if (!best) return { ang: u.face, dist: range * (lob ? .7 : 1) };
    const d = hyp(best.x - u.x, best.y - u.y), t = lob ? .55 + d * .05 : k.spd ? d / k.spd : 0;
    const tx = best.x + best.vx * t * .8, ty = best.y + best.vy * t * .8;
    return { ang: Math.atan2(ty - u.y, tx - u.x), dist: Math.min(range, hyp(tx - u.x, ty - u.y)) };
  }

  // ---------- 攻擊 ----------
  holds(u) { return !!this.ball && this.ball.by === u.id; }          // 正帶著貢丸
  attack(u, ang, dist) {
    if (this.holds(u)) return this.kick(u, ang, dist, false);
    if (u.ammo < 1 || u.cool > .02 || u.stun > 0 || u.dash || !u.alive) return false;
    const h = u.h, a = h.atk;
    u.ammo -= 1; u.cool = h.cool; u.face = ang; u.faceLock = .32; u.reveal = 1.1; u.calm = 0; u.shield = 0;
    this.events.push({ t: 'shoot', u: u.id, kind: a.kind, ang });
    if (a.burst) u.burst = { n: a.n, i: 0, t: 0, ang };
    else if (a.kind === 'tofu') this.throwLob(u, ang, clamp(dist, .6, h.range), a, false);
    else for (let i = 0; i < a.n; i++) {
      const off = a.n > 1 ? (i / (a.n - 1) - .5) * a.spread : 0;
      this.addShot(u, ang + off, a, h.range * (a.n > 1 ? .94 + this.rnd() * .1 : 1), a.n > 1 ? .95 + this.rnd() * .1 : 1, false);
    }
    return true;
  }
  useSuper(u, ang, dist) {
    if (u.super < 1 || u.stun > 0 || u.dash || !u.alive) return false;
    if (this.holds(u)) { if (!this.kick(u, ang, 99, true)) return false; u.super = 0; return true; }
    const s = u.h.sup;
    u.super = 0; u.face = ang; u.faceLock = .4; u.reveal = 1.4; u.calm = 0; u.shield = 0; u.cool = .3;
    this.events.push({ t: 'super', u: u.id, kind: s.kind, ang });
    if (s.kind === 'leap') { const p = this.landing(u.x + Math.cos(ang) * clamp(dist, 1, s.range), u.y + Math.sin(ang) * clamp(dist, 1, s.range)), d = hyp(p.x - u.x, p.y - u.y); u.leap = { x0: u.x, y0: u.y, x1: p.x, y1: p.y, t: 0, dur: .38 + d * .045 }; u.push = u.burst = null; }
    else if (s.kind === 'armor') { for (const p of this.units) if (p.team === u.team && p.alive && hyp(p.x - u.x, p.y - u.y) < s.r) { p.armor = s.armor * (this.safe ? 1.15 : 1) * this.mod.hp; p.armorT = s.keep; this.events.push({ t: 'armor', u: p.id }); } }
    else if (s.kind === 'dash') u.dash = { ang, left: Math.max(1.5, dist || s.range), hit: new Set() };
    else if (s.kind === 'pot' || s.kind === 'heal') this.throwLob(u, ang, clamp(dist, 0, s.range), s, true);
    else for (let i = 0, n = s.n || 1; i < n; i++) this.addShot(u, ang + (n > 1 ? (i / (n - 1) - .5) * s.spread : 0), s, s.range, 1, true);
    return true;
  }
  runBurst(u, dt) {
    const b = u.burst, a = u.h.atk;
    if ((b.t -= dt) > 0) return;
    const side = b.i % 2 ? .22 : -.22, s = this.addShot(u, b.ang + (a.sway ? Math.sin(b.i * 2.1) * a.sway : 0), a, u.h.range, 1, false);
    if (a.kind === 'fist') { s.x += -Math.sin(b.ang) * side; s.y += Math.cos(b.ang) * side; s.pierce = true; }
    u.face = b.ang; u.faceLock = .2;
    this.events.push({ t: 'punch', u: u.id, side: Math.sign(side), kind: a.kind });
    b.i++; b.t = a.burst; if (--b.n <= 0) u.burst = null;
  }
  power(u) { return this.safe ? 1 + u.tokens * RULES.chiliDmg : 1; }          // 最後一攤吃辣椒會變強
  // 離 (x, y) 最近、站得下的地方
  landing(x, y) {
    x = clamp(x, .5, W - .5); y = clamp(y, .5, H - .5); if (canWalk(this.at(x, y))) return { x, y };
    let best = { x, y }, bd = 1e9; for (let i = 0; i < W * H; i++) if (canWalk(this.grid[i])) { const cx = i % W + .5, cy = (i / W | 0) + .5, d = hyp(cx - x, cy - y); if (d < bd) { bd = d; best = { x: cx, y: cy }; } } return best;
  }
  moveLeap(u, dt) {
    const l = u.leap, s = u.h.sup; l.t += dt; const q = Math.min(1, l.t / l.dur); u.x = l.x0 + (l.x1 - l.x0) * q; u.y = l.y0 + (l.y1 - l.y0) * q; u.vx = (l.x1 - l.x0) / l.dur; u.vy = (l.y1 - l.y0) / l.dur; u.face = Math.atan2(u.vy, u.vx); u.reveal = 1;
    if (q < 1) return;
    u.leap = null; u.vx = u.vy = 0; this.settle(u, u.x, u.y); this.events.push({ t: 'slam', u: u.id, x: u.x, y: u.y, r: s.r });
    for (const f of this.units) if (f.team !== u.team && f.alive && !f.leap && hyp(f.x - u.x, f.y - u.y) < s.r + this.box * .6) { this.shove(f, Math.atan2(f.y - u.y, f.x - u.x), 7); this.hurt(f, s.dmg * this.power(u), u, 'slam', true); }
    this.blast(u.x, u.y, s.r, s.dmg * this.power(u), u);
  }
  addShot(u, ang, k, range, mul, isSuper) {
    const s = {
      id: this.uid++, kind: k.kind, team: u.team, by: u.id, x: u.x + Math.cos(ang) * .2, y: u.y + Math.sin(ang) * .2, ang,
      vx: Math.cos(ang) * k.spd * mul, vy: Math.sin(ang) * k.spd * mul, spd: k.spd * mul, r: k.r, left: range, range,
      dmg: k.dmg * this.power(u), far: (k.far || 0) * this.power(u), slow: k.slow || 0, isSuper, age: 0,
      pierce: !!k.pierce || k.kind === 'bigpearl' || k.kind === 'lance', smash: k.kind === 'bigpearl', bounce: (k.bounce || 0) + (k.kind === 'fist' ? 0 : this.mod.bounce), pop: k.pop || null, hit: null
    };
    s.px = s.x; s.py = s.y; this.shots.push(s); return s;
  }
  throwLob(u, ang, dist, k, isSuper) {
    // 落點不能超出地圖
    const tx = clamp(u.x + Math.cos(ang) * dist, .5, W - .5), ty = clamp(u.y + Math.sin(ang) * dist, .5, H - .5);
    const d = hyp(tx - u.x, ty - u.y);
    this.lobs.push({ id: this.uid++, kind: k.kind, team: u.team, by: u.id, x0: u.x, y0: u.y, x1: tx, y1: ty, t: 0, dur: k.kind === 'heal' ? .35 : .55 + d * .05, k, isSuper });
  }

  moveShots(dt) {
    const keep = [], pops = [];
    for (const s of this.shots) {
      s.px = s.x; s.py = s.y; s.age += dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.left -= s.spd * dt;
      let dead = s.left <= 0, why = 'end';
      const t = this.at(s.x, s.y);
      if (stopsShot(t)) {
        if (s.smash && t === T.CRATE) this.smash(s.x | 0, s.y | 0);
        else if (t === T.BOX) { this.hitBox((s.y | 0) * W + (s.x | 0), s.smash ? 1e9 : s.dmg, this.units[s.by]); if (!s.smash) { dead = true; why = 'wall'; } }
        else if (s.bounce > 0) {       // 撞牆反彈：看是撞到左右邊還是上下邊
          const bx = stopsShot(this.at(s.x, s.py)), by = stopsShot(this.at(s.px, s.y)); if (bx || !by) s.vx *= -1; if (by || !bx) s.vy *= -1;
          s.bounce--; if (this.mod.bounce) s.left += 1.4; s.x = s.px; s.y = s.py; s.ang = Math.atan2(s.vy, s.vx); s.age = 0; this.events.push({ t: 'ping', x: s.x, y: s.y });
        }
        else { dead = true; why = 'wall'; }
      }
      if (!dead && this.onTruck(s.x, s.y)) { dead = true; why = 'wall'; }
      if (!dead && s.smash) for (const [ox, oy] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45]]) if (this.at(s.x + ox, s.y + oy) === T.CRATE) this.smash(s.x + ox | 0, s.y + oy | 0);
      if (!dead && this.phase === 'play') for (const f of this.units) {
        if (f.team === s.team || !f.alive || f.leap || (s.hit && s.hit.has(f.id))) continue;
        const dx = f.x - s.x, dy = f.y - s.y, rr = s.r + this.box;
        if (dx * dx + dy * dy > rr * rr) continue;
        const by = this.units[s.by];
        const dmg = s.dmg + s.far * (1 - s.left / s.range);
        if (s.slow) f.slow = Math.max(f.slow, s.slow);
        if (s.kind === 'bigpearl') this.shove(f, s.ang, 9);
        this.hurt(f, dmg, by, s.kind, s.isSuper);
        if (s.pierce) (s.hit ||= new Set()).add(f.id); else { dead = true; why = 'hit'; s.last = f.id; break; }
      }
      if (dead) { this.events.push({ t: 'shotEnd', id: s.id, kind: s.kind, x: s.x, y: s.y, why, team: s.team }); if (s.pop) pops.push(s); } else keep.push(s);
    }
    this.shots = keep;
    for (const s of pops) for (let i = 0, k = s.pop; i < k.n; i++) {        // 整根玉米爆成一圈爆米花
      const u = this.units[s.by], q = this.addShot(u, s.ang + i / k.n * TAU, k, k.range, .9 + this.rnd() * .2, true); q.x = q.px = s.px; q.y = q.py = s.py; q.team = s.team; if (s.last !== undefined) q.hit = new Set([s.last]);
    }
  }
  moveLobs(dt) {
    const keep = [];
    for (const l of this.lobs) {
      if ((l.t += dt) < l.dur) { keep.push(l); continue; }
      const by = this.units[l.by], k = l.k;
      this.events.push({ t: 'land', id: l.id, kind: l.kind, x: l.x1, y: l.y1, r: k.r, team: l.team });
      if (k.dmg) for (const f of this.units) {
        if (f.team === l.team || !f.alive || f.leap) continue;
        if (hyp(f.x - l.x1, f.y - l.y1) < k.r + this.box * .6) this.hurt(f, k.dmg * this.power(by), by, l.kind, l.isSuper);
      }
      if (k.dmg) this.blast(l.x1, l.y1, k.r, k.dmg * this.power(by), by);
      if (k.kind === 'pot') for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (this.at(l.x1 + x, l.y1 + y) === T.CRATE) this.smash(l.x1 + x | 0, l.y1 + y | 0);
      const z = k.zone;
      this.zones.push({ id: this.uid++, kind: l.kind, team: l.team, by: l.by, x: l.x1, y: l.y1, r: z.r, t: z.t, dur: z.t, dmg: (z.dmg || 0) * this.power(by), heal: z.heal || 0, slow: !!z.slow, tick: .45, isSuper: l.isSuper });
    }
    this.lobs = keep;
  }
  tickZones(dt) {
    for (const z of this.zones) {
      z.t -= dt; z.tick -= dt;
      const pulse = z.tick <= 0; if (pulse) z.tick += .5;
      for (const f of this.units) {
        if (!f.alive || f.leap || hyp(f.x - z.x, f.y - z.y) > z.r + .15) continue;
        if (z.heal) { if (f.team === z.team && pulse && f.hp < f.max) this.heal(f, z.heal * (this.safe ? .28 : .5) * this.mod.hp, this.units[z.by]); }
        else if (f.team !== z.team) { if (z.slow) f.slow = Math.max(f.slow, .25); if (pulse) this.hurt(f, z.dmg, this.units[z.by], 'gas', z.isSuper); }
      }
    }
    this.zones = this.zones.filter(z => z.t > 0);
  }
  blast(x, y, r, dmg, by) { if (this.safe) for (const i of [...this.boxes.keys()]) if (hyp(i % W + .5 - x, (i / W | 0) + .5 - y) < r + .4) this.hitBox(i, dmg, by); }      // 爆炸也會打到食材箱
  smash(x, y) {
    const i = y * W + x; if (this.grid[i] === T.BOX) return this.hitBox(i, 1e9, null); if (this.grid[i] !== T.CRATE) return;
    this.grid[i] = T.FLOOR; this.threatAt = -1;
    this.events.push({ t: 'smash', x: x + .5, y: y + .5, i });
  }
  shove(u, ang, v) { if (this.holds(u)) this.dropBall(u, ang, 4); if (!u.dash && !u.leap) u.push = { vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: .28 }; }

  charge(u, k) { const was = u.super; u.super = Math.min(1, u.super + k * this.mod.charge); if (was < 1 && u.super >= 1) this.events.push({ t: 'ready', u: u.id }); }
  hurt(u, dmg, by, kind, isSuper) {
    if (!u.alive || u.shield > 0 || u.leap || this.phase !== 'play' || this.restart > 0) return;
    if (u.dash) dmg *= .4;
    dmg *= this.rule.dmg * (by ? this.mod.dmg : 1);
    dmg = Math.round(dmg);
    if (u.armor > 0 && kind !== 'smoke') {        // 棉花糖護盾先擋
      const a = Math.min(u.armor, dmg); u.armor -= a; dmg -= a; if (by) { by.stats.dmg += a; this.charge(by, a / by.h.need * (isSuper ? .35 : 1)); } this.events.push({ t: 'block', u: u.id, by: by ? by.id : -1, n: a, x: u.x, y: u.y, out: u.armor <= 0 }); u.calm = 0; u.reveal = Math.max(u.reveal, .9); if (dmg <= 0) return;
    }
    const real = Math.min(dmg, u.hp);
    u.hp -= dmg; u.calm = 0; u.reveal = Math.max(u.reveal, .9);
    if (by) { by.stats.dmg += real; if (by.alive) this.charge(by, real / by.h.need * (isSuper ? .35 : 1)); by.calm = Math.min(by.calm, 1.5); }
    this.events.push({ t: 'hit', u: u.id, by: by ? by.id : -1, dmg, kind, x: u.x, y: u.y });
    if (u.hp <= 0) this.knockOut(u, by, kind);
  }
  heal(u, n, by) {
    n = Math.min(Math.round(n), u.max - u.hp); if (n <= 0) return;
    u.hp += n; if (by) by.stats.heal += n;
    this.events.push({ t: 'heal', u: u.id, n, x: u.x, y: u.y });
  }
  knockOut(u, by, kind) {
    if (this.holds(u)) this.dropBall(u, this.rnd() * TAU, 2.5);
    u.alive = false; u.hp = 0; u.respawn = this.rule.respawn + (this.ball && this.overtime ? 2.5 : 0); u.dash = u.leap = u.push = u.burst = null; u.armor = 0; u.stats.down++;
    if (by) by.stats.ko++;
    this.events.push({ t: 'ko', u: u.id, by: by ? by.id : -1, kind, x: u.x, y: u.y, tokens: u.tokens });
    if (this.safe) { u.place = this.units.filter(f => f.alive).length + 1; for (let i = Math.max(1, Math.min(6, u.tokens)); i > 0; i--) this.dropToken(u.x, u.y, .35, 1.3, false); return; }
    for (; u.tokens > 0; u.tokens--) this.dropToken(u.x, u.y, .35, 1.3, false);
  }

  // ---------- 代幣 ----------
  dropToken(x, y, r0, r1, fresh) {
    let tx = x, ty = y;
    for (let i = 0; i < 30; i++) {
      const a = this.rnd() * TAU, r = r0 + this.rnd() * (r1 - r0), nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      if (nx > .4 && ny > .4 && nx < W - .4 && ny < H - .4 && canWalk(this.at(nx, ny)) && (fresh || this.clearShot(x, y, nx, ny))) { tx = nx; ty = ny; break; }
    }
    const k = { id: this.uid++, x: tx, y: ty, x0: x, y0: y, air: fresh ? .7 : .45, dur: fresh ? .7 : .45, fresh };
    this.tokens.push(k); this.events.push({ t: 'token', id: k.id, x: tx, y: ty, fresh });
  }
  pickTokens(dt) {
    const keep = [];
    for (const k of this.tokens) {
      k.air = Math.max(0, k.air - dt);
      let who = null, bd = .72;
      if (k.air <= 0) for (const u of this.units) { if (!u.alive || u.leap) continue; const d = hyp(u.x - k.x, u.y - k.y); if (d < bd) { bd = d; who = u; } }
      if (who) { who.tokens++; who.stats.token++; if (this.safe) { who.max += RULES.chiliHp; who.hp += RULES.chiliHp; } this.events.push({ t: 'pick', id: k.id, u: who.id, x: k.x, y: k.y }); } else keep.push(k);
    }
    this.tokens = keep;
  }
  checkWin(dt) {
    const a = this.teamTokens(0), b = this.teamTokens(1), c = this.count;
    const team = Math.max(a, b) >= RULES.need && a !== b ? (a > b ? 0 : 1) : -1;
    if (team !== c.team) { c.team = team; c.t = RULES.hold; this.events.push({ t: 'count', team }); }
    if (team >= 0) {
      const was = Math.ceil(c.t); c.t -= dt;
      if (Math.ceil(c.t) !== was && c.t > 0) this.events.push({ t: 'tick', n: Math.ceil(c.t), team });
      if (c.t <= 0) return this.finish(team, 'hold');
    }
    if (this.time >= this.rule.time && team < 0) {
      if (a !== b) return this.finish(a > b ? 0 : 1, 'time');
      if (!this.overtime) { this.overtime = true; this.events.push({ t: 'overtime' }); }
      if (this.time > this.rule.time + 60) return this.finish(-1, 'draw');
    }
  }
  finish(team, why) { this.phase = 'over'; this.winner = team; this.reason = why; for (const u of this.units) { u.vx = u.vy = 0; u.dash = u.leap = u.push = u.burst = null; } this.events.push({ t: 'over', team, why }); }

  // ---------- 移動與碰撞 ----------
  moveUnit(u, dt) {
    let vx, vy;
    if (u.dash) {
      const s = u.h.sup, d = u.dash; vx = Math.cos(d.ang) * s.spd; vy = Math.sin(d.ang) * s.spd; d.left -= s.spd * dt;
      for (const o of [.3, .75]) { const cx = u.x + Math.cos(d.ang) * o, cy = u.y + Math.sin(d.ang) * o; if (this.at(cx, cy) === T.CRATE || this.at(cx, cy) === T.BOX) this.smash(cx | 0, cy | 0); }
      for (const f of this.units) if (f.team !== u.team && f.alive && !f.leap && !d.hit.has(f.id) && hyp(f.x - u.x, f.y - u.y) < 1.05) {
        d.hit.add(f.id); if (f.shield <= 0) { f.stun = s.stun; f.dash = f.burst = null; this.shove(f, d.ang, 6); }
        this.hurt(f, s.dmg * this.power(u), u, 'dash', true);
      }
      const bx = u.x, by = u.y;
      this.settle(u, u.x + vx * dt, u.y + vy * dt);
      if (hyp(u.x - bx, u.y - by) < s.spd * dt * .35) d.left = 0;
      u.vx = vx; u.vy = vy; u.face = d.ang;
      if (d.left <= 0) { u.dash = null; this.events.push({ t: 'dashEnd', u: u.id, x: u.x, y: u.y }); }
      return;
    }
    const sp = u.run * (u.slow > 0 ? .62 : 1) * (this.holds(u) ? (u.h.range < 3 ? .7 : u.h.range > 8 ? .98 : .9) : 1), k = 1 - Math.exp(-20 * dt);
    u.vx += (u.mx * sp - u.vx) * k; u.vy += (u.my * sp - u.vy) * k;
    vx = u.vx; vy = u.vy;
    if (u.push) { const p = u.push; vx += p.vx; vy += p.vy; p.vx *= Math.exp(-9 * dt); p.vy *= Math.exp(-9 * dt); if ((p.t -= dt) <= 0) u.push = null; }
    this.settle(u, u.x + vx * dt, u.y + vy * dt);
    if (u.faceLock <= 0 && hyp(u.mx, u.my) > .15) u.face += wrap(Math.atan2(u.my, u.mx) - u.face) * (1 - Math.exp(-14 * dt));
  }
  // 圓形身體對方格牆：從最近點推出去，所以會順著牆角滑過去
  settle(u, x, y) {
    for (let pass = 0; pass < 2; pass++) {
      x = clamp(x, BODY, W - BODY); y = clamp(y, BODY, H - BODY);
      const cx = x | 0, cy = y | 0;
      for (let ty = cy - 1; ty <= cy + 1; ty++) for (let tx = cx - 1; tx <= cx + 1; tx++) {
        if (tx < 0 || ty < 0 || tx >= W || ty >= H || canWalk(this.grid[ty * W + tx])) continue;
        const nx = clamp(x, tx, tx + 1), ny = clamp(y, ty, ty + 1), dx = x - nx, dy = y - ny, d2 = dx * dx + dy * dy;
        if (d2 >= BODY * BODY) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), p = (BODY - d) / d; x += dx * p; y += dy * p; }
        else { // 中心已經在牆裡：往最近的邊推出去
          const l = x - tx, r = tx + 1 - x, t = y - ty, b = ty + 1 - y, m = Math.min(l, r, t, b);
          if (m === l) x = tx - BODY; else if (m === r) x = tx + 1 + BODY; else if (m === t) y = ty - BODY; else y = ty + 1 + BODY;
        }
      }
    }
    u.x = x; u.y = y;
  }
  separate() {
    const U = this.units;
    for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
      const a = U[i], b = U[j]; if (!a.alive || !b.alive || a.dash || b.dash || a.leap || b.leap) continue;
      let dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= .72) continue;
      if (d < 1e-4) { dx = .01; dy = .01; d = .0142; }
      const p = (.72 - d) * .18 / d;
      this.settle(a, a.x - dx * p, a.y - dy * p); this.settle(b, b.x + dx * p, b.y + dy * p);
    }
  }
  updateHidden() {
    for (const u of this.units) {
      u.inSteam = u.alive && !u.leap && this.at(u.x, u.y) === T.STEAM;
      u.hidden = u.inSteam && u.reveal <= 0 && !this.holds(u); u.seen = 0;
      if (u.hidden) for (const f of this.units) if (f.team !== u.team && f.alive && hyp(f.x - u.x, f.y - u.y) < 2) u.seen |= 1 << f.team;
    }
  }
}
