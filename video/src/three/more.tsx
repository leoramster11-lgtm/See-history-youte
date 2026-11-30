import React, { useMemo } from "react";
import * as THREE from "three";
import { Beam } from "./world";
import { rng } from "../lib/util";

type V3 = [number, number, number];

/* ---------- Прожектор с видимым лучом ---------- */
const Lamp: React.FC<{ pos: V3; target: V3; L: number; beamRot: V3; len?: number }> = ({ pos, target, L, beamRot, len = 26 }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <mesh position={pos}><sphereGeometry args={[0.16, 12, 10]} /><meshBasicMaterial color={L > 0.1 ? "#fff6dc" : "#222"} /></mesh>
      {L > 0.05 && (
        <>
          <primitive object={tgt} position={target} />
          <spotLight position={pos} target={tgt} angle={0.5} penumbra={0.7} intensity={1300 * L} distance={80} decay={1.5} color="#fff1d0" />
          <Beam position={pos} rotation={beamRot} length={len} radius={7} color="#fff0c8" strength={0.15 * L} />
        </>
      )}
    </>
  );
};

/* ---------- Японский робот «Кайко»: жёлтая рама, поплавки, движители, трос ---------- */
export const Kaiko: React.FC<{ position: V3; rotation?: V3; t: number; light?: number; tether?: number; tetherCut?: boolean }> = ({ position, rotation = [0, 0, 0], t, light = 1, tether = 30, tetherCut = false }) => {
  const frame = "#f2c230";
  const bars: [V3, V3][] = [[[0, 0, 0], [3.2, 0.12, 0.12]], [[0, 2.2, 0], [3.2, 0.12, 0.12]]];
  return (
    <group position={position} rotation={rotation}>
      {/* синтактная пена сверху */}
      <mesh position={[0, 2.6, 0]}><boxGeometry args={[3.4, 0.8, 2.2]} /><meshStandardMaterial color="#f6d24a" roughness={0.6} /></mesh>
      <mesh position={[0, 2.62, 1.12]}><planeGeometry args={[2.6, 0.5]} /><meshStandardMaterial color="#c43a2f" /></mesh>
      {/* рама */}
      {[-1.55, 1.55].map((x) => [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 1.1, z]}><boxGeometry args={[0.12, 2.3, 0.12]} /><meshStandardMaterial color={frame} metalness={0.3} /></mesh>
      )))}
      {[-1, 1].map((z) => bars.map(([p, s], i) => (
        <mesh key={`${z}${i}`} position={[p[0], p[1], z]}><boxGeometry args={s} /><meshStandardMaterial color={frame} metalness={0.3} /></mesh>
      )))}
      {/* корпус электроники, камера, манипулятор */}
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 2.2, 20]} /><meshStandardMaterial color="#9aa1a6" metalness={0.7} roughness={0.35} /></mesh>
      <mesh position={[1.75, 0.9, 0.4]}><sphereGeometry args={[0.28, 20, 16]} /><meshStandardMaterial color="#1b2a33" metalness={0.6} roughness={0.1} /></mesh>
      <mesh position={[1.75, 0.9, 0.4]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.28, 0.05, 8, 20]} /><meshStandardMaterial color="#555" /></mesh>
      <group position={[1.6, 0.2, -0.5]} rotation={[0, 0, -0.6 + Math.sin(t * 0.8) * 0.15]}>
        <mesh position={[0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 1.0, 8]} /><meshStandardMaterial color="#777" metalness={0.7} /></mesh>
        <mesh position={[1.05, -0.1, 0]}><boxGeometry args={[0.2, 0.25, 0.25]} /><meshStandardMaterial color="#444" /></mesh>
      </group>
      {/* движители */}
      {[[-1.7, 1.6, 1.1], [-1.7, 1.6, -1.1], [0, 2.2, 1.3]].map((p, i) => (
        <group key={i} position={p as V3}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.28, 0.28, 0.5, 18, 1, true]} /><meshStandardMaterial color="#2c2c2c" side={THREE.DoubleSide} /></mesh>
          <mesh rotation={[t * 15 + i, 0, 0]}><boxGeometry args={[0.05, 0.5, 0.08]} /><meshStandardMaterial color="#888" /></mesh>
        </group>
      ))}
      <mesh position={[0.6, 3.15, 0]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={Math.sin(t * 6) > 0.4 ? "#7dffa0" : "#0d2a14"} /></mesh>
      <Lamp pos={[1.75, 1.8, 0.8]} target={[20, -8, 3]} L={light} beamRot={[0.1, 0, Math.PI / 2 - 0.4]} />
      <Lamp pos={[1.75, 1.8, -0.8]} target={[20, -8, -3]} L={light} beamRot={[-0.1, 0, Math.PI / 2 - 0.4]} />
      {/* трос */}
      {tether > 0 && (
        <mesh position={[0, 3.0 + tether / 2, 0]} rotation={[0, 0, tetherCut ? Math.sin(t * 3) * 0.15 : 0]}>
          <cylinderGeometry args={[0.05, 0.05, tether, 6]} /><meshStandardMaterial color="#d9a441" />
        </mesh>
      )}
    </group>
  );
};

