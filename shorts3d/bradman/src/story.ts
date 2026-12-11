// Timeline of THE DUCK THAT COST 100 (Don Bradman's last Test innings, The Oval, 14 August 1948). Every time is a word
// of the ElevenLabs narration (voice/words.json, exact word times): P("phrase") = film time that phrase starts.
// Three sets side by side along x: THE OVAL (the ground, its stands and pavilion, the gasholders, south London around
// it), a POST office with a wall of PO boxes (x = 600) and old Bradman's living room (HOME, x = -600). +y up, metres.
// The pitch runs along z: the striker's stumps at z = 0 (the pavilion end, toward -z), the bowler's at z = 20.12.
// From the bowler's end the off side of a right-hander is +x and the leg side -x.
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
  greatest: P("greatest"), needed: P("needed just"), four0: P("four runs"), and0: P("and scored"), scored: P("scored"), zero0: P("zero."),
  london: P("London,"), y1948: P("1948."), don: P("Don Bradman"), walks: P("walks out"), oval: P("Oval"), very: P("very last"), test: P("Test match."),
  most: P("Most great"), avg50: P("average about"), fifty: P("fifty"), bradmans: P("Bradman's"), over: P("over one"), hundred1: P("hundred."),
  fourMore: P("Four more"), runs2: P("more runs,", 0, 1), retires: P("retires"), exactly: P("exactly"), hundred2: P("hundred.", 1),
  crowd: P("The crowd"), rises: P("rises"), feet: P("feet."), england: P("England players"), three: P("three cheers."), cheers: P("cheers."),
  first: P("First ball,"), legspin: P("leg-spinner"), eric: P("Eric Hollies"), plays: P("plays it"), safely: P("safely."),
  second: P("Second ball"), googly: P("googly."), it: P("It spins"), spins: P("spins the"), other: P("other way,"), slips: P("slips past"), bat: P("bat"),
  andHits: P("and hits"), hits: P("hits the"), stumps: P("stumps."), bowled: P("Bowled for"), zero2: P("zero.", 1), duck1: P("duck."),
  whole: P("The whole"), ground: P("ground falls"), silent: P("silent."), australia: P("Australia won"), won: P("won so"), never: P("never batted"), again: P("again."),
  career: P("His career"), stopped: P("stopped"), n99: P("ninety-nine point"), point: P("point nine"), n9: P("nine four."), n4: P("nine four.", 0, 1),
  later: P("Bradman later"), said: P("later said", 0, 1), didnt: P("didn't even"), know: P("know he"), needed2: P("needed four", 0), today: P("Today,"), national: P("national"),
  broadcaster: P("broadcaster,"), abc: P("ABC,"), uses: P("uses the"), postal: P("postal"), po: P("P.O. Box"), d1: P("nine nine nine four.", 0, 0),
  d2: P("nine nine nine four.", 0, 1), d3: P("nine nine nine four.", 0, 2), d4: P("nine nine nine four.", 0, 3),
  many: P("Many say"), tribute: P("tribute"), him: P("him."), greatest2: P("greatest batsman ever"), famous: P("famous"), innings: P("innings"),
  duck2: P("duck.", 1), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const OVAL = { cx: 0, cz: 10, rx: 66, rz: 74 };
/** the ellipse scale of the stands: built as circles of radius r and squashed by these */
export const SX = OVAL.rx / 70, SZ = OVAL.rz / 70;
export const POST = { x: 600, z: 0 }, HOME = { x: -600, z: 0 };
export type Set = "oval" | "post" | "home";
/** the bowler's end stumps; the batsman's guard (leg side of his stumps, at the popping crease) */
export const BEND = 20.12;
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the pavilion gate, where Bradman walks out and back */
export const GATE = new THREE.Vector3(0, 0, -62.5);
/** the bar chart of giant bats on the outfield */
export const CHART = { x: -27, z: 44 };
/** the scoreboard high on the far side of the ground, facing the middle */
export const BOARD = (() => { const a = 1.2, r = 89; return { x: r * Math.sin(a) * SX, z: OVAL.cz + r * Math.cos(a) * SZ, yaw: a + Math.PI }; })();
export const HOOK_END = 2.3;

