// Timeline of DR. DID YOU KNOW: THE RIVER BOY. Every time is a word of the ElevenLabs narration (voice/words.json,
// exact word times from ElevenLabs): P("phrase") = film time that phrase starts. Sets: the Ajnar river at Biaora,
// the Dr.'s blue studio, Red Square in snow, the forum hall. +y up, metres.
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

// ---------------- places (each story set sits in its own corner of the world) ----------------
/** the Ajnar at Biaora: the river runs along x, water at y = WATER_Y; the near bank is z < 0, the town on the far bank z > 0 */
export const RIVER = new THREE.Vector3(0, 0, 0), WATER_Y = -0.45, HALF_W = 12;
/** Dr. Did You Know's studio: blue cyclorama, the map board, the giant phone, the envelope, the split screens */
export const STUDIO = new THREE.Vector3(4000, 0, 0);
export const MAPB = new THREE.Vector3(STUDIO.x - 1.5, 0, STUDIO.z - 6);   // map board (centre at y 5.2)
export const PHONE = new THREE.Vector3(STUDIO.x + 9, 0, STUDIO.z - 4);    // giant phone standing on the floor
export const ENV = new THREE.Vector3(STUDIO.x - 10, 0, STUDIO.z - 3);     // the invitation envelope
export const SCREENS = new THREE.Vector3(STUDIO.x, 0, STUDIO.z - 9);      // the two split screens (finale)
export const MOSCOW = new THREE.Vector3(-4000, 0, 0);
export const FORUM = new THREE.Vector3(8000, 0, 0);
export const CAL = new THREE.Vector3(RIVER.x - 10.8, 0, RIVER.z - 18.6);  // the calendar on a post at the top of the ghat
/** the top of the ghat steps (the stone platform behind the last step) */
export const GHAT_TOP = 1.39;
/** river bank height (y) at (x, z): a channel down to the bed, banks to +0.6, gentle land beyond */
export function groundY(x: number, z: number) {
  if (Math.abs(x - MOSCOW.x) < 1500 || Math.abs(x - STUDIO.x) < 1500 || Math.abs(x - FORUM.x) < 1500) return 0;
  const dz = Math.abs(z - RIVER.z) + 1.5 * Math.sin(x * 0.03) + 0.8 * Math.sin(x * 0.11 + 1);
  if (dz < HALF_W) return -2.2 + 1.2 * (dz / HALF_W) ** 2;
  if (dz < HALF_W + 4) return lerp(-1.0, 0.6, ease((dz - HALF_W) / 4));
  return 0.6 + 0.4 * Math.sin(x * 0.05) * Math.sin(z * 0.07);
}

// ---------------- beats (film times of words) ----------------
export const T = {
  did: P("Did you know"), river: P("river…"), hands: P("bare hands"), meet: P("Meet"), surendra: P("Surendra"), better: P("better known"),
  bittu: P("Bittu"), he21: P("He's 21"), biaora: P("Biaora"), madhya: P("Madhya"), his: P("His river"), ajnar: P("Ajnar"), buried: P("buried"),
  trash: P("trash."), so: P("So in January"), january: P("January"), tools: P("basic tools"), money: P("own money"), started: P("he started"),
  himself: P("himself."), day: P("Day after day"), filmed: P("He filmed"), millions: P("Millions"), including: P("including"), anand: P("Anand"),
  andThen: P("And then?"), invitation: P("invitation"), russian: P("Russian"), destination: P("Destination"), moscow: P("Moscow!"),
  now: P("Now he's"), international: P("international"), forum: P("forum"), n48: P("48"), countries: P("countries…"), all: P("all because"),
  picked: P("picked up"), bottle: P("bottle."), would: P("Would YOU"), done: P("done it?"), comment: P("Comment below"), follow: P("follow for"),
};

// ---------------- light ----------------
export type Mood = "india" | "studio" | "moscow" | "forum";
export const setMood = (set: string): Mood => (set === "river" ? "india" : set === "moscow" ? "moscow" : set === "forum" ? "forum" : "studio");
export function moodAt(t: number) {
  const s = SHOTS.find((x) => t >= x.t0 && t < x.t1) ?? SHOTS[SHOTS.length - 1];
  const m = setMood(s.set);
  return { a: m, b: m, k: 0 };
}
export const snowAt = (t: number) => (moodAt(t).a === "moscow" ? 1 : 0);

// ---------------- the river: how much trash is left ----------------
/** fraction of the trash still in the river: all of it until he starts, thinning day after day; the flashback and the
 * finale's split screen show the river as it was */
