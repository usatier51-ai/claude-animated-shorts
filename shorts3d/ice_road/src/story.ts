// Timeline of THE ICE ROAD (ice-road resonance). Every time is a word of the ElevenLabs narration (voice/words.json,
// exact word times from ElevenLabs speech-to-text): P("phrase") = film time that phrase starts.
// World layout (metres): the start shore is z < 0 (yards, dispatch shack, forest); the frozen lake runs +z to the
// mine on the far shore (z ~ 1600). The rival's lane is x = -12, the old driver's lane x = +12; each fleet queues
// in a column at the head of its lane. +y up.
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

// ---------------- places ----------------
export const RL = -12, SL = 12;
/** hitch z of the trucks queued at the head of each lane */
export const PARK_Z = [-32, -54, -76];                     // lane centre lines (x)
export const MINE_Z = 1600;                          // the far shore
export const RYARD = new THREE.Vector3(-45, 0, -58), SYARD = new THREE.Vector3(45, 0, -58);
export const CUT = new THREE.Vector3(9000, 0, 0);    // the under-ice cutaway set (section along +x)
export const SIGN25 = new THREE.Vector3(SL + 8, 0, -5); // the old driver's MAX 25 sign at the head of his lane
export const BOARD = new THREE.Vector3(0, 0, -45);   // dispatch shack + tally board between the yards
export const ACC = new THREE.Vector3(RL, 0, 70);     // where the rival's truck goes through (near the shore)

/** lake shape: r < 1 is the frozen lake (an ellipse from the start shore z ~ -20 to the mine shore z ~ 1620) */
export const lakeR = (x: number, z: number) => {
  const r = Math.hypot(x / 1100, (z - 800) / 820);
  return r + 0.012 * Math.sin(x * 0.013 + z * 0.004) + 0.008 * Math.sin(x * 0.041 - z * 0.017);
};
const sstep = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** ground height: ice at 0; a low flat shore (0.6 m) for the yards and the mine; forested hills and mountains beyond */
export function groundY(x: number, z: number) {
  const r = lakeR(x, z);
  if (r < 0.99) return -0.4;
  const n = 0.5 + 0.5 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009 - 0.4);
  return -0.4 + 1.0 * sstep(0.99, 1.012, r) + 34 * sstep(1.16, 1.5, r) * (0.55 + 0.45 * n) + 170 * sstep(1.65, 2.5, r) * (0.6 + 0.4 * n);
}

// ---------------- beats ----------------
export const T = {
  mine: P("A mine"), frozen: P("frozen lake"), fuel: P("needs fuel"), two: P("Two trucking"), whoever: P("Whoever delivers"),
  thaw: P("before the thaw"), wins: P("wins a"), rival: P("The rival boss"), math: P("does the math"), faster: P("Faster trucks"),
  moreTrips: P("More trips mean"), money: P("more money"), floor: P("His drivers"), other: P("The other company"), quiet: P("quiet old"),
  rule: P("He sets one"), never: P("never above"), not26: P("Not 26"), empty: P("Not on an"), ever: P("Not ever"),
  laughs: P("The rival laughs"), pace: P("At that pace"), summer: P("summer"), cant: P("But here's"), floats: P("Ice floats"),
  every: P("Every truck"), push: P("and that push"), wave: P("sends a wave"), slowly: P("Drive slowly"), leaves: P("leaves its wave"),
  particular: P("But at one"), together: P("move together"), rides: P("The truck rides"), higher: P("pushing it higher"),
  week: P("Week three"), fastest: P("The rival's fastest"), exact: P("exact speed"), builds: P("The wave builds"),
  reaches: P("reaches the shoreline"), bounces: P("bounces back"), splits: P("The ice splits"), through: P("The truck goes"),
  lane: P("The rival's lane"), slowTrucks: P("The slow trucks"), load: P("load after"), winter: P("all winter"),
  tortoise: P("The tortoise"), why: P("And that's why"), limits: P("speed limits"), low: P("way too low"),
};

