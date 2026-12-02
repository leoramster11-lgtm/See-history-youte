import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, BrightnessContrast, HueSaturation } from "@react-three/postprocessing";
import { rng } from "../lib/util";

type V3 = [number, number, number];
export { useCanvasTex } from "../books/sets";

export const Scene: React.FC<{ bg: string; fog?: [number, number] }> = ({ bg, fog }) => {
  const scene = useThree((s) => s.scene);
  scene.background = new THREE.Color(bg);
  scene.fog = fog ? new THREE.Fog(bg, fog[0], fog[1]) : null;
  return null;
};

/* ---------- Пост-обработка: свечение, виньетка, цвет ---------- */
export const Post: React.FC<{ bloom?: number; sat?: number; contrast?: number; vignette?: number }> = ({ bloom = 0.9, sat = 0.08, contrast = 0.06, vignette = 0.55 }) => (
  <EffectComposer multisampling={4}>
    <Bloom intensity={bloom} luminanceThreshold={0.62} luminanceSmoothing={0.25} mipmapBlur />
    <HueSaturation saturation={sat} />
    <BrightnessContrast contrast={contrast} />
    <Vignette darkness={vignette} offset={0.3} />
  </EffectComposer>
);

/* ---------- Объёмный луч света (конус с аддитивным градиентом) ---------- */
const beamTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = 64; c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.6, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const hz = g.createLinearGradient(0, 0, 64, 0); hz.addColorStop(0, "rgba(0,0,0,1)"); hz.addColorStop(0.3, "rgba(0,0,0,0)"); hz.addColorStop(0.7, "rgba(0,0,0,0)"); hz.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = hz; g.fillRect(0, 0, 64, 256);
    t = new THREE.CanvasTexture(c); return t;
  };
})();
export const Beam: React.FC<{ from: V3; to: V3; r0?: number; r1?: number; color?: string; opacity?: number }> = ({ from, to, r0 = 0.08, r1 = 0.7, color = "#ffe6b0", opacity = 0.22 }) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const d = b.clone().sub(a); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const tex = beamTex();
  return (
    <mesh position={mid} quaternion={q} renderOrder={10}>
      <cylinderGeometry args={[r0, r1, len, 32, 1, true]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} fog={false} />
    </mesh>
  );
};
/* плоский «оконный» луч (параллелепипед) */
export const SlabBeam: React.FC<{ p: V3; r: V3; s: V3; color?: string; opacity?: number }> = ({ p, r, s, color = "#fff0c8", opacity = 0.16 }) => {
  const tex = beamTex();
  return (
    <mesh position={p} rotation={r} renderOrder={10}>
      <boxGeometry args={s} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} fog={false} />
    </mesh>
  );
};

/* ---------- Пыль в воздухе ---------- */
let _dot: THREE.Texture | null = null;
const dotTex = () => {
  if (_dot) return _dot;
  const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 32, 32); _dot = new THREE.CanvasTexture(c); return _dot;
};
export const Dust: React.FC<{ t: number; center: V3; size: V3; n?: number; color?: string; seed?: number }> = ({ t, center, size, n = 260, color = "#fff2cc", seed = 1 }) => {
  const base = useMemo(() => {
    const r = rng(seed); return Array.from({ length: n }, () => [r(), r(), r(), r()]);
  }, [n, seed]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const arr = new Float32Array(n * 3);
  base.forEach(([x, y, z, s], i) => {
    arr[i * 3] = center[0] + (x - 0.5) * size[0] + Math.sin(t * 0.3 + s * 20) * 0.08;
    arr[i * 3 + 1] = center[1] + (((y + t * 0.02 * (0.5 + s)) % 1) - 0.5) * size[1];
    arr[i * 3 + 2] = center[2] + (z - 0.5) * size[2] + Math.cos(t * 0.25 + s * 13) * 0.08;
  });
  geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return (
    <points geometry={geo} renderOrder={11}>
      <pointsMaterial size={0.007} map={dotTex()} alphaTest={0.01} color={color} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* ---------- Лампа-подвес с плафоном ---------- */
export const Pendant: React.FC<{ p: V3; color?: string; power?: number; len?: number; shadow?: boolean; beam?: boolean; flicker?: number; t?: number }> = ({ p, color = "#ffc477", power = 3, len = 0.6, shadow = false, beam = true, flicker = 0, t = 0 }) => {
  const f = flicker ? 1 - flicker * (Math.sin(t * 37) > 0.93 ? 0.6 : 0) : 1;
  return (
    <group position={p}>
      <mesh position={[0, len / 2, 0]}><cylinderGeometry args={[0.006, 0.006, len, 6]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[0, 0.02, 0]}><coneGeometry args={[0.2, 0.16, 24, 1, true]} /><meshStandardMaterial color="#2f4a3c" side={THREE.DoubleSide} roughness={0.5} metalness={0.3} /></mesh>
      <mesh position={[0, -0.03, 0]}><sphereGeometry args={[0.05, 16, 12]} /><meshStandardMaterial color="#fff6dc" emissive={color} emissiveIntensity={6 * f} toneMapped={false} /></mesh>
      <pointLight position={[0, -0.12, 0]} color={color} intensity={power * f} distance={6} decay={1.5} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-bias={-0.002} />
      {beam && <Beam from={[0, -0.04, 0]} to={[0, -2.3, 0]} r0={0.17} r1={1.0} color={color} opacity={0.13 * f} />}
    </group>
  );
};

/* ---------- Гирлянда ---------- */
export const StringLights: React.FC<{ a: V3; b: V3; n?: number; sag?: number; t: number }> = ({ a, b, n = 18, sag = 0.25, t }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1);
      const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * sag;
      const col = ["#ffcf6a", "#ff8a5a", "#ffe9a8", "#9ad8ff"][i % 4];
      const tw = 0.8 + 0.2 * Math.sin(t * 3 + i * 1.7);
      return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.022, 10, 8]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={5 * tw} toneMapped={false} /></mesh>;
    })}
  </group>
);

/* ---------- Стандартный свет ---------- */
export const BaseLights: React.FC<{ amb?: number; kpos?: V3; keyColor?: string; keyI?: number; rim?: V3; rimColor?: string; rimI?: number; hemi?: [string, string, number] }> = ({
  amb = 0.25, kpos = [2.5, 4, 3], keyColor = "#ffe8cc", keyI = 1.1, rim = [-2, 2.5, -3], rimColor = "#7fb6ff", rimI = 1.2, hemi = ["#cfe0ff", "#2a2320", 0.35],
}) => (
  <>
    <ambientLight intensity={amb} />
    <hemisphereLight args={hemi} />
    <directionalLight position={kpos} intensity={keyI} color={keyColor} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-near={0.5} shadow-camera-far={16} />
    <directionalLight position={rim} intensity={rimI} color={rimColor} />
  </>
);
