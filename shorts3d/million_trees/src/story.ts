// Timeline of DR. DID YOU KNOW: THE WOMAN WHO PLANTED 50 MILLION TREES. Every time is a word of the ElevenLabs
// narration (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// Four sets side by side along x: the dry, cracked Kenyan highlands that turn green (LAND), a dry stream bed where
// women walk for water and firewood below a vanishing forest (STREAM), a Green Belt tree nursery where women plant
// (NURSERY), and a map of Kenya where green dots spread (MAP). +y up, metres.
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
  did: P("Did you know"), woman: P("woman"), movement: P("movement"), planted: P("planted"), d50: P("50"), million: P("million"), trees: P("trees?"),
  in70: P("In the 1970s,"), y70: P("1970s,"), kenyan: P("Kenyan"), wangari: P("Wangari"), saw: P("saw"), forests: P("forests"), disappearing: P("disappearing"),
  women: P("women walking"), walking: P("walking"), farther: P("farther"), water: P("water"), firewood: P("firewood."), in77: P("In 1977,"), y77: P("1977,"),
  she: P("she started"), green: P("Green Belt"), paid: P("paid"), plant: P("plant trees"), communities: P("communities."), inown: P("in their own"),
  in04: P("In 2004,"), y04: P("2004,"), became: P("became"), first: P("first"), african: P("African"), nobel: P("Nobel"), prize: P("Prize."),
  her: P("Her advice?"), start: P("Start small."), small: P("small."), plantOne: P("Plant one"), tree: P("tree."), then: P("Then another."), another: P("another."),
  follow: P("Follow for"),
};

