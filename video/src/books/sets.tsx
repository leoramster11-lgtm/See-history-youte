import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Limb, Voxels, Vox, hash3, makeHead } from "../remake/voxel";
import { HEADS, LOOK, Person } from "./people";
import { key, rng } from "../lib/util";

type V3 = [number, number, number];
const HEAD_ROBERT = makeHead();

/* ---------- Canvas-текстура ---------- */
export const useCanvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const { tex, ctx } = useMemo(() => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { tex: t, ctx: c.getContext("2d")! };
  }, [w, h]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => { draw(ctx); tex.needsUpdate = true; }, deps);
  return tex;
};

export const Bg: React.FC<{ color: string; fog?: number }> = ({ color, fog = 0 }) => {
  const scene = useThree((s) => s.scene);
  scene.background = new THREE.Color(color);
  scene.fog = fog ? new THREE.Fog(color, fog, fog * 2.6) : null;
  return null;
};

const Lights: React.FC<{ key1?: string; amb?: number; dir?: V3; inten?: number }> = ({ key1 = "#fff2e2", amb = 0.5, dir = [2.5, 4.2, 3.2], inten = 1.2 }) => (
  <>
    <ambientLight intensity={amb} color="#a9c2b8" />
    <hemisphereLight args={["#d4e8de", "#2a332f", 0.45]} />
    <directionalLight position={dir} intensity={inten} color={key1} castShadow
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-near={0.5} shadow-camera-far={16} />
  </>
);

/* ---------- Монета ---------- */
export const Coin: React.FC<{ p: V3; r?: V3; s?: number; gold?: boolean }> = ({ p, r = [0, 0, 0], s = 1, gold }) => (
  <mesh position={p} rotation={r} scale={s} castShadow>
    <cylinderGeometry args={[0.03, 0.03, 0.008, 18]} />
    <meshStandardMaterial color={gold ? "#f2c14e" : "#e4e8ee"} roughness={0.22} metalness={gold ? 0.45 : 0.15} emissive={gold ? "#5a3a00" : "#3a4048"} emissiveIntensity={0.5} />
  </mesh>
);

/* куча монет: n штук, детерминированная */
const CoinPile: React.FC<{ n: number; p: V3 }> = ({ n, p }) => {
  const r = rng(3);
  const items = Array.from({ length: 70 }, (_, i) => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.13 * (1 - i / 140);
    return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.005 + (i / 70) * 0.07 * (1 - d / 0.15), rx: (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.7 };
  });
  return (
    <group position={p}>
      {items.slice(0, Math.max(0, Math.floor(n))).map((c, i) => <Coin key={i} p={[c.x, c.y, c.z]} r={[c.rx, 0, c.rz]} />)}
    </group>
  );
};