/* ---------- «Нерей»: гибридный робот (два белых корпуса-катамарана) ---------- */
export const Nereus: React.FC<{ position: V3; rotation?: V3; t: number; light?: number; crack?: number }> = ({ position, rotation = [0, 0, 0], t, light = 1, crack = 0 }) => (
  <group position={position} rotation={rotation} scale={1 - crack * 0.35}>
    {[-0.9, 0.9].map((z) => (
      <group key={z} position={[0, 0, z]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.6, 3.6, 10, 28]} /><meshStandardMaterial color="#f1f1ec" roughness={0.4} /></mesh>
        <mesh position={[2.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.6, 0.6, 28]} /><meshStandardMaterial color="#e86a1e" /></mesh>
        <mesh position={[-2.2, 0, 0]} rotation={[t * 14, 0, 0]}><boxGeometry args={[0.06, 1.2, 0.15]} /><meshStandardMaterial color="#333" /></mesh>
      </group>
    ))}
    <mesh position={[0, -0.2, 0]}><boxGeometry args={[2.6, 0.3, 1.2]} /><meshStandardMaterial color="#5b6066" metalness={0.6} /></mesh>
    <mesh position={[0.5, 0.7, 0]}><boxGeometry args={[0.7, 0.6, 0.5]} /><meshStandardMaterial color="#e2b21f" /></mesh>
    <Lamp pos={[2.4, -0.4, 0]} target={[20, -8, 0]} L={light * (1 - crack)} beamRot={[0, 0, Math.PI / 2 - 0.35]} />
  </group>
);

/* ---------- Обломки после имплозии ---------- */
export const Debris: React.FC<{ center: V3; k: number; seed?: number }> = ({ center, k, seed = 3 }) => {
  const parts = useMemo(() => { const r = rng(seed); return Array.from({ length: 60 }, () => ({ d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), v: 2 + r() * 7, s: 0.08 + r() * 0.35, c: r() > 0.6 ? "#f1f1ec" : r() > 0.3 ? "#e86a1e" : "#5b6066", rot: r() * 6 })); }, [seed]);
  return (
    <group position={center}>
      {parts.map((p, i) => {
        const d = p.v * (1 - Math.exp(-k * 3));
        return (
          <mesh key={i} position={[p.d.x * d, p.d.y * d - k * k * 1.5, p.d.z * d]} rotation={[p.rot + k * 4, p.rot * 2 + k * 3, 0]}>
            <tetrahedronGeometry args={[p.s, 0]} /><meshStandardMaterial color={p.c} roughness={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- Deepsea Challenger (Кэмерон, 2012): вертикальная зелёная «торпеда» ---------- */
export const DeepseaChallenger: React.FC<{ position: V3; rotation?: V3; t: number; light?: number; fail?: number }> = ({ position, rotation = [0, 0, 0], t, light = 1, fail = 0 }) => {
  const L = light * (fail > 0 && Math.sin(t * 31) > 0.3 ? 0.25 : 1);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1, 0]}><capsuleGeometry args={[0.9, 6.2, 12, 32]} /><meshStandardMaterial color="#8fd13a" roughness={0.45} emissive="#1d3a05" emissiveIntensity={0.3} /></mesh>
      <mesh position={[0, 1, 0.92]}><boxGeometry args={[0.3, 5, 0.06]} /><meshStandardMaterial color="#f2f2f2" /></mesh>
      <mesh position={[0, -2.6, 0]}><sphereGeometry args={[0.85, 28, 20]} /><meshStandardMaterial color="#5a6a3a" metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0.7, -2.6, 0.3]}><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color="#9fdcff" emissive="#3fa9ff" emissiveIntensity={0.6 * L} /></mesh>
      {/* штанга с лампами */}
      <mesh position={[1.6, -1.8, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 2.4, 8]} /><meshStandardMaterial color="#ddd" /></mesh>
      {[-0.7, 0, 0.7].map((z) => <mesh key={z} position={[2.8, -1.8, z]}><boxGeometry args={[0.2, 0.25, 0.45]} /><meshStandardMaterial color="#444" /></mesh>)}
      <Lamp pos={[2.95, -1.9, 0]} target={[6, -20, 0]} L={L} beamRot={[0, 0, 0.25]} len={24} />
      {/* движители */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.1, 3.4, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.25, 0.25, 0.5, 16]} /><meshStandardMaterial color={fail > 0 && s > 0 ? "#552222" : "#333"} /></mesh>
      ))}
      <mesh position={[0, 4.6, 0]}><boxGeometry args={[1.4, 0.3, 0.3]} /><meshStandardMaterial color="#f5f5f5" /></mesh>
    </group>
  );
};

