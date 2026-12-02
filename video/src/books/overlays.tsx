import React from "react";
import { spring } from "remotion";
import { key, rng } from "../lib/util";

/* Палитра ролика */
export const C = {
  cream: "#f5ecdc", creamExt: "#a8987c", beige: "#ecd1aa", beigeExt: "#94764f",
  mint: "#c2f4de", mintExt: "#63a58b", gold: "#f6c453", goldExt: "#9a6a10",
  red: "#ff4d4d", redExt: "#8a1f1f", green: "#5be38a", greenExt: "#1f7a45", yellow: "#ffd54a", panel: "rgba(14,22,19,0.82)",
};
const sp = (t: number, at: number, cfg = { damping: 11, stiffness: 180, mass: 0.8 }) => {
  const fr = Math.round((t - at) * 60);
  return fr < 0 ? 0 : spring({ frame: fr, fps: 60, config: cfg });
};

/* ---------- Кинетический 3D-текст: буквы выпрыгивают ---------- */
export type W = { text: string; at: number; size: number; color: string; ext: string; weight?: number; tilt?: boolean };
export const Letters: React.FC<{ w: W; t: number; outAt?: number; seed: number }> = ({ w, t, outAt, seed }) => {
  const r = rng(seed);
  const n = w.size > 60 ? 6 : 3;
  const sh = Array.from({ length: n }, (_, i) => `0 ${(i + 1) * (w.size / 60)}px 0 ${w.ext}`).join(",") + `,0 ${w.size / 5}px ${w.size / 4}px rgba(0,0,0,0.45)`;
  return (
    <span style={{ display: "inline-block", whiteSpace: "pre" }}>
      {w.text.split("").map((ch, i) => {
        const fr = Math.round((t - w.at) * 60 - i * 1.4);
        const p = fr < 0 ? 0 : spring({ frame: fr, fps: 60, config: { damping: 10, stiffness: 190, mass: 0.8 } });
        const rx = r() - 0.5, ry = r(), rz = r() - 0.5;
        const q = outAt !== undefined ? key(t, [outAt + i * 0.006, outAt + 0.3 + i * 0.006], [0, 1], (x) => x * x) : 0;
        const tilt = w.tilt ? [-4, 5, -3, 6, -4, 3][i % 6] : 0;
        return (
          <span key={i} style={{
            display: "inline-block",
            transform: `translate(${rx * 240 * q}px, ${(1 - p) * 0.55 * w.size - ry * 140 * q}px) rotateX(${(1 - p) * -85}deg) rotate(${tilt * p + rz * 140 * q}deg) scale(${0.5 + 0.5 * p})`,
            opacity: Math.min(1, p * 2) * (1 - q), filter: q > 0 ? `blur(${q * 6}px)` : undefined, textShadow: sh, transformOrigin: "50% 100%",
          }}>{ch}</span>
        );
      })}
    </span>
  );
};
export const TextLine: React.FC<{ words: W[]; t: number; x?: number; y: number; outAt?: number; seed: number; align?: "center" | "left" }> = ({ words, t, x = 960, y, outAt, seed, align = "center" }) => (
  <div style={{ position: "absolute", left: align === "center" ? x - 960 : x, width: align === "center" ? 1920 : 1600, top: y, display: "flex", justifyContent: align === "center" ? "center" : "flex-start", perspective: 700, lineHeight: 1 }}>
    {words.map((w, i) => (
      <div key={i} style={{ fontFamily: "Brico", fontWeight: w.weight ?? 800, fontSize: w.size, color: w.color, transform: "translateY(-50%)", margin: "0 0.14em" }}>
        <Letters w={w} t={t} outAt={outAt} seed={seed + i * 17} />
      </div>
    ))}
  </div>
);
export const small = (text: string, at: number, size = 40): W => ({ text, at, size, color: C.cream, ext: C.creamExt, weight: 600 });
export const big = (text: string, at: number, size: number, color = C.beige, ext = C.beigeExt, tilt = false): W => ({ text, at, size, color, ext, tilt });

