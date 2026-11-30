import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Atmosphere, CameraRig, Particles, RockWall, SeaFloor } from "../three/world";
import { Bathyscaphe, Tentacle } from "../three/actors";
import { key, shake, outCubic } from "../lib/util";
import { Bed, FadeBlack, Flash, Grade, Sfx, VoiceAndSubs } from "../overlay/overlays";

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------- Экран сонара 1960-х ---------- */
const Sonar: React.FC<{ t: number }> = ({ t }) => {
  const sweep = ((t - 4.2) * 150) % 360;
  const big = key(t, [6.4, 7.6], [0, 1], outCubic);
  const zoom = key(t, [6.3, 8.3], [1, 1.35]);
  const alert = t > 6.9 && Math.floor(t * 4) % 2 === 0;
  const blip = (ang: number, r: number) => {
    const d = ((sweep - ang) % 360 + 360) % 360;
    return Math.max(0.15, 1 - d / 300);
  };
  const cx = 960, cy = 540, R = 430;
  const bx = cx + Math.cos((-60 * Math.PI) / 180) * 250, by = cy + Math.sin((-60 * Math.PI) / 180) * 250;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at center, #02210f 0%, #000805 70%)", transform: `scale(${zoom})` }}>
      <svg width="1920" height="1080">
        <defs>
          <radialGradient id="sw"><stop offset="0" stopColor="#5dff9a" stopOpacity="0.5" /><stop offset="1" stopColor="#5dff9a" stopOpacity="0" /></radialGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <g filter="url(#glow)" stroke="#3dff86" fill="none" opacity="0.55">
          {[1, 2, 3, 4].map((i) => <circle key={i} cx={cx} cy={cy} r={(R * i) / 4} strokeWidth={2} />)}
          {[0, 30, 60, 90, 120, 150].map((a) => (
            <line key={a} x1={cx + Math.cos((a * Math.PI) / 180) * R} y1={cy + Math.sin((a * Math.PI) / 180) * R} x2={cx - Math.cos((a * Math.PI) / 180) * R} y2={cy - Math.sin((a * Math.PI) / 180) * R} strokeWidth={1} />
          ))}
        </g>
        <g transform={`rotate(${sweep} ${cx} ${cy})`}>
          <path d={`M ${cx} ${cy} L ${cx + R} ${cy} A ${R} ${R} 0 0 0 ${cx + R * Math.cos(-0.5)} ${cy + R * Math.sin(-0.5)} Z`} fill="url(#sw)" />
          <line x1={cx} y1={cy} x2={cx + R} y2={cy} stroke="#9dffc0" strokeWidth={3} filter="url(#glow)" />
        </g>
        {/* маленькая цель («рыба») */}
        <circle cx={cx + 160} cy={cy + 120} r={7} fill="#9dffc0" opacity={blip(37, 200)} filter="url(#glow)" />
        {/* огромная цель */}
        {big > 0 && (
          <g opacity={blip(300, 250) * big} filter="url(#glow)">
            <ellipse cx={bx} cy={by} rx={40 + 150 * big} ry={18 + 22 * big} transform={`rotate(-25 ${bx} ${by})`} fill="#c8ffd9" />
          </g>
        )}
        {t > 7.3 && (
          <g opacity={key(t, [7.3, 7.6], [0, 1])}>
            <line x1={bx - 170} y1={by + 105} x2={bx + 170} y2={by - 55} stroke="#ffd166" strokeWidth={3} strokeDasharray="10 8" />
            <text x={bx + 60} y={by + 90} fill="#ffd166" fontFamily="DejaVu Sans Mono" fontSize={44} fontWeight={700}>≈ 40 m</text>
          </g>
        )}
        <text x={90} y={110} fill="#5dff9a" fontFamily="DejaVu Sans Mono" fontSize={30} opacity={0.85}>SONAR · TRIESTE · 10,916 m</text>
        <text x={90} y={155} fill="#5dff9a" fontFamily="DejaVu Sans Mono" fontSize={26} opacity={0.6}>JAN 23 1960 · 13:06</text>
        {alert && <text x={1830} y={110} textAnchor="end" fill="#ff4d4d" fontFamily="DejaVu Sans Mono" fontSize={34} fontWeight={700}>UNIDENTIFIED CONTACT</text>}
      </svg>
    </AbsoluteFill>
  );
};

