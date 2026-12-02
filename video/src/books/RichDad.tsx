import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig } from "../three/world";
import { key, shake, smooth } from "../lib/util";
import { Books, Coin, CoinHero, Empire, Garage, House, Shop, Split, Wheel, Bg } from "./sets";
import {
  Banned, Brain, Bubble, C, Callout, Chip, PocketInfo, RatGraph, Stamp, TextLine, Wage, WorkInfo, big, small, stampShake,
} from "./overlays";
import voice from "../data/voiceRD.json";

type V3 = [number, number, number];
const W = 1920, H = 1080;
export const RD_DURATION = 3954;

/* ================= ШОТЫ ================= */
type SetId = "garage" | "shopVisit" | "shopWork" | "empire" | "empireHero" | "split" | "info" | "books" | "house" | "wheel" | "finger" | "coin";
type K = { t: number; pos: V3; look: V3; fov: number };
type Shot = { set: SetId; t0: number; t1: number; keys: K[] };
const orbit = (a: number, r: number, y: number, c: V3): V3 => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];
const SHOTS: Shot[] = [
  { set: "garage", t0: 0, t1: 1.6, keys: [{ t: 0, pos: [0.5, 1.0, 0.5], look: [0.02, 0.96, 0.04], fov: 34 }, { t: 1.6, pos: [0.4, 0.99, 0.4], look: [0.02, 0.96, 0.04], fov: 31 }] },
  { set: "garage", t0: 1.6, t1: 3.8, keys: [{ t: 1.6, pos: [0.95, 1.4, 1.65], look: [-0.05, 1.0, -0.2], fov: 40 }, { t: 3.8, pos: [0.8, 1.33, 1.42], look: [-0.05, 1.0, -0.2], fov: 39 }] },
  { set: "garage", t0: 3.8, t1: 5.05, keys: [{ t: 3.8, pos: [0.88, 1.1, 0.66], look: [0.6, 0.92, 0.2], fov: 32 }, { t: 5.05, pos: [0.78, 1.05, 0.55], look: [0.6, 0.92, 0.2], fov: 28 }] },
  { set: "garage", t0: 5.05, t1: 10.0, keys: [{ t: 5.05, pos: [-1.1, 1.55, 1.6], look: [0.1, 0.95, -0.1], fov: 42 }, { t: 10.0, pos: [0.5, 1.6, 1.95], look: [0.1, 0.95, -0.1], fov: 42 }] },
  { set: "garage", t0: 10.0, t1: 13.1, keys: [{ t: 10.0, pos: [0.45, 1.3, 0.95], look: [-1.1, 1.05, -2.0], fov: 46 }, { t: 13.1, pos: [0.35, 1.22, 0.8], look: [-1.1, 1.05, -2.0], fov: 44 }] },
  { set: "garage", t0: 13.1, t1: 14.8, keys: [{ t: 13.1, pos: [-0.98, 1.3, -1.8], look: [-0.15, 1.12, -0.55], fov: 36 }, { t: 14.8, pos: [-0.84, 1.27, -1.6], look: [-0.15, 1.12, -0.55], fov: 35 }] },
  { set: "shopVisit", t0: 14.8, t1: 18.7, keys: [{ t: 14.8, pos: [-0.9, 1.5, 2.0], look: [1.4, 1.2, -0.8], fov: 42 }, { t: 18.7, pos: [-0.4, 1.45, 1.6], look: [1.4, 1.25, -0.8], fov: 40 }] },
  { set: "empire", t0: 18.7, t1: 22.2, keys: [{ t: 18.7, pos: [0, 0.75, 3.3], look: [0, 1.2, 0], fov: 42 }, { t: 22.2, pos: [0.4, 1.6, 4.4], look: [0, 1.4, 0], fov: 44 }] },
  { set: "empireHero", t0: 22.2, t1: 24.6, keys: [{ t: 22.2, pos: [0.7, 0.55, 1.9], look: [0, 1.45, 0], fov: 40 }, { t: 24.6, pos: [0.45, 0.65, 1.55], look: [0, 1.5, 0], fov: 40 }] },
  { set: "split", t0: 24.6, t1: 37.15, keys: [
    { t: 24.6, pos: [-1.25, 1.45, 1.6], look: [-1.25, 1.3, -1.0], fov: 40 }, { t: 29.45, pos: [-1.15, 1.42, 1.2], look: [-1.2, 1.3, -1.0], fov: 40 },
    { t: 29.85, pos: [1.15, 1.45, 1.5], look: [1.25, 1.3, -1.0], fov: 40 }, { t: 33.35, pos: [1.25, 1.42, 1.2], look: [1.2, 1.3, -1.0], fov: 40 },
    { t: 33.9, pos: [0, 1.6, 3.7], look: [0, 1.25, -1.0], fov: 46 }, { t: 37.15, pos: [0, 1.55, 3.3], look: [0, 1.25, -1.0], fov: 46 }] },
  { set: "shopWork", t0: 37.15, t1: 41.0, keys: [{ t: 37.15, pos: [1.1, 1.35, -0.4], look: [-0.8, 1.0, -2.1], fov: 44 }, { t: 41.0, pos: [0.9, 1.3, -0.65], look: [-0.8, 1.0, -2.1], fov: 42 }] },
  { set: "info", t0: 41.0, t1: 44.6, keys: [{ t: 41.0, pos: [0, 1, 3], look: [0, 1, 0], fov: 40 }, { t: 44.6, pos: [0, 1, 3], look: [0, 1, 0], fov: 40 }] },
  { set: "books", t0: 44.6, t1: 47.75, keys: [{ t: 44.6, pos: orbit(-0.6, 2.3, 1.25, [0, 0, 0]), look: [0, 0.95, 0], fov: 40 }, { t: 47.75, pos: orbit(0.35, 2.0, 1.15, [0, 0, 0]), look: [0, 0.95, 0], fov: 40 }] },
  { set: "info", t0: 47.75, t1: 51.65, keys: [{ t: 47.75, pos: [0, 1, 3], look: [0, 1, 0], fov: 40 }, { t: 51.65, pos: [0, 1, 3], look: [0, 1, 0], fov: 40 }] },
  { set: "house", t0: 51.65, t1: 54.85, keys: [{ t: 51.65, pos: orbit(0.7, 4.4, 2.1, [0, 0, 0]), look: [0, 0.75, 0], fov: 38 }, { t: 54.85, pos: orbit(-0.05, 3.8, 1.8, [0, 0, 0]), look: [0, 0.75, 0], fov: 38 }] },
  { set: "wheel", t0: 54.85, t1: 58.0, keys: [{ t: 54.85, pos: [2.6, 1.6, 3.4], look: [0.9, 1.2, 0], fov: 42 }, { t: 58.0, pos: [1.9, 1.45, 2.7], look: [0.8, 1.2, 0], fov: 42 }] },
  { set: "finger", t0: 58.0, t1: 61.4, keys: [{ t: 58.0, pos: [0.4, 1.5, 1.4], look: [0, 1.55, 0], fov: 38 }, { t: 61.4, pos: [0.3, 1.55, 1.1], look: [0, 1.6, 0], fov: 38 }] },
  { set: "coin", t0: 61.4, t1: 66, keys: [{ t: 61.4, pos: [0, 1.0, 2.7], look: [0, 1.0, 0], fov: 40 }, { t: 66, pos: [0, 1.0, 2.2], look: [0, 1.0, 0], fov: 40 }] },
];
const shotAt = (t: number) => SHOTS.find((s) => t >= s.t0 && t < s.t1) ?? SHOTS[SHOTS.length - 1];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const camAt = (t: number) => {
  const s = shotAt(t);
  let i = 0; while (i < s.keys.length - 2 && t > s.keys[i + 1].t) i++;
  const a = s.keys[i], b = s.keys[i + 1] ?? a;
  const lin = s.keys.length === 2;
  const k = b.t === a.t ? 0 : key(t, [a.t, b.t], [0, 1], lin ? (x) => x : smooth);
  const pos = lerp3(a.pos, b.pos, k), look = lerp3(a.look, b.look, k);
  pos[0] += shake(t * 0.7, 0.007, 3); pos[1] += shake(t * 0.7, 0.007, 7);
  return { pos, look, fov: a.fov + (b.fov - a.fov) * k, shot: s };
};
const projCam = new THREE.PerspectiveCamera(40, W / H, 0.05, 100);
const proj = (t: number, p: V3) => {
  const c = camAt(t);
  projCam.fov = c.fov; projCam.position.set(...c.pos); projCam.lookAt(...c.look); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(projCam);
  return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
};

