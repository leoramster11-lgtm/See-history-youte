import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { CameraRig } from "../three/world";
import { key, rng, shake, smooth } from "../lib/util";
import { Box, Limb, Voxels, makeCritter, makeHead, makeShade, makeSkull } from "./voxel";
import { drawGrid, drawLabel, drawLogo, drawQuality, drawSlop, drawSteam } from "./screens";
import voiceR from "../data/voiceR.json";

type V3 = [number, number, number];
type Mode = "normal" | "edge" | "xray";
const W = 1920, H = 1080;

/* ================= ТАЙМИНГ (секунды) ================= */
const T = {
  titleEnd: 0.6, xray1: 0.6, edge: 0.72, xray2: 1.02, normal: 1.18,
  swingA: 3.35, swingB: 4.15,
  leftOn: 3.95, rightOn: 6.85, logo: 8.25, end: 10.83,
};
const modeAt = (t: number): Mode => (t >= T.xray1 && t < T.edge) || (t >= T.xray2 && t < T.normal) ? "xray" : t >= T.edge && t < T.xray2 ? "edge" : "normal";

/* ================= КАМЕРА ================= */
const camAt = (t: number) => {
  const A0: V3 = [0.12, 1.2, 1.28], A1: V3 = [0.02, 1.16, 1.12], LA: V3 = [-0.78, 0.98, -0.5];
  const B0: V3 = [1.08, 1.45, 2.12], B1: V3 = [1.2, 1.38, 1.8], LB0: V3 = [1.16, 1.26, -1.8], LB1: V3 = [1.2, 1.3, -1.8];
  const a = key(t, [0, T.swingA], [0, 1], (x) => x);
  const s = key(t, [T.swingA, T.swingB], [0, 1], smooth);
  const b = key(t, [T.swingB, T.end], [0, 1], (x) => x);
  const lerp = (p: V3, q: V3, k: number): V3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  const pA = lerp(A0, A1, a), pB = lerp(B0, B1, b), lB = lerp(LB0, LB1, b);
  // дуга при перелёте: камера слегка уходит назад
  const arc = Math.sin(Math.PI * s) * 0.35;
  const pos = lerp(pA, pB, s); pos[2] += arc;
  const look = lerp(LA, lB, s);
  const hs = 0.006;
  pos[0] += shake(t * 0.6, hs, 3); pos[1] += shake(t * 0.6, hs, 7);
  const fov = 42 - 2 * s;
  return { pos, look, fov };
};

/* проекция 3D-точки на экран (для 3D-текста) */
const projCam = new THREE.PerspectiveCamera(40, W / H, 0.05, 100);
const project = (t: number, p: V3) => {
  const c = camAt(t);
  projCam.fov = c.fov; projCam.position.set(...c.pos); projCam.lookAt(...c.look); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = new THREE.Vector3(...p);
  const dist = v.distanceTo(projCam.position);
  v.project(projCam);
  return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, scale: 3.95 / dist * (40 / c.fov) };
};

/* ================= ШРИФТЫ ================= */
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

/* ================= CANVAS-ТЕКСТУРА ================= */
const useCanvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const { tex, ctx } = useMemo(() => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { tex: t, ctx: c.getContext("2d")! };
  }, [w, h]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => { draw(ctx); tex.needsUpdate = true; }, deps);
  return tex;
};

