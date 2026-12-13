// Timeline of THE FINAL WITH TWO TOSSES (the 2011 World Cup final, India v Sri Lanka, Wankhede Stadium, Mumbai,
// 2 April 2011). Every time is a word of the ElevenLabs narration (voice/words.json, exact word times):
// P("phrase") = film time that phrase starts.
// Two sets side by side along x: THE WANKHEDE (a floodlit oval bowl of two tiers under white sail roofs, a giant
// screen, six floodlight pylons, Mumbai's towers all round and the sea and Marine Drive to the west), seen in four
// moods (the afternoon of the toss, the dusk of Sri Lanka's innings, the floodlit night of the chase, and today),
// and India's DRESSING room (x = 600) with its glass front over the night ground. +y up, metres.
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
  y2011: P("2011"), final: P("final…"), had: P("had two"), two: P("two coin"), tosses: P("tosses."),
  april: P("April"), second: P("second."), mumbai: P("Mumbai."), india0: P("India versus"), sri0: P("Sri Lanka,"), at: P("at the Wankhede"), wank: P("Wankhede"),
  crowd: P("The crowd"), loud: P("loud,"), when: P("when Sangakkara"), sanga: P("Sangakkara"), called: P("called heads,"), heads: P("heads,"),
  match: P("the match referee"), referee: P("referee"), hear: P("couldn't hear"), dhoni0: P("Dhoni thought"), thought: P("thought"), tails: P("tails."),
  so: P("So…", 1), tossed: P("they tossed"), again0: P("again.", 0),
  sri1: P("Sri Lanka won"), won0: P("Lanka won", 0, 1), again1: P("again,", 1), batted: P("batted."), jaya: P("Jayawardene"), hundred: P("a hundred.", 0, 1),
  india1: P("India needed"), n275: P("two hundred and seventy-five."), s75: P("seventy-five."), noTeam: P("No team"), chased: P("chased"), final2: P("final.", 1),
  secondBall: P("Second ball:"), sehwag: P("Sehwag,"), out1: P("out.", 0), then: P("Then Tendulkar,"), sachin: P("Tendulkar,"), home: P("home ground,"), gone: P("gone for"), n18: P("eighteen."),
  n31: P("Thirty-one"), forTwo: P("for two.", 0, 1), stadium: P("The stadium"), silent: P("silent."),
  gambhir: P("Gambhir dug"), dug: P("dug in,"), young: P("young"), virat: P("Virat"), kohli: P("Kohli."), when2: P("When Kohli"), fell: P("fell,"), everyone: P("everyone"), yuvraj: P("Yuvraj."),
  instead: P("Instead…"), captain: P("the captain"), walked: P("walked out."), sachin2: P("Tendulkar later"), idea: P("idea."),
  dhoni1: P("Dhoni and Gambhir"), added: P("added"), n109: P("one hundred and nine."), nine: P("nine."),
  gambhir2: P("Gambhir fell"), fell2: P("fell for"), n97: P("ninety-seven."), dhoni2: P("Dhoni kept"), going: P("going."),
  four: P("Four needed."), eleven: P("Eleven balls"), left: P("left."), kula: P("Kulasekara"), runs: P("runs in…"),
  dhoni3: P("Dhoni swings."), swings: P("swings."), six: P("Six!"),
  india2: P("India won the"), wonCup: P("World Cup,", 2), first: P("first time"), n28: P("twenty-eight"), years: P("years."),
  today: P("And today,"), today1: P("today,"), seats: P("seats"), landed: P("landed"), memorial: P("memorial."), follow: P("Follow for"),
};