/* ---------- Выноска-чертёж (жёлтая) ---------- */
export const Callout: React.FC<{ t: number; at: number; x: number; y: number; dx: number; dy: number; label: string; sub?: string; out?: number }> = ({ t, at, x, y, dx, dy, label, sub, out }) => {
  if (t < at) return null;
  const k = key(t, [at, at + 0.35], [0, 1]);
  const k2 = sp(t, at + 0.25);
  const o = out !== undefined ? 1 - key(t, [out, out + 0.25], [0, 1]) : 1;
  const ex = x + dx * k, ey = y + dy * k;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <circle cx={x} cy={y} r={9 * Math.min(1, k * 3)} fill="none" stroke={C.yellow} strokeWidth={3} />
        <circle cx={x} cy={y} r={3} fill={C.yellow} />
        <polyline points={`${x},${y} ${ex},${ey} ${ex + (dx > 0 ? 40 : -40) * k},${ey}`} fill="none" stroke={C.yellow} strokeWidth={3} />
      </svg>
      <div style={{
        position: "absolute", top: ey - 30, left: dx > 0 ? ex + 48 : undefined, right: dx > 0 ? undefined : 1920 - ex + 48,
        transform: `scale(${k2})`, transformOrigin: dx > 0 ? "0% 50%" : "100% 50%",
        background: C.panel, border: `2px solid ${C.yellow}`, padding: "8px 16px", fontFamily: "SpaceMono", fontWeight: 700, color: C.yellow,
      }}>
        <div style={{ fontSize: 28, letterSpacing: "0.08em" }}>{label}</div>
        {sub && <div style={{ fontSize: 17, color: "#e8e0c8", letterSpacing: "0.12em", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
};

/* ---------- Плашка-чип ---------- */
export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; bg?: string; size?: number; out?: number; icon?: string }> = ({ t, at, x, y, text, color = C.cream, bg = C.panel, size = 30, out, icon }) => {
  if (t < at) return null;
  const k = sp(t, at);
  const o = out !== undefined ? 1 - key(t, [out, out + 0.2], [0, 1]) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${k})`, opacity: o, background: bg, border: `2px solid ${color}`, borderRadius: 14, padding: "10px 22px", fontFamily: "Brico", fontWeight: 800, fontSize: size, color, whiteSpace: "nowrap", boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
      {icon && <span style={{ marginRight: 12 }}>{icon}</span>}{text}
    </div>
  );
};

/* ---------- Штамп ---------- */
export const Stamp: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; size?: number; rot?: number }> = ({ t, at, x, y, text, color = C.red, size = 120, rot = -8 }) => {
  if (t < at) return null;
  const k = sp(t, at, { damping: 14, stiffness: 320, mass: 0.7 });
  const s = 2.4 - 1.4 * k;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: Math.min(1, k * 3),
      border: `${size / 14}px solid ${color}`, borderRadius: size / 8, padding: `${size / 10}px ${size / 4}px`, fontFamily: "Brico", fontWeight: 800, fontSize: size,
      color, letterSpacing: "0.06em", lineHeight: 1, background: "rgba(20,0,0,0.25)", textShadow: "0 6px 20px rgba(0,0,0,0.5)", whiteSpace: "nowrap",
      maskImage: "repeating-linear-gradient(115deg, #000 0 9px, rgba(0,0,0,0.78) 9px 12px)", WebkitMaskImage: "repeating-linear-gradient(115deg, #000 0 9px, rgba(0,0,0,0.78) 9px 12px)" }}>
      {text}
    </div>
  );
};
export const stampShake = (t: number, ats: number[]) => {
  let a = 0;
  for (const at of ats) if (t >= at && t < at + 0.35) a = Math.max(a, (1 - (t - at) / 0.35) * 18);
  return { x: Math.sin(t * 90) * a, y: Math.cos(t * 77) * a };
};

/* ---------- Пузырь речи ---------- */
export const Bubble: React.FC<{ t: number; at: number; x: number; y: number; text: string; tone?: "cold" | "gold"; banned?: number; out?: number; tail?: "left" | "right" }> = ({ t, at, x, y, text, tone = "cold", banned, out, tail = "left" }) => {
  if (t < at) return null;
  const k = sp(t, at);
  const b = banned !== undefined ? key(t, [banned, banned + 0.3], [0, 1]) : 0;
  const o = out !== undefined ? 1 - key(t, [out, out + 0.25], [0, 1]) : 1;
  const bg = tone === "gold" ? "#fff3cf" : "#eef3f8", fg = tone === "gold" ? "#3a2608" : "#1d2733", br = tone === "gold" ? C.gold : "#9fb6cf";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${k})`, transformOrigin: tail === "left" ? "20% 100%" : "80% 100%", opacity: o }}>
      <div style={{ position: "relative", background: bg, border: `4px solid ${br}`, borderRadius: 28, padding: "20px 34px", fontFamily: "Brico", fontWeight: 800, fontSize: 52, color: fg, whiteSpace: "nowrap", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
        “{text}”
        <div style={{ position: "absolute", bottom: -26, [tail === "left" ? "left" : "right"]: 50, width: 0, height: 0, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `28px solid ${br}` }} />
        {b > 0 && (
          <svg width="100%" height="100%" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="-3" y1="50" x2={-3 + 106 * b} y2="50" stroke={C.red} strokeWidth="9" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </svg>
        )}
      </div>
    </div>
  );
};

