import { Easing, interpolate } from "remotion";

export const FPS = 60;
export const sec = (s: number) => Math.round(s * FPS);

// детерминированный рандом (одинаковый в каждом кадре рендера)
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const smooth = Easing.bezier(0.45, 0, 0.2, 1);
export const outCubic = Easing.bezier(0.33, 1, 0.68, 1);

// плавная интерполяция между ключами (кадры → значения)
export const key = (frame: number, frames: number[], values: number[], ease = smooth) =>
  interpolate(frame, frames, values, { easing: ease, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

// 1D value noise для тряски камеры и органики
export const noise1 = (x: number, seed = 1) => {
  const i = Math.floor(x); const f = x - i;
  const h = (n: number) => { const s = Math.sin((n + seed * 101.3) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
};
export const shake = (t: number, amp: number, seed = 1) => (noise1(t * 9, seed) - 0.5) * 2 * amp;
