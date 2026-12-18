// Timeline of THE KING AND THE FIRST WIN (Madras, 6-10 February 1952: the fifth Test, India v England at Chepauk.
// King George VI dies on the first day, the next day becomes a rest day, and India win a Test for the first time,
// their 25th Test in twenty years: Mankad 8/55 and 4/53, Roy 111, Umrigar 130*, 457/9 declared, an innings and 8 runs).
// Every time is a word of the ElevenLabs narration (voice/words.json, exact word times): P("phrase") = film time that
// phrase starts.
// One ground in three lights: DAY (Chepauk in the February sun: a cream colonial pavilion with a red-tiled roof and a
// flagpole behind the striker, covered stands, coconut palms, the low city and the Bay of Bengal beyond), LATE (the
// golden afternoon the news came, and the afternoon of the win) and GREY (the rest day: an empty ground, the covers on).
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
export const NF = 2043;   // ceil(DUR * FPS)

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
  king: P("king"), died: P("died.", 0), the: P("The cricket"), cricket: P("cricket", 0), stopped: P("stopped."),
  days: P("Days"), later: P("later,"), india0: P("India", 0), won: P("won"), first0: P("first", 0), test0: P("Test", 0), ever: P("ever."),
  madras: P("Madras,"), february: P("February"), y1952: P("1952."),
  india1: P("India", 1), played: P("played"), twenty: P("twenty", 0), years: P("years.", 0), twentyFour: P("Twenty-four"), tests1: P("Tests.", 0),
  not: P("Not"), win: P("win."),
  englands: P("England's"), captain: P("captain", 0), ill: P("ill,"), so: P("so"), donald: P("Donald"), carr: P("Carr"), leads: P("leads"), chepauk: P("Chepauk."),
  then: P("Then", 0), afternoon: P("afternoon,"), news: P("news"), arrives: P("arrives"), england0: P("England.", 0),
  king2: P("King", 1), george: P("George"), sixth: P("Sixth"), has: P("has"), died2: P("died.", 1),
  theNext: P("The next"), next: P("next"), play: P("play"), called: P("called"), off: P("off."),
  it: P("It becomes"), rest: P("rest"), day: P("day,"), mourning: P("mourning."),
  but: P("But"), vinoo: P("Vinoo"), mankads: P("Mankad's", 0), leftArm: P("left-arm"), spin: P("spin"), waiting: P("waiting."),
  n8: P("8", 0), wickets: P("wickets", 0), n55: P("55."),
  england1: P("England", 1), all: P("all out"), n266: P("266."),
  then2: P("Then", 1), india2: P("India", 2), bat: P("bat."),
  pankaj: P("Pankaj"), roy: P("Roy"), hundred1: P("hundred.", 0),
  polly: P("Polly"), umrigar: P("Umrigar"), first2: P("first Test hundred,"), hundred2: P("hundred", 1), n130: P("130"), notOut: P("not out."),
  captain2: P("Captain", 1), vijay: P("Vijay"), hazare: P("Hazare"), declares: P("declares"), n457: P("457"), n9: P("9."),
  mankad: P("Mankad"), takes1: P("takes", 0), four1: P("four", 0), more: P("more."),
  ghulam: P("Ghulam"), ahmed: P("Ahmed"), four2: P("four", 1),
  england2: P("England crumble"), crumble: P("crumble"), n183: P("183."),
  india3: P("India", 3), win2: P("win by"), innings: P("innings"), n8b: P("8", 1), runs: P("runs."),
  mankads2: P("Mankad's", 1), haul: P("haul:"), n12: P("12"), wickets2: P("wickets", 1),
  theSeries: P("The series"), series: P("series"), drawn: P("drawn,"), oneAll: P("one all."),
  twenty2: P("Twenty", 1), years2: P("years.", 1), twentyFive: P("Twenty-five"), tests2: P("Tests.", 1),
  one: P("One first"), victory: P("victory."), follow: P("Follow for"),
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
/** the flag on the pavilion roof: the pole's foot and top, and how high the flag flies (1 the top .. 0.5 half-mast) */
export const POLE = { s: 0, d: -2, y0: 16.2, y1: 25.5 };
export function flagAt(t: number) {
  if (t < c("days")) return 1 - 0.5 * ease(seg(t, 0.15, T.died + 0.7));               // the hook: down to half-mast
  if (t < c("king2")) return 1;                                                        // before the news
  if (t < c("theNext")) return 1 - 0.5 * ease(seg(t, T.george - 0.1, T.died2 + 0.6));  // the news: lowered
  return 0.5;
}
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
/** the telegram boy, running along the front of the pavilion with the news (shot 8) */
export const msgAt = (t: number) => { const u = seg(t, c("then") - 0.2, c("king2") + 0.1); return pp(lerp(-21, -4, u), lerp(12.5, 9.6, u), 0); };
/** Howard, ill, wrapped up on the pavilion terrace; Hazare on the balcony */
export const HOWARD = pp(6, 8.4, 0.5);
export const BALC = pp(1.6, 5.6, 5.0);

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STUMPS_HIT = V(0.06, 0.42, 0.05);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls; the side of the
 *  stumps he bowls from (Mankad left-arm over the wicket from the right, Ghulam Ahmed right-arm from the left) */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bowled"; run: number; who: string; side: number };
