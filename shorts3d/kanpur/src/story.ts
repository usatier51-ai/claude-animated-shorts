// Timeline of THE MIRACLE AT KANPUR (Green Park, Kanpur, 19-24 December 1959: the second Test, India v Australia.
// India had never beaten Australia. On a newly laid turf pitch, selector Lala Amarnath's pick, the 35-year-old
// off-spinner Jasu Patel, takes 9/69 and 5/55 (14/124); Davidson takes 12 for Australia; India win by 119 runs on
// Christmas Eve, Patel 5 and Umrigar 4 in the last innings; Patel's 9 stays the best by an Indian until Kumble's 10).
// Every time is a word of the ElevenLabs narration (voice/words.json, exact word times): P("phrase") = film time that
// phrase starts.
// One ground in two lights: DAY (Green Park in the hazy December sun: a cream pavilion with a red-tiled roof and a
// flagpole behind the striker, covered stands, neem trees, the low brick city and its mill chimneys) and LATE (the
// golden afternoon of Christmas Eve, the win).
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
export const NF = 2316;   // ceil(DUR * FPS)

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
  sixty: P("Sixty-seven"), today: P("today,"), india0: P("India", 0), never: P("never"), beaten: P("beaten"), not: P("Not"), once: P("once."),
  kanpur: P("Kanpur,"), december: P("December"), y1959: P("1959."),
  richie: P("Richie"), benauds: P("Benaud's"), best: P("best"), world: P("world."),
  and1: P("And the Green"), green: P("Green"), brandNew: P("brand-new"), turf: P("turf."),
  selector: P("Selector"), lala: P("Lala"), amarnath: P("Amarnath"), knew: P("knew"),
  so: P("So"), picked: P("picked"), age35: P("thirty-five-year-old"), offSpinner: P("off-spinner"), unusual: P("unusual"), action: P("action:"), jasu: P("Jasu"),
  day1: P("Day one"), badly: P("badly."), india1: P("India", 1), allOut: P("all out"), n152: P("152."),
  at: P("At lunch"), lunch: P("lunch"), dayTwo: P("day two,"), australia1: P("Australia", 1), cruising: P("cruising"), n128: P("128"), n1: P("1."),
  then: P("Then"), turning: P("turning"), wicket1: P("Wicket.", 0), wicket2: P("Wicket.", 1), wicket3: P("Wicket.", 2),
  australia2: P("Australia", 2), crashed: P("crashed"), n219: P("219,"), and2: P("and Patel"), nine: P("nine", 0), n69: P("69"),
  alan: P("Alan"), davidson: P("Davidson"), twelve: P("twelve"),
  but: P("But"), batted: P("batted"), again: P("again,"), set: P("set"), n225: P("225."),
  on: P("On Christmas"), christmas: P("Christmas"), australia4: P("Australia", 4), bowled: P("bowled"), n105: P("105."),
  patel5: P("Patel five,"), polly: P("Polly"), umrigar: P("Umrigar"), four: P("four."),
  india4: P("India won"), n119: P("119"), their: P("Their"), first: P("first"), win: P("win"), australia5: P("Australia", 5),
  fourteen: P("Fourteen"), match: P("match."), and3: P("And no"), bettered: P("bettered"), nine2: P("nine", 1), almost: P("almost"), forty: P("forty"),
  until: P("until"), anil: P("Anil"), kumble: P("Kumble"), allTen: P("all ten."), ten: P("all ten.", 0, 1), follow: P("Follow for"),
};