/* ================= ГАРАЖ ================= */
export const GARAGE = { kidRoot: [-0.15, 0, -0.55] as V3, kidScale: 0.72, door: [-1.3, 0, -2.2] as V3 };
const brickDraw = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#3b2c28"; ctx.fillRect(0, 0, 1024, 512);
  const r = rng(8);
  for (let y = 0; y < 512; y += 32) for (let x = -64; x < 1024; x += 96) {
    const o = (y / 32) % 2 ? 48 : 0;
    const v = 70 + r() * 30;
    ctx.fillStyle = `rgb(${v + 30},${v * 0.62},${v * 0.5})`; ctx.fillRect(x + o + 3, y + 3, 90, 26);
  }
};
export const Garage: React.FC<{ t: number }> = ({ t }) => {
  const brick = useCanvasTex(1024, 512, brickDraw, []);
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 2);
  const shaft = useCanvasTex(256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(255,236,190,0.55)"); g.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(90, 0); ctx.lineTo(166, 0); ctx.lineTo(256, 256); ctx.lineTo(0, 256); ctx.fill();
  }, []);
  const doorOpen = key(t, [10.1, 10.7], [0, 1]);
  const dadIn = key(t, [10.6, 12.6], [0, 1]);
  const turn = key(t, [10.35, 10.95], [0, 1]);
  // заливка: ковш над формой, поток металла, монеты растут
  const pour = (t < 1.7) || (t > 5.0 && t < 6.7);
  const tilt = pour ? 0.9 : 0.25;
  const coins = 6 + key(t, [0.4, 9.8], [0, 62], (x) => x);
  const kidR = GARAGE.kidRoot, ks = GARAGE.kidScale;
  const toL = (w: V3): V3 => [(w[0] - kidR[0]) / ks, (w[1] - kidR[1]) / ks, (w[2] - kidR[2]) / ks];
  const ladleHand: V3 = [0.0, 1.06 + (pour ? 0 : 0.04), -0.12];
  const sparks = rng(Math.floor(t * 20));
  return (
    <group>
      <Bg color="#120d0b" />
      <Lights amb={0.32} inten={0.55} key1="#ffd6a8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#45484a" roughness={0.95} /></mesh>
      <mesh position={[0, 1.4, -2.25]} receiveShadow><planeGeometry args={[8, 2.8]} /><meshStandardMaterial map={brick} roughness={0.95} /></mesh>
      <mesh position={[-2.6, 1.4, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[8, 2.8]} /><meshStandardMaterial map={brick} roughness={0.95} color="#cfc2bb" /></mesh>
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#0e0b0a" /></mesh>
      {/* лампочка */}
      <Box p={[0.1, 2.4, 0]} s={[0.01, 0.8, 0.01]} c="#111" cast={false} />
      <mesh position={[0.1, 1.98, 0]}><sphereGeometry args={[0.05, 16, 12]} /><meshStandardMaterial color="#fff1c8" emissive="#ffcf80" emissiveIntensity={3} /></mesh>
      <pointLight position={[0.1, 1.9, 0]} color="#ffb46a" intensity={3.2} distance={6} decay={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      {/* полка с банками и перфорированная панель */}
      <Box p={[1.4, 1.5, -2.12]} s={[1.4, 0.04, 0.22]} c="#5a3a26" />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0.85 + i * 0.27, 1.62, -2.1]} castShadow><cylinderGeometry args={[0.08, 0.08, 0.2, 16]} /><meshStandardMaterial color={["#8c2f2f", "#2f5c8c", "#c9a227", "#4d7a3a", "#777"][i]} roughness={0.5} /></mesh>
      ))}
      <Box p={[1.4, 1.0, -2.2]} s={[1.3, 0.6, 0.02]} c="#8a7356" />
      {[[1.0, 1.1], [1.25, 0.95], [1.55, 1.12], [1.8, 0.98]].map(([x, y], i) => <Box key={i} p={[x, y, -2.17]} s={[0.04, 0.3, 0.03]} c="#3a3a3e" />)}
      {/* верстак */}
      <Box p={[0, 0.85, 0]} s={[1.8, 0.06, 0.7]} c="#7a5032" rough={0.7} />
      {[[-0.85, -0.3], [0.85, -0.3], [-0.85, 0.3], [0.85, 0.3]].map(([x, z], i) => <Box key={i} p={[x, 0.41, z]} s={[0.07, 0.82, 0.07]} c="#5a3a26" />)}
      <Box p={[0, 0.25, 0]} s={[1.7, 0.04, 0.6]} c="#5a3a26" />
      {/* плитка и котелок с расплавом */}
      <Box p={[-0.55, 0.9, 0]} s={[0.32, 0.06, 0.32]} c="#2a2a2c" />
      <mesh position={[-0.55, 0.92, 0]}><cylinderGeometry args={[0.12, 0.12, 0.01, 24]} /><meshStandardMaterial color="#ff5a1a" emissive="#ff4a10" emissiveIntensity={1.4} /></mesh>
      <mesh position={[-0.55, 1.0, 0]} castShadow><cylinderGeometry args={[0.1, 0.09, 0.13, 24, 1, true]} /><meshStandardMaterial color="#6b6e72" metalness={0.6} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh position={[-0.55, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.095, 24]} /><meshStandardMaterial color="#ffb347" emissive="#ff8a20" emissiveIntensity={2.4} /></mesh>
      <pointLight position={[-0.55, 1.2, 0.05]} color="#ff8a3a" intensity={1.6} distance={2.2} decay={1.8} />
      {/* гипсовые формы */}
      {[0.05, 0.38].map((x, j) => (
        <group key={x} position={[x, 0.905, 0.06]}>
          <Box p={[0, 0, 0]} s={[0.3, 0.05, 0.2]} c="#ece6da" rough={0.95} />
          {[-0.09, 0, 0.09].map((dx, i) => {
            const filled = j === 0 ? t > 0.9 + i * 0.25 : t > 5.6 + i * 0.3;
            const hot = j === 0 ? (t < 3 + i) : (t < 7.5 + i);
            return (
              <mesh key={i} position={[dx, 0.026, 0]}><cylinderGeometry args={[0.032, 0.032, 0.004, 18]} />
                <meshStandardMaterial color={filled ? (hot ? "#ffb347" : "#d5d8de") : "#9a948a"} emissive={filled && hot ? "#ff7a10" : "#000"} emissiveIntensity={filled && hot ? 1.8 : 0} metalness={filled ? 0.4 : 0} roughness={0.35} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* тюбики от зубной пасты */}
      {Array.from({ length: 10 }, (_, i) => {
        const r = rng(40 + i);
        return <Box key={i} p={[0.62 + (r() - 0.5) * 0.22, 0.895 + i * 0.006, -0.17 + (r() - 0.5) * 0.12]} r={[0, r() * 3, 0]} s={[0.15, 0.018, 0.045]} c={["#f4f4f4", "#e8eef5", "#d94040", "#3a78c9"][i % 4]} />;
      })}
      <CoinPile n={coins} p={[0.6, 0.88, 0.2]} />
      {/* ковш и поток */}
      {(() => {
        const cup: V3 = [0.02, 1.1, 0.06];
        return (
          <group>
            <Limb a={ladleHand} b={[cup[0] - 0.04, cup[1] + 0.02, cup[2] - 0.02]} w={0.02} c="#555" />
            <mesh position={cup} rotation={[0, 0, tilt]} castShadow><cylinderGeometry args={[0.05, 0.04, 0.05, 16, 1, true]} /><meshStandardMaterial color="#77797d" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} /></mesh>
            {pour && (
              <mesh position={[0.045, 1.005, 0.06]}><cylinderGeometry args={[0.005, 0.004, 0.17, 8]} /><meshStandardMaterial color="#ffb347" emissive="#ff7a10" emissiveIntensity={2.2} /></mesh>
            )}
            {pour && Array.from({ length: 10 }, (_, i) => (
              <mesh key={i} position={[0.045 + (sparks() - 0.5) * 0.2, 0.93 + sparks() * 0.12, 0.06 + (sparks() - 0.5) * 0.2]}>
                <boxGeometry args={[0.006, 0.006, 0.006]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} />
              </mesh>
            ))}
            {pour && <pointLight position={[0.05, 0.98, 0.12]} color="#ff9a40" intensity={1.4} distance={1.4} decay={2} />}
          </group>
        );
      })()}
      {/* Роберт, 9 лет */}
      <Person head={HEAD_ROBERT} {...LOOK.kid} pos={kidR} scale={ks} rotY={turn * -2.55}
        handR={turn > 0.1 ? undefined : toL(ladleHand)} handL={turn > 0.1 ? undefined : toL([0.3, 0.98, -0.12])}
        headPitch={turn > 0.5 ? -0.05 : 0.28} headYaw={turn > 0.5 ? 0 : 0.15} bob={Math.sin(t * 2.4) * 0.004} />
      {/* дверь, свет, отец */}
      <group position={GARAGE.door}>
        <Box p={[0, 1.05, 0.02]} s={[1.1, 2.1, 0.06]} c="#2a201b" />
        <mesh position={[0, 1.0, -0.03]}><planeGeometry args={[0.92, 2.0]} /><meshBasicMaterial color={doorOpen > 0 ? "#fff3d6" : "#0a0807"} toneMapped={false} /></mesh>
        <group position={[-0.46, 0, 0.04]} rotation={[0, -doorOpen * 1.7, 0]}>
          <Box p={[0.46, 1.0, 0]} s={[0.92, 2.0, 0.04]} c="#5c3b28" />
          <Box p={[0.82, 1.0, 0.03]} s={[0.05, 0.05, 0.05]} c="#c9a227" />
        </group>
        {t > 12.9 && <pointLight position={[0.65, 1.4, 0.75]} color="#ffe6b8" intensity={1.8} distance={2.5} decay={1.5} />}
        {doorOpen > 0 && <pointLight position={[0, 1.4, 0.4]} color="#ffe6b8" intensity={4 * doorOpen} distance={5} decay={1.4} />}
        {doorOpen > 0 && (
          <mesh position={[0, 0.005, 1.3]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.6, 2.6]} />
            <meshBasicMaterial map={shaft} transparent opacity={doorOpen} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        )}
        {dadIn > 0 && <Person head={HEADS.poor} {...LOOK.poor} pos={[0, 0, -0.3 + dadIn * 0.75]} walk={dadIn < 1 ? t * 7 : undefined} />}
      </group>
    </group>
  );
};

/* ================= МАГАЗИН БОГАТОГО ПАПЫ ================= */
const tileDraw = (ctx: CanvasRenderingContext2D) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { ctx.fillStyle = (x + y) % 2 ? "#cfc6b4" : "#5b4a3c"; ctx.fillRect(x * 64, y * 64, 64, 64); }
};
const Cans: React.FC = () => {
  const mesh = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.06, 0.06, 0.15, 14);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.2 });
    const N = 4 * 22; const im = new THREE.InstancedMesh(g, m, N);
    const o = new THREE.Object3D(); const c = new THREE.Color(); let i = 0;
    const cols = ["#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#2980b9", "#8e44ad", "#ecf0f1"];
    for (let row = 0; row < 4; row++) for (let k = 0; k < 22; k++) {
      o.position.set(-2.2 + k * 0.15, 0.55 + row * 0.42, -2.3); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set(cols[Math.floor(hash3(row, k, 1) * cols.length)])); i++;
    }
    im.castShadow = true; return im;
  }, []);
  return <primitive object={mesh} />;
};
export const Shop: React.FC<{ t: number; mode: "visit" | "work" }> = ({ t, mode }) => {
  const tile = useCanvasTex(512, 512, tileDraw, []);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(5, 4);
  const sign = useCanvasTex(512, 128, (ctx) => {
    ctx.fillStyle = "#1d3427"; ctx.fillRect(0, 0, 512, 128); ctx.strokeStyle = "#e9c98f"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = "#e9c98f"; ctx.font = "800 64px Brico"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("GROCERY", 256, 68);
  }, []);
  const walkK = key(t, [14.9, 17.2], [0, 1]);
  const kidPos: V3 = [-0.6 + walkK * 1.35, 0, 1.2 - walkK * 1.6];
  const dust = (ph: number): V3 => [0.12 + Math.sin(t * 9 + ph) * 0.12, 1.5, 0.35];
  return (
    <group>
      <Bg color="#15120f" />
      <Lights amb={0.55} inten={1.0} key1="#ffe3b8" dir={[-1.5, 4, 3]} />
      <pointLight position={[0, 2.3, -0.8]} color="#ffd08a" intensity={2.2} distance={6} decay={1.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 8]} /><meshStandardMaterial map={tile} roughness={0.6} /></mesh>
      <mesh position={[0, 1.4, -2.5]} receiveShadow><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#6d5d45" roughness={0.95} /></mesh>
      <mesh position={[3.0, 1.4, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[8, 2.8]} /><meshStandardMaterial color="#5f6b55" roughness={0.95} /></mesh>
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#14110e" /></mesh>
      {[0.45, 0.87, 1.29, 1.71, 2.1].map((y) => <Box key={y} p={[-0.6, y, -2.3]} s={[3.5, 0.04, 0.3]} c="#7a5032" />)}
      <Cans />
      <mesh position={[-0.6, 2.42, -2.45]}><planeGeometry args={[1.6, 0.4]} /><meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.25} /></mesh>
      {/* прилавок + касса */}
      <Box p={[1.6, 0.5, -0.9]} s={[0.6, 1.0, 2.0]} c="#7a4a2a" />
      <Box p={[1.6, 1.02, -0.9]} s={[0.7, 0.05, 2.1]} c="#caa874" />
      <group position={[1.6, 1.05, -1.4]}>
        <Box p={[0, 0.08, 0]} s={[0.3, 0.16, 0.36]} c="#2f3a35" />
        <Box p={[-0.04, 0.22, 0]} s={[0.12, 0.14, 0.26]} c="#3e4a44" r={[0, 0, 0.3]} />
        <Box p={[-0.09, 0.27, 0]} s={[0.01, 0.06, 0.18]} c="#7fffb0" e="#3fd080" ei={1.5} />
      </group>
      <Person head={HEADS.rich} {...LOOK.rich} pos={[2.1, 0, -0.8]} rotY={-Math.PI / 2 + (mode === "work" ? -0.6 : 0)}
        handL={[0.22, 1.06, 0.3]} handR={[-0.2, 1.06, 0.3]} bob={Math.sin(t * 1.8) * 0.004} headYaw={Math.sin(t * 0.8) * 0.12} />
      {mode === "visit" && (
        <Person head={HEAD_ROBERT} {...LOOK.kid} pos={kidPos} scale={0.72} rotY={0.65 + walkK * 0.4} walk={walkK < 1 ? t * 8 : undefined} />
      )}
      {mode === "work" && (
        <>
          <Person head={HEAD_ROBERT} {...LOOK.kid} pos={[-1.3, 0, -1.75]} rotY={Math.PI} scale={0.72} handR={dust(0)}
            hold={<Box p={[0, 0.12, 0.06]} s={[0.12, 0.16, 0.04]} c="#e8d9b0" />} headPitch={-0.15} />
          <Person head={HEADS.mike} {...LOOK.mike} pos={[-0.2, 0, -1.75]} rotY={Math.PI} scale={0.72} handR={dust(1.7)}
            hold={<Box p={[0, 0.12, 0.06]} s={[0.12, 0.16, 0.04]} c="#e8d9b0" />} headPitch={-0.1} />
        </>
      )}
    </group>
  );
};

