// Timeline of THE INNINGS NOBODY CAN WATCH (Kapil Dev's 175 not out v Zimbabwe, Nevill Ground, Tunbridge Wells,
// 18 June 1983). Every time is a word of the ElevenLabs narration (voice/words.json, exact word times):
// P("phrase") = film time that phrase starts.
// Four sets side by side along x: THE NEVILL GROUND (a small tree-ringed ground, rhododendrons, marquees, deckchairs, a
// timber pavilion, a little scoreboard, an empty TV scaffold), the India DRESSING room with its shower (x = 600), a
// living room with an old TV set (HOME, x = -600) and the Lord's balcony (LORDS, x = 1200). +y up, metres.
// The pitch runs along z: the striker's stumps at z = 0 (the pavilion end, toward -z), the bowler's at z = 20.12.
import * as THREE from "three";
import WORDS from "../voice/words.json";

export const FPS = 30;
export const VOFF = 0.5;
const WS = (WORDS as any).words as { w: string; start: number; end: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, "");
/** film time of a phrase (its nth occurrence); k picks a later word of the phrase */
export function P(phrase: string, nth = 0, k = 0): number {
  const q = phrase.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i + q.length <= WS.length; i++) {
    if (q.every((x, j) => norm(WS[i + j].w) === x)) { if (seen++ === nth) return WS[i + k].start + VOFF; }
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
  s17: P("Seventeen for five."), five0: P("for five.", 0, 1), then0: P("And then came"), greatest: P("greatest innings ever"), ever: P("ever"),
  nobody: P("that nobody"), watch: P("can watch", 0, 1),
  june: P("June,"), y1983: P("nineteen eighty-three."), wc: P("A World Cup match"), tiny: P("tiny"), tunbridge: P("Tunbridge"), india0: P("India versus"), zim: P("Zimbabwe."),
  gav: P("Gavaskar,"), zero: P("zero."), then1: P("Then Srikkanth."), srik: P("Srikkanth."), amar: P("Amarnath."), patil: P("Patil."), yash: P("Yashpal."),
  fiveDown: P("Five down,"), seventeen2: P("for seventeen.", 0, 1),
  captain: P("Captain Kapil"), kapil: P("Kapil Dev"), shower: P("shower."), rushed: P("He was rushed"), noTime: P("no time"), think: P("think."),
  so: P("So he attacked."), attacked: P("attacked."), fours: P("Fours."), sixes: P("Sixes."),
  partners: P("Partners kept"), falling: P("falling…"), s78: P("seventy-eight"), seven: P("for seven…", 0, 1), s140: P("one-forty"), eight: P("for eight.", 0, 1),
  then2: P("Then, with keeper"), keeper: P("keeper"), syed: P("Syed"), kirmani: P("Kirmani,"), added: P("added"), n126: P("one hundred and twenty-six."), n26: P("twenty-six."), unbroken: P("Unbroken."),
  inThe: P("In the dressing"), dressing: P("dressing"), nobody2: P("nobody dared"), move: P("move."), superst: P("Superstition."), srik2: P("Srikkanth wasn't"), allowed: P("allowed"), getUp: P("get up."),
  one75: P("One seventy-five,"), s75: P("seventy-five,"), notOut: P("not out."),
  sixteen: P("Sixteen fours,"), fours2: P("Sixteen fours,", 0, 1), six: P("six sixes."), sixes2: P("six sixes.", 0, 1),
  highest: P("The highest"), oneDay: P("one-day"), atTime: P("at the time."),
  india2: P("India won"), won: P("India won", 0, 1), n31: P("thirty-one"), week: P("a week later,", 0, 1), lords: P("Lord's,"), wonCup: P("they won the", 0, 1), cup: P("World Cup.", 1, 1),
  but: P("But here's"), twist: P("twist."), match2: P("The match was"), never: P("never shown"), tv: P("TV."), bbc: P("BBC"), wasnt: P("wasn't filming"), filming: P("filming"),
  reportedly: P("reportedly"), strike: P("strike."),
  so2: P("So one of India's"), greatest2: P("India's greatest", 0, 1), memories: P("memories"), there: P("there."), follow: P("Follow for"),
};