// ---------------- the places ----------------
/** the ground: the boundary rope an ellipse of base radius 60 stretched by SX, SZ round the middle of the pitch */
export const WK = { cx: 0, cz: 10, rx: 61, rz: 65 };
export const SX = WK.rx / 60, SZ = WK.rz / 60;
/** a point round the ground at base radius r, angle a (x = r sin a, z = r cos a); a = 0 is behind the bowler */
export const around = (r: number, a: number) => new THREE.Vector3(WK.cx + r * Math.sin(a) * SX, 0, WK.cz + r * Math.cos(a) * SZ);
/** the stands: one covered tier from base radius 66 to 84, the back wall at 84 */
export const standY = (r: number) => (r < 66 ? 0 : r <= 84 ? 1.4 + (r - 66) * 0.42 : 9.0);
export const STUDIO = { x: 600, z: 0 };
export type Set = "day" | "late" | "grey" | "studio";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the pavilion, behind the striker; the gate on the rope before it */
export const TUNNEL_A = Math.PI + 0.25;
export const GATE = (() => { const a = TUNNEL_A; return new THREE.Vector3(WK.cx + 60.5 * Math.sin(a) * (WK.rx / 60), 0, WK.cz + 60.5 * Math.cos(a) * (WK.rz / 60)); })();
/** the pavilion's frame: its centre, facing the ground. pp(s, d, y): s metres along its front (to its right as you
 *  face it from the ground... measured on its own x axis), d metres out toward the ground, y up */
export const PAV = (() => { const p = around(73, TUNNEL_A), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z); return { x: p.x, z: p.z, yaw }; })();
export const pp = (s: number, d: number, y = 0) => { const c = Math.cos(PAV.yaw), sn = Math.sin(PAV.yaw); return new THREE.Vector3(PAV.x + c * s + sn * d, y, PAV.z - sn * s + c * d); };
const ppA = (s: number, d: number, y: number) => { const v = pp(s, d, y); return [v.x, v.y, v.z]; };
/** the flag on the pavilion roof: the pole's foot and top, and how high the flag flies (always the top here) */
export const POLE = { s: 0, d: -2, y0: 16.2, y1: 25.5 };
export function flagAt(_t: number) { return 1; }
/** the hand-turned scoreboard on the stand on the off side, beyond the bowler */
export const SCREEN = (() => { const a = 0.62, p = around(88, a); return { x: p.x, z: p.z, y: 21, yaw: Math.atan2(WK.cx - p.x, WK.cz - p.z), a }; })();
/** the keeper (standing up to the spinners), the bowler's-end umpire */
export const KEEP = new THREE.Vector3(0.3, 0, -1.6);
export const SLIP = new THREE.Vector3(1.75, 0, -3.2);
export const UMP = new THREE.Vector3(0.9, 0, BEND + 1.7);
/** the racks on the outfield (off side, in front of the far stand) */
export const STK = new THREE.Vector3(14, 0, 36);
/** a team walking out of the pavilion gate toward the middle (England at Chepauk, then India's openers) */
export const OUT0 = new THREE.Vector3(-6.0, 0, -25.0);
export const outWalk = (t: number, i: number, t0: number) => new THREE.Vector3(OUT0.x + [0, -1.6, 1.5, -3.0, 2.9, -0.7, 0.9, -2.2, 2.2, 0, 0][i], 0, OUT0.z - [0, 1.3, 1.1, 2.4, 2.2, 3.4, 3.0, 4.3, 4.6, 5, 5][i] + 1.1 * Math.max(0, t - t0));
/** an Indian batsman walking back to the pavilion, head down (day one) */
export const OFF0 = new THREE.Vector3(-6.0, 0, -14.0);
export const offWalk = (t: number, t0: number) => new THREE.Vector3(OFF0.x, 0, OFF0.z - 1.0 * Math.max(0, t - t0));
/** Lala Amarnath beside the new pitch, two Australians on the balcony at lunch */
export const AMAR = new THREE.Vector3(-2.1, 0, 9.0);
export const BALC = pp(1.6, 5.6, 5.0);
export const BALC2 = pp(3.4, 5.6, 5.0);

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STUMPS_HIT = V(0.06, 0.42, 0.05);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls; the side of the
 *  stumps he bowls from (Patel right-arm over, from the left); wk: the stumps go */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bowled"; run: number; who: string; side: number; wk: boolean };
