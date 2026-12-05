// The two sets of THE MAN WHO GREW A FOREST, each in its own corner of the world (only the one in shot is shown):
//  ISLAND - a sandbar in the Brahmaputra: bare dunes in 1979 (the dead snakes), saplings spreading over it while he
//           plants, then a jungle of bamboo and broad trees from shore to shore with a meadow for the animals; the wide
//           river all round, far banks, other sandbars, a country boat, egrets
//  STUDIO - Dr. Did You Know's blue cyclorama: the map board (India, Assam, the Brahmaputra, a pin on Majuli)
// A shadow-casting sun per mood (it races round the sky during the time-lapse), a sky dome. Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import {
  T, STUDIO, MAPB, LX, LZ, J0, CLR, DR0, inMeadow, islandE, groundY, treeSize, moodAt, setMood,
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
const BW = 5, BH = 5.6, CW = 1024, CH = Math.round((CW * BH) / BW);
const pIndia = (lon: number, lat: number) => [70 + (lon - 67.5) * 29, 150 + (37.5 - lat) * 31.25];
const pRoute = (lon: number, lat: number) => [32 + (lon - 28) * 13.3, 150 + (62 - lat) * 16.3];
/** where a (canvas px) point of the board sits on the board in board-local metres */
const boardXY = (px: number, py: number) => new THREE.Vector2((px / CW - 0.5) * BW, (0.5 - py / CH) * BH);
const poly = (g: CanvasRenderingContext2D, pts: [number, number][], f: (lon: number, lat: number) => number[]) => { g.beginPath(); pts.forEach(([lo, la]) => { const [x, y] = f(lo, la); g.lineTo(x, y); }); g.closePath(); };
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number };

const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

type CanvasTex = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
const canvasTex = (w: number, h: number): CanvasTex => { const [cv, g] = canvas(w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, g, tex: t, key: "" }; };
const basic = (map: THREE.Texture, o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, ...o });

// ---------------- maps ----------------
// rough outlines (lon, lat): India (incl. J&K and Ladakh), Assam, the Brahmaputra
const INDIA: [number, number][] = [[73.9, 36.8], [75.5, 36.9], [77.8, 35.6], [79.3, 34.0], [78.8, 32.6], [79.2, 31.3], [80.6, 30.4], [80.1, 28.8], [81.6, 27.9], [83.3, 27.4], [84.6, 27.3], [86.0, 26.6], [88.1, 26.4],
  [88.2, 27.1], [88.8, 27.3], [88.9, 26.9], [89.8, 26.7], [91.5, 26.8], [92.1, 26.9], [92.0, 27.5], [93.8, 28.8], [95.4, 29.0], [96.5, 28.5], [97.3, 28.1], [96.9, 27.3], [95.6, 26.9], [95.0, 26.0], [94.6, 25.2],
  [94.2, 23.9], [93.3, 23.1], [93.2, 22.0], [92.6, 22.0], [92.4, 23.5], [91.8, 23.0], [91.4, 24.0], [92.1, 24.4], [92.4, 24.9], [91.8, 25.2], [90.0, 25.2], [89.8, 25.9], [89.0, 25.9], [88.6, 26.2],
  [88.1, 25.5], [88.6, 24.3], [88.7, 23.2], [88.9, 22.0], [89.0, 21.7], [88.0, 21.6], [87.0, 21.4], [86.5, 20.2], [85.0, 19.3], [84.0, 18.3], [82.3, 17.0], [81.2, 16.2], [80.3, 15.7], [80.2, 13.5],
  [79.9, 12.0], [79.8, 10.3], [79.2, 9.2], [78.2, 8.9], [77.5, 8.1], [76.5, 8.9], [76.2, 10.0], [75.5, 11.8], [74.8, 13.0], [74.1, 14.8], [73.4, 16.5], [72.9, 18.8], [72.8, 20.7], [72.6, 21.4], [72.2, 21.2],
  [71.0, 20.8], [70.0, 21.0], [69.0, 22.3], [70.0, 22.8], [68.6, 23.6], [68.2, 23.7], [69.5, 24.3], [71.0, 24.4], [70.6, 25.7], [70.1, 26.4], [69.5, 27.0], [70.4, 28.0], [71.9, 27.9], [72.9, 29.0],
  [73.4, 29.9], [74.5, 31.0], [74.6, 31.9], [75.3, 32.3], [74.6, 32.8], [74.2, 33.4], [73.9, 34.4], [73.9, 35.4], [74.3, 35.9]];
