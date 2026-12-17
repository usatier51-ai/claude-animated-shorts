// Timeline of NINE DAYS (Lord's, 25 June 1932, India's first Test: Mohammad Nissar bowls Herbert Sutcliffe and
// Percy Holmes, nine days after the two Yorkshire openers put on a world-record 555 against Essex at Leyton).
// Every time is a word of the ElevenLabs narration (voice/words.json, exact word times): P("phrase") = film time that
// phrase starts.
// One ground, dressed two ways: LORD'S (a red-brick pavilion with two towers behind the striker, low covered stands,
// a hand-turned scoreboard, London roofs and plane trees; day and late afternoon) and LEYTON (Essex's ground: a small
// wooden pavilion, a thinner crowd, a hazier summer light).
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
export const NF = 1784;   // ceil(DUR * FPS)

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
  nine: P("Nine"), days: P("days."), world: P("world", 0), holders: P("holders."),
  june: P("June"), y1932: P("1932."), yorkshire: P("Yorkshire"), percy: P("Percy"), holmes: P("Holmes", 0), herbert: P("Herbert"), sutcliffe: P("Sutcliffe", 0),
  put: P("put"), n555: P("555", 0), together: P("together."), a: P("A world"), world2: P("world", 1), stand: P("stand."),
  nine2: P("Nine", 1), later: P("later,"), lords: P("Lord's", 0), to: P("to face"), brand: P("brand"), team: P("team."),
  india1: P("India,"), playing: P("playing"), first1: P("first Test"), ever: P("ever."),
  the1: P("The new"), ball: P("ball"), fast: P("fast"), mohammad: P("Mohammad"), nissar: P("Nissar.", 0),
  sutc2: P("Sutcliffe", 1), bowled1: P("Bowled!"), stumps: P("Stumps"), cartwheeling: P("cartwheeling."),
  indias: P("India's"), firstEver: P("first ever"), wicket: P("wicket."),
  holmes2: P("Holmes", 1), bowled2: P("Bowled too!"), too: P("too!"),
  then: P("Then"), frank: P("Frank"), woolley: P("Woolley"), run: P("run out."), out: P("out", 1),
  england: P("England are"), n19: P("19"), n3: P("3,"), inside: P("inside"), hour: P("hour."),
  nissar2: P("Nissar finishes"), five: P("five wickets,"), wickets: P("wickets,"), theFirst: P("the first five"), haul: P("haul"), indian: P("Indian"), tests: P("Tests."),
  englands: P("England's"), captain: P("captain"), douglas: P("Douglas"), jardine: P("Jardine"), dug: P("dug"),
  and: P("and India"), lost: P("lost,"), n158: P("158"), runs1: P("runs.", 0),
  but: P("But"), think: P("think"), against: P("Against"), essex: P("Essex,"), took: P("took"), n555b: P("555", 1), runs2: P("runs to"), separate: P("separate"), two: P("two", 1),
  at: P("At Lord's", 1), lords2: P("Lord's", 1), india3: P("India needed"), needed: P("needed"), eight: P("eight."), follow: P("Follow for"),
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
export type Set = "day" | "late" | "leyton" | "studio";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the pavilion, behind the striker; the gate on the rope before it */
export const TUNNEL_A = Math.PI + 0.25;
export const GATE = (() => { const a = TUNNEL_A; return new THREE.Vector3(WK.cx + 60.5 * Math.sin(a) * (WK.rx / 60), 0, WK.cz + 60.5 * Math.cos(a) * (WK.rz / 60)); })();
/** the hand-turned scoreboard on the stand on the off side, beyond the bowler */
export const SCREEN = (() => { const a = 0.62, p = around(88, a); return { x: p.x, z: p.z, y: 21, yaw: Math.atan2(WK.cx - p.x, WK.cz - p.z), a }; })();
/** the keeper (standing back), the bowler's-end umpire */
export const KEEP = new THREE.Vector3(0.35, 0, -12.5);
export const SLIP = new THREE.Vector3(1.75, 0, -12.3);
export const UMP = new THREE.Vector3(0.9, 0, BEND + 1.7);
/** the rack of Nissar's five wickets on the outfield (off side, in front of the far stand) */
export const STK = new THREE.Vector3(14, 0, 36);
/** the hook: the two openers walking out to bat, the camera behind them */
export const hookWalk = (t: number, side: number) => new THREE.Vector3(side * 0.75, 0, -15.5 + 1.15 * t);
/** India taking the field: a loose group walking out of the pavilion (shot 6) */
export const OUT0 = new THREE.Vector3(-6.0, 0, -25.0);
export const outWalk = (t: number, i: number) => new THREE.Vector3(OUT0.x + [0, -1.6, 1.5, -3.0, 2.9, -0.7, 0.9, -2.2, 2.2][i], 0, OUT0.z - [0, 1.3, 1.1, 2.4, 2.2, 3.4, 3.0, 4.3, 4.6][i] + 1.1 * Math.max(0, t - (T.to - 0.6)));
/** Nissar walking off at the end of the Test (shot 21), toward the pavilion gate */
export const WALK0 = new THREE.Vector3(-0.6, 0, 6.5);
export const vzWalk = (t: number) => { const d = GATE.clone().sub(WALK0).setY(0).normalize(); return WALK0.clone().addScaledVector(d, 1.1 * Math.max(0, t - (T.but - 0.6))); };
const vzWalkRel = (t: number) => vzWalk(t).sub(WALK0);

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const REL = V(-0.15, 2.12, 19.35), PITCH = V(0.05, 0.036, 4.6);
const STUMPS_HIT = V(0.06, 0.42, 0.05);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bowled"; run: number; who: string };
/** Nissar to Sutcliffe, then to Holmes: both bowled */
export const DELS: Del[] = [
  { rel: 24.55, hit: 24.98, to: STUMPS_HIT, kind: "bowled", run: 1.2, who: "nissar" },
  { rel: 30.5, hit: 30.92, to: STUMPS_HIT, kind: "bowled", run: 1.0, who: "nissar" },
];
export const delAt = (t: number) => (t < 27.6 ? DELS[0] : DELS[1]);
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
/** the run out: Woolley sets off, the throw from cover breaks the bowler's stumps before he is home */
export const RO = { go: 32.15, thr: 32.62, hit: 33.08, from: V(7.2, 1.6, 13.2), to: V(0.05, 0.5, BEND) };
export type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const HITS: Hit[] = [
  { t0: DELS[0].hit, t1: DELS[0].hit + 0.55, from: STUMPS_HIT, to: V(-0.4, 0.05, -4.2), h: 0.3, ground: true },     // on through the stumps
  { t0: DELS[1].hit, t1: DELS[1].hit + 0.55, from: STUMPS_HIT, to: V(0.5, 0.05, -4.0), h: 0.25, ground: true },
  { t0: RO.thr, t1: RO.hit, from: RO.from, to: RO.to, h: 0.9 },                                                       // the throw
];
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) return { pos: arcTo(h.from, h.to, h.h, seg(t, h.t0, h.t1)), vis: true, spin: t * 24 };
  if (inT(t, RO.hit, RO.hit + 0.5)) { const u = seg(t, RO.hit, RO.hit + 0.5); return { pos: RO.to.clone().add(V(0.3 * u, -0.45 * u, 1.6 * u)), vis: true, spin: t * 10 }; }
  if (inT(t, T.the1 - 0.2, c("sutc2"))) return { pos: V(0, 0, 0), vis: false, spin: 0 };   // in Nissar's hand (drawn on the card)
  const D = delAt(t);
  if (t >= D.rel && t < D.hit) {
    const s = seg(t, D.rel, D.hit), sp = 0.75;
    if (s < sp) { const k = s / sp; return { pos: REL.clone().lerp(PITCH, k).add(V(0.06 * Math.sin(Math.PI * k), 0.6 * 4 * k * (1 - k), 0)), vis: true, spin: t * 34 }; }
    const k = (s - sp) / (1 - sp); return { pos: PITCH.clone().lerp(D.to, k).setY(lerp(0.036, D.to.y, Math.sqrt(k))), vis: true, spin: t * 34 };
  }
  return { pos: REL.clone(), vis: false, spin: 0 };
}
/** the bowler: running in, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through) */
export function bowlerAt(t: number) {
  const D = delAt(t), tr = D.rel, run0 = tr - D.run;
  if (t < run0 - 0.6 || t > tr + 2.6) return null;
  const stride = 0.5, z0 = 19.7 + 4.4 * D.run, zr = 19.7;
  const u = clamp((t - run0) / (tr - stride - run0));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65), arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { arm = 0.6 + 0.4 * eout(seg(t, tr, tr + 0.45)); z = zr - 1.6 * eout(seg(t, tr, tr + 1.3)); }
  return { pos: V(-0.55, 0, z), arm, running: t >= run0 && t < tr - stride, phase: (t - run0) * 1.9, who: D.who };
}
/** the striker's bat: 0 stance .. 1 backlift .. 2 the forward push, playing down the wrong line */
export function swingAt(t: number) {
  const D = delAt(t);
  const tap = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < D.rel - 0.5 ? 1 : 0);
  if (t < D.rel - 0.3) return tap;
  if (t < D.hit - 0.12) return ease(seg(t, D.rel - 0.3, D.rel + 0.25));
  return 1 + 0.9 * eout(seg(t, D.hit - 0.12, D.hit + 0.3));
}
/** the stumps: which end is broken and how far the flight has got (0 standing .. 1 landed); k = 0, 1, 2 the three
 *  stumps (leg, middle, off). Restored between the dismissals. */
