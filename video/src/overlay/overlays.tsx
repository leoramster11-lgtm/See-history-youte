import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import voiceData from "../data/voice.json";
import voiceE from "../data/voiceE.json";
import { rng } from "../lib/util";

type Line = { text: string; start: number; dur: number; file: string; fileStart?: number };
export const voiceLines = (clip: string): Line[] => ({ ...(voiceData as Record<string, Line[]>), ...(voiceE as Record<string, Line[]>) })[clip] ?? [];

const HILITE = /^(hull\.?|alone\.?|Everest|Mariana|Trench\.?|1960,?|kilometers|meters|forty|Eleven|crush|moving\.?|nothing\.?|deeper|bottom\.?|sonar)$/i;

/* ---------- Голос: фразы + английские субтитры снизу ---------- */
export const VoiceAndSubs: React.FC<{ clip: string }> = ({ clip }) => {
  const { fps } = useVideoConfig();
  const lines = voiceLines(clip);
  return (
    <>
      {lines.map((l, i) => (
        <Sequence key={i} from={Math.round((l.fileStart ?? l.start) * fps)} durationInFrames={Math.round((l.dur + 0.7) * fps)} layout="none">
          <Audio src={staticFile(`audio/${l.file}`)} volume={1} />
        </Sequence>
      ))}
      <Subtitles lines={lines} />
    </>
  );
};

const chunk = (l: Line) => {
  const words = l.text.split(/\s+/);
  const groups: string[][] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 6 || /[.,…]$/.test(w) && cur.length >= 3) { groups.push(cur); cur = []; }
  }
  if (cur.length) groups.push(cur);
  const total = words.length;
  let acc = 0;
  return groups.map((g) => { const s = l.start + (acc / total) * l.dur; acc += g.length; return { words: g, start: s, end: l.start + (acc / total) * l.dur }; });
};

