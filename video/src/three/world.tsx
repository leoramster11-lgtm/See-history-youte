import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { rng } from "../lib/util";

/* ---------- Камера: позиция/цель/угол задаются каждым кадром ---------- */
export const CameraRig: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number; roll?: number }> = ({
  pos, look, fov = 45, roll = 0,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...pos);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(...look);
  if (camera.fov !== fov) { camera.fov = fov; }
  camera.near = 0.05; camera.far = 3000;
  camera.updateProjectionMatrix();
  return null;
};

/* ---------- Сцена: фон + туман ---------- */
export const Atmosphere: React.FC<{ color: string; fog: number }> = ({ color, fog }) => {
  const scene = useThree((s) => s.scene);
  const c = new THREE.Color(color);
  scene.background = c;
  scene.fog = fog > 0 ? new THREE.FogExp2(c.getHex(), fog) : null;
  return null;
};

/* ---------- Мультяшный океан (стиль Моаны): волны + пена по высоте ---------- */
const waveH = (x: number, z: number, t: number) =>
  0.55 * Math.sin(x * 0.16 + t * 1.1) +
  0.35 * Math.sin(z * 0.21 - t * 1.3 + x * 0.05) +
  0.22 * Math.sin((x + z) * 0.37 + t * 1.9) +
  0.08 * Math.sin(x * 1.1 - z * 0.9 + t * 3.1);

export const Ocean: React.FC<{ t: number; size?: number; seg?: number; y?: number; under?: boolean; storm?: number }> = ({ t, size = 520, seg = 260, y = 0, under = false, storm = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, [size, seg]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = geo.attributes.color as THREE.BufferAttribute;
  const gray = new THREE.Color("#2b3a44"), sk = Math.min(1, storm * 0.6);
  const deep = new THREE.Color("#0b6f8f").lerp(gray, sk), mid = new THREE.Color("#19b6c9").lerp(gray, sk * 0.85), lite = new THREE.Color("#7ff0e6").lerp(new THREE.Color("#8a9ca6"), sk * 0.8), foam = new THREE.Color("#ffffff");
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = waveH(x, z, t);
    pos.setY(i, h);
    const k = (h + 1.2) / 2.4;
    if (k < 0.55) tmp.copy(deep).lerp(mid, k / 0.55);
    else if (k < 0.9) tmp.copy(mid).lerp(lite, (k - 0.55) / 0.35);
    else tmp.copy(lite).lerp(foam, Math.min(0.75, (k - 0.9) / 0.1));
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  pos.needsUpdate = true; col.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group>
      <mesh geometry={geo} position={[0, y, 0]}>
        <meshStandardMaterial vertexColors roughness={0.18} metalness={0.05} side={THREE.DoubleSide}
          emissive={under ? "#8af3ff" : "#000000"} emissiveIntensity={under ? 0.9 : 0} />
      </mesh>
      {!under && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 0.6, 0]}>
          <circleGeometry args={[2400, 64]} />
          <meshStandardMaterial color={storm ? "#2b3d48" : "#1a9fb8"} roughness={0.25} />
        </mesh>
      )}
    </group>
  );
};
export const oceanHeight = waveH;

