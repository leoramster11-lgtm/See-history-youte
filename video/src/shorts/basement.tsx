import React from "react";
import * as THREE from "three";
import { Box, Limb } from "../remake/voxel";
import { key, rng } from "../lib/util";
import { Actor, CAST } from "./actor";
import { Beam, BaseLights, Dust, Pendant, Scene, StringLights, useCanvasTex } from "./fx";
import { comicCovers } from "./store";

type V3 = [number, number, number];
const concrete = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#6a6660"; ctx.fillRect(0, 0, 512, 512);
  const r = rng(5); for (let i = 0; i < 2500; i++) { const v = 80 + r() * 50; ctx.fillStyle = `rgba(${v},${v * 0.97},${v * 0.9},0.35)`; ctx.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
  ctx.strokeStyle = "rgba(30,30,30,0.35)"; ctx.lineWidth = 3; for (let y = 0; y < 512; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
};
const Comic: React.FC<{ tex: THREE.Texture; open?: boolean }> = ({ tex, open }) => (
  <group>
    <mesh rotation={[open ? -1.1 : 0, 0, 0]} castShadow><boxGeometry args={[open ? 0.36 : 0.18, 0.012, 0.25]} /><meshStandardMaterial map={tex} /></mesh>
  </group>
);

export const BASE = { table: [0.9, 0, -0.7] as V3, sister: [0.9, 0, -1.2] as V3, jar: [1.15, 0.79, -0.6] as V3 };

export const Basement: React.FC<{ t: number; jar: number; glow?: number; coinsFly?: boolean }> = ({ t, jar, glow = 0, coinsFly }) => {
  const wall = useCanvasTex(512, 512, concrete, []); wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(3, 1.4);
  const comics = useCanvasTex(512, 512, comicCovers, []);
  const sign = useCanvasTex(640, 300, (ctx) => {
    ctx.fillStyle = "#e8d9b0"; ctx.fillRect(0, 0, 640, 300); ctx.strokeStyle = "#7a3a1a"; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 620, 280);
    ctx.fillStyle = "#c0392b"; ctx.font = "800 74px Brico"; ctx.textAlign = "center"; ctx.fillText("COMIC", 320, 100); ctx.fillText("LIBRARY", 320, 175);
    ctx.fillStyle = "#1e3a5a"; ctx.font = "800 54px Brico"; ctx.fillText("10¢ · 2 HRS", 320, 255);
  }, []);
  const r = rng(77);
  const crateRows = Array.from({ length: 3 }, (_, i) => i);
  const coins = Math.floor(jar);
  return (
    <group>
      <Scene bg="#0d0a08" />
      <BaseLights amb={0.16} keyI={0.35} kpos={[-1, 3, 2]} rimI={0.7} rimColor="#6f9cff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[6, 5]} /><meshStandardMaterial map={wall} color="#8a8580" roughness={0.85} /></mesh>
      <mesh position={[0, 1.2, -2.2]} receiveShadow><planeGeometry args={[6, 2.4]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      <mesh position={[-2.6, 1.2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[5, 2.4]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      <mesh position={[2.6, 1.2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[5, 2.4]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[6, 5]} /><meshStandardMaterial color="#1a1512" /></mesh>
      {/* трубы под потолком */}
      {[[-1.8, 2.25, "#8a5a3a"], [-1.5, 2.3, "#6f7a80"], [1.9, 2.2, "#8a5a3a"]].map(([x, y, c], i) => (
        <mesh key={i} position={[x as number, y as number, -0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.05, 0.05, 4.6, 12]} /><meshStandardMaterial color={c as string} metalness={0.6} roughness={0.4} /></mesh>
      ))}
      {/* котёл */}
      <group position={[2.1, 0, -1.7]}>
        <mesh position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.35, 0.35, 1.4, 20]} /><meshStandardMaterial color="#4a5050" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 0.35, 0.34]}><boxGeometry args={[0.2, 0.12, 0.02]} /><meshStandardMaterial color="#ff6a20" emissive="#ff5a10" emissiveIntensity={2.5} toneMapped={false} /></mesh>
        <pointLight position={[0, 0.35, 0.6]} color="#ff7a30" intensity={1.2} distance={2} />
        <mesh position={[0, 1.8, 0]}><cylinderGeometry args={[0.08, 0.08, 0.8, 10]} /><meshStandardMaterial color="#6f7a80" metalness={0.6} /></mesh>
      </group>
      {/* лестница со светом сверху */}
      <group position={[-2.1, 0, -1.3]}>
        {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[0, 0.13 + i * 0.26, 1.2 - i * 0.28]} s={[0.8, 0.05, 0.3]} c="#6b4429" />)}
        <Limb a={[0.42, 0.1, 1.4]} b={[0.42, 2.6, -1.1]} w={0.05} c="#3a2414" />
        <Beam from={[0, 2.6, -1.3]} to={[0.3, 0, 1.0]} r0={0.25} r1={0.9} color="#fff0c8" opacity={0.16} />
        <pointLight position={[0, 2.2, -0.9]} color="#fff0c8" intensity={2} distance={4} />
      </group>
      {/* полки-ящики с комиксами вдоль задней стены */}
      {crateRows.map((row) => Array.from({ length: 5 }, (_, i) => (
        <group key={row + "_" + i} position={[-1.5 + i * 0.52, 0.2 + row * 0.42, -1.95]}>
          <Box p={[0, 0, 0]} s={[0.5, 0.4, 0.32]} c={["#a4774a", "#8a6038", "#b08550"][(i + row) % 3]} />
          {Array.from({ length: 9 }, (_, j) => <mesh key={j} position={[-0.2 + j * 0.05, 0.04, 0.05]} rotation={[0, 0, (r() - 0.5) * 0.25]} castShadow><boxGeometry args={[0.03, 0.28, 0.22]} /><meshStandardMaterial map={comics} /></mesh>)}
        </group>
      )))}
      <mesh position={[0.2, 1.75, -2.18]}><planeGeometry args={[1.2, 0.56]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.25} roughness={0.8} /></mesh>
      {/* гирлянды и лампочка */}
      <StringLights a={[-2.5, 2.3, -2.1]} b={[2.5, 2.25, -0.4]} t={t} n={22} sag={0.35} />
      <StringLights a={[-2.5, 2.25, 0.6]} b={[2.5, 2.3, -1.6]} t={t + 1} n={22} sag={0.3} />
      <pointLight position={[0, 1.9, -1]} color="#ffb870" intensity={1.6} distance={5} />
      <Pendant p={[0.9, 2.0, -0.7]} power={2.4} len={0.4} shadow t={t} />
      {/* стол с банкой */}
      <group position={BASE.table}>
        <Box p={[0, 0.74, 0]} s={[1.1, 0.05, 0.6]} c="#7a5032" />
        {[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z], i) => <Box key={i} p={[x, 0.36, z]} s={[0.05, 0.72, 0.05]} c="#5a3a24" />)}
        <group position={[-0.25, 0.77, 0.1]}><Box p={[0, 0.08, 0]} s={[0.26, 0.16, 0.12]} c="#2a4a3a" /><Box p={[0, 0.17, 0]} s={[0.24, 0.02, 0.1]} c="#e8d9b0" /></group>
        {/* банка с монетами */}
        <group position={[0.25, 0.77, 0.1]}>
          <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.1, 0.1, 0.26, 24, 1, true]} /><meshStandardMaterial color="#cfefff" transparent opacity={0.3} roughness={0.05} side={THREE.DoubleSide} /></mesh>
          {Array.from({ length: Math.min(60, coins) }, (_, i) => (
            <mesh key={i} position={[Math.sin(i * 2.4) * 0.05, 0.01 + i * 0.0042, Math.cos(i * 2.4) * 0.05]} rotation={[0.3 * Math.sin(i), 0, 0.3 * Math.cos(i)]}>
              <cylinderGeometry args={[0.028, 0.028, 0.005, 14]} /><meshStandardMaterial color={glow > 0 ? "#f6c453" : "#dfe3ea"} metalness={0.6} roughness={0.2} emissive={glow > 0 ? "#ff9a20" : "#30343a"} emissiveIntensity={glow * 2 + 0.3} toneMapped={glow === 0} />
            </mesh>
          ))}
          {glow > 0 && <pointLight position={[0, 0.3, 0.1]} color="#ffc060" intensity={4 * glow} distance={3} />}
        </group>
      </group>
      {coinsFly && Array.from({ length: 24 }, (_, i) => {
        const ph = ((t * 0.7 + i / 24) % 1);
        const a = i * 2.39;
        return <mesh key={i} position={[BASE.jar[0] + Math.cos(a) * ph * 1.4, BASE.jar[1] + 0.2 + ph * 1.2 - ph * ph * 0.8, BASE.jar[2] + Math.sin(a) * ph * 0.8 + 0.3]} rotation={[t * 6 + i, i, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.006, 14]} /><meshStandardMaterial color="#f6c453" emissive="#ff9a20" emissiveIntensity={1.5} metalness={0.5} roughness={0.2} toneMapped={false} />
        </mesh>;
      })}
      <Dust t={t} center={[0, 1.2, -0.6]} size={[4, 2.2, 3]} n={220} color="#ffd8a0" />
      {/* ---------- Актёры ---------- */}
      <Actor t={t} seed={7} {...CAST.sister} pos={BASE.sister} rotY={0} scale={0.68} sit={1} mood="smile" look={[0.9, 0.9, 0.8]}
        handL={key(t, [58.7, 59.0, 59.4, 59.7], [0, 1, 1, 0]) > 0.5 ? [0.25, 1.66, 0.75] : [0.22, 1.52, 0.5]} handR={[-0.22, 1.52, 0.5]} />
      {/* очередь детей с монетками */}
      <Actor t={t} seed={8} {...CAST.kidA} pos={[0.85, 0, 0.25]} rotY={Math.PI} scale={0.66} mood="happy" look={[0.9, 0.9, -1.1]}
        handR={[-0.1, 1.2, 0.35]} hold={<mesh><cylinderGeometry args={[0.03, 0.03, 0.006, 14]} /><meshStandardMaterial color="#dfe3ea" metalness={0.6} /></mesh>} />
      <Actor t={t} seed={9} {...CAST.kidB} pos={[0.95, 0, 0.85]} rotY={Math.PI + 0.2} scale={0.64} mood="smile" look={[0.9, 1.0, -1.1]} />
      {/* читатели */}
      <Actor t={t} seed={10} {...CAST.kidA} shirt="#9b5de5" pos={[-1.3, 0, -0.9]} rotY={0.5} scale={0.64} sit={1} mood="happy" look={[-1.05, 0.55, -0.55]}
        handL={[0.12, 1.12, 0.32]} handR={[-0.12, 1.12, 0.32]} hold={<group position={[0.12, 0.02, 0.02]}><Comic tex={comics} open /></group>} />
      {/* Роберт и Майк отдыхают */}
      <Actor t={t} seed={1} {...CAST.robert} pos={[-0.85, 0, 0.55]} rotY={0.7} scale={0.72} sit={1} mood="happy" look={[0.9, 0.9, -0.6]}
        handL={[0.12, 1.75, -0.1]} handR={[-0.12, 1.75, -0.1]} />
      <Actor t={t} seed={2} {...CAST.mike} pos={[-0.15, 0, 1.05]} rotY={0.3} scale={0.72} sit={1} mood="smile" look={[0.9, 0.9, -0.6]}
        handL={[0.12, 1.75, -0.1]} handR={[-0.12, 1.75, -0.1]} />
      {/* мешки-пуфы под ними */}
      <mesh position={[-0.85, 0.22, 0.55]} scale={[1, 0.6, 1]} castShadow><sphereGeometry args={[0.36, 16, 12]} /><meshStandardMaterial color="#b03a2e" roughness={0.8} /></mesh>
      <mesh position={[-0.15, 0.22, 1.05]} scale={[1, 0.6, 1]} castShadow><sphereGeometry args={[0.36, 16, 12]} /><meshStandardMaterial color="#2e6ab0" roughness={0.8} /></mesh>
      <Box p={[-1.3, 0.22, -0.9]} s={[0.45, 0.44, 0.35]} c="#a4774a" />
    </group>
  );
};

