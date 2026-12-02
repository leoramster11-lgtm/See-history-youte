import React from "react";
import { Box, Limb, Voxels, Vox, hash3 } from "../remake/voxel";

type V3 = [number, number, number];

const surface = (m: Map<string, string>): Vox[] => {
  const out: Vox[] = [];
  m.forEach((c, k) => {
    const [x, y, z] = k.split(",").map(Number);
    const n = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (n.some(([a, b, d]) => !m.has(`${x + a},${y + b},${z + d}`))) out.push([x, y, z, c]);
  });
  return out;
};

/* ---------- Параметрическая голова: стрижка, очки, усы ---------- */
export type HeadOpts = { hair: string[]; style: "neat" | "slick" | "spiky" | "pigtails" | "bald"; skin?: string; glasses?: boolean; mustache?: string; brows?: string; noFace?: boolean };
export const makeHeadP = (o: HeadOpts): Vox[] => {
  const m = new Map<string, string>();
  const set = (x: number, y: number, z: number, c: string) => m.set(`${x},${y},${z}`, c);
  const skin = o.skin ?? "#f1c6a3";
  const hc = (x: number, y: number, z: number) => o.hair[Math.floor(hash3(x, y, z) * o.hair.length) % o.hair.length];
  for (let x = -6; x <= 6; x++) for (let y = 0; y <= 12; y++) for (let z = -6; z <= 6; z++) {
    const inSkin = Math.abs(x) <= 5 && y <= 10 && Math.abs(z) <= 5;
    if (inSkin) { set(x, y, z, skin); continue; }
    let hair = false;
    if (o.style === "neat") hair = y >= 11 || (z <= -2 && y >= 3) || (Math.abs(x) === 6 && y >= 6 && z <= 2) || (z === 6 && y >= 10 && x <= 3);
    if (o.style === "slick") hair = (y >= 11 && !(z === 6 && x > 4)) || (z <= -2 && y >= 4) || (Math.abs(x) === 6 && y >= 7 && z <= 1) || (z === 6 && y === 10 && x <= 0);
    if (o.style === "pigtails") hair = y >= 11 || (z <= -2 && y >= 2) || (Math.abs(x) === 6 && y >= 3 && z <= 3) || (z === 6 && y >= 9);
    if (o.style === "bald") hair = (z <= -3 && y >= 3 && y <= 8) || (Math.abs(x) === 6 && y >= 4 && y <= 8 && z <= 1);
    if (o.style === "spiky") hair = y >= 11 || (z <= -2 && y >= 3) || (Math.abs(x) === 6 && y >= 6 && z <= 3) || (z === 6 && y >= 9 && (x + 20) % 2 === 0) || (z === 6 && y >= 10);
    if (hair) set(x, y, z, hc(x, y, z));
  }
  if (o.style === "spiky") for (let x = -5; x <= 5; x += 2) for (let z = -4; z <= 4; z += 3) if (hash3(x, z, 9) > 0.35) set(x, 13, z, hc(x, 13, z));
  if (o.style === "pigtails") for (const sx of [-1, 1]) for (let y = 3; y <= 9; y++) for (let dx = 0; dx <= 1; dx++) for (let z = -2; z <= -1; z++) set(sx * (7 + dx), y - (y < 6 ? 0 : 0), z, hc(sx, y, z));
  if (o.style === "slick") for (let x = -5; x <= 4; x++) set(x, 12, 5 - Math.max(0, x), hc(x, 12, 0));
  const face = (x: number, y: number, c: string, z = 5) => set(x, y, z, c);
  if (!o.noFace) {
    [[-3, 5], [-3, 6], [2, 5], [2, 6]].forEach(([x, y]) => face(x, y, "#17100e"));
    const br = o.brows ?? o.hair[0];
    [[-4, 8], [-3, 8], [-2, 8], [1, 8], [2, 8], [3, 8]].forEach(([x, y]) => face(x, y, br));
    face(-1, 2, "#7a3530"); face(0, 2, "#7a3530");
  }
  [[-5, 4], [-4, 4], [3, 4], [4, 4]].forEach(([x, y]) => face(x, y, "#e9a08f"));
  if (o.mustache) for (let x = -2; x <= 1; x++) set(x, 3, 6, o.mustache);
  if (o.glasses) {
    const f = "#141414";
    for (const [a, b] of [[-5, -1], [1, 5]]) {
      for (let x = a; x <= b; x++) { set(x, 4, 6, f); set(x, 7, 6, f); }
      set(a, 5, 6, f); set(a, 6, 6, f); set(b, 5, 6, f); set(b, 6, 6, f);
      for (let x = a + 1; x < b; x++) for (const y of [5, 6]) if (!((x === -3 || x === 2))) set(x, y, 6, "#bcd3e6");
    }
    set(0, 6, 6, f); set(-6, 6, 5, f); set(6, 6, 5, f); set(-6, 6, 4, f); set(6, 6, 4, f);
  }
  return surface(m);
};

