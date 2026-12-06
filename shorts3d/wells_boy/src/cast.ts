import { buildHandProp, is3d, magnifier3d, piggy3d, sapling3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink and wink
// variants): a card standing in the set whose cut-off bottom is hidden in a pile of autumn leaves (holding a piggy
// bank in his raised fist) or behind the well's water trough. Ryan, his teacher and classmates, the children carrying
// water, the neighbours who give, and the schoolchildren in Uganda are lit cards (cardShade, NOINK, yaw-only
// billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, JAR, PUMP, RYAN_HOME, RYAN_DESK, TEACHER, groundY, seg, ease, back, inT, lerp, hrand, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";
import { drawPiggy } from "./paint";

const SU = 0.00216, SHADOW_LAYER = 6;
const RYAN_O: Outfit = { jacket: "#d8392d", pants: "#3b5b9a", boots: "#3a2a20", hat: "hair", hair: "#8a5a2a", skin: "#f2c6a0", build: "kid" };
const TEACH_O: Outfit = { jacket: "#2f78c4", dress: "#2f78c4", pants: "#2f78c4", boots: "#3a2a20", hat: "hair", hair: "#6b4a32", skin: "#f2c6a0" };
const CLASSMATES: Outfit[] = [
  { jacket: "#f2c230", pants: "#3b5b9a", boots: "#3a2a20", hat: "hair", hair: "#e0b060", skin: "#f6d2b0", build: "kid" },
  { jacket: "#2fa36b", dress: "#2fa36b", pants: "#2fa36b", boots: "#3a2a20", hat: "hair", hair: "#2a2420", skin: "#c48a62", build: "kid" },
  { jacket: "#e04f9f", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#6b4a32", skin: "#f2c6a0", build: "kid" },
  { jacket: "#f08a2c", dress: "#7a3fa0", pants: "#7a3fa0", boots: "#3a2a20", hat: "hair", hair: "#1d1a18", skin: "#8a5a3c", build: "kid" },
  { jacket: "#2fbfb0", pants: "#efe6d2", boots: "#3a2a20", hat: "cap", cap: "#d8392d", skin: "#f6d2b0", build: "kid" },
];
const AFRIKIDS: Outfit[] = [
  { jacket: "#e94f3a", dress: "#e94f3a", pants: "#e94f3a", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#6b4430", build: "kid" },
  { jacket: "#2f78c4", pants: "#efe6d2", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#5a3a28", build: "kid" },
  { jacket: "#f2c230", dress: "#2fa36b", pants: "#2fa36b", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#7a4e34", build: "kid" },
  { jacket: "#fbf7ee", pants: "#7a3fa0", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#5a3a28", build: "kid" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#6b4430", build: "kid" },
  { jacket: "#2fbfb0", pants: "#3b3f52", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#7a4e34", build: "kid" },
];
const NEIGH: Outfit[] = [
  { jacket: "#7a3fa0", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#a7a19a", skin: "#f2c6a0", moustache: "#a7a19a" },
  { jacket: "#2fa36b", dress: "#2fa36b", pants: "#2fa36b", boots: "#3a2a20", hat: "hair", hair: "#e0b060", skin: "#f6d2b0" },
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#3a2a20", hat: "cap", cap: "#2f78c4", skin: "#c48a62" },
  { jacket: "#e94f3a", dress: "#e94f3a", pants: "#e94f3a", boots: "#3a2a20", hat: "hair", hair: "#1d1a18", skin: "#8a5a3c" },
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
  card: THREE.Mesh; glass: THREE.Group; piggy: THREE.Mesh; mound: THREE.Mesh; bush: THREE.Group; sandHeap: THREE.Group; tears: THREE.Mesh[] = []; wet: THREE.Mesh;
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
    // the piggy bank, held up in the same fist
    const pc = document.createElement("canvas"); pc.width = pc.height = 512; drawPiggy(pc.getContext("2d")!);
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
    const pgg = new THREE.PlaneGeometry(0.62, 0.62); pgg.translate(0.05, 0.2, 0);
    this.piggy = new THREE.Mesh(pgg, new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.piggy.layers.set(NOINK); (this.piggy.material as THREE.Material).visible = false; { const m3 = piggy3d(); m3.traverse((q: any) => { if (q.material) q.material = q.material.clone(); q.userData.p3 = true; }); m3.position.z = -0.02; this.piggy.add(m3); } this.piggy.position.set(FIST.x, FIST.y, 0.02); this.piggy.renderOrder = 2;
    // a heap of plastic (the hook) or of clean sand (the end) hides the cut-off bottom of his card
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), new THREE.MeshLambertMaterial({ color: "#8a7f74" })); this.mound.visible = false;
    this.bush = new THREE.Group();
    const LC = ["#e8542a", "#f2a02c", "#d8392d", "#f2c230", "#b8402a", "#e07b2e", "#9a6a2a"];
    for (let k = 0; k < 120; k++) {
      const g = new THREE.CircleGeometry(0.13, 5); g.scale(1.3, 1, 1);
      const b = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: LC[Math.floor(hrand(k, 7) * LC.length)], side: THREE.DoubleSide }));
      const a = hrand(k, 1) * Math.PI * 2, r = Math.sqrt(hrand(k, 2));
      b.position.set(Math.cos(a) * r * 1.3, Math.max(0, 0.5 * (1 - r * r)) * hrand(k, 8) + 0.03, Math.sin(a) * r * 0.6 + 0.25);
      b.rotation.set(-Math.PI / 2 + (hrand(k, 5) - 0.5) * 1.6, hrand(k, 6) * 6, 0);
      b.castShadow = true; b.receiveShadow = true; this.bush.add(b);
    }
    this.sandHeap = new THREE.Group();
    const conc = new THREE.MeshLambertMaterial({ color: "#c9c2b6" }), wat = new THREE.MeshLambertMaterial({ color: "#5fc8f0", transparent: true, opacity: 0.9 });
    // a row of yellow jerrycans, full of clean water, in front of him
    const canM = new THREE.MeshLambertMaterial({ color: "#ffd23a", emissive: "#5a4200" }), capM = new THREE.MeshLambertMaterial({ color: "#2f78c4" });
    [-1.0, -0.45, 0.1, 0.65, 1.15].forEach((x, i) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), i % 2 ? canM : new THREE.MeshLambertMaterial({ color: "#ffe066", emissive: "#5a4600" })); c.position.set(x, 0.28, 0.5 + 0.08 * (i % 2)); c.rotation.y = (i - 2) * 0.12; c.castShadow = c.receiveShadow = true; this.sandHeap.add(c);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 10), capM); cap.position.set(x + 0.12, 0.6, 0.5 + 0.08 * (i % 2)); this.sandHeap.add(cap);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), canM); h.position.set(x - 0.05, 0.56, 0.5 + 0.08 * (i % 2)); this.sandHeap.add(h);
    });
    const wt0 = new THREE.Mesh(new THREE.CircleGeometry(1.4, 30), wat); wt0.rotation.x = -Math.PI / 2; wt0.scale.y = 0.5; wt0.position.set(0, 0.02, 0.6); this.sandHeap.add(wt0); void conc;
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
    this.piggy.visible = pose.prop === "piggy";
    this.piggy.rotation.z = 0.12 * Math.sin(t * 9) * (t < 2.2 ? 1 : 0.3) - 0.1;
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
      const heap = pose.mound === "leaves" ? this.bush : pose.mound === "splash" ? this.sandHeap : null;
      if (heap) { heap.visible = true; heap.position.set(pose.p[0], groundY(pose.p[0], pose.p[2]), pose.p[2]); heap.rotation.y = Math.atan2(c.x, c.z); heap.scale.setScalar((h / 2.2) * Math.max(0.01, rise)); }
    }
  }
}


