// Timeline of THE CALL BACK (the Golden Jubilee Test, Bombay, February 1980: India's captain Gundappa Viswanath
// withdraws the appeal against England's Bob Taylor; Taylor and Ian Botham add 171 and England win by ten wickets).
// Every time is a word of the ElevenLabs narration (voice/words.json, exact word times): P("phrase") = film time that
// phrase starts.
// Two sets side by side along x: BOMBAY (a two-tier bowl by the sea, packed with fans, a big scoreboard; afternoon
// and late afternoon) and a TV STUDIO (x = 600: a desk in front of a video wall, "years later").
// +y up, metres. The pitch runs along z: the striker's stumps at z = 0, the bowler's at z = 20.12.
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
export const NF = Math.ceil(DUR * FPS);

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
  umpire: P("umpire"), out0: P("out."), indias: P("India's", 0), captain0: P("captain", 0), come: P("come"), back: P("back."),
  bombay: P("Bombay,"), feb: P("February"), y1980: P("1980."), the1: P("The Golden"), golden: P("Golden"), fifty: P("fifty"), cricket: P("cricket."),
  india: P("India made"), n242: P("242."), england: P("England crashed"), crashed: P("crashed"), n58: P("58"), n5: P("5."),
  then: P("Then Ian"), botham: P("Botham", 0), wk: P("wicketkeeper"), bob: P("Bob"), dug: P("dug"),
  they: P("They added"), added: P("added"), n85: P("85."),
  kapil: P("Kapil"), ran: P("ran"), the2: P("The ball"), ball: P("ball"), keeper: P("keeper."),
  appeal: P("Appeal!"), the3: P("The finger"), finger: P("finger"), up: P("up."),
  but: P("But Taylor"), sure: P("sure"), notT: P("not"), touched: P("touched"),
  at: P("At slip"), slip: P("slip"), indias2: P("India's", 1), gundappa: P("Gundappa"), vis: P("Viswanath."),
  he: P("He believed"), believed: P("believed"), so: P("So he"), walked: P("walked"), umpire2: P("umpire", 1), and1: P("and withdrew"), withdrew: P("withdrew"), appeal2: P("appeal.", 1),
  the4: P("The decision"), reversed: P("reversed."), taylor3: P("Taylor stayed."), stayed: P("stayed."),
  their: P("Their"), stand: P("stand"), n171: P("171."), botham2: P("Botham made"), n114: P("114,"),
  and2: P("and took"), n13: P("13"), wickets1: P("wickets", 0), england2: P("England won"), won: P("won by"), ten: P("ten"),
  vishys: P("Vishy's"), kindness: P("kindness"), cost: P("cost"), test: P("Test.", 1),
  years: P("Years later,"), regrets: P("regrets."), as: P("As captain,"), right: P("right."),
  some1: P("Some matches"), scoreboard: P("scoreboard."), some2: P("Some are"), heart: P("heart."), follow: P("Follow for"),
};

