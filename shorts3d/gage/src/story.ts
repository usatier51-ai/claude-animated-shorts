// Timeline of THE MAN WHO SURVIVED AN IRON ROD THROUGH HIS HEAD. Every time is a word of the ElevenLabs narration
// (voice/words.json, exact word times): P("phrase") = film time that phrase starts.
// Four sets side by side along x: the railroad cut in the Vermont hills, 1848 (CUT, with the dirt road to town beyond
// it), the village street with its tavern porch (TOWN), a mountain road in Chile (CHILE) and a museum gallery today
// (MUSEUM). +y up, metres.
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
  in1848: P("In 1848,"), rod: P("iron rod", 0), skull: P("skull…"), andThen: P("and then sat"), satUp: P("sat up"), talking: P("talking.", 0),
  sept: P("September"), y1848: P("1848,", 1), vermont: P("Vermont."), phineas: P("Phineas Gage,"), y25: P("25-year-old"), foreman: P("foreman,"), clearing: P("clearing"), explosives: P("explosives."),
  job: P("His job"), pack: P("pack"), powder: P("powder", 0), into: P("into the rock"), longIron: P("long iron"), over: P("over a"), meter: P("meter"), six: P("6"), kilos: P("kilograms."),
  spark: P("A spark"), sets: P("sets off"), early: P("early."),
  rockets: P("The rod rockets"), entering: P("entering"), cheek: P("cheekbone"), bursting: P("bursting"), top: P("top of"), head: P("head."),
  lands: P("It lands"), m25: P("25 meters"), away: P("away."),
  andP: P("And Phineas…"), stays: P("stays"), conscious: P("conscious."), within: P("Within"), talking2: P("talking.", 1), rides: P("He rides"), ox: P("ox"), town: P("town,"), upright: P("upright."),
  doctor: P("When the doctor"), arrives: P("arrives,"), greets: P("greets"), here: P("Here is"), you: P("you."),
  survived: P("He survived,"), friends: P("friends"), changed: P("changed.", 0), rodHad: P("The rod had"), front: P("front"), brain: P("brain,"),
  once: P("once-polite"), short: P("short-tempered"), crude: P("crude."), theySaid: P("They said"), noLonger: P("no longer"),
  twist: P("But here's"), later: P("later"), stagecoach: P("stagecoach"), chile: P("Chile,"), demanding: P("demanding"), recovered: P("recovered"), expected: P("expected."),
  today: P("Today,"), skull2: P("skull", 1), museum: P("museum"), harvard: P("Harvard."), scientists: P("scientists"), different: P("different parts"), control: P("control"),
  things: P("things,"), personality: P("personality."),
  oneAcc: P("One accident…"), changedHow: P("changed how"), forever: P("forever."), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const CUT = { x: 0, z: 0 }, TOWN = { x: 400, z: 0 }, CHILE = { x: 800, z: 0 }, MUSEUM = { x: 1200, z: 0 };
export type Set = "cut" | "town" | "chile" | "museum";
/** the railroad grade through the hills: the drill hole Phineas tamps is at HOLE, on a rock ledge; the cut runs along z */
export const HOLE = { x: 0, y: 0, z: 0 };
/** where the rod comes down, about 25 m away (up the grade, behind him) */
export const LAND = { x: -2.5, z: -24.3 };
/** the dirt road from the cut toward the village: the ox cart runs from ROAD0 along +x */
export const ROAD = { x0: 30, z: 40 };
/** the coach road in Chile runs along x at z = 0, hugging a mountainside on the -z side */

// ---------------- the blast and the flight of the rod ----------------
/** seconds since the powder went off: in the hook a flash-forward of the same moment */
export const HOOK_BLAST = T.rod - 0.35;
/** the cold open: the x-ray of the skull with the iron through it, before the cut to the cut */
export const HOOK_X = 1.7;
export const blastAt = (t: number) => (t < T.sept - 0.1 ? t - HOOK_BLAST : t - T.early);
/** the rod's flight: up out of the hole (through his head) and end over end down to LAND. Slow motion in the story
 *  (it rides up through "rockets up ... top of his head", then falls on "It lands"); quick in the hook. */
