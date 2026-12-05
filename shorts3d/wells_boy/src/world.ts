// The sets of THE 6-YEAR-OLD WHO BUILT WELLS, side by side along x (one shown at a time):
//  HOME   - Ryan's autumn backyard in Canada: his house with a porch (the jar of coins on the table), maples shedding
//           leaves, a tire swing, neighbours' houses, leaf piles he rakes; coins and then donations pour into the jar.
//  CLASS  - his 1998 classroom: desks, the chalkboard (Africa, a long walk, a water drop), windows with sunbeams.
//  SAV    - a dry savanna: a long dusty path, acacias, dry grass, dust kicked up by the children carrying water.
//  SCHOOL - a school in Uganda: red earth, the school block, mango trees, bunting, the new well (a hand pump on a
//           concrete apron) with a ribbon to cut and water gushing.
//  MAP    - Africa on a big map: water drops pop up country by country, clouds drift over.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import {
  T, HOME, CLASS, SAV, SCHOOL, MAP, JAR, PUMP, groundAt, jarFill, setMood,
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

// ---------------- moods ----------------
const MOODS: Record<Mood, MoodP> = {
  autumn: { top: "#3d86dc", hor: "#ffe4bc", fog: "#f2dcc0", sun: [-0.45, 0.72, 0.55], sunCol: "#ffe2b0", lit: [1.8, 1.58, 1.28], shade: [0.66, 0.58, 0.7], lift: [0.1, 0.08, 0.1], sat: 1.14, char: [1.0, 0.94, 0.88], glow: 0.7, near: 120, far: 900 },
  class: { top: "#4a90e0", hor: "#e8f2f8", fog: "#f4ead8", sun: [-0.8, 0.45, 0.4], sunCol: "#fff0d0", lit: [1.7, 1.6, 1.42], shade: [0.62, 0.6, 0.78], lift: [0.12, 0.1, 0.14], sat: 1.08, char: [1.0, 0.98, 0.94], glow: 0.4, near: 80, far: 600 },
  hot: { top: "#2f86e8", hor: "#fbe6c0", fog: "#f2dcb8", sun: [0.3, 0.8, 0.5], sunCol: "#fff2d6", lit: [1.95, 1.75, 1.4], shade: [0.5, 0.48, 0.72], lift: [0.06, 0.05, 0.1], sat: 1.12, char: [1.0, 0.96, 0.9], glow: 0.8, near: 160, far: 1400 },
  noon: { top: "#2a7fe6", hor: "#dff0f6", fog: "#e2eef0", sun: [-0.35, 0.78, 0.5], sunCol: "#fff6e4", lit: [1.9, 1.78, 1.5], shade: [0.46, 0.5, 0.8], lift: [0.05, 0.06, 0.12], sat: 1.14, char: [1.0, 0.97, 0.92], glow: 0.5, near: 200, far: 1600 },
  studio: { top: "#1d27a0", hor: "#2b3fc4", fog: "#2b3fc4", sun: [-0.35, 0.8, 0.45], sunCol: "#ffffff", lit: [1.65, 1.62, 1.6], shade: [0.55, 0.6, 0.98], lift: [0.06, 0.07, 0.16], sat: 1.08, char: [1.0, 0.98, 1.0], glow: 0, near: 600, far: 3000 },
};

