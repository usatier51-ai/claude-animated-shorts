import { buildHandProp, is3d, magnifier3d, piggy3d, sapling3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink, wink and salute
// variants made by scripts/cutout.py and scripts/salute.py): a card standing in the set whose cut-off bottom is sunk
// into a pile of rubble; he knocks on the rock in the hook. Dashrath (young in 1960, grey by 1982), his wife, the
// laughing villagers and the children are lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing
// twins on layer 6 that cast their shadows.
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, AFROZ, ELDER, START, groundY, seg, ease, back, inT, lerp, hrand, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";

const SU = 0.00216, SHADOW_LAYER = 6;
const AFROZ_O: Outfit = { jacket: "#f4f6f8", pants: "#3a3f4a", boots: "#2a2420", hat: "hair", hair: "#1d1a18", skin: "#b07a55", moustache: "#1d1a18" };
const ELDER_O: Outfit = { jacket: "#fbf7ee", pants: "#efe6d2", boots: "#6b4a32", hat: "hair", hair: "#e8e4dc", skin: "#9a6544", moustache: "#e8e4dc", build: "stout" };
const VOL: Outfit[] = [
  { jacket: "#2fa36b", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#f2c230", skin: "#a8714c" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#c48a62" },
  { jacket: "#f08a2c", pants: "#2f78c4", boots: "#5a3a22", hat: "hair", hair: "#2a2420", skin: "#9a6544" },
  { jacket: "#2f78c4", pants: "#efe6d2", boots: "#3a2a20", hat: "cap", cap: "#d8392d", skin: "#b9805a" },
  { jacket: "#f2c230", dress: "#7a3fa0", pants: "#7a3fa0", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#a8714c" },
  { jacket: "#d8392d", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#1d1a18", skin: "#8a5a3c" },
  { jacket: "#2fbfb0", pants: "#3b5b9a", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#9a6544", build: "kid" },
  { jacket: "#fbf7ee", pants: "#2f78c4", boots: "#5a3a22", hat: "cap", cap: "#2fa36b", skin: "#c48a62" },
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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit; walk?: number } | null;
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
    const key = `${o === this.o ? 0 : 1}|${walk}|${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${s.headTilt ?? 0}`;
    HAND.on = false;
    this.card.draw(key, (p) => bodyFront(p, o, { hide3d: true, mode: s.sit ? "sit" : walk !== undefined ? "march" : "stand", phase: walk ?? 0, expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed }));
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
  card: THREE.Mesh; glass: THREE.Group; mound: THREE.Mesh; bush: THREE.Group; sandHeap: THREE.Group; tears: THREE.Mesh[] = []; wet: THREE.Mesh;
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
    // a heap of plastic (the hook) or of clean sand (the end) hides the cut-off bottom of his card
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), new THREE.MeshLambertMaterial({ color: "#8a7f74" })); this.mound.visible = false;
    this.bush = new THREE.Group();
    const TC = ["#e8eef2", "#3d8fd8", "#e94f6a", "#f2c230", "#2fa36b", "#ffffff", "#1d2228", "#9fd3ec", "#f08a2c", "#c94a8a"];
    for (let k = 0; k < 90; k++) {
      const kind = k % 4, c = TC[Math.floor(hrand(k, 7) * TC.length)];
      const g = kind === 0 ? new THREE.CylinderGeometry(0.06, 0.07, 0.3, 8) : kind === 1 ? new THREE.IcosahedronGeometry(0.16, 0) : kind === 2 ? new THREE.BoxGeometry(0.26, 0.03, 0.18) : new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8);
      const b = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
      const a = hrand(k, 1) * Math.PI * 2, r = Math.sqrt(hrand(k, 2)) * 1.0;
      const y = Math.max(0, 0.42 * (1 - r * r)) * hrand(k, 8) + 0.04;
      b.position.set(Math.cos(a) * r * 1.25, y, Math.sin(a) * r * 0.55 + 0.25);
      b.rotation.set(hrand(k, 5) * 6, hrand(k, 6) * 6, hrand(k, 9) * 6);
      if (kind === 1) b.scale.set(1, 0.55, 1.2);
      b.castShadow = true; b.receiveShadow = true; this.bush.add(b);
    }
    this.sandHeap = new THREE.Group();
    const sg = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const sm = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: "#e3c99a" })); sm.scale.set(1.25, 0.32, 0.6); sm.position.z = 0.2; sm.receiveShadow = true; this.sandHeap.add(sm);
    for (let k = 0; k < 5; k++) { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 5), new THREE.MeshLambertMaterial({ color: ["#f6efe2", "#f2c9b8", "#e8d6b0"][k % 3] })); sh.position.set(-0.9 + k * 0.42, 0.06, 0.55 + 0.1 * Math.sin(k * 3)); sh.rotation.x = 1.2; this.sandHeap.add(sh); }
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
    this.body.add(this.card, this.glass);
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
      const heap = pose.mound === "trash" ? this.bush : pose.mound === "sand" ? this.sandHeap : null;
      if (heap) { heap.visible = true; heap.position.set(pose.p[0], groundY(pose.p[0], pose.p[2]), pose.p[2]); heap.rotation.y = Math.atan2(c.x, c.z); heap.scale.setScalar((h / 2.2) * Math.max(0.01, rise)); }
    }
  }
}