export function rodAt(t: number) {
  const s = blastAt(t), hook = t < T.sept - 0.1;
  if (s < 0) return null;
  // flight progress u 0..1 (apex at u = 0.5)
  let u: number;
  if (hook) u = Math.min(1, s / 2.6);
  else {
    const tUp = T.lands - 0.2 - T.early, tFall = T.m25 + 0.2 - (T.lands - 0.2);   // slow climb to the apex, then the fall
    u = s < tUp ? 0.5 * (1 - Math.pow(1 - s / tUp, 1.6)) : Math.min(1, 0.5 + 0.5 * Math.pow((s - tUp) / tFall, 1.4));
  }
  const H = 22, x = HOLE.x + (LAND.x - HOLE.x) * u, z = HOLE.z + (LAND.z - HOLE.z) * u;
  const y = 0.3 + 4 * H * u * (1 - u) + (u > 0.97 ? -0.35 * (u - 0.97) / 0.03 : 0);
  const spin = u >= 1 ? 0 : u * 9.5;   // end over end
  return { pos: new THREE.Vector3(x, Math.max(0.1, y), z), spin, u, landed: u >= 1 };
}

// ---------------- moods ----------------
export type Mood = "vermont" | "dust" | "village" | "andes" | "museum";
export const setMood = (set: string, t = 0): Mood => set === "cut" ? (blastAt(t) > 0 && blastAt(t) < 6 && t > T.spark ? "dust" : "vermont") : set === "town" ? "village" : set === "chile" ? "andes" : "museum";
export const moodAt = (t: number): Mood => { const s = SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "cut"; return setMood(s, t); };

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number; pop?: number; prop?: "glass" | null; wink?: number; flip?: boolean; salute?: number; taps?: number[]; tears?: number };
export type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, up?: number[]): Shot =>
  ({ t0, t1, set, up, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const TX = TOWN.x, CX = CHILE.x, MX = MUSEUM.x;

export const SHOTS: Shot[] = [
  // 1 the hook: Phineas tamping on the ledge; the flash, the rod streaks up past his face into the sky; then he sits up, talking
  // 0 the cold open: the glowing x-ray of his skull, the iron sliding through it; a hard punch-in
  sh(0, HOOK_X, [[0, A(-30 + 1.7, 31.25, 5.0), A(-30, 31.1, 0)], [0.35, A(-30 + 1.4, 31.2, 4.3), A(-30, 31.1, 0)], [HOOK_X, A(-30 + 1.1, 31.15, 3.8), A(-30, 31.12, 0)]], "cut"),
  sh(HOOK_X, T.sept - 0.1, [[HOOK_X, A(1.5, 1.35, 2.9), A(0, 1.15, 0)], [HOOK_BLAST, A(2.1, 1.4, 3.8), A(0, 1.4, 0)], [T.skull - 0.1, A(2.6, 1.0, 4.6), A(-0.6, 9, -3)], [T.andThen, A(2.0, 0.9, 3.6), A(0, 0.55, 0.3)], [T.sept - 0.1, A(1.7, 0.85, 3.2), A(0, 0.6, 0.3)]], "cut"),
  // 2 Vermont, 1848: over the green hills and the river to the railroad cut, down to the crew and their foreman
  sh(T.sept - 0.1, T.job - 0.1, [[T.sept - 0.1, A(90, 48, 120), A(0, 2, -10)], [T.phineas, A(26, 14, 34), A(0, 2, -4)], [T.foreman, A(6, 2.6, 9), A(0, 1.5, 0)], [T.job - 0.1, A(4.4, 2.0, 7), A(0, 1.4, 0)]], "cut"),
  // 3 his job: pack the powder with the tamping iron (a macro of the hole); the iron, measured: over a metre, 6 kg
  sh(T.job - 0.1, T.spark - 0.1, [[T.job - 0.1, A(3.2, 1.3, 3.2), A(0, 1.0, 0)], [T.longIron, A(2.6, 1.2, 2.6), A(0, 0.9, 0)], [T.spark - 0.1, A(2.4, 1.0, 2.3), A(0, 0.8, 0)]], "cut"),
  // 4 a spark (macro) ... BOOM: the ledge disappears in a cloud of dust and smoke
  sh(T.spark - 0.1, T.rockets - 0.1, [[T.spark - 0.1, A(5, 2.0, 6), A(0, 1.2, 0)], [T.rockets - 0.1, A(7, 2.6, 9), A(0, 2.2, -1)]], "cut"),
  // 5 the rod rockets up in slow motion, end over end against the sky
  sh(T.rockets - 0.1, T.entering - 0.1, [[T.rockets - 0.1, A(4, 1.2, 6), A(-0.6, 6, -3)], [T.entering - 0.1, A(5, 2.0, 7), A(-2, 16, -10)]], "cut"),
  // 6 the path of the rod: an x-ray of the skull, under the left cheekbone and out through the top
  sh(T.entering - 0.1, T.lands - 0.1, [[T.entering - 0.1, A(-30 + 1.6, 31.1, 4.6), A(-30, 31.05, 0)], [T.lands - 0.1, A(-30 + 1.2, 31.15, 4.0), A(-30, 31.1, 0)]], "cut"),
  // 7 it lands, 25 m away: high and wide; a tape runs from the hole to the iron in the dirt
  sh(T.lands - 0.1, T.andP - 0.1, [[T.lands - 0.1, A(2.4, 3.2, -15), A(-2.2, 0.2, -23)], [T.andP - 0.1, A(2.8, 4.6, -12.5), A(-1.6, 0, -20)]], "cut"),
  // 8 Phineas, flat on the ground... blinks, sits up, talking; the crew stare
  sh(T.andP - 0.1, T.rides - 0.1, [[T.andP - 0.1, A(1.6, 1.0, 3.6), A(0, 0.35, 0.6)], [T.within, A(1.9, 1.05, 3.8), A(0, 0.6, 0.5)], [T.rides - 0.1, A(2.3, 1.2, 4.3), A(0, 0.8, 0.4)]], "cut"),
  // 9 the ox cart into town, Phineas sitting bolt upright in the back
  sh(T.rides - 0.1, T.doctor - 0.1, [[T.rides - 0.1, A(ROAD.x0 + 5, 1.8, ROAD.z + 6.5), A(ROAD.x0 + 1, 1.3, ROAD.z)], [T.doctor - 0.1, A(ROAD.x0 + 9, 2.0, ROAD.z + 6), A(ROAD.x0 + 4.5, 1.4, ROAD.z)]], "cut"),
  // 10 the village: Phineas on the tavern porch; the doctor's buggy pulls up; "Here is business enough for you."
  sh(T.doctor - 0.1, T.survived - 0.1, [[T.doctor - 0.1, A(TX + 9, 2.6, 12), A(TX, 1.6, 1)], [T.greets, A(TX - 2.2, 2.5, 11.0), A(TX + 0.4, 1.3, 2.4)], [T.survived - 0.1, A(TX - 1.9, 2.4, 10.0), A(TX + 0.35, 1.3, 2.4)]], "town"),
  // 11 he survived, but changed: the bandaged Phineas; an x-ray of his brain, the front of it lit red
  sh(T.survived - 0.1, T.once - 0.1, [[T.survived - 0.1, A(TX - 4, 1.8, 8), A(TX - 6, 1.6, 2)], [T.rodHad, A(TX - 4.6, 1.95, 5.6), A(TX - 5.75, 1.9, 2)], [T.once - 0.1, A(TX - 4.9, 2.0, 4.6), A(TX - 5.7, 1.95, 2)]], "town"),
  // 12 short-tempered and crude: he shouts, kicks a bucket, people back away; "no longer Gage"
  sh(T.once - 0.1, T.twist - 0.1, [[T.once - 0.1, A(TX - 1, 2.4, 11), A(TX - 6, 1.4, 2)], [T.twist - 0.1, A(TX - 2.5, 2.0, 8.5), A(TX - 6, 1.4, 2)]], "town"),
  // 13 the twist: Chile, a six-horse stagecoach on a mountain road, Phineas on the box with the reins
  sh(T.twist - 0.1, T.today - 0.1, [[T.twist - 0.1, A(CX - 30, 26, 46), A(CX - 4, 2, 0)], [T.stagecoach, A(CX + 10, 3.4, 13), A(CX + 2, 2.4, 0)], [T.demanding, A(CX + 12, 3.0, 9), A(CX + 5, 2.6, 0)], [T.today - 0.1, A(CX + 24, 6, 16), A(CX + 10, 2.4, 0)]], "chile"),
  // 14 today: the museum case with the skull and the iron; then the brain, region by region
  sh(T.today - 0.1, T.oneAcc - 0.1, [[T.today - 0.1, A(MX + 5, 2.0, 7), A(MX, 1.3, 0)], [T.harvard, A(MX + 1.8, 1.55, 2.6), A(MX, 1.35, 0)], [T.scientists, A(MX + 1.2, 1.9, 3.4), A(MX, 2.3, 0)], [T.oneAcc - 0.1, A(MX + 0.6, 2.2, 3.4), A(MX, 2.4, 0)]], "museum"),
  // 15 one accident changed how we understand the brain: back to the iron and the skull, the title
  sh(T.oneAcc - 0.1, DUR + 0.1, [[T.oneAcc - 0.1, A(MX + 0.9, 1.4, 1.5), A(MX, 1.3, 0)], [DUR, A(MX + 2.6, 1.9, 5.2), A(MX, 1.6, 0)]], "museum"),
];
export const KICKS: [number, number][] = [[0.02, 0.7], [HOOK_X, 0.5], [HOOK_BLAST, 1.0], [T.early, 1.0], [T.m25 + 0.15, 0.35]];
export const FLASHES: number[] = [HOOK_BLAST + 0.02, T.early + 0.02];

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
  let look = v3(a.look).lerp(v3(b.look), u);
  if (SHOTS.indexOf(shot) === 1) { const R = rodAt(t); if (R && !R.landed) { const k = smoother(seg(t, HOOK_BLAST + 0.1, HOOK_BLAST + 0.45)) * (1 - smoother(seg(t, T.andThen - 0.6, T.andThen - 0.15))); look = look.lerp(R.pos, k); pos.lerp(R.pos.clone().add(new THREE.Vector3(2.0, -1.0, 2.6)), k); } }
  if (SHOTS.indexOf(shot) === 5) { const R = rodAt(t); if (R) { const k = smoother(seg(t, shot.t0, shot.t0 + 0.5)); look = look.lerp(R.pos, k); pos.lerp(R.pos.clone().add(new THREE.Vector3(2.2, -0.9, 2.8)), k); } }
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
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  return { pos, look, cInf, roll, flash, fade, up: shot.up, idx: SHOTS.indexOf(shot), set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["1848", "iron", "rod", "skull", "talking", "september", "13th", "vermont", "phineas", "gage", "25-year-old", "railroad", "foreman",
  "explosives", "powder", "meter", "6", "kilograms", "spark", "early", "rockets", "cheekbone", "bursting", "head", "25", "meters", "conscious",
  "minutes", "ox", "cart", "upright", "doctor", "business", "survived", "changed", "front", "brain", "short-tempered", "crude", "longer",
  "twist", "stagecoach", "chile", "demanding", "recovered", "museum", "harvard", "scientists", "personality", "accident", "forever", "follow"]);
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
  const pill = (a: number, b: number, text: string, size: number, top = 0.08) => { if (inT(t, a - 0.05, b)) out.push({ text, top, scale: pop(a - 0.05), size, style: "pill" }); };
  if (t < HOOK_X) out.push({ text: "IRON ROD<br>THROUGH HIS SKULL", top: 0.07, scale: back(seg(t, -0.12, 0.2)), size: 0.08, style: "title" });
  pill(HOOK_X + 0.05, T.sept - 0.1, "1848", 0.12);
  pill(T.sept, T.phineas - 0.1, "VERMONT · SEPT 13, 1848", 0.075);
  pill(T.phineas, T.job - 0.1, "PHINEAS GAGE · 25", 0.085);
  pill(T.over, T.spark - 0.1, "TAMPING IRON · 1.1 M · 6 KG", 0.068);
  pill(T.m25, T.andP - 0.1, "≈ 25 M AWAY", 0.1);
  pill(T.here, T.survived - 0.1, "“HERE IS BUSINESS<br>ENOUGH FOR YOU.”", 0.07);
  pill(T.noLonger, T.twist - 0.1, "“NO LONGER GAGE”", 0.09);
  pill(T.chile, T.today - 0.1, "CHILE · 1850s", 0.1);
  pill(T.harvard, T.oneAcc - 0.1, "HARVARD · TODAY", 0.09);
  if (inT(t, T.follow - 0.1, 99)) out.push({ text: "PHINEAS GAGE<br><span style='font-size:.55em'>1848</span>", top: 0.06, scale: pop(T.follow - 0.1), size: 0.11, style: "title" });
  return out;
}
