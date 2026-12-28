
// ============================================================
// 16. 舞台：攝影機、角色顯示、把遊戲事件變成畫面和聲音
// ============================================================
const $ = id => document.getElementById(id);
const BIT_COLOR = { pearl: ['#3b2119', '#dca877'], bigpearl: ['#3b2119', '#6d4634', '#dca877'], skewer: ['#e0302b', '#ff7a5a'], lance: ['#e0302b', '#ff7a5a', '#ffd08a'], fist: ['#fbf6ea', '#e9dcf0'], dash: ['#b63f2b', '#f1dfc2'], tofu: ['#c78336', '#f3dca6'], pot: ['#7a4a2e', '#b7cc4a'], ice: ['#e2f6ff', '#ffb21c'], gas: ['#b7cc4a'], bounce: ['#f0a030', '#ffd07a'], slam: ['#f0a030', '#a57fd8'], kernel: ['#ffd84d', '#ffe682'], cob: ['#ffd84d', '#fff8e4', '#6bb552'], pop: ['#fff8e4', '#fff0c4'], fluff: ['#ffb9d6', '#a9e0ff', '#d9c6ff'], smoke: ['#6d5f6c'], truck: ['#ffc62e', '#2b3244', '#fff6e0'] };
const tint = team => TEAM_COLOR[team ? 1 : 0];          // 自己這隊是藍色，其他人都是紅色
const HERO_COLOR = { boba: ['#dca877', '#3b2119', '#fffaf0'], tang: ['#e0302b', '#ff6a4d', '#4fae4b'], tofu: ['#c78336', '#f3dca6', '#dfe6a0'], sausage: ['#f1dfc2', '#b63f2b', '#57b04d'], mango: ['#eefaff', '#ffb21c', '#ffd45a'], qball: ['#f0a030', '#ffd07a', '#a57fd8'], corn: ['#ffd84d', '#5aa84a', '#fff3b8'], cotton: ['#ffb9d6', '#a9e0ff', '#ffffff'], stool: ['#e23b2e', '#3f9fd8', '#f2b632'] };
const bitsOf = u => { const f = FLAVORS[u.hero]?.[u.flavor]; return f?.to ? [f.dot, ...Object.values(f.to).slice(0, 2)] : HERO_COLOR[u.hero]; };

