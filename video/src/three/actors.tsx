import React, { useMemo } from "react";
import * as THREE from "three";
import { Beam } from "./world";

/* ---------- Современный батискаф с прожекторами ---------- */
export const Submersible: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; t: number; lights?: number; flicker?: number }> = ({
  position, rotation = [0, 0, 0], t, lights = 1, flicker = 0,
}) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  const fl = flicker > 0 ? 1 - flicker * (Math.sin(t * 53) > 0.6 ? 0.85 : 0) : 1;
  const L = lights * fl;
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[1.25, 3.6, 12, 32]} /><meshStandardMaterial color="#ff8f1a" roughness={0.35} metalness={0.15} emissive="#7a3300" emissiveIntensity={0.35} /></mesh>
      <pointLight position={[0, 5, 5]} intensity={35} distance={16} color="#fff4e8" />
      <pointLight position={[0, 2, 0]} intensity={900} distance={60} decay={1.2} color="#6f9fc8" />
      <pointLight position={[-2, -3, -4]} intensity={14} distance={12} color="#ffb070" />
      <mesh position={[0, 1.25, 0]}><boxGeometry args={[3.2, 0.5, 1.6]} /><meshStandardMaterial color="#f2f2f2" roughness={0.5} /></mesh>
      <mesh position={[2.9, 0, 0]}><sphereGeometry args={[1.0, 32, 24]} /><meshPhysicalMaterial color="#9fe8ff" transparent opacity={0.55} roughness={0.05} emissive="#2ad4ff" emissiveIntensity={0.35 * L} /></mesh>
      <mesh position={[-3.3, 0, 0]} rotation={[t * 12, 0, 0]}>
        <boxGeometry args={[0.2, 1.8, 0.25]} /><meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0.4, 1.65, 0]}><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color={Math.sin(t * 6) > 0 ? "#ff3b3b" : "#401010"} /></mesh>
      {[-0.8, 0.8].map((z) => (
        <group key={z} position={[3.1, -0.9, z]}>
          <mesh><cylinderGeometry args={[0.22, 0.28, 0.4, 16]} /><meshBasicMaterial color={L > 0.05 ? "#fffbe0" : "#222"} /></mesh>
        </group>
      ))}
      {L > 0.02 && (
        <>
          <primitive object={target} position={[30, -6, 0]} />
          <spotLight position={[3.2, -0.9, 0]} target={target} angle={0.45} penumbra={0.6} intensity={2200 * L} distance={110} decay={1.5} color="#fff4d6" />
          <Beam position={[3.2, -0.9, 0.8]} rotation={[0, 0, Math.PI / 2 - 0.2]} length={38} radius={9} color="#fff2cf" strength={0.22 * L} />
          <Beam position={[3.2, -0.9, -0.8]} rotation={[0, 0, Math.PI / 2 - 0.2]} length={38} radius={9} color="#fff2cf" strength={0.22 * L} />
          <pointLight position={[3, 0, 0]} intensity={8 * L} distance={10} color="#9fe8ff" />
        </>
      )}
    </group>
  );
};

/* ---------- Батискаф «Триест» 1960 (поплавок + гондола) ---------- */
export const Bathyscaphe: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; t: number; light?: number }> = ({ position, rotation = [0, 0, 0], t, light = 1 }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[1.6, 9, 10, 32]} /><meshStandardMaterial color="#b9c2c9" roughness={0.6} metalness={0.3} /></mesh>
      <mesh position={[0, 1.7, 0]}><boxGeometry args={[2.4, 1.2, 1.2]} /><meshStandardMaterial color="#d9dee2" roughness={0.6} /></mesh>
      <mesh position={[0, -2.4, 0]}><sphereGeometry args={[1.05, 32, 24]} /><meshStandardMaterial color="#5f6b73" roughness={0.4} metalness={0.6} /></mesh>
      <mesh position={[0.9, -2.4, 0]}><circleGeometry args={[0.22, 16]} /><meshBasicMaterial color={light > 0.1 ? "#ffe9a8" : "#111"} /></mesh>
      {light > 0.02 && (
        <>
          <primitive object={target} position={[6, -30, 0]} />
          <spotLight position={[0, -3.3, 0]} target={target} angle={0.55} penumbra={0.7} intensity={700 * light} distance={70} decay={1.5} color="#ffe7b3" />
          <Beam position={[0, -3.3, 0]} rotation={[0, 0, 0.2]} length={30} radius={9} color="#ffe7b3" strength={0.2 * light} />
        </>
      )}
      <mesh position={[0, -1.6, 0]} rotation={[0, t * 0.3, 0]}><cylinderGeometry args={[0.15, 0.15, 1.2, 8]} /><meshStandardMaterial color="#444" /></mesh>
    </group>
  );
};

