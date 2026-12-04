// Timeline of THE TANK ON THE ROOF (tuned liquid damper). Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs speech-to-text): P("phrase") = film time that phrase starts.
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

// ---------------- places ----------------
export const R = new THREE.Vector3(-45, 0, 0);     // the rival's stiff heavy tower
export const EN = new THREE.Vector3(45, 0, 0);     // the engineer's tower with the water tank
export const ROOM = new THREE.Vector3(4000, 0, 4000); // the apartment set (top floor interior)
export const TOWER_H = 200, TOWER_W = 32, TANK = { w: 14, h: 7, d: 14 };

// ---------------- beats ----------------
export const T = {
  city: P("A typhoon city"), twoFirms: P("Two firms"), rule: P("The rule"), top: P("the top floors"), make: P("make a single"),
  seasick: P("seasick"), pass: P("Pass"), twenty: P("twenty"), rival: P("The rival goes"), thicker: P("Thicker"), more: P("More steel"),
  stiff: P("Make it stiff"), wind: P("the wind can't"), young: P("The young engineer"), opposite: P("the opposite"), she: P("She hoists"),
  roof: P("onto the roof"), hundreds: P("Hundreds"), very: P("right at the very"), boss: P("Her boss"), youre: P("You're making"),
  arrives: P("The typhoon arrives"), every: P("Every tall"), rivals: P("And the rival's"), rocks: P("rocks back"), metronome: P("metronome"),
  upstairs: P("Upstairs"), residents: P("Residents grab"), three: P("Three families"), families: P("families"), out: P("move out"),
  now: P("Now look inside"), leansR: P("When the tower leans"), slosh: P("sloshes left"), leansL: P("When it leans"), rushes: P("rushes right"),
  everySwing: P("Every swing"), wave: P("a wave going"), fights: P("The water fights"), dies: P("dies out"), pool: P("In the pool"),
  tea: P("the tea in"), ripples: P("barely ripples"), weight: P("The weight everyone"), saved: P("what saved"), why: P("And that's why"),
  tallest: P("tallest towers"), hide: P("hide a tank"),
};

/** tower build-up: 0..1 height (timelapse under "Two firms each build one") */
export const builtAt = (t: number, k: number) => ease(seg(t, T.twoFirms + 0.3 + k * 0.25, T.twoFirms + 2.4 + k * 0.25));
/** the rival's columns thicken and the X braces climb */
export const columnsAt = (t: number) => back(seg(t, T.thicker, T.thicker + 0.5));
export const bracesAt = (t: number) => ease(seg(t, T.more, T.more + 1.1));
/** the tank: height above the roof while it is hoisted (m); 0 = sitting on the roof */
export function tankLift(t: number) {
  if (t < T.young - 0.1) return null;             // not delivered yet (hidden)
  const y = t < T.she ? -TOWER_H - 1.4 : lerp(-TOWER_H - 1.4, 7, ease(seg(t, T.she, T.roof - 0.2))) - 7 * ease(seg(t, T.roof + 0.45, T.roof + 0.85));
  const z = lerp(TOWER_W / 2 + 10, 0, ease(seg(t, T.roof - 0.2, T.roof + 0.45)));
  return { y, z };
}
export const tankLanded = (t: number) => t >= T.roof + 0.85;

/** lean of a tower in radians (+ = top toward +x). The storm starts at "arrives". */
export const deg = Math.PI / 180;
export function rivalLean(t: number) {
  if (t < T.arrives) return 0;
  const A = (t < T.rocks ? lerp(0.35, 1.4, ease(seg(t, T.arrives, T.rocks))) : t < T.now - 0.1 ? 2.1 : 2.1) * deg;
  return A * Math.sin(((t - T.arrives) * 2 * Math.PI) / 3.0);
}
/** the tank tower: small in the storm; in the cutaway a narrated swing: it leans right and HOLDS while the water
 *  sloshes left, swings left on "When it leans left" and holds while the water rushes right, then rocks freely
 *  (every swing meets a wave the other way) and the water kills the sway on "dies out". */
