import { rng } from "../lib/util";

type C2 = CanvasRenderingContext2D;
const B = "Brico", M = "SpaceMono";
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

/* ---------- Левый экран: «AI SLOP» — хаос, наклейки, глитч ---------- */
export const drawSlop = (ctx: C2, W: number, H: number, lt: number) => {
  ctx.save();
  ctx.fillStyle = "#13070f"; ctx.fillRect(0, 0, W, H);
  const step = Math.floor(lt * 9);
  const r = rng(step * 31 + 7);
  const junk = ["I TESTED 50 AI TOOLS", "GAME CHANGER", "BEST AI 2026", "YOU WON'T BELIEVE", "10X FASTER", "NEW MODEL!!", "SECRET PROMPT", "BREAKING", "ULTIMATE GUIDE", "STOP DOING THIS"];
  ctx.font = `700 18px ${M}`;
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = pick(r, ["#5c3552", "#3c4a5c", "#6e2a3c", "#2f5c4c", "#7a6a2a"]);
    ctx.fillText(pick(r, junk), r() * W - 80, r() * H);
  }
  // наклейки
  const stick = ["#ffd23f", "#ff2e88", "#ff3b30", "#29e0ff", "#9cff57", "#ffffff"];
  for (let i = 0; i < 9; i++) {
    ctx.save();
    ctx.translate(r() * W, r() * H); ctx.rotate((r() - 0.5) * 0.7);
    const w = 120 + r() * 220, h = 34 + r() * 50;
    ctx.fillStyle = pick(r, stick); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = "#111"; ctx.font = `800 ${Math.round(h * 0.55)}px ${B}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(pick(r, ["WOW", "AI!!", "NEW", "🔥 HOT", "FREE", "99%", "VIRAL"]), 0, 2);
    ctx.restore();
  }
  // главная надпись
  const heads = [["TOO", "MUCH", "AI."], ["TOO", "MANY", "TOOLS."], ["TOO MUCH TO", "KEEP UP", "WITH?"]];
  const h = heads[Math.floor(lt / 0.8) % 3];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  h.forEach((w, i) => {
    const size = i === 1 ? 118 : 96;
    ctx.font = `800 ${size}px ${B}`;
    const tw = ctx.measureText(w).width;
    const x = W / 2 + (r() - 0.5) * 30 + (i - 1) * 40, y = H / 2 + (i - 1) * 118 + (r() - 0.5) * 10;
    ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.12);
    if (i === 1) { ctx.fillStyle = pick(r, ["#ffd23f", "#ff2e88", "#29e0ff"]); ctx.fillRect(-tw / 2 - 18, -size / 2, tw + 36, size); ctx.fillStyle = "#111"; }
    else { ctx.lineWidth = 12; ctx.strokeStyle = "#000"; ctx.strokeText(w, 0, 0); ctx.fillStyle = "#fff"; }
    ctx.fillText(w, 0, 0);
    ctx.restore();
  });
  // глитч-срезы
  for (let i = 0; i < 7; i++) {
    const y = r() * H, hh = 8 + r() * 46, dx = (r() - 0.5) * 90;
    ctx.drawImage(ctx.canvas, 0, y, W, hh, dx, y, W, hh);
  }
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = "rgba(255,0,90,0.10)"; ctx.fillRect(0, r() * H, W, 30);
  ctx.globalCompositeOperation = "source-over";
  for (let y = 0; y < H; y += 4) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, y, W, 1.5); }
  if (lt < 0.14) { ctx.fillStyle = `rgba(255,255,255,${1 - lt / 0.14})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
};

/* ---------- Левый экран, финал: дешёвый «лого-ревил» ---------- */
export const drawLogo = (ctx: C2, W: number, H: number, lt: number) => {
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.7);
  g.addColorStop(0, "#2a0f10"); g.addColorStop(1, "#060304");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const p = Math.min(1, lt / 0.35);
  ctx.strokeStyle = "rgba(255,60,80,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); const a = lt * (0.8 + i * 0.4) + i;
    ctx.arc(W / 2 - 60, H / 2, 150 + i * 60, a, a + 1.6 + i * 0.5); ctx.stroke();
  }
  ctx.translate(W / 2 - 150, H / 2); ctx.scale(p, p);
  const fg = ctx.createLinearGradient(0, -80, 0, 80); fg.addColorStop(0, "#ffb347"); fg.addColorStop(1, "#ff3d6e");
  ctx.fillStyle = fg; ctx.beginPath();
  ctx.moveTo(0, -85); ctx.bezierCurveTo(60, -20, 55, 70, 0, 75); ctx.bezierCurveTo(-55, 70, -60, 0, -15, -35);
  ctx.bezierCurveTo(-10, 0, 10, 10, 0, -85); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = `800 92px ${B}`; ctx.textBaseline = "middle"; ctx.fillText("SLOPGEN", 80, 6);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = `700 20px ${M}`; ctx.fillText("*made with one prompt", 40, H - 40);
  ctx.restore();
};

