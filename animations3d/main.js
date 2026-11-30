// "Птенец Пик встречает рассвет" — one 10 s storyboard, many 3D / 2.5D / 2D styles.
import * as THREE from 'three';

const W = 1920, H = 1080, FPS = 30, TAU = Math.PI * 2;
const Q = new URLSearchParams(location.search), STYLE = Q.get('style') || 'cartoon';

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eob = t => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grad3 = (a, b, c, t) => t < .5 ? mix(a, b, t * 2) : mix(b, c, (t - .5) * 2);
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => mulberry((n * 9973 + 17) | 0)();
const col3 = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const hexOf = c => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);

// ---------- shared timeline ----------
const dawn = t => smooth(t / 6.5);
const TITLE_T = 7.2, TEXT = 'ПРИВЕТ!';
function jumpPhase(t, t0, D, Hh) {
  // returns {y, sy, sxz, air} or null
  if (t > t0 - .32 && t < t0) { const k = smooth((t - (t0 - .32)) / .32); return { y: 0, sy: 1 - .24 * k, sxz: 1 + .14 * k, air: 0 }; }
  if (t >= t0 && t < t0 + D) { const u = (t - t0) / D, e = Math.pow(Math.abs(1 - 2 * u), 1.6); return { y: 4 * Hh * u * (1 - u), sy: 1 + .24 * e, sxz: 1 - .11 * e, air: 1, u }; }
  if (t >= t0 + D && t < t0 + D + .6) { const k = (t - t0 - D) / .6; const sq = .26 * Math.exp(-5 * k) * Math.cos(k * 11); return { y: 0, sy: 1 - sq, sxz: 1 + sq * .55, air: 0 }; }
  return null;
}
const J1 = [3.55, 1.15, 1.35], J2 = [7.6, .95, .95];
function charState(t) {
  let open = t < 2.55 ? 0 : smooth((t - 2.55) / .2);
  for (const b of [5.7, 9.6]) { const k = Math.abs(t - b); if (k < .1) open = Math.min(open, k / .1); }
  let y = 0, sy = 1, sxz = 1, air = 0;
  if (t < 2.55) { const br = Math.sin(t * 2.6); sy = 1 + .04 * br; sxz = 1 - .022 * br; }
  // startle pop when waking
  if (t > 2.55 && t < 2.95) { const k = Math.sin(Math.PI * (t - 2.55) / .4); sy += .1 * k; sxz -= .05 * k; }
  const j = jumpPhase(t, ...J1) || jumpPhase(t, ...J2);
  if (j) { y = j.y; sy *= j.sy; sxz *= j.sxz; air = j.air; }
  if (t > 8.7) { const k = Math.abs(Math.sin((t - 8.7) * 7)) * .05 * (1 - smooth((t - 8.7) / 1.3)); y += k * .6; }
  const turn = .55 * Math.sin(Math.PI * clamp((t - 2.85) / 1.0)); // glance at the sun (to the right)
  // wings
  let wl = .12, wr = .12;
  const flap = (s) => .55 + .75 * Math.sin(t * 34) * s;
  if (air) { wl = flap(1); wr = flap(1); }
  const wave = smooth((t - 4.95) / .25) * (1 - smooth((t - 7.0) / .3));
  if (wave > 0 && !air) { wr = lerp(wr, 2.25 + .38 * Math.sin((t - 4.95) * 15), wave); wl = lerp(wl, .3, wave); }
  if (t > 8.55) { const k = smooth((t - 8.55) / .3); wl = lerp(wl, 1.5 + .2 * Math.sin(t * 9), k); wr = lerp(wr, 1.5 + .2 * Math.sin(t * 9 + 1), k); }
  if (t < 2.55) { wl = wr = .08 + .02 * Math.sin(t * 2.6); }
  const happy = t > 4.9 ? 1 : 0;
  // tuft follow-through: reacts to vertical motion
  const yv = ((jumpPhase(t + .03, ...J1) || jumpPhase(t + .03, ...J2) || { y: 0 }).y - y) / .03;
  return { open, y, sy, sxz, turn, wl, wr, air, happy, tuft: clamp(-yv * .08, -.5, .5), look: turn };
}
const sunY3 = t => lerp(-6, 15, eio((t - .1) / 7.2));

// ---------- style table ----------
const STY = {
  cartoon: { label: '01 · 3D-МУЛЬТФИЛЬМ', mat: 'std', seg: 'hi', text: 'cartoon' },
  anime: { label: '02 · АНИМЕ (CEL-SHADING)', mat: 'toon', seg: 'hi', outline: .028, text: 'anime', paintSky: true },
  lowpoly: { label: '03 · LOW-POLY', mat: 'flat', seg: 'low', text: 'lowpoly' },
  voxel: { label: '04 · КУБИКИ (ВОКСЕЛИ)', mat: 'vox', seg: 'hi', voxel: .062, text: 'voxel' },
  clay: { label: '05 · ПЛАСТИЛИН (STOP-MOTION)', mat: 'clay', seg: 'clay', stop: 12, text: 'clay' },
  paper: { label: '06 · 2.5D БУМАЖНАЯ ДИОРАМА', mat: 'paper', seg: 'hi', flat: true, text: 'paper' },
  iso: { label: '07 · ИЗОМЕТРИЯ', mat: 'std', seg: 'hi', iso: true, text: 'iso' },
  retro: { label: '08 · РЕТРО-3D 90-х', mat: 'retro', seg: 'low', lowres: [400, 225], text: 'retro' },
  toon2d: { label: '09 · КЛАССИЧЕСКИЙ 2D-МУЛЬТФИЛЬМ', twoD: true, text: 'toon2d' },
}[STYLE];

const out = document.getElementById('out'), octx = out.getContext('2d');
const bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H; const bctx = bgC.getContext('2d');

// ---------- palette ----------
const C = { orange: 0xffa52e, cream: 0xfff1d6, beak: 0xff6b2c, pink: 0xff8aa0, white: 0xffffff, black: 0x1b1622, grass: 0x7cc65a, grass2: 0x5aa648, trunk: 0x8a5a3b, leaf: 0x46a446, leaf2: 0x63c257, rock: 0x9a9aa6, cloud: 0xffffff };

