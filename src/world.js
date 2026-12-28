
// ============================================================
// 12. 夜市場景：籃子、餐車、蒸氣、四周的攤位
// ============================================================
const SIGNS = [
  ['珍珠奶茶', '#fff3d6', '#8a4b2a'], ['糖葫蘆', '#fff3d6', '#d9362b'], ['臭豆腐', '#d9362b', '#ffe066'], ['大腸包小腸', '#ffd23f', '#b3261e'],
  ['芒果冰', '#ffb21c', '#ffffff'], ['地瓜球', '#7a4aa8', '#ffe066'], ['烤玉米', '#3f8f4a', '#ffe066'], ['棉花糖', '#ff9ec4', '#ffffff'],
  ['蚵仔煎', '#1f6f78', '#fff3d6'], ['鹽酥雞', '#d9362b', '#ffffff'], ['烤香腸', '#8d2320', '#ffe066'], ['射氣球', '#fff3d6', '#1f6f78'],
  ['撈金魚', '#e8623a', '#fff3d6'], ['套圈圈', '#ffd23f', '#1f6f78'], ['木瓜牛奶', '#f28a4b', '#ffffff'], ['車輪餅', '#fff3d6', '#8a4b2a'],
  ['藥燉排骨', '#3a2a22', '#ffd23f'], ['彈珠台', '#1f6f78', '#ffe066'], ['炸雞排', '#ffd23f', '#b3261e'], ['豆花', '#fff3d6', '#1f6f78']];

