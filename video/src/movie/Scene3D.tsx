import React from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Atmosphere, Beam, CameraRig, Clouds, FishSchool, Ocean, Particles, RockWall, SeaFloor, Sky, oceanHeight, floorH } from "../three/world";
import { Anglerfish, GiantEye, Tentacle } from "../three/actors";
import { Boulders, EyesInDark, GiantSquid, HydrothermalVent, Jellyfish, TriesteDetailed } from "../three/detailed";
import { Debris, DeepseaChallenger, Flatfish, Hydrophone, Jet, Kaiko, LimitingFactor, Nereus, PlasticBag, Rain, Ship, SoundRings } from "../three/more";
import { key, outCubic, rng, shake, smooth } from "../lib/util";

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const FLOOR = -40;
const fy = (x: number, z: number) => FLOOR + floorH(x, z);
export type ShotProps = { kind: string; p: any; lt: number; dur: number; idx: number; part: number };

const lerpC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, k))).getHexString();
export const waterColor = (depth: number) =>
  depth < 200 ? lerpC("#1aa6c4", "#0b4f80", depth / 200) : depth < 1000 ? lerpC("#0b4f80", "#04192f", (depth - 200) / 800) : lerpC("#04192f", "#01060c", Math.min(1, (depth - 1000) / 3000));

/* орбита/облёт вокруг цели: разные стороны и высоты для разных кадров */
const orbit = (target: V3, idx: number, k: number, r = 14, h = 2, spin = 0.6): V3 => {
  const r0 = rng(idx * 13 + 7);
  const a0 = r0() * Math.PI * 2, dir = r0() > 0.5 ? 1 : -1, hh = h + (r0() - 0.5) * 6;
  const a = a0 + dir * spin * k;
  return [target[0] + Math.cos(a) * r, target[1] + hh, target[2] + Math.sin(a) * r];
};

/* ---------- Наборы декораций ---------- */
const AbyssSet: React.FC<{ t: number; vents?: boolean; jellies?: boolean; lunar?: boolean; center?: V3 }> = ({ t, vents = true, jellies = true, lunar = false, center = [0, 0, 0] }) => (
  <>
    <Atmosphere color="#020a12" fog={0.022} />
    <ambientLight intensity={0.12} color="#4a7aa8" />
    <hemisphereLight args={["#2d5f8f", "#080604", 0.25]} />
    <SeaFloor y={FLOOR} color={lunar ? "#6e6a60" : "#5a554b"} size={300} />
    <Boulders center={[center[0], FLOOR + 0.5, center[2]]} count={lunar ? 40 : 90} spread={100} />
    <RockWall position={[0, -20, -60]} w={320} h={120} depth={16} seed={11} color="#38414b" />
    {vents && <HydrothermalVent position={[18, FLOOR + 1, -18]} t={t} height={10} seed={1} />}
    {vents && <HydrothermalVent position={[-16, FLOOR + 1, -6]} t={t} height={7} seed={4} />}
    {jellies && <Jellyfish position={[10, FLOOR + 18, 8]} t={t} color="#7df9ff" scale={0.8} />}
    {jellies && <Jellyfish position={[-8, FLOOR + 22, -12]} t={t} color="#c58bff" scale={0.7} seed={2} />}
    <Particles t={t} count={4500} box={[90, 50, 90]} center={[0, FLOOR + 22, 0]} color="#e6f4ff" size={0.07} rise={-0.22} />
    <pointLight position={[0, FLOOR + 16, 18]} intensity={380} distance={70} decay={1.4} color="#7f9fcf" />
    <pointLight position={[-14, FLOOR + 8, -8]} intensity={260} distance={40} color="#ffb37a" />
  </>
);

