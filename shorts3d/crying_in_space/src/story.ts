// Timeline: everything is keyed to the voice layout (layout.json from ../../stickman/space_tears/timing.py).
// Water states mirror the 2D short's tears.py, in "2D head units" (head radius 24, eye A at (8.5, -3)).
import * as THREE from "three";
import LAY from "./layout.json";
import type { Expr } from "./lib/toon";

export const FPS = 30;
export const DUR = LAY.duration;
export const NF = Math.round(DUR * FPS);
export const C = (line: number, i: number) => LAY.lines[line - 1].chunks[i].t;
export const L = (line: number, k: "t0" | "t1" = "t0") => LAY.lines[line - 1][k];

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (u: number) => u * u * (3 - 2 * u);
export const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
export const eout = (u: number) => 1 - (1 - u) ** 3;
export const back = (u: number) => { const s = 1.7; const v = u - 1; return u <= 0 ? 0 : 1 + v * v * ((s + 1) * v + s); };
export const hrand = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const EYE_A: [number, number] = [8.5, -3.0];
export const EYE_B: [number, number] = [-8.5, -3.0];

export type Ball = [number, number, number];          // x, y, r in 2D head units
export type Puff = [number, number, number, number];  // x, y, r, alpha

/** water blobs on the face, rising vapour, wobble amount */
export function waterState(t: number): { blobs: Ball[]; vapour: Puff[]; wob: number } {
  const blobs: Ball[] = [], vapour: Puff[] = [];
  let wob = 0.06;
  // 1) "you can cry": a small tear that just sits there
  if (C(1, 1) + 0.25 < t && t < L(3) + 0.2) {
    const u = eout(seg(t, C(1, 1) + 0.25, C(1, 1) + 0.9));
    const r = 3.4 * u * (1 - seg(t, L(3), L(3) + 0.2));
    if (r > 0.1) blobs.push([EYE_A[0], EYE_A[1] + 0.5, r]);
  }
  // 3) poured water arrives, grows with each squeeze
  let r = 0;
  if (t > C(3, 3) + 0.25) {
    r = 5.6 * eout(seg(t, C(3, 3) + 0.25, C(3, 4) + 0.3));
    r += 1.0 * eout(seg(t, C(4, 3) + 0.3, C(4, 3) + 0.8));
    r += 2.6 * back(seg(t, C(5, 2), C(5, 2) + 0.35));
    r += 3.6 * back(seg(t, C(5, 3), C(5, 3) + 0.4));
  }
  if (C(4, 4) < t && t < C(5, 0)) wob = 0.16 * (0.6 + 0.4 * Math.sin(t * 3));
  if (C(5, 2) < t && t < C(5, 2) + 0.5) wob = 0.2 * (1 - seg(t, C(5, 2), C(5, 2) + 0.5));
  if (C(5, 3) < t && t < C(5, 3) + 0.6) wob = 0.24 * (1 - seg(t, C(5, 3), C(5, 3) + 0.6));
  const t6 = [0, 1, 2, 3, 4, 5].map((i) => C(6, i));
  if (t < t6[3]) {
    if (r > 0.1) blobs.push([EYE_A[0], EYE_A[1] + 0.3, r]);
    const p = ease(seg(t, t6[0] + 0.1, t6[2] + 0.2));
    if (p > 0) {
      const q = ease(seg(t, t6[2] - 0.1, t6[2] + 0.5));
      blobs[blobs.length - 1] = [EYE_A[0], EYE_A[1] + 0.3, lerp(r, 9.0, p)];
      for (let k = 1; k < 6; k++) {
        const f = k / 6;
        if (f <= p) blobs.push([lerp(EYE_A[0], EYE_B[0], f), EYE_A[1] + 1.5 - 3.0 * Math.sin(Math.PI * f), 6.2 - 1.2 * Math.sin(Math.PI * f)]);
      }
      if (q > 0) blobs.push([EYE_B[0], EYE_B[1] + 0.3, 8.0 * q]);
    }
  } else if (t < t6[5]) {
    // rewind, then it spreads down over the cheek
    blobs.push([EYE_A[0], EYE_A[1] + 0.3, 9.5]);
    const p = ease(seg(t, t6[3] + 0.15, t6[4] + 0.45));
    const path: [number, number][] = [[10.5, 4.0], [12.0, 9.0], [12.8, 14.0], [12.4, 18.5]];
    path.forEach(([x, y], k) => {
      const f = (k + 1) / path.length;
      if (f <= p + 0.001) blobs.push([x, y, 6.5 - k * 0.6]);
      else if (f - 1 / path.length < p) blobs.push([x, y, (6.5 - k * 0.6) * (p - (f - 1 / path.length)) * path.length]);
    });
  } else if (t < L(7) - 0.05) {
    // rewind, then it evaporates
    const p = seg(t, t6[5] + 0.1, L(6, "t1") + 0.3);
    blobs.push([EYE_A[0], EYE_A[1] + 0.3, lerp(9.5, 3.5, ease(p))]);
    for (let k = 0; k < 14; k++) {
      const age = p * 1.4 - k * 0.06;
      if (age > 0 && age < 1) {
        vapour.push([EYE_A[0] + 7 * hrand(k, 1) + 3 * Math.sin(age * 6 + k), EYE_A[1] - 6 - age * 26,
          (1.2 + 0.8 * hrand(k, 2) ** 2) * (1 - age * 0.5), 1 - age]);
      }
    }
  } else {
    // verdict: a modest ball that stings
    const u = eout(seg(t, L(7) - 0.05, L(7) + 0.3));
    blobs.push([EYE_A[0], EYE_A[1] + 0.3, lerp(3.5, 7.5, u)]);
    if (C(7, 2) < t && t < C(7, 3)) wob = 0.12;
  }
  return { blobs, vapour, wob };
}

