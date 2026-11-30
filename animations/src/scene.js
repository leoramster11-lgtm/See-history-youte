// "Paper Plane at Dawn" — one 10-second storyboard rendered in 10 styles.
// Every style reads the same scene state (sun, hills, clouds, plane path,
// title timing) so the timing is identical; only the drawing changes.

const W = 1920, H = 1080, FPS = 30, DUR = 10;
const TEXT = 'ПРИВЕТ!', TX = W * 0.42, TY = H * 0.47, TSTART = 7.3;
const P0 = 1.0, P1 = 9.0;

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
const TAU = Math.PI * 2;

// ---------- scene state ----------
const dawn = t => smooth(t / 7.5);
const sunPos = t => ({ x: W * 0.7, y: lerp(H * 0.92, H * 0.30, eio((t - 0.2) / 7.8)), r: 120 });

const HILLS = [
  { base: H * 0.60, amps: [[60, .0018, .3], [30, .005, 1.7], [12, .013, 4]], speed: 6 },
  { base: H * 0.70, amps: [[70, .0024, 2.1], [25, .007, .4], [10, .02, 3]], speed: 14 },
  { base: H * 0.82, amps: [[55, .0016, 4.2], [28, .006, 5.1], [8, .025, 1]], speed: 30 },
];
function hillYw(i, wx) { const h = HILLS[i]; let y = h.base; for (const [a, f, p] of h.amps) y -= a * Math.sin(wx * f + p); return y; }
const hillY = (i, x, t) => hillYw(i, x + t * HILLS[i].speed);
// points sampled on a world-space grid so per-vertex noise stays glued to the terrain
function hillPts(i, t, step = 8) {
  const off = t * HILLS[i].speed, pts = [];
  for (let k = Math.floor((off - 60) / step); ; k++) {
    const wx = k * step, sx = wx - off;
    pts.push([sx, hillYw(i, wx), k]);
    if (sx > W + 60) break;
  }
  return pts;
}
const TREES = [130, 290, 420, 980, 1100, 1620, 1760, 2050, 2200];
const treePos = (t) => TREES.map((wx, j) => { const sx = wx - t * HILLS[2].speed; return { x: sx, y: hillYw(2, wx) + 4, s: 0.8 + hash(j + 5) * 0.5, j }; }).filter(p => p.x > -80 && p.x < W + 80);

const CLOUDS = [{ x: 200, y: 190, s: 1.0, v: 18 }, { x: 860, y: 120, s: .7, v: 12 }, { x: 1500, y: 250, s: 1.15, v: 22 }, { x: -300, y: 340, s: .8, v: 26 }];
const CLOUD_C = [[0, 0, 62], [60, -30, 54], [120, -4, 58], [58, 18, 56], [-52, 12, 42], [172, 14, 40]];
const cloudPos = (c, t) => ({ x: ((c.x + c.v * t + 400) % (W + 800)) - 400, y: c.y, s: c.s });

const STARS = (() => { const r = mulberry(1); return Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * H * .62, r: .6 + r() * 1.8, tw: 1 + r() * 4, ph: r() * 7 })); })();

const LOOP_R = 170;
function planeRaw(t) {
  const u = (t - P0) / (P1 - P0);
  let x = lerp(-160, W + 160, u), y = H * .48 + 70 * Math.sin(u * TAU * 1.1 + .5);
  const L0 = .36, L1 = .64;
  if (u > L0 && u < L1) { const ph = smooth((u - L0) / (L1 - L0)) * TAU; x += LOOP_R * Math.sin(ph); y -= LOOP_R * (1 - Math.cos(ph)); }
  return [x, y];
}
function planeState(t) {
  const [x, y] = planeRaw(t), [x1, y1] = planeRaw(t - .01), [x2, y2] = planeRaw(t + .01);
  return { x, y, a: Math.atan2(y2 - y1, x2 - x1), v: Math.hypot(x2 - x1, y2 - y1) / .02, vis: t > P0 - .3 && t < P1 + .3 };
}
function trailPts(t, len = 1.4, dt = .02) {
  const pts = []; for (let tt = Math.max(P0 - .3, t - len); tt <= t; tt += dt) pts.push([...planeRaw(tt), (t - tt) / len]); return pts;
}
const PLANE = { far: [[70, 0], [-56, -12], [-28, 2]], keel: [[70, 0], [-28, 2], [-42, 24]], top: [[70, 0], [-48, -32], [-28, 2]] };
function xform(pts, x, y, a, s) { const c = Math.cos(a), si = Math.sin(a); return pts.map(([px, py]) => [x + (px * c - py * si) * s, y + (px * si + py * c) * s]); }

function textLayout(ctx, font, t, tx = TX) {
  ctx.font = font; const chars = [...TEXT]; const ws = chars.map(c => ctx.measureText(c).width);
  let x = tx - ws.reduce((a, b) => a + b, 0) / 2;
  return chars.map((c, i) => { const o = { c, cx: x + ws[i] / 2, w: ws[i], k: clamp((t - (TSTART + i * .09)) / .55), age: t - (TSTART + i * .09), i }; x += ws[i]; return o; });
}