// ---------------- light ----------------
export type Mood = "dawn" | "day" | "grey" | "dusk" | "night" | "golden";
/** mood blend at time t (a -> b by k). "All winter long" is a time-lapse: day -> dusk -> aurora night -> dawn. */
export function moodAt(t: number): { a: Mood; b: Mood; k: number } {
  if (t < T.two - 0.1) return { a: "dawn", b: "dawn", k: 0 };
  if (t < T.week - 0.1) return { a: "day", b: "day", k: 0 };
  if (t < T.slowTrucks - 0.1) return { a: "grey", b: "grey", k: 0 };
  if (t < T.tortoise - 0.1) {
    const u = seg(t, T.slowTrucks, T.tortoise - 0.4);
    if (u < 0.3) return { a: "day", b: "dusk", k: ease(u / 0.3) };
    if (u < 0.55) return { a: "dusk", b: "night", k: ease((u - 0.3) / 0.25) };
    if (u < 0.85) return { a: "night", b: "night", k: 0 };
    return { a: "night", b: "golden", k: ease((u - 0.85) / 0.15) };
  }
  return { a: "golden", b: "golden", k: 0 };
}
/** green/violet aurora strength (night of the time-lapse) */
export const auroraAt = (t: number) => clamp(seg(t, T.load - 0.2, T.load + 0.6) - seg(t, T.winter + 0.3, T.tortoise - 0.4));
export const snowAt = (t: number) => (t >= T.week - 0.1 && t < T.slowTrucks - 0.1 ? 1 : t >= T.slowTrucks - 0.1 && t < T.tortoise - 0.1 ? 0.6 : 0);

// ---------------- trucks ----------------
export type TruckState = { id: string; kind: "red" | "blue"; x: number; z: number; yaw: number; v: number; pitch?: number; sink?: number; driver?: boolean; lights?: boolean; rock?: number };
const KMH = 1 / 3.6;
/** every moving truck on the lake at time t (parked depot trucks are separate). yaw 0 = heading +z. */
export function trucksAt(t: number): TruckState[] {
  const out: TruckState[] = [];
  const night = t >= T.slowTrucks && t < T.tortoise;
  // the convoy of slow trucks is always somewhere on the old driver's lane (25 km/h)
  const conv = (n: number, z0: number, gap: number, lights = false) => {
    for (let k = 0; k < n; k++) out.push({ id: "c" + k, kind: "blue", x: SL, z: z0 + 25 * KMH * t - k * gap, yaw: 0, v: 25 * KMH, lights });
  };
  if (t < T.two - 0.1) {           // dawn: both fleets heading out, tiny on the big lake
    for (let k = 0; k < 3; k++) out.push({ id: "r" + k, kind: "red", x: RL, z: 650 + 70 * KMH * t - k * 140, yaw: 0, v: 70 * KMH, lights: true });
    conv(3, 760, 160, true);
  } else if (inT(t, T.moreTrips - 0.1, T.floor - 0.1)) {  // in the rival's cab
    out.push({ id: "cab", kind: "red", x: RL, z: 200 + 20 * (t - T.moreTrips), yaw: 0, v: 20 });
    out.push({ id: "r1", kind: "red", x: RL, z: 290 + 22 * (t - T.moreTrips), yaw: 0, v: 22 });
  } else if (inT(t, T.not26 - 0.1, T.empty - 0.1)) {     // in the old driver's cab
    out.push({ id: "cab", kind: "blue", x: SL, z: 200 + 25 * KMH * (t - T.not26), yaw: 0, v: 25 * KMH });
    out.push({ id: "c1", kind: "blue", x: SL, z: 270 + 25 * KMH * (t - T.not26), yaw: 0, v: 25 * KMH });
  } else if (inT(t, T.floor - 0.1, T.other - 0.1)) {   // his drivers floor it
    for (let k = 0; k < 3; k++) out.push({ id: "r" + k, kind: "red", x: RL, z: 120 + 80 * KMH * (t - T.floor) - k * 45, yaw: 0, v: 80 * KMH });
  } else if (inT(t, T.empty - 0.1, T.ever - 0.1)) {    // an empty road, one slow truck
    out.push({ id: "c0", kind: "blue", x: SL, z: 260 + 25 * KMH * (t - T.empty), yaw: 0, v: 25 * KMH });
  } else if (inT(t, T.laughs - 0.1, T.cant - 0.1)) {   // red trucks race out past a crawling blue one
    out.push({ id: "r0", kind: "red", x: RL, z: 4 + 70 * KMH * (t - T.laughs - 0.6), yaw: 0, v: 70 * KMH });
    out.push({ id: "c0", kind: "blue", x: SL, z: 8 + 25 * KMH * (t - T.laughs), yaw: 0, v: 25 * KMH });
  } else if (inT(t, T.cant - 0.1, T.floats - 0.1)) {   // the dive: a truck rumbles over the spot
    out.push({ id: "c0", kind: "blue", x: SL, z: 180 + 25 * KMH * (t - T.cant), yaw: 0, v: 25 * KMH });
  } else if (inT(t, T.fastest - 0.1, T.lane - 0.1)) {  // week three: the fastest driver heading back to shore
    const v = 62 * KMH, tc = T.splits;
    const z = t < tc ? ACC.z + v * (tc - t) : ACC.z - 6 * ease(seg(t, tc, tc + 0.8));
    const pitch = -24 * deg * ease(seg(t, T.through, T.through + 0.9));
    const sink = 2.6 * ease(seg(t, T.through, T.through + 1.0));
    out.push({ id: "r0", kind: "red", x: RL, z, yaw: Math.PI, v: t < tc ? v : 0, pitch, sink, driver: true });
  } else if (inT(t, T.slowTrucks - 0.1, T.tortoise - 0.1)) {
    conv(6, 700 - 25 * KMH * T.slowTrucks, 70, night);
  } else if (t >= T.why - 0.1) {
    conv(5, 236 - 25 * KMH * (T.why + 0.6), 55);
  }
  return out;
}

