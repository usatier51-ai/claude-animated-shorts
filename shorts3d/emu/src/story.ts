// Timeline of THE WAR AUSTRALIA LOST... TO BIRDS (the Great Emu War, 1932). Every time is a word of the ElevenLabs
// narration (voice/words.json, exact word times): P("phrase") = film time that phrase starts.
// Two sets side by side along x: the wheat farms of Western Australia (FARM: fields, a farmhouse and windmill, the
// army's sandbagged gun pit, a camp, the farm road and a bumpy paddock east of it for the truck chase) and a
// government office in Perth (OFFICE). +y up, metres.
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
  in1932: P("In 1932,"), australia: P("Australia sent"), machine: P("machine guns to"), fight: P("to fight"), enemy: P("an enemy"), lost: P("lost."),
  theEnemy: P("The enemy?"), birds: P("Birds."),
  after: P("After World"), thousands: P("thousands"), veterans: P("veterans"), farmland: P("farmland"), western: P("Western Australia"), wheat: P("wheat."),
  then: P("Then about"), n20k: P("20,000"), emus1: P("emus showed"), eating: P("eating"), crops: P("crops"), trampling: P("trampling"), fields: P("fields."),
  farmers: P("The farmers,"), exSoldiers: P("ex-soldiers,"), asked: P("asked"), help: P("help."), answer: P("The answer:"), send: P("send in"), army1: P("the army."),
  inNov: P("In November"), nov: P("November"), major: P("Major Meredith"), arrives: P("arrives"), twoSold: P("two soldiers,"), twoGuns: P("two machine"),
  tenk: P("10,000 bullets"), what: P("What could"), wrong: P("wrong?"),
  everything: P("Everything."), moment: P("The moment"), shooting: P("shooting"), starts: P("starts,"), split: P("split"), small: P("small groups"), run: P("run in"), directions: P("directions."),
  so: P("So they"), mount: P("mount"), truck: P("truck"), chase: P("chase"), but: P("But the"), bumpy: P("bumpy"), gunner: P("gunner"), aim: P("aim,"), emus3: P("emus are"), faster: P("faster"), anyway: P("anyway."),
  even: P("Even when"), hit: P("hit,"), many: P("many emus"), keep: P("keep running."),
  theMajor: P("The Major later"), said: P("said"), ifHe: P("if he"), take: P("take bullets"), these: P("these birds,"), face: P("face any"), world: P("world.", 1),
  month: P("After about"), fired: P("fired"), tenk2: P("10,000 bullets", 1), roughly: P("roughly"), ten: P("10 for"), every: P("every emu"), claimed: P("claimed"), kill: P("kill."),
  soldiersSent: P("The soldiers were"), sentHome: P("sent home."),
  stayed: P("The emus stayed."), history: P("History"), great: P("Great Emu"), war: P("War.", 1), follow: P("Follow for"),
};

// ---------------- the places ----------------
export const FARM = { x: 0, z: 0 }, OFFICE = { x: 600, z: 0 };
export type Set = "farm" | "office" | "dream";
/** the army's sandbagged gun pit at the edge of the wheat, the Lewis gun pointing -z over the field */
export const GUN = { x: 0, z: 8 };
/** the middle of the wheat field the emus raid; the ridge they pour over */
export const FIELD = { x: 0, z: -45 }, RIDGE = -150;
export const HOUSE = { x: -28, z: 24 };
/** the farm road runs along x at z = ROADZ; a wire fence along z = FENCEZ on the field side */
export const ROADZ = 34, FENCEZ = 28.5;
export const CAMP = { x: 26, z: 16 };
/** the open, bumpy paddock east of the farm for the truck chase: along +x at z = CHASE.z */
export const CHASE = { x0: 60, z: 100 };
/** the emu "division" marching in the Major's daydream */
export const PARADE = { x: 0, z: 70 };
export const HOOK_END = 3.35;

