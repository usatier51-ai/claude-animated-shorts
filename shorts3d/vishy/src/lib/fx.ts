// Style upgrades from references/study2/REPORT.md section 8, shared by the Dr. shorts (copied into each project's src/lib):
//   MotionBlur  - screen-space directional blur from the camera's own motion (whips streak, holds stay sharp)
//   Rig         - wraps a story's cameraAt: whip-pan transitions at every cut, a slow push-in (FOV) over every shot,
//                 banking roll from the pan rate plus a small handheld drift
//   Clouds      - big lit cumulus billboards on a ring around the camera, a glowing moon for night beats
//   Motes       - camera-centred, always-on particles (dust, leaves, snow, pollen, motes), wrapped in a box
//   Chips       - in-world infographic chips (value pills, green ticks, red crosses) pinned to 3D points (DOM, projected)
//   dressing    - poles with sagging wires, picket fences, crates and barrels for denser sets
import * as THREE from "three";
import { Effect, EffectAttribute } from "postprocessing";
import { NOINK } from "./ink";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const sm = (u: number) => u * u * (3 - 2 * u);
const hrand = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- motion blur
const mbFrag = /* glsl */ `
uniform vec2 mbDir;
float mbHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float L = length(mbDir);
  if (L < 0.0015) { outputColor = inputColor; return; }
  const int N = 28;
  float j = mbHash(uv * 913.0) - 0.5;
  vec4 acc = vec4(0.0);
  for (int i = 0; i < N; i++) {
    float f = (float(i) + 0.5 + j) / float(N) - 0.5;
    acc += texture2D(inputBuffer, clamp(uv + mbDir * f, vec2(0.001), vec2(0.999)));
  }
  outputColor = acc / float(N);
}`;
export class MotionBlur extends Effect {
  constructor() {
    super("MotionBlur", mbFrag, { attributes: EffectAttribute.CONVOLUTION, uniforms: new Map([["mbDir", new THREE.Uniform(new THREE.Vector2())]]) });
  }
  set dir(v: THREE.Vector2) { (this.uniforms.get("mbDir")!.value as THREE.Vector2).copy(v); }
}

// ---------------------------------------------------------------- camera rig
export type CamOut = { pos: THREE.Vector3; look: THREE.Vector3; roll: number; up?: number[]; idx: number; t0: number; t1: number; [k: string]: any };
export type RigOpts = { whip?: number; whipFrames?: number; push?: number; bank?: number; drift?: number; arrive?: number; arriveT?: number; noWhip?: number[]; noPush?: number[]; noArrive?: number[] };
/** A macro close-up cut into a shot: the camera glides from -> to, with a very shallow depth of field whose focus
 *  racks from focus[0] to focus[1] (metres along the view) between rack[0] and rack[1] (seconds). */
export type Insert = { t0: number; t1: number; from: [number[], number[]]; to: [number[], number[]]; focus?: [number, number]; rack?: [number, number]; cInf?: number; fov?: number };
/** Pose of the camera after the rig: base pose from cameraAt, then (in camera space) yaw for the whip, roll, FOV scale. */
export type RigPose = CamOut & { yaw: number; pitch: number; fovK: number; yawRate: number; cut: number; focusD?: number; macro?: boolean };
type Cut = { t0: number; t1: number; shot: number; ins: Insert | null; fresh: boolean };