// ---- 場內障礙物 ----
const CRATE_COLORS = ['#f6b92b', '#f2803a', '#f4ead2'];
function crateKit(color) {
  const k = new Kit(), dark = new THREE.Color(color).multiplyScalar(.62), deep = new THREE.Color(color).multiplyScalar(.36);
  for (const y of [.23, .66]) {
    k.add(B.box(.94, .4, .94, .06, 1), color, { y });
    for (let s = 0; s < 4; s++) for (const o of [-.27, 0, .27]) { const a = s * Math.PI / 2; k.add(new THREE.BoxGeometry(.18, .17, .02), dark, { x: Math.sin(a) * .47 + Math.cos(a) * o, z: Math.cos(a) * .47 - Math.sin(a) * o, y: y + .02, ry: a, flat: true }); }
  }
  k.add(new THREE.BoxGeometry(.76, .02, .76), deep, { y: .865, flat: true });
  for (let i = 0; i < 9; i++) k.add(B.tube(.085, .095, .1, 8), i % 4 === 1 ? '#e0452f' : '#3f8f5a', { x: (i % 3 - 1) * .24, z: ((i / 3 | 0) - 1) * .24, y: .9, flat: true });
  return k;
}
function cartKit(kind) {
  const k = new Kit();
  k.add(B.box(.98, .7, .98, .05, 1), '#d5e0e2', { y: .37 });
  for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) { const a = s * Math.PI / 2, o = -.33 + i * .22; k.add(new THREE.BoxGeometry(.22, .42, .015), i % 2 ? '#fff6e2' : '#d9362b', { x: Math.sin(a) * .492 + Math.cos(a) * o, z: Math.cos(a) * .492 - Math.sin(a) * o, y: .34, ry: a, flat: true }); }
  k.add(B.box(1, .07, 1, .025, 1), '#f3f8f8', { y: .74 });
  if (kind) { // 蒸籠
    for (let i = 0; i < 2; i++) k.add(B.tube(.37, .37, .17, 18), '#d8a75c', { y: .87 + i * .18 }).add(B.ring(.37, .028, TAU, 18, 5), '#a8763a', { y: .8 + i * .18, rx: Math.PI / 2, flat: true });
    k.add(B.tube(.33, .38, .07, 18), '#efc988', { y: 1.17 }).add(B.ring(.09, .025, Math.PI, 8, 5), '#8d5e2a', { y: 1.2, flat: true });
  } else {    // 滷湯鍋
    k.add(B.tube(.37, .34, .34, 18), '#8f9ea4', { y: .94 }).add(B.ring(.37, .035, TAU, 18, 6), '#e6eeee', { y: 1.11, rx: Math.PI / 2 }).add(B.tube(.33, .33, .03, 18), '#8a4b24', { y: 1.08, flat: true });
    for (const [x, z, c] of [[.12, .1, '#e8b26a'], [-.13, .04, '#5b2d1b'], [.02, -.15, '#f3dca6'], [-.08, .2, '#e8b26a']]) k.add(B.box(.13, .06, .13, .02, 1), c, { x, z, y: 1.1, ry: x * 9, flat: true });
  }
  return k;
}
function tableKit() {
  const k = new Kit();
  k.add(B.box(.97, .07, .97, .03, 1), '#fbf3e0', { y: .42 }).add(new THREE.BoxGeometry(.7, .01, .7), '#e8d9b8', { y: .459, flat: true });
  for (const x of [-.36, .36]) for (const z of [-.36, .36]) k.add(B.tube(.035, .035, .4, 6), '#9fb1b3', { x, z, y: .2 });
  k.add(B.tube(.17, .1, .11, 14), '#d9362b', { x: -.12, z: .06, y: .51 }).add(B.tube(.145, .145, .02, 14), '#f3dca6', { x: -.12, z: .06, y: .562, flat: true });
  k.add(B.tube(.016, .016, .4, 5), '#c98a4a', { x: .22, z: .1, y: .48, rx: Math.PI / 2, ry: .4, flat: true }).add(B.tube(.016, .016, .4, 5), '#c98a4a', { x: .28, z: .08, y: .48, rx: Math.PI / 2, ry: .3, flat: true });
  return k;
}
function boxKit() {
  const k = new Kit(); k.add(B.box(.9, .74, .9, .05, 1), '#b9773a', { y: .39 });
  for (const y of [.2, .56]) k.add(B.box(.95, .1, .95, .03, 1), '#8d5526', { y }); for (const x of [-.4, .4]) for (const z of [-.4, .4]) k.add(B.box(.14, .8, .14, .03, 1), '#8d5526', { x, z, y: .4 });
  k.add(new THREE.BoxGeometry(.7, .02, .7), '#d99b56', { y: .775, flat: true }).add(B.pill(.1, .2, 9), '#e0302b', { x: -.06, y: .84, rz: 1.2, ry: .5 }).add(B.cone(.1, .3, 9), '#e0302b', { x: .16, y: .83, z: -.09, rz: -1.35, ry: .5 }).add(B.tube(.03, .04, .14, 6), '#4fae4b', { x: -.24, y: .86, z: .1, rz: 1.1, ry: .5 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.add(new THREE.BoxGeometry(.32, .22, .02), '#fff3d6', { x: Math.sin(a) * .46, z: Math.cos(a) * .46, y: .38, ry: a, flat: true }).add(new THREE.BoxGeometry(.2, .07, .03), '#e0302b', { x: Math.sin(a) * .462, z: Math.cos(a) * .462, y: .38, ry: a, rz: .5, flat: true }); }
  return k;
}
function machineKit() {
  const k = new Kit();
  k.add(B.tube(.52, .56, .1, 24), '#8d1f1a', { y: .05 }).add(B.tube(.42, .5, .5, 24), '#e23b2e', { y: .34 }).add(B.ring(.44, .05, TAU, 24, 7), '#ffd23f', { y: .61, rx: Math.PI / 2 });
  k.add(B.box(.3, .24, .1, .03), '#fff3d6', { y: .34, z: .44 }).add(B.tube(.085, .085, .1, 12), '#ffd23f', { y: .39, z: .5, rx: Math.PI / 2 }).add(B.box(.17, .06, .06, .01, 1), '#5b1512', { y: .27, z: .49, flat: true });
  k.add(B.ball(.47, 22, 14), '#d6f1f5', { y: 1.0 });
  const cs = ['#ffd23f', '#ff7a4a', '#fff3d6', '#5cc6a8', '#f2a0b8'], R = makeRandom(9);
  for (let i = 0; i < 26; i++) { const a = R() * TAU, h = -.38 + R() * .52, r = Math.sqrt(.47 * .47 - h * h) * .9; k.add(B.ball(.088, 8, 6), cs[i % 5], { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 1 + h, flat: true }); }
  k.add(B.dome(.3, 18, 6), '#e23b2e', { y: 1.38, sy: .5 }).add(B.ball(.1, 10, 8), '#ffd23f', { y: 1.57 }); shine(k, -.2, 1.22, .36, 1.6);
  return k;
}

// ---- 場外攤位：全部黏成一個模型 ----
function stall(k, x, z, ry, i, fine) {
  const s = Math.sin(ry), c = Math.cos(ry), R = makeRandom(i * 31 + 7);
  const at = (lx, ly, lz, t = {}) => ({ ...t, x: x + lx * c + lz * s, z: z - lx * s + lz * c, y: ly, ry: ry + (t.ry || 0) });
  const [a, b] = [['#d9362b', '#fff6e2'], ['#ffd23f', '#fff6e2'], ['#1f7f86', '#fff6e2'], ['#f28a4b', '#fff6e2']][i % 4];
  k.add(new THREE.BoxGeometry(2.9, .85, 1.1), ['#d5e0e2', '#e8c48a', '#c9553f'][i % 3], at(0, .42, .1)).add(new THREE.BoxGeometry(3, .08, 1.25), '#fbf3e0', at(0, .88, .1));
  for (const lx of [-1.42, 1.42]) k.add(new THREE.BoxGeometry(.09, 2.5, .09), '#e8eded', at(lx, 1.25, .55)).add(new THREE.BoxGeometry(.09, 2.5, .09), '#e8eded', at(lx, 1.25, -.6));
  for (let j = 0; j < 7; j++) { const lx = -1.35 + j * .45, col = j % 2 ? b : a; k.add(new THREE.BoxGeometry(.45, .05, 1.75), col, at(lx, 2.52, .05, { rx: .26 })); k.add(B.tube(.225, .225, .05, fine ? 20 : 8), col, at(lx, 2.27, .9, { rx: Math.PI / 2 })); }
  // 檯面上的食物
  for (let j = 0; j < 4; j++) {
    const lx = -1.05 + j * .7, q = R() * 4 | 0;
    if (q === 0) k.add(B.tube(.26, .22, .22, 12), '#9aa8ac', at(lx, 1.03, .15)).add(B.tube(.22, .22, .03, 12), '#c9722f', at(lx, 1.14, .15));
    else if (q === 1) for (let n = 0; n < 2; n++) k.add(B.tube(.25, .25, .13, 12), '#d8a75c', at(lx, .99 + n * .14, .15));
    else if (q === 2) for (let n = 0; n < 5; n++) k.add(B.ball(.1, 7, 5), ['#e23b2e', '#ffb21c', '#8dc152'][R() * 3 | 0], at(lx - .15 + (n % 3) * .15, 1 + (n / 3 | 0) * .1, .1 + (n % 2) * .15));
    else k.add(B.box(.42, .1, .42, .02, 1), '#fff6e2', at(lx, .97, .15)).add(B.pill(.06, .2, 6), '#b63f2b', at(lx - .08, 1.05, .15, { rx: Math.PI / 2 })).add(B.pill(.06, .2, 6), '#b63f2b', at(lx + .08, 1.05, .15, { rx: Math.PI / 2 }));
  }
}

// 夜市必備：紅色塑膠凳與折疊圓桌
function stool(k, x, z, s = 1, ry = 0) {
  const S = Math.sin(ry), C = Math.cos(ry), at = (lx, y, lz, t = {}) => ({ ...t, x: x + (lx * C + lz * S) * s, y: y * s, z: z + (-lx * S + lz * C) * s, s, ry: ry + (t.ry || 0) });
  k.add(B.box(.7, .06, .7, .025, 1), '#d3342a', at(0, .51, 0)).add(B.box(.64, .09, .64, .04, 1), '#ff5a48', at(0, .555, 0)).add(B.tube(.085, .085, .012, 12), '#8d1f1a', at(0, .602, 0, { flat: true }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(B.box(.13, .52, .13, .03, 1), '#e23b2e', at(a * .3, .25, b * .3, { rx: -b * .11, rz: a * .11 }));
  for (const a of [-1, 1]) k.add(B.box(.54, .07, .06, .02, 1), '#c92f25', at(0, .22, a * .31)).add(B.box(.06, .07, .54, .02, 1), '#c92f25', at(a * .31, .22, 0));
  return k;
}
function diningSet(k, x, z) {
  k.add(B.tube(.06, .3, .6, 10), '#8fa2a6', { x, z, y: .3 }).add(B.tube(.92, .92, .07, 26), '#e3ecec', { x, z, y: .64 }).add(B.tube(.8, .8, .01, 26), '#f4e3c4', { x, z, y: .681, flat: true });
  k.add(B.tube(.24, .14, .15, 14), '#d9362b', { x: x - .25, z: z + .18, y: .75 }).add(B.tube(.2, .2, .02, 14), '#f3dca6', { x: x - .25, z: z + .18, y: .82, flat: true });
  k.add(B.tube(.3, .3, .03, 16), '#fffaf0', { x: x + .3, z: z - .1, y: .7 }).add(B.box(.16, .12, .16, .03, 1), '#c78336', { x: x + .24, z: z - .06, y: .77 }).add(B.box(.16, .12, .16, .03, 1), '#c78336', { x: x + .4, z: z - .14, y: .77, ry: .5 });
  k.add(B.tube(.085, .1, .3, 10), '#3f8f5a', { x: x - .1, z: z - .42, y: .83 }).add(B.tube(.035, .06, .15, 8), '#3f8f5a', { x: x - .1, z: z - .42, y: 1.04 });
  for (const a of [.4, 1.9, 3.5, 5.1]) stool(k, x + Math.sin(a) * 1.42, z + Math.cos(a) * 1.42, .92, a);
}

const _bk = new THREE.Color(), softDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,225,140,.85)'); r.addColorStop(.35, 'rgba(255,190,90,.28)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();

// 蒸氣的顏色和描邊：跟著地板走，不要比角色還搶眼
const STEAM_TONE = { terrazzo: ['#b3d6cd', '#3f7f7b'], turf: ['#bcd9b0', '#417a50'], tile: ['#efe5cd', '#97845c'], asphalt: ['#adb9d8', '#4a5784'] };

// 招牌：二十塊畫在同一張圖上，每個攤位貼其中一塊
const Signs = {
  init() { const c = this.canvas = document.createElement('canvas'); c.width = 2048; c.height = 800; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mat = new THREE.MeshBasicMaterial({ map: this.tex, side: THREE.DoubleSide }); this.draw(); },
  draw() {
    const g = this.canvas.getContext('2d');
    SIGNS.forEach(([txt, bg, fg], i) => {
      const x = i % 4 * 512, y = (i / 4 | 0) * 160; g.fillStyle = '#1c2230'; g.fillRect(x, y, 512, 160); g.fillStyle = bg; g.fillRect(x + 9, y + 9, 494, 142); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 20, y + 20, 472, 120);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `104px ${FONT_SIGN}`; const w = g.measureText(txt).width, q = Math.min(1.25, 440 / w); g.save(); g.translate(x + 256, y + 84); g.scale(q, 1); g.fillText(txt, 0, 0); g.restore();
    }); this.tex.needsUpdate = true;
  },
  mesh(list) {        // list: [x, z, 轉向, 第幾塊]
    const pos = [], uv = [], idx = [];
    for (const [x, z, ry, i] of list) { const s = i % 20, u0 = (s % 4) / 4, v1 = 1 - (s / 4 | 0) / 5, S = Math.sin(ry), C = Math.cos(ry), b = pos.length / 3; for (const [lx, ly, lz, u, v] of [[-1.3, 2.62, .72, u0, v1 - .2], [1.3, 2.62, .72, u0 + .25, v1 - .2], [1.3, 3.42, .5, u0 + .25, v1], [-1.3, 3.42, .5, u0, v1]]) { pos.push(x + lx * C + lz * S, ly, z - lx * S + lz * C); uv.push(u, v); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return new THREE.Mesh(g, this.mat);
  }
};
function bulbs(list) {
  const pts = [], q = new THREE.Matrix4(), g = new THREE.Group(); for (const [x, z, ry] of list) for (const lx of [-1.2, -.4, .4, 1.2]) pts.push([x + lx * Math.cos(ry) + .98 * Math.sin(ry), 2.1, z - lx * Math.sin(ry) + .98 * Math.cos(ry)]);
  const m = new THREE.InstancedMesh(B.ball(.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff4cc' }), pts.length); pts.forEach((p, i) => m.setMatrixAt(i, q.makeTranslation(...p)));
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.add(m, new THREE.Points(gg, new THREE.PointsMaterial({ map: softDot(), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); return g;
}
const cone = (k, x, z, s = 1) => k.add(B.box(.8, .08, .8, .04, 1), '#e8562a', { x, z, s, y: .04 * s }).add(B.tube(.07, .3, .85, 18), '#ff6d3a', { x, z, s, y: .5 * s }).add(B.tube(.165, .215, .2, 18), '#fff6e2', { x, z, y: .56 * s, s: 1.03 * s, flat: true }).add(B.tube(.1, .13, .11, 18), '#fff6e2', { x, z, y: .79 * s, s: 1.05 * s, flat: true });      // 三角錐
const curb = (k, x, z, w, d, i) => k.add(new THREE.BoxGeometry(w, .24, d), i % 2 ? '#fff3d6' : '#d9362b', { x, y: .1, z });

class World {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.rings = {}; this.wall = {}; this.steam = []; this.spots = []; this.letters = [];
    const out = new THREE.Mesh(new THREE.PlaneGeometry(90, 100), new THREE.MeshLambertMaterial({ color: '#234a50' })); out.rotation.x = -Math.PI / 2; out.position.y = -.02; scene.add(out);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial()); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; scene.add(this.floor);
    scene.add(new THREE.HemisphereLight('#e2f4ff', '#c49a86', 1.75));
    const sun = this.sun = new THREE.DirectionalLight('#fff0d2', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -15, near: 1, far: 50 }); scene.add(sun, sun.target);
    this.machine = machineKit().mesh(toonMat()); scene.add(this.machine); this.machineHop = 0; this.crowd = new Crowd(scene); this.stalls = {};
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.smoke = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: '#41343f', transparent: true, opacity: .56, depthWrite: false })); m.renderOrder = 1; m.visible = false; scene.add(m); return m; });
  }

  // 換地圖：地板、圍一圈攤位、牆、湯鍋、圈圈、油煙
  load(map, grid) {
    this.map = map; this.floor.material.map?.dispose(); this.floor.material.map = paintFloor(map); this.floor.material.needsUpdate = true; this.floor.scale.set(W, H, 1);
    const key = W + 'x' + H + (map.road ? 'r' : ''); for (const k in this.rings) this.rings[k].visible = false; (this.rings[key] ||= this.buildRing(key, roads(map).map(r => wz(r[0])))).visible = true;
    if (map.road) (this.truck ||= new TruckView(this.scene)).load(); else this.truck?.hide(); this.crowd.seat(map, this.stalls[key], this.tables(), key); this.buildWalls(grid); this.machine.visible = map.mode === 'token'; this.machine.scale.setScalar(1);
    if (map.mode === 'ball' && !this.goals) this.buildGoals(); if (this.goals) this.goals.visible = map.mode === 'ball'; if (this.midTable) this.midTable.visible = map.mode !== 'ball' && W < 20;
    for (const m of this.letters) { this.scene.remove(m); m.tex.dispose(); m.geometry.dispose(); m.material.dispose(); }
    this.letters = map.mode === 'drill' ? [this.letter('試吃區', W / 2, 24.9, 1.55, '#fff3d6', .55)] : [...(map.spots || []).map(([x, y, r]) => this.letter('攤', x, y + .05, r * 1.15, '#2a2f3d', .72)), ...roads(map).map(([y]) => this.letter('慢', W / 2, y + .03, 1.45, '#fff3d6', .6))];
    for (const s of this.spots) { this.scene.remove(s.disc, s.ring); s.disc.material.dispose(); s.ring.material.dispose(); } this.spots = (map.spots || []).map(([x, y, r]) => { const mk = (g, o) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: o, depthWrite: false })); m.position.set(wx(x), .035, wz(y)); m.scale.set(r, 1, r); m.renderOrder = 1; this.scene.add(m); return m; }; return { disc: mk(World.dg ||= new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2), .12), ring: mk(World.rg ||= new THREE.RingGeometry(.93, 1.02, 56).rotateX(-Math.PI / 2), .9) }; });
    for (const m of this.smoke) m.visible = false;
  }
  // 下方座位區的圓桌：[x, z, 是不是中間那桌]
  tables() { return (W < 20 ? [-6.2, -.4, 5.6] : [-10, -3.6, 3.4, 9.8]).map(x => [x, H / 2 + 2.5, x === -.4]); }
  // road：馬路在哪幾個 z；攤位要讓出路口
  buildRing(key, road) {        // 分成一段一段，鏡頭沒照到的就不用畫
    const parts = {}, part = (side, z, x = 0) => (parts[side + (side === 'T' || side === 'B' ? x < 0 ? 0 : 1 : Math.floor((z / H + .5) * 2.999))] ||= new Kit()), g = new THREE.Group(), at = [];
    let i = 0; const add = (k, x, z, ry) => { stall(k, x, z, ry, i); at.push([x, z, ry, i * 7 % 20]); i++; }, n = Math.ceil(W / 3.5), m = Math.floor((H - 2.5) / 3.65) + 1;
    for (let a = 0; a < n; a++) { const x = (a - (n - 1) / 2) * 3.5; add(part('T', 0, x), x, -H / 2 - 1.6, 0); }
    const cut = [...road].sort((a, b) => a - b), gate = z => road.some(r => Math.abs(z - r) < 1.1), rows = [];
    if (cut.length) [-H / 2 + .3, ...cut.flatMap(z => [z - 1.25, z + 1.25]), H / 2 - .4].forEach((a, j, L) => { if (j % 2) return; const b = L[j + 1], c = Math.floor((b - a) / 3.15); for (let q = 0; q < c; q++) rows.push(a + (b - a) / c * (q + .5)); }); else for (let a = 0; a < m; a++) rows.push(-H / 2 + 2.5 + a * 3.65);
    for (const z of rows) { add(part('L', z), -W / 2 - 1.7, z, Math.PI / 2); add(part('R', z), W / 2 + 1.7, z, -Math.PI / 2); }
    for (const z of road) for (const s of [-1, 1]) { const k = part(s < 0 ? 'L' : 'R', z); k.add(new THREE.BoxGeometry(9, .02, 2), '#46527c', { x: s * (W / 2 + 4.5), z, flat: true }); for (let q = 0; q < 4; q++) k.add(new THREE.BoxGeometry(.9, .02, .14), '#fff3d6', { x: s * (W / 2 + 1.1 + q * 1.9), y: .008, z, flat: true }); for (const e of [-1.22, 1.22]) cone(k, s * (W / 2 + .62), z + e, .72); }
    for (let a = 0; a <= W; a++) { const x = a - W / 2; curb(part('T', 0, x), x, -H / 2 - .16, 1, .3, a); curb(part('B', 0, x), x, H / 2 + .16, 1, .3, a); }
    for (let a = 0; a < H; a++) { const z = a - H / 2 + .5; if (gate(z)) continue; curb(part('L', z), -W / 2 - .16, z, .3, 1, a); curb(part('R', z), W / 2 + .16, z, .3, 1, a); }
    for (const [x, z, mid] of this.tables()) if (!mid) diningSet(part('B', 0, x), x, z);
    if (W < 20 && !this.midTable) { const mid = new Kit(); diningSet(mid, -.4, H / 2 + 2.5); this.midTable = mid.mesh(toonMat(), INK_WALL); this.midTable.castShadow = false; this.scene.add(this.midTable); }
    const mat = toonMat(); for (const k of Object.values(parts)) { const q = k.mesh(mat, INK_WALL); q.castShadow = false; g.add(q); }
    g.add(Signs.mesh(at), bulbs(at)); this.scene.add(g); this.stalls[key] = at; return g;
  }
  buildGoals() {
    this.goals = new THREE.Group(); this.scene.add(this.goals);
    for (const far of [true, false]) { const p = potKit(far).mesh(toonMat()), n = noren(TEAM_COLOR[far ? 1 : 0]); p.position.z = far ? -H / 2 : H / 2; p.castShadow = false; this.goals.add(p, n); if (far) n.position.set(0, 1.62, -H / 2 - 1.3); else { n.position.set(0, .5, H / 2 + 1.75); n.scale.setScalar(.72); n.rotation.x = -.8; } }
  }
  // 寫在地上的大字：另外用一張清楚的圖貼上去，放大也不會糊
  letter(txt, x, y, size, color, opacity) {
    const c = document.createElement('canvas'), L = [...txt], S = 256, cell = L.length > 1 ? S * .78 : S, t = new THREE.CanvasTexture(c); c.width = cell * L.length; c.height = S; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, S); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${S * .92}px ${FONT_SIGN}`; L.forEach((w, i) => g.fillText(w, (i + .5) * cell, S * .52)); t.needsUpdate = true; }; t.paint();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * c.width / S, size).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity, depthWrite: false })); m.position.set(wx(x), .012, wz(y)); m.receiveShadow = true; m.tex = t; this.scene.add(m); return m;
  }
  refreshSigns() { Signs.draw(); this.truck?.tex.paint(); for (const m of [...this.goals?.children || [], ...this.letters]) m.tex?.paint(); }

  buildWalls(grid) {
    for (const w of Object.values(this.wall)) { this.scene.remove(w.a); w.o.dispose(); w.a.dispose(); }
    this.wall = {}; this.wallAt = {}; this.jolt = new Map(); this.seenAt = null; const groups = {};
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = i / W | 0, t = grid[i]; let key = null;
      if (t === T.CRATE) key = 'crate' + (x * 7 + y * 3) % 3; else if (t === T.CART) key = 'cart' + (x + y) % 2; else if (t === T.TABLE) key = 'table'; else if (t === T.BOX) key = 'box';
      if (key) (groups[key] ||= []).push(i);
    }
    const make = { crate0: () => crateKit(CRATE_COLORS[0]), crate1: () => crateKit(CRATE_COLORS[1]), crate2: () => crateKit(CRATE_COLORS[2]), cart0: () => cartKit(0), cart1: () => cartKit(1), table: tableKit, box: boxKit };
    for (const [key, list] of Object.entries(groups)) {
      const g = (World.cache ||= {})[key] ||= make[key]().geo(), mat = World.wallMat ||= toonMat();
      const a = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.InstancedMesh(g, INK_WALL, list.length); a.castShadow = true; a.receiveShadow = false;
      o.instanceMatrix = a.instanceMatrix; a.add(o); a.frustumCulled = o.frustumCulled = false; this.scene.add(a); const w = this.wall[key] = { a, o, list }; for (const i of list) this.wallAt[i] = { w, n: -1 };
    }
    this.buildSteam(grid);
  }
  // 只留鏡頭附近的障礙物；鏡頭移動超過半格、或有東西被打破才重排
  cull(v) {
    const p = this.seenAt; if (p && Math.abs(p.l - v.l) + Math.abs(p.t - v.t) + Math.abs(p.r - v.r) + Math.abs(p.b - v.b) < 1) return; this.seenAt = { ...v }; const q = World.m4 ||= new THREE.Matrix4();
    for (const { a, o, list } of Object.values(this.wall)) {
      let n = 0; for (const i of list) { const x = i % W + .5, y = (i / W | 0) + .5, c = this.wallAt[i]; if (!c) continue; c.n = -1; if (x < v.l - 1.6 || x > v.r + 1.6 || y < v.t - 1.6 || y > v.b + 2.4) continue; q.makeTranslation(wx(x), 0, wz(y)); a.setMatrixAt(n, q); c.n = n++; }
      a.count = o.count = n; a.instanceMatrix.needsUpdate = true;
    }
  }
  breakCrate(i) { delete this.wallAt[i]; this.seenAt = null; }
  hitBox(i) { this.jolt.set(i, 1); }

  // 相連的蒸氣格組成一團；有人在裡面時變半透明
  buildSteam(grid) {
    for (const s of this.steam || []) { this.scene.remove(s.mesh); s.mesh.children[0].dispose(); s.mesh.dispose(); s.mat.dispose(); s.ink.dispose(); }
    this.steam = []; this.steamOf = new Int8Array(W * H).fill(-1);
    const R = makeRandom(3), geo = B.ball(.5, 11, 8); World.puffGeo ||= new Kit().add(geo, '#ffffff').geo();
    for (let i = 0; i < W * H; i++) {
      if (grid[i] !== T.STEAM || this.steamOf[i] >= 0) continue;
      const n = this.steam.length, tiles = [], st = [i]; this.steamOf[i] = n;
      while (st.length) { const j = st.pop(), x = j % W, y = j / W | 0; tiles.push(j); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, m = b * W + a; if (a >= 0 && b >= 0 && a < W && b < H && grid[m] === T.STEAM && this.steamOf[m] < 0) { this.steamOf[m] = n; st.push(m); } } }
      const puffs = [];
      for (const j of tiles) for (let p = 0; p < 4; p++) puffs.push({ x: wx(j % W + .25 + (p % 2) * .5 + (R() - .5) * .2), z: wz((j / W | 0) + .25 + (p >> 1) * .5 + (R() - .5) * .2), y: .3 + R() * .42, s: .78 + R() * .42, f: R() * 6 });
      const [tone, edge] = STEAM_TONE[this.map.floor], mat = toonMat({ color: tone, transparent: true }), ink = inkMat(.03, edge); ink.transparent = true;
      const mesh = new THREE.InstancedMesh(World.puffGeo, mat, puffs.length), o = new THREE.InstancedMesh(World.puffGeo, ink, puffs.length);
      o.instanceMatrix = mesh.instanceMatrix; mesh.add(o); mesh.frustumCulled = o.frustumCulled = false; mesh.castShadow = false; mesh.renderOrder = 3; o.renderOrder = 2; this.scene.add(mesh);
      const xs = puffs.map(p => p.x), zs = puffs.map(p => p.z); this.steam.push({ mesh, ink, mat, puffs, open: 0, want: 0, box: [Math.min(...xs) - .7 + W / 2, Math.max(...xs) + .7 + W / 2, Math.min(...zs) - 1.2 + H / 2, Math.max(...zs) + 1.2 + H / 2] });
    }
  }

  update(dt, focus, view) {
    this.t += dt; const q = World.m4 ||= new THREE.Matrix4(); this.cull(view); this.crowd.update(dt, view);
    for (const s of this.steam) {
      s.mesh.visible = s.box[1] > view.l && s.box[0] < view.r && s.box[3] > view.t && s.box[2] < view.b; if (!s.mesh.visible) continue;
      s.open += (s.want - s.open) * (1 - Math.exp(-10 * dt)); s.mat.opacity = 1 - s.open * .68; s.ink.opacity = 1 - s.open * .85; s.mat.depthWrite = s.ink.depthWrite = s.open < .1;
      s.puffs.forEach((p, i) => { const b = Math.sin(this.t * 1.3 + p.f), k = p.s * (1 + b * .05); q.makeScale(k, k * .92, k); q.setPosition(p.x + Math.sin(this.t * .7 + p.f * 2) * .05, p.y + b * .06, p.z); s.mesh.setMatrixAt(i, q); });
      s.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const [i, j] of this.jolt) {       // 食材箱被打到會抖一下
      const n = j - dt * 5, c = this.wallAt[i]; if (n <= 0 || !c) this.jolt.delete(i); else this.jolt.set(i, n); if (!c || c.n < 0) continue;
      const a = Math.max(0, n) * .16; q.makeScale(1 + a, 1 - a, 1 + a); q.setPosition(wx(i % W + .5) + Math.sin(n * 24) * .05 * n, 0, wz((i / W | 0) + .5)); c.w.a.setMatrixAt(c.n, q); c.w.a.instanceMatrix.needsUpdate = true;
    }
    this.machineHop = Math.max(0, this.machineHop - dt * 3.2); const h = Math.sin(this.machineHop * Math.PI * 3) * this.machineHop;
    this.machine.scale.set(1 + h * .16, 1 - h * .2, 1 + h * .16); this.machine.rotation.z = h * .06;
    this.sun.target.position.set(focus.x * .5, 0, focus.z); this.sun.position.set(focus.x * .5 - 7, 17, focus.z + 8);
  }
  // 搶地盤的圈圈顏色、最後一攤的油煙範圍
  sync(sim) {
    if (sim.spots) sim.spots.forEach((s, i) => { const v = this.spots[i], c = s.own < 0 ? s.busy ? '#ffffff' : '#fff0b0' : TEAM_COLOR[s.own]; v.disc.material.color.set(c); v.ring.material.color.set(c); v.disc.material.opacity = s.own < 0 ? s.busy ? .16 + Math.abs(Math.sin(this.t * 9)) * .2 : .1 : .3 + Math.sin(this.t * 4) * .06; });
    if (sim.safe && sim.time > 16) {
      const s = sim.safe, m = 5, L = wx(s.l), R = wx(s.r), t = wz(s.t), b = wz(s.b), x0 = -W / 2 - m, x1 = W / 2 + m, z0 = -H / 2 - m, z1 = H / 2 + m, put = (i, a, c, d, e) => { const p = this.smoke[i]; p.visible = c > a && e > d; p.position.set((a + c) / 2, .055, (d + e) / 2); p.scale.set(Math.max(.01, c - a), 1, Math.max(.01, e - d)); };
      put(0, x0, x1, z0, t); put(1, x0, x1, b, z1); put(2, x0, L, t, b); put(3, R, x1, t, b);
    }
  }
}