// ---------------- the under-ice cutaway (1D section along +x) ----------------
export type CutState = { xt: number; v: number; kind: "red" | "blue"; w: (x: number) => number; label: number; shore: number };
const gauss = (x: number, s: number) => Math.exp(-(x * x) / (s * s));
/** deflection of the ice (m, + = up) along the section and the truck position at time t */
export function cutAt(t: number): CutState {
  const shore = 120;
  const bowl = (x: number, xt: number, d: number) => -d * gauss(x - xt, 7);
  if (t < T.every) { // ice floats: a gentle bob, no truck yet (it waits off to the left)
    return { xt: -80, v: 0, kind: "blue", label: 0, shore, w: (x) => 0.3 * Math.sin(0.16 * x - t * 1.3) };
  }
  if (t < T.slowly - 0.1) { // a truck rolls on; its weight makes a dip; on "sends a wave" ripples run out both ways
    const xt = -40 + 4 * (t - T.every);
    return {
      xt, v: 4, kind: "blue", label: 0, shore, w: (x) => {
        let w = bowl(x, xt, 0.9 * seg(t, T.every, T.every + 0.8));
        for (const te of [T.wave, T.wave + 1.1, T.wave + 2.2]) if (t > te) {
          const x0 = -40 + 4 * (te - T.every), r = 11 * (t - te), a = 0.75 * Math.exp(-(t - te) * 0.55);
          for (const s of [-1, 1]) { const d = x - (x0 + s * r); w += a * gauss(d, 6) * Math.cos(d * 0.5); }
        }
        return w;
      },
    };
  }
  if (t < T.particular - 0.1) { // slow: the waves outrun the truck and leave it behind
    const xt = -20 + 3.5 * (t - T.slowly);
    return {
      xt, v: 3.5, kind: "blue", label: 25, shore, w: (x) => {
        let w = bowl(x, xt, 0.9);
        for (let te = T.slowly - 2.2; te < t; te += 1.1) {
          const x0 = -20 + 3.5 * (te - T.slowly), r = 11 * (t - te), a = 0.6 * Math.exp(-(t - te) * 0.6);
          for (const s of [-1, 1]) { const d = x - (x0 + s * r); w += a * gauss(d, 6) * Math.cos(d * 0.5); }
        }
        return w;
      },
    };
  }
  if (t < T.week - 0.1) { // the critical speed: the truck keeps pace with its wave; the crest under it grows
    const xt = -40 + 11 * (t - T.particular);
    const A = 0.5 + 2.6 * ease(seg(t, T.together - 0.4, T.week - 0.3));
    return { xt, v: 11, kind: "red", label: 0, shore: 400, w: (x) => A * gauss(x - xt + 2, 9) * (0.75 + 0.25 * Math.cos((x - xt + 2) * 0.32)) - A * 0.55 * gauss(x - xt + 15, 6) - A * 0.4 * gauss(x - xt - 12, 6) };
  }
  // week three: the wave builds under the truck, runs to the shoreline, bounces back toward it
  const t0 = T.builds - 0.1, xtAt = (u: number) => -10 + 11 * clamp(u - t0, 0, 3.2), xt = xtAt(t);
  const A = 0.6 + 2.4 * ease(seg(t, t0, T.reaches));
  const hit = T.reaches + 0.9;                                               // the crest hits the shore slope
  const xrAt = (u: number) => xtAt(u) + 2 + Math.max(0, u - T.reaches + 0.3) * 30; // the detached crest runs ahead
  const xHit = xrAt(hit), shoreW = xHit + 6;
  return {
    xt, v: 11, kind: "red", label: 0, shore: shoreW, w: (x) => {
      let w = A * gauss(x - xt - 2, 9) * (t < T.reaches - 0.3 ? 1 : Math.max(0.35, 1 - (t - T.reaches + 0.3)));
      if (t > T.reaches - 0.3) {
        const xc = t < hit ? xrAt(t) : xHit - (t - hit) * 22;                // reflected, back toward the truck
        w += (t < hit ? A : A * 1.15) * gauss(x - xc, 8);
      }
      return w - 0.5 * gauss(x - xt - 15, 6);
    },
  };
}