// =====================================================================
// 3D building blocks
// =====================================================================
let renderer, scene, camera, keyL, rimL, hemi, sunMesh, sunGlow, stars, rig, cloudGroups = [], lowC, lowX;
const GC = {}, MC = {};
let gradMap, paperTex, clayBumpTex;
function noise3(x, y, z) { return Math.sin(x * 1.7 + Math.sin(y * 2.3)) * Math.cos(z * 1.9 + Math.sin(x * 1.3)) * .5 + Math.sin(x * 4.1 + y * 3.7 + z * 2.9) * .25 + Math.sin(x * 7.3 - z * 6.1 + y * 5.2) * .12; }
function G(type) {
  if (GC[type]) return GC[type];
  let g; const lo = STY.seg === 'low', clay = STY.seg === 'clay';
  if (type === 'sph') g = lo ? new THREE.IcosahedronGeometry(1, 1) : new THREE.SphereGeometry(1, clay ? 80 : 56, clay ? 56 : 40);
  if (type === 'cone') g = new THREE.ConeGeometry(1, 1, lo ? 5 : 40, clay ? 8 : 1);
  if (type === 'cyl') g = new THREE.CylinderGeometry(1, 1, 1, lo ? 6 : 32, clay ? 8 : 1);
  if (type === 'box') g = new THREE.BoxGeometry(1, 1, 1);
  if (clay && type !== 'box') {
    const p = g.attributes.position, n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { n.set(p.getX(i), p.getY(i), p.getZ(i)); const d = .028 * noise3(n.x * 3, n.y * 3, n.z * 3); const len = n.length() || 1; p.setXYZ(i, n.x + n.x / len * d, n.y + n.y / len * d, n.z + n.z / len * d); }
    g.computeVertexNormals();
  }
  return GC[type] = g;
}
function canvasTex(w, h, fn, repeat = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t; }
function M(hex, o = {}) {
  const key = hex + '|' + (o.basic ? 'b' : '') + (o.side || '');
  if (MC[key]) return MC[key];
  let m;
  if (o.basic) m = new THREE.MeshBasicMaterial({ color: hex, fog: false, toneMapped: false });
  else switch (STY.mat) {
    case 'toon': m = new THREE.MeshToonMaterial({ color: hex, gradientMap: gradMap }); break;
    case 'flat': m = new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: .85 }); break;
    case 'retro': m = new THREE.MeshLambertMaterial({ color: hex, flatShading: true }); retroSnap(m); break;
    case 'clay': m = new THREE.MeshStandardMaterial({ color: hex, roughness: .58, bumpMap: clayBumpTex, bumpScale: 4 }); break;
    case 'vox': m = new THREE.MeshStandardMaterial({ color: hex, roughness: .8 }); break;
    case 'paper': m = new THREE.MeshStandardMaterial({ color: hex, roughness: .95, map: paperTex }); break;
    default: m = new THREE.MeshStandardMaterial({ color: hex, roughness: o.rough ?? .5 });
  }
  return MC[key] = m;
}
function retroSnap(m) {
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec2 res = vec2(200.0, 112.0); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * res + .5) / res * gl_Position.w;'); };
}
let outlineMat;
function primMesh(p) {
  const type = p.t === 'ell' ? 'sph' : p.t;
  const m = new THREE.Mesh(G(type), M(p.c));
  if (p.t === 'cone' || p.t === 'cyl') m.scale.set(p.s[0], p.s[1], p.s[0]); else m.scale.set(...p.s);
  m.position.set(...p.p); if (p.r) m.rotation.set(...p.r);
  m.castShadow = !p.noShadow; m.receiveShadow = true;
  return m;
}
function outlineOf(m, p, w) {
  const o = new THREE.Mesh(m.geometry, outlineMat); o.position.copy(m.position); o.rotation.copy(m.rotation);
  if (p.t === 'ell') o.scale.set(m.scale.x + w, m.scale.y + w, m.scale.z + w); else o.scale.copy(m.scale).multiplyScalar(1 + w * 4);
  return o;
}
function insideFn(prims) {
  const inv = prims.map(p => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)); return m.invert(); });
  const v = new THREE.Vector3();
  return (x, y, z) => {
    let c = -1;
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i]; v.set(x, y, z).applyMatrix4(inv[i]); const s = p.s;
      if (p.t === 'ell') { if ((v.x / s[0]) ** 2 + (v.y / s[1]) ** 2 + (v.z / s[2]) ** 2 <= 1) c = p.c; }
      else if (p.t === 'cone') { const h = s[1]; if (Math.abs(v.y) <= h / 2 && Math.hypot(v.x, v.z) <= s[0] * (.5 - v.y / h)) c = p.c; }
      else if (p.t === 'cyl') { if (Math.abs(v.y) <= s[1] / 2 && Math.hypot(v.x, v.z) <= s[0]) c = p.c; }
      else if (p.t === 'box') { if (Math.abs(v.x) <= s[0] / 2 && Math.abs(v.y) <= s[1] / 2 && Math.abs(v.z) <= s[2] / 2) c = p.c; }
    }
    return c;
  };
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function voxelize(prims, vs, clip = {}) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const p of prims) { const e = Math.max(...p.s) * (p.t === 'ell' ? 1 : .8) + vs; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.p[k] - e); mx[k] = Math.max(mx[k], p.p[k] + e); } }
  if (clip.minY !== undefined) mn[1] = Math.max(mn[1], clip.minY);
  for (const k of [0, 2]) if (clip.r) { mn[k] = Math.max(mn[k], -clip.r); mx[k] = Math.min(mx[k], clip.r); }
  const ins = insideFn(prims), nx = Math.ceil((mx[0] - mn[0]) / vs), ny = Math.ceil((mx[1] - mn[1]) / vs), nz = Math.ceil((mx[2] - mn[2]) / vs);
  const grid = new Int32Array(nx * ny * nz).fill(-1), idx = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid[idx(i, j, k)] = ins(mn[0] + (i + .5) * vs, mn[1] + (j + .5) * vs, mn[2] + (k + .5) * vs);
  const cells = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = grid[idx(i, j, k)]; if (c < 0) continue;
    const solid = (a, b, d) => a >= 0 && b >= 0 && d >= 0 && a < nx && b < ny && d < nz && grid[idx(a, b, d)] >= 0;
    if (solid(i - 1, j, k) && solid(i + 1, j, k) && solid(i, j - 1, k) && (solid(i, j + 1, k)) && solid(i, j, k - 1) && solid(i, j, k + 1)) continue;
    cells.push([i, j, k, c]);
  }
  const mesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ roughness: .8 }), cells.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  cells.forEach(([i, j, k, c], n) => {
    const jit = 1 + (hash(i * 73 + j * 151 + k * 997) - .5) * .12;
    m4.makeScale(vs * .97, vs * .97, vs * .97); m4.setPosition(mn[0] + (i + .5) * vs, mn[1] + (j + .5) * vs, mn[2] + (k + .5) * vs); mesh.setMatrixAt(n, m4);
    col.setHex(c); col.multiplyScalar(jit); mesh.setColorAt(n, col);
  });
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function make(prims, vs = STY.voxel || 0, clip) {
  if (vs) return voxelize(prims, vs, clip);
  const g = new THREE.Group();
  for (const p of prims) { const m = primMesh(p); g.add(m); if (STY.outline && !p.noOutline) g.add(outlineOf(m, p, STY.outline)); }
  return g;
}
const mirror = prims => prims.map(p => ({ ...p, p: [-p.p[0], p.p[1], p.p[2]], r: p.r ? [p.r[0], -p.r[1], -p.r[2]] : undefined }));

// ----- the character: "Пик" -----
function charPrims() {
  return {
    body: [
      { t: 'ell', s: [.62, .66, .6], p: [0, .68, 0], c: C.orange },
      { t: 'ell', s: [.44, .46, .22], p: [0, .56, .42], c: C.cream },
      { t: 'ell', s: [.09, .055, .04], p: [-.37, .66, .47], r: [0, -.6, 0], c: C.pink, noOutline: true },
      { t: 'ell', s: [.09, .055, .04], p: [.37, .66, .47], r: [0, .6, 0], c: C.pink, noOutline: true },
      { t: 'cone', s: [.11, .26], p: [0, .72, .68], r: [Math.PI / 2, 0, 0], c: C.beak },
      { t: 'cone', s: [.055, .26], p: [0, 1.4, 0], c: C.orange },
      { t: 'cone', s: [.045, .22], p: [-.09, 1.36, .02], r: [0, 0, .55], c: C.orange },
      { t: 'cone', s: [.045, .22], p: [.09, 1.36, .02], r: [0, 0, -.55], c: C.orange },
      { t: 'ell', s: [.15, .065, .22], p: [-.22, .05, .2], c: C.beak },
      { t: 'ell', s: [.15, .065, .22], p: [.22, .05, .2], c: C.beak },
    ],
    eye: [
      { t: 'ell', s: [.15, .175, .1], p: [0, 0, 0], c: C.white },
      { t: 'ell', s: [.09, .105, .05], p: [0, -.01, .065], c: C.black, noOutline: true },
      { t: 'ell', s: [.035, .035, .02], p: [.03, .045, .11], c: C.white, noOutline: true, noShadow: true },
    ],
    wing: [{ t: 'ell', s: [.13, .32, .26], p: [.06, -.22, 0], r: [0, 0, .25], c: C.orange }],
  };
}
function buildChar() {
  const P = charPrims(), root = new THREE.Group(), turn = new THREE.Group(); root.add(turn);
  turn.add(make(P.body));
  const eyeL = new THREE.Group(), eyeR = new THREE.Group(); eyeL.position.set(-.2, .88, .5); eyeR.position.set(.2, .88, .5); eyeL.rotation.y = -.25; eyeR.rotation.y = .25;
  eyeL.add(make(P.eye, STY.voxel ? .04 : 0)); eyeR.add(make(P.eye, STY.voxel ? .04 : 0)); turn.add(eyeL, eyeR);
  const wingR = new THREE.Group(), wingL = new THREE.Group(); wingR.position.set(.56, .82, 0); wingL.position.set(-.56, .82, 0);
  wingR.add(make(P.wing)); wingL.add(make(mirror(P.wing))); turn.add(wingR, wingL);
  return { root, turn, eyeL, eyeR, wingL, wingR };
}