/* ---------- Значок «запрещено» ---------- */
export const Banned: React.FC<{ t: number; at: number; x: number; y: number; r?: number }> = ({ t, at, x, y, r = 90 }) => {
  if (t < at) return null;
  const k = sp(t, at, { damping: 12, stiffness: 260, mass: 0.7 });
  return (
    <svg width={r * 2 + 20} height={r * 2 + 20} style={{ position: "absolute", left: x - r - 10, top: y - r - 10, transform: `scale(${2 - k}) rotate(${(1 - k) * 90}deg)`, opacity: Math.min(1, k * 2) }}>
      <circle cx={r + 10} cy={r + 10} r={r} fill="none" stroke={C.red} strokeWidth={18} />
      <line x1={r + 10 - r * 0.7} y1={r + 10 - r * 0.7} x2={r + 10 + r * 0.7} y2={r + 10 + r * 0.7} stroke={C.red} strokeWidth={18} />
    </svg>
  );
};

/* ---------- Мозг: OFF / ON ---------- */
export const Brain: React.FC<{ t: number; at: number; x: number; y: number; on: boolean }> = ({ t, at, x, y, on }) => {
  if (t < at) return null;
  const k = sp(t, at);
  const glow = on ? 0.6 + 0.4 * Math.sin(t * 8) : 0;
  const col = on ? "#ffd36a" : "#6c7480";
  const gear = (cx: number, cy: number, r: number, dir: number) => (
    <g transform={`translate(${cx},${cy}) rotate(${t * 140 * dir})`}>
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-5} y={-r - 8} width={10} height={14} fill="#3a2608" transform={`rotate(${i * 45})`} />)}
      <circle r={r} fill="#3a2608" /><circle r={r * 0.4} fill={col} />
    </g>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${k})` }}>
      <svg width={280} height={250} viewBox="0 0 280 250" style={{ overflow: "visible", filter: on ? `drop-shadow(0 0 ${20 + glow * 30}px rgba(255,200,80,${0.5 + glow * 0.4}))` : "grayscale(1)" }}>
        <path d="M140 30 C 95 0 40 20 42 70 C 5 85 10 150 50 160 C 50 205 110 215 140 190 C 170 215 230 205 230 160 C 270 150 275 85 238 70 C 240 20 185 0 140 30 Z" fill={col} stroke={on ? "#9a6a10" : "#3c424a"} strokeWidth={8} />
        <path d="M140 35 L140 185 M95 60 C 110 80 100 100 80 110 M185 60 C 170 80 180 100 200 110 M80 140 C 100 130 115 145 110 165 M200 140 C 180 130 165 145 170 165" fill="none" stroke={on ? "#b07a14" : "#4a525c"} strokeWidth={7} strokeLinecap="round" />
        {on && gear(100, 105, 24, 1)}{on && gear(175, 120, 18, -1)}
        {!on && <text x={140} y={125} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={34} fill="#20252b">zzz</text>}
      </svg>
      <div style={{ textAlign: "center", marginTop: 8, fontFamily: "Brico", fontWeight: 800, fontSize: 46, color: on ? C.gold : "#8a939e", letterSpacing: "0.1em" }}>{on ? "ON" : "OFF"}</div>
    </div>
  );
};

/* ---------- Счётчик зарплаты ---------- */
export const Wage: React.FC<{ t: number; at: number; zeroAt: number; x: number; y: number }> = ({ t, at, zeroAt, x, y }) => {
  if (t < at) return null;
  const k = sp(t, at);
  const z = key(t, [zeroAt, zeroAt + 0.4], [0, 1]);
  const val = (0.1 * (1 - z)).toFixed(2);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${k}) rotate(${z * -4}deg)`, background: C.panel, border: `3px solid ${z > 0.5 ? C.red : C.yellow}`, borderRadius: 18, padding: "16px 34px", textAlign: "center" }}>
      <div style={{ fontFamily: "SpaceMono", fontWeight: 700, fontSize: 20, color: "#d8d0b8", letterSpacing: "0.2em" }}>WAGE</div>
      <div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 96, lineHeight: 1, color: z > 0.5 ? C.red : C.yellow }}>${val}<span style={{ fontSize: 40 }}>/hr</span></div>
      <div style={{ fontFamily: "SpaceMono", fontWeight: 700, fontSize: 18, color: "#d8d0b8", letterSpacing: "0.12em", marginTop: 6 }}>3 HRS · EVERY SATURDAY</div>
    </div>
  );
};

