import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { key, shake, smooth, outCubic, rng } from "../lib/util";
import { Bed, FadeBlack, Grade, Sfx, VoiceAndSubs } from "../overlay/overlays";

/* Инфографика-погружение: зоны океана → Эверест падает во впадину. Мир в метрах. */
const S = 0.55; // px на метр при zoom = 1
const TRENCH = 10935, EVEREST = 8849;

const zones = [
  { d: 0, name: "SUNLIGHT ZONE", c: "#ffe08a" },
  { d: 200, name: "TWILIGHT ZONE", c: "#9fe8ff" },
  { d: 1000, name: "MIDNIGHT ZONE", c: "#7fb4ff" },
  { d: 4000, name: "THE ABYSS", c: "#b39dff" },
  { d: 6000, name: "HADAL ZONE", c: "#ff8fa3" },
];
const markers = [
  { d: 150, x: -700, label: "HUMPBACK WHALE · 150 m", kind: "whale" },
  { d: 600, x: 650, label: "MILITARY SUBMARINES · ~600 m", kind: "sub" },
  { d: 1500, x: -500, label: "ANGLERFISH · 1,500 m", kind: "angler" },
  { d: 2250, x: 700, label: "SPERM WHALE · 2,250 m", kind: "whale" },
  { d: 3688, x: 500, label: "AVERAGE OCEAN DEPTH · 3,688 m", kind: "line" },
  { d: 3800, x: -800, label: "TITANIC WRECK · 3,800 m", kind: "ship" },
  { d: 5400, x: 450, label: "SEA PIGS & GIANT ISOPODS · 5,400 m", kind: "angler" },
  { d: 6800, x: -700, label: "NO SUNLIGHT FOR 300+ MILLION YEARS", kind: "line" },
  { d: 8336, x: 400, label: "DEEPEST FISH EVER FILMED · 8,336 m", kind: "angler" },
  { d: 9700, x: -600, label: "PRESSURE: 1,000 × SURFACE", kind: "line" },
];

