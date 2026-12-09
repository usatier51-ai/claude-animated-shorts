// Emus: a jointed hero emu (shaggy body, long blue-grey neck, big cartoon eyes, grey two-segment legs with three toes)
// animated per frame (run, trot, graze, look, shake, blink; an optional army slouch hat), and an instanced herd of
// simpler emus for the thousands on the horizon. Faces +z, feet on y = 0, about 1.7 m tall standing.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./lib/shade";

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o), 1);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const hr = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** shaggy brown feathers: long drooping strands, mottled grey-brown */
let _ft: THREE.Texture | null = null;
export function featherTex() {
  if (_ft) return _ft;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!;
  g.fillStyle = "#6a5440"; g.fillRect(0, 0, S, S);
  let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 900; i++) {
    const x = r() * S, y = r() * S, L = 10 + r() * 26, v = r();
    g.strokeStyle = v < 0.35 ? "rgba(40,30,24,0.55)" : v < 0.7 ? "rgba(150,124,94,0.5)" : "rgba(92,78,66,0.6)"; g.lineWidth = 1.5 + r() * 2;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + (r() - 0.5) * 6, y + oy + L * 0.5, x + ox + (r() - 0.5) * 4, y + oy + L); g.stroke(); }
  }
  _ft = new THREE.CanvasTexture(c); _ft.colorSpace = THREE.SRGBColorSpace; _ft.wrapS = _ft.wrapT = THREE.RepeatWrapping; return _ft;
}

/** the body: an egg with a ragged drooping skirt of feathers (one geometry, so the herd can share it) */
export function emuBodyGeo(detail = 1) {
  const b = new THREE.SphereGeometry(0.4, 18 * detail, 12 * detail);
  const p = b.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    x *= 0.78; z *= 1.22; y *= 0.86;
    if (z < 0) { y += -z * 0.18; }                       // the rump rides high
    if (y < -0.1) { const k = (-0.1 - y); y -= k * 0.9 * (0.7 + 0.6 * hr(Math.round(Math.atan2(z, x) * 9), 3)); x *= 1 + k * 0.6; z *= 1 + k * 0.3; } // ragged skirt
    p.setXYZ(i, x, y, z);
  }
  b.computeVertexNormals();
  return b;
}

export type EmuPose = {
  speed?: number;     // 0 stand .. 1 walk .. 3 full sprint (stride and bounce)
  phase?: number;     // gait phase, radians
  graze?: number;     // 0..1 head down to the ground, pecking
  peck?: number;      // pecking phase
  look?: number;      // head yaw toward camera etc. (radians)
  tilt?: number;      // head roll (quizzical / smug)
  shake?: number;     // 0..1 a full-body feather shake
  blink?: number;     // 0..1 eyelids
  up?: number;        // 0..1 neck stretched tall, alert
  lean?: number;      // body pitch forward
};

