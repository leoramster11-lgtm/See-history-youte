import React from "react";
import { Box, Limb, Voxels, Vox } from "../remake/voxel";
import { makeHead } from "../remake/voxel";
import { makeHeadP } from "../books/people";
import { noise1 } from "../lib/util";

type V3 = [number, number, number];
export type Mood = "neutral" | "angry" | "smile" | "shock" | "sad" | "happy" | "smirk";

/* ---------- Лицо: глаза (моргание + взгляд), брови, рот (речь + эмоция) ---------- */
const Face: React.FC<{ t: number; seed: number; mood: Mood; talk: number; gx: number; gy: number; eyeY: number; browY: number; mouthY: number; browZ?: number }> = ({ t, seed, mood, talk, gx, gy, eyeY, browY, mouthY, browZ = 0.172 }) => {
  const v = 0.03, z = 0.168, cx = -0.015;
  const ph = (t + seed * 1.37) % 3.3;
  const blink = ph < 0.11 ? 0.15 : mood === "shock" ? 1.2 : mood === "angry" ? 0.75 : mood === "happy" ? 0.55 : 1;
  const ex = Math.max(-1, Math.min(1, gx)) * 0.013, ey = Math.max(-1, Math.min(1, gy)) * 0.012;
  const eyes = [-0.09, 0.06];
  const open = talk > 0 ? talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 17 + seed) * noise1(t * 9, seed))) : 0;
  const browRot = mood === "angry" ? 0.42 : mood === "sad" ? -0.35 : mood === "smirk" ? 0.12 : 0;
  const browLift = mood === "shock" ? 0.035 : mood === "sad" ? 0.01 : mood === "angry" ? -0.012 : 0;
  const mc = "#5a1d1a";
  const mY = mouthY * v;
  let mouth: React.ReactNode;
  if (mood === "smile" || mood === "happy") {
    const h = 0.02 + open * 0.03 + (mood === "happy" ? 0.02 : 0);
    mouth = (<>
      <Box p={[cx, mY - h / 2 + 0.01, z]} s={[0.07, h, 0.01]} c={mc} cast={false} />
      {mood === "happy" && <Box p={[cx, mY + 0.004, z + 0.002]} s={[0.06, 0.01, 0.01]} c="#ffffff" cast={false} />}
      <Box p={[cx - 0.045, mY + 0.014, z]} s={[0.022, 0.022, 0.01]} c={mc} cast={false} />
      <Box p={[cx + 0.045, mY + 0.014, z]} s={[0.022, 0.022, 0.01]} c={mc} cast={false} />
    </>);
  } else if (mood === "smirk") {
    mouth = (<>
      <Box p={[cx, mY, z]} s={[0.06, 0.018 + open * 0.03, 0.01]} c={mc} cast={false} />
      <Box p={[cx + 0.04, mY + 0.014, z]} s={[0.022, 0.02, 0.01]} c={mc} cast={false} />
    </>);
  } else if (mood === "shock") {
    mouth = <Box p={[cx, mY - 0.01, z]} s={[0.045, 0.05 + open * 0.02, 0.01]} c={mc} cast={false} />;
  } else if (mood === "angry") {
    const h = 0.026 + open * 0.05;
    mouth = (<>
      <Box p={[cx, mY - h / 2 + 0.012, z]} s={[0.085, h, 0.01]} c={mc} cast={false} />
      <Box p={[cx, mY + 0.006, z + 0.002]} s={[0.07, 0.009, 0.01]} c="#ffffff" cast={false} />
    </>);
  } else if (mood === "sad") {
    mouth = (<>
      <Box p={[cx, mY, z]} s={[0.05, 0.018 + open * 0.03, 0.01]} c={mc} cast={false} />
      <Box p={[cx - 0.035, mY - 0.014, z]} s={[0.02, 0.018, 0.01]} c={mc} cast={false} />
      <Box p={[cx + 0.035, mY - 0.014, z]} s={[0.02, 0.018, 0.01]} c={mc} cast={false} />
    </>);
  } else {
    mouth = <Box p={[cx, mY - open * 0.018, z]} s={[0.06, 0.02 + open * 0.035, 0.01]} c={mc} cast={false} />;
  }
  return (
    <group>
      {eyes.map((x, i) => (
        <group key={i} position={[x + ex, eyeY * v + ey, z]} scale={[1, blink, 1]}>
          <Box p={[0, 0, 0]} s={[0.034, 0.064, 0.01]} c="#120c0a" cast={false} />
          <Box p={[i ? -0.008 : 0.008, 0.016, 0.006]} s={[0.011, 0.013, 0.004]} c="#ffffff" cast={false} />
        </group>
      ))}
      {eyes.map((x, i) => (
        <Box key={"b" + i} p={[x, browY * v + browLift, browZ]} r={[0, 0, (i ? 1 : -1) * browRot]} s={[0.095, 0.024, 0.012]} c="#2a1d17" cast={false} />
      ))}
      {mouth}
    </group>
  );
};

