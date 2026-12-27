
// ============================================================
// 7. 3D 積木：用圓球、圓柱、圓角方塊拼出所有模型
// ============================================================
const TEAM_COLOR = ['#2e9dff', '#ff4a3d'];          // 我方藍、敵方紅
const INK = '#1c2230';                              // 描邊的顏色

const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 190, 250, 255]), 5, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toonMat = (o = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });

// 描邊：同一個模型往外撐一點、只畫背面、塗深色
function inkMat(thick = .032, color = INK) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOut;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += aOut * ${thick.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'ink' + thick;
  return m;
}
const INK_MAT = inkMat(), INK_THIN = inkMat(.022), INK_WALL = inkMat(.03, '#20302f');

const shapes = {
  box(w, h, d, r = .05, k = 2) {                    // 圓角方塊
    const n = 2 * k + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), half = .5 / n;
    r = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const sx = Math.sign(v.x), sy = Math.sign(v.y), sz = Math.sign(v.z);
      v.set(v.x - sx * half, v.y - sy * half, v.z - sz * half).normalize();
      p.setXYZ(i, sx * (w / 2 - r) + v.x * r, sy * (h / 2 - r) + v.y * r, sz * (d / 2 - r) + v.z * r); q.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  },
  ball: (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b),
  dome: (r, a = 16, b = 7) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, Math.PI / 2),
  tube: (rt, rb, h, a = 16) => new THREE.CylinderGeometry(rt, rb, h, a),
  cone: (r, h, a = 12) => new THREE.ConeGeometry(r, h, a),
  ring: (R, r, arc = TAU, a = 20, b = 7) => new THREE.TorusGeometry(R, r, b, a, arc),
  pill: (r, h, a = 14) => new THREE.CapsuleGeometry(r, h, 5, a)
};
// 同尺寸的形狀只做一次，重複拿來用（做好之後不會再改它）
for (const k of Object.keys(shapes)) { const make = shapes[k], done = new Map(); shapes[k] = (...a) => { const id = a.join(); return done.get(id) || done.set(id, make(...a)).get(id); }; }
// 描邊要往哪裡撐：同一個位置的頂點把法線加起來，邊角才不會裂開
function outward(geo) {
  if (geo.userData.out) return geo.userData.out;
  const P = geo.attributes.position, N = geo.attributes.normal, sum = new Map(), out = new Float32Array(P.count * 3), at = [], v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 2e3) * 1e10 + Math.round(P.getY(i) * 2e3) * 1e5 + Math.round(P.getZ(i) * 2e3), a = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k); a.add(v.fromBufferAttribute(N, i)); at.push(a); }
  at.forEach((a, i) => { v.copy(a).normalize().toArray(out, i * 3); }); return geo.userData.out = out;
}

// 把很多零件黏成一個模型（一次畫完，手機才跑得順）
class Kit {
  constructor(swap) { this.p = []; this.n = []; this.c = []; this.o = []; this.i = []; this.swap = swap; }          // swap：換口味時的顏色對照表
  // t: {x,y,z 位置; rx,ry,rz 旋轉; sx,sy,sz,s 縮放; flat:true 不描邊}
  add(geo, color, t = {}) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(t.x || 0, t.y || 0, t.z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')),
      new THREE.Vector3((t.sx || 1) * (t.s || 1), (t.sy || 1) * (t.s || 1), (t.sz || 1) * (t.s || 1)));
    const nm = new THREE.Matrix3().getNormalMatrix(m), P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3, out = t.flat ? null : outward(geo), v = new THREE.Vector3();
    const col = new THREE.Color(this.swap?.[color] || color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(col.r, col.g, col.b);
      if (t.flat) this.o.push(0, 0, 0); else { v.fromArray(out, i * 3).applyMatrix3(nm).normalize(); this.o.push(v.x, v.y, v.z); }
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(geo.index.getX(i) + base); else for (let i = 0; i < P.count; i++) this.i.push(i + base);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(this.o, 3));
    g.setIndex(this.i); return g;
  }
  mesh(mat, ink = INK_MAT) {
    const g = this.geo(), m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = false;
    if (ink) { const o = new THREE.Mesh(g, ink); o.raycast = () => {}; m.add(o); }
    return m;
  }
}
