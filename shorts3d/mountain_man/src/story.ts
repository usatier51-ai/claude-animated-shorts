// Timeline of DR. DID YOU KNOW: THE MOUNTAIN MAN. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// One set: a rocky ridge in Bihar running along x, the village on its near side (z < 0), the hospital on the far side
// (z > 0), the long road round its east end, and the pass he cuts through it at x = 0 over 22 years. +y up, metres.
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
  did: P("Did you know"), broke: P("broke"), mountain0: P("mountain with"), hammer0: P("hammer and"), chisel: P("chisel?"),
  dashrath: P("Dashrath"), wife: P("wife"), injured: P("injured."), nearest: P("nearest"), doctor: P("doctor"), across: P("across"),
  road: P("the road"), around: P("around"), km55: P("55"), long0: P("long."), so: P("So in"), y1960: P("1960,"), picked: P("picked"),
  hammer: P("hammer", 1), people: P("People"), crazy: P("crazy."), kept: P("He kept"), going: P("going."), for22: P("For 22"), years: P("years,"),
  carved: P("carved"), path: P("path"), about110: P("about 110"), m110: P("110"), wide9: P("9"), wide: P("wide."), journey: P("The journey"),
  dropped: P("dropped"), km55b: P("55", 1), km15: P("15"), love: P("Love"), moved: P("moved"), literally: P("Literally."), follow: P("Follow for"),
};

// ---------------- the place ----------------
/** the ridge: height H along z = 0, falling away by |x| = 60..92 (the road goes round its east end at x = 100) */
export const H = 30, RW = 22;
export const VILLAGE = { x: 0, z: -50 }, HOSP = { x: 0, z: 50 };
/** the pass: half-width of its floor, the stretch of z he carves */
export const PW = 4.5, PZ0 = -38, PZ1 = 38;
/** how far he has carved (0..1): a dent by the time people laugh, the whole pass after 22 years */
export function carveAt(t: number) {
  if (t < T.hammer) return 0;
  if (t < T.for22) return 0.03 + 0.05 * seg(t, T.hammer, T.for22);
  return Math.min(1, 0.08 + 0.92 * ease(seg(t, T.for22 + 0.1, T.about110 - 0.2)));
}
export const carveFront = (p: number) => lerp(PZ0, PZ1, p);
const ridgeRaw = (x: number, z: number) => {
  const end = 1 - ease(clamp((Math.abs(x) - 60) / 32));
  const rough = 1 + 0.1 * Math.sin(x * 0.13) * Math.sin(z * 0.21 + 1) + 0.06 * Math.sin(x * 0.37 + z * 0.29) + 0.05 * Math.sin(x * 0.83 + z * 0.61) * Math.sin(z * 0.97 - x * 0.4) + 0.03 * Math.sin(x * 1.9 - z * 1.3);
  return H * Math.exp(-((z / RW) ** 2)) * end * rough + 1.6 * Math.sin(x * 0.051 + 1) * Math.exp(-((z / (RW * 1.5)) ** 2)) * end;
};
const plain = (x: number, z: number) => 0.25 * Math.sin(x * 0.07) * Math.sin(z * 0.09);
/** the floor of the pass: a gentle hump */
export const passFloor = (z: number) => 0.5 + 1.2 * Math.exp(-((z / 30) ** 2));
/** ground height with the pass carved to progress p */
export function groundAt(x: number, z: number, p: number) {
  const base = plain(x, z) + Math.max(0, ridgeRaw(x, z));
  if (p <= 0 || Math.abs(x) > 12 || z < PZ0 - 6) return base;
  const zf = carveFront(p), wall = Math.max(0, Math.abs(x) - PW) * 14;
  const cut = passFloor(z) + wall + Math.max(0, z - zf) * 5;
  return Math.min(base, cut);
}
export const groundY = (x: number, z: number, t = 99) => groundAt(x, z, carveAt(t));