/* ---------- Актёр: тело, поза, взгляд, эмоции ---------- */
export type ActorProps = {
  t: number; seed?: number; head: Vox[]; headCfg?: { eyeY?: number; browY?: number; mouthY?: number; browZ?: number; size?: number };
  shirt: string; pants: string; jacket?: string; tie?: string; apron?: string; dress?: string; skin?: string; shoes?: string;
  pos: V3; rotY?: number; scale?: number; walk?: number; walkAmt?: number; sit?: number;
  handL?: V3; handR?: V3; look?: V3; mood?: Mood; talk?: number; lean?: number; shake?: number;
  hold?: React.ReactNode; holdL?: React.ReactNode; headTilt?: number;
};
const elbowOf = (s: V3, h: V3, sd: number): V3 => [(s[0] + h[0]) / 2 + sd * 0.08, (s[1] + h[1]) / 2 - 0.08, (s[2] + h[2]) / 2 - 0.06];

export const Actor: React.FC<ActorProps> = (p) => {
  const t = p.t, seed = p.seed ?? 1, sc = p.scale ?? 1, rotY = p.rotY ?? 0;
  const skin = p.skin ?? "#f1c6a3";
  const wa = p.walkAmt ?? (p.walk !== undefined ? 1 : 0);
  const w = p.walk ?? 0;
  const sw = Math.sin(w) * wa;
  const sit = p.sit ?? 0;
  const breathe = Math.sin(t * 2.1 + seed) * 0.006;
  const sway = Math.sin(t * 0.9 + seed * 2) * 0.012 * (1 - wa);
  const bob = Math.abs(Math.cos(w)) * 0.035 * wa;
  const drop = sit * 0.36;
  const body = p.jacket ?? p.dress ?? p.shirt;
  const sL: V3 = [0.21, 1.3, 0], sR: V3 = [-0.21, 1.3, 0];
  const hL: V3 = p.handL ?? [0.25, 0.84 + sit * 0.1, 0.05 - sw * 0.2];
  const hR: V3 = p.handR ?? [-0.25, 0.84 + sit * 0.1, 0.05 + sw * 0.2];
  // взгляд: голова поворачивается к цели, остаток — глазами
  let hy = 0, hp = 0, gx = 0, gy = 0;
  const headH = (1.36 + 0.18 - drop) * sc;
  if (p.look) {
    const dx = p.look[0] - p.pos[0], dz = p.look[2] - p.pos[2], dy = p.look[1] - (p.pos[1] + headH);
    let yaw = Math.atan2(dx, dz) - rotY; while (yaw > Math.PI) yaw -= Math.PI * 2; while (yaw < -Math.PI) yaw += Math.PI * 2;
    const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
    hy = Math.max(-1.0, Math.min(1.0, yaw * 0.8)); hp = Math.max(-0.45, Math.min(0.45, pitch * 0.75));
    gx = Math.max(-1, Math.min(1, (yaw - hy) / 0.3)); gy = Math.max(-1, Math.min(1, -(pitch - hp) / 0.25));
  }
  const jit = p.shake ? [Math.sin(t * 61) * 0.01 * p.shake, Math.cos(t * 53) * 0.008 * p.shake] : [0, 0];
  const hc = p.headCfg ?? {};
  return (
    <group position={p.pos} rotation={[0, rotY, 0]} scale={sc}>
      {/* ноги */}
      {([1, -1] as const).map((sd) => {
        if (sit > 0.5) {
          const hip: V3 = [sd * 0.09, 0.45, 0.02], knee: V3 = [sd * 0.1, 0.47, 0.42], foot: V3 = [sd * 0.11, 0.05, 0.46];
          return (<group key={sd}>
            <Limb a={hip} b={knee} w={0.13} c={p.pants} ext={0.05} /><Limb a={knee} b={foot} w={0.12} c={p.pants} ext={0.03} />
            <Box p={[foot[0], 0.03, foot[2] + 0.04]} s={[0.13, 0.07, 0.24]} c={p.shoes ?? "#1a1a1d"} />
          </group>);
        }
        const ph = sd * sw;
        const hip: V3 = [sd * 0.09, 0.8 + bob, 0], knee: V3 = [sd * 0.095, 0.43 + bob + Math.max(0, ph) * 0.05, ph * 0.12 + Math.max(0, ph) * 0.06], foot: V3 = [sd * 0.1, 0.06 + Math.max(0, ph) * 0.07, ph * 0.24];
        return (<group key={sd}>
          <Limb a={hip} b={knee} w={0.13} c={p.dress && sd ? p.pants : p.pants} ext={0.03} /><Limb a={knee} b={foot} w={0.12} c={p.pants} ext={0.03} />
          <Box p={[foot[0], foot[1] - 0.03, foot[2] + 0.04]} s={[0.13, 0.07, 0.24]} c={p.shoes ?? "#1a1a1d"} />
        </group>);
      })}
      {/* верх тела */}
      <group position={[0, bob - drop, 0]} rotation={[p.lean ?? 0, sw * 0.08, sway]}>
        <Box p={[0, 0.84, 0]} s={[0.36, 0.1, 0.24]} c={p.pants} />
        {p.dress && <Box p={[0, 0.78, 0]} s={[0.44, 0.3, 0.3]} c={p.dress} />}
        <Box p={[0, 0.9, 0]} s={[0.37, 0.035, 0.245]} c="#2a1d17" />
        <Box p={[0, 1.07, 0]} s={[0.38, 0.5 + breathe, 0.24 + breathe]} c={body} />
        {p.jacket && <Box p={[0, 1.12, 0.122]} s={[0.12, 0.38, 0.005]} c={p.shirt} cast={false} />}
        {p.tie && <Box p={[0, 1.1, 0.128]} s={[0.05, 0.32, 0.008]} c={p.tie} cast={false} />}
        {p.apron && <Box p={[0, 0.95, 0.125]} s={[0.3, 0.55, 0.01]} c={p.apron} cast={false} />}
        <Box p={[0, 1.33, 0]} s={[0.26, 0.05, 0.2]} c={p.shirt} />
        <Box p={[0, 1.36, 0]} s={[0.12, 0.06, 0.12]} c={skin} />
        {/* руки */}
        {[[sL, hL, 1], [sR, hR, -1]].map(([s, h, sd], i) => {
          const e = elbowOf(s as V3, h as V3, sd as number);
          return (<group key={i}>
            <Limb a={s as V3} b={e} w={0.1} c={body} ext={0.04} />
            <Limb a={e} b={h as V3} w={0.095} c={body} />
            <Box p={h as V3} s={[0.08, 0.08, 0.08]} c={skin} />
          </group>);
        })}
        {p.hold && <group position={hR}>{p.hold}</group>}
        {p.holdL && <group position={hL}>{p.holdL}</group>}
        {/* голова */}
        <group position={[jit[0], 1.38 + jit[1], 0]} rotation={[hp, hy, p.headTilt ?? 0]}>
          <Voxels vox={p.head} size={hc.size ?? 0.03} />
          <Face t={t} seed={seed} mood={p.mood ?? "neutral"} talk={p.talk ?? 0} gx={gx} gy={gy}
            eyeY={hc.eyeY ?? 5.5} browY={hc.browY ?? 8} mouthY={hc.mouthY ?? 2.5} browZ={hc.browZ} />
        </group>
      </group>
    </group>
  );
};

