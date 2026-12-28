// ============================================================
// 19b. 戰績圖：上半是頒獎台的照片，下半是帳單，角落有掃了就能玩的條碼
// ============================================================
const SITE = 'kungmengchien.uk/night-market-game';
const QR = { n: 29, bits: '1fd3887f104c93411745a15d1741db5d174ad75d104544411fd5557f0016a0001b4e5c411f896e3608e6a044042f79d9074b236116b8fc7f0bdbab45019215e50850a3281b17a716196aaf191c21937c1c5559fe001c65181fc93358104c4b12175d53fa17596ca1174576b7105904ed1fd77360' };      // https://kungmengchien.uk/night-market-game/ 的 QR code，一列八個十六進位數字
function drawQR(g, x, y, S) {
  const n = QR.n, c = Math.floor(S / (n + 6)), o = (S - c * n) / 2; g.fillStyle = '#fff'; rbox(g, x, y, S, S, 16); g.fill(); g.fillStyle = '#1c2230';
  for (let r = 0; r < n; r++) { const row = parseInt(QR.bits.slice(r * 8, r * 8 + 8), 16); for (let q = 0; q < n; q++) if (row >>> (n - 1 - q) & 1) g.fillRect(x + o + q * c, y + o + r * c, c, c); }
}
// d：{ photo 頒獎台照片, title 結果, win, best 是不是最佳, lines 幾行說明, stats [[數字, 名稱]…], day }
function drawCard(d) {
  const X = 1080, Y = 1350, top = 806, c = document.createElement('canvas'), g = c.getContext('2d'), R = '"Yeshi Round","PingFang TC","Noto Sans TC",sans-serif'; c.width = X; c.height = Y;
  g.drawImage(d.photo, 0, 0, X, top + 60); const sh = g.createLinearGradient(0, 0, 0, 260); sh.addColorStop(0, '#0b1c20b0'); sh.addColorStop(1, '#0b1c2000'); g.fillStyle = sh; g.fillRect(0, 0, X, 260);
  // 招牌
  g.save(); g.translate(52, 44); g.rotate(-.03); g.fillStyle = '#1c2230'; rbox(g, 0, 0, 420, 140, 26); g.fill(); g.fillStyle = '#d9362b'; rbox(g, 8, 8, 404, 124, 20); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; rbox(g, 20, 20, 380, 100, 12); g.stroke();
  g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `84px ${FONT_SIGN}`; g.fillText('夜市搶攤', 210, 74); g.restore();
  // 帳單：上緣是撕下來的鋸齒
  g.fillStyle = '#fff1cd'; g.beginPath(); g.moveTo(0, Y); g.lineTo(0, top + 12); for (let x = 0; x < X; x += 36) { g.lineTo(x + 6, top + 12); g.arc(x + 18, top + 12, 12, Math.PI, 0, true); } g.lineTo(X, top + 12); g.lineTo(X, Y); g.fill();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = d.win ? '#bf3027' : '#3c5a60'; g.font = `900 104px ${R}`; g.fillText(d.title, 54, top + 146);
  g.fillStyle = '#7a3a2a'; g.font = `700 34px ${R}`; d.lines.forEach((t, i) => g.fillText(t, 58, top + 204 + i * 46));
  if (d.best) {      // 最佳的人多蓋一個章
    g.save(); g.translate(X - 158, top + 136); g.rotate(.17); g.globalAlpha = .88; g.strokeStyle = g.fillStyle = '#d9362b'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 98, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.stroke(); g.textAlign = 'center'; g.font = `900 60px ${R}`; g.fillText('今晚', 0, -8); g.fillText('最佳', 0, 56); g.restore();
  }
  g.strokeStyle = '#bf302766'; g.lineWidth = 3; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(54, top + 276); g.lineTo(X - 54, top + 276); g.stroke(); g.setLineDash([]);
  const w = 178; d.stats.forEach(([n, t], i) => { const x = 58 + i * w; g.fillStyle = '#1c2230'; let s = 78; do g.font = `900 ${s}px ${R}`; while (g.measureText(n).width > w - 18 && (s -= 4) > 40); g.fillText(n, x, top + 374); g.fillStyle = '#8a4a33'; g.font = `700 32px ${R}`; g.fillText(t, x, top + 420); });
  drawQR(g, X - 54 - 224, top + 300, 224); g.fillStyle = '#7a3a2a'; g.font = `700 28px ${R}`; g.fillText(d.day, 58, Y - 62); g.fillStyle = '#1c2230'; g.font = `900 30px ${R}`; g.fillText(SITE, 58, Y - 24); return c;
}
