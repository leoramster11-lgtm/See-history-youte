import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig } from "../three/world";
import { key, shake, smooth } from "../lib/util";
import { Store, StoreState } from "./store";
import { Office, OfficeState } from "./office";
import { Basement, Wheels } from "./basement";
import { Post } from "./fx";
import { C, Stamp, TextLine, big, small } from "../books/overlays";
import voice from "../data/voiceRS.json";
import wordsData from "../data/wordsRS.json";

type V3 = [number, number, number];
const W = 1080, H = 1920;
export const RS_DURATION = Math.round(73.5 * 60);

/* ================= ПЛАНЫ ================= */
type Cam = { pos: V3; look: V3; fov: number };
type Set =
  | { k: "store"; s: StoreState } | { k: "office"; s: OfficeState | ((t: number) => OfficeState) }
  | { k: "basement"; jar: number | ((t: number) => number); glow?: number; fly?: boolean } | { k: "wheels" };
type Shot = { t0: number; set: Set; a: Cam; b: Cam; ease?: boolean; dyn?: (t: number) => Cam; post?: { sat?: number; bloom?: number } };
const L = (pos: V3, look: V3, fov: number): Cam => ({ pos, look, fov });
const dust: StoreState = { kids: "dust", rich: "counter", richMood: "smirk" };
const RD_HEAD: V3 = [2.45, 1.6, -0.75];
const robertStormPos = (t: number): V3 => { const k = key(t, [10.95, 12.95], [0, 1], (x) => x); return [-0.9 + k * 2.75, 0, -1.35 - k * 0.9]; };
const orbit = (a: number, r: number, y: number, c: V3): V3 => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];
const desk: V3 = [0, 0.85, -0.5];
const face = (head: V3, dir: [number, number], d: number, dy = -0.12, side = 0): V3 => [head[0] + dir[0] * d - dir[1] * side, head[1] + dy, head[2] + dir[1] * d + dir[0] * side];
const RDD: [number, number] = [-0.86, -0.5];
const ROB_O: V3 = [0.15, 1.13, 0.75], RICH_O: V3 = [0, 1.24, -1.25], ROB_S: V3 = [-1.2, 1.13, -2.0];

