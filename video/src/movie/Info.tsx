import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { key, outCubic, rng, smooth } from "../lib/util";

const Y = "#ffd166", C = "#9fdcff", W = "#e9fdff", R = "#ff5d5d";
const mono = "'DejaVu Sans Mono', monospace";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const draw = (len: number, k: number) => ({ strokeDasharray: len, strokeDashoffset: len * (1 - k) });

const Board: React.FC<{ lt: number; dur: number; label: string; children: React.ReactNode; zoom?: [number, number] }> = ({ lt, dur, label, children, zoom = [1.04, 1] }) => {
  const z = interpolate(lt, [0, dur], zoom, clamp);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, #08355a 0%, #031526 75%)" }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          {Array.from({ length: 49 }, (_, i) => <line key={"v" + i} x1={i * 40} y1={0} x2={i * 40} y2={1080} stroke="#5fb8ff" strokeOpacity={i % 5 ? 0.06 : 0.14} />)}
          {Array.from({ length: 28 }, (_, i) => <line key={"h" + i} x1={0} y1={i * 40} x2={1920} y2={i * 40} stroke="#5fb8ff" strokeOpacity={i % 5 ? 0.06 : 0.14} />)}
          <text x={80} y={100} fontFamily={mono} fontSize={30} fill={C} letterSpacing={5} opacity={key(lt, [0, 0.3], [0, 0.9])}>{label}</text>
        </svg>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Big: React.FC<{ x: number; y: number; size?: number; color?: string; k?: number; anchor?: "start" | "middle" | "end"; children: React.ReactNode }> = ({ x, y, size = 96, color = W, k = 1, anchor = "middle", children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily="Inter, sans-serif" fontWeight={900} fontSize={size} fill={color} opacity={k} style={{ filter: `drop-shadow(0 0 18px ${color}55)` }}>{children}</text>
);
const Mono: React.FC<{ x: number; y: number; size?: number; color?: string; k?: number; anchor?: "start" | "middle" | "end"; children: React.ReactNode }> = ({ x, y, size = 32, color = C, k = 1, anchor = "middle", children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={mono} fontWeight={700} fontSize={size} fill={color} opacity={k}>{children}</text>
);
const num = (v: number) => Math.round(v).toLocaleString("en-US");

/* ---------- Иконки ---------- */
const Rocket = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={W} strokeWidth={4} fill="#9fdcff22">
    <path d="M0 -120 C 40 -80 40 40 30 80 L -30 80 C -40 40 -40 -80 0 -120 Z" /><circle cx={0} cy={-40} r={16} />
    <path d="M -30 40 L -60 100 L -30 80 Z M 30 40 L 60 100 L 30 80 Z" /><path d="M -15 80 L 0 130 L 15 80" stroke={Y} />
  </g>
);
const Sub = ({ x, y, s = 1, c = W }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={c} strokeWidth={4} fill="#9fdcff22">
    <path d="M -110 0 a 30 30 0 0 1 30 -30 h 170 a 30 30 0 0 1 0 60 h -170 a 30 30 0 0 1 -30 -30 z" /><circle cx={0} cy={55} r={26} />
  </g>
);
const Person = ({ x, y, s = 1, c = W }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}><circle cx={0} cy={-26} r={8} /><rect x={-7} y={-16} width={14} height={22} rx={5} /></g>
);

/* ---------- Экраны ---------- */
export const Info: React.FC<{ kind: string; p: any; lt: number; dur: number }> = ({ kind, p, lt, dur }) => {
  const k1 = key(lt, [0.1, 0.9], [0, 1], outCubic), k2 = key(lt, [0.8, 1.8], [0, 1], outCubic), k3 = key(lt, [1.6, 2.6], [0, 1], outCubic);
  const blink = Math.floor(lt * 3) % 2 === 0;
  const v = p.v;

  if (kind === "info_space") {
    const space = Math.round(key(lt, [0.2, 2.2], [0, 600]));
    const ocean = Math.round(key(lt, [0.6, 2.2], [0, 27]));
    return (
      <Board lt={lt} dur={dur} label="HUMANS WHO HAVE BEEN THERE" zoom={v === 2 ? [1, 1.25] : [1.04, 1]}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <Rocket x={520} y={330} s={0.9} />
          <Big x={520} y={600} color={W}>{num(space)}+</Big>
          <Mono x={520} y={660}>TO SPACE</Mono>
          {Array.from({ length: 600 }, (_, i) => i < space && <circle key={i} cx={300 + (i % 30) * 15} cy={720 + Math.floor(i / 30) * 15} r={4} fill={W} opacity={0.75} />)}
          <Sub x={1400} y={320} s={0.9} c={Y} />
          <Big x={1400} y={600} color={Y}>~{ocean}</Big>
          <Mono x={1400} y={660} color={Y}>TO THE DEEPEST POINT</Mono>
          {Array.from({ length: 27 }, (_, i) => i < ocean && <Person key={i} x={1250 + (i % 9) * 38} y={760 + Math.floor(i / 9) * 60} s={1.1} c={Y} />)}
        </svg>
      </Board>
    );
  }
  if (kind === "info_timeline") {
    const x = (yr: number) => 200 + (yr - 1955) * 22;
    const lineK = key(lt, [0, 1.6], [0, 1]);
    const ev: [number, string, string][] = [[1960, "TRIESTE", W], [1995, "KAIKO (ROBOT)", C], [2012, "CAMERON", Y], [2019, "VESCOVO", Y]];
    return (
      <Board lt={lt} dur={dur} label="DIVES TO THE CHALLENGER DEEP">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <line x1={x(1955)} y1={560} x2={x(1955) + (x(2025) - x(1955)) * lineK} y2={560} stroke={C} strokeWidth={4} />
          {[1960, 1970, 1980, 1990, 2000, 2010, 2020].map((yr) => <g key={yr} opacity={lineK}><line x1={x(yr)} y1={545} x2={x(yr)} y2={575} stroke={C} strokeWidth={3} /><Mono x={x(yr)} y={620} size={26}>{yr}</Mono></g>)}
          {ev.map(([yr, n, c], i) => {
            const show = (yr === 1995 ? v === 1995 : true) && key(lt, [0.3 + i * 0.3, 0.6 + i * 0.3], [0, 1]) > 0;
            if (!show) return null;
            return <g key={n}><circle cx={x(yr)} cy={560} r={14} fill={c} /><Mono x={x(yr)} y={500} size={28} color={c}>{n}</Mono></g>;
          })}
          {v !== 1995 && (
            <g opacity={k3}>
              <path d={`M ${x(1960)} 680 v 30 H ${x(2012)} v -30`} stroke={R} strokeWidth={5} fill="none" />
              <Big x={(x(1960) + x(2012)) / 2} y={800} color={R} size={88}>52 YEARS · NO ONE</Big>
            </g>
          )}
          {v === 1995 && <g opacity={k3}><Big x={x(1995)} y={800} color={C} size={72}>ROBOTS ONLY</Big></g>}
        </svg>
      </Board>
    );
  }
  if (kind === "info_map") {
    const guam = [980, 470], deep = [760, 640];
    return (
      <Board lt={lt} dur={dur} label="13°N 144°E · WESTERN PACIFIC" zoom={[1, 1.3]}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          {/* острова и побережья (стилизация) */}
          <path d="M 120 120 C 200 200 260 300 230 420 C 210 520 260 600 220 700 L 0 700 L 0 120 Z" fill="#1e4b3a" stroke="#4fae7f" strokeWidth={3} opacity={0.8} />
          <path d="M 380 0 C 420 60 470 90 520 160 C 560 210 610 230 640 200 L 700 0 Z" fill="#1e4b3a" stroke="#4fae7f" strokeWidth={3} opacity={0.8} />
          {[[960, 300], [975, 360], [985, 420], [guam[0], guam[1]]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={i === 3 ? 16 : 8} ry={i === 3 ? 22 : 10} fill="#2f7a55" stroke="#7fe0a8" strokeWidth={2} />)}
          <path d={`M 1080 180 C 1060 380 980 560 ${deep[0] + 40} ${deep[1] + 40} C 700 700 600 720 520 740`} stroke={R} strokeWidth={10} strokeOpacity={0.55} fill="none" style={draw(1400, k1)} />
          <Mono x={1180} y={240} color={R} size={26} anchor="start" k={k1}>MARIANA TRENCH · 2,550 km</Mono>
          <Mono x={guam[0] + 34} y={guam[1] + 10} color={W} size={30} anchor="start" k={k1}>GUAM</Mono>
          <line x1={guam[0]} y1={guam[1]} x2={deep[0]} y2={deep[1]} stroke={Y} strokeWidth={4} strokeDasharray="14 10" opacity={k2} />
          <Mono x={(guam[0] + deep[0]) / 2 - 20} y={(guam[1] + deep[1]) / 2 - 10} color={Y} size={30} anchor="end" k={k2}>≈ 200 miles</Mono>
          <g opacity={k2}><circle cx={deep[0]} cy={deep[1]} r={18 + (blink ? 6 : 0)} fill="none" stroke={Y} strokeWidth={4} /><circle cx={deep[0]} cy={deep[1]} r={7} fill={Y} /></g>
          <Big x={deep[0]} y={deep[1] + 110} color={Y} size={56} k={k3}>CHALLENGER DEEP</Big>
          <Mono x={1600} y={980} color={C} size={28} k={k1}>JAN 23 · 1960 · 08:23</Mono>
        </svg>
      </Board>
    );
  }
  if (kind === "info_blueprint") {
    const x0 = 360, y0 = 420, L = 1200;
    return (
      <Board lt={lt} dur={dur} label="BATHYSCAPHE TRIESTE · CUTAWAY">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <path d={`M ${x0 + 120} ${y0 - 120} h ${L - 240} a 120 120 0 0 1 0 240 h ${-(L - 240)} a 120 120 0 0 1 0 -240 z`} stroke={W} strokeWidth={5} fill="#9fdcff10" style={draw(3200, k1)} />
          {[0.18, 0.36, 0.64, 0.82].map((f) => <line key={f} x1={x0 + L * f} y1={y0 - 118} x2={x0 + L * f} y2={y0 + 118} stroke={C} strokeWidth={2} opacity={k1} />)}
          <rect x={x0 + L * 0.18} y={y0 - 110} width={L * 0.18} height={220} fill={Y} opacity={0.18 * k2} />
          <rect x={x0 + L * 0.64} y={y0 - 110} width={L * 0.18} height={220} fill={Y} opacity={0.18 * k2} />
          <Mono x={x0 + L * 0.27} y={y0 + 10} color={Y} size={30} k={k2}>GASOLINE</Mono>
          <Mono x={x0 + L * 0.73} y={y0 + 10} color={Y} size={30} k={k2}>GASOLINE</Mono>
          <Mono x={x0 + L / 2} y={y0 - 160} color={C} size={26} k={k2}>FLOAT · lighter than water · 85,000 L</Mono>
          {[0.36, 0.6].map((f) => <g key={f} opacity={k2}><rect x={x0 + L * f} y={y0 + 120} width={60} height={110} stroke={W} strokeWidth={4} fill="#ffffff10" /><Mono x={x0 + L * f + 30} y={y0 + 270} size={22}>IRON SHOT</Mono></g>)}
          <line x1={x0 + L / 2} y1={y0 + 120} x2={x0 + L / 2} y2={y0 + 200} stroke={W} strokeWidth={5} opacity={k3} />
          <circle cx={x0 + L / 2} cy={y0 + 290} r={95} stroke={Y} strokeWidth={6} fill="#ffd16618" style={draw(600, k3)} />
          <Person x={x0 + L / 2 - 25} y={y0 + 320} s={2} c={Y} /><Person x={x0 + L / 2 + 30} y={y0 + 320} s={2} c={Y} />
          <Big x={x0 + L / 2 + 330} y={y0 + 310} color={Y} size={52} anchor="start" k={k3}>CREW SPHERE</Big>
          <Mono x={x0 + L / 2 + 330} y={y0 + 360} color={Y} size={28} anchor="start" k={k3}>~2 m wide · 2 men · 5 hours</Mono>
        </svg>
      </Board>
    );
  }
  if (kind === "info_balloon") {
    const up = key(lt, [0.3, 2.2], [0, 1], smooth), dn = v === 2 ? key(lt, [1.0, 3.0], [0, 1], smooth) : 0;
    const sea = 560, s = 0.024;
    return (
      <Board lt={lt} dur={dur} label="THE PICCARDS · FATHER AND SON">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <rect x={0} y={0} width={1920} height={sea} fill="#0e3a66" opacity={0.25} /><rect x={0} y={sea} width={1920} height={520} fill="#020d1a" opacity={0.6} />
          <line x1={0} y1={sea} x2={1920} y2={sea} stroke={C} strokeWidth={3} />
          <Mono x={60} y={sea - 16} size={24} anchor="start">SEA LEVEL</Mono>
          <g transform={`translate(${v === 2 ? 640 : 960} ${sea - up * 15781 * s})`}>
            <circle cx={0} cy={-60} r={58} stroke={W} strokeWidth={4} fill="#ffffff14" /><path d="M -30 -10 L -12 30 M 30 -10 L 12 30" stroke={W} strokeWidth={3} /><rect x={-16} y={30} width={32} height={26} stroke={Y} strokeWidth={3} fill="none" />
          </g>
          <line x1={v === 2 ? 760 : 1080} y1={sea} x2={v === 2 ? 760 : 1080} y2={sea - up * 15781 * s} stroke={W} strokeWidth={3} strokeDasharray="10 8" />
          <Big x={v === 2 ? 800 : 1120} y={sea - 200} size={56} anchor="start" k={up}>AUGUSTE · 1931</Big>
          <Mono x={v === 2 ? 800 : 1120} y={sea - 140} size={34} anchor="start" color={W} k={up}>{num(15781 * up)} m UP ↑</Mono>
          {v === 2 && (
            <>
              <g transform={`translate(1150 ${sea + 40 + dn * 400})`}><Sub x={0} y={0} s={0.55} c={Y} /></g>
              <line x1={1260} y1={sea} x2={1260} y2={sea + dn * 440} stroke={Y} strokeWidth={3} strokeDasharray="10 8" />
              <Big x={1290} y={sea + 300} size={56} anchor="start" color={Y} k={dn}>JACQUES · 1960</Big>
              <Mono x={1290} y={sea + 360} size={34} anchor="start" color={Y} k={dn}>{num(10916 * dn)} m DOWN ↓</Mono>
            </>
          )}
        </svg>
      </Board>
    );
  }
  if (kind === "info_depth") {
    return <DepthColumn p={p} lt={lt} dur={dur} />;
  }
  if (kind === "info_pressure") {
    if (v === 2) {
      const crush = key(lt, [0.8, 1.2], [0, 1], (x) => x * x);
      const sq = 1 - crush * 0.55;
      return (
        <Board lt={lt} dur={dur} label="ONE WEAK SPOT">
          <svg width="1920" height="1080" style={{ position: "absolute" }}>
            <g transform={`translate(960 520) scale(${2 * (1 + crush * 0.25)} ${2 * sq})`}>
              <rect x={-110} y={-200} width={220} height={400} rx={30} fill="#c43a2f" stroke={W} strokeWidth={5} />
              <rect x={-110} y={-60} width={220} height={90} fill="#f2f2f2" opacity={0.9} />
              {crush > 0 && Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-110 + i * 44} ${-200 + (i % 2) * 40} l 30 ${120 + i * 20} l -20 ${100}`} stroke="#3a0d0d" strokeWidth={5 * crush} fill="none" />)}
            </g>
            <Big x={960} y={940} color={R} k={crush}>CRUSHED IN AN INSTANT</Big>
          </svg>
        </Board>
      );
    }
    if (v === 3) {
      const drop = key(lt, [0.3, 0.9], [-500, 0], (x) => x * x);
      return (
        <Board lt={lt} dur={dur} label="PRESSURE AT 10,000 m">
          <svg width="1920" height="1080" style={{ position: "absolute" }}>
            <rect x={900} y={740} width={120} height={120} stroke={Y} strokeWidth={5} fill="#ffd16622" />
            <Mono x={960} y={910} color={Y} size={30}>1 in²</Mono>
            <g transform={`translate(960 ${520 + drop})`}>
              <path d="M -260 200 C -270 60 -200 -40 -60 -40 C 60 -40 160 -30 200 40 C 240 100 250 160 240 200 L 200 200 L 190 120 L 150 200 L 110 200 L 100 130 L -120 130 L -130 200 L -170 200 L -180 140 L -220 200 Z M 200 40 C 260 60 290 130 280 220" fill="#9fdcff30" stroke={W} strokeWidth={5} />
              <circle cx={140} cy={10} r={8} fill={W} />
            </g>
            <Big x={960} y={170} k={k2} size={80}>≈ 8 TONS</Big>
            <Mono x={960} y={230} k={k2} size={32}>ON EVERY SQUARE INCH</Mono>
          </svg>
        </Board>
      );
    }
    const atm = key(lt, [0.2, 2.2], [1, 400]);
    const ang = -130 + (atm / 1100) * 260;
    return (
      <Board lt={lt} dur={dur} label="PRESSURE · 4,000 m">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <circle cx={700} cy={560} r={260} fill="#0b1c2c" stroke={C} strokeWidth={8} />
          {Array.from({ length: 12 }, (_, i) => { const a = (-130 + i * (260 / 11)) * Math.PI / 180; return <g key={i}><line x1={700 + Math.sin(a) * 210} y1={560 - Math.cos(a) * 210} x2={700 + Math.sin(a) * 245} y2={560 - Math.cos(a) * 245} stroke={C} strokeWidth={i % 5 ? 3 : 7} /><Mono x={700 + Math.sin(a) * 170} y={570 - Math.cos(a) * 170} size={20}>{i * 100}</Mono></g>; })}
          <line x1={700} y1={560} x2={700 + Math.sin(ang * Math.PI / 180) * 200} y2={560 - Math.cos(ang * Math.PI / 180) * 200} stroke={R} strokeWidth={10} strokeLinecap="round" />
          <circle cx={700} cy={560} r={18} fill={W} />
          <Big x={1100} y={540} size={150} anchor="start" color={Y}>×{num(atm)}</Big>
          <Mono x={1110} y={610} size={34} anchor="start" color={W}>THE PRESSURE YOU FEEL RIGHT NOW</Mono>
          <Mono x={1110} y={660} size={28} anchor="start" k={k3}>Every square inch: tons of water</Mono>
        </svg>
      </Board>
    );
  }
  if (kind === "info_crack") {
    const c = key(lt, [0.2, 1.0], [0, 1], outCubic);
    const rr = rng(4);
    const cracks = Array.from({ length: 9 }, () => { const a = rr() * Math.PI * 2; let d = "M 960 540"; let x = 960, y = 540; for (let j = 0; j < 6; j++) { x += Math.cos(a + (rr() - 0.5) * 0.8) * 50; y += Math.sin(a + (rr() - 0.5) * 0.8) * 50; d += ` L ${x} ${y}`; } return d; });
    return (
      <Board lt={lt} dur={dur} label="OUTER WINDOW · ~9,000 m">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <circle cx={960} cy={540} r={330} fill="#0a2236" stroke="#8e959b" strokeWidth={50} />
          {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <circle key={i} cx={960 + Math.cos(a) * 330} cy={540 + Math.sin(a) * 330} r={10} fill="#c9ced2" />; })}
          {cracks.map((d, i) => <path key={i} d={d} stroke={W} strokeWidth={4} fill="none" style={draw(320, c)} opacity={0.9} />)}
          <Big x={960} y={980} color={R} k={c}>CRACKED</Big>
        </svg>
      </Board>
    );
  }
  if (kind === "info_closed") {
    const st = key(lt, [0.35, 0.5], [2.4, 1], (x) => x);
    return (
      <Board lt={lt} dur={dur} label="U.S. NAVY · PROJECT NEKTON">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <rect x={560} y={180} width={800} height={760} fill="#efe7d2" />
          {Array.from({ length: 14 }, (_, i) => <rect key={i} x={620} y={260 + i * 44} width={i % 3 ? 680 : 420} height={14} fill="#9c9381" />)}
          <Mono x={960} y={240} color="#3a2f1f" size={30}>TRIESTE · DEEP DIVE PROGRAM</Mono>
          {lt > 0.35 && (
            <g transform={`translate(960 560) rotate(-14) scale(${st})`} opacity={key(lt, [0.35, 0.45], [0, 0.95])}>
              <rect x={-360} y={-90} width={720} height={180} fill="none" stroke="#c0241c" strokeWidth={14} rx={14} />
              <text x={0} y={30} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={92} fill="#c0241c">PROGRAM ENDED</text>
            </g>
          )}
        </svg>
      </Board>
    );
  }
  if (kind === "info_sosus" || kind === "info_sound") {
    if (kind === "info_sound") {
      const w = key(lt, [0.2, dur], [0, 1]);
      let d = "M 100 540"; for (let x = 100; x <= 100 + 1720 * w; x += 10) d += ` L ${x} ${540 + Math.sin((x - 100) / 120) * 140}`;
      return (
        <Board lt={lt} dur={dur} label="THE SOFAR CHANNEL">
          <svg width="1920" height="1080" style={{ position: "absolute" }}>
            <rect x={0} y={200} width={1920} height={30} fill={C} opacity={0.25} />
            <rect x={0} y={480} width={1920} height={120} fill={Y} opacity={0.08} />
            <Mono x={1880} y={470} anchor="end" color={Y} size={28}>SOUND CHANNEL · ~1,000 m</Mono>
            <path d={d} stroke={Y} strokeWidth={5} fill="none" />
            <circle cx={100} cy={540} r={14} fill={W} />
            <Big x={960} y={900} size={64} k={k2}>SOUND CAN CROSS AN OCEAN</Big>
          </svg>
        </Board>
      );
    }
    const pts: [number, number][] = [[300, 300], [520, 420], [780, 360], [1000, 520], [1260, 470], [1520, 610], [1640, 380], [400, 700], [900, 760], [1400, 820]];
    const ring = (lt * 300) % 900;
    return (
      <Board lt={lt} dur={dur} label={p.bloop ? "THE BLOOP · 1997" : "SOSUS · CLASSIFIED · 1950s–1990s"}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <path d="M 0 140 C 300 200 420 120 700 180 L 700 0 L 0 0 Z M 1500 0 C 1560 200 1700 260 1920 220 L 1920 0 Z" fill="#1e4b3a" stroke="#4fae7f" strokeWidth={3} opacity={0.7} />
          {!p.bloop && pts.map(([x, y], i) => <g key={i} opacity={key(lt, [0.1 + i * 0.12, 0.3 + i * 0.12], [0, 1])}><circle cx={x} cy={y} r={10} fill={Y} /><circle cx={x} cy={y} r={30 + (blink ? 6 : 0)} fill="none" stroke={Y} strokeOpacity={0.4} /></g>)}
          {!p.bloop && <path d={pts.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ")} stroke={Y} strokeOpacity={0.35} strokeWidth={2} fill="none" />}
          {!p.bloop && <g opacity={k2}><rect x={1300} y={900} width={520} height={80} fill="none" stroke={R} strokeWidth={5} /><Mono x={1560} y={952} color={R} size={40}>TOP SECRET</Mono></g>}
          {p.bloop && (
            <>
              {[0, 300, 600].map((o) => <circle key={o} cx={980} cy={620} r={(ring + o) % 900} fill="none" stroke={Y} strokeWidth={4} strokeOpacity={1 - ((ring + o) % 900) / 900} />)}
              <circle cx={980} cy={620} r={14} fill={R} />
              {[[260, 420], [1700, 760]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={12} fill={C} /><Mono x={x} y={y - 26} size={24}>SENSOR</Mono></g>)}
              <line x1={260} y1={480} x2={1700} y2={820} stroke={C} strokeDasharray="12 10" strokeWidth={3} opacity={k2} />
              <Big x={960} y={960} size={60} color={Y} k={k2}>≈ 5,000 km APART</Big>
            </>
          )}
        </svg>
      </Board>
    );
  }
  if (kind === "spectro") {
    const cols = 160, w = 1920 / cols;
    const r = rng(9);
    const noise = Array.from({ length: cols * 40 }, () => r());
    const shift = Math.floor(lt * 30);
    const curve = (c: number) => {
      const x = (c + shift) % 200;
      if (p.bloop) return x > 60 && x < 140 ? 30 - (x - 60) * 0.3 : -1;
      if (p.twang) return x > 50 && x < 150 ? (x % 25 < 18 ? 12 + (x % 25) * 0.4 : -1) : -1;
      return x > 70 && x < 120 ? 20 + Math.sin(x / 5) * 6 : -1;
    };
    return (
      <Board lt={lt} dur={dur} label={p.bloop ? "HYDROPHONE · 1997 · \"THE BLOOP\"" : p.twang ? "MARIANA TRENCH · 2014 · METALLIC CALL" : "UNIDENTIFIED SIGNAL"}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          {Array.from({ length: cols }, (_, c) => Array.from({ length: 40 }, (_, row) => {
            const cv = curve(c); const hit = cv >= 0 && Math.abs(row - cv) < 2;
            const n = noise[(c * 40 + row + shift * 40) % noise.length];
            return <rect key={`${c}-${row}`} x={c * w} y={180 + row * 18} width={w + 0.5} height={18} fill={hit ? Y : C} opacity={hit ? 0.95 : n * 0.18} />;
          }))}
          <Mono x={80} y={940} anchor="start" size={26}>FREQUENCY ↑ · TIME →</Mono>
          <Big x={1840} y={980} anchor="end" size={56} color={p.bloop || p.twang ? Y : R} k={k2}>{p.bloop ? "THE BLOOP" : p.twang ? "\"BIOTWANG\"" : "UNKNOWN SOURCE"}</Big>
        </svg>
      </Board>
    );
  }
  if (kind === "sonar") {
    const sweep = (lt * 140) % 360;
    const cx = 960, cy = 540, Rr = 400;
    return (
      <AbsoluteFill style={{ background: "radial-gradient(circle at center, #02210f 0%, #000805 70%)" }}>
        <svg width="1920" height="1080">
          {[1, 2, 3, 4].map((i) => <circle key={i} cx={cx} cy={cy} r={(Rr * i) / 4} stroke="#3dff86" strokeOpacity={0.5} fill="none" strokeWidth={2} />)}
          <g transform={`rotate(${sweep} ${cx} ${cy})`}><line x1={cx} y1={cy} x2={cx + Rr} y2={cy} stroke="#9dffc0" strokeWidth={4} /></g>
          <ellipse cx={cx + 140} cy={cy + 90} rx={30} ry={10} fill="#9dffc0" opacity={0.8} />
          <Mono x={cx + 140} y={cy + 150} color="#9dffc0" size={28}>"FLATFISH"?</Mono>
          <Mono x={90} y={110} color="#5dff9a" size={30} anchor="start">TRIESTE · 10,916 m · 13:06</Mono>
          <Big x={1840} y={990} anchor="end" color={Y} size={60} k={k2}>STILL DEBATED</Big>
        </svg>
      </AbsoluteFill>
    );
  }
  if (kind === "monitor") {
    const r = rng(Math.floor(lt * 60));
    return (
      <AbsoluteFill style={{ background: "#050505", justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: 1500, height: 860, borderRadius: 60, border: "30px solid #2b2b2b", overflow: "hidden", position: "relative", background: "#111" }}>
          <svg width="1440" height="800" style={{ position: "absolute" }}>
            {Array.from({ length: 900 }, (_, i) => <rect key={i} x={r() * 1440} y={r() * 800} width={3 + r() * 10} height={2} fill="#fff" opacity={r() * 0.6} />)}
            {Array.from({ length: 40 }, (_, i) => <rect key={"l" + i} x={0} y={i * 20} width={1440} height={2} fill="#000" opacity={0.35} />)}
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", fontFamily: mono, color: R, textShadow: "0 0 12px #f00" }}>
            <div style={{ fontSize: 84, fontWeight: 700, opacity: blink ? 1 : 0.35 }}>SIGNAL LOST</div>
            <div style={{ fontSize: 34, marginTop: 20, color: "#ddd" }}>KAIKO · 29 MAY 2003 · LAST CONTACT</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  if (kind === "info_rocket") {
    return (
      <Board lt={lt} dur={dur} label="A ROCKET LAUNCH... UPSIDE DOWN">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <Rocket x={560} y={480} s={1.3} />
          <g transform="translate(1360 560)"><Sub x={0} y={0} s={1.1} c={Y} /></g>
          {[["COST", "$$$", "$$$"], ["DARKNESS", "—", "TOTAL"], ["RESCUE", "POSSIBLE", "IMPOSSIBLE"]].map(([a, b, c], i) => (
            <g key={a} opacity={key(lt, [0.4 + i * 0.4, 0.8 + i * 0.4], [0, 1])}>
              <Mono x={960} y={760 + i * 70} size={30} color={C}>{a}</Mono>
              <Mono x={560} y={760 + i * 70} size={30} color={W}>{b}</Mono>
              <Mono x={1360} y={760 + i * 70} size={30} color={i === 2 ? R : Y}>{c}</Mono>
            </g>
          ))}
        </svg>
      </Board>
    );
  }
  if (kind === "info_budget") {
    const g = key(lt, [0.3, 1.6], [0, 1], outCubic);
    return (
      <Board lt={lt} dur={dur} label="YEARLY BUDGET (APPROX.)">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <rect x={600} y={880 - 620 * g} width={260} height={620 * g} fill={C} opacity={0.85} />
          <rect x={1100} y={880 - 6 * g} width={260} height={Math.max(3, 6 * g)} fill={Y} />
          <line x1={500} y1={880} x2={1460} y2={880} stroke={W} strokeWidth={3} />
          <Mono x={730} y={930} size={30}>SPACE</Mono><Big x={730} y={860 - 620 * g - 20} size={64} k={g}>~$25B</Big>
          <Mono x={1230} y={930} size={30} color={Y}>OCEAN EXPLORATION</Mono><Big x={1230} y={840} size={64} color={Y} k={g}>~$0.05B</Big>
          {v === 2 && <Big x={1500} y={400} size={110} anchor="start" color={R} k={k3}>×500</Big>}
        </svg>
      </Board>
    );
  }
  if (kind === "info_mars" || kind === "info_map25") {
    const g = key(lt, [0.2, 1.6], [0, 1], outCubic);
    const globe = (cx: number, color: string, frac: number, label: string, val: string, c2: string) => (
      <g>
        <circle cx={cx} cy={520} r={230} fill="#061828" stroke={color} strokeWidth={4} />
        <clipPath id={"cl" + cx}><circle cx={cx} cy={520} r={230} /></clipPath>
        <g clipPath={`url(#cl${cx})`}>
          {Array.from({ length: 23 }, (_, i) => Array.from({ length: 23 }, (_, j) => {
            const on = rng(i * 23 + j + cx)() < frac * g;
            return <rect key={`${i}-${j}`} x={cx - 230 + i * 20} y={290 + j * 20} width={18} height={18} fill={on ? color : "#0c2234"} opacity={on ? 0.75 : 1} />;
          }))}
        </g>
        <Big x={cx} y={860} size={72} color={c2}>{val}</Big>
        <Mono x={cx} y={910} size={28} color={c2}>{label}</Mono>
      </g>
    );
    return (
      <Board lt={lt} dur={dur} label={kind === "info_mars" ? "HIGH-RESOLUTION MAPS" : "SEAFLOOR MAPPED IN DETAIL"}>
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          {kind === "info_mars" ? (
            <>{globe(620, "#ff8a5b", 1, "MARS", "~100%", "#ff8a5b")}{globe(1300, C, 0.25, "OUR OCEAN FLOOR", "~25%", C)}</>
          ) : (
            <>{globe(960, C, 0.25, "OF THE SEAFLOOR", "~25%", C)}<Big x={1560} y={540} size={84} color={R} k={k3}>75%</Big><Mono x={1560} y={600} size={30} color={R} k={k3}>UNKNOWN</Mono></>
          )}
        </svg>
      </Board>
    );
  }
  if (kind === "info_fivedeeps") {
    const deeps: [string, number][] = [["ARCTIC", 5550], ["INDIAN", 7192], ["SOUTHERN", 7434], ["ATLANTIC", 8376], ["PACIFIC", 10925]];
    return (
      <Board lt={lt} dur={dur} label="THE FIVE DEEPS · 2019">
        <svg width="1920" height="1080" style={{ position: "absolute" }}>
          <line x1={200} y1={200} x2={1720} y2={200} stroke={C} strokeWidth={3} />
          {deeps.map(([n, d], i) => {
            const g = key(lt, [0.2 + i * 0.25, 0.9 + i * 0.25], [0, 1], outCubic);
            const x = 330 + i * 300, h = d * 0.07 * g;
            return <g key={n}><rect x={x - 70} y={200} width={140} height={h} fill={i === 4 ? Y : C} opacity={0.8} /><Mono x={x} y={180} size={26} color={i === 4 ? Y : W}>{n}</Mono><Mono x={x} y={230 + h} size={26} color={i === 4 ? Y : C} k={g}>{num(d)} m</Mono></g>;
          })}
          <Big x={960} y={1010} size={56} color={Y} k={k3}>ALL FIVE · ONE PERSON · FIRST EVER</Big>
        </svg>
      </Board>
    );
  }
  return <AbsoluteFill style={{ background: "#000" }} />;
};

/* ---------- Колонка глубин (стиль C) ---------- */
const DepthColumn: React.FC<{ p: any; lt: number; dur: number }> = ({ p, lt, dur }) => {
  const TR = 10916, EV = 8849, S = 0.55;
  const target = p.mark ?? (p.everest ? 6000 : p.jet ? 0 : TR - 800);
  const zoom = p.everest || p.jet ? 0.075 : p.mark ? 0.22 : key(lt, [0, dur], [0.11, 0.09]);
  const cam = p.jet ? 0 : p.everest ? 5600 : key(lt, [0, dur * 0.8], [target - 1200, target], smooth);
  const Yp = (d: number) => (d - cam) * S * zoom + 540;
  const Xp = (x: number) => 960 + x * S * zoom;
  const drop = p.everest ? key(lt, [0.6, 1.3], [-14000, 0], (x) => x * x) : 0;
  const hit = p.everest && lt > 1.3 && lt < 1.8 ? (1.8 - lt) * 2 : 0;
  const sy = Math.sin(lt * 70) * 18 * hit;
  const k2 = key(lt, [1.4, 2.2], [0, 1]);
  const pts = (arr: [number, number][]) => arr.map(([x, d], i) => `${i ? "L" : "M"} ${Xp(x)} ${Yp(d) + sy}`).join(" ");
  const floor = pts([[-40000, 5800], [-3200, 5800], [-2300, 7600], [-1900, TR], [1900, TR], [2400, 7900], [3300, 6000], [40000, 6000], [40000, 16000], [-40000, 16000]]) + " Z";
  const eb = TR + drop;
  const ev = pts([[-1650, eb], [-900, eb - 3600], [-450, eb - 6100], [-150, eb - 8300], [0, eb - EV], [260, eb - 8050], [700, eb - 5600], [1100, eb - 3000], [1650, eb]]) + " Z";
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width="1920" height="1080">
        <defs>
          <linearGradient id="wcol" x1="0" y1={Yp(0)} x2="0" y2={Yp(11500)} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#3fd8e8" /><stop offset="0.05" stopColor="#0d5d93" /><stop offset="0.35" stopColor="#062b55" /><stop offset="1" stopColor="#01060f" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={1920} height={Math.max(0, Yp(0) + sy)} fill={p.jet ? "#2f8fff" : "#7fc8ff"} />
        <rect x={0} y={Yp(0) + sy} width={1920} height={1080} fill="url(#wcol)" />
        <path d={floor} fill="#1c2a38" stroke="#3d5468" strokeWidth={3} />
        {p.everest && lt > 0.55 && <path d={ev} fill="#7d8a96" stroke="#c9d6e2" strokeWidth={3} />}
        {p.mark === 3800 && (
          <g opacity={key(lt, [0.6, 1.2], [0, 1])}>
            <path d={`M ${Xp(-900) - 120} ${Yp(3800)} l 240 0 l -20 28 l -200 0 z M ${Xp(-900) - 80} ${Yp(3800)} l 0 -24 l 150 0 l 0 24 z`} fill="#0a2238" stroke={W} strokeWidth={2} transform={`rotate(-8 ${Xp(-900)} ${Yp(3800)})`} />
            <Mono x={Xp(-900) + 160} y={Yp(3800) + 10} anchor="start" size={34} color={Y}>TITANIC · 3,800 m</Mono>
          </g>
        )}
        {!p.everest && !p.mark && !p.jet && (
          <g><circle cx={Xp(0)} cy={Yp(TR) - 10} r={10 + Math.sin(lt * 8) * 3} fill={Y} /><Mono x={Xp(0) + 30} y={Yp(TR) - 30} anchor="start" size={34} color={Y}>TRIESTE · 10,916 m</Mono></g>
        )}
        {p.jet && (
          <g>
            <line x1={0} y1={Yp(0)} x2={1920} y2={Yp(0)} stroke={W} strokeWidth={2} />
            <g transform={`translate(${Xp(-1500) + lt * 40} ${Yp(-10700)})`}><path d="M -60 0 L 60 0 L 70 -8 L -50 -8 Z M -10 -4 L -40 -40 L -20 -40 L 20 -4 Z" fill={W} /></g>
            <line x1={Xp(1500)} y1={Yp(-10700)} x2={Xp(1500)} y2={Yp(0)} stroke={W} strokeDasharray="12 8" strokeWidth={3} />
            <Mono x={Xp(1500) + 20} y={(Yp(-10700) + Yp(0)) / 2} anchor="start" color={W} size={32}>JETS · ~10,700 m ↑</Mono>
            <line x1={Xp(1500)} y1={Yp(0)} x2={Xp(1500)} y2={Yp(TR)} stroke={Y} strokeDasharray="12 8" strokeWidth={3} />
            <Mono x={Xp(1500) + 20} y={(Yp(0) + Yp(TR)) / 2} anchor="start" color={Y} size={32}>TRIESTE · 10,916 m ↓</Mono>
          </g>
        )}
        {p.everest && (
          <g opacity={k2} fontFamily={mono} fontWeight={700}>
            <line x1={Xp(0)} x2={Xp(0)} y1={Yp(0)} y2={Yp(TR - EV) - 6} stroke={Y} strokeWidth={5} strokeDasharray="14 10" />
            <text x={Xp(0) + 26} y={(Yp(0) + Yp(TR - EV)) / 2 + 12} fill={Y} fontSize={46}>2 km UNDERWATER</text>
            <text x={Xp(2300)} y={(Yp(TR - EV) + Yp(TR)) / 2} fill={W} fontSize={36}>EVEREST · 8,849 m</text>
          </g>
        )}
        <text x={1860} y={110} textAnchor="end" fontFamily={mono} fontSize={30} fill={C}>{p.jet ? "SKY vs DEEP" : "DEPTH"}</text>
      </svg>
    </AbsoluteFill>
  );
};