// ----- flat extruded character (2.5D) -----
function ext(shape, depth, hex, z = 0) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 40 }); const m = new THREE.Mesh(g, M(hex)); m.position.z = z; m.castShadow = m.receiveShadow = true; return m; }
function ellS(rx, ry, cx = 0, cy = 0, rot = 0) { const s = new THREE.Shape(); s.absellipse(cx, cy, rx, ry, 0, TAU, false, rot); return s; }
function polyS(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }
function buildFlatChar() {
  const root = new THREE.Group(), turn = new THREE.Group(); root.add(turn);
  turn.add(ext(ellS(.62, .66, 0, .68), .14, C.orange, -.07), ext(ellS(.44, .46, 0, .56), .06, C.cream, .07),
    ext(ellS(.09, .055, -.37, .64), .03, C.pink, .07), ext(ellS(.09, .055, .37, .64), .03, C.pink, .07),
    ext(polyS([[-.12, .76], [.12, .76], [0, .58]]), .06, C.beak, .13),
    ext(ellS(.15, .065, -.22, .05), .1, C.beak, .0), ext(ellS(.15, .065, .22, .05), .1, C.beak, .0));
  for (const [x, r] of [[0, 0], [-.09, .5], [.09, -.5]]) turn.add(ext(ellS(.05, .16, x, 1.42, r), .05, C.orange, -.1));
  const mkEye = () => { const g = new THREE.Group(); g.add(ext(ellS(.15, .175), .05, C.white, .07), ext(ellS(.09, .105, 0, -.01), .04, C.black, .12), ext(ellS(.035, .035, .03, .045), .02, C.white, .16)); return g; };
  const eyeL = mkEye(), eyeR = mkEye(); eyeL.position.set(-.2, .88, 0); eyeR.position.set(.2, .88, 0); turn.add(eyeL, eyeR);
  const wingR = new THREE.Group(), wingL = new THREE.Group(); wingR.position.set(.56, .82, -.12); wingL.position.set(-.56, .82, -.12);
  wingR.add(ext(ellS(.13, .32, .06, -.22, .25), .06, 0xf08f1c)); wingL.add(ext(ellS(.13, .32, -.06, -.22, -.25), .06, 0xf08f1c)); turn.add(wingR, wingL);
  return { root, turn, eyeL, eyeR, wingL, wingR };
}

// ----- world -----
const hillY = (x, z) => Math.sqrt(Math.max(0, 81 - x * x - z * z)) - 9;
const TREES = [[-3.3, -1.8, 1], [2.9, -2.6, 1.15], [-1.6, -4.3, .9], [4.6, .2, .85], [-4.8, 1.4, 1.05], [1.3, -5.6, 1.2], [-5.6, -3.2, 1.1]];
const treePrims = s => [
  { t: 'cyl', s: [.13 * s, 1.1 * s], p: [0, .55 * s, 0], c: C.trunk },
  { t: 'ell', s: [.75 * s, .68 * s, .75 * s], p: [0, 1.45 * s, 0], c: C.leaf },
  { t: 'ell', s: [.5 * s, .45 * s, .5 * s], p: [.42 * s, 1.15 * s, .25 * s], c: C.leaf2 },
  { t: 'ell', s: [.52 * s, .48 * s, .52 * s], p: [-.4 * s, 1.2 * s, -.15 * s], c: C.leaf2 }];
const CLOUDS3 = [[-14, 8, -26, 1.2], [5, 10.5, -36, 1.5], [17, 7.5, -24, 1], [-5, 12.5, -48, 1.8], [27, 11, -52, 1.6], [-26, 10, -40, 1.4]];
const CLOUDS_ISO = [[-7.5, 2.5, -3, .8], [7, 3.5, -5, .9], [5.5, -1.5, 6, .7], [-6, 4.5, 5, .75]];
const cloudPrims = s => [[0, 0, 0, 1.3], [1.3, -.2, .2, 1], [-1.3, -.3, 0, .95], [.5, .6, -.2, 1], [-.6, .4, .3, .85], [2.2, -.45, 0, .7]].map(([x, y, z, r]) => ({ t: 'ell', s: [r * s, r * s * .85, r * s], p: [x * s, y * s, z * s], c: C.cloud, noOutline: true }));

function radialTex(stops) { return canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); }); }

function init3D() {
  const [rw, rh] = STY.lowres || [W, H];
  renderer = new THREE.WebGLRenderer({ antialias: !STY.lowres, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(rw, rh, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = STY.mat === 'toon' || STY.lowres ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = (STY.mat === 'toon' || STY.mat === 'retro') ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  if (STY.lowres) { lowC = document.createElement('canvas'); lowC.width = rw; lowC.height = rh; lowX = lowC.getContext('2d', { willReadFrequently: true }); }
  scene = new THREE.Scene();
  gradMap = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]), 3, 1); gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
  outlineMat = new THREE.MeshBasicMaterial({ color: 0x2a1626, side: THREE.BackSide, fog: false });
  paperTex = canvasTex(512, 512, (x, w, h) => { const id = x.createImageData(w, h), r = mulberry(4); for (let i = 0; i < w * h; i++) { const v = 228 + r() * 27; id.data.set([v, v, v * .98, 255], i * 4); } x.putImageData(id, 0, 0); x.strokeStyle = 'rgba(150,130,100,.18)'; for (let i = 0; i < 160; i++) { x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.lineTo(a + (r() - .5) * 30, b + (r() - .5) * 30); x.stroke(); } }, 2);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  clayBumpTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); const r = mulberry(8); for (let i = 0; i < 26; i++) { const cx = r() * w, cy = r() * h; x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1.6; for (let k = 1; k < 9; k++) { x.beginPath(); x.ellipse(cx, cy, k * 3.2, k * 2.4, r() * 3, 0, Math.PI * 1.3); x.stroke(); } } for (let i = 0; i < 4000; i++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; x.fillRect(r() * w, r() * h, 2, 2); } }, 3);

  camera = STY.iso ? new THREE.OrthographicCamera(-W / H * 6.4, W / H * 6.4, 6.4, -6.4, .1, 300) : new THREE.PerspectiveCamera(36, W / H, .1, 400);
  hemi = new THREE.HemisphereLight(0xbfd8ff, 0x557744, 1); scene.add(hemi);
  keyL = new THREE.DirectionalLight(0xffffff, 2.5); keyL.castShadow = true; keyL.shadow.mapSize.set(STY.lowres ? 512 : 2048, STY.lowres ? 512 : 2048);
  Object.assign(keyL.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 80 }); keyL.shadow.bias = -.0004; keyL.shadow.normalBias = .03; keyL.shadow.radius = 4;
  scene.add(keyL, keyL.target);
  rimL = new THREE.DirectionalLight(0xffa060, 1); scene.add(rimL, rimL.target);
  if (!STY.iso) scene.fog = new THREE.Fog(0xffffff, 30, 120);

  if (STY.flat) buildFlatWorld(); else buildWorld();
  rig = STY.flat ? buildFlatChar() : buildChar();
  scene.add(rig.root);
}

