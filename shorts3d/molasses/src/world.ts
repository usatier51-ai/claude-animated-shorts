// The sets of THE DAY BOSTON DROWNED IN SYRUP, side by side along x (one shown at a time):
//  STREET - Boston's North End waterfront, 15 January 1919: a cobbled street between four-storey brick blocks, an
//           elevated railway on iron columns over it, wagons and horses, and at its end, by the harbour, the giant
//           riveted molasses tank (15 m tall, 27 m across). The tank streaks with leaks, gets painted brown, bursts
//           (its plates fall open like petals, the roof drops, rivets fly), and a brown wave runs down the street:
//           a live height field driven by floodH() in story.ts. Buildings shift off their footings, the el bends,
//           wagons and horses are dragged along.
//  MEMO   - a small plaza at night: a granite marker with a plaque, 21 candles lighting one by one, flowers.
//  PARK   - the same neighbourhood today, a hot summer day: red-brick rows, a green park by the harbour, trees,
//           parked cars, boats.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex, starTex } from "./paint";
import { Solids, CityKit } from "./city";
import { Quad, Bird } from "./animals";
import { Molasses, molassesMat, GLOSS } from "./molasses";
import { T, TANK, RAIL, MEMO, PARK, tauAt, frontAt, floodH, thickAt, setMood, hrand, seg, ease, eout, clamp, lerp, deg, type Mood } from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
let _glow: THREE.Texture | null = null; const GLOW = () => (_glow ??= glowTex("rgba(255,255,255,1)"));
const glowSprite = (col: THREE.ColorRepresentation, s: number) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.scale.setScalar(s); g.layers.set(NOINK); return g; };
const shadows = (o: THREE.Object3D, cast = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = true; } });
const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...o });
const selfLit = <M extends THREE.Object3D>(m: M) => { m.layers.set(NOINK); return m; };
const wrap9 = (W: number, H: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) fn(ox, oy); };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string, sx = 1, sy = 1) => {
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.save(); g.translate(x, y); g.scale(sx, sy); g.fillStyle = gr; g.fillRect(-r1, -r1, 2 * r1, 2 * r1); g.restore();
};

// ---------------- painted textures ----------------
/** a brick row-house front: 8 m wide x 12 m (4 floors), sash windows with stone lintels, a shop or door at street level */
const brickTex = (brick: string, trim: string, seed: number, modern = false) => {
  const W = 256, H = 384, [c, g] = canvas(W, H), r = rng(seed);
  g.fillStyle = brick; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < W; x += 9) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,230,200"},${0.04 + r() * 0.08})`; g.fillRect(x, y, 8, 3); }
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 3; y < H; y += 4) g.fillRect(0, y, W, 1);
  for (let i = 0; i < 18; i++) blob(g, r() * W, r() * H, 2, 20 + r() * 40, "rgba(40,20,10,0.12)", "rgba(0,0,0,0)");
  // cornice band
  g.fillStyle = trim; g.fillRect(0, 0, W, 14); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 14, W, 3);
  for (let k = 0; k < 16; k++) { g.fillStyle = trim; g.fillRect(k * 16 + 4, 14, 8, 6); }
  // upper floors: 3 rows of 3 tall sash windows
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = 26 + col * 76, y = 34 + row * 80, w = 40, h = 56;
    g.fillStyle = trim; g.fillRect(x - 6, y - 9, w + 12, 9); g.fillRect(x - 4, y + h, w + 8, 6);
    const lit = r() < (modern ? 0.1 : 0.12);
    g.fillStyle = lit ? "#f5d890" : modern ? "#4d6f8a" : "#2c3a44"; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x, y, w, h * 0.35);
    if (r() < 0.5) { g.fillStyle = ["#efe3c4", "#d9c6a0", "#e8d8d0"][Math.floor(r() * 3)]; g.fillRect(x, y, w, h * (0.2 + r() * 0.3)); }
    g.fillStyle = modern ? "#f4f4f0" : "#e8e0cc"; g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x, y + h / 2 - 1.5, w, 3);
    if (modern && r() < 0.25) { g.fillStyle = "#cfd3d6"; g.fillRect(x + 6, y + h - 18, 28, 14); }
    if (modern && r() < 0.3) { g.fillStyle = r() < 0.5 ? "#e0507a" : "#58a84a"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 4 + k * 8, y + h + 2, 5, 0, 7); g.fill(); } }
  }
  // street level
  const shop = r() < 0.6;
  if (shop) {
    g.fillStyle = modern ? ["#2f5a46", "#1f2a36", "#7a2a2a"][Math.floor(r() * 3)] : ["#3a4a3a", "#4a3022", "#2a3442"][Math.floor(r() * 3)]; g.fillRect(8, 290, W - 16, 94);
    g.fillStyle = modern ? "#f2e8cc" : "#e8d8b0"; g.fillRect(14, 296, W - 28, 18);
    g.fillStyle = "rgba(0,0,0,0.6)"; for (let k = 0; k < 9; k++) g.fillRect(30 + k * 22, 301, 12, 8);
    g.fillStyle = "#33454f"; g.fillRect(18, 322, 150, 56); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(18, 322, 150, 14);
    g.fillStyle = "rgba(255,220,160,0.5)"; for (let k = 0; k < 4; k++) g.fillRect(28 + k * 34, 350, 18, 20);
    g.fillStyle = "#2a1a12"; g.fillRect(186, 318, 46, 66);
    const aw = modern ? ["#2f8f6f", "#f6f1e3"] : ["#b33a2e", "#efe6d0"];
    for (let i = 0; i < 15; i++) { g.fillStyle = i % 2 ? aw[0] : aw[1]; g.fillRect(14 + i * 15.2, 314, 15.2, 10); }
  } else {
    g.fillStyle = trim; g.fillRect(96, 300, 64, 84); g.fillStyle = "#3a2216"; g.fillRect(104, 308, 48, 76);
    g.fillStyle = "#2c3a44"; g.fillRect(24, 310, 50, 56); g.fillRect(182, 310, 50, 56);
    g.fillStyle = trim; g.fillRect(20, 304, 58, 6); g.fillRect(178, 304, 58, 6);
  }
  return tex(c);
};
const cobbleTex = (snow: number) => {
  const S = 512, [c, g] = canvas(S, S), r = rng(4);
  g.fillStyle = "#5a5450"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 16) for (let x = ((y / 16) % 2) * 12; x < S + 24; x += 24) {
    const v = 70 + r() * 50; g.fillStyle = `rgb(${v + 10},${v + 4},${v})`;
    g.beginPath(); g.roundRect(x - 11, y + 1, 22, 14, 5); g.fill();
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x - 8, y + 3, 14, 3);
  }
  for (let i = 0; i < 60 * snow; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 2, 10 + r() * 40, "rgba(235,240,248,0.55)", "rgba(235,240,248,0)")); }
  return tex(c);
};
const flagTex = (col: string, seed: number) => {
  const S = 256, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 2, 10 + r() * 30, "rgba(0,0,0,0.12)", "rgba(0,0,0,0)")); }
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let k = 0; k <= 4; k++) { g.fillRect(0, k * 64, S, 2); g.fillRect(k * 64 + ((k % 2) * 32), 0, 2, S); }
  return tex(c);
};
const grassTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#e9eadb"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(150,170,110,0.4)" : "rgba(255,255,240,0.4)", "rgba(255,255,255,0)")); }
  g.lineWidth = 1.6;
  for (let i = 0; i < 1100; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(70,120,50,0.5)" : "rgba(110,150,70,0.45)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7); g.stroke(); }
  return tex(c);
};
const waterTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(9);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, w = 10 + r() * 40; wrap9(S, S, (ox, oy) => { g.fillStyle = r() < 0.5 ? "rgba(200,215,230,0.6)" : "rgba(255,255,255,0.9)"; g.fillRect(x + ox, y + oy, w, 2); }); }
  return tex(c);
};
/** the molasses: dark glossy brown with long amber streaks of flow (it scrolls down the street) */
const molassesTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(17);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 2, 12 + r() * 50, "rgba(120,80,50,0.35)", "rgba(0,0,0,0)", 0.5, 2.2)); }
  // soft flow sheen: faint, wide, feathered ribbons (no hard bars, so the wide shots don't read as stripes)
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, L = 60 + r() * 140, w = 10 + r() * 22, lite = r() < 0.6; wrap9(S, S, (ox, oy) => {
    const gr = g.createLinearGradient(x + ox - w, 0, x + ox + w, 0), c0 = lite ? "255,215,160" : "70,35,12", a = lite ? 0.16 : 0.12;
    gr.addColorStop(0, `rgba(${c0},0)`); gr.addColorStop(0.5, `rgba(${c0},${a})`); gr.addColorStop(1, `rgba(${c0},0)`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y + oy, w, L / 2, (r() - 0.5) * 0.3, 0, Math.PI * 2); g.fill(); }); }
  return tex(c);
};
/** the tank's steel: 6 courses of riveted plates. Grey at first with leaks running from the seams, then brown paint
 *  creeps down from the top (paint 0..1), hiding them. u = 0 faces down the street. */