export class Emu {
  root = new THREE.Group(); body = new THREE.Group(); neck = new THREE.Group(); head = new THREE.Group();
  legs: { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group }[] = [];
  lids: THREE.Mesh[] = []; hat: THREE.Group | null = null; skirt!: THREE.Mesh;
  constructor(public seed = 1, opts: { hat?: boolean; tone?: number } = {}) {
    const tone = opts.tone ?? 1;
    const ft = featherTex();
    const fm = lam({ map: ft, color: new THREE.Color(1, 1, 1).multiplyScalar(0.9 + 0.2 * hr(seed, 1) * tone) });
    const skin = lam({ color: "#7e8fa6" }), dark = lam({ color: "#2e2a28" }), legM = lam({ color: "#5e5a58" }), beak = lam({ color: "#3a3634" });
    this.body.position.set(0, 1.0, 0); this.root.add(this.body);
    this.skirt = mesh(emuBodyGeo(2), fm); this.body.add(this.skirt);
    // neck: from the front-top of the body, thin and blue-grey with a dark feathered back
    this.neck.position.set(0, 0.16, 0.34); this.body.add(this.neck);
    const ng = new THREE.CylinderGeometry(0.045, 0.085, 0.62, 10); ng.translate(0, 0.31, 0);
    this.neck.add(mesh(ng, skin));
    const nf = new THREE.CylinderGeometry(0.05, 0.11, 0.42, 10, 1, false, Math.PI * 0.6, Math.PI * 0.8); nf.translate(0, 0.2, -0.012); this.neck.add(mesh(nf, fm));
    this.head.position.set(0, 0.62, 0.0); this.neck.add(this.head);
    const hd = new THREE.SphereGeometry(0.075, 14, 10); hd.scale(0.85, 0.8, 1.15); this.head.add(mesh(hd, skin));
    const crown = new THREE.SphereGeometry(0.07, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); crown.scale(0.9, 0.7, 1.2); const cm = mesh(crown, dark, 0, 0.02, -0.01); this.head.add(cm);
    const bk = new THREE.ConeGeometry(0.035, 0.11, 8); bk.rotateX(Math.PI / 2); bk.scale(1.25, 0.55, 1); this.head.add(mesh(bk, beak, 0, -0.015, 0.11));
    // big cartoon eyes: white, an orange iris ring and a black pupil; lids for blinks
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 0.052, 0.018, 0.035); e.rotation.y = sx * 0.55; this.head.add(e);
      e.add(mesh(new THREE.SphereGeometry(0.03, 12, 10), lam({ color: "#fbf7ee" })));
      const ir = mesh(new THREE.SphereGeometry(0.018, 10, 8), lam({ color: "#c8641e" }), 0, 0, 0.017); ir.scale.z = 0.5; e.add(ir);
      const pu = mesh(new THREE.SphereGeometry(0.011, 8, 6), lam({ color: "#0c0a0a" }), 0, 0, 0.026); pu.scale.z = 0.5; e.add(pu);
      const lid = mesh(new THREE.SphereGeometry(0.032, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), skin); lid.rotation.x = -0.3; e.add(lid); this.lids.push(lid);
    }
    // legs: feathered drumstick, a grey shank and a scaly foot with three toes
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.14, -0.08, 0.02); this.body.add(hip);
      const th = new THREE.CylinderGeometry(0.085, 0.06, 0.32, 8); th.translate(0, -0.16, 0); hip.add(mesh(th, fm));
      const knee = new THREE.Group(); knee.position.set(0, -0.3, 0); hip.add(knee);
      const sh = new THREE.CylinderGeometry(0.032, 0.026, 0.62, 8); sh.translate(0, -0.31, 0); knee.add(mesh(sh, legM));
      const foot = new THREE.Group(); foot.position.set(0, -0.62, 0); knee.add(foot);
      for (const a of [-0.45, 0, 0.45]) { const tg = new THREE.CylinderGeometry(0.018, 0.012, 0.15, 6); tg.rotateX(Math.PI / 2); tg.translate(0, 0, 0.075); const to = mesh(tg, legM, 0, 0.01, 0); to.rotation.y = a; foot.add(to); }
      this.legs.push({ hip, knee, foot });
    }
    if (opts.hat) this.hat = slouchHat3D(), this.hat.position.set(0, 0.075, -0.005), this.head.add(this.hat);
  }
  /** h: height of the feet above ground; returns nothing; drives every joint */
  update(t: number, P: EmuPose = {}) {
    const sp = P.speed ?? 0, ph = P.phase ?? 0, g = P.graze ?? 0, sh = P.shake ?? 0, up = P.up ?? 0;
    const run = Math.min(1, sp / 1.2), sprint = Math.min(1, Math.max(0, (sp - 1) / 2));
    // legs: the stance leg sweeps back, the swing leg folds and reaches forward
    this.legs.forEach((L, k) => {
      const p = ph + k * Math.PI, s = Math.sin(p), c = Math.cos(p);
      const amp = 0.25 * run + 0.35 * sprint;
      L.hip.rotation.x = -amp * s - 0.1 * run;
      const swing = Math.max(0, c);
      L.knee.rotation.x = 0.25 + (0.5 * run + 0.6 * sprint) * swing * swing + 0.05 * Math.sin(t * 1.3 + this.seed) * (1 - run);
      L.foot.rotation.x = -L.hip.rotation.x - L.knee.rotation.x + 0.4 * swing * run;
    });
    // body: bounces twice a cycle, leans into a sprint, shakes
    const bounce = (0.03 * run + 0.07 * sprint) * Math.abs(Math.sin(ph));
    const breathe = 0.008 * Math.sin(t * 2.2 + this.seed);
    this.body.position.y = 1.0 - 0.05 * run + bounce + breathe - 0.08 * g;
    this.body.rotation.x = (P.lean ?? 0) + 0.18 * run + 0.12 * sprint + 0.25 * g;
    this.body.rotation.z = sh * 0.22 * Math.sin(t * 38);
    this.body.rotation.y = sh * 0.12 * Math.sin(t * 31 + 1);
    this.skirt.scale.set(1 + sh * 0.08 * Math.sin(t * 45), 1 - sh * 0.05 * Math.abs(Math.sin(t * 40)), 1);
    // neck: upright when standing, thrust forward when running, down to the ground when grazing
    const peck = g > 0.5 ? 0.18 * Math.max(0, Math.sin(P.peck ?? t * 7)) : 0;
    this.neck.rotation.x = -0.12 - 0.2 * up + 0.75 * run + 0.15 * sprint + 2.1 * g + peck + 0.06 * Math.sin(ph * 2) * run;
    this.neck.rotation.z = sh * 0.3 * Math.sin(t * 36 + 2);
    this.head.rotation.x = -this.neck.rotation.x - this.body.rotation.x + 0.15 + 0.5 * g;
    this.head.rotation.y = (P.look ?? 0);
    this.head.rotation.z = (P.tilt ?? 0) + sh * 0.4 * Math.sin(t * 42);
    const bl = Math.max(P.blink ?? 0, ((t * 0.6 + this.seed * 0.37) % 3.1) < 0.1 ? 1 : 0);
    this.lids.forEach((l) => { l.rotation.x = -0.3 - 1.0 * (1 - bl); l.visible = bl > 0.05; });
  }
}

