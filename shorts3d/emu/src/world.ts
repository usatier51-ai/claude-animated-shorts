// The sets of THE WAR AUSTRALIA LOST... TO BIRDS, side by side along x (one shown at a time):
//  FARM   - the wheatbelt of Western Australia, 1932: red earth, golden wheat (painted fields plus instanced clumps
//           near the camera), a weatherboard farmhouse with a windmill and a water tank, gum trees, wire fences and
//           the farm road; the army's sandbagged gun pit with a Lewis gun, the camp (tent, table, ammo crates), the
//           army truck (it rolls in, chases emus across a bumpy paddock, drives home). Muzzle flash, tracers and
//           spent cartridges, a jam's smoke, dust, a puff of feathers. The emus: 1600 instanced birds (on the
//           horizon, pouring over the ridge, grazing, scattering in groups) and 12 jointed heroes near the camera.
//  OFFICE - a government office in Perth: panelled walls, a map of Western Australia, a desk with a phone and a
//           rubber stamp, a ceiling fan.
// The Major's daydream (set "dream") plays on the farm's parade ground in a warm sepia mood. Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex, starTex } from "./paint";
import { Solids } from "./city";
import { Emu, EmuHerd, type EmuPose } from "./emu";
import { Bird } from "./animals";
import { T, GUN, FIELD, RIDGE, HOUSE, ROADZ, FENCEZ, CAMP, CHASE, PARADE, OFFICE, HOOK_END, truckAt, runnerX, firing, setMood, hrand, seg, ease, eout, clamp, lerp, inT, type Mood } from "./story";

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
const grassTex = (base = "#6f9a48", seed = 5) => {
  const S = 512, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 70, r() < 0.5 ? "rgba(60,90,30,0.35)" : "rgba(200,210,120,0.3)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.6;
  for (let i = 0; i < 1400; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(40,80,25,0.5)" : "rgba(150,190,80,0.45)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7); g.stroke(); }
  return tex(c);
};
const dirtTex = (base = "#9a7f5c", seed = 6, stones = 1) => {
  const S = 512, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 2, 15 + r() * 60, r() < 0.5 ? "rgba(70,50,30,0.25)" : "rgba(230,210,170,0.25)", "rgba(0,0,0,0)")); }
  for (let i = 0; i < 900 * stones; i++) { const x = r() * S, y = r() * S, v = 90 + r() * 90; g.fillStyle = `rgba(${v},${v - 8},${v - 20},0.8)`; g.beginPath(); g.ellipse(x, y, 1 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); g.fill(); }
  return tex(c);
};
const clapTex = (wall: string, shutter: string, seed: number, floors = 2, door = true) => {
  const W = 512, H = 256 * floors / 2 + 64, [c, g] = canvas(W, H), r = rng(seed);
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 8) { g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(0, y + 6, W, 2); g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(0, y, W, 1); }
  for (let i = 0; i < 12; i++) blob(g, r() * W, r() * H, 2, 30 + r() * 50, "rgba(90,80,60,0.07)", "rgba(0,0,0,0)");
  const fh = (H - 20) / floors;
  for (let f = 0; f < floors; f++) for (let k = 0; k < 4; k++) {
    if (f === floors - 1 && door && (k === 1 || k === 2)) continue;
    const x = 40 + k * 120, y = 24 + f * fh, w = 48, h = fh * 0.6;
    g.fillStyle = shutter; g.fillRect(x - 20, y, 16, h); g.fillRect(x + w + 4, y, 16, h);
    g.fillStyle = "#f4f0e4"; g.fillRect(x - 4, y - 6, w + 8, h + 12);
    g.fillStyle = "#33424e"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x, y, w, h * 0.3);
    g.fillStyle = "#f4f0e4"; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h / 2 - 2, w, 4);
  }
  if (door) { const y = 24 + (floors - 1) * fh; g.fillStyle = "#f4f0e4"; g.fillRect(212, y - 8, 88, H - y + 8); g.fillStyle = "#5a3424"; g.fillRect(222, y, 68, H - y); g.fillStyle = "rgba(255,230,180,0.4)"; g.fillRect(232, y + 8, 48, 24); }
  return tex(c);
};
const labelTex = (lines: [string, number][], w = 512, h = 256, bg = "#efe6d0", ink = "#2a2218") => {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = ink; g.textAlign = "center";
  let y = 0; const tot = lines.reduce((a, [, s]) => a + s * 1.25, 0); y = (h - tot) / 2;
  for (const [s, size] of lines) { g.font = `bold ${size}px Georgia, serif`; y += size; g.fillText(s, w / 2, y); y += size * 0.25; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ---------------- moods ----------------

// ---------------- more painted textures ----------------
const redDirtTex = (seed = 6) => dirtTex("#b46a42", seed, 0.6);
/** a golden wheat field seen from a distance: rows, wind-combed streaks, darker patches */
const wheatTex = (base = "#d9b25a", seed = 12, rows = true) => {
  const S = 512, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 70, r() < 0.5 ? "rgba(150,100,40,0.22)" : "rgba(255,236,170,0.3)", "rgba(0,0,0,0)", 1.8, 0.7)); }
  if (rows) for (let y = 0; y < S; y += 8) { g.fillStyle = "rgba(120,80,30,0.13)"; g.fillRect(0, y, S, 2); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 2200; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(140,95,35,0.4)" : "rgba(255,240,180,0.45)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 + r() * 3, y - 3 - r() * 5); g.stroke(); }
  return tex(c);
};
/** a clump of wheat stalks with heads, on transparent (alpha-tested, crossed quads) */
const stalkTex = () => {
  const W = 128, H = 256, [c, g] = canvas(W, H), r = rng(21);
  for (let i = 0; i < 26; i++) {
    const x0 = 20 + r() * 88, lean = (r() - 0.5) * 26, top = 30 + r() * 50, col = r() < 0.5 ? "#c89a44" : "#e2bc64";
    g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, H); g.quadraticCurveTo(x0 + lean * 0.3, (H + top) / 2, x0 + lean, top); g.stroke();
    g.fillStyle = r() < 0.5 ? "#d4a24a" : "#eec46a"; g.strokeStyle = "rgba(90,60,20,0.6)"; g.lineWidth = 1;
    g.beginPath(); g.ellipse(x0 + lean, top - 12, 4.5, 15, lean * 0.01, 0, 7); g.fill(); g.stroke();
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x0 + lean, top - 22 + k * 4); g.lineTo(x0 + lean + (k % 2 ? 6 : -6), top - 40 + k * 4); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const corrTex = (col = "#a9adb2", seed = 3) => {
  const S = 256, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 8) { g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x, 0, 3, S); g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x + 4, 0, 3, S); }
  for (let i = 0; i < 18; i++) blob(g, r() * S, r() * S, 2, 14 + r() * 30, "rgba(150,80,40,0.25)", "rgba(0,0,0,0)");
  return tex(c);
};
const panelTex = () => {
  const W = 512, H = 256, [c, g] = canvas(W, H), r = rng(41);
  g.fillStyle = "#7a4e2e"; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) { g.fillStyle = `rgba(${90 + r() * 30},${55 + r() * 15},${30},0.5)`; g.fillRect(x + 6, 10, 52, H - 20); g.strokeStyle = "rgba(40,22,10,0.6)"; g.lineWidth = 3; g.strokeRect(x + 6, 10, 52, H - 20); g.fillStyle = "rgba(255,220,170,0.12)"; g.fillRect(x + 8, 12, 48, 6); }
  for (let i = 0; i < 400; i++) { g.strokeStyle = "rgba(50,28,12,0.18)"; g.lineWidth = 1; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + 20 + r() * 30); g.stroke(); }
  return tex(c);
};
/** a map of Australia with Western Australia picked out and its wheatbelt hatched */
const mapTex = () => {
  const W = 768, H = 576, [c, g] = canvas(W, H);
  g.fillStyle = "#e9dcb8"; g.fillRect(0, 0, W, H); g.strokeStyle = "#5a4630"; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  g.fillStyle = "#c9dbe0"; g.fillRect(20, 70, W - 40, H - 90);
  const L: [number, number][] = [[113.6, -22], [114.2, -26.3], [115, -30], [115.7, -33.6], [115, -34.3], [117.9, -35.1], [123.5, -33.9], [126, -32.3], [129, -31.6], [131.2, -31.5], [134.2, -32.8], [135.6, -34.9], [137.8, -32.8], [137.9, -35.6], [139.6, -36.2], [140.9, -38], [144.9, -38.3], [146.4, -39.1], [150, -37.5], [150.2, -35.7], [151.3, -33.8], [153.1, -30.4], [153.6, -28.2], [153, -25.5], [150.8, -22.6], [149, -20.5], [146.3, -19], [145.3, -15], [143.5, -14], [142.5, -10.7], [141.6, -12.9], [141.5, -15], [140.8, -17.4], [139.3, -17.4], [137.8, -16.2], [135.9, -15], [135.5, -14], [136.8, -12.2], [134, -11.9], [132.6, -11.5], [131, -12.2], [129.6, -14.9], [128.1, -15.4], [126.8, -13.8], [125.2, -14.5], [123.6, -16.7], [122.2, -18], [121, -19.5], [118.8, -20.3], [116.7, -20.6], [114.6, -21.8]];
  const px = (lo: number, la: number): [number, number] => [40 + (lo - 112) * 16.5, 80 + (-10 - la) * 15.5];
  const path = () => { g.beginPath(); L.forEach(([lo, la], i) => { const [x, y] = px(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
  path(); g.fillStyle = "#e8d6a0"; g.fill();
  g.save(); path(); g.clip(); const [bx] = px(129, 0); g.fillStyle = "#e7a35a"; g.fillRect(0, 0, bx, H);
  g.strokeStyle = "rgba(150,90,20,0.6)"; g.lineWidth = 3; for (let k = -30; k < 30; k++) { const [x0, y0] = px(115.2, -29.5), [x1, y1] = px(119.8, -34); g.beginPath(); g.moveTo(x0 + k * 8, y0); g.lineTo(x0 + k * 8 + (y1 - y0) * 0.6, y1); g.stroke(); void x1; }
  g.restore();
  path(); g.strokeStyle = "#4a3a28"; g.lineWidth = 4; g.stroke();
  { const [x0, y0] = px(129, -14.9), [, y1] = px(129, -31.6); g.setLineDash([12, 8]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke(); g.setLineDash([]); }
  g.fillStyle = "#3a2a1a"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.fillText("AUSTRALIA", W / 2, 54);
  g.font = "bold 22px Georgia, serif"; const [wx, wy] = px(121, -25); g.fillText("WESTERN", wx, wy); g.fillText("AUSTRALIA", wx, wy + 26);
  const [ppx, ppy] = px(115.9, -31.95); g.beginPath(); g.arc(ppx, ppy, 7, 0, 7); g.fillStyle = "#b02a20"; g.fill(); g.font = "bold 18px Georgia, serif"; g.textAlign = "left"; g.fillText("PERTH", ppx + 10, ppy + 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null };
const MOODS: Record<Mood, MoodP> = {
  farm: { top: "#3a8ae6", hor: "#e6ecee", fog: "#e8dccb", sun: [0.5, 0.8, 0.45], sunCol: "#fff0d0", lit: [1.78, 1.64, 1.42], shade: [0.48, 0.48, 0.62], lift: [0.07, 0.07, 0.09], sat: 1.1, char: [1, 0.97, 0.93], glow: 0.7, near: 160, far: 1100, bg: null },
  office: { top: "#2a2018", hor: "#3a2c20", fog: "#2a2018", sun: [0.6, 0.7, 0.45], sunCol: "#ffe6c0", lit: [1.6, 1.46, 1.24], shade: [0.42, 0.38, 0.4], lift: [0.06, 0.05, 0.05], sat: 1.05, char: [1, 0.96, 0.9], glow: 0, near: 30, far: 90, bg: "#2a1f17" },
  dream: { top: "#d9a86a", hor: "#f6e2bc", fog: "#f0d8b0", sun: [0.4, 0.7, 0.55], sunCol: "#ffe0b0", lit: [1.7, 1.5, 1.2], shade: [0.55, 0.45, 0.42], lift: [0.1, 0.08, 0.06], sat: 0.8, char: [1, 0.95, 0.86], glow: 1.0, near: 60, far: 400, bg: null },
};

/** a eucalypt: a pale forked trunk and a few open olive clumps */
function gum(sol: Solids, x: number, z: number, h: number, r: () => number) {
  sol.cyl(0.16 * h / 9, 0.3 * h / 9, h * 0.55, "#d8d0c0", x, h * 0.275, z, 7);
  for (let k = 0; k < 3; k++) {
    const a = r() * Math.PI * 2, L = h * (0.25 + r() * 0.15), bx = x + Math.cos(a) * L * 0.5, bz = z + Math.sin(a) * L * 0.5;
    const g = new THREE.CylinderGeometry(0.06 * h / 9, 0.12 * h / 9, L, 5); g.rotateZ(0.6); g.rotateY(-a); sol.add(g, "#cfc6b4", (x + bx) / 2, h * 0.6, (z + bz) / 2);
    sol.ball(h * (0.16 + r() * 0.07), ["#6f7f4a", "#7a8a52", "#5f6f40"][k], bx, h * (0.72 + r() * 0.15), bz, 1, 0.6);
  }
}
/** a squat saltbush / scrub ball */
const scrub = (sol: Solids, x: number, z: number, s: number, col = "#7a8460") => sol.ball(s, col, x, s * 0.4, z, 1, 0.6);

/** a Lewis light machine gun, ~1.25 m: finned barrel shroud, receiver, pan magazine on top, butt, bipod. Points +z. */
export function lewisGun() {
  const g = new THREE.Group(), steel = lam({ color: "#3c4044" }), dark = lam({ color: "#24272a" }), wood = lam({ color: "#7a4e2c" });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 14), steel); sh.rotation.x = Math.PI / 2; sh.position.z = 0.38; g.add(sh);
  for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 4, 14), dark); f.position.z = 0.12 + k * 0.08; g.add(f); }
  const mz = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.12, 10), dark); mz.rotation.x = Math.PI / 2; mz.position.z = 0.74; g.add(mz);
  const rc = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.34), steel); rc.position.z = -0.08; g.add(rc);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 20), dark); pan.position.set(0, 0.07, -0.04); g.add(pan);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), steel); hub.position.set(0, 0.08, -0.04); g.add(hub);
  const bt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.34), wood); bt.position.set(0, -0.03, -0.42); bt.rotation.x = -0.12; g.add(bt);
  const gr = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.05), wood); gr.position.set(0, -0.09, -0.16); gr.rotation.x = 0.3; g.add(gr);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), dark); leg.position.set(sx * 0.07, -0.16, 0.5); leg.rotation.z = sx * 0.35; leg.rotation.x = 0.25; g.add(leg); }
  const muzzle = new THREE.Object3D(); muzzle.position.z = 0.82; muzzle.name = "muzzle"; g.add(muzzle);
  const port = new THREE.Object3D(); port.position.set(0.05, 0.0, -0.05); port.name = "port"; g.add(port);
  shadows(g); return g;
}