/** the army truck: rolls in along the road, parks; the chase across the paddock; drives off home */
export function truckAt(t: number) {
  const parked = new THREE.Vector3(14, 0, ROADZ);
  if (t < T.so - 0.1) {
    const u = eout(seg(t, T.inNov - 0.4, T.major - 0.2));
    return { pos: new THREE.Vector3(lerp(42, 14, u), 0, ROADZ), yaw: -Math.PI / 2, speed: (1 - u) * 9, bump: 0 };
  }
  if (t < T.stayed + 1.5) {
    if (t < T.soldiersSent - 0.2) {
      if (t > T.theMajor - 0.2) return { pos: parked, yaw: -Math.PI / 2, speed: 0, bump: 0 };
      const x = CHASE.x0 + 9 * (t - (T.so - 0.1));
      return { pos: new THREE.Vector3(x, 0, CHASE.z), yaw: Math.PI / 2, speed: 9, bump: t > T.but - 0.2 ? 1 : 0.5 };
    }
    const s = Math.max(0, t - T.sentHome + 0.3);
    return { pos: new THREE.Vector3(14 + 1.8 * s * s, 0, ROADZ), yaw: Math.PI / 2, speed: 3.6 * s, bump: 0 };
  }
  return { pos: new THREE.Vector3(200, 0, ROADZ), yaw: Math.PI / 2, speed: 0, bump: 0 };
}
/** the hero emu that gets hit and keeps running (shot 12), just ahead of the truck */
export const runnerX = (t: number) => truckAt(t).pos.x + 9 + 3 * (t - T.even);

// ---------------- moods ----------------
export type Mood = "farm" | "office" | "dream";
export const setMood = (set: string): Mood => (set === "office" ? "office" : set === "dream" ? "dream" : "farm");
export const moodAt = (t: number): Mood => setMood(SHOTS.find((x) => t >= x.t0 && t < x.t1)?.set ?? "farm");

// ---------------- camera: shots of catmull-rom keys ----------------
export type DrPose = { mode: "host" | "world"; p: number[]; h: number };
type Key = { t: number; pos: number[]; look: number[]; cInf?: number };
export type Shot = { t0: number; t1: number; keys: Key[]; set: Set; up?: number[]; dr?: DrPose; rel?: (t: number) => THREE.Vector3 };
const sh = (t0: number, t1: number, keys: [number, number[], number[], number?][], set: Set, rel?: (t: number) => THREE.Vector3): Shot =>
  ({ t0, t1, set, rel, keys: keys.map(([t, pos, look, cInf]) => ({ t, pos, look, cInf })) });
const A = (x: number, y: number, z: number) => [x, y, z];
const OX = OFFICE.x, GZ = GUN.z, CX = CAMP.x, CZ = CAMP.z;
const truckRel = (t: number) => truckAt(t).pos.clone();
const runnerRel = (t: number) => new THREE.Vector3(runnerX(t), 0, CHASE.z);

