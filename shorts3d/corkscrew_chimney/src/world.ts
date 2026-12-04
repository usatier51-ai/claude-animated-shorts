// The windswept coast: sea, beach, grass plain, two construction sites, the two 150 m chimneys (the rival's smooth
// one and the engineer's corkscrew with three helical strakes), the contract table, a park with a swing (the
// analogy insert), sky, clouds, wind streaks and the overhead flow diagram (alternating swirls vs messy swirls).
// Units: metres. Wind blows from the sea (-z) toward +z. World materials are twoTone; self-lit things are on NOINK.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { R, EN, TABLE, PARK, TOWER_H, TOWER_R, SHEDS, T, hrand, seg, ease, clamp, rivalTower, corkTower, moodAt, windAt, lerp, type Mood } from "./story";

// ---------------- painted textures ----------------
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
};
const grassTex = () => {
  const [c, g] = canvas(512, 512), r = rng(3);
  g.fillStyle = "#86b84e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${90 + r() * 40},${140 + r() * 40},${50 + r() * 30},0.35)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(60,110,40,0.5)"; g.lineWidth = 3;
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 6, y - 10 - r() * 8); g.stroke(); }
  return tex(c, 220, 220);
};
const sandTex = () => {
  const [c, g] = canvas(256, 256), r = rng(4);
  g.fillStyle = "#ead39a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(190,160,100,${0.2 + r() * 0.3})`; g.fillRect(r() * 256, r() * 256, 3, 2); }
  return tex(c, 200, 4);
};
const seaTex = () => {
  const [c, g] = canvas(512, 512), r = rng(5);
  g.fillStyle = "#2a78c4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(150,210,255,${0.35 + r() * 0.4})`; const x = r() * 512, y = r() * 512, w = 20 + r() * 40; g.beginPath(); g.ellipse(x, y, w, 2.5, 0, 0, 7); g.fill(); }
  return tex(c, 40, 20);
};
const steelTex = (base: string, seams: number) => {
  // horizontal weld seams as dark tints, red/white aviation bands at the top, a dark soot lip
  const [c, g] = canvas(256, 2048);
  g.fillStyle = base; g.fillRect(0, 0, 256, 2048);
  const grd = g.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, "rgba(255,255,255,0.10)"); grd.addColorStop(0.5, "rgba(255,255,255,0)"); grd.addColorStop(1, "rgba(0,0,0,0.06)");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 2048);
  g.fillStyle = "rgba(40,45,55,0.30)";
  for (let i = 1; i < seams; i++) g.fillRect(0, (i * 2048) / seams - 3, 256, 6);
  for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? "#f4f1ea" : "#d8432f"; g.fillRect(0, 40 + k * 58, 256, 58); }
  g.fillStyle = "#2b2b30"; g.fillRect(0, 0, 256, 40);
  return tex(c);
};
const paperTex = () => {
  const [c, g] = canvas(512, 720);
  g.fillStyle = "#fbf7ec"; g.fillRect(0, 0, 512, 720);
  g.fillStyle = "#1f2a44"; g.fillRect(60, 60, 392, 34);                 // heading bar
  g.fillStyle = "rgba(40,40,60,0.55)";
  for (let i = 0; i < 14; i++) g.fillRect(60, 130 + i * 26, 300 + ((i * 53) % 90), 7);
  g.strokeStyle = "#1f2a44"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(60, 610); g.lineTo(220, 610); g.moveTo(292, 610); g.lineTo(452, 610); g.stroke();
  g.strokeStyle = "#2a4fb0"; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 600); g.bezierCurveTo(100, 560, 130, 620, 160, 585); g.bezierCurveTo(175, 570, 190, 600, 210, 590); g.stroke();
  g.fillStyle = "#d9a520"; g.beginPath(); for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12, rr = k % 2 ? 46 : 56; g.lineTo(400 + rr * Math.cos(a), 520 + rr * Math.sin(a)); } g.fill();
  g.fillStyle = "#b8861a"; g.beginPath(); g.arc(400, 520, 32, 0, 7); g.fill();
  g.fillStyle = "#c0353a"; g.beginPath(); g.moveTo(380, 560); g.lineTo(372, 640); g.lineTo(390, 625); g.lineTo(400, 650); g.lineTo(405, 565); g.fill();
  return tex(c);
};
const latticeTex = (col: string) => {
  const [c, g] = canvas(128, 512);
  g.fillStyle = col; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "rgba(40,30,10,0.75)"; g.lineWidth = 6;
  for (let y = -128; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 64); g.moveTo(128, y); g.lineTo(0, y + 64); g.stroke(); }
  g.fillStyle = "rgba(40,30,10,0.35)"; g.fillRect(0, 0, 10, 512); g.fillRect(118, 0, 10, 512);
  return tex(c, 1, 8);
};
const cloudTex = (seed: number) => {
  const [c, g] = canvas(512, 256), r = rng(seed);
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) blobs.push([90 + r() * 330, 150 - r() * 70, 40 + r() * 60]);
  g.fillStyle = "#c9d2e6"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x, y + 14, rr, 0, 7); g.fill(); }
  g.fillStyle = "#ffffff"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x - 4, y, rr * 0.92, 0, 7); g.fill(); }
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(0.82, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
  return tex(c);
};

