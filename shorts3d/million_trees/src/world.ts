// The sets of THE WOMAN WHO PLANTED 50 MILLION TREES, side by side along x (one shown at a time):
//  LAND    - the Kenyan highlands: cracked dry earth, dead stumps and thorn scrub under a hazy sun; in 2004 the green
//            spreads out across the hills, trees grow, birds come back, and the Nobel medal spins in beside Wangari.
//            The Dr. stands here at the start (dry) and the end (green), planting his seedlings.
//  STREAM  - a dry stream bed between dusty banks; a forest on the far slopes falls away to stumps while she watches.
//  NURSERY - a Green Belt tree nursery: rows of seedling pots, a shade net, watering cans; a row of new saplings.
//  MAP     - Kenya on a big map: green dots spread from the highlands to every corner.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import {
  T, LAND, STREAM, NURSERY, MAP, WANG_HILL, MEDAL, SAP1, SAP2, ROW, plantT, groundAt, greenAt, setMood,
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
const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const [c, g] = canvas(w, h); draw(g); const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const sparkle = (g: CanvasRenderingContext2D, x: number, y: number, R: number, col: string) => {
  g.fillStyle = col; g.beginPath();
  for (let k = 0; k < 8; k++) { const r = k % 2 ? R * 0.22 : R, a = (k * Math.PI) / 4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.fill();
};
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number };

const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

type CanvasTex = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
const canvasTex = (w: number, h: number): CanvasTex => { const [cv, g] = canvas(w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, g, tex: t, key: "" }; };
const basic = (map: THREE.Texture, o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, ...o });

/** cracked dry earth: polygon cells with dark crack lines and pale crusts (multiplies the vertex colour) */
const crackTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(9);
  g.fillStyle = "#f4efe6"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) { const x = r() * S, y = r() * S, R = 20 + r() * 60; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, R, r() < 0.5 ? "rgba(220,205,180,0.5)" : "rgba(255,252,245,0.5)", "rgba(255,255,255,0)")); }
  const pts: [number, number][] = []; for (let i = 0; i < 40; i++) pts.push([r() * S, r() * S]);
  g.strokeStyle = "rgba(110,80,55,0.5)"; g.lineWidth = 2.2;
  for (const [x, y] of pts) for (let k = 0; k < 3; k++) { const a = r() * 6.28; let px = x, py = y; g.beginPath(); g.moveTo(px, py); for (let s = 0; s < 6; s++) { px += Math.cos(a + (r() - 0.5) * 0.8) * 9; py += Math.sin(a + (r() - 0.5) * 0.8) * 9; g.lineTo(px, py); } g.stroke(); }
  g.lineWidth = 1.4;
  for (let i = 0; i < 500; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(120,110,70,0.35)" : "rgba(150,130,90,0.3)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 3 - r() * 5); g.stroke(); }
  return tex(c);
};
// ---------------- moods ----------------
const MOODS: Record<Mood, MoodP> = {
  dry: { top: "#5b93d0", hor: "#f6dcb0", fog: "#ecd2a8", sun: [-0.4, 0.62, 0.6], sunCol: "#ffe0a8", lit: [1.9, 1.6, 1.22], shade: [0.6, 0.5, 0.62], lift: [0.1, 0.07, 0.08], sat: 1.1, char: [1.0, 0.94, 0.86], glow: 0.9, near: 90, far: 700 },
  lush: { top: "#2f86e8", hor: "#dff0f4", fog: "#d8ecec", sun: [-0.4, 0.7, 0.55], sunCol: "#fff4dc", lit: [1.85, 1.75, 1.45], shade: [0.46, 0.52, 0.78], lift: [0.05, 0.07, 0.12], sat: 1.16, char: [1.0, 0.97, 0.92], glow: 0.55, near: 140, far: 1200 },
  stream: { top: "#4f8fd6", hor: "#f6e0b8", fog: "#eed8b0", sun: [0.45, 0.6, 0.6], sunCol: "#ffe4b0", lit: [1.9, 1.62, 1.25], shade: [0.58, 0.5, 0.66], lift: [0.09, 0.07, 0.09], sat: 1.1, char: [1.0, 0.95, 0.88], glow: 0.8, near: 110, far: 900 },
  nursery: { top: "#3a8ae0", hor: "#eef2dc", fog: "#e2ead0", sun: [-0.5, 0.65, 0.55], sunCol: "#fff0d0", lit: [1.85, 1.7, 1.38], shade: [0.5, 0.52, 0.74], lift: [0.06, 0.07, 0.1], sat: 1.14, char: [1.0, 0.97, 0.9], glow: 0.6, near: 120, far: 1000 },
  studio: { top: "#1d6a4a", hor: "#2a8a5e", fog: "#2a8a5e", sun: [-0.35, 0.8, 0.45], sunCol: "#ffffff", lit: [1.65, 1.62, 1.6], shade: [0.55, 0.62, 0.9], lift: [0.06, 0.08, 0.12], sat: 1.08, char: [1.0, 0.98, 1.0], glow: 0, near: 600, far: 3000 },
};
const mixMood = (a: MoodP, b: MoodP, k: number): MoodP => ({
  top: mixC(a.top, b.top, k).getStyle(), hor: mixC(a.hor, b.hor, k).getStyle(), fog: mixC(a.fog, b.fog, k).getStyle(), sun: mixA(a.sun, b.sun, k),
  sunCol: mixC(a.sunCol, b.sunCol, k).getStyle(), lit: mixA(a.lit, b.lit, k), shade: mixA(a.shade, b.shade, k), lift: mixA(a.lift, b.lift, k),
  sat: lerp(a.sat, b.sat, k), char: mixA(a.char, b.char, k), glow: lerp(a.glow, b.glow, k), near: lerp(a.near, b.near, k), far: lerp(a.far, b.far, k),
});

