// ============================================================
// 11. 客人：攤位前排隊的、坐著吃的、看熱鬧的
// ============================================================
// 六種打扮。身體、頭和頭髮黏成一個模型；手分開畫，歡呼的時候才舉得起來
const guest = (skin, shirt, legs, dress) => () => {
  const k = new Kit(); for (const s of [-1, 1]) k.add(B.ball(.1, 7, 5), legs, { x: s * .11, y: .07, z: .03, sy: .7, sz: 1.35 });
  k.add(B.pill(.235, .26, 10), shirt, { y: .42 }).add(B.ball(.27, 13, 9), skin, { y: .92 });
  for (const s of [-1, 1]) k.add(B.ball(.036, 6, 4), '#20140f', { x: s * .1, y: .9, z: .256, sy: 1.3, sz: .5, flat: true }).add(B.ball(.045, 6, 4), '#ee9a86', { x: s * .175, y: .83, z: .2, sy: .6, sz: .4, flat: true });
  dress(k); return k;
};
const GUESTS = [
  guest('#f0c39c', '#f1ecdf', '#3a3f4c', k => k.add(B.dome(.29, 12, 5), '#2a2326', { y: .945, z: -.02, rx: -.2 }).add(B.box(.07, .22, .04, .015, 1), '#5a4a8a', { y: .5, z: .235, rx: .1, flat: true })),        // 下班的大叔
  guest('#f7d3b2', '#f2c14e', '#5d6b7a', k => k.add(B.dome(.29, 12, 5), '#6b3f2a', { y: .94, z: -.02, rx: -.24 }).add(B.ball(.13, 9, 7), '#6b3f2a', { y: 1.02, z: -.31 }).add(B.ring(.07, .03, TAU, 9, 5), '#e5739a', { y: .99, z: -.23, rx: .4, flat: true })),      // 馬尾女生
  guest('#e8b88e', '#a184c4', '#4b4350', k => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.add(B.ball(.115, 7, 5), '#c9c7cc', { x: Math.sin(a) * .2, y: 1.08, z: Math.cos(a) * .17 - .05 }); } k.add(B.ball(.14, 8, 6), '#c9c7cc', { y: 1.16, z: -.04 }); for (const [x, y] of [[-.12, .5], [.1, .4], [0, .58]]) k.add(B.ball(.035, 6, 4), '#f4e3f0', { x, y, z: .225, sz: .4, flat: true }); }),      // 阿嬤
  guest('#edbd92', '#ef8b3f', '#46505c', k => k.add(B.dome(.295, 12, 5), '#3f8f5a', { y: .95, z: -.01, rx: -.1 }).add(B.box(.34, .035, .22, .015, 1), '#2f7347', { y: .985, z: .31, rx: .12 }).add(B.box(.3, .13, .05, .02, 1), '#d9782f', { y: .34, z: .225, flat: true })),       // 鴨舌帽
  guest('#f0c39c', '#6f8089', '#3a3f4c', k => k.add(B.dome(.32, 13, 5), '#f4dc6a', { y: .945, sy: .96 }).add(B.ring(.31, .025, TAU, 14, 5), '#c7a83a', { y: .95, rx: Math.PI / 2, flat: true })),       // 騎車來的，安全帽沒脫
  guest('#f7d3b2', '#7fc48a', '#6b5a4a', k => k.add(B.dome(.3, 12, 5), '#2f2426', { y: .9, z: -.03, rx: -.08, sy: 1.05 }).add(B.tube(.008, .008, .95, 4), '#fff6e0', { x: .3, y: 1.1, flat: true }).add(B.ball(.24, 12, 9), '#f28ab2', { x: .3, y: 1.78, sy: 1.12 }))       // 牽氣球的小朋友
];

