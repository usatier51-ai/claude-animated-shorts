// The four sets of THE RIVER BOY, each in its own corner of the world (only the one in shot is shown):
//  RIVER  - the Ajnar at Biaora: banks, ghat steps, the town on the far bank (flat-roof houses, water tanks, a temple,
//           neem and palm trees, poles), floating trash that thins as he cleans, water from murky to blue, the calendar
//  STUDIO - Dr. Did You Know's blue cyclorama: the map board (India, then the flight to Moscow), the giant phone, the
//           invitation envelope, the two finale screens and the "Start where you are." banner
//  MOSCOW - Red Square in snow: the red wall, the clock tower, the onion-dome cathedral, lamps, snowfall
//  FORUM  - the hall: the big screen, flags of 48 countries, the delegates' tables
// A shadow-casting sun per mood, a sky dome for the outdoor sets. Units: metres. Self-lit things are on NOINK.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import {
  T, RIVER, STUDIO, MAPB, PHONE, ENV, SCREENS, MOSCOW, FORUM, CAL, GHAT_TOP, WATER_Y, HALF_W, groundY, trashAt, calDayF, moodAt, setMood, snowAt,
  hrand, seg, ease, back, eout, clamp, lerp, deg, type Mood,
} from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 24) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };
let _glow: THREE.Texture | null = null; const GLOW = () => (_glow ??= glowTex("rgba(255,255,255,1)"));
const glowSprite = (col: THREE.ColorRepresentation, s: number) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(s); g.layers.set(NOINK); return g; };
const selfLit = (m: THREE.Mesh) => { m.layers.set(NOINK); return m; };
const shadows = (o: THREE.Object3D, cast = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = true; } });

// ---------------- painted textures ----------------
const wrap9 = (W: number, H: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) fn(ox, oy); };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string, sx = 1, sy = 1) => {
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.save(); g.translate(x, y); g.scale(sx, sy); g.fillStyle = gr; g.fillRect(-r1, -r1, 2 * r1, 2 * r1); g.restore();
};
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** dry-season bank: dusty grass, bare earth patches, tufts (seamless, white-ish so vertex colours tint it) */
const groundTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#e9e3d0"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, R = 20 + r() * 60, c0 = r() < 0.5 ? "rgba(190,170,130,0.55)" : "rgba(255,250,235,0.5)"; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, R, c0, "rgba(255,255,255,0)")); }
  g.lineWidth = 1.6;
  for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(120,130,70,0.45)" : "rgba(160,150,90,0.45)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 6); g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(110,90,60,0.35)"; g.fillRect(r() * S, r() * S, 2, 2); }
  return tex(c);
};
const waterTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(9);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, R = 40 + r() * 90; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 5, R, "rgba(170,175,175,0.35)", "rgba(170,175,175,0)", 2.5, 0.6)); }
  g.lineCap = "round";
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, L = 20 + r() * 60, lit = r() < 0.6;
    wrap9(S, S, (ox, oy) => { g.strokeStyle = lit ? "rgba(255,255,255,0.9)" : "rgba(120,130,130,0.45)"; g.lineWidth = lit ? 2.2 : 1.6; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + L / 2, y + oy - 3, x + ox + L, y + oy); g.stroke(); });
  }
  return tex(c);
};
const stoneTex = () => {
  const [c, g] = canvas(256, 256), r = rng(12);
  g.fillStyle = "#d9c7a2"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) { g.fillStyle = `rgba(${150 + r() * 40},${120 + r() * 30},${80 + r() * 20},0.35)`; g.fillRect(x + 2, y + 2, 60, 28); }
  g.strokeStyle = "rgba(90,70,45,0.5)"; g.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  return tex(c);
};
const cobbleTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(31);
  g.fillStyle = "#6e6a68"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < S; x += 24) { const v = 95 + r() * 40; g.fillStyle = `rgb(${v},${v - 4},${v - 8})`; rr(g, x + 1.5, y + 1.5, 21, 13, 4); g.fill(); }
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, R = 30 + r() * 70; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 6, R, "rgba(245,248,252,0.95)", "rgba(245,248,252,0)", 1.4, 1)); }
  for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(r() * S, r() * S, 2, 2); }
  return tex(c);
};
const carpetTex = () => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#2b3f7a"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(240,200,90,0.35)"; g.lineWidth = 3;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(128, 16 + k * 0); g.lineTo(240 - k * 28, 128); g.lineTo(128, 240 - k * 0); g.lineTo(16 + k * 28, 128); g.closePath(); g.stroke(); }
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1);
  return tex(c);
};
const panelTex = () => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#c9b28c"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(8, 8, 112, 240); g.fillRect(136, 8, 112, 240);
  g.strokeStyle = "rgba(90,60,30,0.45)"; g.lineWidth = 3; g.strokeRect(8, 8, 112, 240); g.strokeRect(136, 8, 112, 240);
  return tex(c);
};
/** vertical stripes for the onion domes (UV u runs round the dome; tilted so they spiral) */
const domeTex = (a: string, b: string, n = 8, tilt = 0.6) => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.fillStyle = b;
  for (let k = -n; k < 2 * n; k++) { const x = (k * 256) / n; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 128 / n, 256); g.lineTo(x + 128 / n + 256 * tilt, 0); g.lineTo(x + 256 * tilt, 0); g.fill(); }
  return tex(c);
};
/** stylised flags (two of them real: India and Russia, by the delegate from India) */
const flagTex = (i: number) => {
  const [c, g] = canvas(192, 128);
  const P = ["#d8392d", "#ffffff", "#2f62c4", "#1f8a4c", "#f2c230", "#111827", "#0f9fb5", "#7a2c8f", "#f28b30"];
  const pick = (k: number) => P[Math.floor(hrand(i, k) * P.length)];
  if (i === 0) { // India
    ["#ff9933", "#ffffff", "#138808"].forEach((col, k) => { g.fillStyle = col; g.fillRect(0, (k * 128) / 3, 192, 128 / 3 + 1); });
    g.strokeStyle = "#000080"; g.lineWidth = 2.5; g.beginPath(); g.arc(96, 64, 15, 0, 7); g.stroke();
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; g.beginPath(); g.moveTo(96, 64); g.lineTo(96 + Math.cos(a) * 15, 64 + Math.sin(a) * 15); g.lineWidth = 1; g.stroke(); }
    return tex(c);
  }
  if (i === 1) { ["#ffffff", "#1c3f94", "#d52b1e"].forEach((col, k) => { g.fillStyle = col; g.fillRect(0, (k * 128) / 3, 192, 128 / 3 + 1); }); return tex(c); } // Russia
  const kind = Math.floor(hrand(i, 9) * 6);
  const a = pick(1), b0 = pick(2), b = b0 === a ? "#ffffff" : b0, d0 = pick(3), d = d0 === b ? "#111827" : d0;
  if (kind === 0) { [a, b, d].forEach((col, k) => { g.fillStyle = col; g.fillRect((k * 192) / 3, 0, 192 / 3 + 1, 128); }); }
  else if (kind === 1) { [a, b, d].forEach((col, k) => { g.fillStyle = col; g.fillRect(0, (k * 128) / 3, 192, 128 / 3 + 1); }); }
  else if (kind === 2) { g.fillStyle = a; g.fillRect(0, 0, 192, 128); g.fillStyle = b; g.fillRect(52, 0, 22, 128); g.fillRect(0, 53, 192, 22); }
  else if (kind === 3) { g.fillStyle = a === "#ffffff" ? "#d8392d" : a; g.fillRect(0, 0, 192, 128); g.fillStyle = b; g.beginPath(); g.arc(96, 64, 30, 0, 7); g.fill(); }
  else if (kind === 4) { g.fillStyle = a; g.fillRect(0, 0, 192, 64); g.fillStyle = b; g.fillRect(0, 64, 192, 64); g.fillStyle = d; g.beginPath(); g.moveTo(0, 0); g.lineTo(80, 64); g.lineTo(0, 128); g.fill(); }
  else { g.fillStyle = a; g.fillRect(0, 0, 192, 128); g.fillStyle = b; g.beginPath(); for (let k = 0; k < 10; k++) { const R = k % 2 ? 12 : 28, an = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(96 + Math.cos(an) * R, 64 + Math.sin(an) * R); } g.fill(); }
  return tex(c);
};
const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const [c, g] = canvas(w, h); draw(g); const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const sparkle = (g: CanvasRenderingContext2D, x: number, y: number, R: number, col: string) => {
  g.fillStyle = col; g.beginPath();
  for (let k = 0; k < 8; k++) { const r = k % 2 ? R * 0.22 : R, a = (k * Math.PI) / 4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.fill();
};
const heartPath = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.beginPath(); g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 1.1, y - s * 0.45, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.45, x, y + s * 0.35); g.closePath();
};

// ---------------- maps ----------------
// rough outlines (lon, lat): India (incl. J&K and Ladakh), Madhya Pradesh, and for the route map Arabia/Eurasia
const INDIA: [number, number][] = [[73.9, 36.8], [75.5, 36.9], [77.8, 35.6], [79.3, 34.0], [78.8, 32.6], [79.2, 31.3], [80.6, 30.4], [80.1, 28.8], [81.6, 27.9], [83.3, 27.4], [84.6, 27.3], [86.0, 26.6], [88.1, 26.4],
  [88.2, 27.1], [88.8, 27.3], [88.9, 26.9], [89.8, 26.7], [91.5, 26.8], [92.1, 26.9], [92.0, 27.5], [93.8, 28.8], [95.4, 29.0], [96.5, 28.5], [97.3, 28.1], [96.9, 27.3], [95.6, 26.9], [95.0, 26.0], [94.6, 25.2],
  [94.2, 23.9], [93.3, 23.1], [93.2, 22.0], [92.6, 22.0], [92.4, 23.5], [91.8, 23.0], [91.4, 24.0], [92.1, 24.4], [92.4, 24.9], [91.8, 25.2], [90.0, 25.2], [89.8, 25.9], [89.0, 25.9], [88.6, 26.2],
  [88.1, 25.5], [88.6, 24.3], [88.7, 23.2], [88.9, 22.0], [89.0, 21.7], [88.0, 21.6], [87.0, 21.4], [86.5, 20.2], [85.0, 19.3], [84.0, 18.3], [82.3, 17.0], [81.2, 16.2], [80.3, 15.7], [80.2, 13.5],
  [79.9, 12.0], [79.8, 10.3], [79.2, 9.2], [78.2, 8.9], [77.5, 8.1], [76.5, 8.9], [76.2, 10.0], [75.5, 11.8], [74.8, 13.0], [74.1, 14.8], [73.4, 16.5], [72.9, 18.8], [72.8, 20.7], [72.6, 21.4], [72.2, 21.2],
  [71.0, 20.8], [70.0, 21.0], [69.0, 22.3], [70.0, 22.8], [68.6, 23.6], [68.2, 23.7], [69.5, 24.3], [71.0, 24.4], [70.6, 25.7], [70.1, 26.4], [69.5, 27.0], [70.4, 28.0], [71.9, 27.9], [72.9, 29.0],
  [73.4, 29.9], [74.5, 31.0], [74.6, 31.9], [75.3, 32.3], [74.6, 32.8], [74.2, 33.4], [73.9, 34.4], [73.9, 35.4], [74.3, 35.9]];
