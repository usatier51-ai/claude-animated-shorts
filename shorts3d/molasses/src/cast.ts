// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink, wink and finger-up
// variants), standing in for the host at the bottom of the frame. The people of the North End in 1919 (the painter on
// the tank, kids catching leaks in cans, workers at lunch, passers-by who run from the wave and are caught, people
// stuck in the cold molasses), a mourner at the memorial and a passer-by on a summer day today are lit cards
// (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
import { buildHandProp, is3d, magnifier3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, TANK, MEMO, PARK, tauAt, frontAt, floodH, thickAt, seg, ease, back, inT, lerp, hrand, clamp, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";

const SU = 0.00216, SHADOW_LAYER = 6;
const W19: Outfit[] = [
  { jacket: "#5a4a3a", pants: "#3a3430", boots: "#2a2420", hat: "cap", cap: "#4a4038", skin: "#f5c9a0", scarf: "#8a3a2a" },
  { jacket: "#3a4250", pants: "#2e2e34", boots: "#1e1a18", hat: "cap", cap: "#2e323a", moustache: "#5a3a22", skin: "#ecd0b6", build: "stout" },
  { jacket: "#6a5a40", pants: "#4a4034", boots: "#2a2420", hat: "cap", cap: "#5a4a34", skin: "#f0c8a4" },
  { jacket: "#2e3440", pants: "#2a2a2e", boots: "#1e1a18", hat: "tophat", skin: "#f5c9a0", moustache: "#3a2a1a" },
  { jacket: "#7a3a3a", pants: "#3a3430", boots: "#2a2420", hat: "bonnet", dress: "#5a6a8a", hair: "#6b4a32", skin: "#ffe2c2", scarf: "#e8dcc0" },
  { jacket: "#4a5a4a", pants: "#3a3430", boots: "#2a2420", hat: "bonnet", dress: "#8a5a3a", hair: "#3a2a1a", skin: "#f5c9a0" },
  { jacket: "#6a6a72", pants: "#3a3a40", boots: "#2a2420", hat: "cap", cap: "#4a4a52", skin: "#d8a888", scarf: "#3a5a8a" },
];
const KID: Outfit[] = [
  { jacket: "#8a5a3a", pants: "#4a4034", boots: "#2a2420", hat: "cap", cap: "#5a4a34", skin: "#ffe2c2", build: "kid", scarf: "#b33a2e" },
  { jacket: "#4a5a7a", pants: "#3a3430", boots: "#2a2420", hat: "beanie", cap: "#c8322a", skin: "#f5c9a0", build: "kid" },
];
const PAINTER_O: Outfit = { jacket: "#d8d0c0", pants: "#6b3a1c", boots: "#2a2420", hat: "cap", cap: "#6b3a1c", skin: "#f5c9a0" };
const MOURNER_O: Outfit = { jacket: "#2a2e3a", pants: "#22242a", boots: "#1a1a1a", hat: "hair", hair: "#5a4030", skin: "#f5c9a0", scarf: "#8a2a2a" };
const NOW: Outfit[] = [
  { jacket: "#f2f2ee", pants: "#3a5a8a", boots: "#e8e8e8", hat: "hair", hair: "#3a2a1a", skin: "#c89a78", stripes: "#e0503a" },
  { jacket: "#f2c232", pants: "#2a3a5a", boots: "#f4f4f4", hat: "hair", hair: "#a8743a", skin: "#ffe2c2", build: "kid" },
  { jacket: "#4aa36c", pants: "#d8cfc0", boots: "#5a3a22", hat: "cap", cap: "#d8322a", skin: "#f5c9a0" },
  { jacket: "#e0789a", pants: "#2a2a30", boots: "#f4f4f4", hat: "hair", hair: "#1a1410", skin: "#8a5a3a" },
];

class Card {
  cv = document.createElement("canvas"); g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key = "";
  mesh: THREE.Mesh; shadow: THREE.Mesh;
  constructor(public w: number, public h: number, public k: number, geo: THREE.BufferGeometry) {
    this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k);
    this.g = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const m = cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.layers.set(NOINK); this.mesh.receiveShadow = false;
    this.shadow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.shadow.layers.set(SHADOW_LAYER); this.shadow.castShadow = true;
  }
  draw(key: string, fn: (p: Pen) => void) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height); g.setTransform(this.k, 0, 0, this.k, 0, 0);
    fn(new Pen(g));
    this.tex.needsUpdate = true;
  }
}
const bodyGeo = () => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; };