const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 32) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };

// ---------------- moods ----------------
type MoodP = { lit: number[]; shade: number[]; lift: number[]; top: string; hor: string; fog: string; sat: number; sun: number[]; sunCol: string; cloud: string; char: number[] };
const MOODS: Record<Mood, MoodP> = {
  day: { lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], top: "#3e7fd2", hor: "#b8d0ec", fog: "#b8d0ec", sat: 1.08, sun: [0.5, 0.62, 0.6], sunCol: "#fff3e0", cloud: "#ffffff", char: [1.0, 0.94, 0.92] },
  storm: { lit: [1.0, 1.02, 1.08], shade: [0.33, 0.35, 0.45], lift: [0.05, 0.06, 0.1], top: "#4b5568", hor: "#a3adbb", fog: "#97a2b1", sat: 0.82, sun: [0.3, 0.8, 0.5], sunCol: "#e6ecf5", cloud: "#8f99a9", char: [0.9, 0.92, 0.98] },
  night: { lit: [0.46, 0.56, 0.9], shade: [0.1, 0.11, 0.22], lift: [0.02, 0.03, 0.08], top: "#070d24", hor: "#2a3a66", fog: "#1d2b4e", sat: 0.78, sun: [-0.4, 0.7, 0.6], sunCol: "#b8c8ff", cloud: "#38466e", char: [0.55, 0.62, 0.92] },
  dawn: { lit: [1.6, 1.08, 0.72], shade: [0.27, 0.25, 0.42], lift: [0.06, 0.05, 0.1], top: "#5a72b4", hor: "#ffc48c", fog: "#f0b994", sat: 1.1, sun: [0.75, 0.3, 0.45], sunCol: "#ffcf9e", cloud: "#ffe0c4", char: [1.0, 0.84, 0.74] },
};
const mixArr = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));
const mixCol = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);