/* ================= «ИМПЕРИЯ»: растущий город ================= */
export const Empire: React.FC<{ t: number; t0: number; raise?: boolean; finger?: number }> = ({ t, t0, raise = true, finger = 0 }) => {
  const r = rng(77);
  const blds = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const a = Math.PI * 1.02 + (i / 21) * Math.PI * 0.96 + r() * 0.05, d = 1.4 + r() * 1.8;
    return { x: Math.cos(a) * d, z: Math.sin(a) * d - 0.6, w: 0.35 + r() * 0.35, h: 0.6 + r() * 2.2, c: ["#3d5a4a", "#4f6b5a", "#6b5a3d", "#2f4a5c", "#5c4a3d"][i % 5], at: r() * 1.8, win: r() };
  }), []);
  const lift = finger;
  return (
    <group>
      <Bg color="#1a1410" fog={7} />
      <Lights amb={0.5} inten={1.3} key1="#ffd9a0" dir={[3, 5, 4]} />
      <pointLight position={[0, 3, 2]} color="#ffcf8a" intensity={2} distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[9, 48]} /><meshStandardMaterial color="#2a2219" roughness={0.9} /></mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow><cylinderGeometry args={[0.7, 0.75, 0.06, 40]} /><meshStandardMaterial color="#c9a227" roughness={0.4} metalness={0.3} /></mesh>
      {blds.map((b, i) => {
        const k = raise ? key(t, [t0 + b.at, t0 + b.at + 0.7], [0, 1], (x) => 1 - Math.pow(1 - x, 3) * (1 - 2.2 * x * (1 - x))) : 1;
        if (k <= 0) return null;
        return (
          <group key={i} position={[b.x, 0, b.z]} scale={[1, k, 1]}>
            <Box p={[0, b.h / 2, 0]} s={[b.w, b.h, b.w]} c={b.c} />
            {Array.from({ length: Math.floor(b.h / 0.25) }, (_, j) => (
              <Box key={j} p={[0, 0.2 + j * 0.25, b.w / 2 + 0.003]} s={[b.w * 0.7, 0.08, 0.005]} c="#ffd98a" e="#ffc860" ei={b.win > 0.3 ? 0.9 : 0.2} cast={false} />
            ))}
          </group>
        );
      })}
      <Person head={HEADS.rich} {...LOOK.rich} pos={[0, 0.06, 0]} rotY={0}
        handR={lift > 0 ? [-0.18 - 0.05 * lift, 1.1 + 0.45 * lift, 0.18] : [-0.3, 0.95, 0.12]} handL={[0.24, 0.92, 0.14]}
        headYaw={Math.sin(t * 0.7) * 0.06} headPitch={-0.05} bob={Math.sin(t * 1.8) * 0.004} />
    </group>
  );
};