const MP: [number, number][] = [[74.0, 22.0], [74.4, 21.6], [76.0, 21.4], [77.5, 21.4], [78.5, 21.6], [80.0, 21.6], [80.6, 21.3], [81.0, 22.0], [82.0, 22.6], [82.7, 23.0], [82.2, 24.0], [81.5, 24.9],
  [80.2, 25.3], [79.0, 25.0], [78.6, 26.3], [78.2, 26.8], [77.0, 26.6], [76.4, 25.6], [75.4, 24.9], [74.8, 24.5], [75.0, 23.6], [74.4, 23.2]];
const EURASIA: [number, number][] = [[26, 66], [104, 66], [104, 22], [97, 16], [94, 19], [92, 21], [89, 21.8], [88, 24], [80, 30], [70, 25], [66, 25.2], [62, 25.3], [57.5, 25.7], [56.3, 27], [52, 27.6], [50, 30],
  [48, 29.6], [50, 26], [51.5, 24], [56, 24.5], [59.6, 22.5], [57, 18.9], [52, 16.3], [45, 12.9], [43.3, 12.7], [42.5, 15], [39, 21.5], [35, 28], [34.2, 31.2], [26, 31.4]];
const BIAORA = [76.91, 23.92], MOSCOW_LL = [37.62, 55.75];
const BW = 5, BH = 5.6, CW = 1024, CH = Math.round((CW * BH) / BW);
const pIndia = (lon: number, lat: number) => [70 + (lon - 67.5) * 29, 150 + (37.5 - lat) * 31.25];
const pRoute = (lon: number, lat: number) => [32 + (lon - 28) * 13.3, 150 + (62 - lat) * 16.3];
/** where a (canvas px) point of the board sits on the board in board-local metres */
const boardXY = (px: number, py: number) => new THREE.Vector2((px / CW - 0.5) * BW, (0.5 - py / CH) * BH);
const routeAt = (u: number) => {
  const a = pRoute(BIAORA[0], BIAORA[1]), b = pRoute(MOSCOW_LL[0], MOSCOW_LL[1]), c = [(a[0] + b[0]) / 2 + 120, (a[1] + b[1]) / 2 - 40];
  const x = (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], y = (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1];
  const dx = 2 * (1 - u) * (c[0] - a[0]) + 2 * u * (b[0] - c[0]), dy = 2 * (1 - u) * (c[1] - a[1]) + 2 * u * (b[1] - c[1]);
  return { x, y, ang: Math.atan2(dy, dx) };
};
const poly = (g: CanvasRenderingContext2D, pts: [number, number][], f: (lon: number, lat: number) => number[]) => { g.beginPath(); pts.forEach(([lo, la]) => { const [x, y] = f(lo, la); g.lineTo(x, y); }); g.closePath(); };
const plane2d = (g: CanvasRenderingContext2D, x: number, y: number, ang: number, s: number) => {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.fillStyle = "#ffffff"; g.strokeStyle = "#1b2440"; g.lineWidth = 2.5 / s * 1.5;
  g.beginPath(); g.moveTo(26, 0); g.quadraticCurveTo(22, -5, 10, -5); g.lineTo(4, -5); g.lineTo(-6, -26); g.lineTo(-13, -26); g.lineTo(-7, -5); g.lineTo(-18, -5); g.lineTo(-24, -13); g.lineTo(-28, -13);
  g.lineTo(-25, 0); g.lineTo(-28, 13); g.lineTo(-24, 13); g.lineTo(-18, 5); g.lineTo(-7, 5); g.lineTo(-13, 26); g.lineTo(-6, 26); g.lineTo(4, 5); g.lineTo(10, 5); g.quadraticCurveTo(22, 5, 26, 0);
  g.fill(); g.stroke(); g.restore();
};

/** a painted river view (the clip on the phone): dirty -> cleaner, with a tiny figure and his sack */
const paintClip = (g: CanvasRenderingContext2D, w: number, h: number, clean: number, ph: number) => {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.42); sky.addColorStop(0, "#5aa7e8"); sky.addColorStop(1, "#f6dcb0");
  g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.42);
  for (let k = 0; k < 9; k++) { const x = k * w / 8 - 20, hh = 40 + hrand(k, 1) * 70; g.fillStyle = ["#f2c6a0", "#9fd3c7", "#f6e3a1", "#f4a6a6", "#ffffff"][k % 5]; g.fillRect(x, h * 0.42 - hh, w / 8 - 6, hh); g.fillStyle = "#222"; g.fillRect(x + 8, h * 0.42 - hh - 14, 16, 14); }
  g.fillStyle = "#6f8f3a"; g.fillRect(0, h * 0.42, w, h * 0.06);
  const wc = new THREE.Color("#5d6b3c").lerp(new THREE.Color("#3f8fb0"), clean);
  g.fillStyle = "#" + wc.getHexString(); g.fillRect(0, h * 0.48, w, h * 0.36);
  for (let i = 0; i < 70 * (1 - clean) + 6; i++) { const x = hrand(i, 3) * w, y = h * 0.5 + hrand(i, 4) * h * 0.32; g.fillStyle = ["#e8eef2", "#7fc4a8", "#f2f2f2", "#d84a3a", "#3a3f8f"][i % 5]; g.save(); g.translate(x, y); g.rotate(hrand(i, 5) * 3); g.fillRect(-9, -3, 18, 7); g.restore(); }
  g.fillStyle = "#a07a4c"; g.fillRect(0, h * 0.84, w, h * 0.16);
  // the figure: striped shirt, a sack, bending to pick up a bottle
  const fx = w * 0.55, fy = h * 0.66, b = Math.sin(ph * 6) * 4;
  g.fillStyle = "#1d1a18"; g.beginPath(); g.arc(fx, fy - 70 + b, 14, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.fillRect(fx - 14, fy - 56 + b, 28, 40); g.fillStyle = "#2f62c4"; for (let k = 0; k < 4; k++) g.fillRect(fx - 14, fy - 52 + b + k * 10, 28, 4);
  g.fillStyle = "#c9b48a"; g.beginPath(); g.ellipse(fx + 26, fy - 22 + b, 14, 20, 0.3, 0, 7); g.fill();
};

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number };
const MOODS: Record<Mood, MoodP> = {
  india: { top: "#3d7fd8", hor: "#f6dfb8", fog: "#ecd9b9", sun: [-0.5, 0.62, -0.6], sunCol: "#fff0d6", lit: [1.66, 1.48, 1.2], shade: [0.5, 0.48, 0.72], lift: [0.05, 0.05, 0.12], sat: 1.1, char: [1.0, 0.94, 0.88], glow: 0.4, near: 220, far: 1500 },
  studio: { top: "#1d27a0", hor: "#2b3fc4", fog: "#2b3fc4", sun: [-0.35, 0.78, 0.55], sunCol: "#ffffff", lit: [1.55, 1.53, 1.52], shade: [0.55, 0.6, 0.98], lift: [0.04, 0.05, 0.16], sat: 1.06, char: [1.0, 0.98, 1.0], glow: 0, near: 600, far: 3000 },
  moscow: { top: "#7d8ba3", hor: "#d3d9e2", fog: "#cfd6e0", sun: [0.4, 0.62, 0.68], sunCol: "#eef3fa", lit: [1.3, 1.34, 1.42], shade: [0.6, 0.65, 0.8], lift: [0.05, 0.06, 0.1], sat: 0.95, char: [0.97, 0.98, 1.0], glow: 0, near: 50, far: 420 },
  forum: { top: "#2a2a35", hor: "#3a3a48", fog: "#2a2a35", sun: [0.25, 0.82, 0.52], sunCol: "#fff2dc", lit: [1.52, 1.42, 1.28], shade: [0.62, 0.56, 0.66], lift: [0.06, 0.05, 0.08], sat: 1.05, char: [1.0, 0.96, 0.92], glow: 0, near: 600, far: 3000 },
};
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