function drawTank(g: CanvasRenderingContext2D, W: number, H: number, paint: number) {
  const r = rng(77);
  g.fillStyle = "#8e9398"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H; blob(g, x, y, 2, 10 + r() * 40, r() < 0.5 ? "rgba(70,60,50,0.22)" : "rgba(255,255,255,0.15)", "rgba(0,0,0,0)"); }
  // leaks: dark brown runs from the seams, thick toward the street side
  const leak = (u: number) => { const d = Math.min(Math.abs(u), Math.abs(1 - u)); return Math.exp(-d * d * 30); };
  for (let i = 0; i < 110; i++) {
    const u = r(), k = leak(u); if (r() > 0.15 + 0.85 * k) continue;
    const x = u * W, y0 = (Math.floor(r() * 6) / 6) * H + 4, L = 30 + r() * (H - y0);
    const w = 1 + r() * 3;
    const gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, "rgba(60,26,6,0.95)"); gr.addColorStop(0.8, "rgba(80,36,10,0.8)"); gr.addColorStop(1, "rgba(80,36,10,0)");
    g.fillStyle = gr; g.fillRect(x, y0, w, L); g.beginPath(); g.ellipse(x + w / 2, y0 + L * 0.92, w * 0.9, w * 1.3, 0, 0, 7); g.fillStyle = "rgba(70,30,8,0.85)"; g.fill();
  }
  // paint: from the top down, a slightly uneven edge with drips
  if (paint > 0) {
    const yl = paint * H;
    g.fillStyle = "#6b3a1c"; g.fillRect(0, 0, W, yl);
    for (let x = 0; x < W; x += 6) { const d = r() * 10 + (r() < 0.08 ? 20 + r() * 30 : 0); g.fillRect(x, yl - 2, 6, d * Math.min(1, paint * 4)); }
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,200,150,0.08)"; g.fillRect(r() * W, r() * yl, 40 + r() * 80, 3); }
  }
  // plate seams and rivet rows
  for (let k = 0; k <= 6; k++) {
    const y = (k / 6) * H; g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, y - 1, W, 3);
    g.fillStyle = "rgba(255,255,255,0.2)"; g.fillRect(0, y + 2, W, 1);
    for (let x = 2; x < W; x += 6) { g.fillStyle = "rgba(20,15,10,0.6)"; g.beginPath(); g.arc(x, y + 6, 1.6, 0, 7); g.fill(); g.beginPath(); g.arc(x + 3, y - 5, 1.6, 0, 7); g.fill(); }
  }
  for (let k = 0; k < 32; k++) { const x = (k / 32) * W + ((k % 2) * W) / 64; g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, 0, 2, H); for (let y = 4; y < H; y += 7) { g.fillStyle = "rgba(20,15,10,0.5)"; g.beginPath(); g.arc(x + 5, y, 1.4, 0, 7); g.fill(); } }
  // the company name, faded
}
const plaqueTex = () => {
  const [c, g] = canvas(512, 320);
  g.fillStyle = "#6a4a26"; g.fillRect(0, 0, 512, 320);
  const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, "#c9a050"); gr.addColorStop(0.5, "#8a6428"); gr.addColorStop(1, "#b08840");
  g.fillStyle = gr; g.fillRect(10, 10, 492, 300);
  g.strokeStyle = "#4a3214"; g.lineWidth = 6; g.strokeRect(22, 22, 468, 276);
  g.fillStyle = "#3a2610"; g.textAlign = "center";
  g.font = "bold 40px Georgia, serif"; g.fillText("THE GREAT", 256, 86); g.fillText("MOLASSES FLOOD", 256, 132);
  g.font = "bold 30px Georgia, serif"; g.fillText("JANUARY 15, 1919", 256, 190);
  g.font = "26px Georgia, serif"; g.fillText("21 LIVES LOST", 256, 240); g.fillText("ABOUT 150 INJURED", 256, 274);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null };
const MOODS: Record<Mood, MoodP> = {
  winter: { top: "#6f97c8", hor: "#dfe6ee", fog: "#d4dce6", sun: [0.12, 0.7, 0.7], sunCol: "#fff2dc", lit: [1.55, 1.48, 1.4], shade: [0.52, 0.54, 0.66], lift: [0.07, 0.07, 0.1], sat: 1.02, char: [1, 0.98, 0.96], glow: 0.6, near: 70, far: 420, bg: null },
  flood: { top: "#5d7a9e", hor: "#c9cfd4", fog: "#bfc4c6", sun: [0.12, 0.7, 0.7], sunCol: "#ffe8cc", lit: [1.45, 1.36, 1.26], shade: [0.48, 0.48, 0.58], lift: [0.06, 0.06, 0.08], sat: 1.0, char: [1, 0.96, 0.92], glow: 0.4, near: 60, far: 380, bg: null },
  memo: { top: "#070b1c", hor: "#1a2240", fog: "#141a30", sun: [-0.2, 0.35, 1.0], sunCol: "#ffc88a", lit: [1.15, 0.82, 0.52], shade: [0.1, 0.1, 0.2], lift: [0.03, 0.03, 0.07], sat: 1.05, char: [1.0, 0.82, 0.66], glow: 0, near: 12, far: 60, bg: null },
  summer: { top: "#3f8ee8", hor: "#cfe6ff", fog: "#d8e8f4", sun: [0.5, 0.75, 0.55], sunCol: "#fff2d0", lit: [1.75, 1.62, 1.42], shade: [0.42, 0.48, 0.72], lift: [0.06, 0.07, 0.12], sat: 1.12, char: [1, 0.98, 0.95], glow: 0.8, near: 90, far: 600, bg: null },
};
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));
const mixMood = (a: MoodP, b: MoodP, k: number): MoodP => ({
  top: mixC(a.top, b.top, k).getStyle(), hor: mixC(a.hor, b.hor, k).getStyle(), fog: mixC(a.fog, b.fog, k).getStyle(), sun: mixA(a.sun, b.sun, k),
  sunCol: mixC(a.sunCol, b.sunCol, k).getStyle(), lit: mixA(a.lit, b.lit, k), shade: mixA(a.shade, b.shade, k), lift: mixA(a.lift, b.lift, k),
  sat: lerp(a.sat, b.sat, k), char: mixA(a.char, b.char, k), glow: lerp(a.glow, b.glow, k), near: lerp(a.near, b.near, k), far: lerp(a.far, b.far, k), bg: k < 0.5 ? a.bg : b.bg,
});

/** the burst: 0 before, then the tank opens over ~1.5 s */
export const burstAt = (t: number) => clamp(tauAt(t) / 1.5);
/** how far a loose thing has been pushed by the flood: it starts once the front reaches it, then creeps on */
export function dragAt(t: number, x: number, z: number, far: number, k = 4) {
  const tau = tauAt(t);
  if (tau <= 0) return 0;
  const d = Math.max(0, z - (TANK.z + TANK.r)) + Math.max(0, Math.abs(x) - 8) * 0.5;
  // invert frontAt: when did the front reach distance d
  let hit = 99; for (let s = 0; s < 14; s += 0.05) if (frontAt(s) >= d) { hit = s; break; }
  if (tau < hit) return 0;
  return far * (1 - Math.exp(-(tau - hit) / k));
}
/** rivets popping out of the seams in the last half-second before the burst */
export const RIVETS = Array.from({ length: 40 }, (_, i) => ({ th: (hrand(i, 1) - 0.5) * 1.3, y: 1 + Math.floor(hrand(i, 2) * 5) * 2.5 + 0.1, t: -0.55 + hrand(i, 3) * 0.55, v: 4 + hrand(i, 4) * 6, up: 1 + hrand(i, 5) * 4 }));