const OpenWater: React.FC<{ t: number; depth: number; life?: boolean; center?: V3 }> = ({ t, depth, life = false, center = [0, 0, 0] }) => {
  const c = waterColor(depth);
  return (
    <>
      <Atmosphere color={c} fog={depth < 300 ? 0.016 : 0.024} />
      <ambientLight intensity={depth < 300 ? 0.8 : 0.12} color={depth < 300 ? "#7fd8ff" : "#4a7aa8"} />
      <hemisphereLight args={[depth < 300 ? "#bff2ff" : "#2d5f8f", "#020408", depth < 300 ? 1.2 : 0.25]} />
      {depth < 300 && [-12, -3, 6, 15].map((x, i) => (
        <Beam key={i} position={[center[0] + x, center[1] + 30, center[2] - 6 + i * 4]} rotation={[0.1, 0, 0.2 - i * 0.1]} length={60} radius={5 + i} color="#c9fbff" strength={0.22 * (1 - depth / 300)} />
      ))}
      <Particles t={t} count={5000} box={[80, 60, 80]} center={center} color="#e6f4ff" size={0.07} rise={-0.22} />
      {life && (
        <>
          <Jellyfish position={add(center, [9, 3, -6])} t={t} color="#7df9ff" scale={1.1} />
          <Jellyfish position={add(center, [-10, -2, -12])} t={t} color="#c58bff" scale={0.8} seed={2} />
          <Jellyfish position={add(center, [4, 7, -18])} t={t} color="#7dffb0" scale={0.7} seed={4} />
          {depth < 600 && <FishSchool t={t} center={add(center, [13, 7, -6])} count={90} radius={6} />}
        </>
      )}
    </>
  );
};

const SurfaceSet: React.FC<{ t: number; storm: number; night: boolean }> = ({ t, storm, night }) => {
  const top = night ? "#050b1a" : storm ? lerpC("#5d6d7e", "#2a3440", storm - 1) : "#2f8fff";
  const hor = night ? "#14243e" : storm ? lerpC("#9aa7b3", "#55606b", storm - 1) : "#c9f4ff";
  const flash = storm >= 1 && Math.sin(t * 1.3 + 1) > 0.985 ? 1 : 0;
  return (
    <>
      <Atmosphere color={hor} fog={storm ? 0.006 : 0.0016} />
      <hemisphereLight args={[night ? "#3a4f7a" : storm ? "#b8c4cf" : "#cfefff", "#1b4f5a", night ? 0.35 : storm ? 0.9 : 1.3]} />
      <directionalLight position={[60, 80, -100]} intensity={night ? 0.4 : storm ? 1.0 + flash * 6 : 3.2} color={night ? "#9fb4ff" : "#fff1d6"} />
      <Sky top={top} horizon={hor} sunDir={night ? [0.3, 0.25, -1] : storm ? [0, -1, 0] : [0.4, 0.35, -1]} />
      {!night && <Clouds t={t} />}
      {night && <mesh position={[120, 160, -500]}><sphereGeometry args={[18, 24, 16]} /><meshBasicMaterial color="#f2f0e0" fog={false} /></mesh>}
      <group scale={[1, 1 + storm * 0.9, 1]}><Ocean t={t * (1 + storm * 0.5)} storm={night ? 1.2 : storm} /></group>
      {storm >= 1 && <Rain t={t} center={[0, 18, 0]} count={storm > 1 ? 2400 : 1200} />}
    </>
  );
};