export function enLean(t: number) {
  if (t < T.arrives) return 0;
  if (t < T.now - 0.1) return 0.3 * deg * Math.sin(((t - T.arrives) * 2 * Math.PI) / 3.0);
  const A = 2.6 * deg, t2 = T.everySwing - 0.3;
  let L: number;
  if (t < T.leansL - 0.6) L = A * smoother(seg(t, T.now - 0.1, T.leansR + 0.35));
  else if (t < t2) L = lerp(A, -A, smoother(seg(t, T.leansL - 0.6, T.leansL + 0.35)));
  else L = -A * Math.cos(((t - t2) * 2 * Math.PI) / 2.4) * (1 - 0.97 * ease(seg(t, T.fights, T.dies + 0.4)));
  return L + (t > T.pool - 0.1 ? 0.04 * deg * Math.sin(t * 2.1) : 0);
}
/** water surface slope in the tank frame (height difference right-left, m): lags the lean and opposes it */
export function waterTilt(t: number) {
  const lag = 0.7;
  return -enLean(t - lag) / (2.6 * deg) * 3.2;
}

// ---------------- light ----------------
export type Mood = "day" | "storm" | "night" | "golden";
export function moodAt(t: number): { a: Mood; b: Mood; k: number } {
  if (t < T.arrives - 0.1) return { a: "day", b: "day", k: 0 };
  if (t < T.three - 0.1) return { a: "storm", b: "storm", k: 0 };
  if (t < T.now - 0.1) return { a: "night", b: "night", k: 0 };
  if (t < T.weight - 0.1) return { a: "storm", b: "storm", k: 0 };
  return { a: "golden", b: "golden", k: 0 };
}
export const stormy = (t: number) => t >= T.arrives - 0.1 && t < T.weight - 0.1;

// ---------------- camera ----------------
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; follow?: "en"; room?: "rival" | "pool"; up?: number[]; flip?: boolean };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], extra: Partial<Shot> = {}): Shot =>
  ({ t0, t1, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf: cInf ?? 0 })), ...extra });
