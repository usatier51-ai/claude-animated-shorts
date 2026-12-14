// The sets of THE ANSWER, side by side along x (one shown at a time):
//  VIZAG  - a floodlit two-tier bowl (striped outfield, rope, LED boards, white sail roofs, six floodlight pylons, a
//           giant screen, India fans in every seat) among green hills, low city blocks and the sea to the east. The
//           ball, stumps, and on the outfield the record racks of balls. Moods: afternoon, late afternoon, the night.
//  NZ     - a New Zealand ground (x = -3000): a picket fence, a grass bank with fans on it, trees, a white pavilion with
//           a flip scoreboard on its roof, green hills under an overcast sky.
//  STUDIO - a TV debate studio (x = 600): a desk, two pundits, a video wall, LED columns, a camera on its tripod.
// Units: metres.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, CityKit, PALS } from "./city";
import { Bird } from "./animals";
import { T, WK, SX, SZ, around, standY, BEND, TUNNEL_A, SCREEN, STUDIO, NZ, aroundNZ, PAV, BOARD, STK, ballAt, setMood, hrand, seg, ease, eout, clamp, lerp, inT, back, type Mood } from "./story";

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
const FONT = (w: number, size: number) => `${w} ${size}px "Inter Display", Inter, Arial Black, sans-serif`;
const ROPE = 60;
const angN = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const near = (a: number, c: number, w: number) => { const d = Math.abs(angN(a) - angN(c)); return Math.min(d, 2 * Math.PI - d) < w; };
/** the black sightscreens over the seats behind each end */
const inSight = (a: number) => near(a, 0, 0.09) || near(a, Math.PI, 0.09);
/** Vizag's coast: east of this x is the Bay of Bengal */
export const shoreX = (z: number) => 760 + 160 * Math.sin(z / 420) + 60 * Math.sin(z / 130 + 1);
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
  g.fillStyle = "#cbbf8e"; g.fillRect(0, 0, W, H);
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
  g.fillStyle = "#9a9ca2"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#7c7e86"; g.fillRect(0, H * 0.72, W, H * 0.28);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, H * 0.7, W, 3);
  for (let k = 0; k < 8; k++) {
    const x = k * 64 + 8, col = r() < 0.04 ? "#e8eaf0" : seat;
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x + 4, H * 0.18, 50, H * 0.5);
    g.fillStyle = col; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.fill();
    g.fillStyle = new THREE.Color(col).multiplyScalar(0.8).getStyle(); g.beginPath(); g.roundRect(x - 2, H * 0.42, 52, H * 0.2, 6); g.fill();
    g.strokeStyle = INKC; g.lineWidth = 2; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.stroke();
  }
  return tex(c);
};
/** the ring of LED boards inside the rope (no sponsors): the match, the city, the date */
const boardTex = () => {
  const [c, g] = canvas(2048, 64); g.fillStyle = "#0e1e5a"; g.fillRect(0, 0, 2048, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.2)"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 64);
  g.font = FONT(900, 38); g.textBaseline = "middle";
  const items: [string, string][] = [["INDIA v SRI LANKA", "#ffffff"], ["1ST ODI", "#ffd84a"], ["VISAKHAPATNAM", "#7fd0ff"], ["DECEMBER 2026", "#ffffff"]];
  let x = 20; for (let k = 0; k < 8; k++) { const [s, col] = items[k % 4]; g.fillStyle = col; g.fillText(s, x, 34); x += g.measureText(s).width + 50; g.fillStyle = "#f08a2a"; g.fillRect(x - 32, 26, 14, 14); }
  return tex(c);
};
/** a stand's concrete back wall / walkway fascia */
const fasciaTex = () => {
  const [c, g] = canvas(512, 64); g.fillStyle = "#1c3a8a"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 44, 512, 6); g.fillStyle = "#f08a2a"; g.fillRect(0, 52, 512, 4);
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
/** the pavilion's front: white weatherboards, dark windows, a door at the middle */
const pavTex = () => {
  const W = 1024, H = 256, [c, g] = canvas(W, H);
  g.fillStyle = "#f2f0ea"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 10) { g.fillStyle = "rgba(0,0,0,0.07)"; g.fillRect(0, y, W, 2); }
  for (const row of [0, 1]) for (let k = 0; k < 9; k++) {
    const x = 30 + k * 110, y = row ? 150 : 30;
    if (row && k === 4) { g.fillStyle = "#2a3040"; g.fillRect(x - 6, 140, 88, 116); continue; }
    g.fillStyle = "#2e3a52"; g.fillRect(x, y, 76, 70); g.fillStyle = "rgba(160,190,220,0.35)"; g.fillRect(x + 4, y + 4, 30, 62);
    g.strokeStyle = "#f8f8f4"; g.lineWidth = 5; g.strokeRect(x, y, 76, 70); g.beginPath(); g.moveTo(x + 38, y); g.lineTo(x + 38, y + 70); g.stroke();
  }
  return tex(c);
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
  fitText(g, "CRICKET TONIGHT", 512, 150, 96, 900, "#ffffff");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- the crowd: instanced painted spectators (16 kinds x 8 poses) ----------------
