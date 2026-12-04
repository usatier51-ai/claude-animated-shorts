// The frozen lake: a sky with a sun glow, stars and an aurora; a shadow-casting sun per mood; snowy shores and spruce
// forest; the ice with two plowed lanes, snow berms, spruce markers and stakes; the two yards (garages, signs, fuel
// racks, parked trucks, clutter); the dispatch shack with the tally board; the rival's whiteboard; the MAX 25 sign;
// the mine on the far shore (headframe, mill, tank farm, stack, camp, lights); cracks, the hole and the splash; the
// lane-closed barrier; snowfall; and the under-ice cutaway set. Units: metres. Self-lit things are on NOINK.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import { Truck, drawTortoise, LIVERY } from "./truck";
import {
  T, RL, SL, PARK_Z, MINE_Z, RYARD, SYARD, CUT, SIGN25, BOARD, ACC, hrand, seg, ease, back, clamp, lerp, deg, eout, moodAt, auroraAt, snowAt,
  trucksAt, cutAt, tallyAt, needleAt, groundY, lakeR, type Mood,
} from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 24) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };
const glowSprite = (col: THREE.Color, s: number) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(s); g.layers.set(NOINK); return g; };
let _glow: THREE.Texture | null = null; const GLOW = () => (_glow ??= glowTex("rgba(255,255,255,1)"));

// ---------------- painted textures ----------------
/** draw fn at the 9 wrap offsets so a canvas tiles seamlessly (W x H) */
const wrap9 = (W: number, H: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) fn(ox, oy); };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string, sx = 1, sy = 1) => {
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.save(); g.translate(x, y); g.scale(sx, sy); g.fillStyle = gr; g.fillRect(-r1, -r1, 2 * r1, 2 * r1); g.restore();
};
const iceTex = () => {
  // a 128 m tile of lake ice: snow-dusted, patches of clear blue ice, wind streaks, white-edged cracks (seamless)
  const S = 1024, [c, g] = canvas(S, S), r = rng(3);
  g.fillStyle = "#dce9f1"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, R = 80 + r() * 140; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 10, R, "rgba(130,182,214,0.75)", "rgba(130,182,214,0)")); }
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, R = 60 + r() * 120; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 10, R, "rgba(250,252,255,0.9)", "rgba(250,252,255,0)")); }
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 2;
  for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, L = 40 + r() * 160; wrap9(S, S, (ox, oy) => { const X = x + ox, Y = y + oy; g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + L * 0.3, Y + 6, X + L * 0.6, Y - 6, X + L, Y + 3); g.stroke(); }); }
  for (let i = 0; i < 16; i++) {
    let x = r() * S, y = r() * S, a = r() * 6.28;
    const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 26; y += Math.sin(a) * 26; pts.push([x, y]); }
    g.lineCap = "round";
    wrap9(S, S, (ox, oy) => {
      g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 5; g.beginPath(); pts.forEach(([px, py]) => g.lineTo(px + ox, py + oy)); g.stroke();
      g.strokeStyle = "rgba(60,110,150,0.65)"; g.lineWidth = 1.6; g.beginPath(); pts.forEach(([px, py]) => g.lineTo(px + ox, py + oy)); g.stroke();
    });
  }
  return tex(c, 1, 1);
};
const driftTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(8);
  for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S, R = 30 + r() * 70; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 4, R, "rgba(255,255,255,0.85)", "rgba(255,255,255,0)", 2.6, 0.7)); }
  return tex(c, 1, 1);
};
const laneTex = () => {
  // 12 m x 24 m of plowed road: scraped blue ice, darker polished tyre tracks, plow scratches, snowy edges
  const [c, g] = canvas(256, 512), r = rng(11);
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, "#eef4f8"); gr.addColorStop(0.1, "#a9c9de"); gr.addColorStop(0.5, "#8fb7d3"); gr.addColorStop(0.9, "#a9c9de"); gr.addColorStop(1, "#eef4f8");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 18; i++) { const x = 30 + r() * 196, y = r() * 512, rx = 10 + r() * 30, ry = 30 + r() * 60; g.fillStyle = "rgba(70,120,165,0.35)"; for (const oy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x, y + oy, rx, ry, 0, 0, 7); g.fill(); } }
  for (const x0 of [64, 104, 152, 192]) { g.fillStyle = "rgba(60,100,140,0.3)"; g.fillRect(x0 - 8, 0, 16, 512); }
  g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 1.2;
  for (let i = 0; i < 60; i++) { const x = 20 + r() * 216; g.beginPath(); g.moveTo(x, r() * 512); g.lineTo(x + (r() - 0.5) * 4, r() * 512); g.stroke(); }
  return tex(c, 1, 1);
};
const snowTex = () => {
  const [c, g] = canvas(512, 512), r = rng(14);
  g.fillStyle = "#eef3f7"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, R = 30 + r() * 60, c0 = `rgba(${r() < 0.5 ? "200,216,232" : "255,255,255"},0.6)`; wrap9(512, 512, (ox, oy) => blob(g, x + ox, y + oy, 4, R, c0, "rgba(255,255,255,0)")); }
  for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  return tex(c, 1, 1);
};
const corrTex = (col: string, door: boolean) => {
  const [c, g] = canvas(512, 256);
  g.fillStyle = col; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 8) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x, 0, 3, 256); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 4, 0, 2, 256); }
  if (door) for (let k = 0; k < 3; k++) {
    const x = 40 + k * 160; g.fillStyle = "#d9dde2"; g.fillRect(x, 60, 120, 196);
    for (let y = 66; y < 256; y += 14) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, y, 120, 3); }
    g.strokeStyle = "#2a2e35"; g.lineWidth = 5; g.strokeRect(x, 60, 120, 196);
  }
  g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(0, 0, 512, 8);
  return tex(c, 1, 1);
};
const logTex = () => {
  const [c, g] = canvas(512, 256), r = rng(21);
  for (let y = 0; y < 256; y += 32) {
    const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "#9a6a3f"); gr.addColorStop(0.5, "#b8834f"); gr.addColorStop(1, "#6e4527");
    g.fillStyle = gr; g.fillRect(0, y, 512, 32);
    g.strokeStyle = "rgba(60,35,15,0.35)"; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const yy = y + 6 + r() * 20; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + 3, 340, yy - 3, 512, yy + 1); g.stroke(); }
  }
  // snow on the window sills + two lit windows + a door
  for (const x of [60, 330]) { g.fillStyle = "#3a2a20"; g.fillRect(x - 6, 76, 112, 92); g.fillStyle = "#ffd89a"; g.fillRect(x, 82, 100, 80); g.fillStyle = "#3a2a20"; g.fillRect(x + 47, 82, 6, 80); g.fillRect(x, 119, 100, 6); g.fillStyle = "#f4f8fb"; g.fillRect(x - 10, 166, 120, 9); }
  g.fillStyle = "#5a3a22"; g.fillRect(208, 80, 96, 176); g.fillStyle = "#e0b040"; g.beginPath(); g.arc(290, 170, 6, 0, 7); g.fill();
  return tex(c, 1, 1);
};
const windowsTex = (wall: string, lit: boolean, seed: number) => {
  const [c, g] = canvas(256, 256), r = rng(seed);
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, 0, 3, 256); }
  for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
    const on = lit && r() < 0.7;
    g.fillStyle = on ? "#ffd27a" : "#2f3e52"; g.fillRect(12 + col * 41, 20 + row * 60, 26, 30);
    g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(10 + col * 41, 50 + row * 60, 30, 3);
  }
  return tex(c, 1, 1);
};
const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const [c, g] = canvas(w, h); draw(g); return tex(c); };
const fuelTankTex = () => textTex(1024, 256, (g) => {
  g.fillStyle = "#eef1f4"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#d8392d"; g.fillRect(0, 100, 1024, 46);
  g.fillStyle = "#1f2a36"; g.font = "900 70px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("FUEL", 256, 60); g.fillText("FUEL", 768, 60);
  for (let x = 0; x < 1024; x += 64) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, 0, 2, 256); }
});
const stackTex = () => textTex(64, 256, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#d8392d" : "#f4f1ea"; g.fillRect(0, k * 32, 64, 32); } });

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; stars: number; near: number; far: number; win: number };
const MOODS: Record<Mood, MoodP> = {
  dawn: { top: "#34477f", hor: "#ffb08a", fog: "#e4b3a6", sun: [0.3, 0.1, 0.95], sunCol: "#ffc596", lit: [1.6, 1.12, 0.88], shade: [0.34, 0.37, 0.64], lift: [0.04, 0.05, 0.14], sat: 1.06, char: [1.0, 0.86, 0.8], glow: 1.0, stars: 0.25, near: 300, far: 4200, win: 1 },
  day: { top: "#2e6dcf", hor: "#cfe2f4", fog: "#d0e2f1", sun: [0.55, 0.42, 0.72], sunCol: "#fff4e2", lit: [1.6, 1.56, 1.46], shade: [0.46, 0.53, 0.78], lift: [0.05, 0.07, 0.15], sat: 1.08, char: [1.0, 0.97, 0.95], glow: 0.35, stars: 0, near: 400, far: 5200, win: 0 },
  grey: { top: "#6c7c93", hor: "#c4cdd8", fog: "#bfc8d3", sun: [0.35, 0.68, 0.62], sunCol: "#e8eef5", lit: [1.2, 1.24, 1.3], shade: [0.58, 0.63, 0.76], lift: [0.05, 0.06, 0.1], sat: 0.86, char: [0.96, 0.97, 1.0], glow: 0, stars: 0, near: 120, far: 1400, win: 0.6 },
  dusk: { top: "#26367a", hor: "#ff9466", fog: "#a98aa6", sun: [-0.55, 0.06, 0.83], sunCol: "#ff9a5c", lit: [1.45, 0.86, 0.62], shade: [0.3, 0.32, 0.6], lift: [0.04, 0.04, 0.12], sat: 1.04, char: [1.0, 0.8, 0.72], glow: 1.0, stars: 0.35, near: 250, far: 3600, win: 1 },
  night: { top: "#030920", hor: "#1b2c5c", fog: "#132042", sun: [-0.3, 0.55, 0.78], sunCol: "#a8bcff", lit: [0.5, 0.62, 1.0], shade: [0.12, 0.15, 0.32], lift: [0.02, 0.03, 0.09], sat: 0.85, char: [0.62, 0.7, 1.0], glow: 0, stars: 1, near: 250, far: 2600, win: 1 },
  golden: { top: "#4b6bbf", hor: "#ffc78a", fog: "#f2c09c", sun: [-0.42, 0.14, 0.9], sunCol: "#ffbf80", lit: [1.7, 1.24, 0.86], shade: [0.36, 0.37, 0.63], lift: [0.05, 0.05, 0.14], sat: 1.1, char: [1.0, 0.88, 0.78], glow: 1.0, stars: 0, near: 400, far: 4800, win: 0.3 },
};
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