const dl = (hit: number, run = 0.8, wk = true, to = STUMPS_HIT): Del => ({ rel: hit - 0.67, hit, to, kind: "bowled", run, who: "patel", side: -1, wk });
const BEAT = V(0.25, 0.55, -1.5);
export const DELS: Del[] = [
  dl(1.25),                                  // the hook
  dl(P("unusual") + 0.75, 2.2, false, BEAT), // the unusual action, side on (the ball beats the bat)
  dl(P("Wicket.", 0) + 0.04),
  dl(P("Wicket.", 1) + 0.04),
  dl(P("Wicket.", 2) + 0.04),
  dl(P("bowled") + 0.1),                    // Christmas Eve
];
export const delAt = (t: number) => { for (let i = DELS.length - 1; i > 0; i--) if (t >= DELS[i].rel - 1.8 - DELS[i].run && t > DELS[i - 1].hit + 0.25) return DELS[i]; return DELS[0]; };
export type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const HITS: Hit[] = DELS.filter((D) => D.wk).map((D, i) => ({ t0: D.hit, t1: D.hit + 0.55, from: STUMPS_HIT, to: V(i % 2 ? 0.5 : -0.4, 0.05, -4.2), h: 0.3, ground: true }));
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) return { pos: arcTo(h.from, h.to, h.h, seg(t, h.t0, h.t1)), vis: true, spin: t * 24 };
  const D = delAt(t), REL = V(D.side * 0.6, 2.05, 19.3), PITCH = V(-D.side * 0.12, 0.036, 3.4);
  if (t >= D.rel && t < D.hit) {
    const s = seg(t, D.rel, D.hit), sp = 0.8;
    // a spinner's loop: up above the eye line, dipping onto a length, then turning into the stumps
    if (s < sp) { const k = s / sp; return { pos: REL.clone().lerp(PITCH, k).add(V(0, 1.3 * 4 * k * (1 - k), 0)), vis: true, spin: t * 50 }; }
    const k = (s - sp) / (1 - sp); return { pos: PITCH.clone().lerp(D.to, k).setY(lerp(0.036, D.to.y, Math.sqrt(k))), vis: true, spin: t * 50 };
  }
  if (!D.wk && t >= D.hit && t < D.hit + 0.3) return { pos: D.to.clone().lerp(V(0.3, 0.5, -1.7), seg(t, D.hit, D.hit + 0.3)), vis: true, spin: t * 30 };
  return { pos: REL.clone(), vis: false, spin: 0 };
}
/** the bowler: a few steps in, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through) */
export function bowlerAt(t: number) {
  const D = delAt(t), tr = D.rel, run0 = tr - D.run;
  if (t < run0 - 0.6 || t > tr + 2.6) return null;
  const stride = 0.45, z0 = 19.7 + 3.4 * D.run, zr = 19.7;
  const u = clamp((t - run0) / (tr - stride - run0));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65), arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { arm = 0.6 + 0.4 * eout(seg(t, tr, tr + 0.45)); z = zr - 1.4 * eout(seg(t, tr, tr + 1.3)); }
  return { pos: V(D.side * 0.75, 0, z), arm, running: t >= run0 && t < tr - stride, phase: (t - run0) * 1.9, who: D.who };
}
/** the striker's bat: 0 stance .. 1 backlift .. 2 the forward push, playing down the wrong line */
export function swingAt(t: number) {
  const D = delAt(t);
  const tap = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < D.rel - 0.5 ? 1 : 0);
  if (t < D.rel - 0.3) return tap;
  if (t < D.hit - 0.12) return ease(seg(t, D.rel - 0.3, D.rel + 0.35));
  return 1 + 0.9 * eout(seg(t, D.hit - 0.12, D.hit + 0.3));
}
/** the striker's stumps after each wicket shown (0 off stump cartwheels, 1 middle knocked flat), until the next ball */
export function stumpsAt(t: number, end: 0 | 1) {
  if (end !== 0) return null;
  const W = DELS.filter((D) => D.wk);
  for (let i = 0; i < W.length; i++) {
    const D = W[i], until = i + 1 < W.length ? W[i + 1].rel : 999;
    if (inT(t, D.hit, until)) return { kind: i % 2 ? 1 : 0, u: seg(t, D.hit, D.hit + (i % 2 ? 1.1 : 2.4)), t0: D.hit };
  }
  return null;
}
export const coversOn = (_t: number) => false;
export const RUNS: [number, number][] = [];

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
const gx = GUARD.x, gz = GUARD.z;
/** a point in front of the scoreboard: d metres out from its face, h up, s along it */
const sp = (d: number, h: number, s = 0) => { const B = SCREEN, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
const SCL = A(SCREEN.x, SCREEN.y - 1.6, SCREEN.z);  // look a little low: the board sits above the caption
const KX = STK.x, KZ = STK.z;
function c(k: string) { return (T as any)[k] - 0.12; }
const board = (a: number, b: number, set: Set, s0 = 0.5, s1 = 0.15) => sh(a, b, [[a, sp(62, 17, s0), SCL], [b, sp(56, 17.5, s1), SCL]], set);
const walkRel = (t0: number) => (t: number) => V(0, 0, 1.1 * Math.max(0, t - t0));

const offRel = (t0: number) => (t: number) => V(0, 0, -1.0 * Math.max(0, t - t0));
const D = DELS;
/** behind the striker, the bowler wheeling in at us */
const behind = (a: number, b: number, set: Set) => sh(a, b, [[a, A(1.1, 2.2, -5.6), A(-0.3, 1.0, 22)], [b, A(1.0, 2.1, -4.9), A(-0.3, 1.0, 22)]], set);
/** low and square of the stumps (x side), the stumps going */
const square = (a: number, b: number, set: Set, x = 3.1) => sh(a, b, [[a, A(x, 0.55, 0.6), A(-0.1, 0.5, 0.2)], [b, A(x * 0.85, 0.6, 0.2), A(-0.1, 0.5, -0.6)]], set);

export const SHOTS: Shot[] = [
  // 0 Sixty-seven years ago today: low behind the stumps, Patel wheeling in, the stumps blown back past us
  sh(0, c("india0"), [[0, A(0.35, 0.5, -2.4), A(0.25, 1.0, 20)], [c("india0"), A(0.35, 0.5, -2.2), A(0.25, 1.0, 20)]], "day"),
  // 1 India had never beaten Australia. Not once: the scoreboard
  board(c("india0"), c("kanpur"), "day"),
  // 2 Kanpur, December 1959: over the brick city and its mill chimneys, down onto Green Park
  sh(c("kanpur"), c("richie"), [[c("kanpur"), A(-330, 170, -150), A(0, 0, 10)], [c("richie"), A(-200, 96, -86), A(0, 6, 10)]], "day"),
  // 3 Richie Benaud's Australians, the best team in the world: walking out toward us, the pavilion behind
  sh(c("richie"), c("and1"), [[c("richie"), A(-4.6, 1.5, -15.8), A(-6.2, 1.6, -27)], [c("and1"), A(-4.6, 1.5, -15.4), A(-6.2, 1.65, -27)]], "day", walkRel(c("richie") - 0.6)),
  // 4 And the Green Park pitch was brand-new turf: low along the fresh pitch
  sh(c("and1"), c("selector"), [[c("and1"), A(1.9, 0.45, -3.2), A(0, 0.1, 12)], [c("selector"), A(1.4, 0.55, 1.4), A(0, 0.1, 14)]], "day"),
  // 5 Selector Lala Amarnath knew that pitch: Amarnath beside it, looking down at the turf
  sh(c("selector"), c("so"), [[c("selector"), A(0.9, 1.2, 13.0), A(-2.1, 1.1, 9.0)], [c("so"), A(0.7, 1.25, 12.5), A(-2.1, 1.15, 9.0)]], "day"),
  // 6 So he picked a 35-year-old off-spinner with an unusual action: side on to Patel's run-up and delivery
  sh(c("so"), c("jasu"), [[c("so"), A(-7.2, 1.45, 27.4), A(-0.75, 1.2, 27.0)], [D[1].rel, A(-7.0, 1.45, 21.0), A(-0.75, 1.2, 20.0)], [c("jasu"), A(-7.0, 1.45, 20.2), A(-0.75, 1.2, 18.8)]], "day"),
  // 7 Jasu Patel: front-on at his mark, the ball in his hand
  sh(c("jasu"), c("day1"), [[c("jasu"), A(-0.75, 1.55, 21.4), A(-0.6, 1.5, 24.6)], [c("day1"), A(-0.7, 1.55, 22.1), A(-0.6, 1.55, 24.6)]], "day"),
  // 8 Day one went badly: an Indian batsman trudging back toward us, head down
  sh(c("day1"), c("india1"), [[c("day1"), A(-5.2, 1.45, -19.5), A(-6.0, 1.3, -8)], [c("india1"), A(-5.2, 1.45, -19.2), A(-6.0, 1.3, -8)]], "day", offRel(c("day1") - 0.4)),
  // 9 India, all out for 152: the scoreboard
  board(c("india1"), c("at"), "day"),
  // 10 At lunch on day two: two Australians on the pavilion balcony, laughing
  sh(c("at"), c("australia1"), [[c("at"), ppA(3.0, 13.5, 7.4), ppA(2.5, 5.6, 5.75)], [c("australia1"), ppA(2.8, 12.6, 7.4), ppA(2.5, 5.6, 5.8)]], "day"),
  // 11 Australia were cruising at 128 for 1: the scoreboard
  board(c("australia1"), c("then"), "day"),
  // 12 Then Patel started turning it: behind the striker, Patel wheeling in
  behind(c("then"), D[2].hit - 0.04, "day"),
  // 13 Wicket: low and square, the off stump cartwheeling
  square(D[2].hit - 0.04, c("wicket2"), "day"),
  // 14 Wicket: low behind the stumps, the middle stump blown back past us
  sh(c("wicket2"), c("wicket3"), [[c("wicket2"), A(0.35, 0.5, -2.4), A(0.25, 0.9, 20)], [c("wicket3"), A(0.35, 0.5, -2.25), A(0.25, 0.9, 20)]], "day"),
  // 15 Wicket: low and square from the leg side
  square(c("wicket3"), c("australia2"), "day", -3.1),
  // 16 Australia crashed to 219: the scoreboard
  board(c("australia2"), c("and2"), "day"),
  // 17 and Patel took nine of them, for 69 runs: Patel by the rack of nine balls
  sh(c("and2"), c("alan"), [[c("and2"), A(KX + 0.2, 1.3, KZ - 6.6), A(KX - 0.25, 0.85, KZ)], [c("alan"), A(KX + 0.1, 1.25, KZ - 5.6), A(KX - 0.25, 0.85, KZ)]], "day"),
  // 18 Alan Davidson took twelve wickets for Australia: Davidson at his mark, front-on
  sh(c("alan"), c("but"), [[c("alan"), A(0.75, 1.55, 21.4), A(0.6, 1.5, 24.6)], [c("but"), A(0.7, 1.55, 22.1), A(0.6, 1.55, 24.6)]], "day"),
  // 19 But India batted again: from the leg side, an Indian batsman raising his bat
  sh(c("but"), c("set"), [[c("but"), A(gx - 2.6, 1.3, gz + 2.4), A(gx, 1.6, gz)], [c("set"), A(gx - 2.2, 1.35, gz + 2.1), A(gx, 1.65, gz)]], "day"),
  // 20 and set them 225: the scoreboard
  board(c("set"), c("on"), "day"),
  // 21 On Christmas Eve: behind the striker in the golden light, Patel wheeling in
  behind(c("on"), D[5].hit - 0.04, "late"),
  // 22 bowled out for 105: low and square, the middle stump knocked flat
  square(D[5].hit - 0.04, c("patel5"), "late"),
  // 23 Patel five, Polly Umrigar four: the two of them leaping together on the square
  sh(c("patel5"), c("india4"), [[c("patel5"), A(3.0, 1.2, 4.6), A(0.4, 1.45, 8.4)], [c("india4"), A(2.6, 1.25, 5.0), A(0.4, 1.5, 8.4)]], "late"),
  // 24 India won by 119 runs: high over India's huddle
  sh(c("india4"), c("their"), [[c("india4"), A(-4.6, 3.4, 14.5), A(0.2, 1.3, 7.6)], [c("their"), A(-3.8, 2.9, 13.4), A(0.2, 1.4, 7.6)]], "late"),
  // 25 Their first Test win over Australia: the pavilion, the flag flying, the crowd on its feet
  sh(c("their"), c("fourteen"), [[c("their"), ppA(14, 44, 7), ppA(0, 0, 15)], [c("fourteen"), ppA(11, 40, 7.5), ppA(0, 0, 15.5)]], "late"),
  // 26 Fourteen wickets in one match: Patel by the rack of fourteen
  sh(c("fourteen"), c("and3"), [[c("fourteen"), A(KX - 0.4, 1.2, KZ - 6.0), A(KX - 0.1, 0.62, KZ)], [c("and3"), A(KX - 0.3, 1.15, KZ - 5.2), A(KX - 0.1, 0.62, KZ)]], "late"),
  // 27 no Indian bettered his nine for almost forty years: the scoreboard, the years turning over
  board(c("and3"), c("until"), "late"),
  // 28 until Anil Kumble took all ten: Kumble by the rack of ten
  sh(c("until"), c("follow") - 0.03, [[c("until"), A(KX + 0.15, 1.2, KZ - 6.8), A(KX - 0.05, 0.7, KZ)], [c("follow") - 0.03, A(KX + 0.1, 1.1, KZ - 5.4), A(KX - 0.05, 0.7, KZ)]], "late"),
  // 29 crane up over Green Park in the evening, India on the field
  sh(c("follow") - 0.03, DUR + 0.1, [[c("follow") - 0.03, A(14, 6, -40), A(0, 6, 10)], [DUR, A(18, 48, -52), A(0, 0, 14)]], "late"),
];
export const KICKS: [number, number][] = [[D[0].hit, 0.5], [T.once, 0.3], [D[2].hit, 0.5], [D[3].hit, 0.5], [D[4].hit, 0.5], [T.n219, 0.3], [T.n225, 0.3], [D[5].hit, 0.5], [T.n119, 0.45], [T.ten, 0.4]];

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
  // a handheld breath on the close-up, walking and celebration shots
  const idx = SHOTS.indexOf(shot);
  if ([3, 5, 7, 8, 10, 17, 18, 19, 23, 24, 26, 28].includes(idx)) { pos.y += 0.012 * Math.sin(t * 2.6); pos.x += 0.01 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  const flash = t >= DELS[0].hit - 0.02 && t < DELS[0].hit + 0.25 ? 0.3 * (1 - seg(t, DELS[0].hit - 0.02, DELS[0].hit + 0.25)) : 0;
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["sixty-seven", "today", "never", "beaten", "australia", "not", "once", "kanpur", "1959", "richie", "benaud's", "best", "world",
  "green", "brand-new", "turf", "lala", "amarnath", "thirty-five-year-old", "off-spinner", "unusual", "jasu", "patel", "badly", "152", "lunch", "128", "1",
  "turning", "wicket", "crashed", "219", "nine", "69", "alan", "davidson", "twelve", "again", "225", "christmas", "eve", "105", "five", "polly", "umrigar",
  "four", "won", "119", "first", "fourteen", "forty", "anil", "kumble", "ten", "follow"]);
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
  const count = (a: number, b: number, t0: number, t1: number, n: number, fmt: (k: number) => string, size: number, top = 0.07) => {
    if (inT(t, a - 0.05, b)) out.push({ text: fmt(Math.round(n * ease(seg(t, t0, t1)))), top, scale: pop(a - 0.05), size, style: "pill" });
  };
  if (t < c("india0")) out.push({ text: `67 YEARS AGO TODAY<br>${small("19 DECEMBER 1959")}`, top: 0.065, scale: back(seg(t, 0.1, 0.45)), size: 0.085, style: "title" });
  pill(T.kanpur, c("richie"), `KANPUR<br>${small("DECEMBER 1959")}`, 0.11);
  pill(T.richie, T.best - 0.05, `RICHIE BENAUD<br>${small("AUSTRALIA CAPTAIN")}`, 0.09);
  pill(T.best, c("and1"), `BEST TEAM<br>IN THE WORLD`, 0.1);
  pill(T.green, T.brandNew - 0.05, `GREEN PARK`, 0.12);
  pill(T.brandNew, c("selector"), `BRAND-NEW<br>TURF PITCH`, 0.11);
  pill(T.lala, c("so"), `LALA AMARNATH<br>${small("SELECTOR")}`, 0.09);
  pill(T.age35, T.offSpinner - 0.05, `AGE 35`, 0.13);
  pill(T.offSpinner, T.unusual - 0.05, `OFF-SPINNER`, 0.11);
  pill(T.unusual, c("jasu"), `UNUSUAL<br>ACTION`, 0.11);
  pill(T.jasu, c("day1"), `JASU PATEL`, 0.12);
  pill(T.day1, c("india1"), `DAY 1`, 0.13);
  pill(T.lunch, c("australia1"), `LUNCH<br>${small("DAY 2")}`, 0.12);
  pill(T.turning, D[2].hit - 0.04, `OFF-SPIN`, 0.12);
  pill(D[2].hit, c("wicket2"), `WICKET 1`, 0.12);
  pill(D[3].hit, c("wicket3"), `WICKET 2`, 0.12);
  pill(D[4].hit, c("australia2"), `WICKET 3`, 0.12);
  count(T.and2, c("alan"), T.and2 - 0.2, T.nine + 0.3, 9, (k) => `${k} WICKET${k === 1 ? "" : "S"}<br>${small("PATEL 9 FOR 69")}`, 0.11);
  pill(T.alan, T.twelve - 0.05, `ALAN DAVIDSON<br>${small("AUSTRALIA")}`, 0.09);
  pill(T.twelve, c("but"), `12 WICKETS<br>${small("DAVIDSON 12 FOR 124")}`, 0.1);
  pill(T.batted, c("set"), `INDIA BAT AGAIN<br>${small("291 ALL OUT")}`, 0.1);
  pill(T.christmas, c("patel5"), `CHRISTMAS EVE<br>${small("24 DECEMBER 1959")}`, 0.1);
  pill(T.patel5, T.polly - 0.05, `PATEL 5 FOR 55`, 0.1);
  pill(T.polly, c("india4"), `UMRIGAR 4 FOR 27`, 0.1);
  pill(T.india4, c("their"), `INDIA WIN<br>${small("BY 119 RUNS")}`, 0.12);
  pill(T.their, c("fourteen"), `FIRST TEST WIN<br>${small("OVER AUSTRALIA")}`, 0.1);
  count(T.fourteen, c("and3"), T.fourteen - 0.2, T.match + 0.2, 14, (k) => `${k} WICKETS<br>${small("PATEL 14 FOR 124")}`, 0.11);
  pill(T.until, c("follow") - 0.03, `ANIL KUMBLE<br>${small("10 FOR 74 · 1999")}`, 0.09);
  if (inT(t, c("follow") - 0.03, 99)) out.push({ text: `THE MIRACLE AT KANPUR<br>${small("INDIA BEAT AUSTRALIA · 24 DEC 1959")}`, top: 0.065, scale: pop(c("follow")), size: 0.075, style: "title" });
  return out;
}