export function trashAt(t: number) {
  if (t < T.january) return 1;
  if (t >= T.all - 0.1) return 1;
  return lerp(1, 0.12, ease(seg(t, T.started - 0.4, T.filmed + 0.6)));
}
/** the calendar: January 2026, continuous day (floor = the page on top, the fraction lifts it) */
export function calDayF(t: number) {
  if (t < T.day - 0.1) return 1 + seg(t, T.january + 0.4, T.day - 0.1) * 2;
  return Math.min(31, 3 + seg(t, T.day - 0.1, T.filmed - 0.15) * 28);
}

// ---------------- camera ----------------
/** where Dr. Did You Know stands in a shot. host: camera-relative (x, y in half-frame units, d metres ahead, h card
 * height); world: a fixed spot (x, y, z) facing the camera; pop = scale-in start time */
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | "umbrella" | null; shiver?: boolean; wink?: number; flip?: boolean };
export type Set = "river" | "studio" | "moscow" | "forum";
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose): Shot =>
  ({ t0, t1, set, dr, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const R = (x: number, y: number, z: number) => [RIVER.x + x, RIVER.y + y, RIVER.z + z];
const S = (x: number, y: number, z: number) => [STUDIO.x + x, STUDIO.y + y, STUDIO.z + z];
const M = (x: number, y: number, z: number) => [MOSCOW.x + x, MOSCOW.y + y, MOSCOW.z + z];
const F = (x: number, y: number, z: number) => [FORUM.x + x, FORUM.y + y, FORUM.z + z];

export const SHOTS: Shot[] = [
  // 1 the hook: a river choked with plastic; the Dr. pops up with his magnifying glass
  sh(0, T.meet - 0.1, [[0, R(-6, 8.5, -24), R(0, -0.4, 4)], [T.hands, R(-4.6, 6.4, -20.5), R(0.4, -0.4, 3)], [T.meet - 0.1, R(-4.3, 6.2, -20), R(0.5, -0.4, 3)]], "river",
    { mode: "host", p: [0.38, -0.3, 6], h: 0.4, pop: 0.3, prop: "glass" }),
  // 2 the map of India: a pin drops on Biaora; Bittu appears beside the board
  sh(T.meet - 0.1, T.biaora - 0.1, [[T.meet - 0.1, S(-1.5, 5.4, 11), S(-1.5, 5.0, -6)], [T.bittu, S(-0.9, 4.4, 9.5), S(-1.1, 4.2, -6)], [T.biaora - 0.1, S(-0.6, 4.1, 8.4), S(-0.9, 3.9, -6)]], "studio"),
  // 3 21, from Biaora, Madhya Pradesh: push into the map, Bittu with his badge
  sh(T.biaora - 0.1, T.his - 0.1, [[T.biaora - 0.1, S(-2.1, 4.7, 5.2), S(-2.3, 4.9, -6)], [T.his - 0.1, S(-2.3, 4.9, 2.6), S(-2.3, 4.9, -6)]], "studio"),
  // 4 the Ajnar buried in trash: a slow drone glide down the river
  sh(T.his - 0.1, T.so - 0.1, [[T.his - 0.1, R(-40, 16, -10), R(-4, -0.5, 0)], [T.so - 0.1, R(-26, 9, -9), R(6, -0.5, 1)]], "river"),
  // 5 January 2026: Bittu wades in with a sack, the calendar on the bank
  sh(T.so - 0.1, T.tools - 0.1, [[T.so - 0.1, R(-8.6, 2.1, -5.0), R(-9.8, 1.2, -17)], [T.tools - 0.1, R(-8.5, 2.0, -5.6), R(-9.6, 1.1, -17)]], "river"),
  // 6 basic tools, his own money, cleaning it himself: close on Bittu in the water
  sh(T.tools - 0.1, T.day - 0.1, [[T.tools - 0.1, R(-1.2, 1.5, -12.8), R(-3.6, 0.3, -4.8)], [T.day - 0.1, R(-0.6, 1.4, -12.0), R(-3.6, 0.3, -4.8)]], "river"),
  // 7 day after day: the calendar flips, the river clears behind it
  sh(T.day - 0.1, T.filmed - 0.1, [[T.day - 0.1, R(-9.7, 2.3, -11.2), R(-10.7, 3.0, -18.6)], [T.filmed - 0.1, R(-9.9, 2.4, -12.0), R(-10.8, 3.1, -18.6)]], "river"),
  // 8 he filmed everything: Bittu on the bank, phone up, the cleaner river behind
  sh(T.filmed - 0.1, T.millions - 0.1, [[T.filmed - 0.1, R(4.5, 1.7, -24.5), R(1.2, 1.4, -15)], [T.millions - 0.1, R(4.0, 1.7, -23.5), R(1.2, 1.4, -15)]], "river"),
  // 9 millions noticed: the giant phone, hearts and comments; the Dr. peeks from behind it
  sh(T.millions - 0.1, T.andThen - 0.1, [[T.millions - 0.1, S(8.2, 4.0, 13.5), S(9, 3.6, -4)], [T.anand, S(8.6, 4.2, 11.0), S(9, 3.9, -4)], [T.andThen - 0.1, S(8.7, 4.3, 10.4), S(9, 4.0, -4)]], "studio",
    { mode: "world", p: [PHONE.x + 2.7, 2.4, PHONE.z - 0.9], h: 3.2, pop: T.millions + 0.4 }),
  // 10 and then? the invitation from the Russian government
  sh(T.andThen - 0.1, T.destination - 0.25, [[T.andThen - 0.1, S(-10, 3.0, 8.5), S(-10, 2.8, -3)], [T.destination - 0.25, S(-10, 3.1, 6.4), S(-10, 3.2, -3)]], "studio"),
  // 11 destination: the flight from India to Moscow on the world map
  sh(T.destination - 0.25, T.moscow - 0.15, [[T.destination - 0.25, S(-1.5, 5.2, 9.5), S(-1.5, 5.2, -6)], [T.moscow - 0.15, S(-1.4, 5.6, 7.6), S(-1.3, 6.0, -6)]], "studio"),
  // 12 Moscow: snow on Red Square, Bittu in a puffer jacket, the Dr. shivering under an umbrella
  sh(T.moscow - 0.15, T.now - 0.1, [[T.moscow - 0.15, M(-1, 3.6, 31), M(1, 8.5, -20)], [T.now - 0.1, M(0.2, 2.0, 21), M(0.4, 2.3, 6)]], "moscow",
    { mode: "world", p: [MOSCOW.x + 0.95, -0.1, MOSCOW.z + 12.5], h: 2.5, pop: T.moscow + 0.3, prop: "umbrella", shiver: true }),
  // 13 the international forum: flags of many countries, Bittu among the delegates
  sh(T.now - 0.1, T.n48 - 0.1, [[T.now - 0.1, F(0, 7.0, 16.5), F(0, 4.0, -12)], [T.n48 - 0.1, F(-2.9, 2.5, 5.6), F(-3.6, 1.5, -3)]], "forum"),
  sh(T.n48 - 0.1, T.all - 0.1, [[T.n48 - 0.1, F(-3.4, 2.5, 5.0), F(-3.6, 1.5, -9)], [T.all - 0.1, F(-3.5, 2.4, 3.8), F(-3.6, 1.4, -9)]], "forum"),
  // 14 all because he picked up the first bottle: back on the bank, the river as it was
  sh(T.all - 0.1, T.would - 0.1, [[T.all - 0.1, R(9.6, 1.3, -21.5), R(7.6, 1.5, -15.5)], [T.would - 0.1, R(9.1, 1.4, -19.6), R(7.6, 1.7, -15.5)]], "river"),
  // 15 the split screen: the dirty river and Moscow; the Dr. turns to camera and winks
  sh(T.would - 0.1, DUR + 0.1, [[T.would - 0.1, S(0, 4.6, 14.5), S(0, 4.6, -9)], [T.comment, S(0, 4.5, 13.4), S(0, 4.5, -9)], [DUR, S(0, 4.4, 13.0), S(0, 4.4, -9)]], "studio",
    { mode: "world", p: [STUDIO.x, -0.9, STUDIO.z + 1.2], h: 5.0, pop: T.would - 0.05, wink: T.done }),
];

export const KICKS: [number, number][] = [[T.meet + 0.55, 0.5], [T.moscow, 0.4], [T.n48, 0.35]];
export const FLASHES: number[] = [T.all - 0.1];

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
const HOT = new Set(["river", "bare", "hands", "bittu", "tabahi", "21", "biaora", "ajnar", "trash", "2026", "own", "money", "himself",
  "day", "everything", "millions", "anand", "mahindra", "russian", "moscow", "international", "48", "first", "bottle", "you", "comment", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!…]+$/g, "").replace(/["”!.,:…]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase()) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}
