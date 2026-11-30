import React, { useMemo } from "react";
import * as THREE from "three";
import { Beam, Particles, floorH } from "./world";
import { Tentacle } from "./actors";
import { rng } from "../lib/util";

/* ---------- Детальный батискаф «Триест» ---------- */
export const TriesteDetailed: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; t: number; light?: number; flicker?: number }> = ({
  position, rotation = [0, 0, 0], t, light = 1, flicker = 0,
}) => {
  const L = light * (flicker > 0 && Math.sin(t * 47) > 0.55 ? 0.15 : 1);
  const tgt1 = useMemo(() => new THREE.Object3D(), []);
  const tgt2 = useMemo(() => new THREE.Object3D(), []);
  const bands = [-5.2, -3.4, -1.7, 0, 1.7, 3.4, 5.2];
  const rivetGeo = useMemo(() => new THREE.SphereGeometry(0.045, 6, 4), []);
  const hull = useMemo(() => {
    const g = new THREE.CapsuleGeometry(1.8, 10, 16, 48); g.rotateZ(Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const c = new Float32Array(p.count * 3); const r = rng(4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const grime = 0.72 + 0.12 * Math.sin(x * 3.1 + y * 5) + 0.08 * r() - (y < -1 ? 0.12 : 0);
      c[i * 3] = 0.78 * grime; c[i * 3 + 1] = 0.8 * grime; c[i * 3 + 2] = 0.78 * grime;
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g;
  }, []);
  return (
    <group position={position} rotation={rotation}>
      {/* поплавок */}
      <mesh geometry={hull}><meshStandardMaterial vertexColors roughness={0.5} metalness={0.12} /></mesh>
      {bands.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[1.81, 0.07, 8, 48]} /><meshStandardMaterial color="#6f7478" roughness={0.6} metalness={0.6} /></mesh>
          <instancedMesh args={[rivetGeo, undefined, 28]} ref={(m) => {
            if (!m) return; const o = new THREE.Object3D();
            for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; o.position.set(0.12, Math.cos(a) * 1.86, Math.sin(a) * 1.86); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
            m.instanceMatrix.needsUpdate = true;
          }}><meshStandardMaterial color="#9aa0a4" metalness={0.7} roughness={0.4} /></instancedMesh>
        </group>
      ))}
      {/* оранжевая полоса — заметность */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-6.2, 0, 0]}><torusGeometry args={[1.5, 0.22, 10, 48]} /><meshStandardMaterial color="#e2672b" roughness={0.6} /></mesh>
      {/* палуба и перила */}
      <mesh position={[0, 1.85, 0]}><boxGeometry args={[11.5, 0.14, 1.5]} /><meshStandardMaterial color="#8d8a83" roughness={0.8} /></mesh>
      {Array.from({ length: 12 }, (_, i) => -5.5 + i).map((x) => [-0.7, 0.7].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 2.25, z]}><cylinderGeometry args={[0.03, 0.03, 0.8, 6]} /><meshStandardMaterial color="#c9c9c4" metalness={0.6} /></mesh>
      )))}
      {[-0.7, 0.7].map((z) => (
        <mesh key={z} position={[0, 2.62, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 11.2, 6]} /><meshStandardMaterial color="#c9c9c4" metalness={0.6} /></mesh>
      ))}
      {/* рубка */}
      <mesh position={[0.6, 2.7, 0]}><boxGeometry args={[2.2, 1.6, 1.3]} /><meshStandardMaterial color="#d7d9d6" roughness={0.6} metalness={0.2} /></mesh>
      <mesh position={[0.6, 3.6, 0]}><cylinderGeometry args={[0.45, 0.45, 0.25, 20]} /><meshStandardMaterial color="#7a7f83" metalness={0.6} /></mesh>
      <mesh position={[1.3, 4.3, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 6]} /><meshStandardMaterial color="#333" /></mesh>
      <mesh position={[1.3, 5.1, 0]}><sphereGeometry args={[0.08, 10, 10]} /><meshBasicMaterial color={Math.sin(t * 5) > 0.3 ? "#ff3b3b" : "#3a0d0d"} /></mesh>
      {/* балластные бункеры */}
      {[-2.4, 2.4].map((x) => (
        <group key={x} position={[x, -2.1, 0]}>
          <mesh><cylinderGeometry args={[0.5, 0.5, 1.8, 20]} /><meshStandardMaterial color="#5b6064" metalness={0.5} roughness={0.5} /></mesh>
          <mesh position={[0, -1.15, 0]}><coneGeometry args={[0.5, 0.5, 20]} /><meshStandardMaterial color="#4a4e52" metalness={0.5} /></mesh>
        </group>
      ))}
      {/* шахта и гондола */}
      <mesh position={[0, -1.9, 0]}><cylinderGeometry args={[0.35, 0.35, 1.2, 16]} /><meshStandardMaterial color="#6b7175" metalness={0.6} /></mesh>
      <mesh position={[0, -3.1, 0]}><sphereGeometry args={[1.1, 40, 30]} /><meshStandardMaterial color="#3e464c" roughness={0.35} metalness={0.75} /></mesh>
      <mesh position={[0, -2.15, 0]}><torusGeometry args={[0.55, 0.08, 8, 30]} /><meshStandardMaterial color="#8b9196" metalness={0.7} /></mesh>
      <group position={[1.06, -3.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh><torusGeometry args={[0.28, 0.07, 10, 30]} /><meshStandardMaterial color="#a8adb1" metalness={0.8} roughness={0.3} /></mesh>
        <mesh><circleGeometry args={[0.26, 24]} /><meshStandardMaterial color="#ffcf7a" emissive="#ffb347" emissiveIntensity={1.4 * L} /></mesh>
      </group>
      {/* прожекторы */}
      {[[1.2, -2.4, 0.9], [1.2, -2.4, -0.9], [5.5, -1.2, 0]].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.26, 0.45, 16]} /><meshStandardMaterial color="#555b60" metalness={0.7} /></mesh>
          <mesh position={[0.24, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.19, 16]} /><meshBasicMaterial color={L > 0.1 ? "#fff8e0" : "#222"} /></mesh>
        </group>
      ))}
      {L > 0.05 && (
        <>
          <primitive object={tgt1} position={[22, -10, 4]} />
          <primitive object={tgt2} position={[22, -10, -4]} />
          <spotLight position={[1.5, -2.4, 0.9]} target={tgt1} angle={0.5} penumbra={0.7} intensity={1600 * L} distance={90} decay={1.5} color="#fff1d0" />
          <spotLight position={[1.5, -2.4, -0.9]} target={tgt2} angle={0.5} penumbra={0.7} intensity={1600 * L} distance={90} decay={1.5} color="#fff1d0" />
          <Beam position={[1.5, -2.4, 0.9]} rotation={[0.18, 0, Math.PI / 2 - 0.42]} length={30} radius={8} color="#fff0c8" strength={0.16 * L} />
          <Beam position={[1.5, -2.4, -0.9]} rotation={[-0.18, 0, Math.PI / 2 - 0.42]} length={30} radius={8} color="#fff0c8" strength={0.16 * L} />
          <pointLight position={[0, 4, 3]} intensity={30} distance={14} color="#dfefff" />
        </>
      )}
      {/* гайдроп с грузом */}
      <mesh position={[-4.5, -5.2, 0]}><cylinderGeometry args={[0.04, 0.04, 6.5, 6]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
      <mesh position={[-4.5, -8.6, 0]}><boxGeometry args={[0.35, 0.5, 0.35]} /><meshStandardMaterial color="#3a3a3a" metalness={0.5} /></mesh>
    </group>
  );
};

