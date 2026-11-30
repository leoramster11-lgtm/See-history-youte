import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import data from "../data/mariana.json";
import { Scene3D, KINDS_3D } from "./Scene3D";
import { Info } from "./Info";
import { DepthHud, Grade, Subtitles, Title } from "../overlay/overlays";
import { key, rng } from "../lib/util";

type Shot = { i: number; line: number; kind: string; p: any; start: number; end: number; part: number; sfx: string | null };
type Line = { text: string; start: number; dur: number; file: string; fileStart: number };
const shots = data.shots as Shot[];
const lines = data.lines as Line[];
export const MOVIE_SECONDS = data.total;

/* ---------- глубина и подпись для каждого кадра ---------- */
const meta: { depth: number | null; label: string | null }[] = (() => {
  let depth = 0; let prevLabel = "";
  const out: { depth: number | null; label: string | null }[] = [];
  const allText = (s: Shot) => (data as any).lines.find((l: Line) => Math.abs(l.start - s.start) < 0.01)?.text ?? "";
  for (const s of shots) {
    const txt = allText(s);
    const m = txt.match(/^(Two hundred|One thousand|Two thousand|Four thousand|Three thousand eight hundred|Nine thousand|Ten thousand)/);
    const words: Record<string, number> = { "Two hundred": 200, "One thousand": 1000, "Two thousand": 2000, "Four thousand": 4000, "Three thousand eight hundred": 3800, "Nine thousand": 9000, "Ten thousand": 10916 };
    if (m) depth = words[m[1]];
    if (s.p?.depth) depth = s.p.depth;
    if (s.kind === "landing" || s.p?.fish) depth = 10916;
    if (s.kind === "dive") depth = 0;
    let d: number | null = null;
    if (["trieste", "cockpit", "zone", "landing"].includes(s.kind) && s.i > 6) d = Math.max(depth, 30);
    if (s.i <= 5 && s.kind !== "title") d = 9000;
    if (s.i > 140 && d !== null) d = 10900;
    if (s.kind === "kaiko") d = s.p?.v === "bottom" ? 10911 : 6500;
    if (s.kind === "nereus") d = 9900;
    if (s.kind === "challenger") d = s.p?.v === "floor" ? 10908 : 7400;
    if (s.kind === "limiting" || s.kind === "bag") d = 10925;
    let label: string | null = null;
    const lab: Record<string, string> = {
      trieste: "1960 · BATHYSCAPHE TRIESTE", cockpit: "1960 · TRIESTE · CREW SPHERE", landing: "JAN 23, 1960 · 13:06 · CHALLENGER DEEP",
      kaiko: "1995–2003 · KAIKO ROV · JAPAN", nereus: "2014 · NEREUS ROV · KERMADEC TRENCH", challenger: "2012 · DEEPSEA CHALLENGER · JAMES CAMERON",
      limiting: "2019 · LIMITING FACTOR · VICTOR VESCOVO", hydrophone: "COLD WAR · SOSUS NETWORK", squid: "GIANT SQUID · ARCHITEUTHIS",
    };
    if (lab[s.kind] && lab[s.kind] !== prevLabel && s.i > 6) { label = lab[s.kind]; prevLabel = lab[s.kind]; }
    out.push({ depth: d, label });
  }
  return out;
})();

