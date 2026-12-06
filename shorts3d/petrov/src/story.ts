// Timeline of DR. DID YOU KNOW: THE MAN WHO SAVED THE WORLD BY DOING NOTHING. Every time is a word of the ElevenLabs
// narration (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// Three sets side by side along x: the Soviet early-warning bunker (BUNKER: a dark concrete room with a giant wall
// screen, consoles, Petrov's desk with the red phone, a wall clock), the bunker compound outside at night and at
// dawn (YARD: concrete blockhouse, radar masts, pines, fence, moon), and orbit (SPACE: the warning satellite over the
// Earth, sunlight glinting off clouds over America). +y up, metres.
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

// ---------------- beats (film times of words) ----------------
export const T = {
  in83: P("In 1983,"), nuclear: P("nuclear war,"), war: P("war,"), almost: P("almost"), fifteen: P("15"), years: P("years."),
  sept: P("September"), y83: P("1983.", 1), soviet: P("Soviet officer"), stanislav: P("Stanislav"), petrov: P("Petrov is"), night: P("night"),
  watching: P("watching"), early: P("early-warning"), suddenly: P("Suddenly"), alarm: P("alarm screams."), screams: P("screams."),
  computer: P("The computer"), america: P("America has"), launched: P("launched"), missile: P("missile."), then1: P("Then another."), another: P("another."),
  then2: P("Then five."), five: P("five."), orders: P("His orders"), clear: P("clear:"), report: P("report it,"), union: P("Soviet Union"), fire: P("fire back."),
  but: P("But something"), wrong: P("wrong."), why: P("Why would"), war2: P("war with"), only: P("only five"), five2: P("five missiles?"), missiles: P("missiles?"),
  so: P("So he"), reports: P("reports"), falseA: P("false alarm,"), noProof: P("no proof,"), waits: P("waits…"),
  nothing: P("Nothing hits."), hits: P("hits."), right: P("He was right."),
  theM: P("The \"missiles\""), sunlight: P("sunlight"), bouncing: P("bouncing"), clouds: P("clouds,"), satellite: P("satellite"), mistook: P("mistook"), launches: P("launches."),
  petrov2: P("Petrov got"), medal: P("medal"), time: P("time."), world2: P("The world only"), heard: P("heard"), y98: P("1998."),
  sometimes: P("Sometimes"), bravest: P("bravest"), isNot: P("is not"), press: P("press"), button: P("button."), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const BUNKER = { x: 0, z: 0 }, YARD = { x: 400, z: 0 }, SPACE = { x: 3000, z: 0 };
export type Set = "bunker" | "yard" | "space";
/** flat floors everywhere; the yard rolls into low hills */
export function groundAt(x: number, z: number) {
  if (x > 300 && x < 500) { const d = Math.hypot(x - 400, z + 4); return Math.max(0, d - 22) * 0.06 + 0.6 * Math.sin(x * 0.11) * Math.cos(z * 0.09) * Math.min(1, Math.max(0, (d - 20) / 15)); }
  return 0;
}
export const groundY = (x: number, z: number) => groundAt(x, z);
/** where things are in the bunker */
export const DESK = { x: 0, z: -1.2 }, PETROV = { x: 0, z: -1.95 }, PHONE = { x: 0.62, y: 0.98, z: -0.95 }, BUTTON = { x: -0.55, y: 0.98, z: -0.9 };
export const SCREEN = { x: 0, y: 3.15, z: -6.85, w: 8.6, h: 4.0 }, CLOCK = { x: -5.75, y: 3.7, z: -6.86 };
export const EARTH = { x: 3000, y: -78, z: -40, r: 70 }, SAT = { x: 3000, y: 0, z: 0 };
/** missile tracks on the big screen: how many are up at time t (1, 2, then 5) */
export const missilesAt = (t: number) => (t < T.launched ? 0 : t < T.another ? 1 : t < T.five ? 2 : 5);
/** how loud the alarm is (0 calm .. 1 screaming); it dies away once nothing hits */
export const alarmAt = (t: number) => seg(t, T.suddenly - 0.05, T.suddenly + 0.1) * (1 - seg(t, T.nothing - 0.1, T.hits + 0.2));
/** dawn over the yard (0 night .. 1 morning sun), for "the world only heard his story in 1998" */
export const dawnAt = (t: number) => ease(seg(t, T.world2 - 0.3, T.y98 + 0.4));

// ---------------- moods ----------------
export type Mood = "bunker" | "alarm" | "night" | "dawn" | "space";
export const setMood = (set: string, t = 0): Mood => (set === "bunker" ? (alarmAt(t) > 0.5 ? "alarm" : "bunker") : set === "yard" ? (t > T.petrov2 - 0.5 ? "dawn" : "night") : "space");
export const moodAt = (t: number): Mood => { const s = SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "bunker"; return setMood(s, t); };

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; taps?: number[]; tears?: number };
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const Y = (x: number, y: number, z: number) => [x, y + groundY(x, z), z];

