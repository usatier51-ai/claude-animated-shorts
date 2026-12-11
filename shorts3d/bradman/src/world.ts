// The sets of THE DUCK THAT COST 100, side by side along x (one shown at a time):
//  OVAL - Kennington Oval, London, a late August afternoon in 1948: striped outfield, the pitch with its creases and
//         stumps, a low white boundary fence with people sitting on the grass behind it, sixteen rows of terraces all
//         round (two of them roofed), ~13,000 painted spectators who sit, clap, rise and cheer, the red-brick
//         Victorian pavilion with balconies, members' tiers, two turrets and the players' steps and gate, the manual
//         scoreboard (its career-average tiles roll), the two great gasholders, terraced streets, plane trees and
//         a hazy London skyline. The ball (three deliveries, with slow motion), flying bails, the knocked-back
//         stumps, a puff of dust where the ball pitches, the googly-versus-leg-break arrows, a bar chart of giant
//         bats, a cartoon duck, pigeons.
//  POST - a post office with a wall of brass PO boxes 9900-9999; box 9994's door opens; a writing ledge with a letter
//         addressed to the ABC.
//  HOME - old Bradman's sitting room: armchair, standard lamp, bookshelf, a bat on the wall, a garden window.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, uvBox } from "./city";
import { Bird } from "./animals";
import { T, OVAL, SX, SZ, POST, HOME, BEND, GUARD, GATE, CHART, BOARD, PATH, B_PITCH, ballAt, ballPos, stumpsAt, bradAt, setMood, hrand, seg, ease, eout, back, clamp, lerp, inT, type Mood } from "./story";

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
/** where the duck waddles, relative to Bradman walking off (beside him, on the camera's side) */
export const DUCK_OFF = new THREE.Vector3(0.62, 0, -0.2);
/** an ellipse-scaled point of the stands: radius r (base-circle metres), angle a (x = r sin a, z = r cos a) */
const ring = (r: number, a: number) => new THREE.Vector3(OVAL.cx + r * Math.sin(a) * SX, 0, OVAL.cz + r * Math.cos(a) * SZ);
/** the pavilion sector (no terraces): around a = PI */
const PAV_HALF = 0.45;
const inPav = (a: number) => Math.abs((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI) < PAV_HALF + 0.02;
const ROOFED: [number, number][] = [[1.95, 2.55], [3.73, 4.33]];
const roofed = (a: number) => ROOFED.some(([x, y]) => a >= x && a <= y);
const ROWS = 16, R0 = 73, TREAD = 0.85, RISE = 0.45;
/** the centre of the scoreboard's face (it stands above the back of the terraces) */
export const BOARD_Y = 13.6;

// ---------------- painted textures ----------------
/** mown outfield: two 5 m stripes per tile (stripes run along z, parallel to the pitch) */
const stripeTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#5e9a3c"; g.fillRect(0, 0, S / 2, S); g.fillStyle = "#74ad4c"; g.fillRect(S / 2, 0, S / 2, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(50,85,30,0.22)" : "rgba(190,215,120,0.2)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(40,80,25,0.35)" : "rgba(170,210,100,0.32)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); g.stroke(); }
  return tex(c);
};
/** the pitch: 3.05 m x 24 m around the middle (z -1.94 .. 22.06), worn ends, white creases */
const pitchTex = () => {
  const W = 128, H = 1024, [c, g] = canvas(W, H), r = rng(9), py = (z: number) => ((z + 1.94) * H) / 24, px = (x: number) => ((x + 1.525) * W) / 3.05;
  g.fillStyle = "#b9b67a"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) blob(g, r() * W, r() * H, 1, 6 + r() * 22, r() < 0.5 ? "rgba(140,130,80,0.35)" : "rgba(215,205,150,0.35)", "rgba(0,0,0,0)");
  for (const z0 of [0, BEND]) { // worn patches: the batsman's guard, the bowler's footmarks
    for (let i = 0; i < 40; i++) blob(g, px((r() - 0.5) * 1.6), py(z0 + (z0 ? -1 : 1) * (0.6 + r() * 1.8)), 1, 4 + r() * 10, "rgba(150,115,70,0.55)", "rgba(0,0,0,0)");
    blob(g, px(-0.35), py(z0 + (z0 ? -1.6 : 1.4)), 2, 16, "rgba(140,105,60,0.45)", "rgba(0,0,0,0)", 1, 2);
  }
  g.fillStyle = "rgba(90,120,50,0.35)"; g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
  g.fillStyle = "#f6f4ea";
  const line = (x0: number, z0: number, x1: number, z1: number) => { const a = px(x0), b = py(z0), cc = px(x1), d = py(z1); g.fillRect(Math.min(a, cc) - 1.5, Math.min(b, d) - 1.5, Math.abs(cc - a) + 3, Math.abs(d - b) + 3); };
  for (const [z0, s] of [[0, 1], [BEND, -1]] as const) {
    line(-1.32, z0, 1.32, z0);                              // bowling crease
    line(-1.525, z0 + s * 1.22, 1.525, z0 + s * 1.22);       // popping crease
    for (const x of [-1.32, 1.32]) line(x, z0 - s * 0.6, x, z0 + s * 1.22); // return creases
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** the boundary boards: white painted planks on posts (8 m x 1 m per tile) */
const fenceTex = () => {
  const W = 512, H = 64, [c, g] = canvas(W, H), r = rng(13);
  g.fillStyle = "#f1eee4"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 16) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y + 14, W, 2); }
  for (let x = 0; x < W; x += 128) { g.fillStyle = "#d8d4c8"; g.fillRect(x, 0, 8, H); g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(x + 8, 0, 2, H); }
  for (let i = 0; i < 20; i++) blob(g, r() * W, H - r() * 20, 1, 8 + r() * 16, "rgba(120,110,80,0.18)", "rgba(0,0,0,0)");
  return tex(c);
};
/** terraces: per profile segment (riser / concrete tread / wooden bench) along v; dirt noise along u */
const terraceTex = (nSeg: number, kinds: number[]) => {
  const W = 1024, H = nSeg * 8, [c, g] = canvas(W, H), r = rng(17);
  const col = ["#8c877c", "#a9a396", "#7a5a3c"];
  for (let k = 0; k < nSeg; k++) { g.fillStyle = col[kinds[k]]; g.fillRect(0, H - (k + 1) * 8, W, 8); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,30,20" : "255,250,230"},${0.05 + r() * 0.08})`; g.fillRect(r() * W, r() * H, 2 + r() * 40, 2 + r() * 4); }
  const t = tex(c); t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(24, 1); return t;
};
/** red brick with stone string courses and white-framed arched windows (the pavilion, 56 m x 13 m) */
const pavilionTex = () => {
  const W = 2048, H = 476, [c, g] = canvas(W, H), r = rng(23), m = W / 56;
  g.fillStyle = "#a4503a"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 3) for (let x = (y % 6) * 2; x < W; x += 10) { g.fillStyle = `rgba(${r() < 0.5 ? "60,20,10" : "220,140,110"},${0.08 + r() * 0.1})`; g.fillRect(x, y, 9, 2); }
  const course = (yM: number, h = 0.35) => { g.fillStyle = "#e6dcc4"; g.fillRect(0, H - (yM + h) * m, W, h * m); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, H - yM * m, W, 3); };
  course(4.2); course(8.4); course(12.5, 0.5);
  const win = (cx: number, y0: number, w: number, h: number) => {
    const X = cx * m, Y = H - y0 * m, Wp = w * m, Hp = h * m;
    g.fillStyle = "#f2eee2"; g.beginPath(); g.moveTo(X - Wp / 2 - 6, Y); g.lineTo(X - Wp / 2 - 6, Y - Hp + Wp / 2); g.arc(X, Y - Hp + Wp / 2, Wp / 2 + 6, Math.PI, 0); g.lineTo(X + Wp / 2 + 6, Y); g.fill();
    const gr = g.createLinearGradient(0, Y - Hp, 0, Y); gr.addColorStop(0, "#9fb7c8"); gr.addColorStop(0.5, "#3d4c58"); gr.addColorStop(1, "#2a3038");
    g.fillStyle = gr; g.beginPath(); g.moveTo(X - Wp / 2, Y); g.lineTo(X - Wp / 2, Y - Hp + Wp / 2); g.arc(X, Y - Hp + Wp / 2, Wp / 2, Math.PI, 0); g.lineTo(X + Wp / 2, Y); g.fill();
    g.fillStyle = "#f2eee2"; g.fillRect(X - 2, Y - Hp, 4, Hp); g.fillRect(X - Wp / 2, Y - Hp * 0.45, Wp, 4);
    g.fillStyle = "#d8ccb0"; g.fillRect(X - Wp / 2 - 10, Y, Wp + 20, 7);
  };
  for (let k = 0; k < 18; k++) { const x = 2 + k * 3.06; win(x, 0.9, 1.3, 2.6); win(x, 5.1, 1.3, 2.5); win(x, 9.2, 1.1, 2.2); }
  for (let i = 0; i < 40; i++) blob(g, r() * W, r() * H, 2, 20 + r() * 60, "rgba(50,20,10,0.08)", "rgba(0,0,0,0)");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a London terrace front, 12 m x 6 m: stock brick, sash windows, doors */