function buildWorld() {
  const vox = STY.voxel;
  if (STY.iso) {
    const th = Math.asin(6.5 / 9);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(9, STY.seg === 'low' ? 24 : 96, 48, 0, TAU, 0, th), M(C.grass)); cap.position.y = -9; cap.receiveShadow = true; scene.add(cap);
    const ey = 9 * Math.cos(th) - 9;
    const layers = [[6.5, 6.1, .5, 0x6aa84a], [6.1, 5.4, 1.3, 0x9a6a43], [5.4, 4.2, 1.2, 0x86909c], [4.2, .4, 2.6, 0x6e7380]];
    let y = ey;
    for (const [r1, r2, h, c] of layers) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 64), M(c)); m.position.y = y - h / 2; m.castShadow = m.receiveShadow = true; scene.add(m); y -= h; }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2, r = 6.2; const rock = make([{ t: 'ell', s: [.35, .5, .35], p: [Math.cos(a) * r, ey - 1.2 - hash(i) * .8, Math.sin(a) * r], c: hash(i + 3) > .5 ? 0x8a8f99 : 0x7a5a3a }]); scene.add(rock); }
  } else {
    scene.add(make([{ t: 'ell', s: [9, 9, 9], p: [0, -9, 0], c: C.grass }], vox ? .3 : 0, { minY: -3.2, r: 8.6 }));
    scene.add(make([{ t: 'ell', s: [34, 13, 30], p: [-36, -7, -62], c: 0x86c49a }, { t: 'ell', s: [30, 12, 30], p: [30, -6.5, -74], c: 0x8cc9a6 }, { t: 'ell', s: [44, 15, 34], p: [0, -9, -100], c: 0xa1cdb8 }], vox ? 2.2 : 0, { minY: -4 }));
    const g = new THREE.Mesh(new THREE.BoxGeometry(400, 1, 400), M(C.grass2)); g.position.y = -3.6; g.receiveShadow = true; scene.add(g);
  }
  for (const [x, z, s] of TREES) { const tr = make(treePrims(s), vox ? .09 : 0); tr.position.set(x, hillY(x, z) - .08, z); tr.rotation.y = hash(x * 10) * 3; scene.add(tr); }
  const r = mulberry(12), FL = [0xff6b8a, 0xffd84a, 0xffffff, 0xb084ff, 0xff9a3c];
  const fl = [];
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 1.3 + r() * 4.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z - .4) < 1.2) continue; const y = hillY(x, z); fl.push({ t: 'cyl', s: [.018, .22], p: [x, y + .1, z], c: 0x3f8f3a, noOutline: true }, { t: 'ell', s: [.075, .055, .075], p: [x, y + .23, z], c: FL[i % 5], noOutline: true }); }
  if (!vox) scene.add(make(fl));
  for (let i = 0; i < 5; i++) { const a = r() * TAU, d = 2 + r() * 4, x = Math.cos(a) * d, z = Math.sin(a) * d; scene.add(make([{ t: 'ell', s: [.28, .18, .22], p: [x, hillY(x, z) + .05, z], r: [0, r() * 3, 0], c: C.rock }], vox ? .08 : 0)); }
  if (!STY.paintSky) for (const [x, y, z, s] of (STY.iso ? CLOUDS_ISO : CLOUDS3)) { const cg = make(cloudPrims(s), vox ? .25 * s : 0); cg.position.set(x, y, z); cg.userData.x0 = x; cg.traverse(o => { if (o.isMesh) o.castShadow = false; }); scene.add(cg); cloudGroups.push(cg); }
  if (!STY.iso) {
    sunMesh = new THREE.Mesh(STY.voxel ? new THREE.BoxGeometry(5, 5, 5) : new THREE.SphereGeometry(3.2, 48, 32), M(0xfff1b8, { basic: true })); scene.add(sunMesh);
    sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, 'rgba(255,230,170,1)'], [.25, 'rgba(255,200,120,.55)'], [1, 'rgba(255,170,90,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    sunGlow.scale.set(40, 40, 1); scene.add(sunGlow);
  }
}

function buildFlatWorld() {
  const wave = (f, x0, x1, base) => { const s = new THREE.Shape(); s.moveTo(x0, base); for (let x = x0; x <= x1; x += .25) s.lineTo(x, f(x)); s.lineTo(x1, base); s.closePath(); return s; };
  sunMesh = ext(ellS(2.3, 2.3), .2, 0xffd76a, 0); sunMesh.material = new THREE.MeshBasicMaterial({ color: 0xffe08a, map: paperTex, fog: false }); scene.add(sunMesh);
  const ring = ext(ellS(3.1, 3.1), .1, 0xffbf5a, -.2); ring.material = new THREE.MeshBasicMaterial({ color: 0xffc46a, map: paperTex, fog: false }); sunMesh.add(ring);
  scene.add(ext(wave(x => 1.4 + 1.1 * Math.sin(x * .22 + 1) + .5 * Math.sin(x * .57), -45, 45, -12), .3, 0x8fc0b8, -11));
  scene.add(ext(wave(x => .2 + .9 * Math.sin(x * .33 + 2) + .35 * Math.sin(x * .9), -40, 40, -12), .3, 0x76b88a, -6.5));
  const main = ext(wave(x => -.035 * x * x - .0006 * x ** 4 / 10, -14, 14, -10), 2.6, C.grass, -1.3); scene.add(main);
  scene.add(ext(wave(x => -2.1 + .5 * Math.sin(x * .8) + .25 * Math.sin(x * 2.1), -26, 26, -12), .3, 0x4f9a46, 2.4));
  const tree = (x, y, z, s, hex) => { const g = new THREE.Group(); g.add(ext(polyS([[-.1 * s, 0], [.1 * s, 0], [.07 * s, 1.1 * s], [-.07 * s, 1.1 * s]]), .1, C.trunk, 0)); g.add(ext(ellS(.75 * s, .7 * s, 0, 1.45 * s), .12, hex, .08), ext(ellS(.45 * s, .42 * s, .4 * s, 1.1 * s), .1, C.leaf2, .22)); g.position.set(x, y, z); scene.add(g); };
  tree(-4.2, -.85, -.6, 1.1, C.leaf); tree(3.6, -.6, -.4, 1, C.leaf); tree(-8, .1, -6.4, 1.6, 0x5aa86a); tree(7, .3, -6.4, 1.4, 0x5aa86a); tree(-1.8, .2, -6.4, 1.2, 0x62b070); tree(12, .8, -10.8, 2, 0x7ab4a8);
  const FL = [0xff6b8a, 0xffd84a, 0xffffff, 0xb084ff];
  for (let i = 0; i < 12; i++) { const x = -6 + i * 1.05 + hash(i) * .4, y = -.035 * x * x - .0006 * x ** 4 / 10 - .35 - hash(i + 9) * .5; scene.add(ext(ellS(.12, .12, x, y), .05, FL[i % 4], 1.32)); }
  for (const [x, y, z, s] of [[-8, 6.5, -9, 1.2], [3, 7.5, -9.5, 1], [10, 5.6, -8.5, .9], [-2, 4.6, -8.6, .7]]) { const shapes = [[0, 0, 1], [1.1, .2, .8], [-1, .1, .75], [.4, .7, .8], [2, -.1, .6]].map(([a, b, r]) => ellS(r * s, r * s * .8, a * s, b * s)); const g = new THREE.Group(); shapes.forEach(sh => g.add(ext(sh, .12, 0xfbf8f0, 0))); g.position.set(x, y, z); g.userData.x0 = x; scene.add(g); cloudGroups.push(g); }
}

// ---------- per-frame update ----------
function lightsAndSky(t) {
  const d = dawn(t);
  const sy = STY.flat ? lerp(-3, 6.8, eio((t - .1) / 7.2)) : sunY3(t);
  if (sunMesh) { if (STY.flat) sunMesh.position.set(6.5, sy, -11.6); else { sunMesh.position.set(18, sy, -70); sunGlow.position.copy(sunMesh.position); sunGlow.material.opacity = .5 + .5 * d; } }
  const kc = mix([150, 170, 255], [255, 244, 225], d);
  keyL.color.setRGB(kc[0] / 255, kc[1] / 255, kc[2] / 255).convertSRGBToLinear?.();
  keyL.intensity = (STY.mat === 'toon' ? 1.6 : 2.7) * lerp(.55, 1, d);
  keyL.position.set(7, 11, 9); keyL.target.position.set(0, 0, 0);
  rimL.position.set(14, Math.max(sy, 2), -40); rimL.intensity = 1.6 * smooth((sy + 2) / 8); rimL.color.setRGB(1, lerp(.55, .85, d), lerp(.35, .7, d));
  const hs = mix([60, 70, 130], [200, 225, 255], d), hg = mix([40, 50, 50], [110, 140, 80], d);
  hemi.color.setRGB(...hs.map(v => v / 255)); hemi.groundColor.setRGB(...hg.map(v => v / 255)); hemi.intensity = (STY.mat === 'toon' ? 1.4 : 1.1) * lerp(.9, 1, d);
  if (STY.mat === 'retro') { hemi.intensity *= 1.4; }
  const fogC = skyCols(d)[1];
  if (scene.fog) scene.fog.color.setRGB(...fogC.map(v => v / 255)).convertSRGBToLinear();
  for (const cg of cloudGroups) cg.position.x = cg.userData.x0 + t * (STY.flat ? .12 : .35);
  if (stars) stars.material.opacity = clamp(1 - d * 1.8);
}
function skyCols(d) { return [grad3([14, 18, 52], [70, 80, 160], [80, 160, 235], d), grad3([50, 40, 96], [255, 172, 130], [196, 228, 250], d)]; }

