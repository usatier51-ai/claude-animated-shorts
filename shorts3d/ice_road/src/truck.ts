// A fuel tanker truck: a conventional-nose tractor (pivot at the fifth-wheel hitch, so it can tip nose-down into a
// hole) + a polished tank trailer. Painted decals (company logo, name), a chrome grille, glass you can see the driver
// through, a cab interior with a live speedometer (the in-cab shots), headlights with glow + light pools for night,
// and snow spray / exhaust puffs. Local frame: +z = forward, origin on the ground under the hitch.
import * as THREE from "three";
import { twoTone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { hrand, clamp, deg } from "./story";

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o), 1);
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 20) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };

export type Kind = "red" | "blue";
export const LIVERY: Record<Kind, { cab: string; dark: string; stripe: string; accent: string; name: string; sub: string }> = {
  red: { cab: "#d8392d", dark: "#8f2019", stripe: "#d8392d", accent: "#ffd23f", name: "BLITZ", sub: "FREIGHT" },
  blue: { cab: "#2f78c4", dark: "#1d4d82", stripe: "#2f78c4", accent: "#f4e6c2", name: "SLOW & STEADY", sub: "HAULAGE" },
};

/** the tortoise logo (old driver's company) */
export const drawTortoise = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  g.lineWidth = 5; g.strokeStyle = "#1b2a1c";
  g.fillStyle = "#8fcf6a";
  for (const [x, y] of [[-34, 22], [30, 22], [-22, 30], [18, 30]]) { g.beginPath(); g.ellipse(x, y, 11, 9, 0, 0, 7); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(58, 4, 18, 14, 0.2, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#1b2a1c"; g.beginPath(); g.arc(64, 0, 3.5, 0, 7); g.fill();
  g.fillStyle = "#4f9a3a"; g.beginPath(); g.ellipse(0, 6, 48, 34, 0, Math.PI, 2 * Math.PI); g.lineTo(48, 18); g.lineTo(-48, 18); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#2c6a28"; g.lineWidth = 3.5;
  for (const [x, y] of [[-24, -6], [0, -14], [24, -6]]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 10); } g.closePath(); g.stroke(); }
  g.restore();
};
const drawBolt = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, col: string) => {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  g.fillStyle = col; g.strokeStyle = "#3a1410"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(10, -60); g.lineTo(-28, 6); g.lineTo(-2, 6); g.lineTo(-14, 60); g.lineTo(30, -12); g.lineTo(4, -12); g.lineTo(20, -60); g.closePath(); g.fill(); g.stroke();
  g.restore();
};
/** door decal: logo + company name */
const doorTex = (k: Kind) => {
  const L = LIVERY[k], [c, g] = canvas(512, 256);
  g.fillStyle = L.cab; g.fillRect(0, 0, 512, 256);
  g.fillStyle = L.accent; g.fillRect(0, 196, 512, 14);
  if (k === "red") { drawBolt(g, 110, 104, 1.3, L.accent); }
  else { g.fillStyle = "#f4e6c2"; g.beginPath(); g.arc(110, 104, 82, 0, 7); g.fill(); drawTortoise(g, 104, 110, 1.05); }
  g.fillStyle = "#ffffff"; g.font = "900 54px sans-serif"; g.textBaseline = "middle";
  const words = L.name.split(" & ");
  if (words.length > 1) { g.fillText(words[0] + " &", 214, 70); g.fillText(words[1], 214, 126); }
  else g.fillText(L.name, 214, 92);
  g.font = "700 34px sans-serif"; g.fillStyle = L.accent; g.fillText(L.sub, 216, words.length > 1 ? 172 : 150);
  return tex(c);
};
/** polished tank: chrome reflection bands + a company stripe + the name along the side (u = around, v = length) */
const tankTex = (k: Kind) => {
  const L = LIVERY[k], [c, g] = canvas(1024, 1024);
  const gr = g.createLinearGradient(0, 0, 1024, 0);
  const st = ["#f4f6f8", "#c9d0d8", "#eef1f4", "#9aa4af", "#dfe4ea", "#b8c0c9", "#f7f8fa", "#c5ccd4", "#e9edf1"];
  st.forEach((col, i) => gr.addColorStop(i / (st.length - 1), col));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  // the stripe runs round the tank's waist on both sides: u = 0.25 (x+) and 0.75 (x-)
  for (const u0 of [0.25, 0.75]) {
    g.fillStyle = L.stripe; g.fillRect(u0 * 1024 - 70, 0, 140, 1024);
    g.fillStyle = L.accent; g.fillRect(u0 * 1024 - 82, 0, 10, 1024); g.fillRect(u0 * 1024 + 72, 0, 10, 1024);
    g.save(); g.translate(u0 * 1024, 512); g.rotate(u0 < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    g.fillStyle = "#ffffff"; g.font = "900 92px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(L.name + " " + L.sub, 0, 4);
    g.restore();
  }
  // weld seams
  g.fillStyle = "rgba(90,100,112,0.5)"; for (const v of [0.2, 0.4, 0.6, 0.8]) g.fillRect(0, v * 1024, 1024, 3);
  return tex(c);
};
const grilleTex = (k: Kind) => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#2a2e35"; g.fillRect(0, 0, 256, 256);
  for (let x = 10; x < 256; x += 20) { const gr = g.createLinearGradient(x, 0, x + 12, 0); gr.addColorStop(0, "#f2f4f6"); gr.addColorStop(1, "#8d97a2"); g.fillStyle = gr; g.fillRect(x, 8, 12, 240); }
  g.strokeStyle = "#e9edf1"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  g.fillStyle = LIVERY[k].cab; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke();
  return tex(c);
};
const glassTex = () => {
  const [c, g] = canvas(128, 128);
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#cfe6f7"); gr.addColorStop(0.45, "#6f97b8"); gr.addColorStop(1, "#2a3c52");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(20, 0); g.lineTo(52, 0); g.lineTo(18, 128); g.lineTo(-14, 128); g.fill();
  return tex(c);
};
/** the speedometer face, redrawn per frame */
export class Gauge {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; last = "";
  constructor() { [this.cv, this.g] = canvas(512, 512); this.tex = tex(this.cv); }
  draw(kmh: number, mode: "red" | "blue" | "crit") {
    const key = `${kmh.toFixed(1)}|${mode}`; if (key === this.last) return; this.last = key;
    const g = this.g, C = 256, R = 226, a0 = (135 * Math.PI) / 180, span = (270 * Math.PI) / 180, max = 100;
    const ang = (v: number) => a0 + (v / max) * span;
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = "#c9ced6"; g.beginPath(); g.arc(C, C, 252, 0, 7); g.fill();
    const face = g.createRadialGradient(C, C - 60, 20, C, C, R); face.addColorStop(0, "#26303c"); face.addColorStop(1, "#0d1117");
    g.fillStyle = face; g.beginPath(); g.arc(C, C, R, 0, 7); g.fill();
    // zones: the old driver's red line from 25 up; the critical speed band glows on the rival's dash
    if (mode === "blue") { g.strokeStyle = "#e2453c"; g.lineWidth = 22; g.beginPath(); g.arc(C, C, R - 26, ang(25), ang(100)); g.stroke(); g.strokeStyle = "#5fd38a"; g.beginPath(); g.arc(C, C, R - 26, ang(0), ang(25)); g.stroke(); }
    if (mode === "crit") { g.strokeStyle = "#ff7a2a"; g.lineWidth = 30; g.beginPath(); g.arc(C, C, R - 26, ang(58), ang(66)); g.stroke(); }
    for (let v = 0; v <= max; v += 5) {
      const a = ang(v), big = v % 10 === 0, r0 = R - (big ? 52 : 38);
      g.strokeStyle = "#f2f4f6"; g.lineWidth = big ? 7 : 3.5;
      g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * (R - 12), C + Math.sin(a) * (R - 12)); g.stroke();
      if (big) { g.fillStyle = "#f2f4f6"; g.font = "700 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(v), C + Math.cos(a) * (R - 88), C + Math.sin(a) * (R - 88)); }
    }
    if (mode === "blue") { const a = ang(25); g.fillStyle = "#ffd23f"; g.font = "900 44px sans-serif"; g.textAlign = "center"; g.fillText("25", C + Math.cos(a) * (R - 92), C + Math.sin(a) * (R - 92) + 2); }
    if (mode === "crit") { // a little wave symbol at the critical mark
      const a = ang(62), x = C + Math.cos(a) * (R - 96), y = C + Math.sin(a) * (R - 96);
      g.strokeStyle = "#ff7a2a"; g.lineWidth = 7; g.beginPath(); for (let k = 0; k <= 20; k++) g.lineTo(x - 30 + k * 3, y + 10 * Math.sin(k * 0.6)); g.stroke();
    }
    g.fillStyle = "#9aa4af"; g.font = "700 30px sans-serif"; g.textAlign = "center"; g.fillText("km/h", C, C + 120);
    g.fillStyle = mode === "blue" ? "#5fd38a" : "#ffd23f"; g.font = "900 64px sans-serif"; g.fillText(String(Math.round(kmh)), C, C + 66);
    const a = ang(clamp(kmh, 0, max));
    g.strokeStyle = "#ff3b2f"; g.lineWidth = 12; g.lineCap = "round";
    g.beginPath(); g.moveTo(C - Math.cos(a) * 30, C - Math.sin(a) * 30); g.lineTo(C + Math.cos(a) * (R - 40), C + Math.sin(a) * (R - 40)); g.stroke();
    g.fillStyle = "#2a2e35"; g.beginPath(); g.arc(C, C, 26, 0, 7); g.fill(); g.strokeStyle = "#c9ced6"; g.lineWidth = 5; g.stroke();
    this.tex.needsUpdate = true;
  }
}

