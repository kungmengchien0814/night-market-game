
// ============================================================
// 18. 操作：手機雙搖桿、電腦鍵盤滑鼠，都轉成同一組指令
// ============================================================
class Input {
  constructor(layer) {
    this.layer = layer; this.keys = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.mouse = null; this.on = false; this.used = {};
    this.reset();
    const o = { passive: false };
    layer.addEventListener('pointerdown', e => this.down(e), o); addEventListener('pointermove', e => this.move(e), o);
    addEventListener('pointerup', e => this.up(e), o); addEventListener('pointercancel', e => this.up(e, true), o);
    layer.addEventListener('contextmenu', e => e.preventDefault()); layer.addEventListener('touchstart', e => e.preventDefault(), o);
    addEventListener('keydown', e => { if (!this.on || e.repeat) return; this.keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'Space') this.quickSuper(); this.setTouch(false); });
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; });
  }
  reset() { this.mx = this.my = 0; this.fire = this.super = this.aim = null; this.sticks = {}; this.held = false; this.keys = {}; for (const k of ['L', 'R', 'S']) this.draw(k, null); }
  setTouch(t) { if (this.touch !== t) { this.touch = t; document.body.classList.toggle('touch', t); } }
  draw(k, s) {
    const el = $('stick' + k); if (!el) return; el.classList.toggle('on', !!s); el.style.transform = s && s.ox !== undefined ? `translate(${s.ox}px,${s.oy}px)` : ''; el.querySelector('i').style.transform = s ? `translate(${s.dx}px,${s.dy}px)` : '';
  }
  center(k) { const r = $('stick' + k).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; }

  down(e) {
    if (!this.on) return; e.preventDefault();
    if (e.pointerType === 'mouse') { this.setTouch(false); this.mouse = [e.clientX, e.clientY]; if (e.button === 0) this.held = true; if (e.button === 2) this.superHold = true; return; }
    this.setTouch(true);
    const x = e.clientX, y = e.clientY, [sx, sy, sr] = this.center('S'); let k = x < innerWidth * .46 ? 'L' : 'R';
    if (hyp(x - sx, y - sy) < sr + 12) k = 'S'; if (this.sticks[k]) return;
    // 搖桿跟著手指落點走，不用低頭找
    const [cx, cy, r] = this.center(k), float = k !== 'S' && hyp(x - cx, y - cy) > r * .55;
    const bx = float ? clamp(x, r + 4, innerWidth - r - 4) : cx, by = float ? clamp(y, r + 4, innerHeight - r - 4) : cy;
    this.sticks[k] = { id: e.pointerId, bx, by, ox: bx - cx, oy: by - cy, dx: 0, dy: 0, r: r > 70 ? 66 : Math.min(56, r), t: performance.now(), moved: false }; this.move(e);
  }
  move(e) {
    if (e.pointerType === 'mouse') { this.mouse = [e.clientX, e.clientY]; if (hyp(e.movementX || 0, e.movementY || 0) > 2) this.setTouch(false); return; }
    for (const k in this.sticks) {
      const s = this.sticks[k]; if (s.id !== e.pointerId) continue;
      const dx = e.clientX - s.bx, dy = e.clientY - s.by, d = hyp(dx, dy), q = d > s.r ? s.r / d : 1; s.dx = dx * q; s.dy = dy * q; if (d > 14) s.moved = true; this.draw(k, s);
    }
  }
  up(e, cancel) {
    if (e.pointerType === 'mouse') { if (e.button === 0) this.held = false; if (e.button === 2 && this.superHold) { this.superHold = false; if (this.on && !cancel) this.quickSuper(); } return; }
    for (const k in this.sticks) {
      const s = this.sticks[k]; if (s.id !== e.pointerId) continue; delete this.sticks[k]; this.draw(k, null);
      if (k === 'L' || cancel || !this.on) continue;
      const a = this.vec(s, k === 'S'), out = a || (s.moved ? null : { auto: true });       // 沒拖就放開＝自動瞄準；拖回中心＝取消
      if (out) { if (k === 'S') this.super = out; else { this.fire = out; this.fire.age = 0; } this.used[k] = true; if (a) this.used.aim = true; }
    }
  }
  vec(s, isSuper) { const m = hyp(s.dx, s.dy) / s.r; return m < .28 ? null : { ang: Math.atan2(s.dy, s.dx), k: Math.min(1, (m - .2) / .8), isSuper }; }
  quickSuper() { this.super = this.mouseAim(true) || { auto: true }; }
  mouseAim(isSuper) { if (!this.mouse || !this.stage || !this.me) return null; const p = this.stage.pointAt(...this.mouse), dx = p.x - this.me.x, dy = p.y - this.me.y; return { ang: Math.atan2(dy, dx), dist: hyp(dx, dy), isSuper }; }

  // 每一格畫面更新一次
  poll(stage, me) {
    this.stage = stage; this.me = me; const K = this.keys, L = this.sticks.L; let mx = 0, my = 0;
    if (L) { const m = hyp(L.dx, L.dy) / L.r; if (m > .16) { mx = L.dx / L.r / m * Math.min(1, m * 1.25); my = L.dy / L.r / m * Math.min(1, m * 1.25); this.used.L = true; } }
    const kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), ky = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); if (kx || ky) { const l = hyp(kx, ky); mx = kx / l; my = ky / l; this.used.L = true; }
    this.mx = mx; this.my = my; if (!me.alive) this.fire = this.super = null;
    const ball = stage.sim.holds(me), reach = s => (ball ? BALL.reach : s ? me.h.sup.range : me.h.range), full = a => { if (a && a.k !== undefined && a.dist === undefined) a.dist = a.k * reach(a.isSuper); return a; };
    full(this.fire); full(this.super);
    // 正在瞄準的方向，拿來畫提示
    const S = this.sticks.S && me.super >= 1 && this.vec(this.sticks.S, true), R = this.sticks.R && this.vec(this.sticks.R, false); this.aim = full(S || R || null);
    if (!this.touch && this.mouse) {
      if (this.held && !this.fire && (me.ammo >= 1 || ball) && me.cool <= .02) { this.fire = { ...this.mouseAim(false), age: 0 }; this.used.R = true; }
      this.aim = this.mouseAim(!!this.superHold && me.super >= 1); if (this.aim) { this.aim.soft = !this.held && !this.superHold; this.aim.dist = Math.min(this.aim.dist, reach(this.aim.isSuper)); }
    }
  }
}