// ---------------- the three deliveries ----------------
/** release (film time), the real-time ball clock b(t) (seconds since release, slow motion where the story wants it) */
type Del = { id: number; rel: number; run0: number; b: (t: number) => number; kind: "googly" | "leg"; imp?: number; bailRate?: number };
const piece = (pts: [number, number][]) => (t: number) => {
  if (t <= pts[0][0]) return pts[0][1] + (t - pts[0][0]);
  for (let i = 0; i < pts.length - 1; i++) if (t <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (t - pts[i][0]) / (pts[i + 1][0] - pts[i][0]));
  const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]], r = (b[1] - a[1]) / (b[0] - a[0]);
  return b[1] + (t - b[0]) * r;
};
/** the ball reaches the stumps at b = 0.96 s; it pitches at 0.7 s */
export const B_PITCH = 0.7, B_STUMPS = 0.96, B_BAT1 = 0.82;
export const DELS: Del[] = [
  // the hook: the googly in the future, a flash-forward; slow motion from the stump camera on, the bails fly on "zero"
  { id: 0, rel: 3.25, run0: HOOK_END - 0.05, kind: "googly", b: piece([[3.25, 0], [3.94, 0.69], [4.58, B_STUMPS], [5.8, B_STUMPS + 0.36]]), imp: 4.58 },
  // first ball: real time, a forward defensive block, the ball dies at his feet
  { id: 1, rel: 28.9, run0: 26.05, kind: "leg", b: piece([[28.9, 0], [30.9, 2]]) },
  // second ball: the googly; the release slowed, then near real time to the bounce, then very slow past the bat into the stumps
  { id: 2, rel: 32.3, run0: 30.66, kind: "googly", b: piece([[32.3, 0], [33.0, 0.25], [33.45, B_PITCH], [35.2, 0.87], [36.55, B_STUMPS], [37.87, B_STUMPS + 0.4], [40, B_STUMPS + 2.5]]), imp: 36.55 },
];
export const delAt = (t: number) => (t < 6 ? DELS[0] : t < 30.6 ? DELS[1] : DELS[2]);
/** release point (right arm over the wicket), where each ball pitches, the googly's impact on the stumps */
const REL = new THREE.Vector3(-0.15, 2.12, 19.35);
const PITCH_G = new THREE.Vector3(0.27, 0.036, 4.5), STUMP_HIT = new THREE.Vector3(0.0, 0.4, 0.0);
const PITCH_L = new THREE.Vector3(-0.1, 0.036, 3.9), BAT_HIT = new THREE.Vector3(-0.08, 0.2, 1.78);
export const PATH = { REL, PITCH_G, STUMP_HIT, PITCH_L };
/** the ball at real ball-time b of a delivery */
export function ballPos(b: number, kind: "googly" | "leg"): THREE.Vector3 {
  const P0 = kind === "googly" ? PITCH_G : PITCH_L;
  if (b < B_PITCH) {
    const s = Math.max(0, b) / B_PITCH;
    return REL.clone().lerp(P0, s).add(new THREE.Vector3(0.08 * Math.sin(Math.PI * s), 0.62 * 4 * s * (1 - s), 0));
  }
  if (kind === "googly") {
    if (b < B_STUMPS) {
      const s = (b - B_PITCH) / (B_STUMPS - B_PITCH);
      return new THREE.Vector3(P0.x + (STUMP_HIT.x - P0.x) * Math.pow(s, 1.5), 0.036 + 0.76 * s - 0.4 * s * s, lerp(P0.z, STUMP_HIT.z, s));
    }
    const a = b - B_STUMPS;
    return new THREE.Vector3(STUMP_HIT.x - 0.4 * a, Math.max(0.036, 0.4 + 0.9 * a - 4.9 * a * a), STUMP_HIT.z - 2.2 * a / (1 + 0.6 * a));
  }
  if (b < B_BAT1) { const s = (b - B_PITCH) / (B_BAT1 - B_PITCH); return new THREE.Vector3(lerp(P0.x, BAT_HIT.x, s), 0.036 + 0.3 * s - 0.136 * s * s, lerp(P0.z, BAT_HIT.z, s)); }
  const a = b - B_BAT1; // a dead bat: it drops off the face and trickles back down the pitch
  return new THREE.Vector3(BAT_HIT.x + 0.05 * a, Math.max(0.036, 0.2 - 4.9 * a * a), BAT_HIT.z + 0.55 * (1 - Math.exp(-1.6 * a)));
}
/** the ball now: position, visible, its spin angle */
export function ballAt(t: number) {
  const D = delAt(t), b = D.b(t);
  const vis = b >= -0.02 && (D.id !== 0 || t < 5.75) && (D.id !== 1 || t < 30.6) && (D.id !== 2 || t < 40.6);
  return { pos: ballPos(b, D.kind), vis: vis && b >= 0, inHand: b < 0, b, spin: b * 34, D };
}
/** the stumps: seconds since the ball hit them (slow motion like the ball), or -1 while they stand */
export function stumpsAt(t: number) {
  if (inT(t, 4.58, 5.8)) return (t - 4.58) * 0.32;
  if (t >= 36.55) return t < 37.87 ? (t - 36.55) * 0.3 : 0.396 + (t - 37.87) * 0.9;
  return -1;
}
/** the bowler: on his run-up, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through), walking back */
export function bowlerAt(t: number) {
  const D = delAt(t);
  const tr = D.rel, run = tr - D.run0;
  if (t < D.run0) return null;
  // run in along x = -0.55 from z ~ 27, the delivery stride over the last 0.55 s (slowed for the googly's release)
  const slow = D.id === 2 ? 2.2 : 1;
  const z0 = 27.4, zr = 19.7, stride = 0.55 * slow;
  const u = clamp((t - D.run0) / Math.max(0.01, run - stride));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65);
  let arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { const f = D.id === 2 ? 0.9 : 0.4; arm = 0.6 + 0.4 * eout(seg(t, tr, tr + f)); z = zr - 1.6 * eout(seg(t, tr, tr + 1.3 * slow)); }
  return { pos: new THREE.Vector3(-0.55, 0, z), arm, running: t < tr - stride, phase: (t - D.run0) * 1.9 };
}