/* ================= ДВЕ КОМНАТЫ: бедный и богатый папа ================= */
export const Split: React.FC<{ t: number }> = ({ t }) => {
  const bills = rng(12);
  return (
    <group>
      <Bg color="#0f1215" />
      <Lights amb={0.75} inten={0.9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#2c3036" roughness={0.9} /></mesh>
      <mesh position={[-1.5, 1.4, -2.2]} receiveShadow><planeGeometry args={[3, 2.8]} /><meshStandardMaterial color="#4b5a6e" roughness={0.95} /></mesh>
      <mesh position={[1.5, 1.4, -2.2]} receiveShadow><planeGeometry args={[3, 2.8]} /><meshStandardMaterial color="#7a6440" roughness={0.95} /></mesh>
      <Box p={[0, 1.4, -0.8]} s={[0.12, 2.8, 2.9]} c="#1a1c1f" />
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#0d0f12" /></mesh>
      <spotLight position={[-1.3, 2.7, 0.4]} angle={0.7} penumbra={0.6} color="#a9c8ff" intensity={10} distance={6} target-position={[-1.3, 0, -1]} castShadow />
      <spotLight position={[1.3, 2.7, 0.4]} angle={0.7} penumbra={0.6} color="#ffcf8a" intensity={11} distance={6} target-position={[1.3, 0, -1]} castShadow />
      {/* бедный папа: книги и счета */}
      <Box p={[-2.15, 0.4, -1.2]} s={[0.9, 0.8, 0.6]} c="#3a3f47" />
      {Array.from({ length: 7 }, (_, i) => <Box key={i} p={[-2.35, 0.83 + i * 0.055, -1.25]} r={[0, (bills() - 0.5) * 0.4, 0]} s={[0.36, 0.05, 0.26]} c={["#8c2f2f", "#2f5c8c", "#c9a227", "#4d7a3a", "#5a4a7a"][i % 5]} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[-1.95 + (bills() - 0.5) * 0.2, 0.81 + i * 0.006, -1.1 + (bills() - 0.5) * 0.2]} r={[0, (bills() - 0.5) * 1.2, 0]} s={[0.2, 0.004, 0.27]} c={i % 3 ? "#f1efe8" : "#ffd6d6"} />)}
      <Person head={HEADS.poor} {...LOOK.poor} pos={[-1.2, 0, -1.0]} rotY={0.25} bob={Math.sin(t * 2) * 0.004}
        handL={[0.26, 0.9, 0.08]} handR={[-0.24, 0.84, 0.06]} headYaw={-0.1} headPitch={0.02} />
      {/* богатый папа: растение, модель города */}
      <Box p={[2.15, 0.4, -1.2]} s={[0.9, 0.8, 0.6]} c="#5a3a26" />
      {[[2.0, 0.3], [2.18, 0.5], [2.36, 0.22], [2.25, 0.4]].map(([x, h], i) => <Box key={i} p={[x, 0.8 + h / 2, -1.25 + (i % 2) * 0.12]} s={[0.12, h, 0.12]} c={["#3d5a4a", "#c9a227", "#2f4a5c", "#6b5a3d"][i]} />)}
      <Box p={[2.75, 0.2, -1.6]} s={[0.25, 0.4, 0.25]} c="#8a5a3a" />
      {[[0, 0.55], [-0.08, 0.68], [0.08, 0.72], [0, 0.85]].map(([x, y], i) => <Box key={i} p={[2.75 + x, y, -1.6]} s={[0.16, 0.14, 0.16]} c={i % 2 ? "#3f7a4a" : "#4f9358"} />)}
      <Person head={HEADS.rich} {...LOOK.rich} pos={[1.2, 0, -1.0]} rotY={-0.25} bob={Math.sin(t * 1.8 + 1) * 0.004}
        handR={t > 32.0 && t < 35 ? [-0.18, 1.5, 0.2] : [-0.24, 0.9, 0.08]} handL={[0.26, 0.86, 0.06]} headYaw={0.1} />
    </group>
  );
};