const houseTex = (base: string, seed: number) => {
  const W = 512, H = 256, [c, g] = canvas(W, H), r = rng(seed), m = W / 12;
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "50,30,20" : "240,220,190"},${0.06 + r() * 0.08})`; g.fillRect(r() * W, r() * H, 6, 2); }
  for (let k = 0; k < 4; k++) {
    const x = k * 3 * m;
    for (const y of [0.7, 3.6]) { g.fillStyle = "#efe8d8"; g.fillRect(x + 0.8 * m - 4, H - (y + 1.8) * m - 4, 1.1 * m + 8, 1.8 * m + 8); g.fillStyle = "#3a4450"; g.fillRect(x + 0.8 * m, H - (y + 1.8) * m, 1.1 * m, 1.8 * m); g.fillStyle = "rgba(200,220,235,0.35)"; g.fillRect(x + 0.8 * m, H - (y + 1.8) * m, 1.1 * m, 0.5 * m); g.fillStyle = "#efe8d8"; g.fillRect(x + 0.8 * m, H - (y + 0.95) * m, 1.1 * m, 4); }
    g.fillStyle = ["#2a3a5a", "#5a2a2a", "#2a4a3a", "#1e1e22"][(k + seed) % 4]; g.fillRect(x + 2.15 * m, H - 2.2 * m, 0.65 * m, 2.2 * m);
  }
  return tex(c);
};
/** a faint London skyline on the horizon: rooftops, chimneys, spires, domes and a clock tower */
const skylineTex = () => {
  const W = 4096, H = 256, [c, g] = canvas(W, H), r = rng(31);
  const layer = (col: string, base: number, amp: number, seed: number) => {
    const rr = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    let x = 0;
    while (x < W) { const w = 10 + rr() * 40, h = base + rr() * amp; g.lineTo(x, H - h); g.lineTo(x + w, H - h); if (rr() < 0.25) { g.lineTo(x + w, H - h - 6); g.lineTo(x + w + 3, H - h - 6); g.lineTo(x + w + 3, H - h); } x += w; }
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  layer("rgba(150,165,185,0.55)", 30, 34, 2);
  for (let i = 0; i < 9; i++) { // spires, a dome, a clock tower, power-station chimneys
    const x = r() * W, k = i % 4;
    g.fillStyle = "rgba(140,155,175,0.65)";
    if (k === 0) { g.beginPath(); g.moveTo(x - 6, H - 60); g.lineTo(x, H - 150 - r() * 30); g.lineTo(x + 6, H - 60); g.fill(); }
    else if (k === 1) { g.fillRect(x - 16, H - 90, 32, 40); g.beginPath(); g.arc(x, H - 90, 18, Math.PI, 0); g.fill(); g.fillRect(x - 2, H - 125, 4, 20); }
    else if (k === 2) { g.fillRect(x - 7, H - 160, 14, 110); g.beginPath(); g.moveTo(x - 8, H - 160); g.lineTo(x, H - 185); g.lineTo(x + 8, H - 160); g.fill(); }
    else { for (let q = 0; q < 2; q++) g.fillRect(x + q * 30, H - 140, 8, 90); }
  }
  layer("rgba(125,140,160,0.75)", 14, 22, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
};

// ---------------- the crowd: one instanced mesh of painted spectators (16 kinds x 5 poses) ----------------
type Spec = { coat?: string; dress?: string; hat: "trilby" | "cap" | "boater" | "lady" | "none" | "hanky"; hc?: string; hair?: string; skin: string; braces?: boolean };
const SPECS: Spec[] = [
  { coat: "#4e5560", hat: "trilby", hc: "#3a3a40", skin: "#f0c8a8" }, { coat: "#f1eee6", hat: "none", hair: "#3a2a1e", skin: "#f2c6a0", braces: true },
  { coat: "#6b5a48", hat: "cap", hc: "#5a4a3a", skin: "#e8b890" }, { coat: "#3e4a5e", hat: "trilby", hc: "#4a3a2a", skin: "#f4d0b0" },
  { coat: "#e9e4d8", hat: "boater", skin: "#f0c0a0" }, { coat: "#8a7a62", hat: "cap", hc: "#6a5a48", skin: "#f2caa8" },
  { dress: "#c0504a", hat: "lady", hc: "#2a3a5a", hair: "#6a4a2a", skin: "#f6d4b8" }, { coat: "#2f3a4e", hat: "none", hair: "#8a6a4a", skin: "#eec4a0" },
  { coat: "#5a6a5a", hat: "trilby", hc: "#2a2a2e", skin: "#e6b48c" }, { coat: "#f4f1ea", hat: "trilby", hc: "#6a6a6e", skin: "#f0c4a2", braces: true },
  { dress: "#5a86b8", hat: "none", hair: "#3a2a1e", skin: "#f6d0b0" }, { coat: "#7a6450", hat: "boater", skin: "#e8bc96" },
  { coat: "#454a52", hat: "cap", hc: "#3a3a3e", skin: "#f2c8a8" }, { dress: "#e2c25a", hat: "lady", hc: "#f2f0e8", hair: "#a07040", skin: "#f6d6bc" },
  { coat: "#3a3a40", hat: "none", hair: "#c8c8c8", skin: "#eec0a0" }, { coat: "#c9b38a", hat: "hanky", hair: "#5a4030", skin: "#f0b890", braces: true },
];
const CW = 128, CH = 256, NV = SPECS.length, NP = 5;
function crowdAtlas() {
  const [c, g] = canvas(CW * NV, CH * NP);
  g.lineJoin = "round"; g.lineCap = "round";
  for (let v = 0; v < NV; v++) for (let p = 0; p < NP; p++) { g.save(); g.translate(v * CW, p * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); spectator(g, SPECS[v], p); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** one spectator in a 128 x 256 cell (128 px per metre, feet at the bottom). Poses: 0 seated, 1 seated clapping,
 *  2 standing hands apart, 3 standing hands together, 4 standing cheering with both arms up (hat waved) */
function spectator(g: CanvasRenderingContext2D, s: Spec, pose: number) {
  const stand = pose >= 2, ol = (w = 3) => { g.strokeStyle = INKC; g.lineWidth = w; g.stroke(); };
  const coat = s.coat ?? s.dress!, dark = "#2e2a2a", sk = s.skin;
  const hip = stand ? 151 : 198, sh = stand ? 74 : 134, hy = stand ? 56 : 113;
  // legs
  if (stand) {
    for (const x of [52, 76]) { g.beginPath(); g.rect(x - 7, hip - 4, 14, 256 - hip - 4); g.fillStyle = s.dress ? sk : "#3e3a3a"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  } else {
    for (const x of [50, 78]) { g.beginPath(); g.rect(x - 8, hip + 2, 16, 48); g.fillStyle = s.dress ? sk : "#3e3a3a"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, hip + 2, 12, 9, 0, 0, 7); g.fillStyle = s.dress ? s.dress : "#45403e"; g.fill(); ol(2.5); g.beginPath(); g.ellipse(x, 250, 10, 5, 0, 0, 7); g.fillStyle = dark; g.fill(); ol(2); }
  }
  // torso (a dress flares to the knees)
  g.beginPath();
  if (s.dress && stand) { g.moveTo(44, sh + 6); g.lineTo(84, sh + 6); g.lineTo(96, hip + 40); g.lineTo(32, hip + 40); g.closePath(); }
  else g.roundRect(40, sh, 48, hip - sh + 6, 14);
  g.fillStyle = coat; g.fill(); ol();
  g.save(); g.clip(); g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(70, sh, 30, hip - sh + 50); g.restore();
  if (s.braces) { g.strokeStyle = "#5a3a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(52, sh + 2); g.lineTo(54, hip); g.moveTo(76, sh + 2); g.lineTo(74, hip); g.stroke(); }
  else if (!s.dress) { g.fillStyle = "#f2eee4"; g.beginPath(); g.moveTo(56, sh); g.lineTo(64, sh + 22); g.lineTo(72, sh); g.fill(); g.strokeStyle = "#7a2a2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(64, sh + 4); g.lineTo(64, sh + 22); g.stroke(); }
  // arms
  const arm = (x0: number, y0: number, x1: number, y1: number, ex: number, ey: number) => {
    g.strokeStyle = INKC; g.lineWidth = 12; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(ex, ey, x1, y1); g.stroke();
    g.strokeStyle = coat; g.lineWidth = 7.5; g.stroke();
    g.beginPath(); g.arc(x1, y1, 6, 0, 7); g.fillStyle = sk; g.fill(); ol(2.2);
  };
  const waved = pose === 4 && (s.hat === "trilby" || s.hat === "cap" || s.hat === "boater");
  if (pose === 0) { arm(44, sh + 8, 54, hip - 4, 36, sh + 40); arm(84, sh + 8, 74, hip - 4, 92, sh + 40); }
  else if (pose === 1) { arm(44, sh + 8, 61, sh + 24, 36, sh + 34); arm(84, sh + 8, 67, sh + 22, 92, sh + 34); }
  else if (pose === 2) { arm(44, sh + 8, 52, sh + 34, 34, sh + 40); arm(84, sh + 8, 78, sh + 32, 94, sh + 40); }
  else if (pose === 3) { arm(44, sh + 8, 61, sh + 30, 34, sh + 40); arm(84, sh + 8, 67, sh + 28, 94, sh + 40); }
  else { arm(44, sh + 8, 24, 16, 26, sh - 14); arm(84, sh + 8, 104, 18, 104, sh - 14); }
  // head
  g.beginPath(); g.ellipse(64, hy, 17, 19, 0, 0, 7); g.fillStyle = sk; g.fill(); ol();
  const hair = s.hair ?? "#4a3a2a";
  const hairCap = () => { g.beginPath(); g.ellipse(64, hy - 6, 18, 14, 0, Math.PI, 0); g.fillStyle = hair; g.fill(); ol(2.5); };
  g.fillStyle = INKC; g.beginPath(); g.arc(58, hy + 2, 2.2, 0, 7); g.arc(70, hy + 2, 2.2, 0, 7); g.fill();
  g.strokeStyle = INKC; g.lineWidth = 2;
  if (pose === 4) { g.beginPath(); g.ellipse(64, hy + 10, 5, 4, 0, 0, 7); g.fillStyle = "#5a1e28"; g.fill(); } else { g.beginPath(); g.moveTo(59, hy + 10); g.lineTo(69, hy + 10); g.stroke(); }
  const hat = (cx: number, cy: number) => {
    const hc = s.hc ?? "#3a3a40";
    if (s.hat === "trilby") { g.beginPath(); g.ellipse(cx, cy, 25, 6, 0, 0, 7); g.fillStyle = hc; g.fill(); ol(2.5); g.beginPath(); g.moveTo(cx - 15, cy); g.lineTo(cx - 13, cy - 17); g.quadraticCurveTo(cx, cy - 12, cx + 13, cy - 17); g.lineTo(cx + 15, cy); g.closePath(); g.fill(); ol(2.5); g.fillStyle = "#1e1e22"; g.fillRect(cx - 14, cy - 6, 28, 5); }
    else if (s.hat === "cap") { g.beginPath(); g.ellipse(cx, cy - 2, 19, 11, 0, Math.PI, 0); g.closePath(); g.fillStyle = hc; g.fill(); ol(2.5); g.beginPath(); g.ellipse(cx + 3, cy, 17, 5, 0, 0, Math.PI); g.fill(); ol(2); }
    else if (s.hat === "boater") { g.beginPath(); g.ellipse(cx, cy, 27, 6, 0, 0, 7); g.fillStyle = "#ead696"; g.fill(); ol(2.5); g.beginPath(); g.rect(cx - 16, cy - 12, 32, 12); g.fill(); ol(2.5); g.fillStyle = "#1e2a4a"; g.fillRect(cx - 16, cy - 6, 32, 5); }
    else if (s.hat === "lady") { g.beginPath(); g.ellipse(cx + 2, cy - 2, 20, 9, -0.2, 0, 7); g.fillStyle = hc; g.fill(); ol(2.5); g.beginPath(); g.arc(cx + 14, cy - 6, 5, 0, 7); g.fillStyle = "#e06a6a"; g.fill(); ol(1.5); }
    else if (s.hat === "hanky") { g.beginPath(); g.ellipse(cx, cy, 19, 12, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#f6f4ee"; g.fill(); ol(2.5); for (const k of [-17, 17]) { g.beginPath(); g.arc(cx + k, cy - 1, 4, 0, 7); g.fill(); ol(1.5); } }
  };
  if (s.dress && s.hat === "none") { g.beginPath(); g.ellipse(64, hy - 2, 21, 19, 0, Math.PI * 0.95, Math.PI * 2.05); g.fillStyle = hair; g.fill(); ol(2.5); }
  else if (s.hat === "none" || waved) hairCap();
  else { if (s.hat === "lady") hairCap(); hat(64, hy - 10); }
  if (waved) { g.save(); g.translate(104, 10); g.rotate(0.3); hat(0, 0); g.restore(); }
}
type Seat = { x: number; y: number; z: number; a: number; v: number; ph: number; rise: number; k: string; sc: number; cheer: boolean };

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null; sunI: number };
const MOODS: Record<Mood, MoodP> = {
  oval: { top: "#3f86d8", hor: "#eadfcc", fog: "#d9d6cc", sun: [0.42, 0.44, 0.79], sunCol: "#ffe0b0", lit: [1.74, 1.58, 1.34], shade: [0.5, 0.52, 0.68], lift: [0.07, 0.07, 0.09], sat: 1.06, char: [1, 0.96, 0.9], glow: 0.9, near: 220, far: 1700, bg: null, sunI: 2.9 },
  post: { top: "#2a2620", hor: "#3a3228", fog: "#2e2820", sun: [-0.5, 0.7, 0.5], sunCol: "#fff0d8", lit: [1.62, 1.5, 1.3], shade: [0.46, 0.44, 0.48], lift: [0.07, 0.06, 0.06], sat: 1.04, char: [1, 0.97, 0.92], glow: 0, near: 30, far: 90, bg: "#2e2820", sunI: 1.1 },
  home: { top: "#2a2018", hor: "#3a2c20", fog: "#2a2018", sun: [0.6, 0.55, 0.6], sunCol: "#ffe4b8", lit: [1.66, 1.48, 1.22], shade: [0.46, 0.4, 0.42], lift: [0.07, 0.05, 0.05], sat: 1.04, char: [1, 0.95, 0.88], glow: 0, near: 30, far: 90, bg: "#2a1f17", sunI: 1.3 },
};

/** a London plane tree: grey-green mottled trunk, a few big clumps */
function plane(sol: Solids, x: number, z: number, h: number, r: () => number) {
  sol.cyl(0.18 * h / 12, 0.32 * h / 12, h * 0.5, "#8a8a78", x, h * 0.25, z, 7);
  for (let k = 0; k < 4; k++) sol.ball(h * (0.2 + r() * 0.08), ["#4f7a3a", "#5c8a40", "#466e34", "#6a9446"][k], x + (r() - 0.5) * h * 0.35, h * (0.62 + r() * 0.2), z + (r() - 0.5) * h * 0.35, 1, 0.8);
}
/** a gasholder: the bell inside, a ring of columns, ring girders and the diagonal lattice */
function gasholder(sol: Solids, x: number, z: number, R: number, H: number, bellK: number) {
  const n = 24, col = "#55606a", bell = "#74807c";
  sol.cyl(R * 0.94, R * 0.94, H * bellK, bell, x, H * bellK / 2, z, 48);
  sol.cyl(R * 0.9, R * 0.94, 1.2, "#68746f", x, H * bellK + 0.6, z, 48);
  for (let k = 0; k < 6; k++) sol.cyl(R * 0.945, R * 0.945, 0.35, "#5f6a66", x, (H * bellK * (k + 0.5)) / 6, z, 48);
  const tiers = 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, cx = x + Math.sin(a) * R, cz = z + Math.cos(a) * R;
    sol.cyl(0.42, 0.55, H, col, cx, H / 2, cz, 6);
    const a2 = ((i + 1) / n) * Math.PI * 2, nx = x + Math.sin(a2) * R, nz = z + Math.cos(a2) * R, len = Math.hypot(nx - cx, nz - cz), yaw = Math.atan2(nx - cx, nz - cz);
    for (let tq = 1; tq <= tiers; tq++) {
      const y = (H * tq) / tiers;
      sol.add(new THREE.BoxGeometry(0.5, 0.9, len), col, (cx + nx) / 2, y - 0.45, (cz + nz) / 2, yaw);
      for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.18, Math.hypot(len, H / tiers), 0.18); g.rotateX(s * Math.atan2(len, H / tiers)); sol.add(g, col, (cx + nx) / 2, y - H / tiers / 2, (cz + nz) / 2, yaw); }
    }
  }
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
  if (sticker) { const st = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, w * 1.2), lam({ map: sticker })); st.position.set(0, bl * 0.8, d * 0.1 + d * 0.276); g.add(st); }
  shadows(g); return g;
}
const labelTex = (lines: [string, number, string][], w = 512, h = 256, bg = "#f4efe0", ink = "#1e2a22", border = true) => {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); }
  g.textAlign = "center";
  let y = 0; const tot = lines.reduce((a, [, s]) => a + s * 1.2, 0); y = (h - tot) / 2;
  for (const [s, size, col] of lines) { g.fillStyle = col || ink; g.font = `900 ${size}px "Inter Display", Inter, Arial Black, sans-serif`; y += size; g.fillText(s, w / 2, y - size * 0.1); y += size * 0.2; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { oval: new THREE.Group(), post: new THREE.Group(), home: new THREE.Group() };
  // the match
  stumps: THREE.Group[] = []; bails: THREE.Mesh[] = []; ball!: THREE.Group; ghosts: THREE.Mesh[] = []; puffs: THREE.Sprite[] = [];
  arrows!: THREE.Group; arrowLeg!: THREE.Mesh; arrowGoog!: THREE.Mesh; chart!: THREE.Group; chartBats: { g: THREE.Group; t0: number; h: number }[] = [];
  duck!: THREE.Group; duckParts: Record<string, THREE.Object3D> = {};
  boardCv!: HTMLCanvasElement; boardTex!: THREE.CanvasTexture; boardKey = "";
  crowd!: THREE.InstancedMesh; seats: Seat[] = []; cellAttr!: THREE.InstancedBufferAttribute;
  birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  flag!: THREE.Mesh; skyline!: THREE.Mesh;
  // the post office
  boxDoor!: THREE.Group; boxLight!: THREE.PointLight; plateCv!: HTMLCanvasElement; plateTex!: THREE.CanvasTexture; plateKey = "";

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
    this.buildOval(this.sets.oval); this.buildPost(this.sets.post); this.buildHome(this.sets.home);
  }

  // ======================= THE OVAL, 1948 =======================
  buildOval(G: THREE.Group) {
    const sol = new Solids(), r = rng(11);
    // ground: London streets beyond, the grass inside the stands (stripes centred on the pitch), the pitch
    const city = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), lam({ color: "#8a8478" })); city.rotation.x = -Math.PI / 2; city.position.y = -0.05; city.receiveShadow = true; G.add(city);
    const st = stripeTex(); st.repeat.set(16, 16); st.offset.set(0.25, 0);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(80, 96), lam({ map: st })); grass.rotation.x = -Math.PI / 2; grass.scale.set(SX, SZ, 1); grass.position.set(OVAL.cx, 0, OVAL.cz); grass.receiveShadow = true; G.add(grass);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 24), lam({ map: pitchTex() })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, 10.06); pitch.receiveShadow = true; G.add(pitch);
    // the boundary boards, with a gap at the pavilion gate
    {
      const ft = fenceTex(), pts: number[] = [], uvs: number[] = [], idx: number[] = [];
      const N = 720, H = 0.85; let u = 0, prev: THREE.Vector3 | null = null, n = 0;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2, p = ring(70, a);
        if (prev) u += p.distanceTo(prev) / 8; prev = p;
        const gap = Math.abs(p.x - GATE.x) < 1.6 && p.z < 0;
        pts.push(p.x, 0, p.z, p.x, H, p.z); uvs.push(u, 0, u, 1);
        if (i > 0 && !gap) idx.push(n - 2, n, n - 1, n - 1, n, n + 1);
        n += 2;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, lam({ map: ft, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true; G.add(m);
    }
    // the terraces: a stepped lathe all round but the pavilion's sector, squashed to the oval
    const rb = R0 + ROWS * TREAD;
    {
      const prof: THREE.Vector2[] = [new THREE.Vector2(R0 - 0.01, 0)], kinds: number[] = [];
      for (let i = 0; i < ROWS; i++) {
        const r0 = R0 + i * TREAD, y1 = (i + 1) * RISE;
        prof.push(new THREE.Vector2(r0, y1)); kinds.push(0);
        prof.push(new THREE.Vector2(r0 + 0.55, y1)); kinds.push(1);
        prof.push(new THREE.Vector2(r0 + TREAD, y1)); kinds.push(2);
      }
      prof.push(new THREE.Vector2(rb, ROWS * RISE + 1.4)); kinds.push(0);
      prof.push(new THREE.Vector2(rb + 0.6, ROWS * RISE + 1.4)); kinds.push(1);
      prof.push(new THREE.Vector2(rb + 0.6, 0)); kinds.push(0);
      const lg = new THREE.LatheGeometry(prof, 240, Math.PI + PAV_HALF, Math.PI * 2 - 2 * PAV_HALF);
      const m = new THREE.Mesh(lg, lam({ map: terraceTex(prof.length - 1, kinds), side: THREE.DoubleSide })); m.scale.set(SX, 1, SZ); m.position.set(OVAL.cx, 0, OVAL.cz); m.receiveShadow = true; m.castShadow = true; G.add(m);
      // the stand roofs: a sloping canopy on cast-iron columns over the upper rows
      for (const [a0, a1] of ROOFED) {
        const n = 40, rf = (rr: number, y: number) => { const v: number[] = []; for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n, p = ring(rr, a); v.push(p.x, y, p.z); } return v; };
        const front = rf(R0 + 3.2, 10.2), backV = rf(rb + 0.6, 11.6), pos: number[] = [], idx: number[] = [];
        for (let k = 0; k <= n; k++) pos.push(front[k * 3], front[k * 3 + 1], front[k * 3 + 2], backV[k * 3], backV[k * 3 + 1], backV[k * 3 + 2]);
        for (let k = 0; k < n; k++) idx.push(2 * k, 2 * k + 2, 2 * k + 1, 2 * k + 1, 2 * k + 2, 2 * k + 3);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const roof = new THREE.Mesh(g, lam({ color: "#5a6460", side: THREE.DoubleSide })); roof.castShadow = true; roof.receiveShadow = true; G.add(roof);
        for (let k = 0; k <= 8; k++) { const a = a0 + ((a1 - a0) * k) / 8, p = ring(R0 + 3.2, a), y0 = 4 * RISE; sol.cyl(0.12, 0.14, 10.2 - y0, "#e8e2cc", p.x, y0 + (10.2 - y0) / 2, p.z, 8); }
        for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * (k + 0.5)) / n, p = ring(R0 + 3.15, a); sol.box(((a1 - a0) / n) * 78, 0.6, 0.12, k % 2 ? "#2f5a3a" : "#e8e2cc", p.x, 9.9, p.z, a + Math.PI / 2); }
      }
      // gangways: radial white steps every so often
      for (let a = 0; a < Math.PI * 2; a += 0.21) { if (inPav(a) || inPav(a + 0.04)) continue; for (let i = 0; i < ROWS; i++) { const p = ring(R0 + i * TREAD + 0.4, a); sol.box(0.9, 0.05, 0.9, "#cfc8b6", p.x, (i + 1) * RISE + 0.02, p.z, a); } }
    }
    // the sightscreen behind the bowler's arm at the far end
    { const p = ring(70.8, 0); for (let k = -1; k <= 1; k++) sol.box(3.2, 4.4, 0.25, "#f4f2ea", p.x + k * 3.25, 2.4, p.z + 1.2); for (let k = -2; k <= 2; k++) sol.cyl(0.25, 0.25, 0.2, "#3a3a3a", p.x + k * 2.4, 0.15, p.z + 1.2); }
    // ---------------- the pavilion ----------------
    {
      const PZ = -71.5, pv = pavilionTex(), brick = lam({ color: "#a4503a" });
      const body = new THREE.Mesh(new THREE.BoxGeometry(56, 13, 16), [brick, brick, lam({ color: "#5a5a5e" }), brick, lam({ map: pv }), brick]);
      body.position.set(0, 6.5, PZ - 8); shadows(body); G.add(body);
      // slate roof (two sloping planes) and chimneys
      for (const s of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(56.6, 0.3, 9.6), lam({ color: "#4a4e56" })); rf.rotation.x = s * 0.55; rf.position.set(0, 15.2, PZ - 8 + s * 4.0); shadows(rf); G.add(rf); }
      for (const x of [-18, -6, 6, 18]) { sol.box(1.2, 3.2, 1.2, "#9a4a36", x, 17, PZ - 8); sol.cyl(0.2, 0.22, 0.6, "#b0603a", x - 0.3, 18.9, PZ - 8, 6); sol.cyl(0.2, 0.22, 0.6, "#b0603a", x + 0.3, 18.9, PZ - 8, 6); }
      // the turrets with lead pyramid roofs and cupolas; a flag
      const twt = pv.clone(); twt.needsUpdate = true; twt.wrapS = twt.wrapT = THREE.RepeatWrapping;
      for (const s of [-1, 1]) {
        const tw = new THREE.Mesh(uvBox(8, 21, 8, 8, 10), lam({ map: twt }));
        tw.position.set(s * 26, 10.5, PZ - 4); shadows(tw); G.add(tw);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(6.4, 6, 4), lam({ color: "#5f7470" })); cap.rotation.y = Math.PI / 4; cap.position.set(s * 26, 24, PZ - 4); shadows(cap); G.add(cap);
        sol.box(8.4, 0.6, 8.4, "#e6dcc4", s * 26, 21.2, PZ - 4);
        sol.cyl(0.9, 1.0, 1.8, "#e6dcc4", s * 26, 27.6, PZ - 4, 8); sol.add(new THREE.ConeGeometry(1.2, 1.6, 8), "#5f7470", s * 26, 29.3, PZ - 4);
      }
      sol.cyl(0.08, 0.08, 7, "#e8e8e8", 26, 33.4, PZ - 4, 6);
      this.flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6, 8, 2), lam({ color: "#f2efe4", side: THREE.DoubleSide })); this.flag.position.set(27.35, 36, PZ - 4); this.flag.castShadow = true; G.add(this.flag);
      // the centre: two balconies with white railings under a canopy, and the members' tiers down to the field
      for (const y of [4.6, 8.8]) {
        sol.box(26, 0.35, 3.0, "#e6dcc4", 0, y, PZ + 1.5);
        sol.box(26, 0.12, 0.12, "#f4f2ea", 0, y + 1.05, PZ + 2.95);
        for (let x = -12.8; x <= 12.8; x += 0.4) sol.box(0.06, 1.0, 0.06, "#f4f2ea", x, y + 0.6, PZ + 2.95);
        for (const x of [-13, -6.5, 0, 6.5, 13]) sol.cyl(0.16, 0.18, 4.2, "#f4f2ea", x, y - 2.1 + 0.2, PZ + 2.85, 8);
      }
      const can = new THREE.Mesh(new THREE.BoxGeometry(27, 0.25, 4.2), lam({ color: "#3e5a4a" })); can.rotation.x = 0.16; can.position.set(0, 12.6, PZ + 1.2); shadows(can); G.add(can);
      for (const x of [-13, -6.5, 0, 6.5, 13]) sol.cyl(0.14, 0.16, 2.8, "#f4f2ea", x, 11.2, PZ + 2.85, 8);
      // members' tiers: six wooden steps from the boundary up to the pavilion, split by the players' steps
      for (let k = 0; k < 6; k++) {
        const z = -64.6 - k * 1.05, y = 0.3 + k * 0.42;
        for (const s of [-1, 1]) { sol.box(25.5, y, 1.05, k % 2 ? "#cfc6b0" : "#c4bba4", s * 14.6, y / 2, z); sol.box(25.5, 0.1, 0.4, "#6a4a32", s * 14.6, y + 0.3, z + 0.1); }
        sol.box(3.4, Math.max(0.05, y - 0.21), 1.05, k % 2 ? "#a8a090" : "#b4ac9c", 0, Math.max(0.05, y - 0.21) / 2, z);
      }
      for (const s of [-1, 1]) {
        const rail = new THREE.CylinderGeometry(0.035, 0.035, 6.9, 6); rail.rotateX(Math.PI / 2 + Math.atan2(2.1, 6.3)); sol.add(rail, "#f4f2ea", s * 1.75, 1.95, -67.4);
        for (let k = 0; k < 6; k++) { const z = -64.6 - k * 1.05, y = 0.3 + k * 0.42 - 0.21; sol.cyl(0.03, 0.03, 0.9, "#f4f2ea", s * 1.75, y + 0.45, z, 6); }
      }
      // the open gate: two white leaves swung out onto the field
      for (const s of [-1, 1]) { const gl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 1.5), lam({ color: "#f1eee4" })); gl.position.set(s * 1.65, 0.43, -63.9 + 0.8); shadows(gl); G.add(gl); }
      // fill walls between the pavilion and the terraces' ends
      for (const s of [-1, 1]) sol.box(3, 9, 22, "#8e4a36", s * 30.5, 4.5, -72);
    }
    // ---------------- the scoreboard ----------------
    {
      const B = BOARD, gb = new THREE.Group(); gb.position.set(B.x, 0, B.z); gb.rotation.y = B.yaw; G.add(gb);
      [this.boardCv] = canvas(768, 1024); this.boardTex = new THREE.CanvasTexture(this.boardCv); this.boardTex.colorSpace = THREE.SRGBColorSpace; this.boardTex.anisotropy = 8;
      const BY = BOARD_Y;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 9.6), lam({ map: this.boardTex })); face.position.set(0, BY, 0.42); gb.add(face);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(7.9, 10.3, 0.8), lam({ color: "#3a4a3e" })); frame.position.set(0, BY, 0); gb.add(frame);
      const roofB = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.4, 2.2), lam({ color: "#4a4e56" })); roofB.position.set(0, BY + 5.35, 0.25); roofB.rotation.x = -0.12; gb.add(roofB);
      const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, BY - 5.1, 3), lam({ color: "#8e4a36" })); base.position.set(0, (BY - 5.1) / 2, -1); gb.add(base);
      for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, BY + 5.4, 0.5), lam({ color: "#2e3a32" })); post.position.set(s * 4.1, (BY + 5.4) / 2, 0.1); gb.add(post); }
      shadows(gb); this.drawBoard(0);
    }
    // ---------------- the gasholders, south London, the skyline ----------------
    gasholder(sol, -95, -125, 31, 46, 0.72);
    gasholder(sol, -38, -168, 22, 36, 0.55);
    {
      const htex = [houseTex("#b8966a", 3), houseTex("#a06a50", 4), houseTex("#c4aa82", 5)].map((t) => lam({ map: t }));
      const roofs = new Solids();
      let n = 0;
      for (let ring_ = 0; ring_ < 5; ring_++) {
        const rr = 112 + ring_ * 34;
        for (let a = 0; a < Math.PI * 2; a += 0.12 + 0.02 * ring_) {
          const x = OVAL.cx + Math.sin(a) * rr * 1.05, z = OVAL.cz + Math.cos(a) * rr * 1.1;
          if (Math.hypot(x + 95, z + 125) < 46 || Math.hypot(x + 38, z + 168) < 34) continue;
          if (r() < 0.15) { plane(roofs, x, z, 12 + r() * 6, r); continue; }
          const L = 22 + r() * 22, h = 8 + Math.floor(r() * 2) * 3, yaw = a + Math.PI / 2;
          const m = new THREE.Mesh(uvBox(L, h, 9, 12, 6), htex[n++ % 3]); m.position.set(x, h / 2, z); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; G.add(m);
          const rg = new THREE.CylinderGeometry(0.01, 5.2, 3, 4, 1); rg.rotateY(Math.PI / 4); rg.scale(L / 7.4, 1, 1); roofs.add(rg, "#5a5c64", x, h + 1.5, z, yaw);
          for (let k = -L / 2 + 3; k < L / 2; k += 6) { const cx = x + Math.cos(yaw) * k, cz = z - Math.sin(yaw) * k; roofs.box(0.9, 1.6, 0.9, "#8a5040", cx, h + 2.2, cz, yaw); }
        }
      }
      // plane trees round the outside of the ground
      for (let a = 0; a < Math.PI * 2; a += 0.09) { if (inPav(a)) continue; const p = ring(96 + r() * 6, a); plane(roofs, p.x, p.z, 11 + r() * 6, r); }
      const rm = roofs.mesh(); shadows(rm); G.add(rm);
      // a church spire and a power station's chimneys nearer by
      sol.box(6, 18, 6, "#c8b898", 150, 9, -60); sol.add(new THREE.ConeGeometry(3.4, 22, 8), "#9a9a92", 150, 29, -60);
      sol.box(40, 22, 24, "#8a6a58", -230, 11, 140); for (const k of [-1, 1]) sol.cyl(2.6, 3.4, 52, "#b8a890", -230 + k * 15, 26, 140, 12);
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(1400, 1400, 170, 64, 1, true), basic({ map: skylineTex(), transparent: true, side: THREE.BackSide, depthWrite: false }));
      sk.position.y = 80; sk.layers.set(NOINK); sk.renderOrder = -4; G.add(sk); this.skyline = sk;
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
    for (let k = 0; k < 7; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), basic({ color: "#ffb0a0", transparent: true, opacity: 0.35 * (1 - k / 7), depthWrite: false })); gm.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    for (let k = 0; k < 12; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: "#d8c8a0", transparent: true, opacity: 0.5, depthWrite: false })); s.layers.set(NOINK); G.add(s); this.puffs.push(s); }
    // ---------------- the googly vs the leg-break, drawn on the pitch ----------------
    {
      this.arrows = new THREE.Group(); G.add(this.arrows);
      const strip = (pts: THREE.Vector3[], w: number, col: string, dashed: boolean) => {
        const pos: number[] = [], idx: number[] = [], uv: number[] = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
          const p = pts[i]; pos.push(p.x + n.x * w, 0.02, p.z + n.z * w, p.x - n.x * w, 0.02, p.z - n.z * w); uv.push(i / (pts.length - 1), 0, i / (pts.length - 1), 1);
          if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
        }
        const L = pts[pts.length - 1], d = L.clone().sub(pts[pts.length - 2]).normalize(), n = new THREE.Vector3(-d.z, 0, d.x), k = pos.length / 3;
        pos.push(L.x + n.x * w * 2.6, 0.02, L.z + n.z * w * 2.6, L.x - n.x * w * 2.6, 0.02, L.z - n.z * w * 2.6, L.x + d.x * w * 4, 0.02, L.z + d.z * w * 4); uv.push(0.99, 0.5, 0.99, 0.5, 0.99, 0.5);
        idx.push(k, k + 2, k + 1);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const [c, gg] = canvas(256, 8); gg.fillStyle = col; if (dashed) { for (let x = 0; x < 236; x += 32) gg.fillRect(x, 0, 20, 8); gg.fillRect(236, 0, 20, 8); } else gg.fillRect(0, 0, 256, 8);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(g, basic({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.layers.set(NOINK); m.renderOrder = 2; return m;
      };
      const P0 = PATH.PITCH_G, curve = (ex: number, ez: number, k: number) => [...Array(24)].map((_, i) => { const s = i / 23; return new THREE.Vector3(P0.x + (ex - P0.x) * Math.pow(s, k), 0, lerp(P0.z, ez, s)); });
      const flight = [...Array(16)].map((_, i) => { const s = i / 15; return new THREE.Vector3(lerp(PATH.REL.x, P0.x, s) + 0.08 * Math.sin(Math.PI * s), 0, lerp(13.5, P0.z, s)); });
      this.arrows.add(strip(flight, 0.035, "rgba(255,255,255,0.55)", false));
      this.arrowLeg = strip(curve(0.95, -0.3, 1.6), 0.05, "#ffffff", true);
      this.arrowGoog = strip(curve(0.0, 0.05, 1.5), 0.06, "#ffd84a", false);
      this.arrows.add(this.arrowLeg, this.arrowGoog);
    }
    // ---------------- the bar chart of giant bats ----------------
    {
      this.chart = new THREE.Group(); G.add(this.chart);
      const greats = [5.0, 5.4, 4.7, 5.2];
      greats.forEach((h, i) => { const b = giantBat(h, 1.0, null); b.position.set(CHART.x - 4.2 + i * 1.4, 0, CHART.z); this.chart.add(b); this.chartBats.push({ g: b, t0: T.avg50 - 0.05 + i * 0.16, h }); });
      const st2 = labelTex([["DON", 64, ""], ["BRADMAN", 64, ""]], 256, 384, "#1f4d2b", "#f4e6b0");
      const bb = giantBat(10.14, 1.3, st2); bb.position.set(CHART.x + 2.2, 0, CHART.z); this.chart.add(bb); this.chartBats.push({ g: bb, t0: T.over - 0.35, h: 10.14 });
      const lab = (text: [string, number, string][], x: number, w: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.32), lam({ map: labelTex(text, 512, 164) })); m.position.set(x, 0.34, CHART.z + 1.0); m.rotation.x = -0.5; this.chart.add(m); };
      lab([["OTHER GREATS", 58, ""]], CHART.x - 2.1, 3.4); lab([["BRADMAN", 80, "#1f4d2b"]], CHART.x + 2.2, 2.2);
    }
    // ---------------- the duck ----------------
    {
      const d = new THREE.Group(), body = lam({ color: "#f6f3ea" }), orange = lam({ color: "#f0962a" }), ink = lam({ color: "#1e1a22" });
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), body); torso.scale.set(0.95, 0.78, 1.2); torso.position.y = 0.2; d.add(torso);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 10), body); tail.rotation.x = -2.2; tail.position.set(0, 0.3, -0.24); d.add(tail);
      const head = new THREE.Group(); head.position.set(0, 0.43, 0.13); d.add(head);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12), body));
      const bill = new THREE.Group(); bill.position.set(0, -0.01, 0.1); head.add(bill);
      const up = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), orange); up.scale.set(1, 0.35, 1.3); up.position.z = 0.05; bill.add(up);
      const lo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), orange); lo.scale.set(0.95, 0.3, 1.2); lo.position.z = 0.05; bill.add(lo);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), lam({ color: "#ffffff" })); e.position.set(s * 0.055, 0.04, 0.085); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), ink); p.position.set(s * 0.058, 0.04, 0.11); head.add(p); }
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), body); w.scale.set(0.35, 0.65, 1); w.position.set(s * 0.18, 0.22, -0.02); w.name = s < 0 ? "wingL" : "wingR"; d.add(w); this.duckParts[w.name] = w; }
      for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.08, 0.06, 0.02); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), orange); f.add(leg); const ft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.11), orange); ft.position.set(0, -0.04, 0.04); f.add(ft); f.name = s < 0 ? "footL" : "footR"; d.add(f); this.duckParts[f.name] = f; }
      this.duckParts.head = head; this.duckParts.lo = lo; this.duckParts.torso = torso;
      shadows(d); this.duck = d; G.add(d);
    }
    // ---------------- the crowd ----------------
    this.buildCrowd(G);
    // pigeons wheeling over the ground
    for (let i = 0; i < 14; i++) { const b = new Bird("pigeon", i + 3); b.root.scale.setScalar(1.6); G.add(b.root); this.birds.push({ b, cx: -10 + (i % 3) * 8, cz: -10 + (i % 4) * 6, R: 18 + (i % 5) * 4, h: 20 + (i % 4) * 3, w: 0.32 + (i % 3) * 0.04 }); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }

  buildCrowd(G: THREE.Group) {
    const r = rng(77), seats: Seat[] = [];
    const add = (x: number, y: number, z: number, a: number, k: string) => seats.push({ x, y, z, a, k, v: Math.floor(r() * NV), ph: r(), rise: r(), sc: 0.92 + r() * 0.14, cheer: r() < 0.3 });
    // on the grass behind the boards
    for (const rr of [70.9, 71.75]) { const step = 0.74 / rr; for (let a = 0; a < Math.PI * 2; a += step * (0.85 + r() * 0.3)) { if (inPav(a)) continue; const p = ring(rr + (r() - 0.5) * 0.2, a); add(p.x, 0, p.z, a, "grass"); } }
    // the terraces
    for (let i = 0; i < ROWS; i++) {
      const rr = R0 + i * TREAD + 0.58, step = 0.62 / rr;
      for (let a = 0; a < Math.PI * 2; a += step * (0.9 + r() * 0.25)) { if (inPav(a) || r() < 0.04) continue; const p = ring(rr, a); add(p.x, (i + 1) * RISE, p.z, a, roofed(a) && i > 3 ? "roof" : "stand"); }
    }
    // the members' tiers and the pavilion balconies
    for (let k = 0; k < 6; k++) { const z = -64.6 - k * 1.05 - 0.1, y = 0.3 + k * 0.42 + 0.05; for (let x = -27; x <= 27; x += 0.68 + r() * 0.12) { if (Math.abs(x) < 2.1) continue; add(x, y, z, Math.PI, "mem"); } }
    for (const y of [4.78, 8.98]) for (const dz of [0, 1.0]) for (let x = -12.4; x <= 12.4; x += 0.66 + r() * 0.1) add(x, y, -71.5 + 2.4 - dz, Math.PI, "mem");
    this.seats = seats;
    const N = seats.length, geo = new THREE.PlaneGeometry(1.0, 2.0); geo.translate(0, 1.0, 0);
    const mat = new THREE.MeshBasicMaterial({ map: crowdAtlas(), alphaTest: 0.5, side: THREE.DoubleSide });
    const cell = new THREE.Vector2(1 / NV, 1 / NP);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCell = { value: cell };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aCell; uniform vec2 uCell;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv * uCell + aCell;\n#endif");
    };
    this.crowd = new THREE.InstancedMesh(geo, mat, N);
    this.cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.cellAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aCell", this.cellAttr);
    const col = new THREE.Color();
    for (let i = 0; i < N; i++) { const s = seats[i], k = s.k === "roof" ? 0.66 : s.k === "mem" && s.y > 4 ? 0.78 : 0.9 + 0.1 * hrand(i, 3); col.setRGB(k, k * 0.99, k * 0.97); this.crowd.setColorAt(i, col); }
    this.crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.crowd.layers.set(NOINK); this.crowd.frustumCulled = false;
    G.add(this.crowd);
  }
  /** each spectator's pose now: sitting, clapping, rising in a wave, cheering, frozen in the silence */
  crowdPose(i: number, t: number): number {
    const s = this.seats[i], clap = (rate: number, a: number, b: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? a : b);
    const walkOut = inT(t, 7.6, 12.4), rise = T.crowd + 0.05 + 0.55 * (0.5 + 0.5 * Math.sin(s.a)) + 0.5 * s.rise;
    if (inT(t, T.crowd - 0.2, T.first)) { if (t < rise) return 0; return s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : clap(7.5, 2, 3); }
    if (walkOut) return s.k === "mem" ? clap(7, 2, 3) : clap(7, 0, 1);
    if (inT(t, 36.55, T.australia)) return t < 36.75 + 0.2 * s.rise ? clap(6, 0, 1) : 0;
    if (t >= T.australia) { const up = T.australia + 0.3 + 0.9 * s.rise; if (t < up) return 0; return s.cheer && s.k !== "mem" ? (Math.floor(t * 2.5 + s.ph * 5) % 3 ? 3 : 4) : clap(6.5, 2, 3); }
    return Math.sin(t * 0.7 + s.ph * 40) > 0.985 ? 1 : 0;
  }
  updateCrowd(t: number, cam: THREE.Camera) {
    const N = this.seats.length, te = this.crowd.instanceMatrix.array as Float32Array, cells = this.cellAttr.array as Float32Array, cp = cam.position;
    for (let i = 0; i < N; i++) {
      const s = this.seats[i], yaw = Math.atan2(cp.x - s.x, cp.z - s.z), c = Math.cos(yaw), sn = Math.sin(yaw), k = s.sc, o = i * 16;
      const pose = this.crowdPose(i, t), bob = pose >= 2 ? 0.03 * Math.sin(t * 9 + s.ph * 20) : 0;
      te[o] = c * k; te[o + 1] = 0; te[o + 2] = -sn * k; te[o + 3] = 0; te[o + 4] = 0; te[o + 5] = k; te[o + 6] = 0; te[o + 7] = 0;
      te[o + 8] = sn * k; te[o + 9] = 0; te[o + 10] = c * k; te[o + 11] = 0; te[o + 12] = s.x; te[o + 13] = s.y + bob; te[o + 14] = s.z; te[o + 15] = 1;
      cells[i * 2] = s.v / NV; cells[i * 2 + 1] = 1 - (pose + 1) / NP;
    }
    this.crowd.instanceMatrix.needsUpdate = true; this.cellAttr.needsUpdate = true;
  }

  /** the scoreboard: the batsman, his runs and how out, and his career-average tiles (rolling at the story's beats) */
  boardState(t: number) {
    let to = "101.39", roll = [0, 0, 0, 0, 0, 0], note = "", noteCol = "#ffd84a", gold = false;
    const from = "101.39", R = (a: number) => ease(seg(t, a, a + 0.32));
    if (inT(t, T.fourMore - 0.1, 23)) { note = "+ 4 RUNS"; if (t > T.exactly) { to = "100.00"; gold = true; roll = [0, 1, 2, 3, 4, 5].map((i) => R(T.exactly + 0.05 + i * 0.09)); } }
    if (t > T.career - 0.5) { to = " 99.94"; roll = [R(T.n99), R(T.n99 + 0.06), R(T.n99 + 0.12), 0, R(T.n9), R(T.n4)]; if (t > T.n4 + 0.3) { note = "FINAL"; noteCol = "#ff8a6a"; gold = true; } }
    return { from, to, roll, note, noteCol, gold, out: t > 36.6 };
  }
  drawBoard(t: number) {
    const s = this.boardState(t), key = JSON.stringify(s.roll.map((x) => Math.round(x * 20))) + s.to + s.note + s.gold + s.out;
    if (key === this.boardKey) return; this.boardKey = key;
    const g = this.boardCv.getContext("2d")!, W = 768, H = 1024;
    g.fillStyle = "#1c2a22"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#e8dfc4"; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
    const txt = (s0: string, x: number, y: number, size: number, col = "#f2ead2", al: CanvasTextAlign = "left") => { g.fillStyle = col; g.font = `900 ${size}px "Inter Display", Inter, Arial Black, sans-serif`; g.textAlign = al; g.fillText(s0, x, y); };
    const rule = (y: number) => { g.fillStyle = "#e8dfc4"; g.fillRect(30, y, W - 60, 4); };
    const plate = (x: number, y: number, w: number, h: number) => { g.fillStyle = "#0e1410"; g.fillRect(x, y, w, h); g.strokeStyle = "#5a6a5e"; g.lineWidth = 3; g.strokeRect(x, y, w, h); };
    txt("ENGLAND", W / 2, 78, 58, "#f2ead2", "center"); txt("v  AUSTRALIA", W / 2, 140, 46, "#f2ead2", "center");
    rule(168);
    txt("BATSMAN", 40, 226, 34); txt("RUNS", 566, 226, 34);
    plate(40, 242, 480, 76); txt("BRADMAN", 60, 304, 58, "#ffffff");
    plate(566, 242, 162, 76); txt("0", 647, 308, 64, "#ffffff", "center");
    plate(40, 334, 688, 64); txt(s.out ? "b HOLLIES" : "NOT OUT", W / 2, 384, 46, s.out ? "#ff9a7a" : "#c8d8c8", "center");
    rule(424);
    txt("TEST  AVERAGE", W / 2, 488, 52, "#f2ead2", "center");
    const tw = 104, th = 168, gap = 8, x0 = (W - (6 * tw + 5 * gap)) / 2, y0 = 512;
    for (let i = 0; i < 6; i++) {
      const x = x0 + i * (tw + gap);
      g.fillStyle = s.gold ? "#3a2e10" : "#0e1410"; g.fillRect(x, y0, tw, th); g.strokeStyle = s.gold ? "#ffd84a" : "#5a6a5e"; g.lineWidth = 4; g.strokeRect(x, y0, tw, th);
      g.save(); g.beginPath(); g.rect(x, y0, tw, th); g.clip();
      const k = s.roll[i], a = s.from[i], b = s.to[i], col = s.gold ? "#ffd84a" : "#ffffff", by = y0 + 136;
      if (a === b || k === 0) txt(k >= 1 ? b : a, x + tw / 2, by, 136, col, "center");
      else { txt(a, x + tw / 2, by - k * th, 136, col, "center"); txt(b, x + tw / 2, by + (1 - k) * th, 136, col, "center"); }
      g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, y0 + th / 2 - 2, tw, 4);
      g.restore();
    }
    if (s.note) txt(s.note, W / 2, 748, 52, s.noteCol, "center");
    rule(790);
    txt("FIFTH TEST", W / 2, 870, 50, "#c8d8c8", "center"); txt("THE OVAL · 1948", W / 2, 940, 46, "#c8d8c8", "center");
    this.boardTex.needsUpdate = true;
  }

  updateOval(t: number, cam: THREE.PerspectiveCamera, shotIdx: number) {
    // the ball, its ghosts in slow motion, the puff where it pitches
    const B = ballAt(t);
    this.ball.visible = B.vis;
    this.ball.position.copy(B.pos); this.ball.rotation.set(B.spin, 0.4, B.spin * 0.3);
    const slow = (shotIdx === 11 || shotIdx === 12 || shotIdx === 2) && B.vis;
    this.ghosts.forEach((gm, k) => { gm.visible = slow && B.b > 0.03 * (k + 1) && B.b < 0.97; if (gm.visible) gm.position.copy(ballPos(B.b - 0.012 * (k + 1), B.D.kind)); });
    { const a = B.b - B_PITCH, on = B.D.kind === "googly" && a > 0 && a < 0.35 && B.D.id === 2;
      this.puffs.forEach((s, i) => { s.visible = on; if (!on) return; const u = a / 0.35, an = (i / 12) * Math.PI * 2; s.position.set(PATH.PITCH_G.x + Math.cos(an) * 0.18 * eout(u) * (0.6 + hrand(i, 1)), 0.03 + 0.08 * u * hrand(i, 2), PATH.PITCH_G.z + Math.sin(an) * 0.18 * eout(u)); s.scale.setScalar(0.06 + 0.14 * u); (s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - u); }); }
    // the stumps: the middle one knocked back, the off one leaning, the bails cartwheeling away
    const tau = stumpsAt(t);
    this.stumps[0].children.forEach((m) => { if (m.name !== "stump") return; const x = m.position.x; m.rotation.set(0, 0, 0); if (tau >= 0) { const k = eout(clamp(tau / 0.16)); if (Math.abs(x) < 0.01) m.rotation.set(-0.5 * k, 0, 0.06 * k); else if (x > 0) m.rotation.set(-0.18 * k, 0, -0.1 * k); } });
    this.bails.forEach((b, i) => {
      const p0 = new THREE.Vector3(i ? 0.057 : -0.057, 0.722, 0);
      if (tau < 0) { b.position.copy(p0); b.rotation.set(0, 0, 0); return; }
      const v = i ? new THREE.Vector3(0.55, 2.9, -2.4) : new THREE.Vector3(-0.7, 2.3, -2.0), land = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * 0.71)) / 9.8, tt = Math.min(tau, land);
      b.position.set(p0.x + v.x * tt, Math.max(0.012, p0.y + v.y * tt - 4.9 * tt * tt), p0.z + v.z * tt);
      b.rotation.set(tt * (i ? 14 : -11), tt * 5, tt * (i ? 9 : -12));
    });
    // the arrows: the leg-break he played for, the googly that came back
    const showArr = inT(t, T.it - 0.1, T.andHits - 0.15);
    this.arrows.visible = showArr;
    if (showArr) { this.arrowLeg.visible = t > T.spins - 0.1; this.arrowGoog.visible = t > T.other - 0.05; const s = ease(seg(t, T.other - 0.05, T.other + 0.5)); (this.arrowGoog.material as THREE.MeshBasicMaterial).opacity = s; (this.arrowLeg.material as THREE.MeshBasicMaterial).opacity = 0.9 * ease(seg(t, T.spins - 0.1, T.spins + 0.3)) * (1 - 0.5 * s); }
    // the bar chart
    this.chart.visible = inT(t, 12.0, 17.6);
    if (this.chart.visible) for (const b of this.chartBats) { const k = b.h > 9 ? back(seg(t, b.t0, b.t0 + 0.9)) : back(seg(t, b.t0, b.t0 + 0.55)); b.g.scale.set(1, Math.max(0.001, k), 1); b.g.visible = k > 0.001; }
    // the duck: pops up at the crease on "duck", then waddles after him
    const D = this.duck, p = this.duckParts;
    D.visible = t > T.duck1 - 0.06 && (t < T.later - 0.15 || t > T.greatest2 - 0.2);
    if (D.visible) {
      let pos: THREE.Vector3, yaw: number, walk = 0, sc = 1;
      if (t < T.australia - 0.15) { pos = new THREE.Vector3(GUARD.x + 0.62, 0, GUARD.z + 0.05); sc = back(seg(t, T.duck1 - 0.06, T.duck1 + 0.3)); yaw = Math.PI + 0.25 + 0.15 * Math.sin(t * 1.3); }
      else { pos = bradAt(t).pos.clone().add(DUCK_OFF); yaw = Math.PI; walk = 1; }
      D.position.copy(pos); D.scale.setScalar(Math.max(0.001, sc));
      const w = t * 9.5;
      D.rotation.set(0, yaw, walk * 0.16 * Math.sin(w));
      D.position.y += walk * 0.03 * Math.abs(Math.sin(w));
      p.footL.position.z = 0.02 + walk * 0.05 * Math.sin(w); p.footR.position.z = 0.02 - walk * 0.05 * Math.sin(w);
      const quack = (t > T.duck1 && t < T.duck1 + 0.45) || (t > T.duck2 - 0.05 && t < T.duck2 + 0.4);
      p.lo.rotation.x = quack ? 0.35 * Math.abs(Math.sin(t * 22)) : 0;
      p.head.rotation.set(t > T.duck2 - 0.2 ? -0.25 : 0.08 * Math.sin(t * 3.1), t > T.duck2 - 0.2 ? 0.5 : 0, 0);
      for (const n of ["wingL", "wingR"]) p[n].rotation.z = (n === "wingL" ? 1 : -1) * (quack ? 0.5 * Math.abs(Math.sin(t * 14)) : 0.04 * Math.sin(t * 5));
    }
    // the scoreboard, the crowd, the flag, the pigeons
    this.drawBoard(t);
    this.updateCrowd(t, cam);
    { const pos = this.flag.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 1.3; pos.setZ(i, 0.18 * x * Math.sin(t * 5 - x * 2.2)); } pos.needsUpdate = true; }
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
    this.skyline.position.x = cam.position.x; this.skyline.position.z = cam.position.z;
  }

  // ======================= THE POST OFFICE =======================
  buildPost(G: THREE.Group) {
    const O = POST, sol = new Solids();
    // floor tiles, walls (cream over green tiles), ceiling, pendant lamps, a window
    const [fc, fg] = canvas(256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { fg.fillStyle = (x + y) % 2 ? "#c9b48a" : "#8a4a36"; fg.fillRect(x * 32, y * 32, 32, 32); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), lam({ map: tex(fc, 7, 4) })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x - 2, 0, 2); floor.receiveShadow = true; G.add(floor);
    const [wc, wg] = canvas(256, 256); wg.fillStyle = "#e9e0c8"; wg.fillRect(0, 0, 256, 256); wg.fillStyle = "#3e6a54"; wg.fillRect(0, 170, 256, 86); for (let x = 0; x < 256; x += 32) { wg.fillStyle = "rgba(0,0,0,0.15)"; wg.fillRect(x, 170, 2, 86); } wg.fillStyle = "#2a4a3a"; wg.fillRect(0, 166, 256, 6);
    const wallM = lam({ map: tex(wc, 4, 1) });
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), wallM); backW.position.set(O.x - 2, 1.8, -0.62); backW.receiveShadow = true; G.add(backW);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(O.x - 2 + sx * 7, 1.8, 2); G.add(w); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), lam({ color: "#efe6d0" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x - 2, 3.6, 2); G.add(ceil);
    // the bank of boxes 9900-9999: ten columns of ten, numbers down each column; box 9994 is a real door
    const COLS = 10, ROWSB = 10, bw = 0.36, bh = 0.25, ytop = 1.5 + 4 * bh;
    sol.box(COLS * bw + 0.3, ROWSB * bh + 0.3, 0.1, "#5a3a22", O.x - ((COLS - 1) * bw) / 2, ytop - ((ROWSB - 1) * bh) / 2, -0.83);
    for (const s of [-1, 1]) { sol.box(COLS * bw + 0.3, 0.15, 0.32, "#5a3a22", O.x - ((COLS - 1) * bw) / 2, ytop - ((ROWSB - 1) * bh) / 2 + s * (ROWSB * bh + 0.15) / 2, -0.67); sol.box(0.15, ROWSB * bh + 0.3, 0.32, "#5a3a22", O.x - ((COLS - 1) * bw) / 2 + s * (COLS * bw + 0.15) / 2, ytop - ((ROWSB - 1) * bh) / 2, -0.67); }
    const PXc = 160, PYc = 110, [bc, bg] = canvas(COLS * PXc, ROWSB * PYc);
    bg.fillStyle = "#4a2e1a"; bg.fillRect(0, 0, bc.width, bc.height);
    const door = (g: CanvasRenderingContext2D, x: number, y: number, n: number | null) => {
      const gr = g.createLinearGradient(x, y, x + PXc, y + PYc); gr.addColorStop(0, "#e8c070"); gr.addColorStop(0.5, "#c8963a"); gr.addColorStop(1, "#9a6a24");
      g.fillStyle = gr; g.fillRect(x + 6, y + 6, PXc - 12, PYc - 12); g.strokeStyle = "#5a3a12"; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, PXc - 12, PYc - 12);
      g.fillStyle = "rgba(60,40,10,0.35)"; g.fillRect(x + 16, y + 14, PXc - 32, 38); g.strokeStyle = "rgba(255,230,170,0.6)"; g.strokeRect(x + 16, y + 14, PXc - 32, 38);
      g.fillStyle = "#2a1a0a"; g.beginPath(); g.arc(x + PXc - 26, y + 70, 6, 0, 7); g.fill(); g.fillRect(x + PXc - 28, y + 70, 4, 12);
      if (n !== null) { g.fillStyle = "#f4ecd6"; g.fillRect(x + 18, y + 62, 82, 34); g.strokeStyle = "#3a2a12"; g.lineWidth = 2; g.strokeRect(x + 18, y + 62, 82, 34); g.fillStyle = "#1a1410"; g.font = "900 28px Inter, Arial Black, sans-serif"; g.textAlign = "center"; g.fillText(String(n), x + 59, y + 89); }
    };
    for (let c = 0; c < COLS; c++) for (let rI = 0; rI < ROWSB; rI++) { const n = 9900 + c * 10 + rI; if (n === 9994) { bg.clearRect(c * PXc + 4, rI * PYc + 4, PXc - 8, PYc - 8); continue; } door(bg, c * PXc, rI * PYc, n); }
    const bankT = new THREE.CanvasTexture(bc); bankT.colorSpace = THREE.SRGBColorSpace; bankT.anisotropy = 8;
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(COLS * bw, ROWSB * bh), lam({ map: bankT, alphaTest: 0.5 }));
    bank.position.set(O.x - ((COLS - 1) * bw) / 2, ytop - ((ROWSB - 1) * bh) / 2, -0.52); bank.receiveShadow = true; G.add(bank);
    // box 9994: a hollow with a little baggy green and a red ball inside, its door hinged on the left, its number plate
    { const cx = O.x, cy = 1.5;
      sol.box(bw * 0.92, bh * 0.9, 0.02, "#7a5a3a", cx, cy, -0.75); for (const s of [-1, 1]) { sol.box(0.01, bh * 0.9, 0.24, "#6a4a2a", cx + s * bw * 0.46, cy, -0.64); sol.box(bw * 0.92, 0.01, 0.24, "#5a3a22", cx, cy + s * bh * 0.45, -0.64); }
      const inLight = new THREE.PointLight("#ffe2b0", 0, 1.2, 1.0); inLight.position.set(cx, cy + 0.06, -0.55); G.add(inLight); this.boxLight = inLight;
      const capM = lam({ color: "#1f4d2b" }); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), capM); dome.position.set(cx - 0.04, cy - bh * 0.45 + 0.01, -0.66); dome.scale.set(1, 0.8, 1); G.add(dome);
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 16, 1, false, 0, Math.PI), capM); peak.position.set(cx - 0.04, cy - bh * 0.45 + 0.012, -0.6); peak.rotation.y = -Math.PI / 2; G.add(peak);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 10), lam({ color: "#b81f2a" })); ball.position.set(cx + 0.08, cy - bh * 0.45 + 0.037, -0.62); G.add(ball);
      this.boxDoor = new THREE.Group(); this.boxDoor.position.set(cx - bw / 2 + 0.01, cy, -0.5); G.add(this.boxDoor);
      const [dc, dg] = canvas(PXc, PYc); door(dg, 0, 0, null);
      const dT = new THREE.CanvasTexture(dc); dT.colorSpace = THREE.SRGBColorSpace;
      const brass = lam({ color: "#9a6a24" });
      const dm = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.02, bh - 0.02, 0.015), [brass, brass, brass, brass, lam({ map: dT }), brass]);
      dm.position.x = bw / 2 - 0.01; this.boxDoor.add(dm); shadows(this.boxDoor);
      [this.plateCv] = canvas(256, 104); this.plateTex = new THREE.CanvasTexture(this.plateCv); this.plateTex.colorSpace = THREE.SRGBColorSpace; this.plateTex.anisotropy = 8;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.065), basic({ map: this.plateTex })); pl.layers.set(NOINK); this.boxDoor.add(pl); pl.position.set(bw / 2 - 0.045, -0.055, 0.009);
      this.drawPlate(0);
    }
    // to the right: a wooden pillar, a notice and a clock; to the left: the writing ledge with the letter
    sol.box(0.3, 3.4, 0.25, "#5a3a22", O.x + 0.42, 1.7, -0.5);
    const notice = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), lam({ map: labelTex([["PRIVATE", 60, ""], ["BOXES", 60, ""], ["9900 – 9999", 52, "#7a2a1a"]], 512, 360) })); notice.position.set(O.x + 1.3, 1.75, -0.59); G.add(notice);
    sol.box(1.1, 0.8, 0.04, "#5a3a22", O.x + 1.3, 1.75, -0.61);
    const ck = new THREE.Mesh(new THREE.CircleGeometry(0.22, 28), lam({ color: "#f6f0e0" })); ck.position.set(O.x + 1.3, 2.75, -0.585); G.add(ck); sol.cyl(0.25, 0.25, 0.05, "#3a2a1a", O.x + 1.3, 2.75, -0.61, 24);
    { const L = O.x - 4.2;
      sol.box(1.6, 0.06, 0.6, "#6a4428", L, 1.0, 0.95); sol.box(1.6, 0.9, 0.06, "#5a3a22", L, 0.5, 1.22); sol.box(0.06, 1.0, 0.6, "#5a3a22", L - 0.78, 0.5, 0.95); sol.box(0.06, 1.0, 0.6, "#5a3a22", L + 0.78, 0.5, 0.95);
      sol.cyl(0.035, 0.04, 0.06, "#1a2a4a", L + 0.45, 1.06, 0.8, 10); sol.box(0.16, 0.004, 0.006, "#2a2a2a", L + 0.42, 1.035, 0.95);
      const [ec, eg] = canvas(800, 420); eg.fillStyle = "#f6f0e2"; eg.fillRect(0, 0, 800, 420); eg.fillStyle = "#c0262a"; eg.fillRect(680, 22, 92, 112); eg.strokeStyle = "#f6f0e2"; eg.setLineDash([6, 4]); eg.lineWidth = 3; eg.strokeRect(685, 27, 82, 102); eg.setLineDash([]);
      eg.fillStyle = "#1e2a5a"; eg.font = "900 74px Georgia, serif"; eg.fillText("The A.B.C.", 70, 190); eg.font = "italic 700 40px Georgia, serif"; eg.fillText("Australian Broadcasting Corp.", 70, 262); eg.font = "900 62px Georgia, serif"; eg.fillText("G.P.O. Box 9994", 70, 350);
      eg.strokeStyle = "#1e2a5a"; eg.lineWidth = 3; eg.beginPath(); eg.moveTo(70, 372); eg.lineTo(560, 372); eg.stroke();
      const eT = new THREE.CanvasTexture(ec); eT.colorSpace = THREE.SRGBColorSpace; eT.anisotropy = 8;
      const env = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.18), lam({ map: eT })); env.rotation.x = -Math.PI / 2; env.rotation.z = 0.06; env.position.set(L - 0.05, 1.035, 0.92); G.add(env);
      const env2 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.15), lam({ color: "#e8dcc0" })); env2.rotation.x = -Math.PI / 2; env2.rotation.z = -0.3; env2.position.set(L - 0.45, 1.033, 1.0); G.add(env2);
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), lam({ map: labelTex([["POST", 92, "#b02a20"], ["EARLY", 64, ""], ["FOR", 64, ""], ["CHRISTMAS", 56, "#1f4d2b"]], 384, 512) })); poster.position.set(L, 2.0, -0.6); G.add(poster);
    }
    for (const x of [O.x - 3, O.x + 0.5]) { sol.cyl(0.008, 0.008, 0.8, "#2a2a2a", x, 3.2, 1.0, 4); const shd = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#2f5a44", side: THREE.DoubleSide })); shd.position.set(x, 2.8, 1.0); G.add(shd); const gl = glowSprite("#ffd8a0", 0.7); gl.position.set(x, 2.74, 1.0); G.add(gl); const l = new THREE.PointLight("#ffd8a0", 6, 7, 1.5); l.position.set(x, 2.6, 1.0); G.add(l); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), basic({ color: "#fff2d6" })); win.rotation.y = -Math.PI / 2; win.position.set(O.x + 4.98, 1.9, 2.2); win.layers.set(NOINK); G.add(win);
    const sl = new THREE.SpotLight("#fff0d0", 26, 14, 0.7, 0.6, 1.3); sl.position.set(O.x + 4.5, 2.6, 2.2); sl.target.position.set(O.x - 1, 0.5, 0); G.add(sl, sl.target);
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }
  /** box 9994's plate: on "tribute" a gold decimal point drops in and the number becomes 99.94 */
  drawPlate(t: number) {
    const k = ease(seg(t, T.tribute - 0.05, T.tribute + 0.35)), key = String(Math.round(k * 30));
    if (key === this.plateKey) return; this.plateKey = key;
    const g = this.plateCv.getContext("2d")!, W = 256, H = 104;
    g.fillStyle = k > 0.5 ? "#fff3c4" : "#f4ecd6"; g.fillRect(0, 0, W, H); g.strokeStyle = "#3a2a12"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.fillStyle = "#1a1410"; g.font = "900 66px Inter, Arial Black, sans-serif";
    if (k < 0.01) { g.textAlign = "center"; g.fillText("9994", W / 2, 78); }
    else {
      // "99" slides left, "94" slides right, and a gold point drops into the gap
      const gap = 36 * k;
      g.textAlign = "right"; g.fillText("99", W / 2 - gap / 2, 78); g.textAlign = "left"; g.fillText("94", W / 2 + gap / 2, 78);
      g.fillStyle = "#d89a10"; g.beginPath(); g.arc(W / 2, 70 - 46 * (1 - k), 11 * Math.min(1, k * 1.5), 0, 7); g.fill();
      g.strokeStyle = "#5a3a08"; g.lineWidth = 2.5; g.stroke();
    }
    this.plateTex.needsUpdate = true;
  }
  updatePost(t: number) {
    const k = eout(seg(t, T.tribute + 0.35, T.tribute + 0.95));
    this.boxDoor.rotation.y = -1.35 * k; this.boxLight.intensity = 2.2 * k;
    this.drawPlate(t);
  }

  // ======================= OLD BRADMAN'S SITTING ROOM =======================
  buildHome(G: THREE.Group) {
    const O = HOME, sol = new Solids();
    const [wc, wg] = canvas(256, 256); wg.fillStyle = "#d8c89a"; wg.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 40) { wg.fillStyle = "rgba(120,90,50,0.25)"; wg.beginPath(); wg.ellipse(x + 16 + (y % 80 ? 16 : 0), y + 20, 5, 9, 0, 0, 7); wg.fill(); }
    const wallM = lam({ map: tex(wc, 6, 2) });
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallM); backW.position.set(O.x, 1.6, -1.6); backW.receiveShadow = true; G.add(backW);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(O.x + sx * 4.5, 1.6, 2.2); w.receiveShadow = true; G.add(w); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), lam({ color: "#6a4a30" })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 2.2); floor.receiveShadow = true; G.add(floor);
    const [rc, rg] = canvas(256, 192); rg.fillStyle = "#8a2e2a"; rg.fillRect(0, 0, 256, 192); rg.strokeStyle = "#e0b060"; rg.lineWidth = 6; rg.strokeRect(14, 14, 228, 164); rg.strokeStyle = "#2a3a5a"; rg.lineWidth = 10; rg.strokeRect(30, 30, 196, 132); rg.fillStyle = "#e0b060"; rg.beginPath(); rg.ellipse(128, 96, 40, 26, 0, 0, 7); rg.fill();
    const rT = new THREE.CanvasTexture(rc); rT.colorSpace = THREE.SRGBColorSpace;
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.2), lam({ map: rT })); rug.rotation.x = -Math.PI / 2; rug.position.set(O.x, 0.01, 0.9); rug.receiveShadow = true; G.add(rug);
    sol.box(9, 0.12, 0.05, "#5a3a22", O.x, 0.06, -1.58); sol.box(9, 0.06, 0.06, "#5a3a22", O.x, 2.4, -1.57);
    // the armchair (he sits in it), a side table with a lamp and a cup
    const ch = "#6a3a2e";
    sol.box(1.0, 0.42, 0.9, ch, O.x, 0.21, -0.25); sol.box(1.0, 0.95, 0.22, ch, O.x, 0.75, -0.66); for (const s of [-1, 1]) sol.box(0.18, 0.62, 0.9, ch, O.x + s * 0.5, 0.42, -0.25);
    sol.box(0.82, 0.12, 0.7, "#7a4636", O.x, 0.47, -0.2);
    sol.cyl(0.25, 0.25, 0.04, "#5a3a22", O.x + 0.95, 0.62, -0.25, 16); sol.cyl(0.03, 0.03, 0.6, "#5a3a22", O.x + 0.95, 0.31, -0.25, 6);
    sol.cyl(0.04, 0.05, 0.08, "#f2efe6", O.x + 0.88, 0.68, -0.15, 10);
    sol.cyl(0.05, 0.08, 0.3, "#8a6a3a", O.x + 1.0, 0.79, -0.35, 10);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 16, 1, true), basic({ color: "#ffe2a8", side: THREE.DoubleSide })); lampShade.position.set(O.x + 1.0, 1.04, -0.35); lampShade.layers.set(NOINK); G.add(lampShade);
    const gl = glowSprite("#ffd890", 1.4); gl.position.set(O.x + 1.0, 1.04, -0.35); G.add(gl);
    const lamp = new THREE.PointLight("#ffd8a0", 5, 6, 1.4); lamp.position.set(O.x + 1.0, 1.1, -0.1); G.add(lamp);
    // the bookshelf, the bat on the wall, a framed picture of a batsman, the garden window
    sol.box(1.4, 2.0, 0.35, "#5a3a22", O.x - 2.4, 1.0, -1.4);
    for (let s = 0; s < 4; s++) { sol.box(1.3, 0.03, 0.3, "#4a2e1a", O.x - 2.4, 0.3 + s * 0.48, -1.38); for (let b = 0; b < 12; b++) { const h = 0.25 + hrand(b, s) * 0.12; sol.box(0.08, h, 0.22, ["#7a2a2a", "#2a4a6a", "#3a5a3a", "#8a6a3a", "#5a3a5a"][(b + s) % 5], O.x - 2.95 + b * 0.095, 0.32 + s * 0.48 + h / 2, -1.36); } }
    { const bat = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.035), lam({ color: "#ecd29c" })); bl.position.y = -0.1; bat.add(bl); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 8), lam({ color: "#2a2a30" })); hd.position.y = 0.33; bat.add(hd); bat.position.set(O.x - 0.95, 1.85, -1.56); bat.rotation.z = 0.5; shadows(bat); G.add(bat); }
    { const [c, g] = canvas(256, 320); g.fillStyle = "#d8cfb4"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#6a7a5a"; g.fillRect(0, 210, 256, 110); g.fillStyle = "#f4f0e4"; g.fillRect(118, 120, 26, 70); g.beginPath(); g.arc(131, 104, 14, 0, 7); g.fillStyle = "#e8c4a0"; g.fill(); g.fillStyle = "#1f4d2b"; g.beginPath(); g.arc(131, 98, 14, Math.PI, 0); g.fill(); g.fillStyle = "#f4f0e4"; g.fillRect(122, 186, 8, 40); g.fillRect(134, 186, 8, 40); g.fillStyle = "#ecd29c"; g.save(); g.translate(150, 150); g.rotate(-0.9); g.fillRect(0, -5, 70, 12); g.restore(); g.fillStyle = "#5a4a3a"; g.font = "italic 22px Georgia, serif"; g.textAlign = "center"; g.fillText("The Oval, 1948", 128, 296);
      const pT = new THREE.CanvasTexture(c); pT.colorSpace = THREE.SRGBColorSpace;
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), lam({ map: pT })); pic.position.set(O.x + 0.15, 1.75, -1.57); G.add(pic); sol.box(0.58, 0.7, 0.03, "#8a6a2a", O.x + 0.15, 1.75, -1.585); }
    { const [c, g] = canvas(256, 300); const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, "#bfe0f2"); gr.addColorStop(0.55, "#eaf2e0"); gr.addColorStop(0.6, "#6a9a4a"); gr.addColorStop(1, "#4a7a3a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 300); for (let i = 0; i < 9; i++) { g.fillStyle = ["#e06a7a", "#f2c84a", "#ffffff"][i % 3]; g.beginPath(); g.arc(20 + i * 28, 240 + (i % 2) * 14, 7, 0, 7); g.fill(); } g.fillStyle = "#3a6a2a"; g.beginPath(); g.arc(200, 130, 50, 0, 7); g.fill();
      const wT = new THREE.CanvasTexture(c); wT.colorSpace = THREE.SRGBColorSpace;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), basic({ map: wT })); w.position.set(O.x + 2.4, 1.6, -1.585); w.layers.set(NOINK); G.add(w);
      sol.box(1.45, 0.08, 0.08, "#f2efe6", O.x + 2.4, 2.37, -1.56); sol.box(1.45, 0.08, 0.12, "#f2efe6", O.x + 2.4, 0.83, -1.54); sol.box(0.06, 1.5, 0.06, "#f2efe6", O.x + 2.4, 1.6, -1.56); sol.box(1.3, 0.05, 0.05, "#f2efe6", O.x + 2.4, 1.6, -1.56);
      for (const s of [-1, 1]) sol.box(0.4, 1.9, 0.06, "#8a3a3a", O.x + 2.4 + s * 0.85, 1.5, -1.5);
      const sl = new THREE.SpotLight("#fff0d0", 22, 10, 0.7, 0.7, 1.2); sl.position.set(O.x + 2.4, 2.0, -1.2); sl.target.position.set(O.x + 0.3, 0.6, 0.4); G.add(sl, sl.target); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const S = set ?? "oval";
    const A = MOODS[setMood(S)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S === "oval";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "oval" ? 6 : 4, 130);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = A.sunI;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "oval") this.updateOval(t, cam, shotIdx);
    if (S === "post") this.updatePost(t);
  }
}
void lerp; void HOME;
export { ease, lerp, eout };
