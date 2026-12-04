// Timeline of WHY SHE WRAPPED A CHIMNEY IN A CORKSCREW. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs speech-to-text): P("rival builds") = start of that phrase.
import * as THREE from "three";
import WORDS from "../voice/words.json";

export const FPS = 30;
export const VOFF = 0.5;                       // voice starts 0.5 s into the film
const WS = (WORDS as any).words as { w: string; start: number; end: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, "");
/** start time (film time) of the first occurrence of a phrase, optionally the nth (0-based) occurrence */
export function P(phrase: string, nth = 0): number {
  const q = phrase.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i + q.length <= WS.length; i++) {
    if (q.every((x, k) => norm(WS[i + k].w) === x)) { if (seen++ === nth) return WS[i].start + VOFF; }
  }
  throw new Error("phrase not found: " + phrase);
}
/** end time of a phrase */
export function E(phrase: string, nth = 0): number {
  const q = phrase.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i + q.length <= WS.length; i++) {
    if (q.every((x, k) => norm(WS[i + k].w) === x)) { if (seen++ === nth) return WS[i + q.length - 1].end + VOFF; }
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
export const ein = (u: number) => u * u * u;
export const back = (u: number) => { const s = 1.7, v = u - 1; return u <= 0 ? 0 : 1 + v * v * ((s + 1) * v + s); };
export const hrand = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- places ----------------
export const R = new THREE.Vector3(-25, 0, 0);   // the rival's smooth chimney
export const EN = new THREE.Vector3(25, 0, 0);   // the engineer's corkscrew chimney
export const TABLE = new THREE.Vector3(0, 0, 40);
export const PARK = new THREE.Vector3(0, 0, 700);
export const TOWER_H = 150, TOWER_R = 4;

// ---------------- beats ----------------
export const T = {
  builders: P("Two builders"), prize: P("The prize"), test: P("The test"), crack0: P("single crack"),
  rivalBuilds: P("The rival builds"), steel: P("Perfect steel"), grab: P("Nothing for the wind"), less: P("Less surface"),
  says: P("he says"), youngest: P("The youngest"), strange: P("something strange"), wraps: P("She wraps"),
  spiral: P("spiralling"), thread: P("like the thread"), crew: P("Her own crew"), drill: P("drill bit"),
  rivalCalls: P("The rival calls"), waste: P("waste of money"), monsoon: P("Then the monsoon"), notStorm: P("Not a storm"),
  steady: P("just a steady"), trap: P("And here's the trap"), when: P("When wind flows"), peels: P("peels off"),
  left1: P("One on the left"), right1: P("Then one on the right"), left2: P("Left", 1), right2: P("Right", 1),
  each: P("Each swirl"), push: P("tiny push"), tiny: P("Tiny but"), timed: P("perfectly timed"),
  like: P("Like pushing"), timing: P("the timing matters"), starts: P("The smooth chimney starts"), rock: P("to rock"),
  hour: P("A little more"), night: P("By the third"), welds: P("the welds"), split: P("split open"),
  cork: P("The corkscrew tower"), chops: P("The spiral ridge"), messy: P("messy"), noRhythm: P("No rhythm"),
  noSwing: P("No swing"), barely: P("It barely moves"), ugliest: P("The ugliest"), standing: P("still standing"),
  why: P("And that's why"), tallest: P("the tallest chimneys"), wear: P("wear a spiral"),
};
// the alternating swirl beats (left / right) under "One on the left ... Right."
export const SHEDS: [number, number][] = [[T.peels + 0.5, -1], [T.left1 + 0.35, -1], [T.right1 + 0.4, 1], [T.left2, -1], [T.right2, 1], [T.each + 0.6, -1], [T.push + 0.2, 1], [T.tiny, -1], [T.timed, 1]];

/** rival tower: height built (0..1), sway angle (rad, about z at its base), fall angle */
export function rivalTower(t: number) {
  const built = t < T.rivalBuilds ? 0 : ease(seg(t, T.rivalBuilds + 0.1, T.steel - 0.2));
  // tiny nudges with each swirl, then rocking that grows each hour, then the fall
  let sway = 0;
  for (const [ts, s] of SHEDS) { const d = t - ts; if (d > 0 && d < 1.2) sway += s * 0.0025 * Math.sin(d * Math.PI / 1.2) * Math.exp(-d); }
  const A = t < T.starts ? 0 : t < T.night ? lerp(0.004, 0.03, ease(seg(t, T.starts, T.night))) : lerp(0.03, 0.055, seg(t, T.night, T.split));
  const period = 2.6;
  sway += A * Math.sin(((t - T.starts) * 2 * Math.PI) / period);
  const fall = t < T.split + 0.15 ? 0 : (Math.PI / 2) * 0.985 * ein(seg(t, T.split + 0.15, T.split + 1.05));
  return { built, sway, fall };
}
/** corkscrew tower: base built (smooth) and strakes grown (0..1, top to bottom) */
export function corkTower(t: number) {
  const built = t < T.youngest - 0.2 ? (t < T.rivalBuilds ? 0 : ease(seg(t, T.rivalBuilds + 0.4, T.steel))) : 1;
  const strake = ease(seg(t, T.wraps + 0.2, T.thread - 0.1));
  return { built, strake, sway: 0.0012 * Math.sin(t * 3.1) * (t > T.monsoon ? 1 : 0) };
}

// ---------------- light ----------------
export type Mood = "day" | "storm" | "night" | "dawn";
export function moodAt(t: number): { a: Mood; b: Mood; k: number } {
  if (t >= T.like - 0.05 && t < T.starts - 0.05) return { a: "day", b: "day", k: 0 }; // the swing insert is a sunny park
  if (t < T.monsoon) return { a: "day", b: "day", k: 0 };
  if (t < T.monsoon + 3) return { a: "day", b: "storm", k: smoother(seg(t, T.monsoon, T.monsoon + 3)) };
  if (t < T.night - 0.4) return { a: "storm", b: "storm", k: 0 };
  if (t < T.cork - 0.05) return { a: "storm", b: "night", k: smoother(seg(t, T.night - 0.4, T.night + 0.4)) };
  return { a: "dawn", b: "day", k: smoother(seg(t, T.ugliest, T.why + 1.5)) };
}
export const windAt = (t: number) => (t < T.monsoon ? 0.35 : t < T.cork - 0.05 ? 1 : 0.75) * (t >= T.like - 0.05 && t < T.starts - 0.05 ? 0 : 1);

// ---------------- camera ----------------
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number; fov?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; up?: number[]; focus?: number[] };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], extra: Partial<Shot> = {}): Shot =>
  ({ t0, t1, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf: cInf ?? 0 })), ...extra });