/* ================= КНИГА И ТИРАЖ ================= */
export const Books: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const cover = useCanvasTex(512, 720, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, "#6a2c8a"); g.addColorStop(1, "#3a1652");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 720);
    ctx.fillStyle = "#f6d35b"; ctx.font = "800 92px Brico"; ctx.textAlign = "center";
    ctx.fillText("RICH DAD", 256, 250); ctx.fillStyle = "#ffffff"; ctx.fillText("POOR DAD", 256, 350);
    ctx.font = "700 26px SpaceMono"; ctx.fillStyle = "#e9d8f5"; ctx.fillText("ROBERT T. KIYOSAKI", 256, 620);
    ctx.strokeStyle = "#f6d35b"; ctx.lineWidth = 5; ctx.strokeRect(30, 30, 452, 660);
  }, []);
  const lt = t - t0;
  const N = Math.floor(key(lt, [0.6, 2.8], [0, 60], (x) => x));
  const rr = rng(5);
  const stacks = Array.from({ length: 60 }, (_, i) => ({ x: (rr() - 0.5) * 6, z: -1.5 - rr() * 3, ry: rr() * 6, y: 0.04 + (i % 6) * 0.06 }));
  return (
    <group>
      <Bg color="#170e1f" fog={6} />
      <Lights amb={0.6} inten={1.4} key1="#f0e0ff" />
      <pointLight position={[1.5, 2, 2]} color="#c89aff" intensity={2.4} distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#22162c" /></mesh>
      <group position={[0, 0.95 + Math.sin(lt * 2) * 0.03, 0]} rotation={[0, Math.sin(lt * 0.9) * 0.45 - 0.2, 0]}>
        <Box p={[0, 0, 0]} s={[0.66, 0.92, 0.12]} c="#ece6da" />
        <mesh position={[0, 0, 0.0605]} castShadow><planeGeometry args={[0.66, 0.92]} /><meshStandardMaterial map={cover} roughness={0.6} /></mesh>
        <Box p={[-0.33, 0, 0]} s={[0.03, 0.92, 0.125]} c="#4a1d62" />
      </group>
      {stacks.slice(0, N).map((b, i) => {
        const k = key(lt, [0.6 + i * 0.036, 0.9 + i * 0.036], [0, 1]);
        return (
          <group key={i} position={[b.x, b.y + (1 - k) * 2.5, b.z]} rotation={[-Math.PI / 2, 0, b.ry]}>
            <Box p={[0, 0, 0]} s={[0.33, 0.46, 0.06]} c={i % 2 ? "#6a2c8a" : "#5a2378"} />
          </group>
        );
      })}
    </group>
  );
};

