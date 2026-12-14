// Timeline of THE ANSWER (Virat Kohli's 136 against Sri Lanka, 1st ODI, Visakhapatnam, 13 December 2026, after a lean
// tour of New Zealand). Every time is a word of the ElevenLabs narration (voice/words.json, exact word times):
// P("phrase") = film time that phrase starts.
// Three sets side by side along x: VIZAG (a floodlit two-tier bowl among green hills, the sea beyond, a giant screen;
// afternoon, late afternoon and the floodlit night of Sri Lanka's chase), a NEW ZEALAND ground (x = -3000: grass banks,
// a white pavilion with a scoreboard on its roof, hills, an overcast sky), and a TV STUDIO (x = 600: a debate desk in
// front of a video wall). +y up, metres. The pitch runs along z: the striker's stumps at z = 0, the bowler's at z = 20.12.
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
  zero: P("Zero."), then0: P("Then five."), five: P("five."), people: P("People"), asked: P("asked:"), virat: P("Virat"), finished: P("finished?"),
  last: P("Last month"), nz: P("New Zealand,"), scored: P("scored"), n86: P("eighty-six"), runs: P("runs in"), four: P("four innings."), innings: P("innings."),
  with0: P("With the World"), wc: P("World Cup"), next: P("next year,"), question: P("question got"), louder: P("louder:"), should: P("should he"), team: P("team?"),
  on: P("On the thirteenth"), dec13: P("thirteenth"), december: P("December,"), vizag: P("Visakhapatnam,"), against: P("against Sri Lanka…"), he1: P("he answered."), answered1: P("answered.", 0),
  he2: P("He was dropped"), dropped: P("dropped"), early: P("early,"), and1: P("and Sri Lanka paid"), paid: P("paid"),
  fifty: P("Fifty,"), n41: P("forty-one", 0), and2: P("and out came"), out: P("out came"), celebration: P("celebration:"), let: P("let the bat"), bat: P("bat do"), talking: P("talking."),
  then1: P("Then a hundred,"), hundred: P("a hundred,", 0, 1), n83: P("eighty-three."), his56: P("His fifty-sixth"), n56: P("fifty-sixth"), odi: P("internationals."),
  his11: P("His eleventh"), eleventh: P("eleventh"), most: P("most"), anyone: P("anyone,"), single: P("single"),
  and3: P("And counting"), domestic: P("domestic"), n61: P("sixty-first"), one: P("one more"), more: P("more than"), sachin: P("Sachin"),
  with2: P("With Rohit"), rohit: P("Rohit"), madeH: P("made a hundred", 0, 2), he3: P("he added"), added: P("added"), n230: P("thirty."),
  kohli2: P("Kohli finished", 1), n136: P("thirty-six,"), off96: P("off ninety-six"), n96: P("ninety-six"),
  and4: P("And the twist?"), twist: P("twist?"), india: P("India still"), lost: P("lost."), sri3: P("Sri Lanka chased"), chased: P("chased"), n341: P("forty-one", 1),
  with3: P("with forty-seven"), n47: P("forty-seven"), spare: P("spare."), but: P("But the question"), kohli3: P("about Kohli?", 0, 1), answered2: P("answered.", 1), follow: P("Follow for"),
};

