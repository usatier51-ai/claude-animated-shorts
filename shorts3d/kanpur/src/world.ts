// The sets of THE MIRACLE AT KANPUR: Green Park, Kanpur, December 1959 (plus the unused studio of the template,
// x = 600). A cream pavilion behind the striker with a red-tiled roof, a veranda, a balcony and a clock tower with a
// flag; one covered tier of stands round the rest of the ground, a hand-turned scoreboard, white sightscreens, painted
// boards (no sponsors), neem trees, the low brick city and its smoking mill chimneys. The red ball, the stumps (they
// fly), a fresh green-tinged turf pitch, and on the outfield the racks of balls (Patel's 9 and 14, Kumble's 10).
// Moods: day (hazy December sun) and late (the golden afternoon of Christmas Eve). Units: metres.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, CityKit, PALS } from "./city";
import { Bird } from "./animals";
import { T, WK, SX, SZ, around, standY, BEND, TUNNEL_A, SCREEN, STUDIO, STK, DELS, POLE, ballAt, stumpsAt, flagAt, coversOn, setMood, hrand, seg, ease, eout, clamp, lerp, inT, back, type Mood } from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
let _glow: THREE.Texture | null = null; const GLOW = () => (_glow ??= glowTex("rgba(255,255,255,1)"));
const glowSprite = (col: THREE.ColorRepresentation, s: number, op = 1) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.scale.setScalar(s); g.layers.set(NOINK); return g; };
const shadows = (o: THREE.Object3D, cast = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = true; } });
const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...o });
const wrap9 = (W: number, H: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) fn(ox, oy); };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string, sx = 1, sy = 1) => {
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.save(); g.translate(x, y); g.scale(sx, sy); g.fillStyle = gr; g.fillRect(-r1, -r1, 2 * r1, 2 * r1); g.restore();
};
const INKC = "#241726";
const c = (k: string) => (T as any)[k] - 0.12;
const FONT = (w: number, size: number) => `${w} ${size}px "Inter Display", Inter, Arial Black, sans-serif`;
const ROPE = 60;
const angN = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const near = (a: number, c: number, w: number) => { const d = Math.abs(angN(a) - angN(c)); return Math.min(d, 2 * Math.PI - d) < w; };
/** the black sightscreens over the seats behind each end */
const inSight = (a: number) => near(a, 0, 0.09) || near(a, Math.PI, 0.09);
/** Vizag's coast: east of this x is the Bay of Bengal */
export const shoreX = (z: number) => 90000 + 0 * z;   // inland: no sea
const FLOODS = [0.45, 1.55, 2.6, 3.68, 4.73, 5.83];
/** smooth rolling noise in 0..1 */
const noise2 = (x: number, z: number, s: number) => {
  const a = Math.sin(x / (97 * s) + 1.3) * Math.cos(z / (83 * s) - 0.4), b = Math.sin((x + z) / (151 * s) + 2.1), c = Math.cos((x - 0.6 * z) / (53 * s) + 0.7) * 0.5;
  return clamp(0.5 + 0.28 * a + 0.22 * b + 0.12 * c);
};
/** a text line that shrinks to fit a width */
const fitText = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, maxW: number, col: string, w = 900, align: CanvasTextAlign = "center") => {
  g.font = FONT(w, size); const mw = g.measureText(s).width; if (mw > maxW) g.font = FONT(w, Math.floor((size * maxW) / mw));
  g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y);
};

