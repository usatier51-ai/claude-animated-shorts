// Timeline of DR. DID YOU KNOW: THE DAY BOSTON DROWNED IN SYRUP. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// Three sets side by side along x: the North End waterfront in January 1919 (STREET: brick blocks along a cobbled
// street under the elevated railway, ending at the huge molasses tank by the harbour; the wave runs down it), a
// candle-lit memorial at night (MEMO), and the same neighbourhood today in summer (PARK). +y up, metres.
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
  y1919: P("1919,"), deadly: P("deadly"), wave: P("wave tore"), streets: P("streets."), wasnt: P("wasn't"), water: P("water…"), molasses: P("molasses.", 0),
  january: P("January"), y1919b: P("1919,", 1), boston: P("Boston."), huge: P("huge"), tank: P("tank holds"), holds: P("holds"), two: P("2 million"),
  gallons: P("gallons"), sticky: P("sticky"), molasses2: P("molasses.", 1), theTank: P("The tank had"), leaked: P("leaked"), years: P("years."),
  company: P("company's"), fix: P("fix"), paint: P("paint"), brown: P("brown"), leaks: P("leaks"), show: P("show."),
  around: P("Around lunchtime,"), lunchtime: P("lunchtime,"), explodes: P("explodes."), aWave: P("A wave of"), twentyfive: P("25"), high: P("high"),
  races: P("races"), thirtyfive: P("35"), hour: P("hour,"), faster: P("faster"), run: P("run."), knocks: P("knocks"), buildings: P("buildings"),
  foundations: P("foundations"), drags: P("drags"), wagons: P("wagons,"), horses: P("horses,"), people2: P("people along"),
  inThe: P("In the cold"), cold: P("cold"), thicker: P("thicker,"), trapped: P("trapped"), escape: P("escape."),
  died: P("21 people"), one50: P("150"), injured: P("injured."), locals: P("Locals"), decades: P("decades"), hot: P("hot summer"), smelled: P("smelled"), sweet: P("sweet."),
  sweetest: P("The sweetest"), disaster: P("disaster"), deadliest: P("deadliest."), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const STREET = { x: 0, z: 0 }, MEMO = { x: 400, z: 0 }, PARK = { x: 800, z: 0 };
export type Set = "street" | "memo" | "park";
export const groundAt = (_x: number, _z: number) => 0;
export const groundY = groundAt;
/** the tank: 27 m across, 15 m tall, at the end of the street by the harbour */
export const TANK = { x: 0, z: -46, r: 13.5, h: 15 };
export const RAIL = { x: 5.4, y: 6.2, bend0: -28, bend1: -14 };

// ---------------- the molasses wave ----------------
/** seconds since the tank burst; in the hook a flash-forward of the same wave */
export const tauAt = (t: number) => (t < T.january - 0.1 ? t + 3.2 : t - T.explodes);
/** how far the front has run from the tank wall, metres: 35 mph (15.6 m/s) at first, slowing as it spreads */
export const frontAt = (tau: number) => { const s = Math.min(tau, 11.1); return tau <= 0 ? 0 : 15.6 * s - 0.7 * s * s; };
/** distance a point is from the tank wall along the flow: down the street, or straight out in the tank yard */
export function flowD(x: number, z: number) {
  const radial = Math.hypot(x - TANK.x, z - TANK.z) - TANK.r;
  if (Math.abs(x) < 8.2 && z > TANK.z) return Math.min(radial, z - (TANK.z + TANK.r));
  return z < -26 ? radial : 999; // off the street the blocks hold it back, except in the open tank yard
}
/** the front is not a straight line: it bulges and lags across the street */
export const frontX = (x: number, tau: number) => (1.1 * Math.sin(x * 0.42 + tau * 1.3) + 0.6 * Math.sin(x * 1.27 - tau * 2.4 + 1.3)) * Math.min(1, tau);
/** depth of molasses at a point (0 = dry): a crest up to 25 ft (7.6 m) at the front, rolling swells and a deep flood
 *  behind it; it climbs the walls at the sides of the street */