/* ================= РЕЖИМЫ РЕНДЕРА: контур / рентген ================= */
const makeFxMat = (xray: boolean) => new THREE.ShaderMaterial({
  uniforms: {},
  vertexShader: `varying vec2 vUv;
    void main(){ vUv=uv; vec4 p=vec4(position,1.0);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p; }`,
  fragmentShader: `varying vec2 vUv;
    void main(){
      vec2 d=fwidth(vUv)*1.6;
      vec2 a=smoothstep(vec2(0.0),d,vUv)*smoothstep(vec2(0.0),d,1.0-vUv);
      float line=1.0-min(a.x,a.y);
      ${xray
        ? "vec3 fill=vec3(0.80,1.0,1.0); vec3 edge=vec3(0.10,0.62,0.66); gl_FragColor=vec4(mix(fill,edge,line),1.0);"
        : "vec3 edge=vec3(0.36,0.95,0.97); gl_FragColor=vec4(edge*line,1.0);"}
    }`,
});
const ModeFX: React.FC<{ mode: Mode }> = ({ mode }) => {
  const scene = useThree((s) => s.scene);
  const mats = useMemo(() => ({ edge: makeFxMat(false), xray: makeFxMat(true) }), []);
  scene.overrideMaterial = mode === "normal" ? null : mats[mode];
  scene.background = new THREE.Color(mode === "edge" ? "#000000" : mode === "xray" ? "#5ef0f2" : "#141b1f");
  return null;
};

/* ================= ПЕРСОНАЖ ================= */
const HEAD = makeHead();
const SKULL = makeSkull();
const CRITTER = makeCritter();
const SHADE = makeShade();

const sipAt = (t: number) =>
  key(t, [1.55, 2.05, 2.75, 3.2], [0, 1, 1, 0]) + key(t, [4.9, 5.35, 6.2, 6.6], [0, 0.85, 0.85, 0]);

const Character: React.FC<{ t: number; skeleton?: boolean; mode: Mode; fontsReady: boolean }> = ({ t, skeleton, mode }) => {
  const sip = sipAt(t);
  const breathe = Math.sin(t * 2.2) * 0.006;
  const coat = "#3a3237", coat2 = "#2e282c", pants = "#2a2930", skin = "#f1c6a3";
  // рука с кружкой
  const shoulderL: V3 = [0.17, 0.34 + breathe, -0.05];
  const handRest: V3 = [0.13, 0.27, 0.19], handSip: V3 = [0.07, 0.39, 0.16];
  const hand: V3 = [handRest[0] + (handSip[0] - handRest[0]) * sip, handRest[1] + (handSip[1] - handRest[1]) * sip, handRest[2] + (handSip[2] - handRest[2]) * sip];
  const elbowL: V3 = [0.23, 0.15 + sip * 0.06, 0.04 + sip * 0.02];
  const shoulderR: V3 = [-0.17, 0.34 + breathe, -0.05], elbowR: V3 = [-0.26, 0.13, 0.0], handR: V3 = [-0.27, 0.11, 0.2];
  const headTilt = -0.12 * sip + Math.sin(t * 1.1) * 0.02;
  const headYaw = 0.22 + Math.sin(t * 0.7) * 0.04;
  const bone = "#04262a";
  const legs = (b: boolean) => ([-1, 1] as const).map((sd) => {
    const hip: V3 = [sd * 0.08, 0.06, 0.0], knee: V3 = [sd * 0.09 + (sd > 0 ? 0.02 : 0), 0.08, 0.34], foot: V3 = [sd * 0.1, -0.42, 0.4];
    return (
      <group key={sd}>
        <Limb a={hip} b={knee} w={b ? 0.04 : 0.13} c={b ? bone : pants} ext={b ? 0 : 0.06} />
        <Limb a={knee} b={foot} w={b ? 0.035 : 0.12} c={b ? bone : pants} ext={b ? 0 : 0.04} />
        {!b && <Box p={[foot[0], foot[1] - 0.02, foot[2] + 0.04]} s={[0.12, 0.07, 0.22]} c="#18171b" />}
      </group>
    );
  });
  if (skeleton) {
    return (
      <group>
        <Box p={[0, 0.22, -0.06]} s={[0.04, 0.34, 0.04]} c={bone} />
        {[0.24, 0.29, 0.34].map((y, i) => <Box key={i} p={[0, y, -0.03]} s={[0.24 - i * 0.02, 0.025, 0.14]} c={bone} />)}
        <Box p={[0, 0.06, -0.04]} s={[0.22, 0.06, 0.1]} c={bone} />
        <Limb a={shoulderL} b={elbowL} w={0.035} c={bone} /><Limb a={elbowL} b={hand} w={0.03} c={bone} />
        <Limb a={shoulderR} b={elbowR} w={0.035} c={bone} /><Limb a={elbowR} b={handR} w={0.03} c={bone} />
        {legs(true)}
        <group position={[0, 0.44, -0.04]} rotation={[headTilt, headYaw, 0]}>
          <Voxels vox={SKULL} size={0.03} position={[0, 0, 0]} />
        </group>
      </group>
    );
  }
  return (
    <group>
      {/* торс-пальто */}
      <Box p={[0, 0.2, -0.05]} s={[0.32, 0.34 + breathe * 2, 0.21]} c={coat} />
      <Box p={[0, 0.03, -0.02]} s={[0.3, 0.1, 0.26]} c={coat2} />
      <Box p={[0, 0.38, -0.03]} s={[0.24, 0.05, 0.18]} c="#4a3f44" />
      <Box p={[0.06, 0.25, 0.062]} s={[0.05, 0.22, 0.01]} c="#2a2428" />
      {legs(false)}
      {/* рука на подлокотнике */}
      <Limb a={shoulderR} b={elbowR} w={0.1} c={coat} ext={0.04} />
      <Limb a={elbowR} b={handR} w={0.09} c={coat} />
      <Box p={[handR[0], handR[1], handR[2] + 0.05]} s={[0.07, 0.06, 0.07]} c={skin} />
      {/* рука с кружкой */}
      <Limb a={shoulderL} b={elbowL} w={0.1} c={coat} ext={0.04} />
      <Limb a={elbowL} b={hand} w={0.09} c={coat} />
      <Box p={[hand[0], hand[1] + 0.01, hand[2] + 0.02]} s={[0.07, 0.07, 0.07]} c={skin} />
      <group position={[hand[0] - 0.03, hand[1] + 0.05, hand[2] + 0.06]} rotation={[sip * 0.25, 0, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.042, 0.038, 0.09, 24]} /><meshStandardMaterial color="#f4f1ea" roughness={0.35} /></mesh>
        <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.037, 24]} /><meshStandardMaterial color="#3a1f12" roughness={0.2} /></mesh>
        <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.022, 0.007, 8, 16]} /><meshStandardMaterial color="#f4f1ea" roughness={0.35} /></mesh>
        {mode === "normal" && <Steam t={t} />}
      </group>
      {/* голова */}
      <group position={[0, 0.43, -0.04]} rotation={[headTilt, headYaw, 0]}>
        <Voxels vox={HEAD} size={0.028} />
      </group>
    </group>
  );
};