const SHOTS: Shot[] = [
  { t0: 0, set: { k: "store", s: dust }, a: L(face(RD_HEAD, RDD, 2.1, -0.2, 0.2), RD_HEAD, 46), b: L(face(RD_HEAD, RDD, 1.75, -0.12, 0.15), RD_HEAD, 44) },
  { t0: 1.45, set: { k: "store", s: dust }, a: L([3.0, 1.8, -0.15], [-0.9, 1.0, -2.3], 52), b: L([2.85, 1.7, -0.35], [-0.9, 1.0, -2.3], 48) },
  { t0: 3.25, set: { k: "store", s: dust }, a: L(face(RD_HEAD, RDD, 1.5, -0.05), RD_HEAD, 40), b: L(face(RD_HEAD, RDD, 1.2, -0.02), RD_HEAD, 38) },
  { t0: 4.95, set: { k: "store", s: dust }, a: L([-2.6, 1.45, 0.9], [-0.9, 1.1, -2.3], 62), b: L([-2.3, 1.35, 0.5], [-0.9, 1.1, -2.3], 58) },
  { t0: 7.0, set: { k: "store", s: { ...dust, dime: 7.1 } }, a: L([1.25, 1.45, -0.1], [1.93, 1.07, -0.75], 44), b: L([1.35, 1.38, -0.2], [1.93, 1.07, -0.75], 40) },
  { t0: 9.15, set: { k: "store", s: { kids: "angry", rich: "counter", richMood: "neutral" } }, a: L(face(ROB_S, [0.34, 0.94], 1.9, 0.05), ROB_S, 46), b: L(face(ROB_S, [0.34, 0.94], 1.45, 0.02), ROB_S, 44) },
  { t0: 10.9, set: { k: "store", s: { kids: "storm" } }, a: L([0, 0, 0], [0, 0, 0], 50), b: L([0, 0, 0], [0, 0, 0], 50),
    dyn: (t) => { const p = robertStormPos(t); return L([p[0] - 0.7, 0.75, p[2] + 1.5], [p[0] + 0.9, 0.95, p[2] - 0.7], 55); } },
  { t0: 12.95, set: { k: "office", s: { robert: "door", richHand: "phone", richLook: [1.5, 1.4, 0.5], minutes: 0 } }, a: L([0.75, 1.2, 2.3], [0, 1.0, -1.2], 50), b: L([0.6, 1.2, 2.0], [0, 1.0, -1.2], 48) },
  { t0: 14.7, set: { k: "office", s: (t) => ({ robert: "door", richHand: "phone", richLook: [1.5, 1.4, 0.5], minutes: key(t, [14.7, 15.6], [0, 4]) }) }, a: L([-0.85, 1.85, -0.4], [-1.0, 2.0, -1.97], 40), b: L([-0.9, 1.9, -0.7], [-1.0, 2.0, -1.97], 36) },
  { t0: 15.6, set: { k: "office", s: (t) => ({ robert: "wait", richHand: "phone", richLook: [1.5, 1.4, 0.5], minutes: key(t, [15.6, 17.7], [4, 60], (x) => x), sun: key(t, [15.6, 17.7], [0, 1]) }) }, a: L([1.7, 2.0, 2.0], [-0.4, 0.9, -0.6], 62), b: L([1.5, 1.9, 1.8], [-0.4, 0.9, -0.6], 60) },
  { t0: 17.75, set: { k: "office", s: { robert: "shout", robertMood: "angry", robertTalk: 1, sun: 1, minutes: 60, richLook: [0.15, 1.1, 0.75] } }, a: L(face(ROB_O, [0, -1], 1.7, -0.05), ROB_O, 46), b: L(face(ROB_O, [0, -1], 1.3, -0.03), ROB_O, 44) },
  { t0: 19.45, set: { k: "office", s: (t) => ({ robert: "front", robertMood: "angry", sun: 1, minutes: 61, richMood: t > 20.2 ? "smile" : "neutral" }) }, a: L(face(RICH_O, [0, 1], 1.75, -0.06, 0.08), RICH_O, 44), b: L(face(RICH_O, [0, 1], 1.35, -0.04, 0.05), RICH_O, 42) },
  { t0: 21.3, set: { k: "office", s: { robert: "front", robertMood: "shock", sun: 1, minutes: 62, richMood: "smile", richTalk: 1 } }, a: L([0.55, 1.25, 1.45], [0, 1.15, -1.25], 46), b: L([0.45, 1.22, 1.25], [0, 1.15, -1.25], 44) },
  { t0: 23.2, set: { k: "wheels" }, a: L([4.6, 1.9, 4.6], [0, 1.2, -1], 50), b: L([3.7, 1.6, 3.7], [0, 1.2, -1], 48), post: { sat: -0.75, bloom: 0.5 } },
  { t0: 25.8, set: { k: "office", s: { robert: "front", robertMood: "shock", sun: 1, minutes: 63, richMood: "smirk" } }, a: L(face(ROB_O, [0, -1], 2.9, 0), ROB_O, 24), b: L(face(ROB_O, [0, -1], 1.15, 0), ROB_O, 58) },
  { t0: 27.5, set: { k: "office", s: { robert: "front", robertMood: "shock", sun: 1, minutes: 64, richMood: "smirk", richTalk: 1, richLean: 0.32, richHand: "point" } }, a: L([-0.4, 0.92, 0.25], [0, 1.3, -1.25], 50), b: L([-0.32, 0.95, 0.05], [0, 1.32, -1.25], 48) },
  { t0: 30.2, set: { k: "office", s: { robert: "front", robertMood: "neutral", sun: 1, minutes: 65, spin: true } }, a: L([0.05, 2.1, 0.2], [0, 0.8, -0.4], 44), b: L([0.03, 1.75, 0.05], [0, 0.8, -0.35], 42) },
  { t0: 32.0, set: { k: "office", s: (t) => ({ robert: "front", robertMood: t > 33.5 ? "shock" : "neutral", mike: true, mikeMood: "shock", sun: 1, minutes: 66, richMood: "smirk", richTalk: 1, richHand: "push", money: t > 34.29 ? 3 : t > 33.57 ? 2 : t > 32.37 ? 1 : 0 }) }, a: L([0.55, 1.35, 1.35], [0, 0.9, -0.6], 46), b: L([0.45, 1.3, 1.15], [0, 0.9, -0.6], 44) },
  { t0: 34.85, set: { k: "office", s: { robert: "front", robertMood: "shock", mike: true, mikeMood: "shock", sun: 1, minutes: 66, money: 3 } }, a: L(face(ROB_O, [0, -1], 1.5, -0.05, 0.1), ROB_O, 44), b: L(face(ROB_O, [0, -1], 1.2, -0.03, 0.08), ROB_O, 42) },
  { t0: 35.6, set: { k: "office", s: { robert: "front", robertMood: "shock", mike: true, mikeMood: "shock", sun: 1, minutes: 67, money: 4, richMood: "smirk", richHand: "push" } }, a: L([0, 0, 0], [0, 0, 0], 40), b: L([0, 0, 0], [0, 0, 0], 40),
    dyn: (t) => L(orbit(key(t, [35.6, 41.2], [0.9, -0.4], (x) => x), 1.35, 1.35, desk), [0, 0.85, -0.45], 42) },
  { t0: 41.2, set: { k: "office", s: (t) => ({ robert: "front", robertMood: t > 42.0 ? "smirk" : "neutral", mike: true, mikeMood: "smile", sun: 1, minutes: 68, money: 4, shakeNo: t > 41.9 && t < 42.9 ? 1 : 0 }) }, a: L([-0.15, 1.15, -0.8], [-0.15, 1.05, 0.8], 50), b: L([-0.15, 1.12, -0.55], [-0.15, 1.05, 0.8], 48) },
  { t0: 43.3, set: { k: "store", s: { night: true, manager: true } }, a: L([-2.4, 1.45, 2.7], [0.8, 1.0, 1.2], 50), b: L([-1.3, 1.3, 2.6], [0.8, 1.0, 1.2], 46) },
  { t0: 46.95, set: { k: "store", s: { night: true, manager: true } }, a: L([1.2, 1.45, 3.0], [0.75, 1.15, 1.35], 46), b: L([1.1, 1.4, 2.7], [0.75, 1.15, 1.35], 44) },
  { t0: 49.4, set: { k: "store", s: { night: true, manager: true } }, a: L([2.2, 1.35, 2.7], [1.45, 0.5, 1.45], 46), b: L([2.05, 1.25, 2.45], [1.45, 0.5, 1.45], 44) },
  { t0: 51.5, set: { k: "store", s: { night: true, manager: false, boys: "look" } }, a: L([1.3, 0.7, 0.45], [1.3, 0.95, 2.2], 54), b: L([1.3, 0.72, 0.7], [1.3, 0.97, 2.2], 52) },
  { t0: 54.6, set: { k: "basement", jar: (t) => key(t, [54.6, 62], [8, 30]) }, a: L([1.9, 1.55, 2.25], [-0.3, 1.0, -1.0], 62), b: L([1.4, 1.45, 1.75], [-0.3, 1.0, -1.0], 58) },
  { t0: 58.5, set: { k: "basement", jar: (t) => key(t, [54.6, 62], [8, 30]) }, a: L([1.25, 1.2, 0.55], [0.9, 0.85, -1.1], 46), b: L([1.2, 1.15, 0.4], [0.9, 0.85, -1.1], 44) },
  { t0: 60.0, set: { k: "basement", jar: (t) => key(t, [54.6, 62], [8, 30]) }, a: L([-0.2, 1.05, 2.2], [-0.55, 0.6, 0.6], 46), b: L([-0.25, 1.0, 1.95], [-0.55, 0.6, 0.6], 42) },
  { t0: 62.0, set: { k: "basement", jar: (t) => key(t, [62, 65.5], [30, 60]), glow: 0.4 }, a: L([1.75, 1.25, 0.35], [1.15, 0.9, -0.6], 46), b: L([1.65, 1.2, 0.2], [1.15, 0.9, -0.6], 42) },
  { t0: 65.6, set: { k: "wheels" }, a: L([2.3, 1.35, 3.3], [0, 1.2, 0], 46), b: L([2.0, 1.3, 2.9], [0, 1.2, 0], 44), post: { sat: -0.8, bloom: 0.5 } },
  { t0: 67.3, set: { k: "basement", jar: 60, glow: 1, fly: true }, a: L([2.0, 1.3, 0.8], [1.15, 0.95, -0.6], 52), b: L([1.85, 1.25, 0.6], [1.15, 0.95, -0.6], 50), post: { bloom: 1.4 } },
  { t0: 69.4, set: { k: "store", s: dust }, a: L(face(RD_HEAD, RDD, 2.4, -0.2, 0.2), RD_HEAD, 48), b: L(face(RD_HEAD, RDD, 1.25, -0.04), RD_HEAD, 40) },
];
const END = 73.5;
const shotIdx = (t: number) => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; return i; };
const camAt = (t: number): Cam & { i: number } => {
  const i = shotIdx(t), s = SHOTS[i];
  const t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : END;
  if (s.dyn) return { ...s.dyn(t), i };
  const k = key(t, [s.t0, t1], [0, 1], (x) => x * (2 - x) * 0.5 + x * 0.5);
  const l3 = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const pos = l3(s.a.pos, s.b.pos);
  pos[0] += shake(t * 0.8, 0.006, 3); pos[1] += shake(t * 0.8, 0.006, 7);
  return { pos, look: l3(s.a.look, s.b.look), fov: s.a.fov + (s.b.fov - s.a.fov) * k, i };
};
export const CUTS_RS = SHOTS.map((s) => s.t0).filter((x) => x > 0);

