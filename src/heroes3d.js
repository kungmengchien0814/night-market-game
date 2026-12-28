
// ============================================================
// 8. 八個小吃角色的造型（正面朝 +Z）
// ============================================================
const B = shapes;
function face(k, y, z, gap, o = {}) {
  const e = o.size || 1;
  for (const s of [-1, 1]) {
    k.eyes.add(B.ball(.062 * e, 10, 8), '#20140f', { x: s * gap, sy: 1.35, sz: .5, flat: true });
    k.eyes.add(B.ball(.022 * e, 6, 5), '#ffffff', { x: s * gap - .018, y: .035 * e, z: .028 * e, flat: true });
    if (o.size === .01) continue;                 // 戴墨鏡就不畫眼睛
    if (o.brow) k.body.add(B.box(.15, .04, .05, .018, 1), o.brow, { x: s * gap, y: y + .13 * e, z: z + .01, rz: s * (o.tilt ?? .28), flat: true });
    if (o.blush) k.body.add(B.ball(.055, 8, 6), o.blush, { x: s * (gap + .1), y: y - .085, z: z - .035, sy: .6, sz: .35, flat: true });
  }
  if (o.grin) k.body.add(B.box(.17, .075, .03, .03, 1), '#fff6e6', { y: y - .13, z: z + .005, flat: true }).add(B.box(.17, .012, .034, .005, 1), '#5b2a1c', { y: y - .13, z: z + .006, flat: true });
  else k.body.add(B.ring(.05, .015, Math.PI, 10, 5), '#4a1f16', { y: y - .085, z: z + .005, rz: Math.PI, flat: true });
  k.eyeAt = [0, y, z];
}
const shine = (k, x, y, z, s = 1) => k.add(B.ball(.05 * s, 8, 6), '#ffffff', { x, y, z, sx: .75, sy: 1.5, sz: .4, rz: .5, flat: true });