/* ================= 3D-СЦЕНА ================= */
const World: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const set = c.shot.set;
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={c.fov} />
      {set === "garage" && <Garage t={t} />}
      {set === "shopVisit" && <Shop t={t} mode="visit" />}
      {set === "shopWork" && <Shop t={t} mode="work" />}
      {set === "empire" && <Empire t={t} t0={19.2} />}
      {set === "empireHero" && <Empire t={t} t0={0} raise={false} />}
      {set === "finger" && <Empire t={t} t0={0} raise={false} finger={key(t, [58.4, 58.9], [0, 1])} />}
      {set === "split" && <Split t={t} />}
      {set === "books" && <Books t={t} t0={44.6} />}
      {set === "house" && <House t={t} t0={51.65} />}
      {set === "wheel" && <Wheel t={t} />}
      {set === "coin" && <CoinHero t={t} t0={61.4} />}
      {set === "info" && <><Bg color="#0f1714" /><ambientLight intensity={1} />{Array.from({ length: 14 }, (_, i) => <Coin key={i} p={[Math.sin(i * 2.1) * 2.4, 2.6 - ((t * 0.35 + i * 0.37) % 3.4), -2 - (i % 4)]} r={[t * 2 + i, i, 0]} s={2} gold />)}</>}
    </>
  );
};