/* ---------- Гигантский кальмар ---------- */
export const GiantSquid: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; t: number; scale?: number }> = ({ position, rotation = [0, 0, 0], t, scale = 1 }) => {
  const mantle = useMemo(() => {
    const prof = [[0, 11], [0.35, 10.2], [0.9, 8.8], [1.45, 6.6], [1.75, 4], [1.85, 1.8], [1.7, 0.4], [1.55, 0]].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(prof, 48);
    const p = g.attributes.position as THREE.BufferAttribute; const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const spot = Math.max(0, Math.sin(x * 4.1 + y * 2.3) * Math.sin(z * 3.7 - y * 1.9));
      const belly = z > 0.8 ? 0.25 : 0;
      c[i * 3] = 0.62 - spot * 0.25 + belly; c[i * 3 + 1] = 0.16 - spot * 0.06 + belly * 0.6; c[i * 3 + 2] = 0.2 - spot * 0.06 + belly * 0.5;
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }, []);
  const fin = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(2.6, 1.2, 0.2, 3.4); s.lineTo(0, 3.2); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 16); }, []);
  const flap = Math.sin(t * 3.2) * 0.35;
  const pulse = 1 + Math.sin(t * 2.1) * 0.03;
  const arms = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* мантия: остриём вдоль +Y */}
      <mesh geometry={mantle} scale={[pulse, 1, pulse]}><meshStandardMaterial vertexColors roughness={0.35} metalness={0.05} /></mesh>
      <mesh geometry={fin} position={[0.3, 7.4, 0]} rotation={[0, 0, -0.1 + flap]}><meshStandardMaterial color="#8f3444" side={THREE.DoubleSide} roughness={0.4} /></mesh>
      <mesh geometry={fin} position={[-0.3, 7.4, 0]} rotation={[0, Math.PI, -0.1 + flap]}><meshStandardMaterial color="#8f3444" side={THREE.DoubleSide} roughness={0.4} /></mesh>
      {/* голова и глаза */}
      <mesh position={[0, -0.9, 0]} scale={[1.35, 1.2, 1.35]}><sphereGeometry args={[1.25, 32, 24]} /><meshStandardMaterial color="#9c3a4a" roughness={0.4} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.45, -0.8, 0.35]}>
          <mesh><sphereGeometry args={[0.62, 28, 20]} /><meshStandardMaterial color="#e8e2d6" roughness={0.15} /></mesh>
          <mesh position={[s * 0.38, 0, 0.12]}><sphereGeometry args={[0.36, 24, 18]} /><meshStandardMaterial color="#0a0a0f" roughness={0.05} metalness={0.3} emissive="#203040" emissiveIntensity={0.4} /></mesh>
          <mesh position={[s * 0.62, 0.14, 0.24]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
      {/* 8 рук */}
      {arms.map((a, i) => (
        <Tentacle key={i} t={t + i * 0.37} base={[Math.cos(a) * 0.9, -2.0, Math.sin(a) * 0.9]} dir={[Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35]} length={10 + (i % 3)} r0={0.48} seed={i * 1.7} color="#8a2c3c" curl={0.55} />
      ))}
      {/* 2 ловчих щупальца */}
      {[-0.5, 0.5].map((x, i) => (
        <Tentacle key={"f" + i} t={t * 0.8 + i} base={[x, -2.1, 0.3]} dir={[x * 0.25, -1, 0.15]} length={24} r0={0.3} seed={7 + i * 3} color="#7a2433" curl={0.9} />
      ))}
    </group>
  );
};

