// The set of THE MOUNTAIN MAN: a rocky ridge in Bihar running along x. On its near side (z < 0) Dashrath's village of
// mud huts with thatched roofs, fields, a well and palms; on its far side the hospital and a small town; the long dirt
// road round the ridge's east end; the pass at x = 0 that he carves through the rock (the terrain is re-cut every
// frame from carveAt(t)), rubble heaped by the cut, sparks off his hammer. Map look: a red route round (55 km) and a
// green one through the pass (15 km). Weather: day, rain, night (a lantern), golden dusk. Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids } from "./city";
import {
  T, VILLAGE, HOSP, PW, PZ0, PZ1, carveAt, carveFront, groundAt, passFloor, moodAt,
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

// ---------------- moods ----------------
const MOODS: Record<Mood, MoodP> = {
  day: { top: "#3f86d8", hor: "#f6e2bc", fog: "#ecdcc0", sun: [-0.45, 0.72, -0.52], sunCol: "#fff0d6", lit: [1.68, 1.5, 1.22], shade: [0.5, 0.5, 0.72], lift: [0.05, 0.05, 0.12], sat: 1.1, char: [1.0, 0.95, 0.88], glow: 0.4, near: 260, far: 2200 },
  rain: { top: "#5f6b7a", hor: "#9aa3ad", fog: "#8f98a2", sun: [-0.3, 0.85, -0.4], sunCol: "#dfe6ee", lit: [1.12, 1.16, 1.24], shade: [0.55, 0.6, 0.72], lift: [0.05, 0.06, 0.09], sat: 0.85, char: [0.92, 0.95, 1.0], glow: 0, near: 60, far: 600 },
  night: { top: "#0b1236", hor: "#22305e", fog: "#1a2448", sun: [0.35, 0.7, -0.6], sunCol: "#9fb4ff", lit: [0.4, 0.48, 0.8], shade: [0.13, 0.16, 0.32], lift: [0.02, 0.03, 0.08], sat: 0.9, char: [0.75, 0.82, 1.0], glow: 0.0, near: 80, far: 900 },
  dusk: { top: "#4a6fc0", hor: "#ffc78a", fog: "#f0c49a", sun: [-0.2, 0.32, -0.9], sunCol: "#ffd2a0", lit: [1.7, 1.38, 1.05], shade: [0.48, 0.44, 0.66], lift: [0.06, 0.04, 0.1], sat: 1.12, char: [1.0, 0.9, 0.82], glow: 0.7, near: 260, far: 2200 },
};

// the long road round the east end, and the way through the pass
const ROAD: [number, number][] = [[0, -46], [12, -52], [40, -56], [72, -54], [96, -38], [104, -10], [104, 12], [96, 38], [72, 54], [40, 56], [12, 52], [0, 46]];
const SHORT: [number, number][] = [[0, -46], [0, -38], [0, -20], [0, 0], [0, 20], [0, 38], [0, 46]];

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { ridge: new THREE.Group() };
  ground!: THREE.Mesh; cutIdx: number[] = []; cutKey = -1; baseCol!: Float32Array;
  rubble!: THREE.InstancedMesh; rubbleAt: { m: THREE.Matrix4; z: number }[] = [];
  routeRed!: THREE.Mesh; routeGreen!: THREE.Mesh; mapLabels!: THREE.Group; arrows!: THREE.Group;
  sparks: THREE.Sprite[] = []; lantern!: THREE.Sprite; moon!: THREE.Sprite; rain!: THREE.LineSegments; stars!: THREE.Points;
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
          vec2 q = vec2(atan(vP.z, vP.x) * 3.0 + time * 0.004, e * 9.0);
          float cl = smoothstep(0.55, 0.8, n2(q * 2.0) * 0.65 + n2(q * 5.0) * 0.35) * smoothstep(0.03, 0.12, e) * (1.0 - smoothstep(0.35, 0.6, e));
          c = mix(c, vec3(1.0, 0.99, 0.97) * (0.9 + 0.2 * e), cl * 0.8 * glow / 0.4 * step(0.01, glow));
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.buildRidge(this.sets.ridge);
    // rain streaks and night stars (around the camera)
    const rg = new THREE.BufferGeometry(), rp = new Float32Array(3000 * 6); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#eef4fb", transparent: true, opacity: 0.8, fog: false }));
    this.rain.frustumCulled = false; this.rain.layers.set(NOINK); Rt.add(this.rain);
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(600 * 3), r = rng(77);
    for (let i = 0; i < 600; i++) { const a = r() * Math.PI * 2, e = 0.08 + r() * 1.3; sp.set([Math.cos(a) * Math.cos(e) * 4000, Math.sin(e) * 4000, Math.sin(a) * Math.cos(e) * 4000], i * 3); }
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
    this.stars.frustumCulled = false; this.stars.layers.set(NOINK); Rt.add(this.stars);
    this.moon = glowSprite("#e8eeff", 260); Rt.add(this.moon);
  }

  buildRidge(G: THREE.Group) {
    const r = rng(53);
    // ---- the land: plains, the rock ridge (flat-shaded facets), the pass cut into it ----
    const tg = new THREE.PlaneGeometry(420, 300, 420, 300); tg.rotateX(-Math.PI / 2); tg.translate(20, 0, 0);
    const tp = tg.attributes.position as THREE.BufferAttribute, n = tp.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = tp.getX(i), z = tp.getZ(i), y = groundAt(x, z, 0);
      tp.setY(i, y);
      if (Math.abs(x) < 13 && z > PZ0 - 7 && z < PZ1 + 7) this.cutIdx.push(i);
      col.set(this.landCol(x, z, y, 0), i * 3);
    }
    this.baseCol = col.slice();
    tg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const gt = groundTex(); gt.repeat.set(420 / 10, 300 / 10);
    this.ground = new THREE.Mesh(tg, lam({ map: gt, vertexColors: true, flatShading: true })); this.ground.receiveShadow = true; this.ground.castShadow = true; G.add(this.ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), lam({ color: "#b9a77a" })); far.rotation.x = -Math.PI / 2; far.position.y = -0.4; far.receiveShadow = true; G.add(far);
    const sol = new Solids();
    // distant hills all round
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 520 + r() * 300; sol.ball(80 + r() * 90, i % 2 ? "#a79a7c" : "#8f9670", Math.cos(a) * d, -30, Math.sin(a) * d, 2, 0.35); }
    // boulders strewn at the ridge's feet
    for (let i = 0; i < 160; i++) {
      const x = -150 + r() * 300, side = r() < 0.5 ? -1 : 1, z = side * (22 + r() * 18);
      if (Math.abs(x) < 16 || (x > -22 && x < -2 && z < -28)) continue;
      const g = new THREE.DodecahedronGeometry(0.6 + r() * 1.8, 0); g.rotateY(r() * 3); g.scale(1, 0.7, 1);
      sol.add(g, i % 3 ? "#9a8e80" : "#857a6e", x, groundAt(x, z, 0) + 0.3, z);
    }
    // crags and slabs all over the ridge, so it reads as rock
    for (let i = 0; i < 420; i++) {
      const x = -95 + r() * 190, z = (r() - 0.5) * 56;
      if (Math.abs(x) < 14) continue;
      const y = groundAt(x, z, 0); if (y < 2) continue;
      const g = new THREE.DodecahedronGeometry(1 + r() * 2.6, 0); g.rotateY(r() * 3); g.rotateX(r()); g.scale(1, 0.55 + r() * 0.5, 1 + r() * 0.6);
      sol.add(g, ["#8a8480", "#7a746f", "#9b948c"][i % 3], x, y + 0.2, z);
    }
    // ---- the village (near side): mud huts with thatch, fields, a well, haystacks, palms and neem ----
    const hut = (x: number, z: number, w: number, d: number, ry: number) => {
      const y = groundAt(x, z, 0);
      sol.add(new THREE.BoxGeometry(w, 2.2, d), r() < 0.5 ? "#c98f5a" : "#d6a36a", x, y + 1.1, z, ry);
      const roof = new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.9, 4); roof.rotateY(Math.PI / 4);
      sol.add(roof, r() < 0.5 ? "#d9b45a" : "#c9a24a", x, y + 3.1, z, ry);
      const door = new THREE.BoxGeometry(0.9, 1.6, 0.1); door.translate(0, 0, d / 2 + 0.03); sol.add(door, "#5a3a22", x, y + 0.8, z, ry);
    };
    const tree = (x: number, z: number, s: number) => {
      const y = groundAt(x, z, 0);
      sol.cyl(0.18 * s, 0.28 * s, 3.2 * s, "#6b4a32", x, y + 1.6 * s, z, 7);
      for (let k = 0; k < 4; k++) sol.ball((1.5 + r() * 0.8) * s, k % 2 ? "#4f7f35" : "#5f9140", x + (r() - 0.5) * 2.2 * s, y + (3.6 + r() * 1.4) * s, z + (r() - 0.5) * 2.2 * s, 1, 0.8);
    };
    const palm = (x: number, z: number, s: number) => {
      const y = groundAt(x, z, 0);
      for (let k = 0; k < 6; k++) sol.cyl(0.16 * s, 0.2 * s, 1.3 * s, k % 2 ? "#8a6a44" : "#7a5a3a", x + Math.sin(k * 0.3) * 0.15 * k * s, y + (0.65 + k * 1.25) * s, z, 6);
      const hx = x + Math.sin(1.5) * 0.9 * s, hy = y + 7.6 * s;
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, g = new THREE.ConeGeometry(0.35 * s, 3.4 * s, 4); g.rotateZ(Math.PI / 2 + 0.5); g.rotateY(a); g.translate(Math.cos(a) * 1.4 * s, -0.3 * s, -Math.sin(a) * 1.4 * s); sol.add(g, "#3f8a3a", hx, hy, z); }
    };
    const V = VILLAGE;
    const HUTS: [number, number, number][] = [[9, -47.5, -0.2], [-12, -63, 0.3], [12, -53, -0.3], [-6, -60, 0.05], [7, -61, -0.1], [-22, -60, 0.4], [17, -59, -0.4], [0, -66, 0], [-24, -50, 0.5], [24, -50, -0.5], [-20, -44, 0.3]];
    HUTS.forEach(([x, z, ry]) => hut(V.x + x, z, 4 + r() * 1.5, 3.4 + r(), ry));
    hut(-3.6, -50.2, 3.6, 3.0, 0.1); // their home, behind the cot
    // the cot outside the hut, the well, haystacks
    sol.box(2.0, 0.08, 1.0, "#d9c9a0", 1.2, groundAt(1.2, -51.8, 0) + 0.55, -51.8); for (const [dx, dz] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) sol.box(0.1, 0.55, 0.1, "#6b4a32", 1.2 + dx, groundAt(1.2, -51.8, 0) + 0.27, -51.8 + dz);
    sol.cyl(1.0, 1.0, 0.9, "#b8aa94", -8, groundAt(-8, -55, 0) + 0.45, -55, 16); sol.cyl(0.75, 0.75, 0.92, "#3a5a6a", -8, groundAt(-8, -55, 0) + 0.46, -55, 16);
    for (const [x, z] of [[18, -64], [-20, -66], [27, -57]]) sol.add(new THREE.ConeGeometry(1.4, 2.4, 10), "#e3c35e", x, groundAt(x, z, 0) + 1.2, z);
    for (let i = 0; i < 26; i++) { const x = -60 + r() * 120, z = -45 - r() * 40; if (HUTS.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5) || (Math.abs(x) < 6 && z > -58) || (x > -19 && x < -7 && z > -59) || (x > 1 && x < 11 && z > -61)) continue; (r() < 0.5 ? tree : palm)(x, z, 0.8 + r() * 0.5); }
    // fields
    for (let i = 0; i < 18; i++) { const x = -110 + (i % 6) * 40 + r() * 8, z = -78 - Math.floor(i / 6) * 22; if (Math.abs(x) < 30) continue; sol.box(32, 0.15, 18, i % 3 ? "#7fae4a" : "#a9b85a", x, groundAt(x, z, 0) + 0.05, z); }
    // ---- the far side: the hospital and a small town ----
    const H = HOSP, hy = groundAt(H.x, H.z + 4, 0);
    sol.box(18, 6.5, 9, "#f4f1ea", H.x, hy + 3.25, H.z + 6); sol.box(18.4, 0.5, 9.4, "#2f78c4", H.x, hy + 6.6, H.z + 6); sol.box(18.2, 0.6, 0.2, "#2f78c4", H.x, hy + 2.2, H.z + 1.45);
    for (let k = -3; k <= 3; k++) { if (k === 0) continue; sol.box(1.4, 1.4, 0.15, "#3c4a5c", H.x + k * 2.4, hy + 4.4, H.z + 1.45); }
    sol.box(3, 2.8, 0.2, "#3c4a5c", H.x, hy + 1.4, H.z + 1.45);
    for (let i = 0; i < 14; i++) { const x = H.x - 40 + i * 6 + r() * 2; if (Math.abs(x - H.x) < 12) continue; const z = H.z + 8 + r() * 14, w = 4 + r() * 3, h = 3 + r() * 4, y = groundAt(x, z, 0); sol.box(w, h, 5, ["#f2c6a0", "#f6e3a1", "#9fd3c7", "#fbf7ee", "#e8b04a"][i % 5], x, y + h / 2, z); }
    for (let i = 0; i < 16; i++) { const x = -60 + r() * 120, z = 46 + r() * 34; if (Math.abs(x) < 12 && z < 62) continue; tree(x, z, 0.9 + r() * 0.4); }
    const town = sol.mesh(); shadows(town); G.add(town);
    // the red cross on the hospital's front and roof
    const crossT = textTex(256, 256, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e0262a"; g.fillRect(96, 28, 64, 200); g.fillRect(28, 96, 200, 64); });
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), lam({ map: crossT })); cf.position.set(H.x, hy + 5.1, H.z + 1.4); cf.rotation.y = Math.PI; G.add(cf);
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), lam({ map: crossT })); cr.rotation.x = -Math.PI / 2; cr.position.set(H.x, hy + 6.9, H.z + 6); G.add(cr);
    const signT = textTex(512, 128, (g) => { g.fillStyle = "#2f78c4"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#fff"; g.font = "900 78px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HOSPITAL", 256, 68); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), lam({ map: signT })); sg.position.set(H.x, hy + 7.6, H.z + 1.6); sg.rotation.y = Math.PI; G.add(sg);
    const sgb = sg.clone(); sgb.rotation.y = 0; sgb.position.z = H.z + 1.3; G.add(sgb);
    // ---- the dirt road round the east end ----
    const roadM = lam({ color: "#cfae7c" }), rpts: THREE.Vector3[] = [];
    const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "catmullrom", 0.3);
    const N = 300, pos: number[] = [], idx: number[] = [];
    for (let k = 0; k <= N; k++) {
      const p = curve.getPoint(k / N), tn = curve.getTangent(k / N), nx = -tn.z, nz = tn.x;
      for (const s of [-1, 1]) { const x = p.x + nx * 2.2 * s, z = p.z + nz * 2.2 * s; pos.push(x, groundAt(x, z, 0) + 0.06, z); }
      if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      rpts.push(p);
    }
    const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rgeo.setIndex(idx); rgeo.computeVertexNormals();
    const road = new THREE.Mesh(rgeo, roadM); road.receiveShadow = true; road.material.side = THREE.DoubleSide; G.add(road);
    // ---- the map routes (drawn in the map shots), labels lying on the land, measuring arrows ----
    const tube = (pts: [number, number][], c: string, tens = 0.3) => {
      const cv = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, Math.max(groundAt(x, z, 0), 0) + 3.5, z)), false, "catmullrom", tens);
      const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 240, 2.6, 8), new THREE.MeshBasicMaterial({ color: c, fog: false }));
      m.layers.set(NOINK); G.add(m); return m;
    };
    this.routeRed = tube(ROAD, "#e8322a");
    this.routeGreen = tube(SHORT.map(([x, z]) => [x, z] as [number, number]), "#2fbf4a", 0);
    this.routeGreen.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(SHORT.map(([x, z]) => new THREE.Vector3(x, Math.max(passFloor(z), 0) + 3.5, z))), 120, 2.6, 8);
    this.mapLabels = new THREE.Group();
    const plate = (text: string, col: string, x: number, z: number) => {
      const t = textTex(512, 160, (g) => { g.fillStyle = "#ffffff"; rr(g, 8, 8, 496, 144, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = col; g.stroke(); g.fillStyle = col; g.font = "900 80px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 86); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.4), basic(t, { transparent: true, fog: false, depthTest: false })); m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); m.position.set(x, 40, z); m.renderOrder = 50; selfLit(m); this.mapLabels.add(m);
    };
    plate("VILLAGE", "#1f2a36", -16, -42); plate("HOSPITAL", "#e0262a", -16, 42);
    G.add(this.mapLabels);
    this.arrows = new THREE.Group();
    const arrow = (len: number, c: string) => {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, fog: false });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, len - 4), m); g.add(shaft);
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 12), m); h.rotation.x = (s * Math.PI) / 2; h.position.z = s * (len / 2 - 1.1); g.add(h); }
      g.traverse((o) => o.layers.set(NOINK)); return g;
    };
    const along = arrow(PZ1 - PZ0, "#ffd84a"); along.position.set(0, 8, 0); this.arrows.add(along);
    const across = arrow(PW * 2 + 1, "#ffffff"); across.rotation.y = Math.PI / 2; across.position.set(0, passFloor(PZ0 + 4) + 2.4, PZ0 + 4); this.arrows.add(across);
    G.add(this.arrows);
    // ---- the rubble he heaps beside the cut (appears as the cut passes) ----
    const rgm = new THREE.DodecahedronGeometry(1, 0);
    this.rubble = new THREE.InstancedMesh(rgm, lam({ color: "#9a8e80", flatShading: true }), 260); this.rubble.castShadow = true; this.rubble.receiveShadow = true;
    for (let i = 0; i < 260; i++) {
      const z = PZ0 - 4 + r() * (PZ1 - PZ0 + 4), side = r() < 0.5 ? -1 : 1, x = side * (PW - 0.2 - r() * 1.0), s = 0.25 + r() * 0.45;
      this.rubbleAt.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, passFloor(z) + s * 0.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), new THREE.Vector3(s, s * 0.7, s)), z });
      this.rubble.setColorAt(i, new THREE.Color(i % 3 ? "#9a8e80" : "#b0a392"));
    }
    G.add(this.rubble);
    // sparks off the hammer, the lantern for the night
    for (let i = 0; i < 6; i++) { const s = glowSprite("#ffd27a", 0.35); s.visible = false; G.add(s); this.sparks.push(s); }
    this.lantern = glowSprite("#ffb347", 1.2); G.add(this.lantern);
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group(), m = lam({ color: "#2a2a2a", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.26), m); w.position.x = s * 0.5; w.name = s < 0 ? "l" : "r"; b.add(w); }
      G.add(b); this.birds.push(b);
    }
  }
  /** land colour: rock on the ridge (by height), dusty ground and a green tinge on the plains, the pass floor a path */
  landCol(x: number, z: number, y: number, p: number) {
    const rock = new THREE.Color(y > 14 ? "#86868c" : "#7a7a80").lerp(new THREE.Color("#9c9a9c"), 0.5 + 0.5 * Math.sin(x * 0.41 + z * 0.33) * Math.sin(y * 0.9));
    const dust = new THREE.Color("#cdb27e").lerp(new THREE.Color("#8fa758"), clamp(0.5 + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.06)) * 0.75);
    const c = dust.lerp(rock, clamp((y - 0.7) / 1.6));
    if (p > 0 && Math.abs(x) <= PW + 0.6 && z < carveFront(p) && z > PZ0 - 7 && Math.abs(y - passFloor(z)) < 0.4) c.set("#cfae7c");
    return [c.r, c.g, c.b];
  }
  /** re-cut the pass to the progress at t */
  updateCut(t: number) {
    const p = carveAt(t), key = Math.round(p * 500);
    if (key === this.cutKey) return; this.cutKey = key;
    const P = this.ground.geometry.attributes.position as THREE.BufferAttribute, C = this.ground.geometry.attributes.color as THREE.BufferAttribute;
    for (const i of this.cutIdx) {
      const x = P.getX(i), z = P.getZ(i), y = groundAt(x, z, p);
      P.setY(i, y); C.setXYZ(i, ...(this.landCol(x, z, y, p) as [number, number, number]));
    }
    P.needsUpdate = true; C.needsUpdate = true;
    this.ground.geometry.computeBoundingSphere();
    const zf = carveFront(p), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.rubbleAt.forEach((r, i) => this.rubble.setMatrixAt(i, p > 0.02 && r.z < zf - 1.5 ? r.m : zero));
    this.rubble.instanceMatrix.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, _set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const mood = moodAt(t), A = MOODS[mood];
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    // 22 years: the sun races round the sky
    if (t > T.for22 - 0.1 && t < T.about110 - 0.1) { const a = (t - T.for22) * 5; sd.set(Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6).normalize(); }
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 12, 260);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 500);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1200; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    this.updateCut(t);
    // the map look: routes and labels only there
    const map = shotIdx === 3 || shotIdx === 9;
    this.mapLabels.visible = map;
    this.routeRed.visible = map && (shotIdx === 9 || t > T.around - 0.1); this.routeGreen.visible = shotIdx === 9 && t > T.km15 - 0.6;
    const red = shotIdx === 3 ? ease(seg(t, T.around - 0.1, T.km55 + 0.2)) : 1, green = ease(seg(t, T.km15 - 0.6, T.km15 + 0.1));
    const ri = this.routeRed.geometry.index!.count, gi = this.routeGreen.geometry.index!.count;
    this.routeRed.geometry.setDrawRange(0, Math.floor((ri * red) / 6) * 6); this.routeGreen.geometry.setDrawRange(0, Math.floor((gi * green) / 6) * 6);
    (this.routeRed.material as THREE.MeshBasicMaterial).color.set(shotIdx === 9 && t > T.km15 ? "#c98a86" : "#e8322a");
    this.arrows.visible = shotIdx === 8;
    if (this.arrows.visible) { this.arrows.children[0].scale.setScalar(Math.max(0.01, back(seg(t, T.m110 - 0.1, T.m110 + 0.3)))); this.arrows.children[1].scale.setScalar(Math.max(0.01, back(seg(t, T.wide9 - 0.1, T.wide9 + 0.3)))); }
    // sparks at each hammer strike
    const zf = Math.max(PZ0 - 2.2, carveFront(carveAt(t)) - 2.2);
    const strike = t > T.hammer && t < T.about110 - 0.1 ? Math.sin((t - T.hammer) * (t > T.for22 ? 14 : 10) - 1.6) : -1;
    this.sparks.forEach((s, i) => {
      s.visible = strike > 0.75 && shotIdx >= 4 && shotIdx <= 7;
      const a = i * 1.1 + t * 3;
      s.position.set(1.1 + Math.cos(a) * 0.4 * (i % 3), groundAt(0, zf + 2, carveAt(t)) * 0 + passFloor(zf) + 1.0 + Math.sin(a) * 0.4, zf + 1.6);
      s.scale.setScalar(0.1 + 0.1 * hrand(i, Math.floor(t * 30)));
    });
    // night: lantern, moon, stars
    const night = mood === "night";
    this.lantern.visible = night; this.lantern.position.set(-0.3, passFloor(zf) + 0.45, zf + 0.4); this.lantern.scale.setScalar(0.55 + 0.06 * Math.sin(t * 17));
    this.stars.visible = night; this.stars.position.copy(cam.position);
    this.moon.visible = night; this.moon.position.copy(cam.position).add(new THREE.Vector3(1200, 1500, 3000));
    // rain
    this.rain.visible = mood === "rain";
    if (this.rain.visible) {
      const P = this.rain.geometry.attributes.position as THREE.BufferAttribute, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const C = cam.position.clone().addScaledVector(fwd, 6), Sz = 12;
      for (let i = 0; i < P.count / 2; i++) {
        const x = (hrand(i, 1) - 0.5) * Sz, z = (hrand(i, 2) - 0.5) * Sz, y = Sz / 2 - ((hrand(i, 3) * Sz + t * 16) % Sz);
        P.setXYZ(i * 2, C.x + x, C.y + y, C.z + z); P.setXYZ(i * 2 + 1, C.x + x + 0.08, C.y + y - 0.9, C.z + z);
      }
      P.needsUpdate = true;
    }
    this.birds.forEach((b, i) => {
      b.visible = !night && mood !== "rain";
      const a = t * (0.25 + i * 0.03) + i * 1.1, R = 18 + i * 6;
      b.position.set(Math.cos(a) * R + (i - 3) * 8, 42 + i * 2.5 + Math.sin(t + i) * 1.5, -20 + Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 9 + i) * 0.5;
      b.children.forEach((w) => (w.rotation.z = w.name === "l" ? f : -f));
    });
  }
}

export { ease, lerp, deg, eout };
