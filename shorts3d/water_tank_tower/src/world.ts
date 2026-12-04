// The typhoon city: harbour, streets, a blocky skyline, the two 60-storey towers (the rival's stiff one with thick
// corner columns and X braces; the engineer's with a water tank on the roof), the crane that hoists the tank, the
// tank cutaway with its sloshing water, the apartment set (the top floor interior), rain, clouds and the end reveals.
// Units: metres. Wind/rain blow toward +x. World materials are twoTone; self-lit things are on NOINK.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Park } from "./park";
import { CityKit, PALS, facade, streetTex as streetTex2 } from "./city";
import {
  R, EN, ROOM, TOWER_H, TOWER_W, TANK, T, SHOTS, hrand, seg, ease, back, clamp, lerp, deg, builtAt, columnsAt, bracesAt, tankLift,
  rivalLean, enLean, waterTilt, moodAt, stormy, roomTilt, type Mood,
} from "./story";

// ---------------- painted textures ----------------
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
};
/** a facade tile: 8 window bays x 16 floors; the first pixel column is the plain spandrel colour (used for roofs) */
const facadeTex = (frame: string, glass: string, seed: number, lit = false) => {
  const [c, g] = canvas(256, 512), r = rng(seed);
  g.fillStyle = frame; g.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) {
    const x = 4 + col * 31.5, y = row * 32 + 6;
    const k = r();
    if (lit) { g.fillStyle = k < 0.35 ? `rgba(255,${200 + r() * 40},${120 + r() * 50},1)` : "rgba(0,0,0,0)"; g.clearRect(x - 2, y - 3, 31, 30); if (k < 0.35) g.fillRect(x, y, 26, 22); continue; }
    g.fillStyle = glass; g.fillRect(x, y, 26, 22);
    g.fillStyle = `rgba(255,255,255,${0.08 + k * 0.22})`; g.fillRect(x, y, 26, 9);
    g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, y + 16, 26, 6);
  }
  if (lit) { const d = g.getImageData(0, 0, 256, 512); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] < 200) d.data[i + 3] = 0; g.putImageData(d, 0, 0); }
  else { g.fillStyle = frame; g.fillRect(0, 0, 3, 512); }
  return tex(c);
};
const streetTex = () => {
  // one 40 m city cell: asphalt road ring (8 m), kerb, pavement, a block in the middle
  const [c, g] = canvas(512, 512), s = 512 / 40;
  g.fillStyle = "#5b5f66"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#b9b4a8"; g.fillRect(4 * s, 4 * s, 32 * s, 32 * s);
  g.fillStyle = "#cfcabd"; g.fillRect(5 * s, 5 * s, 30 * s, 30 * s);
  g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 5; g.setLineDash([30, 30]);
  g.beginPath(); g.moveTo(0, 2); g.lineTo(512, 2); g.moveTo(2, 0); g.lineTo(2, 512); g.stroke();
  return tex(c, 1, 1);
};
const seaTex = () => {
  const [c, g] = canvas(512, 512), r = rng(5);
  g.fillStyle = "#2a6fb4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(160,215,255,${0.3 + r() * 0.4})`; const x = r() * 512, y = r() * 512, w = 16 + r() * 40; g.beginPath(); g.ellipse(x, y, w, 2.5, 0, 0, 7); g.fill(); }
  return tex(c, 50, 25);
};
const latticeTex = (col: string, ry = 8) => {
  const [c, g] = canvas(128, 512);
  g.fillStyle = col; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "rgba(40,30,10,0.75)"; g.lineWidth = 6;
  for (let y = -128; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 64); g.moveTo(128, y); g.lineTo(0, y + 64); g.stroke(); }
  g.fillStyle = "rgba(40,30,10,0.35)"; g.fillRect(0, 0, 10, 512); g.fillRect(118, 0, 10, 512);
  return tex(c, 1, ry);
};
const cloudTex = (seed: number) => {
  const [c, g] = canvas(512, 256), r = rng(seed);
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) blobs.push([90 + r() * 330, 150 - r() * 70, 40 + r() * 60]);
  g.fillStyle = "#c9d2e6"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x, y + 14, rr, 0, 7); g.fill(); }
  g.fillStyle = "#ffffff"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x - 4, y, rr * 0.92, 0, 7); g.fill(); }
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(0.82, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
  return tex(c);
};
const wallpaperTex = (base: string, motif: string) => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = motif;
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.beginPath(); g.ellipse(x + (y % 128 ? 32 : 0) + 16, y + 32, 7, 11, 0, 0, 7); g.fill(); }
  return tex(c, 4, 2);
};
const woodTex = () => {
  const [c, g] = canvas(256, 256), r = rng(12);
  g.fillStyle = "#b07a4a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#a26d40" : "#bb8552"; g.fillRect(0, i * 32, 256, 30); }
  g.strokeStyle = "rgba(80,45,20,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 4, 160, y - 4, 256, y + 2); g.stroke(); }
  return tex(c, 3, 3);
};
const paintingTex = () => {
  const [c, g] = canvas(256, 192);
  const sky = g.createLinearGradient(0, 0, 0, 192); sky.addColorStop(0, "#f6c27a"); sky.addColorStop(1, "#f08a5a");
  g.fillStyle = sky; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#3f6fae"; g.fillRect(0, 120, 256, 72);
  g.fillStyle = "#fff1c8"; g.beginPath(); g.arc(170, 100, 26, 0, 7); g.fill();
  g.fillStyle = "#2c3d5c"; g.beginPath(); g.moveTo(0, 125); g.lineTo(70, 70); g.lineTo(130, 125); g.fill();
  return tex(c);
};