export function floodH(x: number, z: number, t: number) {
  const tau = tauAt(t);
  if (tau <= 0) return 0;
  const d = flowD(x, z);
  if (d < 0) return Math.max(1.6, TANK.h * (1 - tau / 1.1)); // inside the burst tank: the column collapses
  const F = frontAt(tau) + (Math.abs(x) < 8.4 && z > TANK.z ? frontX(x, tau) : 0), s = F - d;
  if (s < 0) return 0;
  const crest = 6.6 * Math.exp(-tau / 8) + 1.0, floor = 0.55 + 1.2 * Math.exp(-tau / 7);
  const front = Math.min(1, Math.pow(s / 4, 0.6));
  const swell = 1 + 0.22 * Math.exp(-s / 14) * Math.sin(s * 0.75 - tau * 5.5) * Math.min(1, tau) * (1 - thickAt(t) * 0.8);
  const lump = 1 + 0.1 * Math.sin(x * 1.1 + tau * 3) * Math.cos(z * 0.45 - tau * 2) + 0.05 * Math.sin(x * 3.1 - z * 1.7 + tau * 6);
  const wall = 1 + 0.45 * clamp((Math.abs(x) - 6.2) / 2) * Math.exp(-s / 10);
  return front * swell * lump * wall * (floor + (crest - floor) * Math.exp(-s / (5 + 2.5 * tau)));
}
/** how stiff the molasses has gone in the cold (0 runny .. 1 thick) */
export const thickAt = (t: number) => clamp((t - T.inThe) / 3);

// ---------------- moods ----------------
export type Mood = "winter" | "flood" | "memo" | "summer";
export const setMood = (set: string, t = 0): Mood => (set === "street" ? (t > T.explodes && t > T.january ? "flood" : "winter") : set === "memo" ? "memo" : "summer");
export const moodAt = (t: number): Mood => { const s = SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "street"; return setMood(s, t); };

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; taps?: number[]; tears?: number };
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const W = (z: number) => z + (TANK.z + TANK.r); // street z of a front distance