/* ================= ДОМ — ПАССИВ ================= */
export const House: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const lt = t - t0;
  const walls = "#d9cbb0", roof = "#8c3a2f";
  const roofV: Vox[] = useMemo(() => {
    const v: Vox[] = [];
    for (let y = 0; y < 8; y++) for (let x = -9 + y; x <= 9 - y; x++) for (let z = -7; z <= 7; z++) if (x === -9 + y || x === 9 - y || z === -7 || z === 7 || y === 7) v.push([x, y, z, hash3(x, y, z) > 0.5 ? roof : "#7a3027"]);
    return v;
  }, []);
  const flows = Array.from({ length: 18 }, (_, i) => {
    const ph = ((lt - 0.8) * 0.9 + i / 18) % 1;
    const lane = i % 3; const ang = [-0.9, 0, 0.9][lane];
    return { ph, x: Math.sin(ang) * ph * 3, z: 0.9 + Math.cos(ang) * ph * 2.2, y: 0.5 + Math.sin(ph * Math.PI) * 0.7 };
  });
  return (
    <group>
      <Bg color="#101a16" fog={6} />
      <Lights amb={0.55} inten={1.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#24352c" /></mesh>
      <Box p={[0, 0.03, 0]} s={[2.4, 0.06, 2.0]} c="#3d5a3a" />
      <group rotation={[0, -0.35, 0]}>
        <Box p={[0, 0.5, 0]} s={[1.5, 0.9, 1.1]} c={walls} />
        <Voxels vox={roofV} size={0.085} position={[0, 0.98, 0]} />
        <Box p={[0, 0.33, 0.56]} s={[0.28, 0.55, 0.03]} c="#5c3b28" />
        {[-0.45, 0.45].map((x) => <Box key={x} p={[x, 0.6, 0.56]} s={[0.26, 0.24, 0.03]} c="#ffe7a8" e="#ffcf60" ei={0.6} />)}
        <Box p={[0.45, 1.5, -0.2]} s={[0.16, 0.4, 0.16]} c="#6b5a4a" />
      </group>
      {lt > 0.8 && flows.map((f, i) => <Coin key={i} p={[f.x, f.y, f.z]} r={[lt * 5 + i, 0, 0.4]} s={2.4} gold />)}
    </group>
  );
};

