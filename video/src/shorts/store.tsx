import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, hash3 } from "../remake/voxel";
import { key, rng } from "../lib/util";
import { Actor, CAST } from "./actor";
import { BaseLights, Dust, Pendant, Scene, SlabBeam, useCanvasTex } from "./fx";

type V3 = [number, number, number];

/* ---------- Текстуры ---------- */
const tiles = (ctx: CanvasRenderingContext2D) => {
  const r = rng(4);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = (x + y) % 2 ? 205 + r() * 20 : 60 + r() * 15;
    ctx.fillStyle = (x + y) % 2 ? `rgb(${v},${v * 0.95},${v * 0.84})` : `rgb(${v * 1.1},${v * 0.9},${v * 0.75})`;
    ctx.fillRect(x * 64, y * 64, 64, 64);
  }
  for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(40,30,20,${r() * 0.12})`; ctx.fillRect(r() * 1024, r() * 1024, 4 + r() * 30, 2 + r() * 6); }
};
const wallpaper = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#d8c7a2"; ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { ctx.fillStyle = "#c9b48c"; ctx.fillRect(x, 0, 22, 512); ctx.fillStyle = "#b9564a"; ctx.fillRect(x + 30, 0, 4, 512); }
  const r = rng(9); for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(80,60,30,${r() * 0.08})`; ctx.fillRect(r() * 512, r() * 512, 20, 20); }
};
const poster = (title: string, sub: string, bg: string, fg: string) => (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 360); ctx.strokeStyle = fg; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 236, 340);
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.font = "800 54px Brico"; ctx.fillText(title, 128, 150);
  ctx.font = "700 30px SpaceMono"; ctx.fillText(sub, 128, 220); ctx.beginPath(); ctx.arc(128, 290, 30, 0, Math.PI * 2); ctx.fill();
};
export const comicCovers = (ctx: CanvasRenderingContext2D) => {
  const cols = ["#e63946", "#f4a261", "#2a9d8f", "#457b9d", "#e9c46a", "#9b5de5", "#00bbf9", "#f15bb5"];
  const r = rng(21);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const X = x * 128, Y = y * 128;
    ctx.fillStyle = cols[(x + y * 3) % 8]; ctx.fillRect(X, Y, 128, 128);
    ctx.fillStyle = "#fff"; ctx.fillRect(X + 6, Y + 6, 116, 26); ctx.fillStyle = "#111"; ctx.font = "800 20px Brico"; ctx.fillText(["POW!", "ZAP", "HERO", "WOW", "BAM", "ACE"][(x + y) % 6], X + 12, Y + 27);
    ctx.fillStyle = cols[(x + y * 5 + 3) % 8]; ctx.beginPath(); ctx.arc(X + 64, Y + 82, 30 + r() * 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111"; ctx.fillRect(X + 54, Y + 70, 6, 6); ctx.fillRect(X + 70, Y + 70, 6, 6);
  }
};