export const SHOTS: Shot[] = [
  // 1 the hook: the Dr., shocked, in the street; behind him a brown wave comes roaring down from the burst tank
  sh(0, T.january - 0.1, [[0, A(-1.6, 7.5, 74), A(-0.4, 1.5, 0)], [T.january - 0.1, A(-1.4, 6.5, 68), A(-0.3, 1.8, 0)]], "street"),
  // 2 Boston, January 1919: high over the North End, the tank towering over the houses at the end of the street
  sh(T.january - 0.1, T.huge - 0.1, [[T.january - 0.1, A(7, 26, 62), A(0, 6, -40)], [T.huge - 0.1, A(4, 7, 26), A(0, 9, -40)]], "street"),
  // 3 a huge tank: a low hero angle up its riveted side; an x-ray shows 2 million gallons inside
  sh(T.huge - 0.1, T.theTank - 0.1, [[T.huge - 0.1, A(-3.5, 1.6, 6), A(0, 9.5, -46)], [T.gallons, A(-2.8, 1.9, 1), A(0, 9, -46)], [T.theTank - 0.1, A(-2.2, 2.2, -3), A(0, 8.5, -46)]], "street"),
  // 4 the leaks, and the brown paint over them: a painter on a scaffold
  sh(T.theTank - 0.1, T.around - 0.1, [[T.theTank - 0.1, A(-4.5, 3.0, -17), A(1.5, 8.5, -33)], [T.around - 0.1, A(-3.2, 3.4, -19.5), A(1.8, 8.0, -33)]], "street"),
  // 5 around lunchtime: workers eating by the tank; rivets pop, and it bursts
  sh(T.around - 0.1, T.aWave - 0.1, [[T.around - 0.1, A(-4.5, 2.2, -4), A(0.5, 7, -40)], [T.aWave - 0.1, A(-3.8, 3.0, 2), A(0.5, 7, -40)]], "street"),
  // 6 the wave: 25 feet high, 35 mph, down the street after the running people
  sh(T.aWave - 0.1, T.knocks - 0.1, [[T.aWave - 0.1, A(-2, 7.5, W(29)), A(0, 2.0, W(12))], [T.races, A(-2.5, 7.8, W(68)), A(0, 1.8, W(51))], [T.faster, A(1.5, 7.2, W(92)), A(0, 1.6, W(76))], [T.knocks - 0.1, A(2, 6.8, W(100)), A(0, 1.5, W(84))]], "street"),
  // 7 buildings off their foundations, wagons and horses dragged, the elevated railway bending
  sh(T.knocks - 0.1, T.inThe - 0.1, [[T.knocks - 0.1, A(2, 26, 24), A(-4, 0, -24)], [T.inThe - 0.1, A(-1, 19, 16), A(-4, 0, -14)]], "street"),
  // 8 the cold: the molasses goes thick; people stuck in it
  sh(T.inThe - 0.1, T.died - 0.1, [[T.inThe - 0.1, A(3, 2.4, 22), A(0, 0.8, 8)], [T.died - 0.1, A(2, 2.0, 18), A(0, 1.0, 8)]], "street"),
  // 9 the memorial: candles in the dark, the 21 remembered
  sh(T.died - 0.1, T.locals - 0.1, [[T.died - 0.1, A(401.6, 1.3, 4.2), A(400, 0.9, -0.5)], [T.locals - 0.1, A(401.0, 1.2, 3.1), A(400, 0.95, -0.5)]], "memo"),
  // 10 decades later, a hot summer day in the same neighbourhood: someone sniffs the sweet air
  sh(T.locals - 0.1, T.sweetest - 0.1, [[T.locals - 0.1, A(808, 9, 22), A(800, 1.5, -2)], [T.hot, A(803, 2.0, 7), A(800, 1.6, -1)], [T.sweetest - 0.1, A(801.8, 1.8, 4.4), A(800, 1.75, -1)]], "park"),
  // 11 the sweetest disaster, one of the deadliest: the Dr., finger raised, over the flooded street
  sh(T.sweetest - 0.1, DUR + 0.1, [[T.sweetest - 0.1, A(-2, 4, 30), A(0, 3, -40)], [DUR, A(-1, 14, 18), A(0, 2, -40)]], "street"),
];
export const KICKS: [number, number][] = [[T.explodes, 0.9], [T.knocks, 0.4], [T.molasses, 0.35]];
export const FLASHES: number[] = [T.explodes + 0.03];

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
const HOT = new Set(["1919", "deadly", "wave", "molasses", "january", "15th", "boston", "huge", "tank", "2", "million", "gallons", "sticky",
  "leaked", "years", "paint", "brown", "leaks", "lunchtime", "explodes", "25", "feet", "high", "35", "miles", "hour", "faster", "run",
  "knocks", "buildings", "foundations", "wagons", "horses", "cold", "winter", "thicker", "trapped", "escape", "21", "died", "150", "injured",
  "decades", "hot", "summer", "sweet", "sweetest", "disaster", "deadliest", "follow"]);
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
  if (inT(t, T.y1919 - 0.05, T.january - 0.1)) out.push({ text: "1919", top: 0.08, scale: pop(T.y1919 - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.january - 0.05, T.huge - 0.1)) out.push({ text: "BOSTON · JAN 15, 1919", top: 0.08, scale: pop(T.january - 0.05), size: 0.08, style: "pill" });
  if (inT(t, T.two - 0.05, T.theTank - 0.1)) out.push({ text: "2,000,000+ GALLONS", top: 0.08, scale: pop(T.two - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.lunchtime - 0.05, T.aWave - 0.1)) out.push({ text: "LUNCHTIME", top: 0.08, scale: pop(T.lunchtime - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.twentyfive - 0.05, T.thirtyfive - 0.1)) out.push({ text: "UP TO 25 FT HIGH", top: 0.08, scale: pop(T.twentyfive - 0.05), size: 0.09, style: "pill" });
  if (inT(t, T.thirtyfive - 0.05, T.knocks - 0.1)) out.push({ text: "≈ 35 MPH", top: 0.08, scale: pop(T.thirtyfive - 0.05), size: 0.11, style: "pill" });
  if (inT(t, T.died - 0.05, T.locals - 0.1)) out.push({ text: "21 DIED · ~150 INJURED", top: 0.08, scale: pop(T.died - 0.05), size: 0.08, style: "pill" });
  if (inT(t, T.decades - 0.05, T.sweetest - 0.1)) out.push({ text: "DECADES LATER", top: 0.08, scale: pop(T.decades - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.follow - 0.1, 99)) out.push({ text: "THE GREAT<br>MOLASSES FLOOD", top: 0.06, scale: pop(T.follow - 0.1), size: 0.1, style: "title" });
  return out;
}