/* ================= БЕЛИЧЬЕ КОЛЕСО (крысиные бега) ================= */
export const Wheel: React.FC<{ t: number }> = ({ t }) => {
  const rot = t * 2.6;
  return (
    <group>
      <Bg color="#14100f" fog={6} />
      <Lights amb={0.5} inten={1.2} key1="#ffe0c0" />
      <pointLight position={[0, 2.6, 2]} color="#ff9a6a" intensity={1.6} distance={7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#231b18" /></mesh>
      <group position={[0, 1.25, 0]}>
        <group rotation={[0, 0, rot]}>
          {[-0.55, 0.55].map((z) => (
            <mesh key={z} position={[0, 0, z]} castShadow><torusGeometry args={[1.15, 0.035, 10, 64]} /><meshStandardMaterial color="#b9bcc2" metalness={0.6} roughness={0.35} /></mesh>
          ))}
          {Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2;
            return <mesh key={i} position={[Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.014, 0.014, 1.1, 6]} /><meshStandardMaterial color="#9a9da3" metalness={0.5} roughness={0.4} /></mesh>;
          })}
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <Limb key={i} a={[0, 0, -0.56]} b={[Math.cos(a) * 1.15, Math.sin(a) * 1.15, -0.56]} w={0.03} c="#8a8d92" />;
          })}
        </group>
        <Box p={[0, 0, -0.62]} s={[0.12, 0.12, 0.08]} c="#555" />
      </group>
      <Box p={[0, 0.62, -0.62]} s={[0.08, 1.25, 0.08]} c="#4a4a4e" />
      <Box p={[0, 0.03, -0.62]} s={[0.8, 0.06, 0.4]} c="#3a3a3e" />
      <Person head={HEADS.poor} {...LOOK.worker} pos={[0, 0.12, 0]} rotY={Math.PI / 2} scale={0.9} walk={t * 13}
        handL={[0.22, 1.0 + Math.sin(t * 13) * 0.05, 0.25]} handR={[-0.22, 1.0 - Math.sin(t * 13) * 0.05, 0.25]}
        hold={<Box p={[0, -0.12, 0.05]} s={[0.24, 0.18, 0.06]} c="#5a3a26" />} />
    </group>
  );
};