const World: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const s = SHOTS[c.i].set;
  const post = SHOTS[c.i].post ?? {};
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={c.fov} />
      {s.k === "store" && <Store t={t} s={s.s} />}
      {s.k === "office" && <Office t={t} s={typeof s.s === "function" ? s.s(t) : s.s} />}
      {s.k === "basement" && <Basement t={t} jar={typeof s.jar === "function" ? s.jar(t) : s.jar} glow={s.glow} coinsFly={s.fly} />}
      {s.k === "wheels" && <Wheels t={t} />}
      <Post bloom={post.bloom ?? 0.95} sat={post.sat ?? 0.1} />
    </>
  );
};

/* ================= ОВЕРЛЕИ ================= */
type Word = { w: string; s: number; e: number };
const WORDS: Word[][] = (wordsData as { words: Word[] }[]).map((l) => l.words.map((w) => ({ ...w, s: w.s + 0.1, e: w.e + 0.1 })));
const HOT = /^(free|purpose|ten|cents|snapped|quit|wait|hour|greedy|cheating|angry|stuck|forever|worse|nothing|test|dollar|dollars|five|fortune|no|missed|comic|trash|business|library|minute|nine|thirty|money|them|millionaire|1956)/i;
const Captions: React.FC<{ t: number }> = ({ t }) => {
  // текущая строка → куски по 3 слова
  let chunk: Word[] | null = null;
  for (const line of WORDS) {
    for (let i = 0; i < line.length; i += 3) {
      const g = line.slice(i, i + 3);
      const end = (line[i + 3]?.s ?? g[g.length - 1].e + 0.35);
      if (t >= g[0].s - 0.02 && t < end) chunk = g;
    }
  }
  if (!chunk) return null;
  const pop = spring({ frame: Math.round((t - chunk[0].s) * 60), fps: 60, config: { damping: 12, stiffness: 260 } });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1230, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 30px", transform: `scale(${0.8 + 0.2 * pop})` }}>
      {chunk.map((w, i) => {
        const active = t >= w.s && t < w.e + 0.15;
        const hot = HOT.test(w.w.replace(/[^a-z0-9]/gi, ""));
        const k = active ? spring({ frame: Math.round((t - w.s) * 60), fps: 60, config: { damping: 10, stiffness: 300 } }) : 0;
        return (
          <span key={i} style={{
            fontFamily: "Brico", fontWeight: 800, fontSize: 86, lineHeight: 1.1, textTransform: "uppercase",
            color: active ? (hot ? "#ff5a4a" : "#ffd54a") : "#ffffff", WebkitTextStroke: "11px #0a0a0a", paintOrder: "stroke fill",
            transform: `scale(${1 + 0.14 * k}) rotate(${active ? -2 : 0}deg)`, display: "inline-block", textShadow: "0 8px 0 #0a0a0a, 0 14px 24px rgba(0,0,0,0.6)",
          }}>{w.w}</span>
        );
      })}
    </div>
  );
};

