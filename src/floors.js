
// ============================================================
// 10. 地板：四種地面，加上各模式的標線
// ============================================================
const wx = x => x - W / 2, wz = y => y - H / 2;      // 遊戲座標 → 3D 座標
const FONT_SIGN = '"Yeshi Sign","WDXL Lubrifont TC","Yeshi Round","Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif';
const FLOORS = {
  // 磨石子
  terrazzo(g, S, R) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = (x + y) % 2 ? '#4f9992' : '#4a918b'; g.fillRect(x * S, y * S, S, S); }
    const chips = ['#e8dcc0', '#cfe0d2', '#2f6a69', '#c9684e', '#e6b64a', '#3a7c79'];
    for (let i = 0; i < W * H * 11; i++) {
      const x = R() * W * S, y = R() * H * S, r = (1.2 + R() * R() * 5) * S / 60, n = 4 + (R() * 3 | 0), a0 = R() * 6; g.globalAlpha = .16 + R() * .3; g.fillStyle = chips[R() * chips.length | 0]; g.beginPath();
      for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, q = r * (.6 + R() * .5); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
    }
    return ['#1f5553', .16];
  },
  // 人工草皮
  turf(g, S, R) {
    const n = Math.round(H / 3) | 1, h = H / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#5aa568' : '#4e985d'; g.fillRect(0, i * h * S - 1, W * S, h * S + 2); }
    g.lineCap = 'round'; g.lineWidth = 2; for (let i = 0; i < W * H * 18; i++) { const x = R() * W * S, y = R() * H * S; g.globalAlpha = .1 + R() * .16; g.strokeStyle = R() < .5 ? '#2f7440' : '#9fd48e'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 5, y - (4 + R() * 6) * S / 60); g.stroke(); }
    return ['#1f5a30', .13];
  },
  // 老花磚：四片拼成一朵花，顏色壓低，才不會跟角色搶眼
  tile(g, S, R) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x * S, py = y * S; g.globalAlpha = 1; g.fillStyle = (x + y) % 2 ? '#d5c6a4' : '#cfbf9b'; g.fillRect(px, py, S, S);
      const cx = x % 2 ? px : px + S, cy = y % 2 ? py : py + S, alt = ((x >> 1) + (y >> 1)) % 2; g.save(); g.beginPath(); g.rect(px, py, S, S); g.clip();
      g.globalAlpha = .34; g.fillStyle = alt ? '#7fa593' : '#c98a6e'; g.beginPath(); g.arc(cx, cy, S * .62, 0, TAU); g.fill();
      g.fillStyle = '#e6d8b6'; g.globalAlpha = .55; g.beginPath(); g.arc(cx, cy, S * .4, 0, TAU); g.fill(); g.globalAlpha = .4; g.fillStyle = alt ? '#c98a6e' : '#7fa593'; g.beginPath(); g.arc(cx, cy, S * .2, 0, TAU); g.fill();
      g.beginPath(); g.arc(x % 2 ? px + S : px, y % 2 ? py + S : py, S * .22, 0, TAU); g.fill(); g.restore();
    }
    for (let i = 0; i < 260; i++) { g.globalAlpha = .05 + R() * .07; g.fillStyle = R() < .5 ? '#6e5a3c' : '#fff6de'; g.beginPath(); g.ellipse(R() * W * S, R() * H * S, S * (.3 + R()), S * (.2 + R() * .6), R() * 3, 0, TAU); g.fill(); }
    return ['#8f7b56', .3];
  },
  // 停車場柏油
  asphalt(g, S, R) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = (x + y) % 2 ? '#62729a' : '#5d6d94'; g.fillRect(x * S, y * S, S, S); }
    for (let i = 0; i < W * H * 34; i++) { g.globalAlpha = .1 + R() * .16; g.fillStyle = R() < .55 ? '#3f4b6e' : '#9aa8cc'; const r = (1 + R() * 2) * S / 60; g.fillRect(R() * W * S, R() * H * S, r, r); }
    g.globalAlpha = .26; g.strokeStyle = '#38435f'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { let x = R() * W * S, y = R() * H * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - .5) * S * 1.3; y += (R() - .4) * S * .9; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = .4; g.strokeStyle = '#ffe08a'; g.lineWidth = S * .09; g.lineCap = 'butt';
    for (let y = 1.5; y < H - 1; y += 2.5) for (const x of [0, W - 2.6]) { g.beginPath(); g.moveTo(x * S, y * S); g.lineTo((x + 2.6) * S, y * S); g.stroke(); }
    return ['#3a4666', .2];
  }
};
function paintFloor(map) {
  const S = W > 20 ? 44 : 60, c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const g = c.getContext('2d'), cx = c.width / 2, cy = c.height / 2, cream = '#fff3d6', [grid, ga] = FLOORS[map.floor](g, S, makeRandom(5));
  g.lineCap = 'round'; g.globalAlpha = ga; g.strokeStyle = grid; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x++) { g.moveTo(x * S, 0); g.lineTo(x * S, c.height); } for (let y = 0; y <= H; y++) { g.moveTo(0, y * S); g.lineTo(c.width, y * S); } g.stroke();
  const line = f => { g.beginPath(); f(); g.stroke(); };
  // 垃圾車走的馬路：深色路面、兩側黃黑斜線、箭頭是車子開的方向
  for (const [y, dir] of roads(map)) {
    g.globalAlpha = .72; g.fillStyle = '#44507a'; g.fillRect(0, (y - 1) * S, c.width, 2 * S);
    for (const e of [-1.02, .84]) { g.save(); g.beginPath(); g.rect(0, (y + e) * S, c.width, .18 * S); g.clip(); g.globalAlpha = .85; g.fillStyle = '#ffd23f'; g.fillRect(0, (y + e) * S, c.width, S); g.strokeStyle = '#2a2f3d'; g.lineWidth = S * .17; for (let x = -1; x < W + 1; x += .42) line(() => { g.moveTo(x * S, (y + e + .3) * S); g.lineTo((x + .4) * S, (y + e - .1) * S); }); g.restore(); }
    g.globalAlpha = .42; g.strokeStyle = cream; g.lineWidth = S * .13; g.lineJoin = 'miter'; for (const q of [.17, .83]) for (const o of [-.36, .16]) { const x = W * q + o * dir; line(() => { g.moveTo((x - .2 * dir) * S, (y - .46) * S); g.lineTo((x + .24 * dir) * S, y * S); g.lineTo((x - .2 * dir) * S, (y + .46) * S); }); }
  }
  if (map.mode === 'ball') {
    for (const [y, col] of [[H - 4.4, TEAM_COLOR[0]], [0, TEAM_COLOR[1]]]) { g.globalAlpha = .56; g.fillStyle = col; g.fillRect(3.2 * S, y * S, 10.6 * S, 4.4 * S); }
    g.globalAlpha = .82; g.strokeStyle = g.fillStyle = '#fffbea'; g.lineWidth = 7;
    line(() => { g.moveTo(0, cy); g.lineTo(c.width, cy); }); line(() => g.arc(cx, cy, 2.6 * S, 0, TAU)); g.beginPath(); g.arc(cx, cy, 11, 0, TAU); g.fill();
    for (const s of [0, 1]) { g.save(); if (s) { g.translate(c.width, c.height); g.rotate(Math.PI); } g.strokeRect(3.2 * S, -9, 10.6 * S, 4.4 * S + 9); line(() => g.arc(cx, 4.4 * S, 1.5 * S, 0, Math.PI)); g.restore(); }
  } else if (map.mode === 'drill') {
    const [x, y, r] = map.goal; g.globalAlpha = .8; g.strokeStyle = '#ffd23f'; g.lineWidth = 8; line(() => g.arc(x * S, y * S, r * S, 0, TAU));
  } else if (map.mode !== 'solo') {
    for (const [y, col] of [[H - 2, TEAM_COLOR[0]], [0, TEAM_COLOR[1]]]) { g.globalAlpha = .42; g.fillStyle = col; g.fillRect(4 * S, y * S, 9 * S, 2 * S); g.globalAlpha = .55; g.strokeStyle = cream; g.lineWidth = 7; g.save(); g.beginPath(); g.rect(4 * S, y * S, 9 * S, 2 * S); g.clip(); g.strokeRect(4 * S + 6, y * S + 6, 9 * S - 12, 2 * S - 12); g.restore(); }
  }
  if (map.mode === 'token') {
    g.globalAlpha = .4; g.strokeStyle = cream; g.lineWidth = 6; g.setLineDash([26, 22]); line(() => { g.moveTo(0, cy); g.lineTo(cx - 2.7 * S, cy); g.moveTo(cx + 2.7 * S, cy); g.lineTo(c.width, cy); }); g.setLineDash([]);
    g.globalAlpha = .22; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(cx, cy, 2.6 * S, 0, TAU); g.fill(); g.globalAlpha = .8; g.strokeStyle = '#ffd23f'; g.lineWidth = 8; line(() => g.arc(cx, cy, 2.6 * S, 0, TAU));
  }
  for (const [x, y, r] of map.spots || []) {       // 黃金攤位：斜條紋外框，中間的「攤」字在 world.js 貼上去
    g.save(); g.beginPath(); g.arc(x * S, y * S, (r + .28) * S, 0, TAU); g.arc(x * S, y * S, r * S, 0, TAU, true); g.clip(); g.globalAlpha = .9; g.fillStyle = '#ffd23f'; g.fillRect((x - r - 1) * S, (y - r - 1) * S, (r + 1) * 2 * S, (r + 1) * 2 * S); g.strokeStyle = '#2a2f3d'; g.lineWidth = S * .24; for (let k = -12; k < 12; k++) line(() => { g.moveTo((x + k * .62 - 3) * S, (y - 4) * S); g.lineTo((x + k * .62 + 3) * S, (y + 4) * S); }); g.restore();
    g.globalAlpha = .3; g.fillStyle = cream; g.beginPath(); g.arc(x * S, y * S, r * S, 0, TAU); g.fill();
  }
  // 攤位燈光灑進來
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 1;
  const pool = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,226,150,${a})`); q.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let y = 2.5; y < H; y += 3.65) { pool(0, y * S, 4.2 * S, .85); pool(c.width, y * S, 4.2 * S, .85); } for (let x = 1.5; x < W; x += 3.5) pool(x * S, 0, 4 * S, .8); pool(cx, cy, 5 * S, .85);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