class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#173a40'); this.cam = new THREE.PerspectiveCamera(25, 1, 1, 260); Signs.init();
    this.menu = new MenuSet(); this.world = new World(this.scene); this.fx = new Fx(this.scene); this.guide = new AimGuide(this.scene); this.ballView = new BallView(this);
    this.views = []; this.later = []; this.sim = null; this.me = null; this.trauma = 0; this.shakeOn = true; this.shakeT = 0; this.zoom = 1; this.tagK = '';
    this.focus = new THREE.Vector3(); this.pick = 0; this.lead = { x: 0, z: 0 }; this.level = 0; this.pace = { n: 0, sum: 0, skip: 60, trial: null, locked: false };
    const ring = this.marker = new THREE.Mesh(new THREE.RingGeometry(.84, 1, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .95, depthWrite: false })); ring.renderOrder = 2; ring.visible = false; this.scene.add(ring);
  }

  // 用 3D 模型拍大頭照，給選單和結帳單用。list 是 [角色, 隊伍, 口味]
  thumbs(list) {
    const r = this.r, booth = this.booth ||= (() => { const s = new THREE.Scene(), d = new THREE.DirectionalLight('#fff4dd', 2); d.position.set(-3, 6, 5); s.add(new THREE.HemisphereLight('#ffffff', '#d8a890', 2), d); return s; })(), c = new THREE.PerspectiveCamera(25, 1, .1, 50);
    const S = 132, n = list.length, models = []; r.setPixelRatio(1); r.setSize(S * n, S, false); r.setClearColor(0, 0); r.setScissorTest(true);       // 全部拍在同一張長條上，再一次剪開，比一張一張拍快
    list.forEach(([id, team, flavor], i) => {
      const m = new HeroModel(id, team, flavor), [y, z] = { tang: [1.02, 5.3], boba: [.98, 5.3], tofu: [.72, 4.3], sausage: [.76, 4.3], mango: [.86, 4.5], qball: [.82, 4.6], corn: [.82, 4.7], cotton: [.98, 5.1] }[id];
      m.spin.rotation.y = -.3; booth.add(m.root); c.position.set(0, y + z * .25, z); c.lookAt(0, y, 0); r.setViewport(i * S, 0, S, S); r.setScissor(i * S, 0, S, S); r.render(booth, c); booth.remove(m.root); models.push(m);
    });
    const strip = document.createElement('canvas'), one = document.createElement('canvas'), g = strip.getContext('2d', { willReadFrequently: true }), g1 = one.getContext('2d', { willReadFrequently: true }); strip.width = S * n; strip.height = one.width = one.height = S; g.drawImage(r.domElement, 0, 0);
    const out = list.map((_, i) => { g1.clearRect(0, 0, S, S); g1.drawImage(strip, i * S, 0, S, S, 0, 0, S, S); return one.toDataURL('image/png'); }); for (const m of models) m.mat.dispose(); r.setScissorTest(false);
    if (this.w) this.resize(this.w, this.h); return out;
  }

  resize(w, h) {
    this.w = w; this.h = h; const cap = this.gfx === 'high' ? 3 : [2, 1.6, 1.3, 1][this.level];
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  // 設定裡的畫質：自動會看順不順來調，另外兩種就固定不動
  setGfx(g) { this.gfx = g; const p = this.pace; p.locked = g !== 'auto'; p.trial = null; p.n = p.sum = 0; this.level = g === 'low' ? 2 : 0; if (this.w) this.resize(this.w, this.h); }
  // 畫面太慢就降低解析度。降了卻沒變快（例如低電量模式把畫面鎖在 30 格），就調回清楚的，之後不再動
  watch(ms) {
    const p = this.pace; if (document.hidden || ms > 250 || p.locked) return; if (p.skip > 0) { p.skip--; return; }
    p.sum += ms; if (++p.n < 70) return; const avg = p.sum / p.n; p.sum = p.n = 0; const go = l => { this.level = l; this.resize(this.w, this.h); p.skip = 12; };
    if (p.trial) { if (avg < p.trial.was * .82) p.trial = null; else if (this.level < 3) go(3); else { go(p.trial.from); p.trial = null; p.locked = true; } }
    else if (avg > 22) { if (this.level >= 3) p.locked = true; else { p.trial = { from: this.level, was: avg }; go(Math.max(2, this.level + 1)); } }
  }
  // 地上的黃圈：告訴玩家走到哪裡
  mark(spot) { this.marker.visible = !!spot; if (spot) this.marker.position.set(wx(spot[0]), .04, wz(spot[1])), this.marker.userData.r = spot[2]; }

  start(sim, me) {
    this.clear(); this.pace.skip = 60; this.pace.sum = this.pace.n = 0; this.combo = { n: 0, t: -9 }; this.sim = sim; this.me = me; this.world.load(sim.map, sim.grid);
    HeroModel.trim(new Set([...this.menu.actors.map((m, i) => [HERO_IDS[i], 0, m.flavor || 0]), ...sim.units.map(u => [u.hero, u.team ? 1 : 0, u.flavor || 0])].map(String))); this.views = sim.units.map(u => new HeroView(this, u, u === me)); this.focus.set(wx(me.x), 0, wz(me.y)); this.zoom = 1.5;
  }
  clear() { this.onStand = false; this.later = []; this.chat = 0; this.ballView.hide(); this.mark(null); for (const v of this.views) v.remove(); this.views = []; this.fx.clear(); this.guide.hide(); this.sim = this.me = null; }

  screen(x, y, z) { _p.set(x, y, z).project(this.cam); return [(_p.x + 1) / 2 * this.w, (1 - _p.y) / 2 * this.h]; }
  // 滑鼠指到地板的哪裡（遊戲座標）
  pointAt(px, py) { _p.set(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam); const c = this.cam.position, k = -(c.y - .5) / (_p.y - c.y); return { x: c.x + (_p.x - c.x) * k + W / 2, y: c.z + (_p.z - c.z) * k + H / 2 }; }
  shake(t) { if (!this.shakeOn) return; this.trauma = Math.min(1, this.trauma + t); this.onShake?.(t); }

  frame(dt, k, aim) { if (this.onStand) this.standing(dt); else if (this.sim) this.arena(dt, k, aim); else this.street(dt); }
  // 頒獎台：box 是畫面上留給它的地方，會慢慢移過去；onLand 是有人跳上去的時候
  stand(cfg, box) { (this.podium ||= new Podium(this.menu)).load(cfg); this.onStand = true; this.standBox = { ...box }; this.standAt = box; }
  standing(dt, box = this.standBox) {
    const p = this.podium, T0 = Math.tan(12.5 * Math.PI / 180), n = p.cast.length > 1; if (dt) { const l = p.update(dt); if (l) this.onLand?.(l); } if (box === this.standBox) for (const k in box) box[k] += (this.standAt[k] - box[k]) * (1 - Math.exp(-9 * dt));
    const d = Math.max((n ? 4.1 : 3.4) * this.h / box.h, (n ? 4.9 : 3) * this.h / box.w) / (2 * T0), y = n ? 1.95 : 1.55; this.cam.position.set(0, y + d * .1, d + .5); this.cam.lookAt(0, y, 0); this.cam.setViewOffset(this.w, this.h, this.w / 2 - box.x, this.h / 2 - box.y, this.w, this.h); this.cam.updateMatrixWorld(); this.r.render(p.scene, this.cam);
  }
  // 選單閒著的時候先把頒獎台搭好、偷偷畫一次，打完那一刻才不會頓
  warm() {
    if (this.podium || this.onStand) return; const p = this.podium = new Podium(this.menu); p.load({ list: [0, 1, 2].map(i => ({ hero: HERO_IDS[(this.pick + i) % 8], team: 0, flavor: 0, name: '你', tag: '最佳', layers: 2 })), win: true, floor: 'terrazzo' }); p.t = 2;
    this.r.setScissorTest(true); this.r.setScissor(0, 0, 2, 2); this.standing(.01, { x: this.w / 2, y: this.h / 2, w: this.w, h: this.h }); this.r.setScissorTest(false);
  }
  // 拍一張頒獎台的照片
  photo(w, h) {
    const { w: w0, h: h0 } = this, c = document.createElement('canvas'), p = this.podium; c.width = w; c.height = h; this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const a of p.cast) { a.m.root.visible = true; a.m.root.position.y = a.top; } p.t = Math.max(p.t, 2); this.standing(0, { x: w / 2, y: h * .555, w: w * .94, h: h * .72 }); c.getContext('2d').drawImage(this.r.domElement, 0, 0); this.resize(w0, h0); this.standing(0); return c;
  }
  // 選單：把角色放在點菜單沒蓋住的地方
  street(dt) {
    const T0 = Math.tan(12.5 * Math.PI / 180), box = this.box || { x: this.w / 2, y: this.h * .3, w: this.w, h: this.h * .5 }, d = Math.max(3.1 * this.h / box.h, 2.1 * this.h / box.w) / (2 * T0); this.menu.update(dt, this.pick);
    this.cam.position.set(this.menu.x, 1.47 + d * .1, d); this.cam.lookAt(this.menu.x, 1.47, 0); this.cam.setViewOffset(this.w, this.h, this.w / 2 - box.x, this.h / 2 - box.y, this.w, this.h); this.cam.updateMatrixWorld(); this.r.render(this.menu.scene, this.cam);
  }
  // 對戰鏡頭：直向看寬度、橫向看高度；平板螢幕大，拉遠一點看得到更多
  arena(dt, k, aim) {
    const tall = this.w < this.h, P = 54 * Math.PI / 180, T0 = Math.tan(12.5 * Math.PI / 180), asp = this.w / this.h, sim = this.sim, u = this.me, v = this.views[u.id]; if (this.cam.view) this.cam.clearViewOffset();
    this.zoom += (1 - this.zoom) * (1 - Math.exp(-3 * dt));
    const wantH = clamp(9.4 + (this.h - 360) * .0105, 9.7, 13.8) * (sim.ball || sim.safe ? 1.12 : 1), across = (sim.safe ? 10.6 : 9.9) + clamp((this.w - 500) / 320, 0, 1) * 2.1, D = Math.max(across / (2 * T0 * asp), wantH * Math.sin(P) / (2 * T0)) * this.zoom;
    const hw = D * T0 * asp, up = D * T0 / Math.sin(P) * 1.18, down = D * T0 / Math.sin(P) * .86;
    let lx = 0, lz = 0; if (aim) { const q = sim.holds(u) ? Math.min(1, aim.dist / BALL.reach) * 2 : Math.min(1, aim.dist / u.h.range) * Math.min(2.4, u.h.range * .26); lx = Math.cos(aim.ang) * q; lz = Math.sin(aim.ang) * q * .7; }
    const s = 1 - Math.exp(-5 * dt); this.lead.x += (lx - this.lead.x) * s; this.lead.z += (lz - this.lead.z) * s;
    let tx = v.x + this.lead.x, tz = v.z + this.lead.z - (sim.safe ? tall ? .2 : 0 : tall ? 1.5 : .8) - (sim.holds(u) ? tall ? .7 : 1.3 : 0);      // 直向時角色放低一點，前方看得比較遠
    const mx = Math.max(0, W / 2 + 1.2 - hw), z0 = -H / 2 - (sim.ball ? 5 : 3.2) + up, z1 = H / 2 + (tall ? 5.2 : 2.4) - down; tx = Math.min(mx, Math.max(-mx, tx)); tz = z0 > z1 ? (z0 + z1) / 2 : Math.min(z1, Math.max(z0, tz));
    const f = 1 - Math.exp(-(u.alive ? 9 : 3) * dt); this.focus.x += (tx - this.focus.x) * f; this.focus.z += (tz - this.focus.z) * f;
    // view 是玩家看得到的範圍（電腦不會從畫面外偷打）；far 連畫面上緣兩角都算進去，決定哪些東西要畫
    const wide = hw * (1 + up * Math.cos(P) / D) + .3, cx = this.focus.x + W / 2; sim.view = { l: cx - hw - .4, r: cx + hw + .4, t: this.focus.z + H / 2 - up, b: this.focus.z + H / 2 + down }; const far = this.fx.far = { ...sim.view, l: cx - wide, r: cx + wide };
    this.cam.position.set(this.focus.x, Math.sin(P) * D, this.focus.z + Math.cos(P) * D); this.cam.lookAt(this.focus.x, 0, this.focus.z);
    // 震動只動鏡頭，不動遊戲本身
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma; this.shakeT += dt * 30;
    this.cam.position.x += Math.sin(this.shakeT * 1.7) * q * .3; this.cam.position.z += Math.sin(this.shakeT * 2.3) * q * .25; this.cam.rotation.z += Math.sin(this.shakeT * 1.1) * q * .02; this.cam.updateMatrixWorld();

    if (this.marker.visible) this.marker.scale.setScalar((this.marker.userData.r || 1) * (1 + Math.sin(this.fx.t * 5) * .06));
    for (const m of this.world.steam) m.want = 0; for (const e of this.later) if (sim.time >= e.at) { e.at = 1e9; e.v.say(e.txt); if (e.v.shown) this.talk?.(e.v.u); } if (this.later.length) this.later = this.later.filter(e => e.at < 1e9);
    for (const w of this.views) w.update(dt, k);
    if (sim.ball) this.ballView.update(dt, k, sim); this.world.update(dt, this.focus, far); this.world.sync(sim); if (sim.truck) this.world.truck.update(dt, k, sim, this.focus); this.fx.update(dt, sim, k);
    if (aim && u.alive && !u.leap && sim.phase === 'play' && !(sim.restart > 0)) { this.guide.show(sim, u, v.x, v.z, aim, aim.isSuper); this.guide.mat.opacity = aim.soft ? .13 : .34; this.guide.lineMat.opacity = aim.soft ? .35 : .9; } else this.guide.hide();
    this.r.render(this.scene, this.cam);
  }

  // ---- 遊戲事件 → 畫面、聲音 ----
  handle(ev, sound, hud) {
    const me = this.me, U = this.sim.units, V = this.views;
    this.talk = q => sound.play('talk', { v: q === me ? .8 : .5, p: [1, 1.12, .8, .74, 1.2, 1.06, .9, 1.34][HERO_IDS.indexOf(q.hero)] || 1 });
    const loud = (x, y) => Math.max(0, 1 - hyp(x - me.x, y - me.y) / 13) ** 1.5, pan = x => clamp((x - me.x) / 8, -.8, .8);
    for (const e of ev) {
      const u = e.u !== undefined ? U[e.u] : null, v = e.u !== undefined ? V[e.u] : null, mine = u === me;
      const snd = (n, x, y, g = 1) => { const q = mine ? 1 : loud(x, y) * .7; if (q > .04) sound.play(n, { v: q * g, pan: pan(x) }); };
      switch (e.t) {
        case 'shoot': v.m.kick = 1; if (!u.h.atk.burst) snd(e.kind, u.x, u.y); break;
        case 'punch': if (e.kind === 'fist') v.m.punch[e.side > 0 ? 1 : 0] = 1; else v.m.kick = .8; snd(e.kind, u.x, u.y); break;
        case 'empty': if (mine) { sound.play('empty'); V[u.id].tagShake(); } break;
        case 'super': v.m.kick = 1.6; v.m.squash = .25; this.fx.ring(v.x, v.z, '#ffe14a', .3, 1.9, .45); snd(e.kind === 'armor' ? 'armor' : e.kind === 'leap' ? 'leap' : 'super', u.x, u.y); if (e.kind === 'armor') this.fx.ring(v.x, v.z, '#ffb9d6', .4, u.h.sup.r, .55); if (mine && e.kind !== 'armor') this.shake(.35); break;
        case 'ready': if (mine) { sound.play('ready'); this.fx.ring(v.x, v.z, '#ffe14a', .3, 1.5, .5); hud.superReady(); } break;
        case 'hit': {
          if (!v.shown) break;
          if (e.kind === 'smoke' && !mine) break; v.m.flash = 1; v.m.squash = Math.max(v.m.squash, .16); const dx = wx(e.x), dz = wz(e.y);
          this.fx.burst(dx, dz, BIT_COLOR[e.kind] || ['#ffffff'], e.kind === 'gas' ? 2 : 5, { y: .7, v: 2.6 });
          if (mine) { hud.number(this.screen(dx, 1.7, dz), e.dmg, 'bad'); sound.play('hurt', { v: Math.min(1, .45 + e.dmg / 1600) }); this.shake(Math.min(.45, .12 + e.dmg / 3200)); hud.hurt(); if (e.by >= 0 && e.by !== me.id && e.kind !== 'gas') v.hitFrom(Math.atan2(U[e.by].y - me.y, U[e.by].x - me.x)); }
          else if (e.by === me.id) { hud.number(this.screen(dx, 1.7, dz), e.dmg, 'good'); sound.play('hit', { v: .9, pan: pan(e.x) }); } else snd('hit', e.x, e.y, .5);
          break; }
        case 'block': if (!v.shown) break; v.m.squash = Math.max(v.m.squash, .08); v.puff = 1; if (e.by === me.id || mine) hud.number(this.screen(wx(e.x), 1.8, wz(e.y)), e.out ? '護盾破了' : e.n, 'block'); snd(e.out ? 'smash' : 'block', e.x, e.y, .7); this.fx.burst(wx(e.x), wz(e.y), ['#ffb9d6', '#ffffff'], e.out ? 10 : 3, { y: .8, v: 2.4 }); break;
        case 'armor': v.puff = 1; if (mine) hud.toast('套上棉花糖護盾！', 'ally', 1200); break;
        case 'slam': this.fx.ring(v.x, v.z, '#fff6dc', .3, e.r * 1.15, .35); this.fx.ring(v.x, v.z, '#ffd07a', .2, e.r * .8, .3, true, .5); this.fx.burst(v.x, v.z, BIT_COLOR.slam, 14, { v: 4, up: 4 }); v.m.squash = .34; snd('land', e.x, e.y); if (loud(e.x, e.y) > .4) this.shake(.4); break;
        case 'ping': this.fx.burst(wx(e.x), wz(e.y), BIT_COLOR.bounce, 2, { y: .5, v: 1.6, s: .7, life: .3 }); snd('bump', e.x, e.y, .6); break;
        case 'box': this.world.hitBox(e.i); this.fx.burst(wx(e.x), wz(e.y), ['#b9773a', '#d99b56'], 3, { y: .6, v: 2 }); snd('knock', e.x, e.y, .8); break;
        case 'boxBreak': this.world.breakCrate(e.i); this.fx.burst(wx(e.x), wz(e.y), ['#b9773a', '#d99b56', '#8d5526', '#e0302b'], 14, { v: 3.6, up: 4.4, s: 1.2, life: .7 }); snd('smash', e.x, e.y); break;
        case 'own': snd(e.team === me.team ? 'own' : 'lost', e.x, e.y, .9); { const r = this.sim.spots.find(q => q.x === e.x && q.y === e.y).r; this.fx.ring(wx(e.x), wz(e.y), tint(e.team), r * .3, r * 1.15, .5); } break;
        case 'claim': hud.toast(e.team === me.team ? `我方占到 ${e.n}% 了！` : `敵方占到 ${e.n}% 了！`, e.team === me.team ? 'ally' : 'foe', 1500); if (e.n > 80) { sound.play(e.team === me.team ? 'gong' : 'alarm'); sound.tempo(1.18); } break;
        case 'smoke': hud.toast('油煙來了，往中間跑！', 'warn'); sound.play('alarm'); break;
        case 'heal': if (v.shown && (mine || e.n > 150)) { if (mine || u.team === me.team) hud.number(this.screen(wx(e.x), 1.8, wz(e.y)), '+' + e.n, 'heal'); if (mine) sound.play('heal'); } break;
        case 'ko': {
          const x = wx(e.x), z = wz(e.y); this.fx.burst(x, z, bitsOf(u), 22, { v: 4.4, up: 5.5, s: 1.25, life: .9, y: .8 }); this.fx.ring(x, z, '#fff6dc', .3, 2.2, .5); this.fx.ring(x, z, tint(u.team), .2, 1.4, .35, true, .5);
          const byMe = e.by === me.id; snd('ko', e.x, e.y, 1); this.world.crowd.cheer(x, z, .75, 9); if (mine || byMe) { this.shake(.6); hud.freeze(byMe ? .07 : .12); }
          if (byMe) { hud.number(this.screen(x, 2.1, z), '擊倒！', 'ko'); const c = this.combo; c.n = this.sim.time - c.t < 6 ? c.n + 1 : 1; c.t = this.sim.time; if (c.n > 1 && u.hero !== 'stool') { hud.combo(c.n); sound.play('combo', { p: 1 + Math.min(4, c.n - 2) * .12 }); } else sound.play('kill'); if (u.hero !== 'stool') sound.play('clap', { v: c.n > 1 ? 1 : .55 }); } hud.feed(e.by >= 0 ? U[e.by] : null, u, e.kind); if (mine) hud.dead(e.by >= 0 ? U[e.by] : null, e.kind); if (this.sim.safe && !mine) hud.left(u, e.by >= 0 ? U[e.by] : null); hud.score();
          // 打倒人的那個嗆一句；別人的事偶爾講就好，才不會整個畫面都是字
          const w = e.by >= 0 && u.hero !== 'stool' ? V[e.by] : null; if (w && w.shown && this.sim.time > this.chat && Math.random() < (mine || byMe ? .8 : .35)) { this.chat = this.sim.time + 2.6; this.later.push({ at: this.sim.time + .25, v: w, txt: anyOf(TALK[w.u.hero].ko) }); } break; }
        case 'call': {
          v.say(callText(e.kind, this.sim.ball)[1]); this.talk(u); if (e.kind === 'hi') v.glad = .9; this.chat = this.sim.time + 1.6; let d = .35;
          for (const w of V) if (w !== v && w.u.team === u.team && w.u.alive) { const txt = replyOf(this.sim, w.u, e.kind); if (txt) { this.later.push({ at: this.sim.time + d, v: w, txt }); d += .3; } } break; }
        case 'truckSoon': hud.toast(e.n > 1 ? '垃圾車來了！' : '垃圾車來了，快離開馬路！', 'warn', e.n > 1 ? 1500 : 2600); sound.truck(true); break;
        case 'truck': sound.play('horn', { v: Math.max(.35, loud(me.x, e.y)) }); break;
        case 'truckGone': sound.truck(false); break;
        case 'crash': this.fx.burst(wx(e.x), wz(e.y), BIT_COLOR.truck, 16, { v: 4.6, up: 5, s: 1.2, life: .8, y: .8 }); this.fx.ring(wx(e.x), wz(e.y), '#fff6dc', .3, 2, .4); v.m.squash = .36; snd('crash', e.x, e.y); if (mine || loud(e.x, e.y) > .45) this.shake(mine ? .7 : .35); if (mine) hud.freeze(.08); break;
        case 'respawn': v.snap(); this.fx.ring(wx(u.x), wz(u.y), tint(u.team), .2, 1.7, .5); if (mine) { hud.alive(); sound.play('respawn'); } break;
        case 'smash': this.world.breakCrate(e.i); this.fx.burst(wx(e.x), wz(e.y), ['#f6b92b', '#f2803a', '#f4ead2', '#3f8f5a'], 14, { v: 4, up: 4.5, s: 1.3, life: .8 }); snd('smash', e.x, e.y); if (loud(e.x, e.y) > .4) this.shake(.18); break;
        case 'land': this.fx.ring(wx(e.x), wz(e.y), e.kind === 'heal' ? '#fff0a8' : '#fff6dc', .3, e.r * 1.1, .35); if (e.kind !== 'heal') this.fx.burst(wx(e.x), wz(e.y), BIT_COLOR[e.kind], e.kind === 'pot' ? 16 : 9, { v: 3.6, up: 3.8 }); snd(e.kind === 'heal' ? 'heal' : 'land', e.x, e.y, e.kind === 'pot' ? 1 : .75); if (e.kind === 'pot' && loud(e.x, e.y) > .4) this.shake(.3); break;
        case 'shotEnd': if (e.kind !== 'fist') this.fx.burst(wx(e.x), wz(e.y), BIT_COLOR[e.kind], e.why === 'wall' ? 4 : e.why === 'end' ? 2 : 1, { y: .55, v: 1.8, up: 2, s: .75, life: .35 }); break;
        case 'dashEnd': this.fx.ring(wx(e.x), wz(e.y), '#fff6dc', .3, 1.5, .3); break;
        case 'token': if (e.fresh) { this.world.machineHop = 1; snd('pop', W / 2, H / 2, .9); } break;
        case 'pick': this.fx.burst(wx(e.x), wz(e.y), this.sim.safe ? ['#e0302b', '#ff8a5a'] : ['#ffcf33', '#fff3b8'], 5, { v: 1.6, up: 3, s: .7, life: .4 }); if (mine && this.sim.safe) { sound.play('chili'); hud.number(this.screen(v.x, 2, v.z), '變強了！', 'ko'); } else if (mine) sound.play('coin', { p: 1 + Math.min(9, u.tokens - 1) * .055 }); else snd('coin', e.x, e.y, .35); hud.score(); break;
        case 'count': if (e.team >= 0) this.world.crowd.cheer(0, 0, .5, 99, .8); hud.count(e.team, true); sound.play(e.team < 0 ? 'cancel' : e.team === me.team ? 'gong' : 'alarm'); sound.tempo(e.team >= 0 ? 1.18 : 1); break;
        case 'tick': hud.count(e.team, false, e.n); sound.play(e.n <= 5 ? 'tock' : 'tick', { v: e.n <= 5 ? 1 : .55 }); break;
        case 'kick': v.m.kick = e.power ? 1.8 : 1.2; v.m.squash = .14; this.fx.ring(v.x, v.z, e.power ? '#ffd23f' : '#fff6dc', .2, e.power ? 1.9 : 1, .3); snd(e.power ? 'super' : 'kick', u.x, u.y); if (e.power) { snd('kick', u.x, u.y); if (mine) this.shake(.4); } break;
        case 'grab': this.fx.ring(v.x, v.z, tint(u.team), .3, 1.1, .3); if (mine) { sound.play('pop'); hud.gotBall(); } break;
        case 'bump': this.ballView.squash = Math.min(.3, e.v * .03); snd('bump', e.x, e.y, Math.min(1, e.v / 9)); break;
        case 'goal': {
          const x = wx(clamp(e.x, POT.x - 2, POT.x + 2)), z = wz(e.team ? H - .4 : .4); this.fx.burst(x, z, ['#e0a03a', '#edb95a', '#fff4e2', '#8fd06a'], 34, { v: 4.2, up: 8.5, s: 1.35, life: 1.1, y: .3 });
          for (const [r, d] of [[1.4, .4], [2.4, .6], [3.4, .8]]) this.fx.ring(x, z, '#ffe6a6', .3, r, d); this.shake(.8); sound.play('splash'); sound.play(e.team === me.team ? 'cheer' : 'aww'); this.world.crowd.cheer(x, z, 1, 99, 2.2); for (const w of V) w.m.cheer = w.u.team === e.team ? 1 : 0; hud.goal(e, u); break; }
        case 'kickoff': for (const w of V) { w.m.cheer = 0; w.snap(); } hud.alive(); break;
        case 'whistle': sound.play('whistle'); hud.kickoff(); break;
        case 'overtime': hud.toast(this.sim.ball ? '加時！先進球的贏' : '加時！先領先的贏', 'warn'); sound.play('gong'); break;
        case 'over': this.world.crowd.cheer(this.focus.x, this.focus.z, 1, 99, 5); for (const w of V) w.m.cheer = w.u.team === e.team ? 1 : 0; break;
      }
    }
  }
}