/** pouch: in at "so he poured", squeezes, steps aside for the gravity beat, out after "BIGGER" */
export const SQUEEZES = () => [C(3, 3), C(3, 3) + 0.38, C(5, 0) + 0.1, C(5, 2) - 0.12, C(5, 3) - 0.12];
export function pouchState(t: number) {
  const tIn = C(3, 2) - 0.05, tOut = L(5, "t1") + 0.1;
  if (!(tIn < t && t < tOut + 0.5)) return null;
  let slide = eout(seg(t, tIn, tIn + 0.45)) * (1 - ease(seg(t, tOut, tOut + 0.5)));
  slide *= 1 - ease(seg(t, C(4, 0) - 0.3, C(4, 0) + 0.1)) * (1 - ease(seg(t, L(5) - 0.35, L(5) + 0.05)));
  let sq = 0;
  for (const s0 of SQUEEZES()) if (s0 <= t && t < s0 + 0.35) sq = Math.sin((Math.PI * (t - s0)) / 0.35);
  return { slide, sq };
}

/** droplets flying from the straw tip to the eye (fraction a of the flight, size) */
export function droplets(t: number): [number, number][] {
  const out: [number, number][] = [];
  for (const s0 of SQUEEZES()) for (let k = 0; k < 3; k++) {
    const a = (t - s0 - 0.07 * k) / 0.32;
    if (a > 0 && a < 1) out.push([a, 1.4 + 0.4 * k]);
  }
  return out;
}

export type Face = { expr: Expr; look: number; shake: number; blink: number; mode: "fall" | "stand"; wave?: number };
export function faceState(t: number): Face {
  const f: Face = { expr: "nervous", look: 0, shake: 0, blink: 0, mode: "fall" };
  if (t < C(1, 1)) f.expr = "neutral";
  else if (t < L(2)) f.expr = "nervous";
  if (L(2) <= t && t < L(3)) { f.expr = "smile"; f.mode = "stand"; f.wave = 0.5 + 0.5 * Math.sin((t - L(2)) * 9); }
  if (L(3) <= t && t < C(3, 2)) { f.expr = "pained"; f.shake = 1; }
  else if (C(3, 2) <= t && t < L(4)) { f.expr = "neutral"; f.mode = "stand"; f.wave = 0; f.look = t > C(3, 2) + 0.2 ? 0.7 : 0; }
  else if (L(4) <= t && t < L(5)) {
    f.expr = t > C(4, 3) ? "whistle" : "neutral";
    f.mode = "fall";
    if (C(4, 0) <= t && t < C(4, 3)) f.expr = "nervous";
  } else if (L(5) <= t && t < L(6)) { f.expr = "shock"; f.mode = "stand"; f.wave = 0; }
  else if (L(6) <= t && t < L(7)) f.expr = "shock";
  else if (t >= L(7)) {
    f.expr = t > C(7, 4) ? "pained" : "neutral";
    if (t > C(7, 4)) f.shake = 0.5;
    if (t > L(7, "t1") + 0.35) { f.expr = "smile_closed"; f.shake = 0; }
  }
  if (L(5) - 0.4 < t && t < L(5)) { f.mode = "stand"; f.wave = 0; }
  // blinks (never during shock beats)
  for (const tb of [C(1, 3) + 0.36, L(2, "t1") - 0.68, L(3, "t1") - 0.32, C(4, 3) + 0.44, L(6, "t1") - 0.15, L(7, "t1") + 1.14]) if (tb < t && t < tb + 0.14) f.blink = t < tb + 0.05 || t > tb + 0.1 ? 0.5 : 1;
  return f;
}