export class Rig {
  o: Required<RigOpts>;
  cuts: Cut[] = [];
  constructor(public cameraAt: (t: number) => CamOut, public shots: { t0: number; t1: number }[], opts: RigOpts = {}, public inserts: Insert[] = []) {
    this.o = { whip: 0.55, whipFrames: 3, push: 0.13, bank: 0.1, drift: 0.005, arrive: 0.22, arriveT: 0.7, noWhip: [], noPush: [], noArrive: [], ...opts };
    shots.forEach((s, i) => {
      let t = s.t0, fresh = true;
      for (const ins of [...inserts].sort((a, b) => a.t0 - b.t0)) {
        if (ins.t0 < s.t0 || ins.t0 >= s.t1) continue;
        if (ins.t0 > t) this.cuts.push({ t0: t, t1: ins.t0, shot: i, ins: null, fresh });
        this.cuts.push({ t0: ins.t0, t1: Math.min(ins.t1, s.t1), shot: i, ins, fresh: false });
        t = Math.min(ins.t1, s.t1); fresh = false;
      }
      if (t < s.t1) this.cuts.push({ t0: t, t1: s.t1, shot: i, ins: null, fresh });
    });
  }
  cutAt(t: number) { let i = this.cuts.findIndex((c) => t >= c.t0 && t < c.t1); if (i < 0) i = t < this.cuts[0].t0 ? 0 : this.cuts.length - 1; return i; }
  /** the story camera (or an insert) plus a fast settling 'arrival' swoop at the start of each shot */
  base(t: number): CamOut & { cut: number } {
    const c = this.cameraAt(t) as CamOut & { cut: number };
    const ci = this.cutAt(t), K = this.cuts[ci];
    c.cut = ci;
    if (K.ins) {
      const I = K.ins, u = sm(seg(t, K.t0, K.t1));
      c.pos = new THREE.Vector3().fromArray(I.from[0]).lerp(new THREE.Vector3().fromArray(I.to[0]), u);
      c.look = new THREE.Vector3().fromArray(I.from[1]).lerp(new THREE.Vector3().fromArray(I.to[1]), u);
      c.cInf = I.cInf ?? 34; (c as any).macro = true; (c as any).fovIns = I.fov ?? 1;
      if (I.focus) { const r = I.rack ?? [K.t0 + 0.35 * (K.t1 - K.t0), K.t0 + 0.6 * (K.t1 - K.t0)]; (c as any).focusD = I.focus[0] + (I.focus[1] - I.focus[0]) * sm(seg(t, r[0], r[1])); }
      return c;
    }
    if (ci > 0 && K.fresh && !this.o.noArrive.includes(K.shot)) {
      const u = seg(t, K.t0, K.t0 + this.o.arriveT), k = Math.pow(1 - u, 3);
      if (k > 0) {
        const f = c.look.clone().sub(c.pos), d = f.length(); f.normalize();
        const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0));
        if (r.lengthSq() < 1e-6) r.set(1, 0, 0); else r.normalize();
        const side = K.shot % 2 ? 1 : -1;
        c.pos = c.pos.clone().addScaledVector(f, -this.o.arrive * d * k).addScaledVector(r, side * this.o.arrive * 0.8 * d * k).add(new THREE.Vector3(0, this.o.arrive * 0.35 * d * k, 0));
      }
    }
    return c;
  }
  /** no whip into a cut that continues its shot's move (listed in noWhip, by shot index) */
  private whips(i: number) { const K = this.cuts[i]; return !(K.fresh && this.o.noWhip.includes(K.shot)); }
  /** yaw offset (rad) of the whip at time t, inside cut ci */
  whipYaw(t: number, ci: number) {
    const W = this.o.whipFrames / 30, A = this.o.whip, s = this.cuts[ci];
    let y = 0;
    if (this.cuts[ci + 1] && this.whips(ci + 1)) { const u = seg(t, s.t1 - W, s.t1); y += A * u * u * (ci % 2 ? -1 : 1); }
    if (ci > 0 && this.whips(ci)) { const u = seg(t, s.t0, s.t0 + W); const v = 1 - u; y -= A * v * v * ((ci - 1) % 2 ? -1 : 1); }
    return y;
  }
  pose(t: number): RigPose {
    const c = this.base(t) as RigPose;
    const s = this.cuts[c.cut];
    const L = s.t1 - s.t0;
    c.fovK = (this.o.noPush.includes(s.shot) ? 1 : 1 - (s.ins ? 0.08 : this.o.push) * Math.min(1, L / 3) * sm(seg(t, s.t0, s.t1))) * ((c as any).fovIns ?? 1);
    const dt = 2 / 30, ta = Math.max(s.t0, t - dt), tb = Math.min(s.t1 - 1e-4, t + dt);
    let rate = 0;
    if (tb > ta) {
      const A = this.base(ta), B = this.base(tb);
      if (A.cut === c.cut && B.cut === c.cut) {
        const fa = A.look.clone().sub(A.pos).normalize(), fb = B.look.clone().sub(B.pos).normalize();
        const right = new THREE.Vector3().crossVectors(fa, new THREE.Vector3(0, 1, 0));
        if (right.lengthSq() < 1e-6) right.set(1, 0, 0); else right.normalize();
        rate = fb.clone().sub(fa).dot(right) / (tb - ta);
      }
    }
    c.yaw = this.whipYaw(t, c.cut);
    c.yawRate = (this.whipYaw(Math.min(t + 0.5 / 30, s.t1 - 1e-4), c.cut) - this.whipYaw(Math.max(t - 0.5 / 30, s.t0), c.cut)) / (1 / 30);
    if (t - s.t0 < 0.5 / 30 && c.cut > 0) c.yawRate = (this.whipYaw(t + 1 / 30, c.cut) - c.yaw) * 30;
    c.pitch = 0;
    c.roll = (c.roll ?? 0) + clamp(-this.o.bank * rate, -0.055, 0.055) + this.o.drift * Math.sin(t * 0.83 + c.cut) + 0.5 * this.o.drift * Math.sin(t * 1.9)
      - 0.12 * Math.sign(c.yaw) * Math.min(1, Math.abs(c.yaw) / this.o.whip);
    return c;
  }
  /** apply a pose to a camera */
  apply(cam: THREE.PerspectiveCamera, c: RigPose, fov0: number) {
    cam.position.copy(c.pos);
    cam.up.set(...((c.up ?? [0, 1, 0]) as [number, number, number]));
    cam.lookAt(c.look);
    cam.rotateY(c.yaw);
    cam.rotateZ(c.roll);
    cam.fov = fov0 * c.fovK;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  /** blur vector in uv units for the frame at t: the whip's own yaw rate plus the base camera's screen motion */
  blur(cam: THREE.PerspectiveCamera, c: RigPose, t: number, fov0: number, shutter = 0.55) {
    const hfov = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
    const v = new THREE.Vector2(-(c.yawRate / 30) / hfov, 0);   // whip: positive yaw turns left, the picture slides right
    const p = this.pose(Math.max(0, t - 1 / 30));
    if (p.cut === c.cut) {
      const prev = cam.clone(); this.apply(prev, { ...p, yaw: 0, roll: p.roll } as RigPose, fov0);
      const cur = cam.clone(); this.apply(cur, { ...c, yaw: 0 } as RigPose, fov0);
      const fwd = new THREE.Vector3(); cur.getWorldDirection(fwd);
      const d = Math.max(0.5, c.look.clone().sub(c.pos).length());
      const P = cur.position.clone().addScaledVector(fwd, d);
      const a = P.clone().project(prev), b = P.clone().project(cur);
      v.x += (b.x - a.x) / 2; v.y += (b.y - a.y) / 2;
    }
    v.multiplyScalar(shutter);
    if (v.length() > 0.3) v.setLength(0.3);
    if (v.length() < 0.004) v.set(0, 0);
    return v;
  }
}