function camAt(t) {
  if (STY.iso) {
    const a = lerp(Math.PI / 4 - .15, .12, eio(t / 9.5)), dir = new THREE.Vector3(Math.sin(a), .78, Math.cos(a)).normalize();
    const tg = new THREE.Vector3(0, lerp(-1.6, 1.1, eio((t - 1) / 8)), lerp(0, .35, eio((t - 1) / 8))); camera.position.copy(tg).addScaledVector(dir, 50); camera.lookAt(tg);
    camera.zoom = lerp(1, 3.0, eio((t - .5) / 8.5)); camera.updateProjectionMatrix(); return;
  }
  if (STY.flat) {
    const k = eio(t / 10); camera.position.set(lerp(-4.5, 3.2, k), lerp(2.6, 1.5, k), lerp(15, 6.2, eio(t / 9.4))); camera.lookAt(lerp(-.6, .3, k), lerp(1.8, 1.25, k), 0); return;
  }
  const a = lerp(-.6, .42, eio(t / 10)), r = lerp(11.5, 6.4, eio(t / 9.3)), h = lerp(3.8, 2.0, eio(t / 9.3));
  camera.position.set(Math.sin(a) * r, h, Math.cos(a) * r); camera.lookAt(0, lerp(1.6, 1.35, eio(t / 9)), 0);
}

function poseChar(t, f) {
  const s = charState(t);
  rig.root.position.set(0, s.y + (STY.voxel ? .32 : 0), STY.flat ? 0 : .35);
  if (!STY.flat) rig.root.position.y += hillY(0, .35);
  rig.root.scale.set(s.sxz, s.sy, s.sxz);
  rig.turn.rotation.y = s.turn * (STY.flat ? .4 : 1);
  rig.eyeL.scale.y = rig.eyeR.scale.y = lerp(.08, 1, s.open);
  rig.wingR.rotation.z = s.wr; rig.wingL.rotation.z = -s.wl;
  if (STY.stop) { rig.turn.rotation.z = (hash(f * 7) - .5) * .025; rig.turn.rotation.x = (hash(f * 11) - .5) * .02; }
  return s;
}

// projection helper for 2D overlays
const _v = new THREE.Vector3();
function proj(x, y, z) { _v.set(x, y, z).applyMatrix4(rig.root.matrixWorld); _v.project(camera); return [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H]; }
function projW(x, y, z) { _v.set(x, y, z); _v.project(camera); return [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H, _v.z]; }