export const SHOTS: Shot[] = [
  // 1 the hook: the Dr., wide-eyed, in front of the bunker's giant world map; missile arcs flare across it on "nuclear war"
  sh(0, T.sept - 0.1, [[0, A(0.3, 2.3, 4.6), A(0, 2.9, -6.8)], [T.sept - 0.1, A(0.15, 2.35, 3.4), A(0, 2.95, -6.8)]], "bunker",
    { mode: "host", p: [0.12, -0.12, 3], h: 0.5, pop: 0.2, prop: "glass", taps: [T.nuclear, T.fifteen] }),
  // 2 26 September 1983: the bunker compound at night, radar masts blinking under the moon
  sh(T.sept - 0.1, T.soviet - 0.1, [[T.sept - 0.1, Y(386, 15, 32), Y(405, 5, -10)], [T.soviet - 0.1, Y(394, 5, 17), Y(403, 3.4, -8)]], "yard"),
  // 3 Soviet officer Stanislav Petrov on night duty: the wide room, his desk under the big screen
  sh(T.soviet - 0.1, T.night - 0.1, [[T.soviet - 0.1, A(-4.6, 3.6, 7.6), A(0, 1.8, -3)], [T.night - 0.1, A(-2.4, 2.6, 5.6), A(0, 1.7, -2.5)]], "bunker"),
  // 4 watching the early-warning system: closer on him, the screens glowing behind
  sh(T.night - 0.1, T.suddenly - 0.1, [[T.night - 0.1, A(1.2, 1.9, 3.4), A(0, 1.75, -2)], [T.suddenly - 0.1, A(0.7, 1.85, 2.5), A(0, 1.8, -2)]], "bunker"),
  // 5 the alarm screams: the room goes red, the lamps flash, Petrov jumps
  sh(T.suddenly - 0.1, T.computer - 0.1, [[T.suddenly - 0.1, A(-0.4, 1.8, 2.6), A(0, 1.75, -2)], [T.computer - 0.1, A(-0.2, 1.8, 2.0), A(0, 1.8, -2)]], "bunker"),
  // 6 the computer says America has launched: the big screen, LAUNCH, one track, another, then five
  sh(T.computer - 0.1, T.orders - 0.1, [[T.computer - 0.1, A(0, 2.4, 2.6), A(0, 3.1, -6.8)], [T.orders - 0.1, A(0, 2.7, 0.4), A(0, 3.2, -6.8)]], "bunker"),
  // 7 his orders: report it. Petrov sweating, his hand hovering over the red phone
  sh(T.orders - 0.1, T.but - 0.1, [[T.orders - 0.1, A(1.6, 1.6, 2.2), A(0.2, 1.4, -1.4)], [T.but - 0.1, A(1.25, 1.55, 1.6), A(0.2, 1.45, -1.4)]], "bunker"),
  // 8 something feels wrong: question marks circle his head; a real attack would be hundreds (hologram), not five
  sh(T.but - 0.1, T.so - 0.1, [[T.but - 0.1, A(-0.6, 1.8, 2.4), A(0, 1.9, -2)], [T.why - 0.1, A(-0.3, 1.9, 1.9), A(0, 1.95, -2)], [T.why + 0.4, A(-1.4, 2.6, 4.2), A(0, 2.6, -4)], [T.so - 0.1, A(-1.0, 2.7, 3.4), A(0, 2.7, -4)]], "bunker"),
  // 9 he reports a false alarm, with no proof, and puts the phone down
  sh(T.so - 0.1, T.nothing - 0.1, [[T.so - 0.1, A(1.0, 1.75, 2.3), A(0.15, 1.6, -1.6)], [T.nothing - 0.1, A(0.6, 1.7, 1.6), A(0.15, 1.6, -1.6)]], "bunker"),
  // 10 nothing hits: the clock ticks on, the red dies, he was right
  sh(T.nothing - 0.1, T.theM - 0.1, [[T.nothing - 0.1, A(-4.2, 3.0, -3.2), A(-5.75, 3.6, -6.8)], [T.hits + 0.4, A(-2.6, 2.4, 1.2), A(0, 1.8, -2)], [T.theM - 0.1, A(-1.6, 2.1, 1.4), A(0, 1.8, -2)]], "bunker"),
  // 11 the "missiles" were sunlight off high clouds, seen by a satellite
  sh(T.theM - 0.1, T.petrov2 - 0.1, [[T.theM - 0.1, A(3004, 3.5, 10), A(3000, -2, -6)], [T.satellite - 0.1, A(3002.5, 0.8, 6), A(3000, -3, -12)], [T.petrov2 - 0.1, A(3008, 3.4, 10.5), A(3000, -1.2, -2)]], "space"),
  // 12 no medal at the time; the world only heard his story in 1998: Petrov alone outside, night turning to morning
  sh(T.petrov2 - 0.1, T.sometimes - 0.1, [[T.petrov2 - 0.1, Y(395.2, 1.3, 1.6), Y(399.2, 2.4, -3.2)], [T.world2 - 0.1, Y(395.8, 1.35, 0.9), Y(399.2, 2.4, -3.2)], [T.y98 + 0.4, Y(394, 6.5, 18), Y(400, 3.5, -6)], [T.sometimes - 0.1, Y(395, 5.5, 15), Y(400, 3.4, -6)]], "yard"),
  // 13 sometimes the bravest thing is not to press the button: the Dr. by the red button, finger raised
  sh(T.sometimes - 0.1, DUR + 0.1, [[T.sometimes - 0.1, A(-0.9, 1.75, 1.6), A(-0.55, 1.2, -1.0)], [DUR, A(-0.75, 1.7, 1.1), A(-0.55, 1.2, -1.0)]], "bunker",
    { mode: "host", p: [0.1, -0.05, 2.4], h: 0.5, pop: T.sometimes - 0.08, taps: [T.bravest, T.button], wink: T.follow + 0.2 }),
];
export const KICKS: [number, number][] = [[T.alarm, 0.45], [T.five, 0.3], [T.hits, 0.25]];
export const FLASHES: number[] = [];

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
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot), set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["1983", "nuclear", "war", "15", "years", "september", "26th", "soviet", "stanislav", "petrov", "night", "early-warning",
  "alarm", "screams", "america", "launched", "missile", "another", "five", "report", "fire", "back", "wrong", "only", "missiles",
  "false", "proof", "waits", "nothing", "right", "sunlight", "clouds", "satellite", "launches", "medal", "1998", "bravest", "not", "press", "button", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!…]+$/g, "").replace(/["”!.,:…]+$/, "");
  return { w: clean, t: w.start + VOFF, t1: t1 + VOFF, hot: HOT.has(clean.toLowerCase().replace(/,/g, "")) };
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
  if (inT(t, T.in83 + 0.1, T.fifteen - 0.05)) out.push({ text: "1983", top: 0.08, scale: pop(T.in83 + 0.1), size: 0.12, style: "pill" });
  if (inT(t, T.fifteen - 0.05, T.sept - 0.1)) out.push({ text: "SECRET FOR 15 YEARS", top: 0.08, scale: pop(T.fifteen - 0.05), size: 0.08, style: "pill" });
  if (inT(t, T.sept - 0.05, T.soviet - 0.1)) out.push({ text: "26 SEPT 1983", top: 0.08, scale: pop(T.sept - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.stanislav - 0.05, T.suddenly - 0.1)) out.push({ text: "STANISLAV PETROV", top: 0.08, scale: pop(T.stanislav - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.launched - 0.05, T.orders - 0.1)) out.push({ text: `MISSILES: ${Math.max(1, missilesAt(t))}`, top: 0.08, scale: pop(t < T.another ? T.launched - 0.05 : t < T.five ? T.another - 0.05 : T.five - 0.05), size: 0.095, style: "pill" });
  if (inT(t, T.report - 0.05, T.but - 0.1)) out.push({ text: "REPORT IT?", top: 0.08, scale: pop(T.report - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.only - 0.05, T.so - 0.1)) out.push({ text: "ONLY 5?", top: 0.08, scale: pop(T.only - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.falseA - 0.05, T.nothing - 0.1)) out.push({ text: "FALSE ALARM", top: 0.08, scale: pop(T.falseA - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.sunlight - 0.05, T.petrov2 - 0.1)) out.push({ text: "SUNLIGHT ON CLOUDS", top: 0.08, scale: pop(T.sunlight - 0.05), size: 0.08, style: "pill" });
  if (inT(t, T.y98 - 0.05, T.sometimes - 0.1)) out.push({ text: "1998", top: 0.08, scale: pop(T.y98 - 0.05), size: 0.12, style: "pill" });
  if (inT(t, T.follow - 0.1, 99)) out.push({ text: "THE MAN WHO<br>SAVED THE WORLD", top: 0.06, scale: pop(T.follow - 0.1), size: 0.1, style: "title" });
  return out;
}