class Crowd {
  constructor(scene) {
    const mt = toonMat({ color: '#dcd8d6' }); this.t = 0; this.list = []; this.plans = {}; this.eye = { x: 0, z: 0 };
    this.kinds = GUESTS.map(f => new Swarm(scene, f().geo(), mt, 16, { ink: INK_WALL })); this.hands = new Swarm(scene, new Kit().add(B.ball(.078, 7, 5), '#efc4a0').geo(), mt, 90, { ink: INK_WALL });
  }
  // stalls：攤位的 [x, z, 轉向]；tables：下方圓桌的 [x, z]。場地大小一樣就沿用同一批人
  seat(map, stalls, tables) {
    this.goals = map.mode === 'ball'; this.list = this.plans[W + 'x' + H] ||= (() => {
      const R = makeRandom(W * 31 + H), L = [], add = (x, z, ry, o) => L.push({ x, z, ry, yaw: ry, kind: (L.length * 5 + (R() * 3 | 0)) % 6, f: R() * 9, s: .93 + R() * .15, y: 0, amp: 0, until: 0, ...o });
      for (const [x, z, ry] of stalls) for (const lx of [-.95, -.1, .8]) if (R() < .62) { const S = Math.sin(ry), C = Math.cos(ry), q = lx + (R() - .5) * .3, far = .98 + R() * .05; add(x + q * C + far * S, z - q * S + far * C, R() < .62 ? ry : ry + Math.PI); }      // 看熱鬧的面向場內，點餐的面向攤位
      for (const [x, z, mid] of tables) for (const a of [.4, 1.9, 3.5, 5.1]) if (R() < .72) add(x + Math.sin(a) * 1.42, z + Math.cos(a) * 1.42, a + Math.PI, { y: .43, sit: true, mid });
      for (const p of L) if (p.kind === 5) { p.s *= .8; if (p.sit) p.kind = 3; } return L;
    })(); for (const p of this.list) p.amp = p.until = 0;
  }
  // 有精彩的事：離得越近的人越激動
  cheer(x, z, amp, far = 99, sec = 1.1) { this.eye = { x, z }; for (const p of this.list) { const d = hyp(p.x - x, p.z - z); if (d < far) { p.amp = amp * (1 - d / far * .5); p.until = this.t + sec + (p.f % 1) * .7; } } }
  update(dt, v) {
    const t = this.t += dt, l = v.l - W / 2 - .8, r = v.r - W / 2 + .8, a = v.t - H / 2 - .8, b = v.b - H / 2 + 2.6;
    for (const p of this.list) {
      if (p.x < l || p.x > r || p.z < a || p.z > b || this.goals && (p.mid || Math.abs(p.x) < 3 && !p.sit && Math.abs(p.z) > H / 2)) continue;
      const h = Math.min(1, Math.max(0, p.until - t) * 2.2) * p.amp, hop = h > .02 ? Math.abs(Math.sin(t * 8.5 + p.f)) * .34 * h * (p.sit ? .35 : 1) : 0, want = h > .02 ? Math.atan2(this.eye.x - p.x, this.eye.z - p.z) : p.ry + Math.sin(t * .55 + p.f * 3) * .3;
      p.yaw += wrap(want - p.yaw) * (1 - Math.exp(-7 * dt)); const y = p.y + hop, s = p.s, br = 1 + Math.sin(t * 2.3 + p.f) * .015, S = Math.sin(p.yaw), C = Math.cos(p.yaw); this.kinds[p.kind].put(p.x, y, p.z, s, s * br, s, h > .02 ? 0 : Math.sin(t * 1.1 + p.f) * .03, p.yaw);
      for (const q of [-1, 1]) { const hx = q * (.27 + h * .03), hy = .42 + h * (.82 + Math.sin(t * 15 + p.f + q) * .1), hz = .12 - h * .08; this.hands.put(p.x + (hx * C + hz * S) * s, y + hy * s, p.z + (-hx * S + hz * C) * s, s); }
    }
    for (const k of this.kinds) k.flush(); this.hands.flush();
  }
}
