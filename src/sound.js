
// ============================================================
// 17. 音效與配樂：全部用程式即時合成，不需要音檔
// ============================================================
const VOL = { sfx: 3.4, music: .48 };                 // 兩條音軌的音量
class Sound {
  constructor() { this.sfxOn = true; this.musicOn = true; this.vol = [1, 1]; this.speed = 1; this.step = 0; this.last = {}; Object.assign(this, Sound.SONG.token); this.scale = [0, 2, 4, 7, 9]; }
  // 瀏覽器規定要先點一下畫面才能出聲
  unlock() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { this.build(new A()); } catch { return; }
    }
    if (this.ctx.state !== 'running') this.ctx.resume?.().catch?.(() => {});
  }
  build(c) {
    this.ctx = c; const out = this.out = c.createDynamicsCompressor(); out.threshold.value = -13; out.knee.value = 8; out.ratio.value = 9; out.attack.value = .002; out.release.value = .16;
    const master = c.createGain(); master.gain.value = .95; out.connect(master); master.connect(c.destination);
    this.fx = c.createGain(); this.fx.gain.value = this.level(0); this.fx.connect(out);
    this.mus = c.createGain(); this.mus.gain.value = this.level(1); this.mus.connect(out);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = n;
  }
  // 音量用平方換算，拉桿拉到一半聽起來才像一半
  level(i) { return (i ? this.musicOn : this.sfxOn) ? this.vol[i] ** 2 * (i ? VOL.music * (this.tr ? .22 : 1) : VOL.sfx) : 0; }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.fx.gain.setTargetAtTime(this.level(0), t, .03); this.mus.gain.setTargetAtTime(this.level(1), t, .06); }
  setSfx(on) { this.sfxOn = on; if (on && !this.vol[0]) this.vol[0] = 1; this.apply(); }
  setMusic(on) { this.musicOn = on; if (on && !this.vol[1]) this.vol[1] = 1; this.apply(); }
  setVol(i, v) { this.vol[i] = v; if (i) this.musicOn = v > 0; else this.sfxOn = v > 0; this.apply(); }

  // f 起始頻率 → f2 結束頻率；a 秒數；v 音量；at 延遲
  tone(bus, f, f2, a, { type = 'sine', v = .3, at = 0, pan = 0, up = .004, t0 } = {}) {
    const c = this.ctx, t = (t0 ?? c.currentTime) + at, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + a);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + up); g.gain.exponentialRampToValueAtTime(.0001, t + a);
    o.connect(g); this.route(g, bus, pan); o.start(t); o.stop(t + a + .02);
  }
  noise(bus, a, { type = 'lowpass', f = 1000, f2 = f, q = .8, v = .3, at = 0, pan = 0, t0 } = {}) {
    const c = this.ctx, t = (t0 ?? c.currentTime) + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + a);
    g.gain.setValueAtTime(Math.max(.0002, v), t); g.gain.exponentialRampToValueAtTime(.0001, t + a); s.connect(b); b.connect(g); this.route(g, bus, pan); s.start(t, Math.random() * .7, a + .05);
  }
  route(node, bus, pan) { if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(bus); } else node.connect(bus); }

  play(name, { v = 1, pan = 0, p = 1 } = {}) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime; if (now - (this.last[name] || 0) < .035) return; this.last[name] = now;      // 同一種音效不要疊太多
    const b = this.fx, r = p * (.95 + Math.random() * .1), T = (f, f2, a, o = {}) => this.tone(b, f * r, f2 * r, a, { ...o, v: (o.v ?? .3) * v, pan }), N = (a, o = {}) => this.noise(b, a, { ...o, v: (o.v ?? .3) * v, pan });
    ({
      pearl() { for (let i = 0; i < 3; i++) T(460 - i * 50, 170, .075, { v: .28, at: i * .022 }); N(.05, { type: 'highpass', f: 2600, v: .1 }); },
      skewer() { N(.1, { type: 'bandpass', f: 4200, f2: 1100, q: 1.4, v: .36 }); T(980, 330, .08, { type: 'triangle', v: .2 }); },
      ice() { T(1500, 760, .09, { type: 'triangle', v: .24 }); T(2250, 1500, .06, { v: .1, at: .015 }); N(.05, { type: 'highpass', f: 5000, v: .12 }); },
      tofu() { T(190, 430, .16, { type: 'triangle', v: .3 }); N(.12, { type: 'bandpass', f: 600, f2: 1500, v: .13 }); },
      fist() { N(.07, { f: 900, f2: 260, v: .42 }); T(170, 70, .08, { v: .3 }); },
      hit() { N(.06, { type: 'bandpass', f: 1300, f2: 600, q: 1, v: .36 }); T(330, 140, .07, { type: 'square', v: .1 }); },
      hurt() { T(210, 75, .17, { type: 'sawtooth', v: .2 }); N(.1, { f: 700, v: .3 }); },
      empty() { T(240, 200, .05, { type: 'square', v: .08 }); T(190, 160, .06, { type: 'square', v: .08, at: .07 }); },
      super() { T(150, 640, .26, { type: 'sawtooth', v: .13 }); T(90, 45, .4, { v: .5, at: .05 }); N(.35, { f: 2600, f2: 200, v: .32, at: .04 }); },
      ready() { [523, 659, 784, 1047].forEach((f, i) => T(f, f, .16, { type: 'triangle', v: .24, at: i * .06 })); },
      land() { T(130, 48, .2, { v: .5 }); N(.2, { f: 1300, f2: 220, v: .36 }); },
      smash() { N(.24, { type: 'bandpass', f: 1500, f2: 300, q: .7, v: .5 }); [700, 520, 390].forEach((f, i) => T(f, f * .6, .05, { type: 'square', v: .08, at: i * .035 })); },
      ko() { N(.3, { f: 2400, f2: 150, v: .42 }); T(420, 60, .34, { type: 'square', v: .14 }); },
      kill() { [659, 880, 1319].forEach((f, i) => T(f, f, .13, { type: 'square', v: .11, at: .04 + i * .065 })); },
      coin() { T(988, 988, .07, { type: 'square', v: .1 }); T(1319, 1319, .2, { type: 'square', v: .1, at: .065 }); },
      pop() { T(380, 900, .1, { v: .32 }); T(1200, 1200, .05, { type: 'triangle', v: .1, at: .08 }); },
      heal() { T(660, 660, .1, { v: .13 }); T(880, 880, .16, { v: .13, at: .07 }); },
      respawn() { [392, 523, 784].forEach((f, i) => T(f, f, .16, { v: .2, at: i * .07 })); },
      tick() { T(1250, 1100, .045, { type: 'triangle', v: .22 }); }, tock() { T(1650, 1300, .07, { type: 'square', v: .15 }); T(825, 650, .1, { type: 'triangle', v: .22 }); },
      gong() { [262, 523, 659, 784].forEach(f => T(f, f, .7, { type: 'triangle', v: .15 })); N(.3, { type: 'highpass', f: 5000, v: .08 }); },
      alarm() { [0, .2, .4].forEach(at => { T(622, 622, .13, { type: 'square', v: .11, at }); T(440, 440, .13, { type: 'square', v: .11, at: at + .1 }); }); },
      cancel() { T(500, 260, .18, { type: 'triangle', v: .2 }); }, count() { T(440, 440, .13, { type: 'square', v: .13 }); T(220, 220, .15, { type: 'triangle', v: .25 }); },
      talk() { [0, .07, .15].forEach((at, i) => T([420, 520, 470][i], [470, 440, 380][i], .075, { type: 'triangle', v: .22, at })); },
      horn() { for (const at of [0, .2]) { T(392, 388, .13, { type: 'square', v: .1, at }); T(494, 489, .13, { type: 'square', v: .09, at }); } },
      crash() { T(150, 42, .26, { v: .6 }); N(.22, { f: 2200, f2: 240, v: .5 }); [880, 660, 1100].forEach((f, i) => T(f, f * .8, .06, { type: 'square', v: .07, at: .03 + i * .04 })); },
      kick() { T(210, 62, .13, { v: .55 }); N(.05, { type: 'bandpass', f: 1800, f2: 700, v: .3 }); }, bump() { T(300, 150, .07, { type: 'triangle', v: .3 }); },
      whistle() { for (const [at, a] of [[0, .12], [.17, .34]]) { T(2350, 2300, a, { type: 'square', v: .06, at }); T(2480, 2430, a, { type: 'triangle', v: .1, at }); } },
      splash() { N(.55, { type: 'bandpass', f: 1100, f2: 380, q: .6, v: .6 }); T(120, 40, .35, { v: .5 }); [0, .08, .17].forEach((at, i) => T(520 + i * 160, 900 + i * 200, .08, { v: .16, at: at + .12 })); },
      clap() { for (let i = 0; i < 18; i++) { const q = Math.random(); N(.03 + q * .015, { type: 'bandpass', f: 1200 + Math.random() * 1500, q: 1.1, v: .13 + q * .1, at: .08 + Math.random() ** 1.3 * .85 }); } },      // 客人拍手
      cheer() { N(1.3, { type: 'bandpass', f: 1200, f2: 1700, q: .5, v: .22, at: .1 }); [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, f, .22, { type: 'square', v: .09, at: .12 + i * .09 })); }, aww() { N(.8, { type: 'bandpass', f: 700, f2: 380, q: .7, v: .2, at: .1 }); T(392, 262, .5, { type: 'triangle', v: .2, at: .12 }); },
      go() { [523, 659, 784, 1047].forEach(f => T(f, f, .38, { type: 'square', v: .075 })); N(.25, { type: 'highpass', f: 3500, v: .15 }); },
      bounce() { T(300, 560, .09, { v: .34 }); T(600, 300, .08, { type: 'triangle', v: .16, at: .05 }); },
      kernel() { T(720, 260, .05, { type: 'square', v: .1 }); N(.04, { type: 'bandpass', f: 2400, f2: 1200, v: .24 }); },
      popcorn() { for (let i = 0; i < 9; i++) { const at = i * .026 + Math.random() * .02; T(520 + Math.random() * 700, 260, .045, { type: 'triangle', v: .24, at }); N(.03, { type: 'highpass', f: 3000, v: .16, at }); } T(140, 60, .16, { v: .4 }); },
      fluff() { N(.2, { type: 'bandpass', f: 700, f2: 1700, q: .8, v: .2 }); T(520, 700, .15, { v: .16 }); T(780, 1040, .12, { v: .08, at: .05 }); },
      armor() { [523, 659, 880, 1175].forEach((f, i) => T(f, f * 1.01, .3, { v: .13, at: i * .05 })); N(.4, { type: 'bandpass', f: 900, f2: 2600, v: .1 }); },
      block() { T(880, 620, .08, { v: .2 }); N(.06, { type: 'bandpass', f: 1000, v: .16 }); },
      leap() { T(180, 760, .24, { type: 'triangle', v: .32 }); N(.22, { type: 'bandpass', f: 500, f2: 2200, v: .16 }); },
      knock() { T(230, 120, .07, { type: 'square', v: .12 }); N(.05, { type: 'bandpass', f: 900, v: .3 }); },
      chili() { T(440, 1320, .16, { type: 'sawtooth', v: .08 }); [659, 988, 1319].forEach((f, i) => T(f, f, .12, { type: 'square', v: .09, at: .05 + i * .05 })); },
      own() { [440, 587, 880].forEach((f, i) => T(f, f, .15, { type: 'triangle', v: .22, at: i * .06 })); }, lost() { [587, 440, 330].forEach((f, i) => T(f, f, .15, { type: 'triangle', v: .2, at: i * .07 })); },
      drape() { N(.26, { type: 'bandpass', f: 900, f2: 260, q: .6, v: .22 }); }, point() { T(1100, 1240, .035, { type: 'triangle', v: .13 }); },
      rankUp() { [[523, 0], [659, .1], [784, .2], [1047, .3], [1319, .44], [1568, .58]].forEach(([f, at]) => { T(f, f, .34, { type: 'square', v: .09, at }); T(f / 2, f / 2, .34, { type: 'triangle', v: .16, at }); }); N(.9, { type: 'highpass', f: 5200, v: .08, at: .44 }); },
      combo() { [523, 659, 784, 1047].forEach((f, i) => { T(f, f, .13, { type: 'square', v: .1, at: i * .055 }); T(f * 2, f * 2, .1, { type: 'triangle', v: .12, at: i * .055 }); }); N(.12, { type: 'highpass', f: 4000, v: .14, at: .17 }); },
      stamp() { T(190, 70, .11, { v: .5 }); N(.05, { type: 'lowpass', f: 1500, v: .4 }); T(900, 700, .04, { type: 'triangle', v: .12 }); },
      unlock() { [[659, 0], [784, .09], [1047, .18], [1319, .3], [1568, .42]].forEach(([f, at]) => { T(f, f, .3, { type: 'triangle', v: .22, at }); T(f * 2, f * 2, .16, { type: 'sine', v: .08, at }); }); },
      step() { [784, 1175].forEach((f, i) => T(f, f, .16, { type: 'triangle', v: .24, at: i * .08 })); },
      beat() { T(125, 82, .11, { v: .42 }); T(112, 74, .12, { v: .32, at: .17 }); },
      ui() { T(620, 820, .05, { type: 'triangle', v: .2 }); }, pickHero() { T(392, 523, .07, { type: 'triangle', v: .25 }); T(659, 784, .09, { type: 'triangle', v: .22, at: .06 }); },
      win() { [[523, 0], [659, .13], [784, .26], [1047, .39], [784, .56], [1047, .69], [1319, .84]].forEach(([f, at]) => { T(f, f, .26, { type: 'square', v: .1, at }); T(f / 2, f / 2, .3, { type: 'triangle', v: .18, at }); }); },
      lose() { [[440, 0], [392, .2], [349, .4], [262, .62]].forEach(([f, at]) => T(f, f * .98, .32, { type: 'triangle', v: .24, at })); }
    })[name]?.();
  }

  // ---- 配樂：五聲音階的八小節循環，倒數時會加快；最後一攤用小調，聽起來比較緊張 ----
  tempo(k) { this.speed = k; }
  startMusic(mode) { if (this.timer && this.song === mode) return; clearInterval(this.timer); const m = Sound.SONG[mode] || Sound.SONG.token; this.song = mode; this.key = m.key; this.scale = m.scale || [0, 2, 4, 7, 9]; this.bpm = m.bpm; this.soft = !!m.soft; this.tune = m.tune; this.root = m.root; this.speed = 1; this.step = 0; this.next = 0; this.timer = setInterval(() => this.pump(), 60); }
  stopMusic() { clearInterval(this.timer); this.timer = null; this.speed = 1; if (this.tr) this.tr.g.gain.setTargetAtTime(.0001, this.ctx.currentTime, .05); }
  pump() {
    const c = this.ctx; if (!c || c.state !== 'running') { this.next = 0; return; } if (this.tr) this.elise(); if (!this.musicOn) { this.next = 0; return; }
    if (!this.next || this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .18) { this.note(this.step, this.next); this.step = (this.step + 1) % 128; this.next += 60 / (this.bpm * this.speed) / 4; }
  }
  // ---- 垃圾車：車頂喇叭放著貝多芬的《給愛麗絲》，配樂會先讓開；離得越近越大聲 ----
  truck(on) {
    const c = this.ctx; if (!on) { const q = this.tr; this.tr = null; if (!q) return; q.g.gain.setTargetAtTime(.0001, c.currentTime, .2); setTimeout(() => { q.o.stop(); q.g.disconnect(); }, 1300); this.apply(); return; }
    if (this.tr || !c) return; const g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner?.() || c.createGain(), o = c.createOscillator(), lp = c.createBiquadFilter(), h = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = .55; g.gain.value = .0001; f.connect(g); g.connect(p); p.connect(this.fx);      // 小喇叭的聲音：低音和高音都不見
    o.type = 'sawtooth'; o.frequency.value = 46; lp.type = 'lowpass'; lp.frequency.value = 170; h.gain.value = 0; o.connect(lp); lp.connect(h); h.connect(g); o.start(); this.tr = { g, f, p, o, h, i: 0, next: 0 }; this.apply();
  }
  truckAt(d, dx) { const q = this.tr; if (!q || !this.timer) return; const t = this.ctx.currentTime, k = clamp(1 - d / 15, 0, 1); q.g.gain.setTargetAtTime(.32 + k * .5, t, .1); q.h.gain.setTargetAtTime(k * k * .42, t, .1); if (q.p.pan) q.p.pan.setTargetAtTime(clamp(dx / 9, -.75, .75), t, .1); }
  elise() {
    const q = this.tr, c = this.ctx, L = .132; if (!q.next || q.next < c.currentTime - .3) q.next = c.currentTime + .05;
    while (q.next < c.currentTime + .2) { const n = Sound.ELISE[q.i++ % Sound.ELISE.length]; if (n !== null) { const f = 880 * 2 ** (n / 12), a = L * 1.7; this.tone(q.f, f, f, a, { type: 'square', v: .2, t0: q.next }); this.tone(q.f, f * 2.003, f * 2.003, a * .7, { type: 'square', v: .05, t0: q.next }); } q.next += L; }
  }
  note(s, t0) {
    const b = this.mus, bar = s >> 4, q = s & 15, D = this.scale, hz = n => this.key * 2 ** ((D[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
    if (!(s & 1)) { const n = this.tune[bar][q >> 1]; if (n !== null) { this.tone(b, hz(n), hz(n), .3, { type: 'triangle', v: .34, t0, up: .003 }); this.tone(b, hz(n + 5), hz(n + 5), .11, { type: 'square', v: .05, t0, up: .002 }); } }
    const root = this.root[bar]; if (this.soft) {      // 選單：慢慢的撥弦，沒有鼓
      for (const [at, n] of [[0, 0], [4, 2], [8, 4], [12, 2]]) if (q === at) this.tone(b, hz(root + n) / 2, hz(root + n) / 2, .5, { type: 'triangle', v: at ? .16 : .3, t0, up: .008 }); if (q % 8 === 4) this.noise(b, .05, { type: 'highpass', f: 6500, v: .05, t0 }); return;
    }
    if (q === 0 || q === 6 || q === 8 || q === 14) this.tone(b, hz(root) / 2, hz(root) / 2, .22, { type: 'triangle', v: .5, t0, up: .006 });
    if (q % 8 === 0) this.tone(b, 130, 46, .13, { v: .62, t0 }); if (q % 8 === 4) this.noise(b, .09, { type: 'bandpass', f: 1900, q: .7, v: .26, t0 });
    if (!(s & 1)) this.noise(b, .03, { type: 'highpass', f: 7500, v: q % 4 === 2 ? .13 : .06, t0 }); if (q === 3 || q === 11 || q === 14) this.tone(b, 1050, 980, .035, { type: 'triangle', v: .16, t0 });
  }
}
const _ = null;
// 《給愛麗絲》開頭八小節，一格是一個十六分音符，數字是離 A 幾個半音
Sound.ELISE = [7, 6, 7, 6, 7, 2, 5, 3, 0, _, _, -9, -5, 0, 2, _, _, -5, -1, 2, 3, _, _, -5, 7, 6, 7, 6, 7, 2, 5, 3, 0, _, _, -9, -5, 0, 2, _, _, -5, 3, 2, 0, _, _, _];
// 每種模式一首。tune 是八小節的旋律（五聲音階的第幾個音，_ 是休息），root 是每小節的低音
Sound.SONG = {
  token: { key: 293.66, bpm: 116, root: [0, 0, 4, 3, 4, 0, 1, 0], tune: [[3, _, 4, 5, 6, _, 5, 4], [3, _, 2, 3, 4, _, _, _], [5, _, 5, 4, 3, 2, 1, 2], [3, _, _, 2, 1, _, _, _], [2, _, 3, 4, 5, _, 4, 3], [7, _, 6, 5, 4, _, 3, _], [4, 5, 4, 3, 2, _, 1, 2], [0, _, _, 3, 5, _, _, _]] },
  ball: { key: 329.63, bpm: 126, root: [0, 0, 3, 4, 0, 3, 4, 0], tune: [[5, _, 5, 6, 7, _, 5, _], [4, _, 4, 5, 6, _, _, _], [5, 6, 7, _, 8, _, 7, 6], [5, _, 4, _, 3, _, _, _], [3, 3, _, 4, 5, _, 3, _], [6, 6, _, 5, 4, _, _, _], [5, _, 6, 5, 4, 3, 2, _], [3, _, _, 5, 3, _, _, _]] },
  zone: { key: 261.63, bpm: 112, root: [0, 3, 0, 4, 3, 4, 1, 0], tune: [[0, _, 3, _, 2, 3, _, 4], [5, _, 4, 3, _, 2, _, _], [0, _, 3, _, 2, 3, _, 5], [6, _, 5, 4, 3, _, _, _], [7, _, 6, 5, _, 4, 5, _], [6, _, 5, 4, _, 3, _, _], [4, 3, 2, _, 3, 2, 1, _], [0, _, 2, _, 0, _, _, _]] },
  solo: { key: 246.94, bpm: 120, scale: [0, 3, 5, 7, 10], root: [0, 0, 3, 0, 3, 0, 4, 0], tune: [[5, _, _, 7, 8, _, 7, _], [9, _, 8, 7, 5, _, _, _], [5, _, _, 7, 8, _, 10, _], [9, 8, _, 7, 8, _, _, _], [10, _, 10, 9, 8, _, 9, _], [8, _, 7, _, 5, _, 7, _], [8, 8, 7, _, 6, 6, 5, _], [5, _, _, _, 5, _, _, _]] },
  menu: { key: 293.66, bpm: 86, soft: true, root: [0, 3, 4, 0, 3, 4, 1, 0], tune: [[3, _, _, 5, _, _, 4, _], [3, _, _, _, 2, _, _, _], [4, _, _, 5, _, _, 6, _], [5, _, _, _, _, _, _, _], [7, _, _, 6, _, _, 5, _], [4, _, _, 5, 3, _, _, _], [2, _, _, 3, _, _, 4, _], [3, _, _, _, _, _, _, _]] }
};