type State = { pos: THREE.Vector3; expr: Expr; fall?: boolean; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit; walk?: number } | null;
class Person {
  card: Card;
  group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State, k = 2.2) { this.card = new Card(600, 1000, k, bodyGeo()); this.group.add(this.card.mesh, this.card.shadow); }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3) {
    const s = this.fn(t);
    this.group.visible = !!s && (s.scale ?? 1) > 0.02;
    if (!s || !this.group.visible) return;
    this.group.position.copy(s.pos); this.group.scale.setScalar(s.scale ?? 1);
    { const hp = fxHop(sinceChange(this.fn as any, t, s.expr), this.seed, t); this.group.position.y += hp.y * (s.scale ?? 1); this.group.scale.y *= hp.sq; }
    const c = cam.position.clone().sub(s.pos);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    this.card.mesh.scale.x = s.mirror ? -1 : 1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const o = s.o ?? this.o;
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const tilt = Math.round((s.tilt ?? 0) * 2) / 2;
    const pk = Array.isArray(s.prop) ? `${s.prop[0]}${Math.round(s.prop[1] * 10)}` : String(s.prop);
    const walk = s.walk === undefined ? undefined : Math.round((s.walk % 1) * 16) / 16;
    const key = `${o === this.o ? 0 : 1}|${walk}|${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${s.headTilt ?? 0}|${s.fall ? 1 : 0}`;
    HAND.on = false;
    this.card.draw(key, (p) => bodyFront(p, o, { hide3d: true, mode: s.fall ? "fall" : s.sit ? "sit" : walk !== undefined ? "march" : "stand", phase: walk ?? 0, expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed }));
    { const self = this as any;
      if (!self.pg) { self.pg = new THREE.Group(); self.pgIn = new THREE.Group(); self.pgIn.position.z = 0.045; self.pg.add(self.pgIn); this.group.add(self.pg); self.pk = ""; }
      if (self.pk !== key) {
        self.pk = key;
        self.pgIn.traverse((q: any) => q.geometry?.dispose()); self.pgIn.clear();
        if (HAND.on && is3d(s.prop ?? null)) self.pgIn.add(buildHandProp(s.prop ?? null, HAND.x, HAND.y, HAND.u, SU, HAND.rot));
      }
      self.pg.rotation.copy(this.card.mesh.rotation); self.pg.scale.set(s.mirror ? -1 : 1, 1, 1); }
  }
}
// ---------------- Dr. Did You Know ----------------
const AR = 759 / 720;
const FIST = new THREE.Vector2((140 / 759 - 0.5) * AR, (720 - 520) / 720); // his raised fist, in card units (height 1)
const texes: Record<string, THREE.Texture> = {};
const load = (k: string, url: string) => new Promise<void>((res) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texes[k] = t; res(); }));
export const drReady = Promise.all([load("dr", DR), load("blink", DR_BLINK), load("wink", DR_WINK), load("salute", DR_SALUTE)]);