type Spec = { coat?: string; dress?: string; hat: "cap" | "none" | "turban" | "band"; hc?: string; hair?: string; skin: string; paint?: boolean; trim?: string };
const SPECS: Spec[] = [
  { coat: "#2f86d6", hat: "none", hair: "#17110d", skin: "#a06a46", trim: "#f08a2a", paint: true }, { coat: "#2f86d6", hat: "cap", hc: "#1d3570", skin: "#8e5a3a", trim: "#f08a2a" },
  { coat: "#f6f4ee", hat: "turban", hc: "#f08a2a", hair: "#1a1410", skin: "#a87048", paint: true }, { coat: "#f08a2a", hat: "none", hair: "#1e1612", skin: "#b07a52" },
  { dress: "#d8407a", hat: "none", hair: "#17110d", skin: "#b4805a" }, { coat: "#2f86d6", hat: "band", hc: "#f08a2a", hair: "#17110d", skin: "#9a6444", trim: "#f08a2a" },
  { coat: "#1d3570", hat: "none", hair: "#2a1e16", skin: "#a87050", paint: true }, { coat: "#f6f4ee", hat: "cap", hc: "#2f86d6", skin: "#c08a60" },
  { coat: "#2f86d6", hat: "turban", hc: "#1d3570", hair: "#1a1410", skin: "#9a6444", trim: "#f08a2a" }, { dress: "#f2c230", hat: "none", hair: "#17110d", skin: "#a87050" },
  { coat: "#3a9a4a", hat: "none", hair: "#17110d", skin: "#8e5a3a" }, { coat: "#2f86d6", hat: "none", hair: "#17110d", skin: "#b4805a", trim: "#f08a2a" },
  { coat: "#e8e8f0", hat: "band", hc: "#2f8a3a", hair: "#1e1612", skin: "#a06a46", paint: true }, { dress: "#2f86d6", hat: "none", hair: "#17110d", skin: "#b07a52" },
  { coat: "#1f3f94", hat: "cap", hc: "#f2c230", skin: "#8a5636" }, { coat: "#2f86d6", hat: "cap", hc: "#f08a2a", skin: "#a87048", trim: "#ffffff" },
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
  update(t: number, cam: THREE.Camera, pose: (s: Seat, i: number, t: number) => number) {
    const N = this.seats.length, te = this.mesh.instanceMatrix.array as Float32Array, cells = this.cell.array as Float32Array, cp = cam.position;
    for (let i = 0; i < N; i++) {
      const s = this.seats[i], dx = cp.x - s.x, dz = cp.z - s.z, yaw = Math.atan2(dx, dz), c = Math.cos(yaw), sn = Math.sin(yaw), k = s.sc, o = i * 16;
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
    this.seams = new THREE.InstancedMesh(new THREE.TorusGeometry(1.005, 0.07, 6, 28), lam({ color: "#8a8c94" }), N);
    const white = new THREE.Color("#f6f2e6"), gold = new THREE.Color("#f2c444");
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
      g.fillStyle = "#14285e"; g.fillRect(0, 0, W, H); g.fillStyle = "#f08a2a"; g.fillRect(0, H - 10, W, 10);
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
  day: { top: "#3f86d4", hor: "#efe4cc", fog: "#d6dccc", sun: [-0.5, 0.72, -0.35], sunCol: "#fff2d6", lit: [1.74, 1.6, 1.4], shade: [0.5, 0.55, 0.72], lift: [0.07, 0.07, 0.09], sat: 1.08, char: [1, 0.97, 0.93], glow: 0.8, near: 520, far: 3200, bg: null, sunI: 2.9, crowd: 1, lamps: 0, city: 0 },
  late: { top: "#3a62a8", hor: "#f4c890", fog: "#d4b896", sun: [-0.86, 0.3, -0.3], sunCol: "#ffd29c", lit: [1.8, 1.52, 1.22], shade: [0.48, 0.5, 0.68], lift: [0.08, 0.07, 0.08], sat: 1.1, char: [1, 0.94, 0.87], glow: 1.2, near: 420, far: 2800, bg: null, sunI: 2.7, crowd: 0.97, lamps: 0, city: 0.15 },
  night: { top: "#03050c", hor: "#1c2748", fog: "#141c32", sun: [0.22, 0.86, 0.36], sunCol: "#eef4ff", lit: [1.62, 1.64, 1.72], shade: [0.34, 0.38, 0.56], lift: [0.05, 0.06, 0.1], sat: 1.06, char: [0.98, 0.99, 1.03], glow: 0, near: 260, far: 1700, bg: null, sunI: 2.5, crowd: 0.95, lamps: 1, city: 1 },
  nz: { top: "#7f8da0", hor: "#d4d8da", fog: "#c2c8cc", sun: [0.3, 0.84, 0.3], sunCol: "#eef0f2", lit: [1.56, 1.57, 1.6], shade: [0.62, 0.66, 0.78], lift: [0.08, 0.08, 0.09], sat: 1.0, char: [0.98, 0.98, 1.0], glow: 0.1, near: 380, far: 2400, bg: null, sunI: 2.1, crowd: 0.95, lamps: 0, city: 0 },
  studio: { top: "#0c1020", hor: "#141a30", fog: "#0c1020", sun: [0.15, 0.62, 0.85], sunCol: "#f6f0ff", lit: [1.64, 1.58, 1.52], shade: [0.42, 0.45, 0.62], lift: [0.07, 0.07, 0.1], sat: 1.06, char: [1, 0.98, 0.96], glow: 0, near: 40, far: 160, bg: "#0a0e1c", sunI: 1.8, crowd: 1, lamps: 1, city: 0 },
};

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { vz: new THREE.Group(), nz: new THREE.Group(), studio: new THREE.Group() };
  // Vizag
  ballGlow!: THREE.Sprite; stumps: THREE.Group[] = []; ball!: THREE.Group; ghosts: THREE.Mesh[] = [];
  screenCv!: HTMLCanvasElement; screenTex!: THREE.CanvasTexture; screenKey = "";
  crowd!: Crowd; flags!: THREE.InstancedMesh; flagSeats: { x: number; y: number; z: number; ph: number; i: number }[] = [];
  lampsOn: THREE.Object3D[] = []; lampsOff: THREE.Object3D[] = []; lampGlows: THREE.Sprite[] = []; boards!: THREE.Mesh;
  cityNight: THREE.Sprite[] = []; racks!: Racks;
  birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  // New Zealand
  nzCrowd!: Crowd; nzCv!: HTMLCanvasElement; nzTex!: THREE.CanvasTexture; nzKey = ""; nzBirds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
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
    this.buildVizag(this.sets.vz, atlas); this.buildNZ(this.sets.nz, atlas); this.buildStudio(this.sets.studio);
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
    // ---- the bowl
    const seatsBlue = lam({ map: seatTex("#2a5ec8", 3) }), seatsUp = lam({ map: seatTex("#e8a22a", 4) });
    G.add(this.ringStrip(66, standY(66), 90, standY(90), seatsBlue, 1 / 4, 27));
    G.add(this.ringStrip(90, 12.0, 93, 12.0, lam({ color: "#8a8c92" }), 0.1, 1));
    G.add(this.ringStrip(93, standY(93), 116, standY(116), seatsUp, 1 / 4, 25));
    const fas = lam({ map: fasciaTex() }), conc = lam({ color: "#c8c6c0" });
    G.add(this.ringStrip(66, 0, 66, 1.6, fas, 1 / 12, 1));
    G.add(this.ringStrip(93, 12.0, 93, standY(93), fas, 1 / 12, 1));
    G.add(this.ringStrip(116, standY(116), 116.5, 33.5, conc, 0.1, 1));
    G.add(this.ringStrip(118, 0, 118, 33.5, lam({ color: "#e4e2dc" }), 0.1, 1));
    G.add(this.ringStrip(116.5, 33.5, 118, 33.5, conc, 0.1, 1));
    for (const ac of [0, Math.PI]) {
      G.add(this.ringStrip(66.2, standY(66.2) + 0.05, 89.8, standY(89.8) + 0.05, lam({ color: "#14161c" }), 0.1, 1, ac - 0.09, ac + 0.09, 24));
      G.add(this.ringStrip(93.2, standY(93.2) + 0.05, 115.8, standY(115.8) + 0.05, lam({ color: "#14161c" }), 0.1, 1, ac - 0.07, ac + 0.07, 24));
    }
    { const p = around(66, TUNNEL_A), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z), tg = new THREE.Group(); tg.position.set(p.x, 0, p.z); tg.rotation.y = yaw; G.add(tg);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 0.3), basic({ color: "#06070a" })); mouth.position.set(0, 1.25, 0.1); tg.add(mouth);
      const can = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 3.4), lam({ color: "#f4f2ea" })); can.position.set(0, 2.75, 1.7); tg.add(can);
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 3.4), lam({ color: "#e8e8e8" })); rail.position.set(s * 2.0, 0.5, 1.7); tg.add(rail); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), lam({ color: "#d8d8d8" })); post.position.set(s * 2.0, 1.35, 3.3); tg.add(post); }
      shadows(tg); }
    // ---- the roof: white sails on masts round the back of the upper tier (none over the giant screen)
    {
      const pos: number[] = [], N = 54, rIn = 100, rOut = 121, mid = 110.5;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
        if (near(am, SCREEN.a, 0.2)) continue;
        const p = (rr: number, a: number, y: number) => { const v = around(rr, a); return [v.x, y, v.z]; };
        const A0 = p(rIn, a0, 35.5), A1 = p(rIn, a1, 35.5), B0 = p(rOut, a0, 37.5), B1 = p(rOut, a1, 37.5), Pk = p(mid, am, 43.5);
        pos.push(...A0, ...Pk, ...A1, ...A1, ...Pk, ...B1, ...B1, ...Pk, ...B0, ...B0, ...Pk, ...A0);
        const m = around(rOut + 0.5, a0); sol.cyl(0.35, 0.5, 48, "#e8e8ec", m.x, 24, m.z, 8);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const sail = new THREE.Mesh(g, lam({ color: "#f6f6f4", side: THREE.DoubleSide })); sail.castShadow = true; sail.receiveShadow = true; G.add(sail);
      G.add(this.ringStrip(100, 35.2, 100.2, 35.8, lam({ color: "#5a5e66" }), 0.1, 1));
    }
    // ---- six floodlight pylons
    {
      const on = lampTex(true), off = lampTex(false);
      for (const a of FLOODS) {
        const p = around(126, a), H = 74, yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z);
        sol.cyl(0.9, 1.8, H, "#b8bcc4", p.x, H / 2, p.z, 10);
        const head = new THREE.Group(); head.position.set(p.x, H + 3, p.z); head.rotation.set(0, yaw, 0); G.add(head);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 1.2), lam({ color: "#5a5e66" })); frame.rotation.x = 0.35; head.add(frame);
        const fOn = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 9.2), basic({ map: on })); fOn.position.z = 0.62; frame.add(fOn); fOn.layers.set(NOINK);
        const fOff = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 9.2), lam({ map: off })); fOff.position.z = 0.63; frame.add(fOff);
        this.lampsOn.push(fOn); this.lampsOff.push(fOff);
        const gl = glowSprite("#e6f0ff", 70, 0.8); gl.position.set(p.x + Math.sin(yaw) * 3, H + 3, p.z + Math.cos(yaw) * 3); G.add(gl); this.lampGlows.push(gl);
        const gl2 = glowSprite("#ffffff", 26, 1); gl2.position.copy(gl.position); G.add(gl2); this.lampGlows.push(gl2);
      }
    }
    // ---- the giant screen
    {
      const S = SCREEN, gs = new THREE.Group(); gs.position.set(S.x, S.y, S.z); gs.rotation.y = S.yaw; G.add(gs);
      [this.screenCv] = canvas(1024, 576); this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace; this.screenTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(26, 14.6), basic({ map: this.screenTex })); face.position.z = 0.65; face.layers.set(NOINK); gs.add(face);
      const box = new THREE.Mesh(new THREE.BoxGeometry(28, 16.4, 1.2), lam({ color: "#1e2026" })); gs.add(box);
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 20, 1.2), lam({ color: "#5a5e66" })); leg.position.set(s * 10, -16, -0.5); gs.add(leg); }
      shadows(gs); this.drawScreen(0);
    }
    this.buildCrowd(G, atlas, r);
    // ---- the stumps and the (white) ball
    const wood = lam({ color: "#efe4c8" });
    for (const zEnd of [0, BEND]) {
      const g = new THREE.Group(); g.position.set(0, 0, zEnd); G.add(g); this.stumps.push(g);
      for (const x of [-0.114, 0, 0.114]) { const sg = new THREE.CylinderGeometry(0.017, 0.017, 0.71, 10); sg.translate(0, 0.355, 0); const s = new THREE.Mesh(sg, wood); s.position.x = x; s.castShadow = true; g.add(s); }
      for (const x of [-0.057, 0.057]) { const bg = new THREE.CylinderGeometry(0.011, 0.011, 0.112, 8); bg.rotateZ(Math.PI / 2); const b = new THREE.Mesh(bg, wood); b.position.set(x, 0.722, 0); b.castShadow = true; g.add(b); }
    }
    this.ball = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), lam({ color: "#f6f4ee" })); this.ball.add(b); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0035, 6, 32), lam({ color: "#9a9ca2" })); this.ball.add(seam); shadows(this.ball); }
    G.add(this.ball);
    this.ballGlow = glowSprite("#fff2c8", 1, 0.95); G.add(this.ballGlow);
    for (let k = 0; k < 10; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), basic({ color: "#fff6d8", transparent: true, opacity: 0.5 * (1 - k / 10), depthWrite: false })); gm.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    // ---- the record racks on the outfield
    const kx = STK.x, kz = STK.z;
    this.racks = new Racks(G, [
      { x: kx + 0.45, z: kz, n: 56, cols: 8, r: 0.1, g0: T.n56 - 0.6, g1: T.odi + 0.1, vis: [T.his56 - 0.2, T.his11 - 0.12], sub: ["KOHLI", "ODI HUNDREDS"] },
      { x: kx + 1.0, z: kz, n: 11, cols: 1, r: 0.1, g0: T.eleventh - 0.2, g1: T.eleventh + 0.55, vis: [T.his11 - 0.2, T.and3 - 0.12], sub: ["KOHLI v", "SRI LANKA"] },
      { x: kx, z: kz, n: 10, cols: 1, r: 0.1, g0: T.most - 0.05, g1: T.most + 0.55, vis: [T.his11 - 0.2, T.and3 - 0.12], sub: ["KOHLI v", "WEST INDIES"], lab0: T.most - 0.1 },
      { x: kx - 1.0, z: kz, n: 8, cols: 1, r: 0.1, g0: T.most + 0.1, g1: T.most + 0.6, vis: [T.his11 - 0.2, T.and3 - 0.12], sub: ["TENDULKAR v", "SRI LANKA"], lab0: T.most - 0.1 },
      { x: kx + 0.6, z: kz, n: 61, cols: 6, r: 0.08, g0: T.domestic - 0.2, g1: T.n61 + 1.0, vis: [T.and3 - 0.2, T.with2 - 0.12], sub: ["KOHLI", "LIST A HUNDREDS"], extra: T.one + 0.05 },
      { x: kx - 0.6, z: kz, n: 60, cols: 6, r: 0.08, g0: T.domestic - 0.15, g1: T.n61 + 1.05, vis: [T.and3 - 0.2, T.with2 - 0.12], sub: ["TENDULKAR", "LIST A HUNDREDS"] },
    ]);
    this.buildSurrounds(G);
    for (let i = 0; i < 9; i++) { const b = new Bird(i % 3 ? "pigeon" : "gull", i + 3); b.root.scale.setScalar(i % 3 ? 2.2 : 1.6); G.add(b.root); this.birds.push({ b, cx: -10 + (i % 3) * 14, cz: -10 + (i % 4) * 12, R: 30 + (i % 5) * 8, h: 48 + (i % 4) * 5, w: 0.22 + (i % 3) * 0.05 }); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  buildCrowd(G: THREE.Group, atlas: THREE.Texture, r: () => number) {
    const seats: Seat[] = [];
    const add = (x: number, y: number, z: number, k: string, fx: number, fz: number) => { const l = Math.hypot(fx, fz) || 1; seats.push({ x, y, z, fx: fx / l, fz: fz / l, k, v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.45 }); };
    for (const [r0, r1, step, gap, tier] of [[66.9, 89.6, 0.85, 0.6, "lo"], [93.8, 115.6, 0.88, 0.66, "up"]] as [number, number, number, number, string][]) {
      for (let rr = r0; rr <= r1; rr += step) {
        const y = standY(rr) - 0.42, da = gap / (rr * 1.05);
        for (let a = r() * da; a < Math.PI * 2; a += da * (0.92 + r() * 0.16)) {
          if (inSight(a) || (tier === "up" && near(a, SCREEN.a, 0.14) && rr > 108)) continue;
          if (r() < 0.04) continue;
          const p = around(rr + (r() - 0.5) * 0.12, a);
          add(p.x, y, p.z, tier, WK.cx - p.x, WK.cz - p.z);
        }
      }
    }
    this.crowd = new Crowd(seats, atlas, G);
    const ft = tricolourTex(), fg = new THREE.PlaneGeometry(0.75, 0.5); fg.translate(0.375, 0, 0);
    seats.forEach((s, i) => { if (hrand(i, 9) < 0.12) this.flagSeats.push({ x: s.x, y: s.y + 2.2 + hrand(i, 2) * 0.3, z: s.z, ph: s.ph, i }); });
    this.flags = new THREE.InstancedMesh(fg, lam({ map: ft, side: THREE.DoubleSide }), this.flagSeats.length); this.flags.layers.set(NOINK); this.flags.frustumCulled = false; G.add(this.flags);
  }
  /** green hills all round, low city blocks in the flats, the beach and the Bay of Bengal to the east */
  buildSurrounds(G: THREE.Group) {
    const hill = (x: number, z: number) => {
      const d = Math.hypot(x - WK.cx, z - WK.cz), sx = shoreX(z);
      if (x > sx) return Math.max(-8, -(x - sx) * 0.08) - 0.05;
      const k = clamp((d - 190) / 420) ** 1.6 * (1 - clamp((x - (sx - 420)) / 300));
      return -0.05 + k * (30 + 170 * noise2(x, z, 1.5) ** 1.5);
    };
    const cGrass = new THREE.Color("#6a9a48"), cForest = new THREE.Color("#3f6e34"), cFlat = new THREE.Color("#b4aa94"), cSand = new THREE.Color("#e6d6a8");
    this.terrain(G, WK.cx, WK.cz, 3600, 220, hill, (x, z, h) => {
      const sx = shoreX(z), d = Math.hypot(x - WK.cx, z - WK.cz);
      if (x > sx - 30) return cSand.clone();
      if (h < 2.5) return cFlat.clone().lerp(cGrass, d < 150 ? 0 : 0.25 * noise2(x, z, 0.4));
      return cGrass.clone().lerp(cForest, clamp(h / 90 + 0.3 * noise2(x * 2, z * 2, 0.5) - 0.2));
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), lam({ map: seaTex() })); sea.rotation.x = -Math.PI / 2; sea.position.set(3400, -0.6, WK.cz); sea.receiveShadow = true; G.add(sea);
    // city blocks in the flats
    const kit = new CityKit(), r = rng(303); let n = 0;
    for (let i = 0; i < 3000 && n < 190; i++) {
      const a = r() * Math.PI * 2, rr = 165 + Math.pow(r(), 0.9) * 620, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr;
      if (x > shoreX(z) - 50 || hill(x, z) > 1.2 || hill(x + 20, z) > 1.2 || hill(x, z + 20) > 1.2) continue;
      const w = 14 + r() * 18, d = 14 + r() * 18, h = rr < 260 ? 9 + r() * 16 : 12 + Math.pow(r(), 1.8) * 50;
      kit.building(x, z, w, d, h, Math.floor(r() * PALS.length), 500 + i); n++;
    }
    kit.meshes().forEach((m) => { m.receiveShadow = true; G.add(m); });
    // warm window lights for the night, scattered over the blocks and the hills' lower slopes
    for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, rr = 180 + r() * 900, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr; if (x > shoreX(z) - 20) continue; const s = glowSprite(r() < 0.7 ? "#ffd890" : "#ffffff", 6 + r() * 6, 0.9); s.position.set(x, hill(x, z) + 6 + r() * 18, z); G.add(s); this.cityNight.push(s); }
    // trees on the hills
    const spots: { x: number; y: number; z: number; s: number; dark?: boolean }[] = [];
    for (let i = 0; i < 1400 && spots.length < 700; i++) { const a = r() * Math.PI * 2, rr = 170 + r() * 900, x = WK.cx + Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr, h = hill(x, z); if (h < 3 || x > shoreX(z) - 60) continue; spots.push({ x, y: h - 0.3, z, s: 2.2 + r() * 2.2, dark: r() < 0.6 }); }
    this.trees(G, spots, 21);
  }

  /** the crowd's pose now */
  crowdPose(s: { k: string; ph: number; rise: number; cheer: boolean }, t: number): number {
    const clapS = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 2 : 3), clapSit = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 0 : 1);
    const roar = () => (s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : clapS(7.5));
    const rise = (t0: number) => t > t0 + 0.6 * s.rise;
    if (t < T.he2 - 0.2) return s.ph < 0.45 ? clapSit(5) : 0;
    if (t < 20.6) return s.ph < 0.6 ? 3 : 2;                                  // the edge in the air
    if (t < 21.7) return rise(20.6) ? roar() : 3;                             // dropped! India's fans roar
    if (t < T.fifty - 0.2) return rise(21.8) ? roar() : 3;                    // four
    if (t < T.his56) return roar();                                           // fifty, the celebration, the hundred
    if (t < T.with2) return s.ph < 0.45 ? clapS(6) : roar();                 // the records
    if (t < T.he3) return roar();                                             // Rohit's hundred
    if (t < T.kohli2) return clapSit(6);                                      // the runs
    if (t < T.and4) return s.cheer ? roar() : clapS(7);                       // a standing ovation as he walks off
    if (t < T.sri3) return s.ph < 0.4 ? 7 : 0;                                // India lost
    if (t < T.follow) return t > 57.5 && s.ph < 0.5 ? 7 : 0;                  // the six, the end
    return s.ph < 0.25 ? clapSit(4) : 0;
  }
  /** the giant screen */
  screenState(t: number) {
    if (t < T.fifty - 0.2) return { a: "INDIA v SRI LANKA", b: "LIVE", c: "1ST ODI · VIZAG", hot: false };
    if (t < T.then1 - 0.2) return { a: "VIRAT KOHLI", b: "50", c: "OFF 41 BALLS", hot: true };
    if (t < T.kohli2 - 0.2) return { a: "VIRAT KOHLI", b: "100", c: "OFF 83 BALLS", hot: true };
    if (t < T.and4 - 0.2) return { a: "VIRAT KOHLI", b: "136", c: "OFF 96 BALLS", hot: true };
    if (t < T.with3 - 0.2) return { a: "SRI LANKA NEED", b: "341", c: "TO WIN", hot: false };
    return { a: "SRI LANKA WIN", b: "345/4", c: "IN 42.1 OVERS", hot: true };
  }
  drawScreen(t: number) {
    const s = this.screenState(t), blink = s.hot && Math.floor(t * 3) % 2 ? 1 : 0, key = JSON.stringify(s) + blink;
    if (key === this.screenKey) return; this.screenKey = key;
    const g = this.screenCv.getContext("2d")!, W = 1024, H = 576;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0e2a78"); bg.addColorStop(1, "#071438"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y, W, 1); }
    g.fillStyle = "#f08a2a"; g.fillRect(0, 0, W, 14); g.fillStyle = "#2f8a3a"; g.fillRect(0, H - 14, W, 14);
    fitText(g, s.a, W / 2, 120, 72, 430, "#ffffff");
    fitText(g, s.b, W / 2, 400, 270, 430, blink ? "#ffffff" : s.hot ? "#ffd84a" : "#ffffff");
    fitText(g, s.c, W / 2, 510, 64, 430, "#9fd0ff");
    this.screenTex.needsUpdate = true;
  }

  updateVizag(t: number, cam: THREE.PerspectiveCamera, mood: Mood) {
    const A = MOODS[mood];
    const B = ballAt(t);
    this.ball.visible = B.vis; this.ball.position.copy(B.pos); this.ball.rotation.set(B.spin, 0.4, B.spin * 0.3);
    const lofted = B.vis && B.pos.y > 1.2, dB = cam.position.distanceTo(B.pos);
    this.ghosts.forEach((gm, k) => { const P = ballAt(t - 0.02 * (k + 1)); gm.visible = lofted && P.vis; if (gm.visible) gm.position.copy(P.pos); gm.scale.setScalar(Math.max(1, cam.position.distanceTo(P.pos) * 0.03)); });
    this.ball.scale.setScalar(Math.max(1, dB * 0.04));
    const big = (inT(t, 57.45, 59.1) || inT(t, 19.45, 20.55)) && B.vis;
    this.ballGlow.visible = big; if (big) { this.ballGlow.position.copy(B.pos); this.ballGlow.scale.setScalar(dB * 0.07); this.ball.scale.setScalar(Math.max(1, dB * 0.06)); }
    // floodlights: off by day; at the twist they slam on, with a flicker
    let lamps = A.lamps;
    if (mood === "night" && t < T.india) lamps = t < T.twist - 0.04 ? 0 : t < T.twist + 0.16 ? (Math.floor(t * 40) % 2 ? 1 : 0.1) : 1;
    this.lampsOn.forEach((m) => (m.visible = lamps > 0.25)); this.lampsOff.forEach((m) => (m.visible = lamps <= 0.25));
    this.lampGlows.forEach((g) => { g.visible = lamps > 0.25; (g.material as THREE.SpriteMaterial).opacity = (g.scale.x > 40 ? 0.75 : 1) * lamps; });
    (this.boards.material as THREE.MeshBasicMaterial).color.setScalar(mood === "night" ? 1.0 : 0.82);
    this.cityNight.forEach((s) => { s.visible = A.city > 0.05; (s.material as THREE.SpriteMaterial).opacity = 0.9 * A.city; });
    this.crowd.tint(new THREE.Color().setScalar(A.crowd));
    this.crowd.update(t, cam, (s, _i, tt) => this.crowdPose(s, tt));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3();
    const wave = this.crowdPose({ k: "", ph: 0.3, rise: 0, cheer: true }, t) === 4 ? 1 : 0.35;
    this.flagSeats.forEach((f, i) => { e.set(0, Math.atan2(cam.position.x - f.x, cam.position.z - f.z) - Math.PI / 2 + 0.6 * wave * Math.sin(t * 6 + f.ph * 9), 0.15 * Math.sin(t * 5 + i)); q.setFromEuler(e); up.set(f.x, f.y + 0.1 * wave * Math.sin(t * 6 + f.ph * 9), f.z); m4.compose(up, q, one); this.flags.setMatrixAt(i, m4); });
    this.flags.instanceMatrix.needsUpdate = true;
    this.racks.update(t);
    this.drawScreen(t);
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.visible = mood !== "night"; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
  }

  // ======================= NEW ZEALAND =======================
  buildNZ(G: THREE.Group, atlas: THREE.Texture) {
    const sol = new Solids(), r = rng(41), X = NZ.x, Z = NZ.z, R = NZ.r;
    const gate = (a: number) => near(a, Math.PI, 0.03), pavA = (a: number) => near(a, Math.PI, 0.27);
    // the ground
    const base = new THREE.Mesh(new THREE.CircleGeometry(100, 96), lam({ color: "#6f9a52" })); base.rotation.x = -Math.PI / 2; base.position.set(X, -0.03, Z); base.receiveShadow = true; G.add(base);
    const st = stripeTex("#5a9e42", "#72b452"); st.repeat.set(12, 12);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 128), lam({ map: st })); grass.rotation.x = -Math.PI / 2; grass.position.set(X, 0, Z); grass.receiveShadow = true; G.add(grass);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 24), lam({ map: pitchTex() })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(X, 0.012, 10.06); pitch.receiveShadow = true; G.add(pitch);
    { const pts: THREE.Vector3[] = []; for (let i = 0; i < 200; i++) { const p = aroundNZ(R - 1, (i / 200) * Math.PI * 2); p.y = 0.07; pts.push(p); }
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 400, 0.05, 6, true), lam({ color: "#f4f2ea" })); rope.castShadow = true; G.add(rope); }
    // a white picket fence, open at the pavilion gate
    { const pk = new THREE.BoxGeometry(0.075, 0.95, 0.025).translate(0, 0.475, 0), mats: THREE.Matrix4[] = [], q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
      const rf = R + 1.5, n = Math.floor((2 * Math.PI * rf) / 0.14);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (gate(a)) continue; const p = aroundNZ(rf, a); q.setFromEuler(new THREE.Euler(0, a, 0)); mats.push(new THREE.Matrix4().compose(p, q, one)); }
      const im = new THREE.InstancedMesh(pk, lam({ color: "#f6f6f2" }), mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); shadows(im); G.add(im);
      for (const y of [0.3, 0.75]) G.add(this.ringStrip(rf - 0.03, y, rf - 0.03, y + 0.07, lam({ color: "#f0f0ea" }), 0.1, 1, Math.PI + 0.03, 3 * Math.PI - 0.03, 300, aroundNZ));
      for (const s of [-1, 1]) { const p = aroundNZ(rf, Math.PI + s * 0.03); sol.box(0.16, 1.3, 0.16, "#f6f6f2", p.x, 0.65, p.z); } }
    // the grass bank, open at the pavilion, and fans on rugs and folding chairs
    const bankY = (rr: number) => clamp((rr - 64.5) / 17.5) * 5.5;
    G.add(this.ringStrip(64.5, 0, 82, 5.5, lam({ map: grassTex() }), 1 / 8, 2.5, Math.PI + 0.27, 3 * Math.PI - 0.27, 300, aroundNZ));
    G.add(this.ringStrip(82, 5.5, 92, 5.0, lam({ map: grassTex() }), 1 / 8, 1.5, 0, Math.PI * 2, 300, aroundNZ));
    { const seats: Seat[] = [];
      for (let rr = 66.5; rr <= 80; rr += 1.3) for (let a = r() * 0.02; a < Math.PI * 2; a += 0.9 / rr * (0.9 + r() * 0.3)) {
        if (pavA(a) || r() < 0.55) continue;
        const p = aroundNZ(rr + (r() - 0.5) * 0.4, a), y = bankY(rr) - 0.42;
        seats.push({ x: p.x, y, z: p.z, fx: X - p.x, fz: Z - p.z, k: "bank", v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.3 });
      }
      seats.forEach((s) => { const l = Math.hypot(s.fx, s.fz); s.fx /= l; s.fz /= l; });
      this.nzCrowd = new Crowd(seats, atlas, G);
      // rugs and a few sun umbrellas
      for (let i = 0; i < seats.length; i += 3) { const s = seats[i]; sol.box(1.4, 0.03, 1.0, ["#c0353a", "#2f62c4", "#e8c45a", "#3a8a4a"][i % 4], s.x, s.y + 0.44, s.z, Math.atan2(s.fx, s.fz)); }
      for (let i = 0; i < seats.length; i += 41) { const s = seats[i]; sol.cyl(0.03, 0.03, 2.2, "#e8e8e8", s.x + 0.6, s.y + 1.5, s.z, 6); const um = new THREE.ConeGeometry(1.2, 0.5, 8); sol.add(um, ["#f4f2ea", "#2f62c4", "#e85a3a"][i % 3], s.x + 0.6, s.y + 2.7, s.z); } }
    // the pavilion: two storeys of white weatherboard, a balcony, a low green roof, the scoreboard on top
    { const pz = PAV.z, front = pz + 5, W = 34;
      const body = new THREE.Mesh(new THREE.BoxGeometry(W, 7.5, 10), [lam({ color: "#ecebe4" }), lam({ color: "#ecebe4" }), lam({ color: "#ecebe4" }), lam({ color: "#ecebe4" }), lam({ map: pavTex() }), lam({ color: "#ecebe4" })]);
      body.position.set(X, 3.75, pz); shadows(body); G.add(body);
      const roof = new THREE.BufferGeometry(), h0 = 7.5, h1 = 9.6, hw = W / 2 + 0.6;
      roof.setAttribute("position", new THREE.Float32BufferAttribute([
        X - hw, h0, front + 0.8, X + hw, h0, front + 0.8, X + hw, h1, pz, X - hw, h0, front + 0.8, X + hw, h1, pz, X - hw, h1, pz,
        X - hw, h1, pz, X + hw, h1, pz, X + hw, h0, pz - 5.8, X - hw, h1, pz, X + hw, h0, pz - 5.8, X - hw, h0, pz - 5.8,
      ], 3)); roof.computeVertexNormals();
      const rm = new THREE.Mesh(roof, lam({ color: "#3e7a52", side: THREE.DoubleSide })); shadows(rm); G.add(rm);
      sol.box(W, 0.2, 2.4, "#e4e2da", X, 3.6, front + 1.2);                                  // the balcony
      for (let k = -W / 2; k <= W / 2; k += 0.35) sol.box(0.05, 1.0, 0.05, "#f6f6f2", X + k, 4.2, front + 2.35);
      sol.box(W, 0.08, 0.1, "#f6f6f2", X, 4.7, front + 2.35);
      for (let k = -2; k <= 2; k++) sol.box(W, 0.06, 0.06, "#f6f6f2", X, 7.4, front + 0.4);
      for (let s = 0; s < 6; s++) sol.box(7, 0.28, 0.5, "#cfcac0", X, 0.14 + s * 0.28 * 0.5, front + 1.2 + (5 - s) * 0.5); // the steps
      // the scoreboard: a dark green frame on posts, the flip plates painted on its canvas
      const bg = new THREE.Group(); bg.position.set(BOARD.x, BOARD.y, BOARD.z); G.add(bg);
      [this.nzCv] = canvas(1024, 782); this.nzTex = new THREE.CanvasTexture(this.nzCv); this.nzTex.colorSpace = THREE.SRGBColorSpace; this.nzTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), lam({ map: this.nzTex })); face.position.z = 0.36; bg.add(face);
      const box = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w + 0.8, BOARD.h + 0.8, 0.6), lam({ color: "#1d3a2a" })); bg.add(box);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w + 1.4, 0.5, 1.4), lam({ color: "#f2f0ea" })); cap.position.y = BOARD.h / 2 + 0.6; bg.add(cap);
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), lam({ color: "#e8e6e0" })); leg.position.set(s * (BOARD.w / 2 - 0.5), -BOARD.h / 2 - 2.0, -0.2); bg.add(leg); }
      shadows(bg); this.drawBoard(0); }
    // four slim light towers, trees round the top of the bank, hills beyond
    for (const a of [0.75, -0.75, Math.PI - 0.75, Math.PI + 0.75]) { const p = aroundNZ(98, a); sol.cyl(0.45, 0.8, 46, "#c8ccd2", p.x, 23, p.z, 8); sol.box(8, 4, 0.8, "#5a5e66", p.x, 47, p.z, a); }
    const hill = (x: number, z: number) => { const d = Math.hypot(x - X, z - Z); return -0.1 + clamp((d - 140) / 380) ** 1.5 * (25 + 150 * noise2(x, z, 1.2) ** 1.3); };
    const cG = new THREE.Color("#79ab52"), cD = new THREE.Color("#4f8a3c");
    this.terrain(G, X, Z, 3000, 180, hill, (x, z, h) => cG.clone().lerp(cD, clamp(0.25 + 0.5 * noise2(x * 3, z * 3, 0.4) + h / 300)));
    const spots: { x: number; y: number; z: number; s: number; dark?: boolean }[] = [];
    for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2; if (pavA(a)) continue; const rr = 86 + r() * 30, p = aroundNZ(rr, a); spots.push({ x: p.x, y: 4.6, z: p.z, s: 2.0 + r() * 1.6, dark: r() < 0.5 }); }
    for (let i = 0; i < 900 && spots.length < 700; i++) { const a = r() * Math.PI * 2, rr = 150 + r() * 700, x = X + Math.sin(a) * rr, z = Z + Math.cos(a) * rr; spots.push({ x, y: hill(x, z) - 0.3, z, s: 2.4 + r() * 2.6, dark: r() < 0.7 }); }
    this.trees(G, spots, 33);
    for (let i = 0; i < 6; i++) { const b = new Bird("gull", 40 + i); b.root.scale.setScalar(1.6); G.add(b.root); this.nzBirds.push({ b, cx: X - 10 + (i % 3) * 12, cz: -20 + (i % 2) * 30, R: 28 + i * 6, h: 30 + (i % 3) * 6, w: 0.2 + (i % 3) * 0.05 }); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  /** the flip scoreboard: KOHLI 0, the plate turning over to 5, then the series tally */
  drawBoard(t: number) {
    const tally = t >= T.scored - 0.2;
    const flip = seg(t, T.five - 0.22, T.five + 0.02), n = tally ? Math.min(4, Math.floor((t - (T.scored - 0.05)) / 0.11) + 1) : 0;
    const key = `${tally}|${Math.round(flip * 12)}|${n}|${t >= T.n86 - 0.05}|${t >= T.four - 0.05}|${t >= T.people}`;
    if (key === this.nzKey) return; this.nzKey = key;
    const g = this.nzCv.getContext("2d")!, W = 1024, H = 782;
    g.fillStyle = "#1f4a34"; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 6) { g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(0, y, W, 2); }
    const plate = (x: number, y: number, w: number, h: number, s: string, size: number, col = "#f6f4ea", fg = "#1b1b1f", sy = 1) => {
      g.save(); g.translate(x + w / 2, y + h / 2); g.scale(1, Math.max(0.02, sy));
      g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 4; g.strokeRect(-w / 2, -h / 2, w, h);
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(-w / 2, -2, w, 4);
      fitText(g, s, 0, size * 0.36, size, w * 0.86, fg); g.restore();
    };
    if (t >= T.people) fitText(g, "NEW ZEALAND v INDIA", W / 2, 80, 58, 820, "#f6f4ea");
    if (!tally) {
      fitText(g, "BATTER", W / 2, 160, 44, 600, "#bfe0c8", 800);
      plate(212, 190, 600, 130, "KOHLI", 104);
      fitText(g, "RUNS", W / 2, 380, 44, 600, "#bfe0c8", 800);
      const sy = flip < 0.5 ? 1 - 2 * flip : 2 * flip - 1;
      plate(332, 405, 360, 330, flip < 0.5 ? "0" : "5", 300, "#ffd84a", "#1b1b1f", sy);
    } else {
      fitText(g, "KOHLI · LAST 4 INNINGS", W / 2, 150, 44, 820, "#bfe0c8", 800);
      ["74", "7", "0", "5"].forEach((s, i) => { if (i < n) plate(150 + i * 186, 185, 164, 160, s, 120); });
      fitText(g, "TOTAL", W / 2, 420, 46, 600, "#bfe0c8", 800);
      if (t >= T.n86 - 0.05) plate(312, 445, 400, 250, "86", 220, "#ffd84a");
      if (t >= T.four - 0.05) fitText(g, "IN 4 INNINGS", W / 2, 750, 46, 820, "#f6f4ea");
    }
    this.nzTex.needsUpdate = true;
  }
  updateNZ(t: number, cam: THREE.PerspectiveCamera) {
    const shot0 = t < T.people;
    this.nzCrowd.tint(new THREE.Color().setScalar(MOODS.nz.crowd));
    this.nzCrowd.update(t, cam, (s, _i, tt) => (shot0 ? (s.ph < 0.15 ? 2 : 0) : s.ph < 0.3 ? (Math.floor(tt * 5 + s.ph * 7) % 2 ? 0 : 1) : 0));
    this.drawBoard(t);
    for (const g of this.nzBirds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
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
  /** the video wall: the question and its bar chart, the World Cup, the squad, the stamp */
  wallState(t: number) { return t < T.with0 - 0.12 ? "q" : t < T.should - 0.12 ? "wc" : t < T.on ? "squad" : t < T.answered2 - 0.12 ? "q" : "ans"; }
  drawWall(t: number) {
    const st = this.wallState(t), pulse = Math.floor(t * 4) % 2, stamp = st === "ans" ? Math.round(seg(t, T.answered2 - 0.05, T.answered2 + 0.12) * 10) : 0;
    const grow = st === "q" ? Math.round((t < T.with0 ? seg(t, T.people, T.people + 0.7) : seg(t, T.but, T.but + 0.6)) * 12) : 0;
    const key = `${st}|${pulse}|${stamp}|${grow}`;
    if (key === this.wallKey) return; this.wallKey = key;
    const g = this.wallCv.getContext("2d")!, W = 1600, H = 900, cx = W / 2;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0e2a78"); bg.addColorStop(1, "#050c26"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 5) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, y, W, 1); }
    g.strokeStyle = "rgba(120,170,255,0.12)"; g.lineWidth = 2; for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 300, H); g.stroke(); }
    if (st === "q") {
      fitText(g, "IS KOHLI", cx, 165, 110, 620, "#ffffff");
      fitText(g, "FINISHED?", cx, 300, 124, 640, pulse ? "#ffd84a" : "#ffe58a");
      // his last four innings as falling bars
      const vals = [74, 7, 0, 5], bw = 110, gap = 40, x0 = cx - (4 * bw + 3 * gap) / 2, yb = 580, kk = t < T.with0 ? ease(seg(t, T.people, T.people + 0.7)) : ease(seg(t, T.but, T.but + 0.6));
      vals.forEach((v, i) => { const h = Math.max(6, (v / 74) * 190) * kk, x = x0 + i * (bw + gap); g.fillStyle = i ? "#e8442a" : "#5aa0ff"; g.fillRect(x, yb - h, bw, h); fitText(g, String(v), x + bw / 2, yb - h - 14, 54, bw, "#ffffff"); });
      g.fillStyle = "#9fd0ff"; g.fillRect(x0 - 20, yb, 4 * bw + 3 * gap + 40, 5);
    } else if (st === "wc") {
      fitText(g, "WORLD CUP", cx, 260, 92, 470, "#ffffff");
      fitText(g, "2027", cx, 420, 170, 470, "#ffd84a");
      fitText(g, "ONE YEAR AWAY", cx, 530, 60, 470, pulse ? "#ffffff" : "#9fd0ff");
      // a gold cup each side
      for (const x of [cx - 380, cx + 380]) { const y0 = 250; g.fillStyle = "#f2c444"; g.strokeStyle = "#8a6418"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 70, y0); g.quadraticCurveTo(x - 70, y0 + 150, x, y0 + 160); g.quadraticCurveTo(x + 70, y0 + 150, x + 70, y0); g.closePath(); g.fill(); g.stroke(); g.fillRect(x - 14, y0 + 160, 28, 60); g.fillRect(x - 55, y0 + 220, 110, 30); g.strokeRect(x - 55, y0 + 220, 110, 30); }
    } else if (st === "squad") {
      fitText(g, "INDIA SQUAD", cx, 150, 46, 360, "#9fd0ff", 800);
      const tw = 104, gp = 10;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const x = cx - 1.5 * tw - gp + col * (tw + gp), y = 172 + row * (tw + gp), me = row === 1 && col === 1;
        g.fillStyle = me ? (pulse ? "#e8442a" : "#b8301e") : "#1d3f9a"; g.fillRect(x, y, tw, tw);
        g.fillStyle = me ? "#ffffff" : "rgba(160,200,255,0.55)"; g.beginPath(); g.arc(x + tw / 2, y + 45, 24, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + tw / 2, y + tw + 8, 46, 42, 0, Math.PI, 0); g.fill();
        if (me) { g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(x, y, tw, tw); fitText(g, "?", x + tw / 2, y + 82, 92, tw, "#ffd84a"); fitText(g, "KOHLI", x + tw / 2, y + tw - 6, 22, tw - 10, "#ffffff"); }
      }
    } else {
      fitText(g, "IS KOHLI FINISHED?", cx, 200, 50, 360, "rgba(255,255,255,0.55)");
      g.strokeStyle = "#e8442a"; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 185, 184); g.lineTo(cx + 185, 184); g.stroke();
      fitText(g, "136 OFF 96", cx, 430, 58, 340, "#ffd84a");
      fitText(g, "v SRI LANKA", cx, 476, 32, 340, "#9fd0ff", 800);
      if (stamp > 0) {
        const k = stamp / 10, sc = 1 + 1.4 * (1 - k) ** 2;
        g.save(); g.translate(cx, 300); g.rotate(-0.16); g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 1.6);
        g.strokeStyle = "#e8442a"; g.lineWidth = 12; g.strokeRect(-170, -55, 340, 110); g.lineWidth = 4; g.strokeRect(-158, -44, 316, 88);
        fitText(g, "ANSWERED", 0, 27, 72, 296, "#e8442a"); g.restore();
      }
    }
    this.wallTex.needsUpdate = true;
  }
  updateStudio(t: number) {
    this.drawWall(t);
    this.ledTex.forEach((x, i) => (x.offset.y = (t * 0.12 * (i ? 1 : -1)) % 1));
    this.tally.visible = Math.floor(t * 1.2) % 2 === 0;
    this.studioGlows.forEach((g, i) => ((g.material as THREE.SpriteMaterial).opacity = 0.75 + 0.2 * Math.sin(t * 2 + i)));
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = setMood(set ?? "day"), A = MOODS[S], grp = S === "studio" ? "studio" : S === "nz" ? "nz" : "vz";
    for (const k in this.sets) this.sets[k].visible = k === grp;
    this.sky.visible = grp !== "studio";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, grp === "studio" ? 5 : 6, 160);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.shadow.radius = S === "nz" ? 7 : 3;
    this.sun.color.set(A.sunCol); this.sun.intensity = A.sunI;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (grp === "vz") this.updateVizag(t, cam, S);
    else if (grp === "nz") this.updateNZ(t, cam);
    else this.updateStudio(t);
  }
}
void lerp; void ease; void eout;
export { ease, lerp, eout };