// ---------- drawing helpers ----------
function poly(ctx, pts, close = true) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (close) ctx.closePath(); }
function hillPoly(pts) { return [...pts, [W + 80, H + 80], [-80, H + 80]]; }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function cloudPath(ctx, x, y, s, extra = 0) { ctx.beginPath(); for (const [cx, cy, r] of CLOUD_C) { ctx.moveTo(x + cx * s + (r + extra) * s, y + cy * s); ctx.arc(x + cx * s, y + cy * s, (r + extra) * s, 0, TAU); } }
// scalloped cloud outline (for line-art styles)
function cloudOutline(x, y, s, seed = 0, wob = 0) {
  const r = mulberry(seed), pts = [], w = 260 * s, h = 70 * s, n = 5, cx = x + 60 * s, by = y + 40 * s;
  for (let i = 0; i <= 80; i++) { const u = i / 80; const bump = Math.abs(Math.sin(u * Math.PI * n)) * 26 * s; pts.push([cx - w / 2 + w * u + (r() - .5) * wob, by - h * Math.sin(Math.PI * u) - bump + (r() - .5) * wob]); }
  for (let i = 1; i < 12; i++) { const u = 1 - i / 12; pts.push([cx - w / 2 + w * u + (r() - .5) * wob, by + (r() - .5) * wob]); }
  return pts;
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noiseCanvas(w, h, seed, lo, hi, mono = true) {
  const c = makeCanvas(w, h), x = c.getContext('2d'), id = x.createImageData(w, h), r = mulberry(seed);
  for (let i = 0; i < w * h; i++) { const v = lo + r() * (hi - lo); id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = mono ? v : v * .96; id.data[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
function vignette(ctx, strength = .45, inner = .45) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * inner, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${strength})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function labelIn(t) { return smooth(t / .6) * (1 - smooth((t - 9.4) / .6) * 0); }

// =====================================================================
// 01 FLAT VECTOR (also the base renderer reused by pixel/film/ascii/comic)
// =====================================================================
function drawFlat(ctx, t, o = {}) {
  const d = dawn(t), lw = o.lw || 1, ink = o.ink || 0;
  const INK = '#111';
  const top = grad3([12, 16, 48], [64, 70, 150], [86, 168, 232], d), bot = grad3([40, 30, 80], [255, 170, 130], [200, 232, 250], d);
  let g = ctx.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, rgba(top)); g.addColorStop(1, rgba(bot)); ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
  const sa = clamp(1 - d * 1.8);
  if (sa > 0) for (const s of STARS) { ctx.fillStyle = rgba([255, 255, 235], sa * (.45 + .55 * Math.sin(t * s.tw + s.ph))); circ(ctx, s.x, s.y, s.r * (o.starScale || 1)); ctx.fill(); }
  // sun
  const sp = sunPos(t), sc = mix([255, 140, 90], [255, 236, 160], d);
  g = ctx.createRadialGradient(sp.x, sp.y, sp.r * .5, sp.x, sp.y, sp.r * 4.5); g.addColorStop(0, rgba(sc, .55)); g.addColorStop(1, rgba(sc, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!ink) { ctx.fillStyle = rgba(sc, .25); circ(ctx, sp.x, sp.y, sp.r * 1.35); ctx.fill(); }
  ctx.fillStyle = rgba(mix([255, 170, 100], [255, 248, 205], d)); circ(ctx, sp.x, sp.y, sp.r); ctx.fill();
  if (ink) { ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke(); }
  // clouds
  const cc = mix([110, 100, 165], [255, 255, 255], d), cs = mix([80, 70, 130], [205, 222, 245], d);
  for (const c of CLOUDS) {
    const p = cloudPos(c, t);
    if (ink) { cloudPath(ctx, p.x, p.y, p.s); ctx.strokeStyle = INK; ctx.lineWidth = ink * 2; ctx.stroke(); }
    ctx.fillStyle = rgba(cs); cloudPath(ctx, p.x, p.y + 10 * p.s, p.s); ctx.fill();
    ctx.fillStyle = rgba(cc); cloudPath(ctx, p.x, p.y, p.s); ctx.fill();
  }
  // hills
  const hc = [grad3([50, 50, 100], [170, 120, 160], [150, 200, 190], d), grad3([35, 38, 80], [110, 90, 140], [100, 180, 120], d), grad3([22, 26, 56], [60, 70, 100], [60, 150, 85], d)];
  for (let i = 0; i < 3; i++) {
    const pts = hillPts(i, t, 10);
    g = ctx.createLinearGradient(0, HILLS[i].base - 110, 0, H); g.addColorStop(0, rgba(mix(hc[i], [255, 255, 255], .12))); g.addColorStop(1, rgba(mix(hc[i], [0, 0, 0], .25)));
    ctx.fillStyle = g; poly(ctx, hillPoly(pts)); ctx.fill();
    if (ink) { poly(ctx, pts, false); ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.lineJoin = 'round'; ctx.stroke(); }
    if (i === 2) for (const tr of treePos(t)) {
      const s = tr.s; ctx.fillStyle = rgba(mix(hc[2], [0, 0, 0], .35)); ctx.fillRect(tr.x - 5 * s, tr.y - 40 * s, 10 * s, 40 * s);
      const crown = rgba(mix(hc[2], [20, 60, 30], .45)); ctx.fillStyle = crown; circ(ctx, tr.x, tr.y - 62 * s, 34 * s); ctx.fill();
      if (ink) { ctx.strokeStyle = INK; ctx.lineWidth = ink * .7; ctx.stroke(); ctx.strokeRect(tr.x - 5 * s, tr.y - 28 * s, 10 * s, 28 * s); }
      ctx.fillStyle = 'rgba(255,255,255,.12)'; circ(ctx, tr.x - 10 * s, tr.y - 72 * s, 14 * s); ctx.fill();
    }
  }
  // trail
  const tp = trailPts(t);
  ctx.lineCap = 'round'; ctx.lineWidth = 4 * lw; ctx.setLineDash([14 * lw, 12 * lw]);
  for (let i = 1; i < tp.length; i++) { ctx.strokeStyle = ink ? `rgba(20,20,20,${(1 - tp[i][2]) * .8})` : `rgba(255,255,255,${(1 - tp[i][2]) * .75})`; ctx.beginPath(); ctx.moveTo(tp[i - 1][0], tp[i - 1][1]); ctx.lineTo(tp[i][0], tp[i][1]); ctx.stroke(); }
  ctx.setLineDash([]);
  // plane
  const pl = planeState(t);
  if (pl.vis) drawPlaneSolid(ctx, pl, 1.3, [[205, 215, 235], [150, 160, 190], [255, 255, 255]], ink);
  // text
  if (!o.noText) {
    const font = o.textFont || '900 190px Rubik';
    const L = textLayout(ctx, font, t);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const l of L) if (l.k > 0) {
      const s = eob(l.k); ctx.save(); ctx.translate(l.cx, TY); ctx.rotate((1 - s) * .5 * (l.i % 2 ? 1 : -1)); ctx.scale(s, s);
      if (ink) { ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = ink * 2.2; ctx.strokeText(l.c, 0, 0); }
      ctx.fillStyle = o.textShadow || 'rgba(30,30,90,.28)'; ctx.fillText(l.c, 0, 14);
      if (o.textStroke) { ctx.strokeStyle = o.textStroke; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeText(l.c, 0, 0); }
      ctx.fillStyle = o.textFill || '#fff'; ctx.fillText(l.c, 0, 0); ctx.restore();
    }
  }
  if (!o.noLabel) {
    ctx.globalAlpha = labelIn(t); ctx.font = '700 30px Rubik'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, 48, 44, 330, 56, 28); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('01 · ПЛОСКИЙ ВЕКТОР', 74, 82); ctx.globalAlpha = 1;
  }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawPlaneSolid(ctx, pl, s, cols, ink) {
  for (const [k, c] of [['far', cols[0]], ['keel', cols[1]], ['top', cols[2]]]) {
    poly(ctx, xform(PLANE[k], pl.x, pl.y, pl.a, s)); ctx.fillStyle = rgba(c); ctx.fill();
    if (ink) { ctx.strokeStyle = '#111'; ctx.lineWidth = ink * .8; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
}

// =====================================================================
// 02 PIXEL ART — low-res render, palette + Bayer dithering, 12 fps
// =====================================================================
const PX = 6, LW = W / PX, LH = H / PX;
const PAL = [[13, 16, 38], [29, 33, 74], [52, 48, 110], [86, 74, 150], [134, 96, 170], [196, 110, 150], [236, 120, 110], [250, 168, 120], [255, 214, 140], [255, 246, 214], [255, 255, 255],
  [52, 92, 170], [70, 130, 205], [110, 175, 235], [170, 215, 245], [24, 50, 46], [30, 76, 58], [48, 110, 66], [70, 150, 80], [120, 190, 100], [70, 46, 40], [0, 0, 0]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .5);
let pxC, pxX;
function drawPixel(ctx, t) {
  const tq = Math.floor(t * 12) / 12;
  if (!pxC) { pxC = makeCanvas(LW, LH); pxX = pxC.getContext('2d', { willReadFrequently: true }); }
  const x = pxX; x.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
  drawFlat(x, tq, { lw: 2.2, noText: true, noLabel: true, starScale: 3 });
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false;
  // title: chunky bitmap font, letters drop in
  x.font = '24px "Press Start 2P"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = textLayout(x, '24px "Press Start 2P"', tq, TX / PX);
  for (const l of L) if (l.k > 0) {
    const yy = Math.round(TY / PX - (1 - eob(l.k)) * 40), xx = Math.round(l.cx);
    x.fillStyle = '#0d1026'; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2], [-2, 2], [2, -2], [-2, -2], [0, 4], [2, 4], [-2, 4]]) x.fillText(l.c, xx + dx, yy + dy);
    x.fillStyle = '#ffd68c'; x.fillText(l.c, xx, yy + 2); x.fillStyle = '#fff'; x.fillText(l.c, xx, yy);
  }
  // palette quantize
  const id = x.getImageData(0, 0, LW, LH), D = id.data;
  for (let yy = 0; yy < LH; yy++) for (let xx = 0; xx < LW; xx++) {
    const i = (yy * LW + xx) * 4, b = BAYER[(yy & 3) * 4 + (xx & 3)] * 34;
    const r = D[i] + b, gg = D[i + 1] + b, bb = D[i + 2] + b; let best = 0, bd = 1e9;
    for (let p = 0; p < PAL.length; p++) { const c = PAL[p], dr = r - c[0], dg = gg - c[1], db = bb - c[2], dd = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (dd < bd) { bd = dd; best = p; } }
    D[i] = PAL[best][0]; D[i + 1] = PAL[best][1]; D[i + 2] = PAL[best][2];
  }
  x.putImageData(id, 0, 0);
  // label as pixel badge
  x.globalAlpha = labelIn(t); x.fillStyle = '#0d1026'; x.fillRect(7, 7, 152, 15); x.fillStyle = '#ffd68c'; x.fillRect(8, 8, 150, 13); x.fillStyle = '#0d1026'; x.fillRect(9, 9, 148, 11);
  x.font = '8px "Press Start 2P"'; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.fillText('02 ПИКСЕЛЬ-АРТ', 12, 11); x.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false; ctx.drawImage(pxC, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
}

// =====================================================================
// 03 SYNTHWAVE NEON
// =====================================================================
let sunL;
function drawNeon(ctx, t) {
  const d = dawn(t), HZ = H * .66;
  let g = ctx.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, rgba(mix([6, 2, 22], [22, 6, 58], d))); g.addColorStop(.7, rgba(mix([40, 6, 70], [120, 20, 120], d))); g.addColorStop(1, rgba(mix([90, 10, 90], [255, 70, 140], d)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HZ + 2);
  for (const s of STARS) { ctx.fillStyle = rgba([255, 220, 255], (.35 + .65 * Math.abs(Math.sin(t * s.tw + s.ph))) * clamp(1.2 - d * .7) * (s.y < HZ - 60 ? 1 : 0)); ctx.fillRect(s.x, s.y, s.r * 1.3, s.r * 1.3); }
  // striped sun
  const sp = sunPos(t), R = 230;
  if (!sunL) sunL = makeCanvas(R * 2 + 4, R * 2 + 4);
  const sx = sunL.getContext('2d'); sx.clearRect(0, 0, sunL.width, sunL.height); sx.globalCompositeOperation = 'source-over';
  g = sx.createLinearGradient(0, 0, 0, R * 2); g.addColorStop(0, '#fff27a'); g.addColorStop(.5, '#ff9a3c'); g.addColorStop(1, '#ff2a8a');
  sx.fillStyle = g; circ(sx, R + 2, R + 2, R); sx.fill(); sx.globalCompositeOperation = 'destination-out';
  const step = R * .17, off = (t * 26) % step;
  for (let yb = -R * .05 + off; yb < R; yb += step) { const th = 2 + clamp((yb / R + .05)) * 26; sx.fillRect(0, R + 2 + yb, R * 2 + 4, th); }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, HZ); ctx.clip();
  g = ctx.createRadialGradient(sp.x, sp.y, R * .8, sp.x, sp.y, R * 1.9); g.addColorStop(0, 'rgba(255,60,160,.55)'); g.addColorStop(1, 'rgba(255,60,160,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.drawImage(sunL, sp.x - R - 2, sp.y - R - 2);
  // mountains
  const mk = (i, lift, amp) => hillPts(i, t, 14).map(p => [p[0], HZ - lift - (HILLS[i].base - p[1]) * amp]);
  for (const [i, lift, amp, col, fill] of [[0, 40, 2.3, '#b44cff', '#14042a'], [1, 6, 1.5, '#28f0ff', '#0b0320']]) {
    const pts = mk(i, lift, amp);
    g = ctx.createLinearGradient(0, HZ - 260, 0, HZ); g.addColorStop(0, fill); g.addColorStop(1, '#050010');
    ctx.fillStyle = g; poly(ctx, [...pts, [W + 60, HZ + 5], [-60, HZ + 5]]); ctx.fill();
    ctx.save(); ctx.clip(); ctx.globalAlpha = .35; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    for (let k = 0; k < pts.length; k += 6) { ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k][0] + (pts[k][0] - W / 2) * .25, HZ); ctx.stroke(); }
    ctx.restore();
    ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.strokeStyle = col; ctx.lineWidth = 3.5; poly(ctx, pts, false); ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.restore();
  // grid floor
  g = ctx.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, '#2a0040'); g.addColorStop(1, '#07000f'); ctx.fillStyle = g; ctx.fillRect(0, HZ, W, H - HZ);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ff3ad0';
  const sc = (t * 3.2) % 1;
  for (let i = 0; i < 34; i++) { const z = i + 1 - sc; if (z < .3) continue; const y = HZ + (H - HZ) / z * .9; const a = clamp(1.6 / z), lw = clamp(3 / z, .6, 3); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.globalAlpha = a * .25; ctx.lineWidth = lw * 6; ctx.stroke(); ctx.globalAlpha = a; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.globalAlpha = .85;
  ctx.beginPath(); for (let xi = -26; xi <= 26; xi++) { ctx.moveTo(W / 2 + xi * 190 / .3, HZ + (H - HZ) / .3 * .9); ctx.lineTo(W / 2 + xi * 190 / 34, HZ + (H - HZ) / 34 * .9); } ctx.globalAlpha = .2; ctx.lineWidth = 10; ctx.stroke(); ctx.globalAlpha = .85; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  // horizon glow line
  g = ctx.createLinearGradient(0, HZ - 30, 0, HZ + 30); g.addColorStop(0, 'rgba(255,80,200,0)'); g.addColorStop(.5, 'rgba(255,140,220,.7)'); g.addColorStop(1, 'rgba(255,80,200,0)'); ctx.fillStyle = g; ctx.fillRect(0, HZ - 30, W, 60);
  // trail
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const tp = trailPts(t, 1.6);
  for (let i = 1; i < tp.length; i++) { const f = 1 - tp[i][2]; const c = mix([255, 40, 200], [60, 240, 255], f); ctx.beginPath(); ctx.moveTo(tp[i - 1][0], tp[i - 1][1]); ctx.lineTo(tp[i][0], tp[i][1]); ctx.strokeStyle = rgba(c, f * .18); ctx.lineWidth = 10 + 26 * f; ctx.stroke(); ctx.strokeStyle = rgba(c, f * .9); ctx.lineWidth = 2 + 7 * f; ctx.stroke(); }
  ctx.restore();
  // plane
  const pl = planeState(t);
  if (pl.vis) {
    ctx.save(); ctx.lineJoin = 'round';
    for (const k of ['far', 'keel', 'top']) { poly(ctx, xform(PLANE[k], pl.x, pl.y, pl.a, 1.3)); ctx.fillStyle = k === 'top' ? 'rgba(20,10,50,.85)' : 'rgba(10,5,35,.9)'; ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
    for (const k of ['far', 'keel', 'top']) { poly(ctx, xform(PLANE[k], pl.x, pl.y, pl.a, 1.3)); ctx.shadowColor = '#28f0ff'; ctx.shadowBlur = 30; ctx.strokeStyle = '#28f0ff'; ctx.lineWidth = 5; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.restore();
  }
  // neon title with tube flicker
  const font = '700 170px Comfortaa'; const L = textLayout(ctx, font, t);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
  for (const l of L) if (l.age > 0) {
    const on = l.age > .7 || hash(Math.floor(t * 24) * 13 + l.i * 7) > .45; ctx.globalAlpha = on ? 1 : .12;
    ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 45; ctx.strokeStyle = '#ff3ad0'; ctx.lineWidth = 9; ctx.strokeText(l.c, l.cx, TY);
    ctx.shadowBlur = 12; ctx.strokeStyle = '#ffd6f6'; ctx.lineWidth = 2.5; ctx.strokeText(l.c, l.cx, TY);
  }
  ctx.restore();
  // label
  ctx.save(); ctx.globalAlpha = labelIn(t); ctx.font = '700 30px Comfortaa'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = '#28f0ff'; ctx.shadowBlur = 16; ctx.fillStyle = '#bffaff'; ctx.fillText('03 · СИНТВЕЙВ НЕОН', 60, 84); ctx.restore();
  // CRT scanlines + vignette
  ctx.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  vignette(ctx, .6, .5);
}

// =====================================================================
// 04 PAPER CUT-OUT — jagged hand-cut layers, drop shadows, 12 fps stop-motion
// =====================================================================
let paperTex;
function jag(pts, seedBase, amp) { return pts.map((p, i) => { const k = p[2] !== undefined ? p[2] : i; return [p[0] + (hash(k * 3 + seedBase) - .5) * amp, p[1] + (hash(k * 7 + seedBase + 1) - .5) * amp]; }); }
function jagCircle(x, y, r, seed, n = 90, amp = 3) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r + (hash(i + seed) - .5) * amp; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return pts; }
function paperShadow(ctx, on, blur = 16, oy = 7) { if (on) { ctx.shadowColor = 'rgba(40,20,0,.38)'; ctx.shadowBlur = blur; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = oy; } else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; } }
function drawPaper(ctx, t0) {
  const f = Math.floor(t0 * 12), t = f / 12, d = dawn(t);
  const jit = (id) => [(hash(f * 31 + id) - .5) * 3, (hash(f * 17 + id + 9) - .5) * 3];
  if (!paperTex) {
    paperTex = noiseCanvas(W, H, 7, 222, 255); const px = paperTex.getContext('2d'); const r = mulberry(3);
    px.strokeStyle = 'rgba(120,100,70,.10)'; px.lineWidth = 1; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 8 + r() * 30; px.beginPath(); px.moveTo(x, y); px.quadraticCurveTo(x + Math.cos(a) * l / 2 + 5, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); px.stroke(); }
    px.filter = 'blur(.6px)'; px.drawImage(paperTex, 0, 0); px.filter = 'none';
  }
  const top = grad3([38, 44, 84], [112, 104, 160], [140, 196, 222], d), bot = grad3([72, 60, 104], [246, 178, 148], [234, 236, 214], d);
  let g = ctx.createLinearGradient(0, 0, 0, H * .75); g.addColorStop(0, rgba(top)); g.addColorStop(1, rgba(bot)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // big paper sky bands
  for (let b = 0; b < 3; b++) { const y0 = H * (.34 + b * .08); const pts = []; for (let x = -40; x <= W + 40; x += 40) pts.push([x, y0 + Math.sin(x * .004 + b * 2) * 18, Math.round(x / 40) + b * 100]); paperShadow(ctx, true, 12, 4); ctx.fillStyle = rgba(mix(bot, top, .18 - b * .06), .55); poly(ctx, hillPoly(jag(pts, 50 + b, 3))); ctx.fill(); }
  // stars: little paper stars
  const sa = clamp(1 - d * 1.8); paperShadow(ctx, false);
  if (sa > 0) for (let i = 0; i < 26; i++) { const s = STARS[i * 5]; ctx.fillStyle = rgba([255, 236, 170], sa); star(ctx, s.x, s.y * .8, 7 + (i % 3) * 3, 5, (hash(i) - .5)); ctx.fill(); }
  // sun with rotating paper rays
  const sp = sunPos(t), [jx, jy] = jit(1);
  ctx.save(); ctx.translate(sp.x + jx, sp.y + jy); ctx.rotate(t * .25);
  paperShadow(ctx, true, 14, 5); ctx.fillStyle = rgba(mix([255, 150, 80], [255, 200, 90], d));
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a - .1) * 130, Math.sin(a - .1) * 130); ctx.lineTo(Math.cos(a) * 205, Math.sin(a) * 205); ctx.lineTo(Math.cos(a + .1) * 130, Math.sin(a + .1) * 130); ctx.fill(); }
  ctx.restore();
  [[150, [255, 160, 80], [255, 196, 90]], [120, [255, 190, 100], [255, 222, 120]], [84, [255, 224, 150], [255, 244, 190]]].forEach(([r, c1, c2], k) => { paperShadow(ctx, true, 14, 5); ctx.fillStyle = rgba(mix(c1, c2, d)); poly(ctx, jagCircle(sp.x + jx, sp.y + jy, r, 300 + k * 50)); ctx.fill(); });
  // clouds on strings
  for (const [ci, c] of CLOUDS.entries()) {
    const p = cloudPos(c, t), [cx, cy] = jit(10 + ci), sway = Math.sin(t * 1.5 + ci) * 6;
    paperShadow(ctx, false); ctx.strokeStyle = 'rgba(70,60,50,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x + 60 * p.s + cx, -10); ctx.lineTo(p.x + 60 * p.s + cx + sway, p.y - 60 * p.s + cy); ctx.stroke();
    paperShadow(ctx, true, 18, 8); ctx.fillStyle = rgba(mix([200, 196, 220], [252, 250, 244], d));
    ctx.beginPath(); for (const [k, [ox, oy, r]] of CLOUD_C.entries()) { const pts = jagCircle(p.x + ox * p.s + cx + sway, p.y + oy * p.s + cy, r * p.s, 700 + ci * 40 + k, 40, 3.5); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); } ctx.fill('nonzero');
  }
  // hills
  const hc = [grad3([66, 66, 108], [168, 140, 158], [172, 204, 172], d), grad3([48, 52, 90], [120, 110, 140], [120, 176, 118], d), grad3([34, 40, 70], [80, 86, 110], [82, 142, 88], d)];
  for (let i = 0; i < 3; i++) {
    const [hx, hy] = jit(20 + i); const pts = jag(hillPts(i, t, 18), 100 + i * 1000, 5).map(p => [p[0] + hx, p[1] + hy]);
    paperShadow(ctx, true, 22, 9); ctx.fillStyle = rgba(hc[i]); poly(ctx, hillPoly(pts)); ctx.fill();
    paperShadow(ctx, false);
    if (i === 2) for (const tr of treePos(t)) {
      const s = tr.s, [tx, ty] = jit(40 + tr.j); paperShadow(ctx, true, 10, 5);
      ctx.fillStyle = rgba([92, 64, 44]); ctx.fillRect(tr.x - 5 * s + tx, tr.y - 30 * s + ty, 10 * s, 30 * s);
      for (let k = 0; k < 3; k++) { ctx.fillStyle = rgba(mix(mix(hc[2], [20, 70, 40], .5), [255, 255, 255], k * .06)); const w = (46 - k * 9) * s, yb = tr.y + ty - (24 + k * 26) * s; ctx.beginPath(); ctx.moveTo(tr.x + tx - w, yb); ctx.lineTo(tr.x + tx, yb - 52 * s); ctx.lineTo(tr.x + tx + w, yb); ctx.closePath(); ctx.fill(); }
    }
  }
  // confetti trail: punched paper dots
  paperShadow(ctx, true, 4, 2);
  const tp = trailPts(t, 1.3, .05);
  for (let i = 0; i < tp.length - 1; i++) { const f2 = 1 - tp[i][2]; ctx.fillStyle = rgba([[255, 120, 120], [255, 210, 90], [120, 200, 255], [255, 255, 255]][i % 4], .95); circ(ctx, tp[i][0], tp[i][1] + Math.sin(i) * 6, 3 + 5 * f2); ctx.fill(); }
  // plane
  const pl = planeState(t);
  if (pl.vis) {
    const [px, py] = jit(60); const P = { ...pl, x: pl.x + px, y: pl.y + py };
    paperShadow(ctx, true, 16, 10);
    drawPlaneSolid(ctx, P, 1.4, [[226, 222, 210], [196, 190, 176], [252, 250, 244]], 0);
    paperShadow(ctx, false); ctx.strokeStyle = 'rgba(120,110,90,.6)'; ctx.lineWidth = 1.5; poly(ctx, xform([[70, 0], [-28, 2]], P.x, P.y, P.a, 1.4), false); ctx.stroke();
  }
  // title: letters cut from coloured card
  const COLS = ['#ef5b5b', '#ffb43a', '#ffe066', '#5ec27a', '#47a7e0', '#8b6fd6', '#ef5b9c'];
  const L = textLayout(ctx, '900 180px Rubik', t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const l of L) if (l.k > 0) {
    const s = eob(l.k); ctx.save(); ctx.translate(l.cx + jit(80 + l.i)[0], TY + jit(80 + l.i)[1]); ctx.rotate((hash(l.i + 40) - .5) * .25 + (1 - s) * .8); ctx.scale(s, s);
    paperShadow(ctx, true, 14, 8); ctx.strokeStyle = '#fbf8ef'; ctx.lineWidth = 22; ctx.strokeText(l.c, 0, 0);
    paperShadow(ctx, false); ctx.fillStyle = COLS[l.i % COLS.length]; ctx.fillText(l.c, 0, 0); ctx.restore();
  }
  // label: a paper tag
  ctx.save(); ctx.globalAlpha = labelIn(t0); ctx.translate(70, 66); ctx.rotate(-.035); paperShadow(ctx, true, 10, 5); ctx.fillStyle = '#fbf8ef'; ctx.fillRect(0, 0, 400, 62); paperShadow(ctx, false);
  ctx.fillStyle = '#e8a33d'; ctx.fillRect(0, 0, 14, 62); ctx.textAlign = 'left'; ctx.font = '900 30px Rubik'; ctx.fillStyle = '#4a3b2c'; ctx.textBaseline = 'middle'; ctx.fillText('04 · АППЛИКАЦИЯ', 34, 33); ctx.restore();
  paperShadow(ctx, false);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paperTex, 0, 0); ctx.globalCompositeOperation = 'source-over';
  vignette(ctx, .35, .5);
}
function star(ctx, x, y, r, n, rot) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }

// =====================================================================
// 05 PENCIL SKETCH — notebook paper, boiling graphite lines, hatching
// =====================================================================
let sketchBg, hatchTex = [];
function rough(ctx, pts, seed, amp = 3, passes = 2, close = false) {
  for (let p = 0; p < passes; p++) {
    const r = mulberry(seed * 7 + p * 101); ctx.beginPath();
    const P = pts.map(q => [q[0] + (r() - .5) * amp, q[1] + (r() - .5) * amp]);
    if (close) P.push(P[0], P[1]);
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; ctx.quadraticCurveTo(P[i][0], P[i][1], mx, my); }
    ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]); ctx.stroke();
  }
}
function roughCircle(ctx, x, y, r, seed, amp = 3) { const rr = mulberry(seed), a0 = rr() * TAU, pts = []; for (let i = 0; i <= 40; i++) { const a = a0 + i / 40 * (TAU + .35); const k = 1 + (rr() - .5) * .04; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); } rough(ctx, pts, seed + 1, amp, 2); }
function drawSketch(ctx, t) {
  const b = Math.floor(t * 8), d = dawn(t), G = '#3b3b46';
  if (!sketchBg) {
    sketchBg = makeCanvas(W, H); const x = sketchBg.getContext('2d'); x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = .5; x.drawImage(noiseCanvas(W, H, 11, 225, 255), 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.strokeStyle = 'rgba(90,140,200,.28)'; x.lineWidth = 2; for (let y = 120; y < H; y += 48) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.strokeStyle = 'rgba(220,80,80,.35)'; x.beginPath(); x.moveTo(170, 0); x.lineTo(170, H); x.stroke();
    for (let v = 0; v < 3; v++) { // night-sky colored-pencil hatch variants
      const hc = makeCanvas(W, H), hx = hc.getContext('2d'), r = mulberry(40 + v); hx.strokeStyle = 'rgba(50,70,150,.22)'; hx.lineCap = 'round';
      for (let i = 0; i < 1800; i++) { const yy = Math.pow(r(), 1.6) * H * .7, xx = r() * W, l = 50 + r() * 70; hx.lineWidth = 1.5 + r() * 2; hx.beginPath(); hx.moveTo(xx, yy); hx.lineTo(xx + l, yy - l * .28); hx.stroke(); }
      hatchTex.push(hc);
    }
  }
  ctx.drawImage(sketchBg, 0, 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const night = clamp(1 - d * 1.25); if (night > 0) { ctx.globalAlpha = night * .85; ctx.drawImage(hatchTex[b % 3], 0, 0); ctx.globalAlpha = 1; }
  // stars as pencil asterisks
  const sa = clamp(1 - d * 1.6);
  if (sa > 0) { ctx.strokeStyle = G; ctx.globalAlpha = sa; ctx.lineWidth = 2; for (let i = 0; i < 22; i++) { const s = STARS[i * 6], r = 6 + (i % 3) * 3; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + hash(b + i) * .3; ctx.beginPath(); ctx.moveTo(s.x - Math.cos(a) * r, s.y * .85 - Math.sin(a) * r); ctx.lineTo(s.x + Math.cos(a) * r, s.y * .85 + Math.sin(a) * r); ctx.stroke(); } } ctx.globalAlpha = 1; }
  // dawn glow: orange pencil strokes near horizon
  ctx.save(); ctx.globalAlpha = .5 * Math.sin(clamp(d) * Math.PI) + .15 * d; ctx.strokeStyle = '#f39a4a'; ctx.lineWidth = 3; const rr = mulberry(b + 500);
  for (let i = 0; i < 70; i++) { const y = H * .42 + rr() * H * .2, x = rr() * W, l = 60 + rr() * 140; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + (rr() - .5) * 6); ctx.stroke(); } ctx.restore();
  // sun: yellow hatched disc + graphite outline + rays
  const sp = sunPos(t);
  ctx.save(); circ(ctx, sp.x, sp.y, sp.r); ctx.clip(); ctx.strokeStyle = '#f5c531'; ctx.lineWidth = 4; ctx.globalAlpha = .8; const r2 = mulberry(b + 77);
  for (let k = -sp.r * 2; k < sp.r * 2; k += 9) { ctx.beginPath(); ctx.moveTo(sp.x + k + (r2() - .5) * 4, sp.y - sp.r - 10); ctx.lineTo(sp.x + k - sp.r * 1.2, sp.y + sp.r + 10); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = G; ctx.lineWidth = 2.6; roughCircle(ctx, sp.x, sp.y, sp.r, b * 3 + 1);
  ctx.strokeStyle = '#d99a18'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .3; rough(ctx, [[sp.x + Math.cos(a) * (sp.r + 22), sp.y + Math.sin(a) * (sp.r + 22)], [sp.x + Math.cos(a) * (sp.r + 50 + (i % 2) * 22), sp.y + Math.sin(a) * (sp.r + 50 + (i % 2) * 22)]], b * 40 + i, 3, 1); }
  // clouds
  for (const [ci, c] of CLOUDS.entries()) {
    const p = cloudPos(c, t), pts = cloudOutline(p.x, p.y, p.s, 0, 0);
    ctx.fillStyle = '#f6f1e4'; poly(ctx, pts); ctx.fill();
    ctx.strokeStyle = G; ctx.lineWidth = 2.4; rough(ctx, pts, b * 13 + ci, 3.5, 2, true);
    ctx.strokeStyle = 'rgba(80,110,190,.45)'; ctx.lineWidth = 2; const r3 = mulberry(b + ci * 9); for (let k = 0; k < 6; k++) { const x0 = p.x + (r3() * 200 - 30) * p.s, y0 = p.y + 30 * p.s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 30 * p.s, y0 + (r3() - .5) * 4); ctx.stroke(); }
  }
  // hills: paper-filled, hatched, graphite ridge
  const hcol = ['rgba(110,150,200,.55)', 'rgba(90,160,110,.6)', 'rgba(60,130,70,.7)'];
  for (let i = 0; i < 3; i++) {
    const pts = hillPts(i, t, 24);
    ctx.fillStyle = '#f6f1e4'; poly(ctx, hillPoly(pts)); ctx.fill();
    ctx.save(); poly(ctx, hillPoly(pts)); ctx.clip(); ctx.strokeStyle = hcol[i]; ctx.lineWidth = 2.2; const r = mulberry(b * 5 + i * 99);
    for (let k = 0; k < pts.length - 1; k++) { const [x, y] = pts[k]; for (let m = 0; m < 2; m++) { const xx = x + r() * 24, yy = y + 8 + r() * 10, l = 30 + r() * (40 + i * 20); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - l * .5, yy + l); ctx.stroke(); } }
    ctx.restore();
    ctx.strokeStyle = G; ctx.lineWidth = 2.8 - i * .2 + i * .6; rough(ctx, pts, b * 31 + i * 7, 3, 2);
    if (i === 2) for (const tr of treePos(t)) {
      const s = tr.s; ctx.strokeStyle = G; ctx.lineWidth = 2.4; rough(ctx, [[tr.x - 3, tr.y + 4], [tr.x - 2, tr.y - 36 * s]], b * 3 + tr.j, 2, 1); rough(ctx, [[tr.x + 4, tr.y + 4], [tr.x + 3, tr.y - 36 * s]], b * 3 + tr.j + 50, 2, 1);
      ctx.fillStyle = '#f6f1e4'; circ(ctx, tr.x, tr.y - 62 * s, 32 * s); ctx.fill();
      ctx.save(); circ(ctx, tr.x, tr.y - 62 * s, 32 * s); ctx.clip(); ctx.strokeStyle = 'rgba(50,120,60,.7)'; ctx.lineWidth = 2.5; for (let k = -40; k < 40; k += 8) { ctx.beginPath(); ctx.moveTo(tr.x + k * s, tr.y - 100 * s); ctx.lineTo(tr.x + (k - 30) * s, tr.y - 20 * s); ctx.stroke(); } ctx.restore();
      ctx.strokeStyle = G; ctx.lineWidth = 2.4; roughCircle(ctx, tr.x, tr.y - 62 * s, 32 * s, b * 7 + tr.j, 2.5);
    }
  }
  // dashed pencil trail + speed lines
  const tp = trailPts(t, 1.5, .03); ctx.strokeStyle = G; ctx.lineWidth = 2.2;
  for (let i = 2; i < tp.length - 1; i += 2) { ctx.globalAlpha = 1 - tp[i][2]; rough(ctx, [tp[i - 1], tp[i]], b * 11 + i, 2, 1); } ctx.globalAlpha = 1;
  const pl = planeState(t);
  if (pl.vis) {
    const s = 1.35, P = k => xform(PLANE[k], pl.x, pl.y, pl.a, s);
    for (const k of ['far', 'keel', 'top']) { ctx.fillStyle = '#fbf8ee'; poly(ctx, P(k)); ctx.fill(); }
    ctx.save(); poly(ctx, P('keel')); ctx.clip(); ctx.strokeStyle = 'rgba(60,60,70,.6)'; ctx.lineWidth = 1.8; for (let k = -80; k < 80; k += 7) { ctx.beginPath(); ctx.moveTo(pl.x + k, pl.y - 80); ctx.lineTo(pl.x + k - 40, pl.y + 80); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = G; ctx.lineWidth = 2.6; for (const [j, k] of ['far', 'keel', 'top'].entries()) rough(ctx, P(k), b * 17 + j, 2.5, 2, true);
    for (let k = 0; k < 3; k++) { const back = xform([[-70, -22 + k * 22], [-130 - k * 18, -22 + k * 22]], pl.x, pl.y, pl.a, s); rough(ctx, back, b * 23 + k, 3, 1); }
  }
  // handwritten title, written on left → right
  const font = '700 220px Caveat'; ctx.font = font; const L = textLayout(ctx, font, t); const total = L.length ? L[L.length - 1].cx + L[L.length - 1].w / 2 - (L[0].cx - L[0].w / 2) : 0;
  const pr = clamp((t - TSTART) / 1.4);
  if (pr > 0) {
    const x0 = L[0].cx - L[0].w / 2, xr = x0 + total * eio(pr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, xr, H); ctx.clip(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const l of L) { ctx.fillStyle = 'rgba(40,40,60,.9)'; ctx.fillText(l.c, l.cx + (hash(b + l.i) - .5) * 2, TY + (hash(b * 3 + l.i) - .5) * 2); }
    ctx.restore();
    if (pr < 1) { ctx.fillStyle = '#e8b04a'; ctx.save(); ctx.translate(xr, TY + 40); ctx.rotate(.6); ctx.fillRect(0, -9, 260, 18); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-30, 0); ctx.lineTo(0, 9); ctx.fill(); ctx.restore(); }
    const ur = clamp((t - TSTART - 1.2) / .5); if (ur > 0) { ctx.strokeStyle = '#d24b4b'; ctx.lineWidth = 5; const ux = x0 + 10, uw = (total - 20) * ur; rough(ctx, [[ux, TY + 100], [ux + uw * .5, TY + 108], [ux + uw, TY + 96]], b, 4, 2); }
  }
  ctx.globalAlpha = labelIn(t); ctx.textAlign = 'left'; ctx.font = '700 52px Caveat'; ctx.fillStyle = '#2d3a8c'; ctx.textBaseline = 'alphabetic'; ctx.fillText('05 · карандашный скетч', 200, 100); ctx.globalAlpha = 1;
}