// ---------------- Bradman ----------------
/** where Bradman is: walking out, at the crease, walking back; his bat (0 stance .. 1 backlift .. 2 forward block) */
export function bradAt(t: number) {
  const WALK = 1.25;
  if (inT(t, 5.6, 12.4)) { const z = GATE.z + 0.5 + WALK * Math.max(0, t - 7.4); return { pos: new THREE.Vector3(0.6, 0, z), walk: true, dir: 0, bat: -1 }; }
  if (t >= T.australia - 0.15 && t < T.career) { const s = t - (T.australia - 0.15); return { pos: new THREE.Vector3(lerp(GUARD.x, 0, seg(s, 0, 6)), 0, GUARD.z - 0.3 - WALK * s), walk: true, dir: Math.PI, bat: -1 }; }
  if (t >= T.greatest2 - 0.2) { const s = t - (T.greatest2 - 0.2); return { pos: new THREE.Vector3(1.3, 0, -50.5 - WALK * 0.9 * s), walk: true, dir: Math.PI, bat: -1 }; }
  // at the crease
  const D = delAt(t), tr = D.rel;
  let bat = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < tr - 0.6 ? 1 : 0); // tapping the bat
  let fwd = 0;
  if (D.id === 0 && t > tr - 0.3) { bat = t < tr + 0.3 ? ease(seg(t, tr - 0.3, tr + 0.3)) : 1 + ease(seg(t, tr + 0.35, 3.98)); fwd = ease(seg(t, tr + 0.35, 3.98)); }
  if (D.id === 1 && t > tr - 0.3) { bat = t < tr + 0.3 ? ease(seg(t, tr - 0.3, tr + 0.3)) : 1 + ease(seg(t, tr + 0.3, tr + 0.75)); fwd = ease(seg(t, tr + 0.3, tr + 0.75)); if (t > T.safely + 0.5) { const r = ease(seg(t, T.safely + 0.5, T.safely + 1.2)); bat = 2 - 2 * r; fwd *= 1 - r; } }
  if (D.id === 2 && t > tr - 0.35) { bat = t < tr + 0.25 ? ease(seg(t, tr - 0.35, tr + 0.25)) : 1 + ease(seg(t, 33.3, 35.1)); fwd = ease(seg(t, 33.3, 35.1)); }
  return { pos: GUARD.clone().add(new THREE.Vector3(0, 0, 0.55 * fwd)), walk: false, dir: 0, bat };
}