const Panel: React.FC<{ t: number; a: number; b: number; children: React.ReactNode; y?: number }> = ({ t, a, b, children, y = 420 }) => {
  if (t < a || t > b) return null;
  const k = spring({ frame: Math.round((t - a) * 60), fps: 60, config: { damping: 13, stiffness: 200 } });
  const o = 1 - key(t, [b - 0.2, b], [0, 1]);
  return <div style={{ position: "absolute", left: 60, right: 60, top: y, transform: `translateY(${(1 - k) * 80}px) scale(${0.9 + 0.1 * k})`, opacity: o * Math.min(1, k * 1.5) }}>{children}</div>;
};
const box: React.CSSProperties = { background: "rgba(10,14,12,0.86)", border: `3px solid ${C.yellow}`, borderRadius: 28, padding: "28px 34px", textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" };
const mono: React.CSSProperties = { fontFamily: "SpaceMono", fontWeight: 700, letterSpacing: "0.18em", color: "#d8d0b8" };

const Overlays: React.FC<{ t: number }> = ({ t }) => {
  const o: React.ReactNode[] = [];
  const T = (k: string, y: number, words: Parameters<typeof TextLine>[0]["words"], outAt?: number) => o.push(<TextLine key={k} t={t} x={540} y={y} seed={k.length * 7 + y} words={words} outAt={outAt} />);
  // хук
  if (t < 4.95) {
    T("h1", 330, [small("A", 0.25, 56), big("MILLIONAIRE", 0.29, 104, C.gold, C.goldExt)], 3.2);
    T("h2", 450, [big("2 KIDS ×", 1.4, 84, C.cream, C.creamExt), big("$0", 2.6, 110, C.red, C.redExt, true)], 3.2);
    T("h3", 390, [big("ON PURPOSE.", 3.77, 120, C.red, C.redExt, true)]);
  }
  if (t >= 4.95 && t < 9.15) {
    T("sat", 360, [small("every", 5.0, 52), big("SATURDAY", 5.2, 96, C.cream, C.creamExt)], 6.9);
    if (t > 7.0) o.push(<Panel key="wage" t={t} a={7.7} b={9.15} y={360}><div style={box}><div style={{ ...mono, fontSize: 28 }}>THE WAGE</div><div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 150, color: C.yellow, lineHeight: 1 }}>10¢<span style={{ fontSize: 60 }}>/hr</span></div></div></Panel>);
  }
  if (t >= 9.15 && t < 12.95) {
    T("3w", 360, [big("3 WEEKS", 9.45, 100, C.cream, C.creamExt)], 10.8);
    T("quit", 380, [big("I QUIT.", 12.05, 130, C.red, C.redExt, true)]);
  }
  if (t >= 12.95 && t < 17.75) {
    T("ign", 360, [small("rich dad made him", 13.1, 50), big("WAIT", 13.9, 120, C.gold, C.goldExt, true)], 15.5);
    if (t >= 15.6) {
      const m = Math.floor(key(t, [15.6, 17.6], [0, 60], (x) => x)), sec = Math.floor((key(t, [15.6, 17.6], [0, 3600], (x) => x)) % 60);
      o.push(<div key="timer" style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ ...mono, fontSize: 34 }}>WAITING</div>
        <div style={{ fontFamily: "SpaceMono", fontWeight: 700, fontSize: 170, color: m >= 60 ? C.red : C.yellow, textShadow: "0 0 40px rgba(255,200,60,0.5), 0 10px 0 #000" }}>{String(m).padStart(2, "0")}:{String(sec).padStart(2, "0")}</div>
      </div>);
    }
  }
  if (t >= 17.75 && t < 19.45) T("gr", 380, [big("GREEDY!", 17.95, 150, C.red, C.redExt, true)]);
  if (t >= 19.45 && t < 23.2) T("sm", 360, [small("he just", 19.9, 52), big("SMILED", 20.3, 120, C.gold, C.goldExt, true)], 21.2);
  if (t >= 21.3 && t < 23.2) T("ang", 380, [small("most people never get", 21.8, 48), big("ANGRY", 22.6, 120, C.red, C.redExt)]);
  if (t >= 23.2 && t < 25.8) T("stk", 380, [big("STUCK", 23.6, 140, "#cfd8e8", "#5a6478"), small("forever", 24.4, 64)]);
  if (t >= 25.8 && t < 27.5) T("wr", 380, [small("then he made it", 26.0, 52), big("WORSE", 26.55, 130, C.red, C.redExt, true)]);
  if (t >= 27.5 && t < 30.2) { T("fn", 360, [small("you work for", 28.4, 54)]); if (t > 28.95) o.push(<Stamp key="z" t={t} at={28.97} x={540} y={520} text="$0.00" size={150} />); }
  if (t >= 30.2 && t < 32.0) T("ts", 380, [small("then came", 30.4, 56), big("THE TEST", 30.95, 130, C.gold, C.goldExt, true)]);
  if (t >= 32.0 && t < 38.3) {
    const offers: [number, string][] = [[32.37, "25¢"], [33.57, "$1"], [34.29, "$2"], [35.65, "$5"]];
    let cur = -1; offers.forEach(([a], i) => { if (t >= a) cur = i; });
    if (cur >= 0) {
      const [a, v] = offers[cur]; const k = spring({ frame: Math.round((t - a) * 60), fps: 60, config: { damping: 9, stiffness: 220 } });
      const five = cur === 3;
      o.push(<div key={"of" + cur} style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", transform: `scale(${(five ? 1.25 : 1) * (0.4 + 0.6 * k)})` }}>
        <div style={{ ...mono, fontSize: 32, color: five ? C.gold : "#d8d0b8" }}>{five ? "FINAL OFFER" : `OFFER #${cur + 1}`}</div>
        <div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: five ? 230 : 190, lineHeight: 1, color: five ? C.gold : C.cream, textShadow: five ? `0 0 ${40 + 20 * Math.sin(t * 8)}px rgba(255,200,60,0.85), 0 12px 0 ${C.goldExt}` : `0 10px 0 ${C.creamExt}, 0 20px 30px rgba(0,0,0,0.6)` }}>{v}<span style={{ fontSize: 80 }}>/hr</span></div>
      </div>);
      offers.slice(0, cur).forEach(([, pv], i) => o.push(<div key={"x" + i} style={{ position: "absolute", top: 640, left: 180 + i * 250, fontFamily: "Brico", fontWeight: 800, fontSize: 64, color: "#9aa4ae", textDecoration: "line-through", textDecorationColor: C.red, textDecorationThickness: 8 }}>{pv}</div>));
    }
  }
  if (t >= 38.3 && t < 41.2) o.push(<Panel key="inf" t={t} a={38.4} b={41.2} y={330}><div style={box}>
    <div style={{ ...mono, fontSize: 30 }}>IN 1956</div>
    <div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 120, color: C.gold, lineHeight: 1.05 }}>$5/hr</div>
    <div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 52, color: C.cream }}>≈ ${Math.round(key(t, [39.2, 40.4], [5, 58]))}/hr today</div>
    <div style={{ ...mono, fontSize: 22, marginTop: 10, color: "#9aa4ae" }}>US CPI · 1956 → 2025 ≈ ×11.5</div>
  </div></Panel>);
  if (t >= 41.2 && t < 43.3) { T("nb", 330, [small("and the boys said", 41.3, 52)]); if (t > 42.05) o.push(<Stamp key="no" t={t} at={42.1} x={540} y={560} text="NO." size={230} rot={-6} />); }
  if (t >= 43.3 && t < 46.95) T("ms", 360, [small("they saw what everyone", 44.6, 46), big("MISSED", 45.95, 130, C.gold, C.goldExt, true)]);
  if (t >= 46.95 && t < 51.5) T("tr", 360, [small("tearing covers off", 47.6, 50), big("COMICS", 48.75, 120, C.cream, C.creamExt, true)], 50.0);
  if (t >= 49.9 && t < 51.5) T("aw", 380, [big("→ TRASH", 50.1, 120, C.red, C.redExt, true)]);
  if (t >= 51.5 && t < 54.6) {
    const k = spring({ frame: Math.round((t - 52.0) * 60), fps: 60, config: { damping: 8, stiffness: 160 } });
    if (t > 52.0) o.push(<div key="bulb" style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontSize: 200, transform: `scale(${k})`, filter: `drop-shadow(0 0 ${30 + 20 * Math.sin(t * 9)}px rgba(255,220,100,0.95))` }}>💡</div>);
    T("tb", 620, [big("TRASH", 52.9, 96, "#9aa4ae", "#4a525c"), small("→", 53.3, 80), big("BUSINESS", 53.85, 96, C.gold, C.goldExt, true)]);
  }
  if (t >= 54.6 && t < 58.5) T("cl", 360, [big("COMIC LIBRARY", 54.9, 104, C.mint, C.mintExt, true)]);
  if (t >= 56.8 && t < 58.5) T("pr", 480, [big("10¢", 56.95, 90, C.gold, C.goldExt), small("for 2 hours", 57.4, 52)]);
  if (t >= 58.5 && t < 62.0) T("zr", 360, [big("0 HOURS", 60.0, 110, C.green, C.greenExt, true), small("worked", 60.8, 56)]);
  if (t >= 62.0 && t < 65.6) {
    const g = key(t, [62.4, 63.6], [0, 1]);
    o.push(<Panel key="bars" t={t} a={62.05} b={65.6} y={300}><div style={{ ...box, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 70, height: 560 }}>
      <div style={{ textAlign: "center" }}><div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 48, color: "#9aa4ae" }}>$0.30</div><div style={{ width: 150, height: 14, background: "#6c7480", borderRadius: 8 }} /><div style={{ ...mono, fontSize: 22, marginTop: 10 }}>STORE / WK</div></div>
      <div style={{ textAlign: "center" }}><div style={{ fontFamily: "Brico", fontWeight: 800, fontSize: 64, color: C.gold }}>${(9.5 * g).toFixed(2)}</div><div style={{ width: 150, height: 14 + 380 * g, background: `linear-gradient(${C.gold}, #c98f1c)`, borderRadius: 8, boxShadow: "0 0 40px rgba(255,200,60,0.5)" }} /><div style={{ ...mono, fontSize: 22, marginTop: 10, color: C.gold }}>LIBRARY / WK</div></div>
    </div></Panel>);
    if (t > 63.8) o.push(<Stamp key="x30" t={t} at={63.86} x={760} y={420} text="×30" size={130} color={C.green} rot={10} />);
  }
  if (t >= 65.6 && t < 67.3) T("pw", 360, [small("the poor work for", 65.7, 54), big("MONEY", 66.75, 120, "#cfd8e8", "#5a6478")]);
  if (t >= 67.3 && t < 69.4) T("rw", 340, [small("the rich make", 67.4, 54), big("MONEY WORK", 67.9, 104, C.gold, C.goldExt, true)]);
  if (t >= 69.4) T("lp", 360, [small("that's why he paid them", 69.5, 48), big("$0", 71.6, 160, C.red, C.redExt, true)]);
  return <>{o}</>;
};

