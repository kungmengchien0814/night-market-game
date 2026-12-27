
// ============================================================
// 14. 選單的夜市街景：八個角色各站在自己的攤位前
// ============================================================
function coneKit() {      // 三角錐：占位子必備
  const k = new Kit(); k.add(B.box(.8, .08, .8, .04, 1), '#e8562a', { y: .04 }).add(B.tube(.07, .3, .85, 18), '#ff6d3a', { y: .5 });
  k.add(B.tube(.165, .215, .2, 18), '#fff6e2', { y: .56, s: 1.03, flat: true }).add(B.tube(.1, .13, .11, 18), '#fff6e2', { y: .79, s: 1.05, flat: true }); return k;
}
class MenuSet {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#173a40'); s.fog = new THREE.Fog('#173a40', 60, 120); this.x = 0; this.floors = {};
    s.add(new THREE.HemisphereLight('#e2f4ff', '#c49a86', 1.75)); const sun = new THREE.DirectionalLight('#fff0d2', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 }); this.sun = sun; s.add(sun, sun.target);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 24), new THREE.MeshLambertMaterial()); this.floor.rotation.x = -Math.PI / 2; this.floor.position.z = 4; this.floor.receiveShadow = true; s.add(this.floor);
    const k = new Kit(), at = []; for (let i = -1; i <= HERO_IDS.length; i++) { stall(k, this.at(i), -2.4, 0, i + 1, true); at.push([this.at(i), -2.4, 0]); } for (let i = 0; i < 40; i++) curb(k, i - 20, -.96, 1, .3, i);
    s.add(k.mesh(toonMat(), INK_WALL), bulbs(at));
    // 遠處：大樓剪影、亮著的窗戶、朦朧的燈火
    const far = new Kit(), R = makeRandom(21), win = ['#7d8a62', '#a08a52', '#5d7f70'];
    for (let i = 0; i < 19; i++) { const w = 2.6 + R() * 2.4, h = 5 + R() * 6, x = -31 + i * 3.4, z = -14.3 - R() * 5; far.add(new THREE.BoxGeometry(w, h, 2), i % 2 ? '#1d484f' : '#1a4047', { x, y: h / 2, z, flat: true }); for (let y = .9; y < h - .4; y += .72) for (let q = -w / 2 + .4; q < w / 2 - .25; q += .55) if (R() < .42) far.add(new THREE.PlaneGeometry(.2, .3), win[R() * 3 | 0], { x: x + q, y, z: z + 1.02, flat: true }); }
    s.add(new THREE.Mesh(far.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
    const bk = [], bc = []; for (let i = 0; i < 60; i++) { bk.push(-26 + R() * 52, .8 + R() * 3.4, -6.3 - R() * 6); _bk.set(['#ffb648', '#ff7a4a', '#ffe08a', '#5fd0c0'][R() * 4 | 0]).multiplyScalar(.5 + R() * .5); bc.push(_bk.r, _bk.g, _bk.b); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bk, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 64; const dg = dot.getContext('2d'); dg.fillStyle = 'rgba(255,255,255,.55)'; dg.beginPath(); dg.arc(32, 32, 27, 0, TAU); dg.fill(); dg.strokeStyle = 'rgba(255,255,255,.9)'; dg.lineWidth = 3; dg.stroke();
    s.add(new THREE.Points(bg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 1.25, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    // 角色與塑膠凳
    const g = stool(new Kit(), 0, 0, 1.36, .12).geo(); this.actors = HERO_IDS.map((id, i) => { const c = new THREE.Mesh(g, toonMat()); c.castShadow = c.receiveShadow = true; c.add(new THREE.Mesh(g, INK_MAT)); c.position.x = this.at(i); const m = new HeroModel(id, 0); m.root.position.set(this.at(i), .82, 0); s.add(c, m.root); return m; });
    // 腳邊的小道具，跟著選的模式換
    const kits = shotKits(), mt = toonMat(); this.props = { token: [kits.coin, 2.1, .62], ball: [meatballKit(), 1.25, .43], zone: [coneKit(), .92, 0], solo: [kits.chili, 1.75, .66] };
    for (const m in this.props) { const [q, sc, y] = this.props[m], o = q.mesh(mt); o.scale.setScalar(sc); o.visible = false; s.add(o); this.props[m] = { o, y, sc }; }
    this.hop = 0; this.setPlace(ALL_MAPS[0]);
  }
  at(i) { return (i - (HERO_IDS.length - 1) / 2) * 3.5; }
  wear(i, flavor) {      // 換口味
    const old = this.actors[i]; if ((old.flavor || 0) === flavor) return; const m = new HeroModel(HERO_IDS[i], 0, flavor); m.flavor = flavor; m.root.position.copy(old.root.position); this.scene.remove(old.root); old.mat.dispose(); this.scene.add(m.root); this.actors[i] = m;
  }
  setPlace(map) {        // 換場地：地板跟著換
    this.mode = map.mode; this.hop = 1;
    this.floor.material.map = this.floors[map.floor] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 480; const keep = [W, H]; useSize(8, 8); FLOORS[map.floor](c.getContext('2d'), 60, makeRandom(5)); useSize(...keep); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3); t.anisotropy = 4; return t; })();
    this.floor.material.needsUpdate = true;
  }
  update(dt, pick) {
    const t = performance.now() / 1000; this.x += (this.at(pick) - this.x) * (1 - Math.exp(-7 * dt)); this.hop = Math.max(0, this.hop - dt * 2.4);
    this.actors.forEach((m, i) => { m.root.visible = Math.abs(this.x - this.at(i)) < 5; if (!m.root.visible) return; m.spin.rotation.y = i === pick ? Math.sin(t / 1.4) * .45 : 0; m.pose(dt, 0); });
    for (const m in this.props) { const p = this.props[m]; p.o.visible = m === this.mode; if (!p.o.visible) continue; const b = Math.sin(this.hop * Math.PI) * .35; p.o.position.set(this.x + 1.02, p.y + b + (m === 'zone' ? 0 : Math.abs(Math.sin(t * 2.2)) * .08), .62); p.o.rotation.set(m === 'token' || m === 'solo' ? -.1 : 0, m === 'zone' ? .3 : t * .9, 0); }
    this.sun.target.position.set(this.x, 0, 0); this.sun.position.set(this.x - 7, 17, 8);
  }
}