export function stumpsAt(t: number, end: 0 | 1) {
  if (end === 0) {
    if (inT(t, DELS[0].hit, c("holmes2"))) return { kind: 0, u: seg(t, DELS[0].hit, DELS[0].hit + 2.6), t0: DELS[0].hit };
    if (inT(t, DELS[1].hit, c("then"))) return { kind: 1, u: seg(t, DELS[1].hit, DELS[1].hit + 1.1), t0: DELS[1].hit };
  } else if (inT(t, RO.hit, c("england"))) return { kind: 2, u: seg(t, RO.hit, RO.hit + 0.8), t0: RO.hit };
  return null;
}
/** running between the wickets at Leyton (shots 3 and 22) */
export const RUNS: [number, number][] = [[9.05, 10.35], [48.15, 49.45]];
export const runU = (t: number) => { for (const [a, b] of RUNS) if (inT(t, a - 1, b + 0.15)) return ease(seg(t, a, b)); return 0; };
const runRel = (t: number) => V(0, 0, GUARD.z + (BEND - 1.0 - GUARD.z) * runU(t));
/** Woolley's run: from the striker's end, stranded short of the bowler's crease */
export const woolleyAt = (t: number) => V(-0.75, 0, lerp(GUARD.z, BEND - 2.4, ease(seg(t, RO.go, RO.hit + 0.25))));
/** his partner, coming the other way */
export const partnerAt = (t: number) => V(0.85, 0, lerp(NONST.z, GUARD.z + 1.0, ease(seg(t, RO.go + 0.1, RO.hit + 0.15))));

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
const KX = STK.x, KZ = STK.z, UX = UMP.x, UZ = UMP.z;
const VW = WALK0, gateDir = GATE.clone().sub(WALK0).setY(0).normalize();
function c(k: string) { return (T as any)[k] - 0.12; }
const hookRel = (t: number) => V(0, 0, 1.15 * t);
const outRel = (t: number) => V(0, 0, 1.1 * Math.max(0, t - (T.to - 0.6)));
const roRel = (t: number) => V(0, 0, 0.5 * (woolleyAt(t).z - GUARD.z));