/* ================= ШРИФТЫ И ЗВУК ================= */
const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const list: [string, string, string][] = [["Brico", "bricolage-grotesque-latin-800-normal.woff2", "800"], ["Brico", "bricolage-grotesque-latin-600-normal.woff2", "600"], ["SpaceMono", "space-mono-latin-700-normal.woff2", "700"]];
    Promise.all(list.map(([f, file, w]) => new FontFace(f, `url(${staticFile("fonts/" + file)})`, { weight: w }).load().then((ff) => { document.fonts.add(ff); }))).then(() => { setReady(true); continueRender(h); });
  }, [h]);
  return ready;
};
type VLine = { start: number; fileStart: number; dur: number; file: string };
const LINES = (voice as { RS: VLine[] }).RS;
const Sound: React.FC = () => {
  const inVoice = (s: number) => LINES.some((l) => s > l.start - 0.1 && s < l.start + l.dur + 0.1);
  return (
    <>
      <Audio src={staticFile("audio/RS/bed.wav")} volume={(f) => (inVoice(f / 60) ? 0.42 : 0.75)} />
      <Audio src={staticFile("audio/RS/sfx.wav")} volume={0.95} />
      {LINES.map((l, i) => <Sequence key={i} from={Math.max(0, Math.round(l.fileStart * 60))} layout="none"><Audio src={staticFile(`audio/RS/${l.file}`)} volume={1.2} /></Sequence>)}
    </>
  );
};
export const PUNCH = [...CUTS_RS, 32.37, 33.57, 34.29, 35.65, 42.1, 28.97, 63.86, 17.95];

