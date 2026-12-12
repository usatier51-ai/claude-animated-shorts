// The sets of THE INNINGS NOBODY CAN WATCH, side by side along x (one shown at a time):
//  NEVILL - the Nevill Ground, Tunbridge Wells, a June afternoon in 1983: a small striped outfield inside a white rope,
//           spectators in striped deckchairs all round the grass, white marquees, banks of rhododendrons in flower,
//           a ring of tall trees and the Kentish hills, a cream timber pavilion with a balcony and steps, a little
//           scoreboard hut (its tiles roll), the sightscreen and an empty TV scaffold with a camera under a sheet,
//           the pitch, stumps, bails, the ball; a bar chart of two giant bats; the wagon wheel of fours and sixes.
//  DRESS  - India's dressing room (pegs, kit, a long bench) and the tiled shower next door.
//  HOME   - a living room in 1983: an old TV set showing snow, a ceiling fan, a calendar.
//  LORDS  - the Lord's pavilion balcony over a crowd waving Indian flags.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, uvBox } from "./city";
import { Bird } from "./animals";
import { T, NEV, SX, SZ, around, DRESS, HOME, LORDS, BEND, GATE, BOARD, BOARD_Y, TVT, TV_H, CHART, ballAt, stumpsAt, setMood, hrand, seg, ease, eout, back, clamp, lerp, inT, type Mood } from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
let _glow: THREE.Texture | null = null; const GLOW = () => (_glow ??= glowTex("rgba(255,255,255,1)"));
const glowSprite = (col: THREE.ColorRepresentation, s: number) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.scale.setScalar(s); g.layers.set(NOINK); return g; };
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
/** angles kept clear of spectators: the pavilion, the scoreboard, the sightscreen and TV scaffold */
const angN = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const near = (a: number, c: number, w: number) => { const d = Math.abs(angN(a) - angN(c)); return Math.min(d, 2 * Math.PI - d) < w; };
const inPav = (a: number) => near(a, Math.PI, 0.33);
const MARQ: [number, number][] = [[2.1, 2.55], [3.72, 4.12]];
const inMarq = (a: number) => MARQ.some(([x, y]) => angN(a) >= x && angN(a) <= y);
const clearAt = (a: number) => inPav(a) || near(a, BOARD.yaw - Math.PI, 0.07) || near(a, 0.06, 0.2);
/** the pavilion: its front face, the veranda floor, the steps down to the grass */
const PAV_Z = -55.5, VER_Y = 0.9;
/** the height of the pavilion steps under someone walking out (z) */
export const stepsY = (z: number) => (z <= -53 ? VER_Y : z < -51 ? VER_Y * (-51 - z) / 2 : 0);

