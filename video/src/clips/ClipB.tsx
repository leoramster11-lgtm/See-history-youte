import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Atmosphere, CameraRig, Particles, RockWall, SeaFloor } from "../three/world";
import { GiantEye, Submersible, Tentacle } from "../three/actors";
import { key, shake, outCubic } from "../lib/util";
import { DepthHud, FadeBlack, Flash, Grade, Sfx, VoiceAndSubs, Bed } from "../overlay/overlays";

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const ClipB: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const sub: V3 = [0, -t * 1.1, 0];

  let pos: V3, look: V3, fov = 45, roll = 0, sh = 0.04;
  if (t < 2.3) { // 1. Темнота → включаются прожекторы, крупно иллюминатор
    const k = key(t, [0, 2.3], [0, 1], outCubic);
    pos = add(sub, [11 - 3 * k, 1.6, 8 - 2 * k]); look = add(sub, [1.5, -0.3, 0]); fov = 40; sh = 0.06;
  } else if (t < 4.5) { // 2. Общий план: облёт между стенами впадины
    const a = key(t, [2.3, 4.5], [-0.9, 0.5]);
    pos = add(sub, [Math.cos(a) * 24, 7 - (t - 2.3) * 1.5, Math.sin(a) * 24]); look = add(sub, [2, -2, 0]); fov = 50; roll = 0.08;
  } else if (t < 6.6) { // 3. Корпус под давлением: скрип, мигание света
    const k = key(t, [4.5, 6.6], [0, 1]);
    pos = add(sub, [-1.2 + 2.2 * k, 2.4, 4 - 0.6 * k]); look = add(sub, [1, 0.8, 0]); fov = 42; sh = 0.09;
  } else if (t < 8.6) { // 4. Взгляд вдоль луча — что-то проходит в свете
    const k = key(t, [6.6, 8.6], [0, 1]);
    pos = add(sub, [-5 + 2 * k, 4.2, -4]); look = add(sub, [26, -6 + k, 0]); fov = 48; sh = 0.05;
  } else { // 5. Глаз открывается в темноте
    const k = key(t, [8.6, 10], [0, 1], outCubic);
    pos = add(sub, [-8 - 3 * k, 2.5, 12 + 4 * k]); look = add(sub, [2, 2.5, -14]); fov = 46 - 6 * k; sh = t > 8.9 && t < 9.5 ? 0.35 : 0.08;
  }
  pos = [pos[0] + shake(t, sh, 1), pos[1] + shake(t, sh, 2), pos[2] + shake(t, sh * 0.5, 3)];

  const lights = key(t, [0.3, 0.42], [0, 1]);
  const flicker = t > 4.9 && t < 6.1 ? 1 : 0;
  // щупальце проходит сквозь луч
  const tx = key(t, [6.9, 8.6], [-24, 22]);
  const eyeOpen = key(t, [8.75, 9.35], [0, 1], outCubic);
  const eyePos = add(sub, [-2, 5, -30]);
  const toCam = new THREE.Vector3(pos[0] - eyePos[0], pos[1] - eyePos[1], pos[2] - eyePos[2]);
  const eyeRotY = -Math.atan2(toCam.z, toCam.x);
  const depth = 10912 + t * 2.3;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <CameraRig pos={pos} look={look} fov={fov} roll={roll} />
        <Atmosphere color="#010710" fog={0.028} />
        <ambientLight intensity={0.06} color="#3a6a9a" />
        <hemisphereLight args={["#2a5a8a", "#000000", 0.12]} />
        <RockWall position={[30, -20, 0]} rotation={[0, -Math.PI / 2, 0]} w={260} h={220} depth={14} seed={3} color="#3a4652" />
        <RockWall position={[-30, -20, 0]} rotation={[0, Math.PI / 2, 0]} w={260} h={220} depth={14} seed={6} color="#2a3540" />
        <SeaFloor y={-42} color="#3a3833" />
        <Particles t={t} count={6000} box={[70, 60, 60]} center={[0, -6, 0]} color="#e6f4ff" size={0.07} rise={-0.25} opacity={0.8} />
        <Submersible position={sub} rotation={[0, 0, -0.08 + Math.sin(t * 0.8) * 0.03]} t={t} lights={lights} flicker={flicker} />
        {t > 6.6 && t < 8.7 && (
          <Tentacle t={t} base={add(sub, [19, -40, tx])} dir={[-0.1, 1, 0.12]} length={50} r0={2.6} seed={1} color="#9a3346" />
        )}
        {t > 8.6 && <GiantEye position={eyePos} rotation={[0, eyeRotY, 0]} open={eyeOpen} pupil={0.22 - eyeOpen * 0.12} radius={9} />}
      </ThreeCanvas>

      <Grade vignette={0.75} grain={0.08} tint="#0b3b5a" tintAlpha={0.25} />
      <DepthHud depth={depth} opacity={key(t, [0.4, 1.0, 8.6, 8.9], [0, 1, 1, 0])} />
      <Flash at={0.36} color="#fff6dc" len={0.3} peak={0.5} />
      <Flash at={8.9} color="#ff9a2a" len={0.25} peak={0.25} />
      <FadeBlack from={9.7} to={10} />

      <VoiceAndSubs clip="B" />
      <Bed clip="B" file="drone.wav" base={0.32} duck={0.5} />
      <Sfx at={0} file="rumble.wav" volume={0.5} dur={10} />
      <Sfx at={0.34} file="impact.wav" volume={0.3} />
      <Sfx at={2.3} file="whoosh.wav" volume={0.2} />
      <Sfx at={4.6} file="creak.wav" volume={0.45} />
      <Sfx at={5.5} file="creak.wav" volume={0.3} />
      <Sfx at={6.8} file="ping.wav" volume={0.25} />
      <Sfx at={7.0} file="bubbles.wav" volume={0.25} />
      <Sfx at={7.6} file="riser.wav" volume={0.3} />
      <Sfx at={8.85} file="impact.wav" volume={0.6} />
    </AbsoluteFill>
  );
};