/* ---------- кабина: трещина, часы, холод, капли ---------- */
const Cockpit: React.FC<{ lt: number; p: any }> = ({ lt, p }) => {
  const cx = 960, cy = 500, R = 330;
  const r = rng(12);
  const gauge = (x: number, y: number, ang: number, label: string) => (
    <g>
      <circle cx={x} cy={y} r={118} fill="#0d1114" stroke="#6b7177" strokeWidth={10} /><circle cx={x} cy={y} r={100} fill="#f1e7cf" />
      {Array.from({ length: 11 }, (_, i) => { const a = (-135 + i * 27) * Math.PI / 180; return <line key={i} x1={x + Math.sin(a) * 82} y1={y - Math.cos(a) * 82} x2={x + Math.sin(a) * 96} y2={y - Math.cos(a) * 96} stroke="#222" strokeWidth={i % 5 ? 3 : 6} />; })}
      <text x={x} y={y + 46} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontWeight={700} fontSize={20} fill="#3a2a1a">{label}</text>
      <line x1={x} y1={y} x2={x + Math.sin(ang * Math.PI / 180) * 80} y2={y - Math.cos(ang * Math.PI / 180) * 80} stroke="#b01010" strokeWidth={6} strokeLinecap="round" /><circle cx={x} cy={y} r={10} fill="#222" />
    </g>
  );
  const hit = p.crack && lt < 0.6;
  const cr = rng(8);
  const cracks = Array.from({ length: 8 }, () => { const a = cr() * Math.PI * 2; let x = cx + Math.cos(a) * 60, y = cy + Math.sin(a) * 60; let d = `M ${x} ${y}`; for (let j = 0; j < 6; j++) { x += Math.cos(a + (cr() - 0.5)) * 45; y += Math.sin(a + (cr() - 0.5)) * 45; d += ` L ${x} ${y}`; } return d; });
  const ck = p.crack ? key(lt, [0.05, 0.35], [0, 1]) : 0;
  return (
    <AbsoluteFill>
      <svg width="1920" height="1080">
        <defs>
          <radialGradient id="cw" cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#2a3035" /><stop offset="1" stopColor="#07090b" /></radialGradient>
          <radialGradient id="cred" cx="50%" cy="0%" r="90%"><stop offset="0" stopColor={p.cold ? "#6fb8ff" : "#ff2a1a"} stopOpacity={hit ? 0.55 : 0.3} /><stop offset="1" stopColor="#ff2a1a" stopOpacity="0" /></radialGradient>
          <radialGradient id="frost" cx="50%" cy="50%" r="50%"><stop offset="0.6" stopColor="#dff4ff" stopOpacity="0" /><stop offset="1" stopColor="#dff4ff" stopOpacity="0.55" /></radialGradient>
          <linearGradient id="crim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4cacf" /><stop offset="0.5" stopColor="#5a6168" /><stop offset="1" stopColor="#2a2f34" /></linearGradient>
        </defs>
        {p.cold && <circle cx={cx} cy={cy} r={R} fill="url(#frost)" />}
        {ck > 0 && cracks.map((d, i) => <path key={i} d={d} stroke="#e9fdff" strokeWidth={3} fill="none" strokeDasharray={300} strokeDashoffset={300 * (1 - ck)} opacity={0.85} />)}
        {p.drip && Array.from({ length: 10 }, (_, i) => { const x = cx - 250 + r() * 500; const y0 = cy - 200 + r() * 200; const y = y0 + ((lt * 60 + i * 37) % 260); return <g key={i}><line x1={x} y1={y0} x2={x} y2={y} stroke="#cfefff" strokeOpacity={0.3} strokeWidth={3} /><circle cx={x} cy={y} r={5} fill="#e6f8ff" opacity={0.6} /></g>; })}
        {p.fish && <circle cx={cx} cy={cy} r={R} fill="none" stroke="#fff6dc" strokeOpacity={0.05} strokeWidth={200} />}
        <path fillRule="evenodd" d={`M0 0 H1920 V1080 H0 Z M ${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0 Z`} fill="url(#cw)" />
        {[180, 1740].map((x) => <line key={x} x1={x} y1={0} x2={x} y2={1080} stroke="#3c4349" strokeWidth={6} />)}
        <circle cx={cx} cy={cy} r={R + 30} fill="none" stroke="url(#crim)" strokeWidth={60} />
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <circle key={i} cx={cx + Math.cos(a) * (R + 30)} cy={cy + Math.sin(a) * (R + 30)} r={11} fill="#8e959b" stroke="#2a2f34" strokeWidth={3} />; })}
        <path d={`M ${cx - 230} ${cy - 160} Q ${cx - 120} ${cy - 290} ${cx + 60} ${cy - 300}`} stroke="#fff" strokeOpacity={0.15} strokeWidth={22} fill="none" strokeLinecap="round" />
        {gauge(250, 820, -40 + Math.sin(lt * 13) * 2 + (hit ? 18 : 0), "DEPTH")}
        {gauge(1670, 820, 55 + Math.sin(lt * 9) * 1.5 + (hit ? -14 : 0), "HULL")}
        <rect x={60} y={80} width={300} height={150} rx={10} fill="#111518" stroke="#4a5157" strokeWidth={4} />
        {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={100 + (i % 4) * 70} cy={130 + Math.floor(i / 4) * 55} r={13} fill={i === 2 || (hit && i % 2) ? (Math.floor(lt * 5) % 2 ? "#ff3030" : "#3a0808") : i % 3 ? "#30ff7a" : "#ffb020"} />)}
        {p.clock && <text x={1580} y={180} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontSize={64} fontWeight={700} fill="#ffb347">{`13:${String(6 + Math.floor(key(lt, [0.2, 2.5], [0, 20]))).padStart(2, "0")}`}</text>}
        {p.cold && <text x={1580} y={180} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontSize={44} fill="#9fdcff">CABIN 7°C</text>}
        <rect width="1920" height="1080" fill="url(#cred)" />
      </svg>
    </AbsoluteFill>
  );
};