type Loose = { g: THREE.Group; x: number; z: number; far: number; k: number; tilt: number; spin: number; sink: number; dx: number; v?: number; horse?: Quad; wheels?: THREE.Mesh[]; u?: number };

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh; stars: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { street: new THREE.Group(), memo: new THREE.Group(), park: new THREE.Group() };
  // street
  leaks: { g: THREE.Group; th: number; y0: number; L: number; w: number; t0: number; v: number; P: number; stream: THREE.Mesh; bead: THREE.Mesh; drop: THREE.Mesh; pool: THREE.Mesh }[] = []; leakMat!: THREE.MeshLambertMaterial;
  tankCv!: HTMLCanvasElement; tankG!: CanvasRenderingContext2D; tankTex!: THREE.CanvasTexture; tankKey = -1;
  panels: { pivot: THREE.Group; th: number }[] = []; roof!: THREE.Group; tankWhole!: THREE.Group;
  rivets!: THREE.InstancedMesh; mol!: Molasses; flood: { mesh: THREE.Mesh; base: Float32Array }[] = []; floodMat!: THREE.MeshLambertMaterial; floodTex!: THREE.Texture;
  loose: Loose[] = []; railBend: { g: THREE.Group; z: number; x: number; along: "z" | "x" }[] = [];
  scaffold!: THREE.Group; water: THREE.Mesh[] = []; smoke: THREE.Sprite[] = [];
  // memo
  candles: { flame: THREE.Mesh; glow: THREE.Sprite; t: number }[] = []; lampGlow!: THREE.Sprite;
  // park
  boats: THREE.Group[] = [];
  // animals
  dogs: { q: Quad; set: string }[] = []; gulls: { b: Bird; set: string; cx: number; cz: number; R: number; h: number; w: number }[] = []; pigeons: { b: Bird; x: number; z: number }[] = [];

  constructor() {
    const Rt = this.root;
    Rt.add(this.sun, this.sun.target);
    for (const k in this.sets) Rt.add(this.sets[k]);
    this.sun.castShadow = true;
    const S = this.sun.shadow; S.mapSize.set(4096, 4096); S.bias = -0.0004; S.normalBias = 0.03; S.camera.near = 1; S.camera.far = 900; S.radius = 3;
    S.camera.layers.enableAll();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; uniform float time; varying vec3 vP;
        void main(){
          float e = max(vP.y, 0.0);
          vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.6, e), 0.65));
          float sd = max(dot(normalize(vP), normalize(sunDir)), 0.0);
          c += sunCol * glow * (0.55 * pow(sd, 6.0) + 0.9 * pow(sd, 60.0)) * (1.0 - 0.6 * smoothstep(0.0, 0.5, e));
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.stars = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), new THREE.MeshBasicMaterial({ map: starTex(), side: THREE.BackSide, fog: false, depthWrite: false, transparent: true }));
    this.stars.layers.set(NOINK); this.stars.renderOrder = -9; this.stars.frustumCulled = false; Rt.add(this.stars);
    this.buildStreet(this.sets.street); this.buildMemo(this.sets.memo); this.buildPark(this.sets.park);
  }

  /** a row of brick fronts along one side of a street: faces toward +x (side 1) or -x (side -1) */
  rows(G: THREE.Group, x0: number, side: number, z0: number, z1: number, texs: THREE.Texture[], sol: Solids, trims: string[], skip: (z: number) => boolean, seed: number) {
    const mats = texs.map((t) => lam({ map: t })), plain = lam({ color: "#7a4434" });
    let k = 0;
    for (let z = z0; z < z1; z += 8, k++) {
      if (skip(z + 4)) continue;
      const v = Math.floor(hrand(k, seed) * texs.length), h = 12 + Math.floor(hrand(k, seed + 1) * 3) * 1.2, d = 12;
      // box faces: +x, -x, +y, -y, +z, -z; the street face shows the front
      const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, 8), [side > 0 ? mats[v] : plain, side < 0 ? mats[v] : plain, plain, plain, plain, plain]);
      b.position.set(x0 + side * (-d / 2), h / 2, z + 4); shadows(b); G.add(b);
      const fx = x0 - side * 0.0;
      sol.box(0.5, 0.6, 8.2, trims[v % trims.length], fx + side * 0.1, h + 0.1, z + 4);
      sol.box(d, 0.3, 8, "#5a4a44", x0 - side * d / 2, h + 0.15, z + 4);
      for (let c = 0; c < 2; c++) { sol.box(0.9, 1.6, 0.6, "#8a5040", x0 - side * (2 + c * 6), h + 0.9, z + 2 + c * 4); sol.box(1.0, 0.15, 0.7, "#4a3a34", x0 - side * (2 + c * 6), h + 1.75, z + 2 + c * 4); }
      // front stoop
      sol.box(0.9, 0.4, 2, "#a8a29a", x0 + side * 0.45, 0.2, z + 4);
    }
  }

  // ======================= STREET 1919 =======================
  buildStreet(G: THREE.Group) {
    const sol = new Solids(), r = rng(21);
    // the ground: cobbles in the street, flags on the sidewalks, frozen dirt in the tank yard
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({ map: (() => { const t = flagTex("#8a8478", 3); t.repeat.set(60, 60); return t; })() }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, -0.01, 0); gnd.receiveShadow = true; G.add(gnd);
    const ct = cobbleTex(0.6); ct.repeat.set(3, 40);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 160), lam({ map: ct })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 40); road.receiveShadow = true; G.add(road);
    for (const sx of [-1, 1]) sol.box(0.3, 0.18, 152, "#a09a92", sx * 6.1, 0.09, 44);
    const yt = cobbleTex(1.0); yt.repeat.set(10, 5);
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), lam({ map: yt, color: "#c8beb0" })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.005, -44); yard.receiveShadow = true; G.add(yard);
    // the harbour behind the tank: water, a timber wharf edge, ships
    const wt = waterTex(); wt.repeat.set(20, 8);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 240), lam({ map: wt, color: "#5f7f98" })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.2, -186); G.add(sea); this.water.push(sea);
    sol.box(200, 1.4, 1.2, "#5a4632", 0, -0.6, -66);
    for (let k = -40; k <= 40; k++) sol.cyl(0.25, 0.25, 2.6, "#4a3828", k * 2.5, -1.2, -66.8, 6);
    const ship = (x: number, z: number, L: number, col: string, masts: number) => {
      sol.box(L, 3.2, L * 0.22, col, x, 0.4, z); sol.box(L * 0.92, 0.4, L * 0.2, "#c8b896", x, 2.1, z);
      sol.box(L * 0.25, 2.2, L * 0.15, "#e8e0cc", x - L * 0.15, 3.4, z);
      sol.cyl(0.6, 0.7, 4, "#2a2a2a", x + L * 0.05, 4.5, z, 10); sol.cyl(0.62, 0.62, 0.6, "#b03a2a", x + L * 0.05, 6.2, z, 10);
      for (let m = 0; m < masts; m++) { const mx = x - L * 0.35 + (m * L * 0.7) / Math.max(1, masts - 1); sol.cyl(0.15, 0.2, 16, "#5a4632", mx, 10, z, 6); sol.box(0.12, 0.12, L * 0.18, "#5a4632", mx, 14, z); }
    };
    ship(-34, -84, 34, "#3a3e44", 2); ship(40, -96, 44, "#2c3b4a", 2); ship(5, -140, 60, "#4a4a50", 3);
    // Copp's Hill and the far shore: low hills of houses across the water
    for (let i = 0; i < 9; i++) sol.ball(60 + r() * 30, i % 2 ? "#8a9480" : "#7e8a78", -320 + i * 80, -40, -330 - r() * 30, 2, 0.6);
    for (let i = 0; i < 110; i++) { const x = -300 + i * 5.5 + r() * 3, z = -290 - r() * 20, h = 4 + r() * 5; sol.box(5 + r() * 3, h, 6, ["#8a6a5a", "#9a8a7a", "#7a6a6a", "#a08a72"][i % 4], x, h / 2 - 1, z); sol.add(new THREE.ConeGeometry(4, 2.5, 4), "#5a4a44", x, h - 1 + 1.2, z); }

    // brick blocks on both sides of the street, with a cross street at z = 38 and z = 78
    const trims = ["#e8dcc0", "#d8cbb0", "#c9c2b2", "#efe6d2"];
    const texs = [brickTex("#9a4a36", trims[0], 1), brickTex("#8a3e2e", trims[1], 2), brickTex("#a8583c", trims[2], 3), brickTex("#7a3a30", trims[3], 4), brickTex("#b0684a", trims[0], 5)];
    const skip = (z: number) => Math.abs(z - 38) < 5 || Math.abs(z - 78) < 5;
    this.rows(G, -8.2, 1, -16, 122, texs, sol, trims, skip, 3);
    this.rows(G, 8.2, -1, -16, 122, texs, sol, trims, skip, 7);
    // behind the fronts, more roofs and chimneys reaching up the hill
    for (let i = 0; i < 80; i++) { const sx = i % 2 ? 1 : -1, x = sx * (22 + r() * 40), z = -10 + r() * 140, h = 10 + r() * 10; sol.box(9 + r() * 6, h, 9 + r() * 6, ["#8a4636", "#9a5a42", "#7a4a3e", "#a86a4e"][i % 4], x, h / 2, z); sol.box(1, 2, 1, "#6a3a2e", x + 2, h + 1, z); }
    // a church steeple up the hill (the Old North Church's white spire)
    sol.box(7, 18, 7, "#9a5a42", -40, 9, 60); sol.box(5, 6, 5, "#f2efe6", -40, 21, 60); sol.box(3.6, 5, 3.6, "#f2efe6", -40, 26.5, 60); sol.add(new THREE.ConeGeometry(2.2, 12, 8), "#f2efe6", -40, 35, 60);

    // the loose buildings near the tank: a freight shed and a firehouse in the yard, and the first front on each side
    const mkLoose = (g: THREE.Group, x: number, z: number, far: number, k: number, tilt: number, spin: number, sink: number, dx: number) => { g.position.set(x, 0, z); shadows(g); G.add(g); this.loose.push({ g, x, z, far, k, tilt, spin, sink, dx }); return g; };
    {
      const g = new THREE.Group();
      const shed = box(14, 6, 8, lam({ color: "#8a6a4a", map: (() => { const t = flagTex("#9a7650", 8); t.repeat.set(4, 2); return t; })() }), 0, 3, 0); g.add(shed);
      const roofG = new THREE.CylinderGeometry(5, 5, 14.6, 3, 1); roofG.rotateZ(Math.PI / 2); const rf = new THREE.Mesh(roofG, lam({ color: "#5a4a40" })); rf.scale.set(1, 0.5, 1); rf.position.set(0, 7.2, 0); g.add(rf);
      for (let k = 0; k < 3; k++) { const d = box(2.6, 4, 0.1, lam({ color: "#5a3a22" }), -4.5 + k * 4.5, 2, 4.06); g.add(d); }
      mkLoose(g, -24, -30, 9, 2.5, 0.25, 0.4, 0.4, 3);
    }
    {
      const g = new THREE.Group();
      const fh = box(10, 9, 10, lam({ map: brickTex("#8a3a2a", "#efe6d2", 12) }), 0, 4.5, 0); g.add(fh);
      for (const dx of [-2.4, 2.4]) { const d = box(3.2, 4.2, 0.12, lam({ color: "#b8322a" }), dx, 2.1, 5.07); g.add(d); }
      const sign = box(7, 0.9, 0.15, lam({ color: "#efe6d2" }), 0, 5.2, 5.1); g.add(sign);
      const twr = box(2.5, 5, 2.5, lam({ color: "#8a3a2a" }), 3, 11.5, -3); g.add(twr);
      mkLoose(g, 24, -26, 4, 4, 0.12, -0.2, 0.25, -1.5);
    }
    for (const sx of [-1, 1]) {
      const g = new THREE.Group();
      const v = sx < 0 ? 0 : 2, h = 13;
      const b = new THREE.Mesh(new THREE.BoxGeometry(12, h, 8), [sx < 0 ? lam({ map: texs[v] }) : lam({ color: "#7a4434" }), sx < 0 ? lam({ color: "#7a4434" }) : lam({ map: texs[v] }), lam({ color: "#5a4a44" }), lam({ color: "#7a4434" }), lam({ color: "#7a4434" }), lam({ map: texs[v + 1] })]);
      b.position.set(0, h / 2, 0); g.add(b);
      const cor = box(12.4, 0.6, 8.4, lam({ color: trims[v] }), 0, h + 0.1, 0); g.add(cor);
      mkLoose(g, sx * 14.2, -20, 2.2, 6, 0.1 * -sx, 0.1 * sx, 0.3, sx * -0.6);
    }

    // the elevated railway: girders on iron columns along the street at x = RAIL.x, then turning along the harbour
    const railM = lam({ color: "#3e4a46" }), deckM = lam({ color: "#5a4a3c" });
    const deckSeg = (L: number) => {
      const g = new THREE.Group();
      g.add(box(4.6, 0.25, L, deckM, 0, 0.1, 0));
      for (const sx of [-1, 1]) { g.add(box(0.25, 1.2, L, railM, sx * 2.2, -0.5, 0)); g.add(box(0.1, 0.12, L, lam({ color: "#9aa0a0" }), sx * 0.75, 0.3, 0)); }
      for (let k = 0; k < L; k += 1.2) g.add(box(2.4, 0.12, 0.25, lam({ color: "#4a3a2a" }), 0, 0.24, -L / 2 + k));
      for (let k = 0; k < L; k += 2) { const lat = box(0.08, 1.4, 0.08, railM, 2.2, -0.5, -L / 2 + k); lat.rotation.x = 0.7; g.add(lat); const l2 = lat.clone(); l2.position.x = -2.2; g.add(l2); }
      shadows(g); return g;
    };
    for (let z = -27; z < 122; z += 4) {
      const g = deckSeg(4); g.position.set(RAIL.x, RAIL.y, z + 2); G.add(g);
      if (z + 2 > RAIL.bend0 - 2 && z + 2 < RAIL.bend1 + 2) this.railBend.push({ g, z: z + 2, x: RAIL.x, along: "z" });
      if ((z + 27) % 8 === 0) {
        const col = new THREE.Group();
        for (const sx of [-1, 1]) { const c = box(0.4, RAIL.y - 1.1, 0.4, railM, sx * 1.9, (RAIL.y - 1.1) / 2, 0); col.add(c); }
        col.add(box(4.4, 0.5, 0.5, railM, 0, RAIL.y - 1.0, 0));
        shadows(col); col.position.set(RAIL.x, 0, z + 2); G.add(col);
        if (z + 2 > RAIL.bend0 - 2 && z + 2 < RAIL.bend1 + 2) this.railBend.push({ g: col, z: z + 2, x: RAIL.x, along: "z" });
      }
    }
    for (let x = RAIL.x + 4; x < 90; x += 4) {
      const g = deckSeg(4); g.rotation.y = Math.PI / 2; g.position.set(x, RAIL.y, -27); G.add(g); this.railBend.push({ g, z: -27, x, along: "x" });
      if (Math.round(x - RAIL.x) % 8 === 0) { const col = new THREE.Group(); for (const sz of [-1, 1]) col.add(box(0.4, RAIL.y - 1.1, 0.4, railM, 0, (RAIL.y - 1.1) / 2, sz * 1.9)); col.add(box(0.5, 0.5, 4.4, railM, 0, RAIL.y - 1.0, 0)); shadows(col); col.position.set(x, 0, -27); G.add(col); this.railBend.push({ g: col, z: -27, x, along: "x" }); }
    }
    // a wooden el car standing at the end of the line
    { const g = new THREE.Group(); g.add(box(2.6, 2.6, 12, lam({ color: "#3f6a4a" }), 0, 1.6, 0)); g.add(box(2.8, 0.3, 12.4, lam({ color: "#3a2a20" }), 0, 3.0, 0));
      for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) g.add(selfLit(box(0.02, 0.8, 1.0, basic({ color: "#f2dca0" }), sx * 1.31, 2.0, -4.8 + k * 1.6)));
      shadows(g); g.position.set(RAIL.x, RAIL.y + 0.3, 30); G.add(g); }

    // THE TANK: 16 riveted plates, each hinged at its foot, a low conical roof, a catwalk ladder and a pipe to the wharf
    [this.tankCv, this.tankG] = canvas(1024, 512);
    this.tankTex = new THREE.CanvasTexture(this.tankCv); this.tankTex.colorSpace = THREE.SRGBColorSpace; this.tankTex.anisotropy = 8;
    const tankM = lam({ map: this.tankTex, side: THREE.DoubleSide });
    this.tankWhole = new THREE.Group(); this.tankWhole.position.set(TANK.x, 0, TANK.z); G.add(this.tankWhole);
    const N = 16;
    for (let k = 0; k < N; k++) {
      const th0 = (k / N) * Math.PI * 2, dth = (Math.PI * 2) / N, th = th0 + dth / 2;
      const geo = new THREE.CylinderGeometry(TANK.r, TANK.r, TANK.h, 4, 6, true, th0, dth);
      const uv = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / N);
      // hinge at the foot of the plate: move the geometry so the pivot sits on the rim
      const px = TANK.r * Math.sin(th), pz = TANK.r * Math.cos(th);
      geo.translate(-px, TANK.h / 2, -pz);
      const pivot = new THREE.Group(); pivot.position.set(px, 0, pz);
      const m = new THREE.Mesh(geo, tankM); m.castShadow = true; m.receiveShadow = true; pivot.add(m);
      this.tankWhole.add(pivot); this.panels.push({ pivot, th });
    }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(TANK.r + 0.6, TANK.r + 0.9, 0.6, 48), lam({ color: "#8a8478" })); base.position.set(TANK.x, 0.3, TANK.z); base.receiveShadow = true; G.add(base);
    this.roof = new THREE.Group(); this.roof.position.set(TANK.x, TANK.h, TANK.z);
    { const c = new THREE.Mesh(new THREE.ConeGeometry(TANK.r + 0.25, 2.6, 48, 1, true), lam({ color: "#5a3a22", side: THREE.DoubleSide })); c.position.y = 1.3; this.roof.add(c);
      const hatch = box(1.6, 0.6, 1.6, lam({ color: "#3a2a1a" }), 0, 2.7, 0); this.roof.add(hatch);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(TANK.r + 0.1, 0.06, 4, 64), lam({ color: "#2a2420" })); rail.rotation.x = Math.PI / 2; rail.position.y = 0.9; this.roof.add(rail); }
    shadows(this.roof); G.add(this.roof);
    // pipe from the tank to the wharf (ships pumped molasses in), and a pump house
    { const pg = new THREE.CylinderGeometry(0.45, 0.45, 20, 10); pg.rotateX(Math.PI / 2); sol.add(pg, "#4a4440", TANK.x - 6, 1.2, TANK.z - 22); }
    sol.box(5, 3.5, 4, "#7a5a44", TANK.x - 6, 1.75, TANK.z - 17.5);
    // barrels and crates stacked about the yard and along the wharf
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 70, z = -30 - r() * 32; if (Math.hypot(x - TANK.x, z - TANK.z) < TANK.r + 3 || Math.abs(x) < 8) continue; if (r() < 0.6) sol.cyl(0.42, 0.42, 1.1, r() < 0.5 ? "#7a4a28" : "#8a5a30", x, 0.55, z, 10); else sol.box(1.2, 1.0, 1.2, "#a8885a", x, 0.5, z); }
    // the painter's scaffold (a bosun's plank on ropes from the roof), on the street side of the tank
    this.scaffold = new THREE.Group();
    { const th = 0.18, px = TANK.x + (TANK.r + 0.8) * Math.sin(th), pz = TANK.z + (TANK.r + 0.8) * Math.cos(th);
      this.scaffold.position.set(px, 0, pz); this.scaffold.rotation.y = th;
      this.scaffold.add(box(3.4, 0.12, 0.6, lam({ color: "#a8885a" }), 0, 0, 0));
      for (const sx of [-1, 1]) { const rope = box(0.04, 1, 0.04, lam({ color: "#c8b890" }), sx * 1.5, 0.5, 0); rope.name = "rope"; this.scaffold.add(rope); }
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 10), lam({ color: "#6b3a1c" })); bucket.position.set(1.1, 0.2, 0.05); this.scaffold.add(bucket); }
    shadows(this.scaffold); G.add(this.scaffold);
    // street furniture: gas lamps, telegraph poles with wires, a horse trough, a hydrant
    for (let z = -12; z < 120; z += 16) for (const sx of [-1, 1]) { sol.cyl(0.08, 0.12, 4, "#2a2a2a", sx * 6.6, 2, z + (sx > 0 ? 8 : 0), 8); sol.box(0.5, 0.6, 0.5, "#2a2a2a", sx * 6.6, 4.2, z + (sx > 0 ? 8 : 0)); }
    for (let z = -20; z < 120; z += 20) { sol.cyl(0.14, 0.18, 10, "#5a4632", -7.3, 5, z, 6); sol.box(2.4, 0.14, 0.14, "#5a4632", -7.3, 9.2, z); sol.box(1.8, 0.14, 0.14, "#5a4632", -7.3, 8.4, z); }
    for (let w = 0; w < 4; w++) { const g = new THREE.CylinderGeometry(0.02, 0.02, 20, 3); g.rotateX(Math.PI / 2); for (let z = -10; z < 120; z += 20) sol.add(g, "#1a1a1a", -8.4 + w * 0.7, 9.25 - (w % 2) * 0.8 - 0.15, z); }
    sol.box(2.6, 0.7, 0.8, "#6a6460", -5.2, 0.35, 12); sol.cyl(0.18, 0.2, 0.8, "#b8322a", 5.6, 0.4, 20, 8);
    // snow banks heaped along the kerbs
    for (let i = 0; i < 60; i++) { const sx = i % 2 ? 1 : -1, z = -14 + r() * 132; sol.ball(0.6 + r() * 0.8, "#eef2f6", sx * (5.6 - r() * 0.4), 0, z, 1, 0.35); }
    // chimney smoke over the roofs
    for (let i = 0; i < 14; i++) { const s = glowSprite("#d8dce0", 6); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; (s.material as THREE.SpriteMaterial).opacity = 0.35; s.position.set((i % 2 ? 1 : -1) * (14 + r() * 20), 18, -5 + r() * 120); G.add(s); this.smoke.push(s); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);

    // wagons with barrels, and their horses: each one a loose thing the flood can drag
    const COATS: [string, string, boolean, boolean][] = [["#7a4a2a", "#2a1a12", true, false], ["#3a2a22", "#1a120e", false, true], ["#c8bfb0", "#8a8078", false, false], ["#9a6a3a", "#3a2416", true, true], ["#5a3a28", "#1a120e", true, false], ["#e0d8cc", "#a89a8a", false, false], ["#6a4a34", "#2a1a12", false, true]];
    const wagon = (x: number, z: number, ry: number, horse: boolean, seed: number, v = 0) => {
      const g = new THREE.Group(), wood = lam({ color: seed % 2 ? "#7a5232" : "#5e4a3a" }), wheels: THREE.Mesh[] = [];
      g.add(box(1.7, 0.3, 3.4, wood, 0, 1.0, 0));
      for (const sx of [-1, 1]) g.add(box(0.08, 0.5, 3.4, wood, sx * 0.85, 1.35, 0));
      g.add(box(1.6, 0.5, 0.08, wood, 0, 1.35, 1.66)); g.add(box(1.2, 0.12, 0.5, lam({ color: "#4a3a2a" }), 0, 1.75, 1.45));
      for (const [wx, wz] of [[-1, -1.1], [1, -1.1], [-1, 1.1], [1, 1.1]]) {
        const wg = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 18); wg.rotateZ(Math.PI / 2); const wh = new THREE.Mesh(wg, lam({ color: "#3a2a1e" })); wh.position.set(wx * 0.92, 0.55, wz);
        for (let k = 0; k < 4; k++) { const sp = box(0.12, 1.0, 0.06, lam({ color: "#8a6a44" }), 0, 0, 0); sp.rotation.x = (k * Math.PI) / 4; wh.add(sp); }
        g.add(wh); wheels.push(wh);
      }
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 12), lam({ color: "#8a5a30" })); b.position.set((k % 2 - 0.5) * 0.75, 1.6, (Math.floor(k / 2) - 0.5) * 1.3 - 0.3); g.add(b); }
      for (const sx of [-1, 1]) g.add(box(0.06, 0.06, 2.4, wood, sx * 0.45, 0.95, 2.8));
      let q: Quad | undefined;
      if (horse) {
        const [coat, mane, socks, blaze] = COATS[seed % COATS.length];
        q = new Quad("horse", coat, seed, { mane, socks: socks ? "1" : undefined, blaze, harness: true });
        q.root.position.set(0, 0, 3.0); q.root.name = "horse"; g.add(q.root);
      }
      g.rotation.y = ry; shadows(g);
      g.position.set(x, 0, z); G.add(g);
      this.loose.push({ g, x, z, far: 14 + hrand(seed, 3) * 10, k: 5, tilt: 0.25 * (hrand(seed, 4) - 0.5), spin: (hrand(seed, 5) - 0.5) * 2.2, sink: 0.6, dx: (hrand(seed, 6) - 0.5) * 4, v, horse: q, wheels });
    };
    wagon(-3, -20, 0.02, true, 1, 1.25); wagon(2.6, 14, Math.PI - 0.02, true, 2, 1.1); wagon(-3.4, 4, 0.03, true, 3, 1.4); wagon(3, 20, Math.PI, false, 4); wagon(-2.6, 30, 0.02, true, 5, 1.2);
    wagon(-16, -36, 1.2, true, 6); wagon(16, -38, -1.0, true, 7);
    // a loose horse tied by the firehouse, and a dog, pigeons on the cobbles, gulls over the harbour
    { const q = new Quad("horse", "#e0d8cc", 8, { mane: "#a89a8a", harness: false }); const g = new THREE.Group(); g.add(q.root); g.rotation.y = -0.6; shadows(g); g.position.set(14, 0, -27); G.add(g); this.loose.push({ g, x: 14, z: -27, far: 9, k: 3, tilt: 0.1, spin: 1.2, sink: 0.4, dx: 2, horse: q }); }
    { const q = new Quad("dog", "#8a5a34", 9, { mane: "#4a2e1a", socks: "#e8dcc8", collar: "#c8322a" }); shadows(q.root); G.add(q.root); this.dogs.push({ q, set: "street" }); }
    for (let i = 0; i < 9; i++) { const b = new Bird("pigeon", i); G.add(b.root); this.pigeons.push({ b, x: -3 + hrand(i, 1) * 6, z: 0 + hrand(i, 2) * 14 }); }
    for (let i = 0; i < 9; i++) { const b = new Bird("gull", i); b.root.scale.setScalar(1.6); G.add(b.root); this.gulls.push({ b, set: "street", cx: (hrand(i, 3) - 0.5) * 30, cz: -60 + hrand(i, 4) * 70, R: 8 + hrand(i, 5) * 14, h: 16 + hrand(i, 6) * 14, w: (0.2 + hrand(i, 7) * 0.2) * (i % 2 ? 1 : -1) }); }
    // a motor truck (1919) by the firehouse
    { const g = new THREE.Group(); g.add(box(2, 1.2, 4.6, lam({ color: "#2a3a2a" }), 0, 1.2, 0)); g.add(box(1.9, 1.0, 1.4, lam({ color: "#1a1a1a" }), 0, 2.2, 1.4));
      for (const [wx, wz] of [[-1, -1.5], [1, -1.5], [-1, 1.5], [1, 1.5]]) { const wg = new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12); wg.rotateZ(Math.PI / 2); const w = new THREE.Mesh(wg, lam({ color: "#151515" })); w.position.set(wx, 0.45, wz); g.add(w); }
      shadows(g); g.position.set(20, 0, -20); g.rotation.y = 0.4; G.add(g); this.loose.push({ g, x: 20, z: -20, far: 6, k: 3, tilt: 0.3, spin: 0.8, sink: 0.3, dx: 2 }); }

    // THE FLOOD: two height fields (the street, the tank yard) moved every frame
    this.floodTex = molassesTex(); this.floodTex.repeat.set(1, 2);
    this.floodMat = molassesMat("#74300c", this.floodTex);
    const field = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const m = new THREE.Mesh(g, this.floodMat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; G.add(m);
      this.flood.push({ mesh: m, base: (g.attributes.position.array as Float32Array).slice() });
    };
    field(-8.4, 8.4, -34, 122, 34, 312);
    field(-46, 46, -64, -24, 92, 40);
    // the curling lip, the splashes and the crowns
    this.mol = new Molasses(); G.add(this.mol.group);
    for (let z = -27; z < 90; z += 8) for (const sx of [-1, 1]) this.mol.addObstacle(RAIL.x + sx * 1.9, z, 0.8);
    for (let z = -12; z < 90; z += 16) for (const sx of [-1, 1]) this.mol.addObstacle(sx * 6.6, z + (sx > 0 ? 8 : 0), 0.6);
    for (let z = -20; z < 90; z += 20) this.mol.addObstacle(-7.3, z, 0.7);
    for (const z of [34, 42, 74, 82]) for (const sx of [-1, 1]) this.mol.addObstacle(sx * 7.9, z, 1.2);
    for (const sx of [-1, 1]) this.mol.addObstacle(sx * 7.9, -16, 1.6);
    this.mol.addObstacle(-5.2, 12, 0.8); this.mol.addObstacle(5.6, 20, 0.6);
    this.mol.addObstacle(-24, -26, 2.0); this.mol.addObstacle(24, -21, 1.8); this.mol.addObstacle(14, -27, 1.2); this.mol.addObstacle(20, -20, 1.2);
    for (const L of this.loose) { const ry = L.g.rotation.y, dist = (L.v ?? 0) * (T.explodes - T.january); if (L.wheels) this.mol.addObstacle(L.x + Math.sin(ry) * dist, L.z + Math.cos(ry) * dist, 1.3); }
    // real leaks: glossy molasses oozing out of the riveted seams and creeping down the grey steel, a bead
    // swelling at each tip until it lets go, and a sticky pool spreading at the foot of the tank
    {
      this.leakMat = molassesMat("#5c2409"); this.leakMat.emissive.set("#2a0d02");
      const sphere = new THREE.SphereGeometry(1, 16, 12);
      const mk = (th: number, y0: number, L: number, w: number, t0: number, v: number, seed: number) => {
        const g = new THREE.Group(); g.position.set(TANK.x + TANK.r * Math.sin(th), y0, TANK.z + TANK.r * Math.cos(th)); g.rotation.y = th; G.add(g);
        const pts: THREE.Vector3[] = []; for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(new THREE.Vector3(0.12 * w * 4 * Math.sin(u * 7 + seed) * u, -u, 0)); }
        const path = new THREE.CatmullRomCurve3(pts), TS = 48, RS = 10, geo = new THREE.TubeGeometry(path, TS, 1, RS, false);
        const P = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i <= TS; i++) { const u = i / TS, c = path.getPointAt(u), rr = w * (0.6 + 0.5 * (1 - u) + 0.6 * Math.exp(-u * 18) + 0.2 * Math.max(0, Math.sin(u * 19 + seed)) * u);
          for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j, dx = P.getX(k) - c.x, dy = P.getY(k) - c.y, dz = P.getZ(k) - c.z; P.setXYZ(k, c.x + dx * rr, c.y + dy * rr, c.z + dz * rr * 0.3); } }
        geo.computeVertexNormals();
        const stream = new THREE.Mesh(geo, this.leakMat); stream.layers.set(NOINK); g.add(stream);
        const ooze = new THREE.Mesh(sphere, this.leakMat); ooze.scale.set(w * 1.7, w * 1.0, w * 0.35); ooze.layers.set(NOINK); g.add(ooze);   // the swelling at the seam
        const bead = new THREE.Mesh(sphere, this.leakMat); bead.layers.set(NOINK); g.add(bead);
        const drop = new THREE.Mesh(sphere, this.leakMat); drop.layers.set(NOINK); g.add(drop);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), this.leakMat); pool.rotation.x = -Math.PI / 2; pool.position.set(TANK.x + (TANK.r + 0.5) * Math.sin(th), 0.03, TANK.z + (TANK.r + 0.5) * Math.cos(th)); pool.receiveShadow = true; pool.layers.set(NOINK); G.add(pool);
        this.leaks.push({ g, th, y0, L, w, t0, v, P: 1.1 + hrand(seed, 3) * 0.8, stream, bead, drop, pool });
      };
      // the hero leak for the macro close-up, oozing through frame on "leaked"; a neighbour already dripping
      mk(0.1, 5.0, 5.0, 0.055, T.leaked - 0.45, 0.42, 1);
      mk(0.128, 5.0, 5.0, 0.045, T.theTank - 3, 0.5, 2);
      mk(0.086, 5.0, 1.2, 0.03, T.leaked - 0.1, 0.25, 3);
      // the rest, for the wide shot: long dark runs from the seams on the street side
      const more: [number, number, number][] = [[-0.08, 7.5, 7.5], [0.2, 10, 10], [-0.2, 5, 5], [0.3, 7.5, 7.5], [0.0, 12.5, 9], [-0.3, 10, 10], [0.24, 2.5, 2.5], [-0.14, 2.5, 2.5], [0.36, 5, 5], [-0.04, 10, 6]];
      more.forEach(([th, y, L], i) => mk(th, y, L, 0.1 + hrand(i, 7) * 0.07, T.theTank - 6 - hrand(i, 8) * 4, 0.6 + hrand(i, 9) * 0.5, 10 + i));
    }
    this.rivets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), lam({ color: "#3a3430" }), RIVETS.length); this.rivets.frustumCulled = false; G.add(this.rivets);
  }

  updateStreet(t: number) {
    const tau = tauAt(t), burst = burstAt(t);
    // tank texture: leaks, then the paint
    const paint = t < T.january ? 1 : seg(t, T.fix, T.show + 0.4);
    const key = Math.round(paint * 40);
    // leaks: grow at their ooze speed, bead swells at the tip and drops, pool spreads
    for (const K of this.leaks) {
      const on = t > T.january - 0.1 && t < T.explodes - 0.62 && t > K.t0 && (t < T.fix || K.y0 < TANK.h * (1 - paint) - 0.2);   // brushed over as the paint line passes
      K.g.visible = on; K.pool.visible = on && K.y0 - K.L < 0.3;
      if (!on) continue;
      const a = t - K.t0, len = Math.min(K.L, 0.02 + K.v * a * (1 - Math.min(0.5, a * 0.04)));
      K.stream.scale.y = len;
      const P = K.P, c = (a % P) / P, sw = ease(clamp(c / 0.85)), rb = K.w * (0.75 + 0.55 * sw);
      const tipY = -len, fall = c > 0.85 ? (c - 0.85) * P : -1;
      K.bead.position.set(0, tipY - rb * 0.5 * sw, 0); K.bead.scale.set(rb, rb * (1 + 0.5 * sw), rb * 0.5);
      K.drop.visible = fall >= 0;
      if (fall >= 0) { const dy = 0.5 * 9.8 * fall * fall, r = K.w * 0.9; K.drop.position.set(0, tipY - rb - dy, 0.04 + fall * 0.3); K.drop.scale.set(r * 0.8, r * (1.3 + 3 * fall), r * 0.8); }
      if (K.y0 - K.L < 0.3) { const pr = Math.min(1.4, 0.15 + 0.12 * Math.max(0, a - K.L / K.v)) * K.w * 9; K.pool.scale.set(pr, pr * 0.6, 1); }
    }
    if (key !== this.tankKey) { this.tankKey = key; drawTank(this.tankG, 1024, 512, key / 40); this.tankTex.needsUpdate = true; }
    // the painter's plank lowers with the paint line
    this.scaffold.visible = inT2(t, T.theTank - 0.2, T.around);
    { const y = TANK.h * (1 - Math.max(0.08, paint)) - 0.6 + 0.4; this.scaffold.position.y = Math.max(0.6, y);
      this.scaffold.children.filter((c) => c.name === "rope").forEach((c) => { const L = TANK.h + 1 - this.scaffold.position.y; c.scale.y = L; c.position.y = L / 2; }); }
    // the tank: a groan (a slight swell and shiver) just before, then the plates fall open
    const pre = seg(tau, -0.6, 0);
    const shiver = tau > -0.6 && tau < 0 ? 0.04 * Math.sin(t * 90) * pre : 0;
    this.panels.forEach(({ pivot, th }, k) => {
      const d = Math.cos(th); // 1 = facing the street
      const delay = (1 - d) * 0.25 + hrand(k, 9) * 0.15, u = clamp((tau - delay) / 1.1);
      const fall = burst > 0 ? ease(u) * (1.25 + 0.3 * hrand(k, 3)) : 0;
      pivot.rotation.set(0, 0, 0);
      pivot.position.set(TANK.r * Math.sin(th) * (1 + 0.01 * pre + shiver), 0, TANK.r * Math.cos(th) * (1 + 0.01 * pre + shiver));
      // tip outward about the tangent at the foot
      const ax = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
      pivot.quaternion.setFromAxisAngle(ax, fall);
      const slide = burst > 0 ? eout(u) * (2 + 6 * Math.max(0, d)) : 0;
      pivot.position.x += Math.sin(th) * slide; pivot.position.z += Math.cos(th) * slide;
      pivot.scale.setScalar(1 + 0.012 * pre);
    });
    { const u = clamp(tau / 1.4);
      this.roof.position.set(TANK.x + 1.5 * eout(u), TANK.h - (TANK.h - 1.2) * (u * u), TANK.z - 2 * eout(u) + 4 * u);
      this.roof.rotation.set(0.35 * eout(u), 0, -0.25 * eout(u)); }
    // rivets popping
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), s0 = new THREE.Vector3(0, 0, 0);
    RIVETS.forEach((R, i) => {
      const a = tau - R.t;
      if (a < 0 || a > 1.2 || t < T.january) { M.compose(v.set(0, -10, 0), q, s0); this.rivets.setMatrixAt(i, M); return; }
      const rr = TANK.r + R.v * a, y = R.y + R.up * a - 4.9 * a * a;
      M.compose(v.set(TANK.x + rr * Math.sin(R.th), Math.max(0.05, y), TANK.z + rr * Math.cos(R.th)), q, s1); this.rivets.setMatrixAt(i, M);
    });
    this.rivets.instanceMatrix.needsUpdate = true;
    // the flood surfaces
    const thick = thickAt(t);
    this.flood.forEach(({ mesh, base }) => {
      const pos = mesh.geometry.attributes.position as THREE.BufferAttribute, arr = pos.array as Float32Array;
      let any = false;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        let h = tau > 0 ? floodH(x, z, t) : 0;
        if (h > 0.01) { any = true; h += 0.06 * Math.sin(x * 1.3 + z * 0.7 - t * 6 * (1 - thick)) * Math.min(1, h) * (1 - 0.8 * thick); }
        arr[i * 3 + 1] = h > 0.01 ? h : -0.4;
      }
      mesh.visible = any; if (any) { pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); }
    });
    this.mol.update(t, thick);
    this.floodTex.offset.y = -(tau > 0 ? frontAt(Math.min(tau, 11)) * 0.02 + tau * 0.06 * (1 - thick) : 0);
    this.floodMat.color.set(thick > 0 ? mixC("#74300c", "#52200a", thick).getStyle() : "#74300c");
    // loose things: wagons drive along the street until the burst, then the flood pushes them on, tilts, turns, sinks them
    const drove = t < T.january ? 0 : Math.min(t, T.explodes) - T.january;
    for (const L of this.loose) {
      const ry0 = (L.g.userData.ry0 ??= L.g.rotation.y);
      const dist = (L.v ?? 0) * drove, bx = L.x + Math.sin(ry0) * dist, bz = L.z + Math.cos(ry0) * dist;
      const d = dragAt(t, bx, bz, L.far, L.k), u = L.far > 0 ? d / L.far : 0; L.u = u;
      const away = bz < TANK.z + TANK.r + 4 && Math.abs(bx) > 10 ? new THREE.Vector2(bx - TANK.x, bz - TANK.z).normalize() : new THREE.Vector2(0, 1);
      L.g.position.set(bx + away.x * d + L.dx * u, -L.sink * u + (u > 0 ? floodH(bx, bz + d, t) * 0.25 * (1 - thick) : 0), bz + away.y * d);
      L.g.rotation.x = L.tilt * u; L.g.rotation.z = L.tilt * 0.6 * u;
      L.g.rotation.y = ry0 + L.spin * u;
      L.wheels?.forEach((wh) => (wh.rotation.x = (dist + d * 0.6) / 0.55));
      if (L.horse) {
        const moving = (L.v ?? 0) > 0 && t > T.january && t < T.explodes;
        const fright = tau > -0.5 && tau > -9 && t > T.january - 9 ? clamp((tau + 0.5) / 0.4) : 0; // the groan, then the bang
        const swim = u > 0 ? clamp(u * 6) * (1 - 0.65 * thick) : 0;
        const rear = tau > -0.5 && u === 0 ? fright * (0.6 + 0.4 * Math.sin(t * 2.5 + L.x)) : 0;
        L.horse.update(t + L.x * 0.37, { gait: moving ? 1 : 0, phase: moving ? dist * 3.2 : undefined, rear: Math.max(0, Math.min(1, rear)) * (1 - swim), swim, head: moving ? 0 : 0.1 });
        L.horse.root.position.y = swim > 0 ? -0.3 * swim : 0;
      }
    }
    // the dog: trots ahead of a walker, startles at the groan, bolts down the street ahead of the wave
    for (const D of this.dogs) {
      if (D.set !== "street") continue;
      const run = tau > 0.15, z0 = 6;
      let x = 1.6, z = z0, gait = 0, ph = 0;
      if (!run && t > T.january) { const a = t - T.january; z = z0 - 8 + a * 1.4; x = 1.6 + 0.3 * Math.sin(a * 0.8); gait = 1.6; ph = a * 7; }
      if (run) { const a = tau - 0.15; z = (t > T.january ? z0 - 8 + (T.explodes - T.january) * 1.4 : z0) + 9.5 * a - 0.12 * a * a; x = 1.6 - 1.2 * Math.sin(a * 1.3); gait = 3; ph = a * 16; }
      D.q.root.position.set(x, 0, z); D.q.root.rotation.y = run ? 0.15 * Math.sin(tau * 2) : 0.05;
      D.q.update(t, { gait, phase: ph || undefined, wag: run ? 0.1 : 1, head: run ? 0.2 : 0.1, rear: tau > -0.6 && tau < 0.15 ? 0.35 : 0 });
    }
    // pigeons: pecking about the cobbles; at the bang they burst up and away over the roofs
    this.pigeons.forEach((P, i) => {
      const up = tau > 0 ? tau : tau > -0.6 ? 0 : -1;
      if (up < 0 || up === 0) {
        const hop = Math.floor(t * 0.9 + hrand(i, 3) * 5), hx = (hrand(hop, i) - 0.5) * 0.6, hz = (hrand(hop, i + 9) - 0.5) * 0.6;
        P.b.root.position.set(P.x + hx, 0.11, P.z + hz); P.b.root.rotation.set(0, hrand(hop, i + 3) * 6.28, 0);
        const pk = Math.max(0, Math.sin(t * 6 + i * 1.7)); P.b.update(t, 0, 0, pk > 0.6 ? 1 : 0);
      } else {
        const a = up;
        P.b.root.position.set(P.x + (hrand(i, 4) - 0.5) * 6 * a, 0.11 + 3.2 * a + 1.2 * a * a, P.z + 8 * a);
        P.b.root.rotation.set(-0.5, (hrand(i, 4) - 0.5) * 0.8, 0); P.b.update(t, 1, 0);
      }
      P.b.root.visible = up < 0 || up < 6;
    });
    // the elevated railway bends where the wave hits it
    const bend = ease(clamp((tau - 0.6) / 2.6)) * 0.6 + 0.4 * ease(clamp((tau - 3) / 10));
    for (const b of this.railBend) {
      const ry0 = (b.g.userData.ry0 ??= b.g.rotation.y), p0 = (b.g.userData.p0 ??= b.g.position.clone());
      let w = 0;
      if (b.along === "z") w = Math.sin(Math.PI * clamp((b.z - RAIL.bend0 + 2) / (RAIL.bend1 - RAIL.bend0 + 4)));
      else w = Math.max(0, 1 - (b.x - RAIL.x - 4) / 26) * 0.9;
      const k = bend * w;
      b.g.position.set(p0.x + (b.along === "z" ? 2.2 * k : 0), p0.y - (p0.y > 1 ? 2.6 * k : 0), p0.z + (b.along === "x" ? 2.6 * k : 0));
      b.g.rotation.set(b.along === "x" ? 0.35 * k : 0, ry0, b.along === "z" ? -0.45 * k : 0);
    }
    this.updateGulls(t, "street");
    this.smoke.forEach((s, i) => { s.position.y = 18 + ((t * 0.6 + i * 0.7) % 6); (s.material as THREE.SpriteMaterial).opacity = 0.3 * (1 - ((t * 0.6 + i * 0.7) % 6) / 6); });
    this.water.forEach((w) => ((w.material as THREE.MeshLambertMaterial).map!.offset.x = t * 0.01));
  }

  // ======================= MEMORIAL (night) =======================
  buildMemo(G: THREE.Group) {
    const O = MEMO, sol = new Solids(), r = rng(51);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), lam({ map: (() => { const t = flagTex("#6a625a", 14); t.repeat.set(16, 16); return t; })() }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.set(O.x, 0, O.z); gnd.receiveShadow = true; G.add(gnd);
    // a brick wall behind, ivy on it, and the granite marker with its bronze plaque
    const wall = box(16, 3.2, 0.6, lam({ map: (() => { const t = brickTex("#7a3a30", "#c9c2b2", 31); return t; })() }), O.x, 1.6, O.z - 3.2); shadows(wall); G.add(wall);
    for (let i = 0; i < 30; i++) sol.ball(0.3 + r() * 0.35, r() < 0.5 ? "#2f5a2a" : "#3a6a30", O.x - 7.5 + r() * 15, 0.5 + r() * 2.6, O.z - 2.85, 1, 1);
    const stone = box(1.9, 1.15, 0.6, lam({ color: "#8a8a8c" }), O.x, 0.58, O.z - 1.2); shadows(stone); G.add(stone);
    sol.box(2.2, 0.15, 0.85, "#6a6a6c", O.x, 0.07, O.z - 1.2);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94), lam({ map: plaqueTex() })); pl.position.set(O.x, 0.62, O.z - 0.895); G.add(pl);
    // 21 candles in two arcs at its foot, and flowers
    for (let k = 0; k < 21; k++) {
      const row = k < 11 ? 0 : 1, i = row ? k - 11 : k, n = row ? 10 : 11, a = (i / (n - 1) - 0.5) * (row ? 2.0 : 2.3);
      const R = row ? 1.25 : 0.85, x = O.x + Math.sin(a) * R * 1.2, z = O.z - 1.2 + Math.cos(a) * R, h = 0.12 + hrand(k, 1) * 0.14;
      sol.cyl(0.04, 0.04, h, "#f4ecd8", x, h / 2, z, 10);
      sol.cyl(0.055, 0.055, 0.02, "#c8322a", x, 0.01, z, 10);
      const fl = selfLit(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), basic({ color: "#fff2b0" }))); fl.scale.set(1, 2.2, 1); fl.position.set(x, h + 0.04, z); G.add(fl);
      const gl = glowSprite("#ffb050", 0.5); gl.position.set(x, h + 0.05, z); G.add(gl);
      this.candles.push({ flame: fl, glow: gl, t: T.died - 0.4 + k * 0.07 });
    }
    for (let i = 0; i < 9; i++) { const x = O.x - 0.9 + r() * 1.8, z = O.z - 0.6 + r() * 0.3; sol.cyl(0.01, 0.01, 0.4, "#3a6a2a", x, 0.2, z, 4); sol.ball(0.07, ["#e8e0f0", "#e0505a", "#f2d24a"][i % 3], x, 0.42, z, 1, 1); }
    // a gas-style lamp post, and the harbour lights beyond
    sol.cyl(0.06, 0.09, 3.6, "#1a1a1a", O.x + 3.2, 1.8, O.z - 2.2, 8); sol.box(0.4, 0.5, 0.4, "#1a1a1a", O.x + 3.2, 3.8, O.z - 2.2);
    const lp = selfLit(box(0.3, 0.38, 0.3, basic({ color: "#ffe2a0" }), O.x + 3.2, 3.8, O.z - 2.2)); G.add(lp);
    this.lampGlow = glowSprite("#ffc870", 3.4); this.lampGlow.position.set(O.x + 3.2, 3.8, O.z - 2.2); G.add(this.lampGlow);
    for (let i = 0; i < 18; i++) { const g = glowSprite(i % 3 ? "#ffd890" : "#ff8a60", 1.2 + r()); g.position.set(O.x - 30 + i * 3.6 + r() * 2, 1.5 + r() * 4, O.z - 30 - r() * 10); G.add(g); }
    // benches
    for (const sx of [-1, 1]) { sol.box(1.8, 0.08, 0.5, "#5a3a22", O.x + sx * 4.5, 0.45, O.z - 1.8); sol.box(1.8, 0.5, 0.06, "#5a3a22", O.x + sx * 4.5, 0.75, O.z - 2.05); for (const dx of [-0.8, 0.8]) sol.box(0.08, 0.45, 0.45, "#1a1a1a", O.x + sx * 4.5 + dx, 0.22, O.z - 1.8); }
    const m = sol.mesh(); shadows(m); G.add(m);
  }
  updateMemo(t: number) {
    this.candles.forEach((c, k) => {
      const on = seg(t, c.t, c.t + 0.25);
      const fl = 0.85 + 0.15 * Math.sin(t * 13 + k * 2.1) * Math.sin(t * 7.3 + k);
      c.flame.visible = on > 0.02; c.flame.scale.set(on, 2.2 * on * fl, on);
      (c.glow.material as THREE.SpriteMaterial).opacity = on * fl; c.glow.scale.setScalar(0.5 + 0.12 * fl);
    });
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.8 + 0.05 * Math.sin(t * 3);
  }

  // ======================= PARK (today, summer) =======================
  buildPark(G: THREE.Group) {
    const O = PARK, sol = new Solids(), r = rng(61), kit = new CityKit();
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), lam({ map: (() => { const t = flagTex("#b0aaa0", 21); t.repeat.set(50, 50); return t; })() }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.set(O.x, -0.01, O.z); gnd.receiveShadow = true; G.add(gnd);
    // the street in front (along x), a sidewalk; the park behind it toward the harbour (-z)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 9), lam({ color: "#4a4c50" })); road.rotation.x = -Math.PI / 2; road.position.set(O.x, 0.005, O.z + 7.5); road.receiveShadow = true; G.add(road);
    for (let k = -14; k <= 14; k++) sol.box(3, 0.02, 0.15, "#f2f2ea", O.x + k * 6, 0.02, O.z + 7.5);
    sol.box(160, 0.15, 0.3, "#c8c4bc", O.x, 0.07, O.z + 3);
    const gt = grassTex(); gt.repeat.set(16, 8);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), lam({ map: gt, color: "#8ac060" })); grass.rotation.x = -Math.PI / 2; grass.position.set(O.x, 0.01, O.z - 20); grass.receiveShadow = true; G.add(grass);
    // a path, an iron fence, benches, the ball field's backstop
    sol.box(90, 0.02, 2.4, "#d8cfc0", O.x, 0.02, O.z - 3.5);
    for (let k = -22; k <= 22; k++) sol.box(0.05, 1.1, 0.05, "#1a1a1a", O.x + k * 2, 0.55, O.z - 5);
    sol.box(90, 0.05, 0.05, "#1a1a1a", O.x, 1.05, O.z - 5); sol.box(90, 0.05, 0.05, "#1a1a1a", O.x, 0.2, O.z - 5);
    for (const dx of [-14, 9, 20]) { sol.box(1.8, 0.08, 0.5, "#6a4a2a", O.x + dx, 0.45, O.z - 2.6); sol.box(1.8, 0.5, 0.06, "#6a4a2a", O.x + dx, 0.75, O.z - 2.35); }
    for (let k = 0; k < 9; k++) { const a = -0.8 + k * 0.2; sol.box(0.08, 4, 0.08, "#4a4a4a", O.x - 20 + Math.sin(a) * 8, 2, O.z - 26 + Math.cos(a) * 8); }
    // the harbour beyond, sail boats and a far shore
    const wt = waterTex(); wt.repeat.set(16, 6);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 200), lam({ map: wt, color: "#4f9ac8" })); sea.rotation.x = -Math.PI / 2; sea.position.set(O.x, -0.6, O.z - 140); G.add(sea); this.water.push(sea);
    sol.box(200, 0.8, 0.8, "#b8b0a0", O.x, -0.2, O.z - 40.4);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group(), L = 6 + r() * 4;
      g.add(box(L, 1, L * 0.3, lam({ color: "#f4f4f0" }), 0, 0, 0)); g.add(box(0.12, L * 1.2, 0.12, lam({ color: "#c8c8c8" }), 0, L * 0.6, 0));
      const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.1, 0.8, 0), new THREE.Vector3(0.1, L * 1.15, 0), new THREE.Vector3(L * 0.45, 0.8, 0)]), lam({ color: "#ffffff", side: THREE.DoubleSide })); sail.geometry.computeVertexNormals(); g.add(sail);
      g.position.set(O.x - 60 + i * 16 + r() * 6, -0.3, O.z - 60 - r() * 50); g.rotation.y = r() * 3; shadows(g); G.add(g); this.boats.push(g);
    }
    for (let i = 0; i < 16; i++) kit.building(O.x - 240 + i * 30 + r() * 8, O.z - 250 - r() * 30, 18 + r() * 8, 18, 30 + r() * 70, Math.floor(r() * 8), 300 + i);
    // red-brick rows across the street (facing -z) and on the side
    const trims = ["#f4f2ec", "#e8e0cc", "#2f4a3a"];
    const texs = [brickTex("#a8483a", trims[0], 41, true), brickTex("#b85a40", trims[1], 42, true), brickTex("#8a3e32", trims[0], 43, true), brickTex("#c0704e", trims[1], 44, true)];
    for (let k = 0; k < 14; k++) {
      const x = O.x - 52 + k * 8, v = k % texs.length, h = 12 + (k % 3) * 1.2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(8, h, 12), [lam({ color: "#8a4a3a" }), lam({ color: "#8a4a3a" }), lam({ color: "#6a5a54" }), lam({ color: "#8a4a3a" }), lam({ map: texs[v] }), lam({ color: "#8a4a3a" })]);
      b.position.set(x + 4, h / 2, O.z + 18); shadows(b); G.add(b);
      sol.box(8.2, 0.6, 0.5, trims[k % 3], x + 4, h + 0.1, O.z + 12.1);
      sol.box(0.9, 0.4, 2, "#a8a29a", x + 4, 0.2, O.z + 11.2);
    }
    // street trees, parked cars, a hydrant, a bike rack, a hot dog cart
    for (let k = 0; k < 9; k++) kit.tree(O.x - 40 + k * 10, O.z + 2.0, 70 + k);
    for (let k = 0; k < 7; k++) kit.tree(O.x - 36 + k * 12 + r() * 4, O.z - 14 - r() * 14, 90 + k);
    for (let k = 0; k < 7; k++) kit.car(O.x - 30 + k * 9 + r() * 2, O.z + 10.4, 0, 110 + k);
    sol.cyl(0.18, 0.2, 0.8, "#f2c232", O.x + 4.4, 0.4, O.z + 3.6, 8);
    { const cx = O.x - 4.2, cz = O.z - 1.8; sol.box(1.8, 0.9, 0.9, "#e8e8e4", cx, 0.9, cz); sol.cyl(0.03, 0.03, 1.8, "#9a9a9a", cx, 1.9, cz, 6); sol.ball(1.1, "#e0403a", cx, 2.8, cz, 1, 0.3); for (const dx of [-0.6, 0.6]) sol.cyl(0.3, 0.3, 0.06, "#1a1a1a", cx + dx, 0.3, cz + 0.48, 10); }
    for (const m of kit.meshes()) { shadows(m); G.add(m); }
    const m = sol.mesh(); shadows(m); G.add(m);
    { const q = new Quad("dog", "#d8a060", 21, { mane: "#a86a34", socks: "#f4ece0", collar: "#2f6fc0" }); shadows(q.root); G.add(q.root); this.dogs.push({ q, set: "park" }); }
    for (let i = 0; i < 6; i++) { const b = new Bird("gull", 30 + i); b.root.scale.setScalar(1.6); G.add(b.root); this.gulls.push({ b, set: "park", cx: (hrand(i, 13) - 0.5) * 40, cz: -50 + hrand(i, 14) * 30, R: 8 + hrand(i, 15) * 10, h: 10 + hrand(i, 16) * 10, w: (0.25 + hrand(i, 17) * 0.2) * (i % 2 ? 1 : -1) }); }
  }
  updateGulls(t: number, set: string) {
    for (const G of this.gulls) {
      if (G.set !== set) continue;
      const a = t * G.w + G.cx, x = G.cx + (set === "park" ? PARK.x : 0) + Math.cos(a) * G.R, z = G.cz + Math.sin(a) * G.R, y = G.h + 1.5 * Math.sin(t * 0.7 + G.cx);
      G.b.root.position.set(x, y, z);
      G.b.root.rotation.set(0, Math.atan2(-Math.sin(a) * Math.sign(G.w), Math.cos(a) * Math.sign(G.w)), 0);
      const flap = (t * 0.35 + G.cx * 0.1) % 3 < 1 ? 1 : 0;
      G.b.update(t, flap, 1 - flap);
    }
  }
  updatePark(t: number) {
    this.updateGulls(t, "park");
    for (const D of this.dogs) {
      if (D.set !== "park") continue;
      // a dog on a lead beside the walker, then sitting up, nose in the air, sniffing the sweet smell too
      const sn = seg(t, T.smelled - 0.3, T.smelled + 0.2);
      const walking = t < T.hot;
      const x = walking ? PARK.x + 3.9 - (T.hot - t) * 1.2 : PARK.x + 0.9;
      D.q.root.position.set(x, 0, PARK.z - 0.4); D.q.root.rotation.y = walking ? Math.PI / 2 : -0.5 + 0.2 * sn;
      D.q.update(t, { gait: walking ? 1.5 : 0, phase: walking ? t * 7 : undefined, wag: 1, sniff: sn, head: 0.2 + 0.3 * sn });
    }
    this.boats.forEach((b, i) => { b.position.y = -0.3 + 0.08 * Math.sin(t * 1.3 + i); b.rotation.z = 0.04 * Math.sin(t * 1.1 + i * 2); });
    this.water.forEach((w) => ((w.material as THREE.MeshLambertMaterial).map!.offset.x = t * 0.012));
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = set ?? "street";
    let A: MoodP;
    if (S === "street") A = mixMood(MOODS.winter, MOODS.flood, t > T.january ? seg(tauAt(t), 0, 3) * 0.7 + 0.3 * thickAt(t) : seg(tauAt(t), 0, 3) * 0.6);
    else A = MOODS[setMood(S, t)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = true;
    this.stars.visible = S === "memo";
    this.stars.position.copy(cam.position);
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "memo" ? 6 : 12, 120);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); GLOSS.uSky.value.copy(untone(A.hor)).multiplyScalar(0.9); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "street") this.updateStreet(t);
    if (S === "memo") this.updateMemo(t);
    if (S === "park") this.updatePark(t);
  }
}
const inT2 = (t: number, a: number, b: number) => t >= a && t < b;
void deg;
export { ease, lerp, eout };