/* ================= КОЛЁСА: «застрял навсегда» ================= */
export const Wheels: React.FC<{ t: number; gold?: boolean }> = ({ t }) => (
  <group>
    <Scene bg="#0d1116" fog={[4, 12]} />
    <BaseLights amb={0.25} keyI={0.9} keyColor="#cfd8ff" rimI={1.6} rimColor="#9ab6ff" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#1a1f26" roughness={0.9} /></mesh>
    {[[-2.6, -1.5], [0, 0], [2.6, -1.5], [-1.3, -4], [1.3, -4], [-3.9, -5], [3.9, -5]].map(([x, z], k) => (
      <group key={k} position={[x, 0, z]}>
        <group position={[0, 1.25, 0]} rotation={[0, 0, t * 2.4 + k]}>
          {[-0.5, 0.5].map((zz) => <mesh key={zz} position={[0, 0, zz]} castShadow><torusGeometry args={[1.15, 0.03, 8, 48]} /><meshStandardMaterial color="#9aa0a8" metalness={0.7} roughness={0.3} /></mesh>)}
          {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 1.0, 5]} /><meshStandardMaterial color="#7a8088" metalness={0.6} /></mesh>; })}
        </group>
        <Box p={[0, 0.62, -0.58]} s={[0.07, 1.25, 0.07]} c="#3a3e44" />
        <Actor t={t + k * 0.37} seed={20 + k} {...CAST.worker} pos={[0, 0.11, 0]} rotY={Math.PI / 2} scale={0.88} walk={t * 13 + k} mood="sad" look={[3, 1.2, 0]}
          hold={<Box p={[0, -0.12, 0.05]} s={[0.24, 0.18, 0.06]} c="#3a2a1e" />} />
        <pointLight position={[0, 2.6, 0.6]} color="#bcd0ff" intensity={0.9} distance={3.5} />
      </group>
    ))}
  </group>
);