type HeroCfg = { pos: THREE.Vector3; yaw: number; pose: EmuPose; hat?: boolean } | null;
const NH = 1600;
const HERD = [...Array(NH)].map((_, i) => {
  let hx = (hrand(i, 1) - 0.5) * 170, hz = -14 - hrand(i, 2) * 125;
  if (Math.hypot(hx - 2, hz + 34) < 7) hx += hx > 2 ? 7 : -7;           // keep clear of the close-up spot
  const g = Math.floor(hrand(i, 5) * 14), dir = (g / 14) * Math.PI * 2 + (hrand(g, 9) - 0.5) * 0.3;
  return { hx, hz, g, dir, ts: T.shooting + 0.1 + hrand(i, 6) * 0.5, ta: T.then - 0.1 + hrand(i, 4) * 1.6, sc: 0.9 + hrand(i, 7) * 0.2, h0: hrand(i, 8) * Math.PI * 2 };
});
/** one herd bird at time t: position, heading, gait (or null when it isn't on screen in this part of the story) */
function herdAt(i: number, t: number): { x: number; z: number; h: number; sp: number; ph: number; gr: number } | null {
  const b = HERD[i];
  if (t < T.then - 0.1) {          // the hook: far off on the horizon, a moving mass in the dust
    if (i % 3) return null;
    const x = ((hrand(i, 1) * 320 + 10 * t) % 320) - 160, z = -80 - hrand(i, 2) * 60;
    return { x, z, h: Math.PI / 2, sp: 2.5, ph: t * 10 + i, gr: 0 };
  }
  if (t < T.eating - 0.1) {        // pouring over the ridge toward the wheat
    const s = t - b.ta; if (s < 0) return null;
    const z = Math.min(b.hz, -125 + 16 * s);
    const run = z < b.hz - 0.5;
    return { x: b.hx * (1.15 - 0.15 * clamp(s / 4)), z, h: (hrand(i, 3) - 0.5) * 0.3, sp: run ? 2.6 : 0.3, ph: t * 10 + i, gr: run ? 0 : 0.7 };
  }
  const graze = (tt: number) => {
    const x = b.hx + 0.7 * Math.sin(tt * 0.25 + i), z = b.hz + 0.6 * Math.cos(tt * 0.21 + i * 1.7);
    const gr = clamp((Math.sin(tt * 0.8 + i * 2.3) + 0.3) * 2.5);
    return { x, z, h: b.h0 + 0.4 * Math.sin(tt * 0.3 + i), sp: 0.25 * (1 - gr), ph: tt * 3 + i, gr };
  };
  if (t < b.ts) {                  // grazing (heads pop up all at once on "Everything.")
    const s = graze(t), alert = T.everything + 0.1 + hrand(i, 10) * 0.3;
    if (t > alert) s.gr *= 1 - clamp((t - alert) / 0.15);
    return s;
  }
  if (t < T.so - 0.1) {            // scatter: they bunch into small groups and run off in every direction
    const pos = (tt: number) => {
      const s = Math.max(0, tt - b.ts), near = Math.hypot(b.hx - FIELD.x, b.hz - FIELD.z) < 34;
      const ox = Math.sin(b.dir), oz = Math.cos(b.dir);
      if (!near) { const d = 7 * Math.max(0, s - 0.1); const rx = b.hx - FIELD.x, rz = b.hz - FIELD.z, L = Math.hypot(rx, rz) || 1; return [b.hx + rx / L * d, b.hz + rz / L * d]; }
      // bunch up into a small group, then the group bolts away from the guns in its own direction
      const k = ease(Math.min(1, s / 1.4)), R = 5 + hrand(b.g, 13) * 4;
      const gx = FIELD.x + ox * R + (hrand(i, 11) - 0.5) * 3.2, gz = FIELD.z + oz * R + (hrand(i, 12) - 0.5) * 3.2;
      const d = 3.4 * Math.max(0, s - 1.1) ** 1.15;
      return [lerp(b.hx, gx, k) + ox * d, lerp(b.hz, gz, k) + oz * d];
    };
    const [x, z] = pos(t), [x0, z0] = pos(t - 0.05);
    return { x, z, h: Math.atan2(x - x0, z - z0), sp: 3, ph: t * 11 + i, gr: 0 };
  }
  if (t < T.month - 0.1) return null;
  return graze(t);                 // they came back: grazing again, for good
}

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh; stars: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { farm: new THREE.Group(), office: new THREE.Group() };
  herd = new EmuHerd(NH); heroes: Emu[] = [];
  wheat!: THREE.InstancedMesh; wheatPos: { x: number; z: number; s: number; r: number; flat: number }[] = [];
  gun!: THREE.Group; truck!: THREE.Group; truckGun!: THREE.Group; truckWheels: THREE.Group[] = [];
  flashes: { s: THREE.Sprite; l: THREE.PointLight }[] = []; tracers!: THREE.InstancedMesh; casings!: THREE.InstancedMesh; pile!: THREE.InstancedMesh;
  smoke: THREE.Sprite[] = []; dust: THREE.Sprite[] = []; kicks: THREE.Sprite[] = []; feathers!: THREE.InstancedMesh;
  fencePost!: THREE.Group; fenceWires!: THREE.LineSegments; windmill!: THREE.Group; birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  stamp!: THREE.Group; stampMark!: THREE.Mesh; fan!: THREE.Group;
  pitHat!: THREE.Group;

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
    this.stars.layers.set(NOINK); this.stars.visible = false; Rt.add(this.stars);
    this.buildFarm(this.sets.farm); this.buildOffice(this.sets.office);
  }

  // ======================= THE WHEATBELT, 1932 =======================
  buildFarm(G: THREE.Group) {
    const sol = new Solids(), r = rng(11);
    const dt = redDirtTex(); dt.repeat.set(220, 220);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), lam({ map: dt })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; G.add(gnd);
    // fields: the big wheat field the emus raid, and a patchwork of wheat, stubble and fallow around it
    const field = (x0: number, x1: number, z0: number, z1: number, tx: THREE.Texture, y = 0.02) => {
      const t = tx.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / 14, (z1 - z0) / 14);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), lam({ map: t })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; G.add(m);
    };
    const wA = wheatTex(), wB = wheatTex("#cfa84e", 13), stub = wheatTex("#c8a878", 14, true), fal = dirtTex("#a8603c", 15, 0.4);
    field(-95, 95, -140, 3, wA);
    for (let i = 0; i < 26; i++) { const x0 = -520 + (i % 7) * 150 + r() * 20, z0 = -560 + Math.floor(i / 7) * 160 + r() * 20; if (x0 > -120 && x0 < 120 && z0 > -200 && z0 < 140) continue; field(x0, x0 + 120 + r() * 20, z0, z0 + 130, [wA, wB, stub, fal][i % 4], 0.015); }
    field(110, 240, -60, 60, wB); field(-260, -110, -40, 22, stub); field(-260, -110, 46, 160, wB);
    // the ridge the emus pour over: a long low rise of scrubby red earth across the far end of the field
    const rg = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16), lam({ map: (() => { const t = redDirtTex(7); t.repeat.set(60, 4); return t; })(), color: "#e8d0b8" })); rg.scale.set(520, 7, 30); rg.position.set(0, -0.5, RIDGE - 26); rg.receiveShadow = true; G.add(rg);
    for (let i = 0; i < 160; i++) scrub(sol, (r() - 0.5) * 900, RIDGE - 40 - r() * 400, 1.2 + r() * 2.5, r() < 0.5 ? "#7a8460" : "#8a8a62");
    // the farm road and the wire fence along the field side
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(1400, 6), lam({ map: (() => { const t = dirtTex("#c88a5a", 16, 1); t.repeat.set(200, 1); return t; })() })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.03, ROADZ); rd.receiveShadow = true; G.add(rd);
    const wires: number[] = [];
    for (let x = -120; x <= 120; x += 3) { sol.box(0.1, 1.2, 0.1, "#8a6a48", x, 0.6, FENCEZ); if (x < 120) for (const y of [0.45, 0.8, 1.1]) wires.push(x, y, FENCEZ, x + 3, y, FENCEZ); }
    // the field fence in the close-up (one post gets kicked over)
    for (let x = -12; x <= 14; x += 2.6) { if (Math.abs(x - 2.6) < 0.1) continue; sol.box(0.08, 1.1, 0.08, "#8a6a48", x, 0.55, -30.6); }
    for (let x = -12; x < 14; x += 2.6) for (const y of [0.4, 0.75]) wires.push(x, y, -30.6, x + 2.6, y, -30.6);
    this.fenceWires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: "#5a5a5a" })); this.fenceWires.layers.set(NOINK); G.add(this.fenceWires);
    this.fencePost = new THREE.Group(); { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), lam({ color: "#8a6a48" })); p.position.y = 0.55; this.fencePost.add(p); } this.fencePost.position.set(2.6, 0, -30.6); shadows(this.fencePost); G.add(this.fencePost);
    // the homestead: weatherboard house, corrugated-iron roof and verandah, a rainwater tank, a windmill and a shed
    const H = HOUSE, roofM = lam({ map: corrTex("#b4473a", 4) }), ironM = lam({ map: corrTex("#a9adb2", 5) });
    const house = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 7), [lam({ color: "#efe6cf" }), lam({ color: "#efe6cf" }), lam({ color: "#efe6cf" }), lam({ color: "#efe6cf" }), lam({ map: clapTex("#efe6cf", "#3f6a4a", 7, 1, true) }), lam({ color: "#efe6cf" })]);
    house.position.set(H.x, 1.6, H.z - 2); shadows(house); G.add(house);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.2, 2.6, 4, 1), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1.0, 1, 0.72); roof.position.set(H.x, 4.5, H.z - 2); shadows(roof); G.add(roof);
    const ver = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 2.6), roofM); ver.position.set(H.x, 2.75, H.z + 2.6); ver.rotation.x = 0.12; shadows(ver); G.add(ver);
    for (let k = 0; k < 5; k++) sol.box(0.14, 2.7, 0.14, "#efe6cf", H.x - 5 + k * 2.5, 1.35, H.z + 3.8);
    sol.box(11, 0.25, 2.8, "#9a7a58", H.x, 0.12, H.z + 2.6);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 20), ironM); tank.position.set(H.x + 6.6, 1.2, H.z - 3); shadows(tank); G.add(tank);
    sol.add(new THREE.ConeGeometry(1.4, 0.5, 20), "#a9adb2", H.x + 6.6, 2.65, H.z - 3);
    const shed = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 5), ironM); shed.position.set(H.x - 12, 1.5, H.z - 6); shadows(shed); G.add(shed);
    sol.box(7.6, 0.15, 5.8, "#9a9ea4", H.x - 12, 3.1, H.z - 6);
    // windmill: a lattice tower, a fan of blades that turns, a tail vane
    { const wx = H.x + 9, wz = H.z + 6;
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.CylinderGeometry(0.04, 0.05, 9.2, 5); lg.rotateZ(-dx * 0.1); lg.rotateX(dz * 0.1); sol.add(lg, "#7a7e84", wx + dx * 0.45, 4.6, wz + dz * 0.45); }
      for (let k = 1; k < 5; k++) { const w = 1.0 - k * 0.17; sol.box(w * 2, 0.05, 0.05, "#7a7e84", wx, k * 2, wz + w); sol.box(w * 2, 0.05, 0.05, "#7a7e84", wx, k * 2, wz - w); sol.box(0.05, 0.05, w * 2, "#7a7e84", wx + w, k * 2, wz); sol.box(0.05, 0.05, w * 2, "#7a7e84", wx - w, k * 2, wz); }
      this.windmill = new THREE.Group(); this.windmill.position.set(wx, 9.3, wz + 0.4); G.add(this.windmill);
      const bm = lam({ color: "#c8ccd0" });
      for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.02), bm); b.position.set(Math.cos((k / 14) * Math.PI * 2) * 0.85, Math.sin((k / 14) * Math.PI * 2) * 0.85, 0); b.rotation.z = (k / 14) * Math.PI * 2 - Math.PI / 2; b.rotation.y = 0.35; this.windmill.add(b); }
      this.windmill.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10).rotateX(Math.PI / 2), lam({ color: "#5a5e64" })));
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.8, 1.4), bm); vane.position.set(wx, 9.3, wz - 1.1); G.add(vane); shadows(this.windmill);
    }
    // gum trees and scrub around the farm, a line of trees along the road
    for (let i = 0; i < 30; i++) { const x = -140 + i * 9.5 + r() * 4; if (Math.abs(x - 14) < 8 || Math.abs(x - 4) < 6) continue; gum(sol, x, ROADZ + 6 + r() * 5, 8 + r() * 6, r); }
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 900, z = 60 + r() * 400; if (Math.abs(x - PARADE.x) < 25 && z < 110) continue; if (x > 40 && z > 70 && z < 140) continue; gum(sol, x, z, 9 + r() * 7, r); }
    for (let i = 0; i < 26; i++) gum(sol, H.x - 30 + r() * 25, H.z - 10 + r() * 30, 8 + r() * 6, r);
    for (let i = 0; i < 70; i++) scrub(sol, 130 + r() * 300, -160 + r() * 360, 0.8 + r() * 1.6);
    // the gun pit: a horseshoe of sandbags open at the back, the Lewis gun on its bipod over the front
    const bagM = lam({ color: "#c8b48a" });
    for (let row = 0; row < 3; row++) for (let k = 0; k < 13; k++) {
      const a = -Math.PI * 0.85 + (k / 12) * Math.PI * 1.7 + (row % 2) * 0.06, R = 1.7 - row * 0.05;
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 8), bagM); b.rotation.z = Math.PI / 2; b.rotation.y = -a + Math.PI / 2;
      b.position.set(GUN.x + Math.sin(a) * R, 0.17 + row * 0.2, GUN.z - Math.cos(a) * R); b.scale.set(1, 0.8, 1); shadows(b); G.add(b);
    }
    this.gun = lewisGun(); this.gun.position.set(GUN.x, 0.82, GUN.z - 1.25); this.gun.rotation.y = Math.PI; this.gun.rotation.x = 0.04; G.add(this.gun);
    for (let k = 0; k < 4; k++) sol.box(0.5, 0.3, 0.28, "#5a6a3a", GUN.x - 1.0 + (k % 2) * 0.55, 0.15 + Math.floor(k / 2) * 0.3, GUN.z + 0.9);
    for (let k = 0; k < 3; k++) sol.cyl(0.13, 0.13, 0.045, "#24272a", GUN.x + 0.9 + k * 0.05, 0.03 + k * 0.05, GUN.z + 0.5, 16);
    // the camp: a bell tent, a table and stool, ammunition crates
    sol.add(new THREE.ConeGeometry(2.4, 3.2, 14), "#d8ccae", CAMP.x - 3, 1.6, CAMP.z - 3);
    sol.cyl(0.05, 0.05, 3.6, "#6a5038", CAMP.x - 3, 1.8, CAMP.z - 3, 5);
    sol.box(1.4, 0.06, 0.8, "#8a6a48", CAMP.x, 0.78, CAMP.z); for (const [dx, dz] of [[-0.6, -0.33], [0.6, -0.33], [-0.6, 0.33], [0.6, 0.33]]) sol.box(0.05, 0.76, 0.05, "#6a5038", CAMP.x + dx, 0.38, CAMP.z + dz);
    sol.box(0.4, 0.42, 0.35, "#6a5038", CAMP.x, 0.21, CAMP.z - 0.75);
    sol.box(0.5, 0.02, 0.35, "#f2ead6", CAMP.x + 0.1, 0.82, CAMP.z + 0.05); sol.box(0.08, 0.1, 0.08, "#2a3a6a", CAMP.x + 0.45, 0.86, CAMP.z - 0.1);
    for (let k = 0; k < 6; k++) sol.box(0.6, 0.32, 0.34, "#5a6a3a", CAMP.x + 2 + (k % 3) * 0.62, 0.16 + Math.floor(k / 3) * 0.32, CAMP.z - 1.4);
    // the chase paddock: rough stubble with bumps and ruts
    { const t = wheatTex("#c8a070", 18, false); t.repeat.set(30, 8); const pd = new THREE.Mesh(new THREE.PlaneGeometry(520, 70), lam({ map: t })); pd.rotation.x = -Math.PI / 2; pd.position.set(300, 0.025, CHASE.z); pd.receiveShadow = true; G.add(pd);
      for (let i = 0; i < 260; i++) sol.ball(0.4 + r() * 0.9, r() < 0.5 ? "#b47a4a" : "#a8703f", 50 + r() * 500, -0.25, CHASE.z - 30 + r() * 60, 1, 0.35);
      for (let i = 0; i < 60; i++) scrub(sol, 50 + r() * 500, CHASE.z + (r() < 0.5 ? -1 : 1) * (12 + r() * 25), 0.6 + r() * 1.2); }
    const solM = sol.mesh(); shadows(solM); G.add(solM);
    // wheat clumps where the camera comes close (alpha-tested crossed quads, swaying)
    { const st = stalkTex(); const q1 = new THREE.PlaneGeometry(0.7, 1.05); q1.translate(0, 0.52, 0); const q2 = q1.clone().rotateY(Math.PI / 3), q3 = q1.clone().rotateY(-Math.PI / 3);
      const geo = (() => { const g = new THREE.BufferGeometry(); const ps: THREE.BufferGeometry[] = [q1, q2, q3]; const pos: number[] = [], uv: number[] = [], nrm: number[] = []; for (const p of ps) { const n = p.toNonIndexed(); pos.push(...(n.attributes.position.array as any)); uv.push(...(n.attributes.uv.array as any)); for (let i = 0; i < n.attributes.position.count; i++) nrm.push(0, 1, 0); } g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); return g; })();
      const clear = [[5.3, -27.6, 3.4], [6.3, -18.8, 1.6], [-2.4, -3.0, 2.4], [0, 4, 9]];
      const add = (cx: number, cz: number, w: number, d: number, n: number) => { for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * w, z = cz + (r() - 0.5) * d; if (clear.some(([a, b, R]) => Math.hypot(x - a, z - b) < R)) continue; this.wheatPos.push({ x, z, s: 0.8 + r() * 0.4, r: r() * 6.28, flat: 0 }); } };
      add(2, -35, 22, 14, 600);          // the raid close-up
      add(6, -20, 10, 8, 260);           // the "Birds." close-up
      add(-4, -8, 14, 12, 420);          // the farmer at the edge of the field
      add(0, 0, 60, 5, 700);             // along the near edge of the field, in front of the gun pit
      add(4, 22, 18, 10, 380);           // the strip behind the road fence where the emus graze
      this.wheat = new THREE.InstancedMesh(geo, lam({ map: st, alphaTest: 0.5, side: THREE.DoubleSide, transparent: false }), this.wheatPos.length);
      this.wheat.layers.set(NOINK); this.wheat.receiveShadow = true; this.wheat.castShadow = false; this.wheat.frustumCulled = false; G.add(this.wheat);
      // the strip behind the fence: painted wheat under it
      field(-5, 13, 17, 27.5, wB, 0.025);
    }
    // the army truck: a 1930s cab-over-bonnet truck, flat tray, a Lewis gun on a post in the back (faces +z)
    this.truck = new THREE.Group(); G.add(this.truck);
    { const T0 = this.truck, olive = lam({ color: "#5a6a42" }), dk = lam({ color: "#2e3224" }), tyre = lam({ color: "#1e1e1e" }), chrome = lam({ color: "#c8ccd0" }), glass = lam({ color: "#9ab8c8" });
      const body = new THREE.Group(); body.name = "body"; T0.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.2), olive); cab.position.set(0, 1.5, 0.9); body.add(cab);
      const roofC = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.35), dk); roofC.position.set(0, 2.15, 0.9); body.add(roofC);
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.55), glass); ws.position.set(0, 1.78, 1.51); body.add(ws);
      for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), glass); sw.position.set(sx * 0.86, 1.78, 0.95); sw.rotation.y = sx * Math.PI / 2; body.add(sw); }
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.8, 1.4), olive); hood.position.set(0, 1.3, 2.2); body.add(hood);
      const grill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 0.06), dk); grill.position.set(0, 1.3, 2.92); body.add(grill);
      for (const sx of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12).rotateX(Math.PI / 2), chrome); hl.position.set(sx * 0.68, 1.55, 2.8); body.add(hl);
        const fd = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 14, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), olive); fd.position.set(sx * 0.82, 0.62, 2.2); body.add(fd);
        const fr = fd.clone(); fr.position.z = -1.5; body.add(fr); }
      const tray = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 2.9), lam({ color: "#7a5a3a" })); tray.position.set(0, 1.0, -1.15); body.add(tray);
      for (const sx of [-1, 1]) { const sb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 2.9), lam({ color: "#6a4a2e" })); sb.position.set(sx * 0.98, 1.26, -1.15); body.add(sb); }
      const tb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 0.06), lam({ color: "#6a4a2e" })); tb.position.set(0, 1.26, -2.58); body.add(tb);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 5.2), dk); chassis.position.set(0, 0.78, 0.4); body.add(chassis);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 8), dk); post.position.set(0, 1.55, -0.9); body.add(post);
      this.truckGun = lewisGun(); this.truckGun.position.set(0, 2.1, -0.9); body.add(this.truckGun);
      for (const [x, z] of [[-0.85, 2.2], [0.85, 2.2], [-0.85, -1.5], [0.85, -1.5]]) {
        const w = new THREE.Group(); w.position.set(x, 0.45, z); T0.add(w);
        const ty = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 20), tyre); ty.rotation.y = Math.PI / 2; w.add(ty);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 12).rotateZ(Math.PI / 2), olive); w.add(hub);
        for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), dk); sp.rotation.x = (k / 6) * Math.PI; sp.position.x = x > 0 ? 0.09 : -0.09; w.add(sp); }
        this.truckWheels.push(w);
      }
      shadows(T0);
    }
    // gunfire: muzzle flashes (sprite + light), tracers, spent cartridges flying, a heap of them later
    for (let k = 0; k < 2; k++) { const s = glowSprite("#ffc860", 0.9); const l = new THREE.PointLight("#ffb050", 0, 8, 1.5); G.add(s, l); this.flashes.push({ s, l }); }
    this.tracers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 4).rotateX(Math.PI / 2), basic({ color: "#ffe0a0" }), 24); this.tracers.layers.set(NOINK); this.tracers.frustumCulled = false; G.add(this.tracers);
    const brass = lam({ color: "#d4a640", emissive: new THREE.Color("#3a2a08") });
    this.casings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), brass, 60); this.casings.castShadow = true; this.casings.frustumCulled = false; G.add(this.casings);
    this.pile = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), brass, 1400); this.pile.frustumCulled = false; G.add(this.pile);
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < 1400; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.8, h = Math.max(0, 0.55 * (1 - d / 0.8)) * Math.sqrt(r()); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); M.compose(new THREE.Vector3(GUN.x + 0.1 + Math.cos(a) * d, 0.01 + h, GUN.z - 0.15 + Math.sin(a) * d * 0.8), q, new THREE.Vector3(1, 1, 1)); this.pile.setMatrixAt(i, M); } }
    // the jammed gun's smoke, dust behind runners, dirt kicked up by bullets, a puff of feathers
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#9a9a96", transparent: true, depthWrite: false, opacity: 0 })); s.layers.set(NOINK); G.add(s); this.smoke.push(s); }
    for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#c89a72", transparent: true, depthWrite: false, opacity: 0 })); s.layers.set(NOINK); G.add(s); this.dust.push(s); }
    for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#b87a4e", transparent: true, depthWrite: false, opacity: 0 })); s.layers.set(NOINK); G.add(s); this.kicks.push(s); }
    { const fg = new THREE.PlaneGeometry(0.05, 0.16); this.feathers = new THREE.InstancedMesh(fg, lam({ color: "#6a5440", side: THREE.DoubleSide }), 40); this.feathers.frustumCulled = false; this.feathers.layers.set(NOINK); G.add(this.feathers); }
    // the emus
    G.add(this.herd.bodies, this.herd.legs);
    for (let k = 0; k < 12; k++) { const e = new Emu(k + 1, { hat: true }); e.hat!.visible = false; shadows(e.root); G.add(e.root); this.heroes.push(e); }
    // a slouch hat left on the sandbags; magpies wheeling overhead
    for (let i = 0; i < 4; i++) { const b = new Bird("pigeon", 40 + i); (b.body.material as THREE.MeshLambertMaterial).color.set("#2a2a2a"); b.root.scale.setScalar(2); G.add(b.root); this.birds.push({ b, cx: -20 + i * 12, cz: -20 + (i % 2) * 15, R: 14 + i * 3, h: 18 + i * 2, w: 0.25 + 0.05 * i }); }
  }

  hero(k: number, c: HeroCfg, t: number) {
    const e = this.heroes[k];
    e.root.visible = !!c;
    if (!c) return;
    e.root.position.copy(c.pos); e.root.rotation.y = c.yaw;
    e.hat!.visible = !!c.hat;
    e.update(t, c.pose);
  }

  /** where each of the 12 hero emus is, and what it is doing, shot by shot */
  heroesAt(t: number): HeroCfg[] {
    const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
    const out: HeroCfg[] = Array(12).fill(null);
    const runPh = (d: number) => (d / 3.0) * Math.PI * 2;
    if (t < HOOK_END) {
      // emus streaking across the line of fire at different depths
      const RUN: [number, number, number, number][] = [[GUN.z - 6.5, 0.9, 7, -1], [GUN.z - 12, 1.55, 8, 1], [GUN.z - 18, 2.2, 8, -1], [GUN.z - 5, 2.85, 7, 1]];
      RUN.forEach(([z, tc, v, dir], k) => { const x = -1.1 + dir * v * (t - tc); if (Math.abs(x) < 18) out[k] = { pos: V(x, z), yaw: dir * Math.PI / 2, pose: { speed: 3, phase: runPh(Math.abs(x)) + k, look: k === 0 ? 0.5 : 0 } }; });
    } else if (t < T.lost - 0.1) {
    } else if (t < T.birds - 0.1) {
      const x = -3.5 + 1.1 * (t - T.lost); out[0] = { pos: V(x, GUN.z + 5), yaw: Math.PI / 2, pose: { speed: 0.8, phase: x * 4, look: -0.6 } };
    } else if (t < T.after - 0.1) {
      const up = ease(seg(t, T.birds - 0.15, T.birds + 0.25));
      out[0] = { pos: V(6, -20), yaw: 0, pose: { graze: 1 - up, up, tilt: 0.22 * ease(seg(t, T.birds + 0.4, T.birds + 0.7)), blink: inT(t, T.birds + 0.75, T.birds + 0.9) ? 1 : 0, look: 0.05 * Math.sin(t * 3) } };
    } else if (t < T.eating - 0.1) {
    } else if (t < T.farmers - 0.1) {
      out[0] = { pos: V(1.2, -33.6), yaw: 0.4, pose: { graze: 1, peck: t * 8 } };
      out[1] = { pos: V(-0.8, -35.4), yaw: -0.7, pose: { graze: 1, peck: t * 7 + 1 } };
      out[2] = { pos: V(3.2, -36.2), yaw: 0.2, pose: { graze: clamp((Math.sin(t * 1.4) + 0.5) * 2), peck: t * 9 } };
      out[3] = { pos: V(-2.6, -37.5 + 0.8 * (t - T.eating)), yaw: 0.1, pose: { speed: 0.8, phase: t * 6, graze: 0.3 } };
      // the one that walks through the fence
      const s = t - (T.trampling - 0.4), z = -33 + 1.1 * Math.max(0, s);
      out[4] = { pos: V(2.5, Math.min(z, -28.8)), yaw: 0, pose: { speed: s > 0 && z < -28.8 ? 0.9 : 0, phase: t * 6.5, look: z >= -28.8 ? 0.4 : 0, tilt: z >= -28.8 ? 0.2 : 0 } };
    } else if (t < T.inNov - 0.1) {
    } else if (t < T.everything - 0.1) {
      const up = ease(seg(t, T.wrong - 0.1, T.wrong + 0.2));
      out[0] = { pos: V(3.3, 26.4), yaw: 0.1, pose: { graze: 1 - up, up, peck: t * 8, tilt: 0.25 * ease(seg(t, T.wrong + 0.3, T.wrong + 0.6)), blink: inT(t, T.wrong + 0.7, T.wrong + 0.85) ? 1 : 0 } };
      out[1] = { pos: V(6.8, 22.2), yaw: -0.9, pose: { graze: 1, peck: t * 7 } };
      out[2] = { pos: V(9.6, 23.8), yaw: 2.4, pose: { graze: clamp((Math.sin(t * 1.1) + 0.4) * 2), peck: t * 9 } };
      out[3] = { pos: V(0.4, 21.4), yaw: 1.2, pose: { graze: 1, peck: t * 8.5 } };
    } else if (t < T.split - 0.3) {
      const P0 = [[-3, -4], [2.5, -6], [-1, -9.5], [4.2, -11], [-5, -12]];
      P0.forEach(([x, z], k) => {
        const up = ease(seg(t, T.everything + 0.05 + k * 0.05, T.everything + 0.2 + k * 0.05));
        const s = t - (T.shooting + 0.08 + k * 0.07), d = s > 0 ? 6 * s * s + 4 * s : 0;
        out[k] = { pos: V(x + (k % 2 ? 1 : -1) * d * 0.25, z - d), yaw: s > 0 ? Math.PI + (k % 2 ? -0.25 : 0.25) : (k * 1.3) % 6, pose: s > 0 ? { speed: Math.min(3, 1 + s * 4), phase: runPh(d) + k } : { graze: 1 - up, up, peck: t * 8 + k } };
      });
    } else if (t < T.so - 0.1) {
    } else if (t < T.even - 0.1) {
      const tr = truckAt(t), pull = t > T.emus3 - 0.2 ? 3.5 * Math.pow(t - (T.emus3 - 0.2), 1.6) : 0;
      for (let k = 0; k < 6; k++) { const x = tr.pos.x + 7 + k * 2.2 + pull * (1 + 0.2 * k), z = CHASE.z + [-1.5, 1.6, 0, -2.6, 2.4, -0.4][k]; out[k] = { pos: V(x, z), yaw: Math.PI / 2 + 0.05 * Math.sin(t * 2 + k), pose: { speed: 3, phase: runPh(x) + k * 1.7, look: k === 0 && t > T.faster ? -1.0 : 0 } }; }
    } else if (t < T.theMajor - 0.1) {
      const x = runnerX(t), hit = t - T.hit;
      const shake = hit > 0 && hit < 0.9 ? 1 - hit / 0.9 : 0;
      out[0] = { pos: V(x, CHASE.z), yaw: Math.PI / 2, pose: { speed: hit > 0 && hit < 0.6 ? 1.6 : 3, phase: runPh(x), shake, look: t > T.keep - 0.1 ? -1.0 * ease(seg(t, T.keep - 0.1, T.keep + 0.2)) : 0, tilt: t > T.keep ? 0.2 : 0, blink: inT(t, T.keep + 0.5, T.keep + 0.65) ? 1 : 0 } };
      out[1] = { pos: V(x + 6, CHASE.z - 2.2), yaw: Math.PI / 2, pose: { speed: 3, phase: runPh(x + 6) + 2 } };
      out[2] = { pos: V(x + 10, CHASE.z + 1.8), yaw: Math.PI / 2, pose: { speed: 3, phase: runPh(x + 10) + 4 } };
    } else if (t < T.face - 0.5) {
      const up = ease(seg(t, T.take - 0.1, T.take + 0.2));
      out[0] = { pos: V(CAMP.x - 1.6, CAMP.z - 1.4), yaw: 0.5, pose: { graze: 0.9 * (1 - up), up, peck: t * 8, look: 0.3 * up, tilt: 0.2 * up } };
    } else if (t < T.month - 0.1) {
      for (let k = 0; k < 9; k++) { const c = k % 3, row = Math.floor(k / 3), z = PARADE.z - 3 - row * 1.9 + 0.9 * (t - (T.face - 0.5));
        out[k] = { pos: V(PARADE.x + (c - 1) * 1.6, z), yaw: 0, hat: true, pose: { speed: 1.1, phase: t * 7.5, up: 1, lean: -0.08 } }; }
    } else if (t < T.soldiersSent - 0.1) {
      out[0] = { pos: V(-2.2 + 0.5 * (t - T.month), GUN.z - 2.6), yaw: 1.4, pose: { graze: clamp((Math.sin(t * 1.3) + 0.3) * 2), peck: t * 8, speed: 0.4, phase: t * 3 } };
    } else if (t < T.stayed - 0.1) {
      const tx = truckAt(t).pos.x;
      for (let k = 0; k < 7; k++) { const x = 1 + k * 1.7, z = FENCEZ - 0.9; out[k] = { pos: V(x, z), yaw: 0.05 * (k - 3), pose: { up: 1, look: clamp(Math.atan2(tx - x, ROADZ - z) * 0.9, -1.2, 1.2), tilt: 0.12 * Math.sin(k), blink: inT(t, T.sentHome + 0.2 + k * 0.05, T.sentHome + 0.35 + k * 0.05) ? 1 : 0 } }; }
    } else {
      out[0] = { pos: V(GUN.x, GUN.z - 1.15, 0.52), yaw: 0, hat: true, pose: { up: 1, tilt: 0.18 * ease(seg(t, T.history - 0.2, T.history + 0.2)), blink: inT(t, T.great + 0.6, T.great + 0.75) ? 1 : 0, lean: -0.05 } };
      const G2 = [[-3, -4, 0.6], [3.6, -5, -2.3], [-5.5, -8, 1.8], [2, -9.5, 3.0], [6, -3.5, -1]];
      G2.forEach(([x, z, h], k) => { out[k + 1] = { pos: V(GUN.x + x, GUN.z + z), yaw: h, pose: { graze: clamp((Math.sin(t * 1.2 + k) + 0.4) * 2), peck: t * 8 + k } }; });
    }
    return out;
  }

  updateFarm(t: number, dream: boolean) {
    // the herd
    this.herd.begin();
    if (!dream) for (let i = 0; i < NH; i++) { const s = herdAt(i, t); if (s) this.herd.add(s.x, s.z, s.h, s.sp, s.ph, s.gr, HERD[i].sc); }
    this.herd.end();
    this.heroesAt(t).forEach((c, k) => this.hero(k, c, t));
    // wheat sways; the clumps the raiders walk through get flattened
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      const trample = t > T.trampling - 0.3 && t < T.farmers + 1 ? this.heroes.slice(0, 5).filter((h) => h.root.visible).map((h) => h.root.position) : [];
      this.wheatPos.forEach((w, i) => {
        for (const p of trample) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < 0.55) w.flat = Math.max(w.flat, 1 - d / 0.55); }
        if (t < T.eating - 0.2) w.flat = 0;
        const sway = 0.08 * Math.sin(t * 1.6 + w.x * 0.4 + w.z * 0.3) + 0.03 * Math.sin(t * 3.1 + i);
        e.set(sway + w.flat * 1.25, w.r, 0, "YXZ"); q.setFromEuler(e); v.set(w.x, 0, w.z); s.setScalar(w.s); M.compose(v, q, s); this.wheat.setMatrixAt(i, M);
      });
      this.wheat.instanceMatrix.needsUpdate = true; }
    // the kicked fence post
    { const k = ease(seg(t, T.trampling + 0.05, T.trampling + 0.45)); this.fencePost.rotation.x = k * 1.3; this.fencePost.position.y = 0; }
    this.windmill.rotation.z = -t * 2.2;
    this.gun.visible = t < T.soldiersSent - 0.1;
    // the truck
    const tr = truckAt(t);
    this.truck.position.copy(tr.pos); this.truck.rotation.y = tr.yaw;
    const body = this.truck.getObjectByName("body")!;
    body.position.y = tr.bump * (0.09 * Math.abs(Math.sin(t * 9.3)) + 0.06 * Math.abs(Math.sin(t * 14.1 + 1)));
    body.rotation.z = tr.bump * 0.05 * Math.sin(t * 7.1); body.rotation.x = tr.bump * 0.04 * Math.sin(t * 5.3 + 1);
    this.truckWheels.forEach((w) => (w.rotation.x = (tr.pos.x + tr.pos.z) / 0.45 * (tr.yaw > 0 ? 1 : -1)));
    // the truck's gun swings wildly on the bumps
    this.truckGun.rotation.set(-0.15 - tr.bump * (0.25 + 0.2 * Math.sin(t * 6.3)), tr.bump * 0.3 * Math.sin(t * 4.7), 0);
    // gunfire
    const fire = firing(t) > 0, onTruck = inT(t, T.mount, T.even - 0.1), pitFire = fire && !onTruck;
    const flick = (Math.floor(t * FPS_) % 3) !== 2;
    const gun = onTruck ? this.truckGun : this.gun;
    gun.updateMatrixWorld(true);
    const mz = gun.getObjectByName("muzzle")!.getWorldPosition(new THREE.Vector3()), port = gun.getObjectByName("port")!.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 0, 1).transformDirection(gun.matrixWorld);
    const F = this.flashes[0];
    F.s.visible = fire && flick; F.s.position.copy(mz); F.s.scale.setScalar(0.5 + 0.4 * hrand(Math.floor(t * 30), 1)); F.l.position.copy(mz); F.l.intensity = fire && flick ? 6 : 0;
    this.flashes[1].s.visible = false;
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); let n = 0;
      if (fire) for (let k = 0; k < 8; k++) { const age = ((t * 10 + k / 8) % 1) * 0.5; const p = mz.clone().addScaledVector(dir, 3 + age * 160); if (k % 2) { M.compose(p, q, new THREE.Vector3(1, 1, 1)); this.tracers.setMatrixAt(n++, M); } }
      this.tracers.count = n; this.tracers.instanceMatrix.needsUpdate = true; }
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let n = 0;
      const side = new THREE.Vector3(1, 0, 0).transformDirection(gun.matrixWorld);
      if (fire) for (let k = 0; k < 24; k++) { const a = (t * 9 + k / 24) % 1, s = a * 0.9; const p = port.clone().addScaledVector(side, 0.9 * s).add(new THREE.Vector3(0, 1.6 * s - 4.9 * s * s, 0)); if (p.y < 0.01) continue; e.set(t * 20 + k, k, t * 13); q.setFromEuler(e); M.compose(p, q, new THREE.Vector3(1, 1, 1)); this.casings.setMatrixAt(n++, M); }
      this.casings.count = n; this.casings.instanceMatrix.needsUpdate = true; }
    // the heap of spent cartridges grows through the campaign
    this.pile.count = t < T.month - 0.2 ? (t > T.everything ? 120 : 0) : 1400;
    void pitFire;
    // the jam: a cough of smoke from the receiver
    this.smoke.forEach((s, i) => { const a = t - (T.lost + 0.02) - i * 0.06; const on = a > 0 && a < 2.2 && t < T.birds; s.visible = on; if (!on) return; s.position.set(this.gun.position.x + 0.05 * Math.sin(i * 2.1) + a * 0.12, 0.92 + a * 0.45, this.gun.position.z + 0.1 - a * 0.05); s.scale.setScalar(0.15 + a * 0.35); (s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - a / 2.2); });
    // dust: on the horizon (the hook), behind the herd pouring over the ridge, behind running emus and the truck
    { const em: [number, number, number][] = [];
      if (t < T.birds) for (let k = 0; k < 30; k++) em.push([-120 + k * 8 + (t * 10) % 8, -88 - (k % 3) * 18, 10]);
      else if (t < T.eating - 0.1) for (let k = 0; k < 40; k++) em.push([-120 + k * 6, RIDGE - 18 + 13 * Math.max(0, t - T.then - 0.5) * (k % 3 === 0 ? 1 : 0.6), 4]);
      else if (inT(t, T.shooting, T.so - 0.1)) for (let k = 0; k < 30; k++) { const s = herdAt(k * 53, t); if (s) em.push([s.x, s.z, 2.5]); }
      else if (inT(t, T.so - 0.1, T.theMajor - 0.1)) { for (const h of this.heroes) if (h.root.visible) em.push([h.root.position.x - 0.6, h.root.position.z, 0.9]); em.push([tr.pos.x - 2.5, tr.pos.z - 0.9, 1.6], [tr.pos.x - 2.5, tr.pos.z + 0.9, 1.6]); }
      else if (inT(t, T.soldiersSent, T.stayed)) em.push([tr.pos.x - 2.5, tr.pos.z, 1.4 * Math.min(1, truckAt(t).speed / 4)]);
      this.dust.forEach((s, i) => {
        const e = em[i % Math.max(1, em.length)];
        if (!em.length || i >= em.length * 3) { s.visible = false; return; }
        const a = (t * 0.8 + hrand(i, 1)) % 1;
        s.visible = true; s.position.set(e[0] - a * 3 * e[2] * 0.6 + (hrand(i, 2) - 0.5) * e[2], 0.3 * e[2] + a * e[2] * 0.8, e[1] + (hrand(i, 3) - 0.5) * e[2]);
        s.scale.setScalar(e[2] * (0.8 + a * 1.6)); (s.material as THREE.SpriteMaterial).opacity = 0.42 * (1 - a) * Math.min(1, a * 6);
      }); }
    // bullets kicking up dirt around the emus
    this.kicks.forEach((s, i) => {
      const on = (inT(t, T.shooting, T.split - 0.3) || inT(t, T.mount + 0.3, T.even - 0.1)) && fire; s.visible = on; if (!on) return;
      const a = (t * 2.2 + i / 16) % 1, cyc = Math.floor(t * 2.2 + i / 16);
      const base = inT(t, T.mount, T.even) ? new THREE.Vector3(tr.pos.x + 6 + hrand(cyc, i) * 18, 0, CHASE.z + (hrand(cyc, i + 3) - 0.5) * 10) : new THREE.Vector3((hrand(cyc, i) - 0.5) * 20, 0, -6 - hrand(cyc, i + 3) * 30);
      s.position.set(base.x, 0.2 + a * 0.9, base.z); s.scale.setScalar(0.3 + a * 1.2); (s.material as THREE.SpriteMaterial).opacity = 0.6 * (1 - a);
    });
    // a puff of feathers off the runner when it's hit
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); const a = t - T.hit; let n = 0;
      if (a > 0 && a < 2.4) { const x0 = runnerX(T.hit) + 0.0;
        for (let i = 0; i < 40; i++) { const vx = (hrand(i, 1) - 0.5) * 3, vy = 1 + hrand(i, 2) * 2.5, vz = (hrand(i, 3) - 0.5) * 3, dr = Math.min(a, 0.35);
          const p = new THREE.Vector3(x0 + vx * dr - a * 1.5, 1.2 + vy * dr - 0.35 * Math.max(0, a - 0.35), CHASE.z + vz * dr);
          if (p.y < 0.05) p.y = 0.05; e.set(t * 6 + i, i, t * 4); q.setFromEuler(e); M.compose(p, q, new THREE.Vector3(1, 1, 1)); this.feathers.setMatrixAt(n++, M); } }
      this.feathers.count = n; this.feathers.instanceMatrix.needsUpdate = true; }
    // magpies
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.2 ? 1 : 0.2, 1); }
  }

  // ======================= THE GOVERNMENT OFFICE, PERTH =======================
  buildOffice(G: THREE.Group) {
    const O = OFFICE, sol = new Solids();
    const pt = panelTex(); pt.repeat.set(4, 1);
    const wallM = lam({ map: pt });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), lam({ map: (() => { const t = dirtTex("#6a4a32", 30, 0.1); t.repeat.set(4, 4); return t; })() })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 1.5); floor.receiveShadow = true; G.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), wallM); back.position.set(O.x, 1.8, -3); back.receiveShadow = true; G.add(back);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.6), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(O.x + sx * 5, 1.8, 1.5); w.receiveShadow = true; G.add(w); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), lam({ color: "#e8dcc4" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x, 3.6, 1.5); G.add(ceil);
    // the map, a window with a blind, a clock, a filing cabinet, a hat stand
    const map = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.42), lam({ map: mapTex() })); map.position.set(O.x - 1.7, 1.95, -2.97); G.add(map);
    sol.box(2.0, 1.52, 0.04, "#4a3020", O.x - 1.7, 1.95, -2.99);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), basic({ color: "#fff2d6" })); win.position.set(O.x + 2.9, 1.9, -2.97); win.layers.set(NOINK); G.add(win);
    for (let k = 0; k < 12; k++) sol.box(1.45, 0.05, 0.03, "#d8c8a0", O.x + 2.9, 1.15 + k * 0.13, -2.94);
    sol.box(1.6, 0.08, 0.1, "#4a3020", O.x + 2.9, 2.75, -2.95); sol.box(1.6, 0.08, 0.14, "#4a3020", O.x + 2.9, 1.06, -2.93);
    const ck = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), lam({ color: "#f4ecd8" })); ck.position.set(O.x + 0.9, 2.75, -2.96); G.add(ck);
    sol.cyl(0.22, 0.22, 0.04, "#3a2a1a", O.x + 0.9, 2.75, -2.98, 24);
    sol.box(0.6, 1.3, 0.55, "#6a6e64", O.x + 4.2, 0.65, -2.5);
    sol.cyl(0.03, 0.03, 1.8, "#3a2a1a", O.x - 4.2, 0.9, -1.8, 6); sol.add(new THREE.SphereGeometry(0.16, 10, 8), "#5a4a3a", O.x - 4.2, 1.85, -1.8);
    // the desk: phone, papers, an inkpad and the rubber stamp
    sol.box(2.0, 0.08, 0.95, "#5a3a22", O.x + 1.0, 0.78, -1.1); sol.box(1.9, 0.72, 0.9, "#6a4428", O.x + 1.0, 0.38, -1.1);
    sol.box(0.5, 0.03, 0.36, "#f4ecd8", O.x + 0.55, 0.83, -0.95); sol.box(0.45, 0.03, 0.32, "#ede2c8", O.x + 1.55, 0.835, -1.0);
    sol.box(0.14, 0.03, 0.1, "#7a1a1a", O.x + 0.15, 0.83, -0.8);
    sol.cyl(0.07, 0.09, 0.05, "#1a1a1a", O.x + 1.7, 0.85, -1.35, 12); sol.cyl(0.015, 0.015, 0.22, "#1a1a1a", O.x + 1.7, 0.97, -1.35, 6); sol.add(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8).rotateZ(Math.PI / 2), "#1a1a1a", O.x + 1.7, 1.1, -1.35);
    // the chair behind the desk
    sol.box(0.55, 0.06, 0.5, "#4a3020", O.x + 1.0, 0.5, -1.95); sol.box(0.55, 0.7, 0.06, "#4a3020", O.x + 1.0, 0.9, -2.2);
    const solM = sol.mesh(); shadows(solM); G.add(solM);
    this.stamp = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 10), lam({ color: "#5a3420" })); h.position.y = 0.11; const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), lam({ color: "#5a3420" })); k.position.y = 0.19; const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.08), lam({ color: "#2a2a2a" })); b.position.y = 0.03; this.stamp.add(h, k, b); } shadows(this.stamp); G.add(this.stamp);
    this.stampMark = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12), basic({ map: (() => { const [c, g] = canvas(256, 100); g.strokeStyle = "#c0201a"; g.lineWidth = 8; g.strokeRect(6, 6, 244, 88); g.fillStyle = "#c0201a"; g.font = "bold 58px Impact, Arial Black, sans-serif"; g.textAlign = "center"; g.fillText("ARMY", 128, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true }));
    this.stampMark.rotation.x = -Math.PI / 2; this.stampMark.rotation.z = 0.12; this.stampMark.position.set(O.x + 0.55, 0.848, -0.95); this.stampMark.layers.set(NOINK); G.add(this.stampMark);
    this.fan = new THREE.Group(); this.fan.position.set(O.x + 0.2, 3.25, 0.6); G.add(this.fan);
    { const fm = lam({ color: "#4a3a2a" }); this.fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10), fm)); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.015, 0.14), fm); b.position.x = 0.4; const p = new THREE.Group(); p.rotation.y = (k / 4) * Math.PI * 2; p.add(b); this.fan.add(p); } const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), fm); rod.position.y = 0.2; this.fan.add(rod); }
    const lamp = new THREE.PointLight("#ffd8a0", 12, 14, 1.6); lamp.position.set(O.x + 0.2, 3.0, 0.6); G.add(lamp);
    const winL = new THREE.SpotLight("#fff0d0", 30, 14, 0.6, 0.5, 1.4); winL.position.set(O.x + 2.9, 2.6, -2.6); winL.target.position.set(O.x + 0.5, 0, 0.8); G.add(winL, winL.target);
  }
  updateOffice(t: number) {
    this.fan.rotation.y = t * 5;
    // the stamp comes down on "send in the army"
    const s = t - (T.send - 0.15);
    const hit = s > 0 ? Math.max(0, 1 - Math.abs(s - 0.12) / 0.12) : 0;
    const up = s < 0 ? 0.25 : s < 0.12 ? 0.25 * (1 - s / 0.12) : 0.25 * ease(seg(s, 0.3, 0.6));
    this.stamp.position.set(OFFICE.x + (s < 0.6 && s > -0.3 ? 0.55 : 0.2), 0.83 + (s > -0.3 && s < 0.6 ? up : 0), s > -0.3 && s < 0.6 ? -0.95 : -0.8);
    void hit;
    this.stampMark.visible = s > 0.12;
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S0 = set ?? "farm", dream = S0 === "dream", S = dream ? "farm" : S0;
    const A = MOODS[setMood(S0)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S !== "office";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "office" ? 5 : 10, 120);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = S === "office" ? 0.9 : 2.9;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "farm") this.updateFarm(t, dream);
    if (S === "office") this.updateOffice(t);
  }
}
const FPS_ = 30;
void lerp; void eout;
export { ease, lerp, eout };