// ---------------- towers ----------------
class Tower {
  group = new THREE.Group();     // pivot at the base (sway / fall rotate about z here)
  body = new THREE.Group();      // scaled in y while being built
  strakes: THREE.Mesh[] = [];
  front: THREE.Vector3[] = [];   // helix path points (top -> bottom) of strake 0 (for the sparks)
  constructor(public pos: THREE.Vector3, col: string, corkscrew: boolean) {
    const G = this.group;
    G.position.copy(pos);
    const steel = lam({ map: steelTex(col, 15) });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(TOWER_R * 0.92, TOWER_R, TOWER_H, 48, 1, true), steel);
    shell.position.y = TOWER_H / 2;
    const cap = new THREE.Mesh(new THREE.RingGeometry(TOWER_R * 0.62, TOWER_R * 0.93, 48), lam({ color: "#2b2b30", side: THREE.DoubleSide }));
    cap.rotation.x = -Math.PI / 2; cap.position.y = TOWER_H;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(TOWER_R * 0.62, 48), new THREE.MeshBasicMaterial({ color: "#0a0a0c" }));
    hole.rotation.x = -Math.PI / 2; hole.position.y = TOWER_H - 0.3;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(TOWER_R * 0.95, 0.35, 8, 48), lam({ color: "#3a3a40" }));
    lip.rotation.x = Math.PI / 2; lip.position.y = TOWER_H;
    // ladder rungs up one side and two platforms (scale cues)
    const plat = lam({ color: "#e8c03a" });
    for (const y of [50, 100]) { const p = new THREE.Mesh(new THREE.TorusGeometry(TOWER_R + 0.6, 0.18, 6, 48), plat); p.rotation.x = Math.PI / 2; p.position.y = y; this.body.add(p); }
    this.body.add(shell, cap, hole, lip);
    G.add(this.body);
    // base flange (stays when the rest is being built)
    G.add(cyl(TOWER_R + 0.9, TOWER_R + 1.1, 1.4, lam({ color: "#59606b" }), 0, 0.7, 0, 48));
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; G.add(box(0.35, 0.5, 0.35, lam({ color: "#2f3440" }), Math.cos(a) * (TOWER_R + 0.7), 1.55, Math.sin(a) * (TOWER_R + 0.7))); }
    if (corkscrew) {
      const sm = lam({ color: "#d9dde3" });
      const turns = TOWER_H / 38, rr = TOWER_R + 0.45;
      for (let s = 0; s < 3; s++) {
        const pts: THREE.Vector3[] = [];
        const N = 420;
        for (let i = 0; i <= N; i++) {
          const u = i / N, y = TOWER_H - 1.5 - u * (TOWER_H - 4), a = s * (2 * Math.PI) / 3 + u * turns * 2 * Math.PI;
          pts.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
        }
        if (s === 0) this.front = pts;
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.5, 6, false), sm);
        this.strakes.push(tube);
        this.body.add(tube);
      }
    }
  }
  set(built: number, rotZ: number, strake = 1) {
    this.body.scale.y = Math.max(0.001, built);
    this.body.visible = built > 0.002;
    this.group.rotation.z = rotZ;
    for (const m of this.strakes) {
      const g = m.geometry as THREE.BufferGeometry, n = g.index!.count;
      g.setDrawRange(0, Math.floor((n * strake) / 6) * 6);
      m.visible = strake > 0.001;
    }
  }
}