const TEX: Partial<Record<string, THREE.Texture>> = {};
const once = (k: string, f: () => THREE.Texture) => (TEX[k] ??= f());

export class Truck {
  root = new THREE.Group();       // positioned at the hitch on the ground, yaw about y
  tractor = new THREE.Group();    // pivots about the hitch (nose-down crash)
  trailer = new THREE.Group();
  wheels: { m: THREE.Object3D; r: number }[] = [];
  seat = new THREE.Group();       // where a driver card sits (tractor local)
  interior = new THREE.Group();
  gauge = new Gauge();
  heads: THREE.Sprite[] = [];
  beams: THREE.Mesh[] = [];
  pool: THREE.Mesh;
  tails: THREE.Sprite[] = [];
  spray: THREE.Sprite[] = [];
  puffs: THREE.Sprite[] = [];
  glass: THREE.MeshLambertMaterial;
  constructor(public kind: Kind, fxParent: THREE.Object3D) {
    const L = LIVERY[kind];
    const paint = lam({ color: L.cab }), dark = lam({ color: L.dark }), chrome = lam({ color: "#dde2e8" }), black = lam({ color: "#23262c" }),
      tyre = lam({ color: "#1d1f24" }), hub = lam({ color: "#c9ced6" }), steel = lam({ color: "#59606b" });
    this.root.add(this.tractor, this.trailer);
    const T = this.tractor;
    // frame, fuel tanks, steps
    T.add(box(1.0, 0.3, 7.6, black, 0, 0.85, 2.4));
    for (const s of [-1, 1]) { const ft = cyl(0.36, 0.36, 1.5, chrome, s * 1.0, 0.85, 1.6, 20); ft.rotation.x = Math.PI / 2; T.add(ft); T.add(box(0.5, 0.08, 0.5, chrome, s * 1.25, 1.25, 3.3)); }
    // cab + sleeper fairing
    T.add(box(2.45, 2.3, 2.2, paint, 0, 2.25, 2.0));
    T.add(box(2.4, 0.75, 1.7, paint, 0, 3.78, 1.65));
    const fair = box(2.4, 0.06, 0.95, paint, 0, 3.78, 2.85); fair.rotation.x = -0.72; T.add(fair);
    T.add(box(2.5, 0.12, 2.25, dark, 0, 1.12, 2.0));
    // doors with decals (x+ and x-)
    const dt = once("door" + kind, () => doorTex(kind));
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), lam({ map: dt })); d.position.set(s * 1.231, 1.75, 2.05); d.rotation.y = s * Math.PI / 2; if (s < 0) d.scale.x = -1; T.add(d);
      d.scale.x = 1;
    }
    // glass: windshield (two panes) + side windows, semi-transparent so a driver shows through
    this.glass = lam({ map: once("glass", glassTex), transparent: true, opacity: 0.55, depthWrite: false });
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.88), this.glass); w.position.set(s * 0.58, 2.78, 3.112); w.rotation.x = -0.08; T.add(w); }
    T.add(box(0.1, 0.95, 0.06, dark, 0, 2.78, 3.13));
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), this.glass); w.position.set(s * 1.232, 2.78, 2.35); w.rotation.y = s * Math.PI / 2; T.add(w); }
    // hood, grille, bumper, fenders, headlights
    const hood = box(2.0, 1.25, 2.45, paint, 0, 1.68, 4.33); hood.rotation.x = 0.03; T.add(hood);
    T.add(box(2.04, 0.12, 2.3, dark, 0, 2.3, 4.3));
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.08), lam({ map: once("grille" + kind, () => grilleTex(kind)) })); gr.position.set(0, 1.65, 5.57); T.add(gr);
    T.add(box(2.55, 0.4, 0.36, chrome, 0, 0.78, 5.7));
    for (const s of [-1, 1]) {
      const fe = box(0.55, 0.5, 1.5, dark, s * 1.08, 1.25, 4.85); T.add(fe);
      T.add(box(0.42, 0.26, 0.1, lam({ color: "#fff6d8" }), s * 0.86, 1.28, 5.57));
      const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: once("glow", () => glowTex("rgba(255,244,210,1)")), color: new THREE.Color(2.2, 2.0, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      hs.position.set(s * 0.86, 1.28, 5.7); hs.layers.set(NOINK); T.add(hs); this.heads.push(hs);
      // a soft beam cone ahead
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 24, 1, true), new THREE.MeshBasicMaterial({ map: once("beam", beamTex), color: new THREE.Color(0.9, 0.85, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      cone.rotation.x = -Math.PI / 2 - 0.06; cone.position.set(s * 0.86, 1.1, 5.7 + 8); cone.layers.set(NOINK); T.add(cone); this.beams.push(cone);
    }
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ map: once("glow", () => glowTex("rgba(255,244,210,1)")), color: new THREE.Color(0.9, 0.82, 0.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.scale.set(5, 13, 1); this.pool.position.set(0, 0.06, 15); this.pool.layers.set(NOINK); T.add(this.pool);
    // exhaust stacks, mirrors, roof marker lamps, air horn
    for (const s of [-1, 1]) {
      T.add(cyl(0.12, 0.12, 3.3, chrome, s * 1.3, 2.9, 0.78, 14), cyl(0.16, 0.16, 0.6, chrome, s * 1.3, 2.0, 0.78, 14));
      T.add(box(0.06, 0.06, 0.5, black, s * 1.42, 2.75, 3.0), box(0.12, 0.55, 0.3, black, s * 1.6, 2.75, 3.25));
    }
    for (let k = -2; k <= 2; k++) T.add(box(0.16, 0.1, 0.1, lam({ color: "#ffb347" }), k * 0.42, 4.2, 2.45));
    // wheels: steer axle + tandem drive (duals)
    const wheel = (x: number, z: number, parent: THREE.Group) => {
      const w = new THREE.Group(); w.position.set(x, 0.52, z);
      const t = cyl(0.52, 0.52, 0.34, tyre, 0, 0, 0, 24); t.rotation.z = Math.PI / 2; w.add(t);
      const h = cyl(0.3, 0.3, 0.36, hub, 0, 0, 0, 16); h.rotation.z = Math.PI / 2; w.add(h);
      for (let k = 0; k < 6; k++) { const b = box(0.37, 0.06, 0.06, steel, 0, Math.cos((k / 6) * 6.283) * 0.18, Math.sin((k / 6) * 6.283) * 0.18); w.add(b); }
      parent.add(w); this.wheels.push({ m: w, r: 0.52 });
    };
    for (const s of [-1, 1]) { wheel(s * 1.05, 4.9, T); for (const z of [0.45, -0.85]) { wheel(s * 0.95, z, T); wheel(s * 1.3, z, T); } }
    for (const s of [-1, 1]) T.add(box(0.5, 0.6, 0.05, black, s * 1.1, 0.6, -1.5));
    T.add(cyl(0.7, 0.7, 0.12, steel, 0, 1.05, 0, 20));
    // driver seat + interior (dash with a live gauge, steering wheel, inner panels so the frame reads from inside)
    this.seat.position.set(-0.55, 1.2, 1.55); T.add(this.seat);
    const I = this.interior, trim = lam({ color: "#3a3f47" }), trim2 = lam({ color: "#2a2e35" });
    I.add(box(2.3, 0.55, 0.6, trim, 0, 2.0, 2.78));
    const gz = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshBasicMaterial({ map: this.gauge.tex }));
    gz.position.set(-0.55, 2.2, 2.465); gz.rotation.y = Math.PI; gz.rotation.x = 0.35; gz.layers.set(NOINK); I.add(gz);
    const bez = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 10, 48), chrome); bez.position.copy(gz.position); bez.rotation.copy(gz.rotation); I.add(bez);
    for (const [x, r] of [[-0.12, 0.09], [0.2, 0.09], [0.5, 0.07]]) { const sg = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: "#10141a" })); sg.position.set(x, 2.15, 2.47); sg.rotation.y = Math.PI; sg.rotation.x = 0.35; I.add(sg); const rb = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 32), chrome); rb.position.copy(sg.position); rb.rotation.copy(sg.rotation); I.add(rb); }
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 40), trim2); sw.position.set(-0.55, 1.8, 2.2); sw.rotation.x = 0.75; I.add(sw);
    { const sp = box(0.44, 0.04, 0.04, trim2, -0.55, 1.8, 2.2); sp.rotation.x = 0.75; I.add(sp); }
    const col = cyl(0.045, 0.055, 0.5, trim2, -0.55, 1.68, 2.42, 10); col.rotation.x = 0.9; I.add(col);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), trim); p.position.set(s * 1.2, 1.75, 2.0); p.rotation.y = -s * Math.PI / 2; I.add(p); }
    const roofL = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), lam({ color: "#4a505a" })); roofL.rotation.x = Math.PI / 2; roofL.position.set(0, 3.33, 2.0); I.add(roofL);
    I.add(box(2.4, 0.16, 0.12, trim2, 0, 3.27, 3.08), box(0.14, 1.0, 0.12, trim2, -1.17, 2.8, 3.05), box(0.14, 1.0, 0.12, trim2, 1.17, 2.8, 3.05));
    const fresh = box(0.08, 0.12, 0.01, lam({ color: kind === "red" ? "#3fb04a" : "#ffd23f" }), -0.1, 3.0, 2.95); I.add(fresh);
    I.visible = false; T.add(I);
    // ---- the trailer ----
    const R = this.trailer, tankM = lam({ map: once("tank" + kind, () => tankTex(kind)) });
    const tg = new THREE.CylinderGeometry(1.25, 1.25, 12.4, 40, 1, true); tg.rotateX(Math.PI / 2);
    const tank = new THREE.Mesh(tg, tankM); tank.position.set(0, 2.45, -7.0); R.add(tank);
    for (const [z, s] of [[-0.8, 1], [-13.2, -1]]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), chrome); cap.rotation.x = s * Math.PI / 2; cap.scale.set(1, 0.32, 1); cap.position.set(0, 2.45, z); R.add(cap); }
    for (const z of [-2.2, -4.7, -7.2, -9.7, -12.2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.05, 8, 40), steel); ring.position.set(0, 2.45, z); R.add(ring); }
    R.add(box(1.0, 0.3, 12.6, black, 0, 1.0, -7.2));
    R.add(box(0.7, 0.06, 10.5, steel, 0, 3.73, -7.2));
    for (const s of [-1, 1]) R.add(box(0.04, 0.4, 10.5, steel, s * 0.35, 3.95, -7.2));
    for (let k = 0; k < 6; k++) R.add(box(0.04, 0.4, 0.04, steel, 0.35, 3.95, -2.2 - k * 2));
    for (let k = 0; k < 7; k++) R.add(box(0.5, 0.05, 0.05, steel, 0, 0.9 + k * 0.4, -13.75));
    for (const s of [-1, 1]) R.add(box(0.05, 2.9, 0.05, steel, s * 0.25, 2.3, -13.75));
    for (const s of [-1, 1]) R.add(box(0.12, 1.0, 0.12, steel, s * 0.85, 0.6, -2.6), box(0.4, 0.06, 0.4, steel, s * 0.85, 0.1, -2.6));
    for (const s of [-1, 1]) { R.add(box(0.15, 0.6, 2.6, dark, s * 1.0, 1.0, -11.3)); R.add(box(0.5, 0.6, 0.05, black, s * 1.1, 0.6, -12.8)); }
    for (const z of [-10.6, -11.95]) for (const s of [-1, 1]) { wheel(s * 0.95, z, R); wheel(s * 1.3, z, R); }
    for (const s of [-1, 1]) {
      R.add(box(0.3, 0.2, 0.06, lam({ color: "#ff3b2f" }), s * 0.95, 1.05, -13.85));
      const ts = new THREE.Sprite(new THREE.SpriteMaterial({ map: once("glow", () => glowTex("rgba(255,244,210,1)")), color: new THREE.Color(2.0, 0.25, 0.15), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      ts.position.set(s * 0.95, 1.05, -13.95); ts.scale.setScalar(1.1); ts.layers.set(NOINK); R.add(ts); this.tails.push(ts);
    }
    // snow spray + exhaust puffs live in world space
    const pm = () => new THREE.SpriteMaterial({ map: once("puff", puffTex), transparent: true, depthWrite: false, opacity: 0 });
    for (let k = 0; k < 26; k++) { const s = new THREE.Sprite(pm()); s.layers.set(NOINK); fxParent.add(s); this.spray.push(s); }
    for (let k = 0; k < 8; k++) { const s = new THREE.Sprite(pm()); s.layers.set(NOINK); fxParent.add(s); this.puffs.push(s); }
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK) && !(o as any).material?.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  }
  /** place the truck: (x, z) of the hitch on the ground, yaw (0 = +z), speed m/s, crash pitch (rad, - = nose down) + sink (m) */
  set(t: number, x: number, z: number, yaw: number, v: number, night: number, pitch = 0, sink = 0, rock = 0) {
    this.root.visible = true;
    this.root.position.set(x, -sink * 0.45, z);
    this.root.rotation.set(0, yaw, 0);
    this.root.updateMatrixWorld();
    const bounce = v > 0.5 ? 0.025 * Math.sin(t * 13 + x) : 0;
    this.tractor.position.y = bounce; this.tractor.rotation.set(-pitch + rock, 0, 0.004 * Math.sin(t * 7 + z));
    this.trailer.rotation.set(-Math.atan2(sink * 0.45, 12) * 0.6, 0, 0);
    const dist = z * Math.cos(yaw) + x * Math.sin(yaw);
    for (const w of this.wheels) w.m.rotation.x = dist / w.r * (Math.abs(Math.cos(yaw)) > 0.5 ? Math.sign(Math.cos(yaw)) : 1);
    // lights: always a little glow on the heads; night adds beams + a light pool
    const hk = 0.35 + 0.65 * night;
    this.heads.forEach((h) => { h.scale.setScalar(1.0 + 2.2 * night); (h.material as THREE.SpriteMaterial).opacity = hk; });
    this.beams.forEach((b) => { b.visible = night > 0.02; (b.material as THREE.MeshBasicMaterial).opacity = 0.28 * night; });
    this.pool.visible = night > 0.02; (this.pool.material as THREE.MeshBasicMaterial).opacity = 0.55 * night;
    this.tails.forEach((s) => { (s.material as THREE.SpriteMaterial).opacity = 0.4 + 0.6 * night; s.scale.setScalar(0.8 + 1.4 * night); });
    // snow spray from the rear wheels when fast, exhaust puffs always
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const rear = new THREE.Vector3(x, 0, z).addScaledVector(fwd, -12.5);
    const fast = clamp((v - 9) / 10);
    this.spray.forEach((s, i) => {
      const life = 0.9, ph = ((t * 1.7 + hrand(i, 1)) % life) / life;
      const lat = (hrand(i, 2) - 0.5) * 3.2 + Math.sign(hrand(i, 2) - 0.5) * ph * 2.5;
      s.position.copy(rear).addScaledVector(fwd, -ph * (4 + v * 0.5)).addScaledVector(side, lat);
      s.position.y = 0.4 + ph * (2.2 + hrand(i, 3) * 1.5);
      s.scale.setScalar(0.8 + ph * 3.5);
      (s.material as THREE.SpriteMaterial).opacity = fast * 0.75 * Math.sin(ph * Math.PI);
      (s.material as THREE.SpriteMaterial).color.setRGB(1.05, 1.08, 1.12);
      s.visible = fast > 0.01;
    });
    const stack = new THREE.Vector3(x, 0, z).addScaledVector(fwd, 0.78);
    this.puffs.forEach((s, i) => {
      const ph = ((t * 0.9 + i / this.puffs.length) % 1);
      s.position.copy(stack).addScaledVector(side, (i % 2 ? 1 : -1) * 1.3).addScaledVector(fwd, -ph * (1 + v * 0.35));
      s.position.y = 4.7 + ph * 2.2;
      s.scale.setScalar(0.4 + ph * 1.8);
      (s.material as THREE.SpriteMaterial).opacity = 0.35 * (1 - ph) * (sink > 0.1 ? 0 : 1);
      (s.material as THREE.SpriteMaterial).color.setRGB(0.72, 0.74, 0.78);
      s.visible = true;
    });
  }
  hide() { this.root.visible = false; this.spray.forEach((s) => (s.visible = false)); this.puffs.forEach((s) => (s.visible = false)); }
}
const beamTex = () => {
  const [c, g] = canvas(64, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = tex(c); return t;
};
const puffTex = () => {
  const [c, g] = canvas(128, 128);
  for (let k = 0; k < 6; k++) { const x = 40 + Math.cos(k) * 22, y = 64 + Math.sin(k * 1.7) * 18, gr = g.createRadialGradient(x, y, 2, x, y, 40); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  return tex(c);
};
export { deg };
