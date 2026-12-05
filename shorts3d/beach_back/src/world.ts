// The set of THE BEACH THAT CAME BACK TO LIFE: Versova Beach in Mumbai, running along x. The sea at z > 0 (waves
// sliding up the sand, a foam line, plastic bobbing in grey water that turns clean blue), the sand rising to a row of
// palms, a sea wall and the city's towers at z < 0, colourful fishing boats drawn up on the sand. Thousands of pieces
// of plastic (bottles, bags, wrappers, cans) cover it and are cleared outward from where Afroz Shah starts; the sacks
// pile into a mountain by the wall; a crowd of volunteers fills the beach; the award globe spins in; at dusk olive
// ridley hatchlings dig out of their nests and run for the sea. Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { Solids, CityKit } from "./city";
import {
  T, START, TROPHY, groundAt, cleanAt, seaClean, moodAt,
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
  haze: { top: "#4f8ed8", hor: "#d9dccb", fog: "#d6d8c8", sun: [-0.3, 0.55, 0.7], sunCol: "#ffe9c4", lit: [1.78, 1.6, 1.32], shade: [0.48, 0.5, 0.74], lift: [0.06, 0.05, 0.12], sat: 1.0, char: [1.0, 0.96, 0.9], glow: 0.3, near: 220, far: 1600 },
  day: { top: "#2f7fe0", hor: "#e4f0f6", fog: "#dce9f0", sun: [-0.35, 0.7, 0.55], sunCol: "#fff3de", lit: [1.85, 1.7, 1.42], shade: [0.46, 0.5, 0.78], lift: [0.05, 0.05, 0.12], sat: 1.1, char: [1.0, 0.96, 0.9], glow: 0.4, near: 300, far: 2400 },
  gold: { top: "#4a86d0", hor: "#ffe2b0", fog: "#f4dcb4", sun: [-0.4, 0.42, 0.7], sunCol: "#ffe0b0", lit: [1.72, 1.45, 1.12], shade: [0.48, 0.46, 0.68], lift: [0.06, 0.05, 0.1], sat: 1.12, char: [1.0, 0.93, 0.85], glow: 0.6, near: 300, far: 2400 },
  dusk: { top: "#34479a", hor: "#ffa27a", fog: "#eca58a", sun: [0.05, 0.13, 1.0], sunCol: "#ffb070", lit: [1.85, 1.3, 1.08], shade: [0.4, 0.36, 0.66], lift: [0.08, 0.05, 0.14], sat: 1.15, char: [1.0, 0.88, 0.84], glow: 1.3, near: 220, far: 1800 },
};