// ---------------------------------------------------------------- holograms / x-ray ghosts
const holoVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const holoFrag = /* glsl */ `
uniform vec3 uCol; uniform float uT; uniform float uAmt; uniform float uCut; uniform float uLine; uniform float uGain;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main() {
  if (vW.y > uCut) discard;
  float fres = uLine > 0.5 ? 1.0 : pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7);
  float scan = 0.62 + 0.38 * sin(vW.y * 26.0 - uT * 7.0);
  float band = smoothstep(uCut - 0.25, uCut, vW.y);
  float a = uAmt * ((uLine > 0.5 ? 0.85 : 0.14 + 0.75 * fres) * scan + band * 0.9);
  gl_FragColor = vec4(uCol * (1.0 + band * 1.6), min(1.0, a * uGain));
}`;
/** A glowing cyan hologram / x-ray ghost of a set of meshes (built from their geometries), revealed by a rising scan
 *  line. xray = drawn through solid ground and walls. */
export class Holo {
  group = new THREE.Group();
  mats: THREE.ShaderMaterial[] = [];
  y0 = 0; y1 = 1;
  constructor(src: THREE.Object3D, public color = "#5ff6ff", public xray = false, public gain = 1) {
    const box = new THREE.Box3().setFromObject(src); this.y0 = box.min.y - 0.05; this.y1 = box.max.y + 0.3;
    src.updateMatrixWorld(true);
    const mk = (line: boolean) => {
      const m = new THREE.ShaderMaterial({ vertexShader: holoVert, fragmentShader: holoFrag, transparent: true, depthWrite: false, depthTest: !xray, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uCol: { value: new THREE.Color(color) }, uT: { value: 0 }, uAmt: { value: 0 }, uCut: { value: 0 }, uLine: { value: line ? 1 : 0 }, uGain: { value: gain } } });
      this.mats.push(m); return m;
    };
    const fill = mk(false), line = mk(true);
    src.traverse((o: any) => {
      if (!o.isMesh) return;
      const m = new THREE.Mesh(o.geometry, fill); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorldNeedsUpdate = true; m.layers.set(NOINK); m.renderOrder = 50; m.frustumCulled = false;
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), line); e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); e.matrixWorldNeedsUpdate = true; e.layers.set(NOINK); e.renderOrder = 51; e.frustumCulled = false;
      this.group.add(m, e);
    });
    this.group.visible = false;
  }
  /** amt 0..1 (with a flicker as it switches on), reveal 0..1 (the scan line rising through it) */
  update(t: number, amt: number, reveal: number) {
    this.group.visible = amt > 0.01;
    const flick = amt < 1 && amt > 0 ? (Math.sin(t * 97) > 0 ? 1 : 0.45) : 1;
    for (const m of this.mats) { m.uniforms.uT.value = t; m.uniforms.uAmt.value = amt * flick; m.uniforms.uCut.value = this.y0 + (this.y1 - this.y0) * reveal; }
  }
}