const Rx = R.x, Ex = EN.x, H = TOWER_H, Q = ROOM;
const rm = (x: number, y: number, z: number) => [Q.x + x, Q.y + y, Q.z + z];
export const SHOTS: Shot[] = [
  // 1 the typhoon city from the harbour: push in on the two empty plots
  sh(0, T.twoFirms - 0.1, [[0, [-260, 210, -620], [0, 30, 40]], [T.twoFirms - 0.1, [-120, 120, -330], [0, 8, 0]]]),
  // 2 two firms, side by side: timelapse of both towers rising
  sh(T.twoFirms - 0.1, T.rule - 0.1, [[T.twoFirms - 0.1, [0, 4, 370], [0, 22, 0]], [T.rule - 0.1, [0, 6, 345], [0, 112, 0]]]),
  // 3 the rule: up to the top floors, the storm season out at sea
  sh(T.rule - 0.1, T.make - 0.1, [[T.rule - 0.1, [110, 70, 210], [0, 110, 0]], [T.make - 0.1, [70, 205, 120], [0, 196, -10]]]),
  // 4 a single seasick resident (the room tilts)
  sh(T.make - 0.1, T.pass - 0.1, [[T.make - 0.1, rm(0.2, 1.6, 3.4), rm(0, 1.35, 0), 10], [T.pass - 0.1, rm(0.1, 1.55, 2.9), rm(0, 1.35, 0), 10]], { room: "rival" }),
  // 5 pass, and you build the next twenty towers
  sh(T.pass - 0.1, T.rival - 0.1, [[T.pass - 0.1, [-230, 400, -300], [0, 50, 330]], [T.rival - 0.1, [-200, 360, -250], [0, 50, 340]]]),
  // 6 the rival goes heavy: thicker columns, more steel
  sh(T.rival - 0.1, T.stiff - 0.1, [[T.rival - 0.1, [Rx + 19, 1.7, 34], [Rx + 17.5, 3.0, 18], 6], [T.thicker - 0.25, [Rx + 19.2, 1.7, 33.4], [Rx + 17.5, 3.6, 18], 6], [T.thicker + 0.2, [Rx + 42, 3, 95], [Rx + 8, 30, 10], 1], [T.stiff - 0.1, [Rx + 85, 6, 270], [Rx, 100, 0], 1]]),
  // 7 "Make it stiff, and the wind can't move it."
  sh(T.stiff - 0.1, T.young - 0.1, [[T.stiff - 0.1, [Rx + 18.4, 1.75, 20.2], [Rx + 18, 1.6, 25], 5], [T.young - 0.1, [Rx + 18.3, 1.75, 20.8], [Rx + 18, 1.6, 25], 5]], { flip: true }),
  // 8 the young engineer does the opposite
  sh(T.young - 0.1, T.she - 0.1, [[T.young - 0.1, [Ex - 18.6, 1.75, 19.2], [Ex - 18, 1.6, 25], 5], [T.she - 0.1, [Ex - 18.4, 1.75, 20.0], [Ex - 18, 1.6, 25], 5]], { flip: true }),
  // 9 she hoists a giant tank of water onto the roof (camera rides up with it)
  sh(T.she - 0.1, T.hundreds - 0.1, [[T.she - 0.1, [Ex - 60, 6, 80], [Ex, 12, 0]], [T.roof, [Ex - 70, 170, 95], [Ex, 196, 0]], [T.hundreds - 0.1, [Ex - 62, 214, 80], [Ex, 204, 0]]]),
  // 10 hundreds of tonnes, right at the very top
  sh(T.hundreds - 0.1, T.boss - 0.1, [[T.hundreds - 0.1, [Ex + 38, H + 16, 52], [Ex, H + 3, 0]], [T.very, [Ex + 55, H + 22, 85], [Ex, H - 10, 0]], [T.boss - 0.1, [Ex + 100, H + 30, 170], [Ex, H - 40, 0]]]),
  // 11 her boss is furious: "You're making it top-heavy!"
  sh(T.boss - 0.1, T.arrives - 0.1, [[T.boss - 0.1, [Ex - 13.6, 1.75, 18.4], [Ex - 13.5, 1.55, 25], 5], [T.arrives - 0.1, [Ex - 13.6, 1.72, 19.2], [Ex - 13.5, 1.55, 25], 5]], { flip: true }),
  // 12 the typhoon arrives: both towers in the wind
  sh(T.arrives - 0.1, T.every - 0.1, [[T.arrives - 0.1, [0, 30, 360], [0, 110, 0]], [T.every - 0.1, [0, 26, 320], [0, 112, 0]]]),
  // 13 every tall building sways
  sh(T.every - 0.1, T.rivals - 0.1, [[T.every - 0.1, [40, 4, 470], [105, 150, 285]], [T.rivals - 0.1, [40, 4, 458], [105, 165, 285]]]),
  // 14 the rival's tower rocks like a metronome
  sh(T.rivals - 0.1, T.upstairs - 0.1, [[T.rivals - 0.1, [Rx + 40, 40, 300], [Rx, 115, 0]], [T.upstairs - 0.1, [Rx + 30, 50, 270], [Rx, 118, 0]]]),
  // 15 upstairs, chandeliers swing
  sh(T.upstairs - 0.1, T.residents - 0.1, [[T.upstairs - 0.1, rm(1.2, 1.4, 2.6), rm(0, 2.3, -0.4), 8], [T.residents - 0.1, rm(0.9, 1.5, 2.2), rm(0, 2.35, -0.4), 8]], { room: "rival" }),
  // 16 residents grab the walls
  sh(T.residents - 0.1, T.three - 0.1, [[T.residents - 0.1, rm(-0.45, 1.55, 3.6), rm(-0.5, 1.2, -2.3), 9], [T.three - 0.1, rm(-0.45, 1.5, 3.2), rm(-0.5, 1.2, -2.3), 9]], { room: "rival" }),
  // 17 three families move out that night (three windows go dark)
  sh(T.three - 0.1, T.now - 0.1, [[T.three - 0.1, [Rx + 30, H - 40, 120], [Rx, H - 22, 0]], [T.now - 0.1, [Rx + 26, H - 38, 108], [Rx, H - 22, 0]]]),
  // 18 now look inside the other roof: the tank cutaway (the camera rides with the roof, the roof tilts)
  sh(T.now - 0.1, T.leansR - 0.1, [[T.now - 0.1, [Ex + 40, H + 50, 120], [Ex, H + 4, 0]], [T.leansR - 0.1, [Ex + 2, H + 9, 46], [Ex, H + 4.5, 0]]], { follow: "en" }),
  sh(T.leansR - 0.1, T.everySwing - 0.1, [[T.leansR - 0.1, [Ex + 2, H + 9, 46], [Ex, H + 4.5, 0]], [T.everySwing - 0.1, [Ex + 1, H + 8.5, 43], [Ex, H + 4.5, 0]]], { follow: "en" }),
  sh(T.everySwing - 0.1, T.fights - 0.1, [[T.everySwing - 0.1, [Ex + 6, H + 16, 66], [Ex, H + 2, 0]], [T.fights - 0.1, [Ex + 4, H + 14, 60], [Ex, H + 2.5, 0]]], { follow: "en" }),
  sh(T.fights - 0.1, T.pool - 0.1, [[T.fights - 0.1, [Ex + 4, H + 14, 60], [Ex, H + 2.5, 0]], [T.pool - 0.1, [Ex + 30, H - 10, 190], [Ex, H - 25, 0]]], { follow: "en" }),
  // 19 in the pool tower, calm residents with tea
  sh(T.pool - 0.1, T.tea - 0.1, [[T.pool - 0.1, rm(0.22, 1.55, 5.9), rm(0.22, 0.95, -0.3), 10], [T.tea - 0.1, rm(0.22, 1.45, 5.2), rm(0.22, 0.92, -0.3), 10]], { room: "pool" }),
  sh(T.tea - 0.1, T.weight - 0.1, [[T.tea - 0.1, rm(0.33, 1.0, 0.76), rm(0.33, 0.77, 0.35), 16], [T.weight - 0.1, rm(0.33, 0.97, 0.7), rm(0.33, 0.77, 0.35), 17]], { room: "pool" }),
  // 20 the weight is what saved it: the engineer by her tank in the clearing sky
  sh(T.weight - 0.1, T.why - 0.1, [[T.weight - 0.1, [Ex + 3.6, H + 3.2, 15.4], [Ex + 3.2, H + 2.8, 11], 8], [T.saved, [Ex + 4, H + 5.5, 18.5], [Ex + 2.8, H + 3.2, 10], 6], [T.why - 0.1, [Ex + 12, H + 12, 44], [Ex + 1, H + 3, 2], 2]]),
  // 21 why the tallest towers hide a tank of water on top
  sh(T.why - 0.1, DUR + 0.1, [[T.why - 0.1, [Ex + 18, H + 16, 60], [Ex, H, 0]], [T.tallest, [Ex + 110, H + 170, 380], [0, 250, 330]], [T.hide, [330, 430, 830], [10, 170, 300]], [DUR, [340, 440, 860], [10, 170, 300]]]),
];