const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, groundY(x, z) + dy, z);
/** picking up plastic: the hand dips to the sand and comes up with a bottle */
const pick = (t: number, ph: number) => 0.5 + 0.5 * Math.sin(t * 4.2 + ph);
/** volunteers: where each stands and when he or she arrives (the first few each weekend, then the crowd) */
export const VOLS = Array.from({ length: 30 }, (_, i) => {
  const a = i * 2.39996 + 0.6, r = 4 + Math.sqrt(i) * 3.4;
  const x = START.x + Math.cos(a) * r * 1.6, z = Math.min(-3.5, START.z + Math.sin(a) * r * 0.75);
  const t0 = i < 6 ? T.every + 0.15 + i * 0.32 : T.thousands - 0.1 + (i - 6) * 0.035;
  return { x, z, t0, o: VOL[i % VOL.length], i };
});

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  dr = new Dr();
  constructor() {
    const afroz = new Person(AFROZ_O, 31, (t) => {
      if (inT(t, T.in15 - 0.1, T.started - 0.1)) return { pos: G(AFROZ.x, AFROZ.z), expr: t < T.looked ? "neutral" : t < T.decided ? "shock" : "stern", facing: 0, look: t < T.decided ? 0 : -0.3 };
      if (inT(t, T.started - 0.1, T.un - 0.1)) return { pos: G(AFROZ.x, AFROZ.z), expr: t < T.every ? "stern" : "grin", facing: 0, prop: ["bottle", pick(t, 0)], look: -0.2 };
      if (inT(t, T.un - 0.1, T.andThen - 0.1)) return { pos: G(AFROZ.x, AFROZ.z), expr: t < T.champion ? "shock" : "grin", facing: 0, wave: t > T.champion + 0.2 ? 0.6 + 0.3 * Math.sin(t * 6) : undefined, look: -0.4 };
      return null;
    });
    const elder = new Person(ELDER_O, 32, (t) => inT(t, T.started - 0.1, T.un - 0.1)
      ? { pos: G(ELDER.x, ELDER.z), expr: t < T.neighbour ? "smile" : "grin", facing: 0, prop: "sack", look: 0.4, scale: back(seg(t, T.started + 0.1, T.started + 0.4)) * 0.95 } : null);
    this.people = [afroz, elder];
    for (const v of VOLS) this.people.push(new Person(v.o, 40 + v.i, (t) => inT(t, v.t0, T.un - 0.1)
      ? { pos: G(v.x, v.z), expr: v.i % 3 ? "grin" : "smile", facing: 0, prop: v.i % 2 ? "sack" : ["bottle", pick(t, v.i)], scale: back(seg(t, v.t0, v.t0 + 0.3)) * (v.o.build === "kid" ? 1 : 1) } : null, v.i < 8 ? 1.6 : 1.0));
    for (const p of this.people) this.group.add(p.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush, this.dr.sandHeap);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