/** a yellow tape measure laid from a to b (lifted dy above both), unrolling with update(u) */
export class Tape {
  mesh: THREE.Mesh; tex: THREE.CanvasTexture; L: number;
  constructor(a: THREE.Vector3, b: THREE.Vector3, width = 0.6, ticks = 22) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64; const g = cv.getContext("2d")!;
    g.fillStyle = "#ffd23a"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#1b1b1b";
    for (let i = 0; i < 16; i++) { const x = i * 32; g.fillRect(x, 0, 3, i % 4 === 0 ? 34 : 18); g.fillRect(x, 64 - (i % 4 === 0 ? 34 : 18), 3, 64); }
    g.fillRect(0, 0, 512, 4); g.fillRect(0, 60, 512, 4);
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.wrapS = THREE.RepeatWrapping; this.tex.anisotropy = 8;
    this.L = a.distanceTo(b);
    const geo = new THREE.PlaneGeometry(1, width); geo.translate(0.5, 0, 0); geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: this.tex, emissive: new THREE.Color("#5a4400"), polygonOffset: true, polygonOffsetFactor: -4 }));
    this.mesh.position.copy(a); this.mesh.receiveShadow = true;
    const d = b.clone().sub(a); this.mesh.rotation.order = "YXZ"; this.mesh.rotation.y = -Math.atan2(d.z, d.x); this.mesh.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z));
    this.tex.repeat.x = ticks / 16;
    this.mesh.visible = false;
    void ticks;
  }
  update(u: number) { this.mesh.visible = u > 0.001; this.mesh.scale.x = Math.max(0.001, u * this.L); this.tex.repeat.x = (u * this.L) / (this.L / 4); }
}