// ---------------- flow diagram (seen from above) ----------------
class Flow {
  W = 40; H = 70; z0 = -15; // metres covered: x in [cx-20, cx+20], z in [-15, 55]
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh;
  px = 1024 / 40;
  constructor() {
    [this.cv, this.g] = canvas(1024, 1792);
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.W, this.H), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 4;
  }
  /** mode 0 = smooth (alternating vortex street), 1 = corkscrew (messy small swirls) */
  draw(t: number, cx: number, mode: 0 | 1, shift: number) {
    const g = this.g, s = this.px, X = (x: number) => (x + this.W / 2) * s, Z = (z: number) => (z - this.z0) * s;
    g.clearRect(0, 0, 1024, 1792);
    // a faint air tint so the diagram reads over the ground
    g.fillStyle = "rgba(200,225,255,0.18)"; g.fillRect(0, 0, 1024, 1792);
    const Rr = TOWER_R + (mode ? 0.45 : 0), U = 9; // wind speed m/s (visual)
    const line = (pts: [number, number][], w: number, col: string, dash?: number[], off = 0) => {
      g.lineCap = "round"; g.lineJoin = "round";
      g.setLineDash(dash ?? []); g.lineDashOffset = off;
      g.strokeStyle = "rgba(20,24,40,0.85)"; g.lineWidth = w + 7; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
      g.strokeStyle = col; g.lineWidth = w; g.stroke();
      g.setLineDash([]);
    };
    // streamlines: potential flow around the cylinder upstream, a wake downstream
    for (let b = -18; b <= 18; b += 3) {
      if (Math.abs(b) < 1) continue;
      const pts: [number, number][] = [];
      for (let z = this.z0; z <= this.z0 + this.H; z += 0.5) {
        const r2 = b * b + z * z;
        let x = b * (1 + (Rr * Rr) / Math.max(r2, Rr * Rr * 1.1)) * (z < 0 ? 1 : 1 + 0.25 * Math.exp(-z / 15));
        if (z > 0 && Math.abs(b) < 11) {
          const amp = mode === 0 ? 2.2 * clamp(z / 12) * Math.exp(-Math.abs(b) / 9) : 0.6 * clamp(z / 10);
          x += mode === 0 ? amp * Math.sin(z * 0.28 - t * 3.4) : amp * Math.sin(z * 0.9 + b * 3 - t * 5) * Math.sin(z * 0.37 + t * 2.3 + b);
        }
        pts.push([x, z]);
      }
      line(pts, 5, "rgba(255,255,255,0.95)", [26, 22], -t * U * s * 0.6);
    }
    const spiral = (x: number, z: number, r: number, dir: number, col: string, spin: number, alpha = 1) => {
      const pts: [number, number][] = [];
      for (let k = 0; k <= 60; k++) { const u = k / 60, a = spin + dir * u * Math.PI * 3.2, rr = r * (0.15 + 0.85 * u); pts.push([x + rr * Math.cos(a), z + rr * Math.sin(a)]); }
      g.globalAlpha = alpha;
      line(pts, Math.max(4, r * 1.4), col);
      // arrow head at the outer end
      const [ax, az] = pts[pts.length - 1], [bx, bz] = pts[pts.length - 4], ang = Math.atan2(az - bz, ax - bx);
      g.fillStyle = col; g.strokeStyle = "rgba(20,24,40,0.85)"; g.lineWidth = 4;
      g.beginPath(); g.moveTo(X(ax + Math.cos(ang) * 1.2), Z(az + Math.sin(ang) * 1.2)); g.lineTo(X(ax + Math.cos(ang + 2.4) * 1.1), Z(az + Math.sin(ang + 2.4) * 1.1)); g.lineTo(X(ax + Math.cos(ang - 2.4) * 1.1), Z(az + Math.sin(ang - 2.4) * 1.1)); g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = 1;
    };
    if (mode === 0) {
      // big alternating swirls: each shed starts at the side of the tower and drifts downstream
      SHEDS.forEach(([ts, side]) => {
        const age = t - ts;
        if (age < 0 || age > 6) return;
        const z = Rr * 0.9 + age * 6.5, x = side * (Rr * 0.75 + 1.2 * Math.min(age, 1)), r = 2.2 + 2.6 * Math.min(1, age / 1.2);
        spiral(x, z, r, side, side < 0 ? "#7fd3ff" : "#ffd84a", -t * 4 * side, clamp(1.4 - age / 5));
        // the push it gives: an arrow on the tower toward the swirl's side
        if (age < 0.7) {
          const k = 1 - age / 0.7, x0 = side * (Rr + 0.6), x1 = side * (Rr + 0.6 + 6 * k + 2);
          g.globalAlpha = k;
          line([[x0, 0], [x1, 0]], 14, "#ff6a3d");
          g.fillStyle = "#ff6a3d"; g.beginPath(); g.moveTo(X(x1 + side * 2), Z(0)); g.lineTo(X(x1), Z(-1.6)); g.lineTo(X(x1), Z(1.6)); g.closePath(); g.fill();
          g.globalAlpha = 1;
        }
      });
    } else {
      // messy: many small swirls of random size, side and spin; no rhythm, no arrows
      for (let i = 0; i < 26; i++) {
        const born = (hrand(i, 1) * 6) + Math.floor((t - hrand(i, 1) * 6) / 6) * 6, age = t - born;
        const x = (hrand(i, 2) - 0.5) * 9 + Math.sin(age * 2 + i) * 0.8, z = Rr * 0.6 + age * 7 + hrand(i, 3) * 3;
        const r = 0.7 + hrand(i, 4) * 1.4;
        spiral(x, z, r, hrand(i, 5) < 0.5 ? -1 : 1, hrand(i, 6) < 0.5 ? "#7fd3ff" : "#c9f0ff", t * (3 + hrand(i, 7) * 4), clamp(1.2 - age / 5));
      }
    }
    // the tower, seen from above (moves with its sway)
    g.fillStyle = "#59606b"; g.strokeStyle = "#0b0a0c"; g.lineWidth = 8;
    g.beginPath(); g.arc(X(shift), Z(0), Rr * s, 0, 7); g.fill(); g.stroke();
    if (mode) for (let k = 0; k < 3; k++) { const a = t * 0 + (k * 2 * Math.PI) / 3; g.beginPath(); g.arc(X(shift + Math.cos(a) * (TOWER_R + 0.4)), Z(Math.sin(a) * (TOWER_R + 0.4)), 0.7 * s, 0, 7); g.fillStyle = "#d9dde3"; g.fill(); g.stroke(); }
    // wind arrows coming in from the sea
    for (const x of [-12, 0, 12]) {
      const z = -13 + ((t * 4 + x) % 4);
      line([[x, z - 3], [x, z]], 9, "#ffffff");
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(X(x), Z(z + 1.4)); g.lineTo(X(x - 1), Z(z - 0.2)); g.lineTo(X(x + 1), Z(z - 0.2)); g.closePath(); g.fill();
    }
    this.tex.needsUpdate = true;
    this.mesh.position.set(cx, TOWER_H - 6, this.z0 + this.H / 2);
  }
}

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  sky: THREE.Mesh;
  skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  fog = new THREE.Fog("#b8d0ec", 300, 2600);
  rival = new Tower(R, "#c3cbd4", false);
  cork = new Tower(EN, "#b7c0ca", true);
  clouds: { s: THREE.Sprite; p: THREE.Vector3; storm: boolean }[] = [];
  streaks: THREE.Mesh[] = [];
  sea: THREE.Mesh;
  flow = new Flow();
  paper: THREE.Mesh;
  sparks: THREE.Sprite[] = [];
  crack: { mesh: THREE.Mesh; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
  swingPivot = new THREE.Vector3(PARK.x, 2.75, PARK.z);
  lamp: THREE.Sprite;

  constructor() {
    const Rt = this.root;
    Rt.add(this.sun, this.sun.target);
    // sky dome
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 hor; uniform vec3 low; varying vec3 vP; void main(){ float e = vP.y; vec3 c = e > 0.0 ? mix(hor, top, pow(smoothstep(0.0, 0.55, e), 0.7)) : mix(hor, low, smoothstep(0.0, 0.2, -e)); gl_FragColor = vec4(c, 1.0); }",
    }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    Rt.add(this.sky);
    // ground, beach, sea
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3400), lam({ map: grassTex() }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 1500); Rt.add(ground);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(6000, 60), lam({ map: sandTex() }));
    sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.02, -228); Rt.add(sand);
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), lam({ map: seaTex() }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(0, -0.4, -1755); Rt.add(this.sea);
    // two sites: pads, fences, cranes, cabins
    const concrete = lam({ color: "#c9c4b8" }), fence = lam({ color: "#e27a2a" });
    for (const [c, k] of [[R, 0], [EN, 1]] as const) {
      Rt.add(cyl(11, 11.5, 0.6, concrete, c.x, 0.3, c.z, 48));
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2, x = c.x + Math.cos(a) * 17, z = c.z + Math.sin(a) * 17;
        Rt.add(box(0.15, 1.2, 0.15, fence, x, 0.6, z));
        const b = box(0.08, 0.12, 3.9, fence, x, 1.05, z); b.rotation.y = -a; b.translateZ(1.9); Rt.add(b);
      }
      const yel = lam({ map: latticeTex("#f2c230") });
      const mx = c.x + (k ? 16 : -16);
      Rt.add(box(2.2, 70, 2.2, yel, mx, 35, c.z - 14));
      const jib = box(46, 2, 2, lam({ map: latticeTex("#f2c230") }), mx + (k ? -14 : 14), 70, c.z - 14); Rt.add(jib);
      Rt.add(box(5, 3, 3, lam({ color: "#59606b" }), mx + (k ? 9 : -9), 68, c.z - 14));
      Rt.add(box(6, 2.6, 2.4, lam({ color: k ? "#2f62c4" : "#d8432f" }), c.x + (k ? -10 : 10), 1.3, c.z + 22));
      Rt.add(box(2.4, 2.6, 6, lam({ color: "#e9e4d6" }), c.x + (k ? 12 : -12), 1.3, c.z + 18));
    }
    // the table with the contract, a hard hat, a rolled plan and a pen
    const wood = lam({ color: "#9a6a3f" });
    Rt.add(box(2.0, 0.08, 1.0, wood, TABLE.x, 0.9, TABLE.z));
    for (const [dx, dz] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) Rt.add(box(0.07, 0.86, 0.07, wood, TABLE.x + dx, 0.45, TABLE.z + dz));
    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.59), lam({ map: paperTex(), side: THREE.DoubleSide }));
    this.paper.rotation.x = -Math.PI / 2; this.paper.position.set(TABLE.x + 0.05, 0.947, TABLE.z); Rt.add(this.paper);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#f2c230" }));
    hat.position.set(TABLE.x - 0.6, 0.94, TABLE.z - 0.15); Rt.add(hat);
    Rt.add(cyl(0.2, 0.2, 0.02, lam({ color: "#f2c230" }), TABLE.x - 0.6, 0.945, TABLE.z - 0.15));
    const plan = cyl(0.05, 0.05, 0.8, lam({ color: "#3a6fc4" }), TABLE.x - 0.45, 0.995, TABLE.z + 0.3); plan.rotation.z = Math.PI / 2; Rt.add(plan);
    const pen = cyl(0.009, 0.009, 0.15, lam({ color: "#1f2a44" }), TABLE.x + 0.33, 0.96, TABLE.z + 0.12); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.6; Rt.add(pen);
    // towers
    Rt.add(this.rival.group, this.cork.group);
    // the crack at the rival's base (a canvas card on the tower's front)
    const [ccv, cg] = canvas(512, 512);
    const ctex = new THREE.CanvasTexture(ccv); ctex.colorSpace = THREE.SRGBColorSpace;
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: ctex, transparent: true, depthWrite: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
    cm.position.set(0, 3.3, TOWER_R + 0.15); cm.layers.set(NOINK); cm.renderOrder = 3;
    this.rival.group.add(cm);
    this.crack = { mesh: cm, cv: ccv, g: cg, tex: ctex, key: "" };
    // park with the swing (the analogy insert)
    const post = lam({ color: "#c0353a" });
    // the A-frame's top bar runs along x (the swing card faces the insert camera, which looks along -x+z diagonal)
    const P0 = this.swingPivot;
    const barDir = new THREE.Vector3(1, 0, 1).normalize(); // perpendicular-ish to the swing's plane, toward the camera side
    const bar = cyl(0.07, 0.07, 2.4, post, P0.x, P0.y + 0.05, P0.z); bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), barDir); Rt.add(bar);
    for (const s of [-1, 1]) for (const l of [-1, 1]) {
      const top = P0.clone().addScaledVector(barDir, s * 1.15).setY(P0.y + 0.05);
      const sideDir = new THREE.Vector3(-barDir.z, 0, barDir.x);
      const foot = top.clone().addScaledVector(sideDir, l * 1.1).setY(0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, top.distanceTo(foot), 10), post);
      leg.position.copy(top).add(foot).multiplyScalar(0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize());
      Rt.add(leg);
    }
    const trunk = lam({ color: "#7a4b2a" }), leaf = lam({ color: "#4f9a3a" });
    for (const [dx, dz, s] of [[-16, -14, 1.2], [14, -18, 1.5], [-22, 2, 1.0], [20, -4, 1.3]]) {
      Rt.add(cyl(0.25 * s, 0.3 * s, 3 * s, trunk, PARK.x + dx, 1.5 * s, PARK.z + dz, 10));
      const c = new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 16, 12), leaf); c.position.set(PARK.x + dx, 3.6 * s + 1.2, PARK.z + dz); Rt.add(c);
    }
    Rt.add(box(2.2, 0.08, 0.5, wood, PARK.x - 5, 0.5, PARK.z + 2));
    // clouds: fair-weather puffs everywhere, a dark storm bank that rolls in from the sea
    for (let i = 0; i < 46; i++) {
      const storm = i >= 30;
      const m = new THREE.SpriteMaterial({ map: cloudTex(20 + i), transparent: true, depthWrite: false, fog: false });
      const s = new THREE.Sprite(m);
      const a = hrand(i, 1) * Math.PI * 2, d = 900 + hrand(i, 2) * 900;
      const p = storm ? new THREE.Vector3((hrand(i, 3) - 0.5) * 2400, 110 + hrand(i, 4) * 180, -1400 - hrand(i, 5) * 300) : new THREE.Vector3(Math.cos(a) * d, 220 + hrand(i, 4) * 320, Math.sin(a) * d);
      s.scale.set(storm ? 900 : 420 + hrand(i, 6) * 260, storm ? 420 : 200 + hrand(i, 7) * 90, 1);
      s.layers.set(NOINK); s.renderOrder = -8;
      this.clouds.push({ s, p, storm });
      Rt.add(s);
    }
    // wind streaks (monsoon)
    const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.7, 1.9), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm);
      m.layers.set(NOINK); m.renderOrder = 5;
      this.streaks.push(m); Rt.add(m);
    }
    Rt.add(this.flow.mesh);
    // welding sparks at the strake's growth front, and on the crack
    const spm = new THREE.SpriteMaterial({ map: glowTex("rgba(255,220,140,1)"), color: new THREE.Color(3, 2.2, 1.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(spm); s.layers.set(NOINK); s.renderOrder = 6; this.sparks.push(s); Rt.add(s); }
    // aviation lamp on the towers at night
    this.lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(255,80,60,1)"), color: new THREE.Color(4, 1, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.lamp.layers.set(NOINK);
    this.cork.body.add(this.lamp); this.lamp.position.set(0, TOWER_H + 1.5, 0); this.lamp.scale.setScalar(6);
  }

  update(t: number, cam: THREE.Camera, scene: THREE.Scene, shotIdx: number) {
    // ---- mood: lights, sky, fog, uniforms ----
    const m = moodAt(t), A = MOODS[m.a], B = MOODS[m.b], k = m.k;
    const lit = mixArr(A.lit, B.lit, k), shd = mixArr(A.shade, B.shade, k), lift = mixArr(A.lift, B.lift, k);
    TONE.uLitCol.value.set(lit[0], lit[1], lit[2]); TONE.uShadeCol.value.set(shd[0], shd[1], shd[2]); TONE.uShadeLift.value.set(lift[0], lift[1], lift[2]);
    TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.84; TONE.uTerm.value = 0.2; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = lerp(A.sat, B.sat, k);
    const ch = mixArr(A.char, B.char, k);
    CHAR.uCharTint.value.set(ch[0], ch[1], ch[2]); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.2; CHAR.uSideTint.value.set(0.92, 0.9, 0.96);
    const sd = new THREE.Vector3(...mixArr(A.sun, B.sun, k)).normalize();
    this.sun.position.copy(cam.position).addScaledVector(sd, 100); this.sun.target.position.copy(cam.position);
    this.sun.color.copy(mixCol(A.sunCol, B.sunCol, k)); this.sun.intensity = 2.8;
    untone(mixCol(A.top, B.top, k).getStyle(), this.skyU.top.value);
    untone(mixCol(A.hor, B.hor, k).getStyle(), this.skyU.hor.value);
    this.skyU.low.value.copy(this.skyU.hor.value);
    this.fog.color.copy(untone(mixCol(A.fog, B.fog, k).getStyle()));
    scene.fog = this.fog;
    this.sky.position.copy(cam.position);
    // ---- towers ----
    const rv = rivalTower(t), ck = corkTower(t);
    this.rival.set(rv.built, rv.sway + rv.fall);
    this.cork.set(ck.built, ck.sway, ck.strake);
    // ---- clouds: storm bank rolls in, everything drifts with the wind ----
    const wind = windAt(t), stormK = clamp(seg(t, T.test - 1, T.test + 3) * 0.25 + seg(t, T.monsoon - 1, T.monsoon + 5) * 0.75);
    const cloudCol = mixCol(A.cloud, B.cloud, k);
    for (const c of this.clouds) {
      const p = c.p.clone();
      p.z += t * (6 + 20 * wind) + (c.storm ? stormK * 1100 : 0);
      c.s.position.copy(p);
      (c.s.material as THREE.SpriteMaterial).color.copy(c.storm ? mixCol("#4d5668", "#2a3350", m.b === "night" ? k : 0) : cloudCol);
      (c.s.material as THREE.SpriteMaterial).opacity = c.storm ? (t > T.cork - 0.05 ? 0.0 : 1) : 1;
    }
    (this.sea.material as THREE.MeshLambertMaterial).map!.offset.set(t * 0.002, -t * 0.01 * (1 + 2 * wind));
    // ---- the contract flutters ----
    this.paper.rotation.set(-Math.PI / 2 + 0.03 * Math.sin(t * 9) * wind, 0, 0.12 + 0.02 * Math.sin(t * 5));
    // ---- wind streaks ----
    const streakOn = t > T.monsoon && t < T.cork - 0.05 && !(t >= T.like - 0.05 && t < T.starts - 0.05);
    this.streaks.forEach((s, i) => {
      s.visible = streakOn;
      if (!streakOn) return;
      const L = 18 + hrand(i, 1) * 24, speed = 40 + hrand(i, 2) * 25;
      const x = (hrand(i, 3) - 0.5) * 170, y = 4 + hrand(i, 4) * 170, span = 420;
      const z = -220 + ((t * speed + hrand(i, 5) * span) % span);
      s.position.set(x, y, z);
      const to = cam.position.clone().sub(s.position); to.z = 0; to.normalize();
      s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 0, 1)).normalize(), to));
      s.scale.set(L, 0.12 + 0.002 * cam.position.distanceTo(s.position), 1);
    });
    // ---- the overhead flow diagram ----
    const fm = t >= T.when - 0.05 && t < T.like - 0.05 ? 0 : t >= T.chops - 0.05 && t < T.barely - 0.05 ? 1 : -1;
    this.flow.mesh.visible = fm >= 0;
    if (fm >= 0) this.flow.draw(t, fm === 0 ? R.x : EN.x, fm as 0 | 1, fm === 0 ? Math.sin(rv.sway) * TOWER_H : 0);
    // ---- sparks: welding at the strake front, then at the crack ----
    const growing = ck.strake > 0.002 && ck.strake < 0.998;
    const crackOn = t > T.welds && t < T.split + 0.6;
    this.sparks.forEach((s, i) => {
      const life = (t * 3 + hrand(i, 1)) % 1;
      if (growing) {
        const pts = this.cork.front, P0 = pts[Math.min(pts.length - 1, Math.floor(ck.strake * (pts.length - 1)))].clone().add(EN);
        const dir = new THREE.Vector3(hrand(i, 2) - 0.5, hrand(i, 3) - 0.2, hrand(i, 4) - 0.5).normalize();
        s.position.copy(P0).addScaledVector(dir, life * 4).add(new THREE.Vector3(0, -life * life * 3, 0));
        s.scale.setScalar(i === 0 ? 7 : 1.2 * (1 - life));
        if (i === 0) s.position.copy(P0);
        s.visible = true;
      } else if (crackOn) {
        const base = new THREE.Vector3(R.x + (hrand(i, 6) - 0.5) * 4, 1.8 + hrand(i, 7) * 2.5, TOWER_R + 0.6);
        const dir = new THREE.Vector3(hrand(i, 2) - 0.5, hrand(i, 3), 0.6).normalize();
        s.position.copy(base).addScaledVector(dir, life * 2.5).add(new THREE.Vector3(0, -life * life * 1.5, 0));
        s.scale.setScalar(0.35 * (1 - life) + (i === 0 ? 0.9 * seg(t, T.split - 0.1, T.split + 0.1) : 0));
        s.visible = true;
      } else s.visible = false;
    });
    // ---- the crack ----
    const ck2 = t < T.welds ? 0 : seg(t, T.welds, T.split + 0.25);
    this.crack.mesh.visible = ck2 > 0;
    const key = ck2.toFixed(2);
    if (ck2 > 0 && key !== this.crack.key) {
      this.crack.key = key;
      const g = this.crack.g; g.clearRect(0, 0, 512, 512);
      const r = rng(9), pts: [number, number][] = [[20, 300]];
      for (let i = 1; i <= 16; i++) pts.push([20 + i * 30, 300 + (r() - 0.5) * 70]);
      const n = Math.max(2, Math.floor(pts.length * ck2));
      const draw = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
      draw(26 * (0.4 + ck2), "rgba(255,140,40,0.55)");
      draw(14, "#0b0a0c");
      draw(4 + 6 * ck2, "#ffd27a");
      if (ck2 > 0.6) for (let b = 0; b < 4; b++) { const [x, y] = pts[3 + b * 3]; g.strokeStyle = "#0b0a0c"; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 - r() * 40, y - 40 - r() * 50); g.stroke(); }
      this.crack.tex.needsUpdate = true;
    }
    // ---- aviation lamp blinks at night ----
    this.lamp.visible = m.b === "night" && k > 0.5 && Math.sin(t * 4) > 0;
    // fog distance per shot scale
    this.fog.near = 350; this.fog.far = 2800;
  }
}

export { ease };
