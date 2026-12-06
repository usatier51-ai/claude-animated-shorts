// The sets of THE MAN WHO SAVED THE WORLD BY DOING NOTHING, side by side along x (one shown at a time):
//  BUNKER - the Soviet early-warning command room, night duty: green-and-cream concrete walls, a giant wall screen
//           with a world map (calm green radar; then LAUNCH and missile tracks from America), rows of consoles with
//           blinking lamps, Petrov's desk with the red phone, the launch lamp and the big red button under glass,
//           a wall clock, rotating red alarm beacons. Lit by fluorescent strips; the whole room pulses red in the alarm.
//  YARD   - the bunker compound outside: a concrete blockhouse with a lit door, a radar dish turning on its lattice
//           tower, masts with blinking red lights, pines, a fence, a sweeping searchlight, the moon; morning later.
//  SPACE  - the warning satellite over the Earth; low sunlight glints off high clouds over America.
// Units: metres.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex, earthTex, starTex, solarTex } from "./paint";
import { Solids } from "./city";
import {
  T, YARD, SPACE, DESK, PHONE, BUTTON, SCREEN, CLOCK, EARTH, SAT, groundAt, setMood, missilesAt, alarmAt, dawnAt,
  hrand, seg, ease, back, eout, clamp, lerp, deg, inT, type Mood,
} from "./story";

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
const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const [c, g] = canvas(w, h); draw(g); const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
type CanvasTex = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
const canvasTex = (w: number, h: number): CanvasTex => { const [cv, g] = canvas(w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, g, tex: t, key: "" }; };
const wrap9 = (W: number, H: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) fn(ox, oy); };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string, sx = 1, sy = 1) => {
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.save(); g.translate(x, y); g.scale(sx, sy); g.fillStyle = gr; g.fillRect(-r1, -r1, 2 * r1, 2 * r1); g.restore();
};
const star5 = (g: CanvasRenderingContext2D, x: number, y: number, R: number) => { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? R * 0.4 : R, a = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };

