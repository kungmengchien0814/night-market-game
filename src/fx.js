
// ============================================================
// 12. 子彈、碎片、臭霧、光圈等特效（大量相同的東西一次畫完）
// ============================================================
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
class Swarm {
  constructor(scene, geo, mat, max, { ink = null, tint = false, order = 0, shadow = false } = {}) {
    const make = mt => { const m = new THREE.InstancedMesh(geo, mt, max); m.frustumCulled = false; m.count = 0; m.renderOrder = order; scene.add(m); return m; };
    this.m = make(mat); this.m.castShadow = shadow; this.max = max; this.n = 0; this.tint = tint;
    if (tint) this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    if (ink) { this.o = make(ink); this.o.instanceMatrix = this.m.instanceMatrix; }
  }
  put(x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, color = null) {
    if (this.n >= this.max) return;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz)); this.m.setMatrixAt(this.n, _m);
    if (this.tint) this.m.setColorAt(this.n, _c.set(color || '#ffffff')); this.n++;
  }
  flush() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.tint) this.m.instanceColor.needsUpdate = true; if (this.o) this.o.count = this.n; this.n = 0; }
}

function shotKits() {
  const k = {}, K = () => new Kit();
  k.pearl = shine(K().add(B.ball(.155, 12, 9), '#3b2119'), -.05, .08, .1, .8);
  const big = K().add(B.ball(.56, 20, 14), '#3b2119');
  for (const [a, b] of [[0, .3], [1.9, -.5], [3.6, .7], [5, -.2], [2.8, 1.2], [.8, -1.1]]) big.add(B.ball(.13, 8, 6), '#6d4634', { x: Math.sin(a) * Math.cos(b) * .52, y: Math.sin(b) * .52, z: Math.cos(a) * Math.cos(b) * .52, flat: true });
  k.bigpearl = big;
  const sk = K().add(B.tube(.03, .03, 1.0, 6), '#e9cd92', { rx: Math.PI / 2 }).add(B.cone(.05, .2, 6), '#fff3d6', { z: .56, rx: Math.PI / 2 });
  for (const z of [-.12, .12, .33]) sk.add(B.ball(.14, 11, 8), '#e0302b', { z }); shine(sk, -.05, .1, .15, .8); k.skewer = sk;
  k.fist = K().add(B.ball(.27, 14, 10), '#fbf6ea', { sz: 1.1 }).add(B.cone(.08, .2, 8), '#e6d7b8', { z: -.32, rx: -Math.PI / 2 }).add(B.box(.36, .07, .06, .02, 1), '#d9c9e6', { z: .25, y: .06, flat: true });
  const ice = K().add(B.ball(.235, 12, 9), '#e2f6ff'); for (const [x, y, z] of [[.12, .16, .08], [-.14, .13, .06], [0, .1, .2], [.02, .2, -.1]]) ice.add(B.box(.13, .13, .13, .03, 1), '#ffb21c', { x, y, z, rx: x * 5, rz: z * 5 }); k.ice = ice;
  k.tofu = K().add(B.box(.44, .4, .4, .07), '#c78336').add(B.box(.32, .27, .03, .01, 1), '#f3dca6', { z: .2, flat: true }).add(B.box(.32, .03, .27, .01, 1), '#dc9c4d', { y: .2, flat: true });
  k.pot = K().add(B.ball(.42, 16, 11), '#7a4a2e', { sy: .85 }).add(B.tube(.27, .3, .14, 16), '#93603f', { y: .34 }).add(B.tube(.22, .22, .03, 14), '#a9c23f', { y: .41, flat: true }).add(B.box(.3, .22, .04, .02, 1), '#d9362b', { z: .37, rx: -.12, flat: true });
  k.heal = K().add(B.tube(.42, .22, .3, 18), '#f6fbff', { y: .15 }).add(B.ball(.37, 14, 10), '#eefaff', { y: .38, sy: .8 }).add(B.ball(.27, 12, 8), '#ffd45a', { y: .58, sy: .5 }).add(B.box(.14, .14, .14, .03, 1), '#ffb21c', { x: .1, y: .7 }).add(B.box(.14, .14, .14, .03, 1), '#ff9d14', { x: -.08, y: .69, z: .08, ry: .6 });
  k.bounce = shine(K().add(B.ball(.21, 14, 10), '#f0a030').add(B.dome(.213, 12, 5), '#f4aa3c', { flat: true }), -.06, .12, .13, .9);
  k.kernel = K().add(B.box(.2, .17, .25, .07), '#ffd84d').add(B.box(.12, .1, .06, .03, 1), '#fff3b8', { z: -.12, flat: true });
  const cob = K().add(B.pill(.2, .55, 14), '#f4c22e', { rx: Math.PI / 2 }); for (let r = 0; r < 6; r++) for (let i = 0; i < 8; i++) { const a = (i + r % 2 * .5) / 8 * TAU; cob.add(B.ball(.062, 6, 4), (i + r) % 3 ? '#ffd84d' : '#ffe682', { x: Math.sin(a) * .2, y: Math.cos(a) * .2, z: -.28 + r * .112, flat: true }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; cob.add(B.cone(.1, .34, 6), '#6bb552', { x: Math.sin(a) * .15, y: Math.cos(a) * .15, z: -.5, rx: -Math.PI / 2 }); } k.cob = cob;
  k.pop = K().add(B.ball(.14, 9, 7), '#fff8e4').add(B.ball(.11, 8, 6), '#ffffff', { x: .11, y: .05 }).add(B.ball(.1, 8, 6), '#fff0c4', { x: -.1, y: .03, z: .06 }).add(B.ball(.09, 8, 6), '#ffffff', { y: .12, z: -.04 });
  k.fluff = K().add(B.ball(.26, 12, 9), '#ffb9d6').add(B.ball(.2, 11, 8), '#d9c6ff', { x: .19, y: .04, z: -.05 }).add(B.ball(.19, 11, 8), '#a9e0ff', { x: -.18, y: .06, z: -.03 }).add(B.ball(.17, 10, 7), '#ffd3e6', { y: .19, z: .02 });
  const ch = K().add(B.pill(.115, .16, 10), '#e0302b', { y: .06 }).add(B.cone(.115, .36, 10), '#e0302b', { x: .035, y: -.2, rx: Math.PI, rz: .16 }).add(B.tube(.06, .125, .08, 9), '#4fae4b', { y: .23 }).add(B.tube(.022, .026, .14, 6), '#4fae4b', { x: .03, y: .32, rz: -.35 }); shine(ch, -.05, .08, .1, .9); k.chili = ch;
  k.coin = K().add(B.tube(.25, .25, .085, 20), '#ffcf33', { rx: Math.PI / 2 }).add(B.ring(.2, .02, TAU, 20, 5), '#e79a10', { z: .045, flat: true }).add(B.ring(.2, .02, TAU, 20, 5), '#e79a10', { z: -.045, flat: true })
    .add(B.box(.13, .13, .11, .01, 1), '#e79a10', { rz: Math.PI / 4, flat: true });
  return k;
}

class Fx {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.bits = []; this.rings = []; this.marks = new Map();
    const mat = toonMat(), white = g => new Kit().add(g, '#ffffff').geo();
    const kits = shotKits(), cap = { pearl: 60, fist: 24, skewer: 40, ice: 16, tofu: 8, pot: 6, heal: 6, bigpearl: 6, coin: 40, bounce: 30, kernel: 60, cob: 6, pop: 60, fluff: 34, chili: 40 };
    this.shot = {}; for (const n in kits) this.shot[n] = new Swarm(scene, kits[n].geo(), mat, cap[n], { ink: INK_MAT, shadow: n !== 'pearl' });
    this.shot.lance = this.shot.skewer;
    const flat = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
    const soft = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });
    this.disc = new Swarm(scene, flat, soft({ opacity: .42 }), 90, { tint: true, order: 1 });
    // 拖尾：尖的那端朝後
    const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 0, -1], 3)); tail.setIndex([0, 1, 2]);
    this.tail = new Swarm(scene, tail, soft({ opacity: .5, side: THREE.DoubleSide }), 90, { tint: true, order: 2 });
    this.bit = new Swarm(scene, white(B.box(.15, .15, .15, .035, 1)), toonMat(), 240, { ink: INK_THIN, tint: true });
    this.cloud = new Swarm(scene, white(B.ball(.34, 10, 7)), toonMat({ transparent: true, opacity: .66, depthWrite: false }), 170, { tint: true, order: 4 });
    this.smog = new Swarm(scene, white(B.ball(.5, 14, 10)), toonMat({ transparent: true, opacity: .84, depthWrite: false }), 220, { tint: true, order: 4 });
    const plus = new Kit().add(B.box(.3, .1, .08, .02, 1), '#ffffff').add(B.box(.1, .3, .08, .02, 1), '#ffffff'); this.plus = new Swarm(scene, plus.geo(), new THREE.MeshBasicMaterial({ color: '#eaffd8' }), 40, { ink: INK_THIN });
    this.ringGeo = new THREE.RingGeometry(.87, 1, 44).rotateX(-Math.PI / 2); this.flatGeo = flat;
    this.pool = [];
  }
  // 碎片往四周噴
  burst(x, z, colors, n = 8, { y = .6, v = 3.2, up = 3.4, s = 1, life = .55 } = {}) {
    for (let i = 0; i < n && this.bits.length < 230; i++) { const a = Math.random() * TAU, q = v * (.4 + Math.random() * .8); this.bits.push({ x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: up * (.5 + Math.random() * .8), s: s * (.6 + Math.random() * .7), c: colors[Math.random() * colors.length | 0], t: 0, d: life * (.7 + Math.random() * .7), rx: Math.random() * 6, rz: Math.random() * 6, w: (Math.random() - .5) * 16 }); }
  }
  dust(x, z) { if (this.bits.length < 180) this.bits.push({ x: x + (Math.random() - .5) * .2, y: .1, z: z + .1, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, vy: .7, s: .7, c: '#cfe0d2', t: 0, d: .35, rx: 0, rz: 0, w: 2, soft: true }); }
  ring(x, z, color, r0, r1, d = .4, fill = false, alpha = .85) {
    const m = this.pool.pop() || new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    m.geometry = fill ? this.flatGeo : this.ringGeo; m.material.color.set(color); m.position.set(x, .05, z); m.renderOrder = 2; this.scene.add(m); this.rings.push({ m, r0, r1, d, t: 0, alpha });
  }

  update(dt, sim, k) {
    this.t += dt; const t = this.t;
    // 碎片
    this.bits = this.bits.filter(b => (b.t += dt) < b.d);
    for (const b of this.bits) {
      if (!b.soft) b.vy -= 13 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y < .07) { b.y = .07; b.vy *= -.4; b.vx *= .6; b.vz *= .6; }
      const q = b.s * (b.soft ? 1 - b.t / b.d : Math.min(1, (b.d - b.t) / b.d * 2.2)); this.bit.put(b.x, b.y, b.z, q, q, q, b.rx + b.w * b.t, 0, b.rz + b.w * b.t, b.c);
    }
    this.bit.flush();
    this.rings = this.rings.filter(r => { const q = (r.t += dt) / r.d; if (q >= 1) { this.scene.remove(r.m); this.pool.push(r.m); return false; } const e = 1 - (1 - q) ** 3, s = r.r0 + (r.r1 - r.r0) * e; r.m.scale.set(s, 1, s); r.m.material.opacity = r.alpha * (1 - q); return true; });
    if (!sim) { for (const s of new Set(Object.values(this.shot))) s.flush(); for (const s of [this.disc, this.tail, this.cloud, this.smog, this.plus]) s.flush(); return; }

    // 子彈
    for (const s of sim.shots) {
      const x = wx(s.px + (s.x - s.px) * k), z = wz(s.py + (s.y - s.py) * k), col = tint(s.team), ry = Math.PI / 2 - s.ang, S = this.shot[s.kind];
      if (s.kind === 'fist') { const q = .75 + Math.sin(Math.min(1, 1 - s.left / s.range) * Math.PI) * .45; S.put(x, .55, z, q, q, q, 0, ry); }
      else if (s.kind === 'pearl') S.put(x, .55, z, 1);
      else if (s.kind === 'bigpearl') S.put(x, .58, z, 1.05, 1.05, 1.05, s.age * 14, ry);
      else if (s.kind === 'ice') S.put(x, .6, z, 1, 1, 1, s.age * 9, ry);
      else if (s.kind === 'bounce') S.put(x, .42 + Math.abs(Math.sin(s.age * 11)) * .3, z, 1.12, 1.12, 1.12, s.age * 13, ry);
      else if (s.kind === 'kernel') S.put(x, .62, z, 1.08, 1.08, 1.08, s.age * 17, ry);
      else if (s.kind === 'cob') S.put(x, .62, z, 1.25, 1.25, 1.25, 0, ry, s.age * 13);
      else if (s.kind === 'pop') { const q = Math.min(1.25, .5 + s.age * 7); S.put(x, .6, z, q, q, q, s.age * 11, ry + s.id); }
      else if (s.kind === 'fluff') { const q = Math.min(1, .55 + s.age * 4) * (1.18 + Math.sin(s.age * 8 + s.id) * .08); S.put(x, .62, z, q, q, q, 0, s.id + s.age * 2.5); }
      else S.put(x, .6, z, s.kind === 'lance' ? .85 : 1, undefined, undefined, 0, ry);
      const w = s.kind === 'bigpearl' ? .62 : s.r + .1;
      this.disc.put(x, .035, z, w * 1.15, 1, w * 1.15, 0, 0, 0, col);
      if (s.kind !== 'fist') this.tail.put(x, .3, z, w * 1.5, 1, Math.min(1.7, s.age * s.spd), 0, ry, 0, col);
    }
    // 拋物線投擲＋落點警示
    const seen = new Set();
    for (const l of sim.lobs) {
      const q = Math.min(1, (l.t + k / 60) / l.dur), x = wx(l.x0 + (l.x1 - l.x0) * q), z = wz(l.y0 + (l.y1 - l.y0) * q), hgt = .6 * (1 - q) + Math.sin(q * Math.PI) * (l.kind === 'heal' ? 1 : 2.3);
      this.shot[l.kind].put(x, hgt, z, 1, 1, 1, l.kind === 'heal' ? 0 : q * 9, l.id, 0); this.disc.put(x, .035, z, .24, 1, .24, 0, 0, 0, '#17353a');
      seen.add(l.id); this.mark(l.id, wx(l.x1), wz(l.y1), l.k.r, l.kind === 'heal' ? '#fff0a8' : tint(l.team), q);
    }
    // 臭霧與補血圈
    for (const z of sim.zones) {
      const x = wx(z.x), y = wz(z.y), fade = Math.min(1, z.t * 2.5, (z.dur - z.t) * 6), heal = z.heal > 0;
      this.disc.put(x, .03, y, z.r * fade, 1, z.r * fade, 0, 0, 0, heal ? '#ffe27a' : z.team === 0 ? '#7fb8a0' : '#c5d13c');
      if (heal) { this.shot.heal.put(x, .02, y, 1.25 * fade, undefined, undefined, 0, t * .8); for (let i = 0; i < 7; i++) { const q = (t * .55 + i / 7) % 1, a = i * 2.4 + z.id, r = z.r * (.35 + (i * .37 % .6)); this.plus.put(x + Math.cos(a) * r, .2 + q * 1.5, y + Math.sin(a) * r, (1 - q) * fade, undefined, undefined, -.5); } }
      else { const n = Math.round(z.r * z.r * 3.4) + 3; for (let i = 0; i < n; i++) { const q = (t * .42 + i * .618) % 1, a = i * 2.4 + z.id, r = z.r * Math.sqrt((i + .5) / n) * .92, s = Math.sin(q * Math.PI) * (z.r > 2 ? 1.5 : 1.15) * fade; if (s > .02) this.cloud.put(x + Math.cos(a + t * .2) * r, .22 + q * .65, y + Math.sin(a + t * .2) * r, s, s * .85, s, 0, a, 0, i % 3 ? '#b7cc4a' : '#8fae3c'); } }
    }
    // 飛撲的落點
    for (const u of sim.units) if (u.leap && u.alive) { const l = u.leap; seen.add('L' + u.id); this.mark('L' + u.id, wx(l.x1), wz(l.y1), u.h.sup.r, tint(u.team), Math.min(1, l.t / l.dur)); this.disc.put(wx(u.px + (u.x - u.px) * k), .035, wz(u.py + (u.y - u.py) * k), .42, 1, .42, 0, 0, 0, '#17353a'); }
    for (const [id, m] of this.marks) if (!seen.has(id)) { this.scene.remove(m); this.marks.delete(id); }
    if (sim.safe && sim.time > 16) this.smoke(sim, t);
    // 代幣（最後一攤是辣椒）
    for (const c of sim.tokens) {
      const q = 1 - c.air / c.dur, e = Math.min(1, q), x = wx(c.x0 + (c.x - c.x0) * e), z = wz(c.y0 + (c.y - c.y0) * e), hop = q < 1 ? Math.sin(e * Math.PI) * (c.fresh ? 1.7 : 1) + (c.fresh ? (1 - e) * 1.2 : 0) : Math.sin(t * 3 + c.id) * .06;
      if (sim.safe) { this.shot.chili.put(x, .5 + hop, z, 1.35, 1.35, 1.35, -.3, t * 2.2 + c.id, .25); this.disc.put(x, .034, z, .42, 1, .42, 0, 0, 0, '#ff9a6b'); continue; }
      this.shot.coin.put(x, .42 + hop, z, 1.12, 1.12, 1.12, -.35, t * 2.6 + c.id); this.disc.put(x, .034, z, .36, 1, .36, 0, 0, 0, '#ffe27a');
    }
    for (const s of new Set(Object.values(this.shot))) s.flush(); for (const s of [this.disc, this.tail, this.cloud, this.smog, this.plus]) s.flush();
  }
  // 油煙：沿著安全範圍的邊緣翻騰，只畫鏡頭看得到的
  smoke(sim, t) {
    const s = sim.safe, v = this.far, grow = Math.min(1, (sim.time - 16) / 3), C = ['#6e5f6b', '#5a4c58', '#83727c'];
    const row = (n, a, b, at) => { for (let i = Math.floor(a / 1.05); i <= b / 1.05; i++) for (const o of [.35, 1.5]) { const f = i * 1.7 + n * 2.1 + o * 3, [x, y] = at(i * 1.05 + (o > 1 ? .5 : 0), o + Math.sin(t * .8 + f) * .16); if (x < v.l - 1 || x > v.r + 1 || y < v.t - 1 || y > v.b + 1.5) continue; const q = (1.15 + Math.sin(f * 2.3) * .28 + Math.sin(t * 1.4 + f) * .1) * grow; this.smog.put(wx(x), .34 + Math.sin(t * 1.1 + f) * .1 + (o > 1 ? .12 : 0), wz(y), q * 1.15, q * .95, q * 1.15, 0, f, 0, C[((i % 3) + 3 + n) % 3]); } };
    row(0, s.l, s.r, (a, o) => [a, s.t - o]); row(1, s.l, s.r, (a, o) => [a, s.b + o]); row(2, s.t - 1, s.b + 1, (a, o) => [s.l - o, a]); row(0, s.t - 1, s.b + 1, (a, o) => [s.r + o, a]);
  }
  mark(id, x, z, r, color, q) {
    let m = this.marks.get(id);
    if (!m) { m = new THREE.Group(); const mk = (g, o) => { const a = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, depthTest: false })); a.renderOrder = 6; m.add(a); }; mk((this.edges ||= {})[r] ||= new THREE.RingGeometry(1 - .1 / r, 1, 48).rotateX(-Math.PI / 2), .9); mk(this.flatGeo, .26); m.position.set(x, .045, z); this.scene.add(m); this.marks.set(id, m); }
    m.children[0].scale.set(r, 1, r); m.children[1].scale.set(r * q, 1, r * q);
  }
  clear() { this.bits = []; for (const r of this.rings) { this.scene.remove(r.m); this.pool.push(r.m); } this.rings = []; for (const m of this.marks.values()) this.scene.remove(m); this.marks.clear(); }
}