/* ---------- Инфографика: работать на деньги / деньги работают ---------- */
const Gold: React.FC<{ x: number; y: number; r?: number; o?: number }> = ({ x, y, r = 26, o = 1 }) => (
  <g opacity={o}><circle cx={x} cy={y} r={r} fill="#f6c453" stroke="#9a6a10" strokeWidth={4} /><text x={x} y={y + r * 0.38} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={r * 1.1} fill="#7a4e08">$</text></g>
);
const Stick: React.FC<{ x: number; y: number; s?: number; c?: string; pose?: "push" | "relax"; t: number }> = ({ x, y, s = 1, c = C.cream, pose = "push", t }) => {
  const sw = Math.sin(t * 10) * 10;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={c} strokeWidth={10} strokeLinecap="round" fill="none">
      <circle cx={0} cy={-120} r={22} fill={c} stroke="none" />
      {pose === "push" ? (<>
        <line x1={0} y1={-95} x2={18} y2={-40} /><line x1={18} y1={-40} x2={0 + sw} y2={0} /><line x1={18} y1={-40} x2={36 - sw} y2={0} />
        <line x1={6} y1={-80} x2={56} y2={-70} /></>) : (<>
        <line x1={0} y1={-95} x2={-10} y2={-40} /><line x1={-10} y1={-40} x2={40} y2={-30} /><line x1={40} y1={-30} x2={44} y2={0} />
        <line x1={-4} y1={-80} x2={-30} y2={-110} /><line x1={-30} y1={-110} x2={-8} y2={-126} /></>)}
    </g>
  );
};
export const WorkInfo: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const a = key(t, [t0, t0 + 0.4], [0, 1]), b = key(t, [t1, t1 + 0.4], [0, 1]);
  const n = Math.min(16, Math.floor(Math.pow(2, key(t, [t1 + 0.4, t1 + 1.6], [0, 4], (x) => x))));
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g opacity={a} transform={`translate(0,${(1 - a) * 40})`}>
        <rect x={150} y={360} width={760} height={520} rx={30} fill="rgba(255,255,255,0.04)" stroke="#6c7480" strokeWidth={3} />
        <text x={530} y={430} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={30} fill="#9aa4ae" letterSpacing="6">THE POOR</text>
        <Stick x={330} y={740} t={t} pose="push" s={1.3} />
        {[0, 1, 2].map((i) => { const ph = ((t * 0.9 + i / 3) % 1); return <Gold key={i} x={430 + ph * 300} y={640} o={Math.sin(ph * Math.PI)} />; })}
        <path d="M420 640 L740 640" stroke="#6c7480" strokeWidth={6} strokeDasharray="14 12" />
        <polygon points="740,622 774,640 740,658" fill="#6c7480" />
        <text x={530} y={830} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={44} fill={C.cream}>work → money</text>
      </g>
      <g opacity={b} transform={`translate(0,${(1 - b) * 40})`}>
        <rect x={1010} y={360} width={760} height={520} rx={30} fill="rgba(246,196,83,0.07)" stroke={C.gold} strokeWidth={3} />
        <text x={1390} y={430} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={30} fill={C.gold} letterSpacing="6">THE RICH</text>
        <Stick x={1120} y={740} t={t} pose="relax" s={1.1} c={C.gold} />
        {Array.from({ length: n }, (_, i) => <Gold key={i} x={1300 + (i % 4) * 80} y={700 - Math.floor(i / 4) * 70} r={28} />)}
        <text x={1390} y={830} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={44} fill={C.gold}>money → more money</text>
      </g>
    </svg>
  );
};