const louvreTex = (col: string) => {
  const [c, g] = canvas(64, 64);
  g.fillStyle = col; g.fillRect(0, 0, 64, 64);
  for (let y = 4; y < 64; y += 8) { g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, y, 64, 3); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y + 3, 64, 1); }
  return tex(c, 8, 1);
};
const steelTex = () => {
  const [c, g] = canvas(256, 128);
  g.fillStyle = "#cfd5db"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x = i * 64, y = j * 64;
    const gr = g.createLinearGradient(x, y, x + 64, y + 64); gr.addColorStop(0, "#e2e7ec"); gr.addColorStop(1, "#bfc6ce");
    g.fillStyle = gr; g.fillRect(x + 2, y + 2, 60, 60);
    g.fillStyle = "#7e8893"; for (let k = 6; k < 62; k += 8) { g.fillRect(x + k, y + 4, 2, 2); g.fillRect(x + k, y + 58, 2, 2); g.fillRect(x + 4, y + k, 2, 2); g.fillRect(x + 58, y + k, 2, 2); }
  }
  g.fillStyle = "#8b95a0"; g.fillRect(0, 62, 256, 4);
  return tex(c, 1, 1);
};
const damaskTex = (base: string, motif: string, stripe: string) => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = stripe; for (let x = 0; x < 256; x += 64) g.fillRect(x + 28, 0, 8, 256);
  g.fillStyle = motif;
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) {
    const cx = x + 32 + (y % 128 ? 32 : 0) - 32, cy = y + 32;
    g.beginPath(); g.ellipse(cx, cy, 6, 12, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx - 9, cy + 4, 4, 7, 0.6, 0, 7); g.ellipse(cx + 9, cy + 4, 4, 7, -0.6, 0, 7); g.fill();
    g.beginPath(); g.arc(cx, cy - 16, 3, 0, 7); g.fill();
  }
  return tex(c, 4, 2);
};
const rugTex = () => {
  const [c, g] = canvas(256, 256);
  const cols = ["#b8423a", "#f0d9a8", "#2f5f8a", "#e6b04a", "#b8423a", "#f0d9a8", "#3f7a52"];
  cols.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(128, 128, 128 - i * 17, 0, 7); g.fill(); });
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30); g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); g.stroke(); }
  return tex(c);
};
const chinaTex = () => {
  // lathe v runs along the profile (0 = foot, ~0.5 = rim, then inside): a cobalt band with white dots below a gold line
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#2a55a8"; g.fillRect(0, 256 * (1 - 0.46), 256, 256 * 0.07);
  g.fillStyle = "#ffffff"; for (let x = 4; x < 256; x += 16) { g.beginPath(); g.arc(x, 256 * (1 - 0.425), 2.6, 0, 7); g.fill(); }
  g.fillStyle = "#e0b040"; g.fillRect(0, 256 * (1 - 0.35), 256, 4);
  return tex(c);
};
const laceTex = () => {
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#fffdf6";
  g.beginPath(); for (let k = 0; k <= 64; k++) { const a = (k / 64) * Math.PI * 2, r = 118 + 8 * Math.cos(a * 24); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
  g.globalCompositeOperation = "destination-out";
  for (let ring = 40; ring < 110; ring += 18) for (let k = 0; k < Math.floor(ring / 4); k++) { const a = (k / Math.floor(ring / 4)) * Math.PI * 2; g.beginPath(); g.arc(128 + Math.cos(a) * ring, 128 + Math.sin(a) * ring, 4, 0, 7); g.fill(); }
  return tex(c);
};
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 32) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };
/** a box whose side faces tile the facade texture (8 bays = 24 m wide, 16 floors = 52.8 m tall); roof/floor sample the spandrel */
const facadeBox = (w: number, h: number, d: number) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i);
    if (f === 2 || f === 3) uv.setXY(i, 0.002, 0.5);
    else uv.setXY(i, u * (f < 2 ? d : w) / 24, v * h / 52.8);
  }
  return g;
};

// ---------------- moods ----------------
type MoodP = { lit: number[]; shade: number[]; lift: number[]; top: string; hor: string; fog: string; sat: number; sun: number[]; sunCol: string; cloud: string; char: number[]; far: number };
const MOODS: Record<Mood, MoodP> = {
  day: { lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], top: "#3e7fd2", hor: "#bcd3ec", fog: "#bcd3ec", sat: 1.08, sun: [0.5, 0.62, 0.6], sunCol: "#fff3e0", cloud: "#ffffff", char: [1.0, 0.94, 0.92], far: 3400 },
  storm: { lit: [0.92, 0.96, 1.04], shade: [0.3, 0.33, 0.43], lift: [0.05, 0.06, 0.1], top: "#3c4658", hor: "#7d8796", fog: "#7a8493", sat: 0.78, sun: [0.3, 0.8, 0.5], sunCol: "#e6ecf5", cloud: "#5a6475", char: [0.9, 0.92, 0.98], far: 1500 },
  night: { lit: [0.42, 0.5, 0.85], shade: [0.1, 0.11, 0.22], lift: [0.02, 0.03, 0.08], top: "#060b20", hor: "#26355e", fog: "#1a2647", sat: 0.78, sun: [-0.4, 0.7, 0.6], sunCol: "#b8c8ff", cloud: "#2c3858", char: [0.55, 0.62, 0.92], far: 1500 },
  golden: { lit: [1.62, 1.16, 0.8], shade: [0.27, 0.25, 0.42], lift: [0.06, 0.05, 0.1], top: "#5a78bf", hor: "#ffc48c", fog: "#f0bd98", sat: 1.1, sun: [0.75, 0.3, 0.45], sunCol: "#ffcf9e", cloud: "#ffe0c4", char: [1.0, 0.86, 0.76], far: 3400 },
};
const mixCol = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);

// ---------------- the hero towers ----------------
class Tower {
  group = new THREE.Group();   // pivot at the base: lean rotates about z here
  body = new THREE.Group();    // scaled in y while being built
  cols: THREE.Mesh[] = [];
  braces: THREE.Mesh[][] = [];
  lit: THREE.Mesh;
  special: THREE.Mesh[] = [];
  constructor(public pos: THREE.Vector3, frame: string, glass: string, seed: number, heavy: boolean) {
    const G = this.group, W = TOWER_W, H = TOWER_H;
    G.position.copy(pos);
    const m = lam({ map: facade(heavy ? "glass" : "ribbon", frame, glass, seed, heavy ? "#8d939c" : "#b9b6ad") });
    const core = new THREE.Mesh(facadeBox(W, H, W), m); core.position.y = H / 2;
    const crown = box(W + 1.2, 1.4, W + 1.2, lam({ color: frame }), 0, H + 0.7, 0);
    const lobby = box(W + 0.6, 6, W + 0.6, lam({ color: "#3a4150" }), 0, 3, 0);
    this.body.add(core, crown, lobby);
    // facade relief: vertical fins on every face, two mechanical belts with louvres, a lobby with glass doors
    const fin = lam({ color: mixCol(frame, "#000000", heavy ? 0.25 : 0.12).getStyle() });
    const belt = lam({ map: louvreTex(mixCol(frame, "#000000", 0.3).getStyle()) });
    for (let k = -2; k <= 2; k++) {
      const o = k * (W / 5);
      this.body.add(box(0.7, H - 6, 0.7, fin, o, 6 + (H - 6) / 2, W / 2 + 0.3), box(0.7, H - 6, 0.7, fin, o, 6 + (H - 6) / 2, -W / 2 - 0.3));
      this.body.add(box(0.7, H - 6, 0.7, fin, W / 2 + 0.3, 6 + (H - 6) / 2, o), box(0.7, H - 6, 0.7, fin, -W / 2 - 0.3, 6 + (H - 6) / 2, o));
    }
    for (const y of [H / 3, (2 * H) / 3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 4, W + 1.4), belt); b.position.y = y; this.body.add(b); }
    const door = lam({ color: "#2b4c5e" }), canopy = lam({ color: mixCol(frame, "#000000", 0.35).getStyle() });
    this.body.add(box(10, 4.2, 0.3, door, 0, 2.1, W / 2 + 0.35), box(12, 0.5, 2.2, canopy, 0, 4.8, W / 2 + 1.2));
    for (const x of [-3.3, 0, 3.3]) this.body.add(box(0.15, 4.2, 0.4, canopy, x, 2.1, W / 2 + 0.5));
    if (heavy) { // the rival gets a crown + mast
      this.body.add(box(W * 0.62, 7, W * 0.62, lam({ map: louvreTex("#59606b") }), 0, H + 1.4 + 3.5, 0), box(W * 0.66, 0.8, W * 0.66, canopy, 0, H + 1.4 + 7.2, 0));
      this.body.add(cyl(0.4, 0.8, 26, lam({ color: "#d9dde0" }), 0, H + 1.4 + 7.6 + 13, 0, 10));
    }
    // roof parapet (a low wall round the edge)
    const pm = lam({ color: frame });
    for (const s of [-1, 1]) { this.body.add(box(W, 1.3, 0.5, pm, 0, H + 1.4 + 0.65, s * (W / 2 - 0.25))); this.body.add(box(0.5, 1.3, W, pm, s * (W / 2 - 0.25), H + 1.4 + 0.65, 0)); }
    G.add(this.body);
    // night windows: an emissive overlay on the two faces the cameras see
    const litTex = facadeTex(frame, glass, seed + 7, true); litTex.repeat.set(W / 24, H / 52.8);
    const lm = new THREE.MeshBasicMaterial({ map: litTex, transparent: true, depthWrite: false, color: new THREE.Color(1.6, 1.35, 1.0), fog: false });
    this.lit = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lm); this.lit.position.set(0, H / 2, W / 2 + 0.05); this.lit.layers.set(NOINK);
    const lit2 = this.lit.clone(); lit2.position.set(W / 2 + 0.05, H / 2, 0); lit2.rotation.y = Math.PI / 2;
    this.body.add(this.lit, lit2);
    if (heavy) {
      const steel = lam({ color: "#2e3440" });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = box(1, H, 1, steel, sx * W / 2, H / 2, sz * W / 2); this.cols.push(c); this.body.add(c); }
      // X braces on the front (+z) and right (+x) faces, five 40 m modules
      const bm = lam({ color: "#59606b" });
      const L = Math.hypot(W, 40), ang = Math.atan2(40, W);
      for (let k = 0; k < 5; k++) {
        const set: THREE.Mesh[] = [];
        for (const face of [0, 1]) for (const s of [-1, 1]) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.6, 0.8), bm);
          const piv = new THREE.Group();
          if (face === 0) { piv.position.set(0, 20 + k * 40, W / 2 + 0.6); b.rotation.z = s * ang; }
          else { piv.position.set(W / 2 + 0.6, 20 + k * 40, 0); piv.rotation.y = Math.PI / 2; b.rotation.z = s * ang; }
          piv.add(b); this.body.add(piv); set.push(b);
        }
        this.braces.push(set);
      }
      // three lit windows near the top: the three families
      const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.2), fog: false });
      for (const [x, y] of [[-7, H - 14], [5, H - 24], [-1, H - 34]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.1), sm); w.position.set(x, y, W / 2 + 0.12); w.layers.set(NOINK); this.special.push(w); this.body.add(w); }
    }
  }
  set(built: number, lean: number) {
    this.body.scale.y = Math.max(0.001, built);
    this.body.visible = built > 0.002;
    this.group.rotation.z = -lean;
  }
}