// ---------------- light ----------------
export type Mood = "day" | "rain" | "night" | "dusk";
/** the weather while he keeps going: rain, then night */
export function moodAt(t: number): Mood {
  if (t >= T.kept - 0.1 && t < T.going + 0.35) return "rain";
  if (t >= T.going + 0.35 && t < T.for22 - 0.1) return "night";
  if (t >= T.love - 0.1) return "dusk";
  return "day";
}
export const setMood = (_set: string, t = 0): Mood => moodAt(t);

// ---------------- camera ----------------
/** where Dr. Did You Know stands in a shot. world: a fixed spot (x, y, z) facing the camera; pop = scale-in start time;
 * taps = times he knocks on the rock (leans to screen-right); wink = his wink */
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; mound?: "rubble"; taps?: number[] };
export type Set = "ridge";
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
/** a point y metres above the ground as it is at film time t */
const G = (x: number, y: number, z: number, t = 0) => [x, y + groundY(x, z, t), z];
const A = (x: number, y: number, z: number) => [x, y, z];
const MAPUP = [1, 0, 0];

export const SHOTS: Shot[] = [
  // 1 the hook: a huge rock hill; the Dr. stands at its foot and knocks on it
  sh(0, T.dashrath - 0.1, [[0, G(-15.5, 1.8, -56), A(-8, 10, -20)], [T.hammer0, G(-13, 1.7, -50), A(-8.5, 7, -26)], [T.dashrath - 0.1, G(-12.4, 1.7, -48), A(-8.6, 5.5, -28)]], "ridge",
    { mode: "world", p: [-9.2, groundY(-9.2, -36) - 0.05, -36], h: 2.6, pop: 0.3, prop: "glass", mound: "rubble", taps: [T.broke, T.mountain0 + 0.15, T.chisel] }),
  // 2 the village: his wife badly injured on a cot outside their hut
  sh(T.dashrath - 0.1, T.nearest - 0.1, [[T.dashrath - 0.1, G(4.6, 1.5, -57.5), G(0.7, 0.9, -51.6)], [T.nearest - 0.1, G(3.8, 1.4, -56.4), G(0.6, 0.9, -51.6)]], "ridge"),
  // 3 the nearest doctor, across the mountain: up over the ridge to the hospital beyond
  sh(T.nearest - 0.1, T.road - 0.1, [[T.nearest - 0.1, G(2, 3, -64), A(0, 16, 0)], [T.across, A(1, 46, -40), A(0, 22, 20)], [T.road - 0.1, A(0, 54, -12), A(0, 4, 52)]], "ridge"),
  // 4 the road around it, 55 km: a map-like look straight down, the red route drawing itself round the east end
  sh(T.road - 0.1, T.so - 0.1, [[T.road - 0.1, A(36, 340, 0), A(36, 0, 0)], [T.so - 0.1, A(40, 380, 0), A(40, 0, 0)]], "ridge", undefined, MAPUP),
  // 5 so in 1960 he picked up a hammer: Dashrath at the foot of the rock where the pass will be
  sh(T.so - 0.1, T.people - 0.1, [[T.so - 0.1, A(1.5, 2.0, -48.6), A(0.8, 1.4, -40)], [T.people - 0.1, A(1.0, 2.0, -45.6), A(0.7, 1.5, -38)]], "ridge"),
  // 6 people called him crazy: the villagers laugh in front, he chips away behind them
  sh(T.people - 0.1, T.kept - 0.1, [[T.people - 0.1, G(9.2, 1.7, -57.2), G(1.4, 1.4, -42)], [T.kept - 0.1, G(8.6, 1.7, -56.4), G(1.2, 1.4, -42)]], "ridge"),
  // 7 he kept going: rain, then night, still hammering
  sh(T.kept - 0.1, T.for22 - 0.1, [[T.kept - 0.1, A(1.4, 2.4, -43), A(0.6, 1.8, -35.5)], [T.for22 - 0.1, A(1.2, 2.3, -41.6), A(0.6, 1.8, -35.2)]], "ridge"),
  // 8 for 22 years: the pass opens through the rock, the sun racing round, the years flipping
  sh(T.for22 - 0.1, T.about110 - 0.1, [[T.for22 - 0.1, A(-16, 14, -64), A(0, 6, -20)], [T.about110 - 0.1, A(-30, 46, -84), A(0, 4, 0)]], "ridge"),
  // 9 about 110 metres long and 9 metres wide: above the pass, looking down its length
  sh(T.about110 - 0.1, T.journey - 0.1, [[T.about110 - 0.1, A(-24, 52, -62), A(0, 2, 0)], [T.journey - 0.1, A(-16, 40, -50), A(0, 2, 2)]], "ridge"),
  // 10 the journey: 55 km round, 15 km through (the map look again)
  sh(T.journey - 0.1, T.love - 0.1, [[T.journey - 0.1, A(40, 380, 0), A(40, 0, 0)], [T.love - 0.1, A(36, 350, 0), A(36, 0, 0)]], "ridge", undefined, MAPUP),
  // 11 love moved a mountain: children walk home through the pass; the Dr. winks
  sh(T.love - 0.1, DUR + 0.1, [[T.love - 0.1, A(0.9, 3.0, 31.5), A(0.6, 2.3, -6)], [DUR, A(0.8, 2.9, 29), A(0.6, 2.2, -6)]], "ridge",
    { mode: "world", p: [-0.5, passFloor(17.5) - 0.02, 17.5], h: 2.2, pop: T.love - 0.05, wink: T.literally + 0.05, mound: "rubble" }),
];

