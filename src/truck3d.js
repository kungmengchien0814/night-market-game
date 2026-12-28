// ============================================================
// 13b. 垃圾車的樣子：黃色車身、車頂喇叭、輪流閃的警示燈，還有路面上會動的箭頭
// ============================================================
// 每張有馬路的地圖都是兩條：[中線在第幾格, 車子往哪邊開]
const roads = map => map.road ? [[map.road, 1], [H - map.road, -1]] : [];

function truckKit() {      // 車頭朝 +x
  const k = new Kit(), skin = '#ffc62e', deep = '#e89a1a', dark = '#2b3244', glass = '#a9e2f2', steel = '#cbd6da', P2 = Math.PI / 2;
  k.add(B.box(3.3, .2, 1.3, .05, 1), dark, { y: .42 });
  for (const x of [1.12, -.5, -1.14]) for (const z of [-.7, .7]) k.add(B.tube(.33, .33, .28, 18), '#262c3b', { x, y: .33, z, rx: P2 }).add(B.tube(.17, .17, .3, 12), steel, { x, y: .33, z, rx: P2, flat: true });
  // 車頭：大擋風玻璃、圓車燈、保險桿
  k.add(B.box(1.04, 1.12, 1.66, .17, 3), skin, { x: 1.2, y: 1.04 }).add(B.box(.07, .46, 1.32, .03, 1), glass, { x: 1.7, y: 1.27, flat: true }).add(B.box(.7, .06, 1.2, .03, 1), glass, { x: 1.3, y: 1.585, flat: true });
  for (const s of [-1, 1]) k.add(B.box(.5, .4, .04, .02, 1), glass, { x: 1.28, y: 1.28, z: s * .83, flat: true }).add(B.tube(.13, .13, .08, 14), '#fff6cf', { x: 1.72, y: .8, z: s * .52, rz: P2 }).add(B.box(.05, .24, .16, .03, 1), dark, { x: 1.62, y: 1.32, z: s * .97 });
  k.add(B.box(.16, .2, 1.72, .06, 1), steel, { x: 1.74, y: .5 }).add(B.box(.06, .1, .5, .02, 1), dark, { x: 1.725, y: .82, flat: true });
  // 車斗：一節一節的鋼板，車尾是裝垃圾的大嘴
  k.add(B.box(2.02, 1.42, 1.78, .16, 3), skin, { x: -.42, y: 1.26 }); for (const x of [-1.12, -.62, .18]) k.add(B.box(.1, 1.46, 1.84, .05, 1), deep, { x, y: 1.26 });
  k.add(B.box(1.5, .05, 1.1, .02, 1), '#ffdb74', { x: -.42, y: 1.975, flat: true }).add(B.box(.62, 1.16, 1.64, .2, 3), '#4b8f6d', { x: -1.5, y: 1.08 }).add(B.box(.1, .5, 1.24, .05, 1), dark, { x: -1.8, y: .98, flat: true });
  for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(.02, .16, .2), i % 2 ? '#1c2230' : '#ffd23f', { x: -1.822, y: .58, z: -.62 + i * .248, flat: true });
  for (const [x, y, z, r, c] of [[-1.58, 1.7, .3, .24, '#5aa9d6'], [-1.5, 1.72, -.22, .27, '#f3f0e6'], [-1.68, 1.62, -.52, .18, '#f28ab2']]) k.add(B.ball(r, 10, 8), c, { x, y, z, sy: .85 }).add(B.cone(r * .3, r * .5, 7), c, { x, y: y + r * .95, z });      // 露出來的垃圾袋
  // 車頂：喇叭和警示燈座
  k.add(B.box(.34, .1, 1.1, .04, 1), dark, { x: 1.02, y: 1.64 }); for (const s of [-1, 1]) k.add(B.cone(.2, .34, 14), '#f3f0e6', { x: 1.3, y: 1.82, z: s * .24, rz: P2 }).add(B.tube(.06, .06, .16, 8), '#8d99a6', { x: 1.08, y: 1.82, z: s * .24, rz: P2 });
  for (const s of [-1, 1]) k.add(B.tube(.12, .13, .2, 12), '#ff9d2e', { x: .98, y: 1.78, z: s * .54 }); k.add(B.tube(.1, .11, .16, 12), '#ff9d2e', { x: -1.3, y: 2.04 }); return k;
}
class TruckView {
  constructor(scene) {
    const g = this.g = new THREE.Group(), body = this.body = truckKit().mesh(toonMat(), INK_WALL); scene.add(g); g.add(body); this.t = 0; this.x = 0; this.gone = true;
    // 車身兩側的字
    const c = document.createElement('canvas'), t = this.tex = new THREE.CanvasTexture(c); c.width = 384; c.height = 144; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.paint = () => { const q = c.getContext('2d'); q.fillStyle = '#4b8f6d'; q.fillRect(0, 0, 384, 144); q.strokeStyle = '#fff6e0'; q.lineWidth = 6; q.strokeRect(9, 9, 366, 126); q.fillStyle = '#fff6e0'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `108px ${FONT_SIGN}`; q.fillText('垃圾車', 192, 77); t.needsUpdate = true; }; t.paint();
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .51), new THREE.MeshBasicMaterial({ map: t })); m.position.set(-.22, 1.24, s * .935); if (s < 0) m.rotation.y = Math.PI; body.add(m); }
    // 警示燈的光暈、車燈照在地上的光
    const glow = (x, y, z, size, color) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.scale.setScalar(size); g.add(m); return m; };
    this.lamps = [glow(.98, 1.85, -.54, 1.7, '#ffb347'), glow(.98, 1.85, .54, 1.7, '#ffb347'), glow(-1.3, 2.1, 0, 1.4, '#ffb347')];
    const b = document.createElement('canvas'), bg = b.getContext('2d'); b.width = 128; b.height = 96; const lg = bg.createLinearGradient(0, 0, 128, 0); lg.addColorStop(0, 'rgba(255,236,170,.75)'); lg.addColorStop(1, 'rgba(255,236,170,0)'); bg.fillStyle = lg; bg.beginPath(); bg.moveTo(0, 26); bg.lineTo(128, 0); bg.lineTo(128, 96); bg.lineTo(0, 70); bg.fill();
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(b), color: '#ffdf9a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.set(3.45, .05, 0); beam.renderOrder = 1; g.add(beam);
    // 車子要來的時候，那條馬路會亮起往前跑的箭頭
    const l = document.createElement('canvas'), h = l.getContext('2d'); l.width = 128; l.height = 128; h.lineWidth = 20; h.strokeStyle = '#fff'; h.lineJoin = 'miter'; for (const x of [-64, 0, 64, 128]) { h.beginPath(); h.moveTo(x + 10, 20); h.lineTo(x + 48, 64); h.lineTo(x + 10, 108); h.stroke(); } h.fillStyle = '#fff'; h.fillRect(0, 0, 128, 8); h.fillRect(0, 120, 128, 8);
    this.arrows = new THREE.CanvasTexture(l); this.arrows.wrapS = THREE.RepeatWrapping; this.arrows.anisotropy = 4; this.lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.arrows, color: '#ffd23f', transparent: true, depthWrite: false })); this.lane.renderOrder = 1; scene.add(this.lane); this.hide();
  }
  hide() { this.g.visible = this.lane.visible = false; this.gone = true; }
  load() { this.hide(); this.warm = 2; this.lane.scale.x = W + 1; this.arrows.repeat.x = (W + 1) / 1.9; }
  // 開場前從很遠的地方開過來，離場之後再開一小段才不見
  update(dt, k, sim, focus) {
    if (this.warm > 0) { this.warm--; this.g.visible = this.lane.visible = true; this.g.position.set(focus.x, 0, focus.z); this.lane.position.set(0, .03, focus.z); return; }      // 布簾還遮著的時候先畫一次，車子第一次出現才不會頓一下
    const q = sim.truck, live = sim.phase === 'play', far = W / 2 + 12; this.t += dt; this.lane.visible = live && (q.soon || q.on);
    if (live && (q.on || q.soon)) { this.gone = false; this.dir = q.dir; this.y = q.y; this.x = wx(q.on ? q.px + (q.x - q.px) * k : q.x - q.dir * TRUCK.speed * Math.max(0, q.wait)); } else if (!this.gone) { this.x += this.dir * TRUCK.speed * dt * (live ? 1 : .4); if (Math.abs(this.x) > far) this.gone = true; }
    const g = this.g; g.visible = !this.gone && Math.abs(this.x) < far; if (this.lane.visible) { const blink = .5 + .5 * Math.sin(this.t * (q.on ? 16 : 9)); this.lane.position.set(0, .03, wz(q.y)); this.lane.rotation.y = q.dir > 0 ? 0 : Math.PI; this.lane.material.opacity = .22 + blink * .42; this.arrows.offset.x = -this.t * 2.2 % 1; } if (!g.visible) return;
    g.position.set(this.x, 0, wz(this.y)); g.rotation.y = this.dir > 0 ? 0 : Math.PI; const b = Math.sin(this.t * 31); this.body.position.y = Math.abs(b) * .035; this.body.rotation.z = Math.sin(this.t * 13) * .008;
    this.lamps.forEach((m, i) => { m.material.opacity = Math.max(.08, Math.sin(this.t * 11 + (i === 1 ? Math.PI : i * .9))); });
  }
}