/* ================= ОВЕРЛЕИ ================= */
const Overlays: React.FC<{ t: number }> = ({ t }) => {
  const set = shotAt(t).set;
  const out: React.ReactNode[] = [];
  const P = (p: V3) => proj(t, p);
  // ---- Гараж
  if (t < 13.1) {
    out.push(<TextLine key="age" t={t} y={300} x={1400} seed={1} outAt={1.5} words={[big("AGE 9", 0.35, 120, C.gold, C.goldExt, true)]} />);
    out.push(<TextLine key="own" t={t} y={150} seed={2} outAt={3.7} words={[small("making his own", 1.75, 44)]} />);
    out.push(<TextLine key="money" t={t} y={235} seed={3} outAt={3.7} words={[big("MONEY", 2.6, 130, C.gold, C.goldExt)]} />);
    out.push(<TextLine key="lit" t={t} y={200} seed={4} outAt={5.0} words={[big("LITERALLY.", 3.85, 140, C.cream, C.creamExt, true)]} />);
    if (t > 3.8 && t < 5.05) [[3.9, 1180, 520], [4.15, 1420, 640], [4.4, 1250, 760], [4.6, 1500, 470]].forEach(([at, x, y], i) =>
      out.push(<Chip key={"c" + i} t={t} at={at} x={x} y={y - (t - at) * 60} text="+5¢" color={C.gold} size={38} />));
    if (t > 5.05 && t < 10.0) {
      const a = P([0.62, 0.92, -0.17]), b = P([0.38, 0.935, 0.06]), c = P([0.6, 0.98, 0.2]);
      out.push(<Callout key="k1" t={t} at={5.15} x={a.x} y={a.y} dx={120} dy={-200} label="TOOTHPASTE TUBES" sub="MELTED · LEAD" />);
      out.push(<Callout key="k2" t={t} at={6.87} x={b.x} y={b.y} dx={-160} dy={-240} label="PLASTER MOLD" sub="DIY MINT" />);
      out.push(<Callout key="k3" t={t} at={8.02} x={c.x} y={c.y} dx={150} dy={140} label="NICKELS" sub={`x${Math.floor(6 + key(t, [0.4, 9.8], [0, 62], (x) => x))} · 5¢ EACH`} />);
    }
    if (t > 11.0) { const d = P([-1.3, 2.25, -1.9]); out.push(<Chip key="dad" t={t} at={11.1} x={d.x} y={d.y} text="DAD" color={C.cream} size={34} />); }
  }
  // ---- Штамп «подделка»
  if (t >= 13.1 && t < 14.8) {
    out.push(<Stamp key="cf" t={t} at={13.2} x={960} y={250} text="COUNTERFEIT" size={140} />);
    out.push(<Chip key="fake" t={t} at={13.75} x={960} y={930} text="= FAKE MONEY · ILLEGAL" color={C.red} size={34} />);
  }
  // ---- Магазин и «империя»
  if (set === "shopVisit") {
    out.push(<TextLine key="sf" t={t} y={170} seed={5} outAt={18.5} words={[small("a", 15.9, 46), big("SECOND FATHER", 16.0, 110, C.mint, C.mintExt)]} />);
    const h = P([2.1, 2.1, -0.8]);
    out.push(<Chip key="bf" t={t} at={17.25} x={h.x} y={h.y} text="BEST FRIEND'S DAD" color={C.yellow} size={30} />);
  }
  if (set === "empire") {
    out.push(<Chip key="gr" t={t} at={18.85} x={480} y={300} text="✕ NEVER FINISHED 8TH GRADE" color={C.red} size={32} out={20.4} />);
    out.push(<TextLine key="emp" t={t} y={170} seed={6} words={[small("building an", 20.6, 46), big("EMPIRE", 21.3, 130, C.gold, C.goldExt)]} />);
    out.push(<Chip key="s1" t={t} at={20.5} x={360} y={560} text="STORES" color={C.gold} size={34} icon="🏪" />);
    out.push(<Chip key="s2" t={t} at={20.85} x={1560} y={520} text="RESTAURANTS" color={C.gold} size={34} icon="🍽" />);
    out.push(<Chip key="s3" t={t} at={21.2} x={1450} y={780} text="REAL ESTATE" color={C.gold} size={34} icon="🏢" />);
  }
  if (set === "empireHero") {
    out.push(<TextLine key="cal" t={t} y={140} seed={7} words={[small("Robert called him", 22.3, 44)]} />);
    out.push(<TextLine key="rd" t={t} y={250} seed={8} words={[big("RICH DAD", 23.4, 180, C.gold, C.goldExt, true)]} />);
  }
  // ---- Две комнаты
  if (set === "split") {
    const pd = P([-1.2, 2.05, -1.0]), rd = P([1.2, 2.05, -1.0]);
    out.push(<Chip key="pd" t={t} at={24.85} x={pd.x} y={pd.y - 40} text="POOR DAD" color="#a9c8ff" size={36} out={29.45} />);
    if (t < 29.45) {
      out.push(<Chip key="phd" t={t} at={25.9} x={pd.x - 330} y={pd.y + 160} text="🎓 PhD" color="#a9c8ff" size={34} />);
      out.push(<Chip key="prof" t={t} at={26.5} x={pd.x + 330} y={pd.y + 230} text="PROFESSOR" color="#a9c8ff" size={34} />);
    }
    out.push(<Bubble key="b1" t={t} at={28.45} x={pd.x + 190} y={pd.y - 40} text="I can't afford it." out={29.45} />);
    if (t >= 29.85 && t < 33.4) {
      out.push(<Chip key="rdt" t={t} at={29.9} x={rd.x} y={rd.y - 40} text="RICH DAD" color={C.gold} size={36} />);
      out.push(<Bubble key="b2" t={t} at={29.9} x={rd.x - 380} y={rd.y - 140} text="I can't afford it." banned={30.4} out={32.0} tail="right" />);
      if (t < 32.0) out.push(<Banned key="ban" t={t} at={30.75} x={rd.x - 380} y={rd.y - 200} r={95} />);
      out.push(<Bubble key="b3" t={t} at={32.2} x={rd.x + 200} y={rd.y - 40} text="How can I afford it?" tone="gold" />);
    }
    if (t >= 33.4) {
      out.push(<Brain key="br1" t={t} at={33.55} x={pd.x} y={pd.y - 150} on={false} />);
      out.push(<Brain key="br2" t={t} at={35.3} x={rd.x} y={rd.y - 150} on />);
      out.push(<TextLine key="vs" t={t} y={960} seed={9} words={[small("shuts down", 33.9, 40)]} x={pd.x} />);
      out.push(<TextLine key="vs2" t={t} y={960} seed={10} words={[small("forced to work", 35.6, 40)]} x={rd.x} />);
    }
  }
  // ---- Работа за 10 центов
  if (set === "shopWork") {
    out.push(<Wage key="wage" t={t} at={38.4} zeroAt={39.95} x={1420} y={300} />);
    out.push(<TextLine key="hired" t={t} y={140} x={560} seed={11} words={[small("hired the boys", 37.35, 44)]} outAt={40.7} />);
    out.push(<TextLine key="nothing" t={t} y={880} x={560} seed={12} words={[big("for NOTHING.", 40.0, 96, C.red, C.redExt, true)]} />);
  }
  if (set === "info" && t < 44.6) {
    out.push(<TextLine key="p1" t={t} y={150} seed={13} words={[small("The poor work for", 41.15, 54), big("money.", 41.75, 72, C.cream, C.creamExt)]} />);
    out.push(<TextLine key="p2" t={t} y={250} seed={14} words={[small("The rich make money", 42.6, 54), big("work for them.", 43.3, 72, C.gold, C.goldExt)]} />);
    out.push(<WorkInfo key="wi" t={t} t0={41.15} t1={42.6} />);
  }
  if (set === "books") {
    out.push(<TextLine key="rule" t={t} y={140} seed={15} words={[small("the rule that sold", 45.0, 46)]} />);
    out.push(<TextLine key="mil" t={t} y={235} seed={16} words={[big("MILLIONS", 46.35, 130, C.gold, C.goldExt, true), small("of copies", 46.9, 46)]} />);
  }
  if (set === "info" && t >= 47.75) {
    out.push(<TextLine key="r1" t={t} y={150} seed={17} words={[small("RULE", 47.8, 40), big("#1", 47.9, 80, C.gold, C.goldExt)]} />);
    out.push(<PocketInfo key="pi" t={t} tIn={47.85} tOut={49.95} />);
  }
  if (set === "house") {
    out.push(<TextLine key="yh" t={t} y={170} seed={18} outAt={53.3} words={[big("YOUR HOUSE?", 51.8, 120, C.cream, C.creamExt, true)]} />);
    out.push(<Chip key="m1" t={t} at={52.35} x={420} y={620} text="MORTGAGE −$" color={C.red} size={34} />);
    out.push(<Chip key="m2" t={t} at={52.7} x={1500} y={560} text="TAXES −$" color={C.red} size={34} />);
    out.push(<Chip key="m3" t={t} at={53.0} x={1380} y={820} text="REPAIRS −$" color={C.red} size={34} />);
    out.push(<Stamp key="lb" t={t} at={53.5} x={960} y={300} text="LIABILITY" size={130} />);
  }
  if (set === "wheel") {
    out.push(<Chip key="e1" t={t} at={54.95} x={360} y={260} text="EARN MORE ↑" color={C.green} size={36} />);
    out.push(<Chip key="e2" t={t} at={55.45} x={380} y={360} text="SPEND MORE ↑" color={C.red} size={36} />);
    out.push(<Chip key="e3" t={t} at={56.1} x={340} y={460} text="REPEAT ↻" color={C.cream} size={36} />);
    out.push(<RatGraph key="rg" t={t} t0={55.0} x={1240} y={300} />);
    out.push(<TextLine key="rr" t={t} y={900} seed={19} words={[small("the", 56.7, 50), big("RAT RACE", 56.9, 140, C.red, C.redExt, true)]} />);
  }
  if (set === "finger") {
    out.push(<TextLine key="bb" t={t} y={150} seed={20} words={[small("before you buy anything", 58.05, 46)]} />);
    out.push(<TextLine key="q" t={t} y={900} seed={21} words={[small("ask", 59.55, 50), big("ONE QUESTION", 60.1, 110, C.gold, C.goldExt, true)]} />);
  }
  if (set === "coin") {
    out.push(<TextLine key="as" t={t} y={220} seed={22} words={[small("Is this an", 61.55, 50), big("ASSET", 62.1, 160, C.green, C.greenExt, true)]} />);
    out.push(<TextLine key="lb2" t={t} y={880} seed={23} words={[small("or a", 62.92, 50), big("LIABILITY?", 63.4, 150, C.red, C.redExt, true)]} />);
  }
  return <>{out}</>;
};

