// The sets of THE FINAL WITH TWO TOSSES, side by side along x (one shown at a time):
//  WANK  - the Wankhede Stadium, Mumbai: a striped outfield inside a rope and a ring of LED boards, the pitch, a
//          two-tier bowl of seats packed with India fans (flags, cheering, frozen, roaring), white sail roofs on masts,
//          six floodlight pylons, a giant screen, the players' tunnel; outside, Mumbai's towers all round and the sea
//          and Marine Drive (its streetlights at night) to the west. The coin of the toss, the ball, stumps, fireworks.
//          Four moods: the afternoon toss, Sri Lanka's dusk, the floodlit chase, and the empty stand today.
//  DRESS - India's dressing room: benches, kit, and a glass front over the floodlit ground.
// Units: metres.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, CityKit, PALS, facade } from "./city";
import { Bird } from "./animals";
import { T, WK, SX, SZ, around, standY, DRESS, BEND, GATE, TUNNEL_A, SCREEN, MEM, MEM_A, MEM_R, TOSS, ballAt, stumpsAt, coinAt, delAt, setMood, hrand, seg, ease, eout, clamp, lerp, inT, type Mood } from "./story";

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
/** the black sightscreens over the seats behind each end; the players' tunnel below the pavilion end's */
const inSight = (a: number) => near(a, 0, 0.09) || near(a, Math.PI, 0.09);
/** the shoreline of the bay to the west (x below it is sea) */
export const shoreX = (z: number) => -215 - 150 * Math.exp(-(((z - 80) / 340) ** 2));
const FLOODS = [0.45, 1.55, 2.6, 3.68, 4.73, 5.83];

// ---------------- painted textures ----------------
/** the mown outfield: two 5 m stripes per tile (along z, parallel to the pitch) */
const stripeTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#4f9a3c"; g.fillRect(0, 0, S / 2, S); g.fillStyle = "#68b04a"; g.fillRect(S / 2, 0, S / 2, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(40,80,30,0.16)" : "rgba(190,220,120,0.14)", "rgba(0,0,0,0)")); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(35,75,25,0.3)" : "rgba(170,215,100,0.28)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); g.stroke(); }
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
  g.fillStyle = "#9a9ca2"; g.fillRect(0, 0, W, H);                                       // tread
  g.fillStyle = "#7c7e86"; g.fillRect(0, H * 0.72, W, H * 0.28);                          // riser
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, H * 0.7, W, 3);
  for (let k = 0; k < 8; k++) {
    const x = k * 64 + 8, col = r() < 0.04 ? "#e8eaf0" : seat;
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x + 4, H * 0.18, 50, H * 0.5);
    g.fillStyle = col; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.fill();   // back
    g.fillStyle = new THREE.Color(col).multiplyScalar(0.8).getStyle(); g.beginPath(); g.roundRect(x - 2, H * 0.42, 52, H * 0.2, 6); g.fill(); // seat
    g.strokeStyle = INKC; g.lineWidth = 2; g.beginPath(); g.roundRect(x, H * 0.08, 48, H * 0.36, 8); g.stroke();
  }
  return tex(c);
};
/** the ring of LED boards inside the rope (no sponsors): the match, the city, the year */
const boardTex = () => {
  const [c, g] = canvas(2048, 64); g.fillStyle = "#0e1e5a"; g.fillRect(0, 0, 2048, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.2)"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 64);
  g.font = FONT(900, 38); g.textBaseline = "middle";
  const items: [string, string][] = [["WORLD CUP FINAL", "#ffffff"], ["INDIA v SRI LANKA", "#ffd84a"], ["MUMBAI 2011", "#7fd0ff"], ["WANKHEDE", "#ffffff"]];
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
  const S = 512, [c, g] = canvas(S, S), r = rng(71); g.fillStyle = "#3f6f8a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S, w = 6 + r() * 26; g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.16)" : "rgba(20,40,60,0.2)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2, x + w, y); g.stroke(); }
  return tex(c, 60, 60);
};
/** the coin's faces: heads (a classical profile in a ring of dots), tails (a laurel round a big numeral) */
const coinTex = (heads: boolean) => {
  const [c, g] = canvas(256, 256); const gr = g.createRadialGradient(100, 90, 10, 128, 128, 128); gr.addColorStop(0, "#fff6d0"); gr.addColorStop(0.7, "#e0b84a"); gr.addColorStop(1, "#a87c22");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = "#8a6418"; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
  for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; g.fillStyle = "#9a7020"; g.beginPath(); g.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, 3, 0, 7); g.fill(); }
  g.fillStyle = "#9a7020"; g.strokeStyle = "#6a4a10"; g.lineWidth = 3;
  if (heads) { // a profile head facing right
    g.beginPath(); g.moveTo(96, 190); g.quadraticCurveTo(84, 150, 98, 120); g.quadraticCurveTo(96, 70, 138, 64); g.quadraticCurveTo(176, 66, 178, 104);
    g.lineTo(186, 124); g.lineTo(176, 128); g.quadraticCurveTo(178, 146, 168, 150); g.quadraticCurveTo(166, 166, 148, 166); g.lineTo(150, 190); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#d8b450"; g.lineWidth = 4; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(130, 98, 18 + k * 7, Math.PI * 1.05, Math.PI * 1.6); g.stroke(); }
  } else { // a laurel and a numeral
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + s * (0.5 + k * 0.28); g.beginPath(); g.ellipse(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74, 13, 6, a + s * 0.8, 0, 7); g.fill(); }
    g.font = FONT(900, 120); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", 128, 132); g.strokeText("1", 128, 132);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a ring of sound: an expanding ripple for the crowd's roar */