export const KICKS: [number, number][] = [[T.thicker, 0.5], [T.more, 0.35], [T.roof + 0.85, 0.8], [T.youre, 0.5], [T.arrives - 0.1, 0.6]];
export const FLASHES = [T.arrives - 0.1, T.now - 0.1, T.weight - 0.1];

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const catmull = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);

/** translation of the tank tower's roof from its upright position */
export const enRoofShift = (t: number) => { const L = enLean(t); return new THREE.Vector3(Math.sin(L) * H, (Math.cos(L) - 1) * H, 0); };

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
  if (shot.follow === "en") { const s = enRoofShift(t); pos.add(s); look.add(s); }
  const cInf = lerp(a.cInf ?? 0, b.cInf ?? 0, u);
  const fwd = look.clone().sub(pos).normalize();
  let roll = 0;
  for (const [tk, s] of KICKS) {
    const d = t - tk;
    if (d >= 0 && d < 0.3) {
      const e = Math.exp(-d * 14) * Math.cos(d * 38);
      pos.addScaledVector(fwd, -0.06 * s * e * pos.distanceTo(look) * 0.08);
      roll += 0.03 * s * e;
    }
  }
  let flash = 0;
  for (const tf of FLASHES) if (t >= tf - 1 / 30 && t < tf + 3 / 30) flash = Math.max(flash, 1 - ((t - tf + 1 / 30) / (4 / 30)) * 0.6);
  const fade = (1 - seg(t, DUR - 0.6, DUR - 0.05)) * seg(t, 0, 0.35);
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot), room: shot.room, flip: !!shot.flip };
}

/** the tilt of the apartment set (radians): the rival's top floor rocks; the pool tower's barely moves */
export function roomTilt(t: number, which: "rival" | "pool" | undefined) {
  if (which === "pool") return enLean(t) * 0.5;
  if (t < T.arrives) return 1.8 * deg * Math.sin((t - T.make) * 2.2);   // the seasick preview
  return rivalLean(t) * 1.3;
}

// ---------------- captions ----------------
const HOT = new Set(["typhoon", "60-storey", "seasick", "twenty", "heavy", "thicker", "steel", "stiff", "opposite", "tank", "water",
  "hundreds", "tonnes", "top", "furious", "top-heavy", "sways", "metronome", "chandeliers", "walls", "three", "right", "left",
  "lags", "sloshes", "rushes", "wave", "fights", "dies", "tea", "ripples", "weight", "saved"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!]+$/g, "").replace(/["”!.,]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase()) };
});
export function captionAt(t: number) {
  const w = CAPS.find((x) => t >= x.t - 0.03 && t < x.t1 - 0.03);
  if (!w) return null;
  return { word: w.w, hot: w.hot, scale: 1 + 0.22 * (1 - eout(seg(t, w.t - 0.03, w.t + 0.09))) };
}