// ---------------------------------------------------------------- clouds + moon
function cloudTex(seed: number) {
  const W = 512, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  const puffs: [number, number, number][] = [];
  const n = 9 + Math.floor(hrand(seed, 1) * 6);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = 70 + u * (W - 140) + (hrand(seed, i + 2) - 0.5) * 40;
    const r = (42 + 52 * Math.sin(Math.PI * u) * (0.7 + 0.5 * hrand(seed, i + 20)));
    puffs.push([x, H - 60 - r * (0.55 + 0.35 * hrand(seed, i + 40)), r]);
  }
  // shaded underside first, then lit tops offset up-left
  for (const [x, y, r] of puffs) { const gr = g.createRadialGradient(x, y + r * 0.3, r * 0.2, x, y, r); gr.addColorStop(0, "#c9d3e3"); gr.addColorStop(1, "#aab6cc"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#aeb9cd"; g.fillRect(70, H - 75, W - 140, 22); g.beginPath(); g.ellipse(W / 2, H - 64, W / 2 - 60, 14, 0, 0, 7); g.fill();
  for (const [x, y, r] of puffs) { const gr = g.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y - r * 0.1, r * 0.92); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.7, "#f4f7fc"); gr.addColorStop(1, "rgba(236,241,250,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y - r * 0.12, r * 0.9, 0, 7); g.fill(); }
  // soft edge
  const id = g.getImageData(0, 0, W, H);
  void id;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function moonTex() {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  const halo = g.createRadialGradient(S / 2, S / 2, 30, S / 2, S / 2, S / 2); halo.addColorStop(0, "rgba(220,230,255,0.9)"); halo.addColorStop(0.35, "rgba(170,190,255,0.25)"); halo.addColorStop(1, "rgba(150,170,255,0)");
  g.fillStyle = halo; g.fillRect(0, 0, S, S);
  g.fillStyle = "#f4f2e6"; g.beginPath(); g.arc(S / 2, S / 2, 46, 0, 7); g.fill();
  g.fillStyle = "rgba(190,190,175,0.55)";
  [[-14, -10, 10], [12, 6, 8], [-4, 18, 6], [16, -16, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(S / 2 + x, S / 2 + y, r, 0, 7); g.fill(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export class Clouds {
  group = new THREE.Group();
  items: { m: THREE.Mesh; a: number; r: number; h: number; s: number; v: number }[] = [];
  moon: THREE.Mesh;
  constructor(n = 16) {
    const texes = [0, 1, 2, 3].map((k) => cloudTex(k + 3));
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: texes[i % 4], transparent: true, depthWrite: false, fog: false, color: "#ffffff" });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), mat);
      m.layers.set(NOINK); m.renderOrder = -5; m.frustumCulled = false;
      const a = (i / n) * Math.PI * 2 + hrand(i, 7) * 0.3, r = 1700 + hrand(i, 8) * 1500;
      this.items.push({ m, a, r, h: 260 + hrand(i, 9) * 420, s: 380 + hrand(i, 10) * 420, v: 0.004 + hrand(i, 11) * 0.004 });
      this.group.add(m);
    }
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.moon.layers.set(NOINK); this.moon.renderOrder = -6; this.moon.frustumCulled = false; this.group.add(this.moon);
  }
  /** tint: cloud colour multiplier (sunset pink, night blue); amount 0..1 fades them; moon 0..1 */
  update(t: number, cam: THREE.Camera, tint = new THREE.Color("#ffffff"), amount = 1, moon = 0, moonDir = new THREE.Vector3(0.3, 0.42, -1)) {
    this.group.visible = amount > 0.01 || moon > 0.01;
    for (const it of this.items) {
      const a = it.a + t * it.v;
      it.m.position.set(cam.position.x + Math.cos(a) * it.r, cam.position.y * 0.3 + it.h, cam.position.z + Math.sin(a) * it.r);
      it.m.scale.set(it.s, it.s * 0.5, 1);
      it.m.quaternion.copy(cam.quaternion);
      const mm = it.m.material as THREE.MeshBasicMaterial; mm.color.copy(tint); mm.opacity = amount; it.m.visible = amount > 0.01;
    }
    this.moon.visible = moon > 0.01;
    const d = moonDir.clone().normalize();
    this.moon.position.copy(cam.position).addScaledVector(d, 2500);
    this.moon.scale.setScalar(520); this.moon.quaternion.copy(cam.quaternion);
    (this.moon.material as THREE.MeshBasicMaterial).opacity = moon;
  }
}

// ---------------------------------------------------------------- particles
export type MoteKind = "dust" | "leaves" | "snow" | "pollen" | "motes" | "rain" | "none";
const MOTE: Record<Exclude<MoteKind, "none">, { n: number; size: [number, number]; col: string[]; fall: number; drift: number; spin: number; op: number; stretch?: number }> = {
  dust: { n: 260, size: [0.025, 0.06], col: ["#f2dcb0", "#e8cfa0", "#fff0d0"], fall: -0.05, drift: 0.5, spin: 0, op: 0.7 },
  leaves: { n: 120, size: [0.08, 0.15], col: ["#e07a2a", "#d4532a", "#f0b13a", "#b8462a"], fall: 0.6, drift: 0.7, spin: 3, op: 1 },
  snow: { n: 420, size: [0.03, 0.07], col: ["#ffffff", "#eef4ff"], fall: 0.7, drift: 0.35, spin: 0, op: 0.95 },
  pollen: { n: 220, size: [0.02, 0.05], col: ["#fff6c8", "#f8ffd8", "#ffffff"], fall: -0.04, drift: 0.35, spin: 0, op: 0.85 },
  motes: { n: 200, size: [0.015, 0.04], col: ["#fff4d8", "#ffffff"], fall: -0.02, drift: 0.2, spin: 0, op: 0.8 },
  rain: { n: 600, size: [0.012, 0.012], col: ["#cfe0f4"], fall: 9, drift: 0.5, spin: 0, op: 0.55, stretch: 34 },
};
export class Motes {
  group = new THREE.Group();
  sets = new Map<string, THREE.InstancedMesh>();
  box = new THREE.Vector3(26, 14, 26);
  constructor(kinds: Exclude<MoteKind, "none">[]) {
    const dummy = new THREE.Object3D();
    for (const k of kinds) {
      const P = MOTE[k];
      const geo = k === "leaves" ? new THREE.CircleGeometry(0.5, 5) : new THREE.CircleGeometry(0.5, 6);
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: P.op, depthWrite: false, side: THREE.DoubleSide, vertexColors: false });
      const im = new THREE.InstancedMesh(geo, mat, P.n);
      const c = new THREE.Color();
      for (let i = 0; i < P.n; i++) { im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, c.set(P.col[i % P.col.length])); }
      im.layers.set(NOINK); im.frustumCulled = false; im.visible = false;
      this.sets.set(k, im); this.group.add(im);
    }
  }
  update(t: number, cam: THREE.Camera, kind: MoteKind, amount = 1) {
    const dummy = new THREE.Object3D();
    const B = this.box;
    for (const [k, im] of this.sets) {
      im.visible = k === kind && amount > 0.01;
      if (!im.visible) continue;
      const P = MOTE[k as Exclude<MoteKind, "none">];
      const cp = cam.position;
      for (let i = 0; i < P.n; i++) {
        // world-anchored lattice wrapped into a box around the camera: particles stay put in the world (parallax)
        const ph = hrand(i, 3) * 6.28;
        let x = hrand(i, 1) * B.x + Math.sin(t * 0.4 + ph) * P.drift + t * P.drift * 0.6;
        let y = hrand(i, 2) * B.y - t * P.fall + Math.sin(t * 0.7 + ph) * 0.2;
        let z = hrand(i, 4) * B.z + Math.cos(t * 0.33 + ph) * P.drift;
        const w = (v: number, c: number, L: number) => c - L / 2 + ((((v - (c - L / 2)) % L) + L) % L);
        x = w(x, cp.x, B.x); y = w(y, cp.y, B.y); z = w(z, cp.z, B.z);
        dummy.position.set(x, y, z);
        const sz = P.size[0] + (P.size[1] - P.size[0]) * hrand(i, 5);
        const dd = dummy.position.distanceTo(cp);
        const fade = amount * clamp((dd - 0.6) / 1.5, 0, 1) * clamp((13 - dd) / 4, 0, 1);
        dummy.quaternion.copy(cam.quaternion);
        if (P.spin) dummy.rotateZ(t * P.spin * (hrand(i, 6) - 0.5) + ph), dummy.rotateX(Math.sin(t * 2 + ph) * 1.1);
        dummy.scale.set(sz * fade, sz * fade * (P.stretch ?? (k === "leaves" ? 0.6 : 1)), 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
}

// ---------------------------------------------------------------- in-world chips (DOM projected)
export type Chip = { t0: number; t1: number; at: [number, number, number] | ((t: number) => [number, number, number]); text: string; kind?: "val" | "ok" | "no" | "tape" };
export class Chips {
  els: HTMLDivElement[] = [];
  constructor(public list: Chip[], public W: number, public H: number, before: Element) {
    const st = document.createElement("style");
    st.textContent = `.chip{position:absolute;left:0;top:0;transform-origin:50% 100%;font-family:'Baloo 2','Arial Rounded MT Bold',Arial,sans-serif;font-weight:800;white-space:nowrap;pointer-events:none;
      color:#1b2230;background:#fffdf6;border-radius:999px;padding:.12em .6em .08em;box-shadow:0 .12em 0 rgba(0,0,0,.28),0 0 0 .09em #1b2230;letter-spacing:.01em;}
      .chip:after{content:'';position:absolute;left:50%;bottom:-.42em;margin-left:-.28em;border:.28em solid transparent;border-top:.3em solid #1b2230;}
      .chip.ok{background:#3fc25a;color:#fff;border-radius:50%;padding:.05em .32em .02em;}
      .chip.no{background:#e8443a;color:#fff;border-radius:50%;padding:.05em .36em .02em;}
      .chip.tape{background:#ffd23a;border-radius:.18em;}`;
    document.head.appendChild(st);
    for (let i = 0; i < list.length; i++) { const d = document.createElement("div"); d.className = "chip " + (list[i].kind ?? "val"); d.innerHTML = list[i].kind === "ok" ? "✓" : list[i].kind === "no" ? "✗" : list[i].text; d.style.display = "none"; document.body.insertBefore(d, before); this.els.push(d); }
  }
  update(t: number, cam: THREE.Camera) {
    const v = new THREE.Vector3();
    this.list.forEach((c, i) => {
      const el = this.els[i];
      const on = t >= c.t0 && t < c.t1;
      if (!on) { el.style.display = "none"; return; }
      v.set(...(typeof c.at === "function" ? c.at(t) : c.at)).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3) { el.style.display = "none"; return; }
      const u = seg(t, c.t0, c.t0 + 0.3), o = 1 - seg(t, c.t1 - 0.15, c.t1);
      const s = Math.max(0.01, (u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1) * o);
      const size = (c.kind === "ok" || c.kind === "no" ? 0.1 : 0.068) * this.W;
      el.style.display = "block"; el.style.fontSize = `${Math.round(size)}px`;
      const x = (v.x * 0.5 + 0.5) * this.W, y = (1 - (v.y * 0.5 + 0.5)) * this.H;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) translateY(-${(size * 0.45).toFixed(1)}px) scale(${s.toFixed(3)})`;
    });
  }
}

// ---------------------------------------------------------------- set dressing helpers
type GY = (x: number, z: number) => number;
const lam = (c: string) => new THREE.MeshLambertMaterial({ color: c });
/** telegraph poles along a polyline (x,z pairs) with sagging wires between them */
export function poles(pts: [number, number][], gy: GY, h = 7) {
  const g = new THREE.Group();
  const wood = lam("#6e5136"), wireM = new THREE.LineBasicMaterial({ color: "#2a2622" });
  const tops: THREE.Vector3[][] = [];
  for (const [x, z] of pts) {
    const y = gy(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 7), wood); p.position.set(x, y + h / 2, z); p.castShadow = true; g.add(p);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), wood); bar.position.set(x, y + h - 0.5, z); bar.castShadow = true; g.add(bar);
    tops.push([-0.7, 0, 0.7].map((dx) => new THREE.Vector3(x + dx, y + h - 0.42, z)));
  }
  for (let i = 0; i + 1 < tops.length; i++) for (let k = 0; k < 3; k++) {
    const a = tops[i][k], b = tops[i + 1][k], P: THREE.Vector3[] = [];
    for (let s = 0; s <= 16; s++) { const u = s / 16; P.push(a.clone().lerp(b, u).add(new THREE.Vector3(0, -a.distanceTo(b) * 0.06 * 4 * u * (1 - u), 0))); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), wireM));
  }
  g.traverse((o) => o.layers.enable(0));
  return g;
}
/** picket fence from a to b */
export function fence(a: [number, number], b: [number, number], gy: GY, col = "#d9c7a4", h = 1.0) {
  const g = new THREE.Group(), m = lam(col);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 0.32));
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const pick = new THREE.BoxGeometry(0.11, h, 0.05);
  const im = new THREE.InstancedMesh(pick, m, n + 1); const d = new THREE.Object3D();
  for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; d.position.set(x, gy(x, z) + h / 2 - 0.05, z); d.rotation.set(0, -ang, (hrand(i, 3) - 0.5) * 0.06); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  im.castShadow = true; im.frustumCulled = false; g.add(im);
  for (const hy of [0.3, 0.72]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.07, 0.04), m);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; r.position.set(mx, gy(mx, mz) + hy * h, mz - 0.04); r.rotation.y = -ang; r.castShadow = true; g.add(r);
  }
  return g;
}
/** a small stack of crates / barrels / sacks at x,z */
export function clutter(x: number, z: number, gy: GY, seed = 1) {
  const g = new THREE.Group();
  const crate = lam("#a8763e"), barrel = lam("#6b7a86"), sack = lam("#d8c49a");
  const y = gy(x, z);
  const n = 2 + Math.floor(hrand(seed, 1) * 3);
  for (let i = 0; i < n; i++) {
    const k = Math.floor(hrand(seed, i + 2) * 3), dx = (hrand(seed, i + 10) - 0.5) * 1.6, dz = (hrand(seed, i + 20) - 0.5) * 1.0;
    let m: THREE.Mesh;
    if (k === 0) { m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), crate); m.position.set(x + dx, y + 0.3, z + dz); m.rotation.y = hrand(seed, i + 30); }
    else if (k === 1) { m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 12), barrel); m.position.set(x + dx, y + 0.4, z + dz); }
    else { m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), sack); m.scale.set(1, 0.7, 0.8); m.position.set(x + dx, y + 0.2, z + dz); }
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ---------------------------------------------------------------- acting: hop + squash when the expression changes
/** time since the state's `expr` last changed (searching back up to 0.5 s), deterministic per frame */
export function sinceChange<S extends { expr: string } | null>(fn: (t: number) => S, t: number, cur: string) {
  for (let k = 1; k <= 15; k++) { const s = fn(t - k / 30); if (!s || s.expr !== cur) return (k - 0.5) / 30; }
  return 99;
}
/** vertical offset (m) and y-squash for a hop that starts at dt = 0 */
export function hop(dt: number, seed: number, t: number, h = 0.13) {
  let y = 0, sq = 1 + 0.012 * Math.sin(t * 2.6 + seed * 1.7);
  if (dt < 0.42) {
    const u = dt / 0.32;
    if (u < 1) y = h * Math.sin(Math.PI * u), sq *= 1 + 0.06 * Math.sin(Math.PI * u);
    else sq *= 1 - 0.09 * Math.sin(Math.PI * (dt - 0.32) / 0.1);
  }
  return { y, sq };
}