/* ---------- Товары на полках (инстансы) ---------- */
const Products: React.FC<{ x0: number; x1: number; z: number; ys: number[] }> = ({ x0, x1, z, ys }) => {
  const meshes = useMemo(() => {
    const r = rng(Math.round(x0 * 100 + z * 10));
    const cols = ["#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#2980b9", "#8e44ad", "#ecf0f1", "#d35400", "#16a085", "#7f8c8d"];
    const can = new THREE.CylinderGeometry(0.05, 0.05, 0.13, 14), box = new THREE.BoxGeometry(0.16, 0.26, 0.07), bot = new THREE.CylinderGeometry(0.035, 0.04, 0.26, 12), jar = new THREE.CylinderGeometry(0.055, 0.055, 0.15, 14);
    const mk = (g: THREE.BufferGeometry, n: number, rough = 0.45) => { const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0.1 }), n); im.castShadow = true; im.receiveShadow = true; return im; };
    const items: { k: number; x: number; y: number; c: string; rz: number }[] = [];
    ys.forEach((y) => {
      let x = x0 + 0.06;
      while (x < x1 - 0.1) {
        const k = Math.floor(r() * 4); const w = [0.11, 0.18, 0.09, 0.12][k];
        const c = cols[Math.floor(r() * cols.length)];
        const reps = 1 + Math.floor(r() * 3);
        for (let i = 0; i < reps && x < x1 - 0.1; i++) { items.push({ k, x, y, c, rz: (r() - 0.5) * 0.15 }); x += w; }
        if (r() < 0.12) x += 0.12;
      }
    });
    const geos = [can, box, bot, jar]; const ims = geos.map((g, i) => mk(g, items.filter((it) => it.k === i).length || 1, i === 2 ? 0.15 : 0.45));
    const idx = [0, 0, 0, 0]; const o = new THREE.Object3D(); const col = new THREE.Color();
    items.forEach((it) => {
      const h = [0.13, 0.26, 0.26, 0.15][it.k];
      o.position.set(it.x, it.y + h / 2, z + (it.k === 1 ? 0 : (r() - 0.5) * 0.06)); o.rotation.set(0, it.rz, 0); o.updateMatrix();
      ims[it.k].setMatrixAt(idx[it.k], o.matrix); ims[it.k].setColorAt(idx[it.k], col.set(it.c)); idx[it.k]++;
    });
    return ims;
  }, [x0, x1, z, ys]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};

const ShelfUnit: React.FC<{ x0: number; x1: number; z: number; h?: number; levels?: number[] }> = ({ x0, x1, z, h = 2.2, levels = [0.3, 0.75, 1.2, 1.65] }) => {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  return (
    <group>
      <Box p={[cx, h / 2, z - 0.17]} s={[w, h, 0.03]} c="#5a3a24" />
      {[x0, x1].map((x) => <Box key={x} p={[x, h / 2, z]} s={[0.05, h, 0.36]} c="#6b4429" />)}
      {levels.map((y) => (
        <group key={y}>
          <Box p={[cx, y, z]} s={[w, 0.035, 0.36]} c="#7a5032" />
          <Box p={[cx, y - 0.03, z + 0.18]} s={[w, 0.04, 0.012]} c="#e8dcc0" cast={false} />
          {Array.from({ length: Math.floor(w / 0.45) }, (_, i) => <Box key={i} p={[x0 + 0.25 + i * 0.45, y - 0.03, z + 0.19]} s={[0.08, 0.035, 0.005]} c={i % 3 ? "#ffffff" : "#ffd84a"} cast={false} />)}
        </group>
      ))}
      <Products x0={x0} x1={x1} z={z} ys={levels.map((y) => y + 0.018)} />
    </group>
  );
};