/* ---------- Правый экран: кинематографичный кадр канала (кракен в глубине) ---------- */
export const drawQuality = (ctx: C2, W: number, H: number, lt: number, reveal: number) => {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2a86b8"); g.addColorStop(0.35, "#0d4168"); g.addColorStop(1, "#020a14");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // лучи света
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 7; i++) {
    const x = W * (0.1 + i * 0.14) + Math.sin(lt * 0.6 + i) * 20;
    const a = 0.05 + 0.035 * Math.sin(lt * 1.3 + i * 2);
    const rg = ctx.createLinearGradient(0, 0, 0, H * 0.9); rg.addColorStop(0, `rgba(190,235,255,${a})`); rg.addColorStop(1, "rgba(190,235,255,0)");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(x - 18, 0); ctx.lineTo(x + 22, 0); ctx.lineTo(x + 140 + i * 10, H); ctx.lineTo(x + 40, H); ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  // кракен-силуэт
  const cx = W * 0.6 - lt * 16, cy = H * 0.58 + Math.sin(lt * 0.9) * 10;
  ctx.fillStyle = "rgba(3,14,24,0.93)"; ctx.strokeStyle = "rgba(3,14,24,0.93)"; ctx.lineCap = "round";
  for (let k = 0; k < 9; k++) {
    const base = -0.5 + k * 0.14;
    ctx.beginPath(); let px = cx - 40, py = cy + 10;
    ctx.moveTo(px, py);
    for (let s = 1; s <= 16; s++) {
      const u = s / 16;
      px = cx - 40 - u * (230 + k * 18) ; py = cy + 10 + Math.sin(base * 3 + u * 5 + lt * 1.6 + k) * 40 * u + (k - 4) * 22 * u;
      ctx.lineWidth = 16 * (1 - u) + 2; ctx.lineTo(px, py); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px, py);
    }
  }
  ctx.beginPath(); ctx.ellipse(cx + 70, cy - 20, 130, 52, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 170, cy - 60); ctx.lineTo(cx + 250, cy - 110); ctx.lineTo(cx + 210, cy - 20); ctx.fill();
  const eg = ctx.createRadialGradient(cx - 10, cy - 5, 1, cx - 10, cy - 5, 26); eg.addColorStop(0, "rgba(255,214,120,0.95)"); eg.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx - 10, cy - 5, 26, 0, Math.PI * 2); ctx.fill();
  // морской снег
  const r = rng(99);
  for (let i = 0; i < 90; i++) {
    const x = (r() * W + Math.sin(lt + i) * 6) % W, y = (r() * H + lt * (8 + r() * 14)) % H, s = 1 + r() * 2.2;
    ctx.fillStyle = `rgba(220,240,255,${0.25 + r() * 0.5})`; ctx.fillRect(x, y, s, s);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H * 0.08); ctx.fillRect(0, H * 0.92, W, H * 0.08);
  ctx.textAlign = "center"; ctx.fillStyle = "#f2f6f8";
  ctx.font = `800 54px ${B}`; (ctx as any).letterSpacing = "14px"; ctx.fillText("THE KRAKEN", W / 2, H * 0.24);
  ctx.font = `700 16px ${M}`; (ctx as any).letterSpacing = "6px"; ctx.fillStyle = "rgba(220,235,245,0.75)"; ctx.fillText("SEA MONSTERS · EP.01", W / 2, H * 0.3);
  (ctx as any).letterSpacing = "0px";
  ctx.font = `700 18px ${M}`; ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText("gave it one prompt + the skill", W / 2, H * 0.875);
  // пиксельное проявление
  if (reveal < 1) {
    const rr = rng(5); const bs = 16;
    for (let by = 0; by < H; by += bs) for (let bx = 0; bx < W; bx += bs) {
      const thr = rr() * 0.5 + (bx / W) * 0.5;
      if (thr > reveal) { ctx.fillStyle = "#020304"; ctx.fillRect(bx, by, bs, bs); }
      else if (thr > reveal - 0.06) { ctx.fillStyle = "rgba(235,250,255,0.9)"; ctx.fillRect(bx, by, bs, bs); }
    }
  }
  ctx.restore();
};

/* ---------- Таблички над мониторами ---------- */
export const drawLabel = (ctx: C2, W: number, H: number, title: string, sub: string, gold: boolean) => {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#1d3427"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = gold ? "#c9a96b" : "#cfe9dc"; ctx.lineWidth = 5; ctx.strokeRect(3, 3, W - 6, H - 6);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = gold ? "#ecc98c" : "#ffffff"; ctx.font = `800 52px ${B}`; ctx.fillText(title, W / 2, H * 0.42);
  ctx.fillStyle = "#c3d4cb"; ctx.font = `700 17px ${M}`; (ctx as any).letterSpacing = "4px"; ctx.fillText(sub, W / 2, H * 0.8);
  (ctx as any).letterSpacing = "0px";
};

/* ---------- Доска-сетка на стене ---------- */
export const drawGrid = (ctx: C2, W: number, H: number) => {
  ctx.fillStyle = "#3a5a46"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#54785f"; ctx.lineWidth = 3;
  for (let x = 0; x <= W; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 52) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 5;
  const c = (x: number, y: number, dx: number, dy: number) => { ctx.beginPath(); ctx.moveTo(x, y + dy * 40); ctx.lineTo(x, y); ctx.lineTo(x + dx * 40, y); ctx.stroke(); };
  c(50, 50, 1, 1); c(W - 50, 50, -1, 1); c(50, H - 50, 1, -1); c(W - 50, H - 50, -1, -1);
};

/* ---------- Пар над кружкой ---------- */
export const drawSteam = (ctx: C2, W: number, H: number, t: number) => {
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    for (let s = 0; s < 28; s++) {
      const u = s / 28, u2 = (s + 1) / 28;
      const x = (u: number) => W / 2 + (k - 1) * 14 + Math.sin(u * 7 - t * 3.2 + k * 2) * 26 * u + Math.sin(t * 1.3 + k) * 8 * u;
      const y = (u: number) => H - u * H * 0.95;
      const a = Math.sin(Math.PI * u) * 0.55 * (0.6 + 0.4 * Math.sin(t * 2 + k * 1.7));
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 10 * (1 - u * 0.6);
      ctx.beginPath(); ctx.moveTo(x(u), y(u)); ctx.lineTo(x(u2), y(u2)); ctx.stroke();
    }
  }
};