/* ---------- Гидротермальный источник: «курильщик», дым, черви ---------- */
export const HydrothermalVent: React.FC<{ position: [number, number, number]; t: number; height?: number; seed?: number }> = ({ position: P, t, height = 9, seed = 1 }) => {
  const position: [number, number, number] = [P[0], P[1] + floorH(P[0], P[2]) - 1, P[2]];
  const segs = useMemo(() => { const r = rng(seed); return Array.from({ length: 7 }, (_, i) => ({ y: (i / 7) * height, r: 1.5 - i * 0.16 + r() * 0.3, rot: r() * 3, off: (r() - 0.5) * 0.4 })); }, [height, seed]);
  const worms = useMemo(() => { const r = rng(seed + 9); return Array.from({ length: 40 }, () => ({ a: r() * Math.PI * 2, d: 1.6 + r() * 2.2, h: 0.8 + r() * 1.6, ph: r() * 6 })); }, [seed]);
  return (
    <group position={position}>
      {segs.map((s, i) => (
        <mesh key={i} position={[s.off, s.y, s.off * 0.5]} rotation={[0, s.rot, 0]}>
          <cylinderGeometry args={[s.r * 0.85, s.r, height / 7 + 0.3, 9]} />
          <meshStandardMaterial color={i % 2 ? "#3b2d24" : "#4a3a2c"} roughness={1} flatShading emissive="#ff6a1a" emissiveIntensity={i === 6 ? 0.22 : 0.02} />
        </mesh>
      ))}
      <pointLight position={[0, height + 0.5, 0]} intensity={40} distance={10} color="#ff7a2a" />
      <Particles t={t} count={900} box={[2.5, 22, 2.5]} center={[0, height + 11, 0]} color="#2b2b2e" size={0.9} rise={2.4} seed={seed + 3} opacity={0.35} />
      {worms.map((w, i) => {
        const sway = Math.sin(t * 1.5 + w.ph) * 0.12;
        return (
          <group key={i} position={[Math.cos(w.a) * w.d, 0, Math.sin(w.a) * w.d]} rotation={[sway, 0, sway * 0.7]}>
            <mesh position={[0, w.h / 2, 0]}><cylinderGeometry args={[0.07, 0.09, w.h, 8]} /><meshStandardMaterial color="#efe9dc" roughness={0.7} /></mesh>
            <mesh position={[0, w.h + 0.12, 0]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color="#e0213b" emissive="#7a0012" emissiveIntensity={0.5} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------- Валуны ---------- */
export const Boulders: React.FC<{ center: [number, number, number]; count?: number; spread?: number; seed?: number; clear?: number }> = ({ center, count = 70, spread = 60, seed = 2, clear = 13 }) => {
  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 1), []);
  return (
    <instancedMesh args={[geo, undefined, count]} position={[center[0], center[1] - 0.5, center[2]]} ref={(m) => {
      if (!m) return; const r = rng(seed); const o = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const s = 0.4 + Math.pow(r(), 3) * 3.5;
        let x = (r() - 0.5) * spread, z = (r() - 0.5) * spread;
        if (Math.hypot(x + center[0], z + center[2]) < clear) { x += Math.sign(x || 1) * clear; z += Math.sign(z || 1) * clear * 0.5; }
        o.position.set(x, floorH(x + center[0], z + center[2]) + s * 0.25, z); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(s, s * (0.5 + r() * 0.5), s * (0.7 + r() * 0.5));
        o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }}>
      <meshStandardMaterial color="#47423b" roughness={1} flatShading />
    </instancedMesh>
  );
};

/* ---------- Светящаяся медуза ---------- */
export const Jellyfish: React.FC<{ position: [number, number, number]; t: number; color?: string; scale?: number; seed?: number }> = ({ position, t, color = "#7df9ff", scale = 1, seed = 0 }) => {
  const p = 1 + Math.sin(t * 2.4 + seed) * 0.12;
  const bob = Math.sin(t * 1.2 + seed) * 0.4;
  const lines = useMemo(() => Array.from({ length: 7 }, (_, i) => i), []);
  return (
    <group position={[position[0], position[1] + bob, position[2]]} scale={scale}>
      <mesh scale={[p, 1 / p, p]}>
        <sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {lines.map((i) => {
        const a = (i / 7) * Math.PI * 2;
        const pts = Array.from({ length: 8 }, (_, j) => new THREE.Vector3(Math.cos(a) * 0.6 + Math.sin(t * 2 + j * 0.6 + i) * 0.12 * j, -j * 0.45, Math.sin(a) * 0.6));
        return (
          <mesh key={i}><tubeGeometry args={[new THREE.CatmullRomCurve3(pts), 20, 0.025, 4, false]} /><meshBasicMaterial color={color} transparent opacity={0.7} /></mesh>
        );
      })}
      <pointLight intensity={6} distance={8} color={color} />
    </group>
  );
};

/* ---------- Глаза во тьме («он не один») ---------- */
export const EyesInDark: React.FC<{ t: number; center: [number, number, number]; appear: number; count?: number }> = ({ t, center, appear, count = 14 }) => {
  const list = useMemo(() => { const r = rng(31); return Array.from({ length: count }, () => ({ x: (r() - 0.5) * 60, y: (r() - 0.5) * 22, z: -r() * 25, s: 0.3 + r() * 0.45, d: r() })); }, [count]);
  return (
    <group position={center}>
      {list.map((e, i) => {
        const k = Math.max(0, Math.min(1, (appear - e.d) * 4));
        if (k <= 0) return null;
        const blink = Math.sin(t * 0.7 + i * 3) > 0.97 ? 0.1 : 1;
        return [-1, 1].map((s) => (
          <group key={`${i}${s}`} position={[e.x + s * e.s * 1.8, e.y, e.z]} scale={[e.s, e.s * blink, e.s]}>
            <mesh scale={[0.7, 1, 0.7]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffd27a" transparent opacity={k} fog={false} /></mesh>
            <mesh scale={[0.14, 0.8, 0.5]} position={[0, 0, 0.6]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#120600" transparent opacity={k} fog={false} /></mesh>
            <mesh scale={2.4}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ff8a1a" transparent opacity={k * 0.16} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh>
          </group>
        ));
      })}
    </group>
  );
};