// ---------------- moods ----------------
export type Mood = "oval" | "post" | "home";
export const setMood = (set: string): Mood => (set === "post" ? "post" : set === "home" ? "home" : "oval");
export const moodAt = (t: number): Mood => setMood(SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "oval");

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number };
type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose; rel?: (t: number) => THREE.Vector3 };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, rel?: (t: number) => THREE.Vector3): Shot =>
  ({ t0, t1, set, rel, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const gx = GUARD.x, gz = GUARD.z, PX = POST.x, HX = HOME.x, CX = CHART.x, CZ = CHART.z;
const bradRel = (t: number) => bradAt(t).pos.clone();
const B2 = BOARD;
/** a point in front of the scoreboard: d metres out from its face, h up, s along it */
const bp = (d: number, h: number, s = 0) => { const nx = Math.sin(B2.yaw), nz = Math.cos(B2.yaw), ax = Math.cos(B2.yaw), az = -Math.sin(B2.yaw); return A(B2.x + nx * d + ax * s, h, B2.z + nz * d + az * s); };

export const SHOTS: Shot[] = [
  // 0 the hook: low on Bradman at the crease, the pavilion and the gasholder behind him; pushing in
  sh(0, HOOK_END, [[0, A(2.2, 0.55, 7.8), A(gx - 0.2, 1.35, gz - 1.5)], [HOOK_END, A(1.15, 0.85, 4.7), A(gx - 0.1, 1.3, gz - 0.6)]], "oval"),
  // 1 "needed just four runs": over the bowler's shoulder as he runs in, down the pitch at Bradman
  sh(HOOK_END, T.and0 - 0.1, [[HOOK_END, A(-1.35, 2.05, 30.2), A(-0.2, 0.75, 1.2)], [T.and0 - 0.1, A(-1.0, 1.85, 25.6), A(-0.2, 0.8, 1.2)]], "oval"),
  // 2 "and scored zero": the stump camera, slow motion; the ball hits, the bails fly on "zero"
  sh(T.and0 - 0.1, T.london - 0.15, [[T.and0 - 0.1, A(1.35, 0.3, 1.25), A(-0.05, 0.42, -0.1)], [T.london - 0.15, A(1.2, 0.34, 1.05), A(-0.05, 0.48, -0.2)]], "oval"),
  // 3 London, 1948: over The Oval, the gasholders, south London; descending
  sh(T.london - 0.15, T.don - 0.12, [[T.london - 0.15, A(95, 120, 175), A(-10, 0, -20)], [T.don - 0.12, A(62, 62, 128), A(-6, 0, -18)]], "oval"),
  // 4 Don Bradman walks out: backing away in front of him, the pavilion and its members behind
  sh(T.don - 0.12, T.most - 0.15, [[T.don - 0.12, A(1.6, 1.45, 5.2), A(-0.2, 1.4, -1)], [T.very, A(1.4, 1.45, 4.3), A(-0.2, 1.4, -1)], [T.most - 0.15, A(0.9, 1.4, 3.6), A(-0.2, 1.45, -1)]], "oval", bradRel),
  // 5 averages as giant bats: about fifty for the greats... and then Bradman's, twice as tall
  sh(T.most - 0.15, T.fourMore - 0.15, [[T.most - 0.15, A(CX - 2.1, 1.8, CZ + 18), A(CX - 2.1, 3.0, CZ)], [T.bradmans - 0.3, A(CX - 1.2, 2.5, CZ + 20), A(CX - 1.0, 3.8, CZ)], [T.hundred1, A(CX - 0.6, 4.2, CZ + 25), A(CX - 0.5, 5.6, CZ)], [T.fourMore - 0.15, A(CX - 0.5, 4.6, CZ + 26), A(CX - 0.4, 5.9, CZ)]], "oval"),
  // 6 four more runs and he retires on exactly 100: the scoreboard
  sh(T.fourMore - 0.15, T.crowd - 0.12, [[T.fourMore - 0.15, bp(23, 12.0, 0.8), bp(0, 11.7, 0)], [T.crowd - 0.12, bp(21, 12.0, 0.2), bp(0, 11.9, 0)]], "oval"),
  // 7 the crowd rises to its feet: across the outfield at the terraces
  sh(T.crowd - 0.12, T.england - 0.22, [[T.crowd - 0.12, A(-44, 2.2, 52), A(-62, 5.5, 72)], [T.england - 0.22, A(-46, 2.6, 54.5), A(-62, 6.0, 72)]], "oval"),
  // 8 three cheers from the England players, gathered round him at the crease
  sh(T.england - 0.22, T.first - 0.15, [[T.england - 0.22, A(5.6, 2.1, 7.4), A(gx - 0.4, 1.3, gz + 0.4)], [T.first - 0.15, A(4.6, 1.9, 6.4), A(gx - 0.3, 1.35, gz + 0.3)]], "oval"),
  // 9 first ball: the classic view from behind the bowler; it is blocked; pushing in
  sh(T.first - 0.15, T.second - 0.15, [[T.first - 0.15, A(0.35, 3.3, 30.5), A(-0.1, 0.7, 2.0)], [28.6, A(0.3, 3.0, 28.0), A(-0.15, 0.75, 1.8)], [T.second - 0.15, A(0.15, 2.0, 12.5), A(-0.2, 0.9, 1.6)]], "oval"),
  // 10 second ball... a googly: close on the bowler's hand at the release, slowed
  sh(T.second - 0.15, T.it - 0.1, [[T.second - 0.15, A(2.4, 1.75, 16.2), A(-0.5, 1.8, 20.5)], [32.0, A(1.75, 1.9, 17.1), A(-0.4, 2.0, 19.9)], [T.it - 0.1, A(1.55, 2.0, 17.4), A(-0.3, 1.9, 19.2)]], "oval"),
  // 11 it spins the other way, past his bat: high behind the bowler's arm, the leg-break that wasn't drawn on the pitch
  sh(T.it - 0.1, T.andHits - 0.15, [[T.it - 0.1, A(0.6, 7.2, 13.5), A(0.0, 0.0, 2.6)], [34.6, A(0.45, 4.4, 8.6), A(-0.05, 0.2, 1.6)], [T.andHits - 0.15, A(0.4, 2.6, 5.6), A(-0.1, 0.4, 0.9)]], "oval"),
  // 12 ...and hits the stumps: the stump camera again, slow motion
  sh(T.andHits - 0.15, T.bowled - 0.1, [[T.andHits - 0.15, A(1.45, 0.36, 0.95), A(-0.05, 0.45, -0.15)], [T.bowled - 0.1, A(1.25, 0.4, 0.75), A(-0.05, 0.55, -0.3)]], "oval"),
  // 13 bowled for zero... a duck: behind the broken stumps, Bradman looks back at them; the duck pops up
  sh(T.bowled - 0.1, T.whole - 0.1, [[T.bowled - 0.1, A(0.85, 0.95, -2.5), A(gx - 0.1, 1.2, gz + 0.6)], [T.duck1 - 0.4, A(0.75, 0.9, -2.2), A(gx - 0.05, 1.0, gz + 0.5)], [T.whole - 0.1, A(0.7, 0.85, -2.0), A(gx, 0.8, gz + 0.6)]], "oval"),
  // 14 the whole ground falls silent: high and wide, still
  sh(T.whole - 0.1, T.australia - 0.12, [[T.whole - 0.1, A(26, 34, 70), A(-2, 0, -14)], [T.australia - 0.12, A(23, 31, 64), A(-2, 0, -14)]], "oval"),
  // 15 Australia won so easily he never batted in a Test again: behind him, walking back to the pavilion
  sh(T.australia - 0.12, T.career - 0.12, [[T.australia - 0.12, A(0.75, 1.75, 6.2), A(0.1, 1.0, -10)], [T.career - 0.12, A(0.6, 1.8, 5.3), A(0.1, 1.1, -10)]], "oval", bradRel),
  // 16 his career average stopped at 99.94: the scoreboard rolls back
  sh(T.career - 0.12, T.later - 0.15, [[T.career - 0.12, bp(23, 12.2, -0.8), bp(0, 11.8, 0)], [T.later - 0.15, bp(21, 12.1, -0.2), bp(0, 11.9, 0)]], "oval"),
  // 17 Bradman later said he didn't even know: old Bradman in his armchair
  sh(T.later - 0.15, T.today - 0.12, [[T.later - 0.15, A(HX + 1.6, 1.5, 5.0), A(HX + 0.1, 1.0, -0.2)], [T.today - 0.12, A(HX + 1.05, 1.42, 4.0), A(HX + 0.05, 1.05, -0.2)]], "home"),
  // 18 today, Australia's national broadcaster, the ABC: a letter on the post-office counter
  sh(T.today - 0.12, T.uses - 0.15, [[T.today - 0.12, A(PX - 4.36, 1.72, 1.58), A(PX - 4.26, 1.03, 0.93)], [T.uses - 0.15, A(PX - 4.3, 1.62, 1.4), A(PX - 4.25, 1.03, 0.92)]], "post"),
  // 19 uses the postal address PO Box 9994: gliding along the wall of boxes to 9994
  sh(T.uses - 0.15, T.many - 0.15, [[T.uses - 0.15, A(PX - 2.6, 1.6, 1.6), A(PX - 2.6, 1.55, -0.5)], [T.po, A(PX - 1.0, 1.55, 1.4), A(PX - 1.0, 1.5, -0.5)], [T.d1, A(PX - 0.25, 1.5, 1.15), A(PX - 0.15, 1.5, -0.5)], [T.many - 0.15, A(PX - 0.05, 1.5, 0.95), A(PX, 1.5, -0.5)]], "post"),
  // 20 many say it's a tribute: box 9994 opens; its number becomes 99.94
  sh(T.many - 0.15, T.greatest2 - 0.15, [[T.many - 0.15, A(PX - 0.01, 1.49, 0.95), A(PX - 0.03, 1.47, -0.5)], [T.greatest2 - 0.15, A(PX - 0.02, 1.48, 0.72), A(PX - 0.03, 1.47, -0.5)]], "post"),
  // 21 the greatest batsman ever... and his most famous innings is a duck: walking off, the duck at his heels
  sh(T.greatest2 - 0.15, T.follow - 0.15, [[T.greatest2 - 0.15, A(2.4, 1.0, -4.2), A(-0.2, 0.9, 0.6)], [T.follow - 0.15, A(1.9, 1.15, -3.8), A(-0.3, 1.0, 0.4)]], "oval", bradRel),
  // 22 crane up over The Oval
  sh(T.follow - 0.15, DUR + 0.1, [[T.follow - 0.15, A(2.6, 2.0, -48.5), A(0.8, 1.2, -60)], [DUR, A(7, 24, -24), A(0, 5, -78)]], "oval"),
];
export const KICKS: [number, number][] = [[0.02, 0.5], [4.58, 0.45], [36.55, 0.55], [T.duck1, 0.3], [T.n4, 0.3]];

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
  // a handheld breath on the walking shots
  const idx = SHOTS.indexOf(shot);
  if (idx === 4 || idx === 15 || idx === 21) { pos.y += 0.015 * Math.sin(t * 2.6); pos.x += 0.012 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  return { pos, look, cInf, roll, flash: 0, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["greatest", "four", "zero", "london", "1948", "bradman", "oval", "last", "fifty", "bradman's", "hundred", "exactly", "crowd",
  "feet", "england", "three", "cheers", "leg-spinner", "eric", "hollies", "safely", "googly", "other", "way", "bat", "stumps", "bowled", "duck",
  "silent", "won", "never", "ninety-nine", "point", "nine", "didn't", "abc", "box", "tribute", "famous", "innings", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”,:?!…]+$/g, "").replace(/\.$/, "").replace(/["”!,:?…]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase().replace(/[,.]/g, "")) || HOT.has(clean.toLowerCase()) };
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
  const pill = (a: number, b: number, text: string, size: number, top = 0.08) => { if (inT(t, a - 0.05, b)) out.push({ text, top, scale: pop(a - 0.05), size, style: "pill" }); };
  const small = (s: string) => `<span style='font-size:.55em'>${s}</span>`;
  if (t < HOOK_END) out.push({ text: "THE GREATEST<br>BATSMAN EVER", top: 0.07, scale: back(seg(t, -0.12, 0.2)), size: 0.105, style: "title" });
  pill(T.needed, T.and0 - 0.1, "NEEDS JUST 4 RUNS", 0.085);
  pill(T.zero0 - 0.05, T.london - 0.15, "SCORE: 0", 0.12);
  pill(T.london, T.don - 0.12, "LONDON · 1948", 0.1);
  pill(T.don, T.very - 0.1, `DON BRADMAN<br>${small("AUSTRALIA")}`, 0.1);
  pill(T.very, T.most - 0.15, "HIS LAST TEST MATCH", 0.08);
  pill(T.most, T.fourMore - 0.15, "TEST BATTING AVERAGE", 0.075);
  pill(T.fourMore, T.exactly - 0.05, "+ 4 RUNS…", 0.1);
  pill(T.exactly, T.crowd - 0.12, "= AVERAGE 100", 0.1);
  pill(T.three, T.first - 0.15, "THREE CHEERS!", 0.1);
  pill(T.legspin, T.second - 0.15, `ERIC HOLLIES<br>${small("ENGLAND · LEG-SPINNER")}`, 0.095);
  pill(T.googly - 0.05, T.it - 0.1, "THE GOOGLY", 0.1);
  pill(T.bowled, T.duck1 - 0.05, "BOWLED FOR 0", 0.1);
  pill(T.duck1, T.whole - 0.1, "A DUCK", 0.11);
  pill(T.won, T.never - 0.05, `AUSTRALIA WON<br>${small("BY AN INNINGS")}`, 0.095);
  pill(T.never, T.career - 0.12, `HE NEVER BATTED<br>${small("IN A TEST AGAIN")}`, 0.085);
  pill(T.career, T.n4 - 0.05, "CAREER AVERAGE", 0.085);
  if (inT(t, T.n4 - 0.05, T.later - 0.15)) out.push({ text: "99.94", top: 0.07, scale: pop(T.n4 - 0.05), size: 0.2, style: "title" });
  pill(T.said, T.today - 0.12, `“…NEITHER WAS I AWARE…<br>THAT I WANTED FOUR RUNS…”<br>${small("DON BRADMAN")}`, 0.058);
  pill(T.national - 0.05, T.uses - 0.15, `THE ABC<br>${small("AUSTRALIA'S NATIONAL<br>BROADCASTER")}`, 0.1);
  if (inT(t, T.po - 0.05, T.many - 0.15)) {
    const digits = [T.d1, T.d2, T.d3, T.d4].filter((x) => t >= x - 0.03).length, num = "9994".slice(0, digits);
    out.push({ text: `P.O. BOX ${num}${"<span style='opacity:.25'>" + "····".slice(digits) + "</span>"}`, top: 0.08, scale: pop(T.po - 0.05), size: 0.1, style: "pill" });
  }
  pill(T.tribute, T.greatest2 - 0.15, "9994 → 99.94", 0.11);
  if (inT(t, T.greatest2 - 0.15, 99)) out.push({ text: `DON BRADMAN<br>${small("TEST AVERAGE 99.94")}`, top: 0.065, scale: pop(T.greatest2 - 0.15), size: 0.11, style: "title" });
  return out;
}