const LOOKS = {
  boba(k, T) {
    const b = k.body;
    b.add(B.tube(.45, .33, .8, 20), '#dca877', { y: .6 });
    b.add(B.tube(.36, .325, .2, 20), '#c48a5b', { y: .3, s: 1.01, flat: true });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, up = i % 2 * .1; b.add(B.ball(.072, 8, 6), '#3b2119', { x: Math.sin(a) * (.335 + up * .1), y: .27 + up, z: Math.cos(a) * (.335 + up * .1), flat: true }); }
    b.add(B.tube(.415, .395, .17, 20), T, { y: .5, s: 1.012, flat: true });
    b.add(B.ring(.445, .04), '#fffaf0', { y: 1.0, rx: Math.PI / 2 });
    b.add(B.dome(.42), '#dff3f2', { y: 1.0, sy: .72 });
    for (let i = 0; i < 5; i++) b.add(B.tube(.075, .075, .15, 10), i % 2 ? '#fffaf0' : T, { x: .09 + i * .036, y: 1.22 + i * .142, z: -.03, rz: -.25, flat: i < 4 && i > 0 });
    shine(b, -.33, .82, .27, 1.3);
    face(k, .75, .415, .15, { blush: '#f08a7a' });
    k.hand('#ecc293', .125); k.foot('#5a3425');
    k.right.add(B.tube(.1, .1, .62, 12), T, { z: .24, y: .03, rx: Math.PI / 2 }).add(B.ring(.1, .025, TAU, 12, 5), '#fffaf0', { z: .55, y: .03 });
  },
  tang(k, T) {
    const b = k.body, red = '#e0302b';
    b.add(B.tube(.04, .04, 2.0, 8), '#e9cd92', { y: .98 });
    b.add(B.ball(.345, 16, 12), red, { y: .43 }).add(B.ball(.39, 18, 13), red, { y: .96 }).add(B.ball(.25, 14, 10), red, { y: 1.5 });
    b.add(B.dome(.355, 14, 5), '#ff6a4d', { y: 1.05, sy: .88, flat: true }).add(B.dome(.225, 12, 5), '#ff6a4d', { y: 1.555, sy: .92, flat: true });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; b.add(B.cone(.06, .2, 6), '#4fae4b', { x: Math.sin(a) * .1, y: 1.745, z: Math.cos(a) * .1, rx: Math.cos(a) * 1.15, rz: -Math.sin(a) * 1.15, flat: true }); }
    shine(b, -.2, 1.13, .3, 1.5); shine(b, -.15, .55, .3, 1.1); shine(b, -.12, 1.6, .2);
    b.add(B.ring(.25, .085, TAU, 18, 8), T, { y: .695, rx: Math.PI / 2 }).add(B.box(.17, .36, .06, .03), T, { x: .13, y: .52, z: -.32, rx: .35, rz: .2 });
    face(k, .95, .375, .145, { blush: '#ff9d86' });
    k.hand('#ffd9b8', .115); k.foot('#8d2320');
    k.right.add(B.tube(.03, .03, 1.15, 6), '#e9cd92', { z: .3, y: .02, rx: Math.PI / 2 }).add(B.ball(.12, 10, 8), red, { z: .55, y: .02 }).add(B.ball(.105, 10, 8), red, { z: .75, y: .02 }).add(B.cone(.045, .16, 6), '#fff3d6', { z: .93, y: .02, rx: Math.PI / 2 });
  },
  tofu(k, T) {
    const b = k.body;
    b.add(B.box(.92, .82, .72, .13), '#c78336', { y: .62 });
    b.add(B.box(.7, .56, .1, .045), '#f3dca6', { y: .58, z: .335, flat: true });
    for (const [x, y, z] of [[.47, .8, .1], [.47, .45, -.14], [-.47, .65, 0], [-.47, .38, .18], [.1, .5, -.365], [-.22, .8, -.365]]) b.add(B.ball(.09, 8, 6), '#9d5f22', { x, y, z, sx: Math.abs(x) > .4 ? .25 : 1.2, sz: Math.abs(z) > .3 ? .25 : 1.2, flat: true });
    b.add(B.box(.98, .15, .78, .06), T, { y: .885 }).add(B.box(.12, .26, .06, .03), T, { x: .4, y: .76, z: -.43, rz: .5 }).add(B.box(.12, .22, .06, .03), T, { x: .28, y: .74, z: -.44, rz: -.2 });
    const veg = ['#f4e8a8', '#dfe6a0', '#ef8a2e', '#f8f0c4', '#c9dc84', '#f4e8a8', '#ef8a2e', '#dfe6a0'];
    veg.forEach((c, i) => b.add(B.pill(.055, .3, 8), c, { x: -.22 + (i % 4) * .15, y: 1.05 + (i % 3) * .05, z: -.13 + (i / 4 | 0) * .24, rz: 1.2 + i * .5, ry: i * .8 }));
    b.add(B.cone(.06, .34, 8), '#e0302b', { x: .16, y: 1.22, z: .08, rz: -.9, ry: .6 });
    face(k, .62, .39, .16, { brow: '#5b3212', grin: true, tilt: .3 });
    k.hand('#d79a4e', .135); k.foot('#4b3a2e');
    k.right.add(B.box(.25, .23, .23, .05), '#c78336', { z: .2, y: .1 }).add(B.box(.16, .14, .03, .01, 1), '#f3dca6', { z: .315, y: .1, flat: true });
  },
  sausage(k, T) {
    const b = k.body;
    b.add(B.pill(.45, .5, 18), '#f1dfc2', { y: .72, sz: .86 });
    b.add(B.pill(.315, .62, 16), '#b63f2b', { y: .78, z: .2 });
    for (let i = 0; i < 3; i++) b.add(B.box(.3, .05, .05, .02, 1), '#7a2418', { x: 0, y: .28 + i * .13, z: .475 + i * .017, rz: .35, flat: true });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(B.tube(.115, .115, .05, 10), i % 2 ? '#fff7e0' : '#57b04d', { x: s * .315, y: .42 + i * .27, z: .3, rx: Math.PI / 2, rz: s * .5, flat: true });
    b.add(B.ring(.405, .07, TAU, 22, 7), T, { y: 1.13, rx: Math.PI / 2 - .12, sy: .98 }).add(B.box(.11, .3, .06, .03), T, { x: .1, y: 1.0, z: -.45, rz: .35 }).add(B.box(.11, .26, .06, .03), T, { x: -.05, y: 1.0, z: -.46, rz: -.25 });
    shine(b, -.13, .74, .49, 1);
    face(k, .9, .505, .125, { brow: '#4a1a10', grin: true, tilt: .34 });
    for (const h of [k.left, k.right]) { h.add(B.ball(.2, 14, 10), '#fbf6ea', { sy: .92 }).add(B.cone(.06, .16, 8), '#e6d7b8', { y: .22 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; h.add(B.pill(.05, .12, 6), '#e9dcf0', { x: Math.sin(a) * .155, z: Math.cos(a) * .155, y: -.02, flat: true }); } }
    k.foot('#6d3a22', 1.25);
  },
  mango(k, T) {
    const b = k.body, m = ['#ffb21c', '#ffc93c', '#ff9d14'];
    b.add(B.tube(.52, .27, .42, 22), '#f6fbff', { y: .43 }).add(B.ring(.52, .05, TAU, 24, 7), T, { y: .645, rx: Math.PI / 2 }).add(B.tube(.44, .375, .1, 22), T, { y: .42, s: 1.012, flat: true });
    b.add(B.ball(.475, 18, 12), '#eefaff', { y: .83, sy: .86 });
    b.add(B.ball(.36, 14, 8), '#ffd45a', { y: 1.09, sy: .5 });
    for (const [x, z, h] of [[.24, .2, .2], [-.26, .16, .14], [0, .3, .1]]) b.add(B.pill(.065, h, 8), '#ffd45a', { x: x * 1.18, z: z * 1.18, y: .98, flat: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, r = i % 2 ? .3 : .22; b.add(B.box(.17, .17, .17, .035, 1), m[i % 3], { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 1.17 + (i % 2 ? 0 : .07), ry: a * 2.3, rx: .5 * (i % 3), rz: .4 }); }
    b.add(B.ball(.2, 14, 10), '#ffb21c', { y: 1.4 }).add(B.ball(.075, 8, 6), '#e0302b', { y: 1.61, x: .02 });
    shine(b, -.08, 1.45, .16); shine(b, -.33, .88, .33, 1.2);
    face(k, .84, .465, .155, { blush: '#ffb0a0' });
    k.hand('#e4f6ff', .125); k.foot('#ef8a2e');
    k.right.add(B.tube(.032, .032, .62, 7), '#dfe7ee', { z: .2, y: .02, rx: Math.PI / 2 }).add(B.ball(.15, 12, 8), '#dfe7ee', { z: .56, y: .03, sy: .45, sz: 1.25 }).add(B.ball(.11, 10, 7), '#ffc93c', { z: .56, y: .08, sy: .7 });
  },
  qball(k, T) {
    const b = k.body, R = makeRandom(14);
    b.add(B.ball(.5, 20, 14), '#f0a030', { y: .64, sy: .97 }).add(B.dome(.505, 18, 6), '#f4aa3c', { y: .68, sy: .88, flat: true });
    for (let i = 0; i < 16; i++) { const a = R() * TAU, h = -.35 + R() * .8, r = Math.sqrt(.25 - h * h * .9); if (Math.cos(a) > .55 && h > -.1) continue; b.add(B.ball(.05 + R() * .03, 7, 5), i % 3 ? '#d9831d' : '#ffd07a', { x: Math.sin(a) * r, y: .64 + h, z: Math.cos(a) * r, sy: .7, flat: true }); }
    b.add(B.ring(.478, .05, TAU, 26, 7), T, { y: .815, rx: Math.PI / 2 - .06 }).add(B.box(.12, .4, .05, .025), T, { x: .12, y: .72, z: -.55, rx: .5, rz: .25 }).add(B.box(.12, .34, .05, .025), T, { x: -.06, y: .7, z: -.56, rx: .6, rz: -.2 });
    b.add(B.ball(.17, 14, 10), '#a57fd8', { y: 1.21, x: .02 }).add(B.ball(.105, 12, 8), '#ffd07a', { y: 1.43, x: -.01 }); shine(b, -.06, 1.27, .13, .8); shine(b, -.3, .98, .3, 1.3);
    b.add(B.tube(.025, .025, .95, 6), '#e9cd92', { x: .1, y: .85, z: -.46, rz: .95 }).add(B.ball(.05, 8, 6), '#e0302b', { x: -.3, y: 1.13, z: -.46 });
    face(k, .66, .475, .15, { brow: '#7a3b12', tilt: .3 });
    k.hand('#f7b84e', .13); k.foot('#6b3f7a');
    k.right.add(B.ball(.12, 12, 9), '#f0a030', { z: .2, y: .05 }).add(B.ball(.1, 12, 9), '#a57fd8', { z: .36, y: .1 });
  },
  corn(k, T) {
    const b = k.body;
    b.add(B.pill(.375, .62, 18), '#f4c22e', { y: .78 });
    for (let r = 0; r < 7; r++) { const y = .4 + r * .135, q = r > 5 ? .33 : r > 4 ? .372 : .386; for (let i = 0; i < 12; i++) { const a = (i + (r % 2) * .5) / 12 * TAU; if (Math.cos(a) > .72 && r > 2 && r < 6) continue; b.add(B.ball(.082, 6, 5), (i * 5 + r * 3) % 7 === 0 ? '#d98a1c' : (i + r) % 3 ? '#ffd84d' : '#ffe682', { x: Math.sin(a) * q, z: Math.cos(a) * q, y, sy: .85, flat: true }); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52, s = Math.cos(a) > .3 ? .62 : 1; b.add(B.cone(.17, .72 * s, 7), i % 2 ? '#5aa84a' : '#78c05a', { x: Math.sin(a) * .4, z: Math.cos(a) * .4, y: .22 + .26 * s, rx: Math.cos(a) * .3, rz: -Math.sin(a) * .3, sz: .45, ry: a }); }
    b.add(B.ring(.385, .06, TAU, 22, 7), T, { y: .545, rx: Math.PI / 2 }).add(B.box(.14, .28, .06, .03), T, { x: .12, y: .43, z: .43, rz: .2 });
    for (let i = 0; i < 7; i++) b.add(B.pill(.03, .22, 6), i % 2 ? '#c98a3a' : '#e8c06a', { x: Math.sin(i * .9) * .09, z: Math.cos(i * .9) * .09, y: 1.5, rx: Math.cos(i * .9) * .6, rz: -Math.sin(i * .9) * .6 });
    b.add(B.box(.52, .15, .06, .05), '#241a16', { y: 1.02, z: .37 }).add(B.box(.5, .035, .045, .015, 1), '#241a16', { y: 1.09, z: .35, flat: true }); for (const s of [-1, 1]) b.add(B.box(.07, .03, .02, .01, 1), '#ffffff', { x: s * .13 - .03, y: 1.055, z: .405, rz: .5, flat: true });
    face(k, .93, .36, .001, { grin: true, size: .01 });
    k.hand('#ffe08a', .125); k.foot('#3f7a3a');
    k.right.add(B.tube(.105, .105, .62, 12), '#8f9ea4', { z: .28, y: .05, rx: Math.PI / 2 }).add(B.ring(.105, .03, TAU, 12, 5), T, { z: .56, y: .05 }).add(B.tube(.075, .075, .02, 10), '#241a16', { z: .595, y: .05, rx: Math.PI / 2, flat: true }).add(B.ball(.1, 8, 6), '#ffd84d', { z: .1, y: .17 });
  },
  cotton(k, T) {
    const b = k.body, R = makeRandom(5), pink = '#ffb9d6', soft = '#d9c6ff', blue = '#a9e0ff';
    b.add(B.cone(.24, .62, 14), '#fff6ee', { y: .36, rx: Math.PI }).add(B.tube(.17, .135, .1, 14), '#f58bb0', { y: .4, s: 1.03, flat: true }).add(B.tube(.09, .06, .08, 12), '#f58bb0', { y: .17, s: 1.05, flat: true });
    b.add(B.ball(.44, 18, 13), '#ffd3e6', { y: .96 });
    for (const [x, y, z, r, c] of [[-.34, .84, -.02, .27, soft], [.35, .86, -.04, .27, pink], [-.27, 1.2, -.05, .27, blue], [.26, 1.22, -.07, .28, soft], [0, 1.4, -.05, .27, pink], [.07, 1.66, -.04, .16, blue], [.0, 1.82, -.03, .08, soft], [0, .95, -.32, .32, blue], [-.02, .72, .06, .28, pink], [.4, 1.06, -.12, .2, blue]]) b.add(B.ball(r, 13, 9), c, { x, y, z });
    b.add(B.ball(.1, 10, 7), T, { y: .56, z: .3 }).add(B.cone(.13, .24, 8), T, { x: .16, y: .57, z: .27, rz: 1.45, sz: .5 }).add(B.cone(.13, .24, 8), T, { x: -.16, y: .57, z: .27, rz: -1.45, sz: .5 }).add(B.ring(.23, .045, TAU, 18, 6), T, { y: .575, rx: Math.PI / 2, flat: true });
    for (let i = 0; i < 22; i++) { const a = R() * TAU, y = .8 + R() * .75, q = .5 - Math.abs(y - 1.05) * .28; if (Math.cos(a) > .5 && y < 1.15) continue; b.add(B.box(.06, .025, .025, .01, 1), ['#ffd23f', '#ff7a5a', '#6fd3a0', '#ffffff'][i % 4], { x: Math.sin(a) * q, z: Math.cos(a) * q, y, ry: a, rz: R() * 3, flat: true }); }
    shine(b, -.16, 1.48, .17, 1.1);
    face(k, .95, .425, .15, {});
    k.hand('#fff6ee', .12); k.foot('#8a6fc4');
    k.right.add(B.tube(.03, .02, .5, 7), '#fff6ee', { z: .1, y: .06, rx: Math.PI / 2 - .5 }).add(B.ball(.15, 12, 9), blue, { z: .34, y: .26 }).add(B.ball(.11, 10, 8), pink, { z: .43, y: .33, x: .07 }).add(B.ball(.1, 10, 8), soft, { z: .4, y: .2, x: -.09 });
  }
};

// 試吃用的練習凳：疊起來的塑膠凳，貼一張靶
LOOKS.stool = (k, T) => {
  const b = k.body; for (const [y, w, c] of [[.27, .86, '#e23b2e'], [.62, .8, '#3f9fd8'], [.95, .74, '#f2b632']]) { b.add(B.box(w * .82, .1, w * .82, .045), c, { y: y + .13 }).add(B.box(w * .7, .05, w * .7, .02, 1), c, { y: y - .1, flat: true }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(B.tube(.05, .065, .32, 8), c, { x: sx * w * .33, z: sz * w * .33, y: y - .05, rz: sx * .1, rx: -sz * .1 }); }
  b.add(B.tube(.34, .34, .07, 22), '#fff6e2', { y: .72, z: .42, rx: Math.PI / 2 }).add(B.tube(.25, .25, .02, 20), '#e23b2e', { y: .72, z: .462, rx: Math.PI / 2, flat: true }).add(B.tube(.16, .16, .02, 18), '#fff6e2', { y: .72, z: .474, rx: Math.PI / 2, flat: true }).add(B.tube(.08, .08, .02, 14), '#e23b2e', { y: .72, z: .486, rx: Math.PI / 2, flat: true });
  b.add(B.box(.5, .16, .5, .06), T, { y: 1.18 }); k.eyeAt = [0, 1.02, .34]; for (const s of [-1, 1]) k.eyes.add(B.ball(.05, 8, 6), '#20140f', { x: s * .13, sy: 1.3, sz: .5, flat: true });
  k.hand('#000000', .001); k.foot('#000000', .001);
};

class HeroModel {
  constructor(id, team, flavor = 0) {
    const G = (HeroModel.cache ||= {})[[id, team, flavor]] ||= HeroModel.make(id, TEAM_COLOR[team], FLAVORS[id]?.[flavor]?.to);      // 同樣的角色只捏一次
    this.mat = toonMat();
    const part = (g, ink = INK_MAT) => { const m = new THREE.Mesh(g, this.mat); m.castShadow = true; if (ink) m.add(new THREE.Mesh(g, ink)); return m; };
    this.root = new THREE.Group(); this.spin = new THREE.Group(); this.tilt = new THREE.Group();
    this.root.add(this.spin); this.spin.add(this.tilt);
    this.body = part(G.body); this.left = part(G.left); this.right = part(G.right); this.footL = part(G.shoe); this.footR = part(G.shoe);
    this.eyes = part(G.eyes, null); this.eyes.castShadow = false; this.eyes.position.set(...G.eyeAt);
    this.tilt.add(this.body, this.eyes, this.left, this.right); this.spin.add(this.footL, this.footR);
    this.wide = { sausage: .56, tofu: .58, qball: .57, corn: .5, cotton: .5 }[id] || .52; this.handY = { tang: .62, cotton: .5, corn: .55 }[id] || .5;
    this.walk = 0; this.kick = 0; this.squash = 0; this.blink = 2 + Math.random() * 3; this.flash = 0; this.lean = 0; this.punch = [0, 0]; this.cheer = 0; this.sad = 0; this.off = 0;
    this.pose(0, 0);
  }
  // 口味多了，捏好的模型會越存越多：超過 36 個時，把現在沒用到的丟掉
  static trim(used) { const C = HeroModel.cache || {}; if (Object.keys(C).length > 36) for (const k in C) if (!used.has(k)) { for (const n of ['body', 'left', 'right', 'eyes', 'shoe']) C[k][n].dispose(); delete C[k]; } }
  static make(id, color, swap) {
    const kit = { body: new Kit(swap), left: new Kit(swap), right: new Kit(swap), eyes: new Kit(swap), shoe: new Kit(swap),
      hand(c, r) { for (const h of [this.left, this.right]) h.add(B.ball(r, 12, 9), c); },
      foot(c, s = 1) { this.shoe.add(B.ball(.14 * s, 12, 8), c, { sy: .72, sz: 1.35, y: .1, z: .03 }); } };
    LOOKS[id](kit, color);
    return { body: kit.body.geo(), left: kit.left.geo(), right: kit.right.geo(), eyes: kit.eyes.geo(), shoe: kit.shoe.geo(), eyeAt: kit.eyeAt };
  }
  // dt 秒、speed 目前走多快（0~1）
  pose(dt, speed) {
    this.walk += dt * (6 + speed * 7) * (speed > .05 ? 1 : 0);
    this.kick = Math.max(0, this.kick - dt * 6); this.squash *= Math.exp(-9 * dt); this.flash = Math.max(0, this.flash - dt * 9);
    this.punch[0] = Math.max(0, this.punch[0] - dt * 9); this.punch[1] = Math.max(0, this.punch[1] - dt * 9);
    const w = this.walk, sw = Math.sin(w), t = performance.now() / 1000, idle = Math.sin(t * 2.6 + this.wide * 40) * .012, run = Math.min(1, speed * 1.3);
    const hop = this.cheer ? Math.abs(Math.sin(t * 7 + this.off)) * .32 : 0;
    this.footL.position.set(-.18, Math.max(0, sw) * .16 * run + hop, sw * .2 * run); this.footR.position.set(.18, Math.max(0, -sw) * .16 * run + hop, -sw * .2 * run);
    const q = this.squash; this.tilt.position.y = Math.abs(Math.cos(w)) * .07 * run + idle + hop;
    this.tilt.scale.set(1 + q * .5, 1 - q, 1 + q * .5);
    this.lean += (run * .16 + this.sad * .3 - this.kick * .3 - this.lean) * (1 - Math.exp(-14 * dt));
    this.tilt.rotation.set(this.lean, 0, Math.sin(w) * .05 * run);
    const up = this.cheer ? .55 : this.sad * -.12; if (this.sad) this.tilt.rotation.z = Math.sin(t * 1.1 + this.off) * .05;
    this.left.position.set(-this.wide, this.handY + up + Math.cos(w) * .03 * run, .12 - sw * .2 * run + this.punch[0] * .75);
    this.right.position.set(this.wide, this.handY + up + Math.cos(w) * .03 * run, .16 + sw * .1 * run + this.kick * .18 + this.punch[1] * .75);
    if ((this.blink -= dt) < 0) this.blink = 2 + Math.random() * 3.5;
    this.eyes.scale.y = this.blink < .12 || this.flash > .4 ? .15 : 1 - this.sad * .55;
    this.mat.emissive.setScalar(this.flash * .65);
  }
}