const PILE = { x: 30, z: -60 };
const BOATS: [number, number, number][] = [[-34, -9, 0.3], [-44, -12, -0.2], [-26, -16, 0.6], [-56, -8, 0.1], [40, -10, -0.4], [52, -14, 0.2]];
/** the litter's kinds: geometry, colours, how many */
const KINDS: { geo: () => THREE.BufferGeometry; cols: string[]; n: number }[] = [
  { geo: () => { const g = new THREE.CylinderGeometry(0.055, 0.065, 0.28, 7); g.rotateZ(Math.PI / 2); return g; }, cols: ["#cfe8f2", "#a8d8ef", "#3d8fd8", "#5fb04a", "#e8eef2", "#8a5a34"], n: 2600 },
  { geo: () => { const g = new THREE.IcosahedronGeometry(0.2, 0); g.scale(1.3, 0.35, 1); return g; }, cols: ["#ffffff", "#e8eef2", "#3d8fd8", "#e94f6a", "#1d2228", "#f2c230", "#7fc4ef"], n: 2600 },
  { geo: () => new THREE.BoxGeometry(0.26, 0.02, 0.16), cols: ["#d8392d", "#f2c230", "#f08a2c", "#2fa36b", "#c94a8a", "#ffffff", "#2f78c4"], n: 2400 },
  { geo: () => { const g = new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8); g.rotateZ(Math.PI / 2); return g; }, cols: ["#d8392d", "#c9ced6", "#2f78c4", "#2fa36b"], n: 900 },
];

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { beach: new THREE.Group() };
  sea!: THREE.Mesh; seaBase!: Float32Array; seaMat!: THREE.MeshLambertMaterial; foam: THREE.Mesh[] = [];
  litter: { mesh: THREE.InstancedMesh; m: THREE.Matrix4[]; d: number[] }[] = []; litterKey = -99;
  floating!: THREE.InstancedMesh; floatAt: { x: number; z: number; s: number; r: number }[] = [];
  sacks!: THREE.InstancedMesh; sackM: THREE.Matrix4[] = []; sackKey = -1;
  crowd!: THREE.InstancedMesh; heads!: THREE.InstancedMesh; crowdAt: { x: number; z: number; t0: number; c: number }[] = [];
  trophy!: THREE.Group; globe!: THREE.Mesh; halo!: THREE.Sprite;
  turtles: { g: THREE.Group; fl: THREE.Mesh[]; x0: number; z0: number; t0: number; v: number; w: number }[] = [];
  nests!: THREE.Group;
  birds: THREE.Group[] = [];
  crowns: THREE.Mesh[] = []; kites: THREE.Group[] = []; ships: THREE.Group[] = []; glints!: THREE.InstancedMesh; sunDisc!: THREE.Sprite;
  walkers!: THREE.InstancedMesh; wheads!: THREE.InstancedMesh; walkAt: { x: number; z: number; v: number; ph: number; on: number }[] = [];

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
          c = mix(c, vec3(1.0, 0.98, 0.96) * (0.9 + 0.2 * e), cl * 0.75);
          if (vP.y < 0.0) c = hor;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    this.buildBeach(this.sets.beach);
  }

  buildBeach(G: THREE.Group) {
    const r = rng(91);
    // ---- the sand: wet and dark by the water, pale and dry up the beach, paving on the promenade ----
    const tg = new THREE.PlaneGeometry(360, 200, 360, 200); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -60);
    const tp = tg.attributes.position as THREE.BufferAttribute, col = new Float32Array(tp.count * 3);
    const wet = new THREE.Color("#b99a6c"), dry = new THREE.Color("#ecd5a4"), pave = new THREE.Color("#b9b2a6"), c = new THREE.Color();
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i), y = groundAt(x, z);
      tp.setY(i, y);
      c.copy(dry).lerp(wet, clamp(1 - (-z + 1) / 7)).multiplyScalar(0.96 + 0.06 * Math.sin(x * 1.7 + z * 2.3) * Math.sin(x * 0.4));
      if (z < -70) c.copy(pave);
      col.set([c.r, c.g, c.b], i * 3);
    }
    tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
    const gt = groundTex(); gt.repeat.set(360 / 6, 200 / 6);
    const sand = new THREE.Mesh(tg, lam({ map: gt, vertexColors: true })); sand.receiveShadow = true; G.add(sand);
    // ---- the sea: a wavy sheet near the shore, a flat one out to the horizon ----
    const sg = new THREE.PlaneGeometry(360, 160, 180, 120); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, 76);
    this.seaBase = (sg.attributes.position.array as Float32Array).slice();
    this.seaMat = lam({ color: "#6f7d78", transparent: true, opacity: 0.93 });
    this.sea = new THREE.Mesh(sg, this.seaMat); this.sea.receiveShadow = true; G.add(this.sea);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), this.seaMat); far.rotation.x = -Math.PI / 2; far.position.set(0, 0.0, 1650); G.add(far);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), lam({ color: "#9aa0a0" })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0.6, -1640); G.add(ground);
    // the foam: the swash line and a breaking crest running in
    const fc = textTex(512, 64, (g) => {
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * r()})`; g.beginPath(); g.ellipse(r() * 512, 20 + r() * 30, 4 + r() * 22, 2 + r() * 5, 0, 0, 7); g.fill(); }
    });
    fc.wrapS = THREE.RepeatWrapping; fc.repeat.set(30, 1);
    for (let k = 0; k < 3; k++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(360, k ? 0.7 : 1.1), new THREE.MeshLambertMaterial({ map: fc, transparent: true, depthWrite: false, color: "#ffffff" }));
      f.rotation.x = -Math.PI / 2; f.renderOrder = 2; G.add(f); this.foam.push(f);
    }
    const sol = new Solids(), kit = new CityKit();
    // ---- the sea wall, the promenade, a row of palms ----
    sol.box(360, 1.6, 1.2, "#bdb6aa", 0, groundAt(0, -70) + 0.4, -70.6);
    for (let i = 0; i < 46; i++) {
      const x = -170 + i * 7.6 + r() * 2, z = -75 - r() * 4, y = groundAt(x, z), s = 0.9 + r() * 0.4;
      for (let k = 0; k < 7; k++) sol.cyl(0.17 * s, 0.21 * s, 1.3 * s, k % 2 ? "#8a6a44" : "#7a5a3a", x + Math.sin(k * 0.25) * 0.12 * k * s, y + (0.65 + k * 1.25) * s, z, 6);
      const hx = x + Math.sin(1.75) * 0.84 * s, hy = y + 8.8 * s, crown = new Solids();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, g = new THREE.ConeGeometry(0.35 * s, 3.8 * s, 4); g.rotateZ(Math.PI / 2 + 0.5); g.rotateY(a); g.translate(Math.cos(a) * 1.5 * s, -0.3 * s, -Math.sin(a) * 1.5 * s); crown.add(g, k % 2 ? "#3f8a3a" : "#4f9a40", 0, 0, 0); }
      crown.ball(0.4 * s, "#7a5a2a", 0, -0.3 * s, 0, 0);
      const cm = crown.mesh(); cm.position.set(hx, hy, z); shadows(cm); G.add(cm); this.crowns.push(cm);
    }
    // ---- the city's towers behind ----
    for (let i = 0; i < 60; i++) {
      const x = -260 + (i % 30) * 18 + r() * 6, z = -105 - Math.floor(i / 30) * 40 - r() * 14, h = 18 + r() * r() * 130;
      kit.building(x, z, 12 + r() * 6, 12 + r() * 6, h, Math.floor(r() * 7), 100 + i, { clutter: true });
    }
    for (let i = 0; i < 18; i++) { const x = -150 + i * 17 + r() * 4, z = -86 - r() * 6; sol.box(10 + r() * 5, 6 + r() * 7, 7, ["#f2c6a0", "#f6e3a1", "#9fd3c7", "#fbf7ee", "#e8b04a", "#e9a8a0"][i % 6], x, 3.5, z); }
    // ---- fishing boats drawn up on the sand ----
    for (const [bx, bz, ry] of BOATS) {
      const y = groundAt(bx, bz), hull = ["#2f78c4", "#d8392d", "#2fa36b", "#f2c230", "#e04f9f", "#f08a2c"][Math.floor(r() * 6)];
      const hg = new THREE.CylinderGeometry(1.1, 0.7, 7, 10, 1, false, 0, Math.PI); hg.rotateZ(Math.PI / 2); hg.rotateX(Math.PI); sol.add(hg, hull, bx, y + 1.0, bz, ry);
      sol.box(7.1, 0.25, 2.25, "#fbf7ee", bx, y + 1.05, bz, ry);
      sol.cyl(0.07, 0.08, 4.5, "#6b4a32", bx, y + 3.2, bz, 6);
      const fl = new THREE.BoxGeometry(0.04, 0.6, 0.9); fl.translate(0, 0, 0.45); sol.add(fl, ["#d8392d", "#f2c230", "#2fa36b"][Math.floor(r() * 3)], bx, y + 5.1, bz, ry + 1.5);
    }
    // ---- beach umbrellas, snack carts and stalls along the top of the beach ----
    for (let i = 0; i < 22; i++) {
      const x = -95 + i * 9 + r() * 4, z = -58 - r() * 9, y = groundAt(x, z), uc = ["#e94f3a", "#f2c230", "#2f78c4", "#2fa36b", "#e04f9f", "#f08a2c"][i % 6];
      if (Math.abs(x - PILE.x) < 18) continue;
      if (i % 3 === 2) { // a snack cart with a striped awning
        sol.box(2.2, 1.0, 1.2, "#c9873e", x, y + 1.0, z); for (const dx of [-0.8, 0.8]) sol.cyl(0.35, 0.35, 0.12, "#2a2420", x + dx, y + 0.35, z + 0.62, 12);
        for (const dx of [-1, 1]) sol.box(0.08, 1.6, 0.08, "#6b4a32", x + dx * 1.0, y + 2.3, z);
        for (let k = 0; k < 6; k++) sol.box(0.4, 0.06, 1.5, k % 2 ? "#ffffff" : uc, x - 1.0 + k * 0.4, y + 3.1, z);
      } else {
        sol.cyl(0.05, 0.05, 2.6, "#e8e4dc", x, y + 1.3, z, 6);
        const ug = new THREE.ConeGeometry(1.7, 0.7, 8); sol.add(ug, uc, x, y + 2.75, z);
        sol.box(1.6, 0.08, 0.7, "#f6efe2", x + 0.9, y + 0.15, z + 0.6);
      }
    }
    const solid = sol.mesh(); shadows(solid); G.add(solid);
    // ---- kites over the beach, ships on the horizon ----
    for (let i = 0; i < 6; i++) {
      const k = new THREE.Group(), c = ["#e94f3a", "#f2c230", "#2f78c4", "#e04f9f", "#2fa36b", "#f08a2c"][i];
      const kg = new THREE.BufferGeometry(); kg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.8, 0, -0.55, 0, 0, 0, -1.0, 0, 0, 0.8, 0, 0, -1.0, 0, 0.55, 0, 0], 3)); kg.computeVertexNormals();
      const km = new THREE.Mesh(kg, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); k.add(km);
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 2.2), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide })); tail.position.y = -2.0; k.add(tail);
      G.add(k); this.kites.push(k);
    }
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Group(), m1 = lam({ color: ["#9a3a2a", "#2f4a6a", "#3a3f47", "#ffffff"][i] }), m2 = lam({ color: "#f2f2ee" });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(i < 3 ? 60 : 8, i < 3 ? 6 : 1.2, i < 3 ? 10 : 2.5), m1); hull.position.y = i < 3 ? 3 : 0.6; sh.add(hull);
      if (i < 3) { const br = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 9), m2); br.position.set(-20, 10, 0); sh.add(br); for (let c = 0; c < 4; c++) { const cb = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 8), lam({ color: ["#d8392d", "#2f78c4", "#f2c230", "#2fa36b"][c] })); cb.position.set(-6 + c * 9, 8, 0); sh.add(cb); } }
      else { const sail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7, 3), m2); sail.position.y = 4.6; sail.scale.z = 0.1; sh.add(sail); }
      sh.position.set(-300 + i * 190, 0, i < 3 ? 520 + i * 130 : 70); G.add(sh); this.ships.push(sh);
    }
    // ---- glints of sunlight on the water ----
    const gl = new THREE.PlaneGeometry(1, 1); gl.rotateX(-Math.PI / 2);
    this.glints = new THREE.InstancedMesh(gl, new THREE.MeshBasicMaterial({ color: "#fff6dc", transparent: true, opacity: 0.9, fog: false, depthWrite: false }), 700);
    this.glints.layers.set(NOINK); this.glints.frustumCulled = false; G.add(this.glints);
    this.sunDisc = glowSprite("#ffd9a0", 420); (this.sunDisc.material as THREE.SpriteMaterial).fog = false; this.sunDisc.renderOrder = -5; G.add(this.sunDisc);
    const core = glowSprite("#ffffff", 0.5); (core.material as THREE.SpriteMaterial).fog = false; this.sunDisc.add(core);
    // ---- people strolling and jogging along the beach (tiny, in the distance) ----
    {
      const NW = 160, bg = new THREE.CapsuleGeometry(0.24, 0.8, 3, 8); bg.translate(0, 0.75, 0); const hg = new THREE.SphereGeometry(0.17, 8, 6); hg.translate(0, 1.5, 0);
      this.walkers = new THREE.InstancedMesh(bg, lam({ color: "#ffffff" }), NW); this.wheads = new THREE.InstancedMesh(hg, lam({ color: "#ffffff" }), NW);
      this.walkers.castShadow = true; this.walkers.frustumCulled = this.wheads.frustumCulled = false;
      for (let i = 0; i < NW; i++) {
        const lane = r();
        this.walkAt.push({ x: -150 + r() * 300, z: lane < 0.45 ? -1.5 - r() * 3 : lane < 0.8 ? -64 - r() * 4 : -20 - r() * 30, v: (r() < 0.5 ? -1 : 1) * (0.8 + r() * (r() < 0.2 ? 2.4 : 0.6)), ph: r() * 6, on: r() });
        this.walkers.setColorAt(i, new THREE.Color(["#e94f3a", "#f2c230", "#2f78c4", "#fbf7ee", "#2fa36b", "#e04f9f", "#7a3fa0", "#f08a2c"][i % 8]));
        this.wheads.setColorAt(i, new THREE.Color(["#a8714c", "#8a5a3c", "#c48a62", "#9a6544"][i % 4]));
      }
      G.add(this.walkers, this.wheads);
    }
    for (const m of kit.meshes()) { shadows(m); G.add(m); }
    // ---- the plastic: every piece knows how far it lies from where the clean-up starts ----
    KINDS.forEach((K, ki) => {
      const mesh = new THREE.InstancedMesh(K.geo(), lam({ color: "#ffffff", flatShading: true }), K.n); mesh.castShadow = true; mesh.receiveShadow = true;
      const ms: THREE.Matrix4[] = [], ds: number[] = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
      for (let i = 0; i < K.n; i++) {
        // thickest along the tide line and round the cameras, thinning up the beach
        let x: number, z: number;
        if (r() < 0.35) { x = -40 + r() * 80; z = -2 - r() * 18; } else { x = -110 + r() * 220; z = -1 - Math.pow(r(), 1.4) * 66; }
        const y = groundAt(x, z), s = 0.8 + r() * 0.7;
        e.set(ki === 1 || ki === 2 ? (r() - 0.5) * 0.4 : 0, r() * 6.28, ki === 0 || ki === 3 ? 0 : (r() - 0.5) * 0.3);
        ms.push(new THREE.Matrix4().compose(v.set(x, y + (ki === 0 ? 0.05 : ki === 3 ? 0.04 : 0.025) * s, z), q.setFromEuler(e), s3.set(s, s, s)));
        ds.push(Math.hypot((x - START.x) * 0.8, z - START.z) + r() * 4);
        mesh.setColorAt(i, new THREE.Color(K.cols[Math.floor(r() * K.cols.length)]));
      }
      G.add(mesh); this.litter.push({ mesh, m: ms, d: ds });
    });
    // plastic bobbing in the shallows
    this.floating = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.18, 0), lam({ color: "#ffffff", flatShading: true }), 500);
    for (let i = 0; i < 500; i++) { this.floatAt.push({ x: -90 + r() * 180, z: 0.5 + r() * 24, s: 0.6 + r() * 0.8, r: r() * 6 }); this.floating.setColorAt(i, new THREE.Color(["#ffffff", "#3d8fd8", "#e94f6a", "#cfe8f2", "#1d2228", "#f2c230"][i % 6])); }
    G.add(this.floating);
    // ---- the mountain of sacks by the wall ----
    this.sacks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.75, 1), lam({ color: "#ffffff", flatShading: true }), 520); this.sacks.castShadow = true; this.sacks.receiveShadow = true;
    for (let i = 0; i < 520; i++) {
      const u = i / 520, h = 8 * (1 - Math.sqrt(1 - u)), rad = Math.max(0.6, 10 * (1 - h / 8.6)), a = r() * 6.28, rr0 = Math.sqrt(r()) * rad;
      const x = PILE.x + Math.cos(a) * rr0 * 1.4, z = PILE.z + Math.sin(a) * rr0 * 0.8;
      this.sackM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, groundAt(x, z) + h + 0.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(1, 0.75, 0.9).multiplyScalar(0.8 + r() * 0.5)));
      this.sacks.setColorAt(i, new THREE.Color(["#1d2228", "#2b3a2e", "#e8eef2", "#2f5f93", "#3a3f47"][Math.floor(r() * 5)]));
    }
    G.add(this.sacks);
    // ---- the crowd: thousands of volunteers, far off ----
    const NC = 900;
    const body = new THREE.CapsuleGeometry(0.24, 0.8, 3, 8); body.translate(0, 0.75, 0);
    const head = new THREE.SphereGeometry(0.17, 8, 6); head.translate(0, 1.5, 0);
    this.crowd = new THREE.InstancedMesh(body, lam({ color: "#ffffff" }), NC); this.heads = new THREE.InstancedMesh(head, lam({ color: "#ffffff" }), NC);
    this.crowd.castShadow = true;
    for (let i = 0; i < NC; i++) {
      let x = 0, z = 0;
      for (let k = 0; k < 10; k++) { x = -100 + r() * 200; z = -4 - r() * 60; if (Math.hypot(x - START.x, z - START.z) > 16) break; }
      this.crowdAt.push({ x, z, t0: T.thousands - 0.2 + r() * 1.2, c: i });
      this.crowd.setColorAt(i, new THREE.Color(["#2fa36b", "#e04f9f", "#f08a2c", "#2f78c4", "#f2c230", "#d8392d", "#2fbfb0", "#fbf7ee", "#7a3fa0"][i % 9]));
      this.heads.setColorAt(i, new THREE.Color(["#a8714c", "#8a5a3c", "#c48a62", "#9a6544"][i % 4]));
    }
    G.add(this.crowd, this.heads);
    // ---- the award: a gold stand holding the Earth ----
    this.trophy = new THREE.Group();
    const gold = lam({ color: "#e8b830" });
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 20), gold); st.position.y = 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.55, 12), gold); stem.position.y = 0.43;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 40, Math.PI * 1.4), gold); ring.position.y = 1.0; ring.rotation.z = -Math.PI * 0.2 - Math.PI / 2;
    const et = textTex(512, 256, (g) => {
      g.fillStyle = "#2f8fd8"; g.fillRect(0, 0, 512, 256);
      g.fillStyle = "#4fb848";
      for (const [x, y, rx, ry] of [[90, 80, 60, 40], [120, 150, 30, 60], [250, 70, 40, 30], [270, 140, 35, 55], [380, 80, 80, 40], [420, 170, 30, 22], [60, 30, 30, 14]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 12); g.fillRect(0, 244, 512, 12);
    });
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), lam({ map: et })); this.globe.position.y = 1.0;
    this.trophy.add(st, stem, ring, this.globe); shadows(this.trophy);
    this.halo = glowSprite("#ffe9a8", 2.4); this.halo.position.y = 1.0; this.trophy.add(this.halo);
    this.trophy.position.set(TROPHY.x, groundAt(TROPHY.x, TROPHY.z), TROPHY.z);
    G.add(this.trophy);
    // ---- the turtle nests and the hatchlings ----
    this.nests = new THREE.Group();
    const NESTS = [[-2.2, -9.5], [1.4, -10.4], [-0.2, -12.2], [3.0, -8.6], [-4.0, -11.0]];
    for (const [nx, nz] of NESTS) {
      const pit = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshLambertMaterial({ color: "#a98a5c" })); pit.rotation.x = -Math.PI / 2; pit.position.set(nx, groundAt(nx, nz) + 0.012, nz); pit.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 20), lam({ color: "#e3c99a" })); rim.rotation.x = -Math.PI / 2; rim.position.copy(pit.position); rim.scale.z = 0.6;
      this.nests.add(pit, rim);
    }
    G.add(this.nests);
    const shellM = lam({ color: "#8f7a4a" }), skinM = lam({ color: "#d2c28e" }), scuteM = lam({ color: "#6f5a32" });
    for (let i = 0; i < 46; i++) {
      const [nx, nz] = NESTS[i % NESTS.length];
      const g = new THREE.Group(), fl: THREE.Mesh[] = [];
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 8), shellM); shell.scale.set(1, 0.38, 1.2); shell.position.y = 0.04; g.add(shell);
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), scuteM); ridge.scale.set(1, 0.5, 2.2); ridge.position.y = 0.075; g.add(ridge);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinM); hd.scale.set(1, 0.8, 1.3); hd.position.set(0, 0.045, 0.16); g.add(hd);
      for (const [fx, fz, w, l] of [[-1, 1, 0.09, 0.045], [1, 1, 0.09, 0.045], [-1, -1, 0.05, 0.035], [1, -1, 0.05, 0.035]] as const) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, l), skinM); f.geometry.translate((fx * w) / 2, 0, 0);
        f.position.set(fx * 0.09, 0.025, fz * 0.07); g.add(f); fl.push(f);
      }
      shadows(g);
      const k = Math.floor(i / NESTS.length);
      this.turtles.push({ g, fl, x0: nx + (hrand(i, 1) - 0.5) * 0.6, z0: nz + (hrand(i, 2) - 0.5) * 0.4, t0: T.andThen + k * 0.3 + hrand(i, 3) * 0.5, v: 1.1 + hrand(i, 4) * 0.5, w: (hrand(i, 5) - 0.5) * 1.6 });
      g.scale.setScalar(1.6); G.add(g);
    }
    // gulls
    for (let i = 0; i < 16; i++) {
      const b = new THREE.Group(), m = lam({ color: "#f4f4f2", side: THREE.DoubleSide });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), m); w.position.x = s * 0.42; w.name = s < 0 ? "l" : "r"; b.add(w); }
      const bd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), m); bd.scale.set(1, 0.8, 2.2); b.add(bd);
      G.add(b); this.birds.push(b);
    }
  }

  /** the plastic still lying there at clean-up progress c: everything beyond a radius that grows from the start */
  updateLitter(t: number) {
    const c = cleanAt(t), R = c <= 0 ? -10 : 1.5 + 110 * Math.pow(c, 1.25), key = Math.round(R * 10);
    if (key === this.litterKey) return; this.litterKey = key;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const L of this.litter) {
      for (let i = 0; i < L.m.length; i++) L.mesh.setMatrixAt(i, L.d[i] > R ? L.m[i] : zero);
      L.mesh.instanceMatrix.needsUpdate = true;
    }
    const n = Math.floor(this.sackM.length * ease(seg(c, 0.12, 1)));
    for (let i = 0; i < this.sackM.length; i++) this.sacks.setMatrixAt(i, i < n ? this.sackM[i] : zero);
    this.sacks.instanceMatrix.needsUpdate = true;
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, _set: string | undefined, focus: THREE.Vector3, shotIdx = 0) {
    const mood = moodAt(t), A = MOODS[mood];
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, 10, 200);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, 500);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1200; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    this.updateLitter(t);
    // the sea: grey-brown and littered, then clean blue (pink-gold at dusk)
    const sk = seaClean(t);
    this.seaMat.color.copy(mixC("#6f7d78", mood === "dusk" ? "#d98a74" : "#2aa3c4", sk));
    const P = this.sea.geometry.attributes.position as THREE.BufferAttribute, B = this.seaBase, tide = 0.035 * Math.sin(t * 1.3);
    for (let i = 0; i < P.count; i++) {
      const x = B[i * 3], z = B[i * 3 + 2], near = clamp(1 - z / 40);
      P.setY(i, tide + near * (0.04 * Math.sin(z * 0.9 - t * 1.8 + x * 0.05) + 0.02 * Math.sin(x * 0.3 + t * 0.9)) + (1 - near) * 0.025 * Math.sin(x * 0.05 + z * 0.07 - t * 0.6));
    }
    P.needsUpdate = true; this.sea.geometry.computeVertexNormals();
    // foam: the swash line follows the tide up and down the sand; crests run in and break
    const swashZ = -tide / 0.045 + 0.1;
    this.foam[0].position.set(0, tide + 0.02 + groundAt(0, swashZ) * 0, swashZ);
    for (let k = 1; k < 3; k++) { const u = ((t * 0.32 + k * 0.5) % 1); this.foam[k].position.set(0, tide + 0.07, swashZ + 7 * (1 - u)); (this.foam[k].material as THREE.MeshLambertMaterial).opacity = Math.sin(Math.PI * u) * 0.9; }
    (this.foam[0].material as THREE.MeshLambertMaterial).opacity = 0.9;
    const fm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    this.floatAt.forEach((f, i) => {
      const s = f.s * (1 - seg(sk, (i % 10) / 12, (i % 10) / 12 + 0.15));
      fm.compose(v.set(f.x + 0.3 * Math.sin(t * 0.7 + i), tide + 0.04 + 0.05 * Math.sin(f.z * 0.9 - t * 1.8 + f.x * 0.05), f.z), q.setFromEuler(e.set(0.4 * Math.sin(t + i), f.r, 0.3 * Math.cos(t * 1.3 + i))), s3.set(s, s * 0.5, s));
      this.floating.setMatrixAt(i, fm);
    });
    this.floating.instanceMatrix.needsUpdate = true;
    // the crowd: from "thousands" until the award
    const crowdOn = t > T.thousands - 0.3 && t < T.un - 0.1;
    this.crowd.visible = this.heads.visible = crowdOn;
    if (crowdOn) {
      this.crowdAt.forEach((p, i) => {
        const s = back(seg(t, p.t0, p.t0 + 0.35)), bob = 0.08 * Math.max(0, Math.sin(t * 4 + i));
        fm.compose(v.set(p.x, groundAt(p.x, p.z) - bob, p.z), q.set(0, 0, 0, 1), s3.set(s, s * (1 - bob * 2), s));
        this.crowd.setMatrixAt(i, fm); this.heads.setMatrixAt(i, fm);
      });
      this.crowd.instanceMatrix.needsUpdate = true; this.heads.instanceMatrix.needsUpdate = true;
    }
    // the award: rises out of a burst of light and spins
    const aw = t > T.un - 0.1 && t < T.andThen - 0.1;
    this.trophy.visible = aw;
    if (aw) {
      const u = back(seg(t, T.champion - 0.35, T.champion + 0.15));
      this.trophy.scale.setScalar(Math.max(0.001, u) * 1.1);
      this.trophy.rotation.y = (1 - eout(seg(t, T.champion - 0.35, T.champion + 0.8))) * 9 + t * 0.6;
      this.globe.rotation.y = t * 1.5;
      this.halo.material.opacity = 0.35 + 0.15 * Math.sin(t * 5);
    }
    // the hatchlings: dig out of the nests, then scurry down to the waves
    const hatch = t > T.andThen - 0.1;
    this.nests.visible = hatch;
    this.turtles.forEach((tt, i) => {
      const u = t - tt.t0;
      tt.g.visible = hatch && u > 0;
      if (!tt.g.visible) return;
      const out = eout(seg(u, 0, 0.5)), run = Math.max(0, u - 0.5);
      const z = tt.z0 + run * tt.v * 0.62, x = tt.x0 + Math.sin(run * 1.3 + i) * 0.12 + tt.w * run * 0.3;
      const swim = z > swashZ - 0.2;
      tt.g.position.set(x, groundAt(x, z) - 0.14 * (1 - out) + (swim ? Math.max(0, tide - groundAt(x, z)) : 0), z);
      tt.g.rotation.set(0, 0.25 * Math.sin(run * 6 + i) + tt.w * 0.4, 0.12 * Math.sin(run * 12 + i));
      const fl = Math.sin(run * 12 + i);
      tt.fl.forEach((f, k) => (f.rotation.y = (k % 2 ? -1 : 1) * (k < 2 ? 0.6 * fl : -0.4 * fl)));
    });
    for (const L of this.litter) L.mesh.frustumCulled = false;
    this.sacks.frustumCulled = this.floating.frustumCulled = this.crowd.frustumCulled = this.heads.frustumCulled = false;
    // palms sway in the sea breeze; kites dance; ships creep along the horizon
    this.crowns.forEach((c, i) => { c.rotation.z = 0.06 * Math.sin(t * 1.3 + i * 0.7); c.rotation.x = 0.04 * Math.sin(t * 0.9 + i); });
    this.kites.forEach((k, i) => {
      const bx = -40 + i * 16, bz = -20 - (i % 3) * 8;
      k.position.set(bx + 3 * Math.sin(t * 0.6 + i), 24 + (i % 3) * 5 + 2 * Math.sin(t * 0.8 + i * 2), bz);
      k.rotation.set(0.2 * Math.sin(t * 1.1 + i), 0.5 * Math.sin(t * 0.4 + i), 0.35 * Math.sin(t * 1.7 + i));
      k.children[1].rotation.z = 0.3 * Math.sin(t * 3 + i);
    });
    this.ships.forEach((sh, i) => (sh.position.x = -300 + i * 190 + t * (i < 3 ? 1.2 : 0.6)));
    // glints: little flashes on the water, thickest on the path toward the sun
    const toSun = new THREE.Vector2(sd.x, sd.z).normalize(), gm = new THREE.Matrix4(), gv = new THREE.Vector3(), gs = new THREE.Vector3(), gq = new THREE.Quaternion();
    for (let i = 0; i < 700; i++) {
      const along = 4 + Math.pow(hrand(i, 1), 1.6) * 260, side = (hrand(i, 2) - 0.5) * (i < 420 ? 10 + along * 0.15 : 300);
      const gx = cam.position.x * 0 + toSun.x * along - toSun.y * side, gz = Math.max(1.5, toSun.y * along + toSun.x * side + 2);
      const tw = Math.max(0, Math.sin(t * (3 + hrand(i, 3) * 5) + i)) ** 6;
      const sz = tw * (0.2 + along * 0.012) * (mood === "dusk" ? 3.5 : mood === "haze" ? 0.7 : 1.4) * (0.4 + 0.6 * sk);
      gm.compose(gv.set(gx, tide + 0.12, gz), gq, gs.set(sz * 3, 1, sz));
      this.glints.setMatrixAt(i, gm);
    }
    this.glints.instanceMatrix.needsUpdate = true;
    (this.glints.material as THREE.MeshBasicMaterial).color.set(mood === "dusk" ? "#ffd08a" : "#fffbea");
    this.sunDisc.visible = mood === "dusk";
    this.sunDisc.position.copy(cam.position).addScaledVector(sd, 3000);
    // strollers and joggers
    const crowdN = t < T.started ? 0.35 : t < T.andThen ? 0.6 : 0.45;
    this.walkAt.forEach((w, i) => {
      const on = w.on < crowdN, x = ((w.x + t * w.v + 150) % 300 + 300) % 300 - 150, bob = 0.06 * Math.abs(Math.sin(t * 6 * Math.abs(w.v) + w.ph));
      const ss = on && Math.hypot(x - START.x, w.z - START.z) > 9 && !(Math.abs(x) < 6 && w.z > -16 && w.z < -2) ? 1 : 0;
      gm.compose(gv.set(x, groundAt(x, w.z) + bob, w.z), gq.set(0, 0, 0, 1), gs.set(ss, ss, ss));
      this.walkers.setMatrixAt(i, gm); this.wheads.setMatrixAt(i, gm);
    });
    this.walkers.instanceMatrix.needsUpdate = true; this.wheads.instanceMatrix.needsUpdate = true;
    // gulls wheeling over the water
    this.birds.forEach((b, i) => {
      const a = t * (0.3 + i * 0.03) + i * 1.3, R = 10 + (i % 8) * 4;
      b.position.set(Math.cos(a) * R + (i - 8) * 6, 9 + (i % 8) * 1.6 + Math.sin(t + i), (i < 8 ? 8 : -24) + Math.sin(a) * R * 0.5);
      b.rotation.y = -a; const f = Math.sin(t * 8 + i) * 0.5;
      b.children.forEach((w) => { if (w.name === "l") w.rotation.z = f; else if (w.name === "r") w.rotation.z = -f; });
    });
  }
}

export { ease, lerp, deg, eout };