// ---------------- the water tank (on the engineer's roof) ----------------
class Tank {
  group = new THREE.Group();
  front: THREE.Mesh;
  water: { front: THREE.Mesh; top: THREE.Mesh; n: number };
  arrows: { sway: THREE.Mesh; water: THREE.Mesh };
  constructor() {
    const { w, h, d } = TANK, G = this.group;
    const shell = lam({ map: steelTex() }), rib = lam({ color: "#9aa3ae" }), inner = lam({ color: "#7d8b99" });
    G.add(box(w + 0.6, 0.5, d + 0.6, shell, 0, 0.25, 0));                 // floor slab
    G.add(box(w + 0.6, h, 0.3, shell, 0, h / 2 + 0.5, -d / 2 - 0.15));     // back wall
    for (const s of [-1, 1]) G.add(box(0.3, h, d + 0.6, shell, s * (w / 2 + 0.15), h / 2 + 0.5, 0));
    G.add(box(w - 0.2, h - 0.2, 0.05, inner, 0, h / 2 + 0.5, -d / 2 + 0.05));
    // the front wall (cut away for the explainer) with ribs; pivots at its base
    this.front = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, h, 0.3), shell);
    this.front.geometry.translate(0, h / 2, 0); this.front.position.set(0, 0.5, d / 2 + 0.15);
    for (let k = -2; k <= 2; k++) { const r = box(0.35, h, 0.25, rib, k * (w / 5), h / 2, 0.25); this.front.add(r); }
    const band = box(w + 0.6, 0.35, 0.4, rib, 0, h * 0.5, 0.1); this.front.add(band);
    G.add(this.front);
    // a lid rim and a little access ladder
    G.add(box(w + 0.9, 0.35, 0.5, rib, 0, h + 0.5, -d / 2 - 0.1));
    for (const s of [-1, 1]) G.add(box(0.5, 0.35, d + 0.9, rib, s * (w / 2 + 0.2), h + 0.5, 0));
    // an access ladder on the right side and the outlet pipe down to the roof
    const lad = lam({ color: "#e0a526" }), pipe = lam({ color: "#4f6b85" });
    for (const dz of [-0.45, 0.45]) G.add(box(0.12, h + 1.6, 0.12, lad, w / 2 + 0.55, (h + 1.6) / 2, 2 + dz));
    for (let y = 0.6; y < h + 1.4; y += 0.6) G.add(box(0.1, 0.08, 0.9, lad, w / 2 + 0.55, y, 2));
    G.add(cyl(0.35, 0.35, 3.5, pipe, -w / 2 + 1.5, -1.2, d / 2 + 0.7, 12), box(0.9, 0.9, 1.4, pipe, -w / 2 + 1.5, 0.6, d / 2 + 0.45));
    // water: a front face and a top surface whose heights are updated per frame
    const n = 40;
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(w, 1, n, 1), lam({ color: "#2f86d6", side: THREE.DoubleSide }));
    wf.position.set(0, 0.5, d / 2 - 0.05);
    const wt = new THREE.Mesh(new THREE.PlaneGeometry(w, d - 0.2, n, 1), lam({ color: "#7cc8f4", side: THREE.DoubleSide }));
    wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.5, 0);
    G.add(wf, wt);
    this.water = { front: wf, top: wt, n };
    // the explainer arrows: orange = the building's sway, blue = the water going the other way
    const arrowGeo = () => {
      const s = new THREE.Shape(); s.moveTo(-3, -0.55); s.lineTo(1.6, -0.55); s.lineTo(1.6, -1.4); s.lineTo(3.4, 0); s.lineTo(1.6, 1.4); s.lineTo(1.6, 0.55); s.lineTo(-3, 0.55); s.closePath();
      return new THREE.ShapeGeometry(s);
    };
    const mk = (col: THREE.Color) => { const m = new THREE.Mesh(arrowGeo(), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false, fog: false })); m.layers.set(NOINK); m.renderOrder = 8; return m; };
    this.arrows = { sway: mk(new THREE.Color(0.95, 0.3, 0.06)), water: mk(new THREE.Color(0.05, 0.45, 0.95)) };
    this.arrows.sway.position.set(0, h + 4.5, d / 2);
    this.arrows.water.position.set(0, h * 0.42, d / 2 + 0.6);
    G.add(this.arrows.sway, this.arrows.water);
  }
  /** cut 0..1 removes the front wall; slope = height difference right-left (m); arrows a = lean direction (-1..1) */
  update(t: number, cut: number, slope: number, lean01: number, arrowsOn: number) {
    const { w, h } = TANK, level = h * 0.55;
    this.front.scale.y = Math.max(0.001, 1 - ease(cut));
    this.front.visible = cut < 0.999;
    const fill = (geo: THREE.BufferGeometry, isTop: boolean) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), u = x / w;
        const ripple = 0.22 * Math.sin(u * 9 - t * 3.1) + 0.12 * Math.sin(u * 17 + t * 4.3);
        const y = level + slope * u + ripple * clamp(0.3 + Math.abs(slope) / 3);
        if (isTop) p.setZ(i, y); // the top plane is rotated: its local z is world y
        else p.setY(i, p.getY(i) > 0 ? y : 0);
      }
      p.needsUpdate = true; geo.computeVertexNormals();
    };
    fill(this.water.front.geometry, false);
    // the top surface: rotated -90 about x, so local z maps to world +y
    const tp = this.water.top.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const u = tp.getX(i) / w, ripple = 0.22 * Math.sin(u * 9 - t * 3.1) + 0.12 * Math.sin(u * 17 + t * 4.3);
      tp.setZ(i, level + slope * u + ripple * clamp(0.3 + Math.abs(slope) / 3));
    }
    tp.needsUpdate = true; this.water.top.geometry.computeVertexNormals();
    // arrows
    const a = this.arrows, sgn = lean01 >= 0 ? 1 : -1, mag = clamp(Math.abs(lean01) * 1.6);
    a.sway.visible = a.water.visible = arrowsOn > 0.01;
    a.sway.scale.set(sgn * (0.5 + 0.7 * mag), 1, 1);
    a.water.scale.set(-sgn * (0.5 + 0.7 * mag), 1, 1);
    (a.sway.material as THREE.MeshBasicMaterial).opacity = arrowsOn * clamp(mag * 2);
    (a.water.material as THREE.MeshBasicMaterial).opacity = arrowsOn * clamp(mag * 2);
  }
}