// =====================================================================
// 06 WATERCOLOR — layered translucent washes, edge darkening, granulation
// =====================================================================
let wcPaper, wcBlot;
function wobblePts(pts, seed, amp) { const r = mulberry(seed); return pts.map(p => [p[0] + (r() - .5) * amp, p[1] + (r() - .5) * amp]); }
function wash(ctx, pts, col, seed, alpha = .3, amp = 10, layers = 4) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (let k = 0; k < layers; k++) { poly(ctx, wobblePts(pts, seed + k * 31, amp)); ctx.fillStyle = rgba(col, alpha / layers * 1.6); ctx.fill(); }
  poly(ctx, wobblePts(pts, seed + 999, amp * .6)); ctx.strokeStyle = rgba(mix(col, [0, 0, 0], .25), alpha * .5); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
function drawWatercolor(ctx, t) {
  const b = Math.floor(t * 6), d = dawn(t);
  if (!wcPaper) {
    wcPaper = makeCanvas(W, H); const x = wcPaper.getContext('2d'); x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'multiply'; x.imageSmoothingQuality = 'high'; x.drawImage(noiseCanvas(240, 135, 5, 232, 255), 0, 0, W, H); x.globalAlpha = .45; x.drawImage(noiseCanvas(W, H, 6, 215, 255), 0, 0);
    wcBlot = makeCanvas(W, H); const bx = wcBlot.getContext('2d'); bx.filter = 'blur(10px)'; bx.drawImage(noiseCanvas(96, 54, 9, 175, 255), 0, 0, W, H); bx.filter = 'none';
  }
  ctx.drawImage(wcPaper, 0, 0);
  // sky wash (wet-in-wet gradient)
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const top = grad3([70, 84, 160], [150, 140, 200], [140, 196, 236], d), bot = grad3([120, 100, 170], [252, 180, 150], [236, 240, 230], d);
  let g = ctx.createLinearGradient(0, 0, 0, H * .78); g.addColorStop(0, rgba(top, .85)); g.addColorStop(1, rgba(bot, .55)); ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = .22; ctx.drawImage(wcBlot, 0, 0); ctx.restore();
  // sun: soft radial bloom then core
  const sp = sunPos(t); ctx.save(); ctx.globalCompositeOperation = 'multiply';
  g = ctx.createRadialGradient(sp.x, sp.y, 10, sp.x, sp.y, sp.r * 2.6); g.addColorStop(0, rgba([255, 210, 120], .9)); g.addColorStop(.45, rgba([255, 190, 130], .45)); g.addColorStop(1, 'rgba(255,220,180,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  wash(ctx, jagCircle(sp.x, sp.y, sp.r, b, 40, 10), mix([255, 170, 110], [255, 214, 110], d), b * 3, .6, 6, 3);
  // clouds: white gouache with soft edges
  ctx.save(); ctx.filter = 'blur(3px)';
  for (const [ci, c] of CLOUDS.entries()) { const p = cloudPos(c, t); ctx.fillStyle = rgba(mix([210, 200, 235], [255, 255, 255], d), .8); cloudPath(ctx, p.x, p.y, p.s); ctx.fill(); ctx.fillStyle = 'rgba(150,150,200,.18)'; cloudPath(ctx, p.x + 8, p.y + 16 * p.s, p.s * .92); ctx.fill(); }
  ctx.restore();
  // hills: multiply washes
  const hc = [grad3([120, 120, 170], [200, 160, 190], [170, 200, 210], d), grad3([90, 110, 160], [150, 150, 170], [140, 190, 140], d), grad3([60, 80, 120], [100, 120, 130], [90, 150, 100], d)];
  for (let i = 0; i < 3; i++) {
    const pts = hillPolyFull(i, t, 30); ctx.save(); poly(ctx, wobblePts(pts, b * 7 + i * 51 + 999, 4.8)); ctx.clip(); ctx.drawImage(wcPaper, 0, 0); ctx.restore(); wash(ctx, pts, hc[i], b * 7 + i * 51, .7 + i * .1, 8, 4);
    if (i === 2) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply';
      for (const tr of treePos(t)) { const s = tr.s; ctx.fillStyle = 'rgba(110,80,60,.6)'; ctx.fillRect(tr.x - 4 * s, tr.y - 34 * s, 8 * s, 34 * s); for (let k = 0; k < 4; k++) { ctx.fillStyle = rgba([60, 120, 80], .35); poly(ctx, jagCircle(tr.x + (hash(k + tr.j) - .5) * 26 * s, tr.y - 62 * s + (hash(k * 3 + tr.j) - .5) * 20 * s, (24 + k * 3) * s, b + tr.j * 9 + k, 22, 10)); ctx.fill(); } }
      ctx.restore();
    }
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .12; ctx.drawImage(wcBlot, 0, 0); ctx.restore();
  // trail: pale blue droplets
  const tp = trailPts(t, 1.4, .04); ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (let i = 0; i < tp.length; i++) { const f = 1 - tp[i][2]; ctx.fillStyle = rgba([120, 160, 220], .35 * f); poly(ctx, jagCircle(tp[i][0], tp[i][1], 4 + 7 * f, i + b, 14, 3)); ctx.fill(); } ctx.restore();
  // plane: gouache white + ink line
  const pl = planeState(t);
  if (pl.vis) {
    for (const [k, c] of [['far', [230, 232, 240]], ['keel', [196, 204, 226]], ['top', [255, 255, 252]]]) { poly(ctx, xform(PLANE[k], pl.x, pl.y, pl.a, 1.35)); ctx.fillStyle = rgba(c, .95); ctx.fill(); }
    ctx.strokeStyle = 'rgba(40,50,90,.85)'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; for (const k of ['far', 'keel', 'top']) { poly(ctx, wobblePts(xform(PLANE[k], pl.x, pl.y, pl.a, 1.35), b + k.length, 2)); ctx.stroke(); }
  }
  // ink brush title: fades in with a bleed
  const font = '400 210px "Marck Script"', L = textLayout(ctx, font, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of L) if (l.k > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.filter = `blur(${(1 - l.k) * 8}px)`;
    ctx.fillStyle = rgba([120, 160, 220], .4 * l.k); ctx.fillText(l.c, l.cx + 6, TY + 8);
    ctx.fillStyle = rgba([40, 50, 100], .9 * smooth(l.k)); ctx.fillText(l.c, l.cx, TY); ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = labelIn(t); ctx.globalCompositeOperation = 'multiply'; ctx.textAlign = 'left'; ctx.font = '400 50px "Marck Script"'; ctx.fillStyle = 'rgba(60,60,110,.85)'; ctx.textBaseline = 'alphabetic'; ctx.fillText('06 · акварель', 70, 100); ctx.restore();
}
function hillPolyFull(i, t, step) { return hillPoly(hillPts(i, t, step)); }

// =====================================================================
// 07 SILENT FILM — sepia, grain, scratches, gate weave, flicker, 16 fps
// =====================================================================
let filmC, grains = [];
function drawFilm(ctx, t0) {
  const f = Math.floor(t0 * 16), t = f / 16;
  if (!filmC) { filmC = makeCanvas(W, H); for (let i = 0; i < 6; i++) grains.push(noiseCanvas(640, 360, 100 + i, 0, 255)); }
  const fx = filmC.getContext('2d');
  drawFlat(fx, t, { noLabel: true, textFont: 'italic 900 200px "Playfair Display"', textFill: '#fff', textStroke: '#111', textShadow: 'rgba(0,0,0,.5)', starScale: 1.5 });
  const flick = .9 + hash(f * 3) * .14, wx = (hash(f * 5) - .5) * 6, wy = (hash(f * 7) - .5) * 6 + (hash(Math.floor(f / 40)) > .8 ? 3 : 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.filter = `grayscale(1) sepia(.55) contrast(1.35) brightness(${flick})`; ctx.drawImage(filmC, wx, wy); ctx.filter = 'none';
  // grain
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .3; ctx.drawImage(grains[f % 6], 0, 0, W, H); ctx.restore();
  // scratches & dust
  const r = mulberry(f * 13 + 1);
  const ns = r() < .6 ? 1 + (r() * 2 | 0) : 0;
  for (let i = 0; i < ns; i++) { const x = r() * W, light = r() < .5; ctx.strokeStyle = light ? 'rgba(255,250,230,.5)' : 'rgba(20,10,0,.55)'; ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); ctx.moveTo(x, 0); for (let y = 0; y <= H; y += 60) ctx.lineTo(x + Math.sin(y * .01 + f) * 3, y); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { ctx.fillStyle = r() < .7 ? 'rgba(15,8,0,.75)' : 'rgba(255,250,230,.6)'; ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 1 + r() * 4, 1 + r() * 9, r() * 3, 0, TAU); ctx.fill(); }
  if (r() < .12) { ctx.strokeStyle = 'rgba(20,10,0,.6)'; ctx.lineWidth = 1.5; const x = r() * W, y = r() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 30, y - 20, x + 10, y + 40, x + 60, y + 30); ctx.stroke(); }
  // title card label
  ctx.save(); ctx.globalAlpha = labelIn(t0); ctx.font = 'italic 900 40px "Playfair Display"'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(245,235,210,.9)'; ctx.fillText('— 07 · Немое кино —', W / 2, 110); ctx.restore();
  vignette(ctx, .85, .3);
  // rounded gate
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, W, H); roundRectPath(ctx, 40, 30, W - 80, H - 60, 60); ctx.fill('evenodd');
}
function roundRectPath(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// =====================================================================
// 08 BLUEPRINT — technical drawing with live dimensions
// =====================================================================
let bpBg; const PATH = []; for (let tt = P0 - .3; tt <= P1 + .3; tt += .02) PATH.push(planeRaw(tt));
function polyLen(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
function drawOn(ctx, pts, pr, close = false) { const l = polyLen(close ? [...pts, pts[0]] : pts); ctx.setLineDash([l * pr, l + 10]); poly(ctx, pts, close); ctx.stroke(); ctx.setLineDash([]); }
function arrow(ctx, x1, y1, x2, y2, hs = 14) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - .35) * hs, y2 - Math.sin(a - .35) * hs); ctx.lineTo(x2 - Math.cos(a + .35) * hs, y2 - Math.sin(a + .35) * hs); ctx.closePath(); ctx.fill(); }
function drawBlueprint(ctx, t) {
  if (!bpBg) {
    bpBg = makeCanvas(W, H); const x = bpBg.getContext('2d'); const g = x.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * .7); g.addColorStop(0, '#1d5aa6'); g.addColorStop(1, '#0d3570'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = .25; x.drawImage(noiseCanvas(W, H, 21, 60, 200), 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (let gx = 0; gx <= W; gx += 30) { x.strokeStyle = gx % 150 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.17)'; x.lineWidth = 1; x.beginPath(); x.moveTo(gx + .5, 0); x.lineTo(gx + .5, H); x.stroke(); }
    for (let gy = 0; gy <= H; gy += 30) { x.strokeStyle = gy % 150 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.17)'; x.beginPath(); x.moveTo(0, gy + .5); x.lineTo(W, gy + .5); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.strokeRect(30, 30, W - 60, H - 60); x.lineWidth = 1; x.strokeRect(40, 40, W - 80, H - 80);
  }
  ctx.drawImage(bpBg, 0, 0);
  const WH = 'rgba(235,245,255,.92)', FA = 'rgba(235,245,255,.4)', mono = n => `${n}px "JetBrains Mono"`;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pr = eio(t / 2.2);
  // horizon datum
  const HZ = H * .6; ctx.strokeStyle = FA; ctx.lineWidth = 1.5; ctx.setLineDash([24, 8, 4, 8]); ctx.beginPath(); ctx.moveTo(40, HZ); ctx.lineTo(40 + (W - 80) * pr, HZ); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = FA; ctx.font = mono(18); ctx.fillText('DATUM ±0.00', 60, HZ - 10);
  // sun with dimensions
  const sp = sunPos(t);
  ctx.strokeStyle = WH; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, -Math.PI / 2, -Math.PI / 2 + TAU * pr); ctx.stroke();
  ctx.strokeStyle = FA; ctx.lineWidth = 1.2; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * 1.6, t * .4, t * .4 + TAU * pr); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(sp.x - sp.r * 1.8, sp.y); ctx.lineTo(sp.x + sp.r * 1.8, sp.y); ctx.moveTo(sp.x, sp.y - sp.r * 1.8); ctx.lineTo(sp.x, sp.y + sp.r * 1.8); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .4; ctx.beginPath(); ctx.moveTo(sp.x + Math.cos(a) * sp.r * 1.6, sp.y + Math.sin(a) * sp.r * 1.6); ctx.lineTo(sp.x + Math.cos(a) * sp.r * (i % 2 ? 1.7 : 1.78), sp.y + Math.sin(a) * sp.r * (i % 2 ? 1.7 : 1.78)); ctx.stroke(); }
  ctx.fillStyle = WH; ctx.strokeStyle = WH; ctx.lineWidth = 1.5; arrow(ctx, sp.x, sp.y, sp.x + Math.cos(-.6) * sp.r, sp.y + Math.sin(-.6) * sp.r, 12);
  ctx.font = mono(20); ctx.fillText('R120', sp.x + 30, sp.y - 44);
  const dimX = sp.x + sp.r * 2.1; ctx.strokeStyle = WH; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sp.x + sp.r * 1.85, sp.y); ctx.lineTo(dimX + 20, sp.y); ctx.moveTo(dimX - 20, HZ); ctx.lineTo(dimX + 20, HZ); ctx.stroke();
  if (Math.abs(HZ - sp.y) > 30) { arrow(ctx, dimX, (HZ + sp.y) / 2, dimX, sp.y, 12); arrow(ctx, dimX, (HZ + sp.y) / 2, dimX, HZ, 12); }
  ctx.save(); ctx.translate(dimX - 12, (HZ + sp.y) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.font = mono(20); ctx.fillText(`h = ${(HZ - sp.y).toFixed(1)}`, 0, 0); ctx.restore();
  // clouds
  ctx.strokeStyle = FA; ctx.lineWidth = 1.8; for (const c of CLOUDS) { const p = cloudPos(c, t); drawOn(ctx, cloudOutline(p.x, p.y, p.s), pr, true); }
  // terrain sections
  for (let i = 0; i < 3; i++) {
    const pts = hillPts(i, t, 12); ctx.fillStyle = `rgba(255,255,255,${.03 + i * .02})`; poly(ctx, hillPoly(pts)); ctx.fill();
    ctx.strokeStyle = i === 2 ? WH : FA; ctx.lineWidth = i === 2 ? 2.5 : 1.8; drawOn(ctx, pts, pr);
  }
  ctx.save(); poly(ctx, hillPoly(hillPts(2, t, 12))); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; for (let k = -H; k < W; k += 22) { ctx.beginPath(); ctx.moveTo(k, H); ctx.lineTo(k + H, 0); ctx.stroke(); } ctx.restore();
  ctx.fillStyle = WH; ctx.font = mono(15);
  for (const tr of treePos(t)) { const s = tr.s; ctx.strokeStyle = WH; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(tr.x, tr.y); ctx.lineTo(tr.x, tr.y - 30 * s); ctx.stroke(); ctx.beginPath(); ctx.arc(tr.x, tr.y - 60 * s, 30 * s, 0, TAU * pr); ctx.stroke(); ctx.beginPath(); ctx.moveTo(tr.x - 6, tr.y - 60 * s); ctx.lineTo(tr.x + 6, tr.y - 60 * s); ctx.moveTo(tr.x, tr.y - 66 * s); ctx.lineTo(tr.x, tr.y - 54 * s); ctx.stroke(); }
  // flight path: predicted (dashed) vs flown (solid)
  const cut = Math.round((t - (P0 - .3)) / .02);
  ctx.strokeStyle = FA; ctx.lineWidth = 1.5; ctx.setLineDash([8, 10]); poly(ctx, PATH.slice(Math.max(0, cut)), false); ctx.stroke(); ctx.setLineDash([]);
  if (cut > 1) { ctx.strokeStyle = WH; ctx.lineWidth = 2; poly(ctx, PATH.slice(0, Math.min(cut + 1, PATH.length)), false); ctx.stroke(); }
  for (let k = 0; k < PATH.length; k += 25) { const [x, y] = PATH[k]; ctx.fillStyle = k <= cut ? WH : FA; ctx.fillRect(x - 3, y - 3, 6, 6); }
  // loop construction circle
  const uMid = .5, lx = lerp(-160, W + 160, uMid), ly = H * .48 + 70 * Math.sin(uMid * TAU * 1.1 + .5) - LOOP_R;
  const lp = clamp((t - 3.4) / .8);
  if (lp > 0) { ctx.strokeStyle = 'rgba(255,220,120,.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(lx, ly, LOOP_R, 0, TAU * eio(lp)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,220,120,.95)'; ctx.font = mono(20); ctx.fillText('LOOP R170', lx - 60, ly + 6); ctx.beginPath(); ctx.moveTo(lx - 8, ly - 8); ctx.lineTo(lx + 8, ly + 8); ctx.moveTo(lx + 8, ly - 8); ctx.lineTo(lx - 8, ly + 8); ctx.stroke(); }
  // plane with vectors
  const pl = planeState(t);
  if (pl.vis) {
    ctx.strokeStyle = WH; ctx.lineWidth = 2.5; ctx.fillStyle = 'rgba(255,255,255,.08)';
    for (const k of ['far', 'keel', 'top']) { poly(ctx, xform(PLANE[k], pl.x, pl.y, pl.a, 1.35)); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = FA; ctx.setLineDash([4, 6]); poly(ctx, xform([[-90, 0], [130, 0]], pl.x, pl.y, pl.a, 1.35), false); ctx.stroke(); ctx.setLineDash([]);
    const vl = 60 + pl.v * .12; ctx.strokeStyle = 'rgba(255,220,120,.95)'; ctx.fillStyle = 'rgba(255,220,120,.95)'; ctx.lineWidth = 2;
    arrow(ctx, pl.x + Math.cos(pl.a) * 100, pl.y + Math.sin(pl.a) * 100, pl.x + Math.cos(pl.a) * (100 + vl), pl.y + Math.sin(pl.a) * (100 + vl), 16);
    ctx.font = mono(18); ctx.fillText('v', pl.x + Math.cos(pl.a) * (115 + vl), pl.y + Math.sin(pl.a) * (115 + vl));
    ctx.fillStyle = WH; ctx.font = mono(17); const deg = ((-pl.a * 180 / Math.PI) % 360 + 360) % 360;
    ctx.fillText(`x ${pl.x.toFixed(0).padStart(5)}  y ${pl.y.toFixed(0).padStart(4)}`, pl.x + 40, pl.y + 70); ctx.fillText(`θ ${deg.toFixed(1).padStart(5)}°`, pl.x + 40, pl.y + 94);
  }
  // typed title
  const font = '800 150px "JetBrains Mono"'; const L = textLayout(ctx, font, t); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let lastX = null;
  for (const l of L) if (l.age > 0) { ctx.strokeStyle = WH; ctx.lineWidth = 3; ctx.strokeText(l.c, l.cx, TY); ctx.fillStyle = `rgba(235,245,255,${.18 * smooth(l.age / .4)})`; ctx.fillText(l.c, l.cx, TY); lastX = l.cx + l.w / 2; }
  if (lastX !== null && Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = WH; ctx.fillRect(lastX + 10, TY - 70, 60, 140); }
  if (lastX !== null) { const x0 = L[0].cx - L[0].w / 2; ctx.strokeStyle = FA; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, TY + 110); ctx.lineTo(lastX, TY + 110); ctx.moveTo(x0, TY + 95); ctx.lineTo(x0, TY + 125); ctx.moveTo(lastX, TY + 95); ctx.lineTo(lastX, TY + 125); ctx.stroke(); ctx.fillStyle = FA; ctx.font = mono(18); ctx.fillText(`${(lastX - x0).toFixed(1)}`, (x0 + lastX) / 2, TY + 98); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // title block
  const bx = W - 560, by = H - 190; ctx.fillStyle = 'rgba(13,53,112,.85)'; ctx.fillRect(bx, by, 510, 150); ctx.strokeStyle = WH; ctx.lineWidth = 2; ctx.strokeRect(bx, by, 510, 150);
  ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by + 60); ctx.lineTo(bx + 510, by + 60); ctx.moveTo(bx, by + 105); ctx.lineTo(bx + 510, by + 105); ctx.moveTo(bx + 255, by + 60); ctx.lineTo(bx + 255, by + 150); ctx.stroke();
  ctx.fillStyle = WH; ctx.font = mono(26); ctx.fillText('08 · ЧЕРТЁЖ / БУМ. САМОЛЁТ', bx + 16, by + 40);
  ctx.font = mono(18); ctx.fillText('ЛИСТ 08 / 10', bx + 16, by + 90); ctx.fillText('МАСШТАБ 1:1', bx + 271, by + 90); ctx.fillText(`t = ${t.toFixed(2).padStart(5, '0')} s`, bx + 16, by + 134); ctx.fillText(`КАДР ${String(Math.round(t * FPS)).padStart(3, '0')}/300`, bx + 271, by + 134);
}