/* ---------- Небо-градиент + солнце ---------- */
export const Sky: React.FC<{ top?: string; horizon?: string; sunDir?: [number, number, number] }> = ({
  top = "#2f8fff", horizon = "#c9f4ff", sunDir = [0.4, 0.35, -1],
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) }, sun: { value: new THREE.Vector3(...sunDir).normalize() } },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sun; varying vec3 vP;
          void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h,0.55));
          float s = max(dot(normalize(vP), sun),0.); c += vec3(1.,0.93,0.75)*(pow(s,600.)*3. + pow(s,12.)*0.35);
          gl_FragColor = vec4(c,1.); }`,
      }),
    [top, horizon, sunDir[0], sunDir[1], sunDir[2]],
  );
  return <mesh material={mat}><sphereGeometry args={[1200, 48, 24]} /></mesh>;
};

/* ---------- Пушистые облака ---------- */
export const Clouds: React.FC<{ t: number }> = ({ t }) => {
  const list = useMemo(() => {
    const r = rng(7); const out: { p: [number, number, number]; s: number; puffs: [number, number, number, number][] }[] = [];
    for (let i = 0; i < 9; i++) {
      const puffs: [number, number, number, number][] = [];
      for (let j = 0; j < 7; j++) puffs.push([(r() - 0.5) * 22, r() * 5, (r() - 0.5) * 8, 4 + r() * 5]);
      out.push({ p: [(r() - 0.5) * 700, 70 + r() * 60, -250 - r() * 450], s: 1 + r() * 1.5, puffs });
    }
    return out;
  }, []);
  return (
    <group>
      {list.map((c, i) => (
        <group key={i} position={[c.p[0] + t * 1.5, c.p[1], c.p[2]]} scale={c.s}>
          {c.puffs.map((p, j) => (
            <mesh key={j} position={[p[0], p[1], p[2]]}>
              <sphereGeometry args={[p[3], 20, 14]} />
              <meshStandardMaterial color="#ffffff" emissive="#dfefff" emissiveIntensity={0.55} roughness={1} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ---------- Вулканический остров на горизонте ---------- */
export const Island: React.FC<{ position: [number, number, number]; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 14, 0]}><coneGeometry args={[60, 40, 40]} /><meshStandardMaterial color="#2f8f4e" roughness={0.9} flatShading /></mesh>
    <mesh position={[18, 24, -6]}><coneGeometry args={[30, 42, 30]} /><meshStandardMaterial color="#3aa35a" roughness={0.9} flatShading /></mesh>
    <mesh position={[0, -2, 0]}><cylinderGeometry args={[66, 70, 6, 40]} /><meshStandardMaterial color="#f3dfa8" roughness={1} /></mesh>
  </group>
);

/* ---------- Каноэ с балансиром и парусом-клешнёй ---------- */
export const Canoe: React.FC<{ position: [number, number, number]; rot?: [number, number, number] }> = ({ position, rot = [0, 0, 0] }) => {
  const sail = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.quadraticCurveTo(-1.8, 3.2, -0.6, 6.6); s.quadraticCurveTo(0.6, 4.2, 3.2, 5.6); s.quadraticCurveTo(1.6, 2.6, 0, 0);
    return new THREE.ShapeGeometry(s, 24);
  }, []);
  const wood = "#8a5a32";
  return (
    <group position={position} rotation={rot}>
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.55, 1, 0.5]}><capsuleGeometry args={[0.9, 6, 8, 16]} /><meshStandardMaterial color={wood} roughness={0.7} /></mesh>
      <mesh position={[0, 0.45, 0]} scale={[1, 0.15, 0.6]}><boxGeometry args={[5.6, 1, 1]} /><meshStandardMaterial color="#c58a4f" /></mesh>
      <mesh position={[0.6, 0.2, 2.6]} rotation={[0, 0, Math.PI / 2]} scale={[0.25, 1, 0.25]}><capsuleGeometry args={[0.8, 4, 6, 12]} /><meshStandardMaterial color={wood} /></mesh>
      {[-0.6, 1.8].map((x) => (
        <mesh key={x} position={[x, 0.55, 1.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 2.8, 8]} /><meshStandardMaterial color={wood} /></mesh>
      ))}
      <mesh position={[0.2, 3.6, 0]}><cylinderGeometry args={[0.09, 0.11, 6.4, 8]} /><meshStandardMaterial color={wood} /></mesh>
      <mesh geometry={sail} position={[0.2, 0.6, 0.05]} rotation={[0, -0.35, 0]}>
        <meshStandardMaterial color="#f2d7a6" side={THREE.DoubleSide} roughness={0.9} emissive="#a8552b" emissiveIntensity={0.08} />
      </mesh>
    </group>
  );
};

/* ---------- Частицы («морской снег» / пузырьки) ---------- */
let dotTex: THREE.DataTexture | null = null;
const roundDot = () => {
  if (dotTex) return dotTex;
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
    const a = Math.max(0, 1 - r); const i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a * a);
  }
  dotTex = new THREE.DataTexture(d, n, n); dotTex.needsUpdate = true; return dotTex;
};

export const Particles: React.FC<{ t: number; count?: number; box?: [number, number, number]; center?: [number, number, number]; color?: string; size?: number; rise?: number; seed?: number; opacity?: number }> = ({
  t, count = 2500, box = [60, 60, 60], center = [0, 0, 0], color = "#cfe9ff", size = 0.08, rise = -0.15, seed = 3, opacity = 0.75,
}) => {
  const base = useMemo(() => {
    const r = rng(seed); const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { a[i * 4] = (r() - 0.5) * box[0]; a[i * 4 + 1] = (r() - 0.5) * box[1]; a[i * 4 + 2] = (r() - 0.5) * box[2]; a[i * 4 + 3] = r() * 10; }
    return a;
  }, [count, box[0], box[1], box[2], seed]);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); return g; }, [count]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < count; i++) {
    const ph = base[i * 4 + 3];
    let y = base[i * 4 + 1] + rise * t * (0.6 + (ph % 1));
    y = ((y + box[1] / 2) % box[1] + box[1]) % box[1] - box[1] / 2;
    p.setXYZ(i, center[0] + base[i * 4] + Math.sin(t * 0.5 + ph) * 0.3, center[1] + y, center[2] + base[i * 4 + 2] + Math.cos(t * 0.4 + ph) * 0.3);
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={opacity} depthWrite={false} map={roundDot()} alphaTest={0.01} />
    </points>
  );
};

/* ---------- Объёмные лучи света (god rays / прожекторы) ---------- */
const beamMat = (color: string, strength: number) =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(vN,vV)), 1.6); float along = pow(vUv.y, 1.4); gl_FragColor = vec4(c, edge*along*k); }`,
  });