// ---------------- camera ----------------
export type Set = "cut" | undefined;
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set?: Set; track?: string; inCab?: string; up?: number[] };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], extra: Partial<Shot> = {}): Shot =>
  ({ t0, t1, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf: cInf ?? 0 })), ...extra });
const C = CUT, cx = (x: number, y: number, z: number) => [C.x + x, C.y + y, C.z + z];
const ry = RYARD, sy = SYARD, BZ = BOARD.z, Z22 = ACC.z + 62 / 3.6 * (T.splits - T.fastest + 0.1);
export const SHOTS: Shot[] = [
  // 1 dawn: from the mine on the far shore, pull back and up across the frozen lake
  sh(0, T.two - 0.1, [[0, [70, 30, 1470], [0, 40, 1690]], [T.frozen, [40, 70, 1180], [0, 30, 1650]], [T.two - 0.1, [10, 150, 760], [0, 0, 1350]]]),
  // 2 two trucking companies: the two fleets in their yards at the shore
  sh(T.two - 0.1, T.whoever - 0.1, [[T.two - 0.1, [0, 15, 44], [0, 3, -50]], [T.whoever - 0.1, [0, 12, 32], [0, 3.5, -50]]]),
  // 3 the tally board: most loads before the thaw wins a five-year contract
  sh(T.whoever - 0.1, T.rival - 0.1, [[T.whoever - 0.1, [2.4, 5.0, BZ + 25], [0, 5.3, BZ]], [T.wins, [1.0, 5.2, BZ + 21.5], [0, 5.4, BZ]], [T.rival - 0.1, [0.6, 5.2, BZ + 20.5], [0, 5.4, BZ]]]),
  // 4 the rival boss does the math at his whiteboard
  sh(T.rival - 0.1, T.faster - 0.1, [[T.rival - 0.1, [ry.x + 18.4, 2.2, ry.z + 30.5], [ry.x + 16.0, 1.8, ry.z + 19.6]], [T.faster - 0.1, [ry.x + 17.8, 2.1, ry.z + 28.8], [ry.x + 16.0, 1.8, ry.z + 19.6]]]),
  // 5 he slaps the side of a truck: faster trucks mean more trips
  sh(T.faster - 0.1, T.moreTrips - 0.1, [[T.faster - 0.1, [RL + 7.5, 2.1, -21], [RL + 0.8, 1.8, -30.2]], [T.moreTrips - 0.1, [RL + 6.8, 2.0, -22], [RL + 0.8, 1.8, -30.2]]]),
  // 6 in the cab: the speedometer needle swings high
  sh(T.moreTrips - 0.1, T.floor - 0.1, [[T.moreTrips - 0.1, [0, 0, 0], [0, 0, 0]], [T.floor - 0.1, [0, 0, 0], [0, 0, 0]]], { inCab: "dashR" }),
  // 7 his drivers floor it across the ice: tracking alongside, low
  sh(T.floor - 0.1, T.other - 0.1, [[T.floor - 0.1, [RL + 3.6, 3.4, 148], [RL, 2.0, 121]], [T.other - 0.1, [RL + 3.2, 2.8, 140], [RL, 2.0, 121]]], { track: "r0" }),
  // 8 the quiet old driver by his truck
  sh(T.other - 0.1, T.rule - 0.1, [[T.other - 0.1, [SL - 6.2, 1.9, -15.5], [SL - 1.6, 1.6, -27]], [T.rule - 0.1, [SL - 5.6, 1.85, -17.5], [SL - 1.6, 1.6, -27]]]),
  // 9 one rule: he plants the MAX 25 sign at the head of his lane
  sh(T.rule - 0.1, T.never - 0.1, [[T.rule - 0.1, [SIGN25.x - 3.2, 2.0, SIGN25.z + 9], [SIGN25.x - 0.7, 1.85, SIGN25.z]], [T.never - 0.1, [SIGN25.x - 2.6, 2.0, SIGN25.z + 7.4], [SIGN25.x - 0.7, 1.95, SIGN25.z]]]),
  // 10 never above 25: the sign, big
  sh(T.never - 0.1, T.not26 - 0.1, [[T.never - 0.1, [SIGN25.x - 0.2, 2.6, SIGN25.z + 5.2], [SIGN25.x, 2.55, SIGN25.z]], [T.not26 - 0.1, [SIGN25.x - 0.1, 2.6, SIGN25.z + 4.4], [SIGN25.x, 2.55, SIGN25.z]]]),
  // 11 not 26: his speedometer sits on 25
  sh(T.not26 - 0.1, T.empty - 0.1, [[T.not26 - 0.1, [0, 0, 0], [0, 0, 0]], [T.empty - 0.1, [0, 0, 0], [0, 0, 0]]], { inCab: "dashS" }),
  // 12 not on an empty road: one truck, a long white road to the horizon
  sh(T.empty - 0.1, T.ever - 0.1, [[T.empty - 0.1, [SL + 1.5, 13, 226], [SL, 0, 330]], [T.ever - 0.1, [SL + 1.2, 11.5, 232], [SL, 0, 340]]], { track: "c0" }),
  // 13 not ever: the old driver, stern
  sh(T.ever - 0.1, T.laughs - 0.1, [[T.ever - 0.1, [SIGN25.x + 1.4, 1.75, SIGN25.z + 4.2], [SIGN25.x + 1.1, 1.65, SIGN25.z + 0.5]], [T.laughs - 0.1, [SIGN25.x + 1.4, 1.72, SIGN25.z + 3.7], [SIGN25.x + 1.1, 1.65, SIGN25.z + 0.5]]]),
  // 14 the rival laughs: "at that pace you'll finish in summer" (on the ice at the lane heads)
  sh(T.laughs - 0.1, T.cant - 0.1, [[T.laughs - 0.1, [0.3, 2.0, 15], [0, 1.7, 3]], [T.summer, [0.1, 1.9, 13], [0, 1.65, 3]], [T.cant - 0.1, [0, 1.9, 12.6], [0, 1.65, 3]]]),
  // 15 but here's what the rival can't see: dive down to the ice
  sh(T.cant - 0.1, T.floats - 0.1, [[T.cant - 0.1, [SL - 12, 12, 158], [SL, 1, 196]], [T.floats - 0.1, [SL - 4.5, 1.0, 203], [SL - 1.5, -3, 216]]]),
  // 16-20 the cutaway: ice floats; a truck pushes a wave; slow = left behind; critical = rides its own wave
  sh(T.floats - 0.1, T.every - 0.1, [[T.floats - 0.1, cx(-30, 2, 50), cx(-30, -4, 0)], [T.every - 0.1, cx(-34, 1.5, 46), cx(-34, -4, 0)]], { set: "cut" }),
  // (track "cut": key x is an offset from the cutaway truck)
  sh(T.every - 0.1, T.slowly - 0.1, [[T.every - 0.1, cx(-5, 3, 58), cx(-5, -3, 0)], [T.wave, cx(-4, 3, 62), cx(-4, -3, 0)], [T.slowly - 0.1, cx(-2, 3, 84), cx(-2, -4, 0)]], { set: "cut", track: "cut" }),
  sh(T.slowly - 0.1, T.particular - 0.1, [[T.slowly - 0.1, cx(4, 3, 86), cx(4, -4, 0)], [T.particular - 0.1, cx(8, 3, 92), cx(8, -4, 0)]], { set: "cut", track: "cut" }),
  sh(T.particular - 0.1, T.rides - 0.1, [[T.particular - 0.1, cx(-4, 3, 58), cx(-4, -3, 0)], [T.rides - 0.1, cx(-4, 3, 52), cx(-4, -3, 0)]], { set: "cut", track: "cut" }),
  sh(T.rides - 0.1, T.week - 0.1, [[T.rides - 0.1, cx(-4, 6, 50), cx(-4, 0, 0)], [T.week - 0.1, cx(-4, 5, 44), cx(-4, 0, 0)]], { set: "cut", track: "cut" }),
  // 21 week three: the tally board, grey sky, snow
  sh(T.week - 0.1, T.fastest - 0.1, [[T.week - 0.1, [1.4, 5.0, BZ + 22], [0, 5.3, BZ]], [T.fastest - 0.1, [0.8, 5.1, BZ + 20.5], [0, 5.4, BZ]]]),
  // 22 the fastest driver: in front of his windshield, then his needle hits the mark
  sh(T.fastest - 0.1, T.exact - 0.1, [[T.fastest - 0.1, [RL + 6.5, 1.4, Z22 - 17], [RL - 0.5, 2.4, Z22 + 1]], [T.exact - 0.1, [RL + 5.2, 1.3, Z22 - 13.5], [RL - 0.5, 2.5, Z22 + 1]]], { track: "r0" }),
  sh(T.exact - 0.1, T.builds - 0.1, [[T.exact - 0.1, [0, 0, 0], [0, 0, 0]], [T.builds - 0.1, [0, 0, 0], [0, 0, 0]]], { inCab: "dashX" }),
  // 23 the wave builds under him, reaches the shoreline, bounces back (cutaway with the shore slope)
  sh(T.builds - 0.1, T.splits - 0.1, [[T.builds - 0.1, cx(-14, 6, 76), cx(-14, -3, 0)], [T.reaches - 0.4, cx(8, 7, 96), cx(8, -3, 0)], [T.reaches + 0.9, cx(36, 8, 150), cx(36, -4, 0)], [T.splits - 0.1, cx(32, 8, 150), cx(30, -4, 0)]], { set: "cut" }),
  // 24 the ice splits: cracks race across toward the truck
  sh(T.splits - 0.1, T.through - 0.1, [[T.splits - 0.1, [ACC.x + 15, 9, ACC.z - 26], [ACC.x, 0, ACC.z - 4]], [T.through - 0.1, [ACC.x + 13, 10, ACC.z - 24], [ACC.x, 0, ACC.z - 5]]]),
  // 25 the truck goes through: nose-down in black water, the driver on the ice
  sh(T.through - 0.1, T.lane - 0.1, [[T.through - 0.1, [ACC.x - 12, 5.5, ACC.z - 25], [ACC.x, 0, ACC.z - 9]], [T.lane - 0.1, [ACC.x - 14, 7, ACC.z - 28], [ACC.x, 0, ACC.z - 8]]]),
  // 26 the rival's lane is shut: barrier, flashing lamps, the boss
  sh(T.lane - 0.1, T.slowTrucks - 0.1, [[T.lane - 0.1, [RL + 5, 2.0, 16], [RL, 1.4, -1]], [T.slowTrucks - 0.1, [RL + 4.2, 1.9, 13], [RL, 1.4, -1]]]),
  // 27 the slow trucks keep rolling, all winter long: a time-lapse from day through an aurora night
  sh(T.slowTrucks - 0.1, T.tortoise - 0.1, [[T.slowTrucks - 0.1, [SL + 26, 14, 330], [SL, 1, 520]], [T.winter, [SL + 34, 22, 360], [SL - 4, 4, 600]], [T.tortoise - 0.1, [SL + 38, 26, 380], [SL - 6, 6, 640]]]),
  // 28 the tortoise won the race: sunrise, the old driver, the winning board
  sh(T.tortoise - 0.1, T.why - 0.1, [[T.tortoise - 0.1, [0.4, 2.4, BZ + 21], [-0.2, 3.4, BZ]], [T.why - 0.1, [0.2, 2.5, BZ + 19.5], [-0.2, 3.5, BZ]]]),
  // 29 that's why ice roads have speed limits that seem way too low: the sign, a truck passing, crane up
  sh(T.why - 0.1, DUR + 0.1, [[T.why - 0.1, [SIGN25.x - 4, 1.6, SIGN25.z + 9], [SIGN25.x, 2.4, SIGN25.z]], [T.limits, [SIGN25.x - 6, 3.0, SIGN25.z + 13], [SIGN25.x - 2, 2.6, SIGN25.z]], [T.limits + 1.6, [SL - 12, 14, SIGN25.z + 4], [SL - 3, 1.5, 90]], [DUR, [SL - 24, 38, SIGN25.z - 18], [SL - 4, 0, 190]]]),
];