/* ================= ШРИФТЫ, ЗВУК ================= */
const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const list: [string, string, string][] = [
      ["Brico", "bricolage-grotesque-latin-800-normal.woff2", "800"],
      ["Brico", "bricolage-grotesque-latin-600-normal.woff2", "600"],
      ["SpaceMono", "space-mono-latin-700-normal.woff2", "700"],
    ];
    Promise.all(list.map(([f, file, w]) => new FontFace(f, `url(${staticFile("fonts/" + file)})`, { weight: w }).load().then((ff) => { document.fonts.add(ff); })))
      .then(() => { setReady(true); continueRender(h); });
  }, [h]);
  return ready;
};
type VLine = { start: number; fileStart: number; dur: number; file: string };
const LINES = (voice as { RD: VLine[] }).RD;
const Sound: React.FC = () => {
  const inVoice = (s: number) => LINES.some((l) => s > l.start - 0.1 && s < l.start + l.dur + 0.1);
  return (
    <>
      <Audio src={staticFile("audio/RD/bed.wav")} volume={(f) => (inVoice(f / 60) ? 0.5 : 0.85)} />
      <Audio src={staticFile("audio/RD/sfx.wav")} volume={0.9} />
      {LINES.map((l, i) => (
        <Sequence key={i} from={Math.round(l.fileStart * 60)} layout="none">
          <Audio src={staticFile(`audio/RD/${l.file}`)} volume={1.15} />
        </Sequence>
      ))}
    </>
  );
};
export const CUTS = SHOTS.map((s) => s.t0).filter((x) => x > 0);