const ASSAM: [number, number][] = [[89.7, 26.05], [89.9, 26.7], [91.5, 26.85], [92.1, 26.95], [93.0, 27.0], [94.2, 27.45], [95.3, 27.85], [96.0, 27.95], [95.7, 27.2],
  [94.9, 26.55], [94.25, 26.0], [93.5, 25.85], [93.35, 25.05], [92.8, 24.25], [92.35, 24.6], [92.2, 25.05], [91.0, 25.55], [90.0, 25.75]];
const BRAHMA: [number, number][] = [[96.0, 27.85], [95.3, 27.6], [94.6, 27.25], [94.15, 26.95], [93.6, 26.75], [93.0, 26.62], [92.1, 26.6], [91.4, 26.25], [90.6, 26.2], [90.0, 26.1], [89.85, 25.6], [89.75, 25.0]];
const MAJULI = [94.2, 26.95];

// ---------------- moods ----------------
const MOODS: Record<Mood, MoodP> = {
  hot: { top: "#3f86d8", hor: "#f8e4b8", fog: "#f2dfb6", sun: [-0.42, 0.78, -0.46], sunCol: "#fff0d2", lit: [1.74, 1.54, 1.2], shade: [0.52, 0.5, 0.72], lift: [0.05, 0.05, 0.12], sat: 1.1, char: [1.0, 0.95, 0.88], glow: 0.45, near: 260, far: 2400 },
  studio: { top: "#1d27a0", hor: "#2b3fc4", fog: "#2b3fc4", sun: [-0.35, 0.78, 0.55], sunCol: "#ffffff", lit: [1.55, 1.53, 1.52], shade: [0.55, 0.6, 0.98], lift: [0.04, 0.05, 0.16], sat: 1.06, char: [1.0, 0.98, 1.0], glow: 0, near: 600, far: 3000 },
  forest: { top: "#4a90dc", hor: "#e4efd8", fog: "#dfe9d2", sun: [-0.5, 0.72, -0.48], sunCol: "#fff4dc", lit: [1.62, 1.55, 1.3], shade: [0.46, 0.56, 0.62], lift: [0.04, 0.06, 0.08], sat: 1.14, char: [1.0, 0.97, 0.92], glow: 0.35, near: 260, far: 2400 },
};

// ---------------- the forest's plan ----------------
/** spread rank 0..1 of a spot: the near-J0 saplings first, then outwards (a little wobble so the front isn't a circle) */
const MAXD = Math.hypot(LX + Math.abs(J0.x), LZ + Math.abs(J0.z));
const rankAt = (x: number, z: number) => clamp(Math.hypot(x - J0.x, (z - J0.z) * 1.6) / MAXD + 0.05 * Math.sin(x * 0.13 + z * 0.07) + 0.04 * Math.sin(z * 0.21 - x * 0.05), 0.02, 1);
/** when the tree at rank r goes in: the first half spreads while he plants for decades, the rest sprouts at "Today" */
const plantAt = (r: number) => (r < 0.55 ? T.more + (T.today - 0.3 - T.more) * Math.pow(r / 0.55, 0.9) : T.today + 0.1 + ((r - 0.55) / 0.45) * 1.2);