// ---------------- the places ----------------
/** Vizag: the boundary rope an ellipse of base radius 60 stretched by SX, SZ round the middle of the pitch */
export const WK = { cx: 0, cz: 10, rx: 61, rz: 65 };
export const SX = WK.rx / 60, SZ = WK.rz / 60;
/** a point round the ground at base radius r, angle a (x = r sin a, z = r cos a); a = 0 is behind the bowler */
export const around = (r: number, a: number) => new THREE.Vector3(WK.cx + r * Math.sin(a) * SX, 0, WK.cz + r * Math.cos(a) * SZ);
/** the stands: the height of the seating at base radius r (the lower tier 66..90, a walkway, the upper tier 93..116) */
export const standY = (r: number) => (r < 66 ? 0 : r <= 90 ? 1.6 + (r - 66) * 0.42 : r < 93 ? 12.0 : r <= 116 ? 14.8 + (r - 93) * 0.6 : 28.6);
/** the TV studio and the New Zealand ground */
export const STUDIO = { x: 600, z: 0 };
export const NZ = { x: -3000, z: 10, r: 62 };
export const aroundNZ = (r: number, a: number) => new THREE.Vector3(NZ.x + r * Math.sin(a), 0, NZ.z + r * Math.cos(a));
export type Set = "day" | "late" | "night" | "nz" | "studio";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the players' tunnel in the pavilion stand and the gate on the rope before it */
export const TUNNEL_A = Math.PI + 0.25;
export const GATE = (() => { const a = TUNNEL_A; return new THREE.Vector3(WK.cx + 60.5 * Math.sin(a) * (WK.rx / 60), 0, WK.cz + 60.5 * Math.cos(a) * (WK.rz / 60)); })();
/** the giant screen on the stand on the off side, beyond the bowler */
export const SCREEN = (() => { const a = 0.62, p = around(112, a); return { x: p.x, z: p.z, y: 33, yaw: Math.atan2(WK.cx - p.x, WK.cz - p.z), a }; })();
/** New Zealand: the pavilion (behind the striker), its gate on the rope, the scoreboard on its roof */
export const PAV = aroundNZ(78, Math.PI);
export const NZGATE = aroundNZ(61, Math.PI);
export const BOARD = { x: NZ.x, z: PAV.z + 2.5, y: 12.6, w: 11, h: 8.4 };
/** Kohli walking off in New Zealand (the hook) */
export const nzWalk = (t: number) => new THREE.Vector3(NZ.x - 0.3, 0, -24 - 1.25 * t);
/** third man (Chameera, the drop) */
export const TM = new THREE.Vector3(23, 0, -27);
/** the record racks of balls on the outfield (off side, in front of the far stand) */
export const STK = new THREE.Vector3(14, 0, 36);