// ---------------- the places ----------------
/** the Wankhede: the boundary rope an ellipse of base radius 60 stretched by SX, SZ round the middle of the pitch */
export const WK = { cx: 0, cz: 10, rx: 61, rz: 65 };
export const SX = WK.rx / 60, SZ = WK.rz / 60;
/** a point round the ground at base radius r, angle a (x = r sin a, z = r cos a); a = 0 is behind the bowler */
export const around = (r: number, a: number) => new THREE.Vector3(WK.cx + r * Math.sin(a) * SX, 0, WK.cz + r * Math.cos(a) * SZ);
/** the stands: the height of the seating at base radius r (the lower tier 66..90, a walkway, the upper tier 93..116) */
export const standY = (r: number) => (r < 66 ? 0 : r <= 90 ? 1.6 + (r - 66) * 0.42 : r < 93 ? 12.0 : r <= 116 ? 14.8 + (r - 93) * 0.6 : 28.6);
export const DRESS = { x: 600, z: 0 };
export type Set = "day" | "dusk" | "night" | "today" | "dress";
export const BEND = 20.12;
/** the striker's guard (leg side of his stumps, at the popping crease) */
export const GUARD = new THREE.Vector3(-0.42, 0, 1.15);
/** the non-striker, backing up at the bowler's end */
export const NONST = new THREE.Vector3(1.3, 0, BEND - 0.9);
/** the players' tunnel in the pavilion stand (off to the side of the sightscreen) and the gate on the rope before it */
export const TUNNEL_A = Math.PI + 0.25;
export const GATE = (() => { const a = TUNNEL_A; return new THREE.Vector3(WK.cx + 60.5 * Math.sin(a) * (WK.rx / 60), 0, WK.cz + 60.5 * Math.cos(a) * (WK.rz / 60)); })();
/** the giant screen on the stand on the off side, beyond the bowler */
export const SCREEN = (() => { const a = 0.62, p = around(112, a); return { x: p.x, z: p.z, y: 33, yaw: Math.atan2(WK.cx - p.x, WK.cz - p.z), a }; })();
/** the toss, on the square beside the pitch */
export const TOSS = new THREE.Vector3(-5.2, 0, 10.2);
export const DHONI_T = new THREE.Vector3(TOSS.x - 0.55, 0, TOSS.z - 0.25), SANGA_T = new THREE.Vector3(TOSS.x + 0.6, 0, TOSS.z - 0.2), CROWE_T = new THREE.Vector3(TOSS.x + 0.05, 0, TOSS.z - 1.0);
/** where the six landed: the seats in the lower tier over long-on (the memorial today) */
export const MEM_A = -0.32, MEM_R = 72.5;
export const MEM = (() => { const p = around(MEM_R, MEM_A); p.y = standY(MEM_R); return p; })();

// ---------------- the coin: the hook, the first toss, the second ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HAND = V(DHONI_T.x + 0.28, 1.12, DHONI_T.z + 0.18);
/** a toss: flipped from the hand at t0, landing on the grass at t1 (apex h), spin rate; its landing spot */
type Flip = { t0: number; t1: number; h: number; spin: number; from: THREE.Vector3; to: THREE.Vector3; heads: boolean };
export const FLIPS: Flip[] = [
  { t0: -0.35, t1: 3.2, h: 2.4, spin: 3.2, from: HAND, to: V(TOSS.x + 0.15, 0.004, TOSS.z + 0.25), heads: true },   // the hook: slow, then it lands
  { t0: 3.45, t1: 4.6, h: 1.3, spin: 9, from: V(TOSS.x + 0.15, 0.004, TOSS.z + 0.25), to: V(TOSS.x + 0.1, 0.004, TOSS.z + 0.3), heads: true }, // ...and up again
  { t0: 11.95, t1: 13.55, h: 2.2, spin: 11, from: HAND, to: V(TOSS.x + 0.2, 0.004, TOSS.z + 0.3), heads: true },  // the first toss: nobody hears the call
  { t0: 17.55, t1: 20.25, h: 2.6, spin: 5.5, from: HAND, to: V(TOSS.x + 0.12, 0.004, TOSS.z + 0.32), heads: true }, // the second: slow motion, heads again
];
export function coinAt(t: number): { pos: THREE.Vector3; flip: number; vis: boolean; heads: boolean } {
  for (let i = FLIPS.length - 1; i >= 0; i--) {
    const F = FLIPS[i];
    if (t < F.t0) continue;
    const slow = i === 0 || i === 3;
    if (t < F.t1) {
      // the hook and the second toss hang near the top (slow motion), the others are quick
      let u = seg(t, F.t0, F.t1);
      if (slow) u = u < 0.5 ? 0.5 * (1 - (1 - 2 * u) ** 2.2) : 0.5 + 0.5 * (2 * u - 1) ** 2.2;
      const p = F.from.clone().lerp(F.to, u); p.y = lerp(F.from.y, F.to.y, u) + 4 * F.h * u * (1 - u);
      return { pos: p, flip: (t - F.t0) * F.spin * Math.PI * 2 * (slow ? 0.55 : 1), vis: true, heads: F.heads };
    }
    // on the grass: a bounce and a wobble, then still, heads up
    const a = t - F.t1, wob = Math.exp(-a * 5) * Math.sin(a * 30) * 0.5;
    if (i === 1 && t > 5.0) return { pos: F.to.clone(), flip: 0, vis: false, heads: true };
    if (i === 2 && t > 16.5) return { pos: F.to.clone(), flip: 0, vis: false, heads: true };
    return { pos: F.to.clone().setY(0.004 + Math.max(0, 0.05 * Math.sin(Math.min(Math.PI, a * 12)) * Math.exp(-a * 3))), flip: wob, vis: t < 24, heads: F.heads };
  }
  return { pos: HAND.clone(), flip: 0, vis: false, heads: true };
}