type TreeRec = { x: number; z: number; y: number; tp: number; q: number; hook: boolean; snap: number };
type Part = { tree: number; m: THREE.Matrix4 };

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { island: new THREE.Group(), studio: new THREE.Group() };
  // island
  water!: THREE.Mesh; ground!: THREE.Mesh; groundKey = ""; groundBase!: Float32Array; groundRank!: Float32Array; groundMeadow!: Float32Array;
  trees: TreeRec[] = []; parts: { mesh: THREE.InstancedMesh; list: Part[] }[] = [];
  snakes!: THREE.Group; medal!: THREE.Group; boat!: THREE.Group; birds: THREE.Group[] = []; egrets: THREE.Group[] = [];
  // studio
  board!: CanvasTex; pin!: THREE.Group; mapG!: THREE.Group; label!: CanvasTex; labelMesh!: THREE.Mesh; sparkles: THREE.Sprite[] = [];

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
          vec2 q = vec2(atan(vP.z, vP.x) * 3.0 + time * 0.004, e * 9.0);
          float cl = smoothstep(0.55, 0.8, n2(q * 2.0) * 0.65 + n2(q * 5.0) * 0.35) * smoothstep(0.03, 0.12, e) * (1.0 - smoothstep(0.35, 0.6, e));
          c = mix(c, vec3(1.0, 0.99, 0.97) * (0.9 + 0.2 * e), cl * 0.8 * glow / 0.4 * step(0.01, glow));
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.buildIsland(this.sets.island);
    this.buildStudio(this.sets.studio);
  }

  // ======================= ISLAND =======================
  buildIsland(G: THREE.Group) {
    const r = rng(41);
    // ---- the sandbar: dunes, wet sand at the waterline; greens as the forest grows (recoloured per frame) ----
    const tg = new THREE.PlaneGeometry(200, 110, 240, 132); tg.rotateX(-Math.PI / 2);
    const tp = tg.attributes.position as THREE.BufferAttribute, n = tp.count;
    this.groundBase = new Float32Array(n * 3); this.groundRank = new Float32Array(n); this.groundMeadow = new Float32Array(n);
    const sand = new THREE.Color("#ecd6a2"), sand2 = new THREE.Color("#dcc08a"), wet = new THREE.Color("#b49a70"), bed = new THREE.Color("#8a7a5e");
    for (let i = 0; i < n; i++) {
      const x = tp.getX(i), z = tp.getZ(i), y = groundY(x, z);
      tp.setY(i, y);
      const c = y < -0.05 ? bed.clone().lerp(wet, clamp((y + 1.2) / 1.15)) : y < 0.18 ? wet.clone().lerp(sand2, seg(y, -0.05, 0.18)) : sand2.clone().lerp(sand, 0.55 + 0.45 * Math.sin(x * 0.31) * Math.sin(z * 0.23 + 1));
      this.groundBase.set([c.r, c.g, c.b], i * 3);
      this.groundRank[i] = y > 0.1 ? rankAt(x, z) : 2;
      this.groundMeadow[i] = inMeadow(x, z, -1.5) ? 1 : 0;
    }
    tg.setAttribute("color", new THREE.BufferAttribute(this.groundBase.slice(), 3)); tg.computeVertexNormals();
    const gt = groundTex(); gt.repeat.set(200 / 10, 110 / 10);
    this.ground = new THREE.Mesh(tg, lam({ map: gt, vertexColors: true })); this.ground.receiveShadow = true; G.add(this.ground);
    // ---- the river: wide, silty, flowing west; ripples drift ----
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.ShaderMaterial({
      fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { base: { value: new THREE.Color("#7d958f") }, sky: { value: new THREE.Color("#bcd6e6") }, rip: { value: null }, off: { value: new THREE.Vector2() } }]),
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
          float r1 = texture2D(rip, vW.xz / vec2(11.0, 7.0) + off).r, r2 = texture2D(rip, vW.xz / vec2(6.3, 4.1) + vec2(off.x * 0.6, 0.37)).r;
          float rr = 0.5 * (r1 + r2);
          vec3 c = mix(base, sky, 0.2 + 0.6 * fr) * (0.74 + 0.36 * rr) + vec3(1.0, 0.95, 0.85) * smoothstep(0.94, 1.0, rr) * 0.35;
          gl_FragColor = vec4(c, 1.0);
          #include <fog_fragment>
        }`,
    }));
    (this.water.material as THREE.ShaderMaterial).uniforms.rip.value = waterTex();
    this.water.layers.set(NOINK); this.water.rotation.x = -Math.PI / 2; this.water.position.y = 0; G.add(this.water);
    // ---- far banks, other sandbars, hills ----
    const sol = new Solids();
    for (const s of [-1, 1]) {
      const z0 = s * 330;
      sol.box(3000, 2, 400, "#8fa45e", 0, -0.2, z0 + s * 200);
      for (let i = 0; i < 260; i++) { const x = -1400 + r() * 2800, z = z0 + s * (4 + r() * 60), h = 6 + r() * 10; sol.ball(h * 0.55, i % 3 ? "#4f7f35" : "#3f6f2e", x, 0.6 + h * 0.45, z, 1, 0.9); }
      for (let i = 0; i < 14; i++) sol.ball(90 + r() * 60, "#7f9a6a", -1400 + i * 220 + r() * 60, -40, z0 + s * (260 + r() * 120), 2, 0.4);
    }
    const bars = new THREE.Group();
    for (const [x, z, a, b] of [[-260, -90, 60, 14], [210, 120, 80, 18], [380, -160, 50, 10], [-420, 170, 90, 16], [600, 40, 70, 12]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#e4cc96" })); m.scale.set(a, 0.6, b); m.position.set(x, -0.25, z); bars.add(m);
    }
    G.add(bars);
    const banks = sol.mesh(); shadows(banks); G.add(banks);
    // ---- the forest: every tree is a set of instanced parts scaled about its base by its growth ----
    this.buildForest(G, r);
    // ---- the dead snakes on the hot sand (1979) ----
    this.snakes = new THREE.Group();
    const snakeTex = (a: string, b: string) => textTex(256, 32, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 32); g.fillStyle = b; for (let k = 0; k < 256; k += 22) g.fillRect(k, 0, 8, 32); });
    for (const [x, z, ang, ca, cb, len] of [[J0.x - 0.5, J0.z - 1.9, 0.3, "#6a9a3a", "#3f6a22", 1.7], [J0.x + 1.0, J0.z - 1.3, -0.5, "#c9a43a", "#5a4320", 1.4], [J0.x - 1.6, J0.z - 0.9, 1.9, "#8a6a4a", "#4a3a2a", 1.5]] as const) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 16; k++) { const u = k / 16, lx = (u - 0.5) * len, lz = Math.sin(u * 9 + x) * 0.16 * (1 - 0.5 * u); pts.push(new THREE.Vector3(x + lx * Math.cos(ang) - lz * Math.sin(ang), 0, z + lx * Math.sin(ang) + lz * Math.cos(ang))); }
      pts.forEach((p) => (p.y = groundY(p.x, p.z) + 0.045));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.05, 8), lam({ map: snakeTex(ca, cb) }));
      const head = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), lam({ color: ca })); head.scale.set(0.11, 0.06, 0.08);
      const hd = pts[16].clone().sub(pts[15]).normalize(); head.position.copy(pts[16]).addScaledVector(hd, 0.05); head.rotation.y = Math.atan2(-hd.z, hd.x);
      shadows(tube); this.snakes.add(tube, head);
    }
    G.add(this.snakes);
    // ---- the Padma Shri: a bronze medal with a lotus on its ribbon ----
    this.medal = new THREE.Group();
    const face = textTex(256, 256, (g) => {
      const gr = g.createRadialGradient(110, 100, 10, 128, 128, 128); gr.addColorStop(0, "#f6d27a"); gr.addColorStop(1, "#b07a2a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "#7a4f14"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
      g.fillStyle = "#fbf3e0"; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; g.save(); g.translate(128, 150); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -46, 15, 46, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = "#3f8a3a"; g.fillRect(70, 160, 116, 12);
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 40), [lam({ color: "#b8862e" }), lam({ map: face }), lam({ map: face })]);
    disc.rotation.x = Math.PI / 2; disc.name = "disc";
    const rib = new THREE.Group(); rib.name = "rib";
    for (const s of [-1, 1]) { const b = box(0.22, 0.75, 0.02, lam({ color: s < 0 ? "#f08a2a" : "#2f8a4a" }), s * 0.12, 0.62, -0.02); b.rotation.z = s * 0.28; rib.add(b); }
    this.medal.add(disc, rib); this.medal.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    G.add(this.medal);
    // ---- life on the river: a country boat, egrets on the shore, kites circling ----
    this.boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 16, 1, true, 0, Math.PI), lam({ color: "#6b4a2e", side: THREE.DoubleSide }));
    hull.rotation.z = Math.PI / 2; hull.rotation.x = Math.PI; hull.scale.set(1, 1, 0.8); hull.position.y = 0.55; this.boat.add(hull);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.6, 12, 1, true, 0, Math.PI), lam({ color: "#c9a46a", side: THREE.DoubleSide })); roof.rotation.z = Math.PI / 2; roof.position.set(0.3, 0.75, 0); this.boat.add(roof);
    shadows(this.boat); G.add(this.boat);
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group(), m = lam({ color: "#2a2a2a", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.26), m); w.position.x = s * 0.5; w.name = s < 0 ? "l" : "r"; b.add(w); }
      G.add(b); this.birds.push(b);
    }
    const white = lam({ color: "#fbfbf7" }), beak = lam({ color: "#f2c230" });
    for (let i = 0; i < 7; i++) {
      const e = new THREE.Group(), a = (i / 7) * Math.PI * 2 + 0.3, x = Math.cos(a) * LX * 0.97, z = Math.sin(a) * LZ * 0.97;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), white); body.scale.set(1.4, 0.9, 0.9); body.position.y = 0.55;
      const neck = cyl(0.04, 0.05, 0.4, white, 0.18, 0.78, 0, 6); neck.rotation.z = -0.4;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), white); head.position.set(0.28, 0.98, 0);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.18, 6), beak); bk.rotation.z = -Math.PI / 2; bk.position.set(0.42, 0.97, 0);
      for (const s of [-0.05, 0.05]) e.add(cyl(0.012, 0.012, 0.45, lam({ color: "#2a2a2a" }), 0, 0.22, s, 4));
      e.add(body, neck, head, bk); e.position.set(x, groundY(x, z), z); e.rotation.y = -a; e.userData = { ph: i * 1.7 };
      shadows(e); G.add(e); this.egrets.push(e);
    }
  }

  buildForest(G: THREE.Group, r: () => number) {
    // where the trees stand: Poisson-ish over the island, the meadow kept open, the first saplings ringed round J0
    const cell = 2.4, grid = new Map<string, number>();
    const ok = (x: number, z: number, d: number) => {
      const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = grid.get(`${cx + i},${cz + j}`); if (k !== undefined && Math.hypot(this.trees[k].x - x, this.trees[k].z - z) < d) return false; }
      return true;
    };
    const add = (x: number, z: number, tp: number, q: number, hook = false) => { grid.set(`${Math.floor(x / cell)},${Math.floor(z / cell)}`, this.trees.length); this.trees.push({ x, z, y: groundY(x, z), tp, q, hook, snap: 0 }); };
    const firsts = [T.planting + 0.3, T.oneSap + 0.15, T.aDay - 0.05, T.aDay + 0.35, T.more - 0.25, T.more + 0.05, T.more + 0.3, T.more + 0.5, T.more + 0.7, T.more + 0.9];
    firsts.forEach((tp, k) => { const a = k * 2.1 + 0.6, d = 1.4 + k * 0.42; add(J0.x + Math.cos(a) * d, J0.z + Math.sin(a) * d * 0.8 - (k < 2 ? 0.6 : 0), tp, 0.02 + k * 0.004); });
    for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 1.3 + (k % 4) * 0.9; add(DR0.x + Math.cos(a) * d * 1.3, DR0.z + Math.sin(a) * d * 0.6 + 0.6, T.planted + k * 0.2, 0, true); }
    for (let tries = 0; tries < 40000; tries++) {
      const x = (r() - 0.5) * 2 * LX * 1.05, z = (r() - 0.5) * 2 * LZ * 1.1;
      if (islandE(x, z) > 0.88 || groundY(x, z) < 0.25 || inMeadow(x, z)) continue;
      if (!ok(x, z, 2.2 + r() * 0.8)) continue;
      const q = rankAt(x, z); add(x, z, plantAt(q), q);
    }
    // the meadow's edge bushes (undergrowth) and a few lone trees in it
    for (let k = 0; k < 60; k++) { const x = CLR.x - 21 + r() * 42, z = CLR.z + 5 + r() * 3; add(x, z, plantAt(rankAt(x, z)), rankAt(x, z)); }
    // instanced parts
    const mk = (geo: THREE.BufferGeometry, cap: number) => { const m = new THREE.InstancedMesh(geo, lam({ color: "#ffffff" }), cap); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.add(m); const e = { mesh: m, list: [] as Part[] }; this.parts.push(e); return e; };
    const trunkG = new THREE.CylinderGeometry(0.5, 0.7, 1, 7); trunkG.translate(0, 0.5, 0);
    const stalkG = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); stalkG.translate(0, 0.5, 0);
    const blobG = new THREE.IcosahedronGeometry(1, 1);
    const N = this.trees.length;
    const trunks = mk(trunkG, N), stalks = mk(stalkG, N * 9), blobs = mk(blobG, N * 7);
    const col = new THREE.Color(), M = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, rz = 0, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const LEAF = ["#3f7a32", "#4f8f3a", "#5f9f40", "#356b2c", "#6aa84a", "#2f6a3a"], BAMBOO = ["#8fb04a", "#9fc052", "#7fa042"], BLEAF = ["#7fb84a", "#6aa83f", "#8cc455"];
    const push = (e: { mesh: THREE.InstancedMesh; list: Part[] }, tree: number, m: THREE.Matrix4, c: string) => { e.mesh.setColorAt(e.list.length, col.set(c)); e.list.push({ tree, m }); };
    this.trees.forEach((tr, i) => {
      const kind = tr.hook ? 0 : (() => { const u = hrand(i, 3); return inMeadow(tr.x, tr.z, 3) ? (u < 0.6 ? 2 : u < 0.8 ? 1 : 0) : u < 0.42 ? 1 : u < 0.9 ? 0 : 2; })();
      if (kind === 0) { // broad tree: trunk + canopy blobs
        const H = tr.hook ? 6 : 7 + hrand(i, 4) * 6, R = (tr.hook ? 2.4 : 2.2 + hrand(i, 5) * 1.6);
        push(trunks, i, M(0, 0, 0, 0.32 + H * 0.02, H * 0.62, 0.32 + H * 0.02, 0, (hrand(i, 6) - 0.5) * 0.12), "#6b4a32");
        for (let k = 0; k < 5; k++) { const a = k * 1.9 + hrand(i, 7) * 3, d = k ? R * 0.55 : 0, s = R * (k ? 0.7 + hrand(i, k) * 0.25 : 0.95); push(blobs, i, M(Math.cos(a) * d, H * 0.66 + (k ? hrand(i, k + 9) * R * 0.5 : R * 0.35), Math.sin(a) * d, s, s * 0.82, s), LEAF[(i + k) % LEAF.length]); }
      } else if (kind === 1) { // bamboo clump: tall leaning culms, feathery leaf tufts up top
        const H = 8 + hrand(i, 4) * 4, n = 6 + Math.floor(hrand(i, 5) * 3);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2, lean = 0.06 + hrand(i, k + 3) * 0.16, h = H * (0.75 + hrand(i, k + 11) * 0.3), lx = Math.cos(a) * 0.35, lz = Math.sin(a) * 0.35;
          push(stalks, i, M(lx, 0, lz, 0.09, h, 0.09, Math.sin(a) * lean, -Math.cos(a) * lean), BAMBOO[k % 3]);
          if (k % 2 === 0) { const tx = lx + Math.cos(a) * lean * h * 0.8, tz = lz + Math.sin(a) * lean * h * 0.8; push(blobs, i, M(tx, h * 0.82, tz, 1.3, 1.7, 1.3), BLEAF[k % 3]); }
        }
        push(blobs, i, M(0, H * 0.62, 0, 1.5, 2.0, 1.5), BLEAF[i % 3]);
      } else { // undergrowth bush
        const s = 0.9 + hrand(i, 4) * 0.7;
        for (let k = 0; k < 3; k++) push(blobs, i, M((k - 1) * 0.6 * s, 0.5 * s, (hrand(i, k) - 0.5) * 0.6, 0.8 * s, 0.65 * s, 0.8 * s), LEAF[(i + k + 2) % LEAF.length]);
      }
    });
    for (const e of this.parts) { e.mesh.count = e.list.length; if (e.mesh.instanceColor) e.mesh.instanceColor.needsUpdate = true; }
  }
  /** grow every tree to its size at t (saplings sway a little; the hook's saplings only exist in the hook) */
  updateForest(t: number) {
    const size = this.trees.map((tr) => (tr.hook ? (t < T.in79 - 0.1 ? 0.13 * back(seg(t, tr.tp, tr.tp + 0.3)) : 0) : t < T.in79 - 0.1 ? 0 : treeSize(t, tr.tp, tr.q)));
    const m = new THREE.Matrix4(), base = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const P of this.parts) {
      P.list.forEach((p, i) => {
        const tr = this.trees[p.tree], g = size[p.tree];
        if (g < 0.003) { P.mesh.setMatrixAt(i, zero); return; }
        e.set(0.02 * Math.sin(t * 1.3 + p.tree), 0, 0.03 * Math.sin(t * 1.1 + p.tree * 0.7)); q.setFromEuler(e);
        base.compose(v.set(tr.x, tr.y - 0.05, tr.z), q, s.setScalar(g));
        m.multiplyMatrices(base, p.m); P.mesh.setMatrixAt(i, m);
      });
      P.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  /** the sand greens under the growing forest (leaf litter), the meadow turns to grass */
  updateGround(t: number) {
    const key = t < T.so - 0.2 ? "bare" : t > T.today + 3.2 ? "full" : String(Math.round(t * 12));
    if (key === this.groundKey) return; this.groundKey = key;
    const ca = this.ground.geometry.attributes.color as THREE.BufferAttribute, a = ca.array as Float32Array, B = this.groundBase;
    const litter = [0.42, 0.46, 0.24], grass = [0.5, 0.68, 0.3];
    for (let i = 0; i < this.groundRank.length; i++) {
      const rk = this.groundRank[i];
      const g = rk > 1.5 || key === "bare" ? 0 : clamp(treeSize(t, plantAt(rk), rk) * 1.25);
      const tgt = this.groundMeadow[i] ? grass : litter;
      for (let c = 0; c < 3; c++) a[i * 3 + c] = lerp(B[i * 3 + c], tgt[c], g * 0.92);
    }
    ca.needsUpdate = true;
  }

  // ======================= STUDIO =======================
  buildStudio(G: THREE.Group) {
    const O = STUDIO;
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
    // the map board
    this.mapG = new THREE.Group(); this.mapG.position.set(MAPB.x, 0, MAPB.z);
    this.board = canvasTex(CW, CH);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), lam({ map: this.board.tex })); bm.position.set(0, 5.0, 0.09); bm.receiveShadow = true; this.mapG.add(bm);
    const frameM = lam({ color: "#13b0b8" });
    for (const [w, h, x, y] of [[BW + 0.36, 0.18, 0, 5 + BH / 2 + 0.09], [BW + 0.36, 0.18, 0, 5 - BH / 2 - 0.09], [0.18, BH, -BW / 2 - 0.09, 5], [0.18, BH, BW / 2 + 0.09, 5]] as const) this.mapG.add(box(w, h, 0.22, frameM, x, y, 0.05));
    this.mapG.add(box(BW, BH, 0.1, lam({ color: "#1d2a5a" }), 0, 5, 0));
    for (const x of [-1.6, 1.6]) this.mapG.add(cyl(0.08, 0.1, 2.3, lam({ color: "#dfe4ee" }), x, 1.15, -0.1, 10));
    this.mapG.add(box(4.2, 0.12, 1.4, lam({ color: "#dfe4ee" }), 0, 0.06, -0.1));
    shadows(this.mapG);
    this.pin = new THREE.Group();
    const pm = lam({ color: "#e8322a" });
    const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), pm); pinHead.position.y = 0.55;
    const pinCone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 16), pm); pinCone.rotation.x = Math.PI; pinCone.position.y = 0.3;
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hi.position.set(-0.07, 0.62, 0.15);
    this.pin.add(pinHead, pinCone, hi); shadows(this.pin);
    this.mapG.add(this.pin);
    G.add(this.mapG);
    this.label = canvasTex(1024, 300);
    this.labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.73), basic(this.label.tex, { transparent: true, depthWrite: false, fog: false }));
    selfLit(this.labelMesh); G.add(this.labelMesh);
  }
  drawBoard(t: number) {
    const pinU = eout(seg(t, T.in79 + 0.05, T.in79 + 0.45)), asU = seg(t, T.in79 + 0.1, T.in79 + 0.5), yU = seg(t, T.y1979 - 0.05, T.y1979 + 0.3), riv = seg(t, T.in79 - 0.1, T.in79 + 0.9);
    const key = `${Math.round(asU * 6)}|${Math.round(yU * 6)}|${Math.round(riv * 12)}|${pinU > 0.99 ? 1 : 0}`;
    if (this.board.key !== key) {
      this.board.key = key;
      const g = this.board.g;
      g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, CW, CH);
      for (let y = 0; y < CH; y += 40) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y, CW, 2); }
      g.textAlign = "center"; g.textBaseline = "middle";
      poly(g, INDIA, pIndia); g.fillStyle = "#f6e7b8"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#1f3b57"; g.stroke();
      poly(g, ASSAM, pIndia); g.fillStyle = asU > 0 ? `rgb(${Math.round(lerp(246, 120, asU))},${Math.round(lerp(231, 196, asU))},${Math.round(lerp(184, 90, asU))})` : "#f6e7b8"; g.fill(); g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeStyle = "#2f5a2a"; g.stroke(); g.setLineDash([]);
      // the Brahmaputra draws itself in, west from the hills
      g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#2f7fd0"; g.lineWidth = 12; g.beginPath();
      const nPts = Math.max(2, Math.ceil(BRAHMA.length * riv)); BRAHMA.slice(0, nPts).forEach(([lo, la], i) => { const [x, y] = pIndia(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      if (asU > 0) {
        g.globalAlpha = asU; g.fillStyle = "#1f4a1a"; g.font = "900 44px sans-serif"; const [ax, ay] = pIndia(92.0, 25.6); g.fillText("ASSAM", ax - 20, ay + 18);
        const [mx, my] = pIndia(MAJULI[0], MAJULI[1]);
        g.fillStyle = "#ffffff"; rr(g, mx - 230, my - 150, 250, 64, 32); g.fill(); g.lineWidth = 5; g.strokeStyle = "#e8322a"; g.stroke();
        g.fillStyle = "#e8322a"; g.font = "900 42px sans-serif"; g.fillText("MAJULI", mx - 105, my - 117); g.globalAlpha = 1;
      }
      if (yU > 0) {
        g.globalAlpha = yU; g.save(); g.translate(250, 230); g.rotate(-0.08); g.scale(0.6 + 0.4 * back(yU), 0.6 + 0.4 * back(yU));
        g.fillStyle = "#ffd84a"; rr(g, -170, -70, 340, 140, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = "#0a0a0a"; g.stroke();
        g.fillStyle = "#0a0a0a"; g.font = "900 104px sans-serif"; g.fillText("1979", 0, 6); g.restore(); g.globalAlpha = 1;
      }
      g.fillStyle = "#1f3b57"; g.font = "900 84px sans-serif"; g.fillText("INDIA", CW - 210, CH - 110);
      this.board.tex.needsUpdate = true;
    }
    const [px, py] = pIndia(MAJULI[0], MAJULI[1]), pb = boardXY(px, py);
    const dropU = seg(t, T.in79 + 0.05, T.in79 + 0.45), bounce = t > T.in79 + 0.45 ? Math.abs(Math.sin((t - T.in79 - 0.45) * 14)) * Math.exp(-(t - T.in79 - 0.45) * 7) * 0.35 : 0;
    this.pin.visible = t > T.in79;
    this.pin.position.set(pb.x, 5.0 + pb.y + (1 - dropU * dropU) * 4 + bounce, 0.35);
    this.pin.rotation.y = t * 1.5;
  }
  drawLabel(t: number) {
    const stage = t < T.jadav - 0.05 ? 0 : 1;
    const key = String(stage);
    if (this.label.key === key) return; this.label.key = key;
    const g = this.label.g; g.clearRect(0, 0, 1024, 300);
    g.fillStyle = "#ffffff"; rr(g, 12, 30, 1000, 240, 120); g.fill(); g.lineWidth = 12; g.strokeStyle = "#13b0b8"; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle";
    if (stage === 0) { g.fillStyle = "#1f2a36"; g.font = "900 96px sans-serif"; g.fillText("A TEENAGER", 512, 154); }
    else { g.fillStyle = "#e8322a"; g.font = "900 104px sans-serif"; g.fillText("JADAV PAYENG", 512, 154); }
    this.label.tex.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const mood = set ? setMood(set, shotIdx) : moodAt(t).a, A = MOODS[mood];
    for (const k in this.sets) this.sets[k].visible = k === (set ?? "island");
    this.sky.visible = set === "island";
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    // the time-lapse: while he plants for years the sun races round the sky (shadows sweep)
    if (set === "island" && t > T.oneSap && t < T.today - 0.15) {
      const a = (t - T.oneSap) * (t < T.more ? 2.2 : 4.0);
      sd.set(Math.cos(a) * 0.62, 0.72, Math.sin(a) * 0.62).normalize();
    }
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 10, 220);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 450);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    if (set === "island") this.updateIsland(t);
    if (set === "studio") {
      this.drawBoard(t); this.drawLabel(t);
      this.labelMesh.visible = t > T.teen - 0.1;
      if (this.labelMesh.visible) {
        const k = back(seg(t, T.teen - 0.1, T.teen + 0.25));
        this.labelMesh.position.set(MAPB.x - 0.45, 4.55 + 0.05 * Math.sin(t * 3), MAPB.z + 3.4); this.labelMesh.scale.setScalar(Math.max(0.01, k));
        this.labelMesh.quaternion.copy(cam.quaternion);
      }
      this.sparkles.forEach((s) => { const d = s.userData; s.position.set(d.x, d.y + 0.3 * Math.sin(t * 0.8 + d.ph), d.z); (s.material as THREE.SpriteMaterial).opacity = 0.35 + 0.35 * Math.sin(t * 3 + d.ph * 3); });
    }
  }
  updateIsland(t: number) {
    (this.water.material as THREE.ShaderMaterial).uniforms.off.value.set(-t * 0.035, Math.sin(t * 0.4) * 0.01);
    this.updateForest(t); this.updateGround(t);
    this.snakes.visible = t > T.found - 0.3 && t < T.so - 0.1;
    // the medal drops in front of him and spins
    this.medal.visible = t > T.padma - 0.25 && t < T.oneMan - 0.15;
    if (this.medal.visible) {
      const u = eout(seg(t, T.padma - 0.25, T.padma + 0.35)), x = CLR.x - 1.9, z = CLR.z - 0.9;
      this.medal.position.set(x, groundY(x, z) + lerp(5.5, 2.5, u) + 0.04 * Math.sin(t * 3), z);
      this.medal.rotation.y = (1 - u) * 9 + 0.35 * Math.sin(t * 2.2);
    }
    this.boat.position.set(-40 + ((t * 1.2) % 200) - 100, 0, -LZ - 22); this.boat.rotation.set(0.03 * Math.sin(t * 1.4), 0, 0.02 * Math.sin(t * 1.1));
    this.birds.forEach((b, i) => {
      const a = t * (0.25 + i * 0.03) + i * 1.1, R = 18 + i * 6;
      b.position.set(Math.cos(a) * R + (i - 3) * 8, 24 + i * 2.5 + Math.sin(t + i) * 1.5, Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 9 + i) * 0.5;
      b.children.forEach((w) => (w.rotation.z = w.name === "l" ? f : -f));
    });
    this.egrets.forEach((e) => (e.rotation.z = 0.04 * Math.sin(t * 1.5 + e.userData.ph)));
  }
}

export { ease, lerp, deg };