// ---------------- the places ----------------
/** the ground: the boundary rope an ellipse of base radius 60 stretched by SX, SZ round the middle of the pitch */
export const WK = { cx: 0, cz: 10, rx: 61, rz: 65 };
export const SX = WK.rx / 60, SZ = WK.rz / 60;
/** a point round the ground at base radius r, angle a (x = r sin a, z = r cos a); a = 0 is behind the bowler */
export const around = (r: number, a: number) => new THREE.Vector3(WK.cx + r * Math.sin(a) * SX, 0, WK.cz + r * Math.cos(a) * SZ);
/** the stands: the height of the seating at base radius r (the lower tier 66..90, a walkway, the upper tier 93..116) */
export const standY = (r: number) => (r < 66 ? 0 : r <= 90 ? 1.6 + (r - 66) * 0.42 : r < 93 ? 12.0 : r <= 116 ? 14.8 + (r - 93) * 0.6 : 28.6);
export const STUDIO = { x: 600, z: 0 };
export type Set = "day" | "late" | "night" | "nz" | "studio";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the players' tunnel in the pavilion stand (behind the striker) and the gate on the rope before it */
export const TUNNEL_A = Math.PI + 0.25;
export const GATE = (() => { const a = TUNNEL_A; return new THREE.Vector3(WK.cx + 60.5 * Math.sin(a) * (WK.rx / 60), 0, WK.cz + 60.5 * Math.cos(a) * (WK.rz / 60)); })();
/** the big scoreboard on the stand on the off side, beyond the bowler */
export const SCREEN = (() => { const a = 0.62, p = around(112, a); return { x: p.x, z: p.z, y: 33, yaw: Math.atan2(WK.cx - p.x, WK.cz - p.z), a }; })();
/** the keeper (standing back), first slip (Viswanath), the bowler's-end umpire */
export const KEEP = new THREE.Vector3(0.35, 0, -12.5);
export const SLIP = new THREE.Vector3(1.75, 0, -12.3);
export const UMP = new THREE.Vector3(0.9, 0, BEND + 1.7);
/** the rack of Botham's 13 wickets on the outfield (off side, in front of the far stand) */
export const STK = new THREE.Vector3(14, 0, 36);
/** the hook: Taylor walking off toward the keeper and slip, head down */
export const hookWalk = (t: number) => new THREE.Vector3(-0.1, 0, -2.4 - 1.15 * Math.min(t, T.back + 0.1));
/** Viswanath walking up the pitch to the umpire (shot 15), the camera following */
export const VW0 = new THREE.Vector3(1.15, 0, 13.0);
export const vishyWalk = (t: number) => VW0.clone().add(new THREE.Vector3(0.05, 0, 1.45 * Math.max(0, t - (T.so - 0.12))));
/** Viswanath walking off at the end of the Test (shot 23), toward the pavilion gate */
export const WALK0 = new THREE.Vector3(-0.6, 0, 6.5);
export const vzWalk = (t: number) => { const d = GATE.clone().sub(WALK0).setY(0).normalize(); return WALK0.clone().addScaledVector(d, 1.1 * Math.max(0, t - (T.vishys - 0.6))); };
const vzWalkRel = (t: number) => vzWalk(t).sub(WALK0);
const vishyRel = (t: number) => vishyWalk(t).sub(VW0);

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const REL = V(-0.15, 2.12, 19.35), PITCH = V(0.05, 0.036, 5.2);
const AT_BAT = V(-0.12, 0.5, 1.8), PAST = V(0.12, 0.66, 0.9);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bat" | "edge"; run: number; who: string };
/** Kapil Dev to Taylor: the ball flies past the bat to the keeper */
export const DELS: Del[] = [
  { rel: 21.95, hit: 22.38, to: PAST, kind: "edge", run: 2.0, who: "kapil" },
];
export const delAt = (_t: number) => DELS[0];
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
/** the keeper's gloves */
export const GLOVES = V(KEEP.x - 0.05, 0.78, KEEP.z + 0.45);
type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const HITS: Hit[] = [
  { t0: 22.38, t1: 22.86, from: PAST, to: GLOVES, h: 0.12 },                                          // into the keeper's gloves
];
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) return { pos: arcTo(h.from, h.to, h.h, seg(t, h.t0, h.t1)), vis: true, spin: t * 24 };
  if (inT(t, HITS[0].t1, T.appeal + 0.6)) return { pos: GLOVES.clone(), vis: true, spin: 0 };     // held in the gloves
  const D = DELS[0];
  if (t >= D.rel && t < D.hit) {
    const s = seg(t, D.rel, D.hit), sp = 0.72;
    if (s < sp) { const k = s / sp; return { pos: REL.clone().lerp(PITCH, k).add(V(0.06 * Math.sin(Math.PI * k), 0.6 * 4 * k * (1 - k), 0)), vis: true, spin: t * 34 }; }
    const k = (s - sp) / (1 - sp); return { pos: PITCH.clone().lerp(D.to, k).setY(lerp(0.036, D.to.y, Math.sqrt(k))), vis: true, spin: t * 34 };
  }
  return { pos: REL.clone(), vis: false, spin: 0 };
}
/** the bowler: running in, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through) */
export function bowlerAt(t: number) {
  const D = DELS[0], tr = D.rel, run0 = tr - D.run;
  if (t < run0 - 0.6 || t > tr + 2.6) return null;
  const stride = 0.55, z0 = 19.7 + 4.4 * D.run, zr = 19.7;
  const u = clamp((t - run0) / (tr - stride - run0));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65), arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { arm = 0.6 + 0.4 * eout(seg(t, tr, tr + 0.45)); z = zr - 1.6 * eout(seg(t, tr, tr + 1.3)); }
  return { pos: V(-0.55, 0, z), arm, running: t >= run0 && t < tr - stride, phase: (t - run0) * 1.9, who: D.who };
}
/** the striker's bat: 0 stance .. 1 backlift .. 2 the forward push, playing and missing */
export function swingAt(t: number) {
  const D = DELS[0];
  const tap = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < D.rel - 0.5 ? 1 : 0);
  if (t < D.rel - 0.3) return tap;
  if (t < D.hit - 0.12) return ease(seg(t, D.rel - 0.3, D.rel + 0.25));
  return 1 + 0.9 * eout(seg(t, D.hit - 0.12, D.hit + 0.3));
}
/** running between the wickets: Taylor and Botham (shots 7 and 19) */
export const RUNS: [number, number][] = [[18.85, 20.05], [39.55, 41.25]];
export const runU = (t: number) => { for (const [a, b] of RUNS) if (inT(t, a - 1, b + 0.15)) return ease(seg(t, a, b)); return 0; };
const runRel = (t: number) => V(0, 0, GUARD.z + (BEND - 1.0 - GUARD.z) * runU(t));