export const DELS: Del[] = [
  { rel: 31.05, hit: 31.72, to: STUMPS_HIT, kind: "bowled", run: 0.8, who: "mankad", side: 1 },
  { rel: 46.45, hit: 47.12, to: STUMPS_HIT, kind: "bowled", run: 0.8, who: "mankad", side: 1 },
  { rel: 48.35, hit: 49.02, to: STUMPS_HIT, kind: "bowled", run: 0.8, who: "ghulam", side: -1 },
];
export const delAt = (t: number) => (t < 40 ? DELS[0] : t < 47.7 ? DELS[1] : DELS[2]);
export type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const HITS: Hit[] = DELS.map((D, i) => ({ t0: D.hit, t1: D.hit + 0.55, from: STUMPS_HIT, to: V(i === 1 ? 0.5 : -0.4, 0.05, -4.2), h: 0.3, ground: true }));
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
/** the striker's stumps after each of the three dismissals shown (0 off stump cartwheels, 1 middle knocked flat) */
export function stumpsAt(t: number, end: 0 | 1) {
  if (end !== 0) return null;
  if (inT(t, DELS[0].hit, c("england1"))) return { kind: 0, u: seg(t, DELS[0].hit, DELS[0].hit + 2.6), t0: DELS[0].hit };
  if (inT(t, DELS[1].hit, c("ghulam"))) return { kind: 1, u: seg(t, DELS[1].hit, DELS[1].hit + 1.1), t0: DELS[1].hit };
  if (inT(t, DELS[2].hit, c("england2"))) return { kind: 0, u: seg(t, DELS[2].hit, DELS[2].hit + 2.0), t0: DELS[2].hit };
  return null;
}
/** the covers over the pitch on the rest day */
export const coversOn = (t: number) => inT(t, c("it"), c("but"));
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
const msgRel = (t: number) => { const m = msgAt(t), m0 = msgAt(c("then")); return V((m.x - m0.x) * 0.6, 0, (m.z - m0.z) * 0.6); };