const Rx = R.x, Ex = EN.x;
export const SHOTS: Shot[] = [
  // 1 the windswept coast: two empty sites
  sh(0, T.builders - 0.15, [[0, [-150, 115, 270], [0, 8, -60]], [T.builders - 0.15, [-70, 62, 175], [0, 6, -20]]]),
  // 2 two builders face off between the sites
  sh(T.builders - 0.15, T.prize, [[T.builders - 0.15, [0.15, 1.45, 37.6], [0, 1.15, 28.5], 10], [T.prize, [0.1, 1.42, 36.4], [0, 1.15, 28.5], 10]]),
  // 3 the contract on the table
  sh(T.prize, T.test, [[T.prize, [0.55, 2.05, 41.5], [0, 0.95, 40], 13], [T.test, [0.35, 1.8, 41.05], [0, 0.95, 40], 14]]),
  // 4 the monsoon season ahead: dark clouds over the sea
  sh(T.test, T.rivalBuilds - 0.1, [[T.test, [6, 3, 70], [0, 30, -400], 0], [T.rivalBuilds - 0.1, [5, 4, 52], [0, 40, -400], 0]]),
  // 5 the rival's smooth tower rises
  sh(T.rivalBuilds - 0.1, T.steel, [[T.rivalBuilds - 0.1, [-2, 2.2, 44], [Rx, 30, 0], 3], [T.steel, [-3, 2.6, 38], [Rx, 60, 0], 3]]),
  // 6 low angle up the perfect steel
  sh(T.steel, T.less - 0.1, [[T.steel, [Rx + 9, 1.6, 12], [Rx, 55, 0]], [T.less - 0.1, [Rx + 7.5, 1.6, 11], [Rx, 120, 0]]]),
  // 7 the rival: "Less surface, less force"
  sh(T.less - 0.1, T.youngest - 0.1, [[T.less - 0.1, [Rx + 11.2, 1.85, 19.4], [Rx + 11, 1.5, 14], 12], [T.youngest - 0.1, [Rx + 11.1, 1.8, 18.6], [Rx + 11, 1.52, 14], 13]]),
  // 8 the youngest engineer
  sh(T.youngest - 0.1, T.wraps - 0.1, [[T.youngest - 0.1, [Ex - 4.5, 1.7, 21.5], [Ex - 3, 1.4, 14], 11], [T.wraps - 0.1, [Ex - 3.6, 1.7, 19.6], [Ex - 3, 1.45, 14], 12]]),
  // 9 she wraps the ridge round, top to bottom (camera rides the growth front down)
  sh(T.wraps - 0.1, T.thread - 0.05, [[T.wraps - 0.1, [Ex + 30, 165, 55], [Ex, 150, 0]], [T.spiral, [Ex + 34, 110, 58], [Ex, 100, 0]], [T.thread - 0.05, [Ex + 30, 25, 55], [Ex, 18, 0]]]),
  // 10 like the thread of a screw: orbit the finished spiral
  sh(T.thread - 0.05, T.crew - 0.1, [[T.thread - 0.05, [Ex + 26, 70, 18], [Ex, 74, 0]], [T.crew - 0.1, [Ex - 8, 78, 30], [Ex, 74, 0]]]),
  // 11 her crew calls it the drill bit
  sh(T.crew - 0.1, T.rivalCalls - 0.1, [[T.crew - 0.1, [Ex - 2.2, 1.7, 22.5], [Ex - 2.6, 1.45, 14], 11], [T.rivalCalls - 0.1, [Ex - 2.3, 1.7, 21.5], [Ex - 2.6, 1.45, 14], 11]]),
  // 12 the rival laughs: a waste of money (her tower behind him)
  sh(T.rivalCalls - 0.1, T.monsoon - 0.05, [[T.rivalCalls - 0.1, [Rx + 5.3, 1.75, 16.2], [Rx + 11, 1.55, 14], 7], [T.monsoon - 0.05, [Rx + 5.9, 1.72, 16.0], [Rx + 11, 1.55, 14], 7]]),
  // 13 the monsoon arrives: steady endless wind
  sh(T.monsoon - 0.05, T.trap - 0.05, [[T.monsoon - 0.05, [10, 14, 235], [0, 62, 0]], [T.trap - 0.05, [8, 20, 195], [0, 66, 0]]]),
  // 14 here's the trap: push in on the smooth tower
  sh(T.trap - 0.05, T.when - 0.05, [[T.trap - 0.05, [Rx + 18, 58, 95], [Rx, 78, 0]], [T.when - 0.05, [Rx + 9, 70, 55], [Rx, 80, 0]]]),
  // 15 from above: the wind peels off in alternating swirls
  sh(T.when - 0.05, T.like - 0.05, [[T.when - 0.05, [Rx, 240, 30], [Rx, 140, 28]], [T.left1, [Rx, 215, 27], [Rx, 140, 25]], [T.like - 0.05, [Rx, 206, 25], [Rx, 140, 23]]], { up: [0, 0, -1] }),
  // 16 like pushing a child on a swing
  sh(T.like - 0.05, T.starts - 0.05, [[T.like - 0.05, [6.3, 1.8, PARK.z + 7.4], [-0.45, 1.25, PARK.z + 0.45], 10], [T.starts - 0.05, [5.6, 1.75, PARK.z + 6.6], [-0.45, 1.25, PARK.z + 0.45], 10]]),
  // 17 the smooth chimney starts to rock; workers back away
  sh(T.starts - 0.05, T.hour, [[T.starts - 0.05, [Rx + 12, 1.5, 53], [Rx, 13, 0], 2], [T.hour, [Rx + 11.5, 1.5, 51], [Rx, 15, 0], 2]]),
  sh(T.hour, T.night, [[T.hour, [Rx + 20, 30, 230], [Rx, 70, 0]], [T.night, [Rx + 16, 32, 205], [Rx, 72, 0]]]),
  // 18 the third night: wide, then the welds at the base split
  sh(T.night, T.welds - 0.05, [[T.night, [Rx + 30, 12, 140], [Rx, 75, 0]], [T.welds - 0.05, [Rx + 26, 10, 120], [Rx, 75, 0]]]),
  sh(T.welds - 0.05, T.split + 0.45, [[T.welds - 0.05, [Rx + 8, 2.6, 15], [Rx, 2.4, 3], 6], [T.split + 0.45, [Rx + 6, 2.4, 12.5], [Rx, 2.6, 3], 7]]),
  sh(T.split + 0.45, T.cork - 0.05, [[T.split + 0.45, [Rx + 40, 22, 260], [Rx - 25, 55, 0]], [T.cork - 0.05, [Rx + 38, 21, 250], [Rx - 35, 40, 0]]]),
  // 19 dawn: the corkscrew tower in the same wind
  sh(T.cork - 0.05, T.chops - 0.05, [[T.cork - 0.05, [Ex + 14, 2, 30], [Ex, 70, 0]], [T.chops - 0.05, [Ex + 12, 2.2, 26], [Ex, 90, 0]]]),
  // 20 from above: messy random swirls
  sh(T.chops - 0.05, T.barely - 0.05, [[T.chops - 0.05, [Ex, 236, 30], [Ex, 140, 28]], [T.barely - 0.05, [Ex, 206, 25], [Ex, 140, 23]]], { up: [0, 0, -1] }),
  // 21 it barely moves: the engineer at its foot
  sh(T.barely - 0.05, T.ugliest - 0.05, [[T.barely - 0.05, [Ex - 5, 1.2, 23.5], [Ex - 3, 2.3, 15.5], 9], [T.ugliest - 0.05, [Ex - 4.6, 1.2, 22.3], [Ex - 3, 2.6, 15.5], 9]]),
  // 22 the only one still standing
  sh(T.ugliest - 0.05, T.why - 0.05, [[T.ugliest - 0.05, [-170, 34, 80], [5, 42, 0]], [T.why - 0.05, [-160, 30, 72], [5, 46, 0]]]),
  // 23 the tallest chimneys wear a spiral: rise up the spiral
  sh(T.why - 0.05, DUR + 0.1, [[T.why - 0.05, [Ex + 24, 12, 26], [Ex, 30, 0]], [VEND, [Ex + 30, 150, 40], [Ex, 150, 0]], [DUR, [Ex + 40, 175, 70], [Ex, 158, 0]]]),
];

