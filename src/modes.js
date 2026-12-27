
// ============================================================
// 6. 搶地盤與最後一攤：占圈圈、食材箱、油煙
// ============================================================
Object.assign(Sim.prototype, {
  setupZone() { this.hold = [0, 0]; this.spots = this.map.spots.map(([x, y, r]) => ({ x, y, r, own: -1, busy: false })); },
  tickZone(dt) {
    const gain = [0, 0], rate = 100 / (RULES.claim * (this.spots.length > 1 ? 1.55 : 1));
    for (const s of this.spots) {
      const n = [0, 0]; for (const u of this.units) if (u.alive && !u.leap && hyp(u.x - s.x, u.y - s.y) < s.r + .1) { n[u.team]++; u.stats.spot += dt; }
      const own = n[0] > n[1] ? 0 : n[1] > n[0] ? 1 : -1; s.busy = n[0] > 0 && n[0] === n[1];
      if (own !== s.own) { s.own = own; if (own >= 0) this.events.push({ t: 'own', team: own, x: s.x, y: s.y }); }
      if (own >= 0) gain[own] += rate * dt;
    }
    for (const t of [0, 1]) { const was = this.hold[t]; this.hold[t] = Math.min(100, was + gain[t]); for (const m of [50, 85]) if (was < m && this.hold[t] >= m) this.events.push({ t: 'claim', team: t, n: m }); }
    const [a, b] = this.hold; if (a >= 100 || b >= 100) return this.finish(a > b ? 0 : b > a ? 1 : -1, 'claim');
    if (this.time < this.rule.time) return;
    if (Math.abs(a - b) > .5) return this.finish(a > b ? 0 : 1, 'time');
    if (!this.overtime) { this.overtime = true; this.events.push({ t: 'overtime' }); }
    if (this.time > this.rule.time + 45) this.finish(-1, 'draw');
  },
  // 電腦：搶圈圈、守圈圈、把站在圈裡的人打出去
  zoneGoals(u, offer, foes, pals, power, thr) {
    const D = this.dist; if (u.ai.flee) { const i = this.safeTile(u, thr, foes); offer('safe', 1.3, i, tx(i), ty(i)); }
    this.spots.forEach((s, k) => {
      let mine = 0, foe = 0; for (const p of pals) if (hyp(p.x - s.x, p.y - s.y) < s.r + .8) mine += p.human ? 1.2 : 1; for (const f of foes) if (hyp(f.x - s.x, f.y - s.y) < s.r + .5) foe++;
      const i = this.midTile(u, thr, pals, false, s, Math.min(s.r - .5, u.h.ai.keep * .35)); let v = .95 - D[i] * .012 + (s.own === u.team ? 0 : .16) + (foe ? .12 : 0) - mine * (this.spots.length > 1 ? .3 : .1) + (u.id + k) % 2 * .04;
      offer('spot', v, i, tx(i), ty(i));
    });
    for (const f of foes) { const i = tileOf(f.x, f.y), inside = this.spots.some(s => hyp(f.x - s.x, f.y - s.y) < s.r + .6); offer('hunt', .42 - D[i] * .03 + (1 - f.hp / f.max) * .45 + clamp(power, -1, 1) * .15 + (inside ? .3 : 0) + (u.h.range < 3 ? .1 : 0), i, f.x, f.y, f); }
  },

  // ============================================================
  // 最後一攤：食材箱、辣椒、往中間逼近的油煙
  // ============================================================
  setupSolo() { this.safe = { l: 0, t: 0, r: W, b: H }; this.smokeT = 1; this.boxes = new Map(); this.grid.forEach((t, i) => { if (t === T.BOX) this.boxes.set(i, RULES.box); }); },
  // t 秒時安全範圍有多大
  safeAt(t) { const q = clamp((t - 18) / 72, 0, 1), z = clamp((t - 97) / 26, 0, 1), hw = (W / 2 + (3.2 - W / 2) * q) * (1 - z * .9), hh = (H / 2 + (3.6 - H / 2) * q) * (1 - z * .9); return { l: W / 2 - hw, r: W / 2 + hw, t: H / 2 - hh, b: H / 2 + hh, q: q + z }; },
  inSafe(x, y, s = this.safe, m = 0) { return x > s.l + m && x < s.r - m && y > s.t + m && y < s.b - m; },
  tickSolo(dt) {
    this.safe = this.safeAt(this.time); if (this.time > 18 && !this.smoking) { this.smoking = true; this.events.push({ t: 'smoke' }); }
    if ((this.smokeT -= dt) <= 0) { this.smokeT = .5; for (const u of this.units) if (u.alive && !u.leap && !this.inSafe(u.x, u.y)) this.hurt(u, u.max * (.03 + this.safe.q * .045), null, 'smoke'); }
    const left = this.units.filter(u => u.alive), me = this.units.find(u => u.human);
    if (me && !me.alive) { this.place = me.place; return this.finish(-1, 'place'); }
    if (left.length <= 1) { if (left[0]) left[0].place = 1; this.place = me ? 1 : 0; this.finish(left[0] ? left[0].team : -1, 'place'); }
  },
  hitBox(i, dmg, by) {
    if (!this.boxes || !this.boxes.has(i)) return; const hp = this.boxes.get(i) - dmg, x = i % W + .5, y = (i / W | 0) + .5;
    if (by) { this.charge(by, Math.min(dmg, RULES.box) / by.h.need * .3); by.calm = Math.min(by.calm, 1.5); }
    if (hp > 0) { this.boxes.set(i, hp); this.events.push({ t: 'box', i, x, y, q: hp / RULES.box }); return; }
    this.boxes.delete(i); this.grid[i] = T.FLOOR; this.threatAt = -1; this.events.push({ t: 'boxBreak', i, x, y }); this.dropToken(x, y, .1, .5, false);
  },
  // 打得到的最近一個食材箱
  nearBox(u, range, lob) { let best = null, bd = range; for (const i of this.boxes.keys()) { const x = i % W + .5, y = (i / W | 0) + .5, d = hyp(x - u.x, y - u.y); if (d < bd && (lob || this.boxLine(u, x, y, d))) { bd = d; best = { x, y, i, d }; } } return best; },
  boxLine(u, x, y, d) { return d < 1.1 || this.clearShot(u.x, u.y, x - (x - u.x) / d * .78, y - (y - u.y) / d * .78); },
  // 電腦：躲油煙、撿辣椒、打箱子、挑軟的打、打不過就躲
  soloGoals(u, offer, foes, pals, power, thr) {
    const a = u.ai, D = this.dist, soon = this.safeAt(this.time + 5), me = u.hp / u.max * this.power(u) * (u.max / 4500); let near = 99, big = 0; for (const f of foes) { const d = hyp(f.x - u.x, f.y - u.y); near = Math.min(near, d); if (d < 7) big += f.hp / f.max * this.power(f) * (f.max / 4500); }
    if (!this.inSafe(u.x, u.y, soon, .8)) { let bi = -1, bs = 1e9; for (let i = 0; i < W * H; i++) if (D[i] < bs && this.inSafe(tx(i), ty(i), soon, 1.2)) { bs = D[i]; bi = i; } if (bi < 0) bi = this.nearFloor(W / 2, H / 2); offer('ring', 2.6, bi, tx(bi), ty(bi)); }
    if (a.flee || (near < 6.5 && big > me * 1.35)) { const i = this.safeTile(u, thr, foes); offer('safe', a.flee ? 1.45 : 1, i, tx(i), ty(i)); }
    for (const k of this.tokens) if (k.air < .35 && this.inSafe(k.x, k.y, soon)) { const i = tileOf(k.x, k.y); offer('token', 1.35 - D[i] * .045, i, k.x, k.y); }
    if (near > 4.5) for (const i of this.boxes.keys()) { const x = i % W + .5, y = (i / W | 0) + .5; if (!this.inSafe(x, y, soon)) continue; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx > W || ny > H) continue; const j = tileOf(nx, ny); offer('box', .98 - D[j] * .036, j, nx, ny); } }
    for (const f of foes) { const i = tileOf(f.x, f.y), edge = me - f.hp / f.max * this.power(f) * (f.max / 4500); offer('hunt', (this.time < 22 ? -.2 : .2) - D[i] * .03 + (1 - f.hp / f.max) * .5 + clamp(edge, -1, 1.2) * .3 + Math.min(.3, this.time / 300), i, f.x, f.y, f); }
    const m = this.midTile(u, thr, pals, false, { x: W / 2, y: H / 2 }, clamp(11 - this.time / 10, 2, 9) + u.id % 3); offer('mid', .4, m, tx(m), ty(m));
  }
});