// ---------------- captions ----------------
// One word at a time (the reference layout). Words inside *...* in the CHUNKS are the story's key words (yellow).
type Word = { w: string; t: number; end?: number; hot: boolean; t1: number };
const WORDS: Word[] = (() => {
  const out: Word[] = [];
  for (const line of LAY.lines as any[]) {
    const hot: boolean[] = [];
    for (const c of line.chunks) {
      let on = false;
      for (const tok of (c.text as string).split(" ")) {
        const st = tok.startsWith("*") || tok.startsWith("\u201c*");
        if (st) on = true;
        hot.push(on);
        if (tok.replace(/[\u201d,.?]/g, "").endsWith("*")) on = false;
      }
    }
    line.words.forEach((w: any, i: number) => {
      const next = line.words[i + 1];
      out.push({ w: w.w.replace(/[.,]$/, ""), t: w.t, hot: !!hot[i], t1: next ? next.t : (w.end ?? line.t1) + 0.12 });
    });
  }
  return out;
})();
export function captionAt(t: number) {
  const w = WORDS.find((x) => t >= x.t - 0.02 && t < x.t1 - 0.02);
  if (!w) return null;
  const a = seg(t, w.t - 0.02, w.t + 0.1);
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(a)) };
}

// ---------------- camera ----------------
export type Key = { t: number; pos: number[]; look: number[]; fov?: number; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; sun?: number[]; ext?: boolean };
// head centre of the astronaut, world space
export const HEAD = new THREE.Vector3(0, 0.35, -1.5);
const H = HEAD.toArray();
const at = (dx: number, dy: number, dz: number) => [H[0] + dx, H[1] + dy, H[2] + dz];

export const SHOTS: Shot[] = [
  { t0: 0, t1: C(1, 1) - 0.11, ext: true, keys: [
    { t: 0, pos: [30, 21, 50], look: [0.5, -1.5, -2], cInf: 0 },
    { t: C(1, 1) - 0.11, pos: [23, 15, 38], look: [0.5, -1.2, -2], cInf: 0 }] },
  { t0: C(1, 1) - 0.11, t1: L(2), keys: [
    { t: C(1, 1) - 0.11, pos: at(0.18, 0.08, 2.5), look: at(0.02, 0.0, 0), cInf: 12 },
    { t: L(2), pos: at(0.06, 0.03, 1.85), look: at(0.03, -0.01, 0), cInf: 13 }] },
  { t0: L(2), t1: L(3) - 0.06, keys: [
    { t: L(2), pos: at(0.06, 0.03, 1.85), look: at(0.03, -0.01, 0), cInf: 13 },
    { t: C(2, 2) - 0.08, pos: at(0.35, 0.18, 4.0), look: at(0.0, -0.35, 0), cInf: 10 },
    { t: C(2, 3) - 0.07, pos: at(0.38, 0.2, 4.25), look: at(0.0, -0.36, 0), cInf: 10 },
    { t: L(3) - 0.06, pos: at(-0.35, 0.42, 7.0), look: at(0.0, -0.5, -1.5), cInf: 3 }] },
  { t0: L(3) - 0.06, t1: L(4), keys: [
    { t: L(3) - 0.06, pos: at(0.05, 0.02, 1.9), look: at(0.02, 0, 0), cInf: 13 },
    { t: C(3, 2) - 0.19, pos: at(0.04, 0.02, 1.75), look: at(0.02, 0, 0), cInf: 13 },
    { t: C(3, 3) - 0.09, pos: at(0.28, -0.02, 2.2), look: at(0.12, -0.04, 0), cInf: 12 },
    { t: L(4), pos: at(0.25, -0.02, 2.05), look: at(0.12, -0.04, 0), cInf: 12 }] },
  { t0: L(4), t1: L(5), keys: [
    { t: L(4), pos: at(0.3, -0.06, 2.6), look: at(0.16, -0.06, 0), cInf: 11 },
    { t: C(4, 3) - 0.26, pos: at(0.3, -0.06, 2.45), look: at(0.16, -0.06, 0), cInf: 11 },
    { t: C(4, 3) + 0.54, pos: at(0.1, 0.0, 1.2), look: at(0.07, 0.0, 0), cInf: 14 },
    { t: L(5), pos: at(0.09, 0.0, 1.1), look: at(0.07, 0.0, 0), cInf: 14 }] },
  { t0: L(5), t1: L(6), keys: [
    { t: L(5), pos: at(0.09, 0.0, 1.1), look: at(0.07, 0.0, 0), cInf: 14 },
    { t: C(5, 1) - 0.19, pos: at(0.14, -0.02, 1.9), look: at(0.07, -0.02, 0), cInf: 13 },
    { t: L(6), pos: at(0.12, -0.02, 2.15), look: at(0.06, -0.02, 0), cInf: 13 }] },
  { t0: L(6), t1: C(6, 3), keys: [
    { t: L(6), pos: at(0.02, 0.02, 1.75), look: at(0.0, -0.02, 0), cInf: 13 },
    { t: C(6, 3), pos: at(0.0, 0.02, 1.55), look: at(0.0, -0.02, 0), cInf: 13 }] },
  { t0: C(6, 3), t1: C(6, 5), keys: [
    { t: C(6, 3), pos: at(0.14, -0.06, 1.8), look: at(0.07, -0.08, 0), cInf: 13 },
    { t: C(6, 5), pos: at(0.13, -0.08, 1.6), look: at(0.07, -0.09, 0), cInf: 13 }] },
  { t0: C(6, 5), t1: L(7), keys: [
    { t: C(6, 5), pos: at(0.1, 0.02, 1.7), look: at(0.06, 0.04, 0), cInf: 13 },
    { t: L(7), pos: at(0.1, 0.18, 1.85), look: at(0.06, 0.16, 0), cInf: 13 }] },
  { t0: L(7), t1: L(7, "t1") + 0.54, keys: [
    { t: L(7), pos: at(0.3, 0.06, 2.9), look: at(0.05, -0.08, 0), cInf: 11 },
    { t: C(7, 2) - 0.17, pos: at(0.25, 0.05, 2.65), look: at(0.05, -0.06, 0), cInf: 11 },
    { t: C(7, 3) - 0.53, pos: at(0.12, 0.02, 1.7), look: at(0.05, -0.02, 0), cInf: 13 },
    { t: L(7, "t1") + 0.54, pos: at(0.1, 0.02, 1.55), look: at(0.05, -0.02, 0), cInf: 13 }] },
  { t0: L(7, "t1") + 0.54, t1: DUR + 0.1, ext: true, keys: [
    { t: L(7, "t1") + 0.54, pos: [23, 15, 38], look: [0.5, -1.2, -2], cInf: 0 },
    { t: DUR, pos: [34, 24, 58], look: [0.5, -2.5, -2], cInf: 0 }] },
];