// ---- 瞄準提示（只有玩家自己看得到） ----
class AimGuide {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g);
    const flat = { color: '#ffffff', transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide };      // 畫在蒸氣上面才看得到
    this.mat = new THREE.MeshBasicMaterial({ ...flat, opacity: .34 });
    this.lineMat = new THREE.MeshBasicMaterial({ ...flat, opacity: .9 });
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), this.mat);
    this.edge = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 48).rotateX(-Math.PI / 2), this.lineMat); this.spot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), this.mat);
    this.fans = {}; this.dots = []; const dg = new THREE.SphereGeometry(.07, 8, 6);
    for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(dg, this.lineMat); this.dots.push(d); this.g.add(d); }
    this.g.add(this.beam, this.edge, this.spot); this.g.children.forEach(c => { c.renderOrder = 6; });
  }
  fan(a) { const k = a.toFixed(2); if (!this.fans[k]) { const m = this.fans[k] = new THREE.Mesh(new THREE.CircleGeometry(1, 24, Math.PI / 2 - a / 2, a).rotateX(-Math.PI / 2).scale(1, 1, -1), this.mat); m.renderOrder = 6; this.g.add(m); } return this.fans[k]; }
  hide() { this.g.visible = false; }
  show(sim, u, x, z, aim, isSuper) {
    const a = isSuper ? u.h.sup : u.h.atk, R = isSuper ? a.range : u.h.range, ang = aim.ang, ry = Math.PI / 2 - ang;
    this.g.visible = true; this.g.position.set(x, .06, z); this.mat.color.set(isSuper ? '#ffe14a' : '#eaf7ff'); this.lineMat.color.copy(this.mat.color);
    this.g.children.forEach(c => { c.visible = false; }); for (const m of this.dots) m.scale.setScalar(1);
    const lob = a.kind === 'tofu' || a.kind === 'pot' || a.kind === 'heal' || a.kind === 'leap';
    if (sim.holds(u)) {      // 帶球：先在心裡踢一次，把會反彈的路線畫出來
      const v = isSuper ? 17 : kickSpeed(aim.dist), b = { x: u.x + Math.cos(ang) * BALL.carry, y: u.y + Math.sin(ang) * BALL.carry, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, power: isSuper }; if (sim.ballHits(b.x, b.y) !== -1) { b.x = u.x; b.y = u.y; }
      let n = 0, far = 0; const step = isSuper ? .7 : .46;
      for (let i = 0; i < 130; i++) { const sp = sim.roll(b, 1 / 60, false) || hyp(b.vx, b.vy); far += sp / 60; if (sp < .3 || sim.inPot(b.x, b.y) >= 0) break; if (far > step * (n + 1) && n < this.dots.length) { const m = this.dots[n++]; m.visible = true; m.position.set(b.x - u.x, .2, b.y - u.y); } }
      this.edge.visible = this.spot.visible = true; for (const m of [this.edge, this.spot]) { m.position.set(b.x - u.x, 0, b.y - u.y); m.scale.set(.45, 1, .45); }
    } else if (lob) {
      const leap = a.kind === 'leap', d = clamp(aim.dist, leap ? 1 : 0, R), p = leap ? sim.landing(u.x + Math.cos(ang) * d, u.y + Math.sin(ang) * d) : { x: clamp(u.x + Math.cos(ang) * d, .5, W - .5), y: clamp(u.y + Math.sin(ang) * d, .5, H - .5) }, tx = p.x - u.x, tz = p.y - u.y;
      for (const m of [this.edge, this.spot]) { m.visible = true; m.position.set(tx, 0, tz); m.scale.set(a.r, 1, a.r); }
      this.dots.slice(0, 9).forEach((m, i) => { const q = (i + 1) / 10; m.visible = true; m.position.set(tx * q, .5 * (1 - q) + Math.sin(q * Math.PI) * 2.1, tz * q); });
    } else if (a.kind === 'armor') { for (const m of [this.edge, this.spot]) { m.visible = true; m.position.set(0, 0, 0); m.scale.set(a.r, 1, a.r); } }
    else if (a.bounce) {      // 會反彈的：把兩顆球各自會跑的路線點出來
      for (const s of [-1, 1]) {
        let px = u.x, py = u.y, vx = Math.cos(ang + s * a.spread / 2), vy = Math.sin(ang + s * a.spread / 2), left = a.bounce, n = 0; const base = s < 0 ? 0 : 9;
        for (let d = 0; d < R; d += .1) { const x = px + vx * .1, y = py + vy * .1, t = sim.at(x, y); if (stopsShot(t)) { if (t === T.BOX || left-- <= 0) break; const bx = stopsShot(sim.at(x, py)), by = stopsShot(sim.at(px, y)); if (bx || !by) vx *= -1; if (by || !bx) vy *= -1; continue; } px = x; py = y; if (d > (n + 1) * R / 10 && n < 9) { const m = this.dots[base + n++]; m.visible = true; m.scale.setScalar(1.5); m.position.set(px - u.x, .3, py - u.y); } }
      }
    } else if (a.spread) { const f = this.fan(a.spread + .1); f.visible = true; f.rotation.y = ry; f.scale.set(R, 1, R); }
    else {
      let len = R; const pass = a.kind === 'dash' || a.kind === 'bigpearl';
      for (let d = .3; d < R; d += .15) { const t = sim.at(u.x + Math.cos(ang) * d, u.y + Math.sin(ang) * d); if (stopsShot(t) && !(pass && t === T.CRATE)) { len = d; break; } }
      this.beam.visible = true; this.beam.rotation.y = ry; this.beam.scale.set(a.kind === 'fist' ? 1.15 : a.kind === 'dash' ? .95 : a.r * 2 + .12, 1, len);
      if (a.pop) { this.edge.visible = this.spot.visible = true; for (const m of [this.edge, this.spot]) { m.position.set(Math.cos(ang) * len, 0, Math.sin(ang) * len); m.scale.set(1.5, 1, 1.5); } }
    }
  }
}