export const Beam: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; length?: number; radius?: number; color?: string; strength?: number }> = ({
  position, rotation = [0, 0, 0], length = 30, radius = 6, color = "#bff6ff", strength = 0.35,
}) => {
  const mat = useMemo(() => beamMat(color, strength), [color, strength]);
  // конус: вершина в начале координат, расширяется вдоль -Y
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mat} position={[0, -length / 2, 0]}>
        <coneGeometry args={[radius, length, 32, 1, true]} />
      </mesh>
    </group>
  );
};

/* ---------- Стая рыб (инстансы) ---------- */
export const FishSchool: React.FC<{ t: number; center: [number, number, number]; count?: number; radius?: number; colors?: string[] }> = ({
  t, center, count = 90, radius = 9, colors = ["#ffb347", "#ffd166", "#ff6f59", "#7be0ff"],
}) => {
  const data = useMemo(() => { const r = rng(11); return Array.from({ length: count }, () => [r(), r(), r(), r()]); }, [count]);
  const geo = useMemo(() => {
    const body = new THREE.SphereGeometry(0.3, 14, 10); body.scale(1.6, 0.75, 0.42);
    const tail = new THREE.ConeGeometry(0.28, 0.45, 4); tail.rotateZ(Math.PI / 2); tail.scale(1, 1, 0.25); tail.translate(-0.62, 0, 0);
    const g = new THREE.BufferGeometry();
    const merge = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => {
      const A = a.toNonIndexed(), B = b.toNonIndexed();
      const pos = new Float32Array(A.attributes.position.count * 3 + B.attributes.position.count * 3);
      pos.set(A.attributes.position.array as Float32Array, 0); pos.set(B.attributes.position.array as Float32Array, A.attributes.position.count * 3);
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
    };
    const m = merge(body, tail); m.rotateY(Math.PI); return m;
  }, []);
  return (
    <group position={center}>
      {colors.map((c, ci) => (
        <instancedMesh key={ci} args={[geo, undefined, count]} ref={(m) => {
          if (!m) return; const o = new THREE.Object3D();
          data.forEach((d, i) => {
            const show = i % colors.length === ci;
            const a = t * (0.6 + d[0] * 0.5) + d[1] * Math.PI * 2;
            const rr = radius * (0.5 + d[2] * 0.6);
            o.position.set(Math.cos(a) * rr, (d[3] - 0.5) * 5 + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * rr);
            o.rotation.set(0, -a, Math.sin(t * 8 + i) * 0.2);
            o.scale.setScalar(show ? 0.8 + d[2] * 0.6 : 0);
            o.updateMatrix(); m.setMatrixAt(i, o.matrix);
          });
          m.instanceMatrix.needsUpdate = true;
        }}>
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} roughness={0.4} />
        </instancedMesh>
      ))}
    </group>
  );
};

/* ---------- Каменные стены впадины (шум-рельеф) ---------- */
const hash3 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash3(xi, yi), b = hash3(xi + 1, yi), c = hash3(xi, yi + 1), d = hash3(xi + 1, yi + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
};
const fbm = (x: number, y: number) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };

export const RockWall: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; w?: number; h?: number; depth?: number; seed?: number; color?: string }> = ({
  position, rotation = [0, 0, 0], w = 220, h = 300, depth = 18, seed = 1, color = "#2b3440",
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 160, 220);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const n = fbm(x * 0.035 + seed * 10, y * 0.03 + seed * 3);
      const ridges = Math.abs(Math.sin(y * 0.09 + n * 4)) * 0.35;
      p.setZ(i, (n + ridges) * depth);
    }
    g.computeVertexNormals();
    return g;
  }, [w, h, depth, seed]);
  return (
    <mesh geometry={geo} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} roughness={0.95} metalness={0.05} />
    </mesh>
  );
};

/* ---------- Дно с илом ---------- */
export const floorH = (x: number, z: number) => fbm(x * 0.05, z * 0.05) * 3;
export const SeaFloor: React.FC<{ y: number; color?: string; size?: number }> = ({ y, color = "#3b3a36", size = 400 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 140, 140); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, floorH(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); return g;
  }, [size]);
  return <mesh geometry={geo} position={[0, y, 0]}><meshStandardMaterial color={color} roughness={1} /></mesh>;
};