const LowerThird: React.FC<{ lt: number; text: string }> = ({ lt, text }) => {
  const k = key(lt, [0.2, 0.6, 2.6, 3.0], [0, 1, 1, 0]);
  if (k <= 0) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", padding: "0 0 210px 70px" }}>
      <div style={{ opacity: k, transform: `translateX(${(1 - k) * -30}px)`, display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 8, height: 54, background: "#ffd166" }} />
        <div style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontWeight: 700, fontSize: 30, color: "#eafcff", letterSpacing: 3, textShadow: "0 2px 8px #000" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- один кадр ---------- */
export const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const lt = frame / fps; const dur = s.end - s.start;
  const m = meta[s.i];
  let body: React.ReactNode;
  if (s.kind === "title") {
    body = (
      <>
        <Scene3D kind="trieste" p={{ v: "dark" }} lt={lt} dur={dur} idx={s.i} part={0} />
        <AbsoluteFill style={{ background: "rgba(0,0,0,0.45)" }} />
        <Title at={0.2} until={dur + 1} text={s.p.text} sub={s.p.sub} />
      </>
    );
  } else if (s.kind === "montage") {
    const set = s.p.set === 1
      ? [{ kind: "cockpit", p: { crack: 1 } }, { kind: "kaiko", p: { v: "lost" } }, { kind: "spectro", p: { bloop: 1 } }, { kind: "eye", p: {} }]
      : [{ kind: "bag", p: { v: 2 } }, { kind: "tentacles", p: {} }];
    const n = set.length; const sub = Math.min(n - 1, Math.floor((lt / dur) * n));
    const sl = lt - (sub * dur) / n; const sd = dur / n; const it = set[sub];
    body = KINDS_3D.has(it.kind)
      ? <>{<Scene3D kind={it.kind} p={it.p} lt={sl + 1} dur={sd + 1} idx={s.i * 10 + sub} part={0} />}{it.kind === "cockpit" && <Cockpit lt={sl} p={it.p} />}</>
      : <Info kind={it.kind} p={it.p} lt={sl + 1} dur={sd + 1} />;
  } else if (KINDS_3D.has(s.kind)) {
    body = (
      <>
        <AbsoluteFill style={{ filter: s.kind === "archive" ? "sepia(0.75) contrast(1.15) brightness(1.05) saturate(0.8)" : "none" }}>
          <Scene3D kind={s.kind} p={s.p} lt={lt} dur={dur} idx={s.i} part={s.part} />
        </AbsoluteFill>
        {s.kind === "cockpit" && <Cockpit lt={lt} p={s.p} />}
        {s.kind === "archive" && <AbsoluteFill style={{ padding: 70, fontFamily: "'DejaVu Sans Mono', monospace", color: "#f3e6c4", fontSize: 40, textShadow: "0 2px 6px #000" }}>{"ARCHIVE · 1960".slice(0, Math.floor(key(lt, [0.1, 0.9], [0, 14], (x) => x)))}</AbsoluteFill>}
        {m.depth !== null && s.kind !== "cockpit" && <DepthHud depth={m.depth + lt * (s.kind === "trieste" ? 1.5 : 0)} label={s.kind === "kaiko" ? "KAIKO · LIVE" : s.kind === "nereus" ? "NEREUS · TELEMETRY" : "CHALLENGER DEEP"} rec={s.kind !== "archive"} opacity={0.85} />}
        {m.label && <LowerThird lt={lt} text={m.label} />}
      </>
    );
  } else {
    // для разбитых фраз инфографика продолжает анимацию, а не начинает заново
    const first = shots.find((x) => x.line === s.line)!;
    const last = [...shots].reverse().find((x) => x.line === s.line)!;
    body = <Info kind={s.kind} p={s.p} lt={lt + (s.start - first.start)} dur={last.end - first.start} />;
  }
  const fadeIn = interpolate(lt, [0, 0.12], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {body}
      {fadeIn > 0 && <AbsoluteFill style={{ background: "#000", opacity: fadeIn * 0.85 }} />}
    </AbsoluteFill>
  );
};

