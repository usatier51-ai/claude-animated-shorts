// Timeline of DR. DID YOU KNOW: THE BEACH THAT CAME BACK TO LIFE. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// One set: Versova Beach in Mumbai running along x, the sea at z > 0, the sand rising to the palms and the city's
// towers at z < 0. Plastic covers it; it is cleared over the story; turtles hatch on it at the end. +y up, metres.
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
  did: P("Did you know"), beach: P("beach"), dirty: P("dirty"), sand: P("sand?"), in15: P("In 2015,"), y2015: P("2015,"),
  mumbai: P("Mumbai"), lawyer: P("lawyer"), afroz: P("Afroz"), looked: P("looked"), versova: P("Versova"), decided: P("decided"),
  something: P("something."), started: P("He started"), elderly: P("elderly"), neighbour: P("neighbour."), every: P("Every weekend,"),
  more: P("more people"), joined: P("joined."), then: P("Then thousands."), thousands: P("thousands."), they: P("They removed"),
  millions: P("millions"), kilos: P("kilos"), garbage: P("garbage."), un: P("The UN"), champion: P("Champion"), earth: P("Earth."),
  andThen: P("And then,"), olive: P("olive"), turtles: P("turtles"), hatched: P("hatched"), versova2: P("Versova", 1), first: P("first"),
  decades: P("decades."), nature: P("Nature"), home: P("home."), follow: P("Follow for"),
};

// ---------------- the place ----------------
/** the shoreline sits at z = 0; the sand rises gently inland to the promenade at z = -70 */
export const SHORE = 0, BACK = -70;
export function groundAt(x: number, z: number) {
  if (z > SHORE) return -Math.min(6, (z - SHORE) * 0.06);
  return Math.min(-z, -BACK) * 0.045 + 0.12 * Math.sin(x * 0.11) * Math.sin(z * 0.17) + (z < BACK ? 0.8 : 0);
}
export const groundY = (x: number, z: number) => groundAt(x, z);
/** how much of the plastic is gone (0..1): a handful by two people, then the weekends, then the whole beach */
export function cleanAt(t: number) {
  if (t < T.started + 0.3) return 0;
  if (t < T.every) return 0.04 * seg(t, T.started + 0.3, T.every);
  if (t < T.they) return 0.04 + 0.26 * ease(seg(t, T.every, T.they));
  return 0.3 + 0.7 * ease(seg(t, T.they, T.garbage + 0.6));
}
/** the plastic in the sea and on the waves fades with it; the water turns clean blue */
export const seaClean = (t: number) => ease(seg(t, T.they, T.un));
/** where Afroz and his neighbour start: the cleared ground spreads out from here */
export const START = { x: 4, z: -14 };

// ---------------- light ----------------
export type Mood = "haze" | "day" | "gold" | "dusk";
export function moodAt(t: number): Mood {
  if (t < T.started - 0.1) return "haze";
  if (t < T.un - 0.1) return "day";
  if (t < T.andThen - 0.1) return "gold";
  return "dusk";
}
export const setMood = (_set: string, t = 0): Mood => moodAt(t);

// ---------------- camera ----------------
/** where Dr. Did You Know stands in a shot. world: a fixed spot (x, y, z) facing the camera; pop = scale-in start time;
 * mound = what hides his card's cut-off bottom (a heap of plastic, or clean sand); tears = his eyes well up */
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; mound?: "trash" | "sand"; taps?: number[]; tears?: number };
export type Set = "beach";
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
/** a point y metres above the sand */
const G = (x: number, y: number, z: number) => [x, y + groundY(x, z), z];
const A = (x: number, y: number, z: number) => [x, y, z];
/** where people stand */
export const AFROZ = { x: 3, z: -12 }, ELDER = { x: 5.6, z: -13.2 };
export const TROPHY = { x: 1.6, z: -12.5 };