/* ---------- Удильщик со светящейся приманкой ---------- */
export const Anglerfish: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; t: number; scale?: number; mouth?: number }> = ({
  position, rotation = [0, 0, 0], t, scale = 1, mouth = 0.3,
}) => {
  const rod = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 0.9, 0), new THREE.Vector3(1.4, 2.2, 0), new THREE.Vector3(2.6, 2.4, 0), new THREE.Vector3(3.1, 1.7, 0)]);
    return new THREE.TubeGeometry(c, 30, 0.05, 6);
  }, []);
  const teeth = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);
  const sway = Math.sin(t * 1.7) * 0.08;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={[0, 0, sway]}>
        <mesh scale={[1.5, 1.1, 1.15]}><sphereGeometry args={[1, 40, 30]} /><meshStandardMaterial color="#3a2a3f" roughness={0.55} /></mesh>
        <mesh position={[1.25, -0.25 - mouth * 0.4, 0]} rotation={[0, 0, -0.25 - mouth * 0.5]} scale={[0.9, 0.35, 1.05]}><sphereGeometry args={[1, 30, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#2a1d2e" roughness={0.6} side={THREE.DoubleSide} /></mesh>
        {teeth.map((i) => {
          const a = (i / 13 - 0.5) * 2.2;
          return (
            <mesh key={i} position={[1.35 + Math.cos(a) * 0.15, -0.15 - (i % 2) * mouth * 0.5, Math.sin(a) * 0.9]} rotation={[0, 0, i % 2 ? Math.PI : 0]}>
              <coneGeometry args={[0.05, 0.38, 6]} /><meshStandardMaterial color="#f4efe1" emissive="#e8e0c8" emissiveIntensity={0.25} />
            </mesh>
          );
        })}
        <mesh position={[0.95, 0.45, 0.62]}><sphereGeometry args={[0.13, 16, 16]} /><meshStandardMaterial color="#cfe" emissive="#8ff" emissiveIntensity={0.6} /></mesh>
        <mesh position={[-1.5, 0, 0]} rotation={[0, 0, Math.sin(t * 5) * 0.4]}><coneGeometry args={[0.7, 1.2, 4]} /><meshStandardMaterial color="#4a3550" side={THREE.DoubleSide} /></mesh>
        <mesh geometry={rod}><meshStandardMaterial color="#5a4660" /></mesh>
        <mesh position={[3.1, 1.6, 0]}><sphereGeometry args={[0.22, 20, 20]} /><meshBasicMaterial color="#b8fff2" /></mesh>
        <pointLight position={[3.1, 1.6, 0]} intensity={14 + Math.sin(t * 4) * 4} distance={12} color="#7dffe6" />
      </group>
    </group>
  );
};