export const Subtitles: React.FC<{ lines: Line[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = lines.flatMap(chunk);
  const c = chunks.find((x) => t >= x.start - 0.05 && t < x.end + 0.12);
  if (!c) return null;
  const k = interpolate(t, [c.start - 0.05, c.start + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 92 }}>
      <div style={{
        fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 58, letterSpacing: 0.5, lineHeight: 1.15,
        color: "white", textAlign: "center", maxWidth: 1500, opacity: k, transform: `translateY(${(1 - k) * 14}px) scale(${0.96 + k * 0.04})`,
        textShadow: "0 0 3px #000, 0 0 3px #000, 0 4px 10px rgba(0,0,0,.85), 0 0 24px rgba(0,0,0,.6)",
      }}>
        {c.words.map((w, i) => (
          <span key={i} style={{ color: HILITE.test(w) ? "#ffd166" : "white" }}>{w}{i < c.words.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Звуковой эффект в нужный момент ---------- */
export const Sfx: React.FC<{ at: number; file: string; volume?: number; dur?: number }> = ({ at, file, volume = 0.4, dur = 4 }) => {
  const { fps } = useVideoConfig();
  return (
    <Sequence from={Math.round(at * fps)} durationInFrames={Math.round(dur * fps)} layout="none">
      <Audio src={staticFile(`audio/${file}`)} volume={volume} />
    </Sequence>
  );
};

/* ---------- Подложка: гул/дрон с приглушением под голос ---------- */
export const Bed: React.FC<{ clip: string; file: string; base: number; duck?: number }> = ({ clip, file, base, duck = 0.45 }) => {
  const { fps } = useVideoConfig();
  const lines = voiceLines(clip);
  return (
    <Audio src={staticFile(`audio/${file}`)} volume={(f) => {
      const t = f / fps;
      const talking = lines.some((l) => t > l.start - 0.15 && t < l.start + l.dur + 0.1);
      return base * (talking ? duck : 1);
    }} />
  );
};

/* ---------- Цвет: виньетка + зерно + тон ---------- */
export const Grade: React.FC<{ vignette?: number; grain?: number; tint?: string; tintAlpha?: number; sepia?: number }> = ({
  vignette = 0.55, grain = 0.06, tint, tintAlpha = 0, sepia = 0,
}) => {
  const frame = useCurrentFrame();
  const r = rng(frame * 7 + 1);
  const ox = Math.floor(r() * 200), oy = Math.floor(r() * 200);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {tint && <AbsoluteFill style={{ background: tint, opacity: tintAlpha, mixBlendMode: "soft-light" }} />}
      {sepia > 0 && <AbsoluteFill style={{ backdropFilter: `sepia(${sepia}) contrast(1.08)` }} />}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${vignette}) 100%)` }} />
      <AbsoluteFill style={{ opacity: grain, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id={`g${frame}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect x={-ox} y={-oy} width="2400" height="1400" filter={`url(#g${frame})`} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- Вспышка/затемнение для склеек ---------- */
export const Flash: React.FC<{ at: number; color?: string; len?: number; peak?: number }> = ({ at, color = "white", len = 0.25, peak = 1 }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = frame / fps;
  const o = interpolate(t, [at - 0.02, at, at + len], [0, peak, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: color, opacity: o }} />;
};

export const FadeBlack: React.FC<{ from: number; to: number; out?: boolean }> = ({ from, to, out = true }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const o = interpolate(frame / fps, [from, to], out ? [0, 1] : [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "black", opacity: o }} />;
};

/* ---------- HUD глубины (документальный «живой» интерфейс) ---------- */
export const DepthHud: React.FC<{ depth: number; label?: string; rec?: boolean; opacity?: number }> = ({ depth, label = "CHALLENGER DEEP", rec = true, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const bar = Math.round(depth * 0.1013 + 1);
  const temp = depth > 1000 ? 1.4 + Math.sin(frame / 40) * 0.05 : 26 - depth * 0.024;
  return (
    <AbsoluteFill style={{ opacity, fontFamily: "'DejaVu Sans Mono', monospace", color: "#d7fbff", textShadow: "0 0 8px rgba(0,220,255,.6)", padding: 56 }}>
      <div style={{ fontSize: 26, letterSpacing: 4, opacity: 0.8 }}>{label}</div>
      <div style={{ fontSize: 64, fontWeight: 700, marginTop: 6 }}>{Math.round(depth).toLocaleString("en-US")} <span style={{ fontSize: 34 }}>m</span></div>
      <div style={{ fontSize: 24, marginTop: 8, opacity: 0.85 }}>PRESSURE {bar.toLocaleString("en-US")} bar · TEMP {temp.toFixed(1)}°C</div>
      {rec && (
        <div style={{ position: "absolute", right: 64, top: 56, fontSize: 28, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: "#ff3b3b", opacity: Math.floor(frame / 30) % 2 ? 1 : 0.25 }} /> REC
        </div>
      )}
      <div style={{ position: "absolute", left: 40, top: 40, width: 60, height: 60, borderLeft: "3px solid #d7fbff", borderTop: "3px solid #d7fbff", opacity: 0.6 }} />
      <div style={{ position: "absolute", right: 40, bottom: 40, width: 60, height: 60, borderRight: "3px solid #d7fbff", borderBottom: "3px solid #d7fbff", opacity: 0.6 }} />
    </AbsoluteFill>
  );
};

/* ---------- Титр ---------- */
export const Title: React.FC<{ at: number; text: string; sub?: string; until?: number }> = ({ at, text, sub, until = 99 }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = interpolate(t, [at, at + 0.6, until - 0.4, until], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (k <= 0) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ textAlign: "center", opacity: k, transform: `scale(${1.08 - k * 0.08})`, letterSpacing: 18 * k + 6 }}>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 110, color: "#eafcff", textShadow: "0 0 40px rgba(0,200,255,.55), 0 6px 20px rgba(0,0,0,.8)" }}>{text}</div>
        {sub && <div style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontSize: 34, color: "#ffd166", marginTop: 14, letterSpacing: 10 }}>{sub}</div>}
      </div>
    </AbsoluteFill>
  );
};