/* ================= ФИНАЛ: монета ================= */
export const CoinHero: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const face = useCanvasTex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 230, 30, 256, 256, 256); g.addColorStop(0, "#ffe28a"); g.addColorStop(1, "#c98f1c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#9a6a10"; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(256, 256, 220, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#8a5a08"; ctx.font = "800 300px Brico"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", 256, 270);
  }, []);
  const lt = t - t0;
  const sp = rng(31);
  return (
    <group>
      <Bg color="#0c0f0e" />
      <ambientLight intensity={0.6} />
      <directionalLight position={[2, 3, 4]} intensity={2} color="#fff1d0" />
      <pointLight position={[-2, 1, 2]} color="#5be38a" intensity={3} distance={6} />
      <pointLight position={[2, 1, 2]} color="#ff4d4d" intensity={3} distance={6} />
      <group position={[0, 1.0 + Math.sin(lt * 2) * 0.04, 0]} rotation={[Math.PI / 2, 0, lt * 2.2]}>
        <mesh rotation={[0, 0, 0]}><cylinderGeometry args={[0.55, 0.55, 0.1, 64]} /><meshStandardMaterial color="#d9a531" metalness={0.7} roughness={0.25} /></mesh>
        <mesh position={[0, 0.051, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.54, 64]} /><meshStandardMaterial map={face} metalness={0.4} roughness={0.35} /></mesh>
        <mesh position={[0, -0.051, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.54, 64]} /><meshStandardMaterial map={face} metalness={0.4} roughness={0.35} /></mesh>
      </group>
      {Array.from({ length: 30 }, (_, i) => {
        const x = (sp() - 0.5) * 6, z = -1 - sp() * 3, s0 = sp();
        const y = 3 - ((lt * (0.4 + s0 * 0.5) + sp() * 3) % 3.5);
        return <Coin key={i} p={[x, y, z]} r={[lt * 3 + i, i, 0.3]} s={2} gold />;
      })}
    </group>
  );
};