/* ---------- Инфографика: актив / пассив и карман ---------- */
export const PocketInfo: React.FC<{ t: number; tIn: number; tOut: number }> = ({ t, tIn, tOut }) => {
  const a = key(t, [tIn - 0.4, tIn], [0, 1]);
  const flowIn = (i: number) => ((t - tIn) * 0.8 + i / 6) % 1;
  const flowOut = (i: number) => ((t - tOut) * 0.8 + i / 6) % 1;
  const inK = sp(t, tIn), outK = sp(t, tOut);
  const cx = 960, cy = 600;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g opacity={a} transform={`translate(${cx},${cy}) scale(${0.8 + 0.2 * a})`}>
        <path d="M-150 -110 L150 -110 L130 120 Q0 190 -130 120 Z" fill="#3b4a5e" stroke={C.cream} strokeWidth={8} />
        <path d="M-150 -110 Q0 -20 150 -110" fill="none" stroke={C.cream} strokeWidth={8} />
        <text x={0} y={70} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={30} fill={C.cream} letterSpacing="6">YOUR POCKET</text>
      </g>
      {t > tIn && (
        <g>
          <g transform={`translate(380,${cy - 40}) scale(${inK})`}>
            <rect x={-200} y={-70} width={400} height={140} rx={22} fill="rgba(20,60,35,0.85)" stroke={C.green} strokeWidth={4} />
            <text x={0} y={18} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={64} fill={C.green}>ASSET</text>
            <text x={0} y={110} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={20} fill="#bfe8cc" letterSpacing="3">RENT · STOCKS · BUSINESS</text>
          </g>
          <path d={`M590 ${cy - 40} Q 700 ${cy - 160} 820 ${cy - 60}`} fill="none" stroke={C.green} strokeWidth={8} strokeDasharray="18 12" strokeDashoffset={-t * 80} opacity={inK} />
          {Array.from({ length: 6 }, (_, i) => { const p = flowIn(i); const x = 590 + p * 230, y = cy - 40 - Math.sin(p * Math.PI) * 120 + p * -20; return <Gold key={i} x={x} y={y} o={inK * Math.sin(p * Math.PI)} />; })}
          <text x={705} y={cy - 190} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={54} fill={C.green} opacity={inK}>+$</text>
        </g>
      )}
      {t > tOut && (
        <g>
          <g transform={`translate(1540,${cy - 40}) scale(${outK})`}>
            <rect x={-220} y={-70} width={440} height={140} rx={22} fill="rgba(70,15,15,0.85)" stroke={C.red} strokeWidth={4} />
            <text x={0} y={18} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={64} fill={C.red}>LIABILITY</text>
            <text x={0} y={110} textAnchor="middle" fontFamily="SpaceMono" fontWeight={700} fontSize={20} fill="#f2c0c0" letterSpacing="3">CAR LOAN · CREDIT CARDS</text>
          </g>
          <path d={`M1100 ${cy - 60} Q 1220 ${cy - 160} 1320 ${cy - 40}`} fill="none" stroke={C.red} strokeWidth={8} strokeDasharray="18 12" strokeDashoffset={-t * 80} opacity={outK} />
          {Array.from({ length: 6 }, (_, i) => { const p = flowOut(i); const x = 1100 + p * 220, y = cy - 60 - Math.sin(p * Math.PI) * 120 + p * 20; return <Gold key={i} x={x} y={y} o={outK * Math.sin(p * Math.PI)} />; })}
          <text x={1215} y={cy - 190} textAnchor="middle" fontFamily="Brico" fontWeight={800} fontSize={54} fill={C.red} opacity={outK}>−$</text>
        </g>
      )}
    </svg>
  );
};