// ---------- backgrounds ----------
const STARS2 = (() => { const r = mulberry(1); return Array.from({ length: 160 }, () => ({ x: r() * W, y: r() * H * .7, r: .6 + r() * 1.7, tw: 1 + r() * 4, ph: r() * 7 })); })();
function drawSky(x, t) {
  const d = dawn(t), [top, bot] = skyCols(d);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(top)); g.addColorStop(.75, rgba(bot)); g.addColorStop(1, rgba(bot)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sa = clamp(1 - d * 1.7); if (sa > 0) for (const s of STARS2) { x.fillStyle = rgba([255, 255, 235], sa * (.45 + .55 * Math.sin(t * s.tw + s.ph))); x.beginPath(); x.arc(s.x, s.y, s.r, 0, TAU); x.fill(); }
  if (sunMesh && !STY.flat) { const [sx, sy] = projW(sunMesh.position.x, sunMesh.position.y, sunMesh.position.z); g = x.createRadialGradient(sx, sy, 0, sx, sy, 900); const sc = mix([255, 140, 90], [255, 236, 170], d); g.addColorStop(0, rgba(sc, .6)); g.addColorStop(1, rgba(sc, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
}
function animeCloud(x, cx, cy, s, d) {
  const blobs = [[0, 0, 150], [140, -60, 120], [260, 10, 130], [-140, 20, 110], [60, -150, 110], [190, -170, 90], [-60, -90, 100], [340, 50, 90], [-250, 60, 80]];
  const shade = mix([150, 140, 200], [170, 190, 235], d), lit = mix([255, 220, 225], [255, 255, 255], d), rim = mix([255, 170, 140], [255, 250, 230], d);
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.fillStyle = rgba(shade); for (const [a, b, r] of blobs) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
  x.fillStyle = rgba(lit); for (const [a, b, r] of blobs) { x.beginPath(); x.arc(a - r * .12, b - r * .18, r * .86, 0, TAU); x.fill(); }
  x.restore();
}
function drawAnimeSky(x, t) {
  const d = dawn(t);
  const top = grad3([20, 24, 80], [60, 70, 170], [30, 110, 235], d), mid = grad3([80, 50, 130], [255, 140, 150], [110, 190, 255], d), bot = grad3([150, 90, 140], [255, 210, 150], [220, 245, 255], d);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(top)); g.addColorStop(.5, rgba(mid)); g.addColorStop(.85, rgba(bot)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sa = clamp(1 - d * 1.7); if (sa > 0) for (const s of STARS2) { x.fillStyle = rgba([255, 255, 255], sa * (.4 + .6 * Math.abs(Math.sin(t * s.tw + s.ph)))); x.fillRect(s.x, s.y, s.r * 1.4, s.r * 1.4); }
  const sh = t * 14;
  animeCloud(x, 320 - sh, 640, 1.6, d); animeCloud(x, 1500 - sh * .7, 560, 1.3, d); animeCloud(x, 980 - sh * .5, 300, .7, d); animeCloud(x, 1800 - sh, 250, .6, d);
  if (sunMesh) { const [sx, sy] = projW(sunMesh.position.x, sunMesh.position.y, sunMesh.position.z); g = x.createRadialGradient(sx, sy, 0, sx, sy, 700); g.addColorStop(0, 'rgba(255,250,220,.85)'); g.addColorStop(.2, 'rgba(255,220,170,.4)'); g.addColorStop(1, 'rgba(255,200,160,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
}

// ---------- titles & overlays ----------
function letters(x, font, t, cx = W / 2) { x.font = font; const ch = [...TEXT], ws = ch.map(c => x.measureText(c).width); let px = cx - ws.reduce((a, b) => a + b, 0) / 2; return ch.map((c, i) => { const o = { c, cx: px + ws[i] / 2, w: ws[i], k: clamp((t - (TITLE_T + i * .08)) / .5), age: t - (TITLE_T + i * .08), i }; px += ws[i]; return o; }); }
function drawTitle(x, t, kind) {
  const TY = H * .2; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const cfg = {
    cartoon: { font: '900 170px Rubik', fill: ['#fff7c2', '#ffb03a'], stroke: '#7a3410', sw: 14, depth: 12, dc: '#b5521a' },
    anime: { font: '900 160px Rubik', fill: ['#ffffff', '#ffd1ef'], stroke: '#ff3f8e', sw: 16, depth: 0, skew: -.22, outer: '#fff', glow: '#ff6fb1' },
    lowpoly: { font: '400 160px "Russo One"', fill: ['#ffffff', '#c8f0ff'], stroke: '#183a5a', sw: 12, depth: 10, dc: '#2a6fa0' },
    voxel: { font: '64px "Press Start 2P"', fill: ['#ffffff', '#ffe066'], stroke: '#2a1a08', sw: 12, depth: 14, dc: '#a0521a', pixel: true },
    clay: { font: '900 175px Rubik', multi: ['#ff6b6b', '#ffb347', '#ffe066', '#6bd17a', '#4fb3ff', '#a98bff', '#ff7ac0'], stroke: '#00000000', sw: 0, depth: 9, clay: true },
    paper: { font: '900 165px Rubik', multi: ['#ef5b5b', '#ffb43a', '#ffd84a', '#5ec27a', '#47a7e0', '#8b6fd6', '#ef5b9c'], stroke: '#fbf8ef', sw: 22, depth: 0, shadow: true },
    iso: { font: '700 150px Comfortaa', fill: ['#ffffff', '#e6f3ff'], stroke: '#3a5a8a', sw: 10, depth: 8, dc: '#7fa3d6' },
    retro: { font: '800 150px "JetBrains Mono"', fill: ['#ffffff', '#9ae6ff'], stroke: '#000', sw: 10, depth: 0, chroma: true },
    toon2d: { font: '900 175px Rubik', fill: ['#fff6a8', '#ffc23d'], stroke: '#3b1d0b', sw: 16, depth: 10, dc: '#c0461c', wobble: true },
  }[kind];
  const L = letters(x, cfg.font, t);
  for (const l of L) if (l.k > 0) {
    const s = eob(l.k); x.save(); x.translate(l.cx, TY + (cfg.wobble ? Math.sin(t * 6 + l.i) * 6 : 0));
    if (cfg.skew) x.transform(1, 0, cfg.skew, 1, 0, 0);
    x.rotate((1 - s) * .6 * (l.i % 2 ? 1 : -1) + (cfg.clay || cfg.shadow ? (hash(l.i + 3) - .5) * .18 : 0)); x.scale(s, s);
    if (cfg.glow) { x.shadowColor = cfg.glow; x.shadowBlur = 40; }
    if (cfg.shadow) { x.shadowColor = 'rgba(40,20,0,.4)'; x.shadowBlur = 14; x.shadowOffsetY = 8; }
    if (cfg.outer) { x.strokeStyle = cfg.outer; x.lineWidth = cfg.sw * 2.2; x.strokeText(l.c, 0, 0); }
    x.shadowColor = 'transparent';
    for (let k = cfg.depth; k > 0; k -= cfg.pixel ? 4 : 1.5) { x.fillStyle = cfg.dc || (cfg.multi ? shadeHex(cfg.multi[l.i % 7], .65) : '#000'); if (cfg.sw) { x.strokeStyle = cfg.stroke; x.lineWidth = cfg.sw; x.strokeText(l.c, 0, k); } x.fillText(l.c, 0, k); }
    if (cfg.sw) { x.strokeStyle = cfg.stroke; x.lineWidth = cfg.sw; x.strokeText(l.c, 0, 0); }
    if (cfg.chroma) { x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,0,80,.8)'; x.fillText(l.c, -5, 0); x.fillStyle = 'rgba(0,200,255,.8)'; x.fillText(l.c, 5, 0); x.globalCompositeOperation = 'source-over'; }
    if (cfg.multi) x.fillStyle = cfg.multi[l.i % 7]; else { const g = x.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, cfg.fill[0]); g.addColorStop(1, cfg.fill[1]); x.fillStyle = g; }
    x.fillText(l.c, 0, 0);
    if (cfg.clay) { const tc = clayTmp(); const y = tc.getContext('2d'); y.clearRect(0, 0, 300, 300); y.font = cfg.font; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fff'; y.fillText(l.c, 150, 150); y.globalCompositeOperation = 'source-in'; const g = y.createRadialGradient(130, 100, 5, 150, 150, 120); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); y.fillStyle = g; y.fillRect(0, 0, 300, 300); y.globalCompositeOperation = 'source-over'; x.drawImage(tc, -150, -150); }
    x.restore();
  }
  x.restore();
}
let _ct; function clayTmp() { if (!_ct) { _ct = document.createElement('canvas'); _ct.width = _ct.height = 300; } return _ct; }
function shadeHex(h, k) { const n = parseInt(h.slice(1, 7), 16); return rgba(col3(n).map(v => v * k)); }
function drawLabel(x, t, txt) {
  x.save(); x.globalAlpha = smooth(t / .6); x.font = '700 28px Rubik'; const w = x.measureText(txt).width + 52;
  x.fillStyle = 'rgba(10,14,30,.45)'; x.beginPath(); x.roundRect(44, 40, w, 54, 27); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, 70, 68); x.restore();
}
function fxOverlay(x, t, P, kind) {
  // P(x,y,z) -> screen (in character-local coords)
  const fam = { anime: '900 64px Rubik', voxel: '40px "Press Start 2P"', retro: '800 60px "JetBrains Mono"', iso: '700 64px Comfortaa', lowpoly: '400 64px "Russo One"' }[kind] || '900 66px Rubik';
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  // Zzz
  if (t < 2.6) for (let i = 0; i < 3; i++) {
    const ph = ((t * .55 + i / 3) % 1), [sx, sy] = P(.35 + ph * .5, 1.5 + ph * 1.1, 0); const a = Math.sin(ph * Math.PI) * clamp((2.6 - t) / .3);
    x.globalAlpha = a; x.font = fam.replace(/\d+px/, `${Math.round(30 + ph * 40)}px`); x.lineWidth = 8; x.strokeStyle = kind === 'anime' ? '#ff3f8e' : '#2a2050'; x.strokeText('Z', sx, sy); x.fillStyle = '#fff'; x.fillText('Z', sx, sy);
  }
  x.globalAlpha = 1;
  // "!"
  if (t > 2.6 && t < 3.5) { const k = eob((t - 2.6) / .25) * (1 - smooth((t - 3.25) / .25)); const [sx, sy] = P(0, 2.0, 0); x.save(); x.translate(sx, sy); x.scale(k, k); x.font = fam.replace(/\d+px/, '110px'); x.lineWidth = 12; x.strokeStyle = '#2a1408'; x.strokeText('!', 0, 0); x.fillStyle = '#ffd23a'; x.fillText('!', 0, 0); x.restore();
    if (kind === 'anime' || kind === 'toon2d') { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .45; x.beginPath(); x.moveTo(sx + Math.cos(a) * 110 * k, sy - 40 + Math.sin(a) * 110 * k); x.lineTo(sx + Math.cos(a) * 160 * k, sy - 40 + Math.sin(a) * 160 * k); x.stroke(); } } }
  // landing dust
  for (const land of [J1[0] + J1[1], J2[0] + J2[1]]) {
    const k = (t - land) / .6; if (k <= 0 || k >= 1) continue;
    for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, dd = (.4 + i * .1) * side * (.4 + k * 1.2); const [sx, sy] = P(dd, .08 + k * .15 * (1 + i % 3), .2); x.globalAlpha = (1 - k) * .85; x.fillStyle = kind === 'retro' ? '#d8c8a8' : '#fffaf0'; x.beginPath(); x.arc(sx, sy, (18 + i * 3) * (1 - k * .4), 0, TAU); x.fill(); }
  }
  x.restore();
}

// ---------- anime post fx ----------
function animePost(x, t, s) {
  if (sunMesh) {
    const [sx, sy] = projW(sunMesh.position.x, sunMesh.position.y, sunMesh.position.z), d = dawn(t);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .05, w = .05 + hash(i) * .05; x.fillStyle = `rgba(255,230,190,${.05 * d})`; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a - w) * 2600, sy + Math.sin(a - w) * 2600); x.lineTo(sx + Math.cos(a + w) * 2600, sy + Math.sin(a + w) * 2600); x.fill(); }
    const vx = W / 2 - sx, vy = H / 2 - sy; for (const [k, r, c] of [[.4, 40, '120,200,255'], [.7, 70, '255,140,200'], [1.1, 26, '255,240,160'], [1.5, 110, '140,255,200']]) { x.fillStyle = `rgba(${c},${.13 * d})`; x.beginPath(); x.arc(sx + vx * k * 2, sy + vy * k * 2, r, 0, TAU); x.fill(); }
    x.restore();
  }
  // sparkles at the end
  if (t > 8.4) { const r = mulberry(Math.floor(t * 10)); x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const px = W * (.2 + r() * .6), py = H * (.1 + r() * .5), sz = 8 + r() * 22; x.fillStyle = `rgba(255,${200 + r() * 55 | 0},${220 + r() * 35 | 0},${r()})`; x.beginPath(); x.moveTo(px, py - sz); x.quadraticCurveTo(px, py, px + sz, py); x.quadraticCurveTo(px, py, px, py + sz); x.quadraticCurveTo(px, py, px - sz, py); x.quadraticCurveTo(px, py, px, py - sz); x.fill(); } x.restore(); }
  // speed lines while airborne
  if (s.air) { const r = mulberry(Math.floor(t * 30)); x.save(); x.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 70; i++) { const a = r() * TAU, r0 = 520 + r() * 200; x.lineWidth = 2 + r() * 5; x.beginPath(); x.moveTo(W / 2 + Math.cos(a) * r0 * 1.7, H / 2 + Math.sin(a) * r0); x.lineTo(W / 2 + Math.cos(a) * 2400, H / 2 + Math.sin(a) * 1400); x.stroke(); } x.restore(); }
  // bloom-ish soft light & vignette
  const g = x.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,0,60,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
}