const Steam: React.FC<{ t: number }> = ({ t }) => {
  const tex = useCanvasTex(128, 256, (ctx) => drawSteam(ctx, 128, 256, t), [t]);
  return (
    <mesh position={[0, 0.2, 0]} rotation={[0, -0.25, 0]} renderOrder={5}>
      <planeGeometry args={[0.16, 0.32]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/* ================= КРЕСЛО, ЛАМПА ================= */
const Armchair: React.FC = () => {
  const o = "#c4562b", o2 = "#d9693a", top = "#e9894f", wood = "#7a4a2a";
  return (
    <group>
      <Box p={[0, 0.4, 0]} s={[0.72, 0.16, 0.64]} c={o} />
      <Box p={[0, 0.49, 0.03]} s={[0.58, 0.04, 0.56]} c={o2} />
      <Box p={[0, 0.8, -0.27]} s={[0.72, 0.62, 0.14]} c={o} />
      <Box p={[0, 0.78, -0.19]} s={[0.56, 0.48, 0.04]} c={o2} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <Box p={[sd * 0.35, 0.55, 0.0]} s={[0.13, 0.22, 0.64]} c={o} />
          <Box p={[sd * 0.35, 0.675, 0.0]} s={[0.15, 0.04, 0.66]} c={top} />
        </group>
      ))}
      {[[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]].map(([x, z], i) => (
        <Box key={i} p={[x, 0.16, z]} s={[0.05, 0.32, 0.05]} c={wood} r={[z > 0 ? 0.12 : -0.12, 0, 0]} />
      ))}
    </group>
  );
};

