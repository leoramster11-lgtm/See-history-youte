import React from "react";
import * as THREE from "three";
import { Box } from "../remake/voxel";
import { key, rng } from "../lib/util";
import { Actor, CAST, Mood } from "./actor";
import { BaseLights, Dust, Scene, SlabBeam, useCanvasTex } from "./fx";

type V3 = [number, number, number];

const panel = (ctx: CanvasRenderingContext2D) => {
  for (let x = 0; x < 512; x += 64) { const v = 70 + ((x / 64) % 3) * 8; ctx.fillStyle = `rgb(${v + 30},${v * 0.7},${v * 0.45})`; ctx.fillRect(x, 0, 64, 512); ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x, 0, 3, 512); }
  const r = rng(3); for (let i = 0; i < 500; i++) { ctx.fillStyle = `rgba(30,15,5,${r() * 0.15})`; ctx.fillRect(r() * 512, r() * 512, 2, 30 + r() * 60); }
};
const rug = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#6a1e22"; ctx.fillRect(0, 0, 512, 340); ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 14; ctx.strokeRect(20, 20, 472, 300);
  ctx.strokeStyle = "#1e3a5a"; ctx.lineWidth = 8; ctx.strokeRect(50, 50, 412, 240);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#d9a441" : "#1e3a5a"; ctx.beginPath(); ctx.arc(256, 170, 100 - i * 15, 0, Math.PI * 2); ctx.fill(); }
};
const billTex = (v: string) => (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#cfe0c0"; ctx.fillRect(0, 0, 256, 110); ctx.strokeStyle = "#2f5a32"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 98);
  ctx.fillStyle = "#2f5a32"; ctx.beginPath(); ctx.ellipse(128, 55, 30, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.font = "800 40px Brico"; ctx.fillText(v, 18, 48); ctx.fillText(v, 200, 96);
};

export const OFFICE = { rich: [0, 0, -1.25] as V3, robert: [0.15, 0, 0.75] as V3, mike: [-0.45, 0, 0.85] as V3, clock: [-1.0, 2.0, -1.97] as V3, desk: [0, 0, -0.6] as V3 };

/* ---------- Часы (стрелки по времени ожидания) ---------- */
export const WallClock: React.FC<{ p: V3; minutes: number; s?: number }> = ({ p, minutes, s = 1 }) => {
  const face = useCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = "#f4ecd8"; ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2a1d17"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "700 30px SpaceMono";
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; ctx.fillRect(128 + Math.sin(a) * 116 - 1, 128 - Math.cos(a) * 116 - 1, i % 5 ? 2 : 5, i % 5 ? 2 : 5); }
  }, []);
  const mA = -(minutes / 60) * Math.PI * 2, hA = -((3 + minutes / 60) / 12) * Math.PI * 2;
  return (
    <group position={p} scale={s}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.36, 0.36, 0.06, 40]} /><meshStandardMaterial color="#5a3a1e" metalness={0.3} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.032]}><circleGeometry args={[0.31, 40]} /><meshStandardMaterial map={face} emissiveMap={face} emissive="#ffffff" emissiveIntensity={0.15} /></mesh>
      <group position={[0, 0, 0.04]} rotation={[0, 0, hA]}><Box p={[0, 0.08, 0]} s={[0.025, 0.17, 0.008]} c="#111" cast={false} /></group>
      <group position={[0, 0, 0.045]} rotation={[0, 0, mA]}><Box p={[0, 0.12, 0]} s={[0.016, 0.25, 0.008]} c="#111" cast={false} /></group>
      <group position={[0, 0, 0.05]} rotation={[0, 0, -minutes * Math.PI * 2]}><Box p={[0, 0.1, 0]} s={[0.006, 0.24, 0.006]} c="#c0392b" cast={false} /></group>
    </group>
  );
};

