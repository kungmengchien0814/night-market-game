
// ============================================================
// 4. 電腦玩家：看見誰 → 決定要幹嘛 → 找路 → 走位 → 出手
//    電腦只知道「看得到的」敵人，躲進蒸氣一樣會跟丟。
// ============================================================
const tileOf = (x, y) => (y | 0) * W + (x | 0);
const tx = i => i % W + .5, ty = i => (i / W | 0) + .5;
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [-1, 1, 1.42], [1, -1, 1.42], [-1, -1, 1.42]];

Object.assign(Sim.prototype, {
  // 威脅地圖：先算每個人打得到哪些格子，再加總成每一隊眼中的危險程度，找路時會繞開
  updateThreat() {
    if (this.threatAt >= 0 && this.time - this.threatAt < .3) return;
    this.threatAt = this.time;
    const box = (cx, cy, R, f) => { for (let y = Math.max(0, cy - R | 0); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x <= Math.min(W - 1, cx + R); x++) { const d = hyp(x + .5 - cx, y + .5 - cy); if (d <= R) f(y * W + x, d, x, y); } };
    for (const f of this.units) {
      const m = f.field; m.fill(0); if (!f.alive) continue; const R = f.h.range + 1, p = (.5 + .5 * f.hp / f.max) * this.power(f), lob = f.h.atk.kind === 'tofu';
      box(f.x, f.y, R, (i, d, x, y) => { m[i] = p * (1 - d / R * .6) * (lob || this.clearShot(f.x, f.y, x + .5, y + .5) ? 1 : .2); });
    }
    const soon = this.safe && this.safeAt(this.time + 4), k = this.truck, road = k && (k.on || k.soon);
    for (let team = 0; team < this.teams; team++) {
      const m = this.threat[team]; m.fill(0);
      for (const f of this.units) if (f.team !== team && f.alive && this.sees(team, f)) { const q = f.field; for (let i = 0; i < m.length; i++) m[i] += q[i]; }
      for (const z of this.zones) if (z.team !== team && z.dmg) box(z.x, z.y, z.r, i => { m[i] += 2.5; });
      if (soon) for (let i = 0; i < m.length; i++) if (!this.inSafe(tx(i), ty(i), soon)) m[i] += 3;
      if (road) for (let i = 0; i < m.length; i++) if (Math.abs(ty(i) - k.y) < 1.6 && (!k.on || (tx(i) - k.x) * k.dir > -2)) m[i] += 3.5;      // 垃圾車要來的那條馬路
    }
  },

  // 從 u 出發，算出到每一格的「危險加權」距離（Dijkstra）
  flood(u, thr, w) {
    const D = this.dist, F = this.from, hk = this.hk ||= new Float32Array(4096), hi = this.hi ||= new Int16Array(4096), G = this.grid;
    D.fill(1e9); F.fill(-1);
    let n = 0;
    const push = (k, i) => { let c = n++; while (c > 0) { const p = c - 1 >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; hi[c] = hi[p]; c = p; } hk[c] = k; hi[c] = i; };
    const s = tileOf(u.x, u.y); D[s] = 0; push(0, s);
    while (n) {
      const k = hk[0], i = hi[0], lk = hk[--n], li = hi[n];
      let c = 0; for (;;) { let m = c * 2 + 1; if (m >= n) break; if (m + 1 < n && hk[m + 1] < hk[m]) m++; if (hk[m] >= lk) break; hk[c] = hk[m]; hi[c] = hi[m]; c = m; } hk[c] = lk; hi[c] = li;
      if (k > D[i]) continue;
      const x = i % W, y = i / W | 0;
      for (const [dx, dy, len] of STEPS) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (!canWalk(G[j])) continue;
        if (dx && dy && (!canWalk(G[y * W + nx]) || !canWalk(G[ny * W + x]))) continue;   // 不能斜切牆角
        const nk = k + len * (1 + w * thr[j]);
        if (nk < D[j] - 1e-6) { D[j] = nk; F[j] = i; push(nk, j); }
      }
    }
  },
  pathTo(i) { const p = []; for (let g = 0; i >= 0 && g < 500; g++) { p.push(i); i = this.from[i]; } p.reverse(); p.shift(); return p; },

  runAI(u, dt) {
    const a = u.ai; this.updateThreat();
    for (const f of this.units) if (f.team !== u.team) a.seen[f.id] = f.alive && this.sees(u.team, f) ? Math.min(2, (a.seen[f.id] || 0) + dt) : Math.max(0, (a.seen[f.id] || 0) - dt * 2);
    if ((a.think -= dt) <= 0) { a.think = a.lv.think * (.8 + this.rnd() * .4); this.think(u); }
    if ((a.steerT -= dt) <= 0) { a.steerT = .05; this.steer(u); }
    u.mx = a.dx; u.my = a.dy;
    this.aiShoot(u, dt);
    // 一直想走卻幾乎沒動，就隨便走一步脫困
    a.wish = (a.wish || 0) + hyp(a.dx, a.dy) * dt; a.trip = (a.trip || 0) + hyp(u.vx, u.vy) * dt;
    if ((a.stuckT += dt) > 1) {
      if (a.wish > .8 && a.trip < .5 && !u.push && u.stun <= 0 && hyp(u.x - a.sx, u.y - a.sy) < .3) { a.jig = .4; a.ja = this.rnd() * TAU; this.stuckCount = (this.stuckCount || 0) + 1; }
      a.stuckT = 0; a.wish = a.trip = 0; a.sx = u.x; a.sy = u.y;
    }
  },

  // 每 0.3 秒左右重新想一次：撤退、撿代幣、追人、還是佔住中間
  think(u) {
    const a = u.ai, foes = [], pals = [];
    for (const f of this.units) if (f.alive && f !== u) { if (f.team === u.team) pals.push(f); else if (this.sees(u.team, f)) foes.push(f); }
    const hp = u.hp / u.max, o = this.heed(u), cue = o ? o.kind : ''; let near = 99, power = hp;
    for (const f of foes) { const d = hyp(f.x - u.x, f.y - u.y); near = Math.min(near, d); if (d < 6.5) power -= .9 * f.hp / f.max; }
    for (const p of pals) if (hyp(p.x - u.x, p.y - u.y) < 5.5) power += .7 * p.hp / p.max;
    a.power = power;
    if (hp < (cue === 'push' ? .2 : .34)) a.flee = true; else if (hp > .75 || near > 11) a.flee = false;
    const lead = this.count.team === u.team, lose = this.count.team === 1 - u.team;

    const thr = this.threat[u.team];
    this.flood(u, thr, this.fear(u) * .45 * (1 + (this.safe ? 0 : u.tokens * .1)) * (a.flee ? 1.8 : 1));
    const D = this.dist;
    let best = null;
    const offer = (goal, s, i, x, y, foe) => { if (cue === 'push') s += this.ball ? { guard: -.6, ball: .5, support: .3 }[goal] || 0 : goal === 'hunt' ? .8 : 0; if (i >= 0 && D[i] < 1e8 && (!best || s > best.s)) best = { goal, s, i, x, y, foe }; };
    if (cue && !a.flee) this.follow(u, o, offer, foes, thr);

    if (this.ball) this.ballGoals(u, offer, foes, pals, power, thr);
    else if (this.spots) this.zoneGoals(u, offer, foes, pals, power, thr);
    else if (this.safe) this.soloGoals(u, offer, foes, pals, power, thr);
    else {
      // 撤退：血少，或身上帶著代幣又被逼近
      let need = a.flee ? 1.5 : 0;
      if (u.tokens >= 3 && near < 9) need = Math.max(need, .5 + u.tokens * .06 + (power < 0 ? .35 : 0));
      if (lead && u.tokens) need = Math.max(need, 1.3);
      if (need) { const i = this.safeTile(u, thr, foes); offer('safe', need, i, tx(i), ty(i)); }
      // 撿代幣：越近越多越想撿；隊友更近就讓給他
      for (const k of this.tokens) {
        if (k.air > .35) continue;
        const i = tileOf(k.x, k.y); let s = 1.2 - D[i] * .045;
        for (const q of this.tokens) if (q !== k && hyp(q.x - k.x, q.y - k.y) < 1.4) s += .07;
        for (const p of pals) if (hyp(p.x - k.x, p.y - k.y) + 1 < hyp(u.x - k.x, u.y - k.y)) s -= p.human ? .25 : .45;
        if (lose) s += .25;
        offer('token', s, i, k.x, k.y);
      }
      // 追人：殘血的、身上代幣多的優先
      for (const f of foes) {
        const i = tileOf(f.x, f.y); let s = .44 - D[i] * .03 + (1 - f.hp / f.max) * .45 + f.tokens * .07 + clamp(power, -1, 1) * .15;
        if (lose) s += .4 + f.tokens * .12;
        if (u.h.range < 3) s += .12;
        offer('hunt', s, i, f.x, f.y, f);
      }
      const m = this.midTile(u, thr, pals, lead); offer('mid', .52, m, tx(m), ty(m));
    }

    a.goal = best ? best.goal : 'mid';
    a.path = best ? this.pathTo(best.i) : []; a.spot = best ? best.i : -1; a.gx = best ? best.x : u.x; a.gy = best ? best.y : u.y;

    // 盯哪個敵人
    let foe = null, fs = -1e9;
    for (const f of foes) {
      const d = hyp(f.x - u.x, f.y - u.y);
      let s = -d * .16 + (1 - f.hp / f.max) * .9 + (this.safe ? 0 : f.tokens * .1) + (f === a.foe ? .25 : 0) + (this.clearShot(u.x, u.y, f.x, f.y) ? .5 : 0) + (best && best.foe === f ? .4 : 0) + (this.holds(f) ? 1.2 : 0);
      if (f.shield > 0) s -= 1.5;
      if (s > fs) { fs = s; foe = f; }
    }
    a.foe = foe;
  },

  // 搶地盤時膽子要大一點，不然脆皮角色都不敢進圈
  fear(u) { return u.h.ai.fear * (this.spots && !u.ai.flee ? .55 : 1) * (this.heed(u)?.kind === 'push' ? .5 : 1); },
  safeTile(u, thr, foes) {
    let bi = -1, bs = -1e9; const own = this.safe ? 0 : u.team ? -1 : 1;
    for (let i = 0; i < W * H; i++) {
      if (this.dist[i] > 14) continue;
      const x = tx(i), y = ty(i); let m = 9;
      for (const f of foes) m = Math.min(m, hyp(f.x - x, f.y - y));
      const s = -thr[i] * 1.5 - this.dist[i] * .05 + own * (y - H / 2) * .055 + m * .13 + (this.grid[i] === T.STEAM ? .3 : 0) + (i === u.ai.spot ? .2 : 0);
      if (s > bs) { bs = s; bi = i; }
    }
    return bi;
  },
  midTile(u, thr, pals, lead, spot, near) {
    // 領先時站在帶最多代幣的隊友前面，否則守在代幣機附近
    let ax = W / 2, ay = H / 2, keep = near ?? u.h.ai.mid; const own = this.safe ? 0 : u.team ? -1 : 1; if (spot) { ax = spot.x; ay = spot.y; }
    if (lead) { let c = null; for (const p of pals) if (p.tokens && (!c || p.tokens > c.tokens)) c = p; if (c) { ax = c.x; ay = c.y - own * 2.5; keep = 1; } }
    let bi = -1, bs = -1e9; const fear = this.fear(u);
    for (let i = 0; i < W * H; i++) {
      if (this.dist[i] > 60) continue;
      const x = tx(i), y = ty(i), d = hyp(x - ax, y - ay); if (d > keep + (near === undefined || this.safe ? 3 : .75)) continue;      // 占圈圈時不能站太外面
      let s = -Math.abs(d - keep) * .32 - thr[i] * .35 * fear - this.dist[i] * .03 + own * (y - ay) * .05;
      if (!lead && !this.clearShot(x, y, ax, ay + own * 1.2)) s -= .35;
      for (const p of pals) { const q = hyp(p.x - x, p.y - y); if (q < 2.6) s -= (2.6 - q) * .28; }
      s += ((i * 7919 + u.id * 104729 + (this.time / 4 | 0) * 31) % 97) / 97 * .22 + (i === u.ai.spot ? .15 : 0);      // 每四秒換一下位置，不要呆站
      if (s > bs) { bs = s; bi = i; }
    }
    return bi;
  },

  // 走位：評估 16 個方向，兼顧路線、距離、閃子彈、避臭氣
  steer(u) {
    const a = u.ai, lv = a.lv, sp = u.run, P = a.path;
    if (a.jig > 0) { a.jig -= .05; a.dx = Math.cos(a.ja); a.dy = Math.sin(a.ja); return; }
    while (P.length && hyp(tx(P[0]) - u.x, ty(P[0]) - u.y) < .4) P.shift();
    let gx = 0, gy = 0;
    if (P.length > 1) {
      for (let i = Math.min(P.length - 1, 7); i > 0; i--) if (this.clearWalk(u.x, u.y, tx(P[i]), ty(P[i]))) { P.splice(0, i); break; }
      gx = tx(P[0]) - u.x; gy = ty(P[0]) - u.y;
    } else { gx = a.gx - u.x; gy = a.gy - u.y; }
    let gl = hyp(gx, gy); if (gl < .18 || (!/token|ball|dribble|box/.test(a.goal) && P.length < 1 && gl < .5)) { gx = gy = 0; gl = 0; } else { gx /= gl; gy /= gl; }

    let wp = 1, wc = 0, ws = 0, cx = 0, cy = 0, sx = 0, sy = 0; a.kite = false;
    const f = a.foe;
    if (f && f.alive && this.sees(u.team, f)) {
      const dx = f.x - u.x, dy = f.y - u.y, d = hyp(dx, dy) || 1;
      if (d < u.h.range + 2) {
        let keep = u.h.ai.keep;
        if (this.heed(u)?.kind === 'push') keep *= .75; else if (u.h.range > 3) { if (u.ammo < 1) keep += 1.6; if (a.power < -.4) keep += 1; }
        const e = clamp((d - keep) / 1.2, -1, 1); cx = dx / d * e; cy = dy / d * e;
        if ((a.strafeT -= .05) <= 0) { a.strafeT = .4 + this.rnd() * .9; if (this.rnd() < .6) a.strafe *= -1; }
        sx = -dy / d * a.strafe; sy = dx / d * a.strafe;
        if (a.goal === 'safe' || a.goal === 'ring') { wp = 1.15; ws = .3; }
        else if (a.goal === 'token' || a.goal === 'ball') { ws = .3; wc = .1; }
        else if (a.goal === 'dribble') ws = .2; else if (a.goal === 'come') { wc = .2; ws = .25; }
        else if (a.goal === 'guard' || a.goal === 'support') { wp = .8; wc = .35; ws = .4; }
        else if (a.goal === 'spot') { const hug = u.h.range > 5 && d < (u.h.range > 8 ? 3 : 2.2); a.kite = hug; wp = hug ? .35 : 1; wc = hug ? 1 : .22; ws = gl ? .3 : .55; }
        else if (u.h.range < 3) { wp = .5; wc = 1.1; ws = .2; }
        else { wp = .3; wc = .9; ws = .55; }
      }
    }

    const thr = this.threat[u.team], r = BODY - .07;
    const free = (x, y) => canWalk(this.at(x - r, y - r)) && canWalk(this.at(x + r, y - r)) && canWalk(this.at(x - r, y + r)) && canWalk(this.at(x + r, y + r));
    const spot = a.goal === 'spot' && !a.kite ? this.spots.find(q => hyp(q.x - u.x, q.y - u.y) < q.r) : null;      // 站在圈裡就別閃出去
    const danger = lv.dodge ? this.shots.filter(s => s.team !== u.team && s.age > lv.react * .4 && hyp(s.x - u.x, s.y - u.y) < 5) : [];
    const road = this.roadFear(u), ky = road && this.truck.y, fear = this.fear(u);
    let bs = -1e9, bx = 0, by = 0;
    for (let i = 0; i < 18; i++) {
      let vx = 0, vy = 0;
      if (i < 16) { vx = Math.cos(i * TAU / 16); vy = Math.sin(i * TAU / 16); } else if (i === 16) { if (!gl) continue; vx = gx; vy = gy; }
      let s = (vx * gx + vy * gy) * wp + (vx * cx + vy * cy) * wc + (vx * sx + vy * sy) * ws + (vx * a.dx + vy * a.dy) * .12;
      if (i === 17) s += gl || wc ? .03 : .4;           // 到定點就站好回血
      else { if (!free(u.x + vx * .4, u.y + vy * .4)) s -= 1.1; else if (!free(u.x + vx * .85, u.y + vy * .85)) s -= .3; }
      for (const q of danger) for (const t of [.1, .22, .36]) if (hyp(u.x + vx * sp * t - q.x - q.vx * t, u.y + vy * sp * t - q.y - q.vy * t) < q.r + this.box + .12) { s -= lv.dodge * 1.1; break; }
      for (const l of this.lobs) if (l.team !== u.team && l.k.dmg && lv.dodge) { const t = l.dur - l.t; if (t < .8) { const d = hyp(u.x + vx * sp * t - l.x1, u.y + vy * sp * t - l.y1); if (d < l.k.r + .3) s -= lv.dodge * 1.3 * (1.2 - d / (l.k.r + .3)); } }
      for (const z of this.zones) if (z.team !== u.team && z.dmg) { const d = hyp(u.x + vx * .8 - z.x, u.y + vy * .8 - z.y); if (d < z.r + .2) s -= 1.2 * (1.25 - d / (z.r + .2)); }
      if (spot && hyp(u.x + vx * .7 - spot.x, u.y + vy * .7 - spot.y) > spot.r) s -= .9;
      if (this.safe && !this.inSafe(u.x + vx, u.y + vy)) s -= 1.2;
      if (road) { const q = Math.abs(u.y + vy * sp * .45 - ky); if (q < 1.75) s -= road * 2.4 * (1.25 - q / 1.75); }
      if (a.goal === 'dribble') for (const q of this.units) if (q.team !== u.team && q.alive && this.sees(u.team, q)) { const d = hyp(u.x + vx * .9 - q.x, u.y + vy * .9 - q.y); if (d < 2) s -= (2 - d) * .4; }      // 帶球繞開對手
      const ix = u.x + vx * 1.2, iy = u.y + vy * 1.2; if (ix > 0 && iy > 0 && ix < W && iy < H) s -= thr[tileOf(ix, iy)] * fear * .1 * (a.goal === 'safe' ? 2 : 1);
      if (s > bs) { bs = s; bx = vx; by = vy; }
    }
    a.dx = bx; a.dy = by;
  },

  // 出手：看到敵人超過反應時間才開火，會抓提前量，也會失準
  aiShoot(u, dt) {
    const a = u.ai, lv = a.lv, h = u.h, lob = h.atk.kind === 'tofu';
    a.fire -= dt;
    if (this.holds(u)) { a.sup = u.super >= 1 ? a.sup + dt : 0; return this.aiKick(u, dt); }
    if (u.super >= 1) { if ((a.sup += dt) > lv.hold && this.aiSuper(u)) { a.sup = 0; a.fire = Math.max(a.fire, .3); return; } } else a.sup = 0;
    if (a.fire > 0 || u.ammo < 1 || u.cool > .02) return;
    let best = null, bs = -1e9, bd = 0;
    for (const f of this.units) {
      if (f.team === u.team || !f.alive || f.leap || (a.seen[f.id] || 0) < lv.react || !this.canTarget(u, f)) continue;
      const d = hyp(f.x - u.x, f.y - u.y); if (d > h.range + (h.range < 3 ? .1 : -.2)) continue;
      if (this.safe && this.time < 24 && d > 5 && f.hp > f.max * .6) continue;      // 開場先各自找食材箱，不要遠遠亂打
      if (!lob && !this.clearShot(u.x, u.y, f.x, f.y)) continue;
      let s = -d * .12 + (1 - f.hp / f.max) * 1.2 + (this.safe ? 0 : f.tokens * .12) + (f === a.foe ? .2 : 0) + (this.holds(f) ? 1.1 : 0); if (f.shield > 0) s -= 2;
      if (s > bs) { bs = s; best = f; bd = d; }
    }
    if (!best && this.safe && a.goal === 'box') { const b = this.nearBox(u, h.range < 3 ? 1.5 : Math.min(5, h.range - .4), lob); if (b) { this.attack(u, Math.atan2(b.y - u.y, b.x - u.x), b.d); a.fire = lv.gap * .7; } return; }
    // 搶地盤：看不到人也往對方占的圈圈裡丟臭豆腐，讓裡面待不住
    if (!best && lob && this.spots && u.ammo > 1.9) { const s = this.spots.find(q => q.own === 1 - u.team && hyp(q.x - u.x, q.y - u.y) < h.range + .6); if (s) { const x = s.x + (this.rnd() - .5) * s.r * 1.3 - u.x, y = s.y + (this.rnd() - .5) * s.r * 1.3 - u.y; this.attack(u, Math.atan2(y, x), hyp(x, y)); a.fire = lv.gap * 2; } return; }
    if (!best || bs < -2.5) return;
    // 剩一發、又遠、又打不死，就先留著
    if (u.ammo < 2 && h.range > 3 && bd > h.range * .72 && best.hp > h.atk.dmg * 1.5 && this.rnd() < .7 && this.heed(u)?.kind !== 'push') { a.fire = .25; return; }
    // 霰彈太遠打不痛，靠近一點再開火
    if (u.hero === 'boba' && bd > 4.6 && best.hp > 700 && u.ammo < 2.9) { a.fire = .15; return; }
    const [ang, dist] = this.aimAt(u, best, h.atk, lob);
    this.attack(u, ang, dist);
    a.fire = lv.gap * (.7 + this.rnd() * .6) * (bd < 2.6 ? .55 : 1);
  },
  // 玩家在畫面外就不打他，免得被看不見的人打死
  canTarget(u, f) {
    if (!this.sees(u.team, f)) return false;
    const v = this.view; return !(f.human && v) || (u.x > v.l && u.x < v.r && u.y > v.t && u.y < v.b);
  },
  aimAt(u, f, k, lob) {
    const lv = u.ai.lv, d = hyp(f.x - u.x, f.y - u.y), t = lob ? .55 + d * .05 : d / (k.spd || 12);
    const lead = lv.lead * (.75 + this.rnd() * .5), x = f.x + f.vx * t * lead - u.x, y = f.y + f.vy * t * lead - u.y;
    const g = (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.3;
    return [Math.atan2(y, x) + g * lv.err, hyp(x, y) + (lob ? (this.rnd() - .5) * lv.err * 8 : 0)];
  },
  aiSuper(u) {
    const a = u.ai, k = u.h.sup, foes = [];
    if (k.kind === 'heal') {
      let hurt = null, low = this.spots ? .75 : .55;
      for (const p of this.units) if (p.team === u.team && p.alive && hyp(p.x - u.x, p.y - u.y) < k.range) { const r = p.hp / p.max; if (r < low && p.calm < 3) { low = r; hurt = p; } }
      if (!hurt) return false;
      return this.useSuper(u, Math.atan2(hurt.y - u.y, hurt.x - u.x), hyp(hurt.x - u.x, hurt.y - u.y));
    }
    const close = r => this.units.filter(f => f.team !== u.team && f.alive && this.sees(u.team, f) && hyp(f.x - u.x, f.y - u.y) < r);
    if (k.kind === 'armor') {          // 自己或隊友正在挨打才套護盾
      const hurt = this.units.some(p => p.team === u.team && p.alive && p.calm < 1.2 && p.hp < p.max * .8 && !p.armor && hyp(p.x - u.x, p.y - u.y) < k.r);
      return hurt && close(8).length > 0 && this.useSuper(u, u.face, 0);
    }
    if (k.kind === 'leap' && a.flee) {  // 快倒了就往遠離敵人的方向跳
      const c = close(4.5); if (!c.length) return false; let bx = 0, by = 0; for (const f of c) { bx += u.x - f.x; by += u.y - f.y; } return this.useSuper(u, Math.atan2(by, bx), k.range);
    }
    for (const f of this.units) if (f.team !== u.team && f.alive && !f.leap && f.shield <= 0 && (a.seen[f.id] || 0) > a.lv.react && this.canTarget(u, f)) foes.push(f);
    let best = null, bs = .2;
    for (const f of foes) {
      const d = hyp(f.x - u.x, f.y - u.y); if (d > k.range * .88) continue;
      const lob = k.kind === 'pot' || k.kind === 'leap'; if (!lob && !this.clearShot(u.x, u.y, f.x, f.y)) continue;
      if ((k.kind === 'dash' || k.kind === 'leap') && (d < 1.6 || (a.power < -.7 && f.hp > 1500))) continue;
      let s = .3 + (this.safe ? 0 : f.tokens * .1) + f.hp / 6000 + (this.holds(f) ? .6 : 0);
      if (f.hp < k.dmg * .4) s -= .5;                      // 快死的不值得用大招
      for (const g of foes) if (g !== f && hyp(g.x - f.x, g.y - f.y) < 2.4) s += .5;
      if (k.kind === 'lance' && d > 6.4) s -= .4;
      if (s > bs) { bs = s; best = f; }
    }
    if (!best) return false;
    const [ang, dist] = this.aimAt(u, best, k, k.kind === 'pot' || k.kind === 'leap');
    return this.useSuper(u, ang, k.kind === 'dash' ? Math.min(k.range, dist + 1.2) : dist);
  }
});