class Dr {
  group = new THREE.Group(); body = new THREE.Group();
  card: THREE.Mesh; glass: THREE.Group; piggy: THREE.Mesh; mound: THREE.Mesh; bush: THREE.Group; sandHeap: THREE.Group; shoots: THREE.Mesh[] = []; tears: THREE.Mesh[] = []; wet: THREE.Mesh;
  constructor() {
    const geo = new THREE.PlaneGeometry(AR, 1); geo.translate(0, 0.5, 0);
    this.card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, fog: false }));
    this.card.layers.set(NOINK);
    // the magnifying glass, its handle in his fist
    const gc = document.createElement("canvas"); gc.width = gc.height = 512; const g = gc.getContext("2d")!;
    g.lineCap = "round";
    g.strokeStyle = "#1a1a1a"; g.lineWidth = 50; g.beginPath(); g.moveTo(412, 444); g.lineTo(296, 300); g.stroke();
    g.strokeStyle = "#7a4a26"; g.lineWidth = 36; g.beginPath(); g.moveTo(412, 444); g.lineTo(296, 300); g.stroke();
    g.fillStyle = "rgba(185,228,255,0.38)"; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.fill();
    g.strokeStyle = "#1a1a1a"; g.lineWidth = 34; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.stroke();
    g.strokeStyle = "#c9a24a"; g.lineWidth = 20; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 14; g.beginPath(); g.arc(190, 190, 108, 3.6, 4.5); g.stroke(); g.beginPath(); g.arc(190, 190, 108, 4.75, 4.95); g.stroke();
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const s = 0.9 / 512, gg = new THREE.PlaneGeometry(0.9, 0.9); gg.translate((256 - 412) * s, (444 - 256) * s, 0);
    const gm = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    gm.layers.set(NOINK);
    this.glass = new THREE.Group(); this.glass.add(gm); gm.visible = false; { const m3 = magnifier3d(); m3.traverse((q: any) => { if (q.material) q.material = q.material.clone(); q.userData.p3 = true; }); this.glass.add(m3); } this.glass.position.set(FIST.x, FIST.y, 0.01);
    this.piggy = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), new THREE.MeshLambertMaterial({ color: "#8a7f74" })); this.mound.visible = false;
    this.bush = new THREE.Group(); this.sandHeap = new THREE.Group();
    // his tears: a wet shine on the lower lids and drops running down his cheeks
    const tc = document.createElement("canvas"); tc.width = 64; tc.height = 96; const tg = tc.getContext("2d")!;
    tg.fillStyle = "#1a1a1a"; tg.beginPath(); tg.moveTo(32, 4); tg.bezierCurveTo(54, 40, 60, 60, 56, 70); tg.arc(32, 66, 25, 0.15, Math.PI - 0.15); tg.bezierCurveTo(4, 60, 10, 40, 32, 4); tg.fill();
    tg.fillStyle = "#7fd0ff"; tg.beginPath(); tg.moveTo(32, 12); tg.bezierCurveTo(50, 42, 53, 58, 50, 68); tg.arc(32, 66, 19, 0.15, Math.PI - 0.15); tg.bezierCurveTo(11, 58, 14, 42, 32, 12); tg.fill();
    tg.fillStyle = "#ffffff"; tg.beginPath(); tg.ellipse(25, 60, 5, 8, -0.3, 0, 7); tg.fill();
    const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.105), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      m.layers.set(NOINK); m.renderOrder = 3; this.tears.push(m); this.body.add(m);
    }
    const wc = document.createElement("canvas"); wc.width = 128; wc.height = 48; const wg = wc.getContext("2d")!;
    const gr = wg.createRadialGradient(64, 24, 4, 64, 24, 60); gr.addColorStop(0, "rgba(150,220,255,0.85)"); gr.addColorStop(1, "rgba(150,220,255,0)");
    wg.fillStyle = gr; wg.beginPath(); wg.ellipse(64, 24, 62, 20, 0, 0, 7); wg.fill();
    const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace;
    this.wet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.06), new THREE.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, fog: false }));
    this.wet.layers.set(NOINK); this.wet.renderOrder = 2; this.wet.position.set(0.052, 0.565, 0.005); this.body.add(this.wet);
    this.body.add(this.card, this.glass, this.piggy);
    this.group.add(this.body);
  }
  update(t: number, cam: THREE.PerspectiveCamera, pose: DrPose | null | undefined, set: string) {
    this.group.visible = !!pose; this.mound.visible = this.bush.visible = this.sandHeap.visible = false;
    if (!pose) return;
    // tears: two drops sliding down from under the lenses, one after the other
    const cry = pose.tears === undefined ? 0 : seg(t, pose.tears, pose.tears + 0.5);
    (this.wet.material as THREE.MeshBasicMaterial).opacity = cry;
    const EYES = [[-0.034, 0.56], [0.139, 0.553]];
    this.tears.forEach((m, k) => {
      const u = pose.tears === undefined ? -1 : ((t - pose.tears - 0.3 - k * 0.45) / 1.3);
      m.visible = u >= 0;
      if (u < 0) return;
      const f = u % 1, [ex, ey] = EYES[k];
      m.position.set(ex + (k ? 0.03 : -0.03) * f, ey - 0.03 - 0.16 * ease(f), 0.006);
      m.scale.setScalar(0.6 + 0.6 * Math.min(1, f * 4));
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - seg(f, 0.8, 1);
    });
    const sal = pose.salute !== undefined && t >= pose.salute;
    const tex = sal ? texes.salute : pose.wink !== undefined && t > pose.wink && t < pose.wink + 0.6 ? texes.wink : (t * 0.9 + 0.4) % 3.1 < 0.13 ? texes.blink : texes.dr;
    const m = this.card.material as THREE.MeshBasicMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    const rise = back(seg(t, pose.pop ?? -9, (pose.pop ?? -9) + 0.45));
    const host = pose.mode === "host";
    [this.card, this.glass.children[0] as THREE.Mesh].forEach((o) => { const mm = o.material as THREE.MeshBasicMaterial; mm.depthTest = !host; o.renderOrder = host ? 990 : 0; });
    this.glass.children[0].renderOrder = host ? 991 : 1;
    this.body.traverse((q: any) => { if (q.userData.p3 && q.material) { q.material.depthTest = !host; q.renderOrder = host ? 992 : 0; } });
    this.glass.visible = pose.prop === "glass" && !sal;
    this.piggy.visible = false;
    this.glass.rotation.z = 0.1 * Math.sin(t * 1.7) - 0.05;
    const bob = 0.012 * Math.sin(t * 2.3), snap = sal ? 0.05 * Math.exp(-(t - pose.salute!) * 7) * Math.sin((t - pose.salute!) * 30) : 0;
    const tap = (pose.taps ?? []).reduce((m, tt) => Math.max(m, t > tt - 0.12 && t < tt + 0.3 ? Math.sin(Math.PI * seg(t, tt - 0.12, tt + 0.3)) : 0), 0);
    this.body.rotation.z = 0.02 * Math.sin(t * 1.3) + snap - 0.16 * tap;
    this.body.position.set(0, bob, 0);
    if (host) {
      // camera-fixed: x across the half-width, p[1] = top of his hair in half-heights, d metres ahead; h = frame heights
      const d = pose.p[2], H = d * Math.tan((cam.fov * Math.PI) / 360), W = H * cam.aspect, hm = pose.h * 2 * H;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const yb = pose.p[1] * H - hm - (1 - rise) * (hm * 0.8);
      this.group.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(right, pose.p[0] * W).addScaledVector(up, yb);
      this.group.quaternion.copy(cam.quaternion);
      this.group.scale.setScalar(hm);
    } else {
      const h = pose.h, y = pose.p[1] - (1 - rise) * h * 0.95;
      this.group.position.set(pose.p[0], y, pose.p[2]);
      const c = cam.position.clone().sub(this.group.position);
      this.group.quaternion.setFromEuler(new THREE.Euler(0, Math.atan2(c.x, c.z), 0));
      this.group.scale.set(pose.flip ? -h : h, h, h);
    }
  }
}