/* ---------- Главный рендер 3D-кадра ---------- */
export const Scene3D: React.FC<ShotProps & { hudDepth?: (d: number) => void }> = ({ kind, p, lt, dur, idx, part }) => {
  const { width, height } = useVideoConfig();
  const k = Math.max(0, Math.min(1, lt / dur));
  const t = lt + idx * 3.1; // глобальное «время мира» для анимаций
  const v = p.v ?? "";
  let pos: V3 = [0, 0, 20], look: V3 = [0, 0, 0], fov = 48, roll = 0, sh = 0.04;
  let content: React.ReactNode = null;
  const r = rng(idx * 31 + part * 7 + 1);
  const side = r() > 0.5 ? 1 : -1;

  if (kind === "trieste" || kind === "archive") {
    const T: V3 = v === "rise" ? [0, -6 + lt * 1.2, 0] : [0, -lt * (v === "drop" ? 3.2 : 1.0), 0];
    content = (
      <>
        <OpenWater t={t} depth={kind === "archive" ? 1500 : 8000} center={T} />
        <TriesteDetailed position={T} t={t} rotation={[0, 0, (v === "shake" ? Math.sin(t * 20) * 0.03 : 0.02 * Math.sin(t * 0.7))]} flicker={v === "shake" || v === "dark" ? 1 : 0} light={v === "dark" ? 0.6 : 1} />
        <pointLight position={add(T, [-6, 7, 12])} intensity={v === "dark" ? 120 : 420} distance={45} color="#ffe2c4" />
        <pointLight position={add(T, [6, 2, -10])} intensity={260} distance={40} color="#5a9cff" />
      </>
    );
    if (v === "gondola") { pos = add(T, [4 * side, -3.6 + k * 0.6, 4.5 - k * 1.2]); look = add(T, [0.6, -3.1, 0]); fov = 40; }
    else if (v === "lookup") { pos = add(T, [3 * side, -16 + k * 2, 6]); look = add(T, [0, 2, 0]); fov = 60; roll = 0.15 * side; }
    else if (v === "drop") { pos = add(T, [2 * side, 12 - k * 4, 5]); look = add(T, [0, -6, 0]); fov = 55; roll = k * 0.4 * side; }
    else if (v === "rivets") { pos = add(T, [-3 + k * 3, 1.6, 5.2 * side]); look = add(T, [-1.7 + k * 3, 0.6, 0]); fov = 32; sh = 0.02; }
    else if (v === "shake") { pos = add(T, [7 * side, 1, 8]); look = add(T, [0, -1, 0]); fov = 44; sh = 0.25 * (1 - k); }
    else if (v === "dark") { pos = orbit(T, idx, k, 22, 3, 0.4); look = T; fov = 46; }
    else { pos = orbit(T, idx, k, 15 + r() * 6, 1, 0.7); look = add(T, [1, -1.5, 0]); fov = 46; roll = (r() - 0.5) * 0.2; }
  } else if (kind === "cockpit") {
    const fish = !!p.fish;
    const C: V3 = [0, fish ? FLOOR + 4.5 : 0, 0];
    content = fish ? (
      <>
        <AbyssSet t={t} vents={false} jellies={false} />
        <Flatfish position={[7, fy(7, 0.4) + 0.25, 0.4]} t={t} scale={0.8} />
        <pointLight position={[3, FLOOR + 4, 0]} intensity={300} distance={20} color="#fff1d0" />
      </>
    ) : (
      <>
        <OpenWater t={t} depth={p.cold || p.drip ? 600 : 9000} life={!p.crack} center={C} />
        <pointLight position={[3, 0, 1.5]} intensity={110} distance={22} color="#ffe0a8" />
      </>
    );
    pos = add(C, [0, 0, 0]); look = add(C, [12, fish ? -3.5 : -1, Math.sin(t * 0.3) * 1.5]); fov = 64; sh = p.crack && lt < 0.8 ? 0.3 : 0.02;
  } else if (kind === "surface" || kind === "dive") {
    const storm = kind === "dive" ? 1 : p.storm ?? 0;
    const night = !!p.night;
    const by = oceanHeight(0, 0, t) - 0.3;
    const sinking = kind === "dive" && p.trieste;
    const TY = sinking ? by - key(lt, [0.6, dur], [0, 9]) : by - 0.1;
    content = (
      <>
        <SurfaceSet t={t} storm={storm} night={night} />
        {kind !== "dive" || p.trieste ? <TriesteDetailed position={[0, TY, 0]} t={t} rotation={[Math.sin(t * 0.9) * 0.05 * (1 + storm), 0.3, Math.sin(t * 1.1) * 0.06 * (1 + storm)]} light={night || storm ? 1 : 0} /> : null}
        {(v === "hero" || v === "ship" || storm >= 1) && <Ship position={[-22, by - 0.5, -26]} rotation={[Math.sin(t) * 0.04 * (1 + storm), 0.6, Math.sin(t * 1.3) * 0.05 * (1 + storm)]} lights={night || storm > 1} />}
        {v === "jets" && [0, 1, 2].map((i) => <Jet key={i} position={[-120 + lt * 70 + i * 6, 40 + i * 2, -40 - i * 8]} rotation={[0, 0, 0.05]} />)}
        {p.glow && <pointLight position={[8, -6, -10]} intensity={900} distance={60} color="#3dffcf" />}
        {p.glow && <mesh position={[8, -3, -10]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[6 + Math.sin(t * 2), 32]} /><meshBasicMaterial color="#3dffcf" transparent opacity={0.25} /></mesh>}
        {p.shadow && <mesh position={[0, -2.5, 0]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[1, 0.25, 1]}><circleGeometry args={[22, 40]} /><meshBasicMaterial color="#000" transparent opacity={0.55} /></mesh>}
      </>
    );
    if (kind === "dive") {
      const kk = key(lt, [0.2, dur * 0.6], [0, 1], smooth);
      pos = [8 - 4 * kk, 4 - 14 * kk, 10 - 3 * kk]; look = kk < 0.55 ? [0, -2, 0] : [0, TY - 2, 0]; fov = 50 + 8 * kk; roll = 0.2 * kk;
      if (pos[1] < oceanHeight(pos[0], pos[2], t) - 0.2) {
        content = (
          <>
            <Atmosphere color="#1593b3" fog={0.03} />
            <hemisphereLight args={["#bff2ff", "#04223a", 1.3]} />
            <directionalLight position={[20, 80, 10]} intensity={1.6} color="#e8fbff" />
            <group scale={[1, 1 + storm * 0.9, 1]}><Ocean t={t} under /></group>
            {[-10, -2, 6].map((x, i) => <Beam key={i} position={[x, -0.3, -4 + i * 4]} rotation={[0.1, 0, 0.2 - i * 0.12]} length={50} radius={5 + i} color="#c9fbff" strength={0.25} />)}
            <Particles t={t} count={4000} box={[60, 40, 60]} center={[0, -15, 0]} color="#e6fbff" size={0.07} rise={0.3} />
            {p.trieste ? <TriesteDetailed position={[0, TY, 0]} t={t} rotation={[0, 0.3, 0]} light={0} /> : null}
          </>
        );
      }
    } else if (v === "close") { pos = [7 * side, 2.2 + Math.sin(t) * 0.4, 9]; look = [0, 1.2, 0]; fov = 42; roll = Math.sin(t * 0.8) * 0.06 * (1 + storm); }
    else if (v === "jets") { pos = [10, 2.5, 14]; look = [0, 14 + k * 6, -10]; fov = 55; }
    else if (v === "ship") { pos = [14, 4, 20]; look = [-18, 2, -24]; fov = 48; roll = Math.sin(t) * 0.08; }
    else if (p.shadow) { pos = [0, 26 - k * 4, 6]; look = [0, 0, 0]; fov = 50; }
    else { pos = orbit([0, 2, 0], idx, k, 22 + r() * 10, 6 + r() * 6, 0.5); look = [0, 1, 0]; fov = 46; roll = storm ? Math.sin(t) * 0.05 : 0; }
  } else if (kind === "zone") {
    const C: V3 = [0, -lt * (p.rise ? -1.2 : 1.5), 0];
    content = (
      <>
        <OpenWater t={t} depth={p.depth ?? 500} life={!!p.life || (p.depth ?? 0) < 400} center={C} />
        {p.rise && <TriesteDetailed position={add(C, [0, 0, 0])} t={t} />}
        {p.rise && <pointLight position={add(C, [-6, 7, 12])} intensity={420} distance={45} color="#ffe2c4" />}
        {!p.rise && <TriesteDetailed position={add(C, [0, -4, -10])} t={t} light={(p.depth ?? 0) > 300 ? 1 : 0} />}
      </>
    );
    pos = add(C, [12 * side, 2 + r() * 3, 14]); look = add(C, [0, -3, -8]); fov = 50; roll = side * 0.1;
  } else if (kind === "creatures" || kind === "angler") {
    const floor = v === "floor";
    if (floor) {
      const bugs = Array.from({ length: 24 }, (_, i) => { const q = rng(i + 3); const bx = (q() - 0.5) * 14, bz = (q() - 0.5) * 10; return [bx, fy(bx, bz) + 0.15, bz, q()] as number[]; });
      content = (
        <>
          <AbyssSet t={t} vents={false} />
          {bugs.map((b, i) => (
            <group key={i} position={[b[0] + Math.sin(t + i) * 0.3, b[1] + Math.abs(Math.sin(t * 3 + i)) * 0.2, b[2]]} rotation={[0, b[3] * 6 + t * 0.4, 0]}>
              <mesh scale={[1, 0.45, 0.4]}><capsuleGeometry args={[0.18, 0.5, 6, 12]} /><meshStandardMaterial color={i % 3 ? "#f0d2b8" : "#ffd9c8"} roughness={0.4} /></mesh>
            </group>
          ))}
          {[[-4, 2], [3, -3], [6, 3]].map(([x, z], i) => (
            <mesh key={i} position={[x, fy(x, z) + 0.35, z]} rotation={[0, i, Math.PI / 2]} scale={[1, 1, 0.8]}><capsuleGeometry args={[0.45, 1.6, 8, 16]} /><meshStandardMaterial color="#e89aa8" transparent opacity={0.8} roughness={0.3} emissive="#7a2a3a" emissiveIntensity={0.3} /></mesh>
          ))}
          <pointLight position={[0, FLOOR + 6, 6]} intensity={500} distance={30} color="#fff1d0" />
        </>
      );
      pos = [9 * side, FLOOR + 2.2 + k, 8 - k * 3]; look = [0, FLOOR + 0.5, 0]; fov = 42;
    } else {
      const C: V3 = [0, -10, 0];
      content = (
        <>
          <OpenWater t={t} depth={2000} life center={C} />
          <Anglerfish position={add(C, [0, 0, 0])} rotation={[0, -0.5 + k * 0.6, 0]} t={t} scale={kind === "angler" ? 1.6 : 1.1} mouth={0.3 + Math.sin(t * 1.5) * 0.25} />
          <pointLight position={add(C, [-4, 5, 6])} intensity={120} distance={20} color="#ffd9c2" />
        </>
      );
      pos = add(C, [6 * side - k * 2 * side, 1, 7 - k * 2]); look = add(C, [1.5, 0.5, 0]); fov = kind === "angler" ? 38 : 50;
    }
  } else if (kind === "landing") {
    const LY = fy(0, 0) + 4.4;
    const T: V3 = [0, v ? LY : key(lt, [0, dur * 0.7], [LY + 9, LY], outCubic), 0];
    const dust = v ? 1 : key(lt, [dur * 0.55, dur], [0.2, 1]);
    content = (
      <>
        <AbyssSet t={t} vents={false} jellies={false} />
        <TriesteDetailed position={T} t={t} />
        <pointLight position={add(T, [-6, 7, 12])} intensity={420} distance={45} color="#ffe2c4" />
        {dust > 0.2 && <Particles t={t} count={2500} box={[30 * dust, 6 * dust + (v ? 4 : 0), 30 * dust]} center={[0, FLOOR + 2 + dust * 2, 0]} color="#bcb3a0" size={0.18} rise={0.05} seed={21} opacity={v ? 0.75 : 0.55} />}
      </>
    );
    if (v === "silt2") { pos = add(T, [3, -3, 4]); look = add(T, [10, -4, 0]); fov = 60; }
    else if (v) { pos = add(T, [10 * side, -2.5, 9]); look = add(T, [0, -3, 0]); fov = 50; }
    else { pos = [14 * side, FLOOR + 2, 14]; look = add(T, [0, -2, 0]); fov = 48; sh = lt > dur * 0.65 ? 0.12 : 0.03; }
  } else if (kind === "seafloor") {
    content = (
      <>
        <AbyssSet t={t} vents={!p.empty && !p.silent} jellies={!p.empty} />
        {p.eyes && <EyesInDark t={t} center={[0, FLOOR + 10, -30]} appear={key(lt, [0.3, dur], [0, 1])} />}
        <pointLight position={[0, FLOOR + 10, 10]} intensity={p.silent ? 250 : 400} distance={50} color="#9fc8ff" />
      </>
    );
    pos = [(-20 + k * 10) * side, FLOOR + 3 + r() * 3, 18 - k * 4]; look = [0, FLOOR + 3, -10]; fov = 50; roll = 0.05 * side;
  } else if (kind === "eyes" || kind === "eye") {
    content = (
      <>
        <Atmosphere color="#010407" fog={0.03} />
        <ambientLight intensity={0.05} />
        <Particles t={t} count={3000} box={[60, 40, 60]} color="#cfe6ff" size={0.06} />
        {kind === "eyes" ? <EyesInDark t={t} center={[0, 0, -26]} appear={key(lt, [0.1, dur * 0.8], [0, 1])} /> :
          <GiantEye position={[0, 0, -16]} rotation={[0, -Math.PI / 2, 0]} open={key(lt, [0.2, Math.min(1.4, dur * 0.6)], [0, 1], outCubic)} pupil={0.2 - k * 0.1} radius={8} />}
      </>
    );
    pos = [0, 0, 6 - k * 3]; look = [0, 0, -20]; fov = kind === "eye" ? 44 - k * 8 : 50; sh = kind === "eye" && lt > 0.3 && lt < 0.9 ? 0.2 : 0.03;
  } else if (kind === "tentacles") {
    const rise = key(lt, [0, dur * 0.7], [-30, 0], outCubic);
    content = (
      <>
        <OpenWater t={t} depth={9000} center={[0, 0, 0]} />
        <pointLight position={[4, 8, 6]} intensity={500} distance={45} color="#ffd9c2" />
        <pointLight position={[-6, 2, -16]} intensity={300} distance={40} color="#4f8fff" />
        <Tentacle t={t} base={[-8, -24 + rise * 0.3, -8]} dir={[0.15, 1, 0.1]} length={30 + rise * 0.4} r0={2.2} seed={0} color="#8f2f42" />
        <Tentacle t={t + 0.7} base={[9, -24 + rise * 0.3, -10]} dir={[-0.2, 1, 0.2]} length={32 + rise * 0.4} r0={2.4} seed={2} color="#7d2838" />
        <Tentacle t={t + 1.4} base={[0, -26 + rise * 0.3, -18]} dir={[0.05, 1, 0.1]} length={36 + rise * 0.4} r0={2.8} seed={4} color="#6e2131" />
        {r() > 0.5 && <TriesteDetailed position={[0, 9, 7]} t={t} />}
      </>
    );
    pos = [10 * side, -2 + k * 3, 16]; look = [0, 2, -8]; fov = 52; sh = 0.08;
  } else if (kind === "squid") {
    const S: V3 = [-18 + lt * 6, -2, -8];
    content = (
      <>
        <OpenWater t={t} depth={1200} center={[0, 0, 0]} />
        <GiantSquid position={S} rotation={[0, 0, -Math.PI / 2]} t={t} scale={0.9} />
        <pointLight position={add(S, [4, 8, 8])} intensity={500} distance={45} color="#ffd9c2" />
        <pointLight position={add(S, [-6, -4, -6])} intensity={300} distance={40} color="#4f8fff" />
      </>
    );
    pos = add(S, [part ? -4 : 6, part ? 1 : 3, part ? 9 : 18]); look = add(S, [part ? 2 : -2, 0, 0]); fov = part ? 40 : 52;
  } else if (kind === "kaiko") {
    const onFloor = v === "bottom";
    const lost = v === "lost", snap = v === "snap";
    const K: V3 = onFloor ? [0, fy(0, 0) + 0.1, 0] : lost ? [0, -lt * 4, 0] : [0, -lt * 1.2, 0];
    content = (
      <>
        {onFloor ? <AbyssSet t={t} vents={false} /> : <OpenWater t={t} depth={lost ? 6000 : 4000} center={K} />}
        <Kaiko position={K} rotation={lost ? [lt * 0.7, lt * 0.5, lt * 0.4] : [0, 0.3, 0]} t={t} light={lost ? Math.max(0, 1 - lt / dur) * (Math.sin(t * 20) > 0 ? 1 : 0.3) : 1}
          tether={lost ? 6 : snap ? (lt > dur * 0.35 ? 4 : 40) : 40} tetherCut={snap && lt > dur * 0.35} />
        <pointLight position={add(K, [-5, 6, 8])} intensity={300} distance={35} color="#ffe2c4" />
      </>
    );
    if (v === "cable") { pos = add(K, [5, -4, 9]); look = add(K, [0, 18, 0]); fov = 60; }
    else if (v === "descend") { pos = add(K, [1, 14, 3]); look = add(K, [0, 0, 0]); fov = 50; roll = k * 0.5; }
    else if (snap) { pos = add(K, [7, 3, 8]); look = add(K, [0, 3 + k * 4, 0]); fov = 46; sh = lt > dur * 0.35 && lt < dur * 0.6 ? 0.35 : 0.04; }
    else if (lost) { pos = add(K, [6, 8 + lt * 2, 10]); look = K; fov = 48; }
    else if (onFloor) { pos = [8 * side, FLOOR + 3, 9]; look = [1, FLOOR + 1.2, 0]; fov = 44; }
    else { pos = orbit(K, idx, k, 11, 1.5, 0.8); look = add(K, [0, 1.2, 0]); fov = 46; }
  } else if (kind === "nereus") {
    const N: V3 = [0, -lt * 1.2, 0];
    const crack = v === "implode" ? key(lt, [0.15, 0.35], [0, 1]) : v === "debris" ? 1 : 0;
    content = (
      <>
        <OpenWater t={t} depth={9800} center={N} />
        {crack < 1 && <Nereus position={N} rotation={[0, 0.4, 0]} t={t} crack={crack} />}
        {crack > 0 && <Debris center={N} k={v === "debris" ? 0.6 + lt * 0.3 : key(lt, [0.3, dur], [0, 1])} />}
        <pointLight position={add(N, [-5, 6, 8])} intensity={360} distance={35} color="#ffe2c4" />
        {v === "implode" && lt > 0.25 && lt < 0.6 && <pointLight position={N} intensity={8000} distance={60} color="#ffffff" />}
      </>
    );
    if (v === "close") { pos = add(N, [3.5 * side, 0.6, 4]); look = add(N, [1.5, 0, 0]); fov = 40; }
    else if (v === "implode" || v === "debris") { pos = add(N, [9, 2, 11]); look = N; fov = 46; sh = v === "implode" && lt > 0.25 && lt < 0.9 ? 0.4 : 0.04; }
    else { pos = orbit(N, idx, k, 12, 2, 0.7); look = N; fov = 46; }
  } else if (kind === "hydrophone") {
    content = (
      <>
        <AbyssSet t={t} vents={false} />
        <Hydrophone position={[0, fy(0, 0), 0]} />
        <Hydrophone position={[-14, fy(-14, -10), -10]} />
        <pointLight position={[2, FLOOR + 6, 6]} intensity={260} distance={25} color="#9fdcff" />
        {(p.waves || r() > 0.4) && <SoundRings center={[0, FLOOR + 3, 0]} t={t} />}
      </>
    );
    pos = [10 * side, FLOOR + 3 + k, 12 - k * 2]; look = [0, FLOOR + 2, 0]; fov = 46;
  } else if (kind === "challenger") {
    const floor = v === "floor";
    const D: V3 = floor ? [0, fy(0, 0) + 3.6, 0] : [0, -lt * (v === "side" ? 6 : 2.5), 0];
    content = (
      <>
        {floor ? <AbyssSet t={t} vents={false} jellies={false} lunar /> : <OpenWater t={t} depth={v ? 7000 : 2000} center={D} />}
        <DeepseaChallenger position={D} t={t} fail={v === "fail" ? 1 : 0} />
        <pointLight position={add(D, [-5, 6, 9])} intensity={700} distance={40} color="#ffe2c4" />
        <pointLight position={add(D, [6, -2, -8])} intensity={300} distance={35} color="#5a9cff" />
      </>
    );
    if (v === "descend") { pos = add(D, [2, 12, 4]); look = add(D, [0, -2, 0]); fov = 52; roll = k; }
    else if (v === "side") { pos = add(D, [8, -10 + lt * 6, 6]); look = add(D, [0, 0, 0]); fov = 46; }
    else if (floor) { pos = [12 * side, FLOOR + 3, 12]; look = [0, FLOOR + 2.5, 0]; fov = 50; }
    else if (v === "fail") { pos = add(D, [-3, 4.5, 3.5]); look = add(D, [0, 3, 0]); fov = 40; sh = 0.1; }
    else { pos = orbit(D, idx, k, 17, 1, 0.8); look = add(D, [0, 0.5, 0]); fov = 52; }
  } else if (kind === "limiting" || kind === "bag") {
    const L: V3 = kind === "bag" || v === "search" || v === "reveal" ? [-8, fy(-8, 0) + 3.2, 0] : [0, -lt * 1.5, 0];
    const onFloor = L[1] < FLOOR + 10;
    content = (
      <>
        {onFloor ? <AbyssSet t={t} vents={false} jellies={kind !== "bag"} /> : <OpenWater t={t} depth={8000} center={L} />}
        <LimitingFactor position={L} rotation={[0, v === "search" ? Math.sin(t * 0.5) * 0.3 : 0, 0]} t={t} light={1} />
        {onFloor && <PlasticBag position={[6, fy(6, 0.5) + 0.25, 0.5]} t={t} scale={1.1} />}
        <pointLight position={add(L, [-5, 6, 9])} intensity={650} distance={40} color="#ffe2c4" />
        {kind === "bag" && <pointLight position={[6, FLOOR + 5, 3]} intensity={90} distance={16} color="#fff6e0" />}
      </>
    );
    if (kind === "bag") {
      if (v === 2) { pos = [9.8, fy(6, 0.5) + 2.4, 4.4]; look = [6, fy(6, 0.5) + 0.3, 0.5]; fov = 38; }
      else if (v === 3) { pos = [6 + k * 14, FLOOR + 3 + k * 12, 3 + k * 16]; look = [6, FLOOR + 0.5, 0]; fov = 46; }
      else { pos = [11, FLOOR + 2.5 - k, 5 - k]; look = [6, FLOOR + 0.4, 0.5]; fov = 40 - k * 6; }
    } else if (v === "reveal") { pos = add(L, [-4, 3, 4]); look = add(L, [8 + k * 6, -4, 0.5]); fov = 50 - k * 10; }
    else if (v === "search") { pos = [14, FLOOR + 6, 14]; look = L; fov = 46; }
    else { pos = orbit(L, idx, k, 17, 2, 0.7); look = L; fov = 50; }
  }

  pos = [pos[0] + shake(t, sh, 1), pos[1] + shake(t, sh, 2), pos[2] + shake(t, sh * 0.5, 3)];
  if (pos[1] < fy(pos[0], pos[2]) + 0.8 && pos[1] > FLOOR - 5) pos[1] = fy(pos[0], pos[2]) + 0.8;
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
      <CameraRig pos={pos} look={look} fov={fov} roll={roll} />
      {content}
    </ThreeCanvas>
  );
};

/* какие 3D-кадры есть */
export const KINDS_3D = new Set(["trieste", "archive", "cockpit", "surface", "dive", "zone", "creatures", "angler", "landing", "seafloor", "eyes", "eye", "tentacles", "squid", "kaiko", "nereus", "hydrophone", "challenger", "limiting", "bag"]);