// ---------------- the ball ----------------
const REL = V(-0.15, 2.12, 19.35), PITCH = V(0.05, 0.036, 5.2);
const AT_BAT = V(-0.12, 0.5, 1.8), AT_PAD = V(-0.32, 0.42, 1.3), AT_STUMPS = V(0.0, 0.42, 0.0), AT_EDGE = V(0.05, 0.62, 1.5);
/** a delivery: release (film time), contact time, contact point; the run-up length; who bowls */
export type Del = { rel: number; hit: number; to: THREE.Vector3; kind: "bat" | "pad" | "stumps" | "edge" | "return"; run: number; who: string };
/** Jayawardene's drive, Sehwag lbw, Tendulkar caught behind, Kohli caught and bowled, Gambhir bowled, Dhoni's four, the six */
export const DELS: Del[] = [
  { rel: 23.2, hit: 23.68, to: AT_BAT, kind: "bat", run: 2.0, who: "zak" },
  { rel: 31.6, hit: 32.08, to: AT_PAD, kind: "pad", run: 2.2, who: "malinga" },
  { rel: 35.0, hit: 35.48, to: AT_EDGE, kind: "edge", run: 2.2, who: "malinga" },
  { rel: 43.05, hit: 43.62, to: AT_BAT, kind: "return", run: 1.1, who: "dilshan" },
  { rel: 54.6, hit: 55.08, to: AT_STUMPS, kind: "stumps", run: 2.0, who: "perera" },
  { rel: 56.45, hit: 56.92, to: AT_BAT, kind: "bat", run: 1.8, who: "perera" },
  { rel: 62.38, hit: 62.86, to: AT_BAT, kind: "bat", run: 2.0, who: "kula" },
];
export const delAt = (t: number) => (t < 28 ? DELS[0] : t < 33.9 ? DELS[1] : t < 40 ? DELS[2] : t < 50 ? DELS[3] : t < 55.9 ? DELS[4] : t < 59 ? DELS[5] : DELS[6]);
const arcTo = (a: THREE.Vector3, b: THREE.Vector3, h: number, u: number) => a.clone().lerp(b, u).add(V(0, 4 * h * u * (1 - u), 0));
/** the keeper standing back to the quicks, and where Sangakkara takes the edge */
export const KEEPER = V(0.35, 0, -12.5);
/** Dilshan's dive for the return catch */
export const CATCH = V(-0.9, 0.35, 15.4);
/** hits after contact: lofted (start, end, landing, peak) or along the ground */
type Hit = { t0: number; t1: number; from: THREE.Vector3; to: THREE.Vector3; h: number; ground?: boolean; slow?: boolean };
export const HITS: Hit[] = [
  { t0: 23.68, t1: 25.2, from: AT_BAT, to: V(24, 0.036, 34), h: 0, ground: true },                    // Jayawardene's cover drive
  { t0: 35.48, t1: 35.95, from: AT_EDGE, to: V(KEEPER.x + 0.15, 0.85, KEEPER.z + 0.5), h: 0.3 },        // the edge to Sangakkara
  { t0: 43.62, t1: 43.98, from: AT_BAT, to: CATCH, h: 0.25 },                                         // the return catch
  { t0: 56.92, t1: 58.2, from: AT_BAT, to: V(-14, 0.036, 64), h: 0, ground: true },                    // Dhoni's four, straight
  { t0: 62.86, t1: 64.75, from: AT_BAT, to: MEM.clone().add(V(0, 0.9, 0)), h: 26, slow: true },        // THE SIX, into the stand
];
export function ballAt(t: number): { pos: THREE.Vector3; vis: boolean; spin: number } {
  for (const h of HITS) if (t >= h.t0 && t < h.t1) {
    const u = seg(t, h.t0, h.t1);
    if (h.ground) { const s = 1 - (1 - u) ** 2; return { pos: h.from.clone().lerp(h.to, s).setY(Math.max(0.036, h.from.y * (1 - u * 6))), vis: true, spin: t * 30 }; }
    return { pos: arcTo(h.from, h.to, h.h, u), vis: true, spin: t * 24 };
  }
  // the edge in Sangakkara's gloves, the catch in Dilshan's hands, the six caught in the crowd
  if (inT(t, 35.95, 37.6)) return { pos: V(KEEPER.x + 0.15, 0.85 + 0.9 * ease(seg(t, 36.3, 36.8)), KEEPER.z + 0.5), vis: true, spin: 0 };
  if (inT(t, 43.98, 45.0)) return { pos: CATCH.clone().setY(0.35 + 0.8 * ease(seg(t, 44.3, 44.8))), vis: true, spin: 0 };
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
export function stumpsAt(t: number) { const h = DELS[4].hit; return inT(t, h, 56.3) ? (t - h) * 0.55 : -1; }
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
  if (D.kind === "bat" || D.kind === "return") return 1 + 2 * eout(seg(t, D.hit - 0.12, D.hit + (D === DELS[6] ? 0.5 : 0.28)));
  if (D.kind === "stumps") return 1 + 2 * eout(seg(t, D.hit - 0.2, D.hit + 0.15));
  return 1 + ease(seg(t, D.hit - 0.12, D.hit + 0.2));
}
/** running between the wickets: Gambhir and Kohli (shot 17), Dhoni and Gambhir (shot 22) */
export const RUNS: [number, number][] = [[T.dug - 0.2, T.dug + 1.9], [T.added - 0.1, T.added + 2.0]];
export const runU = (t: number) => { for (const [a, b] of RUNS) if (inT(t, a - 1, b + 1.5)) return ease(seg(t, a, b)); return 0; };
const runRel = (t: number) => V(0, 0, GUARD.z + (BEND - 1.0 - GUARD.z) * runU(t));
/** Dhoni walking out through the gate (shot 20) */
export const dhoniWalk = (t: number) => V(GATE.x + 0.4, 0, GATE.z + 1.0 + 1.35 * Math.max(0, t - (T.instead - 0.2)));
const walkRel = (t: number) => dhoniWalk(t).setY(0);
/** the camera rides with the coin: from a fixed anchor (the hand) onto the coin between tA and tB */
const coinRide = (tA: number, tB: number) => (t: number) => { const w = ease(seg(t, tA, tB)); return HAND.clone().lerp(coinAt(t).pos, w); };