/* ---------- Персонаж стоя: ходьба, руки по целям ---------- */
export type PersonProps = {
  head: Vox[]; shirt: string; pants: string; tie?: string; jacket?: string; skin?: string; shoes?: string;
  pos: V3; rotY?: number; scale?: number; walk?: number; handL?: V3; handR?: V3; headYaw?: number; headPitch?: number; bob?: number;
  hold?: React.ReactNode; holdL?: React.ReactNode;
};
const elbowOf = (s: V3, h: V3, sd: number): V3 => [(s[0] + h[0]) / 2 + sd * 0.07, (s[1] + h[1]) / 2 - 0.1, (s[2] + h[2]) / 2 - 0.05];

export const Person: React.FC<PersonProps> = (p) => {
  const skin = p.skin ?? "#f1c6a3";
  const w = p.walk ?? 0;
  const walking = p.walk !== undefined;
  const sw = walking ? Math.sin(w) : 0;
  const bob = (walking ? Math.abs(Math.cos(w)) * 0.03 : 0) + (p.bob ?? 0);
  const body = p.jacket ?? p.shirt;
  const sL: V3 = [0.21, 1.3, 0], sR: V3 = [-0.21, 1.3, 0];
  const hL: V3 = p.handL ?? [0.25, 0.84, 0.04 + sw * -0.18];
  const hR: V3 = p.handR ?? [-0.25, 0.84, 0.04 + sw * 0.18];
  return (
    <group position={p.pos} rotation={[0, p.rotY ?? 0, 0]} scale={p.scale ?? 1}>
      <group position={[0, bob, 0]}>
        {([1, -1] as const).map((sd) => {
          const ph = sd * sw;
          const hip: V3 = [sd * 0.09, 0.8, 0], foot: V3 = [sd * 0.1, 0.06 + Math.max(0, ph) * 0.08, ph * 0.22];
          return (
            <group key={sd}>
              <Limb a={hip} b={foot} w={0.13} c={p.pants} ext={0.04} />
              <Box p={[foot[0], foot[1] - 0.03, foot[2] + 0.04]} s={[0.13, 0.07, 0.24]} c={p.shoes ?? "#1a1a1d"} />
            </group>
          );
        })}
        <Box p={[0, 0.84, 0]} s={[0.36, 0.1, 0.24]} c={p.pants} />
        <Box p={[0, 1.07, 0]} s={[0.38, 0.5, 0.24]} c={body} />
        {p.jacket && <Box p={[0, 1.12, 0.122]} s={[0.12, 0.38, 0.005]} c={p.shirt} cast={false} />}
        {p.tie && <Box p={[0, 1.1, 0.128]} s={[0.05, 0.32, 0.008]} c={p.tie} cast={false} />}
        <Box p={[0, 1.33, 0]} s={[0.26, 0.05, 0.2]} c={p.shirt} />
        <Limb a={sL} b={elbowOf(sL, hL, 1)} w={0.1} c={body} ext={0.04} />
        <Limb a={elbowOf(sL, hL, 1)} b={hL} w={0.09} c={body} />
        <Box p={hL} s={[0.075, 0.075, 0.075]} c={skin} />
        <Limb a={sR} b={elbowOf(sR, hR, -1)} w={0.1} c={body} ext={0.04} />
        <Limb a={elbowOf(sR, hR, -1)} b={hR} w={0.09} c={body} />
        <Box p={hR} s={[0.075, 0.075, 0.075]} c={skin} />
        {p.hold && <group position={hR}>{p.hold}</group>}
        {p.holdL && <group position={hL}>{p.holdL}</group>}
        <group position={[0, 1.36, 0]} rotation={[p.headPitch ?? 0, p.headYaw ?? 0, 0]}>
          <Voxels vox={p.head} size={0.03} />
        </group>
      </group>
    </group>
  );
};

/* ---------- Каст ---------- */
export const HEADS = {
  poor: makeHeadP({ hair: ["#2b2420", "#332a25", "#241e1b"], style: "neat", glasses: true }),
  rich: makeHeadP({ hair: ["#9a9692", "#b3afa9", "#85817c"], style: "slick", skin: "#e4b08a", mustache: "#6f6a66", brows: "#6f6a66" }),
  mike: makeHeadP({ hair: ["#1c1a1a", "#272323", "#141212"], style: "spiky" }),
};
export const LOOK = {
  poor: { shirt: "#e9eef2", jacket: "#3e4a5c", pants: "#2d3440", tie: "#8c2a2a" },
  rich: { shirt: "#f4e3c2", jacket: "#b0702d", pants: "#3a2f28" },
  kid: { shirt: "#2f6d8c", pants: "#2a2930" },
  mike: { shirt: "#c4562b", pants: "#2d3b52" },
  worker: { shirt: "#e9eef2", jacket: "#566070", pants: "#2d3440", tie: "#2b5c8c" },
};