export type OfficeState = {
  richMood?: Mood; richTalk?: number; richLean?: number; richLook?: V3; richHand?: "desk" | "point" | "push" | "phone";
  robert?: "door" | "wait" | "shout" | "front" | "none"; robertMood?: Mood; robertTalk?: number; mike?: boolean; mikeMood?: Mood;
  minutes?: number; sun?: number; money?: number; shake?: number; noHead?: number; spin?: boolean; shakeNo?: number;
};
export const Office: React.FC<{ t: number; s: OfficeState }> = ({ t, s }) => {
  const wall = useCanvasTex(512, 512, panel, []); wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(3, 1);
  const rugT = useCanvasTex(512, 340, rug, []);
  const b1 = useCanvasTex(256, 110, billTex("1"), []), b2 = useCanvasTex(256, 110, billTex("2"), []), b5 = useCanvasTex(256, 110, billTex("5"), []);
  const books = rng(31);
  const sun = s.sun ?? 0; // 0 — день, 1 — вечер (таймлапс)
  const sunCol = new THREE.Color("#ffe6b0").lerp(new THREE.Color("#ff8a4a"), sun);
  const money = s.money ?? 0;
  const rh = s.richHand ?? "desk";
  const robert = s.robert ?? "none";
  // поза Роберта в ожидании (таймлапс): стоит → руки скрещены → сидит
  const waitStage = Math.floor(key(t, [15.6, 17.6], [0, 2.99], (x) => x));
  return (
    <group>
      <Scene bg="#120c08" />
      <BaseLights amb={0.2} keyI={0.5} kpos={[1.5, 3, 3]} rimI={0.8} rimColor="#88aaff" />
      {/* комната */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[5, 5]} /><meshStandardMaterial color="#3a2618" roughness={0.6} /></mesh>
      <mesh position={[0, 0.006, -0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2.6, 1.8]} /><meshStandardMaterial map={rugT} roughness={0.95} /></mesh>
      <mesh position={[0, 1.4, -2]} receiveShadow><planeGeometry args={[5, 2.8]} /><meshStandardMaterial map={wall} roughness={0.8} /></mesh>
      <mesh position={[-2, 1.4, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[5, 2.8]} /><meshStandardMaterial map={wall} roughness={0.8} /></mesh>
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[5, 5]} /><meshStandardMaterial color="#1a120c" /></mesh>
      {/* правая стена с окном и жалюзи */}
      <group position={[2, 0, 0]}>
        <Box p={[0, 1.4, -1.45]} s={[0.1, 2.8, 1.1]} c="#5a3a22" />
        <Box p={[0, 1.4, 1.6]} s={[0.1, 2.8, 1.8]} c="#5a3a22" />
        <Box p={[0, 0.4, 0.05]} s={[0.1, 0.8, 2.0]} c="#5a3a22" />
        <Box p={[0, 2.55, 0.05]} s={[0.1, 0.5, 2.0]} c="#5a3a22" />
        <mesh position={[0.08, 1.55, 0.05]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[2, 1.5]} /><meshBasicMaterial color={sunCol} toneMapped={false} /></mesh>
        {Array.from({ length: 14 }, (_, i) => <Box key={i} p={[-0.03, 0.85 + i * 0.105, 0.05]} r={[0, 0, 0.5]} s={[0.012, 0.06, 2.0]} c="#d9c9a8" cast />)}
      </group>
      <directionalLight position={[5, 2.6 - sun * 0.8, 0.6]} target-position={[-0.5, 0, -0.4]} intensity={2.6 - sun * 0.8} color={sunCol} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0006} />
      {Array.from({ length: 7 }, (_, i) => (
        <SlabBeam key={i} p={[0.6, 1.0 + i * 0.16 - sun * 0.25, 0.05]} r={[0, 0, 0.38 + sun * 0.25]} s={[3.0, 0.05, 1.9]} color={`#${sunCol.getHexString()}`} opacity={0.07} />
      ))}
      <Dust t={t} center={[0.8, 1.3, 0]} size={[2.4, 1.6, 2]} n={240} />
      {/* книжный шкаф слева */}
      <group position={[-1.8, 0, -0.6]}>
        <Box p={[0, 1.1, 0]} s={[0.4, 2.2, 1.4]} c="#3a2414" />
        {[0.35, 0.8, 1.25, 1.7].map((y) => (
          <group key={y}>
            <Box p={[0.05, y, 0]} s={[0.36, 0.03, 1.3]} c="#5a3a22" />
            {Array.from({ length: 16 }, (_, i) => { const h = 0.22 + books() * 0.14; return <Box key={i} p={[0.08, y + 0.015 + h / 2, -0.6 + i * 0.078]} s={[0.24, h, 0.06]} c={["#7a1e22", "#1e3a5a", "#2e5a32", "#8a6a2a", "#4a2a5a", "#c9b48c"][Math.floor(books() * 6)]} />; })}
          </group>
        ))}
      </group>
      {/* сейф, картотека, вешалка, растение, рамка */}
      <group position={[-1.55, 0, 1.2]}>
        <Box p={[0, 0.4, 0]} s={[0.6, 0.8, 0.6]} c="#2f3a38" metal={0.6} rough={0.35} />
        <mesh position={[0.31, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.03, 24]} /><meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.25} /></mesh>
        <Box p={[0.31, 0.25, 0.18]} s={[0.03, 0.03, 0.12]} c="#c9a227" metal={0.8} />
      </group>
      <group position={[1.4, 0, -1.65]}>
        <Box p={[0, 0.65, 0]} s={[0.5, 1.3, 0.55]} c="#5a5f5a" metal={0.4} rough={0.5} />
        {[0.3, 0.7, 1.1].map((y) => <Box key={y} p={[0, y, 0.28]} s={[0.12, 0.04, 0.02]} c="#c9a227" metal={0.7} />)}
        <mesh position={[0, 1.45, 0]}><cylinderGeometry args={[0.12, 0.1, 0.2, 14]} /><meshStandardMaterial color="#8a5a3a" /></mesh>
        {[[0, 1.68], [-0.08, 1.8], [0.08, 1.84], [0, 1.95]].map(([x, y], i) => <Box key={i} p={[x, y, 0]} s={[0.16, 0.14, 0.16]} c={i % 2 ? "#3f7a4a" : "#4f9358"} />)}
      </group>
      <group position={[0.75, 2.0, -1.97]}>
        <Box p={[0, 0, 0]} s={[0.6, 0.45, 0.03]} c="#c9a227" metal={0.6} rough={0.3} />
        <mesh position={[0, 0, 0.017]}><planeGeometry args={[0.5, 0.35]} /><meshStandardMaterial map={b1} /></mesh>
      </group>
      <WallClock p={OFFICE.clock} minutes={s.minutes ?? 0} />
      {/* стол */}
      <group position={OFFICE.desk}>
        <Box p={[0, 0.74, 0]} s={[1.7, 0.06, 0.85]} c="#4a2a16" rough={0.35} />
        <Box p={[0, 0.38, -0.05]} s={[1.6, 0.7, 0.7]} c="#3a2010" />
        {[-0.55, 0.55].map((x) => [0.2, 0.42, 0.62].map((y) => <Box key={x + "" + y} p={[x, y, 0.31]} s={[0.4, 0.16, 0.02]} c="#4a2a16" />))}
        {[-0.55, 0.55].map((x) => [0.2, 0.42, 0.62].map((y) => <Box key={"h" + x + y} p={[x, y, 0.33]} s={[0.08, 0.02, 0.02]} c="#c9a227" metal={0.7} />))}
        {/* банкирская лампа */}
        <group position={[-0.6, 0.77, -0.2]}>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.08, 0.1, 0.04, 20]} /><meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.25} /></mesh>
          <Box p={[0, 0.17, 0]} s={[0.02, 0.3, 0.02]} c="#c9a227" metal={0.8} />
          <mesh position={[0, 0.33, 0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.3, 20, 1, false, 0, Math.PI]} /><meshStandardMaterial color="#1f7a4a" emissive="#1f7a4a" emissiveIntensity={0.9} side={THREE.DoubleSide} roughness={0.2} /></mesh>
          <mesh position={[0, 0.3, 0.06]}><boxGeometry args={[0.1, 0.02, 0.26]} /><meshStandardMaterial color="#fff6dc" emissive="#ffd890" emissiveIntensity={5} toneMapped={false} /></mesh>
          <pointLight position={[0.1, 0.22, 0.1]} color="#ffd08a" intensity={2.2} distance={3} decay={1.6} />
        </group>
        {/* бумаги, гроссбух, телефон, табличка, касса-коробка */}
        {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[0.05 + i * 0.01, 0.775 + i * 0.004, 0.05 - i * 0.01]} r={[0, 0.2 * Math.sin(i), 0]} s={[0.24, 0.004, 0.32]} c="#f1ead6" />)}
        <Box p={[0.35, 0.79, -0.1]} s={[0.34, 0.04, 0.26]} c="#5a1e22" />
        <group position={[0.65, 0.77, -0.2]}>
          <Box p={[0, 0.05, 0]} s={[0.22, 0.1, 0.24]} c="#151515" rough={0.3} />
          <mesh position={[0, 0.1, 0.04]} rotation={[-0.4, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.02, 20]} /><meshStandardMaterial color="#e8e0c8" /></mesh>
          {rh !== "phone" && <Box p={[0, 0.15, -0.04]} s={[0.26, 0.05, 0.06]} c="#151515" rough={0.3} />}
        </group>
        <Box p={[0, 0.8, 0.33]} s={[0.36, 0.08, 0.05]} c="#c9a227" metal={0.7} rough={0.3} />
        {/* деньги-предложения */}
        {money >= 1 && <mesh position={[-0.15, 0.785, 0.18]} castShadow><cylinderGeometry args={[0.04, 0.04, 0.008, 24]} /><meshStandardMaterial color="#dfe3ea" metalness={0.7} roughness={0.2} emissive="#3a3f48" /></mesh>}
        {[[2, b1, 0.0, 0.2], [3, b2, 0.18, 0.12], [3, b2, 0.2, 0.15], [4, b5, -0.05, 0.08], [4, b5, -0.02, 0.1], [4, b5, 0.01, 0.12]].map(([lvl, tex, x, z], i) => (
          money >= (lvl as number) && (
            <mesh key={i} position={[x as number, 0.78 + i * 0.006, z as number]} rotation={[-Math.PI / 2, 0, i * 0.3]} castShadow>
              <planeGeometry args={[0.32, 0.14]} /><meshStandardMaterial map={tex as THREE.Texture} side={THREE.DoubleSide} emissiveMap={tex as THREE.Texture} emissive="#ffffff" emissiveIntensity={money >= 4 ? 0.25 : 0.05} />
            </mesh>
          )
        ))}
        {s.spin && <mesh position={[0, 0.83, 0.15]} rotation={[0.25 * Math.sin(t * 3), t * 14, 0.25 * Math.cos(t * 3)]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.008, 28]} /><meshStandardMaterial color="#dfe3ea" metalness={0.8} roughness={0.15} emissive="#30343a" /></mesh>}
        {money >= 4 && <pointLight position={[0, 1.0, 0.2]} color="#ffd26a" intensity={1.6} distance={1.6} decay={2} />}
      </group>
      {/* кресло босса */}
      <group position={[0, 0, -1.35]}>
        <Box p={[0, 0.45, 0]} s={[0.6, 0.12, 0.55]} c="#5a1e14" rough={0.4} />
        <Box p={[0, 0.95, -0.25]} s={[0.62, 0.9, 0.12]} c="#5a1e14" rough={0.4} />
        {[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.3, 0.66, 0]} s={[0.08, 0.06, 0.5]} c="#3a120c" />)}
      </group>
      {/* лавка у стены для ожидания */}
      <group position={[-1.5, 0, 0.35]}>
        <Box p={[0, 0.42, 0]} s={[0.45, 0.06, 1.1]} c="#6b4429" />
        {[-0.45, 0.45].map((z) => <Box key={z} p={[0, 0.2, z]} s={[0.4, 0.4, 0.05]} c="#5a3a22" />)}
      </group>
      {/* ---------- Актёры ---------- */}
      <Actor t={t} seed={3} {...CAST.rich} pos={OFFICE.rich} rotY={0} sit={1} mood={s.richMood ?? "neutral"} talk={s.richTalk ?? 0} lean={s.richLean ?? 0.05}
        look={s.richLook ?? [0.15, 1.1, 0.75]}
        handL={rh === "phone" ? [0.2, 1.55, 0.06] : rh === "point" ? [0.16, 1.5, 0.62] : rh === "push" ? [0.18, 1.2, 0.66] : [0.25, 1.18, 0.48]}
        handR={rh === "push" ? [-0.15, 1.2, 0.7] : [-0.25, 1.18, 0.48]}
        holdL={rh === "phone" ? <Box p={[0.02, 0.02, 0.02]} s={[0.05, 0.18, 0.05]} c="#151515" /> : undefined} />
      {robert === "door" && <Actor t={t} seed={1} {...CAST.robert} pos={[0.3, 0, 1.3]} rotY={Math.PI} scale={0.72} mood={s.robertMood ?? "angry"} look={[0, 1.2, -1.2]} />}
      {robert === "wait" && (
        waitStage < 2
          ? <Actor t={t} seed={1} {...CAST.robert} pos={waitStage === 0 ? [0.3, 0, 1.2] : [-0.6, 0, 1.0]} rotY={Math.PI - (waitStage ? 0.5 : 0)} scale={0.72} mood={waitStage ? "sad" : "angry"}
              look={waitStage ? OFFICE.clock : [0, 1.2, -1.2]} handL={waitStage ? [-0.05, 1.12, 0.2] : undefined} handR={waitStage ? [0.05, 1.08, 0.22] : undefined} />
          : <Actor t={t} seed={1} {...CAST.robert} pos={[-1.5, 0, 0.35]} rotY={Math.PI / 2} scale={0.72} sit={1} mood="sad" look={OFFICE.clock} />
      )}
      {(robert === "shout" || robert === "front") && (
        <Actor t={t} seed={1} {...CAST.robert} pos={OFFICE.robert} rotY={Math.PI} scale={0.72} mood={s.robertMood ?? "angry"} talk={s.robertTalk ?? 0} shake={robert === "shout" ? 1 : 0}
          look={[0 + (s.shakeNo ?? 0) * Math.sin(t * 16) * 0.9, 1.3, -1.25]} lean={robert === "shout" ? 0.12 : 0}
          handL={robert === "shout" ? [0.2, 0.95, 0.25] : undefined} handR={robert === "shout" ? [-0.2, 0.95, 0.25] : undefined} />
      )}
      {s.mike && <Actor t={t} seed={2} {...CAST.mike} pos={OFFICE.mike} rotY={Math.PI - 0.15} scale={0.72} mood={s.mikeMood ?? "neutral"} look={[0 + (s.shakeNo ?? 0) * Math.sin(t * 16 + 1) * 0.9, 1.2, -1.2]} />}
    </group>
  );
};