// ---------------- painted textures ----------------
/** Soviet institutional wall: a green painted dado below a cream upper wall, panel seams, scuffs (seamless in x) */
const wallTex = () => {
  const W = 512, H = 512, [c, g] = canvas(W, H), r = rng(3);
  g.fillStyle = "#e4dcc2"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#3f6a58"; g.fillRect(0, H * 0.66, W, H * 0.34);
  g.fillStyle = "#2c4a3e"; g.fillRect(0, H * 0.655, W, 8);
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H; wrap9(W, 0, (ox) => blob(g, x + ox, y, 2, 20 + r() * 50, r() < 0.5 ? "rgba(120,110,90,0.14)" : "rgba(255,255,240,0.18)", "rgba(255,255,255,0)")); }
  g.fillStyle = "rgba(60,60,50,0.28)"; g.fillRect(0, 0, 3, H); g.fillRect(W / 2, 0, 3, H);
  return tex(c);
};
const floorTex = () => textTex(512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#7e8478" : "#6f766c"; g.fillRect(i * 64, j * 64, 64, 64); }
  g.fillStyle = "rgba(30,30,30,0.25)"; for (let k = 0; k <= 8; k++) { g.fillRect(k * 64 - 1, 0, 2, 512); g.fillRect(0, k * 64 - 1, 512, 2); }
  const r = rng(8); for (let i = 0; i < 50; i++) blob(g, r() * 512, r() * 512, 2, 10 + r() * 30, "rgba(40,40,30,0.12)", "rgba(0,0,0,0)");
});
const concreteTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(12);
  g.fillStyle = "#b9bdb6"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 2, 12 + r() * 50, r() < 0.5 ? "rgba(90,95,90,0.2)" : "rgba(255,255,250,0.2)", "rgba(255,255,255,0)")); }
  g.fillStyle = "rgba(60,64,60,0.35)"; for (let k = 0; k < 4; k++) { g.fillRect(0, k * 128, S, 3); g.fillRect(k * 128 + (k % 2) * 64, 0, 3, S); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(70,60,50,0.25)"; g.fillRect(r() * S, r() * S, 2, 8 + r() * 30); }
  return tex(c);
};
const grassTex = () => {
  const S = 512, [c, g] = canvas(S, S), r = rng(5);
  g.fillStyle = "#e9eadb"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) { const x = r() * S, y = r() * S; wrap9(S, S, (ox, oy) => blob(g, x + ox, y + oy, 3, 20 + r() * 60, r() < 0.5 ? "rgba(150,160,120,0.4)" : "rgba(255,255,240,0.4)", "rgba(255,255,255,0)")); }
  g.lineWidth = 1.6;
  for (let i = 0; i < 1100; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? "rgba(80,110,60,0.5)" : "rgba(120,140,80,0.45)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7); g.stroke(); }
  return tex(c);
};
/** soft cloud swirls for the cloud shell over the Earth (alpha) */
const cloudShellTex = () => {
  const [c, g] = canvas(2048, 1024), r = rng(41);
  g.clearRect(0, 0, 2048, 1024);
  for (let i = 0; i < 300; i++) {
    const x = r() * 2048, y = 120 + r() * 780, w = 20 + r() * 110;
    g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, w, w * (0.2 + r() * 0.25), (r() - 0.5) * 0.6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- the world map on the big screen ----------------
type LL = [number, number][];
const NAM: LL = [[-168, 66], [-140, 70], [-100, 72], [-80, 72], [-62, 60], [-55, 50], [-70, 44], [-76, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 16], [-85, 10], [-80, 8], [-90, 15], [-105, 22], [-117, 32], [-124, 40], [-125, 49], [-135, 58], [-152, 60], [-165, 62]];
const GRL: LL = [[-50, 82], [-25, 82], [-20, 70], [-45, 60], [-55, 70]];
const SAM: LL = [[-80, 8], [-60, 10], [-35, -6], [-40, -22], [-58, -38], [-68, -55], [-75, -45], [-72, -20], [-81, -5]];
const EUR: LL = [[-10, 36], [-9, 43], [-2, 48], [5, 52], [10, 58], [5, 62], [15, 70], [30, 71], [50, 69], [70, 73], [100, 77], [140, 72], [180, 68], [180, 62], [160, 58], [142, 52], [135, 43], [121, 40], [122, 30], [110, 20], [105, 10], [100, 3], [95, 15], [80, 10], [72, 20], [60, 25], [50, 30], [35, 30], [28, 40], [20, 38], [12, 44], [3, 42]];
const AFR: LL = [[-17, 21], [-10, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [35, -25], [20, -35], [12, -17], [9, 4], [-8, 5], [-17, 14]];
const AUS: LL = [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [135, -35], [115, -34]];
const USSR: LL = [[22, 55], [28, 70], [50, 69], [70, 73], [100, 77], [140, 72], [180, 68], [180, 62], [160, 58], [142, 52], [135, 43], [120, 50], [90, 50], [80, 45], [60, 40], [50, 40], [40, 44], [30, 47]];
const USA: LL = [[-125, 49], [-95, 49], [-83, 46], [-67, 45], [-70, 41], [-76, 35], [-81, 25], [-97, 26], [-106, 31], [-117, 32], [-124, 40]];
const SW = 2048, SH = Math.round(2048 * SCREEN.h / SCREEN.w);
const mx = (lon: number) => ((lon + 180) / 360) * SW, my = (lat: number) => ((85 - lat) / 145) * SH;
/** the five launch sites in the US (Montana) and the target near Moscow */
const SITES = [[-111, 47.5], [-104, 46], [-108, 44], [-100, 48], [-97, 44]].map(([lo, la]) => [mx(lo), my(la)]);
const TARGET = [mx(37.6), my(55.7)];
/** when each missile track appears */
export const launchT = (k: number) => (k === 0 ? T.launched : k === 1 ? T.another : T.five + (k - 2) * 0.14);
/** the hook: a dozen tracks crossing both ways, flaring on "nuclear war" */
const WAR = Array.from({ length: 14 }, (_, k) => {
  const from = k % 2 ? [mx(-100 + 10 * hrand(k, 1)), my(38 + 10 * hrand(k, 2))] : [mx(40 + 60 * hrand(k, 3)), my(50 + 12 * hrand(k, 4))];
  const to = k % 2 ? [mx(30 + 70 * hrand(k, 5)), my(48 + 14 * hrand(k, 6))] : [mx(-118 + 40 * hrand(k, 7)), my(32 + 14 * hrand(k, 8))];
  return { from, to, t0: T.nuclear - 0.35 + k * 0.05 };
});

// ---------------- moods ----------------
type MoodP = { top: string; hor: string; fog: string; sun: number[]; sunCol: string; lit: number[]; shade: number[]; lift: number[]; sat: number; char: number[]; glow: number; near: number; far: number; bg: string | null };
const MOODS: Record<Mood, MoodP> = {
  bunker: { top: "#0b1220", hor: "#0b1220", fog: "#1b2a33", sun: [0.25, 0.9, 0.55], sunCol: "#e8fff4", lit: [1.25, 1.42, 1.38], shade: [0.34, 0.42, 0.52], lift: [0.04, 0.07, 0.1], sat: 1.05, char: [0.92, 1.0, 1.0], glow: 0, near: 14, far: 60, bg: "#0b1418" },
  alarm: { top: "#200808", hor: "#200808", fog: "#3a0e10", sun: [0.25, 0.9, 0.55], sunCol: "#ffd8d0", lit: [1.7, 0.5, 0.42], shade: [0.32, 0.08, 0.1], lift: [0.08, 0.01, 0.02], sat: 1.0, char: [1.0, 0.62, 0.58], glow: 0, near: 12, far: 55, bg: "#1a0505" },
  night: { top: "#0a1436", hor: "#2a3d6e", fog: "#22325a", sun: [0.45, 0.55, -0.7], sunCol: "#b8ccff", lit: [0.62, 0.74, 1.12], shade: [0.14, 0.18, 0.34], lift: [0.03, 0.05, 0.12], sat: 0.95, char: [0.62, 0.72, 0.98], glow: 0.2, near: 40, far: 260, bg: null },
  dawn: { top: "#4f86d8", hor: "#ffc89a", fog: "#e8c2a8", sun: [-0.7, 0.22, -0.65], sunCol: "#ffd2a0", lit: [1.8, 1.4, 1.05], shade: [0.38, 0.4, 0.66], lift: [0.06, 0.06, 0.12], sat: 1.08, char: [1.0, 0.92, 0.86], glow: 1.1, near: 60, far: 420, bg: null },
  space: { top: "#000000", hor: "#000000", fog: "#000000", sun: [-0.7, 0.45, 0.55], sunCol: "#fff6e8", lit: [1.15, 1.1, 1.04], shade: [0.1, 0.12, 0.22], lift: [0.02, 0.03, 0.07], sat: 1.12, char: [1, 1, 1], glow: 0, near: 5000, far: 9000, bg: "#03050e" },
};
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const mixA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));
const mixMood = (a: MoodP, b: MoodP, k: number): MoodP => ({
  top: mixC(a.top, b.top, k).getStyle(), hor: mixC(a.hor, b.hor, k).getStyle(), fog: mixC(a.fog, b.fog, k).getStyle(), sun: mixA(a.sun, b.sun, k),
  sunCol: mixC(a.sunCol, b.sunCol, k).getStyle(), lit: mixA(a.lit, b.lit, k), shade: mixA(a.shade, b.shade, k), lift: mixA(a.lift, b.lift, k),
  sat: lerp(a.sat, b.sat, k), char: mixA(a.char, b.char, k), glow: lerp(a.glow, b.glow, k), near: lerp(a.near, b.near, k), far: lerp(a.far, b.far, k), bg: k < 0.5 ? a.bg : b.bg,
});
/** the alarm pulse: the beacons sweep twice a second; the room light throbs with them */
export const pulseAt = (t: number) => alarmAt(t) * (0.55 + 0.45 * Math.cos((t - T.suddenly) * Math.PI * 4));

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 2.8);
  sky: THREE.Mesh; stars: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.2, 1) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, time: { value: 0 } };
  fog = new THREE.Fog("#ffffff", 300, 4000);
  sets: Record<string, THREE.Group> = { bunker: new THREE.Group(), yard: new THREE.Group(), space: new THREE.Group() };
  // bunker
  screen!: CanvasTex; radars: CanvasTex[] = []; lamps!: THREE.InstancedMesh; lampAt: { kind: number; ph: number }[] = []; strips: THREE.Mesh[] = [];
  beacons: { g: THREE.Group; lamp: THREE.Mesh; glow: THREE.Sprite }[] = []; launchLamp!: THREE.Mesh; handset!: THREE.Group; secH!: THREE.Mesh; minH!: THREE.Mesh; hourH!: THREE.Mesh;
  qmarks: THREE.Sprite[] = []; deskGlow!: THREE.Sprite; button!: THREE.Group; buttonGlow!: THREE.Sprite; screenGlow!: THREE.Sprite;
  // yard
  dish!: THREE.Group; redLights: THREE.Sprite[] = []; search!: THREE.Mesh; door!: THREE.Mesh; windows: THREE.Mesh[] = []; yardGlows: THREE.Sprite[] = [];
  // space
  earth!: THREE.Mesh; cloudShell!: THREE.Mesh; sat!: THREE.Group; glints: THREE.Sprite[] = []; sunDisc!: THREE.Sprite; atmo!: THREE.Sprite;
  glintAt: THREE.Vector3[] = []; lensAt = new THREE.Vector3();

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
    this.stars.layers.set(NOINK); this.stars.renderOrder = -9; this.stars.frustumCulled = false; Rt.add(this.stars);
    this.buildBunker(this.sets.bunker); this.buildYard(this.sets.yard); this.buildSpace(this.sets.space);
  }

  // ======================= BUNKER =======================
  buildBunker(G: THREE.Group) {
    const sol = new Solids(), r = rng(21);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), lam({ map: (() => { const t = floorTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.5, 4.5); return t; })() }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 0); fl.receiveShadow = true; G.add(fl);
    // walls: green dado, cream upper; the ceiling; nothing casts the sun's shadow but the furniture
    const wt = wallTex(); wt.repeat.set(4, 1);
    const wallM = lam({ map: wt });
    const back = box(18, 5.6, 0.3, wallM, 0, 2.8, -7.1); back.receiveShadow = true; G.add(back);
    const wtS = wallTex(); wtS.repeat.set(4, 1);
    for (const sx of [-1, 1]) { const w = box(0.3, 5.6, 18, lam({ map: wtS }), sx * 9, 2.8, 0); w.receiveShadow = true; G.add(w); }
    const ceil = box(18, 0.3, 18, lam({ color: "#8f9890" }), 0, 5.75, 0); G.add(ceil);
    sol.box(18, 0.25, 0.12, "#2c3a33", 0, 0.12, -6.9); for (const sx of [-1, 1]) sol.box(0.12, 0.25, 18, "#2c3a33", sx * 8.84, 0.12, 0);
    // ceiling: beams, pipes, vents; fluorescent strips (self-lit)
    for (let k = -3; k <= 3; k++) sol.box(18, 0.3, 0.35, "#7c857e", 0, 5.45, k * 2.6);
    for (const [x, rr, col] of [[-8.3, 0.16, "#6a7a70"], [-7.8, 0.1, "#a8432e"], [8.3, 0.14, "#6a7a70"], [7.9, 0.08, "#c9a24a"]] as const) { const g = new THREE.CylinderGeometry(rr, rr, 18, 10); g.rotateX(Math.PI / 2); sol.add(g, col, x, 5.1, 0); }
    for (let k = 0; k < 6; k++) { const s = selfLit(box(2.2, 0.06, 0.26, basic({ color: "#e8fff2" }), (k % 2 ? 3 : -3), 5.28, -5.5 + Math.floor(k / 2) * 4.4)); G.add(s); this.strips.push(s); sol.box(2.4, 0.08, 0.36, "#5a625c", s.position.x, 5.34, s.position.z); }
    // the big screen: frame, the screen itself (drawn per frame), a glow it throws
    this.screen = canvasTex(SW, SH);
    const sm = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), basic({ map: this.screen.tex })));
    sm.position.set(SCREEN.x, SCREEN.y, SCREEN.z + 0.12); G.add(sm);
    sol.box(SCREEN.w + 0.4, SCREEN.h + 0.4, 0.2, "#2a302c", SCREEN.x, SCREEN.y, SCREEN.z);
    sol.box(SCREEN.w + 0.6, 0.18, 0.4, "#3a423c", SCREEN.x, SCREEN.y - SCREEN.h / 2 - 0.25, SCREEN.z + 0.1);
    this.screenGlow = glowSprite("#4fd8a8", 14); this.screenGlow.position.set(SCREEN.x, SCREEN.y, SCREEN.z + 1.5); (this.screenGlow.material as THREE.SpriteMaterial).opacity = 0.25; G.add(this.screenGlow);
    // red star emblem over the screen, a slogan banner, two small radar scopes either side
    const em = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), lam({ map: textTex(256, 256, (g) => { g.fillStyle = "#f2c230"; star5(g, 128, 128, 120); g.fill(); g.fillStyle = "#d8322a"; star5(g, 128, 128, 100); g.fill(); }), transparent: true, alphaTest: 0.3 })));
    em.position.set(0, 5.25, -6.93); em.layers.set(0); G.add(em);
    for (const sx of [-1, 1]) {
      const rc = canvasTex(256, 256); this.radars.push(rc);
      const m = selfLit(new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), basic({ map: rc.tex }))); m.position.set(sx * 6.3, 3.2, -6.92); G.add(m);
      sol.cyl(0.72, 0.72, 0.16, "#2a302c", sx * 6.3, 3.2, -6.98, 32);
    }
    // the consoles under the screen: a long sloped bank of panels with rows of lamps
    const lampPos: THREE.Vector3[] = [];
    for (let k = 0; k < 6; k++) {
      const cx = -4.6 + k * 1.84;
      sol.box(1.76, 0.9, 0.9, "#5d6e64", cx, 0.45, -5.6);
      const top = new THREE.BoxGeometry(1.76, 0.08, 0.72); top.rotateX(-0.45); sol.add(top, "#7c8f82", cx, 1.02, -5.55);
      sol.box(1.76, 0.55, 0.12, "#4f5f56", cx, 1.32, -5.98);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) lampPos.push(new THREE.Vector3(cx - 0.7 + i * 0.2, 1.42 - j * 0.12, -5.9));
      for (let i = 0; i < 6; i++) lampPos.push(new THREE.Vector3(cx - 0.6 + i * 0.24, 1.0 + 0.08, -5.42));
    }
    // side consoles with CRT screens for the duty crew, filing cabinets, a door, an extinguisher, a map board
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const z = -3.6 + k * 2.6, x = sx * 6.7;
        sol.box(1.4, 0.85, 1.6, "#5d6e64", x, 0.42, z);
        sol.box(0.6, 0.55, 0.6, "#3a423c", x - sx * 0.1, 1.15, z);
        const crt = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.36), basic({ map: textTex(128, 104, (g) => { g.fillStyle = "#0a2a1a"; g.fillRect(0, 0, 128, 104); g.fillStyle = "#5fff9a"; for (let l = 0; l < 8; l++) g.fillRect(8, 8 + l * 12, 20 + hrand(l + k * 9, sx) * 90, 5); }) })));
        crt.position.set(x - sx * 0.42, 1.17, z); crt.rotation.y = -sx * Math.PI / 2; G.add(crt);
        for (let i = 0; i < 6; i++) lampPos.push(new THREE.Vector3(x - sx * 0.71, 0.75, z - 0.6 + i * 0.24));
      }
      sol.box(0.6, 1.4, 0.6, "#6a7a70", sx * 8.4, 0.7, 3.2); sol.box(0.6, 1.4, 0.6, "#6a7a70", sx * 8.4, 0.7, 3.85);
    }
    sol.box(0.08, 2.3, 1.3, "#5a4636", -8.82, 1.15, 5.2); sol.box(0.1, 0.06, 0.1, "#c9a24a", -8.75, 1.1, 4.7);
    const exit = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.25), basic({ map: textTex(240, 100, (g) => { g.fillStyle = "#1f9a4a"; g.fillRect(0, 0, 240, 100); g.fillStyle = "#fff"; g.font = "900 54px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ВЫХОД", 120, 54); }) })));
    exit.position.set(-8.82, 2.6, 5.2); exit.rotation.y = Math.PI / 2; G.add(exit);
    sol.cyl(0.11, 0.11, 0.55, "#d8322a", 8.6, 0.38, -1.5, 12); sol.cyl(0.03, 0.03, 0.12, "#2a2a2a", 8.6, 0.72, -1.5, 6);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), lam({ map: textTex(480, 300, (g) => { g.fillStyle = "#e9e2cc"; g.fillRect(0, 0, 480, 300); g.strokeStyle = "#3f5a4e"; g.lineWidth = 10; g.strokeRect(0, 0, 480, 300); g.fillStyle = "#d8322a"; g.font = "900 34px sans-serif"; g.fillText("ДЕЖУРНЫЙ", 30, 50); g.fillStyle = "#3a3a3a"; for (let l = 0; l < 7; l++) g.fillRect(30, 80 + l * 30, 150 + hrand(l, 2) * 250, 10); }) }));
    board.position.set(8.82, 2.6, -2.6); board.rotation.y = -Math.PI / 2; G.add(board);
    // the clock
    const cf = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), lam({ map: textTex(256, 256, (g) => { g.fillStyle = "#fbf7ee"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 16; g.strokeStyle = "#2a2a2a"; g.stroke(); g.fillStyle = "#2a2a2a"; for (let k = 0; k < 60; k++) { const a = (k / 60) * 6.283, L = k % 5 ? 6 : 18; g.save(); g.translate(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.rotate(a); g.fillRect(-L / 2, -3, L, k % 5 ? 4 : 8); g.restore(); } g.fillStyle = "#d8322a"; star5(g, 128, 168, 14); g.fill(); }) }));
    cf.position.set(CLOCK.x, CLOCK.y, CLOCK.z + 0.12); G.add(cf);
    sol.cyl(0.56, 0.56, 0.12, "#2a2a2a", CLOCK.x, CLOCK.y, CLOCK.z + 0.04, 40);
    const hand = (L: number, w: number, col: string, z: number) => { const g = new THREE.BoxGeometry(w, L, 0.012); g.translate(0, L * 0.4, 0); const m = new THREE.Mesh(g, lam({ color: col })); m.position.set(CLOCK.x, CLOCK.y, CLOCK.z + z); G.add(m); return m; };
    this.hourH = hand(0.26, 0.045, "#1a1a1a", 0.14); this.minH = hand(0.38, 0.032, "#1a1a1a", 0.15); this.secH = hand(0.44, 0.014, "#d8322a", 0.16);
    // rotating red alarm beacons: two over the screen corners and one over the door
    for (const [x, y, z] of [[-5.0, 5.2, -6.7], [5.0, 5.2, -6.7], [-8.6, 3.2, 3.6]] as const) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const lamp = selfLit(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.3, 16), basic({ color: "#6a1410" }))); g.add(lamp);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16), lam({ color: "#2a2a2a" })); cage.position.y = -0.18; g.add(cage);
      const beams = new THREE.Group(); beams.name = "beams";
      for (const s of [-1, 1]) {
        const cg = new THREE.ConeGeometry(1.3, 6, 24, 1, true); cg.translate(0, -3, 0); cg.rotateZ(s * Math.PI / 2);
        const b = selfLit(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: "#ff2a1a", transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }))); beams.add(b);
      }
      g.add(beams);
      const glow = glowSprite("#ff3020", 2.2); g.add(glow);
      G.add(g); this.beacons.push({ g, lamp, glow });
    }
    // Petrov's desk: wood top on a grey-green metal body; the red phone, the launch lamp, the big red button under
    // glass, a small monitor, papers, a mug, a green desk lamp; his chair behind
    const D = DESK;
    sol.box(2.4, 0.08, 1.0, "#7a5a3a", D.x, 0.92, D.z + 0.05);
    sol.box(2.3, 0.86, 0.9, "#5d6e64", D.x, 0.45, D.z);
    sol.box(2.3, 0.04, 0.02, "#3a423c", D.x, 0.7, D.z + 0.46); sol.box(0.5, 0.04, 0.02, "#c9a24a", D.x - 0.6, 0.55, D.z + 0.46); sol.box(0.5, 0.04, 0.02, "#c9a24a", D.x + 0.6, 0.55, D.z + 0.46);
    // a sloped instrument panel at the front of the desk
    const pan = new THREE.BoxGeometry(1.2, 0.04, 0.32); pan.rotateX(0.5); sol.add(pan, "#4f5f56", D.x - 0.25, 1.02, D.z + 0.32);
    for (let i = 0; i < 6; i++) lampPos.push(new THREE.Vector3(D.x - 0.7 + i * 0.18, 1.06, D.z + 0.33));
    this.launchLamp = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.15), basic({ map: textTex(336, 120, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 336, 120); g.fillStyle = "#1a1a1a"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("СТАРТ", 168, 64); }), color: "#5a1410" })));
    this.launchLamp.position.set(D.x - 0.35, 1.2, D.z + 0.335); G.add(this.launchLamp);
    sol.box(0.48, 0.2, 0.06, "#2a302c", D.x - 0.35, 1.2, D.z + 0.3);
    // the phone (red, rotary), handset on its cradle
    const P = PHONE;
    sol.box(0.3, 0.1, 0.24, "#c8241c", P.x, P.y + 0.05, P.z); const wedge = new THREE.BoxGeometry(0.28, 0.06, 0.18); wedge.rotateX(0.35); sol.add(wedge, "#c8241c", P.x, P.y + 0.12, P.z + 0.01);
    sol.cyl(0.075, 0.075, 0.02, "#f4efe4", P.x, P.y + 0.15, P.z + 0.04, 20); sol.cyl(0.03, 0.03, 0.025, "#c8241c", P.x, P.y + 0.16, P.z + 0.04, 12);
    this.handset = new THREE.Group();
    { const hm = lam({ color: "#c8241c" }); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 10), hm); bar.rotation.z = Math.PI / 2; this.handset.add(bar);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.06, 12), hm); cup.position.set(s * 0.13, -0.03, 0); this.handset.add(cup); } }
    this.handset.position.set(P.x, P.y + 0.2, P.z - 0.04); shadows(this.handset); G.add(this.handset);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 30, Math.PI * 1.4), lam({ color: "#8a1c16" })); cord.position.set(P.x + 0.2, P.y + 0.05, P.z - 0.05); cord.rotation.set(Math.PI / 2, 0, 0.4); G.add(cord);
    // the big red button under a clear hinged cover, with yellow-and-black hazard stripes
    const B = BUTTON; this.button = new THREE.Group(); this.button.position.set(B.x, B.y, B.z);
    { const hz = textTex(128, 128, (g) => { for (let k = -4; k < 8; k++) { g.fillStyle = k % 2 ? "#1a1a1a" : "#f2c230"; g.beginPath(); g.moveTo(k * 24, 0); g.lineTo(k * 24 + 24, 0); g.lineTo(k * 24 + 24 - 128, 128); g.lineTo(k * 24 - 128, 128); g.fill(); } });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.26), lam({ map: hz })); base.position.y = 0.025; this.button.add(base);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.03, 24), lam({ color: "#2a2a2a" })); ring.position.y = 0.065; this.button.add(ring);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.072, 0.05, 24), lam({ color: "#e0281c" })); cap.position.y = 0.1; this.button.add(cap);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#ff4a3a" })); dome.scale.y = 0.35; dome.position.y = 0.125; this.button.add(dome);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), new THREE.MeshLambertMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.28, depthWrite: false }));
      cover.position.y = 0.11; this.button.add(cover);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.24, 0.12, 0.24)), new THREE.LineBasicMaterial({ color: "#e8f6ff" })); edge.position.y = 0.11; edge.layers.set(NOINK); this.button.add(edge);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.05), lam({ map: textTex(240, 50, (g) => { g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 240, 50); g.fillStyle = "#d8322a"; g.font = "900 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ПУСК", 120, 27); }) })); lbl.position.set(0, 0.03, 0.131); this.button.add(lbl); }
    shadows(this.button); this.button.children.forEach((c) => { if ((c as any).material?.transparent) c.castShadow = false; });
    G.add(this.button);
    this.buttonGlow = glowSprite("#ff3a2a", 0.5); this.buttonGlow.position.set(B.x, B.y + 0.12, B.z); G.add(this.buttonGlow);
    // monitor, papers, mug, desk lamp
    sol.box(0.42, 0.36, 0.36, "#d8d2bf", D.x + 0.95, 1.14, D.z - 0.2);
    const mon = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), basic({ map: textTex(160, 120, (g) => { g.fillStyle = "#082414"; g.fillRect(0, 0, 160, 120); g.fillStyle = "#6fffa8"; g.font = "700 14px monospace"; ["СИСТЕМА ОКО", "СПУТНИК 5", "НОРМА", "", "> _"].forEach((s, k) => g.fillText(s, 8, 20 + k * 20)); }) })));
    mon.position.set(D.x + 0.95, 1.16, D.z - 0.015); G.add(mon);
    sol.box(0.3, 0.01, 0.4, "#f4f1e6", D.x - 0.25, 0.965, D.z - 0.15, 0.2); sol.box(0.3, 0.01, 0.4, "#ece6d2", D.x - 0.2, 0.975, D.z - 0.12, -0.1);
    sol.cyl(0.045, 0.04, 0.1, "#f4efe4", D.x + 0.4, 1.01, D.z - 0.3, 12);
    sol.cyl(0.05, 0.07, 0.03, "#2a2a2a", D.x - 1.0, 0.975, D.z - 0.25, 12); sol.cyl(0.012, 0.012, 0.35, "#c9a24a", D.x - 1.0, 1.15, D.z - 0.25, 6);
    const shadeG = new THREE.CylinderGeometry(0.06, 0.16, 0.12, 16, 1, true); sol.add(shadeG, "#2f8a5a", D.x - 1.0, 1.34, D.z - 0.2);
    this.deskGlow = glowSprite("#ffe6a8", 1.2); this.deskGlow.position.set(D.x - 1.0, 1.2, D.z - 0.15); G.add(this.deskGlow);
    sol.box(0.55, 0.08, 0.5, "#3a2a22", D.x, 0.55, D.z - 0.9); sol.box(0.55, 0.65, 0.08, "#3a2a22", D.x, 0.9, D.z - 1.15); for (const [dx, dz] of [[-0.22, -0.68], [0.22, -0.68], [-0.22, -1.12], [0.22, -1.12]]) sol.box(0.04, 0.52, 0.04, "#2a2a2a", D.x + dx, 0.26, D.z + dz);
    const sm2 = sol.mesh(); shadows(sm2); G.add(sm2);
    // all the blinking lamps, one instanced mesh with per-lamp colour
    this.lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), basic({ color: "#ffffff" }), lampPos.length);
    const m4 = new THREE.Matrix4();
    lampPos.forEach((p, i) => { this.lamps.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); this.lampAt.push({ kind: Math.floor(r() * 4), ph: r() * 6.28 }); this.lamps.setColorAt(i, new THREE.Color("#3f9")); });
    this.lamps.layers.set(NOINK); G.add(this.lamps);
    // question marks that circle Petrov's head
    const qt = textTex(256, 256, (g) => { g.font = "900 220px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 22; g.strokeStyle = "#1b2230"; g.strokeText("?", 128, 140); g.fillStyle = "#ffd84a"; g.fillText("?", 128, 140); });
    for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: qt, transparent: true, depthWrite: false, fog: false })); s.layers.set(NOINK); s.scale.setScalar(0.4); s.renderOrder = 5; G.add(s); this.qmarks.push(s); }
  }
  drawScreen(t: number) {
    const A = alarmAt(t), blink = A > 0.5 && Math.cos((t - T.suddenly) * Math.PI * 4) > 0 ? 1 : 0;
    const n = missilesAt(t), hook = t < T.sept;
    const prog = (k: number) => clamp((t - launchT(k)) / 0.9);
    const war = hook ? seg(t, T.nuclear - 0.4, T.nuclear) * (1 - seg(t, T.almost, T.almost + 0.6)) : 0;
    const anim = (n > 0 && A > 0.01) || war > 0 ? Math.round(t * 15) : 0;
    const sweep = Math.round(((t * 0.45) % 1) * 60);
    const key = `${n}|${blink}|${anim}|${sweep}|${Math.round(A * 4)}|${hook ? 1 : 0}`;
    if (this.screen.key === key) return; this.screen.key = key;
    const g = this.screen.g, W = SW, H = SH;
    const alarm = A > 0.5;
    g.fillStyle = alarm ? "#14060a" : "#04141c"; g.fillRect(0, 0, W, H);
    // grid
    g.strokeStyle = alarm ? "rgba(255,80,70,0.18)" : "rgba(90,255,180,0.14)"; g.lineWidth = 2;
    for (let lo = -180; lo <= 180; lo += 30) { g.beginPath(); g.moveTo(mx(lo), 0); g.lineTo(mx(lo), H); g.stroke(); }
    for (let la = -60; la <= 80; la += 20) { g.beginPath(); g.moveTo(0, my(la)); g.lineTo(W, my(la)); g.stroke(); }
    const poly = (P: LL) => { g.beginPath(); P.forEach(([lo, la], k) => (k ? g.lineTo(mx(lo), my(la)) : g.moveTo(mx(lo), my(la)))); g.closePath(); };
    const land = alarm ? "#3a1a1e" : "#0f3a2e", edge = alarm ? "#ff6a5a" : "#5fffb0";
    for (const P of [NAM, GRL, SAM, EUR, AFR, AUS]) { poly(P); g.fillStyle = land; g.fill(); g.lineWidth = 4; g.strokeStyle = edge; g.stroke(); }
    poly(USSR); g.fillStyle = alarm ? "#5a2026" : "#1a5a44"; g.fill(); g.lineWidth = 5; g.strokeStyle = edge; g.stroke();
    poly(USA); g.fillStyle = alarm ? "#6a1a1a" : "#164a3a"; g.fill(); g.lineWidth = 5; g.stroke();
    g.font = "900 62px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = alarm ? "#ffb0a0" : "#8affc8";
    g.fillText("USA", mx(-98), my(38)); g.fillText("USSR", mx(90), my(62));
    // calm: the satellite's track and a radar sweep line
    if (!alarm && !hook) {
      g.strokeStyle = "rgba(140,255,200,0.6)"; g.setLineDash([18, 14]); g.lineWidth = 4; g.beginPath();
      for (let x = 0; x <= W; x += 16) g.lineTo(x, H * 0.45 - Math.sin((x / W) * 6.283 + 0.6) * H * 0.3); g.stroke(); g.setLineDash([]);
      const sx = (sweep / 60) * W; const gr = g.createLinearGradient(sx - 300, 0, sx, 0); gr.addColorStop(0, "rgba(90,255,170,0)"); gr.addColorStop(1, "rgba(90,255,170,0.3)"); g.fillStyle = gr; g.fillRect(sx - 300, 0, 300, H);
      g.fillStyle = "#c8ffe0"; g.beginPath(); g.arc(mx(-60), H * 0.45 - Math.sin((mx(-60) / W) * 6.283 + 0.6) * H * 0.3, 14, 0, 7); g.fill();
    }
    const arc = (a: number[], b: number[], u: number, col: string, w: number) => {
      const cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - Math.abs(b[0] - a[0]) * 0.35;
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(a[0], a[1]);
      const N = 30; let px = a[0], py = a[1];
      for (let i = 1; i <= N * u; i++) { const s = i / N; px = (1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * cx + s * s * b[0]; py = (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * cy + s * s * b[1]; g.lineTo(px, py); }
      g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, w * 1.4, 0, 7); g.fill();
    };
    if (war > 0) for (const w of WAR) { const u = clamp((t - w.t0) / 0.8); if (u > 0) arc(w.from, w.to, u, `rgba(255,70,50,${war})`, 9); }
    if (alarm || (A > 0.01 && n > 0)) for (let k = 0; k < n; k++) { arc(SITES[k], TARGET, prog(k), "#ff3a2a", 11); g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(SITES[k][0], SITES[k][1], 16, 0, 7); g.fill(); }
    if (alarm) {
      g.strokeStyle = blink ? "#ff2a1a" : "#7a1a14"; g.lineWidth = 26; g.strokeRect(13, 13, W - 26, H - 26);
      if (blink || n === 0) {
        g.fillStyle = "#d8180e"; g.fillRect(W / 2 - 480, 40, 960, 200); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(W / 2 - 480, 40, 960, 200);
        g.fillStyle = "#fff"; g.font = "900 150px sans-serif"; g.fillText("LAUNCH", W / 2, 148);
      }
      g.fillStyle = "#ffd84a"; g.font = "900 70px sans-serif"; g.textAlign = "left"; g.fillText(`× ${n}`, 60, H - 80); g.textAlign = "center";
    } else if (!hook) {
      g.fillStyle = "#8affc8"; g.font = "700 46px monospace"; g.textAlign = "left"; g.fillText("ОКО · НОРМА", 50, H - 60); g.textAlign = "center";
    }
    this.screen.tex.needsUpdate = true;
  }
  drawRadars(t: number) {
    const a = (t * 2.2) % 6.283, A = alarmAt(t) > 0.5, key = `${Math.round(a * 10)}|${A}`;
    this.radars.forEach((rc, i) => {
      if (rc.key === key) return; rc.key = key;
      const g = rc.g; g.fillStyle = A ? "#1a0606" : "#041a10"; g.fillRect(0, 0, 256, 256);
      const col = A ? "255,80,60" : "90,255,160";
      g.strokeStyle = `rgba(${col},0.4)`; g.lineWidth = 3; for (const R of [40, 80, 120]) { g.beginPath(); g.arc(128, 128, R, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke();
      const aa = a + i * 2;
      for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(${col},${0.5 * (1 - k / 24)})`; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 124, aa - (k + 1) * 0.03, aa - k * 0.03); g.fill(); }
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(${col},0.9)`; g.beginPath(); g.arc(128 + Math.cos(k * 2.1 + i) * (30 + k * 18), 128 + Math.sin(k * 2.1 + i) * (30 + k * 18), 5, 0, 7); g.fill(); }
      rc.tex.needsUpdate = true;
    });
  }
  updateBunker(t: number) {
    const A = alarmAt(t), P = pulseAt(t);
    this.drawScreen(t); this.drawRadars(t);
    (this.screenGlow.material as THREE.SpriteMaterial).color.set(A > 0.5 ? "#ff3a2a" : "#4fd8a8"); (this.screenGlow.material as THREE.SpriteMaterial).opacity = A > 0.5 ? 0.35 : 0.22;
    const c = new THREE.Color();
    this.lampAt.forEach((l, i) => {
      const on = Math.sin(t * (2 + l.kind * 1.3) + l.ph) > (A > 0.5 ? -0.2 : 0.3);
      if (A > 0.5) c.set(on ? (l.kind % 2 ? "#ff3020" : "#ffb030") : "#3a0a08"); else c.set(on ? ["#3fff8a", "#ffd84a", "#4fc8ff", "#3fff8a"][l.kind] : "#14301f");
      this.lamps.setColorAt(i, c);
    });
    this.lamps.instanceColor!.needsUpdate = true;
    this.strips.forEach((s, i) => (s.material as THREE.MeshBasicMaterial).color.set(A > 0.5 ? (Math.sin(t * 23 + i * 2) > 0.6 ? "#ffd8d0" : "#7a4a48") : "#e8fff2"));
    this.beacons.forEach((b, i) => {
      b.g.getObjectByName("beams")!.rotation.y = (t - T.suddenly) * Math.PI * 2 + i;
      b.g.getObjectByName("beams")!.children.forEach((m) => ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.2 * A);
      (b.lamp.material as THREE.MeshBasicMaterial).color.set(A > 0.05 ? "#ff3a2a" : "#5a1410");
      (b.glow.material as THREE.SpriteMaterial).opacity = A * (0.5 + 0.5 * P);
    });
    (this.launchLamp.material as THREE.MeshBasicMaterial).color.set(A > 0.5 && Math.cos((t - T.suddenly) * Math.PI * 4) > -0.3 ? "#ff3a2a" : "#5a1410");
    // the clock: hour and minute near 00:15 at night; the second hand ticks once a second
    const sec = Math.floor(t + 12), mins = 14 + t / 60;
    this.secH.rotation.z = -(sec / 60) * Math.PI * 2 + 0.06 * Math.exp(-((t + 12) % 1) * 14) * Math.sin(((t + 12) % 1) * 60);
    this.minH.rotation.z = -(mins / 60) * Math.PI * 2; this.hourH.rotation.z = -((0 + mins / 60) / 12) * Math.PI * 2;
    // the handset is in Petrov's hand while he reports
    this.handset.visible = !inT(t, T.reports - 0.2, T.waits + 0.1);
    // question marks round his head while something feels wrong
    const qOn = seg(t, T.but, T.but + 0.3) * (1 - seg(t, T.so - 0.4, T.so - 0.1));
    this.qmarks.forEach((s, k) => {
      const a = t * 1.6 + (k * Math.PI) / 2, u = back(seg(t, T.but + k * 0.15, T.but + k * 0.15 + 0.35));
      s.visible = qOn > 0.01; s.position.set(Math.cos(a) * 0.55, 2.35 + 0.12 * Math.sin(t * 3 + k) + k * 0.05, -1.95 + Math.sin(a) * 0.3);
      s.scale.setScalar(Math.max(0.001, 0.32 * u * qOn)); (s.material as THREE.SpriteMaterial).rotation = 0.25 * Math.sin(t * 2.5 + k);
    });
    (this.buttonGlow.material as THREE.SpriteMaterial).opacity = t > T.sometimes ? 0.6 + 0.3 * Math.sin(t * 5) : 0.25;
  }

  // ======================= YARD =======================
  buildYard(G: THREE.Group) {
    const O = YARD, r = rng(31);
    const gg = new THREE.PlaneGeometry(400, 400, 160, 160); gg.rotateX(-Math.PI / 2); gg.translate(O.x, 0, O.z);
    const Pp = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(Pp.count * 3), cc = new THREE.Color();
    for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), z = Pp.getZ(i); Pp.setY(i, groundAt(x, z)); cc.set(hrand(Math.floor(x / 3), Math.floor(z / 3)) < 0.5 ? "#6f9a52" : "#7fa85a"); col.set([cc.r, cc.g, cc.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
    const gt = grassTex(); gt.repeat.set(50, 50);
    const gm = new THREE.Mesh(gg, lam({ map: gt, vertexColors: true })); gm.receiveShadow = true; G.add(gm);
    // a concrete apron and road to the blockhouse
    const ct = concreteTex(); ct.repeat.set(3, 6);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), lam({ map: ct })); road.rotation.x = -Math.PI / 2; road.position.set(O.x, 0.02, O.z + 10); road.receiveShadow = true; G.add(road);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(22, 10), lam({ map: (() => { const t = concreteTex(); t.repeat.set(4, 2); return t; })() })); apron.rotation.x = -Math.PI / 2; apron.position.set(O.x, 0.03, O.z - 2.5); apron.receiveShadow = true; G.add(apron);
    // the blockhouse: concrete, flat roof, a lit door, small glowing windows, a lamp over the door, an earth berm
    const sol = new Solids();
    const bt = concreteTex(); bt.repeat.set(4, 1.2);
    const bh = box(16, 4.6, 8, lam({ map: bt }), O.x, 2.3, O.z - 11.5); shadows(bh); G.add(bh);
    sol.box(16.6, 0.4, 8.6, "#9aa09a", O.x, 4.75, O.z - 11.5);
    sol.box(3.0, 3.0, 1.2, "#a8aea6", O.x, 1.5, O.z - 7.2);
    this.door = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), basic({ color: "#ffd890" }))); this.door.position.set(O.x, 1.15, O.z - 6.58); G.add(this.door);
    sol.box(1.6, 0.15, 0.6, "#7a807a", O.x, 2.45, O.z - 6.4);
    for (const dx of [-6, -3.6, 3.6, 6]) { const w = selfLit(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), basic({ color: "#ffd890" }))); w.position.set(O.x + dx, 3.2, O.z - 7.48); G.add(w); this.windows.push(w); }
    const lampG = glowSprite("#ffd890", 4); lampG.position.set(O.x, 2.8, O.z - 6.2); G.add(lampG); this.yardGlows.push(lampG);
    const doorG = glowSprite("#ffcf80", 3.4); doorG.position.set(O.x, 1.2, O.z - 6.3); G.add(doorG); this.yardGlows.push(doorG);
    sol.box(0.8, 0.8, 0.8, "#6a7a5a", O.x - 7.5, 0.4, O.z - 6.5); sol.box(0.7, 1.0, 0.7, "#5a6a4a", O.x - 6.6, 0.5, O.z - 6.3);
    for (let k = 0; k < 3; k++) sol.cyl(0.3, 0.3, 0.9, "#4a5a3a", O.x + 6.6 + k * 0.65, 0.45, O.z - 6.4, 12);
    // the radar: a lattice tower with a big dish that turns; two masts with blinking red lights
    const tw = (x: number, z: number, h: number, w: number) => {
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const g = new THREE.CylinderGeometry(0.06, 0.08, h, 6); g.translate(0, h / 2, 0); g.rotateZ(-dx * Math.atan(w * 0.4 / h)); g.rotateX(dz * Math.atan(w * 0.4 / h)); sol.add(g, "#7a8a8a", x + dx * w / 2, 0, z + dz * w / 2); }
      for (let k = 1; k < 6; k++) { const y = (k / 6) * h, ww = w * (1 - 0.4 * k / 6); sol.box(ww, 0.06, 0.06, "#7a8a8a", x, y, z - ww / 2); sol.box(ww, 0.06, 0.06, "#7a8a8a", x, y, z + ww / 2); sol.box(0.06, 0.06, ww, "#7a8a8a", x - ww / 2, y, z); sol.box(0.06, 0.06, ww, "#7a8a8a", x + ww / 2, y, z); }
    };
    tw(O.x + 13, O.z - 16, 11, 3.2);
    this.dish = new THREE.Group(); this.dish.position.set(O.x + 13, 11.6, O.z - 16);
    { const d = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 12, 0, Math.PI * 2, 0, 0.75), lam({ color: "#e8ece6", side: THREE.DoubleSide })); d.rotation.x = -Math.PI / 2 - 0.5; d.position.z = 1.5; this.dish.add(d);
      const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), lam({ color: "#5a6060" })); feed.rotation.x = Math.PI / 2 - 0.5; feed.position.set(0, 0.6, 2.1); this.dish.add(feed);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.4), lam({ color: "#8a9090" })); this.dish.add(hub); }
    shadows(this.dish); G.add(this.dish);
    for (const [x, z, h] of [[O.x - 14, O.z - 18, 18], [O.x - 9, O.z - 26, 14], [O.x + 22, O.z - 30, 16]] as const) {
      tw(x, z, h, 1.2);
      for (let k = 0; k < 3; k++) sol.box(2.2 - k * 0.5, 0.05, 0.05, "#7a8a8a", x, h * (0.6 + k * 0.15), z);
      const rl = glowSprite("#ff2a1a", 1.6); rl.position.set(x, h + 0.3, z); G.add(rl); this.redLights.push(rl);
      const rl2 = glowSprite("#ff2a1a", 1.0); rl2.position.set(x, h * 0.6, z); G.add(rl2); this.redLights.push(rl2);
    }
    // a searchlight on the roof, its beam sweeping the sky
    sol.cyl(0.4, 0.5, 0.6, "#5a6060", O.x - 6, 5.25, O.z - 12, 12);
    { const cg = new THREE.ConeGeometry(4, 60, 24, 1, true); cg.translate(0, -30, 0); cg.rotateX(Math.PI);
      this.search = selfLit(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: "#cfe0ff", transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })));
      this.search.position.set(O.x - 6, 5.6, O.z - 12); G.add(this.search); }
    // a fence with concrete posts and wire; lamp posts along the road
    for (let k = 0; k <= 24; k++) { const x = O.x - 24 + k * 2; sol.box(0.15, 2.2, 0.15, "#a8aea6", x, 1.1 + groundAt(x, O.z + 8), O.z + 8); }
    for (const y of [0.6, 1.2, 1.8]) sol.box(48, 0.025, 0.025, "#4a4a4a", O.x, y, O.z + 8);
    for (const sx of [-1, 1]) { for (let k = 0; k <= 12; k++) { const z = O.z + 8 - k * 2.5; sol.box(0.15, 2.2, 0.15, "#a8aea6", O.x + sx * 24, 1.1 + groundAt(O.x + sx * 24, z), z); } }
    sol.box(0.3, 2.6, 0.3, "#c8322a", O.x - 3.4, 1.3, O.z + 8); sol.box(0.3, 2.6, 0.3, "#c8322a", O.x + 3.4, 1.3, O.z + 8);
    { const gate = textTex(256, 64, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#f4efe4" : "#d8322a"; g.fillRect(k * 32, 0, 32, 64); } }); const gb = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.25, 0.12), lam({ map: gate })); gb.position.set(O.x, 1.4, O.z + 8); shadows(gb); G.add(gb); }
    for (const [dx, dz] of [[-4, 4], [4, -1], [-4, 14], [4, 20]]) { sol.cyl(0.07, 0.09, 4.5, "#5a6060", O.x + dx, 2.25, O.z + dz, 8); sol.box(0.8, 0.08, 0.2, "#5a6060", O.x + dx - Math.sign(dx) * 0.35, 4.45, O.z + dz); const lg = glowSprite("#ffe0a0", 3); lg.position.set(O.x + dx - Math.sign(dx) * 0.7, 4.35, O.z + dz); G.add(lg); this.yardGlows.push(lg); }
    // pines all round, thick behind the blockhouse
    for (let i = 0; i < 140; i++) {
      const a = r() * Math.PI * 2, R = 28 + r() * 50, x = O.x + Math.cos(a) * R, z = O.z - 6 + Math.sin(a) * R * 0.8;
      if (z > O.z + 12 && Math.abs(x - O.x) < 14) continue;
      const s = 0.8 + r() * 0.9, y0 = groundAt(x, z);
      sol.cyl(0.18 * s, 0.25 * s, 2 * s, "#5a3a26", x, y0 + s, z, 6);
      for (let k = 0; k < 4; k++) sol.add(new THREE.ConeGeometry((2.4 - k * 0.5) * s, 2.6 * s, 8), k % 2 ? "#2f5a3a" : "#3a6a44", x, y0 + (2.4 + k * 1.4) * s, z);
    }
    const ym = sol.mesh(); shadows(ym); G.add(ym);
  }
  updateYard(t: number) {
    const d = dawnAt(t);
    this.dish.rotation.y = t * 0.35;
    this.redLights.forEach((l, i) => ((l.material as THREE.SpriteMaterial).opacity = (Math.sin(t * 3.2 + i * 0.7) > 0 ? 1 : 0.15) * (1 - 0.7 * d)));
    this.search.rotation.set(0.5 + 0.12 * Math.sin(t * 0.7), t * 0.6, 0.6); (this.search.material as THREE.MeshBasicMaterial).opacity = 0.09 * (1 - d);
    this.yardGlows.forEach((g) => ((g.material as THREE.SpriteMaterial).opacity = 1 - 0.85 * d));
    this.windows.forEach((w) => (w.material as THREE.MeshBasicMaterial).color.set(d > 0.5 ? "#c8b888" : "#ffd890"));
  }

  // ======================= SPACE =======================
  buildSpace(G: THREE.Group) {
    const E = new THREE.Vector3(EARTH.x, EARTH.y, EARTH.z);
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH.r, 128, 64), lam({ map: earthTex() }));
    this.earth.position.copy(E); this.earth.rotation.set(0.5, 2.2, 0.1); this.earth.receiveShadow = true; G.add(this.earth);
    this.cloudShell = new THREE.Mesh(new THREE.SphereGeometry(EARTH.r + 0.5, 96, 48), lam({ map: cloudShellTex(), transparent: true, depthWrite: false }));
    this.cloudShell.position.copy(E); this.cloudShell.rotation.set(0.4, 1.4, 0.2); G.add(this.cloudShell);
    this.atmo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(120,190,255,0.9)"), color: new THREE.Color(1.2, 1.5, 2.0), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.atmo.scale.setScalar(EARTH.r * 2.45); this.atmo.position.copy(E).add(new THREE.Vector3(0, 0, -30)); this.atmo.layers.set(NOINK); this.atmo.renderOrder = -5; G.add(this.atmo);
    this.sunDisc = glowSprite("#fff4d8", 260); G.add(this.sunDisc);
    // the sun glints off cloud tops over America: bright points just above the cloud shell, toward the camera
    for (let k = 0; k < 7; k++) {
      const dir = new THREE.Vector3(-0.2 + 0.035 * k + 0.02 * hrand(k, 1), 1, 0.02 + 0.08 * hrand(k, 2)).normalize();
      const p = E.clone().addScaledVector(dir, EARTH.r + 0.7); this.glintAt.push(p);
      const s = glowSprite("#ffd060", 3); s.position.copy(p); G.add(s); this.glints.push(s);
    }
    // the early-warning satellite: a gold-foil body, a telescope looking down at the Earth, two solar wings, a dish
    this.sat = new THREE.Group(); this.sat.position.set(SAT.x, SAT.y, SAT.z);
    const gold = lam({ color: "#d8a83a" }), white = lam({ color: "#e8e6de" }), dark = lam({ color: "#2a2d33" });
    { const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.0, 16), gold); this.sat.add(body);
      for (const y of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.05, 6, 24), white); ring.rotation.x = Math.PI / 2; ring.position.y = y * 0.7; this.sat.add(ring); }
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.3, 16, 1, true), white); tube.position.y = -1.6; (tube.material as THREE.Material).side = THREE.DoubleSide; this.sat.add(tube);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), lam({ color: "#1a2a4a" })); lens.rotation.x = Math.PI / 2; lens.position.y = -2.2; this.sat.add(lens);
      const lensGlint = glowSprite("#8fd8ff", 0.6); lensGlint.position.y = -2.25; this.sat.add(lensGlint);
      const st = solarTex();
      for (const s of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), dark); arm.rotation.z = Math.PI / 2; arm.position.x = s * 1.25; this.sat.add(arm);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 1.3), lam({ map: st })); wing.position.x = s * 3.4; this.sat.add(wing);
      }
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, 0.9), white); (dish.material as THREE.Material).side = THREE.DoubleSide; dish.position.set(0, 1.3, 0.5); dish.rotation.x = -0.9; this.sat.add(dish);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), dark); ant.position.set(0.4, 1.6, -0.2); this.sat.add(ant); }
    shadows(this.sat); G.add(this.sat);
  }
  updateSpace(t: number, cam: THREE.PerspectiveCamera, sd: THREE.Vector3) {
    this.sat.rotation.set(0.25, t * 0.08, 0.12 * Math.sin(t * 0.3));
    this.sat.updateMatrixWorld(); this.lensAt.set(0, -2.25, 0).applyMatrix4(this.sat.matrixWorld);
    this.cloudShell.rotation.y = 1.4 + t * 0.004;
    this.sunDisc.position.copy(cam.position).addScaledVector(sd, 3000);
    const on = seg(t, T.theM - 0.1, T.theM + 0.3);
    this.glints.forEach((s, k) => {
      const f = Math.max(0, Math.sin(t * (5 + k * 0.7) + k * 1.9)); const flare = Math.pow(f, 6);
      s.visible = on > 0; s.scale.setScalar((3 + 9 * flare) * on); (s.material as THREE.SpriteMaterial).opacity = 0.55 + 0.45 * flare;
    });
  }

  // ======================= per frame =======================
  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, set: string | undefined, focus: THREE.Vector3, _shotIdx = 0) {
    const S = set ?? "bunker";
    let A: MoodP;
    if (S === "bunker") A = mixMood(MOODS.bunker, MOODS.alarm, pulseAt(t));
    else if (S === "yard") A = mixMood(MOODS.night, MOODS.dawn, dawnAt(t));
    else A = MOODS[setMood(S, t)];
    for (const k in this.sets) this.sets[k].visible = k === S;
    this.sky.visible = S === "yard";
    this.stars.visible = S !== "bunker";
    (this.stars.material as THREE.MeshBasicMaterial).opacity = S === "yard" ? 1 - dawnAt(t) : 1;
    this.stars.position.copy(cam.position);
    TONE.uLitCol.value.set(A.lit[0], A.lit[1], A.lit[2]); TONE.uShadeCol.value.set(A.shade[0], A.shade[1], A.shade[2]); TONE.uShadeLift.value.set(A.lift[0], A.lift[1], A.lift[2]);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.86; TONE.uTerm.value = S === "space" ? 0.3 : 0.18; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = A.sat;
    CHAR.uCharTint.value.set(A.char[0], A.char[1], A.char[2]); CHAR.uCharShade.value = 0.84; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22; CHAR.uSideTint.value.set(0.9, 0.92, 1.0);
    const sd = new THREE.Vector3(...A.sun).normalize();
    const dist = cam.position.distanceTo(focus), half = clamp(dist * 0.75, S === "bunker" ? 9 : 10, S === "space" ? 90 : 200);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(sd, S === "space" ? 300 : 400);
    const sc = this.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 1000; sc.updateProjectionMatrix();
    this.sun.color.set(A.sunCol); this.sun.intensity = 2.8;
    untone(A.top, this.skyU.top.value); untone(A.hor, this.skyU.hor.value);
    this.skyU.sunDir.value.copy(sd); this.skyU.sunCol.value.set(A.sunCol).multiplyScalar(0.9); this.skyU.glow.value = A.glow; this.skyU.time.value = t;
    this.fog.color.copy(untone(A.fog)); this.fog.near = A.near; this.fog.far = A.far;
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    scene.background = A.bg ? untone(A.bg) : null;
    if (S === "bunker") this.updateBunker(t);
    if (S === "yard") this.updateYard(t);
    if (S === "space") this.updateSpace(t, cam, sd);
  }
}

export { ease, lerp, deg, eout };