const Crate: React.FC<{ p: V3; fruit: string; seed: number }> = ({ p, fruit, seed }) => {
  const r = rng(seed);
  return (
    <group position={p}>
      <Box p={[0, 0.12, 0]} s={[0.42, 0.24, 0.32]} c="#a4774a" />
      {[-0.08, 0.0, 0.08].map((y) => <Box key={y} p={[0, 0.12 + y, 0.162]} s={[0.42, 0.035, 0.005]} c="#8a6038" cast={false} />)}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[(r() - 0.5) * 0.34, 0.25 + r() * 0.06, (r() - 0.5) * 0.24]} castShadow>
          <sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color={fruit} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- Комиксы: стопка и полёт в бак ---------- */
export const ComicStack: React.FC<{ p: V3; n: number; tex: THREE.Texture }> = ({ p, n, tex }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} position={[Math.sin(i * 2.3) * 0.015, i * 0.012, Math.cos(i * 1.7) * 0.015]} rotation={[0, Math.sin(i) * 0.15, 0]} castShadow>
        <boxGeometry args={[0.2, 0.011, 0.28]} /><meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

export const STORE = {
  rich: [2.45, 0, -0.75] as V3, robert: [-1.45, 0, -2.25] as V3, mike: [-0.25, 0, -2.25] as V3,
  officeDoor: [2.2, 0, -2.95] as V3, manager: [0.6, 0, 1.25] as V3, bin: [1.45, 0, 1.45] as V3, comicTable: [0.15, 0, 1.3] as V3,
};

/* ================= МАГАЗИН ================= */
export type StoreState = {
  night?: boolean; dust?: boolean; kids?: "dust" | "angry" | "storm" | "watch" | "none"; rich?: "counter" | "none"; richMood?: "smirk" | "smile" | "neutral";
  manager?: boolean; boys?: "none" | "look" | "carry"; dime?: number;
};
export const Store: React.FC<{ t: number; s: StoreState }> = ({ t, s }) => {
  const floor = useCanvasTex(1024, 1024, tiles, []); floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(3, 3);
  const wall = useCanvasTex(512, 512, wallpaper, []); wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(6, 1.5);
  const p1 = useCanvasTex(256, 360, poster("MILK", "5¢ QT", "#f1e4c8", "#1f5c99"), []);
  const p2 = useCanvasTex(256, 360, poster("CANDY", "1¢ EACH", "#c0392b", "#fff3d6"), []);
  const p3 = useCanvasTex(256, 360, poster("1956", "SAT · SUN", "#fff8ea", "#222"), []);
  const comics = useCanvasTex(512, 512, comicCovers, []);
  const sign = useCanvasTex(768, 160, (ctx) => {
    ctx.fillStyle = "#1d3427"; ctx.fillRect(0, 0, 768, 160); ctx.strokeStyle = "#e9c98f"; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 752, 144);
    ctx.fillStyle = "#f6d78f"; ctx.font = "800 92px Brico"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("GROCERY", 384, 86);
  }, []);
  const office = useCanvasTex(256, 80, (ctx) => { ctx.fillStyle = "#e9e2cf"; ctx.fillRect(0, 0, 256, 80); ctx.fillStyle = "#2a1d17"; ctx.font = "800 46px Brico"; ctx.textAlign = "center"; ctx.fillText("OFFICE", 128, 56); }, []);
  const night = !!s.night;
  const dustSwing = (ph: number): V3 => [0.14 + Math.sin(t * 6 + ph) * 0.13, 1.35 + Math.cos(t * 3 + ph) * 0.12, 0.38];
  const kids = s.kids ?? "none";
  // походка Роберта к офису
  const stormK = key(t, [10.95, 12.95], [0, 1], (x) => x);
  const robertStorm: V3 = [-0.9 + stormK * 2.75, 0, -1.35 - stormK * 0.9];
  // менеджер рвёт обложки: цикл 1.1 с
  const cyc = ((t - 46.9) % 1.1 + 1.1) % 1.1;
  return (
    <group>
      <Scene bg={night ? "#0b0d12" : "#1a1510"} />
      <BaseLights amb={night ? 0.12 : 0.28} keyI={night ? 0.25 : 0.9} keyColor={night ? "#9ab6ff" : "#ffe0b0"} kpos={[-3.5, 4, 1]} rimI={night ? 0.6 : 0.9} />
      {/* пол, стены, потолок */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[7, 6]} /><meshStandardMaterial map={floor} roughness={0.35} metalness={0.05} /></mesh>
      <mesh position={[0, 1.5, -3]} receiveShadow><planeGeometry args={[7, 3]} /><meshStandardMaterial map={wall} roughness={0.9} /></mesh>
      <mesh position={[3, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[6, 3]} /><meshStandardMaterial map={wall} roughness={0.9} /></mesh>
      <Box p={[0, 0.45, -2.98]} s={[7, 0.9, 0.04]} c="#2f4a3c" />
      <Box p={[2.98, 0.45, 0]} s={[0.04, 0.9, 6]} c="#2f4a3c" />
      <Box p={[0, 0.92, -2.96]} s={[7, 0.05, 0.05]} c="#e8dcc0" />
      {/* левая стена с окном */}
      <group position={[-3, 0, 0]}>
        <Box p={[0, 1.5, -2.3]} s={[0.1, 3, 1.4]} c="#cdbb94" />
        <Box p={[0, 1.5, 1.4]} s={[0.1, 3, 2.2]} c="#cdbb94" />
        <Box p={[0, 0.45, -0.7]} s={[0.1, 0.9, 1.8]} c="#2f4a3c" />
        <Box p={[0, 2.7, -0.7]} s={[0.1, 0.6, 1.8]} c="#cdbb94" />
        <mesh position={[-0.06, 1.65, -0.7]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.8, 1.5]} /><meshBasicMaterial color={night ? "#1a2a4a" : "#fff4d8"} toneMapped={false} /></mesh>
        {[-1.5, -0.7, 0.1].map((z) => <Box key={z} p={[0.02, 1.65, z]} s={[0.06, 1.5, 0.05]} c="#3a2a1e" />)}
        {[0.95, 1.65, 2.35].map((y) => <Box key={y} p={[0.02, y, -0.7]} s={[0.06, 0.05, 1.8]} c="#3a2a1e" />)}
      </group>
      {!night && (<>
        <directionalLight position={[-6, 3.2, -0.5]} target-position={[0, 0, -0.9]} intensity={2.4} color="#ffe2a8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-0.0005} />
        {[-1.3, -0.7, -0.1].map((z, i) => <SlabBeam key={z} p={[-1.6, 1.0, z - 0.2]} r={[0, 0, -0.62]} s={[3.4, 0.5, 0.5]} opacity={0.09 + i * 0.015} />)}
        {s.dust !== false && <Dust t={t} center={[-1.4, 1.2, -0.7]} size={[2.6, 2.2, 1.8]} n={320} />}
      </>)}
      {/* потолок, вентилятор, лампы */}
      <mesh position={[0, 3, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[7, 6]} /><meshStandardMaterial color="#2a2018" /></mesh>
      <group position={[0, 2.78, 0.6]}>
        <Box p={[0, 0.1, 0]} s={[0.04, 0.2, 0.04]} c="#222" />
        <Box p={[0, 0, 0]} s={[0.14, 0.08, 0.14]} c="#3a3a3a" />
        <group rotation={[0, t * 5, 0]}>{[0, 1, 2, 3].map((i) => <Box key={i} p={[Math.cos(i * Math.PI / 2) * 0.38, -0.01, Math.sin(i * Math.PI / 2) * 0.38]} r={[0, -i * Math.PI / 2, 0.08]} s={[0.6, 0.012, 0.12]} c="#6b4a2e" />)}</group>
      </group>
      <Pendant p={[-1.3, 2.45, -1.6]} power={night ? 2.2 : 2.6} shadow t={t} flicker={night ? 1 : 0} />
      <Pendant p={[0.6, 2.45, -1.0]} power={night ? 0.0001 : 2.2} beam={!night} t={t} />
      <Pendant p={[1.1, 2.45, 1.2]} power={night ? 3.2 : 2.0} shadow={night} t={t} color={night ? "#ffd08a" : "#ffc477"} />
      {/* вывеска и плакаты */}
      <mesh position={[-0.7, 2.55, -2.97]}><planeGeometry args={[1.6, 0.34]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.35} /></mesh>
      <mesh position={[2.97, 1.75, -1.6]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.5, 0.7]} /><meshStandardMaterial map={p1} roughness={0.8} /></mesh>
      <mesh position={[2.97, 1.75, -0.8]} rotation={[0, -Math.PI / 2, 0.05]}><planeGeometry args={[0.5, 0.7]} /><meshStandardMaterial map={p2} roughness={0.8} /></mesh>
      <mesh position={[1.2, 1.9, -2.97]}><planeGeometry args={[0.42, 0.6]} /><meshStandardMaterial map={p3} roughness={0.8} /></mesh>
      {/* стеллажи у задней стены + островок */}
      <ShelfUnit x0={-2.8} x1={-0.9} z={-2.75} />
      <ShelfUnit x0={-0.85} x1={0.85} z={-2.75} />
      <ShelfUnit x0={-2.2} x1={-0.6} z={-0.9} h={1.1} levels={[0.25, 0.7]} />
      <Crate p={[-2.0, 1.12, -0.9]} fruit="#c0392b" seed={1} />
      <Crate p={[-1.45, 1.12, -0.9]} fruit="#f39c12" seed={2} />
      <Crate p={[-0.9, 1.12, -0.9]} fruit="#7fb800" seed={3} />
      {/* дверь офиса */}
      <group position={s.night ? [2.2, 0, -2.95] : STORE.officeDoor}>
        <Box p={[0, 1.08, 0.02]} s={[1.0, 2.16, 0.06]} c="#2a1d17" />
        <Box p={[0, 1.05, 0.05]} s={[0.86, 2.06, 0.04]} c="#6b4429" />
        <mesh position={[0, 1.5, 0.075]}><planeGeometry args={[0.6, 0.7]} /><meshStandardMaterial color="#e8f0e8" emissive="#fff2c8" emissiveIntensity={0.6} /></mesh>
        <mesh position={[0, 1.3, 0.078]}><planeGeometry args={[0.36, 0.11]} /><meshStandardMaterial map={office} /></mesh>
        <Box p={[0.34, 1.05, 0.09]} s={[0.05, 0.05, 0.05]} c="#c9a227" metal={0.6} rough={0.3} />
      </group>
      {/* прилавок, касса, банки с конфетами */}
      <group position={[2.05, 0, -0.75]}>
        <Box p={[0, 0.5, 0]} s={[0.6, 1.0, 2.2]} c="#6b3f22" />
        {[-0.8, -0.3, 0.2, 0.7].map((z) => <Box key={z} p={[-0.31, 0.5, z]} s={[0.02, 0.8, 0.4]} c="#7a4a2a" cast={false} />)}
        <Box p={[0, 1.02, 0]} s={[0.72, 0.05, 2.3]} c="#c9a874" rough={0.4} />
        <group position={[0.02, 1.05, -0.65]}>
          <Box p={[0, 0.1, 0]} s={[0.34, 0.2, 0.42]} c="#9a7a3a" metal={0.5} rough={0.35} />
          <Box p={[-0.05, 0.27, 0]} s={[0.16, 0.16, 0.34]} c="#b08a42" r={[0, 0, 0.35]} metal={0.5} rough={0.35} />
          {Array.from({ length: 8 }, (_, i) => <Box key={i} p={[-0.16, 0.18, -0.12 + (i % 4) * 0.08]} s={[0.04, 0.03, 0.05]} c="#efe6d0" />)}
          <Box p={[-0.13, 0.36, 0]} s={[0.01, 0.06, 0.2]} c="#2a2a2a" />
        </group>
        {[0.25, 0.55, 0.85].map((z, i) => (
          <group key={z} position={[-0.08, 1.05, z]}>
            <mesh castShadow><cylinderGeometry args={[0.08, 0.08, 0.24, 16]} /><meshStandardMaterial color="#dff3ff" transparent opacity={0.35} roughness={0.05} /></mesh>
            {Array.from({ length: 10 }, (_, j) => <mesh key={j} position={[Math.sin(j * 2.4) * 0.045, -0.08 + (j % 5) * 0.03, Math.cos(j * 2.4) * 0.045]}><sphereGeometry args={[0.022, 8, 6]} /><meshStandardMaterial color={["#e63946", "#f4a261", "#2a9d8f", "#ffd166"][(i + j) % 4]} roughness={0.3} /></mesh>)}
            <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.085, 0.085, 0.03, 16]} /><meshStandardMaterial color="#c9a227" metalness={0.5} roughness={0.3} /></mesh>
          </group>
        ))}
        {s.dime !== undefined && t > s.dime && (
          <mesh position={[-0.12, 1.06 + Math.max(0, 0.5 - (t - s.dime) * 1.6), 0.0]} rotation={[Math.max(0, 1 - (t - s.dime)) * 12, 0, 0.2]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 0.006, 24]} /><meshStandardMaterial color="#dfe3ea" metalness={0.7} roughness={0.2} emissive="#3a3f48" />
          </mesh>
        )}
      </group>
      {/* стойка комиксов-вертушка */}
      <group position={[2.4, 0, 1.2]} rotation={[0, t * 0.4, 0]}>
        <Box p={[0, 0.9, 0]} s={[0.04, 1.8, 0.04]} c="#555" metal={0.6} />
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
            {[0.6, 1.0, 1.4].map((y) => <mesh key={y} position={[0, y, 0.12]} castShadow><boxGeometry args={[0.2, 0.28, 0.02]} /><meshStandardMaterial map={comics} /></mesh>)}
          </group>
        ))}
      </group>
      {/* ведро со шваброй, бочка */}
      <group position={[-2.6, 0, 1.3]}>
        <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.18, 0.15, 0.3, 16]} /><meshStandardMaterial color="#7f8c8d" metalness={0.5} roughness={0.4} /></mesh>
        <Box p={[0.05, 0.75, -0.02]} r={[0, 0, 0.12]} s={[0.03, 1.4, 0.03]} c="#a4774a" />
      </group>
      <group position={[-2.5, 0, 0.4]}>
        <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.28, 0.25, 0.8, 18]} /><meshStandardMaterial color="#8a5a32" roughness={0.7} /></mesh>
        {[0.15, 0.65].map((y) => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.275, 0.012, 6, 24]} /><meshStandardMaterial color="#3a3a3a" metalness={0.6} /></mesh>)}
        <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.26, 18]} /><meshStandardMaterial color="#e8d9a8" /></mesh>
      </group>
      {/* стол с комиксами, мусорный бак */}
      <group position={STORE.comicTable}>
        <Box p={[0, 0.72, 0]} s={[0.8, 0.04, 0.5]} c="#7a5032" />
        {[[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]].map(([x, z], i) => <Box key={i} p={[x, 0.36, z]} s={[0.04, 0.72, 0.04]} c="#5a3a24" />)}
        <ComicStack p={[-0.15, 0.745, 0]} n={night ? Math.max(4, 22 - Math.floor(Math.max(0, t - 46.9) / 1.1)) : 22} tex={comics} />
      </group>
      <group position={STORE.bin}>
        <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.24, 0.2, 0.6, 20, 1, true]} /><meshStandardMaterial color="#6f7a80" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.2, 0.2, 0.02, 20]} /><meshStandardMaterial color="#555" /></mesh>
        {Array.from({ length: night ? Math.min(14, 3 + Math.floor(Math.max(0, t - 46.9) / 1.1)) : 3 }, (_, i) => (
          <mesh key={i} position={[Math.sin(i * 2.1) * 0.1, 0.42 + i * 0.016, Math.cos(i * 1.3) * 0.1]} rotation={[Math.sin(i) * 0.6, i, Math.cos(i) * 0.5]}>
            <boxGeometry args={[0.2, 0.01, 0.28]} /><meshStandardMaterial map={comics} />
          </mesh>
        ))}
      </group>
      {/* летящий комикс (без обложки) и обрывок обложки */}
      {s.manager && t > 46.9 && (
        <group>
          {cyc > 0.45 && (() => {
            const u = (cyc - 0.45) / 0.65;
            const from: V3 = [STORE.manager[0] + 0.3, 1.15, STORE.manager[2] + 0.1], to: V3 = [STORE.bin[0], 0.55, STORE.bin[2]];
            return <mesh position={[from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + Math.sin(u * Math.PI) * 0.45, from[2] + (to[2] - from[2]) * u]} rotation={[u * 6, u * 3, u * 4]}>
              <boxGeometry args={[0.2, 0.01, 0.28]} /><meshStandardMaterial map={comics} /></mesh>;
          })()}
          {cyc > 0.2 && cyc < 0.6 && (
            <mesh position={[STORE.manager[0] + 0.25, 1.2 + (cyc - 0.2) * 0.8, STORE.manager[2] + 0.2]} rotation={[cyc * 10, 0, cyc * 5]}>
              <boxGeometry args={[0.2, 0.006, 0.1]} /><meshStandardMaterial map={comics} />
            </mesh>
          )}
        </group>
      )}
      {night && <Dust t={t} center={[1.0, 1.4, 1.2]} size={[2, 2, 1.6]} n={160} color="#ffe0a0" />}

      {/* ---------- Актёры ---------- */}
      {s.rich === "counter" && (
        <Actor t={t} seed={3} {...CAST.rich} pos={STORE.rich} rotY={-2.1} look={[-0.9, 1.0, -2.2]} mood={s.richMood ?? "smirk"}
          handL={[0.24, 1.07, 0.3]} handR={[-0.22, 1.07, 0.3]} lean={0.06} />
      )}
      {(kids === "dust" || kids === "watch") && (<>
        <Actor t={t} seed={1} {...CAST.robert} pos={STORE.robert} rotY={Math.PI + 0.55} scale={0.72} handR={dustSwing(0)} look={[-1.6, 1.2, -2.7]}
          hold={<Box p={[0, 0.1, 0.05]} s={[0.14, 0.18, 0.05]} c="#efe2bd" />} mood={kids === "watch" ? "sad" : "neutral"} />
        <Actor t={t} seed={2} {...CAST.mike} pos={STORE.mike} rotY={Math.PI - 0.5} scale={0.72} handR={dustSwing(1.9)} look={[0.0, 1.0, -2.7]}
          hold={<Box p={[0, 0.1, 0.05]} s={[0.14, 0.18, 0.05]} c="#efe2bd" />} />
      </>)}
      {kids === "angry" && (<>
        <Actor t={t} seed={1} {...CAST.robert} pos={[-1.2, 0, -2.0]} rotY={0.35} scale={0.72} mood="angry" look={[2.2, 1.4, -2.9]}
          handL={[0.2, 0.75, 0.12]} handR={[-0.2, 0.75, 0.12]} hold={<Box p={[0, 0.1, 0.05]} s={[0.14, 0.18, 0.05]} c="#efe2bd" />} />
        <Actor t={t} seed={2} {...CAST.mike} pos={STORE.mike} rotY={Math.PI - 0.5} scale={0.72} handR={dustSwing(1.9)} look={[0.0, 1.0, -2.7]} />
      </>)}
      {kids === "storm" && (
        <Actor t={t} seed={1} {...CAST.robert} pos={robertStorm} rotY={1.9} scale={0.72} walk={t * 11} mood="angry" look={[2.2, 1.3, -2.9]} lean={0.1} />
      )}
      {s.manager && (
        <Actor t={t} seed={5} {...CAST.manager} pos={STORE.manager} rotY={Math.PI / 2 - 0.3} look={[1.0, 1.1, 1.4]} mood="neutral"
          handL={cyc < 0.45 ? [0.18, 1.15, 0.35] : [0.3, 1.2 - (cyc - 0.45) * 0.2, 0.42]} handR={cyc < 0.25 ? [-0.12, 1.12, 0.35] : [-0.28, 1.25, 0.25]} />
      )}
      {s.boys === "look" && (<>
        <Actor t={t} seed={1} {...CAST.robert} pos={[1.55, 0, 2.25]} rotY={Math.PI + 0.2} scale={0.72} look={[STORE.bin[0], 0.5, STORE.bin[2]]} mood={t > 52.6 ? "happy" : "shock"} />
        <Actor t={t} seed={2} {...CAST.mike} pos={[1.0, 0, 2.15]} rotY={Math.PI - 0.4} scale={0.72} look={[STORE.bin[0], 0.5, STORE.bin[2]]} mood={t > 52.9 ? "happy" : "shock"} />
      </>)}
    </group>
  );
};

export const hashColor = (i: number) => ["#e63946", "#f4a261", "#2a9d8f", "#457b9d", "#e9c46a"][Math.floor(hash3(i, 1, 2) * 5)];