export const SHOTS: Shot[] = [
  // 0 the hook: a Lewis gun hammering away over the wheat... and an emu sprints straight across its line of fire
  sh(0, HOOK_END, [[0, A(0.35, 1.62, GZ + 2.2), A(-1.05, 0.85, GZ - 4.8)], [1.6, A(0.3, 1.58, GZ + 2.0), A(-1.05, 0.9, GZ - 4.8)], [HOOK_END, A(0.25, 1.55, GZ + 1.8), A(-1.05, 0.95, GZ - 5)]], "farm"),
  // 1 "to fight an enemy...": over the soldiers' shoulders, the field and a dust cloud on the horizon
  sh(HOOK_END, T.lost - 0.1, [[HOOK_END, A(0.6, 2.3, GZ + 3.6), A(0.2, 1.0, -80)], [T.lost - 0.1, A(0.5, 2.1, GZ + 2.9), A(0.2, 1.4, -100)]], "farm"),
  // 2 "and lost. The enemy?": the gun jams; the soldiers look at each other
  sh(T.lost - 0.1, T.birds - 0.1, [[T.lost - 0.1, A(0.4, 1.05, GZ - 3.4), A(0, 0.95, GZ + 0.6)], [T.birds - 0.1, A(0.3, 1.0, GZ - 2.9), A(0, 0.98, GZ + 0.7)]], "farm"),
  // 3 "Birds.": an emu's head rises into frame, right into the lens; it blinks
  sh(T.birds - 0.1, T.after - 0.1, [[T.birds - 0.1, A(6.45, 1.9, -20 + 1.5), A(6, 1.75, -20)], [T.after - 0.1, A(6.35, 1.92, -20 + 1.2), A(6, 1.82, -20)]], "farm"),
  // 4 after the war: over the wheat farms of Western Australia, down to a veteran and his wife at their fence
  sh(T.after - 0.1, T.then - 0.1, [[T.after - 0.1, A(70, 38, 95), A(-20, 0, 10)], [T.veterans, A(10, 9, 46), A(-26, 2, 22)], [T.western, A(-18, 2.6, 34), A(-26, 1.6, 26)], [T.then - 0.1, A(-21.5, 1.7, 31.5), A(-25.5, 1.5, 27.8)]], "farm"),
  // 5 "about 20,000 emus showed up": behind the farmer at the fence; the herd pours over the ridge
  sh(T.then - 0.1, T.eating - 0.1, [[T.then - 0.1, A(-2.6, 1.6, -3.6), A(-4, 1.8, -120)], [T.eating - 0.1, A(-2.2, 2.1, -2.4), A(-4, 1.2, -100)]], "farm"),
  // 6 eating the crops and trampling the fields: low in the wheat among them
  sh(T.eating - 0.1, T.farmers - 0.1, [[T.eating - 0.1, A(6.0, 1.75, -27.0), A(1.5, 0.9, -33.5)], [T.fields, A(4.8, 1.7, -27.4), A(0.8, 0.8, -33.5)], [T.farmers - 0.1, A(4.3, 1.7, -27.8), A(0.5, 0.8, -33.5)]], "farm"),
  // 7 Perth: the farmers plead in a government office; "send in the army"
  sh(T.farmers - 0.1, T.inNov - 0.1, [[T.farmers - 0.1, A(OX + 0.2, 1.65, 5.6), A(OX, 1.25, -0.4)], [T.answer, A(OX + 0.6, 1.5, 3.6), A(OX + 0.7, 1.3, -1.0)], [T.inNov - 0.1, A(OX + 1.0, 1.45, 2.4), A(OX + 1.0, 1.35, -1.3)]], "office"),
  // 8 November 1932: the army truck rolls in; Major Meredith and two soldiers march up the road
  sh(T.inNov - 0.1, T.everything - 0.1, [[T.inNov - 0.1, A(-6, 7, ROADZ + 14), A(16, 1, ROADZ)], [T.major, A(5.5, 1.7, ROADZ + 7.5), A(10.6, 1.3, ROADZ)], [T.tenk, A(3.6, 1.55, ROADZ + 6.0), A(8.2, 1.2, ROADZ)], [T.what, A(2.6, 1.45, ROADZ + 4.4), A(5.0, 1.4, ROADZ - 0.6)], [T.everything - 0.1, A(2.9, 1.4, ROADZ + 3.8), A(4.6, 1.4, ROADZ - 2)]], "farm"),
  // 9 "Everything.": the gun pit, the field full of emus; the shooting starts
  sh(T.everything - 0.1, T.split - 0.3, [[T.everything - 0.1, A(0.2, 2.35, GZ + 2.4), A(0, -2.2, -25)], [T.split - 0.3, A(0.15, 2.2, GZ + 2.0), A(0, -1.8, -25)]], "farm"),
  // 10 the emus split into small groups and run in all directions: straight down from high above
  sh(T.split - 0.3, T.so - 0.1, [[T.split - 0.3, A(0, 38, -36), A(0, 0, -45)], [T.so - 0.1, A(0, 60, -30), A(0, 0, -45)]], "farm"),
  // 11 the truck chase: the gun on the back of a bouncing truck, the emus pulling away
  sh(T.so - 0.1, T.even - 0.1, [[T.so - 0.1, A(-7.5, 3.6, 1.0), A(8, 1.2, -0.3)], [T.but, A(-6.5, 3.3, 0.9), A(9, 1.3, -0.3)], [T.emus3, A(-6, 3.1, 0.8), A(11, 1.3, -0.3)], [T.even - 0.1, A(-5.8, 3.0, 0.7), A(13, 1.3, -0.3)]], "farm", truckRel),
  // 12 even when the bullets hit, they keep running: alongside one emu
  sh(T.even - 0.1, T.theMajor - 0.1, [[T.even - 0.1, A(2.8, 1.4, 5.2), A(0, 1.25, 0)], [T.theMajor - 0.1, A(2.4, 1.3, 4.4), A(0.2, 1.3, 0)]], "farm", runnerRel),
  // 13 the Major's report, at his camp table
  sh(T.theMajor - 0.1, T.face - 0.5, [[T.theMajor - 0.1, A(CX + 2.6, 1.6, CZ + 4.2), A(CX, 1.2, CZ)], [T.face - 0.5, A(CX + 1.7, 1.45, CZ + 2.9), A(CX, 1.3, CZ)]], "farm"),
  // 14 his daydream: an emu division in slouch hats, marching in step
  sh(T.face - 0.5, T.month - 0.1, [[T.face - 0.5, A(PARADE.x + 3.2, 0.9, PARADE.z + 6.5), A(PARADE.x, 1.4, PARADE.z)], [T.month - 0.1, A(PARADE.x + 2.0, 1.0, PARADE.z + 4.6), A(PARADE.x, 1.5, PARADE.z)]], "dream"),
  // 15 after a month: the gun pit and a mountain of spent cartridges; ~10 bullets per emu
  sh(T.month - 0.1, T.soldiersSent - 0.1, [[T.month - 0.1, A(0.35, 2.3, GZ + 5.0), A(0.1, 0.45, GZ + 0.2)], [T.soldiersSent - 0.1, A(0.3, 1.95, GZ + 4.0), A(0.1, 0.5, GZ + 0.3)]], "farm"),
  // 16 the soldiers are sent home: the truck drives off, the emus line the fence to watch
  sh(T.soldiersSent - 0.1, T.stayed - 0.1, [[T.soldiersSent - 0.1, A(4, 3.3, FENCEZ - 6.5), A(13, 1.4, ROADZ + 0.5)], [T.stayed - 0.1, A(4.6, 3.1, FENCEZ - 5.8), A(16.5, 1.4, ROADZ)]], "farm"),
  // 17 the emus stayed: one stands on the sandbags in a left-behind slouch hat; the title
  sh(T.stayed - 0.1, T.follow - 0.1, [[T.stayed - 0.1, A(2.6, 1.5, GZ + 3.6), A(0, 1.7, GZ - 0.6)], [T.follow - 0.1, A(1.6, 1.6, GZ + 2.6), A(0, 1.85, GZ - 0.6)]], "farm"),
  // 18 crane up and away over the farm, emus everywhere
  sh(T.follow - 0.1, DUR + 0.1, [[T.follow - 0.1, A(1.8, 2.2, GZ + 4), A(0, 1.6, GZ - 1)], [DUR, A(8, 24, GZ + 30), A(0, 0, GZ - 30)]], "farm"),
];
export const KICKS: [number, number][] = [[0.02, 0.5], [T.lost + 0.05, 0.35], [T.shooting, 0.4], [T.hit, 0.5], [T.great, 0.35]];
export const FLASHES: number[] = [];

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const catmull = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);