// =====================================================================
// 2D classic cartoon (hand-drawn style with squash & stretch)
// =====================================================================
const OUT = '#40220e';
function blob(x, cx, cy, rx, ry, fill, lw = 6, rot = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = OUT; x.stroke(); } }
function paintedCloud(x, cx, cy, s, d) {
  const B = [[0, 0, 70], [70, -30, 60], [140, 0, 62], [60, 20, 60], [-60, 14, 46], [196, 16, 42]];
  for (const [a, b, r] of B) { const g = x.createRadialGradient(cx + (a - r * .3) * s, cy + (b - r * .4) * s, 0, cx + a * s, cy + b * s, r * s * 1.05); g.addColorStop(0, rgba(mix([255, 230, 235], [255, 255, 255], d))); g.addColorStop(.7, rgba(mix([235, 200, 225], [240, 246, 255], d))); g.addColorStop(1, rgba(mix([200, 170, 210], [214, 228, 248], d))); x.fillStyle = g; x.beginPath(); x.arc(cx + a * s, cy + b * s, r * s, 0, TAU); x.fill(); }
}
function draw2D(x, t) {
  const d = dawn(t), s = charState(t);
  const camZ = lerp(1, 1.55, eio((t - .3) / 8.8)), camX = 960 + lerp(-40, 20, eio(t / 10)), camY = lerp(600, 640, eio(t / 9));
  // sky
  const [top, bot] = skyCols(d); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(top)); g.addColorStop(.7, rgba(bot)); g.addColorStop(1, rgba(bot)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sa = clamp(1 - d * 1.7); if (sa > 0) for (const st of STARS2) { x.fillStyle = rgba([255, 255, 235], sa * (.45 + .55 * Math.sin(t * st.tw + st.ph))); x.beginPath(); x.arc(st.x, st.y, st.r, 0, TAU); x.fill(); }
  x.save(); x.setTransform(camZ * .35 + .65, 0, 0, camZ * .35 + .65, W / 2 - camX * (camZ * .35 + .65) + (camX - 960) * .5, H / 2 - camY * (camZ * .35 + .65) + 80);
  // sun
  const sunX = 1380, sunY = lerp(900, 250, eio((t - .1) / 7.2));
  g = x.createRadialGradient(sunX, sunY, 40, sunX, sunY, 520); const sc = mix([255, 150, 90], [255, 238, 170], d); g.addColorStop(0, rgba(sc, .8)); g.addColorStop(1, rgba(sc, 0)); x.fillStyle = g; x.fillRect(-500, -500, 3000, 2200);
  g = x.createRadialGradient(sunX - 30, sunY - 30, 10, sunX, sunY, 110); g.addColorStop(0, '#fffbe6'); g.addColorStop(1, rgba(mix([255, 180, 100], [255, 236, 150], d))); x.fillStyle = g; x.beginPath(); x.arc(sunX, sunY, 110, 0, TAU); x.fill();
  paintedCloud(x, 200 + t * 14, 200, 1.3, d); paintedCloud(x, 900 + t * 9, 120, .9, d); paintedCloud(x, 1560 + t * 18, 300, 1.1, d);
  // far hills
  const hill = (base, amp, f, ph, c1, c2) => { x.beginPath(); x.moveTo(-600, 1500); for (let px = -600; px <= 2600; px += 20) x.lineTo(px, base - amp * Math.sin(px * f + ph) - amp * .4 * Math.sin(px * f * 2.7 + ph * 2)); x.lineTo(2600, 1500); x.closePath(); const gg = x.createLinearGradient(0, base - amp * 1.5, 0, base + 300); gg.addColorStop(0, c1); gg.addColorStop(1, c2); x.fillStyle = gg; x.fill(); };
  hill(650, 60, .0025, 1, rgba(grad3([60, 60, 110], [180, 140, 170], [150, 200, 190], d)), rgba(grad3([40, 40, 80], [140, 110, 150], [110, 170, 150], d)));
  hill(730, 50, .0035, 3, rgba(grad3([40, 50, 90], [120, 120, 140], [110, 185, 120], d)), rgba(grad3([25, 30, 60], [80, 90, 110], [80, 150, 90], d)));
  // background trees
  for (const [tx, ty, ts] of [[260, 720, .8], [420, 735, .6], [1560, 715, .75], [1720, 730, .9]]) tree2D(x, tx, ty, ts, d);
  x.restore();
  // foreground layer with full camera
  x.save(); x.setTransform(camZ, 0, 0, camZ, W / 2 - camX * camZ, H / 2 - camY * camZ + 60);
  g = x.createLinearGradient(0, 760, 0, 1300); g.addColorStop(0, rgba(grad3([40, 70, 60], [110, 150, 90], [120, 200, 90], d))); g.addColorStop(1, rgba(grad3([20, 40, 30], [60, 100, 60], [60, 140, 60], d)));
  x.fillStyle = g; x.beginPath(); x.ellipse(960, 1500, 1300, 740, 0, 0, TAU); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(40,60,20,.6)'; x.stroke();
  x.strokeStyle = 'rgba(255,255,220,.35)'; x.lineWidth = 10; x.beginPath(); x.ellipse(960, 1500, 1290, 730, 0, -2.4, -.8); x.stroke();
  const r = mulberry(3); x.strokeStyle = rgba(grad3([30, 60, 40], [70, 120, 70], [60, 140, 60], d)); x.lineWidth = 4; x.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const a = -2.6 + r() * 2.2 + -.5, rr = .86 + r() * .1, px = 960 + Math.cos(a) * 1300 * rr, py = 1500 + Math.sin(a) * 740 * rr; if (py < 770) continue; x.beginPath(); x.moveTo(px - 8, py); x.lineTo(px - 2, py - 18); x.moveTo(px + 6, py); x.lineTo(px + 10, py - 14); x.stroke(); }
  const FL = ['#ff6b8a', '#ffd84a', '#ffffff', '#b084ff'];
  for (let i = 0; i < 14; i++) { const a = -2.7 + i * .14, px = 960 + Math.cos(a) * 1200, py = 1500 + Math.sin(a) * 690; if (py > 1000 || Math.abs(px - 960) < 120) continue; x.strokeStyle = '#2f6a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 24); x.stroke(); for (let k = 0; k < 5; k++) { const aa = k / 5 * TAU + t; blob(x, px + Math.cos(aa) * 8, py - 26 + Math.sin(aa) * 8, 7, 7, FL[i % 4], 0); } blob(x, px, py - 26, 5, 5, '#ffb030', 0); }
  tree2D(x, 520, 820, 1.25, d); tree2D(x, 1460, 830, 1.1, d);
  // character
  const U = 210, fx = 960, fy = 762;
  // contact shadow
  x.fillStyle = `rgba(20,40,10,${.3 * (1 - clamp(s.y / 1.5) * .7)})`; x.beginPath(); x.ellipse(fx, fy + 4, U * .55 * (1 - clamp(s.y / 2) * .4), U * .1, 0, 0, TAU); x.fill();
  x.save(); x.translate(fx, fy - s.y * U); x.scale(s.sxz, s.sy);
  const look = s.look, hx = look * U * .14;
  // wings (behind)
  for (const side of [-1, 1]) { const a = side * (side > 0 ? s.wr : s.wl); x.save(); x.translate(side * .56 * U, -.82 * U); const ang = side > 0 ? -s.wr : s.wl; x.rotate(ang); blob(x, side * .06 * U, .22 * U, .14 * U, .33 * U, '#f28c1a', 6, side * -.25); x.restore(); }
  // feet
  blob(x, -.22 * U, -.04 * U, .17 * U, .07 * U, '#ff6b2c'); blob(x, .22 * U, -.04 * U, .17 * U, .07 * U, '#ff6b2c');
  // tuft with follow-through
  x.save(); x.translate(hx * .3, -1.3 * U); x.rotate(s.tuft * .6); for (const [dx, a] of [[0, 0], [-.07, -.5], [.07, .5]]) { x.save(); x.translate(dx * U, 0); x.rotate(a + s.tuft * .4); x.beginPath(); x.moveTo(-.05 * U, .05 * U); x.quadraticCurveTo(-.05 * U, -.2 * U, .02 * U, -.28 * U); x.quadraticCurveTo(.06 * U, -.12 * U, .05 * U, .05 * U); x.closePath(); x.fillStyle = '#ffa52e'; x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke(); x.restore(); } x.restore();
  // body with cel shading
  x.save(); x.beginPath(); x.ellipse(0, -.68 * U, .62 * U, .66 * U, 0, 0, TAU); x.clip();
  g = x.createRadialGradient(-.2 * U, -1 * U, 10, 0, -.68 * U, .8 * U); g.addColorStop(0, '#ffd27a'); g.addColorStop(.6, '#ffa52e'); g.addColorStop(1, '#f08a1a'); x.fillStyle = g; x.fillRect(-U, -1.5 * U, 2 * U, 1.6 * U);
  x.fillStyle = 'rgba(200,80,20,.35)'; x.beginPath(); x.ellipse(.42 * U + hx, -.5 * U, .55 * U, .8 * U, .3, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(-.3 * U, -1.05 * U, .14 * U, .08 * U, -.6, 0, TAU); x.fill();
  // belly
  g = x.createLinearGradient(0, -1 * U, 0, -.1 * U); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#ffe2b8'); x.fillStyle = g; x.beginPath(); x.ellipse(hx * .6, -.5 * U, .42 * U, .42 * U, 0, 0, TAU); x.fill();
  x.restore();
  x.beginPath(); x.ellipse(0, -.68 * U, .62 * U, .66 * U, 0, 0, TAU); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
  // cheeks
  x.fillStyle = 'rgba(255,110,140,.55)'; x.beginPath(); x.ellipse(-.38 * U + hx, -.66 * U, .1 * U, .06 * U, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(.38 * U + hx, -.66 * U, .1 * U, .06 * U, 0, 0, TAU); x.fill();
  // eyes
  const surprised = t > 2.6 && t < 3.6;
  for (const side of [-1, 1]) {
    const ex = side * .21 * U + hx, ey = -.9 * U;
    if (s.open < .15) { x.lineWidth = 6; x.strokeStyle = OUT; x.beginPath(); x.arc(ex, ey - .02 * U, .11 * U, .2, Math.PI - .2); x.stroke(); continue; }
    const er = surprised ? 1.12 : 1;
    x.save(); x.translate(ex, ey); x.scale(1, s.open);
    blob(x, 0, 0, .16 * U * er, .2 * U * er, '#fff', 5);
    const px = look * .06 * U + (s.happy ? 0 : 0), py = .02 * U;
    blob(x, px, py, .1 * U, .125 * U, '#1b1622', 0);
    blob(x, px, py + .02 * U, .06 * U, .07 * U, '#4a2a6a', 0);
    blob(x, px + .035 * U, py - .05 * U, .035 * U, .035 * U, '#fff', 0); blob(x, px - .03 * U, py + .05 * U, .015 * U, .015 * U, '#fff', 0);
    x.restore();
    // brows
    x.lineWidth = 6; x.strokeStyle = OUT; x.beginPath(); const by = ey - .27 * U - (surprised ? .07 * U : 0); x.moveTo(ex - .09 * U, by + side * 0 + .02 * U); x.quadraticCurveTo(ex, by - .04 * U, ex + .09 * U, by + .02 * U); x.stroke();
  }
  // beak (opens when happy)
  const open = s.happy ? (.06 + .04 * Math.abs(Math.sin(t * 6))) * U : (surprised ? .07 * U : 0);
  x.save(); x.translate(hx * 1.1, -.7 * U);
  if (open > 0) { x.beginPath(); x.moveTo(-.12 * U, 0); x.quadraticCurveTo(0, open * 2.2, .12 * U, 0); x.closePath(); x.fillStyle = '#c2384a'; x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke(); x.fillStyle = '#ff8aa0'; x.beginPath(); x.ellipse(0, open * 1.2, .05 * U, open * .4, 0, 0, TAU); x.fill(); }
  x.beginPath(); x.moveTo(-.13 * U, 0); x.quadraticCurveTo(0, -.17 * U, .13 * U, 0); x.quadraticCurveTo(0, .06 * U, -.13 * U, 0); x.fillStyle = '#ff7a2c'; x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  x.restore();
  x.restore();
  // motion lines when airborne
  if (s.air) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 6; x.lineCap = 'round'; for (const dx of [-.4, 0, .4]) { const yy = fy - s.y * U + .3 * U; x.beginPath(); x.moveTo(fx + dx * U, yy + .1 * U); x.lineTo(fx + dx * U, yy + .55 * U); x.stroke(); } }
  x.restore();
  const P = (lx, ly) => { const sx = (fx + lx * U) , sy = (fy - (ly + s.y) * U); return [W / 2 + (sx - camX) * camZ, H / 2 + (sy - camY) * camZ + 60]; };
  fxOverlay(x, t, P, 'toon2d');
  // painterly vignette
  g = x.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,10,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
}
function tree2D(x, tx, ty, s, d) {
  x.save(); x.translate(tx, ty); x.scale(s, s);
  x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(-6, -60, -12, -120); x.lineTo(12, -120); x.quadraticCurveTo(4, -60, 14, 0); x.closePath(); x.fillStyle = '#8a5a3b'; x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  const leaf = rgba(grad3([30, 70, 50], [70, 130, 70], [70, 170, 70], d)), leafL = rgba(grad3([50, 90, 70], [110, 170, 90], [120, 210, 100], d));
  const B = [[0, -170, 80], [-60, -130, 60], [60, -130, 62], [-30, -220, 55], [35, -215, 58]];
  for (const [a, b, r] of B) { x.beginPath(); x.arc(a, b, r + 5, 0, TAU); x.fillStyle = OUT; x.fill(); }
  for (const [a, b, r] of B) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fillStyle = leaf; x.fill(); }
  for (const [a, b, r] of B) { x.beginPath(); x.arc(a - r * .2, b - r * .25, r * .6, 0, TAU); x.fillStyle = leafL; x.fill(); }
  x.restore();
}