export const SHOTS: Shot[] = [
  // 0 Nine days... world record holders: behind the two openers walking out at Lord's
  sh(0, c("june"), [[0, A(0.2, 1.6, -22.6), A(-0.2, 1.3, 6)], [c("june"), A(0.1, 1.55, -22.1), A(-0.2, 1.25, 6)]], "day", hookRel),
  // 1 June 1932: over the rooftops down onto Leyton
  sh(c("june"), c("yorkshire"), [[c("june"), A(-300, 150, -260), A(0, 0, 10)], [c("yorkshire"), A(-190, 92, -165), A(0, 6, 10)]], "leyton"),
  // 2 Yorkshire openers Percy Holmes and Herbert Sutcliffe: side-on, the two of them meet mid-pitch
  sh(c("yorkshire"), c("put"), [[c("yorkshire"), A(7.4, 1.35, 10.0), A(0, 1.4, 10.0)], [c("put"), A(6.6, 1.4, 10.0), A(0, 1.45, 10.0)]], "leyton"),
  // 3 put on 555 together: side-on, wide; they run
  sh(c("put"), c("a"), [[c("put"), A(-11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [c("a"), A(-11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "leyton", runRel),
  // 4 A world record opening stand: Leyton's scoreboard
  sh(c("a"), c("nine2"), [[c("a"), sp(62, 17, 0.5), SCL], [c("nine2"), sp(56, 17.5, 0.15), SCL]], "leyton"),
  // 5 Nine days later, they walk out at Lord's: over London to the pavilion and the ground
  sh(c("nine2"), c("to"), [[c("nine2"), A(160, 120, 260), A(0, 0, 0)], [c("to"), A(95, 62, 160), A(-4, 4, -10)]], "day"),
  // 6 to face a brand new Test team: India walking out of the pavilion toward us
  sh(c("to"), c("india1"), [[c("to"), A(-4.6, 1.5, -15.8), A(-6.2, 1.6, -27)], [c("india1"), A(-4.6, 1.5, -15.4), A(-6.2, 1.65, -27)]], "day", outRel),
  // 7 India, playing their first Test match ever: high behind the bowler, the field set, the pavilion beyond
  sh(c("india1"), c("the1"), [[c("india1"), A(9, 8.5, 40), A(-3, 0, -2)], [c("the1"), A(7, 7.5, 36), A(-3, 0.5, -2)]], "day"),
  // 8 The new ball goes to fast bowler Mohammad Nissar: front-on at his mark
  sh(c("the1"), c("sutc2"), [[c("the1"), A(-0.2, 1.55, 21.6), A(-0.55, 1.5, 25.6)], [c("sutc2"), A(-0.25, 1.55, 22.3), A(-0.55, 1.55, 25.6)]], "day"),
  // 9 Sutcliffe? behind him at the crease, Nissar running in at us
  sh(c("sutc2"), c("bowled1"), [[c("sutc2"), A(0.45, 1.55, -3.3), A(-0.35, 1.25, 22)], [c("bowled1"), A(0.4, 1.5, -2.6), A(-0.35, 1.25, 22)]], "day"),
  // 10 Bowled! low and square of the stumps
  sh(c("bowled1"), c("stumps"), [[c("bowled1"), A(3.1, 0.55, 0.6), A(-0.1, 0.5, 0.2)], [c("stumps"), A(2.8, 0.55, 0.3), A(-0.1, 0.5, 0.0)]], "day"),
  // 11 Stumps cartwheeling: low behind the stumps, following the off stump back toward the keeper
  sh(c("stumps"), c("indias"), [[c("stumps"), A(2.0, 1.25, 1.4), A(0.2, 0.75, -3.0)], [c("indias"), A(2.1, 1.15, 0.6), A(0.4, 0.4, -4.6)]], "day"),
  // 12 India's first ever Test wicket: Nissar and the fielders leap round the pitch
  sh(c("indias"), c("holmes2"), [[c("indias"), A(4.2, 0.9, 1.5), A(0.6, 1.45, 7.0)], [c("holmes2"), A(3.8, 0.95, 1.9), A(0.6, 1.5, 7.0)]], "day"),
  // 13 Holmes? behind him at the crease
  sh(c("holmes2"), c("bowled2"), [[c("holmes2"), A(0.5, 1.5, -3.0), A(-0.35, 1.25, 22)], [c("bowled2"), A(0.45, 1.5, -2.5), A(-0.35, 1.25, 22)]], "day"),
  // 14 Bowled too! low, from the leg side
  sh(c("bowled2"), c("then"), [[c("bowled2"), A(-3.0, 0.6, 0.9), A(0.1, 0.5, 0.0)], [c("then"), A(-2.7, 0.6, 0.6), A(0.1, 0.5, -0.2)]], "day"),
  // 15 Then Frank Woolley is run out: side-on, wide, tracking him down the pitch; the throw from cover
  sh(c("then"), c("england"), [[c("then"), A(-13.5, 2.6, 6.0), A(0, 0.9, 6.0)], [c("england"), A(-13.5, 2.6, 6.0), A(0, 0.9, 6.0)]], "day", roRel),
  // 16 England are 19 for 3, inside half an hour: the scoreboard
  sh(c("england"), c("nissar2"), [[c("england"), sp(62, 17, 0.5), SCL], [c("nissar2"), sp(56, 17.5, 0.15), SCL]], "day"),
  // 17 Nissar finishes with five wickets: five balls on the rack, Nissar beside it
  sh(c("nissar2"), c("theFirst"), [[c("nissar2"), A(KX + 0.1, 1.15, KZ - 5.8), A(KX - 0.2, 0.5, KZ)], [c("theFirst"), A(KX + 0.05, 1.15, KZ - 5.2), A(KX - 0.2, 0.52, KZ)]], "day"),
  // 18 the first five-wicket haul by an Indian in Tests: Nissar raises his cap to the stands
  sh(c("theFirst"), c("englands"), [[c("theFirst"), A(1.6, 0.95, 4.2), A(-0.6, 1.55, 8.4)], [c("englands"), A(1.3, 1.0, 4.8), A(-0.6, 1.6, 8.4)]], "day"),
  // 19 England's captain Douglas Jardine dug in: close on him at the crease
  sh(c("englands"), c("and"), [[c("englands"), A(gx + 0.35, 1.45, gz + 3.5), A(gx, 1.55, gz)], [c("and"), A(gx + 0.3, 1.5, gz + 3.0), A(gx, 1.6, gz)]], "day"),
  // 20 and India still lost, by 158 runs: the scoreboard, late
  sh(c("and"), c("but"), [[c("and"), sp(62, 17, 0.5), SCL], [c("but"), sp(56, 17.5, 0.15), SCL]], "late"),
  // 21 But think about this: Nissar walking off, the camera backing away ahead of him
  sh(c("but"), c("against"), [[c("but"), A(VW.x + gateDir.x * 5.4 - gateDir.z * 0.3, 1.3, VW.z + gateDir.z * 5.4 + gateDir.x * 0.3), A(VW.x, 1.35, VW.z)], [c("against"), A(VW.x + gateDir.x * 4.8 - gateDir.z * 0.25, 1.35, VW.z + gateDir.z * 4.8 + gateDir.x * 0.25), A(VW.x, 1.45, VW.z)]], "late", vzWalkRel),
  // 22 Against Essex, it took 555 runs: Leyton again, the two of them running
  sh(c("against"), c("runs2"), [[c("against"), A(11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [c("runs2"), A(11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "leyton", runRel),
  // 23 to separate those two: Leyton's scoreboard at 555
  sh(c("runs2"), c("at"), [[c("runs2"), sp(58, 17.5, -0.3), SCL], [c("at"), sp(53, 18, -0.5), SCL]], "leyton"),
  // 24 At Lord's, India needed just eight: Lord's scoreboard at 8 for 1
  sh(c("at"), c("follow") - 0.03, [[c("at"), sp(62, 17, 0.5), SCL], [c("follow") - 0.03, sp(55, 17.5, 0.1), SCL]], "day"),
  // 25 crane up over Lord's in the evening, Nissar's team on the field
  sh(c("follow") - 0.03, DUR + 0.1, [[c("follow") - 0.03, A(14, 6, -40), A(0, 6, 10)], [DUR, A(18, 48, -52), A(0, 0, 14)]], "late"),
];
export const KICKS: [number, number][] = [[T.days, 0.3], [T.n555, 0.3], [T.bowled1, 0.5], [DELS[0].hit, 0.4], [DELS[1].hit, 0.5], [RO.hit, 0.4], [T.n19, 0.3], [T.n158, 0.3], [T.eight, 0.45]];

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
  // a handheld breath on the walking, close-up and celebration shots
  const idx = SHOTS.indexOf(shot);
  if ([0, 2, 6, 8, 12, 17, 18, 19, 21].includes(idx)) { pos.y += 0.012 * Math.sin(t * 2.6); pos.x += 0.01 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  const flash = t >= DELS[0].hit - 0.02 && t < DELS[0].hit + 0.25 ? 0.3 * (1 - seg(t, DELS[0].hit - 0.02, DELS[0].hit + 0.25)) : 0;
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["nine", "days", "world", "record", "1932", "yorkshire", "percy", "holmes", "herbert", "sutcliffe", "555", "lord's",
  "brand", "new", "india", "first", "ever", "mohammad", "nissar", "bowled", "stumps", "cartwheeling", "wicket", "too", "frank", "woolley", "run", "out",
  "19", "3", "half", "five", "haul", "indian", "douglas", "jardine", "lost", "158", "essex", "separate", "eight", "follow"]);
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
  if (t < c("june")) out.push({ text: `9 DAYS`, top: 0.06, scale: back(seg(t, T.nine - 0.1, T.nine + 0.25)), size: 0.15, style: "title" });
  pill(T.world, c("june"), `WORLD RECORD<br>HOLDERS`, 0.09, 0.17);
  pill(T.june, c("yorkshire"), `JUNE 1932<br>${small("LEYTON · ESSEX v YORKSHIRE")}`, 0.1);
  pill(T.percy, T.herbert - 0.05, `PERCY HOLMES`, 0.1);
  pill(T.herbert, c("put"), `HERBERT<br>SUTCLIFFE`, 0.1);
  if (inT(t, T.put - 0.05, c("a"))) {
    const n = Math.round(555 * ease(seg(t, T.put, T.together + 0.2)));
    out.push({ text: `${n}<br>${small("FIRST-WICKET STAND")}`, top: 0.07, scale: pop(T.put - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.world2, c("nine2"), `WORLD RECORD`, 0.11);
  pill(T.nine2, T.lords - 0.05, `9 DAYS LATER`, 0.11);
  pill(T.lords, c("to"), `LORD'S<br>${small("25 JUNE 1932")}`, 0.11);
  pill(T.brand, c("india1"), `A BRAND NEW<br>TEST TEAM`, 0.1);
  pill(T.india1, c("the1"), `INDIA'S<br>FIRST TEST`, 0.11);
  pill(T.mohammad, c("sutc2"), `MOHAMMAD NISSAR<br>${small("FAST BOWLER")}`, 0.085);
  pill(T.bowled1, c("stumps"), `BOWLED!`, 0.14);
  pill(T.indias, c("holmes2"), `INDIA'S FIRST<br>TEST WICKET`, 0.1);
  pill(T.bowled2, c("then"), `BOWLED!<br>${small("HOLMES")}`, 0.13);
  pill(T.run, c("england"), `WOOLLEY<br>RUN OUT`, 0.11);
  pill(T.inside, c("nissar2"), `INSIDE<br>HALF AN HOUR`, 0.09);
  if (inT(t, T.five - 0.05, c("theFirst"))) {
    const n = Math.round(5 * ease(seg(t, T.five - 0.1, T.wickets + 0.4)));
    out.push({ text: `${n} WICKET${n === 1 ? "" : "S"}<br>${small("NISSAR 5 FOR 93")}`, top: 0.07, scale: pop(T.five - 0.05), size: 0.11, style: "pill" });
  }
  pill(T.theFirst, c("englands"), `FIRST INDIAN<br>5-WICKET HAUL<br>${small("IN TESTS")}`, 0.085);
  pill(T.douglas, c("and"), `DOUGLAS JARDINE<br>${small("ENGLAND CAPTAIN · 79 & 85*")}`, 0.08);
  pill(T.lost, c("but"), `ENGLAND WON<br>${small("BY 158 RUNS")}`, 0.11);
  if (inT(t, T.took - 0.05, c("runs2"))) {
    const n = Math.round(555 * ease(seg(t, T.took, T.runs2 - 0.1)));
    out.push({ text: `${n}<br>${small("v ESSEX")}`, top: 0.07, scale: pop(T.took - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.runs2, c("at"), `555 RUNS<br>${small("TO PART THEM")}`, 0.11);
  pill(T.eight, c("follow") - 0.03, `JUST 8<br>${small("AT LORD'S")}`, 0.12);
  if (inT(t, c("follow") - 0.03, 99)) out.push({ text: `MOHAMMAD NISSAR<br>${small("LORD'S · 25 JUNE 1932")}`, top: 0.065, scale: pop(c("follow")), size: 0.075, style: "title" });
  return out;
}
