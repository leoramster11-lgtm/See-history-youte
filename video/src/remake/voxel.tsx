import React, { useMemo } from "react";
import * as THREE from "three";

export type Vox = [number, number, number, string];
type V3 = [number, number, number];

/* ---------- Простой бокс ---------- */
export const Box: React.FC<{
  p: V3; s: V3; c: string; r?: V3; e?: string; ei?: number; rough?: number; metal?: number; cast?: boolean;
}> = ({ p, s, c, r = [0, 0, 0], e = "#000000", ei = 0, rough = 0.82, metal = 0, cast = true }) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e} emissiveIntensity={ei} />
  </mesh>
);

/* ---------- Брусок между двумя точками (руки, ноги, кости) ---------- */
const UP = new THREE.Vector3(0, 1, 0);
export const Limb: React.FC<{ a: V3; b: V3; w: number; d?: number; c: string; ext?: number }> = ({ a, b, w, d, c, ext = 0 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va); const len = dir.length() + ext;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} castShadow receiveShadow>
      <boxGeometry args={[w, len, d ?? w]} />
      <meshStandardMaterial color={c} roughness={0.85} />
    </mesh>
  );
};

/* ---------- Воксели через InstancedMesh ---------- */
export const Voxels: React.FC<{ vox: Vox[]; size: number; position?: V3; rotation?: V3; rough?: number }> = ({
  vox, size, position = [0, 0, 0], rotation = [0, 0, 0], rough = 0.85,
}) => {
  const mesh = useMemo(() => {
    const g = new THREE.BoxGeometry(size, size, size);
    const m = new THREE.MeshStandardMaterial({ roughness: rough, color: "#ffffff" });
    const im = new THREE.InstancedMesh(g, m, vox.length);
    const o = new THREE.Object3D(); const col = new THREE.Color();
    vox.forEach(([x, y, z, c], i) => {
      o.position.set(x * size, y * size, z * size); o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(c));
    });
    im.castShadow = true; im.receiveShadow = true;
    return im;
  }, [vox, size, rough]);
  return <primitive object={mesh} position={position} rotation={rotation} />;
};

/* хеш для детерминированной «случайности» по координатам */
export const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/* только видимые воксели (у которых есть пустой сосед) */
const surface = (m: Map<string, string>): Vox[] => {
  const out: Vox[] = [];
  m.forEach((c, k) => {
    const [x, y, z] = k.split(",").map(Number);
    const n = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (n.some(([a, b, d]) => !m.has(`${x + a},${y + b},${z + d}`))) out.push([x, y, z, c]);
  });
  return out;
};

/* ---------- Голова: кожа, кудрявые волосы, лицо, кепка-«детектив» ---------- */
export const makeHead = (withFace = true): Vox[] => {
  const m = new Map<string, string>();
  const set = (x: number, y: number, z: number, c: string) => m.set(`${x},${y},${z}`, c);
  const skin = "#f1c6a3", hair = ["#4b342a", "#5d4234", "#3d2b23", "#6a4c3b"];
  const fringeX7 = new Set([-6, -5, -4, -1, 0, 3, 4, 6]);
  const fringeX6 = new Set([-6, -5, 4, 6]);
  for (let x = -6; x <= 6; x++) for (let y = 0; y <= 12; y++) for (let z = -6; z <= 6; z++) {
    const inSkin = Math.abs(x) <= 5 && y <= 10 && Math.abs(z) <= 5;
    const hc = hair[Math.floor(hash3(x, y, z) * 4)];
    if (inSkin) { set(x, y, z, skin); continue; }
    const isHair =
      y >= 11 ||
      (z <= -3 && y >= 1) ||
      (Math.abs(x) === 6 && y >= 3 && !(z >= 3 && y < 6)) ||
      (z === 6 && (y >= 8 || (y === 7 && fringeX7.has(x)) || (y === 6 && fringeX6.has(x))));
    if (isHair) set(x, y, z, hc);
  }
  // кудри: торчащие пряди
  for (let x = -7; x <= 7; x++) for (let y = 2; y <= 11; y++) for (let z = -7; z <= 7; z++) {
    const shell = Math.abs(x) === 7 || Math.abs(z) === 7;
    if (!shell || (z === 7 && y < 9)) continue;
    if (hash3(x + 3, y + 7, z + 1) > 0.72 && (y >= 9 || z < 0 || Math.abs(x) === 7)) set(x, y, z, hair[Math.floor(hash3(x, z, y) * 4)]);
  }
  // лицо (передний слой кожи z=5)
  const face = (x: number, y: number, c: string) => { if (withFace || c === "#f09a8f") set(x, y, 5, c); };
  [[-3, 5], [-3, 6], [2, 5], [2, 6]].forEach(([x, y]) => face(x, y, "#17100e"));
  face(-4, 6, "#17100e"); face(3, 6, "#17100e");
  [[-5, 4], [-4, 4], [3, 4], [4, 4]].forEach(([x, y]) => face(x, y, "#f09a8f"));
  face(-1, 3, "#8a3b33"); face(0, 3, "#8a3b33");
  // кепка-детектив в клетку
  const plaid = (x: number, y: number, z: number) =>
    ((x + 20) % 3 === 0 || (z + 20) % 3 === 0) ? ((y % 2) ? "#7d5a44" : "#86624a") : ((x + z) % 2 ? "#c49a72" : "#d1a87f");
  const layer = (y: number, r: number, cut = 2) => {
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
      if (Math.abs(x) + Math.abs(z) > 2 * r - cut) continue;
      set(x, y, z, plaid(x, y, z));
    }
  };
  layer(12, 7, 3); layer(13, 6, 2); layer(14, 5, 2); layer(15, 3, 1);
  for (let x = -4; x <= 4; x++) for (let z = 8; z <= 9; z++) if (!(z === 9 && Math.abs(x) > 3)) set(x, 12, z, plaid(x, 12, z));
  for (let x = -3; x <= 3; x++) for (let z = -9; z <= -8; z++) if (!(z === -9 && Math.abs(x) > 2)) set(x, 12, z, plaid(x, 12, z));
  set(0, 16, 0, "#3b2a22"); set(-1, 17, 0, "#3b2a22"); set(1, 17, 0, "#3b2a22"); set(-2, 17, 0, "#3b2a22"); set(2, 18, 0, "#3b2a22");
  return surface(m);
};