const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, dy, z);
const TANKFRONT = TANK.z + TANK.r;
const STUCK = (t: number) => inT(t, T.inThe - 0.1, T.died - 0.1);

/** a passer-by on the street when the wave comes: stands or strolls, sees it, runs; the front catches up and the
 *  molasses carries them on, sinking. x, z0: where they are at the burst; react: seconds before they run. */
function runner(x: number, z0: number, react: number, v: number, seed: number) {
  // when (in tau) does the front reach them, running from tau = react on at v m/s
  let tc = 99;
  for (let s = 0; s < 14; s += 0.02) { const zz = s < react ? z0 : z0 + v * (s - react); if (TANKFRONT + frontAt(s) >= zz) { tc = s; break; } }
  const zc = tc < react ? z0 : z0 + v * (tc - react);
  return (t: number) => {
    if (STUCK(t)) return null;
    const tau = tauAt(t), inHook = t < T.january - 0.1;
    if (!inHook && t < T.explodes - 0.2) { const dir = seed % 2 ? 1 : -1, a = t - (T.explodes - 0.2); return { pos: G(x, z0 + a * 1.1 * dir), expr: (seed % 3 ? "smile" : "neutral") as Expr, facing: (dir > 0 ? 1 : -1) as 1 | -1, walk: a * 1.4, look: 0 }; }
    if (tau < react) return { pos: G(x, z0), expr: (tau > 0 ? "shock" : "neutral") as Expr, facing: 0 as const, look: -0.2, wave: tau > 0 ? 0.8 : undefined };
    if (tau < tc) { const z = z0 + v * (tau - react); return { pos: G(x + 0.4 * Math.sin(tau * 2 + seed), z), expr: "shock" as Expr, facing: 0 as const, walk: (tau - react) * v * 0.55, look: 0 }; }
    const a = tau - tc, d = (6 + 8 * hrand(seed, 3)) * (1 - Math.exp(-a / 3)), z = zc + d;
    const h = floodH(x, z, t);
    return { pos: G(x + (hrand(seed, 4) - 0.5) * 2 * (1 - Math.exp(-a)), z, Math.max(-1.4, h - 1.15 - 0.2 * Math.min(1, a))), expr: (a < 2 ? "shock" : "pained") as Expr, facing: 0 as const, fall: a < 1.2, wave: a >= 1.2 ? 0.75 + 0.2 * Math.sin(t * 6 + seed) : undefined };
  };
}

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  dr = new Dr();
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const STREET = (t: number) => t < T.died - 0.1 || t >= T.sweetest - 0.1;
    // the painter on his plank, brushing brown over the leaks
    P(PAINTER_O, 11, (t) => {
      if (!inT(t, T.theTank - 0.2, T.around)) return null;
      const w = (this as any).scaffold as THREE.Object3D | undefined;
      if (!w) return null;
      const pos = w.position.clone().add(new THREE.Vector3(-0.5 * Math.cos(w.rotation.y), 0.06, 0.5 * Math.sin(w.rotation.y) + 0.25));
      return { pos, expr: t < T.paint ? "whistle" : "grin", facing: 0, wave: t > T.fix ? 0.55 + 0.35 * Math.sin(t * 7) : undefined, look: -0.3, scale: 0.95 };
    }, 1.8);
    // two kids under the leaks, catching the molasses in cans
    for (let k = 0; k < 2; k++) P(KID[k], 21 + k, (t) => {
      if (!inT(t, T.huge - 0.1, T.around - 0.1)) return null;
      return { pos: G(3.0 + k * 1.4, TANKFRONT + 1.0 + k * 0.4), expr: t < T.fix ? (k ? "lick" : "grin") : "smile", facing: k ? -1 : 1, prop: k ? "jerrycan" : null, look: k ? -0.5 : 0.5, scale: 1 };
    }, 1.6);
    // workers eating lunch by the tank fence; the bang; they run
    const LUNCH = [[4.6, -21.5], [6.0, -20.2], [-3.2, -23.0]];
    LUNCH.forEach(([x, z], k) => {
      const run = runner(x, z, 0.12 + k * 0.08, 6.2, 30 + k);
      P(W19[k], 30 + k, (t) => {
        if (!STREET(t) || t < T.around - 0.2) return null;
        if (t < T.explodes - 0.05) return { pos: G(x, z), expr: t > T.explodes - 0.5 ? "nervous" : k === 1 ? "laugh" : "smile", facing: 0, sit: true, look: k ? -0.4 : 0.4 };
        return run(t);
      }, 1.8);
    });
    // passers-by along the street: they stroll in the January shots; in the hook and after the burst they run
    const RUN: [number, number, number, number][] = [[-2.5, -12, 0.3, 6.5], [1.5, -6, 0.5, 7], [4.8, -1, 0.2, 6], [-5.2, 4, 0.7, 6.8], [0.5, 10, 0.4, 7.2], [-3.8, 16, 0.9, 6.4], [3.2, 24, 0.6, 7], [-1.2, 32, 1.1, 6.6], [5.4, 40, 0.8, 6.9], [-4.6, 48, 1.3, 7.1], [2.2, 56, 1.0, 6.5], [-2.8, 66, 1.4, 7.3]];
    RUN.forEach(([x, z0, react, v], k) => {
      const fn = runner(x, z0, react, v, 40 + k);
      P(W19[(k + 3) % W19.length], 40 + k, (t) => (STREET(t) && !(inT(t, T.huge - 0.1, T.around - 0.1)) ? fn(t) : null), 1.8);
    });
    // people stuck fast in the cold, thick molasses, calling for help
    const STK = [[-1.6, 10.5, 1.1], [1.4, 13.5, 1.05], [-3.8, 15.5, 1.15], [3.6, 8.5, 1.1], [0.2, 6.5, 1.1]];
    STK.forEach(([x, z, sink], k) => P(W19[(k + 1) % W19.length], 60 + k, (t) => {
      if (!STUCK(t)) return null;
      const h = floodH(x, z, t), th = thickAt(t);
      return { pos: G(x, z, h - sink - 0.15 * th), expr: k % 2 ? "pained" : "nervous", facing: 0, wave: 0.7 + 0.25 * Math.sin(t * (4 - 2.5 * th) + k), look: k % 2 ? 0.4 : -0.4, headTilt: 0.1 * Math.sin(t * 2 + k) };
    }, 1.8));
    // a mourner at the memorial
    P(MOURNER_O, 71, (t) => (inT(t, T.died - 0.1, T.locals - 0.1) ? { pos: G(MEMO.x - 1.5, MEMO.z + 0.2), expr: "neutral", facing: 1, headTilt: 0.18, look: 0.6 } : null), 2.2);
    // today: someone stops on the sidewalk and sniffs the sweet air; others pass in the sun
    P(NOW[0], 81, (t) => {
      if (!inT(t, T.locals - 0.1, T.sweetest - 0.1)) return null;
      const walking = t < T.hot;
      const x = walking ? PARK.x + 3 - (T.hot - t) * 1.2 : PARK.x;
      return { pos: G(walking ? x : PARK.x, PARK.z - 1), expr: t > T.smelled - 0.2 ? "smile_closed" : t > T.hot ? "neutral" : "smile", facing: walking ? -1 : 0, walk: walking ? t * 1.6 : undefined, headTilt: t > T.smelled - 0.2 ? -0.15 : 0, look: 0 };
    }, 2.6);
    const STROLL: [number, number, number, number][] = [[-12, -3.2, 1.0, 1], [6, -3.8, -0.9, 2], [-4, 1.5, 1.1, 3]];
    STROLL.forEach(([x0, z, v, k]) => P(NOW[k], 81 + k, (t) => {
      if (!inT(t, T.locals - 0.1, T.sweetest - 0.1)) return null;
      return { pos: G(PARK.x + x0 + v * (t - T.locals), PARK.z + z), expr: "smile", facing: v > 0 ? 1 : -1, walk: (t - T.locals) * 1.6, prop: k === 1 ? "icecream" : null, look: 0 };
    }, 1.8));
    for (const p of this.people) this.group.add(p.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush, this.dr.sandHeap);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    (this as any).scaffold = (world as any).scaffold;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