// =====================================================================
// frame entry
// =====================================================================
let ready = false;
async function init() {
  for (const f of ['900 40px Rubik', '700 40px Rubik', '40px "Press Start 2P"', '700 40px Comfortaa', '40px "Russo One"', '800 40px "JetBrains Mono"']) await document.fonts.load(f, 'ПРИВЕТ! Ab01·Z');
  if (!STY.twoD) init3D();
  ready = true;
}
const initP = init();
window.renderFrame = async (f) => {
  await initP;
  let t = f / FPS; if (STY.stop) t = Math.floor(t * STY.stop) / STY.stop;
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over'; octx.filter = 'none';
  if (STY.twoD) { draw2D(octx, t); drawTitle(octx, t, 'toon2d'); drawLabel(octx, f / FPS, STY.label); return out.toDataURL('image/jpeg', .93); }
  camAt(t); if (STY.stop) { camera.position.x += (hash(f) - .5) * .02; camera.position.y += (hash(f + 3) - .5) * .02; }
  lightsAndSky(t); const s = poseChar(t, Math.floor(t * 12));
  scene.updateMatrixWorld(true);
  if (STY.paintSky) drawAnimeSky(bctx, t); else drawSky(bctx, t);
  renderer.render(scene, camera);
  if (STY.lowres) {
    const [rw, rh] = STY.lowres; lowX.drawImage(bgC, 0, 0, rw, rh); lowX.drawImage(renderer.domElement, 0, 0);
    const id = lowX.getImageData(0, 0, rw, rh), D = id.data, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = (y * rw + x) * 4, b = (BY[(y & 3) * 4 + (x & 3)] / 16 - .5) * 10; for (let c = 0; c < 3; c++) D[i + c] = clamp(Math.round((D[i + c] + b) / 8) * 8, 0, 255); }
    lowX.putImageData(id, 0, 0); octx.imageSmoothingEnabled = false; octx.drawImage(lowC, 0, 0, W, H); octx.imageSmoothingEnabled = true;
    octx.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 4) octx.fillRect(0, y, W, 2);
  } else { octx.drawImage(bgC, 0, 0); octx.drawImage(renderer.domElement, 0, 0, W, H); }
  if (STY.paintSky) animePost(octx, t, s);
  fxOverlay(octx, t, (x, y, z) => proj(x, y, z), STY.text);
  drawTitle(octx, t, STY.text);
  drawLabel(octx, f / FPS, STY.label);
  return out.toDataURL('image/jpeg', .93);
};