// ---------------- painted textures ----------------
/** the mown outfield: two 5 m stripes per tile (along z, parallel to the pitch) */
const stripeTex = (c0 = "#4f9a3c", c1 = "#68b04a") => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = c0; g.fillRect(0, 0, S / 2, S); g.fillStyle = c1; g.fillRect(S / 2, 0, S / 2, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(40,80,30,0.16)" : "rgba(190,220,120,0.14)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(35,75,25,0.3)" : "rgba(170,215,100,0.28)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); g.stroke(); }
  return tex(c);
};
/** rough unmown grass for a bank */
const grassTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(15);
  g.fillStyle = "#5e9a42"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 80; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 16 + r() * 50, r() < 0.5 ? "rgba(40,80,30,0.22)" : "rgba(200,225,120,0.2)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.6;
  for (let i = 0; i < 4200; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(35,75,25,0.38)" : "rgba(180,220,110,0.34)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 6); g.stroke(); }
  return tex(c);
};
/** the pitch: 3.05 m x 24 m (z -1.94 .. 22.06), hard and pale, worn ends, white creases */
const pitchTex = () => {
  const W = 128, H = 1024, [c, g] = canvas(W, H), r = rng(9), py = (z: number) => ((z + 1.94) * H) / 24, px = (x: number) => ((x + 1.525) * W) / 3.05;
  g.fillStyle = "#b9bf84"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) blob(g, r() * W, r() * H, 1, 6 + r() * 22, r() < 0.5 ? "rgba(150,135,90,0.35)" : "rgba(225,210,160,0.35)", "rgba(0,0,0,0)");
  for (const z0 of [0, BEND]) for (let i = 0; i < 40; i++) blob(g, px((r() - 0.5) * 1.6), py(z0 + (z0 ? -1 : 1) * (0.6 + r() * 1.8)), 1, 4 + r() * 10, "rgba(160,125,80,0.5)", "rgba(0,0,0,0)");
  g.fillStyle = "rgba(90,120,50,0.3)"; g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
  g.fillStyle = "#f8f6ee";
  const line = (x0: number, z0: number, x1: number, z1: number) => { const a = px(x0), b = py(z0), cc = px(x1), d = py(z1); g.fillRect(Math.min(a, cc) - 1.5, Math.min(b, d) - 1.5, Math.abs(cc - a) + 3, Math.abs(d - b) + 3); };
  for (const [z0, s] of [[0, 1], [BEND, -1]] as const) {
    line(-1.32, z0, 1.32, z0); line(-1.525, z0 + s * 1.22, 1.525, z0 + s * 1.22);
    for (const x of [-1.32, 1.32]) line(x, z0 - s * 0.6, x, z0 + s * 1.22);
    for (const x of [-0.89, 0.89]) line(x, z0 + s * 0.4, x, z0 + s * 1.22);       // the one-day wide guides
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a row of stadium seats seen on the stepped stand: a concrete tread, the riser, eight bucket seats */
const seatTex = (seat: string, seed: number) => {
  const W = 512, H = 128, [c, g] = canvas(W, H), r = rng(seed);
  g.fillStyle = "#a89a84"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#8a7c68"; g.fillRect(0, H * 0.72, W, H * 0.28);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, H * 0.7, W, 3);
  for (let k = 0; k < 8; k++) {
    const x = k * 64 + 8, col = r() < 0.1 ? "#7a5a3a" : seat;
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x + 4, H * 0.18, 50, H * 0.5);
    g.fillStyle = col; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.fill();
    g.fillStyle = new THREE.Color(col).multiplyScalar(0.8).getStyle(); g.beginPath(); g.roundRect(x - 2, H * 0.42, 52, H * 0.2, 6); g.fill();
    g.strokeStyle = INKC; g.lineWidth = 2; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.stroke();
  }
  return tex(c);
};
/** the ring of painted boards inside the rope (no sponsors): the match, the city, the date */
const boardTex = () => {
  const [c, g] = canvas(2048, 64); g.fillStyle = "#123a26"; g.fillRect(0, 0, 2048, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.2)"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 64);
  g.font = FONT(900, 38); g.textBaseline = "middle";
  const items: [string, string][] = [["INDIA v AUSTRALIA", "#f4ecd8"], ["KANPUR", "#ffd84a"], ["SECOND TEST", "#f4ecd8"], ["DECEMBER 1959", "#e8c890"]];
  let x = 20; for (let k = 0; k < 8; k++) { const [s, col] = items[k % 4]; g.fillStyle = col; g.fillText(s, x, 34); x += g.measureText(s).width + 50; g.fillStyle = "#c8b070"; g.beginPath(); g.arc(x - 25, 33, 6, 0, 7); g.fill(); }
  return tex(c);
};
/** a stand's concrete back wall / walkway fascia */
const fasciaTex = () => {
  const [c, g] = canvas(512, 64); g.fillStyle = "#2a4a34"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#efe6d0"; g.fillRect(0, 44, 512, 6); g.fillStyle = "#8a3a2a"; g.fillRect(0, 52, 512, 4);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 0, 3, 44); }
  return tex(c);
};
/** India's flag (a hand flag) */
const tricolourTex = () => {
  const [c, g] = canvas(96, 64); g.fillStyle = "#f08a2a"; g.fillRect(0, 0, 96, 22); g.fillStyle = "#f8f6ee"; g.fillRect(0, 21, 96, 22); g.fillStyle = "#2f8a3a"; g.fillRect(0, 42, 96, 22);
  g.strokeStyle = "#1e2a7a"; g.lineWidth = 2; g.beginPath(); g.arc(48, 32, 8, 0, 7); g.stroke(); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(48, 32); g.lineTo(48 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** the lamps of a floodlight head: a grid of round lamps in a dark frame */
const lampTex = (on: boolean) => {
  const [c, g] = canvas(256, 160); g.fillStyle = "#2a2e36"; g.fillRect(0, 0, 256, 160);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const cx = 18 + x * 31, cy = 18 + y * 31; if (on) blob(g, cx, cy, 2, 15, "rgba(255,255,255,1)", "rgba(220,235,255,0.4)"); else { g.fillStyle = "#7a8088"; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill(); g.fillStyle = "#c8ccd2"; g.beginPath(); g.arc(cx - 3, cy - 3, 4, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** the sea: deep water with ripples and glints */
const seaTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(71); g.fillStyle = "#3f7a96"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S, w = 6 + r() * 26; g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.16)" : "rgba(20,40,60,0.2)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2, x + w, y); g.stroke(); }
  return tex(c, 60, 60);
};
/** Chepauk's pavilion front: cream lime-wash, two floors of tall arched openings with green louvred shutters */
const pavTex = () => {
  const W = 1024, H = 256, [c, g] = canvas(W, H), r = rng(77);
  g.fillStyle = "#efe2c2"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) blob(g, r() * W, r() * H, 2, 10 + r() * 40, r() < 0.5 ? "rgba(150,120,70,0.10)" : "rgba(255,250,230,0.14)", "rgba(0,0,0,0)");
  for (const y of [0, 124, 244]) { g.fillStyle = "#d8c49a"; g.fillRect(0, y, W, 12); }
  for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 12; k++) {
    const x = 22 + k * 84, y = 22 + fl * 122, w = 52, h = 92;
    g.fillStyle = "#fbf4e2"; g.beginPath(); g.moveTo(x - 6, y + h + 4); g.lineTo(x - 6, y + 24); g.arc(x + w / 2, y + 24, w / 2 + 6, Math.PI, 0); g.lineTo(x + w + 6, y + h + 4); g.fill();
    g.fillStyle = "#2a3428"; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 24); g.arc(x + w / 2, y + 24, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill();
    const open = r() < 0.55;
    g.fillStyle = "#3f7a52"; if (!open) { g.fillRect(x + 3, y + 26, w / 2 - 4, h - 28); g.fillRect(x + w / 2 + 1, y + 26, w / 2 - 4, h - 28); }
    else { g.fillRect(x - 14, y + 26, 10, h - 28); g.fillRect(x + w + 4, y + 26, 10, h - 28); }
    g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.5; for (let yy = y + 30; yy < y + h; yy += 7) { if (!open) { g.beginPath(); g.moveTo(x + 4, yy); g.lineTo(x + w - 4, yy); g.stroke(); } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** terracotta roof tiles */
const tileTex = () => {
  const S = 256, [c, g] = canvas(S, S), r = rng(19); g.fillStyle = "#b65a3a"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? 0 : 8; x < S; x += 16) { g.fillStyle = `rgba(${r() < 0.5 ? "90,30,15" : "230,140,100"},${0.15 + r() * 0.15})`; g.fillRect(x, y, 15, 15); g.fillStyle = "rgba(60,20,10,0.35)"; g.fillRect(x, y + 13, 15, 3); }
  return tex(c, 6, 2);
};
/** the pavilion's flag: a made-up club flag, maroon with a gold band and a white star */
const flagTex = () => {
  const [c, g] = canvas(192, 128); g.fillStyle = "#7a1e2a"; g.fillRect(0, 0, 192, 128); g.fillStyle = "#e8b83a"; g.fillRect(0, 52, 192, 24);
  g.fillStyle = "#f8f4e8"; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 9 : 22; g.lineTo(40 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** the covers: heavy green canvas, seams and ropes */
const coverTex = () => {
  const [c, g] = canvas(256, 1024), r = rng(23); g.fillStyle = "#3a5a3e"; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 160; i++) blob(g, r() * 256, r() * 1024, 2, 8 + r() * 30, r() < 0.5 ? "rgba(20,40,25,0.3)" : "rgba(140,170,130,0.2)", "rgba(0,0,0,0)");
  g.fillStyle = "rgba(20,30,20,0.55)"; for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 256, 5);
  g.fillStyle = "#d8cfa8"; for (let y = 64; y < 1024; y += 128) { g.fillRect(0, y, 256, 3); for (const x of [6, 246]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** the studio floor: a dark gloss with a lit ring and grid */
const studioFloorTex = () => {
  const S = 1024, [c, g] = canvas(S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.7); gr.addColorStop(0, "#1c2648"); gr.addColorStop(1, "#080b18"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(90,150,255,0.18)"; g.lineWidth = 2;
  for (let k = 0; k <= 16; k++) { g.beginPath(); g.moveTo(k * S / 16, 0); g.lineTo(k * S / 16, S); g.stroke(); g.beginPath(); g.moveTo(0, k * S / 16); g.lineTo(S, k * S / 16); g.stroke(); }
  for (const [r0, col, w] of [[200, "rgba(255,150,60,0.75)", 10], [230, "rgba(90,160,255,0.5)", 5], [330, "rgba(90,160,255,0.3)", 4]] as [number, string, number][]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(S / 2, S / 2, r0, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** the desk's front panel: a fictional show name */
const deskTex = () => {
  const [c, g] = canvas(1024, 256); const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, "#0e1e5a"); gr.addColorStop(0.5, "#1d3f9a"); gr.addColorStop(1, "#0e1e5a"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#f08a2a"; g.fillRect(0, 214, 1024, 14);
  fitText(g, "CRICKET STORIES", 512, 150, 96, 900, "#ffffff");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- the crowd: instanced painted spectators (16 kinds x 8 poses) ----------------
type Spec = { coat?: string; dress?: string; hat: "cap" | "none" | "turban" | "band"; hc?: string; hair?: string; skin: string; paint?: boolean; trim?: string };
const SPECS: Spec[] = [
  { coat: "#f4f0e4", hat: "none", hair: "#17110d", skin: "#8a5636" }, { coat: "#f2eee2", hat: "band", hc: "#f8f6ee", hair: "#17110d", skin: "#9a6444" },
  { coat: "#e8e0c8", hat: "turban", hc: "#f2ece0", hair: "#1a1410", skin: "#7e4e30" }, { coat: "#d8ccb0", hat: "cap", hc: "#5a5048", skin: "#a87050" },
  { dress: "#c84a5a", hat: "none", hair: "#17110d", skin: "#946040" }, { coat: "#f4f0e4", hat: "turban", hc: "#e8a040", hair: "#1a1410", skin: "#8e5a3a" },
  { coat: "#c8d0d8", hat: "none", hair: "#17110d", skin: "#a06a46" }, { coat: "#f2eee2", hat: "none", hair: "#2a1e16", skin: "#eec0a0" },
  { coat: "#e8dcc0", hat: "band", hc: "#f8f6ee", hair: "#17110d", skin: "#8a5636" }, { dress: "#2f8a6a", hat: "none", hair: "#17110d", skin: "#9a6444" },
  { coat: "#f4f0e4", hat: "none", hair: "#17110d", skin: "#7e4e30" }, { coat: "#4a4e58", hat: "cap", hc: "#3a3e48", skin: "#e8b894" },
  { coat: "#f2eee2", hat: "turban", hc: "#c8342a", hair: "#1a1410", skin: "#a87050" }, { dress: "#e0a030", hat: "none", hair: "#17110d", skin: "#8e5a3a" },
  { coat: "#e8e2d0", hat: "none", hair: "#17110d", skin: "#9a6444" }, { coat: "#b8a888", hat: "band", hc: "#f8f6ee", hair: "#2a1e16", skin: "#a06a46" },
];
const CW = 128, CH = 256, NV = SPECS.length, NP = 8;
function crowdAtlas() {
  const [c, g] = canvas(CW * NV, CH * NP);
  g.lineJoin = "round"; g.lineCap = "round";
  for (let v = 0; v < NV; v++) for (let p = 0; p < NP; p++) { g.save(); g.translate(v * CW, p * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); spectator(g, SPECS[v], p); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** one spectator in a 128 x 256 cell (feet at the bottom). Poses: 0 seated, 1 seated clapping, 2 standing hands apart,
 *  3 standing hands together, 4 standing cheering with both arms up; 5 seated and 6 cheering seen from behind;
 *  7 standing with both hands on the head (dismay) */
function spectator(g: CanvasRenderingContext2D, s: Spec, pose: number) {
  const backV = pose === 5 || pose === 6, P = pose === 5 ? 0 : pose === 6 ? 4 : pose;
  const stand = P >= 2, ol = (w = 3) => { g.strokeStyle = INKC; g.lineWidth = w; g.stroke(); };
  const coat = s.coat ?? s.dress!, dark = "#2e2a2a", sk = s.skin;
  const hip = stand ? 151 : 198, sh = stand ? 74 : 134, hy = stand ? 56 : 113;
  if (stand) {
    for (const x of [52, 76]) { g.beginPath(); g.rect(x - 7, hip - 4, 14, 256 - hip - 4); g.fillStyle = s.dress ? s.dress : "#3a4a6a"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  } else {
    for (const x of [50, 78]) { g.beginPath(); g.rect(x - 8, hip + 2, 16, 48); g.fillStyle = s.dress ? s.dress : "#3a4a6a"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, hip + 2, 12, 9, 0, 0, 7); g.fillStyle = s.dress ? s.dress : "#34425e"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  }
  g.beginPath();
  if (s.dress && stand) { g.moveTo(44, sh + 6); g.lineTo(84, sh + 6); g.lineTo(96, hip + 40); g.lineTo(32, hip + 40); g.closePath(); }
  else g.roundRect(40, sh, 48, hip - sh + 6, 14);
  g.fillStyle = coat; g.fill(); ol();
  g.save(); g.clip(); g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(70, sh, 30, hip - sh + 50);
  if (s.trim) { g.fillStyle = s.trim; g.fillRect(40, sh + 18, 9, hip - sh - 10); g.fillRect(80, sh + 18, 9, hip - sh - 10); }
  if (s.dress) { g.fillStyle = "rgba(255,216,74,0.8)"; g.fillRect(36, sh + 6, 60, 6); }
  g.restore();
  if (!s.dress && !backV) { g.fillStyle = "rgba(0,0,0,0.14)"; g.beginPath(); g.moveTo(56, sh); g.lineTo(64, sh + 14); g.lineTo(72, sh); g.fill(); }
  const arm = (x0: number, y0: number, x1: number, y1: number, ex: number, ey: number) => {
    g.strokeStyle = INKC; g.lineWidth = 12; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(ex, ey, x1, y1); g.stroke();
    g.strokeStyle = s.dress ? sk : coat; g.lineWidth = 7.5; g.stroke();
    g.beginPath(); g.arc(x1, y1, 6, 0, 7); g.fillStyle = sk; g.fill(); ol(2.2);
  };
  if (P === 0) { arm(44, sh + 8, 54, hip - 4, 36, sh + 40); arm(84, sh + 8, 74, hip - 4, 92, sh + 40); }
  else if (P === 1) { arm(44, sh + 8, 61, sh + 24, 36, sh + 34); arm(84, sh + 8, 67, sh + 22, 92, sh + 34); }
  else if (P === 2) { arm(44, sh + 8, 52, sh + 34, 34, sh + 40); arm(84, sh + 8, 78, sh + 32, 94, sh + 40); }
  else if (P === 3) { arm(44, sh + 8, 61, sh + 30, 34, sh + 40); arm(84, sh + 8, 67, sh + 28, 94, sh + 40); }
  else if (P === 7) { arm(44, sh + 8, 50, hy - 16, 22, hy + 10); arm(84, sh + 8, 78, hy - 16, 106, hy + 10); }
  else { arm(44, sh + 8, 24, 16, 26, sh - 14); arm(84, sh + 8, 104, 18, 104, sh - 14); }
  g.beginPath(); g.ellipse(64, hy, 17, 19, 0, 0, 7); g.fillStyle = sk; g.fill(); ol();
  const hair = s.hair ?? "#17110d";
  const hairCap = () => { g.beginPath(); if (backV) g.ellipse(64, hy - 1, 18, 19, 0, 0, 7); else g.ellipse(64, hy - 6, 18, 14, 0, Math.PI, 0); g.fillStyle = hair; g.fill(); ol(2.5); };
  if (!backV) {
    g.fillStyle = INKC; g.beginPath(); g.arc(58, hy + 2, 2.2, 0, 7); g.arc(70, hy + 2, 2.2, 0, 7); g.fill();
    g.strokeStyle = INKC; g.lineWidth = 2;
    if (P === 4 || P === 7) { g.beginPath(); g.ellipse(64, hy + 10, 5, 4, 0, 0, 7); g.fillStyle = "#5a1e28"; g.fill(); } else { g.beginPath(); g.moveTo(59, hy + 10); g.lineTo(69, hy + 10); g.stroke(); }
    if (s.paint) for (const [x, k] of [[52, -1], [76, 1]] as [number, number][]) { void k; g.fillStyle = "#f08a2a"; g.fillRect(x - 3, hy + 4, 6, 3); g.fillStyle = "#ffffff"; g.fillRect(x - 3, hy + 7, 6, 3); g.fillStyle = "#2f8a3a"; g.fillRect(x - 3, hy + 10, 6, 3); }
  }
  const hc = s.hc ?? "#1d3570";
  if (s.hat === "cap") { hairCap(); g.beginPath(); g.ellipse(64, hy - 12, 19, 11, 0, Math.PI, 0); g.closePath(); g.fillStyle = hc; g.fill(); ol(2.5); if (!backV) { g.beginPath(); g.ellipse(67, hy - 10, 17, 5, 0, 0, Math.PI); g.fill(); ol(2); } }
  else if (s.hat === "turban") { g.beginPath(); g.ellipse(64, hy - 14, 20, 17, 0, Math.PI * 0.92, Math.PI * 2.08); g.closePath(); g.fillStyle = hc; g.fill(); ol(2.5); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 2.5; for (const k of [-6, 3]) { g.beginPath(); g.moveTo(46, hy - 10 + k); g.quadraticCurveTo(64, hy - 22 + k, 82, hy - 14 + k); g.stroke(); } }
  else if (s.hat === "band") { hairCap(); g.fillStyle = hc; g.fillRect(46, hy - 12, 36, 6); g.strokeStyle = INKC; g.lineWidth = 1.5; g.strokeRect(46, hy - 12, 36, 6); }
  else if (s.dress) { g.beginPath(); g.ellipse(64, hy - 2, 21, 19, 0, backV ? 0 : Math.PI * 0.95, backV ? 7 : Math.PI * 2.05); g.fillStyle = hair; g.fill(); ol(2.5); }
  else hairCap();
}
type Seat = { x: number; y: number; z: number; fx: number; fz: number; v: number; ph: number; rise: number; k: string; sc: number; cheer: boolean };
/** an instanced crowd: each spectator a camera-facing card; the pose (and front or back view) chosen per frame */
class Crowd {
  mesh: THREE.InstancedMesh; cell: THREE.InstancedBufferAttribute;
  constructor(public seats: Seat[], atlas: THREE.Texture, G: THREE.Group) {
    const N = seats.length, geo = new THREE.PlaneGeometry(1.0, 2.0); geo.translate(0, 1.0, 0);
    const mat = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide });
    const cellV = new THREE.Vector2(1 / NV, 1 / NP);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCell = { value: cellV };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aCell; uniform vec2 uCell;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv * uCell + aCell;\n#endif");
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, N);
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.cell.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aCell", this.cell);
    const col = new THREE.Color();
    for (let i = 0; i < N; i++) { const k = 0.9 + 0.1 * hrand(i, 3); col.setRGB(k, k * 0.99, k * 0.97); this.mesh.setColorAt(i, col); }
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false;
    G.add(this.mesh);
  }
  tint(c: THREE.Color) { (this.mesh.material as THREE.MeshBasicMaterial).color.copy(c); }
  update(t: number, cam: THREE.Camera, pose: (s: Seat, i: number, t: number) => number, hide?: (s: Seat, i: number) => boolean) {
    const N = this.seats.length, te = this.mesh.instanceMatrix.array as Float32Array, cells = this.cell.array as Float32Array, cp = cam.position;
    for (let i = 0; i < N; i++) {
      const s = this.seats[i], dx = cp.x - s.x, dz = cp.z - s.z, yaw = Math.atan2(dx, dz), c = Math.cos(yaw), sn = Math.sin(yaw), k = hide && hide(s, i) ? 1e-4 : s.sc, o = i * 16;
      let p = pose(s, i, t);
      const behind = dx * s.fx + dz * s.fz < 0;
      if (behind) p = p >= 2 ? 6 : 5;
      const bob = p === 4 || p === 6 ? 0.04 * Math.sin(t * 9 + s.ph * 20) : 0;
      te[o] = c * k; te[o + 1] = 0; te[o + 2] = -sn * k; te[o + 3] = 0; te[o + 4] = 0; te[o + 5] = k; te[o + 6] = 0; te[o + 7] = 0;
      te[o + 8] = sn * k; te[o + 9] = 0; te[o + 10] = c * k; te[o + 11] = 0; te[o + 12] = s.x; te[o + 13] = s.y + bob; te[o + 14] = s.z; te[o + 15] = 1;
      cells[i * 2] = s.v / NV; cells[i * 2 + 1] = 1 - (p + 1) / NP;
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.cell.needsUpdate = true;
  }
}


// ---------------- the record racks: white balls stacked on navy plinths, one per hundred ----------------
type Col = { x: number; z: number; n: number; cols: number; r: number; g0: number; g1: number; vis: [number, number]; sub: string[]; lab0?: number; extra?: number };
const PL_H = 0.45;
class Racks {
  balls: THREE.InstancedMesh; seams: THREE.InstancedMesh; plinths: THREE.Mesh[] = []; labels: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string }[] = []; glint: THREE.Sprite;
  idx: { c: number; i: number }[] = [];
  constructor(G: THREE.Group, public cols: Col[]) {
    const N = cols.reduce((s, c) => s + c.n, 0);
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), lam({ color: "#ffffff" }), N);
    this.seams = new THREE.InstancedMesh(new THREE.TorusGeometry(1.005, 0.07, 6, 28), lam({ color: "#efe2c8" }), N);
    const white = new THREE.Color("#b52a26"), gold = new THREE.Color("#f2c444");
    cols.forEach((c, ci) => { for (let i = 0; i < c.n; i++) { const k = this.idx.length; this.idx.push({ c: ci, i }); this.balls.setColorAt(k, c.extra && i === c.n - 1 ? gold : white); } });
    for (const m of [this.balls, this.seams]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.add(m); }
    this.glint = glowSprite("#ffe6a0", 1.2, 0.9); G.add(this.glint);
    for (const c of cols) {
      const w = Math.max(c.cols * 2 * c.r + 0.2, 0.92), [cv, g] = canvas(512, Math.round((512 * PL_H) / w)), lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
      const side = lam({ color: "#14285e" }), face = new THREE.MeshBasicMaterial({ map: lt });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, PL_H, 0.6), [side, side, side, side, side, face]); m.position.set(c.x, PL_H / 2, c.z); shadows(m); G.add(m);
      this.plinths.push(m); this.labels.push({ cv, g, tex: lt, key: "" });
    }
  }
  /** the time ball i of column c appears (the regular ones spread over g0..g1; the extra one dropped at c.extra) */
  at(c: Col, i: number) { const reg = c.extra ? c.n - 1 : c.n; return i >= reg ? c.extra! : c.g0 + ((c.g1 - c.g0) * i) / Math.max(1, reg - 1); }
  update(t: number) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 0);
    this.glint.visible = false;
    this.idx.forEach(({ c: ci, i }, k) => {
      const c = this.cols[ci], on = inT(t, c.vis[0], c.vis[1]), t0 = this.at(c, i);
      const reg = c.extra ? c.n - 1 : c.n, isX = i >= reg;
      let sc = on ? back(seg(t, t0, t0 + 0.14)) : 0;
      const row = isX ? Math.ceil(reg / c.cols) : Math.floor(i / c.cols), col = i % c.cols;
      const x = isX ? c.x : c.x + (col - (c.cols - 1) / 2) * 2 * c.r, y0 = PL_H + c.r + row * 2 * c.r * 0.98;
      let y = y0 + 0.3 * (1 - seg(t, t0, t0 + 0.12));
      if (isX) { const u = seg(t, t0, t0 + 0.42); sc = on && t >= t0 ? 1 : 0; y = y0 + 1.8 * (1 - u * u) + (u >= 1 ? 0.06 * Math.abs(Math.sin((t - t0 - 0.42) * 14)) * Math.exp(-(t - t0 - 0.42) * 6) : 0);
        if (on && t > t0 + 0.4 && t < t0 + 2.2) { this.glint.visible = true; this.glint.position.set(x, y + c.r * 0.3, c.z - c.r); this.glint.scale.setScalar(0.9 + 0.3 * Math.sin(t * 9)); } }
      e.set(0.3 * hrand(k, 1), 6 * hrand(k, 2), 0.4 * hrand(k, 3)); q.setFromEuler(e);
      p.set(x, y, c.z); s.setScalar(Math.max(1e-4, sc * c.r));
      m4.compose(p, q, s); this.balls.setMatrixAt(k, m4); this.seams.setMatrixAt(k, m4); void z;
    });
    this.balls.instanceMatrix.needsUpdate = true; this.seams.instanceMatrix.needsUpdate = true;
    this.cols.forEach((c, ci) => {
      const on = inT(t, c.vis[0], c.vis[1]) && t >= (c.lab0 ?? -1); this.plinths[ci].visible = inT(t, c.vis[0], c.vis[1]);
      let n = 0; for (let i = 0; i < c.n; i++) if (t >= this.at(c, i) + (i === c.n - 1 && c.extra ? 0.42 : 0.05)) n++;
      const L = this.labels[ci], key = `${on ? n : -1}`;
      if (key === L.key) return; L.key = key;
      const g = L.g, W = L.cv.width, H = L.cv.height;
      g.fillStyle = "#14285e"; g.fillRect(0, 0, W, H); g.fillStyle = "#c8b070"; g.fillRect(0, H - 10, W, 10);
      if (on) {
        fitText(g, String(n), W / 2, H * 0.5, H * 0.52, W * 0.9, c.extra && n === c.n ? "#ffd84a" : "#ffffff");
        c.sub.forEach((s0, j) => fitText(g, s0, W / 2, H * (0.7 + j * 0.15), H * 0.13, W * 0.92, "#9fd0ff", 800));
      }
      L.tex.needsUpdate = true;
    });
  }
}

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null; sunI: number; crowd: number; lamps: number; city: number };
const MOODS: Record<Mood, MoodP> = {
  day: { top: "#3f86d8", hor: "#f0e6cc", fog: "#d4dad2", sun: [-0.5, 0.72, -0.35], sunCol: "#fff2d6", lit: [1.72, 1.6, 1.42], shade: [0.5, 0.56, 0.72], lift: [0.07, 0.07, 0.09], sat: 1.05, char: [1, 0.97, 0.93], glow: 0.8, near: 420, far: 2600, bg: null, sunI: 2.8, crowd: 1, lamps: 0, city: 0 },
  late: { top: "#3a62a8", hor: "#f4c890", fog: "#d4b896", sun: [-0.86, 0.3, -0.3], sunCol: "#ffd29c", lit: [1.8, 1.52, 1.22], shade: [0.48, 0.5, 0.68], lift: [0.08, 0.07, 0.08], sat: 1.08, char: [1, 0.94, 0.87], glow: 1.2, near: 380, far: 2400, bg: null, sunI: 2.7, crowd: 0.97, lamps: 0, city: 0 },
  grey: { top: "#7e8a98", hor: "#c4c6c4", fog: "#b4b8b8", sun: [-0.3, 0.85, -0.25], sunCol: "#e4e8ec", lit: [1.42, 1.42, 1.44], shade: [0.6, 0.62, 0.68], lift: [0.09, 0.09, 0.1], sat: 0.72, char: [0.96, 0.96, 0.97], glow: 0.15, near: 260, far: 1700, bg: null, sunI: 1.5, crowd: 0.9, lamps: 0, city: 0 },
  studio: { top: "#0c1020", hor: "#141a30", fog: "#0c1020", sun: [0.15, 0.62, 0.85], sunCol: "#f6f0ff", lit: [1.64, 1.58, 1.52], shade: [0.42, 0.45, 0.62], lift: [0.07, 0.07, 0.1], sat: 1.06, char: [1, 0.98, 0.96], glow: 0, near: 40, far: 160, bg: "#0a0e1c", sunI: 1.8, crowd: 1, lamps: 1, city: 0 },
};

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { vz: new THREE.Group(), studio: new THREE.Group() };
  // Vizag
  ballGlow!: THREE.Sprite; stumps: THREE.Group[] = []; ball!: THREE.Group; ghosts: THREE.Mesh[] = [];
  screenCv!: HTMLCanvasElement; screenTex!: THREE.CanvasTexture; screenKey = "";
  crowd!: Crowd; flags!: THREE.InstancedMesh; flagSeats: { x: number; y: number; z: number; ph: number; i: number }[] = [];
  lampsOn: THREE.Object3D[] = []; lampsOff: THREE.Object3D[] = []; lampGlows: THREE.Sprite[] = []; boards!: THREE.Mesh;
  cityNight: THREE.Sprite[] = []; racks!: Racks;
  stumpM: THREE.Mesh[][] = []; bailM: THREE.Mesh[][] = []; flag!: THREE.Mesh; flagGeo!: THREE.PlaneGeometry; flagBase!: Float32Array; covers!: THREE.Mesh;
  stacks: { x: number; y: number; z: number; ph: number }[] = []; smoke: { s: THREE.Sprite; st: { x: number; y: number; z: number; ph: number }; k: number }[] = [];
  birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  // the studio
  wallCv!: HTMLCanvasElement; wallTex!: THREE.CanvasTexture; wallKey = ""; ledTex: THREE.Texture[] = []; tally!: THREE.Sprite; studioGlows: THREE.Sprite[] = [];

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
    const atlas = crowdAtlas();
    this.buildVizag(this.sets.vz, atlas); this.buildStudio(this.sets.studio);
  }

  /** a ring strip round Vizag from base radius r0 (height y0) to r1 (y1), angles a0..a1, UVs in metres along x and 'v per metre' along the slope */
  ringStrip(r0: number, y0: number, r1: number, y1: number, mat: THREE.Material, uPerM: number, vRows: number, a0 = 0, a1 = Math.PI * 2, seg = 400, at: (r: number, a: number) => THREE.Vector3 = around) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let arc = 0, prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg, p0 = at(r0, a), p1 = at(r1, a);
      if (prev) arc += prev.distanceTo(p0); prev = p0;
      pos.push(p0.x, y0, p0.z, p1.x, y1, p1.z); uv.push(arc * uPerM, 0, arc * uPerM * (r1 / r0), vRows);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  /** terrain round a ground: flat inside, hills outside; height(x, z) and colour(x, z, h) */
  terrain(G: THREE.Group, cx: number, cz: number, size: number, n: number, height: (x: number, z: number) => number, colour: (x: number, z: number, h: number) => THREE.Color) {
    const g = new THREE.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
    const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h); const c = colour(x, z, h); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, lam({ vertexColors: true })); m.receiveShadow = true; G.add(m); return m;
  }
  /** low-poly trees: a trunk and one or two crowns each */
  trees(G: THREE.Group, spots: { x: number; y: number; z: number; s: number; dark?: boolean }[], seed: number) {
    const r = rng(seed), N = spots.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.26, 2.4, 6).translate(0, 1.2, 0), lam({ color: "#6a4a32" }), N);
    const crownGeo = new THREE.IcosahedronGeometry(1, 0), crown = new THREE.InstancedMesh(crownGeo, lam({ color: "#ffffff" }), N * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    spots.forEach((p, i) => {
      m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s)); trunk.setMatrixAt(i, m4);
      for (let k = 0; k < 2; k++) {
        const sc = p.s * (1.7 - 0.5 * k) * (0.85 + 0.3 * r());
        q.setFromEuler(new THREE.Euler(r(), r() * 6, r()));
        m4.compose(new THREE.Vector3(p.x + (r() - 0.5) * p.s, p.y + p.s * (2.6 + 1.3 * k), p.z + (r() - 0.5) * p.s), q, new THREE.Vector3(sc, sc * 1.1, sc)); crown.setMatrixAt(i * 2 + k, m4);
        c.set(p.dark ? "#2f5a2c" : "#4f8a3a").offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.1); crown.setColorAt(i * 2 + k, c);
      }
      q.identity();
    });
    shadows(trunk); shadows(crown); G.add(trunk, crown);
  }

  // ======================= VIZAG =======================
  buildVizag(G: THREE.Group, atlas: THREE.Texture) {
    const sol = new Solids(), r = rng(11);
    // ---- the ground: outfield, pitch, the strip inside the boards, the concourse round the outside
    const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 96), lam({ color: "#7a7c80" })); ground.rotation.x = -Math.PI / 2; ground.position.set(WK.cx, -0.03, WK.cz); ground.scale.set(SX, SZ, 1); ground.receiveShadow = true; G.add(ground);
    const st = stripeTex(); st.repeat.set(12, 12); st.offset.set(0.25, 0);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(66, 128), lam({ map: st })); grass.rotation.x = -Math.PI / 2; grass.scale.set(SX, SZ, 1); grass.position.set(WK.cx, 0, WK.cz); grass.receiveShadow = true; G.add(grass);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), lam({ color: "#f4f4ee" })); m.rotation.x = -Math.PI / 2; m.position.set(Math.sin(a) * 27.4, 0.01, 10.06 + Math.cos(a) * 30.0); G.add(m); }
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 24), lam({ map: pitchTex() })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, 10.06); pitch.receiveShadow = true; G.add(pitch);
    { const pts: THREE.Vector3[] = []; for (let i = 0; i < 240; i++) { const p = around(ROPE, (i / 240) * Math.PI * 2); p.y = 0.07; pts.push(p); }
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.05, 6, true), lam({ color: "#f4f2ea" })); rope.castShadow = true; G.add(rope); }
    { const bt = boardTex(); bt.wrapS = THREE.RepeatWrapping;
      const pos: number[] = [], uv: number[] = [], idx: number[] = []; let arc = 0, prev: THREE.Vector3 | null = null; const N = 300;
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, p0 = around(62.6, a), p1 = around(62.8, a); if (prev) arc += prev.distanceTo(p0); prev = p0; pos.push(p0.x, 0, p0.z, p1.x, 0.95, p1.z); uv.push(-arc / 90, 0, -arc / 90, 1); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      this.boards = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); this.boards.layers.set(NOINK); G.add(this.boards); }
    // ---- the stands: one covered tier of wooden benches round the ground (none in front of the pavilion)
    const PA0 = TUNNEL_A + 0.4, PA1 = TUNNEL_A - 0.4 + Math.PI * 2;
    const seatsA = lam({ map: seatTex("#3e6a4a", 3) });
    G.add(this.ringStrip(66, standY(66), 84, standY(84), seatsA, 1 / 4, 21, PA0, PA1, 340));
    const fas = lam({ map: fasciaTex() });
    G.add(this.ringStrip(66, 0, 66, 1.4, fas, 1 / 12, 1, PA0, PA1, 340));
    G.add(this.ringStrip(84, 0, 84, 12.2, lam({ color: "#d8cfbc" }), 0.1, 1, PA0, PA1, 340));
    { const rf = this.ringStrip(70, 12.6, 85.5, 11.0, lam({ color: "#56665a", side: THREE.DoubleSide }), 0.1, 1, PA0, PA1, 340); rf.castShadow = true; G.add(rf);
      G.add(this.ringStrip(70, 12.2, 70, 12.7, lam({ color: "#efe6d0" }), 0.1, 1, PA0, PA1, 340));
      for (let a = PA0 + 0.03; a < PA1; a += 0.085) { const m = around(70.2, a); sol.cyl(0.14, 0.16, 12.4, "#e8e0cc", m.x, 6.2, m.z, 8); } }
    // white sightscreens on the grass behind each end
    for (const ac of [0, Math.PI]) { const p = around(63.8, ac), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z); sol.box(12, 4.2, 0.4, "#f4f2ea", p.x, 2.3, p.z, yaw); sol.box(12.4, 0.3, 0.6, "#5a4a3a", p.x, 0.15, p.z, yaw); }
    // ---- CHEPAUK's pavilion: cream lime-wash, a veranda and balcony, a red-tiled hipped roof, a clock tower and flag
    { const pg = new THREE.Group(), p = around(73, TUNNEL_A), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z); pg.position.set(p.x, 0, p.z); pg.rotation.y = yaw; G.add(pg);
      const ps = new Solids(), cream = lam({ color: "#efe2c2" }), tiles = lam({ map: tileTex() });
      const body = new THREE.Mesh(new THREE.BoxGeometry(40, 10, 12), [cream, cream, cream, cream, lam({ map: pavTex() }), cream]); body.position.set(0, 5, -4); pg.add(body);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 9.4, 5, 4, 1).rotateY(Math.PI / 4).scale(3.15, 1, 1), tiles); roof.position.set(0, 12.5, -4); pg.add(roof);
      ps.box(41, 0.6, 13, "#f8f0dc", 0, 10.1, -4);
      // the veranda: columns, the balcony floor on them, a white balustrade, and a lean-to tiled roof over the balcony
      ps.box(40, 0.35, 4.6, "#e8dcc0", 0, 5.0, 4.3); for (let x = -19.5; x <= 19.5; x += 3.25) { ps.cyl(0.26, 0.3, 5.0, "#f8f2e2", x, 2.5, 6.3, 10); ps.cyl(0.22, 0.26, 3.6, "#f8f2e2", x, 7.0, 6.3, 10); }
      ps.box(40, 0.14, 0.18, "#fbf6ea", 0, 6.1, 6.45); ps.box(40, 0.25, 0.3, "#fbf6ea", 0, 5.3, 6.45); for (let x = -19.8; x <= 19.8; x += 0.4) ps.cyl(0.05, 0.07, 0.8, "#fbf6ea", x, 5.7, 6.45, 6);
      const lean = new THREE.Mesh(new THREE.BoxGeometry(40.6, 0.3, 5.6), tiles); lean.position.set(0, 9.3, 4.2); lean.rotation.x = 0.2; pg.add(lean);
      // the clock tower in the middle of the roof
      ps.box(7, 7, 7, "#efe2c2", 0, 12.5, -2); ps.box(7.6, 0.5, 7.6, "#f8f0dc", 0, 16.1, -2);
      { const tr = new THREE.Mesh(new THREE.ConeGeometry(5.3, 2.8, 4).rotateY(Math.PI / 4), tiles); tr.position.set(0, 17.7, -2); pg.add(tr); }
            { const [cc, cg] = canvas(128, 128); cg.fillStyle = "#fbf8ee"; cg.beginPath(); cg.arc(64, 64, 62, 0, 7); cg.fill(); cg.strokeStyle = "#2a2a2a"; cg.lineWidth = 5; cg.stroke();
        cg.fillStyle = "#2a2a2a"; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; cg.fillRect(64 + Math.cos(a) * 50 - 3, 64 + Math.sin(a) * 50 - 3, 6, 6); }
        cg.lineWidth = 6; cg.beginPath(); cg.moveTo(64, 64); cg.lineTo(64 + 26, 64 + 18); cg.moveTo(64, 64); cg.lineTo(64 - 6, 64 - 40); cg.stroke();
        const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; const cf = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({ map: ct })); cf.position.set(0, 13.0, 1.52); pg.add(cf); }
      // the flagpole and the flag (animated in update)
      ps.cyl(0.09, 0.12, POLE.y1 - POLE.y0 + 0.4, "#e8e4da", POLE.s, (POLE.y0 + POLE.y1) / 2, POLE.d, 8); ps.cyl(0.2, 0.2, 0.25, "#d8b040", POLE.s, POLE.y1 + 0.3, POLE.d, 10);
      { const fg = new THREE.PlaneGeometry(3.3, 2.1, 12, 4); fg.translate(1.65 + 0.1, -1.05, 0); this.flagGeo = fg; this.flagBase = Float32Array.from(fg.attributes.position.array as Float32Array);
        this.flag = new THREE.Mesh(fg, lam({ map: flagTex(), side: THREE.DoubleSide })); this.flag.position.set(POLE.s, POLE.y1, POLE.d); this.flag.castShadow = true; pg.add(this.flag); }
      // the members' terraces: four rows of benches before the veranda
      for (let k = 0; k < 4; k++) ps.box(40, 0.5, 1.4, "#c8bca4", 0, 0.25 + k * 0.5, 7.4 - k * 1.2 + 1.0);
      // potted palms by the steps
      for (const x of [-21.5, 21.5]) { ps.cyl(0.6, 0.45, 0.9, "#a8603a", x, 0.45, 7.8, 10); }
      const pm = ps.mesh(); shadows(pm); pg.add(pm); shadows(body); shadows(roof); }
    // ---- the covers (the rest day): green canvas over the whole pitch, humped, roped at the edges
    { const cg = new THREE.PlaneGeometry(4.6, 27, 10, 60); cg.rotateX(-Math.PI / 2); const pa = cg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), e = 1 - Math.pow(Math.abs(x) / 2.3, 4); pa.setY(i, 0.05 + 0.22 * e + 0.025 * Math.sin(z * 2.3 + x * 3) * e); }
      cg.computeVertexNormals(); this.covers = new THREE.Mesh(cg, lam({ map: coverTex() })); this.covers.position.set(0, 0, 10.06); shadows(this.covers); G.add(this.covers);
      for (const z of [-3.6, 23.7]) { const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4.8, 16).rotateZ(Math.PI / 2), lam({ color: "#2e4a32" })); roll.position.set(0, 0.35, z); shadows(roll); this.covers.add(roll); roll.position.z -= 10.06; } }
    // ---- the hand-turned scoreboard: a black board of painted plates on a green wooden frame
    {
      const S = SCREEN, gs = new THREE.Group(); gs.position.set(S.x, S.y, S.z); gs.rotation.y = S.yaw; G.add(gs);
      [this.screenCv] = canvas(1024, 640); this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace; this.screenTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), basic({ map: this.screenTex })); face.position.z = 0.42; face.layers.set(NOINK); gs.add(face);
      const box = new THREE.Mesh(new THREE.BoxGeometry(17.2, 11.2, 0.8), lam({ color: "#2e4a36" })); gs.add(box);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 1.6), lam({ color: "#efe6d0" })); cap.position.set(0, 5.9, 0.2); gs.add(cap);
      for (const s0 of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 22, 0.8), lam({ color: "#2e4a36" })); leg.position.set(s0 * 7, -14.5, -0.2); gs.add(leg); }
      shadows(gs); this.drawScreen(0);
    }
    this.buildCrowd(G, atlas, r);
    // ---- the stumps and the red ball
    const wood = lam({ color: "#efe4c8" });
    for (const zEnd of [0, BEND]) {
      const g = new THREE.Group(); g.position.set(0, 0, zEnd); G.add(g); this.stumps.push(g);
      const st: THREE.Mesh[] = [], bl: THREE.Mesh[] = [];
      for (const x of [-0.114, 0, 0.114]) { const sg = new THREE.CylinderGeometry(0.017, 0.017, 0.71, 10); sg.translate(0, 0.355, 0); const s = new THREE.Mesh(sg, wood); s.position.x = x; s.castShadow = true; g.add(s); st.push(s); }
      for (const x of [-0.057, 0.057]) { const bg = new THREE.CylinderGeometry(0.011, 0.011, 0.112, 8); bg.rotateZ(Math.PI / 2); const b = new THREE.Mesh(bg, wood); b.position.set(x, 0.722, 0); b.castShadow = true; g.add(b); bl.push(b); }
      this.stumpM.push(st); this.bailM.push(bl);
    }
    this.ball = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), lam({ color: "#b3261f" })); this.ball.add(b); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0035, 6, 32), lam({ color: "#f0e2c4" })); this.ball.add(seam); shadows(this.ball); }
    G.add(this.ball);
    this.ballGlow = glowSprite("#ffd8c0", 1, 0.95); G.add(this.ballGlow);
    for (let k = 0; k < 10; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), basic({ color: "#ffd0b8", transparent: true, opacity: 0.5 * (1 - k / 10), depthWrite: false })); gm.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    // ---- the rack of Nissar's five wickets on the outfield
    const kx = STK.x, kz = STK.z;   // the racks: Patel's nine and fourteen, Kumble's ten
    this.racks = new Racks(G, [
      { x: kx + 0.1, z: kz, n: 9, cols: 5, r: 0.09, g0: T.and2 - 0.1, g1: T.nine + 0.3, vis: [c("and2") - 0.3, c("alan")], sub: ["PATEL", "9 FOR 69"] },
      { x: kx + 0.1, z: kz, n: 14, cols: 7, r: 0.09, g0: T.fourteen - 0.2, g1: T.match + 0.2, vis: [c("fourteen") - 0.3, c("and3")], sub: ["PATEL", "14 IN THE MATCH"] },
      { x: kx + 0.1, z: kz, n: 10, cols: 5, r: 0.09, g0: T.until - 0.1, g1: T.ten - 0.1, extra: T.ten, vis: [c("until") - 0.3, c("follow") + 0.2], sub: ["KUMBLE", "ALL TEN · 1999"] },
    ]);
    this.buildSurrounds(G);
    for (let i = 0; i < 9; i++) { const b = new Bird("pigeon", i + 3); b.root.scale.setScalar(i % 3 ? 2.2 : 1.6); G.add(b.root); this.birds.push({ b, cx: -10 + (i % 3) * 14, cz: -10 + (i % 4) * 12, R: 30 + (i % 5) * 8, h: 48 + (i % 4) * 5, w: 0.22 + (i % 3) * 0.05 }); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  buildCrowd(G: THREE.Group, atlas: THREE.Texture, r: () => number) {
    const seats: Seat[] = [];
    const add = (x: number, y: number, z: number, k: string, fx: number, fz: number) => { const l = Math.hypot(fx, fz) || 1; seats.push({ x, y, z, fx: fx / l, fz: fz / l, k, v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.45 }); };
    for (let rr = 66.9; rr <= 83.4; rr += 0.85) {
      const y = standY(rr) - 0.42, da = 0.62 / (rr * 1.05);
      for (let a = TUNNEL_A + 0.42 + r() * da; a < TUNNEL_A - 0.42 + Math.PI * 2; a += da * (0.92 + r() * 0.16)) {
        if (inSight(a) || r() < 0.05) continue;
        const p = around(rr + (r() - 0.5) * 0.12, a);
        add(p.x, y, p.z, "lo", WK.cx - p.x, WK.cz - p.z);
      }
    }
    // members on the pavilion terraces (Lord's only)
    { const p0 = around(73, TUNNEL_A), yaw = Math.atan2(WK.cx - p0.x, WK.cz - p0.z), ax = Math.cos(yaw), az = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw);
      const put = (s0: number, d: number, y: number) => add(p0.x + ax * s0 + nx * d, y, p0.z + az * s0 + nz * d, "pav", nx, nz);
      for (let k = 0; k < 4; k++) for (let s0 = -19.5; s0 <= 19.5; s0 += 0.75) if (r() < 0.8 && !(k === 0 && Math.abs(s0 - 6) < 1.4)) put(s0 + (r() - 0.5) * 0.2, 8.4 - k * 1.2, 0.5 + k * 0.5 - 0.42);
      for (let k = 0; k < 2; k++) for (let s0 = -19.5; s0 <= 19.5; s0 += 0.8) if (r() < 0.75 && Math.abs(s0 - 1.6) > 1.1) put(s0 + (r() - 0.5) * 0.2, 5.9 - 0.9 * k, 5.17 + 0.25 * k); }
    this.crowd = new Crowd(seats, atlas, G);
    const ft = tricolourTex(), fg = new THREE.PlaneGeometry(0.75, 0.5); fg.translate(0.375, 0, 0);
    seats.forEach((s, i) => { if (hrand(i, 9) < 0) this.flagSeats.push({ x: s.x, y: s.y + 2.2 + hrand(i, 2) * 0.3, z: s.z, ph: s.ph, i }); });
    this.flags = new THREE.InstancedMesh(fg, lam({ map: ft, side: THREE.DoubleSide }), this.flagSeats.length); this.flags.layers.set(NOINK); this.flags.frustumCulled = false; G.add(this.flags);
  }
  /** coconut palms: a leaning ringed trunk and a crown of drooping fronds */
  palms(G: THREE.Group, spots: { x: number; y: number; z: number; s: number }[], seed: number) {
    const r = rng(seed), N = spots.length, NF = 9;
    const tg = new THREE.CylinderGeometry(0.13, 0.2, 1, 7, 6); tg.translate(0, 0.5, 0);
    const trunk = new THREE.InstancedMesh(tg, lam({ color: "#8a7458" }), N);
    const lg = new THREE.PlaneGeometry(0.85, 4.2, 2, 10); lg.rotateX(-Math.PI / 2); lg.translate(0, 0, 2.1);
    { const pa = lg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), u = z / 4.2; pa.setXYZ(i, x * (0.25 + Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.9), 0.5 * u - 1.6 * u * u + Math.abs(x) * 0.25, z); } lg.computeVertexNormals(); }
    const leaf = new THREE.InstancedMesh(lg, lam({ color: "#ffffff", side: THREE.DoubleSide }), N * NF);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), up = new THREE.Vector3();
    spots.forEach((p, i) => {
      const H = p.s * (7 + 5 * r()), lean = 0.06 + 0.16 * r(), la = r() * Math.PI * 2;
      e.set(Math.cos(la) * lean, 0, Math.sin(la) * lean); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, H, p.s)); trunk.setMatrixAt(i, m4);
      up.set(0, H, 0).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z));
      for (let k = 0; k < NF; k++) {
        e.set(-0.15 + 0.35 * r(), (k / NF) * Math.PI * 2 + r() * 0.3, 0, "YXZ"); q.setFromEuler(e);
        const sc = p.s * (0.8 + 0.35 * r()); m4.compose(up, q, new THREE.Vector3(sc, sc, sc)); leaf.setMatrixAt(i * NF + k, m4);
        col.set(r() < 0.5 ? "#3f7a36" : "#5a9040").offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.1); leaf.setColorAt(i * NF + k, col);
      }
    });
    shadows(trunk); shadows(leaf); G.add(trunk, leaf);
  }
  /** Madras round the ground: flat streets of low whitewashed and pastel houses, palms and banyans, the beach and the
   *  Bay of Bengal to the east */
  buildSurrounds(G: THREE.Group) {
    const hill = (x: number, z: number) => { const d = Math.hypot(x - WK.cx, z - WK.cz); if (x > shoreX(z) - 200) return -0.05; return -0.05 + clamp((d - 1500) / 900) ** 1.5 * (10 + 30 * noise2(x, z, 1.5)); };
    const cDust = new THREE.Color("#b8a888"), cGreen = new THREE.Color("#7a9a52"), cSand = new THREE.Color("#e8d8b0");
    this.terrain(G, WK.cx, WK.cz, 3600, 160, hill, (x, z) => { const d = Math.hypot(x - WK.cx, z - WK.cz), sx = shoreX(z); return x > sx - 120 ? cSand.clone() : d < 150 ? cDust.clone() : cDust.clone().lerp(cGreen, 0.55 * noise2(x * 2, z * 2, 0.4)); });
    void seaTex;
    const kit = new CityKit(), r = rng(303), pals = [2, 2, 3, 4, 6, 7, 2, 3]; let n = 0;
    for (let i = 0; i < 4000 && n < 300; i++) {
      const a = r() * Math.PI * 2, rr = 150 + Math.pow(r(), 0.8) * 760, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr;
      if (x > shoreX(z) - 160) continue;
      const w = 10 + r() * 18, d = 9 + r() * 12, h = 6 + Math.pow(r(), 2) * 12;
      kit.building(x, z, w, d, h, pals[Math.floor(r() * pals.length)], 500 + i); n++;
    }
    kit.meshes().forEach((m) => { m.receiveShadow = true; G.add(m); });
    // neem trees round the ground and along the streets
    const ps: { x: number; y: number; z: number; s: number; dark?: boolean }[] = [];
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2 + r() * 0.03, p = around(122 + r() * 22, a); ps.push({ x: p.x, y: 0, z: p.z, s: 2.0 + r() * 1.2, dark: r() < 0.5 }); }
    this.trees(G, ps, 43);
    // the mill chimneys of Kanpur: tall brick stacks, smoke drifting off them (animated in update)
    { const cs = new Solids();
      for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.32 + r() * 0.1, rr = 380 + r() * 420, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr * -1, h = 38 + r() * 22;
        cs.cyl(2.0, 3.2, h, i % 2 ? "#9a4a32" : "#8a3e2a", x, h / 2, z, 12); cs.cyl(2.3, 2.3, 1.4, "#5a2a1e", x, h - 0.7, z, 12);
        this.stacks.push({ x, y: h + 1, z, ph: r() * 10 }); }
      const m = cs.mesh(); shadows(m); G.add(m);
      for (const st of this.stacks) for (let k = 0; k < 7; k++) { const sp = glowSprite("#d8d0c4", 10, 0.5); sp.material.blending = THREE.NormalBlending; G.add(sp); this.smoke.push({ s: sp, st, k }); } }
    const spots: { x: number; y: number; z: number; s: number; dark?: boolean }[] = [];
    for (let i = 0; i < 1400 && spots.length < 220; i++) { const a = r() * Math.PI * 2, rr = 150 + r() * 900, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr; if (x > shoreX(z) - 150) continue; spots.push({ x, y: hill(x, z) - 0.3, z, s: 2.6 + r() * 2.0, dark: r() < 0.6 }); }
    this.trees(G, spots, 21);
  }

  /** the crowd's pose now */
  crowdPose(s: { k: string; ph: number; rise: number; cheer: boolean }, t: number): number {
    const clapS = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 2 : 3), clapSit = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 0 : 1);
    const roar = () => (s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : clapS(7.5));
    const rise = (t0: number) => t > t0 + 0.6 * s.rise;
    const c = (k: string) => (T as any)[k] - 0.12;
    const D = DELS, hitR = (k: number) => (t > D[k].hit ? (rise(D[k].hit) ? roar() : clapSit(8)) : s.ph < 0.2 ? 2 : 0);
    if (t < c("india0")) return hitR(0);                                                // the hook: bowled
    if (t < c("richie")) return s.ph < 0.25 ? clapSit(4) : 0;                           // a December morning
    if (t < c("and1")) return s.cheer ? clapS(5) : clapSit(5);                          // Australia walk out: a welcome
    if (t < c("then")) return s.ph < 0.2 ? clapSit(4) : 0;                              // a quiet ground (day one, lunch)
    if (t < c("wicket2")) return hitR(2);
    if (t < c("wicket3")) return hitR(3);
    if (t < c("alan")) return hitR(4);
    if (t < c("on")) return s.cheer ? clapS(5) : clapSit(5);                            // India bat again
    if (t < c("patel5")) return hitR(5);                                                // Christmas Eve
    if (t < c("fourteen")) return rise(T.patel5 - 0.3) ? roar() : clapS(7);            // India win
    return s.cheer ? clapS(6) : clapSit(6);                                             // the close: applause
  }
  /** the hand-turned scoreboard */
  screenState(t: number): { h: string; tot: string; w: string; m: string; hot: boolean; l1: string; l2: string } {
    const base = { l1: "TOTAL", l2: "WKTS" };
    if (t < c("richie")) return { ...base, h: "INDIA v AUSTRALIA", l1: "INDIA WINS", l2: "", tot: "", w: "", m: t > T.not - 0.05 ? "NOT ONCE" : t > T.never - 0.05 ? "NEVER BEATEN AUSTRALIA" : "TEST WINS", hot: t > T.never - 0.05, ...(t > T.never - 0.05 ? { tot: "0" } : {}) };
    if (t < c("then")) { const sit = t > c("australia1"); return sit ? { ...base, h: "AUSTRALIA", tot: String(Math.round(lerp(96, 128, ease(seg(t, T.australia1 - 0.1, T.n128 + 0.3))))), w: "1", m: "LUNCH · DAY 2", hot: t > T.n128 } : { ...base, h: "INDIA", tot: String(Math.round(lerp(131, 152, ease(seg(t, T.india1 - 0.1, T.n152))))), w: t > T.allOut ? "10" : "9", m: t > T.allOut ? "ALL OUT · DAY 1" : "1ST INNINGS", hot: t > T.allOut }; }
    if (t < c("set")) return { ...base, h: "AUSTRALIA", tot: String(Math.round(lerp(198, 219, ease(seg(t, T.australia2 - 0.1, T.n219))))), w: t > T.n219 - 0.2 ? "10" : "9", m: t > T.n219 ? "ALL OUT · PATEL 9 FOR 69" : "1ST INNINGS", hot: t > T.n219 };
    if (t < c("and3")) return { ...base, h: "AUSTRALIA NEED", l1: "TARGET", l2: "", tot: String(Math.round(lerp(190, 225, ease(seg(t, T.set - 0.1, T.n225))))), w: "", m: "TO WIN", hot: t > T.n225 };
    const yr = Math.round(lerp(1959, 1998, ease(seg(t, T.almost - 0.3, T.until - 0.2))));
    return { ...base, h: "BEST BY AN INDIAN", l1: "WKTS", l2: "RUNS", tot: "9", w: "69", m: `JASU PATEL · STILL THE BEST IN ${yr}`, hot: true };
  }
  drawScreen(t: number) {
    const s = this.screenState(t), blink = s.hot && Math.floor(t * 2.5) % 2 ? 1 : 0, key = JSON.stringify(s) + blink;
    if (key === this.screenKey) return; this.screenKey = key;
    const g = this.screenCv.getContext("2d")!, W = 1024, H = 640;
    g.fillStyle = "#16181a"; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 32) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(0, y, W, 2); }
    g.strokeStyle = "#e8dcc0"; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24);
    fitText(g, s.h, W / 2, 84, 64, 600, "#e8dcc0", 900);
    const plates = (txt: string, x: number, y: number, n: number, pw: number, ph: number, col: string) => {
      const str = txt.padStart(n, " ");
      for (let k = 0; k < n; k++) { const px = x + k * (pw + 12); g.fillStyle = "#2c2f30"; g.fillRect(px, y, pw, ph); g.strokeStyle = "#0a0a0a"; g.lineWidth = 4; g.strokeRect(px, y, pw, ph);
        if (str[k] !== " ") { g.font = FONT(900, ph * 0.86); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(str[k], px + pw / 2, y + ph * 0.54); } }
      g.textBaseline = "alphabetic";
    };
    fitText(g, s.l1, 170, 250, 54, 240, "#e8dcc0", 800);
    plates(s.tot, 320, 140, 3, 150, 210, blink ? "#ffd84a" : "#ffffff");
    fitText(g, s.l2, 170, 460, 54, 240, "#e8dcc0", 800);
    plates(s.w, 320, 390, 2, 110, 120, "#ffffff");
    g.fillStyle = "#0e0f10"; g.fillRect(40, 538, W - 80, 72);
    fitText(g, s.m, W / 2, 592, 54, W - 120, s.hot ? "#ffd84a" : "#e8dcc0", 900);
    this.screenTex.needsUpdate = true;
  }
  /** the stumps: put back, or flying after a dismissal */
  updateStumps(t: number) {
    for (const end of [0, 1] as const) {
      const st = this.stumpM[end], bl = this.bailM[end], f = stumpsAt(t, end);
      st.forEach((m, k) => { m.position.set([-0.114, 0, 0.114][k], 0, 0); m.rotation.set(0, 0, 0); });
      bl.forEach((m, k) => { m.position.set([-0.057, 0.057][k], 0.722, 0); m.rotation.set(0, 0, 0); });
      if (!f) continue;
      const u = f.u, sgn = end === 0 ? -1 : 1, ub = Math.min(1, u * 1.6);
      const flyBails = (dist: number, up: number) => bl.forEach((m, k) => { const v = Math.min(1, ub * (1 + 0.2 * k)); m.position.set(m.position.x + (k ? 0.5 : -0.4) * v, 0.722 * (1 - v) + 0.012 * v + up * 4 * v * (1 - v), sgn * dist * v); m.rotation.set(v * (9 + k * 3), v * 4, v * 6); });
      if (f.kind === 0) {        // Sutcliffe: the off stump cartwheels back past the keeper's feet, the middle one leans
        const o = st[2]; o.position.set(0.114 + 0.6 * u, 0.02 + 0.95 * 4 * u * (1 - u), -5.2 * u); o.rotation.set(-u * 3.5 * Math.PI, 0, u * 1.5);
        st[1].rotation.x = -0.55 * eout(Math.min(1, u * 5)); flyBails(3.2, 1.1);
      } else if (f.kind === 1) { // Holmes: the middle stump knocked flat, the off stump leaning
        const m = st[1]; m.position.set(0.05 * u, 0.02 + 0.5 * 4 * u * (1 - u), -2.6 * eout(u)); m.rotation.set(-u * 2.5 * Math.PI, 0, -0.4 * u);
        st[2].rotation.x = -0.4 * eout(Math.min(1, u * 4)); flyBails(2.4, 0.8);
      } else {                   // the run out: the bowler's stumps broken, the bails off
        st[0].rotation.x = 0.35 * eout(u); st[1].rotation.x = 0.22 * eout(u); flyBails(1.8, 0.7);
      }
    }
  }

  updateVizag(t: number, cam: THREE.PerspectiveCamera, mood: Mood) {
    const A = MOODS[mood];
    const B = ballAt(t);
    this.ball.visible = B.vis; this.ball.position.copy(B.pos); this.ball.rotation.set(B.spin, 0.4, B.spin * 0.3);
    const lofted = B.vis && B.pos.y > 1.2, dB = cam.position.distanceTo(B.pos);
    this.ghosts.forEach((gm, k) => { const P = ballAt(t - 0.02 * (k + 1)); gm.visible = lofted && P.vis; if (gm.visible) gm.position.copy(P.pos); gm.scale.setScalar(Math.max(1, cam.position.distanceTo(P.pos) * 0.03)); });
    this.ball.scale.setScalar(Math.max(1, dB * 0.04));
    const big = B.vis && (DELS.some((D) => inT(t, D.rel, D.hit + 0.5)));
    this.ballGlow.visible = big; if (big) { this.ballGlow.position.copy(B.pos); this.ballGlow.scale.setScalar(dB * 0.07); this.ball.scale.setScalar(Math.max(1, dB * 0.06)); }
    // floodlights: off by day; at the twist they slam on, with a flicker
    let lamps = A.lamps;
    this.lampsOn.forEach((m) => (m.visible = lamps > 0.25)); this.lampsOff.forEach((m) => (m.visible = lamps <= 0.25));
    this.lampGlows.forEach((g) => { g.visible = lamps > 0.25; (g.material as THREE.SpriteMaterial).opacity = (g.scale.x > 40 ? 0.75 : 1) * lamps; });
    const ley = mood === "grey";
    (this.boards.material as THREE.MeshBasicMaterial).color.setScalar(0.9);
    // the flag: up the pole or at half-mast, rippling in the sea breeze
    { const f = flagAt(t), fp = this.flagGeo.attributes.position as THREE.BufferAttribute, B = this.flagBase, wind = ley ? 0.5 : 1;
      this.flag.position.y = 20.85 + (POLE.y1 - 20.85) * (2 * f - 1);
      for (let i = 0; i < fp.count; i++) { const x = B[i * 3], y = B[i * 3 + 1], k = Math.max(0, x - 0.1) / 3.3; fp.setXYZ(i, x - 0.12 * k, y - 0.25 * k * (1 - wind * 0.6), wind * 0.28 * k * Math.sin(x * 2.2 - t * 7.5 + y * 0.6)); }
      fp.needsUpdate = true; this.flagGeo.computeVertexNormals(); }
    this.covers.visible = coversOn(t);
    for (const { s, st, k } of this.smoke) { const u = ((t * 0.09 + k / 7 + st.ph) % 1); s.position.set(st.x + 40 * u + 4 * Math.sin(t + k), st.y + 30 * u, st.z + 10 * u); s.scale.setScalar(6 + 26 * u); (s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - u) * Math.min(1, u * 8); }
    this.updateStumps(t);
    this.cityNight.forEach((s) => { s.visible = A.city > 0.05; (s.material as THREE.SpriteMaterial).opacity = 0.9 * A.city; });
    this.crowd.tint(new THREE.Color().setScalar(A.crowd));
    this.crowd.update(t, cam, (s, _i, tt) => this.crowdPose(s, tt), ley ? () => true : undefined);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3();
    const wave = this.crowdPose({ k: "", ph: 0.3, rise: 0, cheer: true }, t) === 4 ? 1 : 0.35;
    this.flagSeats.forEach((f, i) => { e.set(0, Math.atan2(cam.position.x - f.x, cam.position.z - f.z) - Math.PI / 2 + 0.6 * wave * Math.sin(t * 6 + f.ph * 9), 0.15 * Math.sin(t * 5 + i)); q.setFromEuler(e); up.set(f.x, f.y + 0.1 * wave * Math.sin(t * 6 + f.ph * 9), f.z); m4.compose(up, q, one); this.flags.setMatrixAt(i, m4); });
    this.flags.instanceMatrix.needsUpdate = true;
    this.racks.update(t);
    this.drawScreen(t);
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.visible = true; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
  }

  // ======================= THE STUDIO =======================
  buildStudio(G: THREE.Group) {
    const O = STUDIO, sol = new Solids();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), lam({ map: studioFloorTex() })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 2); floor.receiveShadow = true; G.add(floor);
    // the cyclorama behind: a dark curved wall with vertical light bars
    { const [c, g] = canvas(2048, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#060a18"); gr.addColorStop(1, "#18224a"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 256);
      for (let x = 40; x < 2048; x += 120) { const lg = g.createLinearGradient(x - 14, 0, x + 14, 0); lg.addColorStop(0, "rgba(80,140,255,0)"); lg.addColorStop(0.5, x % 360 < 120 ? "rgba(255,160,70,0.9)" : "rgba(120,180,255,0.85)"); lg.addColorStop(1, "rgba(80,140,255,0)"); g.fillStyle = lg; g.fillRect(x - 14, 20, 28, 216); }
      const cyc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 8, 64, 1, true, Math.PI / 2, Math.PI), basic({ map: tex(c), side: THREE.BackSide })); cyc.position.set(O.x, 4, 3); cyc.layers.set(NOINK); G.add(cyc); }
    // the video wall
    { [this.wallCv] = canvas(1600, 900); this.wallTex = new THREE.CanvasTexture(this.wallCv); this.wallTex.colorSpace = THREE.SRGBColorSpace; this.wallTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), basic({ map: this.wallTex })); face.position.set(O.x, 2.6, -1.2); face.layers.set(NOINK); G.add(face);
      sol.box(8.4, 4.9, 0.3, "#14161e", O.x, 2.6, -1.4); sol.box(8.6, 0.35, 0.5, "#20242e", O.x, 0.18, -1.2); this.drawWall(0); }
    // two LED columns, angled in
    for (const s of [-1, 1]) {
      const [c, g] = canvas(256, 1024); for (let y = 0; y < 1024; y += 64) { const lg = g.createLinearGradient(0, y, 0, y + 64); lg.addColorStop(0, y % 128 ? "#1d3f9a" : "#f08a2a"); lg.addColorStop(1, "#0a1440"); g.fillStyle = lg; g.fillRect(0, y, 256, 64); }
      for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(Math.random() * 256, Math.random() * 1024, 2, 30); }
      const t0 = tex(c); this.ledTex.push(t0);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.6), basic({ map: t0 })); m.position.set(O.x + s * 5.0, 2.5, -0.4); m.rotation.y = -s * 0.5; m.layers.set(NOINK); G.add(m);
      sol.box(1.6, 4.8, 0.2, "#14161e", O.x + s * 5.06, 2.5, -0.5, -s * 0.5);
    }
    // the desk: a navy front with the show's name, a white top, an orange light strip
    { const desk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.78, 0.75), [lam({ color: "#14285e" }), lam({ color: "#14285e" }), lam({ color: "#14285e" }), lam({ color: "#14285e" }), new THREE.MeshBasicMaterial({ map: deskTex() }), lam({ color: "#14285e" })]);
      desk.position.set(O.x, 0.39, 1.6); shadows(desk); G.add(desk);
      sol.box(3.2, 0.06, 0.95, "#f4f4f6", O.x, 0.81, 1.6);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 0.03), basic({ color: "#ffb060" })); strip.position.set(O.x, 0.05, 1.99); strip.layers.set(NOINK); G.add(strip);
      for (const s of [-1, 1]) { sol.cyl(0.05, 0.05, 0.12, "#e8e8ee", O.x + s * 0.55, 0.9, 1.75, 8); sol.box(0.24, 0.02, 0.32, "#ffffff", O.x + s * 0.9, 0.85, 1.7); } }
    // the truss and its lamps
    for (const z of [-0.2, 3.5, 7]) sol.box(14, 0.25, 0.25, "#3a3e48", O.x, 6.2, z);
    for (let x = -6; x <= 6; x += 2) for (const z of [-0.2, 3.5, 7]) { sol.box(0.35, 0.45, 0.45, "#22252c", O.x + x, 5.85, z); const g = glowSprite(z < 0 ? "#9fc4ff" : "#fff0d8", 0.9, 0.9); g.position.set(O.x + x, 5.62, z + 0.2); G.add(g); this.studioGlows.push(g); }
    // a TV camera on its tripod in the foreground, its red tally light on
    { const cx = O.x - 2.2, cz = 4.8;
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, g = new THREE.CylinderGeometry(0.02, 0.03, 1.45, 6); g.rotateZ(0.22); g.rotateY(a); sol.add(g, "#2a2c32", cx + Math.cos(a) * 0.16, 0.7, cz + Math.sin(a) * 0.16); }
      sol.box(0.3, 0.12, 0.3, "#2a2c32", cx, 1.42, cz); sol.box(0.32, 0.36, 0.62, "#3a3e48", cx, 1.68, cz);
      const lens = new THREE.CylinderGeometry(0.09, 0.11, 0.34, 14); lens.rotateX(Math.PI / 2); sol.add(lens, "#16181c", cx, 1.68, cz - 0.46);
      this.tally = glowSprite("#ff3030", 0.22, 1); this.tally.position.set(cx + 0.1, 1.9, cz - 0.3); G.add(this.tally); }
    // key, fill and coloured rims
    const key = new THREE.PointLight("#fff2e0", 26, 14, 1.6); key.position.set(O.x + 1.5, 3.4, 5.5); G.add(key);
    for (const s of [-1, 1]) { const rim = new THREE.PointLight(s < 0 ? "#5a8cff" : "#ff9a50", 14, 9, 1.6); rim.position.set(O.x + s * 3.5, 2.8, -0.2); G.add(rim); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  /** the video wall: an old photo frame of the Jubilee Test, then the quote */
  drawWall(t: number) {
    const st: string = t < 0 ? "no" : "then", pulse = Math.floor(t * 3) % 2;   // the template's studio (unused in this short)
    const key = `${st}|${pulse}`;
    if (key === this.wallKey) return; this.wallKey = key;
    const g = this.wallCv.getContext("2d")!, W = 1600, H = 900, cx = W / 2;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0e2a78"); bg.addColorStop(1, "#050c26"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 5) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, y, W, 1); }
    g.strokeStyle = "rgba(120,170,255,0.12)"; g.lineWidth = 2; for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 300, H); g.stroke(); }
    // a sepia "photo" of the ground: the pitch, two figures, the date
    const px = cx - 300, py = 110, pw = 600, ph = 380;
    g.fillStyle = "#e8dcc0"; g.fillRect(px - 16, py - 16, pw + 32, ph + 70);
    const sp = g.createLinearGradient(0, py, 0, py + ph); sp.addColorStop(0, "#c8b48c"); sp.addColorStop(0.45, "#b09a6c"); sp.addColorStop(1, "#8a7a52"); g.fillStyle = sp; g.fillRect(px, py, pw, ph);
    g.fillStyle = "#a08c62"; g.beginPath(); g.moveTo(px + 250, py + ph); g.lineTo(px + 280, py + 170); g.lineTo(px + 320, py + 170); g.lineTo(px + 350, py + ph); g.fill();
    for (const [fx, fy, s] of [[px + 190, py + 300, 1.2], [px + 410, py + 290, 1.15]] as [number, number, number][]) {
      g.fillStyle = "#f2ead6"; g.beginPath(); g.ellipse(fx, fy, 22 * s, 48 * s, 0, 0, 7); g.fill(); g.fillStyle = "#5a4a32"; g.beginPath(); g.arc(fx, fy - 62 * s, 16 * s, 0, 7); g.fill();
    }
    fitText(g, "BOMBAY · FEBRUARY 1980", cx, py + ph + 42, 34, pw, "#3a2e1e", 800);
    if (st === "then") fitText(g, "THE GOLDEN JUBILEE TEST", cx, 800, 60, 1300, "#9fd0ff");
    else if (st === "no") fitText(g, "\u201CNO REGRETS\u201D", cx, 810, 96, 1300, pulse ? "#ffd84a" : "#ffe58a");
    else fitText(g, "HE DID WHAT WAS RIGHT", cx, 805, 80, 1400, "#ffd84a");
    this.wallTex.needsUpdate = true;
  }
  updateStudio(t: number) {
    this.drawWall(t);
    this.ledTex.forEach((x, i) => (x.offset.y = (t * 0.12 * (i ? 1 : -1)) % 1));
    this.tally.visible = Math.floor(t * 1.2) % 2 === 0;
    this.studioGlows.forEach((g, i) => ((g.material as THREE.SpriteMaterial).opacity = 0.75 + 0.2 * Math.sin(t * 2 + i)));
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = setMood(set ?? "day"), A = MOODS[S], grp = S === "studio" ? "studio" : "vz";
    for (const k in this.sets) this.sets[k].visible = k === grp;
    this.sky.visible = grp !== "studio";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, grp === "studio" ? 5 : 6, 160);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.shadow.radius = S === "grey" ? 5 : 3;
    this.sun.color.set(A.sunCol); this.sun.intensity = A.sunI;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (grp === "vz") this.updateVizag(t, cam, S);
    else this.updateStudio(t);
  }
}
void lerp; void ease; void eout;
export { ease, lerp, eout };