export const KICKS: [number, number][] = [[T.left1 + 0.35, 0.35], [T.right1 + 0.4, 0.35], [T.left2, 0.45], [T.right2, 0.45], [T.split, 1.2], [T.crack0, 0.25]];
export const FLASHES = [T.monsoon - 0.05, T.like - 0.05, T.starts - 0.05, T.cork - 0.05];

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
  const fwd = look.clone().sub(pos).normalize();
  let roll = 0;
  for (const [tk, s] of KICKS) {
    const d = t - tk;
    if (d >= 0 && d < 0.3) {
      const e = Math.exp(-d * 14) * Math.cos(d * 38);
      pos.addScaledVector(fwd, -0.06 * s * e * pos.distanceTo(look) * 0.08);
      roll += 0.03 * s * e;
    }
  }
  let flash = 0;
  for (const tf of FLASHES) if (t >= tf - 1 / 30 && t < tf + 3 / 30) flash = Math.max(flash, 1 - ((t - tf + 1 / 30) / (4 / 30)) * 0.6);
  const fade = (1 - seg(t, DUR - 0.6, DUR - 0.05)) * seg(t, 0, 0.35);
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot) };
}

// ---------------- captions ----------------
// One word at a time; the story's key words in yellow.
const HOT = new Set(["150-meter", "windiest", "ten-year", "monsoon", "crack", "smooth", "steel", "grab", "strange", "ridge", "spiralling",
  "screw", "drill", "money", "steady", "endless", "trap", "swirls", "left", "right", "tiny", "timed", "swing", "timing", "rock",
  "third", "split", "open", "corkscrew", "messy", "random", "rhythm", "barely", "ugliest", "standing", "spiral"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!]+$/g, "").replace(/["”]$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase()) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}
