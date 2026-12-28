// ============================================================
// 15c. 頒獎台：打完之後站上塑膠籃，最佳的人站中間；戰績圖也是拍這裡
// ============================================================
const LAYER = .43;      // 一層籃子有多高
const rbox = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };      // 圓角方框
class Podium {
  constructor(menu) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#173a40'); s.fog = new THREE.Fog('#173a40', 60, 120); this.menu = menu; this.t = 0; this.cast = []; this.win = true;
    const sky = this.sky = new THREE.HemisphereLight('#e2f4ff', '#c49a86', 1.75), sun = this.sun = new THREE.DirectionalLight('#fff0d2', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); sun.position.set(-7, 17, 8); s.add(sky, sun, sun.target);
    const wide = new THREE.PlaneGeometry(160, 72), uv = wide.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 3); this.floor = new THREE.Mesh(wide, new THREE.MeshLambertMaterial()); this.floor.rotation.x = -Math.PI / 2; this.floor.position.z = 28; this.floor.receiveShadow = true; s.add(this.floor);
    const k = new Kit(), at = []; for (let i = -4; i <= 4; i++) { stall(k, i * 3.5, -3.4, 0, i + 5, true); at.push([i * 3.5, -3.4, 0, (i + 9) * 3 % 20]); } for (let i = 0; i < 34; i++) curb(k, i - 16.5, -1.95, 1, .3, i);
    // 掛一排燈籠
    for (let i = -6; i <= 6; i++) { const x = i * 1.5, y = 4.35 - Math.cos(i * Math.PI) * .09; k.add(B.ball(.3, 14, 10), i % 2 ? '#ffb21c' : '#e23b2e', { x, y, z: -1.9, sy: .84 }).add(B.tube(.12, .12, .07, 12), '#1c2230', { x, y: y + .26, z: -1.9, flat: true }).add(B.tube(.12, .12, .07, 12), '#1c2230', { x, y: y - .26, z: -1.9, flat: true }).add(B.tube(.02, .02, .2, 5), '#ffd23f', { x, y: y - .38, z: -1.9, flat: true }); } k.add(B.tube(.02, .02, 22, 5), '#1c2230', { y: 4.66, z: -1.9, rz: Math.PI / 2, flat: true });
    s.add(k.mesh(toonMat(), INK_WALL), bulbs(at), Signs.mesh(at), new THREE.Mesh(menu.far.geometry, menu.far.material), new THREE.Points(menu.lights.geometry, menu.lights.material));
    const paper = new THREE.PlaneGeometry(.17, .11); this.bits = new THREE.InstancedMesh(paper, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 110); this.bits.frustumCulled = false; const R = makeRandom(8), c = new THREE.Color();
    this.fall = Array.from({ length: 110 }, (_, i) => { this.bits.setColorAt(i, c.set(['#ffd23f', '#fff3d6', '#ff6a4d', '#2e9dff', '#7fd08a', '#ff9ec4'][i % 6])); return { x: (R() - .5) * 9, z: -1.4 + R() * 3.4, y: R() * 6, v: 1 + R() * .9, a: R() * 6, w: 2 + R() * 4 }; }); s.add(this.bits); this.tiers = new THREE.Group(); s.add(this.tiers);
  }
  // 籃子前面的名牌
  plate(txt, x, y, gold) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '900 88px "Yeshi Round",sans-serif'; const w = Math.max(150, g.measureText(txt).width + 60); c.width = w; c.height = 124; g.font = '900 88px "Yeshi Round","PingFang TC",sans-serif'; g.fillStyle = '#1c2230'; rbox(g, 0, 0, w, 124, 26); g.fill(); g.fillStyle = gold ? '#ffd23f' : '#fff6e0'; rbox(g, 9, 9, w - 18, 106, 18); g.fill(); g.fillStyle = gold ? '#7a2016' : '#1c2230'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 66);
    const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(.34 * w / 124, .34), new THREE.MeshBasicMaterial({ map: t, transparent: true })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.position.set(x, y, .6); this.tiers.add(m);
  }
  // list 由左到右：{ hero, team, flavor, name, tag, layers }；floor 是剛剛那張地圖的地板
  load({ list, win, sad, floor }) {
    for (const p of this.cast) { this.scene.remove(p.m.root); p.m.mat.dispose(); } for (const m of [...this.tiers.children]) { this.tiers.remove(m); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } m.geometry.dispose(); }
    this.t = 0; this.win = win; this.bits.visible = false; this.sky.intensity = sad ? 1.15 : 1.75; this.sun.intensity = sad ? 1.35 : 2.1; this.floor.material.map = this.menu.ground(floor); this.floor.material.needsUpdate = true;
    const k = new Kit(), tones = ['#f6b92b', '#f2803a', '#f4ead2']; this.cast = list.map((p, i) => {
      const x = (i - (list.length - 1) / 2) * 1.62, top = p.layers * LAYER, m = new HeroModel(p.hero, p.team ? 1 : 0, p.flavor || 0);
      for (let q = 0; q < p.layers; q++) { const col = tones[(q + i) % 3], dark = new THREE.Color(col).multiplyScalar(.62), y = LAYER * (q + .5); k.add(B.box(1.44, .4, 1.12, .07, 1), col, { x, y }); for (const o of [-.48, -.16, .16, .48]) k.add(new THREE.BoxGeometry(.2, .15, .02), dark, { x: x + o, y: y + .02, z: .562, flat: true }); }
      m.root.position.set(x, top, 0); m.off = i * 1.3; m.sad = sad ? 1 : 0; m.root.visible = false; this.scene.add(m.root); const mid = i === (list.length >> 1); this.plate(p.name, x, top - .22, false); if (p.tag) this.plate(p.tag, x, top - .62, true); return { m, x, top, face: (1 - i) * .24 * (list.length > 1 ? 1 : 0), at: list.length === 1 ? .15 : mid ? .75 : i ? .42 : .18, mid };
    });
    this.tiers.add(k.mesh(toonMat(), INK_MAT));
  }
  // 一個一個跳上去；回傳剛剛落地的人，好放音效
  update(dt) {
    const was = this.t; this.t += dt; let landed = null; const q = World.m4 ||= new THREE.Matrix4(), e = Podium.e ||= new THREE.Euler(), r = Podium.q ||= new THREE.Quaternion(), v = Podium.v ||= new THREE.Vector3(), one = Podium.o ||= new THREE.Vector3(1, 1, 1);
    for (const p of this.cast) {
      const m = p.m, k = clamp((this.t - p.at) / .32, 0, 1); m.root.visible = this.t >= p.at; if (!m.root.visible) continue; if (was < p.at + .32 && this.t >= p.at + .32) { landed = p; m.squash = .32; if (this.win) m.cheer = 1; }
      m.root.position.y = p.top + (1 - k) * (1 - k) * 2.2; m.spin.rotation.y = p.face + (m.sad ? 0 : Math.sin(this.t * 1.3 + p.x) * .16); m.pose(dt, 0);
    }
    this.bits.visible = this.win && this.t > .9; if (!this.bits.visible) return landed;
    this.fall.forEach((b, i) => { const y = (b.y + 40 - (this.t - .9) * b.v) % 6; q.compose(v.set(b.x + Math.sin(this.t * 1.4 + b.a) * .25, y, b.z), r.setFromEuler(e.set(this.t * b.w, b.a, this.t * b.w * .6)), one); this.bits.setMatrixAt(i, q); }); this.bits.instanceMatrix.needsUpdate = true; return landed;
  }
}