// ---------------- the map (equirectangular, lon -25..60, lat -38..40) ----------------
const MW = 24, MD = 22, LON0 = -25, LAT1 = 40, KX = MW / 85, KZ = MD / 78;
export const mapXZ = (lon: number, lat: number) => [MAP.x - MW / 2 + (lon - LON0) * KX, MAP.z - MD / 2 + (LAT1 - lat) * KZ];
const AFRICA: [number, number][] = [[-17, 21], [-16, 28], [-10, 30], [-6, 35.8], [10, 37], [11, 33], [20, 31], [25, 31.5], [32, 31], [34, 28], [36, 22], [39, 15], [43, 12], [51, 11.5], [48, 5], [42, -1], [40, -10], [40, -15], [35, -24], [33, -27], [27, -33.7], [20, -34.8], [18, -32], [15, -26], [12, -17], [13, -12], [12, -5], [9, -1], [9.5, 4], [6, 4.3], [2, 6.3], [-5, 5], [-8, 4.4], [-13, 8], [-17, 14.5]];
const MADAG: [number, number][] = [[44, -25], [47, -25.2], [50.4, -15.5], [49.3, -12], [44.2, -17]];
const ARABIA: [number, number][] = [[34, 28], [35, 32], [39, 32], [47, 30], [48, 29], [51, 24], [56, 26], [59.8, 22.5], [52, 16], [43, 12.7], [39, 21], [35.5, 27.5]];
const EUROPE: [number, number][] = [[-10, 36], [-9, 43], [-2, 43.5], [3, 43], [8, 44], [12, 44], [16, 38], [18, 40], [19, 42], [23, 40], [26, 40], [28, 41], [36, 36.5], [36, 40], [42, 41.5], [48, 42], [60, 42], [60, 41], [60, 48], [-10, 48]];
const LAKE_V: [number, number][] = [[31.6, -0.4], [33.2, 0.3], [34.1, -0.4], [33.6, -2.4], [32, -2.6], [31.6, -1.4]];
/** where the drops land, Uganda first */
export const DROPS: { name: string; lon: number; lat: number }[] = [
  { name: "UGANDA", lon: 32.5, lat: 1.4 }, { name: "KENYA", lon: 37.8, lat: 0.3 }, { name: "ETHIOPIA", lon: 39.5, lat: 9 }, { name: "GHANA", lon: -1.2, lat: 7.8 },
  { name: "MALAWI", lon: 34, lat: -13.3 }, { name: "NIGERIA", lon: 8, lat: 9.6 }, { name: "TANZANIA", lon: 35, lat: -6.3 }, { name: "ZIMBABWE", lon: 30, lat: -19 },
  { name: "BURKINA FASO", lon: -1.6, lat: 12.3 }, { name: "TOGO", lon: 1, lat: 8.6 }, { name: "RWANDA", lon: 30, lat: -2 }, { name: "ZAMBIA", lon: 27.8, lat: -14 },
  { name: "SIERRA LEONE", lon: -11.8, lat: 8.5 }, { name: "MOZAMBIQUE", lon: 36, lat: -17 }, { name: "CAMEROON", lon: 12.5, lat: 5.5 }, { name: "SOUTH SUDAN", lon: 30, lat: 7 },
];

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { home: new THREE.Group(), class: new THREE.Group(), sav: new THREE.Group(), school: new THREE.Group(), map: new THREE.Group() };
  // home
  crowns: THREE.Object3D[] = []; leaves!: THREE.InstancedMesh; swing!: THREE.Group;
  jar!: THREE.Group; coins!: THREE.InstancedMesh; coinM: THREE.Matrix4[] = []; fallers!: THREE.InstancedMesh; bills!: THREE.InstancedMesh; jarKey = -1;
  // class
  board!: CanvasTex; motes: THREE.Sprite[] = []; clockHand!: THREE.Mesh; beams: THREE.Mesh[] = [];
  // sav
  dust: THREE.Sprite[] = []; grass!: THREE.InstancedMesh; grassAt: { x: number; z: number; s: number; r: number }[] = [];
  // school
  lever!: THREE.Group; stream!: THREE.Mesh; drops!: THREE.InstancedMesh; ribbon: THREE.Mesh[] = []; bunting: THREE.Group[] = []; puddle!: THREE.Mesh; can!: THREE.Mesh;
  // map
  mapT!: CanvasTex; mapDrops: { g: THREE.Group; ring: THREE.Mesh; t0: number }[] = []; clouds: THREE.Sprite[] = [];
  birds: THREE.Group[] = [];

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
    this.buildHome(this.sets.home); this.buildClass(this.sets.class); this.buildSav(this.sets.sav); this.buildSchool(this.sets.school); this.buildMap(this.sets.map);
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Group(), m = lam({ color: "#2a2a2a", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), m); w.position.x = s * 0.33; w.name = s < 0 ? "l" : "r"; b.add(w); }
      Rt.add(b); this.birds.push(b);
    }
  }

  /** a ground plane with per-vertex colour from fn */
  ground(G: THREE.Group, cx: number, cz: number, w: number, d: number, fn: (x: number, z: number) => string, rep = 8) {
    const g = new THREE.PlaneGeometry(w, d, Math.round(w / 2), Math.round(d / 2)); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
    const P = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, groundAt(x, z)); c.set(fn(x, z)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const gt = groundTex(); gt.repeat.set(w / rep, d / rep);
    const m = new THREE.Mesh(g, lam({ map: gt, vertexColors: true })); m.receiveShadow = true; G.add(m); return m;
  }

  // ======================= HOME =======================
  buildHome(G: THREE.Group) {
    const r = rng(11), sol = new Solids(), O = HOME;
    this.ground(G, O.x, O.z - 20, 260, 220, (x, z) => (Math.abs(z + 30) < 3.5 ? "#9a9a96" : mixC("#7fb04a", "#b9b04a", 0.5 + 0.5 * Math.sin(x * 0.21) * Math.sin(z * 0.17)).getStyle()));
    // Ryan's house: siding, a dark roof, windows, the porch with its table
    const house = (x: number, z: number, w: number, d: number, h: number, wall: string, roof: string, porch = false) => {
      sol.box(w, h, d, wall, x, h / 2, z);
      const rg = new THREE.CylinderGeometry(0.01, d * 0.62, w + 0.6, 4, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(Math.PI / 4); rg.scale(1, 0.55, 1);
      sol.add(rg, roof, x, h + d * 0.17, z);
      for (const fy of [1.4, 4.2]) for (const fx of [-w * 0.3, w * 0.3]) { sol.box(1.4, 1.3, 0.12, "#fbf7ee", x + fx, fy, z + d / 2 + 0.02); sol.box(1.1, 1.0, 0.14, "#5f8fb8", x + fx, fy, z + d / 2 + 0.03); }
      sol.box(1.1, 2.2, 0.14, "#8a3a2a", x, 1.1, z + d / 2 + 0.03);
      if (porch) {
        sol.box(w * 0.9, 0.3, 2.6, "#b8864e", x, 0.15, z + d / 2 + 1.3);
        for (let k = 0; k <= 16; k++) { const px = -w * 0.45 + k * w * 0.9 / 16; if (Math.abs(px) < 0.8) continue; sol.box(0.07, 0.8, 0.07, "#fbf7ee", x + px, 0.7, z + d / 2 + 2.5); }
        sol.box(w * 0.4, 0.08, 0.1, "#fbf7ee", x - w * 0.25, 1.1, z + d / 2 + 2.5); sol.box(w * 0.4, 0.08, 0.1, "#fbf7ee", x + w * 0.25, 1.1, z + d / 2 + 2.5);
        for (const fx of [-w * 0.45, w * 0.45]) { sol.box(0.5, 0.5, 0.5, "#b8864e", x + fx, 0.55, z + d / 2 + 2.3); sol.ball(0.35, "#c8392d", x + fx, 1.0, z + d / 2 + 2.3, 1, 0.7); sol.ball(0.3, "#f2a02c", x + fx + 0.1, 1.1, z + d / 2 + 2.2, 1, 0.7); }
        for (let k = 0; k < 3; k++) sol.box(1.6, 0.15, 0.4, "#a8784a", x, 0.08 + k * 0.1 - 0.15, z + d / 2 + 2.8 + k * 0.3);
      }
    };
    house(0, -11.5, 12, 8, 6, "#f2e6c8", "#4a3f46", true);
    house(-19, -14, 10, 8, 5.5, "#a9c3d6", "#3f4a5a"); house(19, -14, 10, 8, 5.5, "#e9b8a0", "#5a3f38"); house(-37, -16, 10, 8, 6, "#f6e3a1", "#4a4a52"); house(37, -16, 10, 8, 6, "#c9d8b0", "#46503f");
    // the porch table, pumpkins
    sol.box(1.3, 0.08, 0.8, "#8a5a34", JAR.x, JAR.y - 0.04, JAR.z); for (const [dx, dz] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) sol.box(0.07, 0.6, 0.07, "#6b4a32", JAR.x + dx, JAR.y - 0.38, JAR.z + dz);
    for (const [px, s] of [[-2.8, 0.34], [-2.2, 0.24], [4.6, 0.3]]) { sol.ball(s, "#f08a2c", px, 0.3 + s * 0.8, -4.6, 1, 0.75); sol.cyl(0.03, 0.04, 0.12, "#4f7a2a", px, 0.3 + s * 1.5, -4.6, 5); }
    // picket fences
    for (let i = 0; i < 70; i++) { const x = -34 + i; if (Math.abs(x) < 8) continue; sol.box(0.12, 1.0, 0.05, "#fbf7ee", x, 0.5, -6.5); }
    sol.box(26, 0.08, 0.05, "#fbf7ee", -21, 0.8, -6.5); sol.box(26, 0.08, 0.05, "#fbf7ee", 21, 0.8, -6.5);
    // a mailbox, a bicycle on the lawn
    sol.box(0.1, 1.1, 0.1, "#6b4a32", 6.6, 0.55, -1.0); sol.box(0.35, 0.3, 0.55, "#2f78c4", 6.6, 1.2, -1.0); sol.box(0.04, 0.22, 0.12, "#e94f3a", 6.8, 1.35, -0.85);
    for (const dx of [-0.55, 0.55]) { const wg = new THREE.TorusGeometry(0.33, 0.04, 6, 20); sol.add(wg, "#2a2420", -5.2 + dx, 0.36, 1.0, 0.4); }
    sol.box(1.1, 0.05, 0.05, "#e94f3a", -5.2, 0.62, 1.0, 0.4); sol.box(0.05, 0.4, 0.05, "#e94f3a", -5.0, 0.6, 0.92);
    // the street, parked cars and trees across it
    const solid = sol.mesh(); shadows(solid); G.add(solid);
    // maples (separate crowns so they sway)
    const MAPLE: [number, number, number, string][] = [[-7.5, -7, 1.2, "#e8542a"], [8.5, -8, 1.1, "#f2a02c"], [-12, 2, 1.0, "#d8392d"], [12, 1, 0.9, "#f2c230"], [-26, -4, 1.1, "#e07b2e"], [26, -5, 1.0, "#d8392d"], [0, -24, 1.3, "#f2a02c"], [-16, -26, 1.2, "#e8542a"], [16, -25, 1.1, "#f2c230"]];
    MAPLE.forEach(([x, z, s, c], i) => {
      const tr = new Solids(); tr.cyl(0.22 * s, 0.36 * s, 4.4 * s, "#5a3a26", x, 2.2 * s, z, 8);
      const tm = tr.mesh(); shadows(tm); G.add(tm);
      const cr = new Solids();
      for (let k = 0; k < 6; k++) cr.ball((1.4 + r() * 0.9) * s, k % 3 === 0 ? mixC(c, "#ffffff", 0.12).getStyle() : k % 3 === 1 ? c : mixC(c, "#7a2a10", 0.2).getStyle(), (r() - 0.5) * 2.8 * s, (r() - 0.2) * 1.6 * s, (r() - 0.5) * 2.4 * s, 1, 0.85);
      const cm = cr.mesh(); cm.position.set(x, 5.4 * s, z); shadows(cm); G.add(cm); this.crowns.push(cm);
    });
    // a tire swing on the left maple
    this.swing = new THREE.Group();
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.4, 5), lam({ color: "#c9a26a" })); rope.position.y = -1.7; this.swing.add(rope);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.13, 10, 20), lam({ color: "#2a2a2e" })); tire.position.y = -3.6; tire.rotation.y = 0.4; this.swing.add(tire);
    shadows(this.swing); this.swing.position.set(-6.4, 4.6, -6.4); G.add(this.swing);
    // leaf piles on the lawn
    const LC = ["#e8542a", "#f2a02c", "#d8392d", "#f2c230", "#b8402a", "#e07b2e"];
    const pile = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 5), lam({ color: "#ffffff", side: THREE.DoubleSide }), 900);
    const PILES = [[-2.6, -2.2, 0.9], [3.8, 0.2, 0.7], [-4.4, 2.6, 0.6], [5.4, -3.4, 0.5]];
    for (let i = 0; i < 900; i++) {
      const [px, pz, R0] = i < 760 ? PILES[i % 4] : [(r() - 0.5) * 30, -6 + r() * 14, 0];
      const a = r() * 6.28, rr0 = Math.sqrt(r()) * (R0 || 1), y = R0 ? Math.max(0, 0.45 * R0 * (1 - rr0 * rr0 / (R0 * R0))) * r() + 0.02 : 0.02;
      pile.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(px + Math.cos(a) * rr0 * 1.4, y, pz + Math.sin(a) * rr0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 1.2, r() * 6, 0)), new THREE.Vector3(1.3, 1, 1)));
      pile.setColorAt(i, new THREE.Color(LC[i % 6]));
    }
    pile.receiveShadow = true; pile.castShadow = true; G.add(pile);
    // falling leaves
    this.leaves = new THREE.InstancedMesh(new THREE.CircleGeometry(0.08, 5), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 260);
    for (let i = 0; i < 260; i++) this.leaves.setColorAt(i, new THREE.Color(LC[i % 6]));
    this.leaves.frustumCulled = false; G.add(this.leaves);
    // the jar on the porch table: glass, a label, coins inside; coins dropping in; bills fluttering down
    this.jar = new THREE.Group(); this.jar.position.set(JAR.x, JAR.y, JAR.z);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 28, 1, true), new THREE.MeshLambertMaterial({ color: "#d8f0ff", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.y = 0.21; glass.renderOrder = 4; this.jar.add(glass);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 28), lam({ color: "#e8f4ff" })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.42; this.jar.add(rim);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 28), lam({ color: "#cfe6f2" })); base.position.y = 0.01; this.jar.add(base);
    const lab = textTex(512, 160, (g) => { g.fillStyle = "#fffbe8"; rr(g, 6, 6, 500, 148, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = "#2f78c4"; g.stroke(); g.fillStyle = "#2f78c4"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WELL FUND", 256, 84); });
    const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.12, 28, 1, true, -0.9, 1.8), new THREE.MeshLambertMaterial({ map: lab, transparent: true })); lm.position.y = 0.24; lm.renderOrder = 5; this.jar.add(lm);
    const cg = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14);
    this.coins = new THREE.InstancedMesh(cg, lam({ color: "#f2c230" }), 420);
    for (let i = 0; i < 420; i++) {
      const layer = Math.floor(i / 12), a = (i % 12) / 12 * 6.28 + layer * 0.7, rr0 = i % 12 < 4 ? 0.04 : 0.12 + 0.02 * hrand(i, 1);
      this.coinM.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr0, 0.03 + layer * 0.011, Math.sin(a) * rr0), new THREE.Quaternion().setFromEuler(new THREE.Euler((hrand(i, 2) - 0.5) * 0.6, 0, (hrand(i, 3) - 0.5) * 0.6)), new THREE.Vector3(1, 1, 1)));
      this.coins.setColorAt(i, new THREE.Color(i % 5 === 0 ? "#c9ced6" : i % 7 === 0 ? "#d08a3a" : "#f2c230"));
    }
    this.coins.frustumCulled = false; this.jar.add(this.coins);
    this.fallers = new THREE.InstancedMesh(cg, lam({ color: "#f6cf4a" }), 40); this.fallers.frustumCulled = false; this.jar.add(this.fallers);
    this.bills = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshLambertMaterial({ color: "#7fc46a", side: THREE.DoubleSide }), 50); this.bills.frustumCulled = false; this.jar.add(this.bills);
    G.add(this.jar);
  }

  // ======================= CLASS =======================
  buildClass(G: THREE.Group) {
    const O = CLASS, sol = new Solids(), r = rng(21);
    const floorT = textTex(512, 512, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#c9955e" : "#bf8a52"; g.fillRect(0, i * 32, 512, 32); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, i * 32 + 30, 512, 2); } });
    floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(3, 3);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), lam({ map: floorT })); fl.rotation.x = -Math.PI / 2; fl.position.set(O.x, 0.005, -1); fl.receiveShadow = true; G.add(fl);
    this.ground(G, O.x, -20, 200, 200, () => "#8fb850");
    // walls: back (chalkboard), right (posters), left with three windows
    const wallM = lam({ color: "#f2e2b8" });
    const back = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 0.2), wallM); back.position.set(O.x, 2.1, -6.2); back.receiveShadow = true; G.add(back);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, 14), wallM); right.position.set(O.x + 8, 2.1, -1); right.receiveShadow = true; G.add(right);
    for (const [z0, z1] of [[-8, -5.4], [-3.6, -2.4], [-0.6, 0.6], [2.4, 6]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, z1 - z0), wallM); w.position.set(O.x - 8, 2.1, (z0 + z1) / 2); G.add(w); }
    for (const zc of [-4.5, -1.5, 1.5]) { const sill = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 1.8), wallM); sill.position.set(O.x - 8, 0.5, zc); G.add(sill); const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 1.8), wallM); top.position.set(O.x - 8, 3.75, zc); G.add(top); sol.box(0.08, 2.3, 0.08, "#fbf7ee", O.x - 8, 2.15, zc); }
    sol.box(16, 0.3, 0.25, "#8ab8d8", O.x, 0.15, -6.05); // skirting
    // the chalkboard (drawn per frame), the teacher's desk with a globe and apple, a clock, the alphabet, posters, a flag
    this.board = canvasTex(1024, 360);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.9), lam({ map: this.board.tex })); bm.position.set(O.x + 0.6, 2.0, -6.03); G.add(bm);
    sol.box(5.7, 2.2, 0.06, "#8a5a34", O.x + 0.6, 2.0, -6.11); sol.box(5.6, 0.07, 0.18, "#8a5a34", O.x + 0.6, 0.98, -6.0);
    sol.box(1.8, 0.08, 0.8, "#a8784a", O.x + 3.4, 0.82, -4.6); sol.box(1.7, 0.78, 0.7, "#8a5a34", O.x + 3.4, 0.4, -4.6);
    sol.ball(0.08, "#d8392d", O.x + 2.9, 0.92, -4.4, 1); sol.cyl(0.03, 0.04, 0.12, "#6b4a32", O.x + 3.8, 0.92, -4.6, 8);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), lam({ map: textTex(256, 128, (g) => { g.fillStyle = "#2f8fd8"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#5fb04a"; for (const [x, y, a, b] of [[50, 40, 30, 20], [70, 80, 14, 30], [130, 40, 20, 14], [140, 75, 16, 26], [200, 45, 40, 18]]) { g.beginPath(); g.ellipse(x, y, a, b, 0.3, 0, 7); g.fill(); } }) }));
    gl.position.set(O.x + 3.85, 1.15, -4.6); G.add(gl);
    const clk = textTex(256, 256, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = "#2a2a2a"; g.stroke(); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.28; g.fillStyle = "#2a2a2a"; g.fillRect(128 + Math.cos(a) * 96 - 5, 128 + Math.sin(a) * 96 - 5, 10, 10); } });
    const cm = new THREE.Mesh(new THREE.CircleGeometry(0.32, 30), lam({ map: clk })); cm.position.set(O.x - 3.4, 3.4, -6.085); G.add(cm);
    this.clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.01), lam({ color: "#d8392d" })); this.clockHand.geometry.translate(0, 0.1, 0); this.clockHand.position.set(O.x - 3.4, 3.4, -6.06); G.add(this.clockHand);
    const abc = textTex(2048, 128, (g) => { const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; for (let k = 0; k < 26; k++) { g.fillStyle = ["#e94f3a", "#f2c230", "#2fa36b", "#2f78c4", "#e04f9f"][k % 5]; g.fillRect(k * 78.7 + 2, 4, 75, 120); g.fillStyle = "#fff"; g.font = "900 84px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(L[k], k * 78.7 + 40, 68); } });
    const am = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.6), lam({ map: abc })); am.position.set(O.x, 3.6, -6.085); G.add(am);
    const flag = textTex(256, 128, (g) => { g.fillStyle = "#d8392d"; g.fillRect(0, 0, 64, 128); g.fillRect(192, 0, 64, 128); g.fillStyle = "#fff"; g.fillRect(64, 0, 128, 128); g.fillStyle = "#d8392d"; g.beginPath(); const P = [[128, 18], [138, 42], [156, 34], [150, 64], [170, 54], [164, 76], [176, 82], [142, 100], [134, 112], [122, 112], [114, 100], [80, 82], [92, 76], [86, 54], [106, 64], [100, 34], [118, 42]]; P.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); });
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), lam({ map: flag })); fm.position.set(O.x - 4.8, 2.4, -6.085); G.add(fm);
    for (let k = 0; k < 4; k++) { const pt = textTex(256, 320, (g) => { g.fillStyle = ["#fff3c4", "#d8f0ff", "#ffe0e8", "#e0ffd8"][k]; g.fillRect(0, 0, 256, 320); g.fillStyle = ["#f2a02c", "#2f78c4", "#e04f9f", "#2fa36b"][k]; g.beginPath(); g.arc(128, 130, 70, 0, 7); g.fill(); g.fillStyle = "#2a2a2a"; g.font = "900 40px sans-serif"; g.textAlign = "center"; g.fillText(["SUN", "SEA", "ART", "TREE"][k], 128, 270); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), lam({ map: pt })); p.position.set(O.x + 7.88, 2.2, -4 + k * 2.2); p.rotation.y = -Math.PI / 2; G.add(p); }
    // desks: little tables in front of each sitting child, chairs
    for (const [x, z] of [[300.2, -1.2], [298.4, -1.2], [302.0, -1.2], [297.6, 0.8], [299.4, 0.8], [301.2, 0.8], [303.0, 0.8]]) {
      sol.box(1.0, 0.06, 0.55, "#e8c88a", x, 0.62, z + 0.55); for (const [dx, dz] of [[-0.44, 0.32], [0.44, 0.32], [-0.44, 0.78], [0.44, 0.78]]) sol.box(0.05, 0.6, 0.05, "#5d636b", x + dx, 0.3, z + dz);
      sol.box(0.5, 0.05, 0.5, "#e94f3a", x, 0.4, z - 0.15); sol.box(0.5, 0.5, 0.05, "#e94f3a", x, 0.65, z - 0.42);
      sol.box(0.3, 0.02, 0.22, ["#fbf7ee", "#f2c230", "#9fd3ec"][Math.floor(r() * 3)], x + 0.2, 0.66, z + 0.5);
    }
    // outside the windows: a maple and the sky
    const out = new Solids(); out.cyl(0.3, 0.4, 5, "#5a3a26", O.x - 14, 2.5, -2, 8); for (let k = 0; k < 6; k++) out.ball(1.6 + r(), k % 2 ? "#f2a02c" : "#e8542a", O.x - 14 + (r() - 0.5) * 3, 5.5 + r() * 1.5, -2 + (r() - 0.5) * 3, 1, 0.85);
    const om = out.mesh(); shadows(om); G.add(om);
    const s1 = sol.mesh(); shadows(s1); G.add(s1);
    // sunbeams through the windows and dust motes in them
    for (const zc of [-4.5, -1.5, 1.5]) {
      const bg = new THREE.PlaneGeometry(1.8, 6); const b = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      b.position.set(O.x - 5.4, 1.6, zc); b.rotation.set(0, 0, -1.0); b.layers.set(NOINK); G.add(b); this.beams.push(b);
    }
    for (let i = 0; i < 40; i++) { const s = glowSprite("#fff4d0", 0.05 + 0.04 * r()); s.userData = { x: O.x - 6 + r() * 5, y: 0.6 + r() * 2.6, z: -5 + r() * 7, ph: r() * 6 }; G.add(s); this.motes.push(s); }
  }
  drawBoard(t: number) {
    const u = seg(t, T.learned - 0.1, T.walked - 0.2), key = String(Math.round(u * 20));
    if (this.board.key === key) return; this.board.key = key;
    const g = this.board.g;
    g.fillStyle = "#2f5a44"; g.fillRect(0, 0, 1024, 360);
    g.fillStyle = "rgba(255,255,255,0.06)"; for (let i = 0; i < 40; i++) g.fillRect(hrand(i, 1) * 1024, hrand(i, 2) * 360, 60, 6);
    g.strokeStyle = "#f6f4ea"; g.fillStyle = "#f6f4ea"; g.lineWidth = 6; g.lineCap = "round"; g.lineJoin = "round";
    g.font = "700 40px sans-serif"; g.textAlign = "left"; g.fillText("Science: WATER", 330, 52);
    if (u <= 0) { g.font = "700 34px sans-serif"; g.fillText("2 + 3 = 5", 420, 160); g.fillText("cat  hat  bat", 420, 240); this.board.tex.needsUpdate = true; return; }
    // Africa, drawn in chalk
    g.beginPath(); AFRICA.forEach(([lo, la], k) => { const x = 310 + (lo + 17) * 2.8, y = 92 + (38 - la) * 2.7; if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    g.save(); g.setLineDash([600 * u, 2000]); g.stroke(); g.restore();
    // a stick child, a dashed path, a water drop
    const p2 = seg(u, 0.3, 1);
    if (p2 > 0) {
      const x0 = 560, y0 = 270;
      g.beginPath(); g.arc(x0, y0 - 70, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x0, y0 - 56); g.lineTo(x0, y0 - 18); g.moveTo(x0 - 18, y0 - 44); g.lineTo(x0 + 18, y0 - 44); g.moveTo(x0, y0 - 18); g.lineTo(x0 - 14, y0 + 6); g.moveTo(x0, y0 - 18); g.lineTo(x0 + 14, y0 + 6); g.stroke();
      g.save(); g.setLineDash([16, 14]); g.beginPath(); g.moveTo(x0 + 30, y0); g.lineTo(x0 + 30 + 240 * p2, y0); g.stroke(); g.restore();
      if (p2 > 0.8) { const dx = x0 + 310; g.fillStyle = "#9fd8ff"; g.beginPath(); g.moveTo(dx, y0 - 70); g.bezierCurveTo(dx + 34, y0 - 20, dx + 30, y0 + 10, dx, y0 + 10); g.bezierCurveTo(dx - 30, y0 + 10, dx - 34, y0 - 20, dx, y0 - 70); g.fill(); g.fillStyle = "#f6f4ea"; g.font = "700 36px sans-serif"; g.fillText("hours!", x0 + 90, y0 - 40); }
    }
    this.board.tex.needsUpdate = true;
  }

  // ======================= SAV =======================
  buildSav(G: THREE.Group) {
    const O = SAV, sol = new Solids(), r = rng(31);
    this.ground(G, O.x, -40, 300, 260, (x, z) => (Math.abs(z + 2) < 1.6 ? "#e2b98a" : mixC("#d29a5e", "#b9a05a", clamp(0.5 + 0.5 * Math.sin(x * 0.13) * Math.cos(z * 0.11))).getStyle()));
    // acacias: flat umbrella canopies
    for (let i = 0; i < 26; i++) {
      const x = O.x - 120 + r() * 240, z = -8 - r() * 140; if (Math.abs(z + 2) < 6) continue;
      const s = 0.8 + r() * 0.8, h = 4.5 * s;
      sol.cyl(0.14 * s, 0.24 * s, h, "#5a3a26", x, h / 2, z, 6);
      for (const [dx, dz] of [[-0.9, 0], [0.9, 0.3]]) sol.cyl(0.06 * s, 0.1 * s, 1.6 * s, "#5a3a26", x + dx * s * 0.6, h + 0.3, z + dz, 5);
      const cg = new THREE.CylinderGeometry(3.4 * s, 2.6 * s, 0.9 * s, 10); sol.add(cg, i % 2 ? "#7a9a3a" : "#8aa84a", x, h + 0.9 * s, z);
    }
    // termite mounds, rocks, distant hills
    for (let i = 0; i < 8; i++) { const x = O.x - 60 + r() * 120, z = -9 - r() * 40; sol.add(new THREE.ConeGeometry(0.7, 2.2 + r(), 7), "#b8703e", x, 1.2, z); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI + Math.PI, d = 260 + r() * 120; sol.ball(50 + r() * 50, i % 2 ? "#b49a7a" : "#a89a82", O.x + Math.cos(a) * d * 1.4, -20, Math.sin(a) * d * 0.8, 1, 0.4); }
    // far off: the water point they are walking to - a tiny tank and a tree
    sol.cyl(1.2, 1.2, 2.2, "#c9ced6", O.x + 60, 2.9, -8, 12); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sol.box(0.12, 1.8, 0.12, "#5d636b", O.x + 60 + dx * 0.8, 0.9, -8 + dz * 0.8);
    const s1 = sol.mesh(); shadows(s1); G.add(s1);
    // dry grass tufts (instanced, swaying)
    this.grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.45, 4), lam({ color: "#e2c46a" }), 2400);
    for (let i = 0; i < 2400; i++) { let x, z; do { x = O.x - 40 + r() * 90; z = 3 - r() * 47; } while (Math.abs(z + 2) < 1.7); this.grassAt.push({ x, z, s: 0.6 + r() * 0.7, r: r() * 6 }); this.grass.setColorAt(i, new THREE.Color(["#d8c47a", "#c9b46a", "#bfae62", "#e2d29a"][i % 4])); }
    this.grass.castShadow = true; this.grass.frustumCulled = false; G.add(this.grass);
    for (let i = 0; i < 18; i++) { const s = glowSprite("#e8c8a0", 0.6); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; G.add(s); this.dust.push(s); }
  }

  // ======================= SCHOOL =======================
  buildSchool(G: THREE.Group) {
    const O = SCHOOL, sol = new Solids(), r = rng(41);
    this.ground(G, O.x, -40, 300, 260, (x, z) => (Math.hypot(x - PUMP.x, z - PUMP.z) < 6 ? "#c87a46" : mixC("#c8763e", "#7fa84a", clamp(0.5 + 0.5 * Math.sin(x * 0.17) * Math.cos(z * 0.13))).getStyle()));
    // the school block: brick-red lower walls, cream upper, a corrugated roof, blue doors and windows, a sign
    const bx = O.x, bz = -13;
    sol.box(22, 1.4, 6, "#b8502e", bx, 0.7, bz); sol.box(22, 1.8, 6, "#f2e2b8", bx, 2.3, bz);
    const roof = new THREE.BoxGeometry(23.4, 0.2, 7.6); roof.rotateX(-0.12); sol.add(roof, "#a9b0b8", bx, 3.5, bz + 0.1);
    for (let k = -4; k <= 4; k++) { if (k === 0) { sol.box(1.4, 2.4, 0.1, "#2f78c4", bx, 1.2, bz + 3.02); continue; } sol.box(1.3, 1.1, 0.1, "#2f78c4", bx + k * 2.4, 2.0, bz + 3.02); sol.box(1.5, 0.08, 0.14, "#fbf7ee", bx + k * 2.4, 1.42, bz + 3.04); }
    for (const sx of [-6, 6]) sol.box(0.14, 2.6, 0.14, "#6b4a32", bx + sx * 0.5 - 2, 1.3, bz + 5.2);
    const sign = textTex(1024, 256, (g) => { g.fillStyle = "#2f78c4"; rr(g, 6, 6, 1012, 244, 30); g.fill(); g.lineWidth = 10; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#fff"; g.font = "900 110px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PRIMARY SCHOOL", 512, 134); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), lam({ map: sign })); sm.position.set(bx - 2, 2.7, bz + 5.28); G.add(sm);
    // mango trees, a flagpole, banana plants, the hills
    for (const [x, z, s] of [[O.x - 14, -6, 1.2], [O.x + 15, -7, 1.1], [O.x - 24, -18, 1.3], [O.x + 26, -20, 1.2], [O.x - 9, 10, 1.0], [O.x + 11, 12, 1.1]]) {
      sol.cyl(0.3 * s, 0.45 * s, 3.4 * s, "#5a3a26", x, 1.7 * s, z, 8);
      for (let k = 0; k < 7; k++) sol.ball((1.6 + r() * 0.9) * s, k % 2 ? "#2f7a2e" : "#3f8a3a", x + (r() - 0.5) * 3.4 * s, (4.4 + r() * 1.6) * s, z + (r() - 0.5) * 3 * s, 1, 0.85);
    }
    for (let i = 0; i < 10; i++) { const x = O.x - 30 + r() * 60, z = -22 - r() * 10; for (let k = 0; k < 5; k++) { const g = new THREE.ConeGeometry(0.4, 2.2, 3); g.rotateZ(0.9); g.rotateY(k * 1.25); g.translate(0.6 * Math.cos(k * 1.25), 0, -0.6 * Math.sin(k * 1.25)); sol.add(g, "#4fa83a", x, 2.4, z); } sol.cyl(0.12, 0.16, 2.2, "#7a9a3a", x, 1.1, z, 6); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI + Math.PI, d = 240 + r() * 120; sol.ball(60 + r() * 50, i % 2 ? "#5f8f4a" : "#6f9a52", O.x + Math.cos(a) * d * 1.4, -24, Math.sin(a) * d * 0.8, 1, 0.45); }
    // the well: a round concrete apron, a drain channel, the hand pump
    sol.cyl(2.2, 2.3, 0.22, "#d2ccc0", PUMP.x, 0.11, PUMP.z, 32); sol.box(0.5, 0.12, 3, "#c9c2b6", PUMP.x + 1.4, 0.06, PUMP.z + 2.2);
    sol.cyl(0.16, 0.2, 1.1, "#2f6aa8", PUMP.x, 0.77, PUMP.z, 14); sol.cyl(0.22, 0.22, 0.12, "#2f6aa8", PUMP.x, 1.36, PUMP.z, 14);
    const sp = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8); sp.rotateX(Math.PI / 2 - 0.25); sol.add(sp, "#2f6aa8", PUMP.x, 1.1, PUMP.z + 0.32);
    // posts for the ribbon
    for (const dx of [-1.6, 1.6]) { sol.cyl(0.05, 0.05, 1.1, "#fbf7ee", PUMP.x + dx, 0.55, PUMP.z + 1.8, 8); sol.ball(0.08, "#f2c230", PUMP.x + dx, 1.12, PUMP.z + 1.8, 1); }
    const s1 = sol.mesh(); shadows(s1); G.add(s1);
    // the pump handle (pumps once the well opens)
    this.lever = new THREE.Group(); this.lever.position.set(PUMP.x, 1.42, PUMP.z - 0.05);
    const lv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.3), lam({ color: "#2f6aa8" })); lv.position.z = -0.55; this.lever.add(lv);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lam({ color: "#e94f3a" })); kn.position.z = -1.2; this.lever.add(kn);
    shadows(this.lever); G.add(this.lever);
    // water: the stream from the spout, a yellow jerrycan under it, droplets, a shining puddle
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.85, 10), new THREE.MeshLambertMaterial({ color: "#7fd4ff", transparent: true, opacity: 0.85 }));
    this.stream.position.set(PUMP.x, 0.75, PUMP.z + 0.56); G.add(this.stream);
    this.can = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.22), lam({ color: "#f2c230" })); this.can.position.set(PUMP.x, 0.44, PUMP.z + 0.6); shadows(this.can); G.add(this.can);
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshLambertMaterial({ color: "#b8e8ff" }), 120); this.drops.frustumCulled = false; G.add(this.drops);
    this.puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 30), new THREE.MeshLambertMaterial({ color: "#8fd8ff", transparent: true, opacity: 0.6 })); this.puddle.rotation.x = -Math.PI / 2; this.puddle.position.set(PUMP.x + 0.4, 0.235, PUMP.z + 0.9); G.add(this.puddle);
    // the ribbon (two halves that fall apart when it is cut)
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(1.6, 0.12); g.translate(-s * 0.8, 0, 0); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: "#e8322a", side: THREE.DoubleSide })); m.position.set(PUMP.x + s * 1.6, 1.05, PUMP.z + 1.8); G.add(m); this.ribbon.push(m); }
    // bunting from the school roof to the mango trees
    for (const [x0, x1, z0, z1] of [[O.x - 11, O.x - 14, -10, -6], [O.x + 11, O.x + 15, -10, -7], [O.x - 9, O.x + 9, -9.8, -9.8]]) {
      const bg = new THREE.Group(), n = 14;
      for (let k = 0; k <= n; k++) {
        const u = k / n, x = lerp(x0, x1, u), z = lerp(z0, z1, u), y = 3.6 - Math.sin(u * Math.PI) * 0.7;
        const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.36, 0], 3)); fg.computeVertexNormals();
        const f = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: ["#e94f3a", "#f2c230", "#2fa36b", "#2f78c4", "#e04f9f"][k % 5], side: THREE.DoubleSide })); f.position.set(x, y, z); f.rotation.y = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2; bg.add(f);
      }
      G.add(bg); this.bunting.push(bg);
    }
  }

  // ======================= MAP =======================
  buildMap(G: THREE.Group) {
    const O = MAP;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({ color: "#2b3fc4" })); fl.rotation.x = -Math.PI / 2; fl.position.set(O.x, -0.3, O.z); fl.receiveShadow = true; G.add(fl);
    this.mapT = canvasTex(2048, 1876);
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(MW, MD), lam({ map: this.mapT.tex })); mm.rotation.x = -Math.PI / 2; mm.position.set(O.x, 0.01, O.z); mm.receiveShadow = true; G.add(mm);
    const fr = lam({ color: "#13b0b8" });
    for (const [w, d, x, z] of [[MW + 0.6, 0.3, 0, -MD / 2 - 0.15], [MW + 0.6, 0.3, 0, MD / 2 + 0.15], [0.3, MD, -MW / 2 - 0.15, 0], [0.3, MD, MW / 2 + 0.15, 0]] as const) G.add(box(w, 0.3, d, fr, O.x + x, 0.0, O.z + z));
    DROPS.forEach((d, i) => {
      const [x, z] = mapXZ(d.lon, d.lat), g = new THREE.Group(), s = i === 0 ? 1.9 : 1.4;
      const m = lam({ color: "#2fa8ff" });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 18, 12), m); ball.position.y = 0.32 * s; g.add(ball);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26 * s, 0.5 * s, 18), m); tip.position.y = 0.78 * s; g.add(tip);
      const hi = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hi.position.set(-0.12 * s, 0.45 * s, 0.22 * s); g.add(hi);
      const halo = glowSprite("#9fe0ff", 2.2 * s); halo.position.y = 0.4 * s; g.add(halo);
      shadows(g); g.position.set(x, 0, z); G.add(g);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40), new THREE.MeshBasicMaterial({ color: "#bff0ff", transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.05, z); ring.layers.set(NOINK); G.add(ring);
      this.mapDrops.push({ g, ring, t0: i === 0 ? T.that - 0.05 : T.projects - 0.1 + (i - 1) * ((T.countries + 0.3 - T.projects) / (DROPS.length - 1)) });
    });
    for (let i = 0; i < 6; i++) { const c = glowSprite("#ffffff", 7 + hrand(i, 1) * 5); (c.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; (c.material as THREE.SpriteMaterial).opacity = 0.55; c.userData = { x: O.x - 14 + hrand(i, 2) * 28, z: O.z - 12 + hrand(i, 3) * 24, ph: hrand(i, 4) }; G.add(c); this.clouds.push(c); }
  }
  drawMap(t: number) {
    const lit = this.mapDrops.filter((d) => t > d.t0 + 0.2).length, key = String(lit) + (t > T.uganda ? "u" : "");
    if (this.mapT.key === key) return; this.mapT.key = key;
    const g = this.mapT.g, W = 2048, H = 1876, px = (lo: number, la: number) => [(lo - LON0) / 85 * W, (LAT1 - la) / 78 * H];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5fb8ec"); gr.addColorStop(1, "#3a8fd8"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 4; for (let k = 1; k < 8; k++) { g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, k * 240 + 14 * Math.sin(x * 0.01 + k)); g.stroke(); }
    const land = (P: [number, number][], fill: string) => { g.beginPath(); P.forEach(([lo, la], k) => { const [x, y] = px(lo, la); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 10; g.strokeStyle = "#1f3b57"; g.stroke(); };
    land(EUROPE, "#d9d0b0"); land(ARABIA, "#e8d29a"); land(AFRICA, "#f2dca0"); land(MADAG, "#f2dca0");
    // the Sahara and the green belt
    g.save(); g.beginPath(); AFRICA.forEach(([lo, la], k) => { const [x, y] = px(lo, la); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.clip();
    const [, ys] = px(0, 12), [, ye] = px(0, -18); const gg = g.createLinearGradient(0, ys - 200, 0, ye); gg.addColorStop(0, "rgba(120,180,90,0)"); gg.addColorStop(0.3, "rgba(120,180,90,0.7)"); gg.addColorStop(1, "rgba(150,190,100,0.5)"); g.fillStyle = gg; g.fillRect(0, ys - 200, W, ye - ys + 200);
    // each lit country glows blue-green around its drop
    this.mapDrops.forEach((d, i) => { if (t <= d.t0 + 0.2) return; const [x, y] = px(DROPS[i].lon, DROPS[i].lat); const rg = g.createRadialGradient(x, y, 10, x, y, i === 0 ? 220 : 150); rg.addColorStop(0, "rgba(80,210,255,0.85)"); rg.addColorStop(1, "rgba(80,210,255,0)"); g.fillStyle = rg; g.fillRect(x - 230, y - 230, 460, 460); });
    g.restore();
    land(LAKE_V, "#5fb8ec");
    g.textAlign = "center"; g.textBaseline = "middle";
    this.mapDrops.forEach((d, i) => {
      if (t <= d.t0 + 0.2) return; const [x, y] = px(DROPS[i].lon, DROPS[i].lat);
      g.font = `900 ${i === 0 ? 64 : 40}px sans-serif`; const w = g.measureText(DROPS[i].name).width + 30;
      g.fillStyle = "rgba(255,255,255,0.92)"; rr(g, x - w / 2, y + (i === 0 ? 70 : 46), w, i === 0 ? 76 : 52, 26); g.fill();
      g.fillStyle = i === 0 ? "#e8322a" : "#1f3b57"; g.fillText(DROPS[i].name, x, y + (i === 0 ? 110 : 73));
    });
    g.fillStyle = "#1f3b57"; g.font = "900 110px sans-serif"; g.fillText("AFRICA", px(18, 22)[0], px(18, 22)[1]);
    this.mapT.tex.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = set ?? "home", mood = setMood(S, t), A = MOODS[mood];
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
    scene.background = S === "map" ? untone("#2b3fc4") : null;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    if (S === "home") {
      this.crowns.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(t * 1.1 + i); c.rotation.x = 0.03 * Math.sin(t * 0.8 + i * 2); });
      this.swing.rotation.x = 0.22 * Math.sin(t * 1.6); this.swing.rotation.z = 0.06 * Math.sin(t * 1.1);
      for (let i = 0; i < 260; i++) {
        const per = 5 + hrand(i, 1) * 4, u = ((t + hrand(i, 2) * per) % per) / per;
        const x = (hrand(i, 3) - 0.5) * 22 + 1.5 * Math.sin(t * 1.3 + i), z = -10 + hrand(i, 4) * 8, y = 7 * (1 - u) + 0.05;
        e.set(t * (2 + hrand(i, 5) * 3) + i, t * 1.7 + i, Math.sin(t * 3 + i) * 1.2);
        this.leaves.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e), s3.set(1.3, 1, 1)));
      }
      this.leaves.instanceMatrix.needsUpdate = true;
      this.updateJar(t);
    }
    if (S === "class") {
      this.drawBoard(t);
      this.clockHand.rotation.z = -t * 0.8;
      this.motes.forEach((s) => { const d = s.userData; s.position.set(d.x + 0.2 * Math.sin(t * 0.5 + d.ph), d.y + 0.15 * Math.sin(t * 0.7 + d.ph * 2), d.z); (s.material as THREE.SpriteMaterial).opacity = 0.4 + 0.4 * Math.sin(t * 2 + d.ph * 3); });
      this.beams.forEach((b, i) => ((b.material as THREE.MeshBasicMaterial).opacity = 0.13 + 0.03 * Math.sin(t * 1.3 + i)));
    }
    if (S === "sav") {
      this.grassAt.forEach((g, i) => { e.set(0.12 * Math.sin(t * 2 + g.x * 0.3), g.r, 0.12 * Math.cos(t * 1.7 + g.z * 0.3)); this.grass.setMatrixAt(i, m4.compose(v.set(g.x, groundAt(g.x, g.z) + 0.3 * g.s, g.z), q.setFromEuler(e), s3.set(g.s, g.s, g.s))); });
      this.grass.instanceMatrix.needsUpdate = true;
      this.dust.forEach((s, i) => {
        const k = i % 6, x = 593 + k * 2.1 + (t - T.walked) * 1.25 + (k % 2) * 0.5, z = -2 + (k % 3) * 0.9 - 0.9, u = ((t * 1.3 + i * 0.37) % 1);
        s.position.set(x - u * 0.8, groundAt(x, z) + 0.1 + u * 0.4, z + 0.1); s.scale.setScalar(0.3 + u * 0.9); (s.material as THREE.SpriteMaterial).opacity = 0.45 * (1 - u);
      });
    }
    if (S === "school") {
      const on = t > T.opened - 0.05, cut = seg(t, T.opened - 0.1, T.opened + 0.4);
      this.lever.rotation.x = on ? 0.35 * Math.sin(t * 7) : 0.3;
      this.stream.visible = on; this.stream.scale.set(1 + 0.15 * Math.sin(t * 30), 1, 1 + 0.15 * Math.cos(t * 27));
      this.can.position.y = 0.46 + 0.02 * Math.sin(t * 20) * (on ? 1 : 0);
      (this.puddle.material as THREE.MeshLambertMaterial).opacity = on ? 0.35 + 0.25 * ease(seg(t, T.opened, T.opened + 1.5)) : 0;
      this.puddle.scale.setScalar(0.4 + 0.8 * ease(seg(t, T.opened, T.opened + 2.5)));
      for (let i = 0; i < 120; i++) {
        const u = ((t * 1.8 + hrand(i, 1)) % 1), a = hrand(i, 2) * 6.28, sp = 0.6 + hrand(i, 3) * 1.4;
        const x = PUMP.x + Math.cos(a) * sp * u * 0.6, z = PUMP.z + 0.62 + Math.sin(a) * sp * u * 0.6, y = 0.62 + 1.6 * u - 3.2 * u * u;
        this.drops.setMatrixAt(i, m4.compose(v.set(x, Math.max(0.24, y), z), q, s3.setScalar(on && y > 0.2 ? 1 : 0)));
      }
      this.drops.instanceMatrix.needsUpdate = true;
      this.ribbon.forEach((m, k) => { const s = k ? 1 : -1; m.rotation.z = s * 1.3 * eout(cut); m.position.y = 1.05 - 0.05 * cut; });
      this.bunting.forEach((b, i) => b.children.forEach((f, k) => (f.rotation.x = 0.35 * Math.sin(t * 3 + k * 0.7 + i))));
    }
    if (S === "map") {
      this.drawMap(t);
      this.mapDrops.forEach((d, i) => {
        const u = t - d.t0; d.g.visible = u > 0;
        if (u > 0) { const fall = Math.max(0, 1 - u / 0.35); d.g.position.y = fall * fall * 6; d.g.scale.setScalar(Math.max(0.01, back(seg(u, 0.3, 0.6)) * (1 + 0.06 * Math.sin(t * 4 + i)))); d.g.rotation.y = t * 1.2; }
        const ru = (u - 0.35) % 1.4; d.ring.visible = u > 0.35; d.ring.scale.setScalar(0.3 + ru * 1.8 * (i === 0 ? 1.6 : 1)); (d.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - ru / 1.4));
      });
      this.clouds.forEach((c) => { const d = c.userData; c.position.set(d.x + ((t * 0.9 + d.ph * 30) % 40) - 20, 6, d.z); });
    }
    // birds: crows over the yard, vultures circling the savanna, swallows at the school
    this.birds.forEach((b, i) => {
      const ox = S === "home" ? 0 : S === "sav" ? 600 : S === "school" ? 900 : 300;
      b.visible = S !== "map" && S !== "class";
      const a = t * (0.35 + i * 0.03) + i * 1.3, R = 8 + i * 3;
      b.position.set(ox + Math.cos(a) * R, (S === "sav" ? 22 : 11) + i * 1.2 + Math.sin(t + i), -14 + Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 9 + i) * (S === "sav" ? 0.15 : 0.5);
      b.children.forEach((w) => (w.rotation.z = w.name === "l" ? f : -f));
    });
  }
  updateJar(t: number) {
    const fill = jarFill(t), big = 1 + 0.45 * ease(seg(t, T.people, T.helped + 0.3));
    this.jar.scale.setScalar(big * 1.7);
    const n = Math.min(this.coinM.length, Math.floor(fill * this.coinM.length)), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    if (n !== this.jarKey) { this.jarKey = n; for (let i = 0; i < this.coinM.length; i++) this.coins.setMatrixAt(i, i < n ? this.coinM[i] : zero); this.coins.instanceMatrix.needsUpdate = true; }
    // coins dropping in while he works and when people give
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    const busy = (t > T.extra && t < T.then) || (t > T.people && t < T.in99);
    for (let i = 0; i < 40; i++) {
      const per = t > T.people ? 0.45 : 0.8, u = ((t + i * per / 40 * 3) % per) / per;
      const y = 0.9 * (1 - u * u) + 0.42 * fill * 0.9 + 0.03;
      e.set(t * 8 + i, 0, t * 5 + i);
      this.fallers.setMatrixAt(i, m4.compose(v.set(0.05 * Math.sin(i * 2.3), y, 0.05 * Math.cos(i * 1.7)), q.setFromEuler(e), s3.setScalar(busy && (i < 6 || t > T.people) ? 1 : 0)));
    }
    this.fallers.instanceMatrix.needsUpdate = true;
    const billsOn = t > T.people + 0.2 && t < T.in99;
    for (let i = 0; i < 50; i++) {
      const u = ((t * 0.6 + hrand(i, 1)) % 1), y = 1.4 * (1 - u) + 0.3;
      e.set(Math.sin(t * 4 + i) * 1.2, t * 2 + i, Math.cos(t * 3 + i));
      this.bills.setMatrixAt(i, m4.compose(v.set((hrand(i, 2) - 0.5) * 0.9 * (1 - u) + 0.1 * Math.sin(t * 3 + i), y, (hrand(i, 3) - 0.5) * 0.6 * (1 - u)), q.setFromEuler(e), s3.setScalar(billsOn ? 1 : 0)));
    }
    this.bills.instanceMatrix.needsUpdate = true;
  }
}

export { ease, lerp, deg, eout };