export const ClipC: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // камера
  const desc = key(t, [0.5, 4.6], [-260, 10300], smooth);
  const out = key(t, [4.6, 5.5], [0, 1], smooth);
  const fin = key(t, [6.0, 10], [0, 1]);
  const Zf = 0.16;
  let zoom = 1 + (Zf - 1) * out;
  let camD = desc + (5800 - desc) * out;
  zoom = zoom + (0.27 - Zf) * fin; camD = camD + (3700 - 5800) * fin;
  const speed = Math.abs(key(t + 1 / 60, [0.5, 4.6], [-260, 10300], smooth) - desc) * 60 * S;
  const blur = Math.min(14, speed / 900) * (1 - out);

  const drop = key(t, [5.0, 5.7], [-13000, 0], (x) => x * x);
  const impact = t > 5.7 && t < 6.4 ? (1 - (t - 5.7) / 0.7) : 0;
  const sx = shake(t, 22 * impact, 4), sy = shake(t, 22 * impact, 5);

  const Y = (d: number) => (d - camD) * S * zoom + 540 + sy;
  const X = (x: number) => 960 + x * S * zoom + sx;
  const world = `translate(${960 + sx} ${540 + sy}) scale(${S * zoom}) translate(0 ${-camD})`;

  const floor = `M -40000 5800 L -3200 5800 L -2300 7600 L -1900 ${TRENCH} L 1900 ${TRENCH} L 2400 7900 L 3300 6000 L 40000 6000 L 40000 14000 L -40000 14000 Z`;
  const evBase = TRENCH + drop;
  const ev = `M -1650 ${evBase} L -900 ${evBase - 3600} L -450 ${evBase - 6100} L -150 ${evBase - 8300} L 0 ${evBase - EVEREST} L 260 ${evBase - 8050} L 700 ${evBase - 5600} L 1100 ${evBase - 3000} L 1650 ${evBase} Z`;
  const snow = `M -330 ${evBase - 7000} L -150 ${evBase - 8300} L 0 ${evBase - EVEREST} L 260 ${evBase - 8050} L 520 ${evBase - 6600} L 300 ${evBase - 7000} L 120 ${evBase - 6700} L -90 ${evBase - 7100} Z`;
  const wave = (() => { let p = "M -40000 0"; for (let x = -6000; x <= 6000; x += 60) p += ` L ${x} ${Math.sin(x * 0.01 + t * 3) * 9 + Math.sin(x * 0.023 - t * 2) * 5}`; return p + " L 40000 0 L 40000 30 L -40000 30 Z"; })();
  const dust = rng(5);
  const dims = key(t, [6.2, 6.8], [0, 1]);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width="1920" height="1080" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="water" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="11500">
            <stop offset="0" stopColor="#3fd8e8" /><stop offset="0.02" stopColor="#1aa6c4" /><stop offset="0.09" stopColor="#0d5d93" />
            <stop offset="0.35" stopColor="#062b55" /><stop offset="0.6" stopColor="#031631" /><stop offset="1" stopColor="#01060f" />
          </linearGradient>
          <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="-3000" x2="0" y2="0">
            <stop offset="0" stopColor="#2f8fff" /><stop offset="1" stopColor="#c9f4ff" />
          </linearGradient>
          <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a3a4a" /><stop offset="1" stopColor="#0b1118" /></linearGradient>
          <linearGradient id="ev" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5d6b7a" /><stop offset="0.55" stopColor="#8a97a3" /><stop offset="1" stopColor="#3f4a55" /></linearGradient>
          <filter id="mb"><feGaussianBlur stdDeviation={`0 ${blur}`} /></filter>
          <filter id="glow"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <g filter={blur > 0.3 ? "url(#mb)" : undefined}>
          <g transform={world}>
            <rect x={-40000} y={-6000} width={80000} height={6000} fill="url(#sky)" />
            <circle cx={1400} cy={-700} r={160} fill="#fff6d0" filter="url(#glow)" />
            <rect x={-40000} y={0} width={80000} height={14000} fill="url(#water)" />
            {[-900, -300, 400, 1000].map((x, i) => (
              <path key={i} d={`M ${x} 0 L ${x + 120} 0 L ${x + 420 + i * 60} 900 L ${x + 200} 900 Z`} fill="#d9fbff" opacity={0.07} />
            ))}
            <path d={wave} fill="#7ff0e6" />
            <path d={floor} fill="url(#rock)" stroke="#3d5468" strokeWidth={14} />
            {t > 4.9 && <path d={ev} fill="url(#ev)" stroke="#c9d6e2" strokeWidth={18} />}
            {t > 4.9 && <path d={snow} fill="#f4fbff" />}
          </g>
        </g>

        {/* зоны */}
        {zones.map((z) => {
          const y = Y(z.d); if (y < -40 || y > 1120) return null;
          return (
            <g key={z.name} opacity={out > 0.5 ? 0.5 : 1}>
              <line x1={0} x2={1920} y1={y} y2={y} stroke={z.c} strokeOpacity={0.35} strokeDasharray="14 12" strokeWidth={2} />
              {(out < 0.5 || z.d >= 1000) && <text x={70} y={y + 46} fill={z.c} fontFamily="Inter" fontWeight={800} fontSize={out > 0.5 ? 24 : 34} letterSpacing={5}>{z.name}</text>}
              <text x={70} y={y + (out > 0.5 ? 74 : 84)} fill="#d7fbff" fontFamily="DejaVu Sans Mono" fontSize={out > 0.5 ? 20 : 26} opacity={0.7}>{z.d.toLocaleString("en-US")} m</text>
            </g>
          );
        })}
        {/* существа и объекты */}
        {out < 0.4 && markers.map((m) => {
          const y = Y(m.d), x = X(m.x); if (y < -100 || y > 1180) return null;
          return (
            <g key={m.label} opacity={1 - out * 2.5}>
              {m.kind === "whale" && <path d={`M ${x - 110} ${y} q 60 -46 170 -10 q 30 10 40 -20 l 20 -10 l -6 34 l 6 34 l -20 -10 q -10 -30 -40 -16 q -110 36 -170 -2 z`} fill="#0a2238" opacity={0.85} />}
              {m.kind === "sub" && <path d={`M ${x - 120} ${y} q 0 -22 30 -22 l 170 0 q 30 0 30 22 q 0 22 -30 22 l -170 0 q -30 0 -30 -22 z M ${x - 20} ${y - 22} l 10 -26 l 50 0 l 6 26 z`} fill="#0c2a44" />}
              {m.kind === "angler" && <g><circle cx={x} cy={y} r={34} fill="#1a1022" /><circle cx={x + 58} cy={y - 40} r={9} fill="#9dfff0" filter="url(#glow)" /><path d={`M ${x + 20} ${y - 26} q 20 -40 38 -14`} stroke="#3a2a40" strokeWidth={4} fill="none" /></g>}
              {m.kind === "ship" && <path d={`M ${x - 170} ${y} l 340 0 l -30 40 l -280 0 z M ${x - 120} ${y} l 0 -30 l 220 0 l 0 30 z M ${x - 60} ${y - 30} l 10 -40 l 30 0 l -6 40 z M ${x + 10} ${y - 30} l 10 -40 l 30 0 l -6 40 z`} fill="#071a2c" transform={`rotate(-8 ${x} ${y})`} />}
              <text x={x + 150} y={y + 10} fill="#e9fdff" fontFamily="DejaVu Sans Mono" fontSize={32} fontWeight={700} style={{ textShadow: "0 0 6px #000" }}>{m.label}</text>
            </g>
          );
        })}
        {/* штрихи скорости при погружении */}
        {out < 0.9 && Array.from({ length: 90 }, (_, i) => {
          const r = rng(100 + i); const x = r() * 1920; const base = r() * 14000;
          const y = ((base - camD * S) % 1200 + 1200) % 1200 - 60;
          const len = 4 + Math.min(220, speed / 40) * (0.5 + r());
          return <line key={"p" + i} x1={x} x2={x} y1={y} y2={y + len} stroke="#d8fbff" strokeOpacity={0.25 + r() * 0.3} strokeWidth={1.5 + r() * 2} strokeLinecap="round" />;
        })}
        {/* пыль от удара */}
        {impact > 0 && Array.from({ length: 60 }, (_, i) => {
          const a = dust() * Math.PI, r = (1 - impact) * (200 + dust() * 500);
          return <circle key={i} cx={X(0) + Math.cos(a) * r * (dust() > 0.5 ? 1 : -1)} cy={Y(TRENCH) - Math.sin(a) * r * 0.4} r={6 + dust() * 18} fill="#8fa3b5" opacity={impact * 0.5} />;
        })}
        {/* размерные линии */}
        {dims > 0 && (
          <g opacity={dims} fontFamily="DejaVu Sans Mono" fontWeight={700}>
            <line x1={X(-2500)} x2={X(-2500)} y1={Y(0)} y2={Y(TRENCH)} stroke="#9fe8ff" strokeWidth={4} />
            <text x={X(-2500) - 20} y={(Y(0) + Y(TRENCH)) / 2} fill="#9fe8ff" fontSize={40} textAnchor="end">10,935 m</text>
            <line x1={X(2300)} x2={X(2300)} y1={Y(TRENCH - EVEREST)} y2={Y(TRENCH)} stroke="#e8eef5" strokeWidth={4} />
            <text x={X(2300) + 24} y={(Y(TRENCH - EVEREST) + Y(TRENCH)) / 2} fill="#e8eef5" fontSize={40}>EVEREST 8,849 m</text>
            <line x1={X(0)} x2={X(0)} y1={Y(0)} y2={Y(TRENCH - EVEREST) - 8} stroke="#ffd166" strokeWidth={6} strokeDasharray="16 10" />
            <text x={X(0) + 30} y={(Y(0) + Y(TRENCH - EVEREST)) / 2 + 14} fill="#ffd166" fontSize={52} filter="url(#glow)">2,086 m UNDERWATER</text>
          </g>
        )}
      </svg>

      {/* счётчик глубины */}
      <AbsoluteFill style={{ alignItems: "flex-end", padding: 60 }}>
        <div style={{ fontFamily: "'DejaVu Sans Mono', monospace", color: "#eafcff", textAlign: "right", textShadow: "0 0 10px rgba(0,200,255,.6), 0 2px 6px #000", opacity: key(t, [0.3, 0.8, 5.0, 5.4], [0, 1, 1, 0]) }}>
          <div style={{ fontSize: 24, letterSpacing: 6, opacity: 0.8 }}>DEPTH</div>
          <div style={{ fontSize: 80, fontWeight: 700 }}>{Math.max(0, Math.round(camD)).toLocaleString("en-US")} m</div>
        </div>
      </AbsoluteFill>

      <Grade vignette={0.5} grain={0.04} />
      <FadeBlack from={9.7} to={10} />

      <VoiceAndSubs clip="C" />
      <Bed clip="C" file="drone.wav" base={0.3} duck={0.5} />
      <Sfx at={0} file="waves.wav" volume={0.25} dur={1.2} />
      <Sfx at={0.5} file="splash.wav" volume={0.35} />
      <Sfx at={0.6} file="rumble.wav" volume={0.35} dur={9} />
      <Sfx at={1.2} file="whoosh.wav" volume={0.25} />
      <Sfx at={2.6} file="whoosh.wav" volume={0.2} />
      <Sfx at={4.2} file="riser.wav" volume={0.3} />
      <Sfx at={5.68} file="impact.wav" volume={0.7} />
      <Sfx at={6.3} file="ping.wav" volume={0.2} />
    </AbsoluteFill>
  );
};
