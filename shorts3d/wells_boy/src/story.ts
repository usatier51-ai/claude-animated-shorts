// Timeline of DR. DID YOU KNOW: THE 6-YEAR-OLD WHO BUILT WELLS. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times from ElevenLabs): P("phrase") = film time that phrase starts.
// Five sets side by side along x: Ryan's autumn backyard in Canada (HOME), his classroom in 1998 (CLASS), a dry
// savanna path with children carrying water (SAV), a school in Uganda with its new well (SCHOOL), a map (MAP). +y up, metres.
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
  did: P("Did you know"), six: P("6-year-old"), changed: P("changed"), thousands: P("thousands"), chore: P("chore"), in98: P("In 1998,"),
  y1998: P("1998,"), ryan: P("Ryan Hreljac"), learned: P("learned"), kids: P("kids"), africa: P("Africa"), walked: P("walked"), hours: P("hours"),
  clean: P("clean"), water: P("water."), he: P("He did"), extra: P("extra"), chores: P("chores"), raise: P("raise"), d70: P("70"),
  dollars: P("dollars"), well: P("well."), then: P("Then he"), cost: P("cost"), d2000: P("2,000."), didnt: P("didn't"), quit: P("quit."),
  people: P("People", 1), helped: P("helped."), in99: P("In 1999,"), y1999: P("1999,"), first: P("first"), opened: P("opened"), school: P("school"),
  uganda: P("Uganda."), that: P("That grew"), ryans: P("Ryan's"), foundation: P("Foundation,"), projects: P("projects"), across: P("across"),
  countries: P("countries."), never: P("Never"), young: P("young"), start: P("start!"), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const HOME = { x: 0, z: 0 }, CLASS = { x: 300, z: 0 }, SAV = { x: 600, z: 0 }, SCHOOL = { x: 900, z: 0 }, MAP = { x: 1200, z: 0 };
export type Set = "home" | "class" | "sav" | "school" | "map";
/** the porch table with the jar, the well's pump */
export const JAR = { x: 2.4, y: 0.92, z: -5.2 }, PUMP = { x: 900, z: -4 };
export function groundAt(x: number, z: number) {
  if (x > 450 && x < 750) return 0.25 * Math.sin((x - 600) * 0.05) * Math.sin(z * 0.04) + (Math.abs(z + 2) > 3 ? 0.06 : 0);
  if (x > 750 && x < 1050) return 0;
  return 0;
}
export const groundY = (x: number, z: number) => groundAt(x, z);
/** dollars in the jar: 0 -> 70 through the chores, then the donations race it past 2,000 */
export function dollarsAt(t: number) {
  if (t < T.extra) return 0;
  if (t < T.people) return Math.round(70 * ease(seg(t, T.extra, T.d70 + 0.25)));
  return Math.round(70 + 1930 * ease(seg(t, T.people + 0.2, T.helped + 0.4)));
}
/** how full the jar looks (0..1) */
export const jarFill = (t: number) => (t < T.people ? 0.32 * dollarsAt(t) / 70 : 0.32 + 0.68 * ease(seg(t, T.people + 0.2, T.helped + 0.4)));

// ---------------- light ----------------
export type Mood = "autumn" | "class" | "hot" | "noon" | "studio";
export const setMood = (set: string, _t = 0): Mood => (set === "home" ? "autumn" : set === "class" ? "class" : set === "sav" ? "hot" : set === "school" ? "noon" : "studio");
export const moodAt = (t: number): Mood => setMood(SHOTS.find((s) => t >= s.t0 && t < s.t1)?.set ?? "school");