// =====================================================================
// 09 ASCII TERMINAL — scene sampled into a character grid
// =====================================================================
const AC = 128, AR = 45, CW = W / AC, CH = H / AR, RAMP = ' .,:;-=+*cox%#&@';
let asC, asX, asOut;
function drawAscii(ctx, t) {
  if (!asC) { asC = makeCanvas(AC, AR); asX = asC.getContext('2d', { willReadFrequently: true }); asOut = makeCanvas(W, H); }
  asX.setTransform(AC / W, 0, 0, AR / H, 0, 0); drawFlat(asX, t, { lw: 5, noLabel: true, starScale: 4, textFont: '900 210px Rubik' }); asX.setTransform(1, 0, 0, 1, 0, 0);
  const D = asX.getImageData(0, 0, AC, AR).data, o = asOut.getContext('2d');
  o.fillStyle = '#05070a'; o.fillRect(0, 0, W, H); o.font = `700 ${Math.round(CH * .95)}px "JetBrains Mono"`; o.textAlign = 'center'; o.textBaseline = 'middle';
  for (let y = 0; y < AR; y++) for (let x = 0; x < AC; x++) {
    const i = (y * AC + x) * 4, r = D[i], g = D[i + 1], b = D[i + 2], lum = (r * .3 + g * .59 + b * .11) / 255;
    const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(Math.pow(lum, 1.2) * RAMP.length))]; if (ch === ' ') continue;
    const m = (r + g + b) / 3, sr = m + (r - m) * 2.4, sg = m + (g - m) * 2.4, sb = m + (b - m) * 2.4, k = 1.15 / Math.max(.4, Math.max(sr, sg, sb, 1) / 255); o.fillStyle = `rgb(${clamp(sr * k, 0, 255) | 0},${clamp(sg * k, 0, 255) | 0},${clamp(sb * k, 0, 255) | 0})`; o.fillText(ch, x * CW + CW / 2, y * CH + CH / 2);
  }
  ctx.drawImage(asOut, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .4; ctx.filter = 'blur(6px)'; ctx.drawImage(asOut, 0, 0); ctx.restore();
  // terminal chrome
  ctx.fillStyle = 'rgba(5,7,10,.88)'; ctx.fillRect(0, 0, W, 54); ctx.fillRect(0, H - 54, W, 54);
  for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) { ctx.fillStyle = c; circ(ctx, 34 + i * 30, 27, 9); ctx.fill(); }
  ctx.font = '500 22px "JetBrains Mono"'; ctx.fillStyle = '#7d8a99'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('09 · ASCII-ТЕРМИНАЛ — 128×45 символов', W / 2, 27);
  ctx.textAlign = 'left'; ctx.fillStyle = '#39ff88'; const cmd = '$ render paper_plane --style ascii --fps 30';
  ctx.fillText(cmd.slice(0, Math.floor(clamp(t / 1.2) * cmd.length)) + (Math.floor(t * 2) % 2 ? '█' : ' '), 30, H - 27);
  ctx.fillStyle = '#7d8a99'; ctx.textAlign = 'right'; ctx.fillText(`frame ${String(Math.round(t * FPS)).padStart(3, '0')}/300`, W - 30, H - 27);
  ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  vignette(ctx, .55, .5);
}