// ---------------- the cutaway set ----------------
const N = 520, X0 = -130, X1 = 130;
class Cutaway {
  root = new THREE.Group();
  top: THREE.Mesh; face: THREE.Mesh; water: THREE.Mesh; band: THREE.Mesh; shoreG: THREE.Group;
  labels: THREE.Sprite[] = [];
  arrows: { truck: THREE.Mesh; wave: THREE.Mesh[] };
  truck: Record<"red" | "blue", Truck>;
  constructor(fx: THREE.Object3D) {
    const R = this.root; R.position.copy(CUT);
    // ice top surface (with the far ice stretching back to the horizon), the cut face, the water body
    this.top = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 400, N, 1), lam({ map: (() => { const t = snowTex(); t.repeat.set(26, 40); return t; })() }));
    this.top.rotation.x = -Math.PI / 2; this.top.position.z = -200; R.add(this.top);
    const faceT = textTex(1024, 128, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.18, "#f2f7fb"); gr.addColorStop(0.22, "#bfe0f2"); gr.addColorStop(1, "#7fbde0");
      g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
      const r = rng(4); for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.arc(r() * 1024, 40 + r() * 80, 1 + r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = r() * 1024; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 6, 128); g.stroke(); }
    }); faceT.repeat.set(6, 1);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 1, N, 1), lam({ map: faceT })); R.add(this.face);
    const waterT = textTex(512, 512, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#2c8fc7"); gr.addColorStop(0.35, "#13598f"); gr.addColorStop(1, "#061a33");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9; i++) { const x = 30 + i * 58; const gg = g.createLinearGradient(x, 0, x + 60, 512); gg.addColorStop(0, "rgba(160,220,255,0.25)"); gg.addColorStop(1, "rgba(160,220,255,0)"); g.fillStyle = gg; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x + 90, 512); g.lineTo(x + 30, 512); g.fill(); }
      const r = rng(9); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(200,235,255,${0.2 + r() * 0.4})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 2, 0, 7); g.fill(); }
    }); waterT.wrapS = THREE.RepeatWrapping; waterT.repeat.set(5, 1);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 1, N, 1), new THREE.MeshBasicMaterial({ map: waterT, fog: false }));
    this.water.layers.set(NOINK); R.add(this.water);
    // a glowing line just under the ice that brightens where the ice is pushed (the wave in the water)
    this.band = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 1, N, 1), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const cols = new Float32Array((N + 1) * 2 * 3); this.band.geometry.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    this.band.layers.set(NOINK); this.band.renderOrder = 3; R.add(this.band);
    // lake bed + the shore slope (moves with the story's shore position)
    const bedM = lam({ color: "#2b3a4a" }), landM = lam({ map: (() => { const t = snowTex(); t.repeat.set(4, 4); return t; })() });
    R.add(box(X1 - X0 + 200, 2, 30, bedM, 0, -31, -10));
    this.shoreG = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(0, -31); sh.lineTo(70, 6); sh.lineTo(200, 8); sh.lineTo(200, -31); sh.closePath();
    const land = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 300, bevelEnabled: false }), landM); land.position.z = -300 + 0.01; this.shoreG.add(land);
    const rock = new THREE.Mesh(new THREE.ShapeGeometry(sh), lam({ color: "#6d6a66" })); rock.position.z = 0.02; this.shoreG.add(rock);
    for (let k = 0; k < 14; k++) { const p = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 8), lam({ color: "#2f5a3a" })); p.position.set(80 + k * 8 + hrand(k, 1) * 4, 10.5, -6 - hrand(k, 2) * 30); this.shoreG.add(p); }
    R.add(this.shoreG);
    // labels
    const label = (txt: string, col: string) => {
      const t = textTex(512, 160, (g) => { g.font = "900 110px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 18; g.strokeStyle = "#0b0a0c"; g.strokeText(txt, 256, 84); g.fillStyle = col; g.fillText(txt, 256, 84); });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false })); s.layers.set(NOINK); s.renderOrder = 9; s.scale.set(9, 2.8, 1); R.add(s); this.labels.push(s); return s;
    };
    label("ICE", "#ffffff"); label("WATER", "#7fd7ff"); label("25 km/h", "#5fd38a");
    // arrows: orange = the truck, blue = its wave
    const arrowGeo = () => { const s = new THREE.Shape(); s.moveTo(-3, -0.55); s.lineTo(1.6, -0.55); s.lineTo(1.6, -1.4); s.lineTo(3.4, 0); s.lineTo(1.6, 1.4); s.lineTo(1.6, 0.55); s.lineTo(-3, 0.55); s.closePath(); return new THREE.ShapeGeometry(s); };
    const mk = (col: THREE.Color) => { const m = new THREE.Mesh(arrowGeo(), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false, fog: false })); m.layers.set(NOINK); m.renderOrder = 8; R.add(m); return m; };
    this.arrows = { truck: mk(new THREE.Color(0.95, 0.38, 0.06)), wave: [mk(new THREE.Color(0.1, 0.62, 1.0)), mk(new THREE.Color(0.1, 0.62, 1.0))] };
    this.truck = { red: new Truck("red", fx), blue: new Truck("blue", fx) };
    for (const k of ["red", "blue"] as const) R.add(this.truck[k].root);
  }
  update(t: number) {
    const s = cutAt(t), w = s.w, thick = 1.0;
    const setRow = (mesh: THREE.Mesh, top: (x: number) => number, bot: (x: number) => number) => {
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= N; i++) { const x = X0 + ((X1 - X0) * i) / N; p.setXYZ(i, x, top(x), 0); p.setXYZ(i + N + 1, x, bot(x), 0); }
      p.needsUpdate = true; mesh.geometry.computeBoundingSphere();
    };
    const shoreX = s.shore, wc = (x: number) => (x > shoreX ? 0 : w(x));
    setRow(this.face, (x) => wc(x) + thick / 2, (x) => wc(x) - thick / 2);
    setRow(this.water, (x) => wc(x) - thick / 2, () => -31);
    setRow(this.band, (x) => wc(x) - thick / 2 - 0.05, (x) => wc(x) - thick / 2 - 2.6);
    const bc = this.band.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) { const x = X0 + ((X1 - X0) * i) / N, k = clamp(Math.abs(wc(x)) * 0.55) * (x > shoreX ? 0 : 1); bc.setXYZ(i, 0.35 * k, 0.85 * k, 1.3 * k); bc.setXYZ(i + N + 1, 0, 0, 0); }
    bc.needsUpdate = true;
    // the top surface: rotated -90 about x, so local y = -world z (row 0 = back) and local z = world y
    const tp = this.top.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), front = tp.getY(i) < 0; tp.setZ(i, front ? wc(x) + thick / 2 : 0.5); }
    tp.needsUpdate = true; this.top.geometry.computeVertexNormals();
    this.face.position.z = 0.0; this.water.position.z = -0.01; this.band.position.z = 0.02;
    this.shoreG.position.x = shoreX; this.shoreG.visible = shoreX < X1;
    // the truck rides the surface (heading +x), pitched to the slope under it
    for (const k of ["red", "blue"] as const) {
      const tr = this.truck[k];
      if (k !== s.kind || s.xt < X0 + 5) { tr.hide(); continue; }
      const xh = s.xt - 2.5, y = wc(xh + 3) + thick / 2, slope = Math.atan2(wc(xh + 6) - wc(xh - 6), 12);
      tr.set(t, 0, 0, 0, s.v, 0);
      tr.root.position.set(xh, y, -5); tr.root.rotation.set(0, Math.PI / 2, 0); tr.root.rotateX(-slope);
      tr.interior.visible = false; tr.spray.forEach((q) => (q.visible = false)); tr.puffs.forEach((q) => (q.visible = false));
    }
    // labels: ICE / WATER while it floats; 25 km/h over the slow truck
    const [lIce, lWat, l25] = this.labels;
    const fl = seg(t, T.floats - 0.1, T.floats + 0.3) * (1 - seg(t, T.every + 0.6, T.every + 1.2));
    lIce.position.set(-30 - 9, 3.6, 2); lWat.position.set(-30 + 6, -12, 2);
    (lIce.material as THREE.SpriteMaterial).opacity = fl; (lWat.material as THREE.SpriteMaterial).opacity = fl;
    l25.position.set(s.xt + 1, wc(s.xt) + 10, 0); (l25.material as THREE.SpriteMaterial).opacity = s.label ? seg(t, T.slowly, T.slowly + 0.3) : 0;
    // arrows: truck speed vs wave speed
    const A = this.arrows, show = t > T.wave - 0.1;
    A.truck.visible = show; A.wave.forEach((m) => (m.visible = show));
    const tl = clamp(s.v / 11), crit = s.kind === "red";
    A.truck.position.set(s.xt + 2, wc(s.xt) + (crit ? 13 : 8.5), 1); A.truck.scale.set(0.5 + 0.9 * tl, 1, 1);
    if (crit) { // one wave arrow, right under the truck, same length: they move together
      A.wave[0].position.set(s.xt + 2, -6, 1); A.wave[0].scale.set(0.5 + 0.9 * tl, 1, 1); A.wave[1].visible = false;
    } else {     // two wave arrows running away from the truck, both ways
      const r = 11 * ((t - T.wave + 0.5) % 2.2 + 0.6);
      A.wave[0].position.set(s.xt + 6 + r, -6, 1); A.wave[0].scale.set(1.4, 1, 1);
      A.wave[1].position.set(s.xt - 6 - r, -6, 1); A.wave[1].scale.set(-1.4, 1, 1);
    }
    for (const m of [A.truck, ...A.wave]) (m.material as THREE.MeshBasicMaterial).opacity = seg(t, T.wave - 0.1, T.wave + 0.3);
  }
}

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  fx = new THREE.Group();
  trucks = new Map<string, Truck>();
  parked: Truck[] = [];
  cut: Cutaway;
  board: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
  wb: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
  sign25: THREE.Group;
  barrier: THREE.Group; barrierLamps: THREE.Sprite[] = [];
  cracks: { mesh: THREE.Mesh; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; paths: { pts: [number, number][]; t0: number; w: number }[]; key: string };
  hole: THREE.Group;
  splash: THREE.Sprite[] = [];
  snow: THREE.Points;
  wins: THREE.Mesh[] = [];
  lamps: THREE.Sprite[] = [];
  steam: THREE.Sprite[] = [];
  smoke: THREE.Sprite[] = [];

  constructor() {
    const Rt = this.root;
    Rt.add(this.sun, this.sun.target, this.fx);
    this.sun.castShadow = true;
    const S = this.sun.shadow; S.mapSize.set(4096, 4096); S.bias = -0.0004; S.normalBias = 0.03; S.camera.near = 1; S.camera.far = 900; S.radius = 3;
    S.camera.layers.enableAll();
    // ---- sky: gradient + sun glow + stars + aurora ----
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; uniform float stars; uniform float aurora; uniform float time; varying vec3 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          float e = max(vP.y, 0.0);
          vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.6, e), 0.65));
          float sd = max(dot(normalize(vP), normalize(sunDir)), 0.0);
          c += sunCol * glow * (0.55 * pow(sd, 6.0) + 0.9 * pow(sd, 60.0) + 3.0 * smoothstep(0.9993, 0.9997, sd)) * (1.0 - 0.6 * smoothstep(0.0, 0.5, e));
          vec2 sp = vec2(atan(vP.z, vP.x) * 160.0, vP.y * 160.0);
          float st = step(0.996, h(floor(sp))) * smoothstep(0.02, 0.2, e);
          c += vec3(st) * stars * (0.6 + 0.4 * sin(time * 3.0 + h(floor(sp)) * 20.0));
          if (aurora > 0.001) {
            float ang = atan(vP.z, vP.x);
            float curt = n2(vec2(ang * 7.0 + time * 0.25, 0.0)) * 0.6 + n2(vec2(ang * 19.0 - time * 0.4, 1.0)) * 0.4;
            float band = smoothstep(0.08, 0.22, e) * (1.0 - smoothstep(0.3, 0.7, e)) * smoothstep(0.35, 0.8, curt);
            float rays = 0.6 + 0.4 * n2(vec2(ang * 90.0, e * 4.0 - time * 0.6));
            vec3 ac = mix(vec3(0.15, 1.0, 0.55), vec3(0.65, 0.3, 1.0), smoothstep(0.28, 0.55, e));
            c += ac * band * rays * aurora * 0.9;
          }
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    // ---- the ice: tiled texture + a large-scale drift layer ----
    const it = iceTex(); it.repeat.set(6000 / 128, 4000 / 128);
    const ice = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), lam({ map: it }));
    ice.rotation.x = -Math.PI / 2; ice.position.set(0, 0, 800); ice.receiveShadow = true; Rt.add(ice);
    const dt = driftTex(); dt.repeat.set(6000 / 700, 4000 / 700);
    const drift = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), lam({ map: dt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    drift.rotation.x = -Math.PI / 2; drift.position.set(0, 0.02, 800); drift.receiveShadow = true; Rt.add(drift);
    // ---- terrain (shores, hills, mountains) ----
    const tg = new THREE.PlaneGeometry(9000, 7000, 360, 300); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, 800);
    const tpos = tg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tpos.count; i++) { const g = groundY(tpos.getX(i), tpos.getZ(i)); tpos.setY(i, g < 0 ? -3 : g); } // lakebed well under the ice
    tg.computeVertexNormals();
    const st = snowTex(); st.repeat.set(9000 / 60, 7000 / 60);
    const terrain = new THREE.Mesh(tg, lam({ map: st })); terrain.receiveShadow = true; terrain.castShadow = true; Rt.add(terrain);
    // ---- spruce forest on the shores (instanced: green tiers + snow caps) ----
    const treeG = (snow: boolean) => {
      const parts: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 4; k++) { const r = 2.4 - k * 0.5, h = 3.2 - k * 0.3; const c = new THREE.ConeGeometry(snow ? r * 0.75 : r, snow ? h * 0.35 : h, 9); c.translate(0, 2.2 + k * 1.9 + (snow ? h * 0.32 : 0), 0); parts.push(c); }
      if (!snow) { const tr = new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6); tr.translate(0, 1.2, 0); parts.push(tr); }
      return mergeGeometries(parts.map((p) => p.toNonIndexed()));
    };
    const spots: THREE.Matrix4[] = [];
    const r = rng(77);
    for (let i = 0; i < 9000 && spots.length < 4200; i++) {
      const x = (r() - 0.5) * 5200, z = -900 + r() * 3600, L = lakeR(x, z);
      if (L < 1.03 || L > 2.0) continue;
      if (Math.abs(x) < 120 && z > -140 && z < 10) continue;                // the yards
      if (Math.abs(x) < 220 && z > 1600 && z < 1800) continue;              // the mine
      const s = 0.8 + r() * 0.9, m = new THREE.Matrix4().compose(new THREE.Vector3(x, groundY(x, z) - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s, s * (0.9 + r() * 0.4), s));
      spots.push(m);
    }
    for (const [snow, col] of [[false, "#2f5f3e"], [true, "#f4f8fb"]] as const) {
      const im = new THREE.InstancedMesh(treeG(snow), lam({ color: col }), spots.length);
      spots.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; Rt.add(im);
    }
    // ---- lanes: plowed strips (following the ground), snow berms, spruce markers + orange stakes ----
    const lt = laneTex(); lt.repeat.set(1, (1740) / 24);
    for (const lx of [RL, SL]) {
      const n = 348, g = new THREE.PlaneGeometry(12, 1740, 1, n); g.rotateX(-Math.PI / 2); g.translate(lx, 0, -100 + 870);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, groundY(p.getX(i), p.getZ(i))) + 0.035);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, lam({ map: lt, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.receiveShadow = true; Rt.add(m);
    }
    const berms = new Solids(), deco = new Solids();
    for (const lx of [RL, SL]) for (const s of [-1, 1]) {
      for (let z = 5; z < 1620; z += 4.5) {
        const k = hrand(z, lx * s), y = Math.max(0, groundY(lx + s * 7, z));
        const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1.3 + k * 0.6, 0.55 + k * 0.4, 3.2 + k);
        berms.add(g, "#f3f7fa", lx + s * (7 + k * 0.6), y + 0.1, z);
      }
      for (let z = 20; z < 1600; z += 50) { // little spruce markers (as real ice roads use) and reflective stakes
        const x = lx + s * 9.5;
        deco.add(new THREE.ConeGeometry(0.7, 2.6, 7), "#2f6a3e", x, 1.5, z); deco.cyl(0.06, 0.08, 0.6, "#6e4a2c", x, 0.3, z, 5);
        deco.cyl(0.05, 0.05, 1.6, "#ff7a1a", x, 0.8, z + 25, 6); deco.box(0.12, 0.25, 0.04, "#f4f4f4", x, 1.5, z + 25);
      }
    }
    for (const sm of [berms.mesh(), deco.mesh()]) { sm.castShadow = true; sm.receiveShadow = true; Rt.add(sm); }
    // ---- the yards on the start shore ----
    const Y = new Solids();
    const gy = (x: number, z: number) => Math.max(0, groundY(x, z));
    // rival: a red corrugated garage with roll-up doors, a big sign, a fuel rack, drums, floodlights
    const rG = new THREE.Group(); rG.position.set(RYARD.x - 4, gy(RYARD.x, RYARD.z - 32), RYARD.z - 32); Rt.add(rG);
    const redCorr = lam({ map: corrTex("#c8392e", true) }), redSide = lam({ map: corrTex("#c8392e", false) });
    const garage = (G: THREE.Group, front: THREE.Material, side: THREE.Material, roof: THREE.Material, w: number, h: number, d: number) => {
      G.add(box(w, h, d, side, 0, h / 2, 0));
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front); f.position.set(0, h / 2, d / 2 + 0.02); G.add(f);
      const rf = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.62, d + 1, 3, 1, false), roof); rf.rotation.set(Math.PI / 2, 0, Math.PI / 2); rf.scale.set(0.28, 1, 1); rf.position.y = h - 0.2;
      G.add(rf, box(w + 1, 0.5, d + 1.2, lam({ color: "#f4f8fb" }), 0, h + w * 0.62 * 0.28 * 0.5 + 0.1, 0));
    };
    garage(rG, redCorr, redSide, lam({ color: "#8f2019" }), 34, 10, 16);
    const rSign = textTex(1024, 256, (g) => { g.fillStyle = "#1f2228"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#ffd23f"; g.lineWidth = 14; g.strokeRect(10, 10, 1004, 236); g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(150, 30); g.lineTo(90, 140); g.lineTo(140, 140); g.lineTo(110, 230); g.lineTo(200, 110); g.lineTo(150, 110); g.lineTo(190, 30); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.font = "900 120px sans-serif"; g.textBaseline = "middle"; g.fillText("BLITZ", 240, 105); g.fillStyle = "#e2453c"; g.font = "800 64px sans-serif"; g.fillText("FREIGHT  ·  FAST!", 246, 196); });
    const rs = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshLambertMaterial({ map: rSign })); rs.position.set(0, 13.8, 8.3); rG.add(rs);
    for (const s of [-1, 1]) rG.add(box(0.3, 4, 0.3, lam({ color: "#2a2e35" }), s * 7, 11.6, 8.2));
    // slow: a log garage with a green roof and a hand-painted sign with the tortoise
    const sG = new THREE.Group(); sG.position.set(SYARD.x + 4, gy(SYARD.x, SYARD.z - 32), SYARD.z - 32); Rt.add(sG);
    const logs = lam({ map: (() => { const t = logTex(); return t; })() });
    garage(sG, logs, lam({ map: (() => { const t = logTex(); t.repeat.set(2, 1); return t; })() }), lam({ color: "#3f7a4a" }), 30, 8, 16);
    const sSign = textTex(1024, 256, (g) => { g.fillStyle = "#f4e6c2"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#6e4527"; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 240); drawTortoise(g, 140, 140, 1.25); g.fillStyle = "#1d4d82"; g.font = "900 96px serif"; g.textBaseline = "middle"; g.fillText("SLOW & STEADY", 250, 100); g.fillStyle = "#6e4527"; g.font = "700 56px serif"; g.fillText("HAULAGE  ·  since 1979", 256, 190); });
    const ss = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.75), new THREE.MeshLambertMaterial({ map: sSign })); ss.position.set(0, 12.6, 8.3); sG.add(ss);
    for (const s of [-1, 1]) sG.add(box(0.4, 4.6, 0.4, lam({ color: "#6e4527" }), s * 6.5, 10.2, 8.2));
    // fuel racks, drums, pallets, snow piles, floodlight poles for both yards
    for (const [Yd, col] of [[RYARD, "#d8392d"], [SYARD, "#2f78c4"]] as const) {
      const bx = Yd.x + (Yd.x < 0 ? 22 : -22), bz = Yd.z - 20, y0 = gy(bx, bz);
      Y.box(0.4, 7, 0.4, "#59606b", bx - 2, y0 + 3.5, bz); Y.box(0.4, 7, 0.4, "#59606b", bx + 2, y0 + 3.5, bz);
      Y.box(4.8, 0.5, 1.2, "#f2c230", bx, y0 + 7, bz); Y.box(0.3, 0.3, 5, "#59606b", bx, y0 + 6.2, bz + 2.5);
      Y.cyl(0.18, 0.18, 2.4, "#2a2e35", bx, y0 + 5, bz + 4.9, 8);
      for (let k = 0; k < 9; k++) { const dx = bx + (k % 3) * 0.75 - 6, dz = bz + Math.floor(k / 3) * 0.75 + 2; Y.cyl(0.32, 0.32, 0.9, k % 4 ? col : "#3a4a5a", dx, y0 + 0.45, dz, 14); Y.cyl(0.33, 0.33, 0.06, "#2a2e35", dx, y0 + 0.66, dz, 14); }
      for (let k = 0; k < 3; k++) Y.box(1.2, 0.18, 1.2, "#b98a55", bx + 6, y0 + 0.1 + k * 0.2, bz + 2);
      for (let k = 0; k < 6; k++) { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(3 + hrand(k, 1) * 2, 1.4 + hrand(k, 2), 2.5 + hrand(k, 3) * 2); Y.add(g, "#f3f7fa", Yd.x + (k - 2.5) * 9, y0 + 0.2, Yd.z - 44 + hrand(k, 4) * 3); }
      for (const dx of [-24, 24]) {
        const px = Yd.x + dx, pz = Yd.z + 14, py = gy(px, pz);
        Y.cyl(0.15, 0.2, 11, "#59606b", px, py + 5.5, pz, 8); Y.box(1.6, 0.5, 0.6, "#2a2e35", px, py + 11, pz + 0.2);
        const l = glowSprite(new THREE.Color(1.6, 1.4, 1.05), 7); l.position.set(px, py + 10.9, pz + 0.6); Rt.add(l); this.lamps.push(l);
      }
    }
    // the dispatch shack + tally board between the yards
    const shy = gy(BOARD.x, BOARD.z);
    Y.box(5, 3.2, 4, "#e0782e", BOARD.x, shy + 1.6, BOARD.z - 6); Y.box(5.6, 0.4, 4.6, "#f4f8fb", BOARD.x, shy + 3.4, BOARD.z - 6);
    Y.box(1.0, 2.0, 0.08, "#5a3a22", BOARD.x + 1.2, shy + 1.0, BOARD.z - 3.95); Y.box(1.3, 1.0, 0.08, "#ffd27a", BOARD.x - 1.1, shy + 1.9, BOARD.z - 3.95);
    Y.cyl(0.2, 0.2, 1.6, "#3a3f47", BOARD.x - 1.6, shy + 4.2, BOARD.z - 7, 8);
    for (const s of [-1, 1]) Y.box(0.35, 7.6, 0.35, "#6e4527", BOARD.x + s * 3.8, shy + 3.8, BOARD.z);
    Y.box(8.2, 0.45, 0.6, "#f4f8fb", BOARD.x, shy + 7.4, BOARD.z);
    {
      const [bc, bg] = canvas(1024, 640); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
      this.board = { cv: bc, g: bg, tex: bt, key: "" };
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.5), new THREE.MeshLambertMaterial({ map: bt })); bm.position.set(BOARD.x, shy + 4.9, BOARD.z + 0.2); Rt.add(bm);
      Y.box(7.6, 4.9, 0.25, "#6e4527", BOARD.x, shy + 4.9, BOARD.z + 0.02);
    }
    // the rival's whiteboard on an easel
    {
      const wx = RYARD.x + 16.8, wz = RYARD.z + 19.5, wy = gy(wx, wz);
      const [wc, wg] = canvas(1024, 768); const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; wt.anisotropy = 8;
      this.wb = { cv: wc, g: wg, tex: wt, key: "" };
      const G = new THREE.Group(); G.position.set(wx, wy, wz); G.rotation.y = 0.35; Rt.add(G);
      const wbm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshLambertMaterial({ map: wt })); wbm.position.set(0, 1.75, 0.06); G.add(wbm);
      G.add(box(2.55, 1.95, 0.08, lam({ color: "#9aa3ad" }), 0, 1.75, 0));
      for (const s of [-1, 1]) { const l = box(0.07, 2.8, 0.07, lam({ color: "#59606b" }), s * 1.0, 1.35, -0.1); l.rotation.z = s * 0.06; G.add(l); }
      const bl = box(0.07, 2.8, 0.07, lam({ color: "#59606b" }), 0, 1.3, -0.65); bl.rotation.x = -0.35; G.add(bl);
      G.add(box(2.4, 0.06, 0.12, lam({ color: "#9aa3ad" }), 0, 0.82, 0.08));
    }
    const ym = Y.mesh(); ym.castShadow = true; ym.receiveShadow = true; Rt.add(ym);
    // ---- the MAX 25 sign ----
    this.sign25 = new THREE.Group(); this.sign25.position.set(SIGN25.x, gy(SIGN25.x, SIGN25.z), SIGN25.z); Rt.add(this.sign25);
    const s25 = textTex(512, 704, (g) => {
      g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 512, 704); g.strokeStyle = "#111"; g.lineWidth = 22; g.strokeRect(14, 14, 484, 676);
      g.fillStyle = "#111"; g.font = "900 120px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MAX", 256, 120);
      g.fillStyle = "#fbfaf4"; g.strokeStyle = "#d8261c"; g.lineWidth = 44; g.beginPath(); g.arc(256, 380, 170, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#111"; g.font = "900 190px sans-serif"; g.fillText("25", 256, 388);
      g.font = "800 70px sans-serif"; g.fillText("km/h", 256, 625);
      drawTortoise(g, 430, 650, 0.42);
    });
    this.sign25.add(box(0.14, 3.0, 0.14, lam({ color: "#9aa3ad" }), 0, 1.5, -0.08));
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.79), new THREE.MeshLambertMaterial({ map: s25 })); sp.position.set(0, 2.55, 0.02); this.sign25.add(sp);
    this.sign25.add(box(1.36, 1.85, 0.05, lam({ color: "#59606b" }), 0, 2.55, -0.02));
    const snowCap = box(1.4, 0.12, 0.25, lam({ color: "#f4f8fb" }), 0, 3.5, 0); this.sign25.add(snowCap);
    this.sign25.rotation.y = -0.35;
    // ---- the lane-closed barrier ----
    this.barrier = new THREE.Group(); this.barrier.position.set(RL, 0, 1); Rt.add(this.barrier);
    const stripes = textTex(512, 64, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#d8261c" : "#fbfaf4"; g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 64, 0); g.lineTo(k * 64 + 32, 64); g.lineTo(k * 64 - 32, 64); g.fill(); } });
    for (const y of [1.0, 1.7]) { const b = new THREE.Mesh(new THREE.BoxGeometry(11, 0.32, 0.12), lam({ map: stripes })); b.position.set(0, y, 0); this.barrier.add(b); }
    for (const s of [-1, 1]) for (const d of [-1, 1]) { const l = box(0.12, 2.0, 0.12, lam({ color: "#2a2e35" }), s * 5.2, 0.95, d * 0.3); l.rotation.x = d * 0.25; this.barrier.add(l); }
    const closed = textTex(512, 256, (g) => { g.fillStyle = "#ff8a1a"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#111"; g.lineWidth = 14; g.strokeRect(8, 8, 496, 240); g.fillStyle = "#111"; g.font = "900 96px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("LANE", 256, 78); g.fillText("CLOSED", 256, 178); });
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshLambertMaterial({ map: closed })); cp.position.set(0, 2.55, 0.08); this.barrier.add(cp, box(0.1, 1.0, 0.1, lam({ color: "#2a2e35" }), 0, 1.95, 0));
    for (const s of [-1, 1]) { this.barrier.add(cyl(0.16, 0.16, 0.22, lam({ color: "#ffb02a" }), s * 5.2, 2.1, 0, 12)); const l = glowSprite(new THREE.Color(2.2, 1.2, 0.2), 2.2); l.position.set(s * 5.2, 2.1, 0.2); this.barrier.add(l); this.barrierLamps.push(l); }
    // ---- cracks, the hole, the splash ----
    {
      const [cc, cg] = canvas(1024, 1024); const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false }));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(ACC.x, 0.06, ACC.z - 6); mesh.layers.set(NOINK); Rt.add(mesh);
      // crack trees from the shore side (-z, rows at the canvas bottom) racing toward the truck (canvas centre)
      const paths: { pts: [number, number][]; t0: number; w: number }[] = [], cr = rng(31);
      const grow = (x: number, y: number, a: number, len: number, t0: number, w: number, depth: number) => {
        const pts: [number, number][] = [[x, y]];
        for (let k = 0; k < len; k++) { a += (cr() - 0.5) * 0.7; x += Math.cos(a) * 14; y += Math.sin(a) * 14; pts.push([x, y]); if (depth < 3 && cr() < 0.12) grow(x, y, a + (cr() < 0.5 ? 0.9 : -0.9), Math.floor(len * 0.5), t0 + k * 0.02, w * 0.6, depth + 1); }
        paths.push({ pts, t0, w });
      };
      for (let k = 0; k < 5; k++) grow(120 + k * 190, 1024, -Math.PI / 2 + (cr() - 0.5) * 0.5, 46, k * 0.05, 7, 0);
      for (let k = 0; k < 7; k++) grow(512 + (cr() - 0.5) * 60, 560 + (cr() - 0.5) * 60, cr() * 6.28, 22, 0.55, 6, 1);
      this.cracks = { mesh, cv: cc, g: cg, tex: ct, paths, key: "" };
    }
    this.hole = new THREE.Group(); this.hole.position.set(ACC.x, 0.07, ACC.z - 11); Rt.add(this.hole);
    {
      const sh = new THREE.Shape(); const hr = rng(5);
      for (let k = 0; k <= 18; k++) { const a = (k / 18) * Math.PI * 2, rr = (k % 2 ? 5.2 : 6.6) + hr() * 1.2; const x = Math.cos(a) * rr * 0.85, y = Math.sin(a) * rr; if (k === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }
      const water = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: "#071624" })); water.rotation.x = -Math.PI / 2; water.layers.set(NOINK); this.hole.add(water);
      const rim = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: "#2a6a96" })); rim.rotation.x = -Math.PI / 2; rim.scale.setScalar(1.08); rim.position.y = -0.01; rim.layers.set(NOINK); this.hole.add(rim);
      const shardM = lam({ color: "#cfe6f4" });
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + hr() * 0.3, rr = 6 + hr() * 1.5; const s = box(2 + hr() * 2, 0.45, 1.4 + hr() * 1.5, shardM, Math.cos(a) * rr * 0.85, 0.15, Math.sin(a) * rr); s.rotation.set((hr() - 0.5) * 0.6, a, (hr() - 0.5) * 0.7); s.castShadow = true; this.hole.add(s); }
    }
    for (let k = 0; k < 30; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: new THREE.Color(1.1, 1.2, 1.3), transparent: true, depthWrite: false, opacity: 0 })); s.layers.set(NOINK); Rt.add(s); this.splash.push(s); }
    // ---- the mine on the far shore ----
    this.buildMine(Rt);
    // ---- mountains beyond everything ----
    const mtn = lam({ map: (() => { const t = snowTex(); t.repeat.set(5, 3); return t; })(), vertexColors: true });
    for (let i = 0; i < 22; i++) {
      const a = -0.25 + (i / 21) * (Math.PI + 0.5), d = 3400 + hrand(i, 1) * 900, h = 420 + hrand(i, 2) * 620, r = 650 + hrand(i, 3) * 500;
      const g = new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
      const P = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3);
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k), az = Math.atan2(z, x);
        // ridged, uneven massif: several lobes plus fine gullies
        const lobe = 1 + 0.22 * Math.sin(az * 3 + i) + 0.12 * Math.sin(az * 7 + i * 2.3) + 0.05 * Math.sin(az * 19 + i);
        const yy = Math.pow(y, 1.6 + hrand(i, 5) * 0.8) * lobe;
        P.setXYZ(k, x * r * (1 + 0.1 * Math.sin(az * 5 + i)), yy * h, z * r * 0.8);
        // snow on top, bluish rock on steep flanks low down
        const rock = Math.max(0, Math.min(1, (0.55 - y) * 2.2)) * (0.5 + 0.5 * Math.sin(az * 23 + i * 4));
        const c = new THREE.Color("#ffffff").lerp(new THREE.Color("#7d8ea6"), rock * 0.8);
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const c = new THREE.Mesh(g, mtn); c.position.set(Math.cos(a) * d * 1.2, -30, 800 + Math.sin(a) * d); c.rotation.y = hrand(i, 4) * 6; Rt.add(c);
    }
    // ---- snowfall around the camera ----
    {
      const n = 2400, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = hrand(i, 1); pos[i * 3 + 1] = hrand(i, 2); pos[i * 3 + 2] = hrand(i, 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const flake = textTex(64, 64, (gg) => { const gr = gg.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64); });
      this.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: flake, size: 0.16, transparent: true, depthWrite: false, sizeAttenuation: true, fog: false }));
      this.snow.layers.set(NOINK); this.snow.frustumCulled = false; Rt.add(this.snow);
    }
    // ---- trucks: parked fleets + the moving pool ----
    for (const [kind, x] of [["red", RL], ["blue", SL]] as const) for (const z of PARK_Z) {
      const tr = new Truck(kind, this.fx); tr.set(0, x, z, 0, 0, 0); tr.root.position.y = gy(x, z); tr.root.userData.pz = z; this.parked.push(tr); Rt.add(tr.root); tr.puffs.forEach((p) => (p.visible = false));
    }
    // gantry signs over each lane head
    for (const [x, tex, w] of [[RL, rSign, 9], [SL, sSign, 9]] as const) {
      const G = new THREE.Group(); G.position.set(x, gy(x, -12), -12); Rt.add(G);
      for (const s of [-1, 1]) G.add(box(0.45, 8.6, 0.45, lam({ color: x < 0 ? "#2a2e35" : "#6e4527" }), s * 5.2, 4.3, 0));
      G.add(box(10.8, 0.5, 0.5, lam({ color: x < 0 ? "#2a2e35" : "#6e4527" }), 0, 8.4, 0));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(0, 9.9, 0.28); G.add(m);
      const bk = box(w + 0.3, w / 4 + 0.3, 0.2, lam({ color: "#1f2228" }), 0, 9.9, 0.12); G.add(bk);
      G.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    }
    this.cut = new Cutaway(this.fx); Rt.add(this.cut.root);
  }

  buildMine(Rt: THREE.Group) {
    const M = new Solids(), z0 = MINE_Z + 70, gy = (x: number, z: number) => Math.max(0, groundY(x, z));
    // headframe: a red-oxide lattice tower with two sheave wheels
    const hx = 30, hz = z0 + 20, hy = gy(hx, hz);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const g = new THREE.BoxGeometry(0.8, 40, 0.8); g.rotateZ(-dx * 0.012); g.rotateX(dz * 0.012); M.add(g, "#a8432f", hx + dx * 0.75, hy + 20, hz + dz * 0.75); }
    for (let y = 4; y < 40; y += 6) { M.box(6.4, 0.4, 0.4, "#a8432f", hx, hy + y, hz - 3.1); M.box(6.4, 0.4, 0.4, "#a8432f", hx, hy + y, hz + 3.1); M.box(0.4, 0.4, 6.4, "#a8432f", hx - 3.1, hy + y, hz); M.box(0.4, 0.4, 6.4, "#a8432f", hx + 3.1, hy + y, hz); }
    M.box(8, 4, 8, "#7d8794", hx, hy + 42, hz);
    for (const dz of [-1.6, 1.6]) { const w = new THREE.TorusGeometry(2.6, 0.3, 8, 28); M.add(w, "#2a2e35", hx, hy + 46, hz + dz); }
    // hoist house, mill (corrugated, lit windows), conveyor gallery, camp houses
    const bld = (x: number, z: number, w: number, h: number, d: number, col: string, seed: number) => {
      const y = gy(x, z); M.box(w, h, d, col, x, y + h / 2, z); M.box(w + 0.8, 0.8, d + 0.8, "#f4f8fb", x, y + h + 0.3, z);
      const wm = new THREE.MeshLambertMaterial({ map: windowsTex(col, true, seed) });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.7), wm); f.position.set(x, y + h * 0.45, z - d / 2 - 0.05); f.rotation.y = Math.PI; Rt.add(f);
      const lit = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.7), new THREE.MeshBasicMaterial({ map: windowsTex("#000000", true, seed), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      lit.position.copy(f.position); lit.position.z -= 0.05; lit.rotation.y = Math.PI; lit.layers.set(NOINK); Rt.add(lit); this.wins.push(lit);
    };
    bld(-10, z0 + 10, 42, 26, 30, "#d6b04c", 1);
    bld(hx + 18, z0 + 20, 18, 12, 14, "#8aa0b8", 2);
    bld(-70, z0 - 15, 14, 7, 10, "#c8573a", 3); bld(-92, z0 - 8, 12, 6, 10, "#5a8fc2", 4); bld(-112, z0 - 18, 12, 6, 9, "#e0b040", 5); bld(80, z0 - 10, 16, 8, 12, "#5f8f6a", 6);
    { const g = new THREE.BoxGeometry(4, 3, 46); g.rotateX(-0.42); M.add(g, "#9aa3ad", hx - 14, gy(hx - 14, z0 + 12) + 22, z0 + 14); }
    // tank farm with FUEL tanks (the delivery target) + an unloading shed at the lane ends
    const ft = lam({ map: fuelTankTex() });
    for (const [x, z] of [[-60, MINE_Z + 40], [-82, MINE_Z + 44], [-104, MINE_Z + 40]]) { const y = gy(x, z); const c = cyl(9, 9, 12, ft, x, y + 6, z, 40); c.castShadow = true; c.receiveShadow = true; Rt.add(c); M.cyl(9.3, 9.3, 0.8, "#f4f8fb", x, y + 12.3, z, 40); }
    for (const lx of [RL, SL]) M.box(16, 7, 12, lx < 0 ? "#c8392e" : "#2f78c4", lx, gy(lx, MINE_Z + 30) + 3.5, MINE_Z + 30);
    // smoke stack + steam
    const sx = -30, sz = z0 + 40, sy = gy(sx, sz);
    const stack = cyl(3, 3.6, 56, lam({ map: stackTex() }), sx, sy + 28, sz, 24); stack.castShadow = true; Rt.add(stack);
    for (let k = 0; k < 12; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: new THREE.Color(1, 1, 1), transparent: true, depthWrite: false, opacity: 0.5 })); s.layers.set(NOINK); s.userData = { x: sx, y: sy + 58, z: sz, k }; Rt.add(s); this.steam.push(s); }
    // floodlights round the mine
    for (let k = 0; k < 8; k++) { const x = -120 + k * 34, z = MINE_Z + 20 + hrand(k, 1) * 30, y = gy(x, z); M.cyl(0.3, 0.4, 16, "#59606b", x, y + 8, z, 8); const l = glowSprite(new THREE.Color(1.7, 1.45, 1.0), 16); l.position.set(x, y + 16, z - 0.5); Rt.add(l); this.lamps.push(l); }
    const mm = M.mesh(); mm.castShadow = true; mm.receiveShadow = true; Rt.add(mm);
  }

  drawBoard(t: number) {
    const s = tallyAt(t), key = JSON.stringify(s) + (t > T.wins ? 1 : 0) + (t > T.thaw ? 1 : 0);
    if (key === this.board.key) return; this.board.key = key;
    const g = this.board.g;
    g.fillStyle = "#24402f"; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = "rgba(255,255,255,0.04)"; for (let i = 0; i < 60; i++) g.fillRect(hrand(i, 1) * 1024, hrand(i, 2) * 640, 80, 2);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#f4f1ea"; g.font = "900 54px sans-serif"; g.fillText("WINTER FUEL CONTRACT", 512, 56);
    g.fillStyle = "#cfd6cf"; g.font = "700 32px sans-serif"; g.fillText("LOADS DELIVERED TO THE MINE", 512, 104);
    g.strokeStyle = "rgba(244,241,234,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(512, 140); g.lineTo(512, 470); g.stroke();
    const col = (x: number, kind: "red" | "blue", n: number) => {
      const L = LIVERY[kind];
      g.fillStyle = L.cab; g.fillRect(x - 220, 140, 440, 70);
      g.fillStyle = "#ffffff"; g.font = "900 44px sans-serif"; g.fillText(L.name, x, 176);
      g.fillStyle = "#fbfaf4"; g.font = "900 190px sans-serif"; g.fillText(String(n), x, 340);
    };
    col(262, "red", s.r); col(762, "blue", s.s);
    if (s.closed) { g.save(); g.translate(262, 330); g.rotate(-0.25); g.strokeStyle = "#ff3b2f"; g.lineWidth = 12; g.strokeRect(-200, -60, 400, 120); g.fillStyle = "#ff3b2f"; g.font = "900 72px sans-serif"; g.fillText("CLOSED", 0, 4); g.restore(); }
    if (s.win) { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(560, 420); g.lineTo(964, 420); g.lineTo(940, 466); g.lineTo(964, 512); g.lineTo(560, 512); g.lineTo(584, 466); g.closePath(); g.fill(); g.fillStyle = "#1f2a36"; g.font = "900 56px sans-serif"; g.fillText("WINNER", 762, 468); drawTortoise(g, 900, 300, 0.7); }
    // bottom strip: week + thaw + the prize
    g.fillStyle = "#f4f1ea"; g.fillRect(30, 540, 220, 76); g.fillStyle = "#1f2a36"; g.font = "900 46px sans-serif"; g.fillText("WEEK " + s.week, 140, 580);
    const thaw = t > T.thaw - 0.05;
    g.fillStyle = thaw ? "#7fd7ff" : "rgba(127,215,255,0.35)"; g.font = "800 40px sans-serif"; g.fillText("THAW ☀ ▸", 380, 580);
    const prize = t > T.wins - 0.05;
    g.fillStyle = prize ? "#ffd23f" : "rgba(255,210,63,0.35)"; g.fillRect(500, 536, 494, 84);
    g.fillStyle = "#1f2a36"; g.font = "900 50px sans-serif"; g.fillText("5-YEAR CONTRACT", 747, 580);
    this.board.tex.needsUpdate = true;
  }
  drawWhiteboard(t: number) {
    const lines = [["FASTER TRUCKS", T.faster], ["= MORE TRIPS", T.moreTrips], ["= MORE $$$", T.money]] as const;
    const p = seg(t, T.math - 0.2, T.math + 0.9);
    const key = p.toFixed(2) + lines.map(([, tt]) => (t > tt ? 1 : 0)).join("");
    if (key === this.wb.key) return; this.wb.key = key;
    const g = this.wb.g;
    g.fillStyle = "#fbfcfd"; g.fillRect(0, 0, 1024, 768);
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = "italic 900 96px sans-serif";
    const reveal = (txt: string, x: number, y: number, k: number, col: string) => { g.save(); g.beginPath(); g.rect(x - 10, y - 70, (g.measureText(txt).width + 20) * k, 140); g.clip(); g.fillStyle = col; g.fillText(txt, x, y); g.restore(); };
    reveal(lines[0][0], 60, 150, Math.max(p, seg(t, T.math, T.math + 0.6)), "#1f4fb0");
    reveal(lines[1][0], 130, 360, seg(t, T.faster + 0.3, T.moreTrips + 0.4), "#1f4fb0");
    reveal(lines[2][0], 130, 570, seg(t, T.moreTrips + 0.6, T.money + 0.3), "#1f8a3a");
    if (t > T.money + 0.1) { g.strokeStyle = "#d8261c"; g.lineWidth = 12; g.beginPath(); g.ellipse(560, 575, 330, 110, -0.05, 0, 7 * seg(t, T.money + 0.1, T.money + 0.6)); g.stroke(); }
    this.wb.tex.needsUpdate = true;
  }
  drawCracks(t: number) {
    const p = seg(t, T.splits - 0.15, T.through + 0.2);
    const key = p.toFixed(3); if (key === this.cracks.key) return; this.cracks.key = key;
    const g = this.cracks.g; g.clearRect(0, 0, 1024, 1024);
    this.cracks.mesh.visible = p > 0;
    if (p <= 0) return;
    g.lineCap = "round"; g.lineJoin = "round";
    for (const pass of [0, 1]) for (const c of this.cracks.paths) {
      const k = clamp((p - c.t0) / 0.6); if (k <= 0) continue;
      const n = Math.max(2, Math.floor(c.pts.length * k));
      g.strokeStyle = pass ? "#0d2236" : "rgba(255,255,255,0.9)"; g.lineWidth = pass ? c.w : c.w * 2.2;
      g.beginPath(); c.pts.slice(0, n).forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
    }
    this.cracks.tex.needsUpdate = true;
  }

  /** the camera for an in-cab shot, from the truck's transform */
  cabCam(which: string, t: number, t0: number, t1: number, cam: THREE.PerspectiveCamera) {
    const tr = this.trucks.get(which === "front" || which === "dashX" ? "r0" : "cab");
    if (!tr) return null;
    const u = ease(seg(t, t0, t1));
    let eye: THREE.Vector3, look: THREE.Vector3;
    if (which === "front") { eye = new THREE.Vector3(lerp(1.4, 0.9, u), 2.95, lerp(10.5, 8.6, u)); look = new THREE.Vector3(-0.45, 2.55, 2.3); }
    else { eye = new THREE.Vector3(-0.53, 2.92, lerp(0.95, 1.15, u)); look = new THREE.Vector3(-0.52, lerp(2.0, 1.92, u), 4.4); }
    tr.tractor.updateMatrixWorld(true);
    cam.position.copy(tr.tractor.localToWorld(eye)); cam.up.set(0, 1, 0); cam.lookAt(tr.tractor.localToWorld(look));
    tr.interior.visible = which !== "front";
    tr.gauge.draw(needleAt(t, which), which === "dashS" ? "blue" : which === "dashX" ? "crit" : "red");
    return tr;
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3) {
    const m = moodAt(t), A = MOODS[m.a], B = MOODS[m.b], k = m.k;
    const lit = mixA(A.lit, B.lit, k), shade = mixA(A.shade, B.shade, k), lift = mixA(A.lift, B.lift, k), ch = mixA(A.char, B.char, k);
    TONE.uLitCol.value.set(lit[0], lit[1], lit[2]); TONE.uShadeCol.value.set(shade[0], shade[1], shade[2]); TONE.uShadeLift.value.set(lift[0], lift[1], lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = lerp(A.sat, B.sat, k);
    CHAR.uCharTint.value.set(ch[0], ch[1], ch[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...mixA(A.sun, B.sun, k)).normalize();
    // the shadow-casting sun: aimed at the shot's focus, its box sized to the framing
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 10, 260);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 450);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix();
    this.sun.color.copy(mixC(A.sunCol, B.sunCol, k)); this.sun.intensity = 2.8;
    untone(mixC(A.top, B.top, k).getStyle(), this.skyU.top.value); untone(mixC(A.hor, B.hor, k).getStyle(), this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.copy(mixC(A.sunCol, B.sunCol, k)).multiplyScalar(0.9);
    this.skyU.glow.value = lerp(A.glow, B.glow, k); this.skyU.stars.value = lerp(A.stars, B.stars, k); this.skyU.aurora.value = auroraAt(t); this.skyU.time.value = t;
    this.fog.color.copy(untone(mixC(A.fog, B.fog, k).getStyle())); this.fog.near = lerp(A.near, B.near, k); this.fog.far = lerp(A.far, B.far, k);
    if (set === "cut") { this.fog.near = 260; this.fog.far = 1600; }
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    const night = clamp((m.a === "night" ? 1 - k : 0) + (m.b === "night" ? k : 0) + (m.a === "dusk" ? 0.4 * (1 - k) : 0) + (m.b === "dusk" ? 0.4 * k : 0) + (m.a === "dawn" ? 0.35 : 0));
    const win = lerp(A.win, B.win, k);
    this.wins.forEach((w) => ((w.material as THREE.MeshBasicMaterial).opacity = win));
    this.lamps.forEach((l) => { l.visible = win > 0.05; (l.material as THREE.SpriteMaterial).opacity = win; });
    // steam from the mine stack
    this.steam.forEach((s) => { const u = (t * 0.12 + s.userData.k / 12) % 1; s.position.set(s.userData.x + u * 40, s.userData.y + u * 60, s.userData.z); s.scale.setScalar(8 + u * 40); (s.material as THREE.SpriteMaterial).opacity = 0.45 * (1 - u); (s.material as THREE.SpriteMaterial).color.copy(mixC(A.fog, B.fog, k)).lerp(new THREE.Color(1, 1, 1), 0.5); });
    // ---- boards + signs ----
    this.drawBoard(t); this.drawWhiteboard(t);
    const sp = back(seg(t, T.rule + 0.25, T.rule + 0.75));
    this.sign25.visible = t > T.rule + 0.25; this.sign25.scale.set(1, Math.max(0.01, sp), 1);
    this.barrier.visible = t > T.lane - 0.1;
    this.barrierLamps.forEach((l, i) => { l.visible = Math.sin(t * 7 + i * Math.PI) > 0; });
    // ---- cracks, hole, splash ----
    this.drawCracks(t);
    const inAcc = t > T.splits - 0.3 && t < T.lane - 0.1;
    this.cracks.mesh.visible = this.cracks.mesh.visible && inAcc;
    this.hole.visible = t > T.through - 0.05 && t < T.lane - 0.1;
    this.hole.scale.setScalar(Math.max(0.01, eout(seg(t, T.through - 0.05, T.through + 0.35))));
    this.splash.forEach((s, i) => {
      const u = seg(t, T.through + 0.1 + hrand(i, 1) * 0.15, T.through + 1.3 + hrand(i, 2) * 0.4);
      s.visible = u > 0 && u < 1 && t < T.lane - 0.1;
      const a = hrand(i, 3) * 6.28, v = 3 + hrand(i, 4) * 5;
      s.position.set(ACC.x + Math.cos(a) * v * u * 1.2, 0.5 + (9 + hrand(i, 5) * 6) * u - 14 * u * u, ACC.z - 11 + Math.sin(a) * v * u);
      s.scale.setScalar(1.2 + 3 * u); (s.material as THREE.SpriteMaterial).opacity = 0.9 * (1 - u);
    });
    // ---- trucks ----
    const states = trucksAt(t), seen = new Set<string>();
    for (const s of states) {
      seen.add(s.id);
      let tr = this.trucks.get(s.id);
      if (!tr || tr.kind !== s.kind) { if (tr) { tr.hide(); this.root.remove(tr.root); } tr = new Truck(s.kind, this.fx); this.trucks.set(s.id, tr); this.root.add(tr.root); }
      tr.set(t, s.x, s.z, s.yaw, s.v, s.lights || night > 0.3 ? Math.max(night, 0.5) : night * 0.6, s.pitch ?? 0, s.sink ?? 0, s.rock ?? 0);
      tr.root.position.y += Math.max(0, groundY(s.x, s.z));
      tr.interior.visible = false;
    }
    for (const [id, tr] of this.trucks) if (!seen.has(id)) tr.hide();
    // the slapped truck rocks
    const rock = Math.exp(-Math.max(0, t - T.faster - 0.25) * 4) * Math.sin(Math.max(0, t - T.faster - 0.25) * 16) * (t > T.faster + 0.25 ? 1 : 0);
    this.parked.forEach((p, i) => {
      const pz = p.root.userData.pz as number, blue = p.kind === "blue";
      if (blue && t >= T.why - 0.1) { p.hide(); return; }
      p.set(t, p.root.position.x, pz, 0, 0, night * 0.5, 0, 0, i === 0 ? 0.025 * rock : 0); p.root.position.y = Math.max(0, groundY(p.root.position.x, pz)); p.puffs.forEach((q) => (q.visible = false)); p.interior.visible = false;
    });
    // ---- snowfall: a box of flakes around the camera ----
    const sn = snowAt(t);
    this.snow.visible = sn > 0 && set !== "cut";
    if (this.snow.visible) {
      const P = this.snow.geometry.attributes.position as THREE.BufferAttribute, base = (this.snow.geometry.userData.base ??= (P.array as Float32Array).slice());
      const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const C = cam.position.clone().addScaledVector(fwd, 9), Sz = 22;
      for (let i = 0; i < P.count; i++) {
        const x = ((base[i * 3] * Sz + t * 1.6 + Math.sin(t + i) * 0.3) % Sz) - Sz / 2, y = Sz / 2 - ((base[i * 3 + 1] * Sz + t * 2.2) % Sz), z = (base[i * 3 + 2] - 0.5) * Sz;
        P.setXYZ(i, C.x + x, C.y + y * 0.7, C.z + z);
      }
      P.needsUpdate = true;
      (this.snow.material as THREE.PointsMaterial).opacity = 0.9 * sn;
    }
    // ---- the cutaway set ----
    this.cut.root.visible = set === "cut";
    if (set === "cut") this.cut.update(t);
    else for (const k of ["red", "blue"] as const) this.cut.truck[k].hide();
  }
}

export { ease, lerp, deg, SL };
