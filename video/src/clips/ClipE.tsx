import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Atmosphere, CameraRig, Particles, RockWall, SeaFloor } from "../three/world";
import { Tentacle } from "../three/actors";
import { Boulders, EyesInDark, GiantSquid, HydrothermalVent, Jellyfish, TriesteDetailed } from "../three/detailed";
import { key, outCubic, shake, rng } from "../lib/util";
import { Bed, FadeBlack, Flash, Grade, Sfx, Title, VoiceAndSubs } from "../overlay/overlays";

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const FLOOR = -40;

/* ---------- Интерьер гондолы вокруг иллюминатора ---------- */
const Cockpit: React.FC<{ t: number }> = ({ t }) => {
  const cx = 960, cy = 500, R = 330;
  const depthNeedle = -40 + Math.sin(t * 13) * 2 + (t > 1.05 && t < 1.4 ? 14 : 0);
  const pressNeedle = 55 + Math.sin(t * 9 + 1) * 1.5 + (t > 1.05 && t < 1.4 ? -10 : 0);
  const drops = rng(12);
  const gauge = (x: number, y: number, ang: number, label: string, val: string) => (
    <g>
      <circle cx={x} cy={y} r={118} fill="#0d1114" stroke="#6b7177" strokeWidth={10} />
      <circle cx={x} cy={y} r={100} fill="#f1e7cf" />
      {Array.from({ length: 11 }, (_, i) => { const a = (-135 + i * 27) * Math.PI / 180; return <line key={i} x1={x + Math.sin(a) * 82} y1={y - Math.cos(a) * 82} x2={x + Math.sin(a) * 96} y2={y - Math.cos(a) * 96} stroke="#222" strokeWidth={i % 5 ? 3 : 6} />; })}
      <text x={x} y={y + 46} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontWeight={700} fontSize={20} fill="#3a2a1a">{label}</text>
      <text x={x} y={y - 30} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontSize={18} fill="#7a1010">{val}</text>
      <line x1={x} y1={y} x2={x + Math.sin(ang * Math.PI / 180) * 80} y2={y - Math.cos(ang * Math.PI / 180) * 80} stroke="#b01010" strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={y} r={10} fill="#222" />
      <path d={`M ${x - 80} ${y - 50} Q ${x} ${y - 100} ${x + 70} ${y - 60}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={8} fill="none" />
    </g>
  );
  return (
    <AbsoluteFill>
      <svg width="1920" height="1080">
        <defs>
          <radialGradient id="wall" cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#2a3035" /><stop offset="1" stopColor="#07090b" /></radialGradient>
          <radialGradient id="red" cx="50%" cy="0%" r="90%"><stop offset="0" stopColor="#ff2a1a" stopOpacity="0.32" /><stop offset="1" stopColor="#ff2a1a" stopOpacity="0" /></radialGradient>
          <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4cacf" /><stop offset="0.5" stopColor="#5a6168" /><stop offset="1" stopColor="#2a2f34" /></linearGradient>
        </defs>
        <path fillRule="evenodd" d={`M0 0 H1920 V1080 H0 Z M ${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0 Z`} fill="url(#wall)" />
        {/* сварные швы и панели */}
        {[180, 1740].map((x) => <line key={x} x1={x} y1={0} x2={x} y2={1080} stroke="#3c4349" strokeWidth={6} />)}
        <line x1={0} y1={930} x2={1920} y2={930} stroke="#3c4349" strokeWidth={6} />
        <circle cx={cx} cy={cy} r={R + 30} fill="none" stroke="url(#rim)" strokeWidth={60} />
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <circle key={i} cx={cx + Math.cos(a) * (R + 30)} cy={cy + Math.sin(a) * (R + 30)} r={11} fill="#8e959b" stroke="#2a2f34" strokeWidth={3} />; })}
        {/* конденсат и блик на стекле */}
        {Array.from({ length: 26 }, (_, i) => { const a = drops() * Math.PI * 2, d = R * (0.55 + drops() * 0.42); return <circle key={i} cx={cx + Math.cos(a) * d} cy={cy + Math.sin(a) * d + ((t * 6 + i * 13) % 20)} r={2 + drops() * 6} fill="#dff6ff" opacity={0.22} />; })}
        <path d={`M ${cx - 230} ${cy - 160} Q ${cx - 120} ${cy - 290} ${cx + 60} ${cy - 300}`} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={22} fill="none" strokeLinecap="round" />
        {gauge(250, 820, depthNeedle, "DEPTH", "10,9xx m")}
        {gauge(1670, 820, pressNeedle, "HULL PSI", "16,000")}
        {/* панель с индикаторами */}
        <rect x={60} y={80} width={300} height={150} rx={10} fill="#111518" stroke="#4a5157" strokeWidth={4} />
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={i} cx={100 + (i % 4) * 70} cy={130 + Math.floor(i / 4) * 55} r={13}
            fill={i === 2 ? (Math.floor(t * 4) % 2 ? "#ff3030" : "#3a0808") : i % 3 ? "#30ff7a" : "#ffb020"} opacity={0.9} />
        ))}
        <text x={1560} y={150} fontFamily="DejaVu Sans Mono" fontSize={24} fill="#ff8a7a" opacity={0.8}>O₂ 19.8%</text>
        <text x={1560} y={185} fontFamily="DejaVu Sans Mono" fontSize={24} fill="#ff8a7a" opacity={0.8}>CO₂ 1.4%</text>
        <rect width="1920" height="1080" fill="url(#red)" />
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- Вставка-чертёж в стиле C: масштаб цели ---------- */
const Blueprint: React.FC<{ t: number }> = ({ t }) => {
  const k1 = key(t, [3.75, 4.4], [0, 1]);
  const k2 = key(t, [4.5, 5.2], [0, 1]);
  const zoom = key(t, [3.7, 5.6], [1.06, 1]);
  const m = 34; // px на метр
  const x0 = 1100, y0 = 720;
  const dash = (len: number, k: number) => ({ strokeDasharray: len, strokeDashoffset: len * (1 - k) });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, #08355a 0%, #031526 75%)", transform: `scale(${zoom})` }}>
      <svg width="1920" height="1080">
        {Array.from({ length: 49 }, (_, i) => <line key={"v" + i} x1={i * 40} y1={0} x2={i * 40} y2={1080} stroke="#5fb8ff" strokeOpacity={i % 5 ? 0.07 : 0.16} />)}
        {Array.from({ length: 28 }, (_, i) => <line key={"h" + i} x1={0} y1={i * 40} x2={1920} y2={i * 40} stroke="#5fb8ff" strokeOpacity={i % 5 ? 0.07 : 0.16} />)}
        <text x={80} y={110} fontFamily="DejaVu Sans Mono" fontSize={34} fill="#9fdcff" letterSpacing={4}>SONAR CONTACT · SCALE COMPARISON</text>
        {/* человек 1.8 м */}
        <g stroke="#e9fdff" strokeWidth={3} fill="none" opacity={k1}>
          <circle cx={x0 - 60} cy={y0 - 1.6 * m} r={0.18 * m} /><line x1={x0 - 60} y1={y0 - 1.4 * m} x2={x0 - 60} y2={y0 - 0.8 * m} />
          <line x1={x0 - 60} y1={y0 - 0.8 * m} x2={x0 - 70} y2={y0} /><line x1={x0 - 60} y1={y0 - 0.8 * m} x2={x0 - 50} y2={y0} />
        </g>
        {/* «Триест» 18 м */}
        <g stroke="#e9fdff" strokeWidth={4} fill="#9fdcff22">
          <path d={`M ${x0} ${y0 - 3 * m} h ${18 * m - 2 * m} a ${m} ${m} 0 0 1 0 ${2 * m} h ${-(18 * m - 2 * m)} a ${m} ${m} 0 0 1 0 ${-2 * m} z`} style={dash(1500, k1)} />
          <circle cx={x0 + 8 * m} cy={y0 - 0.6 * m} r={0.6 * m} style={dash(140, k1)} />
        </g>
        <g opacity={k1} fontFamily="DejaVu Sans Mono" fontWeight={700}>
          <line x1={x0 - m} y1={y0 + 40} x2={x0 + 17 * m} y2={y0 + 40} stroke="#9fdcff" strokeWidth={3} />
          <text x={x0 + 8 * m} y={y0 + 85} textAnchor="middle" fontSize={36} fill="#9fdcff">TRIESTE · 18 m</text>
        </g>
        {/* цель 40 м */}
        <g stroke="#ffd166" strokeWidth={4} fill="#ffd16622" transform={`translate(${x0 - 4 * m} ${y0 - 9 * m})`}>
          <path d={`M 0 0 Q ${4 * m} ${-1.8 * m} ${12 * m} ${-0.6 * m} L ${14 * m} 0 L ${12 * m} ${0.6 * m} Q ${4 * m} ${1.8 * m} 0 0 Z`} style={dash(2200, k2)} />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M 0 ${(i - 2.5) * 6} C ${-6 * m} ${(i - 2.5) * 0.5 * m} ${-14 * m} ${(i - 2.5) * 0.9 * m + Math.sin(t * 3 + i) * 10} ${-(i < 2 || i > 3 ? 26 : 16) * m} ${(i - 2.5) * 1.2 * m}`} fill="none" style={dash(1600, k2)} />
          ))}
        </g>
        <g opacity={k2} fontFamily="DejaVu Sans Mono" fontWeight={700}>
          <line x1={x0 - 30 * m} y1={y0 - 13 * m} x2={x0 + 10 * m} y2={y0 - 13 * m} stroke="#ffd166" strokeWidth={4} strokeDasharray="14 10" />
          <text x={x0 - 10 * m} y={y0 - 13.7 * m} textAnchor="middle" fontSize={64} fill="#ffd166">≈ 40 m</text>
        </g>
        <text x={1840} y={1000} textAnchor="end" fontFamily="DejaVu Sans Mono" fontSize={26} fill="#ff6b6b" opacity={Math.floor(t * 4) % 2 ? 1 : 0.3}>UNIDENTIFIED</text>
      </svg>
    </AbsoluteFill>
  );
};