// ---------------- moods ----------------
export type Mood = Set;
export const setMood = (set: string): Mood => (set as Mood) || "day";
export const moodAt = (t: number): Mood => setMood(SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "day");

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number };
type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose; rel?: (t: number) => THREE.Vector3 };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, rel?: (t: number) => THREE.Vector3): Shot =>
  ({ t0, t1, set, rel, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const gx = GUARD.x, gz = GUARD.z, SX0 = STUDIO.x;
/** a point in front of the scoreboard: d metres out from its face, h up, s along it */
const sp = (d: number, h: number, s = 0) => { const B = SCREEN, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
const SCL = A(SCREEN.x, SCREEN.y - 4.2, SCREEN.z);  // look a little low: the board sits above the caption
const KX = STK.x, KZ = STK.z, UX = UMP.x, UZ = UMP.z, LX = SLIP.x, LZ = SLIP.z;
const VW = WALK0, gateDir = GATE.clone().sub(WALK0).setY(0).normalize();
const c = (k: string) => (T as any)[k] - 0.12;

export const SHOTS: Shot[] = [
  // 0 The umpire said out: low and in front of the bowler's-end umpire, his finger coming up
  sh(0, c("indias"), [[0, A(UX + 0.7, 1.45, UZ - 3.6), A(UX, 1.25, UZ)], [c("indias"), A(UX + 0.55, 1.5, UZ - 3.2), A(UX, 1.3, UZ)]], "day"),
  // 1 India's captain said: come back. Behind Taylor walking off; ahead of him Viswanath at slip, waving him back
  sh(c("indias"), c("bombay"), [[c("indias"), A(-0.75, 1.55, 1.6), A(LX - 0.55, 1.3, LZ)], [c("bombay"), A(-0.65, 1.5, 0.4), A(LX - 0.55, 1.3, LZ)]], "day"),
  // 2 Bombay, February 1980: over the city, down to the ground, the sea beyond
  sh(c("bombay"), c("the1"), [[c("bombay"), A(-360, 190, -300), A(0, 0, 10)], [c("the1"), A(-215, 110, -180), A(0, 6, 10)]], "day"),
  // 3 The Golden Jubilee Test: across the packed ground to the big scoreboard
  sh(c("the1"), c("india"), [[c("the1"), (() => { const p = around(40, 3.4); return A(p.x, 9, p.z); })(), A(SCREEN.x, SCREEN.y - 6, SCREEN.z)], [c("india"), (() => { const p = around(30, 3.3); return A(p.x, 8, p.z); })(), A(SCREEN.x, SCREEN.y - 6, SCREEN.z)]], "day"),
  // 4 India made 242: the scoreboard
  sh(c("india"), c("england"), [[c("india"), sp(47, 26, 0.5), SCL], [c("england"), sp(43, 27, 0.15), SCL]], "day"),
  // 5 England crashed to 58 for 5: India's fielders leap round the pitch
  sh(c("england"), c("then"), [[c("england"), A(4.2, 0.9, 1.5), A(0.6, 1.45, 7.0)], [c("then"), A(3.8, 0.95, 1.9), A(0.6, 1.5, 7.0)]], "day"),
  // 6 Then Ian Botham and wicketkeeper Bob Taylor dug in: side-on, the two of them meet mid-pitch
  sh(c("then"), c("they"), [[c("then"), A(5.6, 1.35, 10.0), A(0, 1.45, 10.0)], [c("they"), A(4.9, 1.4, 10.0), A(0, 1.5, 10.0)]], "day"),
  // 7 They added 85: side-on, wide; they run
  sh(c("they"), c("kapil"), [[c("they"), A(-11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [c("kapil"), A(-11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "day", runRel),
  // 8 Kapil Dev ran in: behind Taylor at the crease, Kapil running in at us
  sh(c("kapil"), c("the2"), [[c("kapil"), A(0.45, 1.55, -3.3), A(-0.35, 1.25, 22)], [c("the2"), A(0.4, 1.5, -2.6), A(-0.35, 1.25, 22)]], "day"),
  // 9 The ball flew to the keeper: over the keeper's shoulder; past the bat and into the gloves
  sh(c("the2"), c("appeal"), [[c("the2"), A(0.15, 1.85, -16.4), A(-0.05, 0.85, 1.0)], [c("appeal"), A(0.15, 1.8, -16.0), A(-0.05, 0.85, 1.0)]], "day"),
  // 10 Appeal! The keeper and the slip, arms up
  sh(c("appeal"), c("the3"), [[c("appeal"), A(1.05, 1.1, -6.6), A(1.05, 1.35, -12.4)], [c("the3"), A(1.05, 1.15, -7.2), A(1.05, 1.4, -12.4)]], "day"),
  // 11 The finger went up: the umpire again, closer
  sh(c("the3"), c("but"), [[c("the3"), A(UX + 0.6, 1.55, UZ - 4.2), A(UX, 1.4, UZ)], [c("but"), A(UX + 0.5, 1.55, UZ - 3.8), A(UX, 1.45, UZ)]], "day"),
  // 12 But Taylor was sure he had not touched it: close on Taylor
  sh(c("but"), c("at"), [[c("but"), A(gx + 0.35, 1.45, gz + 3.5), A(gx, 1.55, gz)], [c("at"), A(gx + 0.3, 1.5, gz + 3.0), A(gx, 1.6, gz)]], "day"),
  // 13 At slip stood India's captain, Gundappa Viswanath: front-on at slip
  sh(c("at"), c("he"), [[c("at"), A(LX + 0.3, 1.5, LZ + 5.0), A(LX, 1.2, LZ)], [c("he"), A(LX + 0.2, 1.5, LZ + 4.3), A(LX, 1.25, LZ)]], "day"),
  // 14 He believed him: side-on, the two of them face to face
  sh(c("he"), c("so"), [[c("he"), A(9.0, 1.45, -11.55), A(1.4, 1.4, -11.55)], [c("so"), A(8.4, 1.45, -11.55), A(1.4, 1.4, -11.55)]], "day"),
  // 15 So he walked to the umpire: behind Viswanath walking up the pitch, the umpire ahead
  sh(c("so"), c("and1"), [[c("so"), A(VW0.x + 0.7, 1.55, VW0.z - 3.4), A(UX, 1.4, UZ)], [c("and1"), A(VW0.x + 0.6, 1.55, VW0.z - 3.1), A(UX, 1.4, UZ)]], "day", vishyRel),
  // 16 and withdrew the appeal: side-on, Viswanath with the umpire
  sh(c("and1"), c("the4"), [[c("and1"), A(UX + 6.6, 1.45, UZ - 0.6), A(UX + 0.35, 1.45, UZ - 0.6)], [c("the4"), A(UX + 6.0, 1.45, UZ - 0.6), A(UX + 0.35, 1.5, UZ - 0.6)]], "day"),
  // 17 The decision was reversed: the umpire, front-on
  sh(c("the4"), c("taylor3"), [[c("the4"), A(UX - 0.4, 1.5, UZ - 3.4), A(UX, 1.3, UZ)], [c("taylor3"), A(UX - 0.3, 1.5, UZ - 3.0), A(UX, 1.35, UZ)]], "day"),
  // 18 Taylor stayed: back at the crease, taking guard
  sh(c("taylor3"), c("their"), [[c("taylor3"), A(gx + 0.6, 0.95, gz + 4.6), A(gx, 1.25, gz)], [c("their"), A(gx + 0.5, 1.0, gz + 4.0), A(gx, 1.3, gz)]], "day"),
  // 19 Their stand grew to 171: side-on, wide; they run again
  sh(c("their"), c("botham2"), [[c("their"), A(-11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [c("botham2"), A(-11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "day", runRel),
  // 20 Botham made 114: the bat up, low from the leg side
  sh(c("botham2"), c("and2"), [[c("botham2"), A(gx - 1.6, 0.7, gz + 7.0), A(gx + 0.6, 1.6, gz + 2.6)], [c("and2"), A(gx - 1.3, 0.75, gz + 6.2), A(gx + 0.6, 1.75, gz + 2.6)]], "day"),
  // 21 and took 13 wickets in the match: a rack of 13 balls fills up on the outfield, Botham beside it
  sh(c("and2"), c("england2"), [[c("and2"), A(KX + 0.3, 0.95, KZ - 6.6), A(KX + 0.3, 0.75, KZ)], [c("england2"), A(KX + 0.25, 0.95, KZ - 6.0), A(KX + 0.3, 0.78, KZ)]], "day"),
  // 22 England won by ten wickets: the scoreboard, late
  sh(c("england2"), c("vishys"), [[c("england2"), sp(47, 26, 0.5), SCL], [c("vishys"), sp(43, 27, 0.15), SCL]], "late"),
  // 23 Vishy's kindness cost India the Test: walking off, the camera backing away ahead of him
  sh(c("vishys"), c("years"), [[c("vishys"), A(VW.x + gateDir.x * 5.4 - gateDir.z * 0.3, 1.3, VW.z + gateDir.z * 5.4 + gateDir.x * 0.3), A(VW.x, 1.35, VW.z)], [c("years"), A(VW.x + gateDir.x * 4.8 - gateDir.z * 0.25, 1.35, VW.z + gateDir.z * 4.8 + gateDir.x * 0.25), A(VW.x, 1.45, VW.z)]], "late", vzWalkRel),
  // 24 Years later, he said he had no regrets: the studio, an old Viswanath at the desk
  sh(c("years"), c("as"), [[c("years"), A(SX0 + 0.4, 1.45, 6.2), A(SX0, 1.5, -1)], [c("as"), A(SX0 + 0.2, 1.45, 5.6), A(SX0, 1.5, -1)]], "studio"),
  // 25 As captain, he did what was right: closer on him
  sh(c("as"), c("some1"), [[c("as"), A(SX0 + 0.05, 1.3, 4.0), A(SX0 + 0.5, 1.45, 1.05)], [c("some1"), A(SX0 + 0.1, 1.32, 3.5), A(SX0 + 0.5, 1.5, 1.05)]], "studio"),
  // 26 Some matches are won on the scoreboard: the board, late
  sh(c("some1"), c("some2"), [[c("some1"), sp(40, 28, -0.2), SCL], [c("some2"), sp(36, 29, -0.4), SCL]], "late"),
  // 27 Some are won in the heart: Viswanath and Taylor in the evening light, the crowd on its feet
  sh(c("some2"), c("follow") - 0.03, [[c("some2"), A(5.6, 1.3, 6.3), A(0, 1.5, 6.3)], [c("follow") - 0.03, A(5.0, 1.35, 6.3), A(0, 1.55, 6.3)]], "late"),
  // 28 crane up over the ground by the sea
  sh(c("follow") - 0.03, DUR + 0.1, [[c("follow") - 0.03, A(14, 6, -40), A(0, 6, 10)], [DUR, A(40, 70, -150), A(0, 0, 14)]], "late"),
];
export const KICKS: [number, number][] = [[T.out0, 0.35], [T.come, 0.25], [T.n5, 0.3], [22.86, 0.3], [T.appeal, 0.45], [T.finger, 0.4], [T.withdrew, 0.3], [T.reversed, 0.4], [T.n114, 0.35], [T.heart, 0.3]];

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
  // a handheld breath on the walking, close-up and studio shots
  const idx = SHOTS.indexOf(shot);
  if ([1, 5, 12, 13, 14, 16, 18, 20, 23, 24, 25, 27].includes(idx)) { pos.y += 0.012 * Math.sin(t * 2.6); pos.x += 0.01 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  const flash = t >= T.appeal - 0.05 && t < T.appeal + 0.25 ? 0.3 * (1 - seg(t, T.appeal - 0.05, T.appeal + 0.25)) : 0;
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["umpire", "out", "captain", "come", "back", "bombay", "1980", "golden", "jubilee", "fifty", "242", "crashed", "58", "5",
  "botham", "taylor", "85", "kapil", "dev", "keeper", "appeal", "finger", "sure", "not", "slip", "gundappa", "viswanath", "believed", "withdrew",
  "reversed", "stayed", "171", "114", "13", "wickets", "ten", "kindness", "cost", "regrets", "right", "scoreboard", "heart", "follow"]);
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
export function hudAt(t: number): Hud[] {
  const out: Hud[] = [];
  const pop = (t0: number) => back(seg(t, t0, t0 + 0.3));
  const pill = (a: number, b: number, text: string, size: number, top = 0.08) => { if (inT(t, a - 0.05, b)) out.push({ text, top, scale: pop(a - 0.05), size, style: "pill" }); };
  const small = (s: string) => `<span style='font-size:.55em'>${s}</span>`;
  if (t < c("indias")) out.push({ text: `GIVEN OUT`, top: 0.06, scale: back(seg(t, T.out0 - 0.12, T.out0 + 0.2)), size: 0.12, style: "title" });
  if (inT(t, c("indias"), c("bombay"))) out.push({ text: `...CALLED BACK`, top: 0.06, scale: back(seg(t, T.come - 0.12, T.come + 0.2)), size: 0.11, style: "title" });
  pill(T.bombay, c("the1"), `BOMBAY<br>${small("FEBRUARY 1980")}`, 0.11);
  pill(T.golden, c("india"), `INDIA v ENGLAND<br>${small("THE GOLDEN JUBILEE TEST")}`, 0.085);
  pill(T.n58, c("then"), `ENGLAND 58/5`, 0.11);
  pill(T.botham, T.bob - 0.05, `IAN BOTHAM`, 0.1);
  pill(T.bob, c("they"), `BOB TAYLOR<br>${small("WICKETKEEPER")}`, 0.1);
  if (inT(t, T.added - 0.05, c("kapil"))) {
    const n = Math.round(85 * ease(seg(t, T.added, T.n85 + 0.3)));
    out.push({ text: `+${n}<br>${small("BOTHAM & TAYLOR")}`, top: 0.07, scale: pop(T.added - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.kapil, c("the2"), `KAPIL DEV`, 0.1);
  pill(T.appeal, c("the3"), `HOWZAT?!`, 0.13);
  pill(T.finger, c("but"), `OUT!<br>${small("CAUGHT BEHIND")}`, 0.12);
  pill(T.notT, c("at"), `NO EDGE`, 0.12);
  pill(T.gundappa, c("he"), `GUNDAPPA<br>VISWANATH<br>${small("INDIA CAPTAIN")}`, 0.085);
  pill(T.withdrew, c("the4"), `APPEAL<br>${small("WITHDRAWN")}`, 0.12);
  pill(T.reversed, c("taylor3"), `NOT OUT!`, 0.13);
  if (inT(t, T.stand - 0.05, c("botham2"))) {
    const n = Math.round(85 + 86 * ease(seg(t, T.stand, T.n171 + 0.3)));
    out.push({ text: `${n}<br>${small("6TH-WICKET STAND")}`, top: 0.07, scale: pop(T.stand - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.n114, c("and2"), `BOTHAM 114`, 0.12);
  if (inT(t, T.n13 - 0.05, c("england2"))) {
    const n = Math.round(13 * ease(seg(t, T.n13 - 0.1, T.wickets1 + 0.5)));
    out.push({ text: `${n} WICKETS<br>${small("IN THE MATCH")}`, top: 0.07, scale: pop(T.n13 - 0.05), size: 0.12, style: "pill" });
  }
  pill(T.cost, c("years"), `INDIA LOST<br>${small("THE TEST")}`, 0.11);
  pill(T.years, c("as"), `YEARS LATER`, 0.1);
  pill(T.regrets - 0.3, c("as") + 0.01, `"NO REGRETS"`, 0.11, 0.17);
  if (inT(t, c("follow") - 0.03, 99)) out.push({ text: `GUNDAPPA VISWANATH<br>${small("BOMBAY · FEBRUARY 1980")}`, top: 0.065, scale: pop(c("follow")), size: 0.072, style: "title" });
  return out;
}