/* ---------- Гигантский глаз в темноте ---------- */
export const GiantEye: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; open: number; pupil?: number; radius?: number; glow?: number }> = ({
  position, rotation = [0, 0, 0], open, pupil = 0.18, radius = 6, glow = 1,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { open: { value: 0 }, pupil: { value: 0.2 }, glow: { value: 1 } },
        vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform float open; uniform float pupil; uniform float glow; varying vec3 vP; varying vec3 vN; varying vec3 vV;
          void main(){
            vec3 p = normalize(vP);
            float r = length(p.yz);                // радиус от центра (глаз смотрит вдоль +X)
            vec3 skin = vec3(0.012,0.012,0.02);
            if (p.x < 0.62) { gl_FragColor = vec4(skin,1.); return; }
            vec3 sclera = vec3(0.10,0.07,0.03);
            vec3 iris = mix(vec3(1.0,0.62,0.08), vec3(0.85,0.25,0.02), smoothstep(0.1,0.45,r));
            iris *= 0.8 + 0.4*sin(atan(p.y,p.z)*40.)*0.25;
            vec3 c = mix(iris, sclera, smoothstep(0.42,0.5,r));
            float slit = abs(p.z) < pupil*(1.-abs(p.y)*1.4) ? 1. : 0.;
            c = mix(c, vec3(0.), slit);
            float fres = pow(1.-abs(dot(vN,vV)),2.);
            c += vec3(1.,0.5,0.1)*fres*0.25;
            c *= glow;
            float lid = step(abs(p.y), open*0.42);   // веки
            c = mix(skin, c, lid);
            gl_FragColor = vec4(c,1.);
          }`,
      }),
    [],
  );
  mat.uniforms.open.value = open; mat.uniforms.pupil.value = pupil; mat.uniforms.glow.value = glow;
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mat}><sphereGeometry args={[radius, 64, 48]} /></mesh>
      <pointLight position={[radius * 1.3, 0, 0]} intensity={60 * open * glow} distance={radius * 5} color="#ff9a2a" />
    </group>
  );
};

/* ---------- Щупальце (сужающаяся труба по анимированной кривой) ---------- */
export const Tentacle: React.FC<{ t: number; base: [number, number, number]; dir?: [number, number, number]; length?: number; r0?: number; seed?: number; color?: string; curl?: number; suckerSide?: number }> = ({
  t, base, dir = [0, 1, 0], length = 40, r0 = 2.2, seed = 0, color = "#5b1f2e", curl = 1, suckerSide = 1,
}) => {
  const N = 14;
  const pts: THREE.Vector3[] = [];
  const d = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3(1, 0, 0).cross(d).lengthSq() < 0.01 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0).cross(d).normalize();
  const side2 = d.clone().cross(side).normalize();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const w = Math.sin(t * 1.4 + u * 4 + seed) * 6 * u * u * curl;
    const w2 = Math.cos(t * 1.1 + u * 3 + seed * 2) * 4 * u * u * curl;
    pts.push(new THREE.Vector3(...base).addScaledVector(d, u * length).addScaledVector(side, w).addScaledVector(side2, w2));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const seg = 80, rad = 14;
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg);
    const r = r0 * Math.pow(1 - (i / seg) * 0.94, 1.2);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r);
    }
  }
  g.computeVertexNormals();
  // присоски
  const suckers: THREE.Vector3[] = [];
  for (let i = 4; i < seg - 4; i += 3) {
    const c = curve.getPointAt(i / seg); const tg = curve.getTangentAt(i / seg);
    const n = new THREE.Vector3().crossVectors(tg, side).normalize().multiplyScalar(suckerSide);
    const sd = new THREE.Vector3().crossVectors(n, tg).normalize();
    const r = r0 * Math.pow(1 - (i / seg) * 0.94, 1.2);
    const o = (i % 2 ? 0.38 : -0.38) * r;
    suckers.push(c.clone().addScaledVector(n, r * 0.9).addScaledVector(sd, o));
  }
  return (
    <group>
      <mesh geometry={g}><meshStandardMaterial color={color} roughness={0.45} metalness={0.05} /></mesh>
      {suckers.map((s, i) => (
        <mesh key={i} position={s}><sphereGeometry args={[r0 * 0.22 * (1 - i / suckers.length * 0.85), 10, 8]} /><meshStandardMaterial color="#e7b8b0" roughness={0.6} /></mesh>
      ))}
    </group>
  );
};