export const KICKS: [number, number][] = [[T.broke, 0.25], [T.hammer, 0.45], [T.km15, 0.3]];
export const FLASHES: number[] = [];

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
const HOT = new Set(["mountain", "hammer", "chisel", "dashrath", "manjhi's", "wife", "injured", "doctor", "55", "km", "1960", "crazy", "going", "22", "years",
  "path", "110", "9", "metres", "15", "love", "literally", "follow"]);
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
export const yearAt = (t: number) => (t < T.for22 ? 1960 : Math.min(1982, 1960 + Math.floor(seg(t, T.for22 + 0.1, T.about110 - 0.3) * 22.99)));
export function hudAt(t: number): Hud[] {
  const out: Hud[] = [];
  const pop = (t0: number) => back(seg(t, t0, t0 + 0.3));
  if (inT(t, T.km55 - 0.05, T.so - 0.1)) out.push({ text: "≈ 55 KM", top: 0.08, scale: pop(T.km55 - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.y1960 - 0.05, T.about110 - 0.1)) out.push({ text: `YEAR ${yearAt(t)}`, top: 0.08, scale: pop(T.y1960 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.crazy - 0.1, T.kept - 0.1)) out.push({ text: "\"CRAZY!\"", top: 0.17, scale: pop(T.crazy - 0.1), size: 0.11, style: "title" });
  if (inT(t, T.m110 - 0.05, T.journey - 0.1)) out.push({ text: "110 M LONG", top: 0.075, scale: pop(T.m110 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.wide9 - 0.05, T.journey - 0.1)) out.push({ text: "9 M WIDE", top: 0.16, scale: pop(T.wide9 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.km55b - 0.05, T.love - 0.1)) out.push({ text: t < T.km15 - 0.05 ? "55 KM" : "55 KM → 15 KM", top: 0.08, scale: pop(t < T.km15 - 0.05 ? T.km55b - 0.05 : T.km15 - 0.05), size: 0.11, style: "pill" });
  if (inT(t, T.love - 0.05, 99)) out.push({ text: "LOVE MOVED<br>A MOUNTAIN", top: 0.06, scale: pop(T.love - 0.05), size: 0.11, style: "title" });
  return out;
}