/** the gun's hammering: camera buzz while it fires */
export const firing = (t: number) => inT(t, 0, HOOK_END) ? (t < 2.9 ? 1 : 0) : inT(t, T.shooting - 0.05, T.split - 0.3) ? 1 : inT(t, T.mount, T.even - 0.1) ? (Math.sin(t * 2.3) > -0.3 ? 1 : 0) : 0;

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
  // the gun's recoil shudders the camera near it; the truck's bumps shake the chase camera
  const near = shot.set === "farm" && (SHOTS.indexOf(shot) <= 1 || SHOTS.indexOf(shot) === 9);
  if (near && firing(t)) { pos.y += 0.012 * Math.sin(t * 95); pos.x += 0.008 * Math.sin(t * 77 + 1); roll += 0.004 * Math.sin(t * 83); }
  if (SHOTS.indexOf(shot) === 11) { const b = truckAt(t).bump; pos.y += b * (0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 29)); roll += b * 0.012 * Math.sin(t * 7); }
  const fade = 1 - seg(t, DUR - 0.6, DUR - 0.05);
  return { pos, look, cInf, roll, flash: 0, fade, up: shot.up, idx: SHOTS.indexOf(shot), set: shot.set, dr: shot.dr, t0: shot.t0, t1: shot.t1 };
}