/* ---------- Limiting Factor (Весково, 2019): белый корпус, сине-оранжевый ---------- */
export const LimitingFactor: React.FC<{ position: V3; rotation?: V3; t: number; light?: number }> = ({ position, rotation = [0, 0, 0], t, light = 1 }) => (
  <group position={position} rotation={rotation}>
    <mesh scale={[1.9, 1, 1]}><boxGeometry args={[2.6, 3.2, 1.6]} /><meshStandardMaterial color="#f3f3ef" roughness={0.45} /></mesh>
    <mesh position={[0, 1.75, 0]} scale={[1.9, 1, 1]}><boxGeometry args={[2.6, 0.3, 1.7]} /><meshStandardMaterial color="#1e4fa8" /></mesh>
    <mesh position={[0, -1.75, 0]} scale={[1.9, 1, 1]}><boxGeometry args={[2.6, 0.3, 1.7]} /><meshStandardMaterial color="#e2672b" /></mesh>
    <mesh position={[2.55, -0.6, 0]}><sphereGeometry args={[0.95, 30, 22]} /><meshStandardMaterial color="#6d757b" metalness={0.6} roughness={0.3} /></mesh>
    {[-0.35, 0.35].map((z) => <mesh key={z} position={[3.35, -0.5, z]}><sphereGeometry args={[0.2, 14, 10]} /><meshStandardMaterial color="#aee6ff" emissive="#5fc8ff" emissiveIntensity={0.7 * light} /></mesh>)}
    {[[-2.3, 1.2, 0.9], [-2.3, 1.2, -0.9], [2, 1.6, 0.9], [2, 1.6, -0.9]].map((p, i) => (
      <group key={i} position={p as V3}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.35, 16, 1, true]} /><meshStandardMaterial color="#2d2d2d" side={THREE.DoubleSide} /></mesh>
        <mesh rotation={[0, t * 12 + i, 0]}><boxGeometry args={[0.55, 0.04, 0.08]} /><meshStandardMaterial color="#999" /></mesh>
      </group>
    ))}
    <Lamp pos={[3.0, -1.7, 0.6]} target={[14, -10, 2]} L={light} beamRot={[0.1, 0, Math.PI / 2 - 0.5]} />
    <Lamp pos={[3.0, -1.7, -0.6]} target={[14, -10, -2]} L={light} beamRot={[-0.1, 0, Math.PI / 2 - 0.5]} />
  </group>
);

/* ---------- Пластиковый пакет на дне ---------- */
export const PlasticBag: React.FC<{ position: V3; t: number; scale?: number }> = ({ position, t, scale = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 40, 26); const p = g.attributes.position as THREE.BufferAttribute; const r = rng(77);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + Math.sin(x * 7 + z * 5) * 0.12 + Math.sin(y * 9 + x * 3) * 0.08 + (r() - 0.5) * 0.04;
      p.setXYZ(i, x * n * 1.3, (y < 0 ? y * 0.15 : y * 0.45) * n, z * n);
    }
    g.computeVertexNormals(); return g;
  }, []);
  return (
    <group position={position} scale={scale}>
      <mesh geometry={geo} rotation={[0, t * 0.05, Math.sin(t * 0.6) * 0.04]}>
        <meshPhysicalMaterial color="#f4f6f2" roughness={0.35} transmission={0} transparent opacity={0.82} sheen={1} side={THREE.DoubleSide} />
      </mesh>
      {/* ручки */}
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.28, 0.05, 8, 20, Math.PI]} /><meshStandardMaterial color="#eef0ec" transparent opacity={0.85} /></mesh>
      ))}
      <mesh position={[0.2, 0.31, 0.9]} rotation={[-0.4, 0, 0]}><planeGeometry args={[0.7, 0.35]} /><meshStandardMaterial color="#d2392f" transparent opacity={0.8} /></mesh>
    </group>
  );
};