// =====================================================================
// 10 COMIC POP-ART — ink outlines, Ben-Day halftone, burst bubble
// =====================================================================
let cmF, cmS;
function drawComic(ctx, t0) {
  const f = Math.floor(t0 * 15), t = f / 15;
  if (!cmF) { cmF = makeCanvas(W, H); cmS = makeCanvas(160, 90); }
  const fx = cmF.getContext('2d');
  drawFlat(fx, t, { ink: 7, noLabel: true, textFont: '400 170px "Rubik Mono One"', textFill: '#ffe14d', textShadow: '#e8343c' });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.filter = 'saturate(1.7) brightness(1.12) contrast(1.1)'; ctx.drawImage(cmF, 0, 0); ctx.filter = 'none';
  const sx = cmS.getContext('2d', { willReadFrequently: true }); sx.drawImage(cmF, 0, 0, 160, 90); const D = sx.getImageData(0, 0, 160, 90).data;
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (let y = 0; y < 90; y++) for (let x = 0; x < 160; x++) {
    const i = (y * 160 + x) * 4, r = D[i], g = D[i + 1], b = D[i + 2], lum = (r * .3 + g * .59 + b * .11) / 255;
    const rad = 5.8 * Math.pow(1 - lum, .6) + 1.2; ctx.fillStyle = `rgb(${r * .55 | 0},${g * .55 | 0},${b * .6 | 0})`;
    ctx.beginPath(); ctx.arc(x * 12 + 6 + (y % 2) * 6, y * 12 + 6, rad, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // speed lines
  const pl = planeState(t);
  if (pl.vis) { ctx.strokeStyle = '#111'; ctx.lineCap = 'round'; const r = mulberry(f); for (let k = 0; k < 6; k++) { const off = (k - 2.5) * 18, l = 80 + r() * 160, st = 90 + r() * 40; ctx.lineWidth = 3 + r() * 3; poly(ctx, xform([[-st, off], [-st - l, off]], pl.x, pl.y, pl.a, 1.3), false); ctx.stroke(); } }
  // burst bubble during the loop
  const bk = clamp((t - 3.9) / .35), out = clamp((t - 6.2) / .3);
  if (bk > 0 && out < 1) {
    const s = eob(bk) * (1 - out), cx = W * .5 + 330, cy = 230;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.1 + Math.sin(t * 20) * .01); ctx.scale(s, s);
    ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#111'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; star(ctx, 0, 0, 190, 14, .2); ctx.fill(); ctx.stroke();
    ctx.font = '400 80px "Rubik Mono One"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 12; ctx.strokeText('ВЖУХ!', 0, 6); ctx.fillStyle = '#e8343c'; ctx.fillText('ВЖУХ!', 0, 6); ctx.restore();
  }
  // caption box label
  ctx.save(); ctx.globalAlpha = labelIn(t0); ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.fillRect(58, 52, 470, 70); ctx.strokeRect(58, 52, 470, 70);
  ctx.font = '400 30px "Rubik Mono One"'; ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('10 · КОМИКС', 82, 88); ctx.restore();
  // panel gutter + border
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(26, 22, W - 52, H - 44); ctx.fill('evenodd');
  ctx.strokeStyle = '#111'; ctx.lineWidth = 9; ctx.strokeRect(26, 22, W - 52, H - 44);
}

const STYLES = [
  ['01_flat_vector', (c, t) => drawFlat(c, t)],
  ['02_pixel_art', drawPixel],
  ['03_synthwave_neon', drawNeon],
  ['04_paper_cutout', drawPaper],
  ['05_pencil_sketch', drawSketch],
  ['06_watercolor', drawWatercolor],
  ['07_silent_film', drawFilm],
  ['08_blueprint', drawBlueprint],
  ['09_ascii_terminal', drawAscii],
  ['10_comic_popart', drawComic],
];

let mainC, mainX;
function renderFrame(styleIdx, frame) {
  if (!mainC) { mainC = document.getElementById('c'); mainX = mainC.getContext('2d'); }
  const t = frame / FPS; mainX.save(); mainX.setTransform(1, 0, 0, 1, 0, 0); mainX.globalAlpha = 1; mainX.globalCompositeOperation = 'source-over'; mainX.filter = 'none'; mainX.clearRect(0, 0, W, H);
  STYLES[styleIdx][1](mainX, t); mainX.restore();
  return mainC.toDataURL('image/jpeg', .94);
}
window.renderFrame = renderFrame; window.STYLE_NAMES = STYLES.map(s => s[0]);
