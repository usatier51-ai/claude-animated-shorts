// The sets of THE MAN WHO SURVIVED AN IRON ROD THROUGH HIS HEAD, side by side along x (one shown at a time):
//  CUT    - the railroad cut through the Vermont hills, 13 September 1848: a gravel grade between rock walls, the
//           bedrock ledge with the drill hole, the crew's kegs and tools, the valley, a river and a farm; the dirt road
//           to the village with the ox cart. The blast (dust, smoke, flying rock, a flash), the tamping iron's flight
//           (rodAt in story.ts), the 25 m tape, and an x-ray of the skull with the iron's path through it.
//  TOWN   - the village street: the white clapboard tavern and its porch, stores, a meeting-house spire, maples; the
//           doctor's buggy; an x-ray of Phineas's brain, its front lit red.
//  CHILE  - a coach road along an ochre mountainside, the Andes across the valley; a red six-horse stagecoach (the
//           scenery slides past it).
//  MUSEUM - a gallery today: the glass case with the skull and the iron, a portrait, specimen jars; an x-ray brain
//           over the case, region by region.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex, starTex } from "./paint";
import { Solids } from "./city";
import { Quad, Bird } from "./animals";
import { Holo, Tape } from "./lib/fx";
import { HOOK_X, T, HOLE, LAND, ROAD, TOWN, CHILE, MUSEUM, HOOK_BLAST, blastAt, rodAt, setMood, hrand, seg, ease, eout, clamp, lerp, deg, type Mood } from "./story";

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


const waterTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(9);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, w = 10 + r() * 40; wrap9(S, S, (ox, oy) => { g.fillStyle = r() < 0.5 ? "rgba(200,215,230,0.6)" : "rgba(255,255,255,0.9)"; g.fillRect(x + ox, y + oy, w, 2); }); }
  return tex(c);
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
const rockTex = (base = "#8c8a84", seed = 7) => {
  const S = 512, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(40,40,45,0.3)" : "rgba(255,250,235,0.25)", "rgba(0,0,0,0)")); }
  g.strokeStyle = "rgba(30,30,30,0.18)"; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += r() * 40; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)"; g.fillRect(r() * S, r() * S, 2, 2); }
  return tex(c);
};
/** white clapboard with sash windows and green shutters; w x h metres front */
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
const parquetTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(31);
  g.fillStyle = "#7a4a2a"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 128) { const v = r(); g.fillStyle = `rgb(${120 + v * 40},${72 + v * 25},${38 + v * 15})`; g.fillRect(x + ((y / 32) % 2) * 64, y, 126, 30); g.fillStyle = "rgba(255,230,190,0.12)"; g.fillRect(x + ((y / 32) % 2) * 64, y, 126, 5); }
  return tex(c);
};
const wallpaperTex = () => {
  const S = 256, [c, g] = canvas(S, S);
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, S, S);
  g.fillStyle = "rgba(255,240,200,0.07)";
  for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { g.beginPath(); g.ellipse(x + 32 + ((y / 64) % 2) * 32, y + 32, 10, 18, 0, 0, 7); g.fill(); }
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
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null };
const MOODS: Record<Mood, MoodP> = {
  vermont: { top: "#4a8ad8", hor: "#d8e8f2", fog: "#cfdce6", sun: [0.45, 0.75, 0.6], sunCol: "#fff1d8", lit: [1.7, 1.6, 1.42], shade: [0.42, 0.5, 0.66], lift: [0.06, 0.07, 0.1], sat: 1.1, char: [1, 0.98, 0.95], glow: 0.7, near: 140, far: 900, bg: null },
  dust: { top: "#7a8ea8", hor: "#d8ccb8", fog: "#c8b8a0", sun: [0.45, 0.75, 0.6], sunCol: "#ffe6c4", lit: [1.6, 1.48, 1.3], shade: [0.46, 0.46, 0.52], lift: [0.07, 0.07, 0.08], sat: 1.0, char: [1, 0.97, 0.92], glow: 0.4, near: 40, far: 320, bg: null },
  village: { top: "#5a96dc", hor: "#e2ecf2", fog: "#d6e2ea", sun: [-0.4, 0.7, 0.65], sunCol: "#fff0d4", lit: [1.68, 1.58, 1.4], shade: [0.44, 0.5, 0.66], lift: [0.06, 0.07, 0.1], sat: 1.08, char: [1, 0.98, 0.95], glow: 0.6, near: 120, far: 700, bg: null },
  andes: { top: "#2f78d8", hor: "#dfe8f0", fog: "#e2dccc", sun: [0.3, 0.8, 0.55], sunCol: "#fff0d0", lit: [1.8, 1.64, 1.4], shade: [0.46, 0.5, 0.7], lift: [0.07, 0.07, 0.1], sat: 1.08, char: [1, 0.97, 0.93], glow: 0.8, near: 200, far: 1800, bg: null },
  museum: { top: "#1a1410", hor: "#2a2018", fog: "#241a14", sun: [0.25, 0.9, 0.35], sunCol: "#ffe2b8", lit: [1.5, 1.34, 1.12], shade: [0.3, 0.27, 0.28], lift: [0.05, 0.04, 0.04], sat: 1.05, char: [1, 0.95, 0.88], glow: 0, near: 14, far: 60, bg: "#1e1712" },
};

/** a skull, about life size (0.2 m wide), facing +z: cranium, brow, cheekbones, sockets, nose, teeth, jaw */
export function skullGeo(bone: THREE.Material, dark: THREE.Material, hole = true) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.SphereGeometry(0.1, 28, 20), bone, 0, 0.06, -0.012, 0.86, 0.94, 1.1);                        // cranium
  add(new THREE.SphereGeometry(0.07, 20, 14), bone, 0, 0.0, 0.035, 0.98, 0.9, 0.8);                           // face block
  add(new THREE.CapsuleGeometry(0.018, 0.1, 6, 10).rotateZ(Math.PI / 2), bone, 0, 0.038, 0.078);            // brow ridge
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(0.026, 14, 10), dark, sx * 0.034, 0.012, 0.08, 1, 0.95, 0.55);               // eye sockets
    add(new THREE.SphereGeometry(0.022, 12, 8), bone, sx * 0.058, -0.022, 0.06, 1.3, 0.7, 0.9);               // cheekbones
  }
  add(new THREE.ConeGeometry(0.014, 0.03, 3), dark, 0, -0.02, 0.095, 1, 1, 0.5).rotation.x = Math.PI;        // nose
  add(new THREE.CylinderGeometry(0.04, 0.036, 0.024, 18, 1, true, -1.2, 2.4), bone, 0, -0.05, 0.05);         // upper teeth row
  for (let k = -3; k <= 3; k++) add(new THREE.BoxGeometry(0.008, 0.012, 0.006), new THREE.MeshLambertMaterial({ color: "#f4ecd8" }), k * 0.0095, -0.05, 0.088 - Math.abs(k) * 0.003);
  const jaw = add(new THREE.SphereGeometry(0.05, 18, 12), bone, 0, -0.085, 0.035, 1.05, 0.5, 0.9);          // jaw
  jaw.name = "jaw";
  if (hole) { const h = add(new THREE.SphereGeometry(0.022, 12, 8), dark, -0.012, 0.152, 0.02, 1.2, 0.35, 1.5); h.rotation.x = -0.3; }
  return g;
}
/** a brain, about 0.17 m long, front toward +z, built from lobes (so each lobe can light up on its own) */
export function brainLobes() {
  const lob = (x: number, y: number, z: number, sx: number, sy: number, sz: number, seed: number) => {
    const geo = new THREE.SphereGeometry(0.05, 24, 16); const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = 1 + 0.07 * Math.sin(v.x * 260 + seed) * Math.sin(v.y * 230 + seed * 2) * Math.sin(v.z * 210); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m;
  };
  const L: Record<string, THREE.Group> = {};
  const mk = (k: string, ...ms: THREE.Mesh[]) => { const g = new THREE.Group(); ms.forEach((m) => g.add(m)); L[k] = g; return g; };
  mk("frontal", lob(-0.028, 0.03, 0.045, 0.62, 0.78, 0.95, 1), lob(0.028, 0.03, 0.045, 0.62, 0.78, 0.95, 2));
  mk("parietal", lob(-0.027, 0.045, -0.025, 0.6, 0.7, 0.8, 3), lob(0.027, 0.045, -0.025, 0.6, 0.7, 0.8, 4));
  mk("temporal", lob(-0.05, -0.008, 0.01, 0.36, 0.45, 0.95, 5), lob(0.05, -0.008, 0.01, 0.36, 0.45, 0.95, 6));
  mk("occipital", lob(-0.022, 0.025, -0.075, 0.48, 0.6, 0.45, 7), lob(0.022, 0.025, -0.075, 0.48, 0.6, 0.45, 8));
  mk("cerebellum", lob(0, -0.03, -0.065, 0.9, 0.42, 0.5, 9), lob(0, -0.055, -0.03, 0.22, 0.5, 0.22, 10));
  return L;
}