export const ClipD: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const floorY = -60;
  const tri: V3 = [0, t < 4.2 ? key(t, [0, 3.6], [-30, floorY + 5.2], outCubic) : floorY + 5.2 + key(t, [8.3, 10], [0, 3]), 0];

  let pos: V3, look: V3, fov = 44, roll = 0, sh = 0.04;
  if (t < 2.6) { // 1. Архивный кадр: «Триест» опускается
    const k = key(t, [0, 2.6], [0, 1]);
    pos = add(tri, [14 - 3 * k, -9 + 2 * k, 16 - 4 * k]); look = add(tri, [0, -1, 0]); fov = 40; roll = -0.06;
  } else { // 2. Посадка: облако ила / 5. щупальца
    const k = key(t, [2.6, 4.2], [0, 1]);
    pos = t < 8.3 ? add(tri, [9 - 2 * k, -0.8, 10 - 2 * k]) : add(tri, [15 - key(t, [8.3, 10], [0, 5]), -1, 17 - key(t, [8.3, 10], [0, 5])]);
    look = add(tri, t < 8.3 ? [0, -3, 0] : [-2, 3, -6]); fov = t < 8.3 ? 46 : 54; sh = t > 8.75 ? 0.3 : 0.06;
  }
  pos = [pos[0] + shake(t, sh, 1), pos[1] + shake(t, sh, 2), pos[2]];
  const dust = key(t, [3.3, 4.4], [0.3, 1]);
  const archival = t < 4.2;
  const showSonar = t >= 4.2 && t < 8.3;
  const rise = key(t, [8.3, 9.6], [-40, 0], outCubic);
  const sepia = archival ? "sepia(0.75) contrast(1.15) brightness(1.05) saturate(0.8)" : "none";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!showSonar && (
        <AbsoluteFill style={{ filter: sepia }}>
          <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
            <CameraRig pos={pos} look={look} fov={fov} roll={roll} />
            <Atmosphere color={archival ? "#0d1418" : "#010509"} fog={0.03} />
            <ambientLight intensity={archival ? 0.25 : 0.06} color="#7aa0b8" />
            <pointLight position={add(tri, [6, 6, 10])} intensity={archival ? 400 : 120} distance={50} color="#cfe6ff" />
            <SeaFloor y={floorY} color="#6b6658" />
            <RockWall position={[0, -40, -40]} w={260} h={120} depth={12} seed={9} color="#3d4148" />
            <Bathyscaphe position={tri} t={t} light={key(t, [0.2, 0.5], [0, 1])} rotation={[0, 0.5, 0.03 * Math.sin(t)]} />
            <Particles t={t} count={4000} box={[60, 50, 60]} center={[0, floorY + 20, 0]} color="#e8e2d0" size={0.07} rise={-0.2} />
            {t > 3.2 && (
              <Particles t={t} count={2500} box={[26 * dust, 6 * dust, 26 * dust]} center={[0, floorY + 1 + dust * 2, 0]} color="#bcb3a0" size={0.16} rise={0.05} seed={21} opacity={0.6 * (1.2 - dust * 0.6)} />
            )}
            {t >= 8.3 && (
              <>
                <pointLight position={add(tri, [4, 8, 4])} intensity={500} distance={45} color="#ffd9c2" />
                <pointLight position={add(tri, [-6, 2, -20])} intensity={300} distance={40} color="#4f8fff" />
                <Tentacle t={t} base={add(tri, [-9, -10 + rise * 0.2, -7])} dir={[0.15, 1, 0.2]} length={34 + rise * 0.3} r0={2.4} seed={0} color="#8f2f42" />
                <Tentacle t={t + 0.7} base={add(tri, [9, -10 + rise * 0.2, -8])} dir={[-0.2, 1, 0.25]} length={36 + rise * 0.3} r0={2.6} seed={2} color="#7d2838" />
                <Tentacle t={t + 1.4} base={add(tri, [-1, -10 + rise * 0.2, -13])} dir={[0.05, 1, 0.1]} length={40 + rise * 0.3} r0={3} seed={4} color="#6e2131" />
              </>
            )}
          </ThreeCanvas>
        </AbsoluteFill>
      )}
      {showSonar && <Sonar t={t} />}

      {archival && (
        <AbsoluteFill style={{ padding: 70, fontFamily: "'DejaVu Sans Mono', monospace", color: "#f3e6c4", fontSize: 40, textShadow: "0 2px 6px #000" }}>
          {"JANUARY 23, 1960 · BATHYSCAPHE TRIESTE".slice(0, Math.floor(key(t, [0.3, 1.8], [0, 39], (x) => x)))}
        </AbsoluteFill>
      )}
      <Grade vignette={archival ? 0.85 : 0.7} grain={archival ? 0.16 : 0.07} />
      {archival && <AbsoluteFill style={{ background: `rgba(255,240,200,${0.04 + 0.03 * Math.sin(frame * 1.7)})` }} />}
      <Flash at={4.2} color="#000" len={0.12} peak={1} />
      <Flash at={8.3} color="#fff" len={0.15} peak={0.6} />
      <FadeBlack from={9.7} to={10} />

      <VoiceAndSubs clip="D" />
      <Bed clip="D" file="drone.wav" base={0.28} duck={0.5} />
      <Sfx at={0} file="rumble.wav" volume={0.35} dur={10} />
      <Sfx at={3.3} file="impact.wav" volume={0.3} />
      {[4.4, 5.6, 6.8, 7.4, 8.0].map((a) => <Sfx key={a} at={a} file="ping.wav" volume={0.3} dur={1.5} />)}
      <Sfx at={7.0} file="riser.wav" volume={0.3} />
      <Sfx at={8.3} file="impact.wav" volume={0.6} />
      <Sfx at={8.5} file="bubbles.wav" volume={0.3} />
    </AbsoluteFill>
  );
};
