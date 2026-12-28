// ============================================================
// 7. 垃圾車與喊話：垃圾車怎麼開、撞到會怎樣；玩家喊話時隊友怎麼配合
// ============================================================
// 有垃圾車的地圖會寫 road：下半場那條馬路的中線在第幾格（上半場自動對稱）。馬路寬兩格，上面不放障礙物
const TRUCK = { len: 1.75, half: .92, speed: 7.4, out: 3.4, first: 16, every: 27, warn: 2.8, dmg: .34 };      // 半長、半寬、車速、從場外多遠開進來、第一班幾秒、隔幾秒一班、提前幾秒預告、撞掉幾成血

Object.assign(Sim.prototype, {
  setupTruck() { this.truck = { wait: TRUCK.first + this.rnd() * 5, n: this.rnd() < .5 ? 0 : 1, on: false, soon: false, x: 0, px: 0, y: 0, dir: 1, hit: new Set() }; this.nextRoad(); },
  // 兩條馬路輪流開、方向相反，兩隊才公平
  nextRoad() { const k = this.truck, up = k.n % 2; k.dir = up ? -1 : 1; k.y = up ? H - this.map.road : this.map.road; k.x = k.px = up ? W + TRUCK.out : -TRUCK.out; },
  tickTruck(dt) {
    const k = this.truck; k.px = k.x;
    if (!k.on) {
      k.wait -= dt; if (!k.soon && k.wait <= TRUCK.warn) { k.soon = true; this.threatAt = -1; this.events.push({ t: 'truckSoon', y: k.y, dir: k.dir, n: k.trips = (k.trips || 0) + 1 }); }
      if (k.wait > 0) return; k.on = true; k.hit.clear(); this.events.push({ t: 'truck', y: k.y, dir: k.dir });
    }
    k.x += k.dir * TRUCK.speed * dt;
    for (const u of this.units) {
      if (!u.alive || u.leap || Math.abs(u.x - k.x) > TRUCK.len + BODY || Math.abs(u.y - k.y) > TRUCK.half + BODY) continue;
      const side = u.y >= k.y ? 1 : -1; if (k.hit.has(u.id)) { this.settle(u, u.x + k.dir * 3 * dt, u.y + side * 5 * dt); continue; }
      k.hit.add(u.id); this.events.push({ t: 'crash', u: u.id, x: u.x, y: u.y }); if (u.shield <= 0) { u.stun = .5; u.dash = u.burst = null; }
      this.shove(u, Math.atan2(side, k.dir * .8), 11); this.hurt(u, u.max * TRUCK.dmg / this.rule.dmg, null, 'truck');
    }
    const b = this.ball; if (b && b.by < 0 && !b.sunk && Math.abs(b.x - k.x) < TRUCK.len + BALL.r && Math.abs(b.y - k.y) < TRUCK.half + BALL.r) {
      const side = b.y >= k.y ? 1 : -1, y = k.y + side * (TRUCK.half + BALL.r + .02); if (this.ballHits(b.x, y) === -1) b.y = y; Object.assign(b, { vx: k.dir * 7.5, vy: side * 5.5, power: false }); this.events.push({ t: 'bump', x: b.x, y: b.y, v: 9 });
    }
    if (k.dir > 0 ? k.x > W + TRUCK.out : k.x < -TRUCK.out) { k.on = k.soon = false; k.n++; k.wait = TRUCK.every; this.threatAt = -1; this.nextRoad(); this.events.push({ t: 'truckGone' }); }
  },
  onTruck(x, y) { const k = this.truck; return !!k && k.on && Math.abs(x - k.x) < TRUCK.len && Math.abs(y - k.y) < TRUCK.half; },
  // 電腦多怕馬路：0 是不用管。輕鬆難度的電腦比較迷糊；不管哪種難度，忙著打架的時候都比較不會注意到車
  roadFear(u) {
    const k = this.truck; if (!k || !(k.on || k.soon && k.wait < .5 + u.ai.lv.dodge) || Math.abs(u.y - k.y) > 3 || (u.x - k.x) * k.dir < -2.4) return 0;
    const d = u.ai.lv.dodge, busy = u.ai.foe && u.reveal > 0; return (.3 + .7 * d) * (busy ? .2 + .5 * d : 1);
  },

  // ---------- 喊話 ----------
  // kind：come 跟我來（足球是傳給我）、push 進攻、back 撤退（足球是回防）、hi 打招呼。隊友會配合七秒
  call(u, kind) {
    if (this.phase !== 'play' || this.restart > 0 || this.mode === 'solo' || !u.alive) return false;
    if (kind !== 'hi') { this.order = { by: u.id, team: u.team, kind, until: this.time + 7 }; for (const p of this.units) if (p.team === u.team && p.ai) p.ai.think = Math.min(p.ai.think, .12); }
    this.events.push({ t: 'call', u: u.id, kind }); return true;
  },
  heed(u) { const o = this.order; return o && o.team === u.team && o.by !== u.id && this.time < o.until ? o : null; },
  follow(u, o, offer, foes, thr) {
    const own = u.team ? -1 : 1, boss = this.units[o.by], side = u.id % 2 ? 1 : -1, b = this.ball, go = (goal, s, x, y) => { const i = this.nearFloor(x, y); offer(goal, s, i, tx(i), ty(i)); }; if (b && b.by === u.id) return;
    if (o.kind === 'back') {
      if (b) { const my = u.team ? .8 : H - .8, dx = b.x - POT.x, dy = b.y - my, l = hyp(dx, dy) || 1, k = clamp(l * .35, 1.4, 4.5) / l; go('guard', 1.65, POT.x + dx * k + side * .9, my + dy * k); }      // 兩個人擋在湯鍋前面
      else { const i = this.safeTile(u, thr, foes); offer('safe', 1.9, i, tx(i), ty(i)); }
    } else if (o.kind === 'come') { if (!b && boss.alive && hyp(boss.x - u.x, boss.y - u.y) > 2.2) go('come', 1.9, boss.x + side * 1.3, boss.y + own * .4); }
    else if (!foes.length && !b) go('push', 1.15, W / 2 + side * 2.6, H / 2 - own * H * .2);
  }
});