export const SHOTS: Shot[] = [
  // 1 the hook: the Dr. knee-deep in plastic, the sea grey behind him (camera looks out to sea, +z)
  sh(0, T.in15 - 0.1, [[0, G(-2.4, 1.6, -26), G(-0.6, 1.8, -16)], [T.in15 - 0.1, G(-1.9, 1.7, -23.4), G(-0.6, 1.9, -16)]], "beach",
    { mode: "world", p: [-0.6, groundY(-0.6, -16) - 0.25, -16], h: 2.4, pop: 0.25, prop: "glass", mound: "trash" }),
  // 2 Versova Beach, Mumbai, 2015: high over the sea looking back at the plastic-covered beach and the towers
  sh(T.in15 - 0.1, T.lawyer - 0.1, [[T.in15 - 0.1, A(-40, 46, 70), A(0, 0, -30)], [T.lawyer - 0.1, A(-20, 34, 52), A(4, 0, -26)]], "beach"),
  // 3 Mumbai lawyer Afroz Shah, looking at the beach (camera on the sea side, the mess behind him)
  sh(T.lawyer - 0.1, T.decided - 0.1, [[T.lawyer - 0.1, G(4.2, 1.7, -3.6), G(3.0, 1.5, -12)], [T.decided - 0.1, G(3.8, 1.6, -5.4), G(3.0, 1.4, -12)]], "beach"),
  // 4 he decides to do something: the long look along the ruined beach, him small in front of it
  sh(T.decided - 0.1, T.started - 0.1, [[T.decided - 0.1, G(9.5, 2.4, -1.5), G(-6, 1.0, -22)], [T.started - 0.1, G(8.6, 2.2, -3.0), G(-6, 1.0, -22)]], "beach"),
  // 5 with his elderly neighbour, picking it up by hand
  sh(T.started - 0.1, T.every - 0.1, [[T.started - 0.1, G(4.3, 1.6, -2.0), G(4.3, 1.2, -12.6)], [T.every - 0.1, G(4.3, 1.6, -3.2), G(4.3, 1.2, -12.6)]], "beach"),
  // 6 every weekend more people joined, then thousands: pulling back and up as the beach fills with volunteers
  sh(T.every - 0.1, T.they - 0.1, [[T.every - 0.1, G(5, 2.2, -2), G(4, 1.0, -14)], [T.thousands, G(10, 9, 10), G(2, 0, -18)], [T.they - 0.1, G(14, 16, 18), G(0, 0, -20)]], "beach"),
  // 7 millions of kilos removed: the whole beach clears, the mountain of sacks rises at the promenade
  sh(T.they - 0.1, T.un - 0.1, [[T.they - 0.1, A(-4, 16, 22), A(24, 3, -54)], [T.un - 0.1, A(4, 12, 8), A(28, 5, -58)]], "beach"),
  // 8 the UN: Champion of the Earth, the award spinning in beside him on the clean beach
  sh(T.un - 0.1, T.andThen - 0.1, [[T.un - 0.1, G(2.3, 1.7, -2.4), G(2.3, 1.4, -12.4)], [T.andThen - 0.1, G(2.3, 1.6, -3.6), G(2.3, 1.4, -12.4)]], "beach"),
  // 9 and then, at dusk: olive ridley hatchlings dig out and run for the clean sea (low, looking out to sea)
  sh(T.andThen - 0.1, T.first - 0.1, [[T.andThen - 0.1, G(-0.3, 1.0, -15.4), G(-0.2, 0.2, -2)], [T.first - 0.1, G(-0.2, 0.8, -14.6), G(-0.2, 0.3, 0)]], "beach"),
  // 10 the first time in decades: from the sea, the little turtles coming down the beach toward the waves
  sh(T.first - 0.1, T.nature - 0.1, [[T.first - 0.1, G(0.4, 0.55, -4.4), G(0, 0.1, -10)], [T.nature - 0.1, G(0.3, 0.45, -5.4), G(0, 0.1, -10)]], "beach"),
  // 11 nature came home: the Dr. on the clean beach, the turtles passing him, tears in his eyes
  sh(T.nature - 0.1, DUR + 0.1, [[T.nature - 0.1, G(-1.2, 1.5, 1.8), G(-0.5, 1.6, -8)], [DUR, G(-1.0, 1.5, 0.6), G(-0.5, 1.6, -8)]], "beach",
    { mode: "world", p: [-0.5, groundY(-0.5, -8) - 0.25, -8], h: 2.0, pop: T.nature - 0.08, mound: "sand", tears: T.nature + 0.2 }),
];

export const KICKS: [number, number][] = [[T.dirty, 0.25], [T.thousands, 0.3], [T.champion, 0.35]];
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
const HOT = new Set(["beach", "dirty", "sand", "2015", "mumbai", "afroz", "shah", "versova", "something", "elderly", "neighbour", "thousands",
  "millions", "kilos", "garbage", "un", "champion", "earth", "turtles", "hatched", "decades", "nature", "home", "follow"]);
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
  if (inT(t, T.y2015 - 0.05, T.lawyer - 0.1)) out.push({ text: "MUMBAI · 2015", top: 0.08, scale: pop(T.y2015 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.afroz - 0.05, T.decided - 0.1)) out.push({ text: "AFROZ SHAH", top: 0.08, scale: pop(T.afroz - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.versova - 0.05, T.started - 0.1)) out.push({ text: "VERSOVA BEACH", top: 0.08, scale: pop(T.versova - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.every - 0.05, T.they - 0.1)) out.push({ text: "EVERY WEEKEND", top: 0.08, scale: pop(T.every - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.millions - 0.05, T.un - 0.1)) out.push({ text: "MILLIONS OF KG", top: 0.08, scale: pop(T.millions - 0.05), size: 0.11, style: "pill" });
  if (inT(t, T.champion - 0.05, T.andThen - 0.1)) out.push({ text: "CHAMPION<br>OF THE EARTH", top: 0.06, scale: pop(T.champion - 0.05), size: 0.11, style: "title" });
  if (inT(t, T.first - 0.05, T.nature - 0.1)) out.push({ text: "FIRST TIME IN DECADES", top: 0.08, scale: pop(T.first - 0.05), size: 0.068, style: "pill" });
  if (inT(t, T.nature - 0.05, 99)) out.push({ text: "NATURE<br>CAME HOME", top: 0.06, scale: pop(T.nature - 0.05), size: 0.12, style: "title" });
  return out;
}