// ---------------- painted textures ----------------
/** mown outfield: two 4 m stripes per tile (stripes run along z, parallel to the pitch) */
const stripeTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#5fa03e"; g.fillRect(0, 0, S / 2, S); g.fillStyle = "#77b24e"; g.fillRect(S / 2, 0, S / 2, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(50,85,30,0.2)" : "rgba(190,215,120,0.18)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(40,80,25,0.35)" : "rgba(170,210,100,0.32)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); g.stroke(); }
  return tex(c);
};
/** rough grass outside the rope, with daisies */
const roughTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(8);
  g.fillStyle = "#5a8e3a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 16 + r() * 50, r() < 0.5 ? "rgba(40,70,25,0.25)" : "rgba(170,200,100,0.2)", "rgba(0,0,0,0)")); }
  for (let i = 0; i < 3000; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(40,80,25,0.4)" : "rgba(160,200,90,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 5); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(255,255,240,0.8)"; g.beginPath(); g.arc(r() * S, r() * S, 1.6, 0, 7); g.fill(); }
  return tex(c);
};
/** the pitch: 3.05 m x 24 m around the middle (z -1.94 .. 22.06), worn ends, white creases */
const pitchTex = () => {
  const W = 128, H = 1024, [c, g] = canvas(W, H), r = rng(9), py = (z: number) => ((z + 1.94) * H) / 24, px = (x: number) => ((x + 1.525) * W) / 3.05;
  g.fillStyle = "#c2bd82"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) blob(g, r() * W, r() * H, 1, 6 + r() * 22, r() < 0.5 ? "rgba(140,130,80,0.35)" : "rgba(215,205,150,0.35)", "rgba(0,0,0,0)");
  for (const z0 of [0, BEND]) {
    for (let i = 0; i < 40; i++) blob(g, px((r() - 0.5) * 1.6), py(z0 + (z0 ? -1 : 1) * (0.6 + r() * 1.8)), 1, 4 + r() * 10, "rgba(150,115,70,0.5)", "rgba(0,0,0,0)");
  }
  g.fillStyle = "rgba(90,120,50,0.35)"; g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
  g.fillStyle = "#f6f4ea";
  const line = (x0: number, z0: number, x1: number, z1: number) => { const a = px(x0), b = py(z0), cc = px(x1), d = py(z1); g.fillRect(Math.min(a, cc) - 1.5, Math.min(b, d) - 1.5, Math.abs(cc - a) + 3, Math.abs(d - b) + 3); };
  for (const [z0, s] of [[0, 1], [BEND, -1]] as const) {
    line(-1.32, z0, 1.32, z0); line(-1.525, z0 + s * 1.22, 1.525, z0 + s * 1.22);
    for (const x of [-1.32, 1.32]) line(x, z0 - s * 0.6, x, z0 + s * 1.22);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** cream-painted weatherboarding with white-framed sash windows and doors (the pavilion front, 22 m x 6.4 m) */
const pavTex = () => {
  const W = 2048, H = 600, [c, g] = canvas(W, H), r = rng(21), m = W / 22;
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 14) { g.fillStyle = "rgba(120,100,60,0.22)"; g.fillRect(0, y + 11, W, 3); }
  for (let i = 0; i < 40; i++) blob(g, r() * W, r() * H, 2, 30 + r() * 60, "rgba(140,110,60,0.06)", "rgba(0,0,0,0)");
  const win = (cx: number, y0: number, w: number, h: number, door = false) => {
    const X = (cx - w / 2) * m, Y = H - (y0 + h) * m, Wp = w * m, Hp = h * m;
    g.fillStyle = "#f8f6ee"; g.fillRect(X - 8, Y - 8, Wp + 16, Hp + 16);
    const gr = g.createLinearGradient(0, Y, 0, Y + Hp); gr.addColorStop(0, door ? "#5a3a24" : "#8fa6b6"); gr.addColorStop(0.5, door ? "#4a2e1c" : "#3a4a56"); gr.addColorStop(1, door ? "#3a2416" : "#283038");
    g.fillStyle = gr; g.fillRect(X, Y, Wp, Hp);
    g.fillStyle = "#f8f6ee"; g.fillRect(X + Wp / 2 - 3, Y, 6, Hp); g.fillRect(X, Y + Hp * 0.48, Wp, 6);
    if (!door) for (const k of [0.25, 0.75]) g.fillRect(X, Y + Hp * k, Wp, 3);
  };
  for (let k = 0; k < 7; k++) { const x = 2 + k * 3; if (k === 3) win(x, 0.05, 1.6, 2.4, true); else win(x, 0.5, 1.3, 1.9); win(x, 3.5, 1.2, 2.2, true); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** white weatherboard (the scoreboard hut, sightscreens) */
const boardsTex = (col = "#f2efe4") => {
  const [c, g] = canvas(256, 256); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y + 13, 256, 3); }
  return tex(c);
};
/** a rhododendron bush's skin: dark glossy leaves and clusters of flowers */
const rhodoTex = (bloom: string, seed: number) => {
  const S = 256, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = "#2f5a2c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? "#3c6e36" : "#244822"; g.beginPath(); g.ellipse(x, y, 9, 4, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => { for (let k = 0; k < 7; k++) { g.fillStyle = k % 3 ? bloom : "#ffffff"; g.globalAlpha = k % 3 ? 1 : 0.35; g.beginPath(); g.arc(x + ox + (r() - 0.5) * 16, y + oy + (r() - 0.5) * 14, 5 + r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }); }
  return tex(c, 2, 1);
};
/** canvas for marquees: white with green stripes and a scalloped valance band near the top */
const tentTex = (stripe: string) => {
  const [c, g] = canvas(512, 256); g.fillStyle = "#f6f4ec"; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = stripe; g.fillRect(x, 0, 28, 256); }
  g.fillStyle = "#f6f4ec"; g.fillRect(0, 0, 512, 34); for (let x = 0; x < 512; x += 32) { g.beginPath(); g.arc(x + 16, 34, 16, 0, Math.PI); g.fill(); }
  g.strokeStyle = "rgba(0,0,0,0.15)"; g.lineWidth = 2; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.arc(x + 16, 34, 16, 0, Math.PI); g.stroke(); }
  return tex(c);
};
/** the Weald on the horizon: rolling hills, hedgerows, a church spire and the town's roofs */
const hillsTex = () => {
  const W = 4096, H = 256, [c, g] = canvas(W, H), r = rng(31);
  const layer = (col: string, base: number, amp: number, seed: number, f: number) => {
    const rr = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, H - base - amp * (0.5 + 0.5 * Math.sin(x * f + rr() * 0.2) * Math.sin(x * f * 0.37 + seed)));
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  layer("rgba(150,175,190,0.65)", 60, 60, 2, 0.004);
  for (let i = 0; i < 6; i++) { const x = r() * W; g.fillStyle = "rgba(130,150,165,0.7)"; g.beginPath(); g.moveTo(x - 5, H - 90); g.lineTo(x, H - 150); g.lineTo(x + 5, H - 90); g.fill(); g.fillRect(x - 9, H - 92, 18, 40); }
  for (let i = 0; i < 160; i++) { const x = r() * W, w = 10 + r() * 22, h = 8 + r() * 14; g.fillStyle = `rgba(${120 + r() * 30},${120 + r() * 20},${130 + r() * 20},0.7)`; g.fillRect(x, H - 70 - h, w, h + 30); }
  layer("rgba(110,140,120,0.8)", 26, 40, 3, 0.006);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
};
/** red brick with stone courses and arched windows (the Lord's pavilion front, 44 m x 18 m) */
const lordsTex = () => {
  const W = 2048, H = 840, [c, g] = canvas(W, H), r = rng(23), m = W / 44;
  g.fillStyle = "#a8583e"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 3) for (let x = (y % 6) * 2; x < W; x += 10) { g.fillStyle = `rgba(${r() < 0.5 ? "60,20,10" : "220,150,110"},${0.07 + r() * 0.09})`; g.fillRect(x, y, 9, 2); }
  const course = (yM: number, h = 0.4) => { g.fillStyle = "#ead9b8"; g.fillRect(0, H - (yM + h) * m, W, h * m); };
  course(5.2); course(9.6); course(14.2, 0.7); course(17.4, 0.6);
  const win = (cx: number, y0: number, w: number, h: number) => {
    const X = cx * m, Y = H - y0 * m, Wp = w * m, Hp = h * m;
    g.fillStyle = "#f0e4c8"; g.beginPath(); g.moveTo(X - Wp / 2 - 8, Y); g.lineTo(X - Wp / 2 - 8, Y - Hp + Wp / 2); g.arc(X, Y - Hp + Wp / 2, Wp / 2 + 8, Math.PI, 0); g.lineTo(X + Wp / 2 + 8, Y); g.fill();
    const gr = g.createLinearGradient(0, Y - Hp, 0, Y); gr.addColorStop(0, "#a8c0d0"); gr.addColorStop(0.5, "#3d4c58"); gr.addColorStop(1, "#262c34");
    g.fillStyle = gr; g.beginPath(); g.moveTo(X - Wp / 2, Y); g.lineTo(X - Wp / 2, Y - Hp + Wp / 2); g.arc(X, Y - Hp + Wp / 2, Wp / 2, Math.PI, 0); g.lineTo(X + Wp / 2, Y); g.fill();
    g.fillStyle = "#f0e4c8"; g.fillRect(X - 2, Y - Hp, 4, Hp); g.fillRect(X - Wp / 2, Y - Hp * 0.45, Wp, 4);
  };
  for (let k = 0; k < 13; k++) { const x = 4 + k * 3.0; win(x, 1.0, 1.5, 3.4); win(x, 6.2, 1.5, 3.0); win(x, 10.4, 1.3, 3.2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** India's flag (a small hand flag) */
const tricolourTex = () => {
  const [c, g] = canvas(96, 64); g.fillStyle = "#f08a2a"; g.fillRect(0, 0, 96, 22); g.fillStyle = "#f8f6ee"; g.fillRect(0, 21, 96, 22); g.fillStyle = "#2f8a3a"; g.fillRect(0, 42, 96, 22);
  g.strokeStyle = "#1e2a7a"; g.lineWidth = 2; g.beginPath(); g.arc(48, 32, 8, 0, 7); g.stroke(); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(48, 32); g.lineTo(48 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- the crowd: instanced painted spectators (16 kinds x 7 poses) ----------------
type Spec = { coat?: string; dress?: string; hat: "sunhat" | "cap" | "boater" | "lady" | "none" | "hanky" | "turban"; hc?: string; hair?: string; skin: string; braces?: boolean };
const SPECS: Spec[] = [
  { coat: "#f4f2ea", hat: "sunhat", hc: "#e8dcb0", skin: "#f0c8a8" }, { coat: "#9cc4e4", hat: "none", hair: "#3a2a1e", skin: "#f2c6a0" },
  { coat: "#f6f4ee", hat: "turban", hc: "#e8902a", hair: "#1a1410", skin: "#b07850" }, { coat: "#e8d47a", hat: "cap", hc: "#2a4a7a", skin: "#f4d0b0" },
  { coat: "#e9e4d8", hat: "boater", skin: "#f0c0a0", braces: true }, { coat: "#c8e0c0", hat: "none", hair: "#1a1410", skin: "#a87048" },
  { dress: "#e0607a", hat: "lady", hc: "#f4f0e0", hair: "#6a4a2a", skin: "#f6d4b8" }, { coat: "#3a5a8e", hat: "none", hair: "#8a6a4a", skin: "#eec4a0" },
  { coat: "#f4f2ea", hat: "turban", hc: "#2a5aa8", hair: "#1a1410", skin: "#9a6444" }, { coat: "#f4f1ea", hat: "sunhat", hc: "#f2efe0", skin: "#f0c4a2", braces: true },
  { dress: "#5a9ad8", hat: "none", hair: "#3a2a1e", skin: "#f6d0b0" }, { coat: "#e8a05a", hat: "none", hair: "#1e1612", skin: "#b4784c" },
  { coat: "#454a52", hat: "cap", hc: "#3a3a3e", skin: "#f2c8a8" }, { dress: "#f2d25a", hat: "lady", hc: "#f2f0e8", hair: "#a07040", skin: "#f6d6bc" },
  { coat: "#f2f0ea", hat: "none", hair: "#c8c8c8", skin: "#eec0a0" }, { coat: "#c9b38a", hat: "hanky", hair: "#5a4030", skin: "#f0b890", braces: true },
];
const CW = 128, CH = 256, NV = SPECS.length, NP = 7;
function crowdAtlas() {
  const [c, g] = canvas(CW * NV, CH * NP);
  g.lineJoin = "round"; g.lineCap = "round";
  for (let v = 0; v < NV; v++) for (let p = 0; p < NP; p++) { g.save(); g.translate(v * CW, p * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); spectator(g, SPECS[v], p); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** one spectator in a 128 x 256 cell (128 px per metre, feet at the bottom). Poses: 0 seated, 1 seated clapping,
 *  2 standing hands apart, 3 standing hands together, 4 standing cheering with both arms up; 5 seated and 6 cheering,
 *  seen from behind */
function spectator(g: CanvasRenderingContext2D, s: Spec, pose: number) {
  const backV = pose >= 5, P = pose === 5 ? 0 : pose === 6 ? 4 : pose;
  const stand = P >= 2, ol = (w = 3) => { g.strokeStyle = INKC; g.lineWidth = w; g.stroke(); };
  const coat = s.coat ?? s.dress!, dark = "#2e2a2a", sk = s.skin;
  const hip = stand ? 151 : 198, sh = stand ? 74 : 134, hy = stand ? 56 : 113;
  if (stand) {
    for (const x of [52, 76]) { g.beginPath(); g.rect(x - 7, hip - 4, 14, 256 - hip - 4); g.fillStyle = s.dress ? sk : "#c8c0b0"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  } else {
    for (const x of [50, 78]) { g.beginPath(); g.rect(x - 8, hip + 2, 16, 48); g.fillStyle = s.dress ? sk : "#c8c0b0"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, hip + 2, 12, 9, 0, 0, 7); g.fillStyle = s.dress ? s.dress : "#b8b0a0"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  }
  g.beginPath();
  if (s.dress && stand) { g.moveTo(44, sh + 6); g.lineTo(84, sh + 6); g.lineTo(96, hip + 40); g.lineTo(32, hip + 40); g.closePath(); }
  else g.roundRect(40, sh, 48, hip - sh + 6, 14);
  g.fillStyle = coat; g.fill(); ol();
  g.save(); g.clip(); g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(70, sh, 30, hip - sh + 50); g.restore();
  if (s.braces) { g.strokeStyle = "#5a3a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(52, sh + 2); g.lineTo(54, hip); g.moveTo(76, sh + 2); g.lineTo(74, hip); g.stroke(); }
  else if (!s.dress && !backV) { g.fillStyle = "rgba(0,0,0,0.12)"; g.beginPath(); g.moveTo(56, sh); g.lineTo(64, sh + 16); g.lineTo(72, sh); g.fill(); }
  const arm = (x0: number, y0: number, x1: number, y1: number, ex: number, ey: number) => {
    g.strokeStyle = INKC; g.lineWidth = 12; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(ex, ey, x1, y1); g.stroke();
    g.strokeStyle = s.dress ? sk : coat; g.lineWidth = 7.5; g.stroke();
    g.beginPath(); g.arc(x1, y1, 6, 0, 7); g.fillStyle = sk; g.fill(); ol(2.2);
  };
  const waved = P === 4 && (s.hat === "sunhat" || s.hat === "cap" || s.hat === "boater");
  if (P === 0) { arm(44, sh + 8, 54, hip - 4, 36, sh + 40); arm(84, sh + 8, 74, hip - 4, 92, sh + 40); }
  else if (P === 1) { arm(44, sh + 8, 61, sh + 24, 36, sh + 34); arm(84, sh + 8, 67, sh + 22, 92, sh + 34); }
  else if (P === 2) { arm(44, sh + 8, 52, sh + 34, 34, sh + 40); arm(84, sh + 8, 78, sh + 32, 94, sh + 40); }
  else if (P === 3) { arm(44, sh + 8, 61, sh + 30, 34, sh + 40); arm(84, sh + 8, 67, sh + 28, 94, sh + 40); }
  else { arm(44, sh + 8, 24, 16, 26, sh - 14); arm(84, sh + 8, 104, 18, 104, sh - 14); }
  g.beginPath(); g.ellipse(64, hy, 17, 19, 0, 0, 7); g.fillStyle = sk; g.fill(); ol();
  const hair = s.hair ?? "#4a3a2a";
  const hairCap = () => { g.beginPath(); if (backV) g.ellipse(64, hy - 1, 18, 19, 0, 0, 7); else g.ellipse(64, hy - 6, 18, 14, 0, Math.PI, 0); g.fillStyle = hair; g.fill(); ol(2.5); };
  if (!backV) {
    g.fillStyle = INKC; g.beginPath(); g.arc(58, hy + 2, 2.2, 0, 7); g.arc(70, hy + 2, 2.2, 0, 7); g.fill();
    g.strokeStyle = INKC; g.lineWidth = 2;
    if (P === 4) { g.beginPath(); g.ellipse(64, hy + 10, 5, 4, 0, 0, 7); g.fillStyle = "#5a1e28"; g.fill(); } else { g.beginPath(); g.moveTo(59, hy + 10); g.lineTo(69, hy + 10); g.stroke(); }
  }
  const hat = (cx: number, cy: number) => {
    const hc = s.hc ?? "#3a3a40";
    if (s.hat === "sunhat") { g.beginPath(); g.ellipse(cx, cy, 25, 6, 0, 0, 7); g.fillStyle = hc; g.fill(); ol(2.5); g.beginPath(); g.ellipse(cx, cy - 4, 15, 12, 0, Math.PI, 0); g.closePath(); g.fill(); ol(2.5); }
    else if (s.hat === "cap") { g.beginPath(); g.ellipse(cx, cy - 2, 19, 11, 0, Math.PI, 0); g.closePath(); g.fillStyle = hc; g.fill(); ol(2.5); if (!backV) { g.beginPath(); g.ellipse(cx + 3, cy, 17, 5, 0, 0, Math.PI); g.fill(); ol(2); } }
    else if (s.hat === "boater") { g.beginPath(); g.ellipse(cx, cy, 27, 6, 0, 0, 7); g.fillStyle = "#ead696"; g.fill(); ol(2.5); g.beginPath(); g.rect(cx - 16, cy - 12, 32, 12); g.fill(); ol(2.5); g.fillStyle = "#7a2a2a"; g.fillRect(cx - 16, cy - 6, 32, 5); }
    else if (s.hat === "lady") { g.beginPath(); g.ellipse(cx + 2, cy - 2, 22, 8, -0.1, 0, 7); g.fillStyle = hc; g.fill(); ol(2.5); g.beginPath(); g.ellipse(cx, cy - 7, 12, 8, 0, Math.PI, 0); g.fill(); ol(2); }
    else if (s.hat === "hanky") { g.beginPath(); g.ellipse(cx, cy, 19, 12, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#f6f4ee"; g.fill(); ol(2.5); for (const k of [-17, 17]) { g.beginPath(); g.arc(cx + k, cy - 1, 4, 0, 7); g.fill(); ol(1.5); } }
    else if (s.hat === "turban") { g.beginPath(); g.ellipse(cx, cy - 4, 20, 17, 0, Math.PI * 0.92, Math.PI * 2.08); g.closePath(); g.fillStyle = hc; g.fill(); ol(2.5); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 2.5; for (const k of [-6, 3]) { g.beginPath(); g.moveTo(cx - 18, cy + k); g.quadraticCurveTo(cx, cy + k - 12, cx + 18, cy + k - 4); g.stroke(); } }
  };
  if (s.dress && s.hat === "none") { g.beginPath(); g.ellipse(64, hy - 2, 21, 19, 0, backV ? 0 : Math.PI * 0.95, backV ? 7 : Math.PI * 2.05); g.fillStyle = hair; g.fill(); ol(2.5); }
  else if (s.hat === "none" || waved) hairCap();
  else { if (s.hat === "lady" || backV) hairCap(); hat(64, hy - 10); }
  if (waved) { g.save(); g.translate(104, 10); g.rotate(0.3); hat(0, 0); g.restore(); }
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

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null; sunI: number };
const MOODS: Record<Mood, MoodP> = {
  nevill: { top: "#3d86da", hor: "#e8e4d2", fog: "#d4dccb", sun: [0.5, 0.52, 0.69], sunCol: "#fff0cc", lit: [1.74, 1.6, 1.38], shade: [0.5, 0.55, 0.7], lift: [0.07, 0.07, 0.09], sat: 1.08, char: [1, 0.97, 0.92], glow: 0.85, near: 260, far: 1900, bg: null, sunI: 2.9 },
  dress: { top: "#2a2620", hor: "#3a3228", fog: "#2e2820", sun: [-0.25, 0.55, 0.8], sunCol: "#fff2da", lit: [1.66, 1.52, 1.3], shade: [0.5, 0.46, 0.48], lift: [0.08, 0.07, 0.06], sat: 1.04, char: [1, 0.96, 0.9], glow: 0, near: 30, far: 90, bg: "#2e2820", sunI: 1.5 },
  home: { top: "#1e2228", hor: "#262a30", fog: "#1e2228", sun: [0.5, 0.6, 0.62], sunCol: "#dfe8ff", lit: [1.46, 1.46, 1.5], shade: [0.4, 0.42, 0.52], lift: [0.06, 0.06, 0.08], sat: 1.0, char: [0.96, 0.96, 1.0], glow: 0, near: 30, far: 90, bg: "#1c2026", sunI: 0.9 },
  lords: { top: "#3a7cd0", hor: "#f2d8ac", fog: "#e6d6b8", sun: [0.55, 0.34, 0.76], sunCol: "#ffd8a0", lit: [1.8, 1.56, 1.26], shade: [0.52, 0.5, 0.66], lift: [0.08, 0.07, 0.08], sat: 1.1, char: [1, 0.95, 0.86], glow: 1.1, near: 200, far: 1600, bg: null, sunI: 3.0 },
};

/** a broadleaf tree (oak, beech, lime): a trunk and a few big clumps */
function tree(sol: Solids, x: number, z: number, h: number, r: () => number) {
  sol.cyl(0.22 * h / 14, 0.4 * h / 14, h * 0.45, "#6a5a48", x, h * 0.22, z, 7);
  const greens = ["#3f6e32", "#4c7e3a", "#365e2c", "#5a8a40", "#2f5628"];
  for (let k = 0; k < 5; k++) sol.ball(h * (0.18 + r() * 0.08), greens[Math.floor(r() * greens.length)], x + (r() - 0.5) * h * 0.38, h * (0.55 + r() * 0.3), z + (r() - 0.5) * h * 0.38, 1, 0.85);
}
function conifer(sol: Solids, x: number, z: number, h: number) {
  sol.cyl(0.25, 0.35, h * 0.3, "#5a4a3a", x, h * 0.15, z, 6);
  sol.add(new THREE.ConeGeometry(h * 0.2, h * 0.85, 9), "#2a4a2e", x, h * 0.55, z);
}
/** a giant cricket bat for the bar chart: height L, blade width w; the blade's face toward +z */
function giantBat(L: number, w: number, sticker: THREE.Texture | null) {
  const g = new THREE.Group(), wood = lam({ color: "#ecd29c" }), dark = lam({ color: "#b8322a" }), ringM = lam({ color: "#6a1a16" }), edge = lam({ color: "#d6b26e" });
  const bl = L * 0.7, d = w * 0.32;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(w, bl, d * 0.55), wood); blade.position.set(0, bl / 2, d * 0.1); g.add(blade);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.3, w * 0.3, bl * 0.9, 16, 1, false, Math.PI / 2, Math.PI), edge); spine.scale.set(1.4, 1, 0.9); spine.rotation.y = Math.PI; spine.position.set(0, bl * 0.48, -d * 0.15); g.add(spine);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.16, w * 0.5, w * 0.35, 4, 1), wood); sh.rotation.y = Math.PI / 4; sh.scale.set(1.4, 1, 0.45); sh.position.y = bl + w * 0.17; g.add(sh);
  const hl = L * 0.27, handle = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.15, w * 0.15, hl, 16), dark); handle.position.y = bl + w * 0.2 + hl / 2; g.add(handle);
  for (let k = 0; k < 7; k++) { const rr = new THREE.Mesh(new THREE.TorusGeometry(w * 0.152, w * 0.02, 5, 16), ringM); rr.rotation.x = Math.PI / 2; rr.position.y = bl + w * 0.3 + (k + 0.5) * (hl / 7.3); g.add(rr); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(w * 0.17, 14, 8), dark); knob.scale.y = 0.5; knob.position.y = bl + w * 0.2 + hl; g.add(knob);
  if (sticker) { const st = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.84, w * 1.26), lam({ map: sticker })); st.position.set(0, bl * 0.78, d * 0.1 + d * 0.275 + 0.03); g.add(st); }
  shadows(g); return g;
}
const labelTex = (lines: [string, number, string][], w = 512, h = 256, bg = "#f4efe0", ink = "#1e2a22", border = true) => {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); }
  g.textAlign = "center";
  const tot = lines.reduce((a, [, s]) => a + s * 1.2, 0); let y = (h - tot) / 2;
  for (const [s, size, col] of lines) { g.fillStyle = col || ink; g.font = FONT(900, size); y += size; g.fillText(s, w / 2, y - size * 0.1); y += size * 0.2; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a white marquee: walls of striped canvas, a pyramid roof, a pole and pennant */
function marquee(G: THREE.Group, sol: Solids, x: number, z: number, w: number, d: number, yaw: number, stripe: string) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; G.add(g);
  const tm = lam({ map: tentTex(stripe), side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), [tm, tm, lam({ color: "#f4f2ea" }), tm, tm, tm]); body.position.y = 1.2; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, 2.2, 4, 1), lam({ color: "#f6f4ee" })); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); roof.position.y = 3.5; g.add(roof);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), lam({ color: "#e8e4d8" })); pole.position.y = 5.2; g.add(pole);
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.3), lam({ color: stripe, side: THREE.DoubleSide })); pen.position.set(0.35, 5.75, 0); pen.name = "pennant"; g.add(pen);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.4, 2.0), basic({ color: "#3a3428" })); door.position.set(0, 1.0, d / 2 + 0.01); g.add(door);
  shadows(g); void sol;
  return g;
}

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { nevill: new THREE.Group(), dress: new THREE.Group(), home: new THREE.Group(), lords: new THREE.Group() };
  // the match
  stumps: THREE.Group[] = []; bails: THREE.Mesh[] = []; ball!: THREE.Group; ghosts: THREE.Mesh[] = [];
  chart!: THREE.Group; chartBats: { g: THREE.Group; t0: number; dur: number }[] = []; recLine!: THREE.Mesh;
  wheel!: THREE.Group; fours: { m: THREE.Mesh; t0: number; len: number }[] = []; sixes: { m: THREE.Mesh; t0: number; n: number }[] = [];
  boardCv!: HTMLCanvasElement; boardTex!: THREE.CanvasTexture; boardKey = "";
  crowd!: Crowd; pennants: THREE.Object3D[] = []; tarp!: THREE.Mesh; tarpBase!: Float32Array;
  birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  flag!: THREE.Mesh; hills!: THREE.Mesh;
  // the dressing room and shower
  spray: THREE.Sprite[] = []; steam: THREE.Sprite[] = [];
  // the TV room
  snowCv!: HTMLCanvasElement; snowTex!: THREE.CanvasTexture; snowImg!: ImageData; fan!: THREE.Group; tvLight!: THREE.PointLight; curtain!: THREE.Mesh;
  // Lord's
  lordsCrowd!: Crowd; flags!: THREE.InstancedMesh; flagSeats: { x: number; y: number; z: number; ph: number }[] = []; confetti!: THREE.InstancedMesh;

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
    this.buildNevill(this.sets.nevill, atlas); this.buildDress(this.sets.dress); this.buildHome(this.sets.home); this.buildLords(this.sets.lords, atlas);
  }

  // ======================= THE NEVILL GROUND, 1983 =======================
  buildNevill(G: THREE.Group, atlas: THREE.Texture) {
    const sol = new Solids(), r = rng(11);
    // the grass: rough beyond the rope, the striped outfield, the pitch
    const rt = roughTex(); rt.repeat.set(120, 120);
    const rough = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), lam({ map: rt })); rough.rotation.x = -Math.PI / 2; rough.position.y = -0.03; rough.receiveShadow = true; G.add(rough);
    const st = stripeTex(); st.repeat.set(16, 16); st.offset.set(0.25, 0);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(ROPE + 1.5, 96), lam({ map: st })); grass.rotation.x = -Math.PI / 2; grass.scale.set(SX, SZ, 1); grass.position.set(NEV.cx, 0, NEV.cz); grass.receiveShadow = true; G.add(grass);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 24), lam({ map: pitchTex() })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, 10.06); pitch.receiveShadow = true; G.add(pitch);
    // the boundary rope on little white stakes
    { const pts: THREE.Vector3[] = []; for (let i = 0; i < 240; i++) { const p = around(ROPE, (i / 240) * Math.PI * 2); p.y = 0.07; pts.push(p); }
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.035, 5, true), lam({ color: "#f4f2ea" })); rope.castShadow = true; G.add(rope);
      for (let i = 0; i < 120; i++) { const p = around(ROPE, (i / 120) * Math.PI * 2); sol.cyl(0.02, 0.025, 0.14, "#f4f2ea", p.x, 0.07, p.z, 5); } }
    // the sightscreen at the far end
    { const a = 0.0, p = around(63, a), yaw = Math.atan2(-p.x, NEV.cz - p.z); const bt = boardsTex();
      for (let k = -1; k <= 1; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6, 0.25), lam({ map: bt })); m.position.set(p.x + Math.cos(yaw) * k * 3.45, 2.6, p.z - Math.sin(yaw) * k * 3.45); m.rotation.y = yaw; shadows(m); G.add(m); }
      for (let k = -2; k <= 2; k++) sol.cyl(0.25, 0.25, 0.25, "#3a3a3a", p.x + Math.cos(yaw) * k * 2.4, 0.15, p.z - Math.sin(yaw) * k * 2.4, 10); }
    // ---------------- the pavilion: cream timber, a veranda with a balcony over it, a green roof, a clock gable ----------------
    {
      const pz = PAV_Z - 4.5, cream = lam({ color: "#efe6cc" }), front = lam({ map: pavTex() });
      const body = new THREE.Mesh(new THREE.BoxGeometry(22, 6.6, 9), [cream, cream, cream, cream, front, cream]); body.position.set(0, VER_Y + 3.3, pz); shadows(body); G.add(body);
      sol.box(22.4, VER_Y, 11.8, "#8e4a36", 0, VER_Y / 2, pz + 1.4);                     // brick plinth and veranda floor
      sol.box(22, 0.08, 2.5, "#b89a70", 0, VER_Y + 0.02, PAV_Z + 1.25);                  // veranda boards
      sol.box(22.6, 0.25, 2.8, "#e8e0c8", 0, VER_Y + 2.75, PAV_Z + 1.35);                // balcony floor over the veranda
      for (let x = -10.8; x <= 10.81; x += 2.7) { sol.cyl(0.1, 0.12, 2.7, "#f8f6ee", x, VER_Y + 1.35, PAV_Z + 2.55, 8); sol.cyl(0.07, 0.07, 1.4, "#f8f6ee", x, VER_Y + 3.6, PAV_Z + 2.6, 6); }
      sol.box(22.4, 0.1, 0.1, "#f8f6ee", 0, VER_Y + 3.95, PAV_Z + 2.65);
      for (let x = -11; x <= 11; x += 0.3) sol.box(0.05, 1.0, 0.05, "#f8f6ee", x, VER_Y + 3.4, PAV_Z + 2.65);
      const can = new THREE.Mesh(new THREE.BoxGeometry(23, 0.2, 3.2), lam({ color: "#3a6a48" })); can.rotation.x = 0.22; can.position.set(0, VER_Y + 5.0, PAV_Z + 1.4); shadows(can); G.add(can);
      for (const s of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(23, 0.25, 5.6), lam({ color: "#3a6a48" })); rf.rotation.x = s * 0.62; rf.position.set(0, VER_Y + 8.1, pz + s * 2.3); shadows(rf); G.add(rf); }
      for (const s of [-1, 1]) { const gab = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 3.0, 3, 1), cream); gab.rotation.z = 0; gab.scale.set(1, 1, 0.18); gab.position.set(s * 11.05, VER_Y + 8.0, pz); gab.rotation.y = Math.PI / 2; void gab; }
      // the clock gable at the centre front
      const gg = new THREE.Shape(); gg.moveTo(-3, 0); gg.lineTo(3, 0); gg.lineTo(0, 2.6); gg.closePath();
      const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gg, { depth: 0.4, bevelEnabled: false }), cream); gm.position.set(0, VER_Y + 6.6, PAV_Z - 0.2); shadows(gm); G.add(gm);
      const ck = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), lam({ color: "#f8f6ee" })); ck.position.set(0, VER_Y + 7.55, PAV_Z + 0.22); G.add(ck);
      { const [c, g] = canvas(128, 128); g.fillStyle = "#f8f6ee"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#1e1e22"; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(96, 76); g.stroke(); const m = new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), lam({ map: tex(c) })); m.position.set(0, VER_Y + 7.55, PAV_Z + 0.23); G.add(m); }
      sol.box(0.2, 1.6, 0.2, "#f8f6ee", 0, VER_Y + 10.8, pz); sol.cyl(0.04, 0.04, 4.5, "#e8e8e8", 0, VER_Y + 12.5, pz, 6);
      this.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 8, 2), lam({ color: "#c8302a", side: THREE.DoubleSide })); this.flag.position.set(0.95, VER_Y + 14.1, pz); this.flag.castShadow = true; G.add(this.flag);
      // the steps down to the grass, the white rails, the picket fence and its open gate on the rope
      for (let k = 0; k < 3; k++) { const h = VER_Y - (k + 1) * 0.3; if (h > 0.01) sol.box(3.6, h, 0.7, "#cfc8b6", 0, h / 2, PAV_Z + 2.5 + 0.35 + k * 0.7); }
      for (const s of [-1, 1]) { const rail = new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6); rail.rotateX(Math.PI / 2 + Math.atan2(0.9, 2.1)); sol.add(rail, "#f8f6ee", s * 1.85, 1.35, PAV_Z + 3.5); for (let k = 0; k < 3; k++) sol.cyl(0.03, 0.03, 0.95, "#f8f6ee", s * 1.85, VER_Y - k * 0.3 + 0.45 - 0.15, PAV_Z + 2.7 + k * 0.7, 6); }
      for (let x = -12; x <= 12; x += 0.22) { if (Math.abs(x) < 1.5) continue; sol.box(0.08, 0.95, 0.04, "#f8f6ee", x, 0.48, GATE.z - 0.6); }
      for (const s of [-1, 1]) { sol.box(10.6, 0.08, 0.05, "#f8f6ee", s * 6.75, 0.75, GATE.z - 0.58); sol.box(10.6, 0.08, 0.05, "#f8f6ee", s * 6.75, 0.3, GATE.z - 0.58); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 1.4), lam({ color: "#f8f6ee" })); gl.position.set(s * 1.48, 0.45, GATE.z - 0.6 + 0.7); shadows(gl); G.add(gl); }
      // members' benches either side of the steps
      for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const z = PAV_Z + 4.2 + k * 1.3; sol.box(8, 0.06, 0.45, "#7a5232", s * 6.5, 0.45, z); sol.box(8, 0.5, 0.06, "#7a5232", s * 6.5, 0.75, z - 0.24); for (const dx of [-3.6, 0, 3.6]) sol.box(0.08, 0.45, 0.4, "#5a3a22", s * 6.5 + dx, 0.22, z); }
      // white hedge-backed wings either side
      for (const s of [-1, 1]) sol.box(6, 3.2, 8, "#e8dcc0", s * 14, 1.6, pz + 0.5);
    }
    // ---------------- the scoreboard hut ----------------
    {
      const B = BOARD, gb = new THREE.Group(); gb.position.set(B.x, 0, B.z); gb.rotation.y = B.yaw; G.add(gb);
      [this.boardCv] = canvas(768, 1024); this.boardTex = new THREE.CanvasTexture(this.boardCv); this.boardTex.colorSpace = THREE.SRGBColorSpace; this.boardTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 6.0), lam({ map: this.boardTex })); face.position.set(0, BOARD_Y, 1.375); gb.add(face);
      const hut = new THREE.Mesh(new THREE.BoxGeometry(5.4, 8.0, 2.6), lam({ map: boardsTex() })); hut.position.set(0, 4.0, 0); gb.add(hut);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.3, 0.12), lam({ color: "#2e4a36" })); fr.position.set(0, BOARD_Y, 1.29); gb.add(fr);
      for (const s of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.15, 1.9), lam({ color: "#3a6a48" })); rf.rotation.x = s * 0.6; rf.position.set(0, 8.55, s * 0.75); gb.add(rf); }
      const vane = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), lam({ color: "#2a2a2a" })); vane.position.set(0, 9.6, 0); gb.add(vane);
      shadows(gb); this.drawBoard(0);
    }
    // ---------------- the TV scaffold: tubes, a plank deck, a rail, a ladder; on it a camera under a sheet ----------------
    {
      const S = TVT, gt = new THREE.Group(); gt.position.set(S.x, 0, S.z); gt.rotation.y = S.yaw; G.add(gt);
      const tube = lam({ color: "#8a9096" }), H = TV_H;
      const tb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 6), tube); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); gt.add(m); };
      const c = 1.3;
      for (const x of [-c, c]) for (const z of [-c, c]) tb(x, 0, z, x, H + 1.1, z);
      for (const y of [0.15, H / 2, H - 0.05, H + 1.0]) { tb(-c, y, -c, c, y, -c); tb(-c, y, c, c, y, c); tb(-c, y, -c, -c, y, c); tb(c, y, -c, c, y, c); }
      tb(-c, 0.15, c, c, H / 2, c); tb(c, H / 2, c, -c, H - 0.05, c); tb(-c, 0.15, -c, -c, H / 2, c); tb(c, 0.15, c, c, H / 2, -c);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 2.9), lam({ color: "#a08a62" })); deck.position.y = H; gt.add(deck);
      for (let k = -1; k <= 1; k += 0.5) { const bd = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 0.03), lam({ color: "#b49a6a" })); bd.position.set(0, H + 0.12, c + 0.03 + k * 0); void k; gt.add(bd); break; }
      for (let y = 0.4; y < H; y += 0.35) tb(-0.25, y, -c - 0.05, 0.25, y, -c - 0.05);
      tb(-0.25, 0, -c - 0.05, -0.25, H + 0.9, -c - 0.05); tb(0.25, 0, -c - 0.05, 0.25, H + 0.9, -c - 0.05);
      // tripod and the camera under a draped grey sheet, tied with cord
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; tb(0, H + 1.05, 0.2, Math.sin(a) * 0.5, H + 0.04, 0.2 + Math.cos(a) * 0.5); }
      const tg = new THREE.BoxGeometry(0.9, 0.8, 1.4, 8, 8, 10), tp = tg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), lo = clamp((0.4 - y) / 0.8);
        const n = 0.04 * Math.sin(x * 9 + z * 7) + 0.03 * Math.sin(z * 13 - y * 5);
        tp.setXYZ(i, x * (1 + 0.35 * lo * lo) + n, y * (y > 0 ? 0.9 : 1) - 0.18 * lo * lo * (0.5 + 0.5 * Math.sin(x * 6 + z * 4)), z * (1 + 0.2 * lo * lo) + n); }
      tg.computeVertexNormals();
      this.tarp = new THREE.Mesh(tg, lam({ color: "#7a8478" })); this.tarp.position.set(0, H + 1.55, 0.2); this.tarp.castShadow = true; gt.add(this.tarp);
      this.tarpBase = Float32Array.from(tp.array as Float32Array);
      // the lens poking out of the sheet toward the field, its cap on
      { const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 18), lam({ color: "#26282c" })); lens.rotation.x = Math.PI / 2; lens.position.set(0, H + 1.5, 0.2 + 0.85); lens.castShadow = true; gt.add(lens);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.05, 18), lam({ color: "#121316" })); cap.rotation.x = Math.PI / 2; cap.position.set(0, H + 1.5, 0.2 + 1.12); gt.add(cap);
        const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.12, 18, 1, true), lam({ color: "#1c1d20", side: THREE.DoubleSide })); hood.rotation.x = Math.PI / 2; hood.position.set(0, H + 1.5, 0.2 + 1.08); gt.add(hood); }
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.015, 5, 24), lam({ color: "#d8c89a" })); cord.rotation.x = Math.PI / 2; cord.scale.set(0.85, 1.2, 1); cord.position.set(0, H + 1.3, 0.2); gt.add(cord);
      // an empty folding chair and a coil of cable
      const ch = new THREE.Group(); ch.position.set(0.85, H + 0.04, -0.6); ch.rotation.y = 0.6; gt.add(ch);
      const cs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.42), lam({ color: "#3a5a8a" })); cs.position.y = 0.45; ch.add(cs);
      const cb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.04), lam({ color: "#3a5a8a" })); cb.position.set(0, 0.7, -0.2); cb.rotation.x = -0.15; ch.add(cb);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 5), tube); l.position.set(s * 0.2, 0.3, 0); l.rotation.x = 0.5; ch.add(l); const l2 = l.clone(); l2.rotation.x = -0.5; ch.add(l2); }
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 20), lam({ color: "#1e1e22" })); coil.rotation.x = Math.PI / 2; coil.position.set(-0.8, H + 0.08, -0.7); gt.add(coil);
      shadows(gt);
    }
    // ---------------- marquees ----------------
    { let n = 0; for (const [a0, a1] of MARQ) for (let a = a0 + 0.05; a < a1; a += 0.1) { const p = around(69.5, a), yaw = Math.atan2(NEV.cx - p.x, NEV.cz - p.z); const g = marquee(G, sol, p.x, p.z, 5.5, 5, yaw, n++ % 3 === 1 ? "#c8302a" : "#3a7a4a"); this.pennants.push(g.getObjectByName("pennant")!); } }
    // ---------------- rhododendrons in flower, then the trees, then the hills ----------------
    {
      const blooms = ["#e04a8a", "#c03a6a", "#b87ad8", "#f07aa0"], ims: THREE.InstancedMesh[] = [];
      const lists: THREE.Matrix4[][] = blooms.map(() => []);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      for (let a = 0; a < Math.PI * 2; a += 0.045) {
        if (inPav(a) || near(a, 0.12, 0.16) || near(a, BOARD.yaw - Math.PI, 0.06)) continue;
        const rr = (inMarq(a) ? 74.5 : 69.5) + r() * 2.5, p = around(rr, a), k = Math.floor(r() * blooms.length);
        for (let j = 0; j < 4; j++) {
          const R = 1.4 + r() * 1.1; ps.set(p.x + (r() - 0.5) * 2.6, R * 0.55, p.z + (r() - 0.5) * 2.6); sc.set(R * 1.2, R * 0.8, R * 1.1); q.setFromEuler(new THREE.Euler(0, r() * 6, 0));
          lists[(k + (j === 3 ? 1 : 0)) % blooms.length].push(m4.clone().compose(ps, q, sc));
        }
      }
      const geo = new THREE.SphereGeometry(1, 18, 12);
      blooms.forEach((b, i) => { const im = new THREE.InstancedMesh(geo, lam({ map: rhodoTex(b, 40 + i) }), lists[i].length); lists[i].forEach((m, j) => im.setMatrixAt(j, m)); im.castShadow = true; im.receiveShadow = true; G.add(im); ims.push(im); });
      const trees = new Solids();
      for (let ringI = 0; ringI < 4; ringI++) for (let a = 0; a < Math.PI * 2; a += 0.07 + ringI * 0.015) {
        if (inPav(a) && ringI < 2) continue;
        const rr = 79 + ringI * 11 + r() * 6, p = around(rr, a);
        if (r() < 0.22) conifer(trees, p.x, p.z, 16 + r() * 10); else tree(trees, p.x, p.z, 15 + r() * 9, r);
      }
      // trees behind the pavilion
      for (let i = 0; i < 16; i++) tree(trees, -26 + i * 3.5 + r() * 2, PAV_Z - 16 - r() * 10, 16 + r() * 6, r);
      const tm = trees.mesh(); shadows(tm); G.add(tm);
      // a church tower and a few roofs of the town above the trees to the north-east
      sol.box(6, 22, 6, "#b8aa90", 120, 11, -90); sol.add(new THREE.ConeGeometry(3.6, 14, 4), "#6a6a62", 120, 29, -90, Math.PI / 4);
      for (let i = 0; i < 10; i++) { const x = 90 + i * 9, z = -120 - (i % 3) * 10; sol.box(8, 9, 7, ["#c8a888", "#b8846a", "#d8c4a4"][i % 3], x, 4.5, z); sol.add(new THREE.ConeGeometry(6, 4, 4), "#7a4a3a", x, 11, z, Math.PI / 4); }
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(1400, 1400, 190, 64, 1, true), basic({ map: hillsTex(), transparent: true, side: THREE.BackSide, depthWrite: false }));
      hl.position.y = 70; hl.layers.set(NOINK); hl.renderOrder = -4; G.add(hl); this.hills = hl;
    }
    // ---------------- the stumps, bails, ball ----------------
    const wood = lam({ color: "#efe4c8" });
    for (const zEnd of [0, BEND]) {
      const g = new THREE.Group(); g.position.set(0, 0, zEnd); G.add(g); this.stumps.push(g);
      for (const x of [-0.114, 0, 0.114]) { const sg = new THREE.CylinderGeometry(0.017, 0.017, 0.71, 10); sg.translate(0, 0.355, 0); const s = new THREE.Mesh(sg, wood); s.position.x = x; s.name = "stump"; s.castShadow = true; g.add(s); }
      for (const x of [-0.057, 0.057]) { const bg = new THREE.CylinderGeometry(0.011, 0.011, 0.112, 8); bg.rotateZ(Math.PI / 2); const b = new THREE.Mesh(bg, wood); b.position.set(x, 0.722, zEnd); b.castShadow = true; if (zEnd === 0) { G.add(b); this.bails.push(b); } else { b.position.z = 0; g.add(b); } }
    }
    this.ball = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), lam({ color: "#b81f2a" })); this.ball.add(b); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0035, 6, 32), lam({ color: "#f2e2b8" })); this.ball.add(seam); shadows(this.ball); }
    G.add(this.ball);
    for (let k = 0; k < 8; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), basic({ color: "#fff2c0", transparent: true, opacity: 0.45 * (1 - k / 8), depthWrite: false })); gm.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    // ---------------- the bar chart: Turner's 171* (1975) and Kapil's 175* ----------------
    {
      this.chart = new THREE.Group(); G.add(this.chart);
      const k = 0.04;
      const t1 = labelTex([["G. TURNER", 56, ""], ["171*", 96, "#1f3a2b"]], 256, 384, "#f4efe0", "#1e2a22");
      const t2 = labelTex([["KAPIL DEV", 56, "#f4e6b0"], ["175*", 96, "#ffd84a"]], 256, 384, "#1f2f6a", "#f4e6b0");
      const b1 = giantBat(171 * k, 1.2, t1); b1.position.set(CHART.x - 1.4, 0, CHART.z); this.chart.add(b1); this.chartBats.push({ g: b1, t0: T.highest - 0.05, dur: 0.55 });
      const b2 = giantBat(175 * k, 1.2, t2); b2.position.set(CHART.x + 1.4, 0, CHART.z); this.chart.add(b2); this.chartBats.push({ g: b2, t0: T.oneDay - 0.2, dur: 0.9 });
      this.recLine = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 0.06), basic({ color: "#ffd84a" })); this.recLine.position.set(CHART.x, 171 * k + 0.02, CHART.z + 0.5); this.recLine.layers.set(NOINK); this.chart.add(this.recLine);
      const lab = (text: [string, number, string][], x: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), lam({ map: labelTex(text, 512, 170) })); m.position.set(x, 0.34, CHART.z + 1.1); m.rotation.x = -0.5; this.chart.add(m); };
      lab([["1975 · NZ", 64, ""]], CHART.x - 1.4); lab([["1983 · INDIA", 60, "#1f2f6a"]], CHART.x + 1.4);
    }
    // ---------------- the wagon wheel: sixteen fours along the grass, six sixes through the air ----------------
    {
      this.wheel = new THREE.Group(); G.add(this.wheel);
      const S0 = new THREE.Vector3(-0.12, 0, 1.8);
      const edge = (a: number, rr: number) => { const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); for (let s = 2; s < 140; s += 0.5) { const p = S0.clone().addScaledVector(d, s); if (((p.x - NEV.cx) / (NEV.rx * rr / ROPE)) ** 2 + ((p.z - NEV.cz) / (NEV.rz * rr / ROPE)) ** 2 > 1) return p; } return S0.clone(); };
      const FA = [-172, -150, -128, -110, -92, -74, -58, -40, -22, 18, 38, 62, 84, 104, 128, 152];
      FA.forEach((dg, i) => {
        const a = dg * Math.PI / 180, e = edge(a, 59.4), len = e.distanceTo(S0);
        const g = new THREE.BoxGeometry(0.7, 0.04, 1); g.translate(0, 0.03, 0.5);
        const m = new THREE.Mesh(g, basic({ color: "#ffd84a" })); m.position.copy(S0); m.rotation.y = a; m.layers.set(NOINK); this.wheel.add(m);
        this.fours.push({ m, t0: T.sixteen + 0.02 + i * 0.05, len });
      });
      const SA = [-8, 24, -38, 52, -64, 12];
      SA.forEach((dg, i) => {
        const a = dg * Math.PI / 180, e = edge(a, 69), pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push(S0.clone().lerp(e, u).setY(0.1 + 4 * 16 * u * (1 - u))); }
        const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.32, 6, false);
        const m = new THREE.Mesh(tg, basic({ color: "#ff6a3a" })); m.layers.set(NOINK); this.wheel.add(m);
        this.sixes.push({ m, t0: T.six + 0.02 + i * 0.12, n: tg.index!.count });
      });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.06, 24), basic({ color: "#ffffff" })); hub.position.copy(S0).setY(0.05); hub.layers.set(NOINK); this.wheel.add(hub);
    }
    // ---------------- the crowd ----------------
    this.buildCrowd(G, atlas, r);
    // swifts and pigeons wheeling over the ground
    for (let i = 0; i < 12; i++) { const b = new Bird("pigeon", i + 3); b.root.scale.setScalar(1.5); G.add(b.root); this.birds.push({ b, cx: -10 + (i % 3) * 8, cz: -6 + (i % 4) * 8, R: 18 + (i % 5) * 4, h: 22 + (i % 4) * 3, w: 0.3 + (i % 3) * 0.05 }); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }

  buildCrowd(G: THREE.Group, atlas: THREE.Texture, r: () => number) {
    const seats: Seat[] = [], chairs: { x: number; z: number; yaw: number; c: number }[] = [];
    const add = (x: number, y: number, z: number, k: string, fx: number, fz: number) => { const l = Math.hypot(fx, fz) || 1; seats.push({ x, y, z, fx: fx / l, fz: fz / l, k, v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.35 }); };
    // deckchairs on the grass all round, two rows; standing spectators in front of the marquees
    for (const rr of [61.6, 62.9]) {
      const step = 0.82 / rr;
      for (let a = 0; a < Math.PI * 2; a += step * (0.85 + r() * 0.5)) {
        if (clearAt(a) || r() < 0.12) continue;
        const p = around(rr + (r() - 0.5) * 0.3, a), fx = NEV.cx - p.x, fz = NEV.cz - p.z;
        if (inMarq(a)) { add(p.x, 0, p.z, "stand", fx, fz); continue; }
        add(p.x, 0, p.z, "chair", fx, fz); chairs.push({ x: p.x, z: p.z, yaw: Math.atan2(fx, fz), c: Math.floor(r() * 5) });
      }
    }
    for (const [a0, a1] of MARQ) for (let a = a0; a < a1; a += 0.012) { if (r() < 0.3) continue; const p = around(65 + r() * 2.5, a); add(p.x, 0, p.z, "stand", NEV.cx - p.x, NEV.cz - p.z); }
    // the members on their benches in front of the pavilion, and India's players on the balcony
    for (let k = 0; k < 2; k++) for (let x = -10.4; x <= 10.4; x += 0.7 + r() * 0.15) { if (Math.abs(x) < 2.6 || r() < 0.2) continue; add(x, 0.05, PAV_Z + 4.15 + k * 1.3, "mem", 0, 1); }
    this.crowd = new Crowd(seats, atlas, G);
    // the deckchairs: a striped canvas sling on a wooden frame, one behind each seated spectator
    {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      const prof: [number, number, number][] = [[0.36, 0.36, 0], [0.02, 0.2, 0.35], [-0.42, 0.95, 1]];
      for (const [z, y, v] of prof) for (const x of [-0.27, 0.27]) { pos.push(x, y, z); uv.push(x < 0 ? 0 : 1, v); }
      idx.push(0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const [c, gg] = canvas(64, 64); for (let x = 0; x < 64; x += 16) { gg.fillStyle = "#ffffff"; gg.fillRect(x, 0, 8, 64); gg.fillStyle = "#b0b0b0"; gg.fillRect(x + 8, 0, 8, 64); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const im = new THREE.InstancedMesh(g, lam({ map: t, side: THREE.DoubleSide }), chairs.length);
      const cols = ["#e0503c", "#3a6ad8", "#f2c230", "#3aa860", "#e07a2a"].map((h) => new THREE.Color(h));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      chairs.forEach((ch, i) => { q.setFromEuler(new THREE.Euler(0, ch.yaw, 0)); m4.compose(new THREE.Vector3(ch.x - Math.sin(ch.yaw) * 0.05, 0, ch.z - Math.cos(ch.yaw) * 0.05), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); im.setColorAt(i, cols[ch.c]); });
      im.castShadow = true; im.receiveShadow = true; G.add(im);
    }
  }
  /** each spectator's pose now: sitting, clapping, rising, cheering */
  crowdPose(s: Seat, _i: number, t: number): number {
    const sit = s.k === "chair" || s.k === "mem";
    const clap = (rate: number, a: number, b: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? a : b);
    const cheer = (t0: number) => { if (t < t0 + 0.5 * s.rise) return sit ? clap(7, 0, 1) : clap(7, 2, 3); return s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : clap(7.5, 2, 3); };
    if (inT(t, 3.2, 4.6)) return cheer(3.25);
    if (inT(t, 28.5, 30.4)) return cheer(28.6);
    if (inT(t, T.one75 - 0.3, T.sixteen)) return cheer(T.one75 - 0.3);
    if (inT(t, T.india2 - 0.2, T.week)) return cheer(T.india2 - 0.2);
    if (inT(t, 68.05, 71.3)) return cheer(68.1);
    if (inT(t, 14.6, 16.2) || inT(t, 37.6, 41)) return sit ? clap(6.5, 0, 1) : clap(6.5, 2, 3);
    if (t > T.follow) return sit ? clap(6, 0, 1) : clap(6, 2, 3);
    if (!sit) return Math.sin(t * 0.6 + s.ph * 40) > 0.6 ? 3 : 2;
    return Math.sin(t * 0.7 + s.ph * 40) > 0.985 ? 1 : 0;
  }

  /** the scoreboard: INDIA, the total and the wickets on rolling tiles */
  boardState(t: number) {
    const R = (a: number) => ease(seg(t, a, a + 0.3));
    if (t < 15) return { from: "  9", to: " 17", roll: [0, R(T.s17 + 0.12), R(T.s17 + 0.22)], wf: "4", wt: "5", wr: R(T.five0 + 0.05), hot: t > T.s17 + 0.3 };
    if (t < 30) return { from: " 17", to: " 17", roll: [0, 0, 0], wf: "5", wt: "5", wr: 0, hot: true };
    if (t < T.s140 - 0.1) return { from: " 77", to: " 78", roll: [0, 0, R(T.s78 + 0.1)], wf: "6", wt: "7", wr: R(T.seven), hot: false };
    return { from: " 78", to: "140", roll: [R(T.s140 + 0.05), R(T.s140 + 0.15), R(T.s140 + 0.25)], wf: "7", wt: "8", wr: R(T.eight), hot: false };
  }
  drawBoard(t: number) {
    const s = this.boardState(t), key = JSON.stringify([s.roll.map((x) => Math.round(x * 20)), s.from, s.to, Math.round(s.wr * 20), s.wf, s.wt, s.hot]);
    if (key === this.boardKey) return; this.boardKey = key;
    const g = this.boardCv.getContext("2d")!, W = 768, H = 1024;
    g.fillStyle = "#18201c"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#e8dfc4"; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24);
    const txt = (s0: string, x: number, y: number, size: number, col = "#f2ead2", al: CanvasTextAlign = "center") => { g.fillStyle = col; g.font = FONT(900, size); g.textAlign = al; g.fillText(s0, x, y); };
    txt("INDIA", W / 2, 112, 104);
    txt("TOTAL", W / 2, 188, 46, "#c8d8c8");
    const tile = (x: number, y0: number, tw: number, th: number, a: string, b: string, k: number, hot: boolean) => {
      g.fillStyle = hot ? "#3a2e10" : "#0e1410"; g.fillRect(x, y0, tw, th); g.strokeStyle = hot ? "#ffd84a" : "#5a6a5e"; g.lineWidth = 5; g.strokeRect(x, y0, tw, th);
      g.save(); g.beginPath(); g.rect(x, y0, tw, th); g.clip();
      const col = hot ? "#ffd84a" : "#ffffff", by = y0 + th * 0.82, size = th * 0.84;
      if (a === b || k === 0) txt(k >= 1 ? b : a, x + tw / 2, by, size, col);
      else { txt(a, x + tw / 2, by - k * th, size, col); txt(b, x + tw / 2, by + (1 - k) * th, size, col); }
      g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, y0 + th / 2 - 2, tw, 4);
      g.restore();
    };
    const tw = 200, th = 290, x0 = (W - (3 * tw + 2 * 18)) / 2;
    for (let i = 0; i < 3; i++) tile(x0 + i * (tw + 18), 206, tw, th, s.from[i], s.to[i], s.roll[i], s.hot);
    txt("WICKETS", W / 2, 572, 46, "#c8d8c8");
    tile((W - tw) / 2, 590, tw, th, s.wf, s.wt, s.wr, s.hot);
    txt("v ZIMBABWE · WORLD CUP", W / 2, 960, 40, "#c8d8c8");
    this.boardTex.needsUpdate = true;
  }

  updateNevill(t: number, cam: THREE.PerspectiveCamera, shotIdx: number) {
    // the ball and a faint trail behind the big hits
    const B = ballAt(t);
    this.ball.visible = B.vis; this.ball.position.copy(B.pos); this.ball.rotation.set(B.spin, 0.4, B.spin * 0.3);
    const lofted = B.vis && B.pos.y > 1.2;
    this.ghosts.forEach((gm, k) => { const P = ballAt(t - 0.018 * (k + 1)); gm.visible = lofted && P.vis; if (gm.visible) gm.position.copy(P.pos); gm.scale.setScalar(1 + 0.04 * cam.position.distanceTo(B.pos) * 0.05); });
    this.ball.scale.setScalar(Math.max(1, cam.position.distanceTo(B.pos) * 0.045));
    // the striker's stumps: knocked back, the bails flying
    const tau = stumpsAt(t);
    this.stumps[0].children.forEach((m) => { if (m.name !== "stump") return; const x = m.position.x; m.rotation.set(0, 0, 0); if (tau >= 0) { const k = eout(clamp(tau / 0.16)); if (Math.abs(x) < 0.01) m.rotation.set(-0.5 * k, 0, 0.06 * k); else if (x > 0) m.rotation.set(-0.18 * k, 0, -0.1 * k); else m.rotation.set(-0.12 * k, 0, 0.12 * k); } });
    this.bails.forEach((b, i) => {
      const p0 = new THREE.Vector3(i ? 0.057 : -0.057, 0.722, 0);
      if (tau < 0) { b.position.copy(p0); b.rotation.set(0, 0, 0); return; }
      const v = i ? new THREE.Vector3(0.55, 2.9, -2.4) : new THREE.Vector3(-0.7, 2.3, -2.0), land = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * 0.71)) / 9.8, tt = Math.min(tau, land);
      b.position.set(p0.x + v.x * tt, Math.max(0.012, p0.y + v.y * tt - 4.9 * tt * tt), p0.z + v.z * tt);
      b.rotation.set(tt * (i ? 14 : -11), tt * 5, tt * (i ? 9 : -12));
    });
    // the chart of bats, the record line
    this.chart.visible = shotIdx === 21;
    if (this.chart.visible) {
      for (const b of this.chartBats) { const k = back(seg(t, b.t0, b.t0 + b.dur)); b.g.scale.set(1, Math.max(0.001, k), 1); b.g.visible = k > 0.001; }
      this.recLine.visible = t > T.highest + 0.45; this.recLine.scale.x = ease(seg(t, T.highest + 0.45, T.highest + 0.8));
    }
    // the wagon wheel
    this.wheel.visible = shotIdx === 20;
    if (this.wheel.visible) {
      for (const f of this.fours) { const k = ease(seg(t, f.t0, f.t0 + 0.28)); f.m.visible = k > 0.001; f.m.scale.z = Math.max(0.001, k * f.len); }
      for (const s of this.sixes) { const k = ease(seg(t, s.t0, s.t0 + 0.4)); s.m.visible = k > 0.001; s.m.geometry.setDrawRange(0, Math.floor((k * s.n) / 3) * 3); }
    }
    // the sheet on the camera stirs in the breeze
    { const p = this.tarp.geometry.attributes.position as THREE.BufferAttribute, b = this.tarpBase;
      for (let i = 0; i < p.count; i++) { const y = b[i * 3 + 1], lo = clamp((0.2 - y) / 0.6); p.setX(i, b[i * 3] + lo * 0.03 * Math.sin(t * 3.1 + b[i * 3 + 2] * 5)); p.setZ(i, b[i * 3 + 2] + lo * 0.025 * Math.sin(t * 2.7 + b[i * 3] * 6)); }
      p.needsUpdate = true; }
    this.drawBoard(t);
    this.crowd.update(t, cam, (s, i, tt) => this.crowdPose(s, i, tt));
    { const pos = this.flag.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 0.9; pos.setZ(i, 0.14 * x * Math.sin(t * 5 - x * 2.4)); } pos.needsUpdate = true; }
    this.pennants.forEach((p, i) => { p.rotation.y = 0.35 * Math.sin(t * 4 + i); });
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
    this.hills.position.x = cam.position.x; this.hills.position.z = cam.position.z;
  }

  // ======================= THE DRESSING ROOM AND THE SHOWER =======================
  buildDress(G: THREE.Group) {
    const O = DRESS, sol = new Solids();
    // the room: boarded floor, varnished timber walls, a ceiling with a bulb; the window is behind the camera
    const [fc, fg] = canvas(256, 256); fg.fillStyle = "#8a6a44"; fg.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) { fg.fillStyle = "rgba(0,0,0,0.18)"; fg.fillRect(x, 0, 2, 256); for (let y = (x * 7) % 90; y < 256; y += 90) fg.fillRect(x, y, 32, 2); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), lam({ map: tex(fc, 6, 3) })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x + 2, 0, 2.5); floor.receiveShadow = true; G.add(floor);
    const [wc, wg] = canvas(256, 256); wg.fillStyle = "#a8763e"; wg.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 21) { wg.fillStyle = "rgba(60,30,10,0.35)"; wg.fillRect(x, 0, 2, 256); wg.fillStyle = "rgba(255,220,160,0.08)"; wg.fillRect(x + 3, 0, 6, 256); }
    const wallM = lam({ map: tex(wc, 5, 1) });
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), wallM); backW.position.set(O.x - 1.5, 1.7, 0.35); backW.receiveShadow = true; G.add(backW);
    const sideW = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), wallM); sideW.rotation.y = Math.PI / 2; sideW.position.set(O.x - 6, 1.7, 4); G.add(sideW);
    const sideW2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), wallM); sideW2.rotation.y = -Math.PI / 2; sideW2.position.set(O.x + 3, 1.7, 4); G.add(sideW2);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), lam({ color: "#e8dcc0" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x - 1.5, 3.4, 4); G.add(ceil);
    sol.box(9, 0.14, 0.05, "#5a3a1e", O.x - 1.5, 0.07, 0.38); sol.box(9, 0.08, 0.08, "#5a3a1e", O.x - 1.5, 2.25, 0.39);
    // the long bench, pegs with blazers and shirts, kit bags, pads, bats against the wall, the tea urn
    sol.box(7.6, 0.07, 0.5, "#7a4e2a", O.x - 1.8, 0.45, 0.75); for (let x = -5.4; x <= 1.8; x += 1.2) sol.box(0.08, 0.45, 0.45, "#5a3a1e", O.x + x, 0.22, 0.75);
    for (let i = 0; i < 11; i++) {
      const x = O.x - 5.3 + i * 0.7; sol.cyl(0.02, 0.02, 0.12, "#c8a050", x, 2.0, 0.45, 5);
      const k = i % 3;
      if (k === 0) { sol.box(0.46, 0.7, 0.08, "#1f2f6a", x, 1.62, 0.44); sol.box(0.1, 0.3, 0.02, "#f2efe6", x, 1.82, 0.49); }
      else if (k === 1) { sol.box(0.44, 0.62, 0.06, "#f4f2ea", x, 1.66, 0.43); }
      else { sol.ball(0.12, "#1f2f6a", x, 1.9, 0.46, 1, 0.6); }
    }
    for (let i = 0; i < 6; i++) { const x = O.x - 5 + i * 1.3; sol.box(0.85, 0.32, 0.36, ["#2a4a7a", "#6a2a2a", "#3a3a3a"][i % 3], x, 0.16, 1.75 + (i % 2) * 0.3, 0.2 * (i % 2)); }
    for (let i = 0; i < 4; i++) { sol.box(0.22, 0.75, 0.12, "#f6f2e6", O.x - 3.4 + i * 1.9, 0.38, 0.5, 0.15); sol.box(0.11, 0.85, 0.04, "#ecd29c", O.x - 2.9 + i * 1.9, 0.6, 0.42, 0); }
    sol.box(0.8, 0.85, 0.5, "#6a4428", O.x + 2.4, 0.42, 1.1); sol.cyl(0.15, 0.17, 0.45, "#b8b8b0", O.x + 2.4, 1.08, 1.1, 14); for (let k = 0; k < 4; k++) sol.cyl(0.04, 0.035, 0.08, "#f6f4ee", O.x + 2.15 + k * 0.15, 0.89, 1.32, 10);
    const bulb = glowSprite("#ffe0a8", 0.6); bulb.position.set(O.x - 1.5, 2.9, 3); G.add(bulb); sol.cyl(0.008, 0.008, 0.5, "#2a2a2a", O.x - 1.5, 3.15, 3, 4);
    const pl = new THREE.PointLight("#ffd8a0", 4, 8, 1.5); pl.position.set(O.x - 1.5, 2.8, 3); G.add(pl);
    // daylight from the big window onto the ground (behind the camera)
    const sl = new THREE.SpotLight("#fff2dc", 40, 16, 0.8, 0.6, 1.2); sl.position.set(O.x - 1.5, 2.6, 8); sl.target.position.set(O.x - 1.5, 0.8, 0.6); G.add(sl, sl.target);
    // ---- the shower: a white-tiled cubicle with a half-height partition, the rose, water and steam ----
    const SX0 = O.x + 8;
    const [tc, tg] = canvas(256, 256); tg.fillStyle = "#e4eeea"; tg.fillRect(0, 0, 256, 256); tg.fillStyle = "#9cb0aa"; for (let x = 0; x < 256; x += 32) tg.fillRect(x, 0, 2, 256); for (let y = 0; y < 256; y += 32) tg.fillRect(0, y, 256, 2);
    const tileM = lam({ map: tex(tc, 6, 4) });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), tileM); bw.position.set(SX0, 1.5, -0.6); G.add(bw);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 3), tileM); w.rotation.y = -s * Math.PI / 2; w.position.set(SX0 + s * 1.2, 1.5, -0.09); G.add(w); }
    const sf = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), tileM); sf.rotation.x = -Math.PI / 2; sf.position.set(SX0, 0.005, 0.8); sf.receiveShadow = true; G.add(sf);
    const part = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.18, 0.08), tileM); part.position.set(SX0, 0.59, 0.42); shadows(part); G.add(part);
    sol.box(2.44, 0.06, 0.12, "#b8bcb8", SX0, 1.2, 0.42);
    sol.cyl(0.02, 0.02, 2.0, "#c8ccd0", SX0 + 0.12, 1.3, -0.56, 6); const arm = new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6); arm.rotateX(Math.PI / 2); sol.add(arm, "#c8ccd0", SX0 + 0.12, 2.3, -0.38);
    sol.cyl(0.11, 0.05, 0.06, "#c8ccd0", SX0 + 0.12, 2.27, -0.18, 14);
    for (let k = 0; k < 2; k++) sol.cyl(0.04, 0.04, 0.03, "#c8ccd0", SX0 + 0.2 + k * 0.3, 1.25, -0.57, 10);
    for (let i = 0; i < 80; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#cfe8ff", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(0.03, 0.26, 1); s.layers.set(NOINK); G.add(s); this.spray.push(s); }
    for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#ffffff", transparent: true, opacity: 0.18, depthWrite: false })); s.layers.set(NOINK); G.add(s); this.steam.push(s); }
    // the changing area to the left the teammate bursts in from: a wall with towels on pegs
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), wallM); sw.position.set(SX0 - 3.2, 1.5, -0.62); G.add(sw);
    for (let k = 0; k < 3; k++) { sol.cyl(0.02, 0.02, 0.12, "#7a4e2a", SX0 - 1.7 - k * 0.7, 1.75, -0.56, 6); sol.box(0.42, 0.7, 0.04, ["#f4f0e4", "#c8d8e8", "#e8c8a0"][k], SX0 - 1.7 - k * 0.7, 1.38, -0.55); }
    const ls = new THREE.PointLight("#fff6e8", 3.5, 6, 1.3); ls.position.set(SX0 + 0.5, 2.6, 1.6); G.add(ls);
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  updateDress(t: number) {
    const SX0 = DRESS.x + 8, ox = SX0 + 0.12, oz = -0.18;
    this.spray.forEach((s, i) => { const ph = (t * 1.6 + hrand(i, 1)) % 1, a = hrand(i, 2) * Math.PI * 2, rr = 0.03 + 0.16 * ph * hrand(i, 3); s.position.set(ox + Math.cos(a) * rr, 2.22 - ph * 1.4, oz + Math.sin(a) * rr * 1.5); (s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - ph); });
    this.steam.forEach((s, i) => { const ph = (t * 0.12 + hrand(i, 4)) % 1; s.position.set(SX0 - 0.8 + hrand(i, 5) * 1.6 + 0.2 * Math.sin(t * 0.5 + i), 1.1 + ph * 1.9, -0.3 + hrand(i, 6) * 0.9); s.scale.setScalar(0.6 + ph * 1.2); (s.material as THREE.SpriteMaterial).opacity = 0.16 * Math.sin(Math.PI * ph); });
  }

  // ======================= THE TV ROOM =======================
  buildHome(G: THREE.Group) {
    const O = HOME, sol = new Solids();
    const [wc, wg] = canvas(256, 256); wg.fillStyle = "#b8d0c0"; wg.fillRect(0, 0, 256, 256); wg.fillStyle = "#8aa898"; wg.fillRect(0, 196, 256, 60); wg.fillStyle = "#6a8a7a"; wg.fillRect(0, 192, 256, 6);
    const wallM = lam({ map: tex(wc, 4, 1) });
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallM); backW.position.set(O.x, 1.6, -1.5); backW.receiveShadow = true; G.add(backW);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(O.x + sx * 4.5, 1.6, 2.4); w.receiveShadow = true; G.add(w); }
    const [fc, fg] = canvas(256, 256); fg.fillStyle = "#b07a5a"; fg.fillRect(0, 0, 256, 256); const r = rng(5); for (let i = 0; i < 900; i++) { fg.fillStyle = ["#e8d8c0", "#7a4a3a", "#c89a7a", "#f4ecdc"][i % 4]; fg.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); } fg.strokeStyle = "rgba(0,0,0,0.2)"; fg.lineWidth = 2; for (let x = 0; x < 256; x += 64) { fg.strokeRect(x, 0, 64, 256); fg.strokeRect(0, x, 256, 64); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), lam({ map: tex(fc, 5, 4) })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 2.4); floor.receiveShadow = true; G.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), lam({ color: "#eae6da" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x, 3.2, 2.4); G.add(ceil);
    // the TV cabinet and set: a wooden box, the curved screen, knobs, rabbit-ear aerial, a lace doily
    sol.box(1.3, 0.55, 0.55, "#6a4428", O.x, 0.275, -1.05); sol.box(1.26, 0.02, 0.5, "#7a5232", O.x, 0.56, -1.05);
    sol.box(0.8, 0.6, 0.55, "#5a3a22", O.x, 0.86, -1.0);
    sol.box(0.64, 0.5, 0.04, "#2a2420", O.x - 0.06, 0.86, -0.72);
    for (let k = 0; k < 3; k++) sol.cyl(0.028, 0.028, 0.03, "#c8b898", O.x + 0.31, 1.0 - k * 0.11, -0.71, 10);
    for (const s of [-1, 1]) { const a = new THREE.CylinderGeometry(0.006, 0.006, 0.7, 4); a.rotateZ(s * 0.45); sol.add(a, "#c8ccd0", O.x + s * 0.15, 1.45, -1.05); }
    sol.ball(0.05, "#2a2a2a", O.x, 1.17, -1.05, 1, 0.6);
    { const d = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), lam({ color: "#f4f0e6" })); d.rotation.x = -Math.PI / 2; d.position.set(O.x, 1.165, -1.0); d.scale.set(1.3, 0.8, 1); G.add(d); }
    [this.snowCv] = canvas(192, 144); this.snowImg = this.snowCv.getContext("2d")!.createImageData(192, 144);
    this.snowTex = new THREE.CanvasTexture(this.snowCv); this.snowTex.colorSpace = THREE.SRGBColorSpace; this.snowTex.minFilter = THREE.LinearFilter;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42, 8, 8), basic({ map: this.snowTex })); scr.position.set(O.x - 0.06, 0.86, -0.695); scr.layers.set(NOINK);
    { const p = scr.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.025 * (1 - (p.getX(i) / 0.28) ** 2) * (1 - (p.getY(i) / 0.21) ** 2)); }
    G.add(scr);
    this.tvLight = new THREE.PointLight("#c8d8ff", 3, 5, 1.4); this.tvLight.position.set(O.x, 0.9, -0.3); G.add(this.tvLight);
    const glow = glowSprite("#a8c0ff", 1.3); glow.position.set(O.x - 0.06, 0.86, -0.6); (glow.material as THREE.SpriteMaterial).opacity = 0.35; G.add(glow);
    // the sofa (empty), a side table with a transistor radio, a ceiling fan, a calendar, a framed picture, the window at dusk
    const sc = "#7a3a3a"; sol.box(2.0, 0.42, 0.85, sc, O.x - 0.4, 0.21, 2.6); sol.box(2.0, 0.55, 0.2, sc, O.x - 0.4, 0.68, 3.0); for (const s of [-1, 1]) sol.box(0.18, 0.62, 0.85, sc, O.x - 0.4 + s * 1.0, 0.31, 2.6);
    for (let k = 0; k < 2; k++) sol.box(0.85, 0.12, 0.7, "#8a4646", O.x - 0.85 + k * 0.9, 0.47, 2.55);
    sol.cyl(0.25, 0.25, 0.04, "#5a3a22", O.x + 1.5, 0.55, -0.9, 16); sol.cyl(0.03, 0.03, 0.55, "#5a3a22", O.x + 1.5, 0.27, -0.9, 6);
    sol.box(0.3, 0.18, 0.09, "#c8b8a0", O.x + 1.5, 0.66, -0.9); sol.cyl(0.004, 0.004, 0.3, "#c8ccd0", O.x + 1.62, 0.9, -0.9, 4);
    this.fan = new THREE.Group(); this.fan.position.set(O.x, 2.9, 1.2); G.add(this.fan);
    { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 16), lam({ color: "#e8e4d8" })); this.fan.add(hub); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.015, 0.14), lam({ color: "#d8d4c8" })); b.position.set(Math.cos((k * 2 * Math.PI) / 3) * 0.42, -0.02, Math.sin((k * 2 * Math.PI) / 3) * 0.42); b.rotation.y = -(k * 2 * Math.PI) / 3; this.fan.add(b); } shadows(this.fan); }
    sol.cyl(0.015, 0.015, 0.3, "#e8e4d8", O.x, 3.05, 1.2, 6);
    { const [c, g] = canvas(256, 360); g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 256, 360); g.fillStyle = "#c8302a"; g.fillRect(0, 0, 256, 40); g.fillStyle = "#ffffff"; g.font = FONT(900, 30); g.textAlign = "center"; g.fillText("JUNE 1983", 128, 30);
      g.fillStyle = "#6a9ac8"; g.fillRect(16, 52, 224, 120); g.fillStyle = "#f2c86a"; g.beginPath(); g.arc(190, 90, 18, 0, 7); g.fill(); g.fillStyle = "#4a7a3a"; g.beginPath(); g.moveTo(16, 172); g.lineTo(90, 110); g.lineTo(160, 172); g.fill();
      g.fillStyle = "#2a2a2a"; g.font = FONT(700, 18); for (let d = 1; d <= 30; d++) { const col = (d + 2) % 7, row = Math.floor((d + 2) / 7); if (d === 18) { g.fillStyle = "#c8302a"; g.beginPath(); g.arc(28 + col * 33, 205 + row * 30, 13, 0, 7); g.fill(); g.fillStyle = "#ffffff"; } else g.fillStyle = "#2a2a2a"; g.fillText(String(d), 28 + col * 33, 211 + row * 30); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.6), lam({ map: tex(c) })); m.position.set(O.x + 1.4, 1.75, -1.49); G.add(m); }
    { const [c, g] = canvas(256, 200); const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "#1e2a5a"); gr.addColorStop(0.7, "#c86a5a"); gr.addColorStop(1, "#f0a060"); g.fillStyle = gr; g.fillRect(0, 0, 256, 200); g.fillStyle = "#1a1a22"; for (let i = 0; i < 12; i++) g.fillRect(i * 22, 150 - (i % 3) * 16, 18, 60);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), basic({ map: tex(c) })); w.position.set(O.x - 2.4, 1.7, -1.49); w.layers.set(NOINK); G.add(w);
      sol.box(1.5, 0.07, 0.07, "#f2efe6", O.x - 2.4, 2.28, -1.46); sol.box(1.5, 0.07, 0.1, "#f2efe6", O.x - 2.4, 1.12, -1.45); sol.box(0.05, 1.1, 0.05, "#f2efe6", O.x - 2.4, 1.7, -1.46);
      this.curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.6, 6, 8), lam({ color: "#d8a83a", side: THREE.DoubleSide })); this.curtain.position.set(O.x - 3.25, 1.55, -1.4); shadows(this.curtain); G.add(this.curtain);
      sol.box(0.5, 1.6, 0.04, "#d8a83a", O.x - 1.55, 1.55, -1.42); }
    { const [c, g] = canvas(200, 160); g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 200, 160); g.fillStyle = "#6a8a5a"; g.fillRect(14, 14, 172, 132); g.fillStyle = "#f4f0e4"; g.fillRect(92, 50, 18, 60); g.beginPath(); g.arc(101, 40, 12, 0, 7); g.fillStyle = "#a8724c"; g.fill();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), lam({ map: tex(c) })); m.position.set(O.x - 0.4, 2.0, -1.49); G.add(m); sol.box(0.56, 0.46, 0.03, "#8a6a2a", O.x - 0.4, 2.0, -1.505); }
    const lamp = new THREE.PointLight("#ffcf90", 2.5, 7, 1.4); lamp.position.set(O.x + 1.5, 1.4, -0.6); G.add(lamp);
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  updateHome(t: number) {
    // the snow: fresh noise every frame, a rolling bar, the tube's vignette
    const W = 192, H = 144, d = this.snowImg.data, bar = ((t * 0.35) % 1.4) * H;
    let s = (Math.floor(t * 30) * 2654435761) >>> 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const n = (s >>> 24) / 255, vx = (x / W - 0.5) * 2, vy = (y / H - 0.5) * 2, vig = 1 - 0.45 * (vx * vx + vy * vy), b = Math.abs(y - bar) < 10 ? 0.25 : 0;
      const v = Math.min(255, Math.max(0, (0.25 + 0.75 * n + b) * vig * 235)), i = (y * W + x) * 4;
      d[i] = v * 0.94; d[i + 1] = v * 0.97; d[i + 2] = v; d[i + 3] = 255;
    }
    this.snowCv.getContext("2d")!.putImageData(this.snowImg, 0, 0); this.snowTex.needsUpdate = true;
    this.tvLight.intensity = 2.4 + 0.8 * Math.sin(t * 37) * Math.sin(t * 13);
    this.fan.rotation.y = -t * 5.5;
    const p = this.curtain.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.8; p.setZ(i, 0.04 * (1.6 - y) * Math.sin(t * 1.3 + p.getX(i) * 6 + y * 2)); } p.needsUpdate = true;
  }

  // ======================= LORD'S, 25 JUNE 1983 =======================
  buildLords(G: THREE.Group, atlas: THREE.Texture) {
    const O = LORDS, sol = new Solids(), r = rng(99);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({ map: (() => { const t = stripeTex(); t.repeat.set(40, 40); return t; })() })); gr.rotation.x = -Math.PI / 2; gr.position.set(O.x, 0, 40); gr.receiveShadow = true; G.add(gr);
    const brick = lam({ color: "#a8583e" }), face = lam({ map: lordsTex() });
    const body = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 12), [brick, brick, lam({ color: "#5a5a5e" }), brick, face, brick]); body.position.set(O.x, 9, -7); shadows(body); G.add(body);
    for (const s of [-1, 1]) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(7, 24, 7), brick); tw.position.set(O.x + s * 19, 12, -4); shadows(tw); G.add(tw);
      sol.box(7.6, 0.8, 7.6, "#ead9b8", O.x + s * 19, 24.2, -4);
      sol.add(new THREE.ConeGeometry(5.4, 6.5, 4), "#4a6a62", O.x + s * 19, 27.9, -4, Math.PI / 4);
      for (let k = 0; k < 3; k++) sol.box(1.2, 2.6, 0.1, "#3a4a56", O.x + s * 19, 6 + k * 5.5, -0.45);
    }
    // the balcony: a stone floor, an ornate cream railing, a canopy over it
    sol.box(22, 0.35, 2.8, "#ead9b8", O.x, 5.82, 0.4);
    sol.box(22, 0.12, 0.12, "#f0e4c8", O.x, 7.05, 1.72);
    for (let x = -10.9; x <= 10.9; x += 0.22) sol.box(0.04, 1.05, 0.04, "#f0e4c8", O.x + x, 6.5, 1.72);
    for (let x = -10.5; x <= 10.5; x += 1.5) { const ring = new THREE.TorusGeometry(0.28, 0.03, 5, 16); sol.add(ring, "#f0e4c8", O.x + x, 6.5, 1.72); }
    for (const x of [-11, -6.2, 6.2, 11]) sol.cyl(0.14, 0.16, 3.6, "#f0e4c8", O.x + x, 7.8, 1.6, 8);
    const can = new THREE.Mesh(new THREE.BoxGeometry(23, 0.25, 3.4), lam({ color: "#2f5a4a" })); can.rotation.x = 0.12; can.position.set(O.x, 9.7, 0.4); shadows(can); G.add(can);
    sol.box(22, 5.6, 0.2, "#7a3a2a", O.x, 8.7, -0.9);
    // the crowd below the balcony, all standing, many with flags
    const seats: Seat[] = [];
    for (let z = 3.2; z < 20; z += 0.72) for (let x = -14; x <= 14; x += 0.66 + r() * 0.2) { if (r() < 0.08) continue; seats.push({ x: O.x + x + (r() - 0.5) * 0.3, y: 0, z: z + (r() - 0.5) * 0.3, fx: 0, fz: -1, k: "stand", v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.55 }); }
    this.lordsCrowd = new Crowd(seats, atlas, G);
    const ft = tricolourTex(), fg = new THREE.PlaneGeometry(0.62, 0.42); fg.translate(0.31, 0, 0);
    this.flagSeats = seats.filter((_, i) => hrand(i, 9) < 0.22).map((s) => ({ x: s.x + 0.3, y: 2.25 + hrand(s.x, 2) * 0.3, z: s.z, ph: s.ph }));
    this.flags = new THREE.InstancedMesh(fg, lam({ map: ft, side: THREE.DoubleSide }), this.flagSeats.length); this.flags.castShadow = true; G.add(this.flags);
    const cg = new THREE.PlaneGeometry(0.05, 0.08); this.confetti = new THREE.InstancedMesh(cg, basic({ side: THREE.DoubleSide }), 220); this.confetti.layers.set(NOINK);
    const cc = ["#ffd84a", "#f08a2a", "#ffffff", "#2f8a3a", "#5aa0ff"].map((h) => new THREE.Color(h)); for (let i = 0; i < 220; i++) this.confetti.setColorAt(i, cc[i % 5]); G.add(this.confetti);
    // trees and a stand to either side
    for (let i = 0; i < 8; i++) tree(sol, O.x + (i < 4 ? -32 - i * 5 : 32 + (i - 4) * 5), -2 - (i % 2) * 6, 14 + (i % 3) * 3, r);
    for (const s of [-1, 1]) sol.box(18, 10, 14, "#e8e2d4", O.x + s * 36, 5, 6);
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  updateLords(t: number, cam: THREE.PerspectiveCamera) {
    this.lordsCrowd.update(t, cam, (s) => (s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : Math.floor(t * 7 + s.ph * 7) % 2 ? 2 : 3));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    this.flagSeats.forEach((f, i) => { e.set(0, -0.4 + 0.6 * Math.sin(t * 6 + f.ph * 9), 0.15 * Math.sin(t * 5 + i)); q.setFromEuler(e); m4.compose(new THREE.Vector3(f.x, f.y + 0.08 * Math.sin(t * 6 + f.ph * 9), f.z), q, one); this.flags.setMatrixAt(i, m4); });
    this.flags.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 220; i++) { const ph = (t * 0.18 + hrand(i, 1)) % 1, x = LORDS.x + (hrand(i, 2) - 0.5) * 16 + 0.4 * Math.sin(t * 2 + i), y = 12 - ph * 12, z = 0.5 + hrand(i, 3) * 12; e.set(t * 4 + i, t * 3 + i * 2, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, one); this.confetti.setMatrixAt(i, m4); }
    this.confetti.instanceMatrix.needsUpdate = true;
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const S = set ?? "nevill";
    const A = MOODS[setMood(S)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S === "nevill" || S === "lords";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "nevill" || S === "lords" ? 6 : 4, 130);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = A.sunI;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "nevill") this.updateNevill(t, cam, shotIdx);
    if (S === "dress") this.updateDress(t);
    if (S === "home") this.updateHome(t);
    if (S === "lords") this.updateLords(t, cam);
  }
}
void lerp; void inT; void uvBox; void HOME;
export { ease, lerp, eout };