/* ---------- звук ---------- */
const SFX_VOL: Record<string, number> = { impact: 0.5, creak: 0.4, riser: 0.28, waves: 0.3, splash: 0.4, bubbles: 0.28, whoosh: 0.25 };
const MovieAudio: React.FC = () => {
  const { fps } = useVideoConfig();
  const talking = (t: number) => lines.some((l) => t > l.start - 0.15 && t < l.start + l.dur + 0.1);
  return (
    <>
      <Audio src={staticFile("audio/bed_long.wav")} volume={(f) => (talking(f / fps) ? 0.16 : 0.32)} />
      {lines.map((l, i) => (
        <Sequence key={"v" + i} from={Math.round(l.fileStart * fps)} durationInFrames={Math.round((l.dur + 0.8) * fps)} layout="none">
          <Audio src={staticFile(`audio/${l.file}`)} volume={1} />
        </Sequence>
      ))}
      {shots.map((s, i) => {
        const prev = shots[i - 1];
        const switchType = prev && KINDS_3D.has(prev.kind) !== KINDS_3D.has(s.kind);
        return (
          <React.Fragment key={"s" + i}>
            {s.sfx && <Sequence from={Math.round((s.sfx === "riser" ? Math.max(0, s.end - 3) : s.start) * fps)} durationInFrames={Math.round(4 * fps)} layout="none"><Audio src={staticFile(`audio/${s.sfx}.wav`)} volume={SFX_VOL[s.sfx] ?? 0.3} /></Sequence>}
            {switchType && !s.sfx && <Sequence from={Math.max(0, Math.round((s.start - 0.15) * fps))} durationInFrames={Math.round(1.3 * fps)} layout="none"><Audio src={staticFile("audio/whoosh.wav")} volume={0.12} /></Sequence>}
            {s.kind === "sonar" || s.kind === "spectro" ? <Sequence from={Math.round(s.start * fps)} durationInFrames={Math.round(1.5 * fps)} layout="none"><Audio src={staticFile("audio/ping.wav")} volume={0.2} /></Sequence> : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

export const Movie: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shots.map((s) => (
        <Sequence key={s.i} from={Math.round(s.start * fps)} durationInFrames={Math.max(1, Math.round((s.end - s.start) * fps))}>
          <ShotView s={s} />
        </Sequence>
      ))}
      <Grade vignette={0.6} grain={0.06} />
      <Subtitles lines={lines as any} />
      <MovieAudio />
    </AbsoluteFill>
  );
};

/* превью: кадр n = середина кадра фильма n */
export const PreviewSheet: React.FC<{ at?: number }> = ({ at = 0.55 }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = shots[Math.min(frame, shots.length - 1)];
  const mid = Math.round((s.end - s.start) * at * fps);
  return (
    <AbsoluteFill>
      <Sequence from={frame - mid} durationInFrames={mid + 2}><ShotView s={s} /></Sequence>
      <div style={{ position: "absolute", left: 20, top: 20, fontSize: 60, color: "#ff0", fontFamily: "monospace", background: "#000a", padding: "4px 14px" }}>{s.i} {s.kind} {JSON.stringify(s.p)}</div>
    </AbsoluteFill>
  );
};
export const SHOT_COUNT = shots.length;