/* ---------- Плоская рыба (камбала) ---------- */
export const Flatfish: React.FC<{ position: V3; t: number; scale?: number }> = ({ position, t, scale = 1 }) => (
  <group position={position} scale={scale} rotation={[0, t * 0.15, 0]}>
    <mesh scale={[1.4, 0.18, 0.85]}><sphereGeometry args={[1, 30, 18]} /><meshStandardMaterial color="#cbbf9e" roughness={0.8} /></mesh>
    <mesh position={[-1.55, 0, 0]} rotation={[Math.PI / 2, 0, Math.sin(t * 4) * 0.3]}><circleGeometry args={[0.45, 3]} /><meshStandardMaterial color="#b9ac8a" side={THREE.DoubleSide} /></mesh>
    {[0.25, 0.55].map((z) => <mesh key={z} position={[0.9, 0.2, z * 0.6]}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#111" /></mesh>)}
  </group>
);

/* ---------- Гидрофон на дне + кабель ---------- */
export const Hydrophone: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.7]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}><cylinderGeometry args={[0.06, 0.06, 1.4, 6]} /><meshStandardMaterial color="#6d6a62" metalness={0.5} /></mesh>)}
    <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.45, 0.45, 1.6, 20]} /><meshStandardMaterial color="#39424a" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[0, 2.5, 0]}><sphereGeometry args={[0.45, 20, 14]} /><meshStandardMaterial color="#c9a227" metalness={0.4} /></mesh>
    <mesh position={[14, 0.15, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 28, 8]} /><meshStandardMaterial color="#1c1c1c" /></mesh>
  </group>
);

/* ---------- Звуковые волны (расходящиеся кольца) ---------- */
export const SoundRings: React.FC<{ center: V3; t: number; color?: string }> = ({ center, t, color = "#7df9ff" }) => (
  <group position={center}>
    {[0, 1, 2, 3].map((i) => {
      const k = ((t * 0.5 + i / 4) % 1);
      return (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]} scale={1 + k * 26}>
          <torusGeometry args={[1, 0.03 / (1 + k * 6), 6, 64]} /><meshBasicMaterial color={color} transparent opacity={(1 - k) * 0.7} fog={false} />
        </mesh>
      );
    })}
  </group>
);

/* ---------- Судно поддержки ---------- */
export const Ship: React.FC<{ position: V3; rotation?: V3; scale?: number; lights?: boolean }> = ({ position, rotation = [0, 0, 0], scale = 1, lights = false }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.55, 1, 0.38]}><capsuleGeometry args={[3, 14, 10, 24]} /><meshStandardMaterial color="#2d3a48" roughness={0.6} /></mesh>
    <mesh position={[0, 2.2, 0]}><boxGeometry args={[16, 0.4, 2.6]} /><meshStandardMaterial color="#b03a2e" /></mesh>
    <mesh position={[2.5, 3.8, 0]}><boxGeometry args={[5, 2.8, 2.2]} /><meshStandardMaterial color="#e9ebe6" /></mesh>
    <mesh position={[2.5, 5.6, 0]}><boxGeometry args={[3, 0.9, 1.8]} /><meshStandardMaterial color="#e9ebe6" /></mesh>
    <mesh position={[-5, 4.5, 0]} rotation={[0, 0, 0.5]}><cylinderGeometry args={[0.15, 0.15, 6, 8]} /><meshStandardMaterial color="#f2c230" /></mesh>
    <mesh position={[4, 7.2, 0]}><cylinderGeometry args={[0.05, 0.05, 2.5, 6]} /><meshStandardMaterial color="#333" /></mesh>
    {lights && [[2.5, 4, 1.15], [4.5, 4, 1.15], [0.5, 4, 1.15], [4, 8.5, 0]].map((p, i) => (
      <mesh key={i} position={p as V3}><sphereGeometry args={[0.15, 8, 6]} /><meshBasicMaterial color="#ffe6a8" /></mesh>
    ))}
  </group>
);

/* ---------- Реактивные самолёты (приветствие) ---------- */
export const Jet: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => {
  const wing = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-2.4, -2.2); s.lineTo(-2.8, -2.2); s.lineTo(-1.2, 0); s.lineTo(-2.8, 2.2); s.lineTo(-2.4, 2.2); s.lineTo(0, 0); return new THREE.ShapeGeometry(s); }, []);
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.35, 5, 12]} /><meshStandardMaterial color="#8f969c" metalness={0.5} /></mesh>
      <mesh geometry={wing} rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0, 0]}><meshStandardMaterial color="#7d848a" side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

/* ---------- Дождь (линии) ---------- */
export const Rain: React.FC<{ t: number; center: V3; box?: V3; count?: number }> = ({ t, center, box = [80, 40, 80], count = 1500 }) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3)); return g; }, [count]);
  const base = useMemo(() => { const r = rng(5); return Array.from({ length: count }, () => [r(), r(), r()]); }, [count]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  base.forEach((b, i) => {
    const x = center[0] + (b[0] - 0.5) * box[0], z = center[2] + (b[2] - 0.5) * box[2];
    let y = ((b[1] * box[1] - t * 30) % box[1] + box[1]) % box[1];
    y = center[1] + y - box[1] / 2;
    p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - 0.3, y - 1.4, z);
  });
  p.needsUpdate = true;
  return <lineSegments geometry={geo}><lineBasicMaterial color="#cfd8e0" transparent opacity={0.35} /></lineSegments>;
};