const FloorLamp: React.FC<{ mode: Mode }> = ({ mode }) => {
  const glow = useCanvasTex(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,215,150,0.55)"); g.addColorStop(0.4, "rgba(255,190,120,0.18)"); g.addColorStop(1, "rgba(255,180,110,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  }, []);
  return (
    <group>
      <Box p={[0, 0.02, 0]} s={[0.3, 0.04, 0.3]} c="#2a2a2e" />
      <Box p={[0, 0.66, 0]} s={[0.07, 1.26, 0.07]} c="#fff1d6" e="#ffe2b0" ei={1.4} cast={false} />
      <Box p={[0, 1.3, 0]} s={[0.36, 0.05, 0.28]} c="#fff6e2" e="#ffe8c0" ei={2.0} cast={false} />
      <Voxels vox={SHADE} size={0.032} position={[0, 1.34, 0]} />
      <Box p={[0, 1.345, 0.195]} s={[0.47, 0.03, 0.012]} c="#ff8a9a" e="#ff6f86" ei={1.6} cast={false} />
      <pointLight position={[0, 1.15, 0.12]} color="#ffcf8f" intensity={2.6} distance={4.5} decay={1.6} />
      {mode === "normal" && (
        <mesh position={[0, 0.9, 0.05]} renderOrder={4}>
          <planeGeometry args={[1.4, 1.6]} />
          <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ================= СТОЛ, МОНИТОРЫ ================= */
const Screen: React.FC<{ t: number; side: "L" | "R"; fontsReady: boolean }> = ({ t, side, fontsReady }) => {
  const sw = 1024, sh = 576;
  const tex = useCanvasTex(sw, sh, (ctx) => {
    if (side === "L") {
      if (t < T.leftOn) { ctx.fillStyle = "#050607"; ctx.fillRect(0, 0, sw, sh); }
      else if (t < T.logo) drawSlop(ctx, sw, sh, t - T.leftOn);
      else drawLogo(ctx, sw, sh, t - T.logo);
    } else {
      if (t < T.rightOn) { ctx.fillStyle = "#050607"; ctx.fillRect(0, 0, sw, sh); }
      else drawQuality(ctx, sw, sh, t - T.rightOn, key(t, [T.rightOn, T.rightOn + 0.55], [0, 1.08], (x) => x));
    }
    // блик стекла
    const g = ctx.createLinearGradient(0, 0, sw, sh); g.addColorStop(0, "rgba(255,255,255,0.07)"); g.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, sw, sh);
  }, [t, side, fontsReady]);
  return (
    <mesh position={[0, 0, 0.017]}>
      <planeGeometry args={[0.78, 0.44]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const Label: React.FC<{ t: number; on: number; title: string; sub: string; gold: boolean; fontsReady: boolean }> = ({ t, on, title, sub, gold, fontsReady }) => {
  const tex = useCanvasTex(768, 140, (ctx) => drawLabel(ctx, 768, 140, title, sub, gold), [fontsReady]);
  const k = spring({ frame: Math.round((t - on) * 60), fps: 60, config: { damping: 11, stiffness: 170 } });
  if (t < on) return null;
  return (
    <mesh position={[0, 0.36, 0.03]} scale={[k, k, 1]}>
      <planeGeometry args={[0.7, 0.128]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const Monitor: React.FC<{ x: number; t: number; side: "L" | "R"; fontsReady: boolean }> = ({ x, t, side, fontsReady }) => {
  const on = side === "L" ? t >= T.leftOn : t >= T.rightOn;
  return (
    <group position={[x, 1.2, -1.78]}>
      <Box p={[0, 0, 0]} s={[0.82, 0.48, 0.028]} c="#15181b" rough={0.5} />
      <Box p={[0, -0.25, -0.03]} s={[0.06, 0.2, 0.04]} c="#1d2024" />
      <Box p={[0, -0.355, 0.0]} s={[0.26, 0.015, 0.16]} c="#1d2024" />
      <Box p={[0.37, -0.215, 0.016]} s={[0.012, 0.012, 0.004]} c={on ? "#5af0a0" : "#225533"} e={on ? "#5af0a0" : "#000"} ei={2} cast={false} />
      <Screen t={t} side={side} fontsReady={fontsReady} />
      {on && <pointLight position={[0, 0, 0.35]} color={side === "L" ? "#ff5fa0" : "#8fd8ff"} intensity={0.55} distance={1.8} decay={2} />}
      <Label t={t} on={side === "L" ? T.leftOn : T.rightOn} title={side === "L" ? "AI SLOP" : "VIRAL / HIGH QUALITY"}
        sub={side === "L" ? "WITHOUT DIRECTION" : "WITH THE SKILL"} gold={side === "L"} fontsReady={fontsReady} />
    </group>
  );
};

const Desk: React.FC<{ t: number; fontsReady: boolean }> = ({ t, fontsReady }) => {
  const bob = Math.abs(Math.sin(t * 3.1)) * 0.012;
  const look = Math.sin(t * 0.9) * 0.4 + (t > T.rightOn ? 0.5 : 0);
  return (
    <group>
      <Box p={[1.2, 0.76, -1.5]} s={[2.3, 0.05, 0.78]} c="#4a2b22" rough={0.55} />
      <Box p={[1.2, 0.73, -1.13]} s={[2.3, 0.02, 0.02]} c="#3a2019" />
      {[0.15, 2.25].map((x) => (
        <group key={x}>
          <Box p={[x, 0.37, -1.5]} s={[0.06, 0.74, 0.62]} c="#141416" />
          <Box p={[x, 0.02, -1.5]} s={[0.1, 0.04, 0.72]} c="#141416" />
        </group>
      ))}
      <Monitor x={0.72} t={t} side="L" fontsReady={fontsReady} />
      <Monitor x={1.68} t={t} side="R" fontsReady={fontsReady} />
      {[0.72, 1.68].map((x) => (
        <group key={x}>
          <Box p={[x, 0.795, -1.36]} s={[0.42, 0.02, 0.13]} c="#c9ccd1" rough={0.6} />
          {Array.from({ length: 12 }, (_, i) => <Box key={i} p={[x - 0.19 + i * 0.0345, 0.808, -1.36]} s={[0.026, 0.008, 0.1]} c="#e6e8eb" cast={false} />)}
        </group>
      ))}
      <mesh position={[0.95, 0.795, -1.3]} castShadow><cylinderGeometry args={[0.04, 0.045, 0.025, 20]} /><meshStandardMaterial color="#e2553c" roughness={0.4} /></mesh>
      <mesh position={[1.95, 0.795, -1.3]} castShadow><cylinderGeometry args={[0.04, 0.045, 0.025, 20]} /><meshStandardMaterial color="#2bb7a8" roughness={0.4} /></mesh>
      {/* житель стола */}
      <group position={[1.2, 0.785 + bob, -1.3]} rotation={[0, look, 0]} scale={[1, 1 - bob * 2, 1]}>
        <Voxels vox={CRITTER} size={0.022} />
      </group>
    </group>
  );
};

/* ================= КОМНАТА ================= */
const Room: React.FC = () => {
  const grid = useCanvasTex(512, 600, (ctx) => drawGrid(ctx, 512, 600), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 10]} /><meshStandardMaterial color="#2c3a33" roughness={0.92} /></mesh>
      <mesh position={[0, 1.4, -2.2]} receiveShadow><planeGeometry args={[14, 2.8]} /><meshStandardMaterial color="#5d6c63" roughness={0.95} /></mesh>
      <mesh position={[-3.2, 1.4, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#56655c" roughness={0.95} /></mesh>
      <mesh position={[4.2, 1.4, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#56655c" roughness={0.95} /></mesh>
      <Box p={[0, 2.62, -2.05]} s={[14, 0.36, 0.3]} c="#1a2328" cast={false} />
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[14, 10]} /><meshStandardMaterial color="#121a1f" /></mesh>
      <Box p={[0, 0.05, -2.18]} s={[14, 0.1, 0.03]} c="#3b4a42" cast={false} />
      {/* полка с книгами и растением */}
      <Box p={[-0.15, 1.6, -2.1]} s={[1.0, 0.035, 0.18]} c="#6b3f2a" />
      {[["#7a2f33", 0.2], ["#c9b28a", 0.17], ["#3e5a73", 0.22], ["#8a4a2f", 0.19]].map(([c, h], i) => (
        <Box key={i} p={[-0.55 + i * 0.065, 1.62 + (h as number) / 2, -2.1]} s={[0.055, h as number, 0.14]} c={c as string} />
      ))}
      <Box p={[0.15, 1.66, -2.1]} s={[0.1, 0.09, 0.1]} c="#b8aa96" />
      {[[0, 0.06], [-0.04, 0.1], [0.04, 0.12], [0, 0.16]].map(([x, y], i) => (
        <Box key={i} p={[0.15 + x, 1.7 + y, -2.1]} s={[0.05, 0.06, 0.05]} c={i % 2 ? "#3f7a4a" : "#4f9358"} />
      ))}
      {/* доска-сетка */}
      <group position={[3.0, 1.35, -2.17]}>
        <Box p={[0, 0, 0]} s={[1.12, 1.32, 0.04]} c="#6b4a2e" />
        <mesh position={[0, 0, 0.022]}><planeGeometry args={[1.0, 1.2]} /><meshStandardMaterial map={grid} roughness={0.9} /></mesh>
      </group>
    </group>
  );
};

/* ================= СЦЕНА ================= */
const Scene: React.FC<{ t: number; mode: Mode; fontsReady: boolean }> = ({ t, mode, fontsReady }) => {
  const c = camAt(t);
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={c.fov} />
      <ModeFX mode={mode} />
      <ambientLight intensity={0.55} color="#a9c2b8" />
      <hemisphereLight args={["#d4e8de", "#2a332f", 0.55]} />
      <directionalLight position={[2.5, 4.2, 3.2]} intensity={1.35} color="#fff2e2" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-near={0.5} shadow-camera-far={14} />
      <Room />
      <Desk t={t} fontsReady={fontsReady} />
      <group position={[-1.3, 0, 0.05]}><FloorLamp mode={mode} /></group>
      <group position={[-0.58, 0, -0.32]} rotation={[0, 0.6, 0]}>
        <Armchair />
        <group position={[0, 0.5, -0.02]}><Character t={t} mode={mode} fontsReady={fontsReady} /></group>
      </group>
    </>
  );
};

const SkeletonLayer: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const scene = useThree((s) => s.scene);
  scene.background = null;
  return (
    <>
      <CameraRig pos={c.pos} look={c.look} fov={c.fov} />
      <ambientLight intensity={2} />
      <group position={[-0.58, 0, -0.32]} rotation={[0, 0.6, 0]}>
        <group position={[0, 0.5, -0.02]}><Character t={t} skeleton mode="xray" fontsReady /></group>
      </group>
    </>
  );
};

/* ================= 3D-ТЕКСТ ================= */
type Word = { text: string; at: number; size: number; color: string; ext: string; weight?: number; tilt?: boolean };
const Letters: React.FC<{ w: Word; t: number; breakAt?: number; leaveAt?: number; seed: number }> = ({ w, t, breakAt, leaveAt, seed }) => {
  const r = rng(seed);
  const shadows = (ext: string, n: number) => Array.from({ length: n }, (_, i) => `0 ${(i + 1) * 1.6}px 0 ${ext}`).join(",") + ",0 18px 22px rgba(0,0,0,0.35)";
  return (
    <span style={{ display: "inline-block", whiteSpace: "pre" }}>
      {w.text.split("").map((ch, i) => {
        const fr = Math.round((t - w.at) * 60 - i * 1.6);
        const p = fr < 0 ? 0 : spring({ frame: fr, fps: 60, config: { damping: 10, stiffness: 190, mass: 0.8 } });
        const rx = r() - 0.5, ry = r(), rz = r() - 0.5;
        const q = breakAt !== undefined ? key(t, [breakAt + i * 0.008, breakAt + 0.32 + i * 0.008], [0, 1], (x) => x * x) : 0;
        const lv = leaveAt !== undefined ? key(t, [leaveAt, leaveAt + 0.18], [0, 1]) : 0;
        const tilt = w.tilt ? [-4, 5, -3, 6, -4][i % 5] : 0;
        return (
          <span key={i} style={{
            display: "inline-block",
            transform: `translate(${rx * 260 * q}px, ${(1 - p) * 0.55 * w.size - ry * 140 * q - 50 * lv}px) rotateX(${(1 - p) * -85}deg) rotate(${tilt * p + rz * 140 * q}deg) scale(${0.5 + 0.5 * p})`,
            opacity: Math.min(1, p * 2) * (1 - q) * (1 - lv),
            filter: q > 0 ? `blur(${q * 6}px)` : undefined,
            textShadow: shadows(w.ext, w.size > 60 ? 6 : 3),
            transformOrigin: "50% 100%",
          }}>{ch}</span>
        );
      })}
    </span>
  );
};

const Line: React.FC<{ words: Word[]; t: number; y: number; breakAt?: number; leaveAt?: number; seed: number }> = ({ words, t, y, breakAt, leaveAt, seed }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", perspective: 600, lineHeight: 1 }}>
    {words.map((w, i) => (
      <div key={i} style={{ fontFamily: "Brico", fontWeight: w.weight ?? 800, fontSize: w.size, color: w.color, letterSpacing: w.size > 60 ? "0.01em" : "0.005em", transform: "translateY(-50%)", margin: "0 0.14em" }}>
        <Letters w={w} t={t} breakAt={breakAt} leaveAt={leaveAt} seed={seed + i * 17} />
      </div>
    ))}
  </div>
);

const KineticText: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3.9) return null;
  const a = project(t, [1.2, 1.84, -1.9]);
  const cream = "#f5ecdc", creamExt = "#a8987c", beige = "#ecd1aa", beigeExt = "#94764f", mint = "#c2f4de", mintExt = "#63a58b";
  const small = (text: string, at: number): Word => ({ text, at, size: 32, color: cream, ext: creamExt, weight: 600 });
  const g1 = t < 6.95, g2 = t >= 6.8;
  return (
    <div style={{ position: "absolute", left: a.x - 700, top: a.y, width: 1400, height: 0, transform: `scale(${a.scale}) rotateY(${(a.x - 960) * -0.006}deg)`, transformOrigin: "50% 0" }}>
      {g1 && (
        <>
          <Line t={t} y={-150} seed={1} breakAt={6.55} words={[small("This", 4.0), small("is", 4.12), small("what", 4.22)]} />
          <Line t={t} y={-88} seed={2} breakAt={6.55} words={[{ text: "AI", at: 4.58, size: 92, color: beige, ext: beigeExt }, { text: "motion", at: 4.78, size: 92, color: beige, ext: beigeExt }]} />
          <Line t={t} y={-26} seed={3} breakAt={6.55} words={[small("usually", 5.6), small("looks", 5.85), small("like.", 6.08)]} />
        </>
      )}
      {g2 && (
        <>
          <Line t={t} y={-150} seed={4} leaveAt={7.42} words={[small("And", 6.86), small("this", 7.02), small("is", 7.18)]} />
          <Line t={t} y={-150} seed={5} words={[{ text: "the same", at: 7.5, size: 64, color: cream, ext: creamExt }, { text: "AI.", at: 7.9, size: 64, color: cream, ext: creamExt }]} />
          <Line t={t} y={-92} seed={6} words={[small("with", 8.6), small("the", 8.78)]} />
          <Line t={t} y={-24} seed={7} words={[{ text: "SKILL", at: 9.18, size: 132, color: mint, ext: mintExt, tilt: true }]} />
        </>
      )}
    </div>
  );
};

/* ================= ТИТУЛ «TUTORIAL / PART 2» ================= */
const TitleCard: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.titleEnd + 0.02) return null;
  const inK = key(t, [0, 0.18], [0, 1]);
  const gl = t > 0.48 ? (Math.floor(t * 60) % 2 ? 1 : -1) * key(t, [0.48, 0.6], [0, 1]) : 0;
  const line = key(t, [0.05, 0.35], [0, 1]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", opacity: 1 - key(t, [0.55, 0.6], [0, 1]) }}>
      <div style={{ fontFamily: "SpaceMono", fontWeight: 700, fontSize: 26, letterSpacing: "0.32em", color: "rgba(240,248,244,0.85)", transform: `translateY(${(1 - inK) * 16 - 26}px)`, opacity: inK }}>TUTORIAL</div>
      <div style={{ position: "relative", fontFamily: "Brico", fontWeight: 800, fontSize: 168, color: "#8ef0c6", lineHeight: 1, transform: `translateX(${gl * 18}px) scale(${0.94 + 0.06 * inK})`, textShadow: `${gl * 8}px 0 0 rgba(255,40,120,${Math.abs(gl) * 0.8}), ${-gl * 8}px 0 0 rgba(40,220,255,${Math.abs(gl) * 0.8}), 0 10px 40px rgba(0,0,0,0.5)` }}>PART 2</div>
      <div style={{ marginTop: 44, width: 130 * line, height: 5, background: "#8ef0c6", borderRadius: 3 }} />
    </AbsoluteFill>
  );
};

/* ================= ЗВУК ================= */
type VLine = { start: number; fileStart: number; dur: number; file: string };
const Sound: React.FC = () => {
  const lines = (voiceR as { R: VLine[] }).R;
  const inVoice = (s: number) => lines.some((l) => s > l.start - 0.1 && s < l.start + l.dur + 0.1);
  return (
    <>
      <Audio src={staticFile("audio/R/bed.wav")} volume={(f) => (inVoice(f / 60) ? 0.42 : 0.8)} />
      {lines.map((l, i) => (
        <Sequence key={i} from={Math.round(l.fileStart * 60)} layout="none">
          <Audio src={staticFile(`audio/R/${l.file}`)} volume={1.15} />
        </Sequence>
      ))}
    </>
  );
};

/* ================= КОМПОЗИЦИЯ ================= */
export const Remake: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 60;
  const fontsReady = useFonts();
  const mode = modeAt(t);
  const title = t < T.titleEnd;
  const flash = key(t, [T.normal, T.normal + 0.2], [0.55, 0]);
  return (
    <AbsoluteFill style={{ background: "#0b1215" }}>
      <AbsoluteFill style={{ filter: title ? "blur(16px) brightness(0.32) saturate(0.8)" : undefined, transform: title ? "scale(1.06)" : undefined }}>
        {fontsReady && <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.18 }}>
          <Scene t={t} mode={mode} fontsReady={fontsReady} />
        </ThreeCanvas>}
      </AbsoluteFill>
      {mode === "xray" && (
        <AbsoluteFill>
          <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: true }}>
            <SkeletonLayer t={t} />
          </ThreeCanvas>
        </AbsoluteFill>
      )}
      {t >= T.normal && t < T.normal + 0.2 && <AbsoluteFill style={{ background: "#c9fbff", opacity: flash }} />}
      {/* виньетка */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ perspective: 1200 }}>{fontsReady && <KineticText t={t} />}</AbsoluteFill>
      {fontsReady && <TitleCard t={t} />}
      <Sound />
      <AbsoluteFill style={{ opacity: interpolate(t, [T.end - 0.25, T.end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), background: "#000" }} />
    </AbsoluteFill>
  );
};