// ---------------- the map of Kenya (equirectangular, lon 33..42.5, lat -5..5.5) ----------------
const MW = 12.4, MD = 13.7, LON0 = 33, LON1 = 42.5, LAT0 = -5, LAT1 = 5.5;
const KENYA: [number, number][] = [[34.0, 4.6], [35.9, 5.0], [37.0, 4.4], [38.1, 3.6], [39.6, 3.4], [40.9, 4.0], [41.9, 3.98], [41.0, 2.8], [41.0, -0.9], [41.6, -1.6], [40.2, -2.6], [39.6, -4.4], [39.2, -4.7], [37.7, -3.6], [37.6, -3.0], [33.9, -1.0], [33.9, 0.1], [35.0, 1.9], [34.6, 3.7]];
const OCEAN: [number, number][] = [[41.6, -1.6], [42.6, -0.6], [43.2, 0.4], [43.2, -6], [38.6, -6], [39.2, -4.7], [39.6, -4.4], [40.2, -2.6]];
const VICTORIA: [number, number][] = [[32.5, 0.4], [33.4, 0.35], [34.1, 0.2], [34.8, -0.3], [34.1, -0.6], [33.9, -1.0], [33.8, -2.4], [32.9, -2.7], [31.6, -2.0], [31.7, -0.4]];
const TURKANA: [number, number][] = [[35.85, 4.6], [36.2, 4.3], [36.4, 3.4], [36.1, 2.4], [35.85, 3.2]];
const inPoly = (P: [number, number][], x: number, y: number) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const NYERI = [36.95, -0.42];
/** green dots: Green Belt groups, spreading out from the central highlands */
const DOTS: { lon: number; lat: number; t0: number }[] = (() => {
  const out: { lon: number; lat: number; t0: number }[] = [], r = rng(77);
  while (out.length < 420) {
    const lon = LON0 + r() * (LON1 - LON0), lat = LAT0 + r() * (LAT1 - LAT0);
    if (!inPoly(KENYA, lon, lat) || inPoly(TURKANA, lon, lat) || inPoly(VICTORIA, lon, lat)) continue;
    const d = Math.hypot(lon - NYERI[0], lat - NYERI[1]) + (r() - 0.5) * 1.2;
    out.push({ lon, lat, t0: T.inown + 0.05 + Math.max(0, d) * 0.22 });
  }
  return out;
})();

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { land: new THREE.Group(), stream: new THREE.Group(), nursery: new THREE.Group(), map: new THREE.Group() };
  // land
  landG!: THREE.Mesh; dryCol!: Float32Array; lushCol!: Float32Array; greenKey = -1; hillsM: THREE.Mesh[] = [];
  grow: { g: THREE.Object3D; t0: number; s: number }[] = []; deadStuff: THREE.Object3D[] = []; medal!: THREE.Group; medalGlow!: THREE.Sprite;
  saps: THREE.Group[] = []; grass!: THREE.InstancedMesh; grassAt: { x: number; z: number; s: number; r: number; t0: number }[] = [];
  heat: THREE.Sprite[] = []; flowers!: THREE.InstancedMesh;
  // stream
  forest: { tree: THREE.Object3D; stump: THREE.Object3D; t0: number }[] = []; dust: THREE.Sprite[] = []; crowns: THREE.Object3D[] = [];
  // nursery
  rowSaps: THREE.Group[] = []; net!: THREE.Mesh; drips!: THREE.InstancedMesh;
  // map
  mapT!: CanvasTex; mapTrees: { g: THREE.Group; t0: number }[] = []; clouds: THREE.Sprite[] = [];
  birds: THREE.Group[] = [];
  butterflies: THREE.Group[] = [];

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
          vec2 q = vec2(atan(vP.z, vP.x) * 3.0 + time * 0.02, e * 9.0);
          float cl = smoothstep(0.55, 0.8, n2(q * 2.0) * 0.65 + n2(q * 5.0) * 0.35) * smoothstep(0.03, 0.12, e) * (1.0 - smoothstep(0.35, 0.6, e));
          c = mix(c, vec3(1.0, 0.99, 0.97) * (0.92 + 0.2 * e), cl * 0.8);
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.buildLand(this.sets.land); this.buildStream(this.sets.stream); this.buildNursery(this.sets.nursery); this.buildMap(this.sets.map);
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group(), m = lam({ color: "#2a2a2a", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), m); w.position.x = s * 0.33; w.name = s < 0 ? "l" : "r"; b.add(w); }
      Rt.add(b); this.birds.push(b);
    }
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: ["#f2c230", "#fbf7ee", "#f08a2c", "#7fc4ef"][i % 4], side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8), m); w.position.x = s * 0.07; w.name = s < 0 ? "l" : "r"; b.add(w); }
      this.sets.land.add(b); this.butterflies.push(b);
    }
  }

  /** a ground plane with per-vertex colour from fn */
  ground(G: THREE.Group, cx: number, cz: number, w: number, d: number, fn: (x: number, z: number) => string, rep = 8) {
    const g = new THREE.PlaneGeometry(w, d, Math.round(w / 2), Math.round(d / 2)); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
    const P = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, groundAt(x, z)); c.set(fn(x, z)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const gt = crackTex(); gt.repeat.set(w / rep, d / rep);
    const m = new THREE.Mesh(g, lam({ map: gt, vertexColors: true })); m.receiveShadow = true; G.add(m); return m;
  }
  tree(sol: Solids, x: number, z: number, s: number, kind: number, r: () => number) {
    const y0 = groundAt(x, z);
    if (kind === 0) { // a round broadleaf (fig, croton)
      sol.cyl(0.18 * s, 0.3 * s, 3 * s, "#5a3a26", x, y0 + 1.5 * s, z, 6);
      for (let k = 0; k < 5; k++) sol.ball((1.1 + r() * 0.6) * s, k % 2 ? "#3f8a3a" : "#4fa040", x + (r() - 0.5) * 2 * s, y0 + (3.3 + r()) * s, z + (r() - 0.5) * 2 * s, 1, 0.85);
    } else { // a flat-topped acacia
      sol.cyl(0.12 * s, 0.2 * s, 3.6 * s, "#5a3a26", x, y0 + 1.8 * s, z, 6);
      sol.add(new THREE.CylinderGeometry(2.6 * s, 2.0 * s, 0.7 * s, 10), "#5f9a3a", x, y0 + 4.0 * s, z);
    }
  }

  // ======================= LAND =======================
  buildLand(G: THREE.Group) {
    const r = rng(11), O = LAND;
    const dry = (x: number, z: number) => mixC("#c8955a", "#d8ac70", clamp(0.5 + 0.5 * Math.sin(x * 0.21) * Math.sin(z * 0.17))).getStyle();
    const lush = (x: number, z: number) => mixC("#5fa83a", "#8cc04a", clamp(0.5 + 0.5 * Math.sin(x * 0.19 + 1) * Math.sin(z * 0.15))).getStyle();
    this.landG = this.ground(G, O.x, O.z - 60, 280, 260, dry, 10);
    const P = this.landG.geometry.attributes.position as THREE.BufferAttribute, c = new THREE.Color();
    this.dryCol = (this.landG.geometry.attributes.color.array as Float32Array).slice();
    this.lushCol = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { c.set(lush(P.getX(i), P.getZ(i))); this.lushCol.set([c.r, c.g, c.b], i * 3); }
    // far ranges (squashed hills), dry ochre -> green
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI + Math.PI, d = 230 + r() * 140;
      const m = new THREE.Mesh(new THREE.SphereGeometry(55 + r() * 55, 18, 10), lam({ color: "#b99a72" }));
      m.scale.y = 0.4; m.position.set(O.x + Math.cos(a) * d * 1.4, -22, Math.sin(a) * d * 0.8); G.add(m); this.hillsM.push(m);
    }
    // the dead: stumps and grey thorn scrub, which give way as the green comes
    const dead = new Solids();
    for (let i = 0; i < 70; i++) {
      const x = O.x - 60 + r() * 120, z = 4 - r() * 70; if (Math.abs(x) < 4 && z > -5) continue;
      const y = groundAt(x, z);
      if (i % 3) { const s = 0.6 + r() * 0.7; dead.cyl(0.22 * s, 0.3 * s, 0.5 * s, "#8a6a4a", x, y + 0.25 * s, z, 7); dead.cyl(0.18 * s, 0.18 * s, 0.02, "#d8b88a", x, y + 0.51 * s, z, 7); }
      else for (let k = 0; k < 4; k++) { const g = new THREE.CylinderGeometry(0.02, 0.04, 1.2, 4); g.rotateZ((r() - 0.5) * 1.4); g.rotateY(r() * 6); dead.add(g, "#8f8478", x + (r() - 0.5) * 0.4, y + 0.5, z + (r() - 0.5) * 0.4); }
    }
    const dm = dead.mesh(); shadows(dm); G.add(dm); this.deadStuff.push(dm);
    // rocks
    const rocks = new Solids();
    for (let i = 0; i < 30; i++) { const x = O.x - 40 + r() * 80, z = 6 - r() * 40; if (Math.abs(x) < 3 && z > -4) continue; rocks.ball(0.2 + r() * 0.5, i % 2 ? "#a8988a" : "#988a7e", x, groundAt(x, z) + 0.1, z, 0, 0.6); }
    const rm = rocks.mesh(); shadows(rm); G.add(rm);
    // the green: trees that grow up behind the front as it spreads from the hills toward the camera
    for (let i = 0; i < 110; i++) {
      const x = O.x - 70 + r() * 140, z = -6 - r() * 90; if (Math.abs(x - WANG_HILL.x) < 3 && Math.abs(z - WANG_HILL.z) < 3) continue;
      const sol = new Solids(), s = 0.7 + r() * 0.8; this.tree(sol, 0, 0, s, i % 3 === 0 ? 1 : 0, r);
      const m = sol.mesh(); m.position.set(x, groundAt(x, z), z); shadows(m); G.add(m);
      this.grow.push({ g: m, t0: T.y04 + 0.2 + (z + 96) / 90 * 0 + clamp(Math.hypot(x, z + 60) / 70) * 1.6 + r() * 0.6, s: 1 });
    }
    // near the Dr.: young trees, his seedlings, grass and flowers
    for (const [x, z, s] of [[-4.5, -4, 0.8], [5, -5, 0.9], [-7, -9, 1.0], [8.5, -10, 1.1]] as const) {
      const sol = new Solids(); this.tree(sol, 0, 0, s, 0, r); const m = sol.mesh(); m.position.set(x, groundAt(x, z), z); shadows(m); G.add(m);
      this.grow.push({ g: m, t0: T.y04 + 1.6 + r() * 0.5, s: 1 });
    }
    for (const p of [SAP1, SAP2]) {
      const g = new THREE.Group(), stM = lam({ color: "#5a8a2a" }), lfM = lam({ color: "#6fc45a", side: THREE.DoubleSide });
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.7, 6), stM); st.position.y = 0.35; g.add(st);
      for (let k = 0; k < 6; k++) { const lf = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), lfM); lf.scale.set(1.7, 0.75, 1); lf.position.set((k % 2 ? 1 : -1) * 0.11, 0.25 + k * 0.08, 0); lf.rotation.set(0, k * 0.8, (k % 2 ? 1 : -1) * 0.5); g.add(lf); }
      const soil = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#5a3a26" })); soil.scale.y = 0.4; g.add(soil);
      shadows(g); g.position.set(p.x, groundAt(p.x, p.z), p.z); G.add(g); this.saps.push(g);
    }
    // grass that sprouts as it greens
    this.grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.26, 4), lam({ color: "#ffffff" }), 3200);
    for (let i = 0; i < 3200; i++) {
      const x = O.x - 22 + r() * 44, z = 0.3 - r() * 30; this.grassAt.push({ x, z, s: 0.6 + r() * 0.8, r: r() * 6, t0: T.y04 + 0.6 + clamp(Math.hypot(x, z + 60) / 70) * 1.6 + r() * 0.4 });
      this.grass.setColorAt(i, new THREE.Color(["#5fb04a", "#7fc45a", "#4f9a3a", "#8fd06a"][i % 4]));
    }
    this.grass.frustumCulled = false; this.grass.castShadow = true; this.grass.layers.set(NOINK); G.add(this.grass);
    this.flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 300);
    for (let i = 0; i < 300; i++) this.flowers.setColorAt(i, new THREE.Color(["#f2c230", "#fbf7ee", "#e04f9f", "#f08a2c"][i % 4]));
    this.flowers.frustumCulled = false; G.add(this.flowers);
    // heat shimmer / dust over the dry land
    for (let i = 0; i < 14; i++) { const s = glowSprite("#f0d8b0", 3); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; s.userData = { x: O.x - 20 + r() * 40, z: -4 - r() * 30, ph: r() }; G.add(s); this.heat.push(s); }
    // the Nobel medal: a gold disc with a laurel wreath, on a ribbon
    this.medal = new THREE.Group();
    const face = textTex(512, 512, (g) => {
      const gr = g.createRadialGradient(220, 200, 30, 256, 256, 250); gr.addColorStop(0, "#fff2a8"); gr.addColorStop(0.6, "#f2c230"); gr.addColorStop(1, "#c8901a");
      g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
      g.lineWidth = 14; g.strokeStyle = "#a8740e"; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke();
      g.fillStyle = "#b8840e";
      for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const a = Math.PI / 2 + s * (0.5 + k * 0.27); g.save(); g.translate(256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170); g.rotate(a + s * 0.9); g.beginPath(); g.ellipse(0, 0, 30, 12, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = "#8a5a0a"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PEACE", 256, 220); g.font = "900 78px sans-serif"; g.fillText("2004", 256, 300);
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), [new THREE.MeshBasicMaterial({ color: "#d8a020" }), new THREE.MeshBasicMaterial({ map: face }), new THREE.MeshBasicMaterial({ map: face })]);
    face.center.set(0.5, 0.5); face.rotation = Math.PI / 2; // cap UVs run sideways once the disc stands up: keep the text upright
    disc.rotation.x = Math.PI / 2; this.medal.add(disc);
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.9), new THREE.MeshBasicMaterial({ color: "#2f78c4", side: THREE.DoubleSide })); rib.position.y = 0.95; this.medal.add(rib);
    const rib2 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.9), new THREE.MeshBasicMaterial({ color: "#fbf7ee", side: THREE.DoubleSide })); rib2.position.set(0, 0.95, 0.002); this.medal.add(rib2);
    this.medal.traverse((o) => o.layers.set(NOINK));
    this.medalGlow = glowSprite("#ffe9a0", 3.4); this.medal.add(this.medalGlow);
    this.medal.position.set(MEDAL.x, groundAt(MEDAL.x, MEDAL.z) + MEDAL.y, MEDAL.z); G.add(this.medal);
  }
  updateLand(t: number) {
    const gk = greenAt(t), key = Math.round(gk * 40);
    if (key !== this.greenKey) {
      this.greenKey = key;
      const P = this.landG.geometry.attributes.position as THREE.BufferAttribute, C = this.landG.geometry.attributes.color as THREE.BufferAttribute, a = C.array as Float32Array;
      const front = key / 40 * 1.25; // the green spreads from the far hills toward the viewer
      for (let i = 0; i < P.count; i++) { const d = clamp(Math.hypot(P.getX(i), P.getZ(i) + 60) / 70), k = clamp((front - d) * 4 + 0.0); for (let j = 0; j < 3; j++) a[i * 3 + j] = lerp(this.dryCol[i * 3 + j], this.lushCol[i * 3 + j], k); }
      C.needsUpdate = true;
      this.hillsM.forEach((m) => (m.material as THREE.MeshLambertMaterial).color.copy(mixC("#b99a72", "#6f9a52", clamp(key / 40 * 1.6))));
    }
    this.grow.forEach((g) => { const u = seg(t, g.t0, g.t0 + 0.7); g.g.visible = u > 0; g.g.scale.setScalar(Math.max(0.001, back(u)) * g.s); });
    this.deadStuff.forEach((d) => (d.visible = gk < 0.6));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    this.grassAt.forEach((g, i) => { const u = back(seg(t, g.t0, g.t0 + 0.5)); e.set(0.12 * Math.sin(t * 2 + g.x * 0.3), g.r, 0.12 * Math.cos(t * 1.7 + g.z * 0.3)); this.grass.setMatrixAt(i, m4.compose(v.set(g.x, groundAt(g.x, g.z) + 0.18 * g.s * u, g.z), q.setFromEuler(e), s3.setScalar(Math.max(0, g.s * u)))); });
    this.grass.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 300; i++) { const g = this.grassAt[i * 7]; const u = back(seg(t, g.t0 + 0.4, g.t0 + 0.8)); this.flowers.setMatrixAt(i, m4.compose(v.set(g.x + 0.05, groundAt(g.x, g.z) + 0.38 * g.s, g.z), q.identity(), s3.setScalar(Math.max(0, u)))); }
    this.flowers.instanceMatrix.needsUpdate = true;
    this.heat.forEach((s) => { const d = s.userData, u = (t * 0.25 + d.ph) % 1; s.position.set(d.x + u * 4, groundAt(d.x, d.z) + 0.6 + u * 1.5, d.z); (s.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(Math.PI * u) * (1 - gk); });
    // the medal spins in on "Nobel", then turns slowly and bobs
    const mu = seg(t, T.nobel - 0.15, T.nobel + 0.6);
    this.medal.visible = mu > 0 && t < T.her + 0.5;
    this.medal.scale.setScalar(Math.max(0.001, back(mu)));
    this.medal.rotation.y = (1 - eout(mu)) * Math.PI * 4 + 0.35 * Math.sin(t * 1.5);
    this.medal.position.y = groundAt(MEDAL.x, MEDAL.z) + MEDAL.y + (1 - eout(mu)) * 3 + 0.06 * Math.sin(t * 2.2);
    (this.medalGlow.material as THREE.SpriteMaterial).opacity = 0.5 + 0.2 * Math.sin(t * 4);
    // his seedlings: the first goes in on "Plant one tree", the second on "another"
    this.saps.forEach((g, k) => { const t0 = k ? T.another - 0.05 : T.tree - 0.1, u = seg(t, t0, t0 + 0.35); g.visible = u > 0; g.scale.setScalar(Math.max(0.001, back(u)) * 1.6); g.rotation.z = 0.05 * Math.sin(t * 2 + k); });
    this.butterflies.forEach((b, i) => { b.visible = gk > 0.5; const a = t * (0.7 + i * 0.05) + i; b.position.set(Math.cos(a) * (2 + i * 0.4), 0.8 + 0.4 * Math.sin(t * 1.3 + i) + groundAt(0, -3), -3 - i * 0.6 + Math.sin(a * 1.3)); b.rotation.y = -a; const f = Math.sin(t * 22 + i) * 0.9; b.children.forEach((w) => (w.rotation.y = w.name === "l" ? f : -f)); });
  }

  // ======================= STREAM =======================
  buildStream(G: THREE.Group) {
    const O = STREAM, r = rng(21);
    this.ground(G, O.x, -50, 300, 260, (x, z) => { const d = Math.abs(z + 1); return d < 1.3 ? mixC("#e2c49a", "#d0ae80", hrand(Math.floor(x * 2), Math.floor(z * 3))).getStyle() : mixC("#c89a5e", "#bfa060", clamp(0.5 + 0.5 * Math.sin(x * 0.17) * Math.cos(z * 0.13))).getStyle(); });
    const sol = new Solids();
    // pebbles in the bed, a few dried puddle crusts
    for (let i = 0; i < 160; i++) { const x = O.x - 30 + r() * 60, z = -1 + (r() - 0.5) * 2.2; sol.ball(0.05 + r() * 0.12, ["#c9bfb2", "#a89a8a", "#e2d8c8"][i % 3], x, groundAt(x, z) + 0.03, z, 0, 0.6); }
    for (let i = 0; i < 10; i++) { const x = O.x - 20 + r() * 40, z = -1 + (r() - 0.5) * 1.2; const g = new THREE.CircleGeometry(0.4 + r() * 0.5, 9); g.rotateX(-Math.PI / 2); sol.add(g, "#b8946a", x, groundAt(x, z) + 0.02, z); }
    // stumps on the banks (cut long ago), thorn scrub, a dead tree
    for (let i = 0; i < 40; i++) { const x = O.x - 30 + r() * 60, z = (r() < 0.5 ? 2.6 + r() * 6 : -4.4 - r() * 8); if (Math.hypot(x - 302, z + 3.6) < 1.5) continue; const s = 0.6 + r() * 0.7, y = groundAt(x, z); sol.cyl(0.22 * s, 0.3 * s, 0.45 * s, "#8a6a4a", x, y + 0.22 * s, z, 7); sol.cyl(0.18 * s, 0.18 * s, 0.02, "#d8b88a", x, y + 0.46 * s, z, 7); }
    for (let i = 0; i < 18; i++) { const x = O.x - 30 + r() * 60, z = (r() < 0.5 ? 3 + r() * 6 : -5 - r() * 8), y = groundAt(x, z); for (let k = 0; k < 5; k++) { const g = new THREE.CylinderGeometry(0.015, 0.03, 0.9, 4); g.rotateZ((r() - 0.5) * 1.5); g.rotateY(r() * 6); sol.add(g, "#8f8478", x + (r() - 0.5) * 0.4, y + 0.4, z + (r() - 0.5) * 0.4); } }
    { const x = O.x - 4, z = -5.5, y = groundAt(x, z); sol.cyl(0.14, 0.26, 3.2, "#7a6a5a", x, y + 1.6, z, 6); for (const [a, l] of [[0.7, 1.6], [-0.8, 1.3], [0.3, 1.1]]) { const g = new THREE.CylinderGeometry(0.04, 0.08, l, 5); g.translate(0, l / 2, 0); g.rotateZ(a); sol.add(g, "#7a6a5a", x, y + 2.6, z); } }
    // distant ranges
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI + Math.PI, d = 240 + r() * 120; sol.ball(55 + r() * 50, i % 2 ? "#b49a7a" : "#a89a82", O.x + Math.cos(a) * d * 1.4, -22, Math.sin(a) * d * 0.8, 1, 0.42); }
    const sm_ = sol.mesh(); shadows(sm_); G.add(sm_);
    // the forest on the far slopes: each tree falls to a stump, one after another, while she watches
    for (let i = 0; i < 70; i++) {
      const x = O.x - 20 + r() * 50, z = -12 - r() * 26, s = 0.8 + r() * 0.7, y = groundAt(x, z);
      const ts = new Solids(); this.tree(ts, 0, 0, s, i % 4 === 0 ? 1 : 0, r); const tm = ts.mesh(); tm.position.set(x, y, z); shadows(tm); G.add(tm);
      const ss = new Solids(); ss.cyl(0.24 * s, 0.32 * s, 0.4 * s, "#8a6a4a", 0, 0.2 * s, 0, 7); ss.cyl(0.2 * s, 0.2 * s, 0.02, "#e2c494", 0, 0.41 * s, 0, 7); const sm2 = ss.mesh(); sm2.position.set(x, y, z); sm2.visible = false; G.add(sm2);
      this.forest.push({ tree: tm, stump: sm2, t0: T.forests - 0.1 + ((x - (O.x - 20)) / 50) * 1.4 + r() * 0.35 });
    }
    for (let i = 0; i < 18; i++) { const s = glowSprite("#e8c8a0", 0.6); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; G.add(s); this.dust.push(s); }
  }

  // ======================= NURSERY =======================
  buildNursery(G: THREE.Group) {
    const O = NURSERY, sol = new Solids(), r = rng(31);
    this.ground(G, O.x, -50, 300, 260, (x, z) => (z < -2.6 && z > -3.8 && x > 596.5 && x < 604 ? "#7a5434" : mixC("#8ab84a", "#a8b45a", clamp(0.5 + 0.5 * Math.sin(x * 0.2) * Math.cos(z * 0.15))).getStyle()));
    // beds of seedling pots (instanced), under a green shade net on poles
    const pots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8), lam({ color: "#2a2a2e" }), 900);
    const tops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), lam({ color: "#ffffff" }), 900);
    let n = 0;
    for (const [bx, bz] of [[596.5, -7.5], [600.5, -7.5], [604.5, -7.5], [598.5, -10.5], [602.5, -10.5]])
      for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) {
        if (n >= 900) break;
        const x = bx - 1.5 + i * 0.27, z = bz - 0.9 + j * 0.14 * 0.95, y = groundAt(x, z);
        pots.setMatrixAt(n, new THREE.Matrix4().makeTranslation(x, y + 0.07, z));
        const s = 0.8 + r() * 0.8; tops.setMatrixAt(n, new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.2 + s * 0.04, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.3, s)));
        tops.setColorAt(n, new THREE.Color(["#5fb04a", "#7fc45a", "#4f9a3a"][n % 3])); n++;
      }
    pots.castShadow = tops.castShadow = true; pots.frustumCulled = tops.frustumCulled = false; G.add(pots, tops);
    for (const [x, z] of [[594.5, -5.8], [606.5, -5.8], [594.5, -12], [606.5, -12], [600.5, -5.8], [600.5, -12]]) sol.cyl(0.06, 0.06, 2.6, "#8a6a4a", x, groundAt(x, z) + 1.3, z, 6);
    this.net = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 6.6, 12, 6), new THREE.MeshLambertMaterial({ color: "#2f8a4a", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    this.net.rotation.x = -Math.PI / 2; this.net.position.set(600.5, 2.6, -8.9); this.net.castShadow = true; G.add(this.net);
    // watering cans, a wheelbarrow of soil, a sign
    for (const [x, z, c] of [[597.0, -5.0, "#2f78c4"], [603.8, -5.2, "#e94f3a"]] as const) { const y = groundAt(x, z); sol.cyl(0.18, 0.2, 0.34, c, x, y + 0.17, z, 12); const sp = new THREE.CylinderGeometry(0.025, 0.035, 0.4, 6); sp.rotateZ(-0.9); sol.add(sp, c, x + 0.28, y + 0.3, z); const hd = new THREE.TorusGeometry(0.12, 0.02, 6, 12, Math.PI); sol.add(hd, c, x, y + 0.36, z); }
    { const x = 605.6, z = -2.4, y = groundAt(x, z); sol.box(1.0, 0.35, 0.6, "#4f7a9a", x, y + 0.45, z); sol.ball(0.32, "#6b4a32", x, y + 0.62, z, 1, 0.5); const w = new THREE.TorusGeometry(0.2, 0.05, 6, 14); sol.add(w, "#2a2a2e", x + 0.6, y + 0.2, z); for (const dz of [-0.25, 0.25]) sol.box(0.9, 0.05, 0.05, "#8a6a4a", x - 0.8, y + 0.45, z + dz); }
    const sign = textTex(1024, 256, (g) => { g.fillStyle = "#2fa36b"; rr(g, 6, 6, 1012, 244, 30); g.fill(); g.lineWidth = 10; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#fff"; g.font = "900 104px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TREE NURSERY", 512, 134); });
    const smesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), lam({ map: sign })); smesh.position.set(594.2, groundAt(594, -4.4) + 1.9, -4.4); smesh.rotation.y = 0.5; G.add(smesh);
    for (const dx of [-0.9, 0.9]) sol.box(0.08, 1.9, 0.08, "#8a6a4a", 594.2 + dx * Math.cos(0.5), groundAt(594, -4.4) + 0.95, -4.4 - dx * Math.sin(0.5));
    // young trees around, banana plants, far hills going green
    for (let i = 0; i < 26; i++) { const x = O.x - 40 + r() * 80, z = -14 - r() * 50; this.tree(sol, x, z, 0.6 + r() * 0.8, i % 3 === 0 ? 1 : 0, r); }
    for (let i = 0; i < 8; i++) { const x = O.x - 14 + r() * 28, z = -13 - r() * 4; for (let k = 0; k < 5; k++) { const g = new THREE.ConeGeometry(0.35, 2.0, 3); g.rotateZ(0.9); g.rotateY(k * 1.25); g.translate(0.55 * Math.cos(k * 1.25), 0, -0.55 * Math.sin(k * 1.25)); sol.add(g, "#4fa83a", x, groundAt(x, z) + 2.2, z); } sol.cyl(0.1, 0.14, 2.0, "#7a9a3a", x, groundAt(x, z) + 1.0, z, 6); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI + Math.PI, d = 240 + r() * 120; sol.ball(55 + r() * 50, i % 2 ? "#8a9a5a" : "#7f9a62", O.x + Math.cos(a) * d * 1.4, -22, Math.sin(a) * d * 0.8, 1, 0.42); }
    const s1 = sol.mesh(); shadows(s1); G.add(s1);
    // the row the women plant
    for (let i = 0; i < 5; i++) {
      const p = ROW(i), g = new THREE.Group(), lfM = lam({ color: "#6fc45a", side: THREE.DoubleSide });
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.8, 6), lam({ color: "#5a8a2a" })); st.position.y = 0.4; g.add(st);
      for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), lfM); lf.scale.set(1.7, 0.75, 1); lf.position.set((k % 2 ? 1 : -1) * 0.12, 0.3 + k * 0.08, 0); lf.rotation.set(0, k * 0.8, (k % 2 ? 1 : -1) * 0.5); g.add(lf); }
      const soil = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#5a3a26" })); soil.scale.y = 0.4; g.add(soil);
      shadows(g); g.position.set(p.x + 0.25, groundAt(p.x, p.z), p.z); G.add(g); this.rowSaps.push(g);
    }
    this.drips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 5, 4), new THREE.MeshLambertMaterial({ color: "#b8e8ff" }), 60); this.drips.frustumCulled = false; G.add(this.drips);
  }

  // ======================= MAP =======================
  buildMap(G: THREE.Group) {
    const O = MAP;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({ color: "#2a8a5e" })); fl.rotation.x = -Math.PI / 2; fl.position.set(O.x, -0.3, O.z); fl.receiveShadow = true; G.add(fl);
    this.mapT = canvasTex(1856, 2048);
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(MW, MD), lam({ map: this.mapT.tex })); mm.rotation.x = -Math.PI / 2; mm.position.set(O.x, 0.01, O.z); mm.receiveShadow = true; G.add(mm);
    const fr = lam({ color: "#f2c230" });
    for (const [w, d, x, z] of [[MW + 0.5, 0.25, 0, -MD / 2 - 0.12], [MW + 0.5, 0.25, 0, MD / 2 + 0.12], [0.25, MD, -MW / 2 - 0.12, 0], [0.25, MD, MW / 2 + 0.12, 0]] as const) G.add(box(w, 0.25, d, fr, O.x + x, 0.0, O.z + z));
    // little 3D trees that pop up on the map as the dots spread
    const r = rng(5);
    for (let i = 0; i < 26; i++) {
      const d = DOTS[Math.floor(r() * DOTS.length)], [x, z] = this.mapXZ(d.lon, d.lat);
      const sol = new Solids(); sol.cyl(0.03, 0.05, 0.3, "#5a3a26", 0, 0.15, 0, 5); sol.ball(0.2, i % 2 ? "#3f8a3a" : "#5fb04a", 0, 0.42, 0, 1, 0.9);
      const m = sol.mesh(); shadows(m); const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); G.add(g); this.mapTrees.push({ g, t0: d.t0 + 0.1 });
    }
    for (let i = 0; i < 5; i++) { const c = glowSprite("#ffffff", 5 + hrand(i, 1) * 4); (c.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; (c.material as THREE.SpriteMaterial).opacity = 0.5; c.userData = { x: O.x - 7 + hrand(i, 2) * 14, z: O.z - 6 + hrand(i, 3) * 12, ph: hrand(i, 4) }; G.add(c); this.clouds.push(c); }
  }
  mapXZ(lon: number, lat: number) { return [MAP.x - MW / 2 + (lon - LON0) / (LON1 - LON0) * MW, MAP.z - MD / 2 + (LAT1 - lat) / (LAT1 - LAT0) * MD]; }
  drawMap(t: number) {
    const lit = DOTS.filter((d) => t > d.t0).length, key = String(Math.round(lit / 4));
    if (this.mapT.key === key) return; this.mapT.key = key;
    const g = this.mapT.g, W = 1856, H = 2048, px = (lo: number, la: number) => [(lo - LON0) / (LON1 - LON0) * W, (LAT1 - la) / (LAT1 - LAT0) * H];
    const path = (P: [number, number][]) => { g.beginPath(); P.forEach(([lo, la], k) => { const [x, y] = px(lo, la); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(160,140,110,0.35)"; g.lineWidth = 3; for (let k = 1; k < 10; k++) { g.beginPath(); g.moveTo(0, k * 205); g.lineTo(W, k * 205); g.stroke(); g.beginPath(); g.moveTo(k * 186, 0); g.lineTo(k * 186, H); g.stroke(); }
    path(OCEAN); g.fillStyle = "#5fb8ec"; g.fill();
    path(KENYA); g.fillStyle = "#f2dca0"; g.fill();
    g.save(); path(KENYA); g.clip();
    DOTS.forEach((d) => { if (t <= d.t0) return; const [x, y] = px(d.lon, d.lat), u = clamp((t - d.t0) / 0.3); const rg = g.createRadialGradient(x, y, 2, x, y, 80 * u); rg.addColorStop(0, "rgba(70,190,60,0.8)"); rg.addColorStop(1, "rgba(70,170,60,0)"); g.fillStyle = rg; g.fillRect(x - 80, y - 80, 160, 160); });
    DOTS.forEach((d) => { if (t <= d.t0) return; const [x, y] = px(d.lon, d.lat), u = clamp((t - d.t0) / 0.25); g.fillStyle = "#1f6a2a"; g.beginPath(); g.arc(x, y, 27 * back(u), 0, 7); g.fill(); g.fillStyle = "#3fb84a"; g.beginPath(); g.arc(x, y, 21 * back(u), 0, 7); g.fill(); g.fillStyle = "#a8f08a"; g.beginPath(); g.arc(x - 6, y - 6, 7 * u, 0, 7); g.fill(); });
    g.restore();
    path(KENYA); g.lineWidth = 12; g.strokeStyle = "#1f3b57"; g.stroke();
    path(VICTORIA); g.fillStyle = "#5fb8ec"; g.fill(); g.lineWidth = 8; g.stroke();
    path(TURKANA); g.fillStyle = "#5fb8ec"; g.fill(); g.lineWidth = 8; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#1f3b57"; g.font = "700 60px sans-serif";
    for (const [n, lo, la] of [["UGANDA", 33.6, 2.4], ["ETHIOPIA", 39.2, 5.0], ["SOMALIA", 42.1, 2.0], ["TANZANIA", 35.2, -3.9], ["INDIAN OCEAN", 41.6, -3.6]] as const) { const [x, y] = px(lo, la); g.fillStyle = n === "INDIAN OCEAN" ? "#1f5a8a" : "rgba(31,59,87,0.6)"; g.fillText(n, x, y); }
    const [nx, ny] = px(36.82, -1.29); g.fillStyle = "#e8322a"; g.beginPath(); g.arc(nx, ny, 18, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#fff"; g.stroke();
    g.fillStyle = "#1f3b57"; g.font = "900 54px sans-serif"; g.fillText("NAIROBI", nx + 10, ny + 56);
    this.mapT.tex.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = set ?? "land";
    const A = S === "land" ? mixMood(MOODS.dry, MOODS.lush, greenAt(t)) : MOODS[setMood(S, t)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S !== "map";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 10, 200);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = S === "map" ? untone("#2a8a5e") : null;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    if (S === "land") this.updateLand(t);
    if (S === "stream") {
      this.forest.forEach((f) => { const u = seg(t, f.t0, f.t0 + 0.4); f.tree.visible = u < 1; f.stump.visible = u > 0.5; f.tree.rotation.z = -1.5 * ease(u) * (1 - u * 0.2); f.tree.scale.setScalar(Math.max(0.001, 1 - ease(seg(u, 0.6, 1)))); });
      this.dust.forEach((s, i) => {
        const k = i % 6, x = 284 + k * 1.7 + (t - T.in70) * 0.85 + (k % 2) * 0.4, z = -1.0 + ((k % 3) - 1) * 0.45, u = ((t * 1.3 + i * 0.37) % 1);
        s.position.set(x - u * 0.8, groundAt(x, z) + 0.1 + u * 0.4, z + 0.1); s.scale.setScalar(0.3 + u * 0.9); (s.material as THREE.SpriteMaterial).opacity = 0.4 * (1 - u);
      });
    }
    if (S === "nursery") {
      this.rowSaps.forEach((g, i) => { const u = seg(t, plantT(i), plantT(i) + 0.35); g.visible = u > 0; g.scale.setScalar(Math.max(0.001, back(u)) * 1.3); g.rotation.z = 0.05 * Math.sin(t * 2 + i); });
      const P = this.net.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < P.count; i++) P.setZ(i, 0.06 * Math.sin(t * 1.5 + P.getX(i) * 0.8 + P.getY(i) * 0.5));
      P.needsUpdate = true;
      for (let i = 0; i < 60; i++) { const u = ((t * 1.2 + hrand(i, 1)) % 1), x = 597.6 + hrand(i, 2) * 0.5, z = -5.0 + hrand(i, 3) * 0.3; this.drips.setMatrixAt(i, m4.compose(v.set(x + 0.45 + u * 0.15, groundAt(x, z) + 0.3 - u * 0.3, z), q, s3.setScalar(t < T.paid ? 1 : 0))); }
      this.drips.instanceMatrix.needsUpdate = true;
    }
    if (S === "map") {
      this.drawMap(t);
      this.mapTrees.forEach((m) => { const u = seg(t, m.t0, m.t0 + 0.35); m.g.visible = u > 0; m.g.scale.setScalar(Math.max(0.001, back(u)) * 1.4); });
      this.clouds.forEach((c) => { const d = c.userData; c.position.set(d.x + ((t * 0.6 + d.ph * 20) % 20) - 10, 5, d.z); });
    }
    // birds: vultures circling over the dry land, then flocks once it is green
    const gk = greenAt(t);
    this.birds.forEach((b, i) => {
      const ox = S === "land" ? 0 : S === "stream" ? 300 : 600;
      b.visible = S !== "map" && (S !== "land" || i < 3 || gk > 0.5);
      const a = t * (0.3 + i * 0.03) + i * 1.3, R = 8 + i * 3, high = S === "stream" || (S === "land" && gk < 0.5);
      b.position.set(ox + Math.cos(a) * R, (high ? 22 : 10) + i * 1.2 + Math.sin(t + i), -16 + Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 9 + i) * (high ? 0.15 : 0.5);
      b.children.forEach((w) => (w.rotation.z = w.name === "l" ? f : -f));
    });
  }
}

export { ease, lerp, deg, eout };