/** camera kicks: [time, strength] - a sharp shove that settles over ~7 frames */
export const KICKS: [number, number][] = [[C(4, 2), 1], [C(5, 2), 0.7], [C(5, 3), 1.1], [C(7, 4) + 0.05, 0.6]];
/** white flashes (4 frames) on cuts and rewinds */
export const FLASHES = [C(1, 1) - 0.11, L(3) - 0.06, C(6, 3), C(6, 5), L(7, "t1") + 0.54];

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const catmull = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);

export function cameraAt(t: number) {
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) ?? SHOTS[SHOTS.length - 1];
  const K = shot.keys;
  let i = 0;
  while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
  const u = b.t > a.t ? smoother(seg(t, a.t, b.t)) : 0;
  const k0 = K[Math.max(0, i - 1)], k3 = K[Math.min(K.length - 1, i + 2)];
  const pos = new THREE.Vector3(...[0, 1, 2].map((j) => catmull(k0.pos[j], a.pos[j], b.pos[j], k3.pos[j], u)));
  const look = v3(a.look).lerp(v3(b.look), u);
  const cInf = lerp(a.cInf ?? 0, b.cInf ?? 0, u);
  // slow creep on top of everything (alive holds)
  const fwd = look.clone().sub(pos).normalize();
  pos.addScaledVector(fwd, 0.015 * Math.sin(t * 0.9));
  // kicks: shove back along the view axis + a little roll, decaying over 7 frames
  let roll = 0;
  for (const [tk, s] of KICKS) {
    const d = t - tk;
    if (d >= 0 && d < 0.3) {
      const e = Math.exp(-d * 14) * Math.cos(d * 38);
      pos.addScaledVector(fwd, -0.09 * s * e);
      roll += 0.03 * s * e;
    }
  }
  let flash = 0;
  for (const tf of FLASHES) if (t >= tf - 1 / 30 && t < tf + 3 / 30) flash = Math.max(flash, 1 - (t - tf + 1 / 30) / (4 / 30) * 0.6);
  const fade = 1 - seg(t, DUR - 0.55, DUR - 0.05);
  return { pos, look, cInf, roll, flash, fade, ext: !!shot.ext };
}