/* ---------- Каст ---------- */
export const CAST = {
  robert: { head: makeHead(false), headCfg: { browY: 7.6, browZ: 0.19, size: 0.03 }, shirt: "#2f6d8c", pants: "#2a2930", shoes: "#3a2a20" },
  mike: { head: makeHeadP({ hair: ["#1c1a1a", "#272323", "#141212"], style: "spiky", noFace: true }), shirt: "#c4562b", pants: "#2d3b52", shoes: "#2a2a2a" },
  rich: { head: makeHeadP({ hair: ["#9a9692", "#b3afa9", "#85817c"], style: "slick", skin: "#e4b08a", mustache: "#6f6a66", noFace: true }), headCfg: { mouthY: 1.8 }, skin: "#e4b08a", shirt: "#f4e3c2", jacket: "#7a4a22", pants: "#2e2620", tie: "#8c2a2a", shoes: "#2a1a10" },
  manager: { head: makeHeadP({ hair: ["#5a3a22", "#6a4a2a"], style: "bald", noFace: true }), shirt: "#d9d4c8", apron: "#f2efe6", pants: "#3a3a40" },
  sister: { head: makeHeadP({ hair: ["#7a3a1a", "#8a4a22", "#6a3014"], style: "pigtails", noFace: true }), shirt: "#f2c2d0", dress: "#d9607a", pants: "#f1c6a3", shoes: "#a03050" },
  kidA: { head: makeHeadP({ hair: ["#d9b26a", "#c9a25a"], style: "neat", noFace: true }), shirt: "#4d9a5a", pants: "#3a3a5a" },
  kidB: { head: makeHeadP({ hair: ["#2a1a10", "#3a2414"], style: "spiky", skin: "#b07850", noFace: true }), skin: "#b07850", shirt: "#e0b030", pants: "#2a3a4a" },
  worker: { head: makeHeadP({ hair: ["#5a5a5a", "#4a4a4a"], style: "neat", noFace: true }), shirt: "#9aa0a8", jacket: "#5a6068", pants: "#3a3e44", tie: "#3a3e44" },
};