const ringTex = () => { const [c, g] = canvas(256, 256); g.strokeStyle = "rgba(255,255,255,1)"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); const t = new THREE.CanvasTexture(c); return t; };
/** the floodlit ground seen through the dressing-room glass (painted, 64 m x 32 m) */
const nightViewTex = () => {
  const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(77);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, "#060a18"); sky.addColorStop(1, "#22305a"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // the far stands: a dark band dotted with the crowd, the roof's white edge
  g.fillStyle = "#121a30"; g.beginPath(); g.moveTo(0, H * 0.3); g.quadraticCurveTo(W / 2, H * 0.22, W, H * 0.3); g.lineTo(W, H * 0.62); g.quadraticCurveTo(W / 2, H * 0.5, 0, H * 0.62); g.fill();
  for (let i = 0; i < 7000; i++) { const x = r() * W, y = H * (0.27 + r() * 0.3) - 0.06 * H * Math.sin((x / W) * Math.PI); g.fillStyle = ["#2f6ad8", "#f08a2a", "#e8e8f0", "#3a8ae0", "#ffd84a"][Math.floor(r() * 5)]; g.globalAlpha = 0.55; g.fillRect(x, y, 3, 4); }
  g.globalAlpha = 1; g.strokeStyle = "#e8ecf4"; g.lineWidth = 10; g.beginPath(); g.moveTo(0, H * 0.27); g.quadraticCurveTo(W / 2, H * 0.17, W, H * 0.27); g.stroke();
  // the field, glowing green, the pitch
  const fg = g.createLinearGradient(0, H * 0.5, 0, H); fg.addColorStop(0, "#4a9a48"); fg.addColorStop(1, "#2e6a30"); g.fillStyle = fg;
  g.beginPath(); g.moveTo(0, H * 0.62); g.quadraticCurveTo(W / 2, H * 0.5, W, H * 0.62); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.fillRect(k * W / 10, H * 0.55, W / 10, H * 0.45); }
  g.fillStyle = "#d8c890"; g.beginPath(); g.moveTo(W * 0.48, H * 0.62); g.lineTo(W * 0.52, H * 0.62); g.lineTo(W * 0.545, H * 0.9); g.lineTo(W * 0.455, H * 0.9); g.fill();
  // the floodlight pylons and their blazing heads
  for (const x of [0.08, 0.34, 0.66, 0.92]) { g.strokeStyle = "#3a4258"; g.lineWidth = 8; g.beginPath(); g.moveTo(W * x, H * 0.4); g.lineTo(W * x, H * 0.08); g.stroke(); blob(g, W * x, H * 0.07, 4, 120, "rgba(255,255,255,1)", "rgba(180,210,255,0)"); g.fillStyle = "#ffffff"; g.fillRect(W * x - 40, H * 0.05, 80, 36); }
  return tex(c);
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

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null; sunI: number; crowd: number; lamps: number; city: number };
const MOODS: Record<Mood, MoodP> = {
  day: { top: "#3f86d4", hor: "#efe2c6", fog: "#d8d6c6", sun: [-0.55, 0.6, -0.3], sunCol: "#fff0cc", lit: [1.74, 1.6, 1.38], shade: [0.5, 0.55, 0.72], lift: [0.07, 0.07, 0.09], sat: 1.08, char: [1, 0.97, 0.92], glow: 0.85, near: 420, far: 2600, bg: null, sunI: 2.9, crowd: 1, lamps: 0, city: 0 },
  dusk: { top: "#33508e", hor: "#f2a46a", fog: "#b88a78", sun: [-0.9, 0.16, -0.25], sunCol: "#ffb878", lit: [1.8, 1.46, 1.12], shade: [0.46, 0.46, 0.66], lift: [0.08, 0.06, 0.08], sat: 1.1, char: [1, 0.92, 0.84], glow: 1.3, near: 320, far: 2200, bg: null, sunI: 2.6, crowd: 0.92, lamps: 0.5, city: 0.4 },
  night: { top: "#03050c", hor: "#1c2748", fog: "#141c32", sun: [0.22, 0.86, 0.36], sunCol: "#eef4ff", lit: [1.62, 1.64, 1.72], shade: [0.34, 0.38, 0.56], lift: [0.05, 0.06, 0.1], sat: 1.06, char: [0.98, 0.99, 1.03], glow: 0, near: 260, far: 1700, bg: null, sunI: 2.5, crowd: 0.95, lamps: 1, city: 1 },
  today: { top: "#4a92dc", hor: "#e8eef0", fog: "#d4dee4", sun: [0.45, 0.62, 0.4], sunCol: "#fff4dc", lit: [1.72, 1.64, 1.48], shade: [0.52, 0.58, 0.74], lift: [0.07, 0.07, 0.09], sat: 1.05, char: [1, 0.98, 0.95], glow: 0.7, near: 420, far: 2600, bg: null, sunI: 2.8, crowd: 1, lamps: 0, city: 0 },
  dress: { top: "#1a2030", hor: "#262c3a", fog: "#1e2230", sun: [0.3, 0.6, 0.75], sunCol: "#fff2e0", lit: [1.62, 1.54, 1.42], shade: [0.42, 0.44, 0.56], lift: [0.07, 0.07, 0.09], sat: 1.04, char: [1, 0.97, 0.93], glow: 0, near: 30, far: 120, bg: "#1a2030", sunI: 1.5, crowd: 1, lamps: 1, city: 1 },
};

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { wank: new THREE.Group(), dress: new THREE.Group() };
  // the match
  ballGlow!: THREE.Sprite; stumps: THREE.Group[] = []; bails: THREE.Mesh[] = []; ball!: THREE.Group; ghosts: THREE.Mesh[] = []; coin!: THREE.Group;
  screenCv!: HTMLCanvasElement; screenTex!: THREE.CanvasTexture; screenKey = "";
  crowd!: Crowd; flags!: THREE.InstancedMesh; flagSeats: { x: number; y: number; z: number; ph: number; i: number }[] = [];
  lampsOn: THREE.Object3D[] = []; lampsOff: THREE.Object3D[] = []; lampGlows: THREE.Sprite[] = []; boards!: THREE.Mesh;
  cityNight: THREE.Object3D[] = []; necklace: THREE.Sprite[] = []; sea!: THREE.Mesh; seatsToday!: THREE.Group; memGlow!: THREE.Sprite;
  rings: THREE.Mesh[] = []; sparks: { s: THREE.Sprite; b: number; k: number }[] = []; bursts: { t0: number; p: THREE.Vector3; col: THREE.Color; n: number }[] = [];
  birds: { b: Bird; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  dressGlass!: THREE.Mesh;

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
    this.buildWank(this.sets.wank, atlas); this.buildDress(this.sets.dress);
  }

  // ======================= THE WANKHEDE =======================
  /** a ring strip round the ground from base radius r0 (height y0) to r1 (y1), angles a0..a1, UVs in metres along x and 'v per metre' along the slope */
  ringStrip(r0: number, y0: number, r1: number, y1: number, mat: THREE.Material, uPerM: number, vRows: number, a0 = 0, a1 = Math.PI * 2, seg = 400) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let arc = 0, prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg, p0 = around(r0, a), p1 = around(r1, a);
      if (prev) arc += prev.distanceTo(p0); prev = p0;
      pos.push(p0.x, y0, p0.z, p1.x, y1, p1.z); uv.push(arc * uPerM, 0, arc * uPerM * (r1 / r0), vRows);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  buildWank(G: THREE.Group, atlas: THREE.Texture) {
    const sol = new Solids(), r = rng(11);
    // ---- the ground: outfield, pitch, the strip inside the boards, the concourse round the outside
    const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 96), lam({ color: "#7a7c80" })); ground.rotation.x = -Math.PI / 2; ground.position.set(WK.cx, -0.03, WK.cz); ground.scale.set(SX, SZ, 1); ground.receiveShadow = true; G.add(ground);
    const st = stripeTex(); st.repeat.set(12, 12); st.offset.set(0.25, 0);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(66, 128), lam({ map: st })); grass.rotation.x = -Math.PI / 2; grass.scale.set(SX, SZ, 1); grass.position.set(WK.cx, 0, WK.cz); grass.receiveShadow = true; G.add(grass);
    // the thirty-yard circle, dotted
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), lam({ color: "#f4f4ee" })); m.rotation.x = -Math.PI / 2; m.position.set(Math.sin(a) * 27.4, 0.01, 10.06 + Math.cos(a) * 30.0); G.add(m); }
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 24), lam({ map: pitchTex() })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, 10.06); pitch.receiveShadow = true; G.add(pitch);
    // the boundary rope
    { const pts: THREE.Vector3[] = []; for (let i = 0; i < 240; i++) { const p = around(ROPE, (i / 240) * Math.PI * 2); p.y = 0.07; pts.push(p); }
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.05, 6, true), lam({ color: "#f4f2ea" })); rope.castShadow = true; G.add(rope); }
    // the LED boards round the ground, tilted back a little
    { const bt = boardTex(); bt.wrapS = THREE.RepeatWrapping;
      const pos: number[] = [], uv: number[] = [], idx: number[] = []; let arc = 0, prev: THREE.Vector3 | null = null; const N = 300;
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, p0 = around(62.6, a), p1 = around(62.8, a); if (prev) arc += prev.distanceTo(p0); prev = p0; pos.push(p0.x, 0, p0.z, p1.x, 0.95, p1.z); uv.push(-arc / 90, 0, -arc / 90, 1); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      this.boards = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); this.boards.layers.set(NOINK); G.add(this.boards); }
    // ---- the bowl: the lower tier, a walkway, the upper tier; fronts and fascias; black sightscreens at the ends
    const seatsBlue = lam({ map: seatTex("#2a5ec8", 3) }), seatsOrange = lam({ map: seatTex("#2f86d6", 4) });
    G.add(this.ringStrip(66, standY(66), 90, standY(90), seatsBlue, 1 / 4, 27));
    G.add(this.ringStrip(90, 12.0, 93, 12.0, lam({ color: "#8a8c92" }), 0.1, 1));
    G.add(this.ringStrip(93, standY(93), 116, standY(116), seatsOrange, 1 / 4, 25));
    const fas = lam({ map: fasciaTex() }), conc = lam({ color: "#c8c6c0" });
    { const front = this.ringStrip(66, 0, 66, 1.6, fas, 1 / 12, 1); G.add(front);
      G.add(this.ringStrip(93, 12.0, 93, standY(93), fas, 1 / 12, 1));
      G.add(this.ringStrip(116, standY(116), 116.5, 33.5, conc, 0.1, 1));
      G.add(this.ringStrip(118, 0, 118, 33.5, lam({ color: "#e4e2dc" }), 0.1, 1));    // the outside wall (the aerial)
      G.add(this.ringStrip(116.5, 33.5, 118, 33.5, conc, 0.1, 1)); }
    for (const ac of [0, Math.PI]) {
      const blk = this.ringStrip(66.2, standY(66.2) + 0.05, 89.8, standY(89.8) + 0.05, lam({ color: "#14161c" }), 0.1, 1, ac - 0.09, ac + 0.09, 24); G.add(blk);
      const up = this.ringStrip(93.2, standY(93.2) + 0.05, 115.8, standY(115.8) + 0.05, lam({ color: "#14161c" }), 0.1, 1, ac - 0.07, ac + 0.07, 24); G.add(up);
    }
    // the players' tunnel in the pavilion stand: a dark mouth, a white canopy, rails
    { const p = around(66, TUNNEL_A), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z), tg = new THREE.Group(); tg.position.set(p.x, 0, p.z); tg.rotation.y = yaw; G.add(tg);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 0.3), basic({ color: "#06070a" })); mouth.position.set(0, 1.25, 0.1); tg.add(mouth);
      const can = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 3.4), lam({ color: "#f4f2ea" })); can.position.set(0, 2.75, 1.7); tg.add(can);
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 3.4), lam({ color: "#e8e8e8" })); rail.position.set(s * 2.0, 0.5, 1.7); tg.add(rail); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), lam({ color: "#d8d8d8" })); post.position.set(s * 2.0, 1.35, 3.3); tg.add(post); }
      shadows(tg); }
    // ---- the roof: a ring of white sails on masts round the back of the upper tier (none over the giant screen)
    {
      const pos: number[] = [], N = 54, rIn = 100, rOut = 121, mid = 110.5;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
        if (near(am, SCREEN.a, 0.2)) continue;
        const p = (rr: number, a: number, y: number) => { const v = around(rr, a); return [v.x, y, v.z]; };
        const A0 = p(rIn, a0, 35.5), A1 = p(rIn, a1, 35.5), B0 = p(rOut, a0, 37.5), B1 = p(rOut, a1, 37.5), Pk = p(mid, am, 43.5);
        pos.push(...A0, ...Pk, ...A1, ...A1, ...Pk, ...B1, ...B1, ...Pk, ...B0, ...B0, ...Pk, ...A0);
        const m = around(rOut + 0.5, a0); sol.cyl(0.35, 0.5, 48, "#e8e8ec", m.x, 24, m.z, 8);
        const tip = around(rOut + 0.5, a0); const c = new THREE.CylinderGeometry(0.06, 0.06, 18, 4); c.rotateZ(0.9); void tip; void c;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const sail = new THREE.Mesh(g, lam({ color: "#f6f6f4", side: THREE.DoubleSide })); sail.castShadow = true; sail.receiveShadow = true; G.add(sail);
      // a dark underside beam round the inner edge
      G.add(this.ringStrip(100, 35.2, 100.2, 35.8, lam({ color: "#5a5e66" }), 0.1, 1));
    }
    // ---- six floodlight pylons with lamp heads facing the middle
    {
      const on = lampTex(true), off = lampTex(false);
      for (const a of FLOODS) {
        const p = around(126, a), H = 74, yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z);
        sol.cyl(0.9, 1.8, H, "#b8bcc4", p.x, H / 2, p.z, 10);
        const head = new THREE.Group(); head.position.set(p.x, H + 3, p.z); head.rotation.set(0, yaw, 0); G.add(head);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 1.2), lam({ color: "#5a5e66" })); frame.rotation.x = 0.35; head.add(frame);
        const fOn = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 9.2), basic({ map: on })); fOn.position.z = 0.62; fOn.rotation.x = 0; frame.add(fOn); fOn.layers.set(NOINK);
        const fOff = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 9.2), lam({ map: off })); fOff.position.z = 0.63; frame.add(fOff);
        this.lampsOn.push(fOn); this.lampsOff.push(fOff);
        const gl = glowSprite("#e6f0ff", 70, 0.8); gl.position.set(p.x + Math.sin(yaw) * 3, H + 3, p.z + Math.cos(yaw) * 3); G.add(gl); this.lampGlows.push(gl);
        const gl2 = glowSprite("#ffffff", 26, 1); gl2.position.copy(gl.position); G.add(gl2); this.lampGlows.push(gl2);
      }
    }
    // ---- the giant screen on its frame above the off-side stand
    {
      const S = SCREEN, gs = new THREE.Group(); gs.position.set(S.x, S.y, S.z); gs.rotation.y = S.yaw; G.add(gs);
      [this.screenCv] = canvas(1024, 576); this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace; this.screenTex.anisotropy = 8;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(26, 14.6), basic({ map: this.screenTex })); face.position.z = 0.65; face.layers.set(NOINK); gs.add(face);
      const box = new THREE.Mesh(new THREE.BoxGeometry(28, 16.4, 1.2), lam({ color: "#1e2026" })); gs.add(box);
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 20, 1.2), lam({ color: "#5a5e66" })); leg.position.set(s * 10, -16, -0.5); gs.add(leg); }
      shadows(gs); this.drawScreen(0);
    }
    // ---- the crowd: every seat of both tiers (but the sightscreens), and flags
    this.buildCrowd(G, atlas, r);
    // ---- the five seats where the six landed (the memorial): gold, and the empty stand round them by day
    {
      this.seatsToday = new THREE.Group(); G.add(this.seatsToday);
      const seatGeo = (() => { const b = new THREE.BoxGeometry(0.46, 0.06, 0.42); b.translate(0, 0.42, 0); const bk = new THREE.BoxGeometry(0.46, 0.5, 0.06); bk.translate(0, 0.7, -0.2); const leg = new THREE.BoxGeometry(0.08, 0.4, 0.3); leg.translate(0, 0.2, 0); return mergeGeometries([b, bk, leg]); })();
      const blue: THREE.Matrix4[] = [], gold: THREE.Matrix4[] = [];
      const q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
      for (let row = -6; row <= 7; row++) {
        const rr = MEM_R + row * 0.85, y = standY(rr);
        for (let k = -18; k <= 18; k++) {
          const a = MEM_A + (k * 0.62) / (rr * 1.05), p = around(rr, a), yaw = Math.atan2(WK.cx - p.x, WK.cz - p.z);
          q.setFromEuler(new THREE.Euler(0, yaw, 0));
          const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, y - 0.05, p.z), q, one);
          (row === 0 && Math.abs(k) <= 2 ? gold : blue).push(m);
        }
      }
      const imB = new THREE.InstancedMesh(seatGeo, lam({ color: "#2a5ec8" }), blue.length); blue.forEach((m, i) => imB.setMatrixAt(i, m)); shadows(imB); this.seatsToday.add(imB);
      const imG = new THREE.InstancedMesh(seatGeo, new THREE.MeshStandardMaterial({ color: "#f2c444", metalness: 0.35, roughness: 0.35, emissive: "#7a5410", emissiveIntensity: 0.5 }), gold.length); gold.forEach((m, i) => imG.setMatrixAt(i, m)); shadows(imG); this.seatsToday.add(imG);
      // a gold ring on the step in front of them
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 40), basic({ color: "#ffd84a", side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.scale.set(1.4, 0.6, 1); ring.position.set(MEM.x, MEM.y + 0.02, MEM.z); ring.layers.set(NOINK); this.seatsToday.add(ring);
      this.memGlow = glowSprite("#ffe6a0", 6, 0.5); this.memGlow.position.set(MEM.x, MEM.y + 0.9, MEM.z); this.seatsToday.add(this.memGlow);
    }
    // ---- the stumps, bails, the (white) ball, the coin
    const wood = lam({ color: "#efe4c8" });
    for (const zEnd of [0, BEND]) {
      const g = new THREE.Group(); g.position.set(0, 0, zEnd); G.add(g); this.stumps.push(g);
      for (const x of [-0.114, 0, 0.114]) { const sg = new THREE.CylinderGeometry(0.017, 0.017, 0.71, 10); sg.translate(0, 0.355, 0); const s = new THREE.Mesh(sg, wood); s.position.x = x; s.name = "stump"; s.castShadow = true; g.add(s); }
      for (const x of [-0.057, 0.057]) { const bg = new THREE.CylinderGeometry(0.011, 0.011, 0.112, 8); bg.rotateZ(Math.PI / 2); const b = new THREE.Mesh(bg, wood); b.position.set(x, 0.722, zEnd); b.castShadow = true; if (zEnd === 0) { G.add(b); this.bails.push(b); } else { b.position.z = 0; g.add(b); } }
    }
    this.ball = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), lam({ color: "#f6f4ee" })); this.ball.add(b); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0035, 6, 32), lam({ color: "#9a9ca2" })); this.ball.add(seam); shadows(this.ball); }
    G.add(this.ball);
    this.ballGlow = glowSprite("#fff2c8", 1, 0.95); G.add(this.ballGlow);   // the six: a glint so the ball reads against the lights
    for (let k = 0; k < 10; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), basic({ color: "#fff6d8", transparent: true, opacity: 0.5 * (1 - k / 10), depthWrite: false })); gm.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    {
      this.coin = new THREE.Group(); G.add(this.coin);
      const gold = new THREE.MeshStandardMaterial({ color: "#e8c050", metalness: 0.55, roughness: 0.3, emissive: "#6a4a10", emissiveIntensity: 0.45 });
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.007, 40, 1, true), gold); this.coin.add(rim);
      for (const [h, y, rx] of [[true, 0.0036, -Math.PI / 2], [false, -0.0036, Math.PI / 2]] as [boolean, number, number][]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.05, 40), (() => { const tx = coinTex(h); return new THREE.MeshStandardMaterial({ map: tx, metalness: 0.2, roughness: 0.4, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0.55 }); })()); f.rotation.x = rx; f.position.y = y; this.coin.add(f); }
      this.coin.traverse((m) => { (m as THREE.Mesh).castShadow = true; });
      const glint = new THREE.PointLight("#fff2c8", 0.6, 1.5, 1.5); glint.position.set(0.1, 0.15, 0.15); this.coin.add(glint);
    }
    // ---- noise rings out of the stands (the roar at the toss)
    { const rt = ringTex(); for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt, color: "#ffd84a", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.layers.set(NOINK); G.add(m); this.rings.push(m); } }
    // ---- fireworks over the roof (from the six to the end)
    {
      const cols = ["#ffd84a", "#f08a2a", "#ffffff", "#3ad06a", "#5aa0ff", "#ff5a7a"].map((h) => new THREE.Color(h));
      for (let b = 0; b < 22; b++) {
        const a = hrand(b, 1) * Math.PI * 2, p = around(108 + hrand(b, 2) * 14, a); p.y = 58 + hrand(b, 3) * 30;
        this.bursts.push({ t0: T.six + 0.4 + b * 0.55 + hrand(b, 4) * 0.4, p, col: cols[b % cols.length], n: 36 });
      }
      this.bursts.forEach((B, bi) => { for (let k = 0; k < B.n; k++) { const s = glowSprite(B.col, 1.6, 1); s.visible = false; G.add(s); this.sparks.push({ s, b: bi, k }); } });
    }
    // ---- the city: Mumbai's towers all round, the bay and Marine Drive to the west
    this.buildCity(G);
    // kites and gulls over the ground
    for (let i = 0; i < 10; i++) { const b = new Bird(i % 3 ? "pigeon" : "gull", i + 3); b.root.scale.setScalar(i % 3 ? 2.2 : 1.6); G.add(b.root); this.birds.push({ b, cx: -10 + (i % 3) * 14, cz: -10 + (i % 4) * 12, R: 30 + (i % 5) * 8, h: 48 + (i % 4) * 5, w: 0.22 + (i % 3) * 0.05 }); }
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
  buildCity(G: THREE.Group) {
    const kit = new CityKit(), r = rng(303);
    let n = 0;
    for (let i = 0; i < 2200 && n < 340; i++) {
      const a = r() * Math.PI * 2, rr = 150 + Math.pow(r(), 0.8) * 760, x = Math.sin(a) * rr, z = WK.cz + Math.cos(a) * rr;
      if (x < shoreX(z) + 45) continue;
      const w = 18 + r() * 22, d = 18 + r() * 22, h = rr < 240 ? 18 + r() * 30 : 25 + Math.pow(r(), 1.6) * 150;
      kit.building(x, z, w, d, h, Math.floor(r() * PALS.length), 500 + i); n++;
    }
    const ms = kit.meshes(); ms.forEach((m) => { m.receiveShadow = true; G.add(m); });
    // the lit windows for the night: the same facades, only their warm windows, glowing
    PALS.forEach((p, k) => { if (!kit.facadeGeos[k].length) return; const lit = facade(p.style, p.wall, p.glass, 11 + k, p.roof, true); const m = new THREE.Mesh(mergeGeometries(kit.facadeGeos[k]), new THREE.MeshBasicMaterial({ map: lit, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: true, color: "#ffe2a8" })); m.layers.set(NOINK); m.renderOrder = 2; G.add(m); this.cityNight.push(m); });
    // the land (down into the sea along the bay) and the sea
    { const N = 200, S = 2400, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c0 = new THREE.Color("#8e8a80"), c1 = new THREE.Color("#d8c8a0");
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + WK.cz, d = x - shoreX(z); p.setY(i, d < 0 ? Math.max(-6, d * 0.4) - 0.05 : -0.05); const k = clamp(1 - d / 14); const c = c0.clone().lerp(c1, d < 0 ? 1 : k); col.set([c.r, c.g, c.b], i * 3); }
      g.translate(0, 0, WK.cz); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const land = new THREE.Mesh(g, lam({ vertexColors: true })); land.receiveShadow = true; G.add(land);
      this.sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), lam({ map: seaTex() })); this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(-2800, -0.6, WK.cz); this.sea.receiveShadow = true; G.add(this.sea); }
    // Marine Drive: the road along the shore and its streetlights (the Queen's Necklace at night)
    { const pts: THREE.Vector3[] = []; for (let z = -1000; z <= 1100; z += 20) pts.push(new THREE.Vector3(shoreX(z) + 14, 0.05, z));
      const road = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 7, 4, false), lam({ color: "#4a4c52" })); road.scale.y = 0.02; road.position.y = 0.1; G.add(road);
      for (let z = -1000; z <= 1100; z += 14) { const s = glowSprite("#ffd890", 9, 0.95); s.position.set(shoreX(z) + 8, 9, z); G.add(s); this.necklace.push(s); } }
  }
  /** the crowd's pose now: the roar at the toss, polite dusk, the chase's ups and downs, bedlam after the six */
  crowdPose(s: { k: string; ph: number; rise: number; cheer: boolean }, t: number): number {
    const clapS = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 2 : 3), clapSit = (rate: number) => (Math.floor(t * rate + s.ph * 7) % 2 ? 0 : 1);
    const roar = () => (s.cheer ? (Math.floor(t * 3 + s.ph * 5) % 3 ? 4 : 3) : clapS(7.5));
    const rise = (t0: number) => t > t0 + 0.6 * s.rise;
    if (t < 4.6) return roar();
    if (inT(t, 7, 16.5)) return roar();                                // the noise at the toss
    if (t < T.sri1 - 0.2) return clapS(6);
    if (t < T.india1) return s.ph < 0.5 ? clapSit(5) : 0;                // dusk: polite applause for the hundred
    if (t < T.secondBall + 0.5) return rise(T.india1) ? roar() : clapS(7);   // the openers walk out
    if (t < 32.2) return s.ph < 0.6 ? 3 : 2;                              // the ball being bowled: tense
    if (t < T.then) return s.ph < 0.5 ? 7 : 0;                            // Sehwag out: hands on heads
    if (t < 35.6) return 3;
    if (t < T.gambhir) return s.ph < 0.35 ? 7 : 0;                        // Tendulkar out... silence
    if (t < T.when2 + 0.3) return clapSit(6);
    if (t < T.everyone) return s.ph < 0.4 ? 7 : 0;                        // Kohli out
    if (t < T.sachin2) return rise(T.instead + 0.3) ? roar() : 0;        // the captain walks out
    if (t < T.gambhir2 + 0.4) return roar();                              // the partnership
    if (t < T.dhoni2) return s.ph < 0.5 ? 7 : 0;                          // Gambhir bowled for 97
    if (t < T.four) return rise(T.going - 0.4) ? roar() : 3;             // the four
    if (t < 62.86) return s.ph < 0.55 ? 3 : 2;                            // four to win: on their feet, hands together
    return rise(62.95) ? roar() : 3;                                      // THE SIX
  }

  /** the giant screen: the target, the score, the equation */
  screenState(t: number) {
    if (t < T.sri1) return { a: "INDIA v SRI LANKA", b: "TOSS", c: "WORLD CUP FINAL", hot: false };
    if (t < T.india1 - 0.2) return { a: "SRI LANKA", b: "274/6", c: "50 OVERS", hot: false };
    if (t < T.sehwag) return { a: "INDIA NEED", b: "275", c: "TO WIN", hot: true };
    if (t < T.n31 - 0.3) return { a: "INDIA", b: t < 34.5 ? "0/1" : "31/2", c: "TARGET 275", hot: false };
    if (t < T.stadium + 0.3) return { a: "INDIA", b: "31/2", c: "TARGET 275", hot: true };
    if (t < 43.8) return { a: "INDIA", b: "83/2", c: "TARGET 275", hot: false };
    if (t < 55.1) return { a: "INDIA", b: t < 50 ? "114/3" : "223/3", c: "TARGET 275", hot: false };
    if (t < T.four - 0.2) return { a: "INDIA", b: "223/4", c: "TARGET 275", hot: false };
    if (t < 62.9) return { a: "INDIA NEED", b: "4", c: "OFF 11 BALLS", hot: true };
    return { a: "INDIA WIN!", b: "277/4", c: "WORLD CHAMPIONS", hot: true };
  }
  drawScreen(t: number) {
    const s = this.screenState(t), blink = s.hot && t > 62.9 ? Math.floor(t * 4) % 2 : 0, key = JSON.stringify(s) + blink;
    if (key === this.screenKey) return; this.screenKey = key;
    const g = this.screenCv.getContext("2d")!, W = 1024, H = 576;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0e2a78"); bg.addColorStop(1, "#071438"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y, W, 1); }
    g.fillStyle = "#f08a2a"; g.fillRect(0, 0, W, 14); g.fillStyle = "#2f8a3a"; g.fillRect(0, H - 14, W, 14);
    // every line fits a centre column the portrait frame can hold
    const txt = (s0: string, x: number, y: number, size: number, col: string) => { g.font = FONT(900, size); const w = g.measureText(s0).width; if (w > 430) g.font = FONT(900, Math.floor(size * 430 / w)); g.fillStyle = col; g.textAlign = "center"; g.fillText(s0, x, y); };
    txt(s.a, W / 2, 120, 72, "#ffffff");
    txt(s.b, W / 2, 400, 270, blink ? "#ffffff" : s.hot ? "#ffd84a" : "#ffffff");
    txt(s.c, W / 2, 510, 64, "#9fd0ff");
    this.screenTex.needsUpdate = true;
  }

  updateWank(t: number, cam: THREE.PerspectiveCamera, shotIdx: number, mood: Mood) {
    const A = MOODS[mood];
    // the ball and a faint trail behind the big hits
    const B = ballAt(t);
    this.ball.visible = B.vis; this.ball.position.copy(B.pos); this.ball.rotation.set(B.spin, 0.4, B.spin * 0.3);
    const lofted = B.vis && B.pos.y > 1.2;
    this.ghosts.forEach((gm, k) => { const P = ballAt(t - 0.02 * (k + 1)); gm.visible = lofted && P.vis; if (gm.visible) gm.position.copy(P.pos); gm.scale.setScalar(Math.max(1, cam.position.distanceTo(P.pos) * 0.03)); });
    this.ball.scale.setScalar(Math.max(1, cam.position.distanceTo(B.pos) * 0.04));
    const six = inT(t, 62.9, 64.8) && B.vis, dB = cam.position.distanceTo(B.pos);
    this.ballGlow.visible = six; if (six) { this.ballGlow.position.copy(B.pos); this.ballGlow.scale.setScalar(dB * 0.085); }
    if (six) { this.ball.scale.setScalar(Math.max(1, dB * 0.07)); this.ghosts.forEach((gm) => gm.scale.multiplyScalar(1.6)); }
    // the striker's stumps: knocked back, the bails flying (Gambhir)
    const tau = stumpsAt(t);
    this.stumps[0].children.forEach((m) => { if (m.name !== "stump") return; const x = m.position.x; m.rotation.set(0, 0, 0); if (tau >= 0) { const k = eout(clamp(tau / 0.16)); if (Math.abs(x) < 0.01) m.rotation.set(-0.5 * k, 0, 0.06 * k); else if (x > 0) m.rotation.set(-0.18 * k, 0, -0.1 * k); else m.rotation.set(-0.12 * k, 0, 0.12 * k); } });
    this.bails.forEach((b, i) => {
      const p0 = new THREE.Vector3(i ? 0.057 : -0.057, 0.722, 0);
      if (tau < 0) { b.position.copy(p0); b.rotation.set(0, 0, 0); return; }
      const v = i ? new THREE.Vector3(0.55, 2.9, -2.4) : new THREE.Vector3(-0.7, 2.3, -2.0), land = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * 0.71)) / 9.8, tt = Math.min(tau, land);
      b.position.set(p0.x + v.x * tt, Math.max(0.012, p0.y + v.y * tt - 4.9 * tt * tt), p0.z + v.z * tt);
      b.rotation.set(tt * (i ? 14 : -11), tt * 5, tt * (i ? 9 : -12));
    });
    const tossing = t < T.jaya - 0.2;
    this.stumps.forEach((s) => (s.visible = !tossing));
    this.bails.forEach((b) => (b.visible = !tossing));
    // the coin
    { const C = coinAt(t); this.coin.visible = C.vis && tossing; this.coin.position.copy(C.pos).setY(C.pos.y + 0.004); this.coin.rotation.set(C.flip + (C.heads ? 0 : Math.PI), 0.5, 0); }
    // the noise rings rolling off the stands at the toss
    { const on = inT(t, T.crowd - 0.2, T.dhoni0 + 0.6);
      this.rings.forEach((m, i) => {
        const cyc = (t * 0.9 + i / this.rings.length) % 1, k = Math.floor(i / 6), base = around(70, [2.2, 1.0, 3.6][k] + (i % 6 - 2.5) * 0.12); base.y = 6 + (i % 3) * 3;
        const dir = new THREE.Vector3(TOSS.x - base.x, 0, TOSS.z - base.z).normalize();
        m.visible = on; if (!on) return;
        m.position.copy(base).addScaledVector(dir, cyc * 22); m.scale.setScalar(3 + cyc * 14); m.lookAt(cam.position);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - cyc) * Math.min(1, cyc * 5) * seg(t, T.crowd - 0.2, T.crowd + 0.3);
      }); }
    // floodlights, the boards, the city's windows and the necklace by mood
    const lamps = A.lamps;
    this.lampsOn.forEach((m) => (m.visible = lamps > 0.25)); this.lampsOff.forEach((m) => (m.visible = lamps <= 0.25));
    this.lampGlows.forEach((g) => { g.visible = lamps > 0.25; (g.material as THREE.SpriteMaterial).opacity = (g.scale.x > 40 ? 0.75 : 1) * lamps; });
    (this.boards.material as THREE.MeshBasicMaterial).color.setScalar(mood === "night" ? 1.0 : 0.82);
    this.cityNight.forEach((m) => { m.visible = A.city > 0.05; ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = A.city; });
    this.necklace.forEach((s) => (s.visible = A.city > 0.3));
    // the crowd: hidden today; the memorial seats only today
    const today = mood === "today";
    this.crowd.mesh.visible = !today; this.flags.visible = !today; this.seatsToday.visible = today; void shotIdx;
    this.memGlow.visible = today; (this.memGlow.material as THREE.SpriteMaterial).opacity = 0.35 + 0.15 * Math.sin(t * 3);
    if (!today) {
      this.crowd.tint(new THREE.Color().setScalar(A.crowd));
      this.crowd.update(t, cam, (s, _i, tt) => this.crowdPose(s, tt));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3();
      const wave = this.crowdPose({ k: "", ph: 0.3, rise: 0, cheer: true }, t) === 4 ? 1 : 0.35;
      this.flagSeats.forEach((f, i) => { e.set(0, Math.atan2(cam.position.x - f.x, cam.position.z - f.z) - Math.PI / 2 + 0.6 * wave * Math.sin(t * 6 + f.ph * 9), 0.15 * Math.sin(t * 5 + i)); q.setFromEuler(e); up.set(f.x, f.y + 0.1 * wave * Math.sin(t * 6 + f.ph * 9), f.z); m4.compose(up, q, one); this.flags.setMatrixAt(i, m4); });
      this.flags.instanceMatrix.needsUpdate = true;
    }
    // fireworks: each burst a shell of sparks spreading and falling, fading
    this.sparks.forEach(({ s, b, k }) => {
      const Bu = this.bursts[b], a = t - Bu.t0;
      s.visible = mood === "night" && a > 0 && a < 2.2;
      if (!s.visible) return;
      const th = hrand(b * 50 + k, 1) * Math.PI * 2, ph = Math.acos(2 * hrand(b * 50 + k, 2) - 1), v = 16 + 6 * hrand(b * 50 + k, 3), sp = v * (1 - Math.exp(-a * 2.4)) / 2.4;
      s.position.set(Bu.p.x + sp * Math.sin(ph) * Math.cos(th), Bu.p.y + sp * Math.cos(ph) - 2.2 * a * a, Bu.p.z + sp * Math.sin(ph) * Math.sin(th));
      (s.material as THREE.SpriteMaterial).opacity = (1 - seg(a, 0.8, 2.2)) * (0.6 + 0.4 * Math.sin(t * 30 + k));
      s.scale.setScalar(2.2 * (1 - 0.5 * seg(a, 0, 2.2)));
    });
    this.drawScreen(t);
    for (const g of this.birds) { const a = t * g.w + g.cx, x = g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R; g.b.root.visible = mood !== "night"; g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, -0.3); g.b.update(t, Math.sin(t * 0.8 + g.cx) > 0.1 ? 1 : 0.2, 1); }
    void delAt;
  }

  // ======================= INDIA'S DRESSING ROOM =======================
  buildDress(G: THREE.Group) {
    const O = DRESS, sol = new Solids();
    // the room: a carpet, pale walls, a ceiling of panels and downlights; the glass front (z = -0.6) over the ground
    const [fc, fg] = canvas(256, 256); fg.fillStyle = "#3a4458"; fg.fillRect(0, 0, 256, 256); for (let i = 0; i < 1600; i++) { fg.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},0.05)`; fg.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), lam({ map: tex(fc, 4, 3) })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 4); floor.receiveShadow = true; G.add(floor);
    const wallM = lam({ color: "#d8dce4" });
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), wallM); w.rotation.y = -s * Math.PI / 2; w.position.set(O.x + s * 5, 1.7, 4); w.receiveShadow = true; G.add(w); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), lam({ color: "#e8eaee" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x, 3.4, 4); G.add(ceil);
    // the glass front: mullions, a sill, and beyond it the floodlit ground
    sol.box(10, 0.5, 0.3, "#2a2e38", O.x, 0.25, -0.6); sol.box(10, 0.2, 0.3, "#2a2e38", O.x, 3.3, -0.6);
    for (let x = -5; x <= 5; x += 1.6) sol.box(0.08, 3.4, 0.12, "#2a2e38", O.x + x, 1.7, -0.6);
    sol.box(10, 0.06, 0.12, "#2a2e38", O.x, 1.1, -0.55);
    this.dressGlass = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.8), new THREE.MeshBasicMaterial({ color: "#a8c8ff", transparent: true, opacity: 0.08, depthWrite: false })); this.dressGlass.position.set(O.x, 1.9, -0.62); this.dressGlass.layers.set(NOINK); G.add(this.dressGlass);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), basic({ map: nightViewTex() })); view.position.set(O.x, 6, -26); view.layers.set(NOINK); G.add(view);
    // the long bench under the glass where they sit and watch
    sol.box(8.6, 0.08, 0.55, "#6a4a30", O.x, 0.43, 1.0); for (let x = -4; x <= 4; x += 1.6) sol.box(0.08, 0.43, 0.45, "#4a3420", O.x + x, 0.21, 1.0);
    // benches along the side walls, kit bags, pads, bats, helmets on hooks, a team shirt on the wall
    for (const s of [-1, 1]) { sol.box(0.5, 0.08, 6.5, "#6a4a30", O.x + s * 4.4, 0.46, 3.6); for (let z = 1; z <= 6; z += 1.6) sol.box(0.45, 0.45, 0.08, "#4a3420", O.x + s * 4.4, 0.22, z); }
    for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, z = 1.4 + Math.floor(i / 2) * 2; sol.box(0.5, 0.36, 0.9, ["#1d3570", "#2f86d6", "#3a3a3a"][i % 3], O.x + s * 4.1, 0.18, z); }
    for (let i = 0; i < 5; i++) { const z = 1.6 + i * 1.1; sol.ball(0.13, "#1d3570", O.x - 4.85, 1.9, z, 1, 0.9); sol.box(0.05, 0.12, 0.24, "#cfd4da", O.x - 4.8, 1.82, z); sol.box(0.08, 0.85, 0.12, "#ecd29c", O.x + 4.85, 0.6, z); sol.box(0.2, 0.7, 0.12, "#f6f2e6", O.x + 4.75, 0.35, z + 0.3); }
    sol.box(0.05, 0.9, 0.7, "#2f86d6", O.x - 4.95, 2.3, 4.8); sol.box(0.06, 0.12, 0.5, "#f08a2a", O.x - 4.93, 2.45, 4.8);
    // a low table with bottles and towels by the glass
    sol.box(1.4, 0.06, 0.6, "#e8e8ec", O.x + 1.8, 0.75, 0.6); sol.box(0.08, 0.72, 0.5, "#a8acb4", O.x + 1.2, 0.37, 0.6); sol.box(0.08, 0.72, 0.5, "#a8acb4", O.x + 2.4, 0.37, 0.6);
    for (let k = 0; k < 5; k++) sol.cyl(0.035, 0.035, 0.22, ["#5aa0ff", "#f08a2a", "#ffffff"][k % 3], O.x + 1.3 + k * 0.22, 0.89, 0.55, 8);
    // downlights and a cool spill from the glass
    for (const [x, z] of [[-2, 2], [2, 2], [-2, 5], [2, 5]]) { const pl = new THREE.PointLight("#fff0dc", 2.2, 7, 1.5); pl.position.set(O.x + x, 3.2, z); G.add(pl); const bulb = glowSprite("#fff4e0", 0.35); bulb.position.set(O.x + x, 3.36, z); G.add(bulb); }
    const sl = new THREE.SpotLight("#cfe0ff", 30, 14, 0.9, 0.6, 1.2); sl.position.set(O.x, 3.0, -1.5); sl.target.position.set(O.x, 0.8, 3); G.add(sl, sl.target);
    const sm = sol.mesh(); shadows(sm); G.add(sm);
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const S = setMood(set ?? "night"), A = MOODS[S], grp = S === "dress" ? "dress" : "wank";
    for (const k in this.sets) this.sets[k].visible = k === grp;
    this.sky.visible = grp === "wank";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, grp === "wank" ? 6 : 4, 160);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = A.sunI;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (grp === "wank") this.updateWank(t, cam, shotIdx, S);
  }
}
void lerp; void ease; void GATE;
export { ease, lerp, eout };