export const ClipE: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const T: V3 = [0, -27 - t * 0.15, 0];
  const squid: V3 = add(T, [7, -9, -30 + key(t, [5.6, 7.6], [0, 44])]);

  let pos: V3, look: V3, fov = 50, roll = 0, sh = 0.04;
  if (t < 1.9) { // 1. Изнутри гондолы через иллюминатор
    pos = add(T, [1.35, -3.1, 0]); look = add(T, [14, -4.2, 0]); fov = 64; sh = t > 1.05 && t < 1.5 ? 0.22 : 0.03;
  } else if (t < 3.7) { // 2. Со дна, снизу вверх, кран
    const k = key(t, [1.9, 3.7], [0, 1]);
    pos = [-3 + 3 * k, FLOOR + 2.5 + 5 * k, 20 - 3 * k]; look = add(T, [1, -2, 0]); fov = 54; roll = 0.12 - 0.08 * k;
  } else if (t < 5.6) { // 3. вставка-чертёж (3D скрыт)
    pos = add(T, [10, 0, 14]); look = T;
  } else if (t < 7.6) { // 4. Кальмар проходит мимо, камера сопровождает
    const k = key(t, [5.6, 7.6], [0, 1]);
    pos = add(T, [-6 + 2 * k, -6, 19 - 2 * k]); look = add(squid, [0, 1, 2]); fov = 52; roll = -0.18; sh = 0.06;
  } else if (t < 9.0) { // 5. Сзади батискафа: во тьме открываются глаза
    const k = key(t, [7.6, 9.0], [0, 1], outCubic);
    pos = add(T, [-16 + 3 * k, 3, 11 - 2 * k]); look = add(T, [14, -4, -8]); fov = 48 - 4 * k; sh = t > 7.65 && t < 8.1 ? 0.2 : 0.05;
  } else { // 6. Финал под титр: медленный наезд спереди
    const k = key(t, [9.0, 10], [0, 1]);
    pos = add(T, [16 - 3 * k, -1, 5]); look = add(T, [0, -1.5, 0]); fov = 42;
  }
  pos = [pos[0] + shake(t, sh, 1), pos[1] + shake(t, sh, 2), pos[2] + shake(t, sh * 0.5, 3)];
  const showBlueprint = t >= 3.7 && t < 5.6;
  const tentZ = key(t, [0.2, 1.9], [-2.6, 2.4]);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!showBlueprint && (
        <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
          <CameraRig pos={pos} look={look} fov={fov} roll={roll} />
          <Atmosphere color="#020a12" fog={0.022} />
          <ambientLight intensity={0.12} color="#4a7aa8" />
          <pointLight position={add(T, [-5, 7, 11])} intensity={420} distance={45} color="#ffe2c4" />
          <pointLight position={add(T, [6, 2, -10])} intensity={260} distance={40} color="#5a9cff" />
          {t < 1.9 && <pointLight position={add(T, [3.2, -2, 1.6])} intensity={110} distance={22} color="#ffe0a8" />}
          <hemisphereLight args={["#2d5f8f", "#080604", 0.25]} />
          <SeaFloor y={FLOOR} color="#5a554b" size={260} />
          <Boulders center={[0, FLOOR + 0.5, 0]} count={90} spread={90} />
          <RockWall position={[0, -20, -55]} w={300} h={120} depth={16} seed={11} color="#38414b" />
          <HydrothermalVent position={[16, FLOOR + 1, -16]} t={t} height={10} seed={1} />
          <HydrothermalVent position={[-14, FLOOR + 1, -4]} t={t} height={7} seed={4} />
          <Jellyfish position={add(T, [14, -1, -6])} t={t} color="#7df9ff" scale={0.9} />
          <Jellyfish position={add(T, [-6, 4, 8])} t={t} color="#c58bff" scale={0.7} seed={2} />
          <Jellyfish position={add(T, [20, -8, 10])} t={t} color="#7dffb0" scale={0.6} seed={4} />
          <Particles t={t} count={6000} box={[80, 50, 80]} center={add(T, [0, -4, 0])} color="#e6f4ff" size={0.07} rise={-0.22} />
          {t >= 1.9 && <TriesteDetailed position={T} t={t} rotation={[0, 0, 0.03 * Math.sin(t * 0.7)]} flicker={t > 8.2 && t < 8.6 ? 1 : 0} />}
          {t < 1.9 && <Tentacle t={t * 0.5} base={add(T, [5.2, -21 + tentZ * 2.2, -0.9])} dir={[-0.06, 1, 0.12]} length={20} r0={0.9} seed={2} color="#9a3346" curl={0.12} suckerSide={-1} />}
          {t >= 5.6 && t < 7.6 && (
            <>
              <GiantSquid position={squid} rotation={[Math.PI / 2, 0, 0.3]} t={t} scale={1.15} />
              <pointLight position={add(squid, [-6, 6, 4])} intensity={500} distance={40} color="#ffd9c2" />
              <pointLight position={add(squid, [6, -4, -6])} intensity={350} distance={40} color="#4f8fff" />
            </>
          )}
          {t >= 7.6 && <EyesInDark t={t} center={add(T, [34, -3, -12])} appear={key(t, [7.65, 8.9], [0, 1])} />}
        </ThreeCanvas>
      )}
      {t < 1.9 && <Cockpit t={t} />}
      {showBlueprint && <Blueprint t={t} />}

      <Grade vignette={0.7} grain={0.07} tint="#0b3b5a" tintAlpha={0.2} />
      <Flash at={1.9} color="#000" len={0.1} />
      <Flash at={3.7} color="#9fdcff" len={0.15} peak={0.4} />
      <Flash at={5.6} color="#000" len={0.1} />
      <Flash at={7.62} color="#ffb347" len={0.2} peak={0.2} />
      <Title at={9.0} until={10.4} text="THE LAST DIVE" sub="MARIANA TRENCH · 10,935 m" />
      <FadeBlack from={9.72} to={10} />

      <VoiceAndSubs clip="E" />
      <Bed clip="E" file="drone.wav" base={0.3} duck={0.45} />
      <Sfx at={0} file="rumble.wav" volume={0.4} dur={10} />
      <Sfx at={1.05} file="impact.wav" volume={0.45} />
      <Sfx at={1.15} file="creak.wav" volume={0.4} />
      <Sfx at={1.9} file="whoosh.wav" volume={0.22} />
      <Sfx at={2.1} file="bubbles.wav" volume={0.25} />
      {[3.75, 4.35, 4.95].map((a) => <Sfx key={a} at={a} file="ping.wav" volume={0.22} dur={1.5} />)}
      <Sfx at={5.6} file="whoosh.wav" volume={0.3} />
      <Sfx at={6.9} file="riser.wav" volume={0.25} />
      <Sfx at={7.62} file="impact.wav" volume={0.5} />
      <Sfx at={9.0} file="impact.wav" volume={0.4} />
    </AbsoluteFill>
  );
};