// ---------------- the ball ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const REL = V(-0.15, 2.12, 19.35), PITCH = V(0.05, 0.036, 5.2);
const AT_BAT = V(-0.12, 0.5, 1.8), AT_EDGE = V(0.05, 0.62, 1.5);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bat" | "edge"; run: number; who: string };
/** Kohli's drive (Sri Lanka paid for it), Rohit's push for the runs, Mendis's big hit under the lights */
export const DELS: Del[] = [
  { rel: 21.28, hit: 21.76, to: AT_BAT, kind: "bat", run: 1.8, who: "asitha" },
  { rel: 46.62, hit: 47.1, to: AT_BAT, kind: "bat", run: 1.8, who: "asitha" },
  { rel: 56.95, hit: 57.43, to: AT_BAT, kind: "bat", run: 2.0, who: "india" },
];
export const delAt = (t: number) => (t < 40 ? DELS[0] : t < 52 ? DELS[1] : DELS[2]);
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
/** the drop: the edge into Chameera's hands at third man, and where it spills */
export const HANDS = V(TM.x - 0.35, 0.55, TM.z + 0.45);
/** hits after contact: lofted (start, end, landing, peak) or along the ground */
type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean };
export const HITS: Hit[] = [
  { t0: 19.45, t1: 20.55, from: AT_EDGE, to: HANDS, h: 1.6 },                                        // the edge to third man
  { t0: 21.76, t1: 23.3, from: AT_BAT, to: V(40, 0.036, 42), h: 0, ground: true },                    // the drive through the covers: four
  { t0: 47.1, t1: 48.6, from: AT_BAT, to: V(-13, 0.036, 21), h: 0, ground: true },                    // Rohit pushes into the leg side: they run
  { t0: 57.43, t1: 59.1, from: AT_BAT, to: (() => { const p = around(82, -0.42); p.y = standY(82) + 0.8; return p; })(), h: 24 }, // Mendis: six
];
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) {
    const u = seg(t, h.t0, h.t1);
    if (h.ground) { const s = 1 - (1 - u) ** 2; return { pos: h.from.clone().lerp(h.to, s).setY(Math.max(0.036, h.from.y * (1 - u * 6))), vis: true, spin: t * 30 }; }
    return { pos: arcTo(h.from, h.to, h.h, u), vis: true, spin: t * 24 };
  }
  // the drop: out of his hands, up, and onto the grass
  if (inT(t, 20.55, 21.4)) { const a = t - 20.55; return { pos: V(HANDS.x + 0.9 * a, Math.max(0.036, HANDS.y + 1.9 * a - 4.9 * a * a), HANDS.z - 0.7 * a), vis: true, spin: t * 18 }; }
  const D = delAt(t);
  if (t >= D.rel && t < D.hit) {
    const s = seg(t, D.rel, D.hit), sp = 0.72;
    if (s < sp) { const k = s / sp; return { pos: REL.clone().lerp(PITCH, k).add(V(0.06 * Math.sin(Math.PI * k), 0.6 * 4 * k * (1 - k), 0)), vis: true, spin: t * 34 }; }
    const k = (s - sp) / (1 - sp); return { pos: PITCH.clone().lerp(D.to, k).setY(lerp(0.036, D.to.y, Math.sqrt(k))), vis: true, spin: t * 34 };
  }
  return { pos: REL.clone(), vis: false, spin: 0 };
}
/** the bowler: running in, the delivery stride (arm 0 gather .. 0.6 release .. 1 follow-through) */
export function bowlerAt(t: number) {
  const D = delAt(t), tr = D.rel, run0 = tr - D.run;
  if (t < run0 - 0.6 || t > tr + 2.6) return null;
  const stride = 0.55, z0 = 19.7 + 4.4 * D.run, zr = 19.7;
  const u = clamp((t - run0) / (tr - stride - run0));
  let z = lerp(z0, zr + 0.6, ease(u) * 0.35 + u * 0.65), arm = 0;
  if (t > tr - stride) { arm = 0.6 * ease(seg(t, tr - stride, tr)); z = lerp(zr + 0.6, zr, seg(t, tr - stride, tr)); }
  if (t >= tr) { arm = 0.6 + 0.4 * eout(seg(t, tr, tr + 0.45)); z = zr - 1.6 * eout(seg(t, tr, tr + 1.3)); }
  return { pos: V(-0.55, 0, z), arm, running: t >= run0 && t < tr - stride, phase: (t - run0) * 1.9, who: D.who };
}
/** the striker's bat: 0 stance .. 1 backlift .. 2 through the line .. 3 the high follow-through (a big hit) */
export function swingAt(t: number) {
  const D = delAt(t);
  const tap = 0.06 * Math.max(0, Math.sin(t * 5.2)) * (t < D.rel - 0.5 ? 1 : 0);
  if (t < D.rel - 0.3) return tap;
  if (t < D.hit - 0.12) return ease(seg(t, D.rel - 0.3, D.rel + 0.25));
  const big = D === DELS[2], push = D === DELS[1];
  return 1 + (push ? 1.0 : 2) * eout(seg(t, D.hit - 0.12, D.hit + (big ? 0.5 : 0.28)));
}
/** running between the wickets: Kohli and Rohit (shot 22) */
export const RUNS: [number, number][] = [[47.3, 48.95]];
export const runU = (t: number) => { for (const [a, b] of RUNS) if (inT(t, a - 1, b + 1.5)) return ease(seg(t, a, b)); return 0; };
const runRel = (t: number) => V(0, 0, GUARD.z + (BEND - 1.0 - GUARD.z) * runU(t));
/** Kohli walking off at Vizag (shot 23): from mid-pitch toward the gate, the camera backing away ahead of him */
export const WALK0 = V(-0.6, 0, 6.5);
export const vzWalk = (t: number) => { const d = GATE.clone().sub(WALK0).setY(0).normalize(); return WALK0.clone().addScaledVector(d, 1.2 * Math.max(0, t - (T.kohli2 - 0.6))); };
const vzWalkRel = (t: number) => vzWalk(t).sub(WALK0);
const nzRel = (t: number) => nzWalk(t).sub(nzWalk(0));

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
const gx = GUARD.x, gz = GUARD.z, SX0 = STUDIO.x, NX = NZ.x;
/** a point in front of the giant screen: d metres out from its face, h up, s along it */
const sp = (d: number, h: number, s = 0) => { const B = SCREEN, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
const SCL = A(SCREEN.x, SCREEN.y - 4.2, SCREEN.z);  // look a little low: the screen sits above the caption
const BX = BOARD.x, BY = BOARD.y, BZ = BOARD.z;
const KX = STK.x, KZ = STK.z;
const W0 = nzWalk(0), VW = WALK0;
const gateDir = GATE.clone().sub(WALK0).setY(0).normalize();

export const SHOTS: Shot[] = [
  // 0 ZERO: low behind Kohli walking off in New Zealand, the scoreboard on the pavilion roof ahead: KOHLI 0
  sh(0, T.then0 - 0.12, [[0, A(NX + 0.3, 0.55, W0.z + 6.4), A(NX - 0.3, 6.0, W0.z - 30)], [T.then0 - 0.12, A(NX + 0.22, 0.6, W0.z + 5.8), A(NX - 0.3, 6.2, W0.z - 30)]], "nz", nzRel),
  // 1 Then five: on the scoreboard, the runs plate flips 0 -> 5
  sh(T.then0 - 0.12, T.people - 0.12, [[T.then0 - 0.12, A(BX + 0.8, BY - 1.4, BZ + 27), A(BX, BY - 2.0, BZ)], [T.people - 0.12, A(BX + 0.5, BY - 1.4, BZ + 24), A(BX, BY - 2.0, BZ)]], "nz"),
  // 2 People asked: is Virat Kohli finished? The studio: the debate desk under the video wall
  sh(T.people - 0.12, T.last - 0.12, [[T.people - 0.12, A(SX0 + 0.6, 1.9, 9.6), A(SX0, 2.5, -1)], [T.last - 0.12, A(SX0 + 0.3, 1.85, 8.4), A(SX0, 2.5, -1)]], "studio"),
  // 3 Last month in New Zealand: high over the grass bank, the ground among green hills under cloud
  sh(T.last - 0.12, T.scored - 0.12, [[T.last - 0.12, A(NX + 22, 31, NZ.z + 96), A(NX, 7, NZ.z - 80)], [T.scored - 0.12, A(NX + 16, 26, NZ.z + 86), A(NX, 6, NZ.z - 80)]], "nz"),
  // 4 he scored 86 runs in four innings: the scoreboard tallies them
  sh(T.scored - 0.12, T.with0 - 0.12, [[T.scored - 0.12, A(BX - 1.4, BY - 1.6, BZ + 34), A(BX, BY - 2.2, BZ)], [T.with0 - 0.12, A(BX - 0.8, BY - 1.6, BZ + 31), A(BX, BY - 2.2, BZ)]], "nz"),
  // 5 With the World Cup next year, the question got louder: on the pundits arguing, the wall behind
  sh(T.with0 - 0.12, T.should - 0.12, [[T.with0 - 0.12, A(SX0 - 0.6, 1.7, 8.0), A(SX0, 2.45, -1)], [T.should - 0.12, A(SX0 - 0.4, 1.7, 7.2), A(SX0, 2.45, -1)]], "studio"),
  // 6 should he still be in the team? Close on the wall: the squad, one tile a question mark
  sh(T.should - 0.12, T.on - 0.12, [[T.should - 0.12, A(SX0 + 0.2, 2.9, 4.6), A(SX0, 2.9, -1.2)], [T.on - 0.12, A(SX0 + 0.1, 2.9, 4.1), A(SX0, 2.9, -1.2)]], "studio"),
  // 7 On the thirteenth of December, in Visakhapatnam: over the hills, down to the stadium
  sh(T.on - 0.12, T.against - 0.12, [[T.on - 0.12, A(-360, 190, -300), A(0, 0, 10)], [T.against - 0.12, A(-205, 105, -175), A(0, 6, 10)]], "day"),
  // 8 against Sri Lanka: their bowler at the top of his mark, the fielders set
  sh(T.against - 0.12, T.he1 - 0.12, [[T.against - 0.12, A(-1.35, 1.2, 30.6), A(-0.6, 1.3, 26.5)], [T.he1 - 0.12, A(-1.25, 1.2, 30.1), A(-0.6, 1.3, 26.5)]], "day"),
  // 9 he answered: Kohli at the crease, low and close
  sh(T.he1 - 0.12, T.he2 - 0.12, [[T.he1 - 0.12, A(gx + 1.1, 0.75, gz + 3.4), A(gx, 1.3, gz)], [T.he2 - 0.12, A(gx + 0.95, 0.8, gz + 2.9), A(gx, 1.38, gz)]], "day"),
  // 10 He was dropped early: third man, Chameera dives and spills it
  sh(T.he2 - 0.12, T.and1 - 0.12, [[T.he2 - 0.12, A(TM.x - 3.4, 0.9, TM.z - 5.2), A(TM.x - 0.3, 0.8, TM.z + 0.4)], [T.and1 - 0.12, A(TM.x - 3.1, 0.85, TM.z - 4.7), A(TM.x - 0.3, 0.7, TM.z + 0.4)]], "day"),
  // 11 and Sri Lanka paid for it: front-on from the leg side, the cover drive away for four
  sh(T.and1 - 0.12, T.fifty - 0.12, [[T.and1 - 0.12, A(-1.8, 1.0, 5.9), A(gx + 0.2, 1.1, gz)], [T.fifty - 0.12, A(-1.6, 1.0, 5.3), A(gx + 0.5, 1.0, gz + 0.8)]], "day"),
  // 12 Fifty, off forty-one balls: the giant screen
  sh(T.fifty - 0.12, T.and2 - 0.12, [[T.fifty - 0.12, sp(47, 26, 0.5), SCL], [T.and2 - 0.12, sp(43, 27, 0.15), SCL]], "day"),
  // 13 and out came the celebration: Kohli in the middle, the crowd up behind him
  sh(T.and2 - 0.12, T.let - 0.12, [[T.and2 - 0.12, A(gx + 2.3, 1.0, gz + 7.6), A(gx + 0.6, 1.4, gz + 2.6)], [T.let - 0.12, A(gx + 2.0, 1.05, gz + 6.8), A(gx + 0.6, 1.45, gz + 2.6)]], "day"),
  // 14 let the bat do the talking: closer, the bat by his face, the glove pointing at it
  sh(T.let - 0.12, T.then1 - 0.12, [[T.let - 0.12, A(gx + 1.5, 1.35, gz + 5.1), A(gx + 0.65, 1.62, gz + 2.6)], [T.then1 - 0.12, A(gx + 1.3, 1.38, gz + 4.5), A(gx + 0.65, 1.66, gz + 2.6)]], "day"),
  // 15 Then a hundred, off eighty-three: the helmet off, the leap, the bat up to the stands
  sh(T.then1 - 0.12, T.his56 - 0.12, [[T.then1 - 0.12, A(gx - 1.6, 0.7, gz + 7.0), A(gx + 0.6, 1.6, gz + 2.6)], [T.his56 - 0.12, A(gx - 1.3, 0.75, gz + 6.2), A(gx + 0.6, 1.75, gz + 2.6)]], "day"),
  // 16 His fifty-sixth in ODIs: a rack of 56 balls fills up on the outfield, Kohli beside it
  sh(T.his56 - 0.12, T.his11 - 0.12, [[T.his56 - 0.12, A(KX + 0.2, 0.9, KZ - 8.8), A(KX + 0.15, 0.6, KZ)], [T.his11 - 0.12, A(KX + 0.15, 0.9, KZ - 8.2), A(KX + 0.15, 0.62, KZ)]], "day"),
  // 17 His eleventh against Sri Lanka: one column of eleven
  sh(T.his11 - 0.12, T.most - 0.12, [[T.his11 - 0.12, A(KX + 1.45, 1.0, KZ - 5.0), A(KX + 1.35, 1.45, KZ)], [T.most - 0.12, A(KX + 1.4, 1.05, KZ - 4.5), A(KX + 1.35, 1.5, KZ)]], "day"),
  // 18 the most by anyone, against a single team: wider, the next best rise beside it
  sh(T.most - 0.12, T.and3 - 0.12, [[T.most - 0.12, A(KX + 0.45, 1.0, KZ - 11.5), A(KX + 0.4, 0.65, KZ)], [T.and3 - 0.12, A(KX + 0.45, 1.0, KZ - 10.8), A(KX + 0.4, 0.65, KZ)]], "day"),
  // 19 And counting domestic games, his sixty-first one-day hundred: two tall racks rise together
  sh(T.and3 - 0.12, T.one - 0.12, [[T.and3 - 0.12, A(KX + 0.1, 0.9, KZ - 11.6), A(KX, 0.7, KZ)], [T.one - 0.12, A(KX + 0.05, 0.95, KZ - 11.1), A(KX, 0.72, KZ)]], "day"),
  // 20 one more than Sachin Tendulkar: the 61st ball drops on top; Sachin applauds
  sh(T.one - 0.12, T.with2 - 0.12, [[T.one - 0.12, A(KX + 0.1, 1.0, KZ - 11.1), A(KX, 0.75, KZ)], [T.with2 - 0.12, A(KX + 0.05, 1.0, KZ - 10.7), A(KX, 0.75, KZ)]], "day"),
  // 21 With Rohit Sharma, who made a hundred too: Rohit's bat up, Kohli coming to meet him
  sh(T.with2 - 0.12, T.he3 - 0.12, [[T.with2 - 0.12, A(gx - 2.0, 1.05, gz + 7.4), A(gx + 0.2, 1.45, gz + 2.8)], [T.he3 - 0.12, A(gx - 1.7, 1.1, gz + 6.6), A(gx + 0.3, 1.45, gz + 2.8)]], "day"),
  // 22 he added two hundred and thirty: side-on, wide; they run
  sh(T.he3 - 0.12, T.kohli2 - 0.12, [[T.he3 - 0.12, A(-11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [T.kohli2 - 0.12, A(-11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "day", runRel),
  // 23 Kohli finished on 136: walking off, bat raised, the camera backing away ahead of him
  sh(T.kohli2 - 0.12, T.off96 - 0.12, [[T.kohli2 - 0.12, A(VW.x + gateDir.x * 5.6 - gateDir.z * 0.35, 1.25, VW.z + gateDir.z * 5.6 + gateDir.x * 0.35), A(VW.x, 1.3, VW.z)], [T.off96 - 0.12, A(VW.x + gateDir.x * 5.0 - gateDir.z * 0.3, 1.3, VW.z + gateDir.z * 5.0 + gateDir.x * 0.3), A(VW.x, 1.4, VW.z)]], "late", vzWalkRel),
  // 24 off ninety-six balls: behind him, the pavilion stand on its feet
  sh(T.off96 - 0.12, T.and4 - 0.12, [[T.off96 - 0.12, A(VW.x - gateDir.x * 3.2 - 0.2, 1.9, VW.z - gateDir.z * 3.2), A(VW.x + gateDir.x * 30, 1.2, VW.z + gateDir.z * 30)], [T.and4 - 0.12, A(VW.x - gateDir.x * 2.9 - 0.15, 1.95, VW.z - gateDir.z * 2.9), A(VW.x + gateDir.x * 30, 1.6, VW.z + gateDir.z * 30)]], "late", vzWalkRel),
  // 25 And the twist? Night: the floodlights slam on
  sh(T.and4 - 0.12, T.india - 0.12, [[T.and4 - 0.12, (() => { const p = around(52, 1.6); return A(p.x, 1.6, p.z); })(), (() => { const p = around(126, 1.55); return A(p.x, 72, p.z); })()], [T.india - 0.12, (() => { const p = around(54, 1.58); return A(p.x, 1.7, p.z); })(), (() => { const p = around(126, 1.55); return A(p.x, 73, p.z); })()]], "night"),
  // 26 India still lost: India's fielders, heads down; Sri Lanka's batters celebrate beyond
  sh(T.india - 0.12, T.sri3 - 0.12, [[T.india - 0.12, A(5.0, 1.45, -2.4), A(1.6, 1.3, 7.0)], [T.sri3 - 0.12, A(4.8, 1.45, -2.0), A(1.5, 1.3, 7.4)]], "night"),
  // 27 Sri Lanka chased 341: Mendis swings, low and front-on, the ball into the night
  sh(T.sri3 - 0.12, T.with3 - 0.12, [[T.sri3 - 0.12, A(gx + 5.2, 1.15, gz + 0.2), A(gx, 1.2, gz)], [57.45, A(gx + 5.0, 1.15, gz + 0.3), A(gx, 1.25, gz + 0.1)], [T.with3 - 0.12, A(gx + 4.8, 1.2, gz + 0.4), A(gx - 0.15, 1.75, gz + 0.5)]], "night"),
  // 28 with 47 balls to spare: the giant screen
  sh(T.with3 - 0.12, T.but - 0.12, [[T.with3 - 0.12, sp(47, 26, 0.5), SCL], [T.but - 0.12, sp(43, 27, 0.15), SCL]], "night"),
  // 29 But the question about Kohli? Back in the studio
  sh(T.but - 0.12, T.answered2 - 0.12, [[T.but - 0.12, A(SX0 - 0.5, 1.9, 9.4), A(SX0, 2.5, -1)], [T.answered2 - 0.12, A(SX0 - 0.2, 1.85, 8.3), A(SX0, 2.5, -1)]], "studio"),
  // 30 Answered: close on the wall, the stamp comes down
  sh(T.answered2 - 0.12, T.follow - 0.15, [[T.answered2 - 0.12, A(SX0 + 0.15, 2.8, 5.4), A(SX0, 2.75, -1.2)], [T.follow - 0.15, A(SX0 + 0.05, 2.8, 5.0), A(SX0, 2.75, -1.2)]], "studio"),
  // 31 crane up over the floodlit stadium
  sh(T.follow - 0.15, DUR + 0.1, [[T.follow - 0.15, A(14, 6, -40), A(0, 6, 10)], [DUR, A(40, 70, -150), A(0, 0, 14)]], "night"),
];
export const KICKS: [number, number][] = [[T.zero, 0.35], [T.five, 0.3], [T.louder, 0.35], [20.55, 0.3], [21.76, 0.25], [T.hundred, 0.3], [T.one + 0.47, 0.4], [T.twist, 0.5], [57.43, 0.4], [T.answered2, 0.55]];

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
  // a handheld breath on the walking, celebration and studio shots
  const idx = SHOTS.indexOf(shot);
  if ([0, 2, 5, 13, 14, 15, 21, 23, 24, 26, 29].includes(idx)) { pos.y += 0.012 * Math.sin(t * 2.6); pos.x += 0.01 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  const flash = t >= T.twist - 0.05 && t < T.twist + 0.3 ? 0.55 * (1 - seg(t, T.twist - 0.05, T.twist + 0.3)) : t >= T.answered2 - 0.05 && t < T.answered2 + 0.25 ? 0.35 * (1 - seg(t, T.answered2 - 0.05, T.answered2 + 0.25)) : 0;
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["zero", "five", "kohli", "virat", "finished", "new", "zealand", "eighty-six", "four", "world", "cup", "louder", "team", "thirteenth", "december",
  "visakhapatnam", "sri", "lanka", "answered", "dropped", "paid", "fifty", "forty-one", "celebration", "bat", "talking", "hundred", "eighty-three", "fifty-sixth",
  "eleventh", "most", "single", "sixty-first", "more", "sachin", "tendulkar", "rohit", "sharma", "thirty", "thirty-six", "ninety-six", "twist", "lost", "chased",
  "forty-seven", "spare", "follow"]);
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
  if (t < T.people - 0.12) out.push({ text: `IS KOHLI<br>FINISHED?`, top: 0.06, scale: back(seg(t, -0.12, 0.2)), size: 0.12, style: "title" });
  pill(T.people, T.last - 0.12, `THE BIG QUESTION`, 0.095);
  pill(T.nz, T.scored - 0.12, `NEW ZEALAND<br>${small("NOVEMBER 2026")}`, 0.1);
  pill(T.n86, T.with0 - 0.12, `86 RUNS<br>${small("IN 4 INNINGS")}`, 0.12);
  pill(T.dec13, T.vizag - 0.05, "13 DECEMBER 2026", 0.09);
  pill(T.vizag, T.against - 0.12, `VISAKHAPATNAM<br>${small("1ST ODI")}`, 0.095);
  pill(T.against, T.he2 - 0.12, `INDIA v SRI LANKA`, 0.095);
  pill(T.dropped, T.and1 - 0.12, `DROPPED!<br>${small("AT THIRD MAN")}`, 0.11);
  pill(T.paid, T.fifty - 0.12, "FOUR!", 0.13);
  pill(T.celebration, T.then1 - 0.12, `THE CELEBRATION<br>${small("THE BAT DOES THE TALKING")}`, 0.085);
  pill(T.hundred, T.his56 - 0.12, `100<br>${small("OFF 83 BALLS")}`, 0.14);
  if (inT(t, T.n56 - 0.05, T.his11 - 0.12)) {
    const n = Math.round(56 * ease(seg(t, T.n56 - 0.1, T.odi + 0.2)));
    out.push({ text: `${n}<br>${small("ODI HUNDREDS")}`, top: 0.07, scale: pop(T.n56 - 0.05), size: 0.14, style: "pill" });
  }
  pill(T.eleventh, T.most - 0.12, `11 v SRI LANKA`, 0.1);
  pill(T.most, T.and3 - 0.12, `11 v ONE TEAM<br>${small("THE MOST EVER")}`, 0.1);
  pill(T.n61, T.one - 0.12, `61 LIST A HUNDREDS<br>${small("ODIs + DOMESTIC ONE-DAYERS")}`, 0.085);
  pill(T.one, T.with2 - 0.12, `KOHLI 61<br>${small("SACHIN 60")}`, 0.12);
  pill(T.rohit, T.he3 - 0.12, `ROHIT SHARMA<br>${small("116 OFF 108")}`, 0.1);
  if (inT(t, T.added - 0.05, T.kohli2 - 0.12)) {
    const n = Math.round(230 * ease(seg(t, T.added, T.n230 + 0.3)));
    out.push({ text: `+${n}<br>${small("KOHLI & ROHIT")}`, top: 0.07, scale: pop(T.added - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.n136, T.and4 - 0.12, `KOHLI 136<br>${small("OFF 96 BALLS")}`, 0.12);
  pill(T.twist, T.india - 0.12, "THE TWIST", 0.11);
  pill(T.lost, T.sri3 - 0.12, `INDIA LOST<br>${small("340 ALL OUT")}`, 0.11);
  pill(T.chased, T.with3 - 0.12, `341 TO WIN<br>${small("SRI LANKA CHASE IT")}`, 0.1);
  pill(T.n47, T.but - 0.12, `47 BALLS<br>${small("TO SPARE")}`, 0.12);
  if (inT(t, T.follow - 0.15, 99)) out.push({ text: `KOHLI 136<br>${small("VISAKHAPATNAM · 13 DEC 2026")}`, top: 0.065, scale: pop(T.follow - 0.15), size: 0.11, style: "title" });
  return out;
}
