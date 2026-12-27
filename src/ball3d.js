
// ============================================================
// 12. 貢丸足球的湯鍋和貢丸
// ============================================================
// 湯鍋：場內是半鍋湯，場外是鍋身。far 是上方敵隊那一鍋
function potKit(far) {
  const k = new Kit(), col = TEAM_COLOR[far ? 1 : 0], s = far ? -1 : 1, a0 = far ? Math.PI / 2 : -Math.PI / 2, half = (r, h) => new THREE.CylinderGeometry(r, r, h, 26, 1, false, a0, Math.PI);
  k.add(B.tube(1, 1, .05, 44), '#8a4f1e', { y: .02, sx: POT.rx, sz: POT.ry, flat: true }).add(B.tube(1, 1, .02, 44), '#e0a03a', { y: .05, sx: POT.rx * .95, sz: POT.ry * .93, flat: true }).add(B.tube(1, 1, .01, 40), '#edb95a', { y: .062, sx: POT.rx * .72, sz: POT.ry * .68, flat: true });
  k.add(half(1, .56), '#c3d0d4', { y: .28, sx: POT.rx, sz: POT.ry }).add(half(1.02, .17), col, { y: .3, sx: POT.rx, sz: POT.ry, flat: true }).add(new THREE.BoxGeometry(POT.rx * 2, .56, .08), far ? '#8fa2a8' : '#aebec3', { y: .28 }).add(half(.93, .02), '#e0a03a', { y: .565, sx: POT.rx, sz: POT.ry, flat: true });
  k.add(B.ring(1, .05, TAU, 52, 7), '#eef5f6', { y: .1, rx: Math.PI / 2, sx: POT.rx, sy: POT.ry }).add(B.ring(1.06, .035, TAU, 52, 6), col, { y: .05, rx: Math.PI / 2, sx: POT.rx, sy: POT.ry, flat: true });
  const R = makeRandom(far ? 4 : 6); for (let i = 0; i < 15; i++) { const a = R() * TAU, r = Math.sqrt(R()) * .84, x = Math.sin(a) * r * POT.rx, z = -s * Math.abs(Math.cos(a) * r * POT.ry); if (i < 10) k.add(B.ring(.07, .022, TAU, 9, 4), i % 2 ? '#5fae4a' : '#8fd06a', { x, z, y: .08, rx: Math.PI / 2, flat: true }); else k.add(B.ball(.13, 9, 6), '#fff4e2', { x, z, y: .07, sy: .6, flat: true }); }
  return k;
}
// 布簾：貢丸湯
function noren(color) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, 768, 256); [...'貢丸湯'].forEach((w, i) => { g.fillStyle = '#1c2230'; g.fillRect(i * 256 + 5, 0, 246, 256); g.fillStyle = color; g.fillRect(i * 256 + 13, 0, 230, 246); g.fillStyle = '#fff6e0'; g.font = `176px ${FONT_SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, i * 256 + 128, 136); }); t.needsUpdate = true; };
  t.paint(); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide })); m.tex = t; return m;
}
function meatballKit() {
  const k = new Kit(), R = makeRandom(12); k.add(B.ball(BALL.r, 20, 14), '#d2a78d');
  for (let i = 0; i < 26; i++) { const a = R() * TAU, h = R() * 2 - 1, r = Math.sqrt(1 - h * h), q = BALL.r * .985; k.add(B.ball(.03 + R() * .03, 7, 5), ['#a87a5f', '#efd6c2', '#b98a6e', '#7fae58'][i % 9 === 0 ? 3 : R() * 3 | 0], { x: Math.sin(a) * r * q, y: h * q, z: Math.cos(a) * r * q, flat: true }); }
  return k;
}

class BallView {
  constructor(st) {
    this.st = st; const s = st.scene; this.root = new THREE.Group(); this.mesh = meatballKit().mesh(toonMat()); this.root.add(this.mesh); this.root.visible = false; s.add(this.root);
    const mk = (g, c, o) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 1; m.visible = false; s.add(m); return m; };
    this.ring = mk(new THREE.RingGeometry(.5, .62, 32).rotateX(-Math.PI / 2), '#ffffff', .95); this.squash = 0; this.sink = 0; this.q = new THREE.Quaternion(); this.ax = new THREE.Vector3();
  }
  hide() { this.root.visible = this.ring.visible = false; }
  update(dt, k, sim) {
    const b = sim.ball, x = wx(b.px + (b.x - b.px) * k), z = wz(b.py + (b.y - b.py) * k), sp = hyp(b.vx, b.vy), own = b.by >= 0 ? sim.units[b.by] : null, fx = this.st.fx;
    this.root.visible = true; this.sink = b.sunk ? Math.min(1, this.sink + dt * 2.6) : 0; this.squash *= Math.exp(-10 * dt);
    const hop = own ? Math.abs(Math.cos(this.st.views[own.id].m.walk)) * .16 * Math.min(1, sp / 2) : b.sunk ? Math.sin(this.sink * Math.PI) * .9 - this.sink * .34 : Math.min(.22, sp * .012) * Math.abs(Math.sin(fx.t * 11));
    this.root.position.set(x, BALL.r + .02 + hop, z); this.root.scale.set(1 + this.squash * .5, 1 - this.squash, 1 + this.squash * .5);
    if (sp > .1) { this.ax.set(b.vy, 0, -b.vx).normalize(); this.q.setFromAxisAngle(this.ax, sp * dt / BALL.r); this.mesh.quaternion.premultiply(this.q); }
    this.ring.visible = !b.sunk; this.ring.position.set(x, .031, z); this.ring.material.color.set(own ? TEAM_COLOR[own.team] : '#ffffff'); const p = own ? 1 : 1 + Math.sin(fx.t * 5) * .09; this.ring.scale.set(p, 1, p);
    if (!own && !b.sunk && sp > 4) { const c = b.power ? '#ffd23f' : TEAM_COLOR[sim.units[b.last]?.team ?? 0]; fx.tail.put(x, .3, z, b.power ? 1.05 : .62, 1, Math.min(b.power ? 3 : 1.6, sp * .16), 0, Math.atan2(b.vx, b.vy), 0, c); if (b.power && Math.random() < dt * 45) fx.burst(x, z, ['#ffd23f', '#ff8a3c', '#fff3b8'], 1, { y: .4, v: 1.3, up: 2, s: .8, life: .4 }); }
  }
}