/* ---------- График крысиных бегов ---------- */
export const RatGraph: React.FC<{ t: number; t0: number; x: number; y: number }> = ({ t, t0, x, y }) => {
  const p = key(t, [t0, t0 + 2.6], [0, 1], (v) => v);
  const W = 560, H = 380;
  const pts = (off: number) => Array.from({ length: 41 }, (_, i) => {
    const u = i / 40; if (u > p) return null;
    const step = Math.floor(u * 4) / 4 + Math.min(1, (u * 4 % 1) * 4) / 4;
    return `${u * W},${H - 40 - step * (H - 110) - off}`;
  }).filter(Boolean).join(" ");
  const k = key(t, [t0 - 0.3, t0], [0, 1]);
  return (
    <svg width={W + 60} height={H + 80} style={{ position: "absolute", left: x, top: y, opacity: k }}>
      <g transform="translate(40,20)">
        <rect x={-30} y={-10} width={W + 50} height={H + 50} rx={20} fill={C.panel} stroke="#4a5a52" strokeWidth={2} />
        <line x1={0} y1={H - 20} x2={W} y2={H - 20} stroke="#7a857f" strokeWidth={3} />
        <line x1={0} y1={0} x2={0} y2={H - 20} stroke="#7a857f" strokeWidth={3} />
        <polyline points={pts(0)} fill="none" stroke={C.green} strokeWidth={8} strokeLinejoin="round" />
        <polyline points={pts(-10)} fill="none" stroke={C.red} strokeWidth={8} strokeLinejoin="round" strokeDasharray="1 0" />
        <text x={14} y={30} fontFamily="SpaceMono" fontWeight={700} fontSize={22} fill={C.green}>INCOME</text>
        <text x={14} y={58} fontFamily="SpaceMono" fontWeight={700} fontSize={22} fill={C.red}>EXPENSES</text>
        <text x={W - 10} y={H + 14} textAnchor="end" fontFamily="SpaceMono" fontWeight={700} fontSize={20} fill="#9aa4ae">YEARS →</text>
      </g>
    </svg>
  );
};