/* ================= КОМПОЗИЦИЯ ================= */
export const RichDad: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 60;
  const fonts = useFonts();
  // удар-зум на каждой склейке
  const lastCut = Math.max(0, ...CUTS.filter((c) => c <= t));
  const punch = lastCut > 0 ? key(t, [lastCut, lastCut + 0.3], [1.05, 1]) : key(t, [0, 0.5], [1.12, 1]);
  const sh = stampShake(t, [13.2, 53.5]);
  const redFlash = Math.max(key(t, [13.2, 13.5], [0.35, 0]) * (t >= 13.2 ? 1 : 0), key(t, [53.5, 53.8], [0.25, 0]) * (t >= 53.5 ? 1 : 0));
  return (
    <AbsoluteFill style={{ background: "#0b0f0e" }}>
      <AbsoluteFill style={{ transform: `translate(${sh.x}px,${sh.y}px) scale(${punch})` }}>
        {fonts && (
          <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)" }} />
      {redFlash > 0 && <AbsoluteFill style={{ background: "#ff2a2a", opacity: redFlash, mixBlendMode: "screen" }} />}
      <AbsoluteFill style={{ transform: `translate(${sh.x * 0.6}px,${sh.y * 0.6}px)` }}>{fonts && <Overlays t={t} />}</AbsoluteFill>
      <Sound />
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [65.5, 65.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
    </AbsoluteFill>
  );
};