/* ---------- Череп для рентгена ---------- */
export const makeSkull = (): Vox[] => {
  const m = new Map<string, string>();
  const bone = "#04262a", hole = "#5ef0f2";
  for (let x = -4; x <= 4; x++) for (let y = 1; y <= 9; y++) for (let z = -4; z <= 4; z++) {
    if (Math.abs(x) === 4 && Math.abs(z) === 4) continue;
    m.set(`${x},${y},${z}`, bone);
  }
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) m.set(`${x},0,${z}`, bone);
  const f = (x: number, y: number, c: string) => m.set(`${x},${y},4`, c);
  [[-3, 5], [-2, 5], [-3, 6], [-2, 6], [1, 5], [2, 5], [1, 6], [2, 6]].forEach(([x, y]) => f(x, y, hole));
  f(0, 3, hole); [-2, 0, 2].forEach((x) => f(x, 1, hole));
  return surface(m);
};

/* ---------- Мелкий оранжевый житель стола в котелке ---------- */
export const makeCritter = (): Vox[] => {
  const m = new Map<string, string>();
  const o = ["#d9622e", "#e06b35", "#cc5a28"];
  for (let x = -3; x <= 3; x++) for (let y = 2; y <= 8; y++) for (let z = -2; z <= 2; z++) {
    if ((Math.abs(x) === 3 && (y === 8 || y === 2))) continue;
    m.set(`${x},${y},${z}`, o[Math.floor(hash3(x, y, z) * 3)]);
  }
  for (const x of [-2, 2]) for (let y = 0; y <= 1; y++) m.set(`${x},${y},0`, "#c4531f");
  for (const x of [-4, 4]) for (let y = 4; y <= 5; y++) m.set(`${x},${y},0`, "#c4531f");
  m.set(`-1,6,3`, "#2a1410"); m.set(`1,6,3`, "#2a1410"); m.set(`0,4,3`, "#8a2e18");
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) + Math.abs(z) < 7) m.set(`${x},9,${z}`, "#1c1c1f");
  for (let x = -2; x <= 2; x++) for (let y = 10; y <= 11; y++) for (let z = -2; z <= 2; z++) m.set(`${x},${y},${z}`, y === 10 ? "#5a3c8a" : "#232327");
  return surface(m);
};

/* ---------- Ступенчатый абажур ---------- */
export const makeShade = (): Vox[] => {
  const m = new Map<string, string>();
  const c = ["#6b2633", "#742b39", "#62212d"];
  const lay = (y: number, rx: number, rz: number) => {
    for (let x = -rx; x <= rx; x++) for (let z = -rz; z <= rz; z++) m.set(`${x},${y},${z}`, c[Math.floor(hash3(x, y, z) * 3)]);
  };
  lay(0, 7, 5); lay(1, 7, 5); lay(2, 6, 4); lay(3, 5, 4); lay(4, 4, 3); lay(5, 3, 2); lay(6, 1, 1);
  for (let x = -7; x <= 7; x++) m.set(`${x},0,6`, "#ff8a9a");
  return surface(m);
};