// ---------------- the places ----------------
/** the Nevill Ground: boundary rope an ellipse of base radius 60 squashed by SX, SZ */
export const NEV = { cx: 0, cz: 10, rx: 54, rz: 58 };
export const SX = NEV.rx / 60, SZ = NEV.rz / 60;
/** a point round the ground at base radius r, angle a (x = r sin a, z = r cos a) */
export const around = (r: number, a: number) => new THREE.Vector3(NEV.cx + r * Math.sin(a) * SX, 0, NEV.cz + r * Math.cos(a) * SZ);
export const DRESS = { x: 600, z: 0 }, HOME = { x: -600, z: 0 }, LORDS = { x: 1200, z: 0 };
/** the shower cubicle, next to the dressing room */
export const SHW = DRESS.x + 8;
export type Set = "nevill" | "dress" | "home" | "lords";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the pavilion gate on the boundary */
export const GATE = new THREE.Vector3(0, 0, NEV.cz - NEV.rz);
/** the little scoreboard hut on the east side, facing the middle */
export const BOARD = (() => { const a = 1.15, p = around(66, a); return { x: p.x, z: p.z, yaw: a + Math.PI }; })();
export const BOARD_Y = 4.3;
/** the empty TV scaffold behind the bowler's arm at the far end */
export const TVT = (() => { const a = 0.2, p = around(65, a); return { x: p.x, z: p.z, yaw: Math.atan2(-p.x, NEV.cz - p.z) }; })();
export const TV_H = 5.2;
/** the bar chart of giant bats on the outfield */
export const CHART = { x: -20, z: 32 };

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const REL = V(-0.15, 2.12, 19.35), PITCH = V(0.05, 0.036, 5.2);
const AT_BAT = V(-0.12, 0.5, 1.8), AT_PAD = V(-0.32, 0.42, 1.3), AT_STUMPS = V(0.0, 0.42, 0.0);
/** a delivery: release (film time), contact time, contact point */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bat" | "pad" | "stumps" };
/** the deliveries the bowler bowls on screen: the hook's six, Gavaskar lbw, Kapil's four, a partner bowled, the memory six */
export const DELS: Del[] = [
  { rel: 2.62, hit: 3.17, to: AT_BAT, kind: "bat" },
  { rel: 14.02, hit: 14.55, to: AT_PAD, kind: "pad" },
  { rel: 27.95, hit: 28.47, to: AT_BAT, kind: "bat" },
  { rel: 30.52, hit: 31.02, to: AT_STUMPS, kind: "stumps" },
  { rel: 67.48, hit: 68.0, to: AT_BAT, kind: "bat" },
];
export const delAt = (t: number) => (t < 9 ? DELS[0] : t < 22 ? DELS[1] : t < 30.2 ? DELS[2] : t < 50 ? DELS[3] : DELS[4]);
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
/** hits after contact: lofted (start, end, landing, peak) or along the ground */
type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const SIX_LAND = V(-33, 7, 70);
export const HITS: Hit[] = [
  { t0: 3.17, t1: 6.2, from: AT_BAT, to: V(-14, 0, 92), h: 34 },                 // the hook: high over long-on
  { t0: 28.47, t1: 30.0, from: AT_BAT, to: V(-31, 0.036, -22), h: 0, ground: true }, // the four: through midwicket
  { t0: 29.05, t1: 30.7, from: AT_BAT, to: SIX_LAND, h: 26 },                     // the six: into the trees
  { t0: 68.0, t1: 70.3, from: AT_BAT, to: SIX_LAND, h: 26 },                       // the memory six
];
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) {
    const u = seg(t, h.t0, h.t1);
    if (h.ground) { const s = 1 - (1 - u) ** 2; return { pos: h.from.clone().lerp(h.to, s).setY(Math.max(0.036, h.from.y * (1 - u * 6))), vis: true, spin: t * 30 }; }
    return { pos: arcTo(h.from, h.to, h.h, u), vis: true, spin: t * 24 };
  }
  const D = delAt(t);
  if (t >= D.rel && t < D.hit) {
    const s = seg(t, D.rel, D.hit), sp = 0.72;
    if (s < sp) { const k = s / sp; return { pos: REL.clone().lerp(PITCH, k).add(V(0.06 * Math.sin(Math.PI * k), 0.6 * 4 * k * (1 - k), 0)), vis: true, spin: t * 34 }; }
    const k = (s - sp) / (1 - sp); return { pos: PITCH.clone().lerp(D.to, k).setY(lerp(0.036, D.to.y, Math.sqrt(k))), vis: true, spin: t * 34 };
  }
  if (D.kind === "pad" && t >= D.hit && t < D.hit + 0.9) { const a = t - D.hit; return { pos: V(D.to.x + 0.3 * a, Math.max(0.036, D.to.y + 0.6 * a - 4.9 * a * a), D.to.z + 0.8 * a / (1 + a)), vis: true, spin: t * 10 }; }
  if (D.kind === "stumps" && t >= D.hit && t < D.hit + 1.2) { const a = t - D.hit; return { pos: V(-0.3 * a, Math.max(0.036, 0.42 + 1.0 * a - 4.9 * a * a), -2.0 * a / (1 + 0.6 * a)), vis: true, spin: t * 10 }; }
  return { pos: REL.clone(), vis: false, spin: 0 };
}
/** the striker's stumps: seconds since the ball hit them (half speed), or -1 while they stand */
export function stumpsAt(t: number) { const h = DELS[3].hit; return inT(t, h, 33) ? (t - h) * 0.55 : -1; }
/** the bowler: running in, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through) */
export function bowlerAt(t: number) {
  const D = delAt(t), tr = D.rel, run0 = tr - 2.0;
  if (t < run0 || t > tr + 2.6) return null;
  const stride = 0.55, z0 = 28.2, zr = 19.7;
  const u = clamp((t - run0) / (tr - stride - run0));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65), arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { arm = 0.6 + 0.4 * eout(seg(t, tr, tr + 0.45)); z = zr - 1.6 * eout(seg(t, tr, tr + 1.3)); }
  return { pos: V(-0.55, 0, z), arm, running: t < tr - stride, phase: (t - run0) * 1.9 };
}
/** the striker's bat: 0 stance .. 1 backlift .. 2 through the line .. 3 the high follow-through (a big hit) */
export function swingAt(t: number) {
  const D = delAt(t);
  const tap = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < D.rel - 0.5 ? 1 : 0);
  if (t < D.rel - 0.3) return tap;
  if (t < D.hit - 0.12) return ease(seg(t, D.rel - 0.3, D.rel + 0.25));
  if (D.kind === "bat") return 1 + 2 * eout(seg(t, D.hit - 0.12, D.hit + 0.28));
  return 1 + ease(seg(t, D.hit - 0.12, D.hit + 0.2));
}

