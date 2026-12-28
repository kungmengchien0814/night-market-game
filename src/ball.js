
// ============================================================
// 5. 貢丸足球：球怎麼滾、怎麼算進球、電腦怎麼踢
// ============================================================
const BALL = { r: .34, reach: 7, carry: .52 };                 // 半徑、普通踢最遠幾格、帶球時離身體多遠
const POT = { x: W / 2, rx: 2.5, ry: 1.25 };                     // 湯鍋：貼著上下邊線的半個橢圓
const kickSpeed = d => 5 + (clamp(d, 2.6, BALL.reach) - 2.6) * 1.19;   // 想踢 d 格遠，需要多快

Object.assign(Sim.prototype, {
  setupBall() { this.score = [0, 0]; this.restart = 0; this.ball = { x: W / 2, y: H / 2, px: W / 2, py: H / 2, vx: 0, vy: 0, by: -1, last: -1, lock: 0, power: false, sunk: false }; },
  // 在誰的湯鍋裡：1 是上方敵隊的，0 是下方我方的，-1 是都沒有
  inPot(x, y) { const q = ((x - POT.x) / POT.rx) ** 2; return q + (y / POT.ry) ** 2 < 1 ? 1 : q + ((H - y) / POT.ry) ** 2 < 1 ? 0 : -1; },
  // 球碰到哪一格障礙物；-2 是場邊，-1 是沒碰到
  ballHits(x, y) {
    const r = BALL.r; if (x < r || y < r || x > W - r || y > H - r) return -2;
    for (let ty = y - r | 0; ty <= (y + r | 0); ty++) for (let tx = x - r | 0; tx <= (x + r | 0); tx++) {
      if (canWalk(this.grid[ty * W + tx])) continue;
      const dx = x - clamp(x, tx, tx + 1), dy = y - clamp(y, ty, ty + 1); if (dx * dx + dy * dy < r * r) return ty * W + tx;
    }
    return -1;
  },
  // 讓一顆球滾一小步：會慢慢停下來，撞牆會反彈（瞄準線也用同一個函式，所以看到的就是真的路線）
  roll(b, dt, live) {
    const sp = hyp(b.vx, b.vy); if (sp < .25) { b.vx = b.vy = 0; b.power = false; return 0; }
    const k = Math.max(0, sp - (1.9 + sp * .95) * dt) / sp; b.vx *= k; b.vy *= k; if (sp < 10) b.power = false;
    let bump = 0;
    for (const ax of ['x', 'y']) {
      const v = 'v' + ax, was = b[ax]; b[ax] += b[v] * dt; const i = this.ballHits(b.x, b.y); if (i === -1) continue;
      if (b.power && i >= 0 && this.grid[i] === T.CRATE) { if (live) this.smash(i % W, i / W | 0); b.vx *= .93; b.vy *= .93; continue; }     // 爆射會撞破籃子
      b[ax] = was; b[v] *= -.62; bump = sp;
    }
    return bump;
  },
  kick(u, ang, dist, power) {
    const b = this.ball; if (b.by !== u.id || u.stun > 0 || u.cool > .02) return false;
    const v = power ? 17 : kickSpeed(dist), x = u.x + Math.cos(ang) * BALL.carry, y = u.y + Math.sin(ang) * BALL.carry, free = this.ballHits(x, y) === -1;
    Object.assign(b, { by: -1, last: u.id, lock: .3, power, x: free ? x : u.x, y: free ? y : u.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v });
    u.face = ang; u.faceLock = .35; u.cool = .3; u.reveal = 1.1; u.calm = 0; this.events.push({ t: 'kick', u: u.id, power, ang }); return true;
  },
  dropBall(u, ang, v) { const b = this.ball; Object.assign(b, { by: -1, last: u.id, lock: .5, power: false, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v }); if (this.ballHits(b.x, b.y) !== -1) { b.x = u.x; b.y = u.y; } this.events.push({ t: 'drop', u: u.id }); },

  tickBall(dt) {
    const b = this.ball; b.px = b.x; b.py = b.y; b.lock = Math.max(0, b.lock - dt);
    if (b.by >= 0) {
      const u = this.units[b.by]; let x = u.x + Math.cos(u.face) * BALL.carry, y = u.y + Math.sin(u.face) * BALL.carry; if (this.ballHits(x, y) !== -1) { x = u.x; y = u.y; }
      const k = 1 - Math.exp(-24 * dt); b.vx = u.vx; b.vy = u.vy; b.x += (x - b.x) * k; b.y += (y - b.y) * k;
    } else {
      const bump = this.roll(b, dt, true); if (bump > 3) this.events.push({ t: 'bump', x: b.x, y: b.y, v: bump });
      let who = null, bd = .74;
      for (const u of this.units) {
        if (!u.alive || u.stun > 0 || u.dash || u.leap || (u.id === b.last && b.lock > 0) || (b.power && this.units[b.last].team !== u.team)) continue;       // 爆射中對手攔不下來
        const d = hyp(u.x - b.x, u.y - b.y); if (d < bd) { bd = d; who = u; }
      }
      if (who) { b.by = who.id; b.power = false; who.burst = null; if (who.ai) { who.ai.hold = 0; who.ai.think = 0; } this.events.push({ t: 'grab', u: who.id }); }
    }
    const pot = this.inPot(b.x, b.y); if (pot >= 0) return this.scoreGoal(1 - pot);
    if (this.time < this.rule.time) return;
    if (this.score[0] !== this.score[1]) return this.finish(this.score[0] > this.score[1] ? 0 : 1, 'time');
    if (!this.overtime) { this.overtime = true; this.events.push({ t: 'overtime' }); for (let i = 0; i < W * H; i++) if (this.grid[i] === T.CRATE) this.smash(i % W, i / W | 0); }     // 加時：籃子全部收走
    if (this.time > this.rule.time + 60) this.finish(-1, 'draw');
  },
  scoreGoal(team) {
    const b = this.ball, u = this.units[b.by >= 0 ? b.by : b.last], own = !!u && u.team !== team;
    this.score[team]++; if (u && !own) u.stats.goal++;
    this.events.push({ t: 'goal', team, u: u ? u.id : -1, own, x: b.x, y: b.y }); Object.assign(b, { by: -1, vx: 0, vy: 0, power: false, sunk: true });
    if (this.score[team] >= RULES.goals || this.overtime) return this.finish(team, 'goals');
    this.restart = 2.9; this.shots = []; this.lobs = []; this.zones = [];
  },
  // 進球後停一下慶祝，再把大家擺回開球位置
  pauseForGoal(dt) {
    if (this.restart <= 0) return false;
    const was = this.restart; this.restart -= dt;
    for (const u of this.units) { u.mx = u.my = 0; u.burst = u.dash = u.leap = null; if (u.alive) this.moveUnit(u, dt); }
    if (was > 1.1 && this.restart <= 1.1) {
      for (const u of this.units) { Object.assign(u, { alive: true, respawn: 0, hp: u.max, ammo: 3, armor: 0, leap: null, x: u.home.x, y: u.home.y, px: u.home.x, py: u.home.y, vx: 0, vy: 0, face: u.team ? Math.PI / 2 : -Math.PI / 2, shield: 1.6, slow: 0, stun: 0, push: null, calm: 9 }); if (u.ai) Object.assign(u.ai, { path: [], think: 0, foe: null, flee: false, sx: u.x, sy: u.y, stuckT: 0, wish: 0, dx: 0, dy: 0 }); }
      const s = this.score; this.setupBall(); this.score = s; this.restart = 1.1; this.updateHidden(); this.events.push({ t: 'kickoff' });
    }
    if (this.restart <= 0) this.events.push({ t: 'whistle' });
    return true;
  },

  // ---------- 判斷 ----------
  // 踢球路線有多空：0 是被牆擋住，越大表示離對手越遠
  lane(u, x, y, power) {
    const d = hyp(x - u.x, y - u.y), n = Math.ceil(d / .25), vx = (x - u.x) / d, vy = (y - u.y) / d; let gap = 2;
    for (let i = 2; i <= n; i++) { const j = this.ballHits(u.x + vx * d * i / n, u.y + vy * d * i / n); if (j === -2) break; if (j >= 0 && !(power && this.grid[j] === T.CRATE)) return 0; }
    if (!power) for (const f of this.units) if (f.team !== u.team && f.alive && this.sees(u.team, f)) { const t = clamp((f.x - u.x) * vx + (f.y - u.y) * vy, 0, d); if (t > .1) gap = Math.min(gap, hyp(f.x - u.x - vx * t, f.y - u.y - vy * t) - .3 + t * .02); }
    return Math.max(.05, gap);
  },
  // 找湯鍋最空的角度
  bestShot(u, power) {
    const y = u.team ? H - .35 : .35; let best = null;
    for (const ox of [0, -.8, .8, -1.6, 1.6]) { const x = POT.x + ox, q = this.lane(u, x, y, power) - Math.abs(ox) * .06; if (!best || q > best.q) best = { q, x, y }; }
    best.d = hyp(best.x - u.x, best.y - u.y); best.ang = Math.atan2(best.y - u.y, best.x - u.x); return best;
  },
  bestPass(u, floor) {
    const own = u.team ? -1 : 1; let best = null, bq = floor;
    for (const p of this.units) {
      if (p.team !== u.team || p === u || !p.alive || p.stun > 0) continue; const d = hyp(p.x - u.x, p.y - u.y); if (d < 2.2 || d > 6.6) continue;
      const t = d / 9, x = p.x + p.vx * t, y = p.y + p.vy * t, open = this.lane(u, x, y); if (open < .55) continue;
      let near = 5; for (const f of this.units) if (f.team !== u.team && f.alive && this.sees(u.team, f)) near = Math.min(near, hyp(f.x - x, f.y - y));
      const q = own * (u.y - y) * .2 + near * .18 + Math.min(open, 1.2) * .3; if (q > bq) { bq = q; best = { ang: Math.atan2(y - u.y, x - u.x), dist: hyp(x - u.x, y - u.y) + 1 }; }
    }
    return best;
  },
  // 往湯鍋方向，挑滾得最遠的角度大腳踢出去
  clearance(u) {
    const base = Math.atan2((u.team ? H : 0) - u.y, POT.x - u.x), own = u.team ? -1 : 1; let best = base, bs = -1e9;
    for (const o of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) { const a = base + o, b = { x: u.x, y: u.y, vx: Math.cos(a) * 10.2, vy: Math.sin(a) * 10.2 }; for (let i = 0; i < 24; i++) this.roll(b, 1 / 24, false); const s = own * (u.y - b.y) - Math.abs(o) * .5; if (s > bs) { bs = s; best = a; } }
    return { ang: best, dist: BALL.reach };
  },
  // 玩家點一下就放開：能射就射，不然傳給前面的隊友，再不然往前大腳
  autoKick(u, isSuper) {
    const s = this.bestShot(u, isSuper); if (s.d < (isSuper ? 12 : 7.4) && s.q > .05) return { ang: s.ang, dist: BALL.reach };
    return this.bestPass(u, .9) || this.clearance(u);
  },
  // 球等一下會滾到哪裡，u 才追得到
  ballSoon(u) {
    const b = this.ball; if (b.by >= 0 || hyp(b.vx, b.vy) < 1) return b;
    const q = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, power: b.power }; for (let t = 0; t < 1.6; t += 1 / 20) { if (hyp(q.x - u.x, q.y - u.y) < u.run * t + .6) break; this.roll(q, 1 / 20, false); } return q;
  },

  // 電腦選目標：帶球、追球、守湯鍋、支援、追打帶球的人
  ballGoals(u, offer, foes, pals, power, thr) {
    const a = u.ai, b = this.ball, own = u.team ? -1 : 1, held = b.by >= 0 ? this.units[b.by] : null, D = this.dist, myY = u.team ? .8 : H - .8, danger = own * (b.y - H / 2) > 0;
    if (held === u) { const x = clamp(u.x, POT.x - 1.4, POT.x + 1.4), y = u.team ? H - .6 : .6; return offer('dribble', 9, tileOf(x, y), x, y); }
    if (a.flee && !(danger && held && held.team !== u.team)) { const i = this.safeTile(u, thr, foes); offer('safe', 1.08, i, tx(i), ty(i)); }
    const to = this.ballSoon(u), gap = p => hyp(p.x - to.x, p.y - to.y) - (p.human ? .8 : 0), rank = pals.filter(p => gap(p) < gap(u)).length;
    if (!held) offer('ball', [1.7, .72, .35][rank], tileOf(clamp(to.x, .5, W - .5), clamp(to.y, .5, H - .5)), to.x, to.y);
    // 站最後面的人守湯鍋：擋在球和湯鍋之間，對手靠近了才撲上去
    const behind = pals.filter(p => own * (p.y - u.y) > (p.human ? 1.5 : 0)).length, keeper = !behind, dx = b.x - POT.x, dy = b.y - myY, dl = hyp(dx, dy) || 1;
    for (const f of foes) {
      const i = tileOf(f.x, f.y); let s = .4 - D[i] * .03 + (1 - f.hp / f.max) * .35 + clamp(power, -1, 1) * .15 + (u.h.range < 3 ? .1 : 0); if (f === held) s += 1 + (danger ? .4 : 0); if (keeper && hyp(f.x - u.x, f.y - u.y) > 3.4) s -= .95; offer('hunt', s, i, f.x, f.y, f);
    }
    const k = clamp(dl * .4, 1.4, 6) / dl, g = this.nearFloor(POT.x + dx * k, myY + dy * k); offer('guard', (keeper ? .7 : .3) + (danger ? .25 : 0) + (held && held.team !== u.team ? .3 : 0), g, tx(g), ty(g));
    if (held && held.team === u.team) { const i = this.openSpot(u, held, pals, thr); offer('support', .86, i, tx(i), ty(i)); }
    const m = this.midTile(u, thr, pals, false, b); offer('mid', .5, m, tx(m), ty(m));
  },
  nearFloor(x, y) { let bi = -1, bd = 1e9; for (let i = 0; i < W * H; i++) { if (this.dist[i] > 1e8) continue; const d = hyp(tx(i) - x, ty(i) - y); if (d < bd) { bd = d; bi = i; } } return bi; },
  openSpot(u, held, pals, thr) {
    let bi = -1, bs = -1e9; const own = u.team ? -1 : 1, gy = u.team ? H : 0;
    for (let i = 0; i < W * H; i++) {
      if (this.dist[i] > 16) continue; const x = tx(i), y = ty(i), d = hyp(x - held.x, y - held.y); if (d < 2.4 || d > 8) continue;
      let s = clamp(own * (held.y - y), -2, 5) * .14 - Math.abs(d - 4.8) * .1 - thr[i] * .25 * u.h.ai.fear - this.dist[i] * .03 - hyp(x - POT.x, y - gy) * .03 + (i === u.ai.spot ? .15 : 0); if (this.clearShot(held.x, held.y, x, y)) s += .4;
      for (const p of pals) if (p !== held && hyp(p.x - x, p.y - y) < 3) s -= .35;
      if (s > bs) { bs = s; bi = i; }
    }
    return bi;
  },
  // 帶球時：能射就射，被包夾就傳，快倒了就大腳踢走
  aiKick(u, dt) {
    const a = u.ai, lv = a.lv; a.hold = (a.hold || 0) + dt; if ((a.kickT = (a.kickT || 0) - dt) > 0 || u.cool > .02 || a.hold < .15 + lv.react) return; a.kickT = .1;
    const power = u.super >= 1 && a.sup > lv.hold; let near = 99, crowd = 0; for (const f of this.units) if (f.team !== u.team && f.alive && this.sees(u.team, f)) { const d = hyp(f.x - u.x, f.y - u.y); near = Math.min(near, d); if (d < 3.4) crowd++; }
    const off = () => (this.rnd() + this.rnd() - 1) * lv.err * .9, low = u.hp < u.max * .3, s = this.bestShot(u, false), o = this.heed(u), boss = o && o.kind === 'come' ? this.units[o.by] : null;
    if (boss && boss.alive) {      // 玩家喊「傳給我」
      const d = hyp(boss.x - u.x, boss.y - u.y), t = d / 9, x = boss.x + boss.vx * t, y = boss.y + boss.vy * t; if (d > 1.6 && d < 8 && this.lane(u, x, y) > .25 && this.kick(u, Math.atan2(y - u.y, x - u.x) + off() * .6, hyp(x - u.x, y - u.y) + 1, false)) { o.until = 0; return; }
    }
    if (s.q > .05 && s.d < 6.8 && (s.q > .5 + s.d * .13 || s.d < 2.6 || (crowd > 1 && s.q > .4))) return this.kick(u, s.ang + off(), BALL.reach, false);
    if (power) { const p = this.bestShot(u, true); if (p.q > .05 && p.d < 11.3 && p.d > 2 && this.kick(u, p.ang + off(), 99, true)) { u.super = 0; a.sup = 0; return; } }
    if (near < 3 && (low || crowd > 1) || a.hold > 4) { const p = this.bestPass(u, low ? .1 : .7); if (p) return this.kick(u, p.ang + off(), p.dist, false); }
    else if (a.hold > .8) { const p = this.bestPass(u, 1.75); if (p) return this.kick(u, p.ang + off(), p.dist, false); }
    if ((low && near < 3.2) || a.hold > 6.5) { const c = this.clearance(u); this.kick(u, c.ang + off(), c.dist, false); }
  }
});