// ---------------- the places ----------------
export const LAND = { x: 0, z: 0 }, STREAM = { x: 300, z: 0 }, NURSERY = { x: 600, z: 0 }, MAP = { x: 1200, z: 0 };
export type Set = "land" | "stream" | "nursery" | "map";
const sm = (e0: number, e1: number, v: number) => { const u = clamp((v - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
/** rolling highland hills beyond a flat foreground (LAND), a stream bed along x (STREAM), gentle ground (NURSERY) */
export function groundAt(x: number, z: number) {
  const hills = (ox: number) => sm(-18, -55, z) * (5 + 4 * Math.sin((x - ox) * 0.045) + 3 * Math.sin((x - ox) * 0.11 + 1.3) * Math.cos(z * 0.05));
  if (x > -150 && x < 150) return hills(0) + 0.08 * Math.sin(x * 0.7) * Math.sin(z * 0.6);
  if (x > 150 && x < 450) { const d = Math.abs(z + 1); return -0.45 * (1 - sm(1.1, 2.2, d)) + 0.15 * Math.sin(x * 0.3) * sm(2.2, 4, d) + hills(300) * 0.8; }
  if (x > 450 && x < 750) return hills(600) * 0.7;
  return 0;
}
export const groundY = (x: number, z: number) => groundAt(x, z);
/** how green the highlands have turned (0 dry .. 1 lush), and where the green front has reached */
export const greenAt = (t: number) => ease(seg(t, T.y04, T.nobel - 0.3));
export const LUSH_END = () => 1;
/** where Wangari stands on the greening hill, and the medal beside her */
export const WANG_HILL = { x: 0.5, z: -6 }, MEDAL = { x: 2.0, y: 1.7, z: -6 };
export const SAP1 = { x: -0.8, z: -0.35 }, SAP2 = { x: 0.85, z: -0.3 };
/** nursery: the women plant along a row; each puts a sapling in at plantT(i) */
export const ROW = (i: number) => ({ x: 598.0 + i * 1.1, z: -3.2 });
export const plantT = (i: number) => T.plant + 0.2 + i * 0.22;

// ---------------- moods ----------------
export type Mood = "dry" | "lush" | "stream" | "nursery" | "studio";
export const setMood = (set: string, t = 0): Mood => (set === "land" ? (greenAt(t) > 0.5 ? "lush" : "dry") : set === "stream" ? "stream" : set === "nursery" ? "nursery" : "studio");
export const moodAt = (t: number): Mood => { const s = SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "land"; return setMood(s, t); };

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | "piggy" | "sapling" | null; wink?: number; flip?: boolean; salute?: number; mound?: "clods" | "soil"; taps?: number[]; tears?: number };
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const G = (x: number, y: number, z: number) => [x, y + groundY(x, z), z];
const A = (x: number, y: number, z: number) => [x, y, z];
/** where people stand */
export const WANG_STREAM = { x: 302.0, z: -3.6 }, WANG_NURSERY = { x: 600.6, z: -1.2 };

export const SHOTS: Shot[] = [
  // 1 the hook: the Dr. on dry, cracked land in Kenya; green shoots burst around him on "trees"
  sh(0, T.in70 - 0.1, [[0, G(0.8, 1.5, 7.4), G(0.1, 1.35, -1.5)], [T.in70 - 0.1, G(0.6, 1.45, 6.4), G(0.1, 1.35, -1.5)]], "land",
    { mode: "world", p: [0, -0.2, -1.5], h: 2.4, pop: 0.25, mound: "clods" }),
  // 2 the 1970s: high over a dry stream valley, a thin forest on the far slopes
  sh(T.in70 - 0.1, T.wangari - 0.1, [[T.in70 - 0.1, A(287, 7, 15), A(294, 0.5, -6)], [T.wangari - 0.1, A(289.5, 4.6, 11.5), A(295.5, 0.6, -5)]], "stream"),
  // 3 Wangari Maathai, scientist, on the bank
  sh(T.wangari - 0.1, T.saw - 0.1, [[T.wangari - 0.1, G(302.6, 1.5, 3.2), G(302.0, 1.4, -3.6)], [T.saw - 0.1, G(302.4, 1.5, 2.4), G(302.0, 1.4, -3.6)]], "stream"),
  // 4 she saw forests disappearing: over her shoulder, the trees on the far slopes fall away to stumps
  sh(T.saw - 0.1, T.women - 0.1, [[T.saw - 0.1, G(300.4, 6.5, 7.0), G(304, 1.5, -24)], [T.women - 0.1, G(300.0, 6.0, 5.5), G(304, 1.2, -24)]], "stream"),
  // 5 women walking farther for water and firewood, along the dry bed
  sh(T.women - 0.1, T.in77 - 0.1, [[T.women - 0.1, G(292.5, 1.4, 6.0), G(294.6, 0.6, -1)], [T.in77 - 0.1, G(295.6, 1.3, 5.2), G(297.6, 0.6, -1)]], "stream"),
  // 6 1977, the Green Belt Movement: Wangari in a tree nursery
  sh(T.in77 - 0.1, T.paid - 0.1, [[T.in77 - 0.1, A(595.5, 5, 10), A(600.5, 0.4, -3)], [T.green - 0.2, G(599.6, 1.9, 5.2), G(600.6, 1.2, -1.5)], [T.paid - 0.1, G(599.9, 1.7, 4.4), G(600.6, 1.2, -1.5)]], "nursery"),
  // 7 she paid women to plant trees: a row of women digging, saplings popping up
  sh(T.paid - 0.1, T.inown - 0.1, [[T.paid - 0.1, G(600.2, 3.0, 9.0), G(600.2, 0.6, -3.2)], [T.inown - 0.1, G(600.2, 2.6, 7.6), G(600.2, 0.6, -3.2)]], "nursery"),
  // 8 in their own communities: green dots spread across a map of Kenya
  sh(T.inown - 0.1, T.in04 - 0.1, [[T.inown - 0.1, A(1200, 32, 10), A(1200, 0, -0.3)], [T.in04 - 0.1, A(1200, 29, 8.4), A(1200, 0, -0.3)]], "map"),
  // 9 2004: the hills turn green, Wangari on the hill, the Nobel medal spins in beside her
  sh(T.in04 - 0.1, T.her - 0.1, [[T.in04 - 0.1, A(4, 15, 32), A(0, 3, -30)], [T.first, G(1.4, 3.2, 8.5), G(1.2, 1.6, -6)], [T.her - 0.1, G(1.3, 1.7, 2.8), G(1.3, 1.6, -6)]], "land"),
  // 10 start small: the Dr. plants a seedling, then another; "PLANT YOUR TREE"
  sh(T.her - 0.1, DUR + 0.1, [[T.her - 0.1, G(0.5, 1.6, 6.8), G(0.0, 1.3, -1.5)], [DUR, G(0.4, 1.5, 5.8), G(0.0, 1.3, -1.5)]], "land",
    { mode: "world", p: [0, -0.15, -1.5], h: 2.1, pop: T.her - 0.08, prop: "sapling", wink: T.another + 0.1, mound: "soil" }),
];
export const KICKS: [number, number][] = [[T.trees, 0.25], [T.nobel, 0.35], [T.plantOne, 0.3]];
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
const HOT = new Set(["woman", "movement", "50", "million", "trees", "1970s", "kenyan", "scientist", "wangari", "maathai", "forests", "disappearing",
  "farther", "water", "firewood", "1977", "green", "belt", "paid", "plant", "communities", "2004", "first", "african", "nobel", "peace", "prize",
  "start", "small", "tree", "another", "follow"]);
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
  if (inT(t, T.d50 - 0.05, T.in70 - 0.1)) out.push({ text: "50,000,000 TREES", top: 0.08, scale: pop(T.d50 - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.y70 - 0.05, T.wangari - 0.1)) out.push({ text: "KENYA · 1970s", top: 0.08, scale: pop(T.y70 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.wangari - 0.05, T.women - 0.1)) out.push({ text: "WANGARI MAATHAI", top: 0.08, scale: pop(T.wangari - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.farther - 0.05, T.in77 - 0.1)) out.push({ text: "WATER & FIREWOOD", top: 0.08, scale: pop(T.farther - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.y77 - 0.05, T.green - 0.05)) out.push({ text: "1977", top: 0.08, scale: pop(T.y77 - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.green - 0.05, T.inown - 0.1)) out.push({ text: "GREEN BELT<br>MOVEMENT", top: 0.06, scale: pop(T.green - 0.05), size: 0.11, style: "title" });
  if (inT(t, T.inown - 0.1, T.in04 - 0.1)) out.push({ text: "KENYA", top: 0.08, scale: pop(T.inown - 0.1), size: 0.11, style: "pill" });
  if (inT(t, T.y04 - 0.05, T.first - 0.05)) out.push({ text: "2004", top: 0.08, scale: pop(T.y04 - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.first - 0.05, T.nobel - 0.05)) out.push({ text: "FIRST AFRICAN WOMAN", top: 0.08, scale: pop(T.first - 0.05), size: 0.075, style: "pill" });
  if (inT(t, T.nobel - 0.05, T.her - 0.1)) out.push({ text: "NOBEL PEACE<br>PRIZE", top: 0.06, scale: pop(T.nobel - 0.05), size: 0.11, style: "title" });
  if (inT(t, T.start - 0.05, T.plantOne - 0.05)) out.push({ text: "START SMALL", top: 0.08, scale: pop(T.start - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.plantOne - 0.05, 99)) out.push({ text: "PLANT YOUR<br>TREE", top: 0.06, scale: pop(T.plantOne - 0.05), size: 0.11, style: "title" });
  return out;
}