export const RichShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 60;
  const fonts = useFonts();
  const last = Math.max(0, ...PUNCH.filter((c) => c <= t));
  const punch = last > 0 ? key(t, [last, last + 0.28], [1.06, 1]) : key(t, [0, 0.45], [1.15, 1]);
  const shk = (t > 17.75 && t < 19.4 ? 6 : 0) + (t > 28.97 && t < 29.3 ? 14 : 0) + (t > 42.1 && t < 42.45 ? 16 : 0);
  const flash = Math.max(key(t, [28.97, 29.25], [0.35, 0]) * (t >= 28.97 ? 1 : 0), key(t, [42.1, 42.4], [0.3, 0]) * (t >= 42.1 ? 1 : 0), key(t, [35.65, 36.1], [0.35, 0]) * (t >= 35.65 ? 1 : 0));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 83) * shk}px,${Math.cos(t * 71) * shk}px) scale(${punch})` }}>
        {fonts && (
          <ThreeCanvas width={width} height={height} shadows gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}>
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: t > 35 && t < 37 ? "#ffd26a" : "#ff2a2a", opacity: flash, mixBlendMode: "screen" }} />}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.45) 100%)" }} />
      {fonts && <><Overlays t={t} /><Captions t={t} /></>}
      <Sound />
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [END - 0.15, END], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
    </AbsoluteFill>
  );
};