// ---------------- moods ----------------
export type Mood = Set;
export const setMood = (set: string): Mood => (set as Mood) || "night";
export const moodAt = (t: number): Mood => setMood(SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "night");

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number };
type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose; rel?: (t: number) => THREE.Vector3 };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, rel?: (t: number) => THREE.Vector3): Shot =>
  ({ t0, t1, set, rel, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const gx = GUARD.x, gz = GUARD.z, DX = DRESS.x, TX = TOSS.x, TZ = TOSS.z;
/** a point in front of the giant screen: d metres out from its face, h up, s along it */
const sp = (d: number, h: number, s = 0) => { const B = SCREEN, nx = Math.sin(B.yaw), nz = Math.cos(B.yaw), ax = Math.cos(B.yaw), az = -Math.sin(B.yaw); return A(B.x + nx * d + ax * s, h, B.z + nz * d + az * s); };
const SC = A(SCREEN.x, SCREEN.y, SCREEN.z), SCL = A(SCREEN.x, SCREEN.y - 4.2, SCREEN.z);  // look a little low: the screen sits above the caption
const MX = MEM.x, MY = MEM.y, MZ = MEM.z;
/** the six from behind the stand: high in the upper rows, looking back down the ball's path as it drops in */
const SIXC = (() => { const p = around(88, MEM_A + 0.02); return A(p.x, 13.0, p.z); })();
const SIXL = (() => { const p = arcTo(AT_BAT, MEM.clone().add(V(0, 0.9, 0)), 26, 0.86).lerp(MEM, 0.5); return A(p.x, p.y, p.z); })();

export const SHOTS: Shot[] = [
  // 0 the hook: the coin spinning in slow motion, the packed stands behind
  sh(0, T.had - 0.12, [[0, A(0.36, -0.13, 0.42), A(0, 0.03, 0)], [T.had - 0.12, A(0.16, -0.06, 0.56), A(0, 0, 0)]], "day", coinRide(-1, -0.5)),
  // 1 had two coin tosses: low on the grass, the coin lands... and goes up again
  sh(T.had - 0.12, T.april - 0.12, [[T.had - 0.12, A(TX + 0.78, 0.1, TZ + 1.18), A(TX + 0.14, 0.13, TZ + 0.27)], [3.5, A(TX + 0.76, 0.11, TZ + 1.15), A(TX + 0.14, 0.16, TZ + 0.27)], [4.0, A(TX + 0.8, 0.2, TZ + 1.2), A(TX + 0.13, 0.95, TZ + 0.28)], [T.april - 0.12, A(TX + 0.85, 0.24, TZ + 1.25), A(TX + 0.12, 1.05, TZ + 0.28)]], "day"),
  // 2 April the second. Mumbai: high over the bay, the stadium in the city, descending
  sh(T.april - 0.12, T.india0 - 0.15, [[T.april - 0.12, A(-420, 210, 260), A(0, 0, 10)], [T.india0 - 0.15, A(-250, 120, 175), A(0, 8, 10)]], "day"),
  // 3 India versus Sri Lanka at the Wankhede: over the stand roof into the bowl, the captains walking out
  sh(T.india0 - 0.15, T.crowd - 0.15, [[T.india0 - 0.15, A(-95, 60, 90), A(-4, 2, 8)], [T.wank, A(-58, 30, 58), A(-4, 1, 9)], [T.crowd - 0.15, A(-24, 9.5, 30), A(TX, 1.2, TZ)]], "day"),
  // 4 the crowd was so loud: in the lower tier, fans roaring, flags
  sh(T.crowd - 0.15, T.when - 0.12, [[T.crowd - 0.15, (() => { const p = around(64.5, 2.25); return A(p.x, 2.3, p.z); })(), (() => { const p = around(76, 2.1); return A(p.x, 6.5, p.z); })()], [T.when - 0.12, (() => { const p = around(65.0, 2.3); return A(p.x, 2.6, p.z); })(), (() => { const p = around(76, 2.15); return A(p.x, 7.0, p.z); })()]], "day"),
  // 5 when Sangakkara called heads: the captains and the coin, front-on
  sh(T.when - 0.12, T.match - 0.12, [[T.when - 0.12, A(TX + 0.3, 1.5, TZ + 4.7), A(TX + 0.05, 1.45, TZ - 0.3)], [T.match - 0.12, A(TX + 0.4, 1.52, TZ + 4.2), A(TX + 0.2, 1.5, TZ - 0.3)]], "day"),
  // 6 the match referee couldn't hear him: over the captains' shoulders onto the referee, the stand roaring behind
  sh(T.match - 0.12, T.dhoni0 - 0.12, [[T.match - 0.12, A(TX + 0.15, 1.55, TZ + 2.3), A(CROWE_T.x, 1.5, CROWE_T.z)], [T.dhoni0 - 0.12, A(TX + 0.1, 1.55, TZ + 1.8), A(CROWE_T.x, 1.55, CROWE_T.z)]], "day"),
  // 7 Dhoni thought he'd heard tails: on Dhoni
  sh(T.dhoni0 - 0.12, T.so - 0.12, [[T.dhoni0 - 0.12, A(DHONI_T.x + 1.0, 1.5, DHONI_T.z + 3.1), A(DHONI_T.x, 1.5, DHONI_T.z)], [T.so - 0.12, A(DHONI_T.x + 0.8, 1.52, DHONI_T.z + 2.6), A(DHONI_T.x, 1.55, DHONI_T.z)]], "day"),
  // 8 So... they tossed the coin again: the camera rides up with the slow coin
  sh(T.so - 0.12, T.sri1 - 0.12, [[T.so - 0.12, A(0.85, 0.4, 4.4), A(0.25, 0.35, -0.45)], [17.6, A(0.8, 0.4, 4.1), A(0.25, 0.35, -0.45)], [18.35, A(0.3, -0.07, 0.5), A(0, 0, 0)], [T.sri1 - 0.12, A(0.22, -0.05, 0.55), A(0, 0, 0)]], "day", coinRide(17.6, 18.35)),
  // 9 Sri Lanka won it, again, and batted: down at the coin, rising to Sangakkara's fist
  sh(T.sri1 - 0.12, T.jaya - 0.12, [[T.sri1 - 0.12, A(SANGA_T.x + 0.6, 1.45, SANGA_T.z + 3.2), A(SANGA_T.x, 1.55, SANGA_T.z)], [T.jaya - 0.12, A(SANGA_T.x + 0.5, 1.45, SANGA_T.z + 2.6), A(SANGA_T.x, 1.6, SANGA_T.z)]], "day"),
  // 10 Jayawardene hit a hundred: front-on at cover, the drive, the bat raised; dusk
  sh(T.jaya - 0.12, T.india1 - 0.12, [[T.jaya - 0.12, A(3.0, 1.0, 5.4), A(gx - 0.2, 1.1, gz)], [T.india1 - 0.12, A(2.6, 1.15, 4.8), A(gx - 0.2, 1.45, gz)]], "dusk"),
  // 11 India needed 275: the giant screen
  sh(T.india1 - 0.12, T.noTeam - 0.15, [[T.india1 - 0.12, sp(47, 26, 0.6), SCL], [T.noTeam - 0.15, sp(43, 27, 0.2), SCL]], "night"),
  // 12 no team had ever chased that much in a final: the openers walk out under the lights, the camera backing away ahead of them
  sh(T.noTeam - 0.15, T.secondBall - 0.12, [[T.noTeam - 0.15, A(1.25, 1.45, -1.4), A(1.17, 1.25, -10)], [T.secondBall - 0.12, A(1.1, 1.4, -1.9), A(1.17, 1.25, -10)]], "night", (t) => V(0, 0, Math.max(0, t - T.noTeam) * 1.05)),
  // 13 Second ball: Sehwag, out: side-on at point, Malinga's sling, the pad, the finger
  sh(T.secondBall - 0.12, T.then - 0.12, [[T.secondBall - 0.12, A(4.6, 1.25, 8.6), A(-0.3, 1.0, 8.0)], [32.0, A(4.4, 1.2, 4.6), A(gx, 1.1, gz + 0.8)], [T.then - 0.12, A(3.6, 1.3, 3.3), A(gx, 1.3, gz)]], "night"),
  // 14 Then Tendulkar, on his home ground, gone for eighteen: square of the keeper, the edge, the catch, the walk off
  sh(T.then - 0.12, T.n31 - 0.12, [[T.then - 0.12, A(1.0, 1.7, -17.6), A(0.0, 1.1, 0.5)], [T.n31 - 0.12, A(0.9, 1.65, -16.8), A(0.0, 1.05, 0.2)]], "night"),
  // 15 thirty-one for two: the giant screen
  sh(T.n31 - 0.12, T.stadium - 0.15, [[T.n31 - 0.12, sp(47, 26, -0.4), SCL], [T.stadium - 0.15, sp(43, 27, -0.2), SCL]], "night"),
  // 16 the stadium went silent: along the frozen crowd
  sh(T.stadium - 0.15, T.gambhir - 0.12, [[T.stadium - 0.15, (() => { const p = around(64.3, -2.05); return A(p.x, 2.4, p.z); })(), (() => { const p = around(78, -2.2); return A(p.x, 6.5, p.z); })()], [T.gambhir - 0.12, (() => { const p = around(64.3, -2.15); return A(p.x, 2.5, p.z); })(), (() => { const p = around(78, -2.3); return A(p.x, 6.6, p.z); })()]], "night"),
  // 17 Gambhir dug in, with a young Virat Kohli: side-on, wide; they run
  sh(T.gambhir - 0.12, T.when2 - 0.12, [[T.gambhir - 0.12, A(11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [T.when2 - 0.12, A(11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "night", runRel),
  // 18 When Kohli fell: behind the bowler's end, the return catch
  sh(T.when2 - 0.12, T.everyone - 0.12, [[T.when2 - 0.12, A(5.4, 1.15, 13.6), A(-0.6, 0.9, 17.2)], [43.6, A(5.2, 1.1, 13.4), A(-0.7, 0.8, 16.0)], [T.everyone - 0.12, A(4.9, 1.05, 13.4), A(-0.8, 0.85, 15.6)]], "night"),
  // 19 everyone expected Yuvraj: the dressing room, Yuvraj gets up, padded
  sh(T.everyone - 0.12, T.instead - 0.12, [[T.everyone - 0.12, A(DX + 1.4, 1.5, 4.6), A(DX + 0.2, 1.35, 1.0)], [T.instead - 0.12, A(DX + 1.2, 1.5, 4.1), A(DX + 0.2, 1.4, 1.0)]], "dress"),
  // 20 Instead... the captain walked out: down the steps and through the gate, the camera backing away ahead of him
  sh(T.instead - 0.12, T.sachin2 - 0.12, [[T.instead - 0.12, A(1.3, 1.5, 4.8), A(0.3, 1.5, -1)], [T.sachin2 - 0.12, A(1.0, 1.42, 3.8), A(0.3, 1.5, -1)]], "night", walkRel),
  // 21 Tendulkar later said it was his idea: the dressing room, Tendulkar
  sh(T.sachin2 - 0.12, T.dhoni1 - 0.12, [[T.sachin2 - 0.12, A(DX - 1.0, 1.25, 3.6), A(DX - 1.9, 1.2, 1.0)], [T.dhoni1 - 0.12, A(DX - 1.25, 1.25, 3.1), A(DX - 1.9, 1.3, 1.0)]], "dress"),
  // 22 Dhoni and Gambhir added 109: side-on, they run
  sh(T.dhoni1 - 0.12, T.gambhir2 - 0.12, [[T.dhoni1 - 0.12, A(-11.5, 2.3, 1.3), A(0, 1.0, 1.3)], [T.gambhir2 - 0.12, A(-11.5, 2.3, -1.0), A(0, 1.0, -1.0)]], "night", runRel),
  // 23 Gambhir fell for 97: behind the stumps, low; bowled
  sh(T.gambhir2 - 0.12, T.dhoni2 - 0.12, [[T.gambhir2 - 0.12, A(-0.3, 1.0, -3.6), A(-0.05, 0.85, 8)], [T.dhoni2 - 0.12, A(-0.25, 0.95, -3.0), A(-0.05, 0.8, 8)]], "night"),
  // 24 Dhoni kept going: in front at short cover, the drive
  sh(T.dhoni2 - 0.12, T.four - 0.12, [[T.dhoni2 - 0.12, A(2.6, 0.95, 5.3), A(gx - 0.05, 1.2, gz)], [T.four - 0.12, A(2.35, 1.0, 4.8), A(gx - 0.35, 1.15, gz + 0.5)]], "night"),
  // 25 four needed, eleven balls left: the giant screen
  sh(T.four - 0.12, T.kula - 0.15, [[T.four - 0.12, sp(47, 26, 0.6), SCL], [T.kula - 0.15, sp(43, 27, 0.1), SCL]], "night"),
  // 26 Kulasekara runs in: over Dhoni's shoulder, the bowler coming
  sh(T.kula - 0.15, T.dhoni3 - 0.12, [[T.kula - 0.15, A(-1.25, 1.62, -2.2), A(-0.3, 1.25, 18)], [T.dhoni3 - 0.12, A(-1.05, 1.58, -1.7), A(-0.3, 1.2, 18)]], "night"),
  // 27 Dhoni swings: front-on, low, the swing and the high follow-through
  sh(T.dhoni3 - 0.12, T.six - 0.1, [[T.dhoni3 - 0.12, A(1.9, 0.8, 4.9), A(gx, 1.2, gz)], [T.six - 0.1, A(1.65, 0.75, 4.3), A(gx - 0.1, 1.35, gz + 0.2)]], "night"),
  // 28 Six!: in the stand, the ball dropping into the crowd
  sh(T.six - 0.1, T.india2 - 0.12, [[T.six - 0.1, SIXC, SIXL], [T.india2 - 0.12, A(SIXC[0], SIXC[1] - 0.25, SIXC[2] - 0.6), A(lerp(SIXL[0], MX, 0.3), lerp(SIXL[1], MY, 0.3), lerp(SIXL[2], MZ, 0.3))]], "night"),
  // 29 India won the World Cup, for the first time in 28 years: the middle, the team running on, fireworks
  sh(T.india2 - 0.12, T.today - 0.15, [[T.india2 - 0.12, A(4.0, 1.45, 6.8), A(gx, 1.35, gz + 0.6)], [66.8, A(4.5, 2.0, 7.6), A(gx, 1.5, gz + 0.4)], [T.today - 0.15, A(7.5, 6.5, 12.5), A(gx, 4.0, gz - 5)]], "night"),
  // 30 and today, the seats where that ball landed are a memorial: the empty stand by day, pushing in
  sh(T.today - 0.15, T.follow - 0.15, [[T.today - 0.15, A(MX + 9, MY + 4.5, MZ - 14), A(MX, MY + 0.6, MZ)], [T.follow - 0.15, A(MX + 4.2, MY + 2.3, MZ - 6.0), A(MX, MY + 0.55, MZ)]], "today"),
  // 31 crane up over the floodlit Wankhede, fireworks
  sh(T.follow - 0.15, DUR + 0.1, [[T.follow - 0.15, A(14, 6, -40), A(0, 6, 10)], [DUR, A(40, 70, -150), A(0, 0, 14)]], "night"),
];
export const KICKS: [number, number][] = [[3.2, 0.25], [13.55, 0.2], [32.08, 0.3], [35.48, 0.3], [43.62, 0.3], [55.08, 0.45], [62.86, 0.55], [T.six, 0.45]];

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
  // a handheld breath on the crowd, walking and celebration shots
  const idx = SHOTS.indexOf(shot);
  if ([4, 12, 16, 20, 28, 29].includes(idx)) { pos.y += 0.015 * Math.sin(t * 2.6); pos.x += 0.012 * Math.sin(t * 1.7 + 1); roll += 0.003 * Math.sin(t * 1.3); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  return { pos, look, cInf, roll, flash: t >= T.six - 0.1 && t < T.six + 0.25 ? 0.5 * (1 - seg(t, T.six - 0.1, T.six + 0.25)) : 0, fade, up: shot.up, idx, set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["2011", "world", "cup", "final", "two", "coin", "tosses", "april", "second", "mumbai", "india", "sri", "lanka", "wankhede", "loud", "sangakkara", "heads",
  "referee", "hear", "dhoni", "tails", "again", "won", "batted", "jayawardene", "hundred", "seventy-five", "never", "chased", "sehwag", "out", "tendulkar", "home", "eighteen",
  "thirty-one", "silent", "gambhir", "kohli", "virat", "fell", "yuvraj", "instead", "captain", "idea", "nine", "ninety-seven", "going", "four", "eleven", "kulasekara", "swings",
  "six", "first", "twenty-eight", "years", "seats", "memorial", "follow"]);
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
  if (t < T.had - 0.12) out.push({ text: `WORLD CUP<br>FINAL 2011`, top: 0.06, scale: back(seg(t, -0.12, 0.2)), size: 0.12, style: "title" });
  pill(T.had, T.april - 0.12, "TOSSED TWICE?!", 0.105);
  pill(T.april, T.mumbai - 0.05, "2 APRIL 2011", 0.11);
  pill(T.mumbai, T.india0 - 0.15, "MUMBAI", 0.13);
  pill(T.india0, T.at - 0.05, "INDIA v SRI LANKA", 0.085);
  pill(T.at, T.crowd - 0.15, `WANKHEDE STADIUM<br>${small("WORLD CUP FINAL")}`, 0.085);
  pill(T.loud, T.when - 0.12, "SO LOUD!", 0.12);
  pill(T.sanga, T.match - 0.12, `SANGAKKARA<br>${small("SRI LANKA CAPTAIN")}`, 0.095);
  pill(T.referee, T.dhoni0 - 0.12, `MATCH REFEREE<br>${small("DIDN'T HEAR THE CALL")}`, 0.085);
  pill(T.dhoni0, T.so - 0.12, `DHONI<br>${small("INDIA CAPTAIN")}`, 0.11);
  pill(T.tossed, T.sri1 - 0.12, "TOSS No. 2", 0.12);
  pill(T.won0, T.batted - 0.05, "SRI LANKA WIN IT", 0.09);
  pill(T.batted, T.jaya - 0.12, `SRI LANKA WIN IT<br>${small("AND BAT FIRST")}`, 0.09);
  pill(T.jaya, T.india1 - 0.12, `JAYAWARDENE<br>${small("103 NOT OUT")}`, 0.1);
  pill(T.noTeam, T.secondBall - 0.12, `275 TO WIN<br>${small("NEVER CHASED IN A FINAL")}`, 0.1);
  pill(T.sehwag, T.then - 0.12, `SEHWAG<br>${small("OUT, 2ND BALL")}`, 0.1);
  pill(T.sachin, T.gone - 0.05, `TENDULKAR<br>${small("HIS HOME GROUND")}`, 0.1);
  pill(T.gone, T.n31 - 0.12, `TENDULKAR<br>${small("OUT FOR 18")}`, 0.1);
  pill(T.gambhir, T.when2 - 0.12, `GAMBHIR & KOHLI<br>${small("REBUILDING")}`, 0.09);
  pill(T.fell, T.everyone - 0.12, `KOHLI<br>${small("CAUGHT & BOWLED, 35")}`, 0.1);
  pill(T.yuvraj, T.instead - 0.12, `YUVRAJ<br>${small("PADDED UP, NEXT IN?")}`, 0.1);
  pill(T.captain, T.sachin2 - 0.12, `DHONI<br>${small("PROMOTES HIMSELF")}`, 0.1);
  pill(T.sachin2, T.dhoni1 - 0.12, `TENDULKAR<br>${small("SAYS IT WAS HIS IDEA")}`, 0.1);
  if (inT(t, T.added - 0.05, T.gambhir2 - 0.12)) {
    const n = Math.round(109 * ease(seg(t, T.added, T.nine + 0.3)));
    out.push({ text: `+${n}<br>${small("DHONI & GAMBHIR")}`, top: 0.07, scale: pop(T.added - 0.05), size: 0.13, style: "pill" });
  }
  pill(T.fell2, T.dhoni2 - 0.12, `GAMBHIR<br>${small("BOWLED FOR 97")}`, 0.1);
  pill(T.going, T.four - 0.12, "FOUR!", 0.13);
  pill(T.kula, T.dhoni3 - 0.12, `4 TO WIN<br>${small("11 BALLS LEFT")}`, 0.11);
  pill(T.six, T.india2 - 0.12, "SIX!", 0.15);
  pill(T.india2, T.first - 0.05, `INDIA WIN<br>${small("THE WORLD CUP")}`, 0.12);
  pill(T.first, T.today - 0.15, `INDIA WIN<br>${small("FIRST TITLE SINCE 1983")}`, 0.12);
  pill(T.seats, T.follow - 0.15, `THE SIX LANDED HERE<br>${small("NOW A MEMORIAL")}`, 0.085);
  if (inT(t, T.follow - 0.15, 99)) out.push({ text: `DHONI 91*<br>${small("WANKHEDE · 2 APRIL 2011")}`, top: 0.065, scale: pop(T.follow - 0.15), size: 0.11, style: "title" });
  return out;
}