/** a 3D Australian army slouch hat (khaki felt, the left brim pinned up with a rising-sun badge) */
export function slouchHat3D(scale = 1) {
  const g = new THREE.Group(), felt = lam({ color: "#8a7a52" }), band = lam({ color: "#c9b98a" }), badge = lam({ color: "#d8b040" });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 24), felt); g.add(brim);
  const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 16), felt); cr.position.y = 0.055; g.add(cr);
  const dent = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), felt); dent.scale.y = 0.35; dent.position.y = 0.1; g.add(dent);
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.091, 0.03, 16), band); bd.position.y = 0.02; g.add(bd);
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 24, 1, false, Math.PI * 0.75, Math.PI * 0.5), felt);
  flap.position.set(-0.02, 0.0, 0); flap.rotation.z = -1.25; flap.position.x = -0.075; flap.position.y = 0.08; g.add(flap);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), badge); b.position.set(-0.16, 0.1, 0); g.add(b);
  g.scale.setScalar(scale);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

/** Thousands of emus as instances: a merged body+neck+head and two legs per bird. set(i, ...) each frame. */
export class EmuHerd {
  bodies: THREE.InstancedMesh; legs: THREE.InstancedMesh; n = 0;
  private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1);
  private L = new THREE.Matrix4();
  constructor(public max: number) {
    const body = emuBodyGeo(1); body.translate(0, 1.0, 0);
    const neck = new THREE.CylinderGeometry(0.045, 0.08, 0.66, 6); neck.translate(0, 0.33, 0); neck.rotateX(0.45); neck.translate(0, 1.14, 0.3);
    const head = new THREE.SphereGeometry(0.08, 8, 6); head.scale(0.85, 0.8, 1.3); head.translate(0, 1.72, 0.6);
    const beak = new THREE.ConeGeometry(0.035, 0.1, 6); beak.rotateX(Math.PI / 2); beak.translate(0, 1.7, 0.7);
    const col = (g: THREE.BufferGeometry, c: string) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), C = new THREE.Color(c); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
    const geo = mergeGeometries([col(body, "#6a5440"), col(neck, "#7e8fa6"), col(head, "#5a6476"), col(beak, "#3a3634")])!;
    this.bodies = new THREE.InstancedMesh(geo, lam({ vertexColors: true }), max);
    const lg = new THREE.CylinderGeometry(0.035, 0.025, 0.95, 5); lg.translate(0, -0.475, 0);
    this.legs = new THREE.InstancedMesh(lg, lam({ color: "#5e5a58" }), max * 2);
    for (const m of [this.bodies, this.legs]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; }
  }
  begin() { this.n = 0; }
  /** one bird at x,z heading h (radians, 0 = +z), gait speed 0..3, phase, graze 0..1, scale */
  add(x: number, z: number, h: number, speed: number, phase: number, graze = 0, sc = 1, y = 0) {
    if (this.n >= this.max) return;
    const i = this.n++, run = Math.min(1, speed / 1.2);
    const bob = (0.03 + 0.05 * Math.min(1, speed / 3)) * Math.abs(Math.sin(phase)) * run;
    this.e.set(0.15 * run + 0.5 * graze, h, 0, "YXZ"); this.q.setFromEuler(this.e);
    this.v.set(x, y + bob * sc - 0.06 * graze, z); this.s.setScalar(sc);
    this.M.compose(this.v, this.q, this.s); this.bodies.setMatrixAt(i, this.M);
    for (let k = 0; k < 2; k++) {
      const a = (0.3 + 0.35 * Math.min(1, speed / 3)) * run * Math.sin(phase + k * Math.PI);
      this.e.set(-a, h, 0, "YXZ"); this.q.setFromEuler(this.e);
      const ox = (k ? 0.13 : -0.13) * sc;
      this.v.set(x + Math.cos(h) * ox, y + (0.95 + bob) * sc, z - Math.sin(h) * ox);
      this.L.compose(this.v, this.q, this.s); this.legs.setMatrixAt(i * 2 + k, this.L);
    }
  }
  end() {
    this.bodies.count = this.n; this.legs.count = this.n * 2;
    this.bodies.instanceMatrix.needsUpdate = true; this.legs.instanceMatrix.needsUpdate = true;
  }
}