// ---------------- moods ----------------
export type Mood = Set;
export const setMood = (set: string): Mood => (set as Mood) || "nevill";
export const moodAt = (t: number): Mood => setMood(SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "nevill");

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number };
type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose; rel?: (t: number) => THREE.Vector3 };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, rel?: (t: number) => THREE.Vector3): Shot =>
  ({ t0, t1, set, rel, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const gx = GUARD.x, gz = GUARD.z, DX = DRESS.x, HX = HOME.x, LX = LORDS.x, CX = CHART.x, CZ = CHART.z;
/** a point in front of the scoreboard: d metres out from its face, h up, s along it */
const bp = (d: number, h: number, s = 0) => { const B = BOARD, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
/** a point in front of the TV scaffold (toward the pitch): d out, h up, s across */
const tp = (d: number, h: number, s = 0) => { const B = TVT, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
/** Kapil hurrying out (shot 9) and walking off with Kirmani (shot 19) */
export const kapilWalk = (t: number) => {
  if (t < 35) { const s = Math.max(0, t - (T.rushed - 0.6)); return V(0.5, 0, GATE.z - 5.5 + 2.1 * s); }
  const s = Math.max(0, t - (T.one75 - 0.9)); return V(-0.2, 0, 4.0 - 1.15 * s);
};
const walkRel = (t: number) => kapilWalk(t);
/** the four batsmen walking back to the gate (k = 0 Srikkanth .. 3 Yashpal): a column 1.4 m apart, veering aside as they near the camera */
export const procAt = (k: number, t: number) => {
  const z = GATE.z + 7.6 + 1.4 * k - 1.3 * (t - (T.then1 - 0.15)), veer = 0.9 * clamp((GATE.z + 6.5 - z) / 3);
  return V(0.05 + (k % 2 ? -0.15 : 0.15) - veer, 0, z);
};
/** Kirmani walks out to mid-pitch (shot 15) as Kapil walks up to meet him */
export const kirmaniWalk = (t: number) => V(-0.15, 0, Math.min(7.0, 4.2 + 1.5 * Math.max(0, t - (T.then2 - 0.12))));
/** the run in shot 16: Kapil from the striker's end to the other, Kirmani the other way */
export const RUN0 = T.added + 0.25, RUN1 = RUN0 + 2.2;
export const runU = (t: number) => ease(seg(t, RUN0, RUN1));
const runRel = (t: number) => V(0, 0, GUARD.z + (BEND - 1.0 - GUARD.z) * runU(t));
const meetRel = (t: number) => V(0, 0, kirmaniWalk(t).z);
export const kapilMeet = (t: number) => V(0.75 - 0.3 * seg(t, 35.5, 37.0), 0, 9.9 - 1.8 * seg(t, 35.5, 37.0));

export const SHOTS: Shot[] = [
  // 0 the hook: the little scoreboard, INDIA 9 for 4 rolling to 17 for 5; pushing in
  sh(0, T.then0 - 0.12, [[0, bp(15.5, 3.3, 0.5), bp(0, 3.45, 0)], [T.then0 - 0.12, bp(13.6, 3.35, 0.15), bp(0, 3.5, 0)]], "nevill"),
  // 1 and then came one of the greatest innings ever: low at the crease, Kapil swings, the ball climbs over the trees
  sh(T.then0 - 0.12, T.nobody - 0.15, [[T.then0 - 0.12, A(2.6, 0.5, 4.6), A(gx - 0.1, 1.2, gz - 0.2)], [T.greatest + 0.05, A(2.3, 0.55, 4.2), A(gx - 0.2, 1.4, gz + 0.3)], [T.ever, A(2.35, 0.5, 4.35), A(gx + 0.1, 1.3, gz + 0.2)], [T.nobody - 0.15, A(2.45, 0.48, 4.5), A(gx + 0.05, 1.42, gz + 0.1)]], "nevill"),
  // 2 that nobody can watch: an old TV set showing only snow; pushing in
  sh(T.nobody - 0.15, T.june - 0.15, [[T.nobody - 0.15, A(HX + 0.35, 1.05, 2.6), A(HX, 0.85, -0.6)], [T.june - 0.15, A(HX + 0.12, 0.92, 1.55), A(HX, 0.84, -0.6)]], "home"),
  // 3 June 1983, a World Cup match at a tiny ground: high over the Nevill, its trees and rhododendrons, descending
  sh(T.june - 0.15, T.tunbridge - 0.2, [[T.june - 0.15, A(-78, 92, 150), A(0, 0, 0)], [T.tunbridge - 0.2, A(-48, 46, 104), A(2, 0, 2)]], "nevill"),
  // 4 Tunbridge Wells: India v Zimbabwe: across the field to the pavilion, the batsmen at the crease, craning down
  sh(T.tunbridge - 0.2, T.gav - 0.12, [[T.tunbridge - 0.2, A(9, 9, 44), A(0, 2, -30)], [T.gav - 0.12, A(1.8, 3.6, 31), A(0, 1.0, -10)]], "nevill"),
  // 5 Gavaskar, out for zero: behind the bowler's arm; struck on the pad, the appeal, the finger
  sh(T.gav - 0.12, T.then1 - 0.12, [[T.gav - 0.12, A(-1.25, 1.75, -3.5), A(0.2, 1.0, 12)], [14.75, A(-1.05, 1.68, -3.0), A(0.1, 1.05, 12)], [15.2, A(-4.4, 1.5, 1.4), A(gx, 1.15, gz + 0.6)], [T.then1 - 0.12, A(-2.1, 1.42, 5.0), A(gx, 1.25, gz)]], "nevill"),
  // 6 Then Srikkanth. Amarnath. Patil. Yashpal: by the pavilion gate, the procession walking back toward us
  sh(T.then1 - 0.12, T.fiveDown - 0.15, [[T.then1 - 0.12, A(1.05, 1.55, GATE.z + 1.7), A(-1.1, 1.35, GATE.z + 14)], [T.fiveDown - 0.15, A(1.1, 1.58, GATE.z + 0.7), A(-1.1, 1.35, GATE.z + 13)]], "nevill"),
  // 7 Five down, for seventeen: the scoreboard again, wider, the crowd's heads below
  sh(T.fiveDown - 0.15, T.captain - 0.15, [[T.fiveDown - 0.15, bp(19.5, 3.2, -1.4), bp(0, 3.6, 0)], [T.captain - 0.15, bp(17.0, 3.35, -0.5), bp(0, 3.7, 0)]], "nevill"),
  // 8 Captain Kapil Dev was still in the shower: steam, a teammate bursts in
  sh(T.captain - 0.15, T.rushed - 0.12, [[T.captain - 0.15, A(SHW + 0.2, 1.62, 4.5), A(SHW - 0.3, 1.5, 0)], [T.rushed - 0.12, A(SHW + 0.05, 1.6, 3.9), A(SHW - 0.4, 1.5, 0)]], "dress"),
  // 9 rushed out, no time to think: down the pavilion steps and through the gate, the camera backing away ahead of him
  sh(T.rushed - 0.12, T.so - 0.12, [[T.rushed - 0.12, A(1.2, 1.5, 4.6), A(-0.1, 1.45, -1)], [T.so - 0.12, A(0.9, 1.4, 3.6), A(-0.1, 1.45, -1)]], "nevill", walkRel),
  // 10 So he attacked: from behind the bowler, Kapil waits, the bowler runs in
  sh(T.so - 0.12, T.fours - 0.15, [[T.so - 0.12, A(-2.5, 1.15, 5.6), A(gx, 1.3, gz)], [T.fours - 0.15, A(-1.75, 1.22, 4.3), A(gx, 1.38, gz)]], "nevill"),
  // 11 Fours: in front of him at short cover, low; the drive, the ball races away
  sh(T.fours - 0.15, T.sixes - 0.12, [[T.fours - 0.15, A(3.3, 0.9, 5.6), A(gx - 0.3, 1.1, gz)], [T.sixes - 0.12, A(3.0, 0.95, 5.0), A(gx - 2.5, 0.9, gz - 2.5)]], "nevill"),
  // 12 Sixes: behind the deckchairs at the boundary; the ball comes over us into the trees
  sh(T.sixes - 0.12, T.partners - 0.12, [[T.sixes - 0.12, A(-28.0, 1.95, 65.2), A(-4, 2.0, 8)], [29.6, A(-28.1, 1.9, 65.3), A(-8, 4, 18)], [T.partners - 0.12, A(-28.2, 1.85, 65.4), A(-14, 7, 30)]], "nevill"),
  // 13 Partners kept falling: behind the stumps; a partner bowled, Kapil at the far end
  sh(T.partners - 0.12, T.s78 - 0.15, [[T.partners - 0.12, A(-0.25, 1.05, -3.6), A(-0.05, 0.8, 8)], [T.s78 - 0.15, A(-0.2, 0.95, -3.0), A(-0.05, 0.75, 8)]], "nevill"),
  // 14 seventy-eight for seven... one-forty for eight: the scoreboard tiles roll
  sh(T.s78 - 0.15, T.then2 - 0.12, [[T.s78 - 0.15, bp(15.0, 3.3, 0.6), bp(0, 3.45, 0)], [T.then2 - 0.12, bp(13.2, 3.35, 0.1), bp(0, 3.5, 0)]], "nevill"),
  // 15 then with keeper Syed Kirmani: Kirmani walks out to Kapil in the middle of the pitch
  sh(T.then2 - 0.12, T.added - 0.12, [[T.then2 - 0.12, A(5.6, 1.45, 0.35), A(0.1, 1.3, 0.4)], [37.0, A(5.6, 1.45, 0.5), A(0.1, 1.3, 0.55)], [T.added - 0.12, A(5.35, 1.45, 0.55), A(0.1, 1.32, 0.55)]], "nevill", meetRel),
  // 16 he added 126, unbroken: side-on, wide; they run between the wickets
  sh(T.added - 0.12, T.inThe - 0.15, [[T.added - 0.12, A(11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [T.inThe - 0.15, A(11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "nevill", runRel),
  // 17 in the dressing room nobody dared to move; superstition: dollying along the frozen team
  sh(T.inThe - 0.15, T.srik2 - 0.15, [[T.inThe - 0.15, A(DX - 2.6, 1.45, 5.8), A(DX - 3.2, 1.1, 1.6)], [T.srik2 - 0.15, A(DX - 0.6, 1.4, 5.4), A(DX - 1.0, 1.1, 1.6)]], "dress"),
  // 18 Srikkanth wasn't even allowed to get up
  sh(T.srik2 - 0.15, T.one75 - 0.12, [[T.srik2 - 0.15, A(DX + 1.7, 1.35, 5.6), A(DX + 0.95, 1.18, 1.6)], [T.one75 - 0.12, A(DX + 1.55, 1.33, 5.1), A(DX + 0.95, 1.2, 1.6)]], "dress"),
  // 19 175 not out: walking off, bat raised, the crowd up
  sh(T.one75 - 0.12, T.sixteen - 0.12, [[T.one75 - 0.12, A(1.4, 1.35, -4.4), A(-0.2, 1.6, 0)], [T.sixteen - 0.12, A(1.2, 1.3, -4.0), A(-0.2, 1.7, 0)]], "nevill", walkRel),
  // 20 sixteen fours, six sixes: high over the pitch, the wagon wheel
  sh(T.sixteen - 0.12, T.highest - 0.12, [[T.sixteen - 0.12, A(6, 46, 40), A(0, 0, 6)], [T.highest - 0.12, A(4, 52, 44), A(0, 0, 4)]], "nevill"),
  // 21 the highest score in one-day cricket, at the time: two giant bats
  sh(T.highest - 0.12, T.india2 - 0.12, [[T.highest - 0.12, A(CX + 0.5, 2.4, CZ + 17.5), A(CX + 0.5, 4.4, CZ)], [T.india2 - 0.12, A(CX + 0.5, 3.0, CZ + 19.5), A(CX + 0.5, 4.7, CZ)]], "nevill"),
  // 22 India won by thirty-one runs: the fielders celebrate in the middle
  sh(T.india2 - 0.12, T.week - 0.15, [[T.india2 - 0.12, A(5.5, 1.6, 15.5), A(0, 1.2, 9)], [T.week - 0.15, A(4.6, 1.8, 14.6), A(0, 1.4, 9)]], "nevill"),
  // 23 a week later, at Lord's, they won the World Cup: the balcony, the trophy raised
  sh(T.week - 0.15, T.but - 0.12, [[T.week - 0.15, A(LX + 1.6, 2.4, 15), A(LX, 6.6, 0)], [57.3, A(LX + 0.7, 6.9, 9.6), A(LX, 7.4, 0.8)], [T.but - 0.12, A(LX + 0.6, 7.0, 8.9), A(LX, 7.45, 0.8)]], "lords"),
  // 24 but here's the twist: back at the Nevill, the TV scaffold, empty
  sh(T.but - 0.12, T.match2 - 0.12, [[T.but - 0.12, tp(13, 2.0, 2.5), A(TVT.x, 4.0, TVT.z)], [T.match2 - 0.12, tp(11.5, 2.2, 1.8), A(TVT.x, 4.1, TVT.z)]], "nevill"),
  // 25 the match was never shown on TV: the TV set in the living room, snow
  sh(T.match2 - 0.12, T.bbc - 0.15, [[T.match2 - 0.12, A(HX - 1.6, 1.25, 3.4), A(HX, 0.85, -0.6)], [T.bbc - 0.15, A(HX - 0.9, 1.1, 2.5), A(HX, 0.85, -0.6)]], "home"),
  // 26 the BBC wasn't filming that day, reportedly because of a strike: up on the scaffold, the camera under its sheet
  sh(T.bbc - 0.15, T.so2 - 0.15, [[T.bbc - 0.15, tp(6.0, TV_H + 1.9, -2.2), A(TVT.x, TV_H + 1.25, TVT.z)], [64.5, tp(5.4, TV_H + 1.75, 0), A(TVT.x, TV_H + 1.25, TVT.z)], [T.so2 - 0.15, tp(4.6, TV_H + 1.6, 1.6), A(TVT.x, TV_H + 1.25, TVT.z)]], "nevill"),
  // 27 lives only in the memories of the people who were there: among the deckchairs, the six again
  sh(T.so2 - 0.15, T.follow - 0.15, [[T.so2 - 0.15, A(-33.9, 1.35, 62.2), A(-4, 1.6, 8)], [68.1, A(-33.7, 1.38, 62.0), A(-4, 2.2, 8)], [68.9, A(-33.5, 1.4, 61.8), A(-12, 8, 26)], [69.8, A(-33.4, 1.42, 61.7), A(-14, 5, 30)], [T.follow - 0.15, A(-33.3, 1.45, 61.6), A(-6, 1.8, 10)]], "nevill"),
  // 28 crane up over the Nevill
  sh(T.follow - 0.15, DUR + 0.1, [[T.follow - 0.15, A(3, 2.2, -38), A(0, 1.5, 0)], [DUR, A(16, 40, -60), A(0, 0, 8)]], "nevill"),
];
export const KICKS: [number, number][] = [[0.02, 0.4], [T.greatest, 0.45], [14.55, 0.3], [28.47, 0.4], [31.02, 0.45], [T.cup, 0.3]];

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
  if (shot.rel) { const o = shot.rel(t); pos.add(o); look.add(o); }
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
  // a handheld breath on the walking and crowd shots
  const idx = SHOTS.indexOf(shot);
  if (idx === 9 || idx === 19 || idx === 27 || idx === 12) { pos.y += 0.015 * Math.sin(t * 2.6); pos.x += 0.012 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  return { pos, look, cInf, roll, flash: 0, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["seventeen", "five", "greatest", "nobody", "watch", "june", "nineteen", "eighty-three", "world", "cup", "tiny", "tunbridge", "wells", "india", "zimbabwe",
  "gavaskar", "zero", "srikkanth", "amarnath", "patil", "yashpal", "captain", "kapil", "dev", "shower", "rushed", "attacked", "fours", "sixes", "falling",
  "seventy-eight", "seven", "one-forty", "eight", "kirmani", "syed", "hundred", "twenty-six", "unbroken", "nobody", "move", "superstition", "allowed",
  "seventy-five", "not", "out", "sixteen", "six", "highest", "one-day", "won", "thirty-one", "lord's", "twist", "never", "tv", "bbc", "strike", "memories", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”,:?!…]+$/g, "").replace(/\.$/, "").replace(/["”!,:?…]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase().replace(/[,.]/g, "")) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}

// ---------------- on-screen titles (DOM, over the picture; the caption sits at 64% down) ----------------
export type Hud = { text: string; top: number; scale: number; size: number; style: "pill" | "title" | "chip" };
/** India's score at the procession: after Srikkanth 6/2, Amarnath 6/3, Patil 9/4, Yashpal 17/5 */
export const FALLS: [number, string][] = [[T.srik, "6 / 2"], [T.amar, "6 / 3"], [T.patil, "9 / 4"], [T.yash, "17 / 5"]];
export function hudAt(t: number): Hud[] {
  const out: Hud[] = [];
  const pop = (t0: number) => back(seg(t, t0, t0 + 0.3));
  const pill = (a: number, b: number, text: string, size: number, top = 0.08) => { if (inT(t, a - 0.05, b)) out.push({ text, top, scale: pop(a - 0.05), size, style: "pill" }); };
  const small = (s: string) => `<span style='font-size:.55em'>${s}</span>`;
  if (t < T.then0 - 0.12) out.push({ text: `INDIA<br>17 FOR 5`, top: 0.06, scale: back(seg(t, -0.12, 0.2)), size: 0.12, style: "title" });
  pill(T.nobody, T.june - 0.15, "NO TV FOOTAGE", 0.1);
  pill(T.june, T.wc - 0.05, "JUNE 1983", 0.11);
  pill(T.wc, T.tunbridge - 0.2, "WORLD CUP", 0.11);
  pill(T.tunbridge, T.india0 - 0.05, `TUNBRIDGE WELLS<br>${small("ENGLAND")}`, 0.095);
  pill(T.india0, T.gav - 0.12, "INDIA v ZIMBABWE", 0.085);
  pill(T.gav, T.then1 - 0.12, `GAVASKAR<br>${small("OUT FOR 0")}`, 0.1);
  { const k = FALLS.filter(([a]) => t >= a - 0.05).length; if (inT(t, FALLS[0][0] - 0.05, T.fiveDown - 0.15)) out.push({ text: `INDIA ${FALLS[k - 1][1]}`, top: 0.08, scale: pop(FALLS[k - 1][0] - 0.05), size: 0.1, style: "pill" }); }
  pill(T.fiveDown, T.captain - 0.15, "17 FOR 5", 0.13);
  pill(T.kapil, T.rushed - 0.12, `KAPIL DEV<br>${small("INDIA CAPTAIN")}`, 0.1);
  pill(T.noTime, T.so - 0.12, "NO TIME TO THINK", 0.085);
  pill(T.fours, T.sixes - 0.12, "FOUR!", 0.13);
  pill(T.sixes, T.partners - 0.12, "SIX!", 0.13);
  pill(T.s78, T.s140 - 0.05, "78 FOR 7", 0.12);
  pill(T.s140, T.then2 - 0.12, "140 FOR 8", 0.12);
  pill(T.syed, T.added - 0.12, `SYED KIRMANI<br>${small("WICKETKEEPER")}`, 0.1);
  if (inT(t, T.added - 0.05, T.inThe - 0.15)) {
    const n = Math.round(126 * ease(seg(t, T.added, T.n26 + 0.4)));
    out.push({ text: t > T.unbroken - 0.05 ? `+126<br>${small("UNBROKEN")}` : `+${n}`, top: 0.07, scale: pop(T.added - 0.05) * (t > T.unbroken - 0.05 ? 0.92 + 0.08 * pop(T.unbroken - 0.05) : 1), size: 0.13, style: "pill" });
  }
  pill(T.superst, T.srik2 - 0.15, "SUPERSTITION", 0.1);
  pill(T.srik2, T.one75 - 0.12, `SRIKKANTH<br>${small("STAY SEATED!")}`, 0.1);
  if (inT(t, T.one75 - 0.05, T.sixteen - 0.12)) out.push({ text: `175*<br>${small("KAPIL DEV · NOT OUT")}`, top: 0.06, scale: pop(T.one75 - 0.05), size: 0.17, style: "title" });
  pill(T.sixteen, T.six - 0.05, "16 FOURS", 0.11);
  pill(T.six, T.highest - 0.12, "16 FOURS · 6 SIXES", 0.085);
  pill(T.highest, T.india2 - 0.12, `HIGHEST ODI SCORE<br>${small("AS OF 1983")}`, 0.09);
  pill(T.india2, T.week - 0.15, `INDIA WON<br>${small("BY 31 RUNS")}`, 0.11);
  pill(T.lords, T.cup - 0.05, `LORD'S<br>${small("25 JUNE 1983")}`, 0.1);
  pill(T.cup, T.but - 0.12, "WORLD CHAMPIONS", 0.09);
  pill(T.never, T.bbc - 0.15, "NEVER TELEVISED", 0.1);
  pill(T.bbc, T.reportedly - 0.05, "NO BBC CAMERAS", 0.1);
  pill(T.reportedly, T.so2 - 0.15, `NO BBC CAMERAS<br>${small("REPORTEDLY: A STRIKE")}`, 0.1);
  if (inT(t, T.memories - 0.05, 99)) out.push({ text: `KAPIL DEV 175*<br>${small("TUNBRIDGE WELLS · 1983")}`, top: 0.065, scale: pop(T.memories - 0.05), size: 0.1, style: "title" });
  return out;
}