// a wooden dining chair facing +z: turned legs, a cushion, a curved top rail with slats
const chairGroup = (x: number, z: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const wood = lam({ color: "#8a5530" }), dark = lam({ color: "#6a3f22" }), cush = lam({ color: "#c9493f" });
  for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.add(cyl(0.018, 0.026, 0.44, dark, dx, 0.22, dz, 10), cyl(0.032, 0.032, 0.04, wood, dx, 0.3, dz, 10));
  g.add(box(0.48, 0.05, 0.48, wood, 0, 0.465, 0));
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), cush); c.position.y = 0.52; g.add(c);
  for (const dx of [-0.2, 0.2]) g.add(cyl(0.02, 0.02, 0.62, dark, dx, 0.79, -0.21, 10));
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 24, 1, true, -0.55, 1.1), wood); rail.material.side = THREE.DoubleSide; rail.position.set(0, 1.03, 0.17); rail.rotation.y = Math.PI; g.add(rail);
  for (const dx of [-0.1, 0, 0.1]) g.add(box(0.035, 0.42, 0.02, wood, dx, 0.77, -0.21));
  return g;
};

// ---------------- the apartment set ----------------
class Room {
  root = new THREE.Group();
  tilt = new THREE.Group();
  content = new THREE.Group();
  chand = new THREE.Group();
  walls: THREE.MeshLambertMaterial[] = [];
  paper = { rival: damaskTex("#8fb0cc", "rgba(255,255,255,0.4)", "rgba(255,255,255,0.12)"), pool: damaskTex("#e8c98c", "rgba(255,250,235,0.45)", "rgba(180,120,50,0.12)") };
  view: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  tea: { mesh: THREE.Mesh; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture }[] = [];
  frame: THREE.Group;
  steam: { s: THREE.Sprite; x: number; y: number; z: number; k: number }[] = [];
  constructor() {
    this.root.position.copy(ROOM);
    this.tilt.position.set(0, -8, 0); this.content.position.set(0, 8, 0);
    this.root.add(this.tilt); this.tilt.add(this.content);
    const C = this.content;
    const wall = lam({ map: this.paper.rival }); this.walls.push(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), lam({ map: woodTex() })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1.5); C.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), lam({ color: "#f2ede4", side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.1, 1.5); C.add(ceil);
    // back wall with a big window (four wall pieces round the opening)
    const Wb = 9, Hh = 3.1, wx0 = -0.6, wx1 = 3.0, wy0 = 0.85, wy1 = 2.7, z = -2.5;
    const piece = (x0: number, x1: number, y0: number, y1: number) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), wall); p.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); C.add(p); };
    piece(-Wb / 2, wx0, 0, Hh); piece(wx1, Wb / 2, 0, Hh); piece(wx0, wx1, 0, wy0); piece(wx0, wx1, wy1, Hh);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6, Hh), wall); p.rotation.y = s * -Math.PI / 2; p.position.set(s * Wb / 2 * 0.62, Hh / 2, 0.5); C.add(p); }
    // window view (painted every frame) and mullions
    const [vc, vg] = canvas(512, 256);
    const vt = new THREE.CanvasTexture(vc); vt.colorSpace = THREE.SRGBColorSpace;
    const vw = new THREE.Mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), new THREE.MeshBasicMaterial({ map: vt, fog: false }));
    vw.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, z - 0.05); vw.layers.set(NOINK); C.add(vw);
    this.view = { cv: vc, g: vg, tex: vt };
    const mull = lam({ color: "#f4f1ea" });
    C.add(box(wx1 - wx0, 0.08, 0.12, mull, (wx0 + wx1) / 2, wy0, z + 0.03), box(wx1 - wx0, 0.08, 0.12, mull, (wx0 + wx1) / 2, wy1, z + 0.03));
    for (const x of [wx0, (wx0 + wx1) / 2, wx1]) C.add(box(0.08, wy1 - wy0, 0.12, mull, x, (wy0 + wy1) / 2, z + 0.03));
    C.add(box(wx1 - wx0 + 0.3, 0.06, 0.3, mull, (wx0 + wx1) / 2, wy0 - 0.03, z + 0.12));
    // skirting
    C.add(box(Wb, 0.12, 0.04, lam({ color: "#f4f1ea" }), 0, 0.06, z + 0.02));
    // a framed painting on the back wall (it tilts in the rocking tower)
    this.frame = new THREE.Group(); this.frame.position.set(-2.1, 2.45, z + 0.04);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.66), lam({ map: paintingTex() })); pic.position.set(0, -0.36, 0.03);
    this.frame.add(box(1.02, 0.78, 0.04, lam({ color: "#8a5a2e" }), 0, -0.36, 0), pic);
    C.add(this.frame);
    // round wooden table, porcelain cups on saucers (lathe-turned, cobalt band + gold rim), spoons, a teapot
    const tab = lam({ map: woodTex() }), tabD = lam({ color: "#6a3f22" });
    C.add(cyl(0.55, 0.55, 0.05, tab, 0.2, 0.72, 0.1, 48), cyl(0.56, 0.53, 0.03, tabD, 0.2, 0.685, 0.1, 48), cyl(0.05, 0.07, 0.66, tabD, 0.2, 0.36, 0.1, 16), cyl(0.3, 0.34, 0.04, tabD, 0.2, 0.02, 0.1, 32));
    const chinaM = lam({ map: chinaTex(), side: THREE.DoubleSide }), white = lam({ color: "#fbf8f2" }), gold = lam({ color: "#e0b040" }), silver = lam({ color: "#9aa4b0" });
    const lathe = (pts: number[][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    const cupGeo = lathe([[0, 0], [0.026, 0], [0.027, 0.004], [0.036, 0.02], [0.044, 0.045], [0.048, 0.062], [0.045, 0.063], [0.0415, 0.046], [0.034, 0.022], [0.02, 0.009], [0, 0.009]]);
    const saucerGeo = lathe([[0, 0], [0.035, 0], [0.04, 0.003], [0.07, 0.009], [0.079, 0.014], [0.076, 0.0155], [0.066, 0.011], [0.04, 0.0065], [0, 0.0065]]);
    for (const [x, zz] of [[0.3, 0.36], [-0.02, 0.0]]) {
      const top = 0.747;
      const sc = new THREE.Mesh(saucerGeo, white); sc.position.set(x, top, zz); C.add(sc);
      const sr = new THREE.Mesh(new THREE.TorusGeometry(0.0775, 0.0016, 6, 48), gold); sr.rotation.x = Math.PI / 2; sr.position.set(x, top + 0.0148, zz); C.add(sr);
      const cup = new THREE.Mesh(cupGeo, chinaM); cup.position.set(x, top + 0.0065, zz); C.add(cup);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0465, 0.0017, 6, 48), gold); rim.rotation.x = Math.PI / 2; rim.position.set(x, top + 0.0065 + 0.0625, zz); C.add(rim);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0068, 12, 28, Math.PI * 1.25), chinaM); handle.rotation.z = -Math.PI * 0.625; handle.position.set(x + 0.052, top + 0.0065 + 0.036, zz); C.add(handle);
      // teaspoon on the saucer
      const sp = new THREE.Group(); sp.position.set(x - 0.02, top + 0.012, zz + 0.058); sp.rotation.y = 0.35;
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 8), silver); bowl.scale.set(1, 0.3, 0.7); bowl.position.x = 0.04; sp.add(bowl, box(0.07, 0.002, 0.005, silver, 0, 0.002, 0)); C.add(sp);
      const [tc, tg] = canvas(128, 128);
      const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
      const tea = new THREE.Mesh(new THREE.CircleGeometry(0.0423, 48), new THREE.MeshLambertMaterial({ map: tt }));
      tea.rotation.x = -Math.PI / 2; tea.position.set(x, top + 0.0065 + 0.05, zz); C.add(tea);
      this.tea.push({ mesh: tea, cv: tc, g: tg, tex: tt });
      for (let k = 0; k < 3; k++) { const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(255,255,255,1)"), transparent: true, depthWrite: false, opacity: 0 })); st.layers.set(NOINK); st.position.set(x, top + 0.08, zz); C.add(st); this.steam.push({ s: st, x, y: top + 0.07, z: zz, k }); }
    }
    // teapot
    const potG = lathe([[0, 0], [0.05, 0], [0.075, 0.03], [0.085, 0.07], [0.075, 0.11], [0.05, 0.13], [0.03, 0.135], [0, 0.135]]);
    const pot = new THREE.Group(); pot.position.set(0.42, 0.747, -0.2);
    pot.add(new THREE.Mesh(potG, chinaM));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), white); lid.position.y = 0.133; pot.add(lid);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), gold); knob.position.y = 0.172; pot.add(knob);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.11, 12), white); spout.position.set(-0.1, 0.085, 0); spout.rotation.z = 0.85; pot.add(spout);
    const ph = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 10, 24, Math.PI * 1.2), white); ph.rotation.z = -Math.PI * 0.6; ph.position.set(0.085, 0.07, 0); pot.add(ph);
    C.add(pot);
    // two proper wooden chairs (turned legs, cushion, slatted back) facing the room, behind the table
    for (const [x, zz] of [[-0.42, -0.62], [0.86, -0.62]]) C.add(chairGroup(x, zz));
    // floor lamp with a glow
    C.add(cyl(0.02, 0.02, 1.5, lam({ color: "#2f3440" }), -2.4, 0.75, -1.6, 8), cyl(0.14, 0.24, 0.3, lam({ color: "#f6e3b4" }), -2.4, 1.6, -1.6, 20));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(255,220,160,1)"), color: new THREE.Color(1.6, 1.3, 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.set(-2.4, 1.6, -1.6); glow.scale.setScalar(1.6); glow.layers.set(NOINK); C.add(glow);
    // the chandelier: pivot at the ceiling
    this.chand.position.set(0, 3.1, -0.4);
    const brass = lam({ color: "#d9a520" });
    this.chand.add(cyl(0.012, 0.012, 0.7, brass, 0, -0.35, 0, 8), cyl(0.1, 0.04, 0.16, brass, 0, -0.76, 0, 16));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 40), brass); ring.rotation.x = Math.PI / 2; ring.position.y = -0.82; this.chand.add(ring);
    const bulbM = new THREE.SpriteMaterial({ map: glowTex("rgba(255,236,190,1)"), color: new THREE.Color(2.2, 1.9, 1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2, x = Math.cos(a) * 0.36, zz = Math.sin(a) * 0.36;
      this.chand.add(cyl(0.035, 0.05, 0.09, lam({ color: "#fff4d6" }), x, -0.76, zz, 12));
      const b = new THREE.Sprite(bulbM); b.position.set(x, -0.68, zz); b.scale.setScalar(0.28); b.layers.set(NOINK); this.chand.add(b);
      for (let j = 0; j < 2; j++) { const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), lam({ color: "#dff2ff" })); drop.position.set(x * (1 + 0.15 * j), -0.9 - 0.06 * j, zz * (1 + 0.15 * j)); this.chand.add(drop); }
    }
    C.add(this.chand);
    // wainscot panelling + chair rail along the back wall, a round rug, a sideboard with books and a vase, a plant
    const pan = lam({ color: "#f1ece2" }), panD = lam({ color: "#ddd5c6" });
    C.add(box(Wb, 0.85, 0.03, pan, 0, 0.425, z + 0.02), box(Wb, 0.06, 0.07, pan, 0, 0.86, z + 0.04));
    for (let x = -4.2; x < 4.3; x += 0.75) C.add(box(0.55, 0.55, 0.02, panD, x, 0.45, z + 0.045));
    for (const sx of [-1, 1]) { const wpan = box(0.03, 0.85, 6, pan, sx * Wb / 2 * 0.62 - sx * 0.02, 0.425, 0.5); C.add(wpan); }
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), lam({ map: rugTex() })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.01, 0.1); C.add(rug);
    const sb = lam({ color: "#6b3f22" }), sbL = lam({ color: "#8a5530" });
    C.add(box(1.3, 0.75, 0.42, sb, -2.1, 0.45, z + 0.25), box(1.36, 0.05, 0.46, sbL, -2.1, 0.85, z + 0.25));
    for (const x of [-2.42, -1.78]) C.add(box(0.55, 0.5, 0.02, sbL, x, 0.45, z + 0.47));
    const bookCols = ["#c0392b", "#2e86c1", "#f1c40f", "#27ae60", "#8e44ad", "#e67e22"];
    bookCols.forEach((bc, i) => C.add(box(0.06, 0.22 + (i % 3) * 0.03, 0.18, lam({ color: bc }), -1.65 + i * 0.07, 0.99 + (i % 3) * 0.015, z + 0.25)));
    C.add(cyl(0.07, 0.1, 0.28, lam({ color: "#2f8f9d" }), -2.5, 1.01, z + 0.25, 16));
    for (let k = 0; k < 5; k++) C.add(cyl(0.004, 0.004, 0.3, lam({ color: "#3f7a32" }), -2.5 + (k - 2) * 0.03, 1.25, z + 0.25, 4), new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 0), lam({ color: ["#ff6f61", "#ffd23f", "#ffffff"][k % 3] })).translateX(-2.5 + (k - 2) * 0.04).translateY(1.42).translateZ(z + 0.25));
    const potM = lam({ color: "#c4673e" }), leaf = lam({ color: "#3f8a45" }), leaf2 = lam({ color: "#62ad45" });
    C.add(cyl(0.2, 0.15, 0.4, potM, 2.45, 0.2, -1.9, 16));
    for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), k % 2 ? leaf : leaf2); b.scale.set(1, 1.4, 0.6); b.position.set(2.45 + Math.cos(k * 0.9) * 0.18, 0.75 + (k % 3) * 0.22, -1.9 + Math.sin(k * 0.9) * 0.12); b.rotation.z = Math.cos(k) * 0.5; C.add(b); }
  }
  update(t: number, which: "rival" | "pool", m: Mood) {
    const tilt = roomTilt(t, which);
    this.tilt.rotation.z = -tilt;
    this.walls[0].map = which === "rival" ? this.paper.rival : this.paper.pool;
    // the chandelier hangs plumb and lags: relative to the room it swings the other way, overshooting
    this.chand.rotation.z = tilt * 1.0 + (which === "rival" ? 1.4 * (roomTilt(t - 0.4, which) - tilt) * 3 : 0);
    this.frame.rotation.z = which === "rival" ? tilt * 1.6 : 0.02;
    // tea: concentric ripples that scale with the motion
    const motion = which === "rival" ? clamp(Math.abs(tilt) / (2 * deg)) : 0.04;
    for (const tc of this.tea) {
      const g = tc.g;
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "#9a5422"); gr.addColorStop(0.8, "#7a3f17"); gr.addColorStop(1, "#4e260c");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = `rgba(255,214,160,${0.05 + 0.35 * motion})`; g.lineWidth = 2.5;
      for (let k = 0; k < 4; k++) { const r = ((t * 14 + k * 16) % 64); g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
      g.fillStyle = "rgba(255,244,226,0.55)"; g.beginPath(); g.ellipse(44, 42, 16, 5, -0.6, 0, 7); g.fill();
      g.fillStyle = "rgba(255,244,226,0.25)"; g.beginPath(); g.ellipse(84, 88, 8, 3, -0.6, 0, 7); g.fill();
      tc.tex.needsUpdate = true;
    }
    for (const st of this.steam) {
      const u = ((t * 0.45 + st.k / 3) % 1);
      st.s.visible = which === "pool";
      st.s.position.set(st.x + 0.012 * Math.sin(t * 2 + st.k * 2 + u * 6), st.y + 0.02 + u * 0.16, st.z);
      st.s.scale.setScalar(0.03 + u * 0.07);
      (st.s.material as THREE.SpriteMaterial).opacity = 0.32 * Math.sin(u * Math.PI);
    }
    // the view out of the window
    const g = this.view.g, st = m === "storm" || m === "night";
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, st ? (m === "night" ? "#0b1230" : "#4a5466") : "#5d97dc"); sky.addColorStop(1, st ? (m === "night" ? "#2a3a66" : "#8a94a3") : "#cfe0f2");
    g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
    const r = rng(77);
    for (let i = 0; i < 14; i++) { const x = r() * 512, w = 30 + r() * 50, h = 60 + r() * 150; g.fillStyle = st ? "#3b4352" : "#8ea3bd"; g.fillRect(x, 256 - h + (tilt * 400), w, h + 40); }
    if (st) {
      g.strokeStyle = "rgba(220,230,255,0.55)"; g.lineWidth = 2;
      for (let i = 0; i < 90; i++) { const x = (hrand(i, 1) * 640 + t * 900) % 640 - 64, y = (hrand(i, 2) * 300 + t * 420) % 300 - 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y + 14); g.stroke(); }
    }
    this.view.tex.needsUpdate = true;
  }
}

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  fog = new THREE.Fog("#bcd3ec", 350, 3400);
  rival = new Tower(R, "#8e97a6", "#41536e", 3, true);
  en = new Tower(EN, "#e8e4da", "#5fa8c8", 4, false);
  tank = new Tank();
  room = new Room();
  landmarks: { g: THREE.Group; ph: number; xray: THREE.Mesh }[] = [];
  ghosts: { g: THREE.Group; d: number }[] = [];
  clouds: { s: THREE.Sprite; p: THREE.Vector3; storm: boolean }[] = [];
  rain: THREE.Mesh[] = [];
  sea: THREE.Mesh;
  cranes: { g: THREE.Group; hook: THREE.Mesh; cable: THREE.Mesh; trolley: THREE.Mesh }[] = [];
  site: THREE.Group = new THREE.Group();
  lamp: THREE.Sprite;
  enXray: THREE.Mesh;
  park = new Park();
  glows: THREE.Sprite[] = [];

  constructor() {
    const Rt = this.root;
    Rt.add(this.sun, this.sun.target);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 hor; uniform vec3 low; varying vec3 vP; void main(){ float e = vP.y; vec3 c = e > 0.0 ? mix(hor, top, pow(smoothstep(0.0, 0.55, e), 0.7)) : mix(hor, low, smoothstep(0.0, 0.2, -e)); gl_FragColor = vec4(c, 1.0); }",
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    // ground (streets tile every 40 m), the harbour and the promenade
    const st = streetTex2(); st.repeat.set(160, 80); st.offset.set(0.5, 0.5);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6400, 3200), lam({ map: st }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 1300); Rt.add(ground);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(250, 150), lam({ color: "#d8d2c3" }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.03, 70); Rt.add(plaza);
    const prom = new THREE.Mesh(new THREE.PlaneGeometry(6400, 40), lam({ color: "#cdbf9c" }));
    prom.rotation.x = -Math.PI / 2; prom.position.set(0, 0.04, -280); Rt.add(prom);
    Rt.add(box(6400, 2.5, 3, lam({ color: "#9a958a" }), 0, -0.6, -300));
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(6400, 3000), lam({ map: seaTex() }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(0, -1.2, -1800); Rt.add(this.sea);
    // mountains behind the city
    const mtnA = lam({ color: "#5f9a5c" }), mtnB = lam({ color: "#7aa889" });
    for (let i = 0; i < 14; i++) { const h = 260 + hrand(i, 1) * 380, rr = 380 + hrand(i, 2) * 320; const c = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? mtnA : mtnB); c.scale.set(rr, h, rr * 0.8); c.position.set(-2400 + i * 360 + hrand(i, 3) * 200, -5, 2000 + hrand(i, 4) * 700 + (i % 2) * 200); Rt.add(c); }
    // ---- the skyline: detailed merged buildings, parked cars, street trees + a few swaying landmark towers ----
    const kit = new CityKit();
    const camKeys = SHOTS.filter((s) => !s.room).flatMap((s) => s.keys.map((k) => k.pos));
    const ghostLots: [number, number][] = [];
    const nearCam = (x: number, z: number, r: number) => camKeys.some((p) => Math.hypot(p[0] - x, p[2] - z) < r && p[1] < 12);
    void nearCam;
    for (let i = -16; i <= 16; i++) for (let j = -6; j <= 24; j++) {
      const x = i * 40, z = j * 40;
      const n = i * 101 + j * 7;
      const near = Math.abs(x) < 520 && z < 900;
      // street furniture round the block: kerb trees and parked cars (near the middle of town only)
      if (near && j > -6) {
        for (const [sx, sz, ry] of [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]] as [number, number, number][]) {
          for (let q = 0; q < 3; q++) {
            const along = -11 + q * 11 + (hrand(n + q, sx * 3 + sz) - 0.5) * 3;
            const tx = x + (sx ? sx * 16.9 : along), tz = z + (sz ? sz * 16.9 : along);
            if (Math.abs(tx) <= 140 && tz >= -100 && tz <= 200) continue;
            if (!nearCam(tx, tz, 9) && hrand(n + q, 11 + sx + 2 * sz) < 0.75) kit.tree(tx, tz, n * 13 + q);
            const cx = x + (sx ? sx * 18.2 : along + 4.5), cz = z + (sz ? sz * 18.2 : along + 4.5);
            if (!nearCam(cx, cz, 8) && hrand(n + q, 21 + sx + 2 * sz) < 0.4 && !(Math.abs(cx) <= 140 && cz >= -100 && cz <= 200)) kit.car(cx, cz, ry + (hrand(n, q) < 0.5 ? 0 : Math.PI), n * 17 + q);
          }
        }
      }
      if (Math.abs(x) <= 140 && z >= -100 && z <= 200) continue;  // the plaza with the two plots
      if (i === 0 && z > 0) {                                      // the main avenue: a boulevard of trees
        for (let q = -2; q <= 2; q++) for (const sx of [-7.5, 7.5]) if (!nearCam(sx, z + q * 8, 60)) kit.tree(sx, z + q * 8, n * 5 + q + (sx > 0 ? 50 : 0));
        continue;
      }
      if (hrand(n, 9) < 0.1) { if (Math.abs(x) < 420 && z > 40 && z < 720) ghostLots.push([x, z]); continue; }
      const down = Math.exp(-((x / 420) ** 2 + ((z - 420) / 380) ** 2));
      let h = 12 + (24 + 170 * down) * hrand(n, 1) ** 1.6;
      for (const p of camKeys) if (Math.hypot(p[0] - x, p[2] - z) < 55) h = Math.min(h, p[1] - 25);
      if (j <= -5) h = Math.min(h, 20);
      if (h < 8) continue;
      const w = 18 + hrand(n, 2) * 8, d = 18 + hrand(n, 3) * 8;
      kit.building(x + (hrand(n, 4) - 0.5) * 3, z + (hrand(n, 5) - 0.5) * 3, w, d, h, Math.floor(hrand(n, 6) * PALS.length), n, { clutter: near || h > 60 });
    }
    ghostLots.sort((a, b) => hrand(a[0], a[1]) - hrand(b[0], b[1])); ghostLots.length = Math.min(20, ghostLots.length);
    // landmark towers: tall, slim, set back in tiers, each hiding a tank (revealed in x-ray at the end)
    const xrayM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.85, 1.4), transparent: true, opacity: 0.9, depthTest: false, fog: false });
    const lms = [[-160, 340, 300, 5], [160, 520, 280, 0], [-80, 700, 330, 3], [120, 280, 260, 7], [-240, 600, 250, 1]];
    for (const m of kit.meshes()) Rt.add(m);
    for (const [x, z, h, k] of lms) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const lk = new CityKit(); lk.building(0, 0, 32, 32, h, k, x * 3 + z, { spire: true }); for (const m of lk.meshes()) g.add(m);
      const xr = new THREE.Mesh(new THREE.BoxGeometry(22, 12, 22), xrayM); xr.position.y = h - 8; xr.layers.set(NOINK); xr.renderOrder = 9; g.add(xr);
      this.landmarks.push({ g, ph: hrand(x, z) * 6, xray: xr }); Rt.add(g);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(120,220,255,1)"), color: new THREE.Color(0.6, 1.3, 1.8), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      gl.position.y = h - 8; gl.layers.set(NOINK); gl.renderOrder = 10; g.add(gl); this.glows.push(gl);
    }
    this.enXray = new THREE.Mesh(new THREE.BoxGeometry(TANK.w + 1, TANK.h + 1, TANK.d + 1), xrayM); this.enXray.position.y = TANK.h / 2 + 0.5; this.enXray.layers.set(NOINK); this.enXray.renderOrder = 9;
    // twenty golden ghost towers (the prize)
    const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.68, 0.12), transparent: true, opacity: 0.8, depthWrite: false, fog: false });
    const em = new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.4), fog: false });
    ghostLots.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const geo = new THREE.BoxGeometry(24, 160, 24); geo.translate(0, 80, 0);
      const m = new THREE.Mesh(geo, gm); m.layers.set(NOINK); const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), em); e.layers.set(NOINK);
      g.add(m, e); g.visible = false; this.ghosts.push({ g, d: i * 0.085 }); Rt.add(g);
    });
    // ---- the two plots: dirt pads with orange fences until the towers rise ----
    const dirt = lam({ color: "#a98257" }), fence = lam({ color: "#e27a2a" });
    for (const c of [R, EN]) {
      this.site.add(box(46, 0.3, 46, dirt, c.x, 0.15, c.z));
      for (let k = 0; k < 4; k++) for (let q = -11; q <= 11; q++) {
        const s = q * 2.2, x = k < 2 ? c.x + s : c.x + (k === 2 ? -25 : 25), z = k < 2 ? c.z + (k === 0 ? -25 : 25) : c.z + s;
        this.site.add(box(0.15, 1.6, 0.15, fence, x, 0.8, z));
      }
      for (const k of [0, 1]) this.site.add(box(50, 0.12, 0.08, fence, c.x, 1.4, c.z + (k ? 25 : -25)), box(0.08, 0.12, 50, fence, c.x + (k ? 25 : -25), 1.4, c.z));
    }
    Rt.add(this.site, this.park.group);
    this.park.roof.position.y = TOWER_H + 1.4; this.en.body.add(this.park.roof);
    // ---- the towers, the tank, the cranes ----
    Rt.add(this.rival.group, this.en.group);
    this.en.group.add(this.tank.group); this.tank.group.add(this.enXray);
    const yel = lam({ map: latticeTex("#f2c230", 24) }), jibM = lam({ map: latticeTex("#f2c230", 1) });
    for (const c of [R, EN]) {
      const g = new THREE.Group(); g.position.set(c.x, 0, c.z - 40);
      g.add(box(3, 240, 3, yel, 0, 120, 0));
      const jib = box(2.4, 2.4, 110, jibM, 0, 241, 25); g.add(jib);
      g.add(box(5, 4, 8, lam({ color: "#59606b" }), 0, 240, -26), box(3.6, 3.2, 3.6, lam({ color: "#d8432f" }), 0, 236, 1));
      const trolley = box(2.6, 1, 3, lam({ color: "#2f3440" }), 0, 239.3, 40);
      const cable = box(0.15, 1, 0.15, lam({ color: "#1d1f24" }), 0, 200, 40); cable.geometry.translate(0, -0.5, 0);
      const hook = box(1.2, 1.2, 1.2, lam({ color: "#d8432f" }), 0, 100, 40);
      g.add(trolley, cable, hook);
      this.cranes.push({ g, hook, cable, trolley }); Rt.add(g);
    }
    // ---- the apartment set ----
    Rt.add(this.room.root);
    // ---- clouds ----
    for (let i = 0; i < 50; i++) {
      const storm = i >= 30;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(20 + i), transparent: true, depthWrite: false, fog: false }));
      const a = hrand(i, 1) * Math.PI * 2, d = 1000 + hrand(i, 2) * 1000;
      const p = storm ? new THREE.Vector3((hrand(i, 3) - 0.5) * 3000, 330 + hrand(i, 4) * 200, (hrand(i, 5) - 0.3) * 2600) : new THREE.Vector3(Math.cos(a) * d, 380 + hrand(i, 4) * 320, Math.sin(a) * d);
      s.scale.set(storm ? 1100 : 460 + hrand(i, 6) * 260, storm ? 480 : 210 + hrand(i, 7) * 90, 1);
      s.layers.set(NOINK); s.renderOrder = -8;
      this.clouds.push({ s, p, storm }); Rt.add(s);
    }
    // ---- rain: streaks kept in a box in front of the camera ----
    const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.8), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rm); m.layers.set(NOINK); m.renderOrder = 5; this.rain.push(m); Rt.add(m); }
    // aviation lamp on the rival's roof
    this.lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(255,80,60,1)"), color: new THREE.Color(4, 1, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.lamp.layers.set(NOINK); this.lamp.position.set(0, TOWER_H + 36, 0); this.lamp.scale.setScalar(8); this.rival.body.add(this.lamp);
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, room?: "rival" | "pool", flip = false) {
    const m = moodAt(t), A = MOODS[m.a];
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.84; TONE.uTerm.value = 0.2; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.2; CHAR.uSideTint.value.set(0.92, 0.9, 0.96);
    const sd = new THREE.Vector3(...A.sun).normalize(); if (flip) sd.z = -sd.z;
    this.sun.position.copy(cam.position).addScaledVector(sd, 100); this.sun.target.position.copy(cam.position);
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    // indoors the room has its own warm light (storm outside is still cold through the window)
    if (room) {
      const warm = room === "pool" ? [1.45, 1.3, 1.1] : m.a === "storm" ? [1.05, 1.05, 1.1] : [1.5, 1.42, 1.3];
      TONE.uLitCol.value.set(warm[0], warm[1], warm[2]); TONE.uShadeCol.value.set(0.36, 0.32, 0.36); TONE.uSat.value = 1.0;
      CHAR.uCharTint.value.set(1, 0.95, 0.9);
    }
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value); this.skyU.low.value.copy(this.skyU.hor.value);
    this.fog.color.copy(untone(A.fog)); this.fog.near = room ? 1e5 : 300; this.fog.far = room ? 2e5 : A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    // ---- towers ----
    const rl = rivalLean(t), el = enLean(t);
    this.rival.set(builtAt(t, 0), rl);
    this.en.set(builtAt(t, 1), el);
    const cw = 1 + 3.4 * columnsAt(t);
    this.rival.cols.forEach((c) => c.scale.set(cw, 1, cw));
    const br = bracesAt(t);
    this.rival.braces.forEach((set, k) => { const u = clamp(br * 5 - k); set.forEach((b) => { b.scale.set(Math.max(0.001, u), 1, 1); b.visible = u > 0.001; }); });
    const night = m.a === "night", st = stormy(t);
    (this.rival.lit.material as THREE.MeshBasicMaterial).opacity = night ? 1 : st ? 0.45 : 0;
    this.rival.lit.visible = night || st; this.en.lit.visible = night || st;
    this.rival.special.forEach((w, i) => { w.visible = (night || st) && t < [T.three + 0.15, T.families + 0.2, T.out + 0.1][i]; });
    this.lamp.visible = night && Math.sin(t * 4) > 0;
    this.site.visible = t < T.twoFirms + 2.6;
    // ---- the tank: hoisted on the crane, then sits on the roof ----
    const tl = tankLift(t);
    this.tank.group.visible = !!tl;
    if (tl) this.tank.group.position.set(0, TOWER_H + 1.4 + tl.y, tl.z);
    const cut = seg(t, T.now + 0.6, T.now + 1.8);
    const lean01 = el / (2.6 * deg);
    const arrowsOn = clamp(seg(t, T.leansR - 0.2, T.leansR + 0.3) - seg(t, T.dies, T.dies + 0.5));
    this.tank.update(t, cut, waterTilt(t), lean01, arrowsOn);
    // ---- cranes ----
    this.cranes.forEach((c, k) => {
      c.g.visible = t > T.twoFirms - 0.1 && (k === 0 ? t < T.rule - 0.1 : t < T.boss - 0.1);
      const z = k === 1 && tl ? 40 + tl.z : 40, hookY = k === 1 && tl ? TOWER_H + 1.4 + tl.y + TANK.h + 4 : 150 + 40 * Math.sin(t * 0.7 + k);
      c.trolley.position.z = z; c.hook.position.set(0, hookY, z);
      c.cable.position.set(0, 239, z); c.cable.scale.y = Math.max(0.1, 239 - hookY);
    });
    // ---- the skyline sways in the storm; x-ray tanks at the end ----
    this.landmarks.forEach((L, i) => {
      L.g.rotation.z = st ? -0.5 * deg * Math.sin(t * 2.1 + L.ph) : 0;
      const k = back(seg(t, T.hide + i * 0.12, T.hide + 0.45 + i * 0.12));
      L.xray.visible = k > 0.01; L.xray.scale.setScalar(Math.max(0.01, k));
      const gl = this.glows[i]; gl.visible = k > 0.01; gl.scale.setScalar(70 * Math.max(0.01, k) * (1 + 0.08 * Math.sin(t * 6 + i)));
    });
    const kx = back(seg(t, T.hide - 0.15, T.hide + 0.3));
    this.enXray.visible = kx > 0.01; this.enXray.scale.setScalar(Math.max(0.01, kx));
    // ---- ghosts pop up ----
    this.ghosts.forEach((G) => {
      const k = back(seg(t, T.pass + 0.2 + G.d, T.pass + 0.6 + G.d));
      G.g.visible = t > T.pass && t < T.rival - 0.1 && k > 0.01; G.g.scale.set(1, Math.max(0.01, k), 1);
    });
    // ---- clouds ----
    for (const c of this.clouds) {
      const p = c.p.clone(); p.x += t * (st ? 40 : 6);
      p.x = ((p.x + 1800) % 3600) - 1800;
      c.s.position.copy(p);
      const sm = c.s.material as THREE.SpriteMaterial;
      sm.color.set(c.storm ? (night ? "#1e2742" : "#4a5466") : A.cloud);
      sm.opacity = c.storm ? (st ? 1 : t < T.arrives ? 0.0 : 0) : st ? 0 : 1;
      if (c.storm && t < T.arrives && t > T.rule - 0.1 && t < T.make) { sm.opacity = 1; c.s.position.set(p.x * 0.6, 160 + (c.p.y - 330) * 0.4, -1500 - c.p.z * 0.1); }
    }
    (this.sea.material as THREE.MeshLambertMaterial).map!.offset.set(t * (st ? 0.03 : 0.002), -t * (st ? 0.02 : 0.004));
    // ---- rain ----
    const rainOn = st && !room;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const dir = new THREE.Vector3(1, -0.5, 0).normalize();
    const S = clamp(cam.position.length() > 0 ? 40 : 40, 10, 200);
    this.rain.forEach((s, i) => {
      s.visible = rainOn;
      if (!rainOn) return;
      const D = 6 + hrand(i, 1) ** 1.5 * 70, span = 10 + D * 0.9;
      const C = cam.position.clone().addScaledVector(fwd, D);
      const ph = (t * (55 + hrand(i, 2) * 25) + hrand(i, 3) * span) % span - span / 2;
      s.position.copy(C).add(new THREE.Vector3((hrand(i, 4) - 0.5) * D * 0.9, (hrand(i, 5) - 0.5) * D * 1.4, (hrand(i, 6) - 0.5) * D * 0.6)).addScaledVector(dir, ph);
      const to = cam.position.clone().sub(s.position).normalize();
      const side = new THREE.Vector3().crossVectors(dir, to).normalize(), nrm = new THREE.Vector3().crossVectors(side, dir);
      s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, side, nrm));
      s.scale.set(D * 0.09, 0.012 + D * 0.0016, 1);
      void S;
    });
    this.park.update(t, st ? 1 : 0, night);
    // ---- the room ----
    this.room.root.visible = !!room;
    if (room) this.room.update(t, room, m.a);
  }
}

export { ease, lerp };