export const KICKS: [number, number][] = [[T.faster + 0.25, 0.7], [T.splits, 0.9], [T.through + 0.1, 1.0], [T.lane, 0.4]];
export const FLASHES = [T.floats - 0.1, T.splits];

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
  // tracking shots move with a truck (its z offset since the shot began) or with the cutaway truck (x)
  if (shot.track === "cut") {
    const s = cutAt(t).xt; pos.x += s; look.x += s;
  } else if (shot.track) {
    const tr = trucksAt(t).find((x) => x.id === shot.track), tr0 = trucksAt(shot.t0 + 1e-3).find((x) => x.id === shot.track);
    if (tr && tr0) { pos.z += tr.z - tr0.z; look.z += tr.z - tr0.z; }
  }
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
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot), set: shot.set, inCab: shot.inCab, t0: shot.t0, t1: shot.t1 };
}

// ---------------- speedometers ----------------
/** needle (km/h) for the in-cab shots */
export function needleAt(t: number, which: string) {
  if (which === "dashR") return lerp(30, 88, eout(seg(t, T.moreTrips, T.money + 0.4))) + 1.5 * Math.sin(t * 23);
  if (which === "dashS") return 25 + 0.25 * Math.sin(t * 9);
  return lerp(40, 62, eout(seg(t, T.exact - 0.1, T.exact + 0.5))) + 0.6 * Math.sin(t * 17);   // dashX: the critical mark
}

// ---------------- the tally board ----------------
export function tallyAt(t: number) {
  if (t < T.week - 0.1) return { r: 0, s: 0, week: 1, closed: false, win: false };
  if (t < T.tortoise - 0.1) return { r: 41, s: 28, week: 3, closed: false, win: false };
  return { r: 41, s: 212, week: 16, closed: true, win: t > T.tortoise + 0.3 };
}

// ---------------- captions ----------------
const HOT = new Set(["mine", "frozen", "fuel", "winter", "two", "most", "thaw", "five-year", "contract", "math", "faster", "trips", "money",
  "floor", "quiet", "old", "rule", "never", "25", "26", "empty", "ever", "laughs", "summer", "can't", "floats", "down", "wave", "slowly",
  "behind", "particular", "together", "top", "higher", "three", "fastest", "exact", "builds", "shoreline", "bounces", "splits", "through",
  "shut", "slow", "rolling", "load", "tortoise", "won", "limits", "low"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!]+$/g, "").replace(/["”!.,:]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase()) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}