// ---------------- captions ----------------
const HOT = new Set(["1932", "australia", "machine", "guns", "enemy", "lost", "birds", "world", "war", "veterans", "farmland", "western", "wheat",
  "20000", "emus", "crops", "trampling", "fields", "farmers", "ex-soldiers", "government", "army", "november", "major", "meredith", "two", "10000",
  "bullets", "wrong", "everything", "shooting", "split", "directions", "truck", "bumpy", "can't", "aim", "faster", "hit", "running", "birds",
  "any", "month", "10", "emu", "home", "stayed", "great", "follow"]);
const CAPS = WS.map((w, i) => {
  const next = WS[i + 1];
  const t1 = next && next.start - w.end < 0.35 ? next.start : w.end + 0.15;
  const clean = w.w.replace(/^["“]+|["”.,:?!…]+$/g, "").replace(/["”!.,:?…]+$/, "");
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
  if (t < HOOK_END) out.push({ text: "AUSTRALIA<br>VS. ???", top: 0.07, scale: back(seg(t, -0.12, 0.2)), size: 0.1, style: "title" });
  pill(HOOK_END, T.after - 0.1, "1932", 0.12);
  pill(T.after, T.western - 0.1, "AFTER WORLD WAR I", 0.08);
  pill(T.western, T.then - 0.1, "WESTERN AUSTRALIA", 0.08);
  if (inT(t, T.n20k - 0.05, T.eating - 0.1)) { const n = Math.round(20000 * eout(seg(t, T.n20k - 0.05, T.emus1 + 0.6)) / 100) * 100; out.push({ text: `≈ ${n.toLocaleString("en-US")} EMUS`, top: 0.08, scale: pop(T.n20k - 0.05), size: 0.1, style: "pill" }); }
  pill(T.nov, T.major - 0.1, "NOVEMBER 1932", 0.1);
  pill(T.twoSold, T.twoGuns - 0.1, "2 SOLDIERS", 0.1);
  pill(T.twoGuns, T.tenk - 0.1, "2 MACHINE GUNS", 0.09);
  pill(T.tenk, T.what - 0.1, "10,000 BULLETS", 0.09);
  pill(T.bumpy - 0.1, T.aim - 0.15, "BUMPY!", 0.1);
  pill(T.aim - 0.1, T.emus3 - 0.1, "CAN'T AIM", 0.1);
  pill(T.faster, T.even - 0.1, "EMUS: UP TO 50 KM/H", 0.075);
  pill(T.keep, T.theMajor - 0.1, "STILL RUNNING", 0.09);
  pill(T.sentHome - 0.1, T.stayed - 0.1, "SENT HOME", 0.1);
  pill(T.theMajor + 0.2, T.month - 0.1, "“…IT WOULD FACE ANY ARMY<br>IN THE WORLD.”<br><span style='font-size:.62em'>MAJOR MEREDITH</span>", 0.062);
  pill(T.tenk2, T.soldiersSent - 0.1, "≈ 10,000 BULLETS FIRED", 0.075);
  if (inT(t, T.great - 0.1, 99)) out.push({ text: "THE GREAT<br>EMU WAR<br><span style='font-size:.5em'>1932</span>", top: 0.06, scale: pop(T.great - 0.1), size: 0.12, style: "title" });
  return out;
}