/** a deciduous tree: a trunk and a few lumpy crowns (green, some turning for September) */
function tree(sol: Solids, x: number, z: number, h: number, r: () => number, autumn = 0.25, y = 0) {
  sol.cyl(0.14 * h / 6, 0.22 * h / 6, h * 0.5, "#5a4232", x, y + h * 0.25, z, 6);
  const greens = ["#4a7a36", "#557f3c", "#3e6a30", "#5e8644"], fall = ["#b8904a", "#a86a3c", "#9a5a3a", "#b89a54"];
  for (let k = 0; k < 4; k++) {
    const col = r() < autumn * 0.5 ? fall[Math.floor(r() * 4)] : greens[Math.floor(r() * 4)];
    sol.ball(h * (0.16 + r() * 0.08), col, x + (r() - 0.5) * h * 0.35, y + h * (0.55 + r() * 0.3), z + (r() - 0.5) * h * 0.35, 1, 0.85);
  }
}
const pine = (sol: Solids, x: number, z: number, h: number, y = 0) => { sol.cyl(0.1, 0.16, h * 0.3, "#4a3426", x, y + h * 0.15, z, 5); for (let k = 0; k < 3; k++) sol.add(new THREE.ConeGeometry(h * (0.28 - k * 0.06), h * 0.42, 7), k % 2 ? "#2f5a34" : "#3a6a3c", x, y + h * (0.38 + k * 0.2), z); };

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh; stars: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { cut: new THREE.Group(), town: new THREE.Group(), chile: new THREE.Group(), museum: new THREE.Group() };
  // the cut
  rod!: THREE.Group; puffs: { s: THREE.Sprite; x: number; z: number; t: number; r: number; vy: number; k: number; dark: boolean }[] = [];
  debris!: THREE.InstancedMesh; flash!: THREE.PointLight; flashGlow!: THREE.Sprite; spark!: THREE.Sprite; sparks!: THREE.InstancedMesh;
  ghosts: THREE.Group[] = [];
  tape!: Tape; xray!: THREE.Group; xSkull!: Holo; xRod!: Holo; xPanel!: THREE.Mesh;
  cart!: THREE.Group; cartWheels: THREE.Group[] = []; oxen: Quad[] = [];
  birds: { b: Bird; set: string; cx: number; cz: number; R: number; h: number; w: number }[] = [];
  // town
  buggy!: THREE.Group; buggyWheels: THREE.Group[] = []; buggyHorse!: Quad; bucket!: THREE.Group; brainT!: THREE.Group; brainHolos: Record<string, Holo> = {};
  // chile
  scenery!: THREE.Group; coach!: THREE.Group; coachWheels: THREE.Group[] = []; team: Quad[] = []; reins!: THREE.LineSegments; dust: THREE.Sprite[] = [];
  // museum
  brainM!: THREE.Group; brainMH: Record<string, Holo> = {}; caseGlow!: THREE.Sprite;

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
    this.stars.layers.set(NOINK); this.stars.renderOrder = -9; this.stars.frustumCulled = false; this.stars.visible = false; Rt.add(this.stars);
    this.buildCut(this.sets.cut); this.buildTown(this.sets.town); this.buildChile(this.sets.chile); this.buildMuseum(this.sets.museum);
  }

  /** rolling Vermont hills, a river, a farm, forests (shared by the cut and the road) */
  hills(G: THREE.Group, sol: Solids, r: () => number, cx: number) {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, d = 260 + r() * 160; sol.ball(90 + r() * 70, i % 3 ? "#5e8a46" : "#6c9450", cx + Math.cos(a) * d, -50, Math.sin(a) * d, 2, 0.5); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2, d = 620 + r() * 200; sol.ball(200 + r() * 120, "#7f9cae", cx + Math.cos(a) * d, -90, Math.sin(a) * d, 2, 0.55); }
    // forest on the near hills
    for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, d = 50 + r() * 190, x = cx + Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - cx) < 14 && z < 30 && z > -90) continue; if (Math.abs(z - ROAD.z) < 6 && x > cx - 10) continue; (r() < 0.4 ? pine(sol, x, z, 8 + r() * 6) : tree(sol, x, z, 7 + r() * 6, r)); }
  }

  // ======================= THE CUT, VERMONT 1848 =======================
  buildCut(G: THREE.Group) {
    const sol = new Solids(), r = rng(11);
    const gt = grassTex(); gt.repeat.set(160, 160);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam({ map: gt })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; G.add(gnd);
    // the grade: a raw gravel bed through the ridge, ties and rails on the finished stretch behind the camera
    const dt = dirtTex(); dt.repeat.set(2, 40);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(9, 170), lam({ map: dt })); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.01, -15); bed.receiveShadow = true; G.add(bed);
    for (let z = 12; z < 70; z += 0.7) sol.box(2.6, 0.12, 0.22, "#6a5038", 0, 0.07, z);
    for (const sx of [-1, 1]) sol.box(0.07, 0.12, 58, "#5a5a60", sx * 0.72, 0.18, 41);
    // the bedrock ledge Phineas drills into: a flat grey slab
    const rt = rockTex(); rt.repeat.set(2, 2);
    const slabG = new THREE.CylinderGeometry(2.6, 2.9, 0.25, 14); { const p = slabG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } slabG.computeVertexNormals(); }
    const slab = new THREE.Mesh(slabG, lam({ map: rt, color: "#b0aca4" })); slab.position.set(HOLE.x - 0.4, 0.0, HOLE.z - 0.6); slab.receiveShadow = true; slab.castShadow = true; G.add(slab);
    const holeM = new THREE.Mesh(new THREE.CircleGeometry(0.035, 14), basic({ color: "#0a0806" })); holeM.rotation.x = -Math.PI / 2; holeM.position.set(HOLE.x, 0.128, HOLE.z); G.add(holeM);
    // the rock walls of the cut: lumpy boulders piled into two ridges either side of the grade
    const rockM = lam({ map: rockTex("#9a968e", 8), color: "#c8c2b8" });
    for (let i = 0; i < 56; i++) {
      const sx = i % 2 ? 1 : -1, z = -95 + (i / 2) * 3.4 + r() * 1.5, h = 2.5 + r() * 4 + (z < -20 ? 2 : 0);
      if (z > 6) continue;
      const g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k); v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 3 + i) * Math.cos(v.y * 2.5 + i * 0.7) + 0.05 * Math.sin(v.z * 5 + i)); p.setXYZ(k, v.x, v.y, v.z); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, rockM); m.scale.set(3.0 + r() * 1.6, h, 2.6 + r() * 1.2); m.position.set(sx * (6.2 + r() * 2.0), h * 0.3, z); m.rotation.y = r() * 3; shadows(m); m.layers.set(NOINK); G.add(m);
    }
    // grassy banks above the rock, with trees leaning over
    for (const sx of [-1, 1]) { const bank = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 110), lam({ map: (() => { const t = grassTex("#668f40", 9); t.repeat.set(4, 16); return t; })() })); bank.position.set(sx * 20, 2.5, -45); shadows(bank); G.add(bank); }
    for (let i = 0; i < 30; i++) { const sx = i % 2 ? 1 : -1; tree(sol, sx * (11 + r() * 14), -95 + r() * 95, 6 + r() * 4, r, 0.35, 5); }
    // the crew's gear: a powder keg, a coil of fuse, drill steels and sledges, a wheelbarrow, a tool box, a hand cart
    const keg = (x: number, z: number) => { sol.cyl(0.24, 0.24, 0.55, "#7a5434", x, 0.4, z, 12); for (const y of [0.2, 0.6]) sol.cyl(0.25, 0.25, 0.04, "#3a3a3a", x, y, z, 12); };
    keg(-1.8, -1.2); keg(-2.3, -0.8);
    { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20), lam({ color: "#2a2420" })); coil.rotation.x = Math.PI / 2; coil.position.set(-1.4, 0.15, -0.4); G.add(coil); }
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 6), lam({ color: "#5a5c62" })); st.position.set(2.4 + k * 0.12, 0.65, -1.6); st.rotation.z = 0.25 - k * 0.05; G.add(st); }
    { const hm = new THREE.Group(); const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), lam({ color: "#8a6038" })); handle.position.y = 0.45; hm.add(handle); const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.09), lam({ color: "#4a4c52" })); head.position.y = 0.92; hm.add(head); hm.position.set(1.9, 0.05, -0.6); hm.rotation.z = 1.4; shadows(hm); G.add(hm); }
    sol.box(0.9, 0.35, 0.5, "#6a4a30", 2.6, 0.18, 0.6); sol.box(0.95, 0.05, 0.55, "#4a3424", 2.6, 0.37, 0.6);
    { const wb = new THREE.Group(); const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 4, 1, true), lam({ color: "#6a7078", side: THREE.DoubleSide })); tray.rotation.y = Math.PI / 4; tray.scale.set(1, 1, 1.4); tray.position.y = 0.45; wb.add(tray);
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 14), lam({ color: "#3a2a20" })); wh.rotation.y = Math.PI / 2; wh.position.set(0, 0.17, 0.6); wb.add(wh);
      for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 6), lam({ color: "#8a6038" })); h.rotation.x = Math.PI / 2 - 0.25; h.position.set(sx * 0.22, 0.4, -0.2); wb.add(h); }
      for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + r() * 0.06), rockM); st.position.set((r() - 0.5) * 0.4, 0.62, (r() - 0.5) * 0.5); wb.add(st); }
      wb.position.set(-3.0, 0, 1.6); wb.rotation.y = 0.6; shadows(wb); G.add(wb); }
    // rock spoil heaps and loose stones along the grade
    for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 8, z = -40 + r() * 45; if (Math.hypot(x - HOLE.x, z - HOLE.z) < 2.2) continue; sol.add(new THREE.DodecahedronGeometry(0.12 + r() * 0.3, 0), ["#8a867e", "#9a958c", "#7a766e"][i % 3], x, 0.1, z); }
    for (const [x, z, s] of [[-3.8, -9, 1.4], [3.6, -14, 1.1], [-5.2, -30, 1.6]] as const) sol.ball(s, "#8e897f", x, 0, z, 1, 0.55);
    // a crew shanty and a team waiting with a stone wagon up the grade
    sol.box(4, 2.6, 3, "#8a6a48", 9, 1.3, 8); sol.add(new THREE.ConeGeometry(3.4, 1.4, 4), "#5a4430", 9, 3.3, 8, Math.PI / 4);
    // the valley: a river, a farm, fences
    const wt = waterTex(); wt.repeat.set(12, 2);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(900, 26), lam({ map: wt, color: "#6f9ab8" })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.02, 120); G.add(river);
    sol.box(10, 6, 7, "#a8382c", -60, 3, 80); sol.add(new THREE.ConeGeometry(7.2, 3.5, 4), "#4a3a34", -60, 7.7, 80, Math.PI / 4);
    sol.box(8, 5.5, 6, "#f0ece0", -44, 2.75, 86); sol.add(new THREE.ConeGeometry(6, 3, 4), "#5a4a44", -44, 7, 86, Math.PI / 4);
    for (let k = 0; k < 30; k++) { sol.box(0.12, 1.1, 0.12, "#8a7258", -80 + k * 3, 0.55, 70); sol.box(3, 0.08, 0.06, "#8a7258", -78.5 + k * 3, 0.8, 70); }
    this.hills(G, sol, r, 0);
    // the dirt road toward the village, with a rail fence and maples
    const rdt = dirtTex("#a08460", 12); rdt.repeat.set(30, 1.5);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 5), lam({ map: rdt })); road.rotation.x = -Math.PI / 2; road.position.set(ROAD.x0 + 40, 0.015, ROAD.z); road.receiveShadow = true; G.add(road);
    for (let k = 0; k < 50; k++) { const x = ROAD.x0 - 30 + k * 3; sol.box(0.1, 1.0, 0.1, "#7a6248", x, 0.5, ROAD.z - 3.4); sol.box(3, 0.07, 0.06, "#7a6248", x + 1.5, 0.7, ROAD.z - 3.4); sol.box(3, 0.07, 0.06, "#7a6248", x + 1.5, 0.35, ROAD.z - 3.4); }
    for (let k = 0; k < 14; k++) tree(sol, ROAD.x0 - 20 + k * 9 + r() * 3, ROAD.z - 7 - r() * 4, 7 + r() * 3, r, 0.5);
    for (let k = 0; k < 10; k++) tree(sol, ROAD.x0 - 16 + k * 11 + r() * 3, ROAD.z + 9 + r() * 6, 6 + r() * 3, r, 0.5);
    const solM = sol.mesh(); shadows(solM); G.add(solM);

    // ---- the tamping iron, flying
    this.rod = new THREE.Group();
    const iron = lam({ color: "#55585e", emissive: new THREE.Color("#121418") });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 10), iron); shaft.position.y = -0.125; this.rod.add(shaft);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.016, 0.25, 10), iron); tip.position.y = 0.425; this.rod.add(tip);
    shadows(this.rod); G.add(this.rod);
    for (let k = 1; k <= 5; k++) { const gm = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: "#d8d2c4", transparent: true, opacity: 0.32 * (1 - k / 6), depthWrite: false, fog: false });
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), m); a.position.y = -0.125; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.02, 0.25, 8), m); b.position.y = 0.425; gm.add(a, b); gm.layers.set(NOINK); a.layers.set(NOINK); b.layers.set(NOINK); G.add(gm); this.ghosts.push(gm); }
    // ---- the blast: dust and smoke puffs, flying rock, a flash
    const puffTex = (() => { const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
    for (let i = 0; i < 46; i++) {
      const dark = i % 4 === 0;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: dark ? "#6a645e" : "#d8cbb4", transparent: true, depthWrite: false, opacity: 0 })); s.layers.set(NOINK); G.add(s);
      const a = hrand(i, 1) * Math.PI * 2, rr = hrand(i, 2);
      this.puffs.push({ s, x: Math.cos(a) * rr * 0.6, z: Math.sin(a) * rr * 0.6, t: hrand(i, 3) * 0.4, r: 1.2 + hrand(i, 4) * 2.2, vy: 1.5 + hrand(i, 5) * 4, k: i, dark });
    }
    this.debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), lam({ color: "#8a857c" }), 80); this.debris.castShadow = true; this.debris.frustumCulled = false; G.add(this.debris);
    this.flash = new THREE.PointLight("#ffd28a", 0, 40, 1.6); this.flash.position.set(0, 1.2, 0); G.add(this.flash);
    this.flashGlow = glowSprite("#ffcf80", 6); this.flashGlow.position.set(0, 0.6, 0); G.add(this.flashGlow);
    this.spark = glowSprite("#ffb040", 0.25); this.spark.position.set(HOLE.x, 0.15, HOLE.z); G.add(this.spark);
    this.sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 4), basic({ color: "#ffe090" }), 30); this.sparks.layers.set(NOINK); this.sparks.frustumCulled = false; G.add(this.sparks);
    // ---- the 25 m tape, from the hole to where the iron lands
    this.tape = new Tape(new THREE.Vector3(HOLE.x + 0.3, 0.06, HOLE.z - 0.3), new THREE.Vector3(LAND.x + 0.4, 0.06, LAND.z + 0.3), 0.5, 40); G.add(this.tape.mesh);
    // ---- the x-ray: a dark lightbox panel in the sky with a cyan skull, and the iron's path through it
    this.xray = new THREE.Group(); this.xray.position.set(-30, 31, 0); G.add(this.xray);
    const pc = (() => { const [c, g] = canvas(512, 512); g.fillStyle = "#06121c"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(90,220,255,0.12)"; g.lineWidth = 2; for (let k = 0; k <= 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } const gr = g.createRadialGradient(256, 256, 40, 256, 256, 360); gr.addColorStop(0, "rgba(40,120,160,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    this.xPanel = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.5), basic({ map: pc })); this.xPanel.position.set(0, 0, -0.9); this.xPanel.layers.set(NOINK); this.xray.add(this.xPanel);
    const sk = skullGeo(new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial(), false); sk.scale.setScalar(5); sk.rotation.y = -0.35; sk.position.set(0, -0.15, 0); this.xray.add(sk); sk.updateMatrixWorld(true);
    this.xSkull = new Holo(sk, "#6ff0ff", true, 1.6); this.xSkull.y0 = 31 - 0.9; this.xSkull.y1 = 31 + 0.9; this.xray.remove(sk); this.xray.add(this.xSkull.group);
    const xr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1 * 5, 12)); xr.updateMatrixWorld(true);
    this.xRod = new Holo(xr, "#ff8a3a", true, 1.6); this.xRod.y0 = -1e4; this.xRod.y1 = 1e4; this.xray.add(this.xRod.group);
    this.xray.visible = false;
    // ---- the ox cart: two oxen under a yoke, a two-wheeled cart; Phineas rides in the back
    this.cart = new THREE.Group(); G.add(this.cart);
    const wood = lam({ color: "#8a6a48" }), dark = lam({ color: "#4a3424" });
    const bedC = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.5), wood); bedC.position.set(0, 0.85, 0); this.cart.add(bedC);
    for (const sz of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.07), wood); side.position.set(0, 1.1, sz * 0.72); this.cart.add(side); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 1.5), wood); back.position.set(-1.18, 1.1, 0); this.cart.add(back);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lam({ color: "#e2c97a" })); s.scale.set(1.3, 0.5, 1); s.position.set(-0.8 + (k % 3) * 0.45, 0.98, -0.4 + Math.floor(k / 3) * 0.5); this.cart.add(s); }   // straw
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.08), dark); tongue.position.set(2.4, 0.78, 0); this.cart.add(tongue);
    for (const sz of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(0, 0.62, sz * 0.84); this.cart.add(wg); this.cartWheels.push(wg);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 20), dark); wg.add(rim);
      for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.12, 0.04), wood); sp.rotation.z = (k / 8) * Math.PI; wg.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), dark); hub.rotation.x = Math.PI / 2; wg.add(hub);
    }
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.9), dark); yoke.position.set(4.25, 1.28, 0); this.cart.add(yoke);
    for (const [k, sz] of [[0, -1], [1, 1]] as const) { const q = new Quad("ox", k ? "#c8b496" : "#8a5a38", 31 + k, { mane: "#4a3020" }); q.root.position.set(3.55, 0, sz * 0.52); q.root.rotation.y = Math.PI / 2; this.cart.add(q.root); this.oxen.push(q); }
    shadows(this.cart);
    // birds over the valley
    for (let i = 0; i < 7; i++) { const b = new Bird("pigeon", 40 + i); b.root.scale.setScalar(1.4); G.add(b.root); this.birds.push({ b, set: "cut", cx: -10 + i * 5, cz: -30 + (i % 3) * 8, R: 10 + i * 2, h: 14 + (i % 3) * 3, w: 0.25 + 0.05 * (i % 4) }); }
  }
  cartX = (t: number) => ROAD.x0 - 1.5 + 1.05 * (t - T.rides);

  updateCut(t: number) {
    const s = blastAt(t), R = rodAt(t), hook = t < T.sept - 0.1;
    // the iron: in his hands until the blast (the card draws it), then flying, then lying in the dirt
    this.rod.visible = !!R;
    if (R) {
      this.rod.position.copy(R.pos);
      if (R.landed) { this.rod.rotation.set(-0.35, 0, 0.45); this.rod.position.y = 0.32; }
      else this.rod.rotation.set(-0.15 - R.spin, 0.1, 0.12 * Math.sin(R.spin));
    }
    this.rod.scale.setScalar(R && !R.landed ? 1.6 : 1);
    this.ghosts.forEach((gm, k) => { const Q = rodAt(t - (k + 1) * 0.025 * (hook ? 1 : 0.5)); gm.visible = !!R && !R.landed && !!Q && !Q.landed; if (gm.visible && Q) { gm.position.copy(Q.pos); gm.rotation.set(-0.15 - Q.spin, 0.1, 0.12 * Math.sin(Q.spin)); gm.scale.setScalar(1.6); } });
    // the blast cloud: a burst of pale dust with darker powder smoke, rising and spreading, drifting off
    for (const P of this.puffs) {
      const a = s - P.t * 0.3;
      const m = P.s.material as THREE.SpriteMaterial;
      if (a < 0 || a > 9) { P.s.visible = false; continue; }
      P.s.visible = true;
      const grow = 1 - Math.exp(-a * 2.2), d = grow * (1.5 + P.r * 1.2);
      P.s.position.set(HOLE.x + P.x * (1 + d * 1.6) + a * 0.35, 0.4 + P.vy * grow * 1.1 + a * 0.25, HOLE.z + P.z * (1 + d * 1.6) - a * 0.15);
      P.s.scale.setScalar(P.r * (0.4 + grow * 1.8 + a * 0.12));
      m.opacity = (P.dark ? 0.55 : 0.8) * Math.min(1, a * 8) * (1 - seg(a, 3.5, 9));
    }
    // the distant crew's charge on "explosives", up the cut
    const d2 = t - T.explosives;
    // flying rock
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let n = 0;
    const burst = (s0: number, cx: number, cz: number, N: number, scale: number) => {
      if (s0 < 0 || s0 > 3) return;
      for (let i = 0; i < N; i++) {
        const a = hrand(i, 11) * Math.PI * 2, v = (3 + hrand(i, 12) * 7) * scale, up = (3 + hrand(i, 13) * 8) * scale;
        const tt = s0, y = Math.max(0.05, 0.3 + up * tt - 4.9 * tt * tt);
        const gnd = y <= 0.05, tl = gnd ? (up + Math.sqrt(up * up + 2 * 9.8 * 0.25)) / 9.8 : tt;
        e.set(tt * 6 * hrand(i, 14), tt * 5, 0); q.setFromEuler(e);
        const sz = (0.04 + hrand(i, 15) * 0.12) * scale;
        M.compose(new THREE.Vector3(cx + Math.cos(a) * v * tl * 0.5, y, cz + Math.sin(a) * v * tl * 0.5), q, new THREE.Vector3(sz, sz, sz)); this.debris.setMatrixAt(n++, M);
      }
    };
    burst(s, HOLE.x, HOLE.z, 60, 1);
    burst(d2, -6, -60, 20, 1.6);
    this.debris.count = n; this.debris.instanceMatrix.needsUpdate = true;
    // the flash
    const fl = s >= 0 && s < 0.5 ? Math.exp(-s * 9) : 0, fl2 = d2 >= 0 && d2 < 0.6 ? Math.exp(-d2 * 7) * 0.7 : 0;
    this.flash.intensity = 60 * fl; this.flashGlow.visible = fl > 0.02 || fl2 > 0.02;
    if (fl2 > fl) { this.flashGlow.position.set(-6, 1.5, -60); this.flashGlow.scale.setScalar(14 * fl2); (this.flashGlow.material as THREE.SpriteMaterial).opacity = fl2; }
    else { this.flashGlow.position.set(HOLE.x, 0.6, HOLE.z); this.flashGlow.scale.setScalar(7 * fl); (this.flashGlow.material as THREE.SpriteMaterial).opacity = fl; }
    // the distant charge's dust (reuses a few puffs' look via the debris only; plus a dust column)
    // the spark: iron striking rock as he rams the powder (story only; in the hook just before the bang)
    const sp0 = hook ? HOOK_BLAST - 0.35 : T.sets - 0.15, sp1 = hook ? HOOK_BLAST : T.early;
    const sOn = t > sp0 && t < sp1;
    this.spark.visible = sOn; if (sOn) { const f = 0.5 + 0.5 * Math.sin(t * 90); this.spark.scale.setScalar(0.3 + 0.6 * f * seg(t, sp0, sp1)); this.flash.position.set(HOLE.x, 0.3, HOLE.z); this.flash.intensity = Math.max(this.flash.intensity, 4 + 3 * f); }
    let ns = 0;
    if (sOn) for (let i = 0; i < 30; i++) { const ph = ((t - sp0) * 3 + hrand(i, 1)) % 1, a = hrand(i, 2) * Math.PI * 2, v = 0.4 + hrand(i, 3) * 0.8; M.compose(new THREE.Vector3(HOLE.x + Math.cos(a) * v * ph * 0.4, 0.14 + v * ph * 0.5 - 1.5 * ph * ph, HOLE.z + Math.sin(a) * v * ph * 0.4), q.identity(), new THREE.Vector3(1, 1, 1).multiplyScalar(1 - ph)); this.sparks.setMatrixAt(ns++, M); }
    this.sparks.count = ns; this.sparks.instanceMatrix.needsUpdate = true;
    // the tape: unrolls once the iron is down
    this.tape.update(inT2(t, T.m25 - 0.1, T.andP) ? ease(seg(t, T.m25 - 0.1, T.m25 + 0.7)) : 0);
    // the x-ray: the skull scans in, then the iron slides up through it, under the left cheekbone and out the top
    const xHook = t < HOOK_X + 0.02, xOn = xHook || inT2(t, T.entering - 0.12, T.lands - 0.05);
    this.xray.visible = xOn;
    if (xOn) {
      if (xHook) this.xSkull.update(t, 0.6 + 0.4 * seg(t, 0, 0.12), 1); else this.xSkull.update(t, seg(t, T.entering - 0.12, T.entering + 0.1), seg(t, T.entering - 0.1, T.entering + 0.5));
      const u = xHook ? 0.15 + 0.85 * eout(seg(t, 0.0, 1.2)) : seg(t, T.cheek - 0.25, T.head + 0.1);
      // path: from below the jaw on his left, under the cheekbone (skull frame x 0.05, y -0.03, z 0.06) to the top (x 0, y 0.15, z 0.02)
      const a = new THREE.Vector3(0.05, -0.03, 0.06), b = new THREE.Vector3(-0.012, 0.15, 0.02), dir = b.clone().sub(a).normalize();
      const k = 5, c0 = a.clone().addScaledVector(dir, -0.75 + u * 1.25);
      const sk = new THREE.Vector3(c0.x * k, c0.y * k - 0.15, c0.z * k).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.35);
      const qd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.35));
      this.xRod.group.children.forEach((c) => { c.matrix.compose(sk, qd, new THREE.Vector3(1, 1, 1)); c.matrixWorldNeedsUpdate = true; });
      this.xRod.update(t, xHook ? 1 : seg(t, T.cheek - 0.3, T.cheek - 0.1), 1);
    }
    // the ox cart
    const cx = this.cartX(t);
    this.cart.position.set(cx, 0, ROAD.z); this.cart.visible = t > T.rides - 0.2 && t < T.doctor;
    this.cartWheels.forEach((w) => (w.rotation.z = -(cx - ROAD.x0) / 0.62));
    this.cart.rotation.z = 0.01 * Math.sin(t * 5.5);
    this.oxen.forEach((o, k) => o.update(t, { gait: 1, phase: (cx - ROAD.x0) * 2.4 + k * 1.3, head: -0.1 }));
    this.updateBirds(t, "cut");
  }
  cartSeat = (t: number) => new THREE.Vector3(this.cartX(t) - 0.55, 0.92, ROAD.z + 0.1);

  updateBirds(t: number, set: string) {
    for (const g of this.birds) {
      if (g.set !== set) continue;
      const a = t * g.w + g.cx, x = (set === "cut" ? 0 : set === "town" ? TOWN.x : CHILE.x) + g.cx + Math.cos(a) * g.R, z = g.cz + Math.sin(a) * g.R;
      g.b.root.position.set(x, g.h + Math.sin(t * 0.7 + g.cx) * 1.5, z); g.b.root.rotation.set(0, -a, Math.sin(t + g.cx) * 0.3 - 0.3);
      g.b.update(t, (Math.sin(t * 0.8 + g.cx) > 0.2 ? 1 : 0.2), 1);
    }
  }

  // ======================= THE VILLAGE, 1848 =======================
  buildTown(G: THREE.Group) {
    const O = TOWN, sol = new Solids(), r = rng(41);
    const gt = grassTex("#729c4a", 15); gt.repeat.set(80, 80);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), lam({ map: gt })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(O.x, 0, 0); gnd.receiveShadow = true; G.add(gnd);
    const st = dirtTex("#a48a66", 16, 0.6); st.repeat.set(20, 2);
    const street = new THREE.Mesh(new THREE.PlaneGeometry(220, 10), lam({ map: st })); street.rotation.x = -Math.PI / 2; street.position.set(O.x, 0.01, 7); street.receiveShadow = true; G.add(street);
    // the tavern: two storeys of white clapboard, a long porch with posts and a roof, steps, a chair
    const tav = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 9), [lam({ color: "#ece6d8" }), lam({ color: "#ece6d8" }), lam({ color: "#ece6d8" }), lam({ color: "#ece6d8" }), lam({ map: clapTex("#f2eee4", "#2f5a3c", 1) }), lam({ color: "#ece6d8" })]);
    tav.position.set(O.x - 1, 3.5, -4.5); shadows(tav); G.add(tav);
    sol.add(new THREE.CylinderGeometry(0.01, 7.6, 3, 4, 1).scale(1.4, 1, 0.9), "#4a4a52", O.x - 1, 8.5, -4.5, Math.PI / 4);
    sol.box(1, 2.2, 1, "#9a4a3a", O.x - 5, 9, -6); sol.box(1, 2.2, 1, "#9a4a3a", O.x + 3, 9, -6);
    const porchT = dirtTex("#b8a07c", 17, 0); porchT.repeat.set(6, 1);
    sol.box(14, 0.45, 2.8, "#a8906c", O.x - 1, 0.225, 1.4);
    for (let k = 0; k < 6; k++) sol.box(0.16, 2.6, 0.16, "#f2eee4", O.x - 7.6 + k * 2.64, 1.75, 2.65);
    sol.box(14.4, 0.2, 3.2, "#5a5a62", O.x - 1, 3.1, 1.4); sol.box(14.4, 0.25, 0.2, "#f2eee4", O.x - 1, 2.95, 2.8);
    for (let k = 0; k < 3; k++) sol.box(2.2, 0.15, 0.4, "#a8906c", O.x + 1.2, 0.075 + k * 0.15, 3.2 - k * 0.3);
    for (let k = 0; k < 22; k++) { if (k > 10 && k < 13) continue; sol.box(0.05, 0.6, 0.05, "#f2eee4", O.x - 7.6 + k * 0.62, 0.75, 2.7); }
    sol.box(13.2, 0.06, 0.08, "#f2eee4", O.x - 1, 1.05, 2.7);
    // the chair Phineas sits on, and a bench, a barrel, a sign
    const chair = (x: number, z: number, ry: number) => { sol.box(0.5, 0.06, 0.5, "#6a4a30", x, 0.9, z, ry); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) sol.box(0.05, 0.45, 0.05, "#6a4a30", x + dx, 0.675, z + dz, ry); sol.box(0.5, 0.6, 0.05, "#6a4a30", x, 1.2, z - 0.23, ry); };
    chair(O.x - 0.4, 1.3, 0);
    sol.box(2, 0.08, 0.4, "#6a4a30", O.x - 5, 0.9, 0.6); sol.cyl(0.3, 0.3, 0.8, "#7a5434", O.x + 4.6, 0.85, 0.8, 12);
    { const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), lam({ map: labelTex([["TAVERN", 90]], 512, 128, "#2f5a3c", "#f2e8c8") })); sign.position.set(O.x - 1, 3.6, 0.02); G.add(sign); }
    // the street: more houses and a store, a hitching rail, a church spire, maples
    const fronts: [number, number, string, string, number][] = [[O.x - 16, 10, "#e8d8a8", "#6a3a2a", 2], [O.x + 14, 12, "#c84a3a", "#f2eee4", 2], [O.x + 28, 9, "#f2eee4", "#2a3a5a", 2], [O.x - 29, 9, "#d8e0e4", "#3a4a3a", 2]];
    for (const [x, w, wall, sh, fl] of fronts) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 6.2, 8), [lam({ color: wall }), lam({ color: wall }), lam({ color: wall }), lam({ color: wall }), lam({ map: clapTex(wall, sh, Math.round(x), fl) }), lam({ color: wall })]);
      b.position.set(x, 3.1, -4); shadows(b); G.add(b);
      sol.add(new THREE.CylinderGeometry(0.01, w * 0.58, 2.6, 4, 1).scale(1.2, 1, 0.9), "#5a4a44", x, 7.5, -4, Math.PI / 4);
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) { const x = O.x + sx * (40 + k * 11); const b = new THREE.Mesh(new THREE.BoxGeometry(8, 5.5, 7), lam({ map: clapTex(k % 2 ? "#f2eee4" : "#e8dcc0", "#2f4a3c", 70 + k + sx) })); b.position.set(x, 2.75, -4); shadows(b); G.add(b); sol.add(new THREE.CylinderGeometry(0.01, 5.2, 2.4, 4, 1), "#5a4a44", x, 6.7, -4, Math.PI / 4); }
    // across the street: a meeting house with a white spire, a common with maples
    sol.box(10, 7, 14, "#f2eee4", O.x + 6, 3.5, 34); sol.add(new THREE.CylinderGeometry(0.01, 8.2, 3.6, 4, 1).scale(1, 1, 1.5), "#4a4a52", O.x + 6, 8.8, 34, Math.PI / 4);
    sol.box(3, 5, 3, "#f2eee4", O.x + 6, 9.5, 28); sol.box(2.4, 2.6, 2.4, "#f2eee4", O.x + 6, 13.3, 28); sol.add(new THREE.ConeGeometry(1.6, 6, 8), "#f2eee4", O.x + 6, 17.6, 28);
    for (let k = 0; k < 18; k++) tree(sol, O.x - 40 + k * 5 + r() * 2, 16 + r() * 14, 7 + r() * 4, r, 0.55);
    for (let k = 0; k < 40; k++) tree(sol, O.x - 120 + r() * 240, -20 - r() * 60, 8 + r() * 5, r, 0.5);
    for (let k = 0; k < 12; k++) sol.box(0.08, 1.1, 0.08, "#6a4a30", O.x + 5 + k * 0.5, 0.55, 3.9);
    sol.box(6, 0.1, 0.12, "#6a4a30", O.x + 7.7, 1.0, 3.9);
    this.hills(G, sol, r, O.x);
    const solM = sol.mesh(); shadows(solM); G.add(solM);
    // the doctor's buggy: a black four-wheeler with a folding hood, one bay horse
    this.buggy = new THREE.Group(); G.add(this.buggy);
    const blk = lam({ color: "#22222a" }), red = lam({ color: "#8a2a24" });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 1.1), blk); body.position.set(0, 0.95, 0); this.buggy.add(body);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 1.0), blk); seat.position.set(-0.3, 1.35, 0); this.buggy.add(seat);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 14, 1, true, 0, Math.PI / 2), lam({ color: "#2a2a30", side: THREE.DoubleSide })); hood.rotation.x = Math.PI / 2; hood.position.set(-0.55, 1.2, 0); this.buggy.add(hood);
    for (const [wx, rr] of [[0.55, 0.42], [-0.6, 0.55]] as const) for (const sz of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(wx, rr, sz * 0.62); this.buggy.add(wg); this.buggyWheels.push(wg);
      wg.add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 6, 20), blk)); for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.025, rr * 2, 0.025), red); sp.rotation.z = (k / 10) * Math.PI; wg.add(sp); }
    }
    for (const sz of [-1, 1]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.05), blk); sh.position.set(1.85, 0.95, sz * 0.32); this.buggy.add(sh); }
    this.buggyHorse = new Quad("horse", "#7a4a2a", 51, { mane: "#2a1a10", harness: true, socks: "#f0ece0" }); this.buggyHorse.root.position.set(2.15, 0, 0); this.buggyHorse.root.rotation.y = Math.PI / 2; this.buggy.add(this.buggyHorse.root);
    shadows(this.buggy);
    // the bucket he kicks
    this.bucket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 12, 1, true), lam({ color: "#8a6a48", side: THREE.DoubleSide })); this.bucket.add(b); const bt = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), lam({ color: "#6a4a30" })); bt.rotation.x = Math.PI / 2; bt.position.y = -0.15; this.bucket.add(bt); } shadows(this.bucket); G.add(this.bucket);
    // his brain, an x-ray floating beside his head: the front lights red
    this.brainT = new THREE.Group(); G.add(this.brainT);
    const lobes = brainLobes();
    const colT: Record<string, string> = { frontal: "#ff4a3a", parietal: "#6ff0ff", temporal: "#6ff0ff", occipital: "#6ff0ff", cerebellum: "#6ff0ff" };
    for (const k in lobes) { lobes[k].scale.setScalar(3.2); lobes[k].updateMatrixWorld(true); const h = new Holo(lobes[k], colT[k], true, k === "frontal" ? 1.8 : 1.2); h.y0 = 1.4; h.y1 = 2.8; this.brainHolos[k] = h; this.brainT.add(h.group); }
    for (let i = 0; i < 5; i++) { const b = new Bird("pigeon", 60 + i); b.root.scale.setScalar(1.4); G.add(b.root); this.birds.push({ b, set: "town", cx: -12 + i * 6, cz: -20 + i * 3, R: 8 + i * 2, h: 12 + i, w: 0.3 }); }
  }
  buggyX = (t: number) => { const a = clamp((T.arrives + 0.3 - t) / 3.2); return TOWN.x + 6.5 + 16 * a * a; };
  updateTown(t: number) {
    const bx = this.buggyX(t), v = (this.buggyX(t - 0.05) - bx) / 0.05;
    this.buggy.position.set(bx, 0, 5.6); this.buggy.rotation.y = Math.PI;
    this.buggy.visible = t < T.survived;
    this.buggyWheels.forEach((w, k) => (w.rotation.z = (bx - TOWN.x) / (k < 2 ? 0.42 : 0.55)));
    this.buggyHorse.update(t, { gait: Math.min(2, v * 0.5), phase: (bx - TOWN.x) * 1.6, head: v < 0.2 ? 0.1 : 0 });
    // the kicked bucket
    const kb = t - (T.crude - 0.15);
    const P0 = new THREE.Vector3(TOWN.x - 5.4, 0.15, 2.4);
    if (kb < 0) { this.bucket.position.copy(P0); this.bucket.rotation.set(0, 0, 0); }
    else { const tt = Math.min(kb, 0.9); this.bucket.position.set(P0.x + 3.2 * tt, Math.max(0.15, 0.15 + 4.5 * tt - 4.9 * tt * tt), P0.z + 1.2 * tt); this.bucket.rotation.set(tt * 9, 0, -tt * 7); if (kb > 0.9) this.bucket.rotation.set(Math.PI / 2, 0, 0.4); }
    this.bucket.visible = t > T.survived - 0.2;
    // the brain beside his head
    const bOn = seg(t, T.rodHad - 0.1, T.rodHad + 0.2) * (1 - seg(t, T.once - 0.35, T.once - 0.1));
    this.brainT.visible = bOn > 0.01;
    this.brainT.position.set(TOWN.x - 5.45, 2.05 + 0.04 * Math.sin(t * 2), 2.4); this.brainT.rotation.y = -0.9 + t * 0.25;
    for (const k in this.brainHolos) this.brainHolos[k].update(t, bOn * (k === "frontal" ? 0.3 + 0.7 * seg(t, T.front - 0.1, T.front + 0.3) * (0.8 + 0.2 * Math.sin(t * 9)) : 0.55), seg(t, T.rodHad - 0.1, T.rodHad + 0.6) * 2);
    this.updateBirds(t, "town");
  }

  // ======================= THE COACH ROAD, CHILE =======================
  buildChile(G: THREE.Group) {
    const O = CHILE, r = rng(61);
    this.scenery = new THREE.Group(); G.add(this.scenery);
    const sol = new Solids();
    const gt = grassTex("#b8a46a", 21); gt.repeat.set(60, 60);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1200), lam({ map: gt })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(O.x, -0.02, 0); gnd.receiveShadow = true; this.scenery.add(gnd);
    const rt = dirtTex("#c4a87c", 22, 1.2); rt.repeat.set(160, 1);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(1200, 6), lam({ map: rt })); road.rotation.x = -Math.PI / 2; road.position.set(O.x + 300, 0.01, 0); road.receiveShadow = true; this.scenery.add(road);
    // the mountainside on the -z side: ochre rock and scrub, rising steeply
    const rockM = lam({ map: rockTex("#b08a64", 23), color: "#e0c8a8" });
    for (let i = 0; i < 160; i++) {
      const x = O.x - 200 + i * 6 + r() * 4, h = 4 + r() * 10;
      const g = new THREE.DodecahedronGeometry(1, 1); const m = new THREE.Mesh(g, rockM); m.scale.set(4 + r() * 4, h, 3 + r() * 3); m.position.set(x, h * 0.3, -6.5 - r() * 4); m.rotation.y = r() * 3; shadows(m); this.scenery.add(m);
    }
    for (let i = 0; i < 40; i++) sol.ball(40 + r() * 30, i % 2 ? "#a88a62" : "#9a7e5a", O.x - 300 + i * 25, -10, -60 - r() * 30, 1, 1.4);
    // far Andes across the valley, snow on top
    for (let i = 0; i < 26; i++) { const x = O.x - 900 + i * 80 + r() * 40, z = 500 + r() * 300, h = 300 + r() * 260, w = 180 + r() * 120; sol.add(new THREE.ConeGeometry(w, h, 7), "#8a9ab4", x, h / 2 - 40, z); sol.add(new THREE.ConeGeometry(w * 0.34, h * 0.34, 7), "#f4f6fa", x, h - 40 - h * 0.17 + 1, z); }
    for (let i = 0; i < 20; i++) sol.ball(60 + r() * 50, "#a6956a", O.x - 600 + i * 70, -30, 180 + r() * 80, 1, 0.6);
    // the drop on the +z side: a low stone parapet, then the valley
    for (let i = 0; i < 240; i++) if (r() < 0.75) sol.box(1.0, 0.45, 0.5, ["#a89478", "#988468", "#b8a488"][i % 3], O.x - 200 + i * 5, 0.22, 4.2);
    // cacti, shrubs and tufts
    for (let i = 0; i < 160; i++) {
      const x = O.x - 200 + r() * 1100, z = (r() < 0.5 ? -1 : 1) * (4 + r() * 14), k = r();
      if (k < 0.3) { const h = 1.2 + r() * 2; sol.cyl(0.16, 0.2, h, "#5f8a4a", x, h / 2, z, 8); sol.cyl(0.11, 0.11, h * 0.45, "#5f8a4a", x + 0.3, h * 0.55, z, 7); sol.ball(0.16, "#5f8a4a", x, h, z); }
      else if (k < 0.7) sol.ball(0.4 + r() * 0.5, ["#7a8a4a", "#8a9a5a", "#6a7a42"][i % 3], x, 0.2, z, 1, 0.6);
      else sol.ball(0.25, "#d8c48a", x, 0.1, z, 0, 0.8);
    }
    const sM = sol.mesh(); shadows(sM); this.scenery.add(sM);
    // the coach: a red body with yellow trim on leather thoroughbraces, luggage on the roof, the driver's box up front
    this.coach = new THREE.Group(); this.coach.position.set(O.x, 0, 0); G.add(this.coach);
    const redM = lam({ color: "#a8322a" }), yel = lam({ color: "#e8b83a" }), blk = lam({ color: "#2a2420" }), wd = lam({ color: "#6a4a30" });
    const bodyG = new THREE.Group(); bodyG.position.set(-0.4, 1.55, 0); this.coach.add(bodyG); bodyG.name = "body";
    const shape = new THREE.Shape(); shape.moveTo(-1.3, -0.55); shape.quadraticCurveTo(-1.45, 0.2, -1.2, 0.75); shape.lineTo(1.1, 0.75); shape.quadraticCurveTo(1.35, 0.2, 1.2, -0.55); shape.quadraticCurveTo(0, -0.8, -1.3, -0.55);
    const bg = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); bg.translate(0, 0, -0.75);
    bodyG.add(new THREE.Mesh(bg, redM));
    for (const sz of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), lam({ color: "#2a3440" })); win.position.set(-0.2, 0.3, sz * 0.81); if (sz < 0) win.rotation.y = Math.PI; bodyG.add(win); const tr = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.02), yel); tr.position.set(0, -0.15, sz * 0.82); bodyG.add(tr); const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.02), lam({ color: "#922a22" })); door.position.set(-0.2, 0.05, sz * 0.815); bodyG.add(door); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.6), blk); roof.position.set(0, 0.8, 0); bodyG.add(roof);
    for (let k = 0; k < 4; k++) { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.4), [lam({ color: "#6a4a30" }), lam({ color: "#8a5a34" }), lam({ color: "#4a5a3a" }), lam({ color: "#7a6a5a" })][k]); tr.position.set(-0.9 + k * 0.55, 1.0, (k % 2 ? 0.25 : -0.25)); bodyG.add(tr); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 1.5), wd); box.position.set(1.55, 2.0, 0); this.coach.add(box);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 1.4), blk); boot.position.set(1.4, 1.6, 0); this.coach.add(boot);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.4), wd); foot.position.set(1.95, 1.55, 0); foot.rotation.z = -0.4; this.coach.add(foot);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.25), wd); chassis.position.set(0, 0.75, 0); this.coach.add(chassis);
    for (const [wx, rr] of [[1.2, 0.5], [-1.4, 0.72]] as const) for (const sz of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(wx, rr, sz * 0.85); this.coach.add(wg); this.coachWheels.push(wg);
      wg.add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.045, 6, 24), blk)); for (let k = 0; k < 12; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, rr * 2, 0.035), yel); sp.rotation.z = (k / 12) * Math.PI; wg.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 10), yel); hub.rotation.x = Math.PI / 2; wg.add(hub);
    }
    const pole = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 0.08), wd); pole.position.set(4.3, 0.95, 0); this.coach.add(pole);
    // six horses in three pairs
    const coats = ["#6a3a22", "#2a2220", "#8a5a34", "#4a2a1a", "#7a4a2a", "#3a2a22"];
    for (let k = 0; k < 6; k++) { const q = new Quad("horse", coats[k], 71 + k, { mane: "#1a1410", harness: true, blaze: k % 3 === 1 }); q.root.position.set(3.4 + Math.floor(k / 2) * 2.1, 0, (k % 2 ? 1 : -1) * 0.56); q.root.rotation.y = Math.PI / 2; this.coach.add(q.root); this.team.push(q); }
    this.reins = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(6 * 2 * 3), 3)), new THREE.LineBasicMaterial({ color: "#2a1a10" })); this.reins.frustumCulled = false; this.coach.add(this.reins);
    shadows(this.coach);
    // dust kicked up behind
    const dt = (() => { const [c, g] = canvas(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dt, color: "#d8c4a0", transparent: true, depthWrite: false, opacity: 0.5 })); s.layers.set(NOINK); G.add(s); this.dust.push(s); }
    for (let i = 0; i < 4; i++) { const b = new Bird("gull", 80 + i); b.root.scale.setScalar(2.2); G.add(b.root); this.birds.push({ b, set: "chile", cx: 10 + i * 8, cz: 30 + i * 6, R: 18, h: 30 + i * 4, w: 0.1 }); }
  }
  coachSpeed = 9.5;
  updateChile(t: number) {
    const a = t - T.twist, run = a * this.coachSpeed;
    this.scenery.position.x = -run;
    this.coachWheels.forEach((w, k) => (w.rotation.z = -run / (k < 2 ? 0.5 : 0.72)));
    const body = this.coach.getObjectByName("body")!; body.rotation.z = 0.025 * Math.sin(t * 7.5); body.position.y = 1.55 + 0.03 * Math.sin(t * 15);
    this.team.forEach((q, k) => q.update(t, { gait: 3, phase: t * 13 + k * 0.7 + (k % 2) * 0.3, head: 0.1 }));
    // reins from the driver's hands to each horse's head
    const p = (this.reins.geometry.attributes.position as THREE.BufferAttribute);
    this.team.forEach((q, k) => { p.setXYZ(k * 2, 1.85, 2.55, (k % 2 ? 1 : -1) * 0.12); p.setXYZ(k * 2 + 1, q.root.position.x + 1.05, 1.7 + 0.03 * Math.sin(t * 13 + k), q.root.position.z); });
    p.needsUpdate = true;
    this.dust.forEach((s, i) => { const ph = ((t * 1.3 + i / this.dust.length) % 1); s.position.set(CHILE.x - 1.6 - ph * 14 + Math.sin(i) * 0.6, 0.3 + ph * 1.8, (hrand(i, 1) - 0.5) * 3); s.scale.setScalar(0.8 + ph * 3.5); (s.material as THREE.SpriteMaterial).opacity = 0.45 * (1 - ph); });
    this.updateBirds(t, "chile");
  }
  driverSeat = () => new THREE.Vector3(CHILE.x + 1.6, 2.06, 0.0);

  // ======================= THE MUSEUM, TODAY =======================
  buildMuseum(G: THREE.Group) {
    const O = MUSEUM, sol = new Solids();
    const pq = parquetTex(); pq.repeat.set(6, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), lam({ map: pq })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, 0, 1); floor.receiveShadow = true; G.add(floor);
    const wp = wallpaperTex(); wp.repeat.set(8, 2);
    const wallM = lam({ map: wp });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), wallM); back.position.set(O.x, 3, -4.5); back.receiveShadow = true; G.add(back);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(O.x + sx * 9, 3, 1); w.receiveShadow = true; G.add(w); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), lam({ color: "#e8dcc8" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(O.x, 6, 1); G.add(ceil);
    sol.box(18, 0.25, 0.08, "#3a2416", O.x, 0.12, -4.45); sol.box(18, 0.12, 0.1, "#c9a24a", O.x, 2.2, -4.44);
    // the case: a dark wood plinth and a glass box; inside the skull on a stand and the iron on brass brackets
    sol.box(1.5, 1.0, 0.75, "#3a2416", O.x, 0.5, 0); sol.box(1.56, 0.06, 0.8, "#c9a24a", O.x, 1.0, 0);
    sol.box(1.4, 0.04, 0.66, "#efe6d0", O.x, 1.04, 0);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.75), new THREE.MeshLambertMaterial({ color: "#cfe8f0", transparent: true, opacity: 0.1, depthWrite: false, emissive: new THREE.Color("#203038") })); glass.position.set(O.x, 1.455, 0); glass.layers.set(NOINK); G.add(glass);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 0.85, 0.75)), new THREE.LineBasicMaterial({ color: "#c9a24a" })); edges.position.copy(glass.position); G.add(edges);
    const bone = lam({ color: "#e4d6b6" }), dark = lam({ color: "#2a2018" });
    const sk = skullGeo(bone, dark, true); sk.position.set(O.x - 0.15, 1.22, 0.05); sk.rotation.y = 0.35; sk.scale.setScalar(1.05); G.add(sk);
    sol.cyl(0.05, 0.07, 0.08, "#3a2416", O.x - 0.15, 1.08, 0.05, 12);
    const iron = lam({ color: "#55585e", emissive: new THREE.Color("#121418") });
    const rodM = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 10), iron); sh.position.y = -0.125; rodM.add(sh); const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.016, 0.25, 10), iron); tp.position.y = 0.425; rodM.add(tp);
    rodM.position.set(O.x + 0.05, 1.32, -0.2); rodM.rotation.z = -Math.PI / 2 + 0.18; shadows(rodM); G.add(rodM);
    for (const dx of [-0.35, 0.4]) { sol.box(0.03, 0.2 + dx * 0.18, 0.03, "#c9a24a", O.x + 0.05 + dx, 1.15 + dx * 0.09, -0.2); }
    { const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), lam({ map: labelTex([["SKULL AND TAMPING IRON", 30], ["PHINEAS P. GAGE", 40], ["1823 – 1860", 30]], 512, 256) })); lab.position.set(O.x + 0.4, 1.07, 0.3); lab.rotation.x = -1.1; G.add(lab); }
    // the gallery: a framed portrait of a man holding an iron, specimen shelves, a bench, rope stanchions, more cases
    { const fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.08), lam({ color: "#8a6428" })); fr.position.set(O.x - 3.5, 2.8, -4.42); G.add(fr);
      const pic = (() => { const [c, g] = canvas(256, 320); g.fillStyle = "#c8b48a"; g.fillRect(0, 0, 256, 320); const gr = g.createRadialGradient(128, 150, 20, 128, 160, 170); gr.addColorStop(0, "rgba(255,245,220,0.6)"); gr.addColorStop(1, "rgba(90,70,40,0.6)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
        g.fillStyle = "#4a3828"; g.beginPath(); g.ellipse(128, 120, 40, 50, 0, 0, 7); g.fill(); g.fillRect(70, 170, 116, 150); g.fillStyle = "#2a2018"; g.fillRect(150, 60, 8, 250); return tex(c); })();
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), lam({ map: pic })); pm.position.set(O.x - 3.5, 2.8, -4.37); G.add(pm); }
    for (let k = 0; k < 3; k++) { sol.box(3, 0.05, 0.4, "#3a2416", O.x + 3.6, 1.4 + k * 0.6, -4.25); for (let j = 0; j < 5; j++) { const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 12), new THREE.MeshLambertMaterial({ color: ["#d8e4c0", "#e8d8a8", "#c8dce8"][j % 3], transparent: true, opacity: 0.75 })); jar.position.set(O.x + 2.4 + j * 0.6, 1.6 + k * 0.6, -4.2); G.add(jar); } }
    sol.box(2.2, 0.08, 0.5, "#4a2e1a", O.x - 1.2, 0.45, 3.4); for (const dx of [-0.9, 0.9]) sol.box(0.08, 0.45, 0.45, "#4a2e1a", O.x - 1.2 + dx, 0.22, 3.4);
    for (const [x, z] of [[-1.1, 1.2], [1.1, 1.2]] as const) { sol.cyl(0.18, 0.2, 0.05, "#c9a24a", O.x + x, 0.03, z, 12); sol.cyl(0.03, 0.03, 0.95, "#c9a24a", O.x + x, 0.5, z, 8); sol.ball(0.05, "#c9a24a", O.x + x, 1.0, z, 1); }
    { const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(O.x - 1.1, 0.95, 1.2), new THREE.Vector3(O.x, 0.7, 1.2), new THREE.Vector3(O.x + 1.1, 0.95, 1.2)), 16, 0.025, 6), lam({ color: "#8a1a22" })); G.add(rope); }
    for (const x of [-5.5, 5.5]) { sol.box(1.2, 1.0, 0.7, "#3a2416", O.x + x, 0.5, -1.5); const gl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.7), new THREE.MeshLambertMaterial({ color: "#cfe8f0", transparent: true, opacity: 0.12, depthWrite: false })); gl.position.set(O.x + x, 1.35, -1.5); gl.layers.set(NOINK); G.add(gl); sol.ball(0.12, "#d8ccb0", O.x + x, 1.15, -1.5, 1); }
    const sm = sol.mesh(); shadows(sm); G.add(sm);
    // a warm spotlight pool on the case
    this.caseGlow = glowSprite("#ffd8a0", 3.2); this.caseGlow.position.set(O.x, 1.4, 0.1); (this.caseGlow.material as THREE.SpriteMaterial).opacity = 0.18; G.add(this.caseGlow);
    const spot = new THREE.SpotLight("#ffe2b8", 30, 12, 0.5, 0.6, 1.4); spot.position.set(O.x + 0.6, 5.8, 1.6); spot.target.position.set(O.x, 1.2, 0); G.add(spot, spot.target);
    const fill = new THREE.PointLight("#ffd0a0", 6, 14, 1.5); fill.position.set(O.x - 3, 3.5, 3); G.add(fill);
    // the brain over the case, an x-ray model whose regions light one by one
    this.brainM = new THREE.Group(); G.add(this.brainM);
    const lobes = brainLobes();
    const colM: Record<string, string> = { frontal: "#ffc23a", parietal: "#5fe8ff", temporal: "#7cff8a", occipital: "#c08aff", cerebellum: "#ff7ab0" };
    for (const k in lobes) { lobes[k].scale.setScalar(4.5); lobes[k].updateMatrixWorld(true); const h = new Holo(lobes[k], colM[k], true, 1.2); h.y0 = 1.6; h.y1 = 3.2; this.brainMH[k] = h; this.brainM.add(h.group); }
  }
  updateMuseum(t: number) {
    const on = seg(t, T.scientists - 0.3, T.scientists + 0.1) * (1 - seg(t, T.oneAcc - 0.35, T.oneAcc - 0.1));
    this.brainM.visible = on > 0.01;
    this.brainM.position.set(MUSEUM.x, 2.35 + 0.03 * Math.sin(t * 1.8), 0); this.brainM.rotation.y = -0.8 + (t - T.scientists) * 0.35;
    const order = ["parietal", "temporal", "occipital", "cerebellum"], steps = [T.different, T.control, T.different + 0, T.things];
    for (const k in this.brainMH) {
      let a: number;
      if (k === "frontal") a = 0.25 + 0.75 * seg(t, T.personality - 0.15, T.personality + 0.2) * (0.85 + 0.15 * Math.sin(t * 8));
      else { const i = order.indexOf(k); a = 0.25 + 0.6 * seg(t, steps[i] - 0.1 + i * 0.12, steps[i] + 0.25 + i * 0.12) * (1 - 0.6 * seg(t, T.personality - 0.2, T.personality + 0.2)); }
      this.brainMH[k].update(t, on * a, seg(t, T.scientists - 0.3, T.scientists + 0.6) * 2);
    }
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = set ?? "cut";
    const A = MOODS[setMood(S, t)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S !== "museum";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "museum" ? 5 : 10, 120);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = S === "museum" ? 1.6 : 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "cut") this.updateCut(t);
    if (S === "town") this.updateTown(t);
    if (S === "chile") this.updateChile(t);
    if (S === "museum") this.updateMuseum(t);
  }
}
const inT2 = (t: number, a: number, b: number) => t >= a && t < b;
void deg; void eout; void lerp;
export { ease, lerp, eout };
