// Timeline of DR. DID YOU KNOW: THE MAN WHO GREW A FOREST. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// Sets: the sandbar island in the Brahmaputra (bare sand in 1979, a jungle today) and the Dr.'s blue studio (the map).
// +y up, metres; the river's water is at y = 0.
import * as THREE from "three";
import WORDS from "../voice/words.json";

export const FPS = 30;
export const VOFF = 0.5;
const WS = (WORDS as any).words as { w: string; start: number; end: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, "");
export function P(phrase: string, nth = 0): number {
  const q = phrase.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i + q.length <= WS.length; i++) {
    if (q.every((x, k) => norm(WS[i + k].w) === x)) { if (seen++ === nth) return WS[i].start + VOFF; }
  }
  throw new Error("phrase not found: " + phrase);
}
export const VEND = WS[WS.length - 1].end + VOFF;
export const DUR = VEND + 2.4;
export const NF = Math.round(DUR * FPS);

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (u: number) => u * u * (3 - 2 * u);
export const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
export const eout = (u: number) => 1 - (1 - u) ** 3;
export const back = (u: number) => { const s = 1.7, v = u - 1; return u <= 0 ? 0 : 1 + v * v * ((s + 1) * v + s); };
export const hrand = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const deg = Math.PI / 180;
export const inT = (t: number, a: number, b: number) => t >= a && t < b;

// ---------------- beats (film times of words) ----------------
export const T = {
  did: P("Did you know"), planted: P("planted"), forest: P("forest bigger"), central: P("Central Park"), himself: P("himself?"),
  in79: P("In 1979"), y1979: P("1979"), teen: P("teenager"), jadav: P("Jadav"), found: P("found"), snakes: P("snakes"), heat: P("heat"),
  bare: P("bare island"), island: P("island in"), brahma: P("Brahmaputra"), noTrees: P("No trees"), noShade: P("no shade"),
  so: P("So he"), planting: P("planting"), oneSap: P("One sapling a"), aDay: P("day."), more: P("Then more"), decades: P("For decades"),
  today: P("Today"), molai: P("Molai"), acres: P("1,300"), elephants: P("Elephants"), rhinos: P("rhinos"), tigers: P("tigers"), live: P("live there"),
  india: P("India gave"), padma: P("Padma"), oneMan: P("One man", 1), oneIsland: P("one island"), oneSapling: P("one sapling at"), time: P("time."),
  follow: P("Follow for"),
};

// ---------------- places ----------------
/** the sandbar island: an ellipse along x around the origin, the river all round it (water at y = 0) */
export const ISLAND = new THREE.Vector3(0, 0, 0), LX = 70, LZ = 34;
/** Dr. Did You Know's studio: blue cyclorama and the map board */
export const STUDIO = new THREE.Vector3(4000, 0, 0);
export const MAPB = new THREE.Vector3(STUDIO.x - 1.5, 0, STUDIO.z - 6);
/** where young Jadav finds the snakes and plants the first saplings */
export const J0 = { x: -6, z: 2 };
/** the meadow in today's forest where the animals walk and the finale is set (x half-span 20, z from -16 to +7) */
export const CLR = { x: 22, z: 4 };
export const inMeadow = (x: number, z: number, pad = 0) => Math.abs(x - CLR.x) < 21 + pad && z > CLR.z - 17 - pad && z < CLR.z + 7 + pad;
/** the Dr.'s spot on the bare sand in the hook */
export const DR0 = { x: 4, z: -12 };

/** 0 at the island's middle, 1 at the waterline */
export function islandE(x: number, z: number) {
  const a = Math.atan2(z, x), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2) + 0.02 * Math.sin(a * 9);
  return Math.hypot(x / LX, z / LZ) / w;
}
/** ground height: sand dunes on the island, sloping under the water to the riverbed; flat in the studio */
export function groundY(x: number, z: number) {
  if (Math.abs(x - STUDIO.x) < 1500) return 0;
  const e = islandE(x - ISLAND.x, z - ISLAND.z);
  if (e < 1) {
    const k = 1 - e * e;
    return -0.12 + 1.5 * Math.pow(k, 0.7) + 0.22 * Math.sin(x * 0.21) * Math.sin(z * 0.27 + 1) * k;
  }
  return Math.max(-3, -0.12 - 2.6 * (e - 1));
}

// ---------------- the forest: when each tree goes in, how big it is ----------------
/** the year on the counter while he plants */
export function yearAt(t: number) {
  if (t < T.so - 0.2) return 1979;
  if (t < T.more) return 1979 + Math.floor(seg(t, T.oneSap, T.more) * 3);
  return Math.min(2015, 1982 + Math.floor(Math.pow(seg(t, T.more, T.today - 0.25), 1.3) * 34));
}
/** growth 0 (not there) .. 1 (full grown) of a tree first planted at film time tp, whose place in the spread is q (0..1) */
export function treeSize(t: number, tp: number, q: number) {
  if (t < tp) return 0;
  const sprout = 0.08 * back(seg(t, tp, tp + 0.35));
  const years = 0.22 * seg(t, tp + 0.2, T.today);
  const burst = 0.68 * ease(seg(t, T.today + 0.15 + q * 1.1, T.today + 1.5 + q * 1.4));
  return Math.min(1, sprout + years + burst);
}