type CanvasTex = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
const canvasTex = (w: number, h: number): CanvasTex => { const [cv, g] = canvas(w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, g, tex: t, key: "" }; };
const basic = (map: THREE.Texture, o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, ...o });

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { river: new THREE.Group(), studio: new THREE.Group(), moscow: new THREE.Group(), forum: new THREE.Group() };
  // river
  water!: THREE.Mesh; waterTex!: THREE.Texture;
  trash: { mesh: THREE.InstancedMesh; base: { x: number; y: number; z: number; ry: number; s: number; rank: number; float: boolean; sx: number; sy: number; sz: number }[] }[] = [];
  cal!: { base: CanvasTex; flip: CanvasTex; flipMesh: THREE.Mesh };
  birds: THREE.Group[] = [];
  // studio
  board!: CanvasTex; pin!: THREE.Group; toyPlane!: THREE.Group; mapG!: THREE.Group;
  label!: CanvasTex; labelMesh!: THREE.Mesh;
  phone!: CanvasTex; phoneG!: THREE.Group; hearts: THREE.Sprite[] = [];
  envG!: THREE.Group; flap!: THREE.Group; letter!: THREE.Mesh;
  screenMats: THREE.MeshBasicMaterial[] = []; screensG!: THREE.Group; banner!: THREE.Group;
  sparkles: THREE.Sprite[] = [];
  // moscow
  snow: THREE.Points;
  starGlow!: THREE.Sprite; lampGlows: THREE.Sprite[] = [];
  // forum
  flags: { mesh: THREE.Mesh; base: Float32Array; ph: number }[] = [];
  fscreen!: CanvasTex;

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
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          float e = max(vP.y, 0.0);
          vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.6, e), 0.65));
          float sd = max(dot(normalize(vP), normalize(sunDir)), 0.0);
          c += sunCol * glow * (0.55 * pow(sd, 6.0) + 0.9 * pow(sd, 60.0)) * (1.0 - 0.6 * smoothstep(0.0, 0.5, e));
          // soft fair-weather clouds
          vec2 q = vec2(atan(vP.z, vP.x) * 3.0 + time * 0.004, e * 9.0);
          float cl = smoothstep(0.55, 0.8, n2(q * 2.0) * 0.65 + n2(q * 5.0) * 0.35) * smoothstep(0.03, 0.12, e) * (1.0 - smoothstep(0.35, 0.6, e));
          c = mix(c, vec3(1.0, 0.99, 0.97) * (0.9 + 0.2 * e), cl * 0.8 * glow / 0.4 * step(0.01, glow));
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.buildRiver(this.sets.river);
    this.buildStudio(this.sets.studio);
    this.buildMoscow(this.sets.moscow);
    this.buildForum(this.sets.forum);
    // snowfall (Moscow)
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3), r = rng(99);
    for (let i = 0; i < sp.length; i++) sp[i] = r();
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const flake = (() => { const [c, g] = canvas(32, 32); blob(g, 16, 16, 2, 15, "rgba(255,255,255,1)", "rgba(255,255,255,0)"); return tex(c); })();
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: flake, size: 0.09, transparent: true, depthWrite: false, color: "#ffffff", fog: false }));
    this.snow.frustumCulled = false; this.snow.layers.set(NOINK); Rt.add(this.snow);
  }

  // ======================= RIVER =======================
  buildRiver(G: THREE.Group) {
    const O = RIVER;
    // ---- ground: banks and the bed, vertex-coloured (mud by the water, dusty grass above) ----
    const tg = new THREE.PlaneGeometry(700, 500, 350, 250); tg.rotateX(-Math.PI / 2);
    const tp = tg.attributes.position as THREE.BufferAttribute, col = new Float32Array(tp.count * 3);
    const mud = new THREE.Color("#7a6446"), sand = new THREE.Color("#c9a978"), grass = new THREE.Color("#a9a463"), dry = new THREE.Color("#cdb487");
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i) + O.x, z = tp.getZ(i) + O.z, y = groundY(x, z);
      tp.setY(i, y);
      const c = y < WATER_Y + 0.25 ? mud.clone() : y < 0.3 ? mud.clone().lerp(sand, seg(y, WATER_Y + 0.25, 0.3)) : sand.clone().lerp(grass, seg(y, 0.3, 0.6)).lerp(dry, 0.5 + 0.5 * Math.sin(x * 0.09) * Math.sin(z * 0.13));
      col.set([c.r, c.g, c.b], i * 3);
    }
    tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
    const gt = groundTex(); gt.repeat.set(700 / 12, 500 / 12);
    const ground = new THREE.Mesh(tg, lam({ map: gt, vertexColors: true })); ground.position.copy(O); ground.receiveShadow = true; G.add(ground);
    // ---- water: murky green-brown -> blue as he cleans; ripples drift downstream (+x) ----
    this.waterTex = waterTex();
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(700, 40), new THREE.ShaderMaterial({
      fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { base: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, rip: { value: null }, off: { value: new THREE.Vector2() } }]),
      vertexShader: `varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = viewMatrix * vec4(vW, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 base; uniform vec3 sky; uniform sampler2D rip; uniform vec2 off; varying vec3 vW;
        #include <fog_pars_fragment>
        void main(){
          vec3 V = normalize(cameraPosition - vW);
          float fr = pow(1.0 - max(V.y, 0.0), 4.0);
          float r1 = texture2D(rip, vW.xz / vec2(9.0, 6.0) + off).r, r2 = texture2D(rip, vW.xz / vec2(5.3, 3.7) + vec2(-off.x * 0.6, 0.37)).r;
          float rr = 0.5 * (r1 + r2);
          vec3 c = mix(base, sky, 0.18 + 0.6 * fr) * (0.72 + 0.38 * rr) + vec3(0.9, 0.85, 0.75) * smoothstep(0.94, 1.0, rr) * 0.35;
          gl_FragColor = vec4(c, 1.0);
          #include <fog_fragment>
        }`,
    }));
    (this.water.material as THREE.ShaderMaterial).uniforms.rip.value = this.waterTex;
    this.water.layers.set(NOINK);
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(O.x, WATER_Y, O.z); G.add(this.water);
    // ---- ghat steps down to the water on the near bank, the calendar post on the top step ----
    const st = stoneTex(); st.repeat.set(3, 0.5);
    const stoneM = lam({ map: st });
    for (let k = 0; k < 7; k++) {
      const z = -12.6 - k * 0.8, y = WATER_Y - 0.4 + k * 0.28;
      const b = box(13, 0.8, 0.8, stoneM, O.x - 9, y - 0.4 + 0.28, z); shadows(b); G.add(b);
    }
    const top = box(13, 1.6, 6, stoneM, O.x - 9, GHAT_TOP - 0.8, -20.2); shadows(top); G.add(top);
    // little shrine niche + bells at the ghat
    const sol = new Solids();
    sol.box(1.2, 1.5, 1.0, "#e9e1cf", O.x - 3.6, GHAT_TOP + 0.75, -21.5); sol.box(1.5, 0.25, 1.3, "#d9823a", O.x - 3.6, GHAT_TOP + 1.6, -21.5); sol.box(0.5, 0.6, 0.1, "#f2a03a", O.x - 3.6, GHAT_TOP + 0.75, -20.98);
    // ---- the calendar on its post ----
    const calG = new THREE.Group(); calG.position.set(CAL.x, groundY(CAL.x, CAL.z) + 0.05, CAL.z);
    calG.position.y = GHAT_TOP;
    const post = cyl(0.07, 0.07, 2.2, lam({ color: "#5a4632" }), 0, 1.1, -0.05); shadows(post); calG.add(post);
    const bk = box(1.3, 1.6, 0.06, lam({ color: "#3a3a3a" }), 0, 2.0, 0); shadows(bk); calG.add(bk);
    const base = canvasTex(256, 320), flip = canvasTex(256, 320);
    const pg = new THREE.PlaneGeometry(1.2, 1.5);
    const bm = new THREE.Mesh(pg, lam({ map: base.tex })); bm.position.set(0, 2.0, 0.035); bm.receiveShadow = true; calG.add(bm);
    const fg = pg.clone(); fg.translate(0, -0.75, 0);
    const fm = new THREE.Mesh(fg, lam({ map: flip.tex, side: THREE.DoubleSide })); fm.position.set(0, 2.75, 0.045); calG.add(fm);
    const rings = new Solids(); for (const x of [-0.35, 0, 0.35]) rings.cyl(0.03, 0.03, 0.12, "#bbbbbb", x, 2.78, 0.05, 6);
    calG.add(rings.mesh());
    calG.rotation.y = 0.05;
    G.add(calG);
    this.cal = { base, flip, flipMesh: fm };
    // ---- the town on the far bank (and a little on the near bank) ----
    const PAL = ["#f2c6a0", "#f6e3a1", "#9fd3c7", "#f4a6a6", "#fbf7ee", "#c7d6f0", "#e8b04a", "#b5d99c", "#e7c1e6", "#f0d9b5"];
    const r = rng(41);
    const house = (x: number, z: number, w: number, d: number, fl: number, c: string, face: number) => {
      const y0 = Math.min(groundY(x - w / 2, z), groundY(x + w / 2, z), groundY(x, z - d / 2), groundY(x, z + d / 2)) - 0.3;
      const h = fl * 3.1;
      sol.box(w, h + 0.3, d, c, x, y0 + (h + 0.3) / 2, z);
      sol.box(w + 0.2, 0.7, d + 0.2, c === "#fbf7ee" ? "#e6dccb" : "#fbf7ee", x, y0 + h + 0.3 + 0.35, z); // parapet band
      sol.box(w - 0.4, 0.05, d - 0.4, "#9a8f80", x, y0 + h + 0.66, z);
      const fz = z + (face * d) / 2;
      for (let f = 0; f < fl; f++) for (let k = 0; k < Math.max(1, Math.floor(w / 2.6)); k++) {
        const n = Math.max(1, Math.floor(w / 2.6)), wx = x - w / 2 + (w / n) * (k + 0.5), wy = y0 + 0.3 + f * 3.1 + 1.7;
        if (f === 0 && k === Math.floor(n / 2)) { sol.box(1.1, 2.2, 0.12, "#6b3b22", wx, y0 + 0.3 + 1.1, fz + face * 0.04); continue; }
        sol.box(1.0, 1.2, 0.12, "#3c4a5c", wx, wy, fz + face * 0.04);
        sol.box(1.3, 0.12, 0.35, "#e3d6c2", wx, wy + 0.72, fz + face * 0.15);               // chajja over the window
        if (f > 0 && r() < 0.35) { sol.box(w * 0.5, 0.15, 0.9, "#e3d6c2", x, y0 + 0.3 + f * 3.1, fz + face * 0.45); sol.box(w * 0.5, 0.8, 0.06, PAL[(k + f) % PAL.length], x, y0 + 0.75 + f * 3.1, fz + face * 0.88); }
      }
      if (r() < 0.65) { const tx = x + (r() - 0.5) * (w - 2), tz = z + (r() - 0.5) * (d - 2); sol.cyl(0.65, 0.65, 1.3, r() < 0.7 ? "#1d1d1f" : "#2f62c4", tx, y0 + h + 0.3 + 0.7 + 0.65, tz, 12); sol.box(0.9, 0.7, 0.9, "#9a8f80", tx, y0 + h + 0.3 + 0.7 + 0.0, tz); }
      if (r() < 0.25) { sol.box(0.1, 1.6, 0.1, "#777", x + w / 2 - 0.5, y0 + h + 1.8, z); sol.box(1.4, 0.06, 0.06, "#777", x + w / 2 - 0.5, y0 + h + 2.4, z); } // antenna
    };
    for (let row = 0; row < 4; row++) for (let x = -150; x < 150; ) {
      const w = 5 + r() * 5, d = 6 + r() * 3, fl = 1 + Math.floor(r() * 3), z = 21 + row * 13 + r() * 2.5 + Math.sin(x * 0.04) * 2;
      if (!(Math.abs(x - 14) < 8 && row === 0)) house(O.x + x + w / 2, O.z + z, w, d, fl, PAL[Math.floor(r() * PAL.length)], -1);
      x += w + 0.4 + (r() < 0.2 ? 4 + r() * 6 : 0);
    }
    for (let x = -120; x < 120; ) { // the near bank, behind the ghat
      const w = 5 + r() * 5, d = 6 + r() * 3, fl = 1 + Math.floor(r() * 3), z = -(30 + r() * 4);
      if (Math.abs(x + 9) > 9) house(O.x + x + w / 2, O.z + z, w, d, fl, PAL[Math.floor(r() * PAL.length)], 1);
      x += w + 0.6 + (r() < 0.3 ? 5 : 0);
    }
    // the temple on the far bank: plinth, mandapa, shikhara, saffron flag
    const tx = O.x + 14, tz = O.z + 24, ty = groundY(tx, tz);
    sol.box(9, 1.2, 9, "#e6d5b5", tx, ty + 0.3, tz);
    sol.box(6, 3.2, 6, "#f4efe4", tx, ty + 2.5, tz);
    for (const dx of [-2.4, 2.4]) sol.cyl(0.22, 0.22, 3.2, "#f4efe4", tx + dx, ty + 2.5, tz - 3.6, 8);
    sol.box(6, 0.4, 2, "#f2a03a", tx, ty + 4.2, tz - 3.6);
    for (let k = 0; k < 7; k++) { const s = 4.6 - k * 0.6; sol.cyl(s * 0.55, s * 0.6, 1.3, k % 2 ? "#f2a03a" : "#fbf3e4", tx, ty + 4.7 + k * 1.2, tz + 0.5, 8); }
    sol.ball(0.6, "#e8b04a", tx, ty + 13.4, tz + 0.5, 1);
    sol.box(0.06, 2.6, 0.06, "#6b4a2a", tx, ty + 14.8, tz + 0.5);
    const flagM = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), lam({ color: "#ff8a1e", side: THREE.DoubleSide })); flagM.position.set(tx + 0.68, ty + 15.6, tz + 0.5); flagM.name = "templeFlag"; G.add(flagM);
    // trees: neem (round canopies) and palms; poles with drooping wires along the bank roads
    const tree = (x: number, z: number, s: number) => {
      const y = groundY(x, z);
      sol.cyl(0.18 * s, 0.28 * s, 3.2 * s, "#6b4a32", x, y + 1.6 * s, z, 7);
      for (let k = 0; k < 4; k++) sol.ball((1.5 + r() * 0.8) * s, k % 2 ? "#4f7f35" : "#5f9140", x + (r() - 0.5) * 2.2 * s, y + (3.6 + r() * 1.4) * s, z + (r() - 0.5) * 2.2 * s, 1, 0.8);
    };
    const palm = (x: number, z: number, s: number) => {
      const y = groundY(x, z);
      for (let k = 0; k < 6; k++) sol.cyl(0.16 * s, 0.2 * s, 1.3 * s, k % 2 ? "#8a6a44" : "#7a5a3a", x + Math.sin(k * 0.3) * 0.15 * k * s, y + (0.65 + k * 1.25) * s, z, 6);
      const hx = x + Math.sin(1.5) * 0.9 * s, hy = y + 7.6 * s;
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, g = new THREE.ConeGeometry(0.35 * s, 3.4 * s, 4); g.rotateZ(Math.PI / 2 + 0.5); g.rotateY(a); g.translate(Math.cos(a) * 1.4 * s, -0.3 * s, -Math.sin(a) * 1.4 * s); sol.add(g, "#3f8a3a", hx, hy, z); }
    };
    for (let i = 0; i < 70; i++) { const x = O.x - 160 + r() * 320, far = r() < 0.6, z = O.z + (far ? 16.5 + r() * 3 : -(16.5 + r() * 9)); if (!far && x > O.x - 19 && x < O.x + 15) continue; (r() < 0.65 ? tree : palm)(x, z, 0.8 + r() * 0.6); }
    for (let i = 0; i < 40; i++) { const x = O.x - 160 + r() * 320, z = O.z + 70 + r() * 60; tree(x, z, 1 + r() * 0.8); }
    for (let x = -150; x < 150; x += 22) { const z = O.z + 18.5, y = groundY(O.x + x, z); sol.cyl(0.1, 0.13, 8, "#8b8b85", O.x + x, y + 4, z, 6); sol.box(1.6, 0.12, 0.12, "#6b6b66", O.x + x, y + 7.6, z); }
    for (let x = -150; x < 128; x += 22) for (const dx of [-0.7, 0.7]) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(new THREE.Vector3(O.x + x + u * 22 + dx, groundY(O.x + x, O.z + 18.5) + 7.6 - Math.sin(u * Math.PI) * 0.7, O.z + 18.5)); }
      G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#2a2a2a" })));
    }
    // distant hills
    for (let i = 0; i < 9; i++) { const x = O.x - 400 + i * 100 + r() * 40, z = O.z + 260 + r() * 80; sol.ball(70 + r() * 40, "#8f9a6a", x, -30, z, 2, 0.45); }
    for (let i = 0; i < 9; i++) { const x = O.x - 400 + i * 100 + r() * 40, z = O.z - 260 - r() * 80; sol.ball(70 + r() * 40, "#8f9a6a", x, -30, z, 2, 0.45); }
    const town = sol.mesh(); shadows(town); G.add(town);
    // ---- the trash: bottles, bags, and matted rafts of rubbish; banks too ----
    const make = (geo: THREE.BufferGeometry, n: number, cols: string[], spot: (i: number) => { x: number; z: number; float: boolean }, sc: () => [number, number, number]) => {
      const m = new THREE.InstancedMesh(geo, lam({ color: "#ffffff" }), n);
      const base = [];
      for (let i = 0; i < n; i++) {
        const s = spot(i), [sx, sy, sz] = sc();
        const y = s.float ? WATER_Y + 0.03 : groundY(s.x, s.z) + 0.04;
        base.push({ x: s.x, y, z: s.z, ry: r() * 6.28, s: 1, rank: Math.abs(s.x - (O.x - 4)) * 0.7 + Math.abs(s.z + 6) * 0.6 + r() * 26, float: s.float, sx, sy, sz });
        m.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)]));
      }
      m.castShadow = true; m.receiveShadow = true;
      G.add(m); this.trash.push({ mesh: m, base });
    };
    const spot = () => { const bank = r() < 0.12; const x = O.x - 90 + r() * 180; if (bank) { const side = r() < 0.5 ? -1 : 1, z = O.z + side * (13.8 + r() * 3.2); return { x, z, float: false }; } const z0 = (r() - 0.5) * 2; return { x, z: O.z + Math.sign(z0) * Math.pow(Math.abs(z0), 0.55) * 13, float: true }; };
    const bottle = new THREE.CylinderGeometry(0.07, 0.07, 0.32, 7); bottle.rotateZ(Math.PI / 2);
    make(bottle, 1600, ["#cfe8f0", "#9ed4e6", "#e8eef2", "#a87b4f", "#3fa34d", "#f2f2f2", "#d84a3a", "#2f62c4"], spot, () => [1, 1, 1]);
    const bag = new THREE.IcosahedronGeometry(0.28, 0);
    make(bag, 520, ["#f4f4f4", "#3a3f8f", "#1c1c1c", "#c94f8a", "#f2d24a", "#2fa36b", "#f4f4f4", "#1c1c1c"], spot, () => [0.6 + r() * 0.6, 0.3, 0.6 + r() * 0.6]);
    const raft = new THREE.IcosahedronGeometry(1, 1);
    make(raft, 55, ["#5a5238", "#6b5a3a", "#4a4a32", "#77704f"], () => { const x = O.x - 90 + r() * 180, z = O.z + (r() - 0.5) * 22; return { x, z, float: true }; }, () => [1.0 + r() * 1.6, 0.05, 0.7 + r() * 1.0]);
    // birds circling high over the river
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group(), m = lam({ color: "#2a2a2a", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), m); w.position.x = s * 0.42; w.name = s < 0 ? "l" : "r"; b.add(w); }
      G.add(b); this.birds.push(b);
    }
  }
  drawCal(t: number) {
    const d = calDayF(t), cur = Math.floor(d), u = d - cur;
    const page = (ct: CanvasTex, day: number) => {
      const key = String(day); if (ct.key === key) return; ct.key = key;
      const g = ct.g; g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 256, 320);
      g.fillStyle = "#d8392d"; g.fillRect(0, 0, 256, 74);
      g.fillStyle = "#ffffff"; g.font = "900 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("JANUARY", 128, 28); g.font = "800 22px sans-serif"; g.fillText("2026", 128, 58);
      g.fillStyle = "#1f2a36"; g.font = "900 150px sans-serif"; g.fillText(String(day), 128, 196);
      g.fillStyle = "#7a7a7a"; g.font = "700 26px sans-serif"; g.fillText(["THU", "FRI", "SAT", "SUN", "MON", "TUE", "WED"][(day - 1) % 7], 128, 290);
      ct.tex.needsUpdate = true;
    };
    page(this.cal.base, Math.min(31, cur + 1)); page(this.cal.flip, cur);
    this.cal.flipMesh.rotation.x = -Math.PI * 0.92 * ease(seg(u, 0.55, 1));
    this.cal.flipMesh.visible = this.cal.flipMesh.rotation.x > -2.85;
  }

  // ======================= STUDIO =======================
  buildStudio(G: THREE.Group) {
    const O = STUDIO;
    // the cyclorama: deep blue with a brighter centre, painted sparkles (like the Dr.'s own picture)
    const cyc = textTex(2048, 1024, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#1a1f86"); gr.addColorStop(0.55, "#2c3ed0"); gr.addColorStop(1, "#3550dc");
      g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
      for (const cx of [256, 1280]) blob(g, cx, 560, 20, 520, "rgba(90,130,255,0.55)", "rgba(90,130,255,0)", 1.3, 0.9);
      const r = rng(6);
      for (let i = 0; i < 70; i++) { const x = r() * 2048, y = 80 + r() * 700, R = 5 + r() * 16; sparkle(g, x, y, R, `rgba(255,${220 + r() * 35},${120 + r() * 80},${0.5 + r() * 0.5})`); }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * 2048, r() * 800, 1 + r() * 2, 0, 7); g.fill(); }
    });
    cyc.wrapS = THREE.RepeatWrapping; cyc.repeat.set(2, 1);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 46, 96, 1, true), basic(cyc, { side: THREE.BackSide, fog: false }));
    wall.position.set(O.x, 23 - 0.05, O.z); selfLit(wall); G.add(wall);
    const floorT = textTex(1024, 1024, (g) => {
      const gr = g.createRadialGradient(512, 512, 40, 512, 512, 512); gr.addColorStop(0, "#5a74f0"); gr.addColorStop(1, "#3550dc"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
      g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 3; for (let k = 1; k < 9; k++) { g.beginPath(); g.arc(512, 512, k * 56, 0, 7); g.stroke(); }
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(42, 96), lam({ map: floorT }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, O.z); floor.receiveShadow = true; G.add(floor);
    for (let i = 0; i < 26; i++) { const s = glowSprite(i % 3 ? "#ffe27a" : "#9fd8ff", 0.5 + hrand(i, 2) * 0.7); s.userData = { x: O.x + (hrand(i, 3) - 0.5) * 34, y: 2 + hrand(i, 4) * 12, z: O.z - 18 + hrand(i, 5) * 10, ph: hrand(i, 6) * 6 }; G.add(s); this.sparkles.push(s); }
    // ---- the map board ----
    this.mapG = new THREE.Group(); this.mapG.position.set(MAPB.x, 0, MAPB.z);
    this.board = canvasTex(CW, CH);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), lam({ map: this.board.tex })); bm.position.set(0, 5.0, 0.09); bm.receiveShadow = true; this.mapG.add(bm);
    const frameM = lam({ color: "#13b0b8" });
    for (const [w, h, x, y] of [[BW + 0.36, 0.18, 0, 5 + BH / 2 + 0.09], [BW + 0.36, 0.18, 0, 5 - BH / 2 - 0.09], [0.18, BH, -BW / 2 - 0.09, 5], [0.18, BH, BW / 2 + 0.09, 5]] as const) this.mapG.add(box(w, h, 0.22, frameM, x, y, 0.05));
    this.mapG.add(box(BW, BH, 0.1, lam({ color: "#1d2a5a" }), 0, 5, 0));
    for (const x of [-1.6, 1.6]) this.mapG.add(cyl(0.08, 0.1, 2.3, lam({ color: "#dfe4ee" }), x, 1.15, -0.1, 10));
    this.mapG.add(box(4.2, 0.12, 1.4, lam({ color: "#dfe4ee" }), 0, 0.06, -0.1));
    shadows(this.mapG);
    // the pin (3D) that drops onto Biaora
    this.pin = new THREE.Group();
    const pm = lam({ color: "#e8322a" });
    const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), pm); pinHead.position.y = 0.55;
    const pinCone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 16), pm); pinCone.rotation.x = Math.PI; pinCone.position.y = 0.3;
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hi.position.set(-0.07, 0.62, 0.15);
    this.pin.add(pinHead, pinCone, hi); shadows(this.pin);
    this.mapG.add(this.pin);
    // the toy plane that flies the route
    this.toyPlane = new THREE.Group();
    const wm = lam({ color: "#f4f6fb" }), rm = lam({ color: "#d8392d" });
    const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.75, 6, 12), wm); fus.rotation.z = Math.PI / 2;
    const wing = box(0.32, 0.03, 1.1, wm, -0.02, 0, 0), tail = box(0.16, 0.03, 0.42, wm, -0.42, 0.02, 0), fin = box(0.2, 0.22, 0.03, rm, -0.42, 0.14, 0);
    const stripe = box(0.6, 0.05, 0.25, rm, 0, 0.0, 0); stripe.visible = false;
    this.toyPlane.add(fus, wing, tail, fin, stripe); shadows(this.toyPlane);
    this.mapG.add(this.toyPlane);
    G.add(this.mapG);
    // Bittu's name card (floats over him at the map)
    this.label = canvasTex(1024, 300);
    this.labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.0), basic(this.label.tex, { transparent: true, depthWrite: false, fog: false }));
    selfLit(this.labelMesh); G.add(this.labelMesh);
    // ---- the giant phone ----
    this.phoneG = new THREE.Group(); this.phoneG.position.set(PHONE.x, 0, PHONE.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.7, 7.4, 0.32), lam({ color: "#20232b" })); body.position.y = 4.1; this.phoneG.add(body);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.5, 0.24), lam({ color: "#8a8f9c" })); rim.position.y = 4.1; this.phoneG.add(rim);
    for (const y of [5.6, 4.9]) this.phoneG.add(box(0.06, 0.45, 0.12, lam({ color: "#8a8f9c" }), 1.92, y, 0));
    this.phone = canvasTex(600, 1240);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7.03), basic(this.phone.tex, { fog: false })); scr.position.set(0, 4.1, 0.17); selfLit(scr); this.phoneG.add(scr);
    this.phoneG.add(box(2.6, 0.4, 1.4, lam({ color: "#dfe4ee" }), 0, 0.2, 0.1));
    shadows(this.phoneG); scr.castShadow = false;
    G.add(this.phoneG);
    const heartT = textTex(128, 128, (g) => { heartPath(g, 64, 70, 52); g.fillStyle = "#ffffff"; g.fill(); });
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartT, color: i % 3 === 0 ? "#ff5fa2" : "#ff2e4d", transparent: true, depthWrite: false, fog: false })); s.layers.set(NOINK); G.add(s); this.hearts.push(s); }
    // ---- the invitation envelope on its pedestal ----
    this.envG = new THREE.Group(); this.envG.position.set(ENV.x, 0, ENV.z);
    const ped = box(2.4, 1.6, 1.4, lam({ color: "#13b0b8" }), 0, 0.8, 0); shadows(ped); this.envG.add(ped);
    this.envG.add(box(2.7, 0.12, 1.7, lam({ color: "#f4f6fb" }), 0, 1.66, 0));
    const env = new THREE.Group(); env.position.set(0, 3.05, 0); env.name = "env";
    const paper = lam({ color: "#f3e6c8" });
    env.add(box(3.0, 2.0, 0.06, paper, 0, 0, 0));
    const letterT = textTex(512, 640, (g) => {
      g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 512, 640);
      g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(14, 14, 484, 612);
      g.fillStyle = "#b3261e"; g.font = "900 62px serif"; g.textAlign = "center"; g.fillText("INVITATION", 256, 110);
      g.fillStyle = "#2b2b2b"; g.font = "italic 30px serif"; g.fillText("Dear Bittu Tabahi,", 256, 190);
      g.font = "26px serif"; g.fillText("you are invited to", 256, 250); g.fillText("an international forum", 256, 288);
      g.fillStyle = "#1c3f94"; g.font = "900 54px serif"; g.fillText("MOSCOW", 256, 380);
      g.fillStyle = "#555"; g.font = "26px serif"; g.fillText("Russia  2026", 256, 425);
      g.fillStyle = "#c62f2f"; g.beginPath(); g.arc(256, 530, 52, 0, 7); g.fill(); sparkle(g, 256, 530, 34, "#f6d36b");
    });
    this.letter = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), lam({ map: letterT })); this.letter.position.set(0, 0, 0.0); env.add(this.letter);
    const front = new THREE.Shape(); front.moveTo(-1.5, -1); front.lineTo(1.5, -1); front.lineTo(1.5, 0.95); front.lineTo(0, -0.1); front.lineTo(-1.5, 0.95); front.closePath();
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(front), lam({ color: "#efdcb5" })); fr.position.z = 0.06; env.add(fr);
    this.flap = new THREE.Group(); this.flap.position.set(0, 1.0, 0.07);
    const fs = new THREE.Shape(); fs.moveTo(-1.5, 0); fs.lineTo(1.5, 0); fs.lineTo(0, -1.15); fs.closePath();
    const flapM = new THREE.Mesh(new THREE.ShapeGeometry(fs), lam({ color: "#e8d2a6", side: THREE.DoubleSide })); this.flap.add(flapM);
    const seal = cyl(0.26, 0.26, 0.06, lam({ color: "#c62f2f" }), 0, -1.0, 0.03, 20); seal.rotation.x = Math.PI / 2; this.flap.add(seal);
    env.add(this.flap);
    shadows(env); this.envG.add(env);
    G.add(this.envG);
    // ---- the finale: two screens (the river, Moscow) and the banner ----
    this.screensG = new THREE.Group(); this.screensG.position.set(SCREENS.x, 0, SCREENS.z);
    for (const [i, x] of [[0, -1.85], [1, 1.85]] as const) {
      const bez = box(3.6, 6.45, 0.25, lam({ color: "#14161c" }), x, 5.4, 0); shadows(bez); this.screensG.add(bez);
      const m = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }); this.screenMats.push(m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.2), m); s.position.set(x, 5.4, 0.13); selfLit(s); this.screensG.add(s);
      const tag = textTex(512, 96, (g) => { g.fillStyle = i ? "#d8392d" : "#13b0b8"; rr(g, 6, 6, 500, 84, 42); g.fill(); g.fillStyle = "#fff"; g.font = "900 50px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(i ? "MOSCOW" : "BIAORA", 256, 50); });
      const tm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), basic(tag, { transparent: true, fog: false })); tm.position.set(x, 8.25, 0.15); selfLit(tm); this.screensG.add(tm);
      this.screensG.add(cyl(0.12, 0.12, 2.0, lam({ color: "#8a8f9c" }), x, 1.0, -0.2, 10));
    }
    this.banner = new THREE.Group(); this.banner.position.set(0, 9.55, 0.4);
    const bt = textTex(1536, 300, (g) => {
      g.fillStyle = "#ffd84a"; rr(g, 10, 20, 1516, 260, 60); g.fill(); g.strokeStyle = "#0a0a0a"; g.lineWidth = 14; g.stroke();
      g.fillStyle = "#0a0a0a"; g.font = "900 150px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Start where you are.", 768, 158);
    });
    const bmesh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.29), basic(bt, { transparent: true, fog: false })); selfLit(bmesh); this.banner.add(bmesh);
    this.screensG.add(this.banner);
    G.add(this.screensG);
  }
  drawBoard(t: number) {
    const route = t >= T.destination - 0.3;
    const pinU = eout(seg(t, T.meet + 0.15, T.meet + 0.55));
    const labelU = seg(t, T.biaora - 0.1, T.biaora + 0.3), mpU = seg(t, T.madhya - 0.1, T.madhya + 0.3);
    const fly = ease(seg(t, T.destination + 0.1, T.moscow - 0.2));
    const key = route ? `r${Math.round(fly * 60)}` : `i${Math.round(labelU * 6)}|${Math.round(mpU * 6)}|${pinU > 0.99 ? 1 : 0}`;
    if (this.board.key !== key) {
      this.board.key = key;
      const g = this.board.g;
      g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, CW, CH);
      for (let y = 0; y < CH; y += 40) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y, CW, 2); }
      g.textAlign = "center"; g.textBaseline = "middle";
      if (!route) {
        poly(g, INDIA, pIndia); g.fillStyle = "#f6e7b8"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#1f3b57"; g.stroke();
        poly(g, MP, pIndia); g.fillStyle = mpU > 0 ? `rgb(${Math.round(lerp(246, 255, mpU))},${Math.round(lerp(231, 140, mpU))},${Math.round(lerp(184, 40, mpU))})` : "#f6e7b8"; g.fill(); g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeStyle = "#7a5a2a"; g.stroke(); g.setLineDash([]);
        if (mpU > 0) { const [x, y] = pIndia(78.6, 23.0); g.globalAlpha = mpU; g.fillStyle = "#7a2d0a"; g.font = "900 34px sans-serif"; g.font = "900 30px sans-serif"; g.fillText("MADHYA", x + 175, y - 30); g.fillText("PRADESH", x + 175, y + 6); g.globalAlpha = 1; }
        if (labelU > 0) {
          const [x, y] = pIndia(BIAORA[0], BIAORA[1]);
          g.globalAlpha = labelU; g.fillStyle = "#ffffff"; rr(g, x - 130, y + 30, 260, 70, 35); g.fill(); g.lineWidth = 5; g.strokeStyle = "#e8322a"; g.stroke();
          g.fillStyle = "#e8322a"; g.font = "900 46px sans-serif"; g.fillText("BIAORA", x, y + 66); g.globalAlpha = 1;
        }
        g.fillStyle = "#1f3b57"; g.font = "900 84px sans-serif"; g.fillText("INDIA", CW - 210, 90);
      } else {
        g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, CW, CH);
        poly(g, EURASIA, pRoute); g.fillStyle = "#e9dcae"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#5b6b55"; g.stroke();
        for (const [lo, la, rx, ry] of [[50.5, 41.8, 2.2, 5], [34.5, 43.3, 6.2, 2.2]]) { const [x, y] = pRoute(lo, la); g.fillStyle = "#bfe3f5"; g.beginPath(); g.ellipse(x, y, rx * 13.3, ry * 16.3, 0, 0, 7); g.fill(); g.stroke(); }
        poly(g, INDIA, pRoute); g.fillStyle = "#ffb347"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#7a2d0a"; g.stroke();
        const [mx, my] = pRoute(MOSCOW_LL[0], MOSCOW_LL[1]);
        g.fillStyle = "#d8392d"; g.beginPath(); g.arc(mx, my, 18, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.stroke();
        g.fillStyle = "#1f2a36"; g.font = "900 56px sans-serif"; g.fillText("MOSCOW", mx + 40, my - 58);
        const [bx, by] = pRoute(BIAORA[0], BIAORA[1]); g.fillStyle = "#1f2a36"; g.beginPath(); g.arc(bx, by, 12, 0, 7); g.fill(); g.font = "900 44px sans-serif"; g.fillText("BIAORA", bx + 30, by + 52);
        g.setLineDash([22, 16]); g.lineWidth = 9; g.strokeStyle = "#d8392d"; g.beginPath();
        for (let k = 0; k <= 60 * fly; k++) { const p = routeAt(k / 60); g.lineTo(p.x, p.y); } g.stroke(); g.setLineDash([]);
        g.fillStyle = "#1f3b57"; g.font = "900 64px sans-serif"; g.fillText("INDIA  →  RUSSIA", CW / 2, CH - 80);
      }
      this.board.tex.needsUpdate = true;
    }
    // pin: drops from above onto Biaora with a bounce
    const [px, py] = pIndia(BIAORA[0], BIAORA[1]), pb = boardXY(px, py);
    const dropU = seg(t, T.meet + 0.15, T.meet + 0.55), bounce = t > T.meet + 0.55 ? Math.abs(Math.sin((t - T.meet - 0.55) * 14)) * Math.exp(-(t - T.meet - 0.55) * 7) * 0.35 : 0;
    this.pin.visible = !route && t > T.meet + 0.1;
    this.pin.position.set(pb.x, 5.0 + pb.y + (1 - dropU * dropU) * 4 + bounce, 0.35);
    this.pin.rotation.y = t * 1.5;
    // toy plane along the route, lifted off the board
    this.toyPlane.visible = route && t > T.destination;
    if (this.toyPlane.visible) {
      const p = routeAt(fly), q = boardXY(p.x, p.y);
      this.toyPlane.position.set(q.x, 5.0 + q.y, 0.55 + Math.sin(fly * Math.PI) * 0.6);
      this.toyPlane.rotation.set(0.35 * Math.sin(t * 3), 0, -p.ang);
      this.toyPlane.scale.setScalar(1.4);
    }
  }
  drawLabel(t: number) {
    const stage = t < T.better ? 0 : t < T.bittu - 0.05 ? 1 : t < T.he21 - 0.05 ? 2 : 3;
    const key = String(stage);
    if (this.label.key === key) return; this.label.key = key;
    const g = this.label.g; g.clearRect(0, 0, 1024, 300);
    g.fillStyle = "#ffffff"; rr(g, 12, 30, 1000, 240, 120); g.fill(); g.lineWidth = 12; g.strokeStyle = "#13b0b8"; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle";
    if (stage === 0) { g.fillStyle = "#1f2a36"; g.font = "900 64px sans-serif"; g.fillText("SURENDRA SINGH", 512, 112); g.fillText("CHOUDHARY", 512, 190); }
    else if (stage === 1) { g.fillStyle = "#6a7480"; g.font = "800 56px sans-serif"; g.fillText("better known as", 512, 150); }
    else if (stage === 2) { g.fillStyle = "#e8322a"; g.font = "900 120px sans-serif"; g.fillText("BITTU TABAHI", 512, 154); }
    else { g.fillStyle = "#e8322a"; g.font = "900 104px sans-serif"; g.fillText("BITTU", 330, 154); g.fillStyle = "#1f2a36"; g.font = "900 76px sans-serif"; g.fillText("AGE 21", 745, 154); }
    this.label.tex.needsUpdate = true;
  }
  drawPhone(t: number) {
    const u = seg(t, T.millions - 0.1, T.andThen - 0.1);
    const views = Math.round(1200 * Math.pow(5000, ease(u)));
    const nCom = Math.floor(seg(t, T.millions + 0.2, T.andThen - 0.3) * 6.99);
    const note = seg(t, T.anand - 0.15, T.anand + 0.2);
    const ph = Math.round(t * 10);
    const key = `${views}|${nCom}|${Math.round(note * 8)}|${ph}`;
    if (this.phone.key === key) return; this.phone.key = key;
    const g = this.phone.g, W = 600, H = 1240;
    g.save(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); const z = 1 + 0.04 * Math.sin(t * 0.8); g.scale(z, z); g.translate(-W / 2, -H / 2); paintClip(g, W, H, 0.55, t); g.restore();
    const shade = g.createLinearGradient(0, H * 0.6, 0, H); shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,0.75)"); g.fillStyle = shade; g.fillRect(0, H * 0.6, W, H * 0.4);
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 0, W, 64); g.fillStyle = "#fff"; g.font = "700 30px sans-serif"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("9:41", 26, 34);
    g.fillRect(W - 70, 22, 42, 22); g.fillRect(W - 27, 28, 4, 10);
    // views
    const vs = views >= 1e6 ? (views / 1e6).toFixed(1) + "M" : views >= 1e3 ? (views / 1e3).toFixed(views >= 1e5 ? 0 : 1) + "K" : String(views);
    g.fillStyle = "rgba(0,0,0,0.5)"; rr(g, 20, 84, 330, 70, 35); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(46, 100); g.lineTo(46, 138); g.lineTo(78, 119); g.fill();
    g.font = "900 42px sans-serif"; g.fillText(vs + " views", 92, 120);
    // the right rail: like, comment, share
    const likes = Math.round(views * 0.09), ls = likes >= 1e6 ? (likes / 1e6).toFixed(1) + "M" : likes >= 1e3 ? Math.round(likes / 1e3) + "K" : String(likes);
    heartPath(g, W - 60, 640, 34); g.fillStyle = "#ff2e4d"; g.fill(); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "800 26px sans-serif"; g.fillText(ls, W - 60, 690);
    g.fillStyle = "#fff"; rr(g, W - 92, 740, 64, 50, 18); g.fill(); g.beginPath(); g.moveTo(W - 78, 786); g.lineTo(W - 84, 806); g.lineTo(W - 62, 788); g.fill(); g.fillText(String(nCom * 1300 + 240), W - 60, 836);
    g.beginPath(); g.moveTo(W - 90, 900); g.lineTo(W - 30, 880); g.lineTo(W - 50, 930); g.closePath(); g.fill();
    // caption
    g.textAlign = "left"; g.font = "900 34px sans-serif"; g.fillText("@bittu_tabahi", 26, H - 120); g.font = "500 28px sans-serif"; g.fillText("Cleaning the Ajnar, one bottle", 26, H - 78); g.fillText("at a time.  #riverclean", 26, H - 44);
    // comments sliding in
    const COM = ["Respect, bro!", "Real hero", "Salute from Delhi", "So inspiring", "More power to you!", "This is what India needs"];
    for (let i = 0; i < nCom; i++) {
      const y = H - 200 - (nCom - 1 - i) * 74; if (y < 380) continue;
      g.fillStyle = "rgba(255,255,255,0.92)"; rr(g, 26, y - 30, 420, 60, 30); g.fill();
      g.fillStyle = ["#f2a33a", "#2f78c4", "#3fa34d", "#e04f9f", "#7a2c8f", "#d8392d"][i]; g.beginPath(); g.arc(58, y, 20, 0, 7); g.fill();
      g.fillStyle = "#1f2a36"; g.font = "700 28px sans-serif"; g.fillText(COM[i], 90, y + 2);
    }
    // the share notification
    if (note > 0) {
      const y = lerp(-170, 76, eout(note));
      g.fillStyle = "rgba(255,255,255,0.97)"; rr(g, 18, y, W - 36, 150, 28); g.fill(); g.strokeStyle = "#13b0b8"; g.lineWidth = 6; g.stroke();
      g.fillStyle = "#c62f2f"; g.beginPath(); g.arc(84, y + 75, 44, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "900 34px sans-serif"; g.textAlign = "center"; g.fillText("AM", 84, y + 77);
      g.textAlign = "left"; g.fillStyle = "#1f2a36"; g.font = "900 36px sans-serif"; g.fillText("Anand Mahindra", 146, y + 54); g.font = "600 30px sans-serif"; g.fillStyle = "#4a5563"; g.fillText("shared your video", 146, y + 100);
    }
    g.restore();
    this.phone.tex.needsUpdate = true;
  }

  // ======================= MOSCOW =======================
  buildMoscow(G: THREE.Group) {
    const O = MOSCOW;
    const ct = cobbleTex(); ct.repeat.set(400 / 10, 400 / 10);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({ map: ct })); ground.rotation.x = -Math.PI / 2; ground.position.set(O.x, 0, O.z); ground.receiveShadow = true; G.add(ground);
    const sol = new Solids();
    const RED = "#a8382c", RED2 = "#93302a", SNOW = "#f4f7fb";
    // the wall with its swallowtail merlons
    const wz = O.z - 42;
    sol.box(220, 10, 4, RED, O.x, 5, wz);
    for (let x = -110; x < 110; x += 2.2) { sol.box(1.2, 1.6, 4.2, RED2, O.x + x, 10.8, wz); sol.box(1.25, 0.18, 4.3, SNOW, O.x + x, 11.7, wz); }
    sol.box(220, 0.25, 4.3, SNOW, O.x, 10.1, wz);
    // the clock tower
    const tx = O.x - 6, tz = wz + 1;
    sol.box(11, 22, 11, RED, tx, 11, tz); sol.box(11.4, 0.6, 11.4, "#f1ece4", tx, 22.3, tz);
    for (const [dx, dz] of [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]]) { sol.box(1.2, 3, 1.2, RED2, tx + dx, 24, tz + dz); sol.ball(0.55, SNOW, tx + dx, 25.8, tz + dz, 1); }
    sol.box(8.6, 8, 8.6, RED, tx, 26.6, tz); sol.box(9, 0.5, 9, "#f1ece4", tx, 30.8, tz);
    sol.box(6.6, 5, 6.6, "#f1ece4", tx, 33.5, tz);
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) sol.box(0.5, 3.4, 0.3, RED2, tx + k * 2.1, 33.5, tz + s * 3.35);
    const spire = new THREE.ConeGeometry(4.2, 13, 8); sol.add(spire, "#3a6b4c", tx, 42.5, tz);
    sol.box(0.3, 2.2, 0.3, "#d6b24a", tx, 50.1, tz);
    sol.box(4.4, 1.3, 2.6, RED2, tx, 1.2, tz + 6.2); // gate arch block
    // the cathedral: central tent tower + onion domes on drums
    const cx = O.x + 8, cz = O.z - 25;
    sol.box(18, 9, 14, "#c0503a", cx, 4.5, cz); sol.box(18.4, 0.4, 14.4, SNOW, cx, 9.2, cz);
    for (let k = 0; k < 8; k++) sol.box(1.4, 2.4, 0.3, "#f1ece4", cx - 7.7 + k * 2.2, 4.8, cz + 7.1);
    sol.cyl(2.6, 3.0, 14, "#d2603e", cx, 16, cz, 8); sol.add(new THREE.ConeGeometry(3.0, 9, 8), "#e2a33a", cx, 27.5, cz); sol.ball(0.6, "#e8c25a", cx, 32.5, cz, 1);
    G.add(sol.mesh()); const solM = G.children[G.children.length - 1]; shadows(solM);
    const onion = (() => { const pts = [[0.55, 0], [0.75, 0.2], [0.82, 0.45], [0.74, 0.78], [0.5, 1.08], [0.24, 1.33], [0.07, 1.52], [0.02, 1.7], [0, 1.75]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(pts, 32); })();
    const DOMES: [number, number, number, number, string, string][] = [[-6.5, -4.5, 3.2, 12, "#2f9a5a", "#f2c230"], [6.5, -4.5, 3.0, 11, "#d8392d", "#f4f1ea"], [-6.5, 4.5, 3.0, 10.5, "#2f62c4", "#f4f1ea"], [6.5, 4.5, 3.2, 11.5, "#f2a33a", "#2f9a5a"], [0, 7.5, 2.4, 9, "#d8392d", "#2f9a5a"]];
    for (const [dx, dz, s, h, a, b] of DOMES) {
      const drum = cyl(s * 0.5, s * 0.55, h, lam({ color: "#e7d8c2" }), cx + dx, h / 2, cz + dz, 12); shadows(drum); G.add(drum);
      G.add(cyl(s * 0.6, s * 0.6, 0.4, lam({ color: SNOW }), cx + dx, h + 0.1, cz + dz, 12));
      const d = new THREE.Mesh(onion, lam({ map: domeTex(a, b, 7, 0.5) })); d.scale.setScalar(s); d.position.set(cx + dx, h + 0.2, cz + dz); shadows(d); G.add(d);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 16, 8, 0, Math.PI * 2, 0, 0.9), lam({ color: SNOW })); cap.scale.set(1, 0.45, 1); cap.position.set(cx + dx, h + 0.2 + 0.98 * s, cz + dz); G.add(cap);
      G.add(cyl(0.06, 0.06, 1.2 * s * 0.6, lam({ color: "#e8c25a" }), cx + dx, h + 0.2 + 1.75 * s + 0.3, cz + dz, 6));
    }
    // the red star on the spire
    this.starGlow = glowSprite("#ff3a2a", 4.2); this.starGlow.position.set(tx, 51.6, tz); G.add(this.starGlow);
    const star = textTex(128, 128, (g) => sparkle(g, 64, 64, 60, "#ff3a2a"));
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), basic(star, { transparent: true, fog: false, side: THREE.DoubleSide })); sm.position.set(tx, 51.8, tz + 0.2); selfLit(sm); G.add(sm);
    // the long store front on the left
    const sol2 = new Solids();
    sol2.box(6, 13, 120, "#d9c9ad", O.x - 34, 6.5, O.z - 10); sol2.box(6.4, 0.4, 120.4, SNOW, O.x - 34, 13.2, O.z - 10);
    for (let z = -66; z < 48; z += 4) { sol2.box(0.2, 3.4, 2.2, "#3c4a5c", O.x - 30.95, 4, O.z + z); sol2.box(0.2, 2.6, 2.0, "#3c4a5c", O.x - 30.95, 9, O.z + z); }
    // lamps
    for (const [x, z] of [[-14, 4], [12, 4], [-14, 20], [12, 20], [-14, -12], [12, -12]]) {
      sol2.cyl(0.12, 0.16, 5, "#2a2e35", O.x + x, 2.5, O.z + z, 8); sol2.box(0.7, 0.5, 0.7, "#2a2e35", O.x + x, 5.2, O.z + z);
      const l = glowSprite("#ffd27a", 2.2); l.position.set(O.x + x, 5.0, O.z + z); G.add(l); this.lampGlows.push(l);
    }
    // snow heaps along the edges and a few fir trees by the wall
    for (let i = 0; i < 30; i++) sol2.ball(1 + hrand(i, 1) * 1.6, SNOW, O.x - 28 + hrand(i, 2) * 60, 0, wz + 4 + hrand(i, 3) * 2, 1, 0.45);
    for (let i = 0; i < 8; i++) { const x = O.x - 26 + i * 6.5, z = wz + 6; sol2.cyl(0.2, 0.25, 1.2, "#5a4632", x, 0.6, z, 6); sol2.add(new THREE.ConeGeometry(1.6, 4.2, 8), "#2d5a3f", x, 3.0, z); sol2.add(new THREE.ConeGeometry(1.0, 1.4, 8), SNOW, x, 4.5, z); }
    const m2 = sol2.mesh(); shadows(m2); G.add(m2);
    // the Dr.'s snow drift (hides the bottom of his card)
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#f6f8fb" }));
    mound.scale.set(1.7, 0.55, 1.0); mound.name = "drMound"; mound.receiveShadow = true; G.add(mound);
  }

  // ======================= FORUM =======================
  buildForum(G: THREE.Group) {
    const O = FORUM;
    const cp = carpetTex(); cp.repeat.set(20, 15);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 40), lam({ map: cp })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, O.z - 2); floor.receiveShadow = true; G.add(floor);
    const pt = panelTex(); pt.repeat.set(12, 2);
    const wallM = lam({ map: pt });
    const back = box(50, 14, 0.5, wallM, O.x, 7, O.z - 18); back.receiveShadow = true; G.add(back);
    for (const s of [-1, 1]) { const ptS = panelTex(); ptS.repeat.set(10, 2); const w = box(0.5, 14, 40, lam({ map: ptS }), O.x + s * 25, 7, O.z - 2); w.receiveShadow = true; G.add(w); }
    const ceil = box(50, 0.4, 40, lam({ color: "#efe9df" }), O.x, 14, O.z - 2); G.add(ceil);
    for (let x = -20; x <= 20; x += 8) for (let z = -14; z <= 10; z += 8) { const l = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 1.2), new THREE.MeshBasicMaterial({ color: "#fff6e0" })); l.position.set(O.x + x, 13.75, O.z + z); selfLit(l); G.add(l); }
    // stage + big screen
    const sol = new Solids();
    sol.box(26, 1.0, 6, "#3a2e2a", O.x, 0.5, O.z - 14.5); sol.box(26.2, 0.12, 6.2, "#c9a24a", O.x, 1.02, O.z - 14.5);
    sol.box(1.6, 1.6, 1.0, "#6b4a32", O.x + 6, 1.8, O.z - 13.2); sol.box(1.9, 0.12, 1.2, "#c9a24a", O.x + 6, 2.62, O.z - 13.2);
    sol.box(17.4, 7.4, 0.3, "#14161c", O.x, 7.8, O.z - 17.6);
    this.fscreen = canvasTex(1600, 680);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(17, 7.2), basic(this.fscreen.tex, { fog: false })); sc.position.set(O.x, 7.8, O.z - 17.4); selfLit(sc); G.add(sc);
    // the delegates' tables: a front row (Bittu's), a raised back row
    for (const [z, y, n] of [[-2.2, 0, 7], [-7.2, 0.6, 8]] as const) {
      if (y) sol.box(30, y, 4, "#4a3a32", O.x, y / 2, O.z + z - 0.8);
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 3.6;
        sol.box(3.3, 0.1, 1.2, "#f4f1ea", O.x + x, y + 1.05, O.z + z); sol.box(3.3, 1.0, 0.08, "#2b3f7a", O.x + x, y + 0.52, O.z + z + 0.58);
        sol.box(0.05, 0.4, 0.05, "#222", O.x + x + 0.9, y + 1.3, O.z + z + 0.2); sol.ball(0.07, "#222", O.x + x + 0.9, y + 1.52, O.z + z + 0.2, 0);
        sol.box(0.08, 0.3, 0.24, "#f4f1ea", O.x + x - 0.4, y + 1.25, O.z + z + 0.4); // water bottle-ish place card
      }
    }
    const tm = sol.mesh(); shadows(tm); G.add(tm);
    // Bittu's name plate and desk flag
    const np = textTex(512, 128, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#1f2a36"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("INDIA", 256, 66); g.fillStyle = "#ff9933"; g.fillRect(0, 0, 512, 12); g.fillStyle = "#138808"; g.fillRect(0, 116, 512, 12); });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), lam({ map: np })); plate.position.set(O.x - 3.6, 1.28, O.z - 2.2 + 0.6); G.add(plate);
    const df = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), lam({ map: flagTex(0), side: THREE.DoubleSide })); df.position.set(O.x - 3.6 - 0.95, 1.75, O.z - 2.2 + 0.1); G.add(df);
    G.add(cyl(0.015, 0.015, 0.75, lam({ color: "#ccc" }), O.x - 3.6 - 1.17, 1.48, O.z - 2.2 + 0.1, 6));
    // 48 flags on poles: along the back wall either side of the screen and down both side walls
    const spots: [number, number, number][] = [];
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) spots.push([O.x + s * (10 + k * 1.75), O.z - 16.6, 0]);
    for (let k = 0; k < 16; k++) for (const s of [-1, 1]) spots.push([O.x + s * 23.2, O.z - 14 + k * 1.7, s]);
    // India and Russia by the screen
    spots.sort((a, b) => Math.abs(a[0] - O.x) + (a[2] ? 30 : 0) - (Math.abs(b[0] - O.x) + (b[2] ? 30 : 0)));
    const poleM = lam({ color: "#d6d6d6" });
    spots.slice(0, 48).forEach(([x, z, side], i) => {
      G.add(cyl(0.05, 0.05, 5.6, poleM, x, 2.8, z, 6)); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lam({ color: "#c9a24a" })); knob.position.set(x, 5.65, z); G.add(knob);
      const geo = new THREE.PlaneGeometry(1.5, 1.0, 10, 1); geo.translate(0.75, 0, 0);
      const m = new THREE.Mesh(geo, lam({ map: flagTex(i), side: THREE.DoubleSide })); m.position.set(x + 0.05, 4.95, z);
      m.rotation.y = side ? (side < 0 ? -Math.PI / 2 : Math.PI / 2) : 0; if (!side && x > O.x) m.rotation.y = Math.PI;
      m.castShadow = true; G.add(m);
      this.flags.push({ mesh: m, base: (geo.attributes.position.array as Float32Array).slice(), ph: hrand(i, 7) * 6 });
    });
  }
  drawForum(t: number) {
    const u = seg(t, T.n48 - 0.15, T.n48 + 0.35);
    const key = String(Math.round(u * 8));
    if (this.fscreen.key === key) return; this.fscreen.key = key;
    const g = this.fscreen.g, W = 1600, H = 680;
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#14306e"); gr.addColorStop(1, "#1b5aa8"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // a simple globe
    g.save(); g.translate(250, 340); g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 190, 0, 7); g.stroke();
    for (const k of [0.35, 0.7]) { g.beginPath(); g.ellipse(0, 0, 190 * k, 190, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, 190, 190 * k, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(0, -190); g.lineTo(0, 190); g.stroke(); g.restore();
    g.fillStyle = "#ffffff"; g.textAlign = "left"; g.textBaseline = "middle";
    g.font = "900 104px sans-serif"; g.fillText("INTERNATIONAL", 500, 210); g.fillText("FORUM", 500, 320);
    g.fillStyle = "#ffd84a"; g.font = "800 58px sans-serif"; g.fillText("MOSCOW  2026", 500, 420);
    if (u > 0) { g.globalAlpha = u; g.fillStyle = "#ffd84a"; rr(g, 495, 470, 760, 140, 30); g.fill(); g.fillStyle = "#14306e"; g.font = "900 96px sans-serif"; g.fillText("48 COUNTRIES", 520, 545); g.globalAlpha = 1; }
    this.fscreen.tex.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, dr?: { x: number; z: number } | null) {
    const mood = set ? setMood(set) : moodAt(t).a, A = MOODS[mood];
    for (const k in this.sets) this.sets[k].visible = k === (set ?? "river");
    this.sky.visible = set === "river" || set === "moscow";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 10, 220);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 450);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    if (set === "river") this.updateRiver(t);
    if (set === "studio") {
      this.drawBoard(t); this.drawLabel(t); this.drawPhone(t);
      this.labelMesh.visible = t > T.surendra - 0.1 && t < T.biaora - 0.1;
      this.mapG.visible = t < T.would - 0.3; this.screensG.visible = t >= T.would - 0.3;
      if (this.labelMesh.visible) {
        const k = back(seg(t, T.surendra - 0.1, T.surendra + 0.25));
        this.labelMesh.position.set(MAPB.x + 0.45, 4.05 + 0.05 * Math.sin(t * 3), MAPB.z + 3.0); this.labelMesh.scale.setScalar(Math.max(0.01, k));
        this.labelMesh.quaternion.copy(cam.quaternion);
      }
      this.sparkles.forEach((s) => { const d = s.userData; s.position.set(d.x, d.y + 0.3 * Math.sin(t * 0.8 + d.ph), d.z); (s.material as THREE.SpriteMaterial).opacity = 0.35 + 0.35 * Math.sin(t * 3 + d.ph * 3); });
      // hearts float up beside the phone
      this.hearts.forEach((h, i) => {
        const p = (t - T.millions) * 0.55 + hrand(i, 1), u = p - Math.floor(p), on = t > T.millions && t < T.andThen;
        h.visible = on && t - T.millions > hrand(i, 1) * 0.8;
        const side = i % 2 ? 1 : -1;
        h.position.set(PHONE.x + side * (2.2 + hrand(i, 2) * 0.9) + Math.sin(t * 3 + i) * 0.25, 1.5 + u * 7.5, PHONE.z + 0.4 + hrand(i, 3));
        h.scale.setScalar(0.5 + 0.4 * hrand(i, 4) + 0.2 * Math.sin(u * 3)); (h.material as THREE.SpriteMaterial).opacity = Math.min(1, (1 - u) * 2.5);
      });
      // the envelope flies in, opens, the letter rises
      const env = this.envG.getObjectByName("env")!;
      const inU = eout(seg(t, T.andThen - 0.1, T.andThen + 0.45));
      env.position.set(0, 3.05 + (1 - inU) * 6, 0); env.rotation.set(0, (1 - inU) * Math.PI * 3, (1 - inU) * 0.6);
      this.flap.rotation.x = -Math.PI * 1.04 * ease(seg(t, T.invitation - 0.05, T.invitation + 0.35));
      this.flap.position.z = this.flap.rotation.x < -Math.PI / 2 ? -0.05 : 0.07;
      const lu = eout(seg(t, T.invitation + 0.25, T.russian + 0.2));
      this.letter.position.set(0, lu * 2.0, 0.045); this.letter.scale.setScalar(1);
      // finale banner
      const bu = back(seg(t, T.would + 0.2, T.would + 0.6));
      this.banner.scale.setScalar(Math.max(0.01, bu)); this.banner.visible = t > T.would + 0.2;
    }
    if (set === "moscow") {
      this.starGlow.scale.setScalar(4 + 0.4 * Math.sin(t * 4));
      const mound = this.sets.moscow.getObjectByName("drMound")!;
      mound.visible = !!dr; if (dr) mound.position.set(dr.x, -0.05, dr.z + 0.25);
    }
    if (set === "forum") {
      this.drawForum(t);
      for (const f of this.flags) {
        const P = f.mesh.geometry.attributes.position as THREE.BufferAttribute, b = f.base;
        for (let i = 0; i < P.count; i++) { const x = b[i * 3]; P.setZ(i, Math.sin(x * 2.2 - t * 3 + f.ph) * 0.08 * x); }
        P.needsUpdate = true;
      }
    }
    // snowfall around the camera
    const sn = set === "moscow" ? 1 : 0;
    this.snow.visible = sn > 0;
    if (this.snow.visible) {
      const P = this.snow.geometry.attributes.position as THREE.BufferAttribute, base = (this.snow.geometry.userData.base ??= (P.array as Float32Array).slice());
      const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const C = cam.position.clone().addScaledVector(fwd, 9), Sz = 22;
      for (let i = 0; i < P.count; i++) {
        const x = ((base[i * 3] * Sz + t * 0.9 + Math.sin(t + i) * 0.3) % Sz) - Sz / 2, y = Sz / 2 - ((base[i * 3 + 1] * Sz + t * 1.8) % Sz), z = (base[i * 3 + 2] - 0.5) * Sz;
        P.setXYZ(i, C.x + x, C.y + y * 0.7, C.z + z);
      }
      P.needsUpdate = true;
    }
  }
  updateRiver(t: number) {
    const k = trashAt(t), clean = 1 - k;
    const wu = (this.water.material as THREE.ShaderMaterial).uniforms;
    wu.base.value.set("#5a5a3a").lerp(new THREE.Color("#2a7ea8"), ease(clamp(clean / 0.88)));
    wu.sky.value.set("#8a9478").lerp(new THREE.Color("#a9cdea"), ease(clamp(clean / 0.88)));
    wu.off.value.set(t * 0.03, Math.sin(t * 0.4) * 0.01);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const tr of this.trash) {
      const n = tr.base.length, cut = clean * 1.06 * Math.max(...tr.base.map((b) => b.rank));
      tr.base.forEach((b, i) => {
        if (b.rank < cut) { m4.makeScale(0, 0, 0); tr.mesh.setMatrixAt(i, m4); return; }
        const bob = b.float ? Math.sin(t * 2 + i) * 0.03 : 0, drift = b.float ? Math.sin(t * 0.3 + i) * 0.15 + t * 0.06 : 0;
        e.set(b.float ? Math.sin(t * 1.5 + i) * 0.15 : 0, b.ry + (b.float ? t * 0.05 : 0), 0); q.setFromEuler(e);
        v.set(b.x + drift, b.y + bob, b.z); s.set(b.sx, b.sy, b.sz);
        m4.compose(v, q, s); tr.mesh.setMatrixAt(i, m4);
      });
      tr.mesh.count = n; tr.mesh.instanceMatrix.needsUpdate = true;
    }
    this.drawCal(t);
    const fl = this.sets.river.getObjectByName("templeFlag"); if (fl) fl.rotation.y = 0.25 * Math.sin(t * 2.5);
    this.birds.forEach((b, i) => {
      const a = t * (0.25 + i * 0.03) + i * 1.1, R = 18 + i * 6;
      b.position.set(RIVER.x + Math.cos(a) * R + (i - 3) * 8, 22 + i * 2.5 + Math.sin(t + i) * 1.5, RIVER.z + 6 + Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 9 + i) * 0.5;
      b.children.forEach((w) => (w.rotation.z = w.name === "l" ? f : -f));
    });
  }
}

export { ease, lerp, deg };