class HeroView {
  constructor(st, u, me) {
    this.st = st; this.u = u; this.me = me; this.m = new HeroModel(u.hero, u.team ? 1 : 0, u.flavor); this.puff = 0; this.k = st.sim.mod.size; this.m.root.scale.setScalar(this.k); this.m.root.rotation.x = -.17; st.scene.add(this.m.root);
    const mk = (g, c, o) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 1; st.scene.add(m); return m; };
    this.ring = mk(HeroView.rg ||= new THREE.RingGeometry(.52, .66, 32).rotateX(-Math.PI / 2), tint(u.team), .95); this.base = mk(st.fx.flatGeo, tint(u.team), .28); this.base.scale.set(.54 * this.k, 1, .54 * this.k); this.ring.scale.setScalar(this.k);
    if (me) { if (!HeroView.ag) { const s = new THREE.Shape(); s.moveTo(0, 1.02); s.lineTo(-.17, .75); s.lineTo(.17, .75); HeroView.ag = new THREE.ShapeGeometry(s).rotateX(Math.PI / 2); } this.arrow = mk(HeroView.ag, '#ffffff', .95); this.arrow.material.side = THREE.DoubleSide; }
    this.wedges = me ? [0, 1, 2].map(() => { const w = mk(HeroView.wg ||= new THREE.RingGeometry(1.02, 1.24, 12, 1, -.42, .84).rotateX(-Math.PI / 2), '#ff3a2a', 0); w.userData.life = 0; return w; }) : []; this.wedge = 0;
    this.glow = mk(HeroView.gg ||= new THREE.RingGeometry(.66, .8, 32).rotateX(-Math.PI / 2), '#ffe14a', 0);
    this.bubble = new THREE.Mesh(HeroView.bg ||= new THREE.SphereGeometry(.95, 18, 12), new THREE.MeshBasicMaterial({ color: '#c9f4ff', transparent: true, opacity: .3, depthWrite: false })); this.bubble.renderOrder = 5; st.scene.add(this.bubble);
    const t = this.tag = document.createElement('div'); t.className = `tag t${u.team ? 1 : 0}${me ? ' me' : ''}${st.sim.safe ? ' solo' : ''}`;
    t.innerHTML = `<em hidden></em><b></b><div class="hp"><i></i><s></s></div>${me ? '<div class="am"><i></i><i></i><i></i></div>' : ''}`; $('tags').append(t);
    this.el = { tok: t.children[0], name: t.children[1], hp: t.children[2].firstChild, arm: t.children[2].lastChild, am: me ? [...t.children[3].children] : null }; this.el.name.textContent = me ? '' : u.h.name; this.last = {}; this.dustT = 0; this.snap();
  }
  snap() { this.x = wx(this.u.x); this.z = wz(this.u.y); this.angle = Math.PI / 2 - this.u.face; }
  // 紅色弧線：剛剛是從哪個方向被打的
  hitFrom(ang) { const w = this.wedges[this.wedge++ % 3]; if (w) { w.userData.life = 1; w.rotation.y = -ang; } }
  remove() { for (const o of [this.m.root, this.ring, this.base, this.arrow, this.glow, this.bubble, ...this.wedges]) if (o) { this.st.scene.remove(o); o.material?.dispose(); } this.m.mat.dispose(); this.tag.remove(); }
  // 頭上冒出對話泡泡
  say(txt, ms = 1700) {
    const el = this.bub ||= this.tag.appendChild(document.createElement('q')); el.textContent = txt; el.getAnimations().forEach(a => a.cancel()); const T = s => `translateX(-50%) scale(${s})`;
    el.animate([{ opacity: 0, transform: T(.3) }, { opacity: 1, transform: T(1.12), offset: .07 }, { opacity: 1, transform: T(1), offset: .12 }, { opacity: 1, transform: T(1), offset: .88 }, { opacity: 0, transform: T(.8) }], { duration: ms, fill: 'forwards' }); this.m.squash = Math.max(this.m.squash, .12);
  }
  tagShake() { this.tag.animate([{ marginLeft: '-6px' }, { marginLeft: '6px' }, { marginLeft: '0' }], 160); }
  update(dt, k) {
    const u = this.u, st = this.st, sim = st.sim, my = st.me.team;
    this.x = wx(u.px + (u.x - u.px) * k); this.z = wz(u.py + (u.y - u.py) * k);
    const shown = this.shown = u.alive && sim.sees(my, u), L = this.last;
    for (const o of [this.m.root, this.ring, this.base, this.arrow, this.glow]) if (o) o.visible = shown;
    this.bubble.visible = shown && (u.shield > 0 || u.armor > 0);
    if (u.inSteam && shown) { const s = st.world.steamOf[(u.y | 0) * W + (u.x | 0)]; if (s >= 0) st.world.steam[s].want = 1; }
    for (const w of this.wedges) { w.userData.life = Math.max(0, w.userData.life - dt * 1.15); w.visible = shown && w.userData.life > 0; w.material.opacity = Math.min(1, w.userData.life * 1.6) * .9; }
    if (this.glad > 0) { this.glad -= dt; this.m.cheer = this.glad > 0 ? 1 : 0; }
    if (!shown) { if (!L.hide) { this.tag.style.display = 'none'; L.hide = true; } return; }
    if (L.hide) { this.tag.style.display = ''; L.hide = false; }
    this.angle += wrap(Math.PI / 2 - u.face - this.angle) * (1 - Math.exp(-(u.faceLock > 0 ? 30 : 14) * dt));
    const sp = Math.min(1, hyp(u.vx, u.vy) / 3); const l = u.leap, air = l ? Math.sin(Math.min(1, (l.t + k / 60) / l.dur) * Math.PI) * 2.7 : 0; this.m.root.position.set(this.x, air, this.z); this.m.spin.rotation.y = this.angle; if (u.stun > 0) this.m.tilt.rotation.z = Math.sin(st.fx.t * 22) * .16;
    this.m.pose(dt, sp); if (u.dash) this.m.tilt.rotation.x = .75; if (l) this.m.tilt.rotation.x = l.t / l.dur * TAU;
    if (sp > .5 && (this.dustT -= dt) < 0) { this.dustT = .16; st.fx.dust(this.x, this.z); }
    for (const o of [this.ring, this.base, this.glow, ...this.wedges]) o.position.set(this.x, .028, this.z);
    if (this.arrow) { this.arrow.position.set(this.x, .032, this.z); this.arrow.rotation.y = this.angle; }
    this.glow.material.opacity = u.super >= 1 && (this.me || u.team === my) ? .55 + Math.sin(st.fx.t * 6) * .35 : 0; this.bubble.position.set(this.x, .75 * this.k + air, this.z); this.puff = Math.max(0, this.puff - dt * 5);
    if (this.bubble.visible) { const soft = u.armor > 0; this.bubble.material.color.set(soft ? '#ffb9d6' : '#c9f4ff'); this.bubble.material.opacity = soft ? .34 + this.puff * .3 : .3; this.bubble.scale.setScalar(this.k * (1 + this.puff * .12)); }
    const [sx, sy] = st.screen(this.x, ({ tang: 2.05, cotton: 2.02, stool: 1.55 }[u.hero] || 1.78) * this.k + air, this.z); this.tag.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)${st.tagK}`;
    const hp = Math.max(0, u.hp / u.max), arm = Math.min(1, u.armor / u.max); if (arm !== L.arm) { L.arm = arm; this.el.arm.style.transform = `scaleX(${arm.toFixed(3)})`; } if (hp !== L.hp || u.hp !== L.raw) { L.raw = u.hp; L.hp = hp; this.el.hp.style.transform = `scaleX(${hp.toFixed(3)})`; if (this.me) this.el.name.textContent = Math.max(0, Math.round(u.hp)); this.tag.classList.toggle('low', hp < .34); }
    if (u.tokens !== L.tok) { L.tok = u.tokens; this.el.tok.hidden = !u.tokens; this.el.tok.textContent = u.tokens; }
    if (this.me) this.el.am.forEach((a, i) => { const q = clamp(u.ammo - i, 0, 1), w = q >= 1 ? 1 : Math.floor(q * 20) / 20; if (a._w !== w) { a._w = w; a.style.transform = `scaleX(${w})`; a.className = w >= 1 ? 'full' : ''; } });
  }
}