// ---------------- light ----------------
export type Mood = "hot" | "studio" | "forest";
export const setMood = (set: string, idx = 0): Mood => (set === "studio" ? "studio" : idx >= 5 ? "forest" : "hot");
export function moodAt(t: number) {
  const s = SHOTS.find((x) => t >= x.t0 && t < x.t1) ?? SHOTS[SHOTS.length - 1];
  const m = setMood(s.set, SHOTS.indexOf(s));
  return { a: m, b: m, k: 0 };
}

// ---------------- camera ----------------
/** where Dr. Did You Know stands in a shot. host: camera-relative (x, y in half-frame units, d metres ahead, h card
 * height); world: a fixed spot (x, y, z) facing the camera; pop = scale-in start time; salute = from then on he salutes */
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; mound?: "sand" | "bush" };
export type Set = "island" | "studio";
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose): Shot =>
  ({ t0, t1, set, dr, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const I = (x: number, y: number, z: number) => [ISLAND.x + x, ISLAND.y + y + Math.max(0, groundY(ISLAND.x + x, ISLAND.z + z)), ISLAND.z + z];
const S = (x: number, y: number, z: number) => [STUDIO.x + x, STUDIO.y + y, STUDIO.z + z];
const gy = (x: number, z: number) => groundY(x, z);

export const SHOTS: Shot[] = [
  // 1 the hook: an empty sandbar in a huge river; the Dr. stands on it, saplings pop up around him
  sh(0, T.in79 - 0.1, [[0, I(-9, 5.5, -46), I(3, 1.8, -12)], [T.forest, I(-3.5, 3.6, -30), I(3.4, 1.9, -12)], [T.in79 - 0.1, I(0.6, 2.6, -22.5), I(3.7, 1.9, -12)]], "island",
    { mode: "world", p: [DR0.x, gy(DR0.x, DR0.z) - 0.45, DR0.z], h: 2.7, pop: 0.3, prop: "glass", mound: "sand" }),
  // 2 the map of India: a pin drops on Majuli in Assam; teenage Jadav appears beside the board
  sh(T.in79 - 0.1, T.found - 0.15, [[T.in79 - 0.1, S(-0.5, 5.6, 13.5), S(-0.4, 5.1, -6)], [T.found - 0.15, S(-1.1, 3.9, 11.8), S(-1.1, 3.6, -6)]], "studio"),
  // 3 snakes dead from the heat on the bare sand: low and close, then up to show the bare island in the river
  sh(T.found - 0.15, T.noTrees - 0.15, [[T.found - 0.15, I(-4.7, 1.7, -5.0), I(-6.1, 0.3, 0.6)], [T.bare, I(-3.6, 2.2, -9.5), I(-6, 0.9, 1.5)], [T.noTrees - 0.15, I(2, 10, -30), I(-6, 0.4, 2)]], "island"),
  // 4 no trees, no shade: high and wide over the empty island
  sh(T.noTrees - 0.15, T.so - 0.15, [[T.noTrees - 0.15, I(26, 24, -52), I(-5, 0, 2)], [T.so - 0.15, I(22, 20, -46), I(-6, 0, 2)]], "island"),
  // 5 so he started planting: an orbit round Jadav, sapling after sapling, the sun racing over
  sh(T.so - 0.15, T.more - 0.1, [[T.so - 0.15, I(-10.5, 1.7, -3.2), I(-6, 1.1, 2)], [T.more - 0.1, I(0.6, 2.9, -8.6), I(-6, 1.0, 2)]], "island"),
  // 6 then more, for decades: rising away as the saplings spread over the island
  sh(T.more - 0.1, T.today - 0.15, [[T.more - 0.1, I(0.8, 3.1, -9.2), I(-6, 1.0, 2)], [T.today - 0.15, I(16, 30, -52), I(-6, 0, 2)]], "island"),
  // 7 today: the Molai Forest, a jungle from shore to shore
  sh(T.today - 0.15, T.elephants - 0.15, [[T.today - 0.15, I(30, 42, -88), I(-4, 0, 0)], [T.acres, I(-20, 46, -110), I(0, 3, 0)], [T.elephants - 0.15, I(-48, 40, -112), I(2, 4, 0)]], "island"),
  // 8 elephants, rhinos and even tigers walk through the meadow (the camera trucks with them)
  sh(T.elephants - 0.15, T.india - 0.15, [[T.elephants - 0.15, I(CLR.x + 4.6, 1.5, CLR.z - 13), I(CLR.x + 4.6, 0.8, CLR.z + 1)], [T.india - 0.15, I(CLR.x + 2.6, 1.5, CLR.z - 13), I(CLR.x + 2.6, 0.8, CLR.z + 1)]], "island"),
  // 9 India gave him the Padma Shri
  sh(T.india - 0.15, T.oneMan - 0.15, [[T.india - 0.15, I(CLR.x - 1.7, 2.0, CLR.z - 7.6), I(CLR.x - 1.9, 1.7, CLR.z)], [T.oneMan - 0.15, I(CLR.x - 1.9, 1.9, CLR.z - 6.8), I(CLR.x - 1.9, 1.7, CLR.z)]], "island"),
  // 10 one man, one island, one sapling at a time: the Dr. salutes the Forest Man
  sh(T.oneMan - 0.15, DUR + 0.1, [[T.oneMan - 0.15, I(CLR.x - 1.4, 2.3, CLR.z - 14.5), I(CLR.x - 1.4, 2.0, CLR.z)], [DUR, I(CLR.x - 1.4, 2.2, CLR.z - 12.8), I(CLR.x - 1.4, 2.0, CLR.z)]], "island",
    { mode: "world", p: [CLR.x - 0.3, gy(CLR.x - 0.3, CLR.z - 0.6) - 0.25, CLR.z - 0.6], h: 2.3, pop: T.oneMan - 0.1, salute: T.oneMan + 0.15, mound: "bush" }),
];

export const KICKS: [number, number][] = [[T.in79 + 0.3, 0.4], [T.today, 0.35], [T.padma, 0.3]];
export const FLASHES: number[] = [T.today - 0.15];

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
  const d = (x: number[], y: number[]) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  const dl = d(a.pos, b.pos), lin = dl < 0.3 * d(b.pos, k3.pos) || dl < 0.3 * d(k0.pos, a.pos);
  const pos = lin ? v3(a.pos).lerp(v3(b.pos), u) : new THREE.Vector3(...[0, 1, 2].map((j) => catmull(k0.pos[j], a.pos[j], b.pos[j], k3.pos[j], u)));
  const look = v3(a.look).lerp(v3(b.look), u);
  const cInf = lerp(a.cInf ?? 0, b.cInf ?? 0, u);
  const fwd = look.clone().sub(pos).normalize();
  let roll = 0;
  for (const [tk, s] of KICKS) {
    const dd = t - tk;
    if (dd >= 0 && dd < 0.35) {
      const e = Math.exp(-dd * 12) * Math.cos(dd * 40);
      pos.addScaledVector(fwd, -0.05 * s * e * Math.max(1, pos.distanceTo(look) * 0.1));
      pos.y += 0.04 * s * e * Math.max(1, pos.distanceTo(look) * 0.05);
      roll += 0.025 * s * e;
    }
  }
  let flash = 0;
  for (const tf of FLASHES) if (t >= tf - 1 / 30 && t < tf + 3 / 30) flash = Math.max(flash, 1 - ((t - tf + 1 / 30) / (4 / 30)) * 0.6);
  const fade = (1 - seg(t, DUR - 0.6, DUR - 0.05)) * seg(t, 0, 0.35);
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot), set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["one", "forest", "central", "park", "himself", "1979", "jadav", "payeng", "snakes", "dead", "heat", "bare", "brahmaputra",
  "trees", "shade", "planting", "sapling", "decades", "today", "molai", "1300", "acres", "elephants", "rhinos", "tigers", "padma", "shri", "island", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!…]+$/g, "").replace(/["”!.,:…]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase().replace(/,/g, "")) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}

// ---------------- on-screen titles (DOM, over the picture; the caption sits at 64% down) ----------------
export type Hud = { text: string; top: number; scale: number; size: number; style: "pill" | "title" | "chip" };
export function hudAt(t: number): Hud[] {
  const out: Hud[] = [];
  const pop = (t0: number) => back(seg(t, t0, t0 + 0.3));
  if (inT(t, T.so - 0.15, T.today - 0.15)) out.push({ text: `YEAR ${yearAt(t)}`, top: 0.085, scale: pop(T.so - 0.15), size: 0.1, style: "pill" });
  if (inT(t, T.today - 0.15, T.elephants - 0.15)) out.push({ text: t < T.molai - 0.1 ? "TODAY" : "MOLAI FOREST", top: 0.075, scale: pop(t < T.molai - 0.1 ? T.today - 0.15 : T.molai - 0.1), size: 0.12, style: "title" });
  if (inT(t, T.acres - 0.05, T.elephants - 0.15)) out.push({ text: "≈ 1,300 ACRES", top: 0.175, scale: pop(T.acres - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.padma - 0.1, T.oneMan - 0.15)) out.push({ text: "PADMA SHRI", top: 0.08, scale: pop(T.padma - 0.1), size: 0.12, style: "pill" });
  if (inT(t, T.oneMan + 0.1, 99)) out.push({ text: "THE FOREST MAN<br>OF INDIA", top: 0.06, scale: pop(T.oneMan + 0.1), size: 0.105, style: "title" });
  return out;
}
