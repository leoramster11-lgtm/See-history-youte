import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Atmosphere, Beam, CameraRig, Canoe, Clouds, FishSchool, Island, Ocean, Particles, RockWall, Sky, oceanHeight } from "../three/world";
import { key, shake, smooth, outCubic } from "../lib/util";
import { Bed, FadeBlack, Flash, Grade, Sfx, Title, VoiceAndSubs } from "../overlay/overlays";

type V3 = [number, number, number];
const lerpC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, k))).getHexString();

const camAt = (t: number): { pos: V3; look: V3; fov: number; roll: number } => {
  if (t < 2.0) { // 1. Аэро-наезд на каноэ
    const k = key(t, [0, 2.0], [0, 1], outCubic);
    return { pos: [60 - 46 * k, 42 - 33 * k, 90 - 70 * k], look: [0, 1.5, 0], fov: 50 - 8 * k, roll: 0.14 * (1 - k) };
  }
  if (t < 3.6) { // 2. Облёт у самой воды
    const a = key(t, [2.0, 3.6], [0.2, 1.9]);
    return { pos: [Math.cos(a) * 9, 1.7 + Math.sin(t * 2.2) * 0.25, Math.sin(a) * 9], look: [0, 1.6, 0], fov: 40, roll: Math.sin(t * 1.5) * 0.05 };
  }
  if (t < 5.0) { // 3. Нырок сквозь поверхность → взгляд вверх на дно лодки
    const k = key(t, [3.6, 4.05], [0, 1], smooth);
    const k2 = key(t, [4.05, 5.0], [0, 1]);
    const y = 3.5 - 11 * k - 2 * k2;
    return { pos: [6 - 2 * k, y, 7 - 2 * k + k2], look: k < 0.6 ? [0, -4, 0] : [0, 0.5, 0], fov: 48 + 10 * k, roll: 0.25 * k - 0.1 * k2 };
  }
  if (t < 7.5) { // 4. Погружение со стаей рыб, камера вращается
    const k = key(t, [5.0, 7.5], [0, 1]);
    const y = -14 - 50 * k;
    const a = k * 3.2;
    return { pos: [Math.sin(a) * 4, y, Math.cos(a) * 4], look: [Math.sin(a + 1.2) * 12, y - 9, Math.cos(a + 1.2) * 12], fov: 55, roll: Math.sin(k * 6) * 0.12 };
  }
  // 5. Край впадины: камера наклоняется в бездну
  const k = key(t, [7.5, 10], [0, 1]);
  return { pos: [0, -80 - 18 * k, 34 - 40 * k], look: [0, -125 - 20 * k, -30 - 20 * k], fov: 52 - 6 * k, roll: 0.06 * Math.sin(t) };
};

export const ClipA: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const cam = camAt(t);
  const y = cam.pos[1];
  const under = y < oceanHeight(cam.pos[0], cam.pos[2], t) - 0.1;
  const depth = Math.max(0, -y);
  const water = depth < 50 ? lerpC("#1fb3c8", "#0b4f80", depth / 50) : lerpC("#0b4f80", "#01070f", (depth - 50) / 50);
  const sh = t > 7.5 ? 0.15 : 0.05;
  const pos: V3 = [cam.pos[0] + shake(t, sh, 1), cam.pos[1] + shake(t, sh, 2), cam.pos[2]];
  const boatY = oceanHeight(0, 0, t) - 0.1;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <CameraRig pos={pos} look={cam.look} fov={cam.fov} roll={cam.roll} />
        {under ? <Atmosphere color={water} fog={0.018 + Math.min(depth, 100) * 0.00025} /> : <Atmosphere color="#bfefff" fog={0.0016} />}
        <hemisphereLight args={[under ? "#7fe7ff" : "#cfefff", under ? "#062033" : "#1b6f7a", under ? Math.max(0.15, 1.4 - depth / 45) : 1.3]} />
        <directionalLight position={[60, 80, -100]} intensity={under ? Math.max(0, 2.2 - depth / 25) : 3.2} color="#fff1d6" />
        {!under && <Sky />}
        {!under && <Clouds t={t} />}
        {!under && <Island position={[-120, -1, -300]} scale={1.1} />}
        <Ocean t={t} under={under} />
        <Canoe position={[0, boatY, 0]} rot={[Math.sin(t * 1.3) * 0.05, 0.4, Math.sin(t * 1.1) * 0.06]} />
        {under && (
          <>
            {[-14, -5, 4, 12, 20].map((x, i) => (
              <Beam key={i} position={[x + Math.sin(t * 0.5 + i) * 1.5, -0.3, -10 + i * 5]} rotation={[0.12 * Math.sin(i), 0, 0.25 - i * 0.1]} length={70} radius={5 + i} color="#c9fbff" strength={Math.max(0, 0.28 - depth / 300)} />
            ))}
            <Particles t={t} count={5000} box={[90, 150, 90]} center={[0, -70, 0]} color="#d8fbff" size={0.09} rise={0.2} />
            <FishSchool t={t} center={[0, -26, 0]} count={120} radius={10} />
            <FishSchool t={t + 3} center={[3, -46, -4]} count={80} radius={7} colors={["#7be0ff", "#c7a6ff", "#ffd166"]} />
            {/* обрыв во впадину */}
            <RockWall position={[-34, -150, -40]} rotation={[0, Math.PI / 2, 0]} w={260} h={140} depth={16} seed={2} color="#16313f" />
            <RockWall position={[34, -150, -40]} rotation={[0, -Math.PI / 2, 0]} w={260} h={140} depth={16} seed={5} color="#16313f" />
            <RockWall position={[0, -88, 60]} rotation={[-Math.PI / 2, 0, 0]} w={260} h={120} depth={6} seed={8} color="#1d3c47" />
          </>
        )}
      </ThreeCanvas>

      <Grade vignette={t > 7.5 ? 0.8 : 0.45} grain={0.05} />
      <Flash at={3.88} color="#e6fdff" len={0.22} peak={0.85} />
      <Title at={8.3} until={10.2} text="MARIANA TRENCH" sub="10,935 m DEEP" />
      <FadeBlack from={9.55} to={10} />

      <VoiceAndSubs clip="A" />
      <Sfx at={0} file="waves.wav" volume={0.3} dur={4} />
      <Sfx at={2.0} file="whoosh.wav" volume={0.25} />
      <Sfx at={3.7} file="splash.wav" volume={0.45} />
      <Sfx at={3.9} file="bubbles.wav" volume={0.3} />
      <Sfx at={3.9} file="rumble.wav" volume={0.35} dur={6.1} />
      <Sfx at={5.0} file="drone.wav" volume={0.22} dur={5} />
      <Sfx at={7.4} file="riser.wav" volume={0.2} />
      <Sfx at={8.3} file="impact.wav" volume={0.45} />
    </AbsoluteFill>
  );
};