const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, groundY(x, z) + dy, z);
const rake = (t: number) => 0.5 + 0.5 * Math.sin(t * 5);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  dr = new Dr();
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // Ryan: in class (1998), raking the yard, by his jar, cheering as it fills
    P(RYAN_O, 31, (t) => {
      if (inT(t, T.in98 - 0.1, T.walked - 0.1)) return { pos: G(RYAN_DESK.x, RYAN_DESK.z), sit: true, expr: t < T.learned ? "smile" : t < T.kids ? "neutral" : "shock", facing: 0, look: t > T.learned ? -0.5 : 0 };
      if (inT(t, T.he - 0.1, T.then - 0.1)) return { pos: G(RYAN_HOME.x + 0.35 * Math.sin(t * 0.8), RYAN_HOME.z), expr: t < T.d70 ? "stern" : "grin", facing: 0, prop: ["rake", rake(t)], look: 0.3 };
      if (inT(t, T.then - 0.1, T.people - 0.1)) return { pos: G(1.5, -4.4), expr: t < T.cost ? "smile" : t < T.didnt ? "shock" : "stern", facing: 0, prop: t > T.didnt ? ["rake", rake(t)] : null, look: t < T.didnt ? 0.6 : 0 };
      if (inT(t, T.people - 0.1, T.in99 - 0.1)) return { pos: G(1.5, -4.4), expr: t < T.helped ? "grin" : "laugh", facing: 0, wave: 0.6 + 0.3 * Math.sin(t * 7), look: 0.4 };
      return null;
    });
    // the teacher and the class
    P(TEACH_O, 32, (t) => inT(t, T.in98 - 0.1, T.walked - 0.1) ? { pos: G(TEACHER.x, TEACHER.z), expr: t < T.learned ? "smile" : "neutral", facing: 0, wave: t > T.learned ? 0.3 + 0.2 * Math.sin(t * 3) : undefined, look: -0.4 } : null, 1.6);
    [[298.4, -1.2], [302.0, -1.2], [297.6, 0.8], [299.4, 0.8], [301.2, 0.8], [303.0, 0.8]].forEach(([x, z], i) =>
      P(CLASSMATES[i % CLASSMATES.length], 60 + i, (t) => inT(t, T.in98 - 0.1, T.walked - 0.1) ? { pos: G(x, z), sit: true, expr: i % 2 ? "smile" : "neutral", facing: 0, look: (i % 3) - 1 } : null, 1.2));
    // the long walk for water (left to right, toward x+)
    for (let k = 0; k < 6; k++) P(AFRIKIDS[k], 70 + k, (t) => {
      if (!inT(t, T.walked - 0.1, T.he - 0.1)) return null;
      const x = 593 + k * 2.1 + (t - T.walked) * 1.25 + (k % 2) * 0.5, z = -2 + (k % 3) * 0.9 - 0.9;
      return { pos: G(x, z), expr: k % 3 ? "neutral" : "stern", facing: 0, prop: "jerrycan", walk: (t - T.walked) * 1.3 + k * 0.27 };
    }, k < 3 ? 1.6 : 1.1);
    // the neighbours who give, each walking up to the jar with an envelope
    NEIGH.forEach((o, i) => P(o, 80 + i, (t) => {
      const t0 = T.people + 0.05 + i * 0.32;
      if (!inT(t, t0, T.in99 - 0.1)) return null;
      return { pos: G(3.6 + i * 0.9 - 1.4 * ease(seg(t, t0, t0 + 0.6)), -2.8 - (i % 2) * 1.1), expr: "grin", facing: 0, prop: "envelope", scale: back(seg(t, t0, t0 + 0.3)), look: -0.5 };
    }, 1.4));
    // the schoolchildren at the new well, cheering (then splashing at the end)
    const SK: [number, number][] = [[897.4, -3.4], [898.4, -2.0], [901.6, -2.2], [902.6, -3.6], [896.4, -1.4], [903.4, -1.6], [900.6, -1.2], [899.0, -5.4]];
    SK.forEach(([x, z], i) => P(AFRIKIDS[i % AFRIKIDS.length], 90 + i, (t) => {
      if (!inT(t, T.in99 - 0.1, 99)) return null;
      const cheer = t > T.opened - 0.1, hop = cheer ? 0.12 * Math.max(0, Math.sin(t * 9 + i * 1.7)) : 0;
      return { pos: G(x, z, hop), expr: cheer ? (i % 2 ? "laugh" : "grin") : "smile", facing: 0, wave: cheer && i % 3 !== 2 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + i)) : undefined, prop: i % 3 === 2 ? "jerrycan" : null, look: (i % 3) - 1 };
    }, i < 4 ? 1.6 : 1.1));
    for (const p of this.people) this.group.add(p.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush, this.dr.sandHeap);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