export const SHOTS: Shot[] = [
  // 0 A king died: low under the pavilion, its flag coming down to half-mast (grey)
  sh(0, c("the"), [[0, ppA(2.5, 30, 3.5), ppA(0, -4, 20.5)], [c("the"), ppA(2.0, 28, 3.6), ppA(0, -4, 19.5)]], "grey"),
  // 1 The cricket stopped: square of the pitch, the players standing still, heads bowed
  sh(c("the"), c("days"), [[c("the"), A(-4.6, 1.35, 4.4), A(-0.2, 1.0, 1.4)], [c("days"), A(-4.2, 1.35, 4.2), A(-0.2, 1.0, 1.4)]], "late"),
  // 2 Days later, India won its first Test ever: India leaping round the pitch, the crowd up
  sh(c("days"), c("madras"), [[c("days"), A(4.2, 0.9, 1.5), A(0.4, 1.45, 7.6)], [c("madras"), A(3.6, 0.95, 2.1), A(0.4, 1.55, 7.6)]], "late"),
  // 3 Madras, February 1952: over the city, the palms and the sea, down onto Chepauk
  sh(c("madras"), c("india1"), [[c("madras"), A(-330, 170, -150), A(0, 0, 10)], [c("india1"), A(-200, 96, -86), A(0, 6, 10)]], "day"),
  // 4 India had played Test cricket for twenty years. Twenty-four Tests: the rack of 24 balls, Hazare beside it
  sh(c("india1"), c("not"), [[c("india1"), A(KX + 0.2, 1.3, KZ - 6.9), A(KX - 0.25, 0.88, KZ)], [c("not"), A(KX + 0.1, 1.25, KZ - 6.0), A(KX - 0.25, 0.86, KZ)]], "day"),
  // 5 Not one win: the scoreboard
  board(c("not"), c("englands"), "day"),
  // 6 England's captain is ill: Nigel Howard wrapped up on the pavilion terrace
  sh(c("englands"), c("so"), [[c("englands"), ppA(6.7, 11.7, 1.85), ppA(6.0, 8.4, 1.6)], [c("so"), ppA(6.6, 11.2, 1.85), ppA(6.0, 8.4, 1.65)]], "day"),
  // 7 so Donald Carr leads them out at Chepauk: England walking out toward us, the pavilion behind
  sh(c("so"), c("then"), [[c("so"), A(-4.6, 1.5, -15.8), A(-6.2, 1.6, -27)], [c("then"), A(-4.6, 1.5, -15.4), A(-6.2, 1.65, -27)]], "day", walkRel(c("so") - 0.6)),
  // 8 Then, that afternoon, news arrives from England: the telegram boy running to the pavilion
  sh(c("then"), c("king2"), [[c("then"), ppA(-12, 20, 1.6), ppA(-18, 11.5, 0.8)], [c("king2"), ppA(-11, 19.5, 1.7), ppA(-17, 11.5, 0.9)]], "late", msgRel),
  // 9 King George the Sixth has died: the pavilion, the flag coming down, the crowd on its feet in silence
  sh(c("king2"), c("theNext"), [[c("king2"), ppA(14, 44, 7), ppA(0, 0, 15)], [c("theNext"), ppA(11, 40, 7.5), ppA(0, 0, 15.5)]], "late"),
  // 10 The next day's play is called off: the scoreboard (grey)
  board(c("theNext"), c("it"), "grey"),
  // 11 It becomes a rest day, in mourning: the empty ground, the covers on, a slow crane
  sh(c("it"), c("but"), [[c("it"), A(13, 7, 31), A(0, 0, 9)], [c("but"), A(10, 13, 38), A(0, 0, 8)]], "grey"),
  // 12 But Vinoo Mankad's left-arm spin is waiting: front-on at his mark, the ball in his left hand
  sh(c("but"), c("n8"), [[c("but"), A(0.75, 1.55, 21.4), A(0.6, 1.5, 24.6)], [c("n8"), A(0.7, 1.55, 22.1), A(0.6, 1.55, 24.6)]], "day"),
  // 13 8 wickets for 55: behind the striker, Mankad wheeling in at us; the ball loops in
  sh(c("n8"), DELS[0].hit - 0.04, [[c("n8"), A(0.6, 1.55, -3.3), A(0.55, 1.25, 22)], [DELS[0].hit - 0.04, A(0.55, 1.5, -2.7), A(0.55, 1.25, 22)]], "day"),
  // 14 ...bowled: low and square of the stumps, the off stump cartwheeling
  sh(DELS[0].hit - 0.04, c("england1"), [[DELS[0].hit - 0.04, A(3.1, 0.55, 0.6), A(-0.1, 0.5, 0.2)], [c("england1"), A(2.6, 0.6, 0.2), A(-0.1, 0.5, -0.6)]], "day"),
  // 15 England, all out for 266: the scoreboard
  board(c("england1"), c("then2"), "day"),
  // 16 Then India bat: India's openers walking out toward us
  sh(c("then2"), c("pankaj"), [[c("then2"), A(-4.9, 1.45, -18.2), A(-6.0, 1.55, -27)], [c("pankaj"), A(-4.9, 1.45, -17.8), A(-6.0, 1.6, -27)]], "day", walkRel(c("then2") - 1.2)),
  // 17 Pankaj Roy makes a hundred: front-on at the crease, bat raised
  sh(c("pankaj"), c("polly"), [[c("pankaj"), A(gx + 0.4, 1.45, gz + 3.6), A(gx, 1.6, gz)], [c("polly"), A(gx + 0.3, 1.5, gz + 3.0), A(gx, 1.65, gz)]], "day"),
  // 18 Polly Umrigar, his first Test hundred, 130 not out: from the leg side, bat high
  sh(c("polly"), c("captain2"), [[c("polly"), A(gx - 2.6, 1.3, gz + 2.4), A(gx, 1.6, gz)], [c("captain2"), A(gx - 2.2, 1.35, gz + 2.1), A(gx, 1.65, gz)]], "day"),
  // 19 Captain Vijay Hazare declares: on the pavilion balcony, waving his batsmen in
  sh(c("captain2"), c("n457"), [[c("captain2"), ppA(2.6, 13.5, 7.4), ppA(1.6, 5.6, 5.75)], [c("n457"), ppA(2.4, 12.6, 7.4), ppA(1.6, 5.6, 5.8)]], "day"),
  // 20 at 457 for 9: the scoreboard
  board(c("n457"), c("mankad"), "day"),
  // 21 Mankad takes four more: low behind the stumps, Mankad coming in, the stumps blown back past us
  sh(c("mankad"), c("ghulam"), [[c("mankad"), A(0.35, 0.5, -2.4), A(0.25, 1.0, 20)], [c("ghulam"), A(0.35, 0.5, -2.2), A(0.25, 1.0, 20)]], "day"),
  // 22 Ghulam Ahmed takes four: behind the striker, the off-spinner in from the other side
  sh(c("ghulam"), c("england2"), [[c("ghulam"), A(0.5, 1.55, -3.3), A(-0.35, 1.25, 22)], [c("england2"), A(0.45, 1.5, -2.6), A(-0.35, 1.25, 22)]], "day"),
  // 23 England crumble for 183: the scoreboard, late
  board(c("england2"), c("india3"), "late"),
  // 24 India win by an innings and 8 runs: high over India's huddle, the crowd pouring up
  sh(c("india3"), c("mankads2"), [[c("india3"), A(-4.6, 3.4, 14.5), A(0.2, 1.3, 7.6)], [c("mankads2"), A(-3.8, 2.9, 13.4), A(0.2, 1.4, 7.6)]], "late"),
  // 25 Mankad's match haul: 12 wickets: Mankad by the rack of twelve balls
  sh(c("mankads2"), c("theSeries"), [[c("mankads2"), A(KX - 0.4, 1.2, KZ - 6.0), A(KX - 0.1, 0.62, KZ)], [c("theSeries"), A(KX - 0.3, 1.15, KZ - 5.2), A(KX - 0.1, 0.62, KZ)]], "late"),
  // 26 The series is drawn, one all: the two captains at the pavilion gate
  sh(c("theSeries"), c("twenty2"), [[c("theSeries"), ppA(4.5, 19.2, 1.55), ppA(0, 13.4, 1.5)], [c("twenty2"), ppA(4.0, 18.6, 1.6), ppA(0, 13.4, 1.55)]], "late"),
  // 27 Twenty years. Twenty-five Tests. One first victory: the rack of 25, the last ball gold
  sh(c("twenty2"), c("follow") - 0.03, [[c("twenty2"), A(KX + 0.15, 1.2, KZ - 6.8), A(KX - 0.05, 0.66, KZ)], [c("follow") - 0.03, A(KX + 0.1, 1.1, KZ - 5.4), A(KX - 0.05, 0.66, KZ)]], "late"),
  // 28 crane up over Chepauk in the evening, India on the field
  sh(c("follow") - 0.03, DUR + 0.1, [[c("follow") - 0.03, A(14, 6, -40), A(0, 6, 10)], [DUR, A(18, 48, -52), A(0, 0, 14)]], "late"),
];
export const KICKS: [number, number][] = [[T.died, 0.4], [T.stopped, 0.3], [T.won, 0.3], [T.win, 0.3], [T.died2, 0.4], [DELS[0].hit, 0.5], [T.n266, 0.3], [T.n457, 0.3], [DELS[1].hit, 0.5], [DELS[2].hit, 0.5], [T.n183, 0.3], [T.victory, 0.45]];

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
  if ([1, 2, 4, 6, 7, 8, 12, 16, 17, 18, 19, 24, 25, 26, 27].includes(idx)) { pos.y += 0.012 * Math.sin(t * 2.6); pos.x += 0.01 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  const flash = t >= DELS[0].hit - 0.02 && t < DELS[0].hit + 0.25 ? 0.3 * (1 - seg(t, DELS[0].hit - 0.02, DELS[0].hit + 0.25)) : 0;
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["king", "died", "stopped", "india", "first", "ever", "madras", "1952", "twenty", "years", "twenty-four", "not", "one", "win",
  "ill", "donald", "carr", "chepauk", "news", "george", "sixth", "called", "off", "rest", "day", "mourning", "vinoo", "mankad's", "left-arm", "spin",
  "8", "55", "266", "pankaj", "roy", "hundred", "polly", "umrigar", "130", "vijay", "hazare", "declares", "457", "9", "mankad", "four", "ghulam", "ahmed",
  "crumble", "183", "innings", "12", "drawn", "twenty-five", "victory", "follow"]);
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
  if (t < c("days")) out.push({ text: `FEBRUARY 1952`, top: 0.065, scale: back(seg(t, T.king - 0.1, T.king + 0.25)), size: 0.1, style: "title" });
  pill(T.won, c("madras"), `INDIA'S FIRST<br>TEST WIN`, 0.11);
  pill(T.madras, c("india1"), `MADRAS<br>${small("FEBRUARY 1952")}`, 0.11);
  pill(T.twenty, T.twentyFour - 0.05, `20 YEARS<br>${small("1932 - 1952")}`, 0.11);
  count(T.twentyFour, c("not"), T.twentyFour - 0.6, T.tests1, 24, (k) => `${k} TESTS<br>${small("INDIA SINCE 1932")}`, 0.11);
  pill(T.not, c("englands"), `WINS: 0`, 0.13);
  pill(T.captain, c("so"), `NIGEL HOWARD<br>${small("ENGLAND CAPTAIN · ILL")}`, 0.085);
  pill(T.donald, T.chepauk - 0.05, `DONALD CARR<br>${small("LEADS ENGLAND")}`, 0.095);
  pill(T.chepauk, c("then"), `CHEPAUK<br>${small("5TH TEST · DAY 1")}`, 0.11);
  pill(T.afternoon, T.news - 0.05, `THAT<br>AFTERNOON`, 0.11);
  pill(T.news, c("king2"), `NEWS FROM<br>ENGLAND`, 0.11);
  pill(T.george, c("theNext"), `KING GEORGE VI<br>${small("DIES · 6 FEB 1952")}`, 0.095);
  pill(T.called, c("it"), `NO PLAY`, 0.14);
  pill(T.rest, c("but"), `REST DAY<br>${small("7 FEBRUARY")}`, 0.12);
  pill(T.vinoo, c("n8"), `VINOO MANKAD<br>${small("LEFT-ARM SPIN")}`, 0.09);
  count(T.n8, c("england1"), T.n8 - 0.5, T.wickets + 0.3, 8, (k) => `${k} WICKET${k === 1 ? "" : "S"}<br>${small("MANKAD 8 FOR 55")}`, 0.11);
  pill(T.all, c("then2"), `ALL OUT<br>${small("ENGLAND 266")}`, 0.12);
  pill(T.india2, c("pankaj"), `INDIA BAT`, 0.13);
  pill(T.pankaj, c("polly"), `PANKAJ ROY<br>${small("111")}`, 0.11);
  pill(T.polly, T.n130 - 0.05, `POLLY UMRIGAR<br>${small("FIRST TEST HUNDRED")}`, 0.09);
  count(T.n130, c("captain2"), T.n130 - 0.4, T.notOut + 0.2, 130, (k) => `${k}${k === 130 ? "*" : ""}<br>${small("UMRIGAR NOT OUT")}`, 0.12);
  pill(T.vijay, c("n457"), `VIJAY HAZARE<br>${small("INDIA CAPTAIN · DECLARES")}`, 0.085);
  pill(T.n457, c("mankad"), `457 FOR 9<br>${small("DECLARED")}`, 0.12);
  pill(T.takes1, c("ghulam"), `+4 WICKETS<br>${small("MANKAD 4 FOR 53")}`, 0.11);
  pill(T.ghulam, c("england2"), `GHULAM AHMED<br>${small("4 WICKETS")}`, 0.095);
  pill(T.crumble, c("india3"), `ALL OUT 183`, 0.12);
  pill(T.win2, c("mankads2"), `INDIA WIN<br>${small("BY AN INNINGS & 8 RUNS")}`, 0.11);
  count(T.haul, c("theSeries"), T.haul - 0.2, T.wickets2 + 0.3, 12, (k) => `${k} WICKETS<br>${small("MANKAD IN THE MATCH")}`, 0.11);
  pill(T.drawn, c("twenty2"), `SERIES DRAWN<br>1 - 1`, 0.11);
  pill(T.twenty2, T.twentyFive - 0.05, `20 YEARS`, 0.13);
  pill(T.twentyFive, T.one - 0.05, `25 TESTS`, 0.13);
  pill(T.one, c("follow") - 0.03, `1ST WIN`, 0.14);
  if (inT(t, c("follow") - 0.03, 99)) out.push({ text: `INDIA'S FIRST TEST WIN<br>${small("MADRAS · 10 FEBRUARY 1952")}`, top: 0.065, scale: pop(c("follow")), size: 0.075, style: "title" });
  return out;
}