// ---------------- camera ----------------
/** where Dr. Did You Know stands in a shot. world: a fixed spot (x, y, z) facing the camera; pop = scale-in start time;
 * prop = what his raised fist holds; mound = what hides his card's cut-off bottom */
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | "piggy" | null; wink?: number; flip?: boolean; salute?: number; mound?: "leaves" | "splash"; taps?: number[]; tears?: number };
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, dr?: DrPose, up?: number[]): Shot =>
  ({ t0, t1, set, dr, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const G = (x: number, y: number, z: number) => [x, y + groundY(x, z), z];
const A = (x: number, y: number, z: number) => [x, y, z];
/** where people stand */
export const RYAN_HOME = { x: 1.0, z: -2.8 }, RYAN_DESK = { x: 300.2, z: -1.2 }, TEACHER = { x: 303.0, z: -4.4 };

export const SHOTS: Shot[] = [
  // 1 the hook: the Dr. in Ryan's autumn backyard, shaking a piggy bank
  sh(0, T.in98 - 0.1, [[0, G(0.8, 1.5, 7.4), G(0.1, 1.35, -1.5)], [T.in98 - 0.1, G(0.6, 1.45, 6.4), G(0.1, 1.35, -1.5)]], "home",
    { mode: "world", p: [0, -0.2, -1.5], h: 2.4, pop: 0.25, prop: "piggy", mound: "leaves" }),
  // 2 Canada, 1998: his classroom; Ryan at the front desk
  sh(T.in98 - 0.1, T.learned - 0.1, [[T.in98 - 0.1, A(296.5, 2.4, 5.4), A(300.6, 1.2, -3)], [T.learned - 0.1, A(298.2, 1.9, 3.6), A(300.4, 1.0, -2)]], "class"),
  // 3 he learned: the teacher at the board (a drawing of Africa, a long walk to a water drop), Ryan wide-eyed
  sh(T.learned - 0.1, T.walked - 0.1, [[T.learned - 0.1, A(301.2, 1.5, 4.0), A(301.2, 1.6, -5.4)], [T.walked - 0.1, A(301.2, 1.55, 3.2), A(301.2, 1.75, -5.4)]], "class"),
  // 4 kids in Africa walking for hours for water: a long dusty path, yellow jerrycans, the camera tracking beside them
  sh(T.walked - 0.1, T.he - 0.1, [[T.walked - 0.1, G(594, 1.4, 7.5), G(598.5, 1.0, -2)], [T.he - 0.1, G(599.5, 1.6, 7.2), G(602.5, 1.0, -2)]], "sav"),
  // 5 extra chores to raise $70: raking the yard, coins dropping into the jar on the porch
  sh(T.he - 0.1, T.then - 0.1, [[T.he - 0.1, G(1.8, 1.7, 5.4), G(1.3, 1.0, -4)], [T.d70, G(1.6, 1.6, 4.4), G(1.4, 1.0, -4.2)], [T.then - 0.1, G(1.5, 1.55, 3.6), G(1.5, 1.0, -4.4)]], "home"),
  // 6 a well costs $2,000; he doesn't quit: Ryan beside the jar
  sh(T.then - 0.1, T.people - 0.1, [[T.then - 0.1, G(2.0, 1.4, 0.8), G(1.9, 1.0, -4.8)], [T.people - 0.1, G(1.9, 1.35, 0.2), G(1.9, 1.0, -4.8)]], "home"),
  // 7 people heard his story and helped: neighbours bring envelopes, coins and bills pour into the jar
  sh(T.people - 0.1, T.in99 - 0.1, [[T.people - 0.1, G(1.2, 1.5, 3.6), G(1.4, 1.3, -4.8)], [T.in99 - 0.1, G(1.6, 2.2, 5.4), G(1.8, 1.4, -4.8)]], "home"),
  // 8 1999: his first well opens at a school in Uganda; water gushes, the children cheer
  sh(T.in99 - 0.1, T.that - 0.1, [[T.in99 - 0.1, G(893, 5, 12), G(900, 1.5, -6)], [T.uganda, G(897.5, 1.5, 4.2), G(900, 1.0, -4)], [T.that - 0.1, G(898.4, 1.3, 3.0), G(900, 1.0, -4)]], "school"),
  // 9 Ryan's Well Foundation, water projects across many countries: the map lights up drop by drop
  sh(T.that - 0.1, T.never - 0.1, [[T.that - 0.1, A(1207, 34, 10), A(1206, 0, -1)], [T.countries + 0.3, A(1204, 48, 21), A(1204, 0, -1.5)], [T.never - 0.1, A(1204, 49, 21.5), A(1204, 0, -1.5)]], "map"),
  // 10 never too young to start: the Dr. by the well with the children splashing
  sh(T.never - 0.1, DUR + 0.1, [[T.never - 0.1, G(898.9, 1.9, 7.2), G(899.0, 1.4, -3)], [DUR, G(898.9, 1.8, 6.0), G(899.0, 1.4, -3)]], "school",
    { mode: "world", p: [898.2, -0.15, -1.6], h: 2.1, pop: T.never - 0.08, wink: T.start + 0.05, mound: "splash" }),
];

export const KICKS: [number, number][] = [[T.thousands, 0.25], [T.d2000, 0.35], [T.opened, 0.3]];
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
const HOT = new Set(["6-year-old", "thousands", "chore", "money", "1998", "ryan", "hreljac", "africa", "hours", "water", "chores", "70", "dollars",
  "well", "2000", "quit", "helped", "1999", "first", "uganda", "ryan's", "foundation", "countries", "never", "young", "start", "follow"]);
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
const money = (n: number) => "$" + n.toLocaleString("en-US");
export function hudAt(t: number): Hud[] {
  const out: Hud[] = [];
  const pop = (t0: number) => back(seg(t, t0, t0 + 0.3));
  if (inT(t, T.y1998 - 0.05, T.ryan - 0.05)) out.push({ text: "CANADA · 1998", top: 0.08, scale: pop(T.y1998 - 0.05), size: 0.1, style: "pill" });
  if (inT(t, T.ryan - 0.05, T.walked - 0.1)) out.push({ text: "RYAN HRELJAC, 6", top: 0.08, scale: pop(T.ryan - 0.05), size: 0.095, style: "pill" });
  if (inT(t, T.hours - 0.05, T.he - 0.1)) out.push({ text: "HOURS FOR WATER", top: 0.08, scale: pop(T.hours - 0.05), size: 0.085, style: "pill" });
  if (inT(t, T.extra, T.then - 0.1)) out.push({ text: money(dollarsAt(t)), top: 0.08, scale: pop(T.extra), size: 0.13, style: "pill" });
  if (inT(t, T.then - 0.1, T.people - 0.1)) out.push({ text: t < T.cost ? "$70" : "$70 / $2,000", top: 0.08, scale: pop(t < T.cost ? T.then - 0.1 : T.cost), size: 0.12, style: "pill" });
  if (inT(t, T.people - 0.1, T.in99 - 0.1)) out.push({ text: money(dollarsAt(t)), top: 0.08, scale: pop(T.people - 0.1), size: 0.13, style: "pill" });
  if (inT(t, T.y1999 - 0.05, T.that - 0.1)) out.push({ text: t < T.school ? "1999" : "UGANDA · 1999", top: 0.08, scale: pop(t < T.school ? T.y1999 - 0.05 : T.school), size: 0.1, style: "pill" });
  if (inT(t, T.ryans - 0.05, T.never - 0.1)) out.push({ text: "RYAN'S WELL<br>FOUNDATION", top: 0.06, scale: pop(T.ryans - 0.05), size: 0.11, style: "title" });
  if (inT(t, T.never - 0.05, 99)) out.push({ text: "NEVER TOO YOUNG<br>TO START!", top: 0.06, scale: pop(T.never - 0.05), size: 0.1, style: "title" });
  return out;
}
