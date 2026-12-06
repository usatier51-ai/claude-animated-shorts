import { buildHandProp, is3d, magnifier3d, piggy3d, sapling3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink and wink variants):
// a card standing in the set whose cut-off bottom is hidden behind a heap of dry, cracked clods (where green shoots
// burst out) or a mound of fresh soil (where he plants his seedlings). Wangari Maathai, the women carrying water and
// firewood, and the women planting are lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins
// on layer 6 that cast their shadows.
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, WANG_STREAM, WANG_NURSERY, WANG_HILL, ROW, plantT, groundY, seg, ease, back, inT, lerp, hrand, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";
import { drawSapling } from "./paint";

const SU = 0.00216, SHADOW_LAYER = 6;
const WANG_O: Outfit = { jacket: "#e8742a", dress: "#e8742a", pants: "#e8742a", boots: "#6b4a32", hat: "wrap", cap: "#c8452a", hair: "#f2c230", skin: "#6b4430" };
const WOMEN: Outfit[] = [
  { jacket: "#2fa36b", dress: "#2fa36b", pants: "#2fa36b", boots: "#6b4a32", hat: "wrap", cap: "#f2c230", hair: "#2f78c4", skin: "#5a3a28" },
  { jacket: "#7a3fa0", dress: "#7a3fa0", pants: "#7a3fa0", boots: "#6b4a32", hat: "wrap", cap: "#e94f3a", hair: "#fbf7ee", skin: "#7a4e34" },
  { jacket: "#2f78c4", dress: "#f2c230", pants: "#f2c230", boots: "#6b4a32", hat: "wrap", cap: "#2f78c4", hair: "#f2c230", skin: "#6b4430" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#6b4a32", hat: "wrap", cap: "#2fa36b", hair: "#f2c230", skin: "#5a3a28" },
  { jacket: "#d8392d", dress: "#d8392d", pants: "#d8392d", boots: "#6b4a32", hat: "wrap", cap: "#f08a2c", hair: "#1d1a18", skin: "#7a4e34" },
  { jacket: "#2fbfb0", dress: "#2fbfb0", pants: "#2fbfb0", boots: "#6b4a32", hat: "wrap", cap: "#7a3fa0", hair: "#f2c230", skin: "#6b4430" },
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
    // a seedling in a ball of earth, held up in the same fist
    const pc = document.createElement("canvas"); pc.width = pc.height = 512; drawSapling(pc.getContext("2d")!);
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
    const pgg = new THREE.PlaneGeometry(0.62, 0.62); pgg.translate(0.05, 0.2, 0);
    this.piggy = new THREE.Mesh(pgg, new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.piggy.layers.set(NOINK); (this.piggy.material as THREE.Material).visible = false; { const m3 = sapling3d(); m3.traverse((q: any) => { if (q.material) q.material = q.material.clone(); q.userData.p3 = true; }); m3.position.z = -0.02; this.piggy.add(m3); } this.piggy.position.set(FIST.x, FIST.y, 0.02); this.piggy.renderOrder = 2;
    // a heap of plastic (the hook) or of clean sand (the end) hides the cut-off bottom of his card
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), new THREE.MeshLambertMaterial({ color: "#8a7f74" })); this.mound.visible = false;
    // dry, cracked clods (the hook); green shoots burst out of them on "trees"
    this.bush = new THREE.Group();
    const CL = ["#b8844e", "#a87444", "#c8955a", "#9a6a3e"];
    for (let k = 0; k < 46; k++) {
      const a = hrand(k, 1) * Math.PI * 2, r = Math.sqrt(hrand(k, 2)), sz = 0.16 + 0.2 * hrand(k, 3) * (1 - r * 0.5);
      const g = new THREE.DodecahedronGeometry(sz, 0); g.scale(1.3, 0.55, 1);
      const b = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: CL[k % 4], flatShading: true }));
      b.position.set(Math.cos(a) * r * 1.35, sz * 0.35 + 0.18 * (1 - r * r), Math.sin(a) * r * 0.55 + 0.3); b.rotation.set(hrand(k, 4) * 0.5, hrand(k, 5) * 6, hrand(k, 6) * 0.4);
      b.castShadow = true; b.receiveShadow = true; this.bush.add(b);
    }
    const shootM = new THREE.MeshLambertMaterial({ color: "#5fc04a", side: THREE.DoubleSide });
    for (let k = 0; k < 14; k++) {
      const g = new THREE.Group(), a = (k / 14) * Math.PI * 2, r = 0.7 + 0.5 * hrand(k, 9);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 5), shootM); st.position.y = 0.15; g.add(st);
      for (const sgn of [-1, 1]) { const lf = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), shootM); lf.scale.set(1.6, 0.8, 1); lf.position.set(sgn * 0.09, 0.3, 0); lf.rotation.z = sgn * 0.5; g.add(lf); }
      g.position.set(Math.cos(a) * r * 1.3, 0.12, Math.sin(a) * r * 0.5 + 0.35); g.userData.k = k;
      this.bush.add(g); this.shoots.push(g as unknown as THREE.Mesh);
    }
    // a mound of fresh dark soil with grass round it (the end)
    this.sandHeap = new THREE.Group();
    const soil = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#6b4a32" }));
    soil.scale.set(1.45, 0.42, 0.7); soil.position.set(0, 0, 0.3); soil.castShadow = soil.receiveShadow = true; this.sandHeap.add(soil);
    for (let k = 0; k < 40; k++) {
      const g = new THREE.ConeGeometry(0.035, 0.22 + 0.12 * hrand(k, 2), 4), a = hrand(k, 1) * Math.PI * 2, r = 0.9 + 0.25 * hrand(k, 3);
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: k % 2 ? "#5fb04a" : "#7fc45a" })); m.position.set(Math.cos(a) * r * 1.5, 0.1, Math.sin(a) * r * 0.75 + 0.3); m.rotation.z = (hrand(k, 4) - 0.5) * 0.6; this.sandHeap.add(m);
    }
    for (let k = 0; k < 16; k++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + 0.05 * hrand(k, 5), 0), new THREE.MeshLambertMaterial({ color: "#5a3a26", flatShading: true })); const a = hrand(k, 6) * Math.PI; c.position.set(Math.cos(a) * 1.2, 0.08 + 0.18 * Math.sin(a) * hrand(k, 7), 0.3 + Math.sin(a) * 0.55); this.sandHeap.add(c); }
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
    this.piggy.visible = pose.prop === "sapling" && t < T.plantOne + 0.25;
    this.piggy.rotation.z = 0.05 * Math.sin(t * 2) - 0.1;
    this.shoots.forEach((g) => { const k = g.userData.k; g.scale.setScalar(Math.max(0.001, back(seg(t, T.trees - 0.15 + k * 0.035, T.trees + 0.25 + k * 0.035)) * (1 + 0.06 * Math.sin(t * 3 + k)))); });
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
      const heap = pose.mound === "clods" ? this.bush : pose.mound === "soil" ? this.sandHeap : null;
      if (heap) { heap.visible = true; heap.position.set(pose.p[0], groundY(pose.p[0], pose.p[2]), pose.p[2]); heap.rotation.y = Math.atan2(c.x, c.z); heap.scale.setScalar((h / 2.2) * Math.max(0.01, rise)); }
    }
  }
}


const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, groundY(x, z) + dy, z);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  dr = new Dr();
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // Wangari: on the stream bank (worried as the forest goes), in the nursery with a seedling, on the green hill
    P(WANG_O, 31, (t) => {
      if (inT(t, T.in70 - 0.1, T.in77 - 0.1)) return { pos: G(WANG_STREAM.x, WANG_STREAM.z), expr: t < T.saw ? "smile" : "stern", facing: 0, look: t > T.saw && t < T.women ? 0.6 : 0.2, headTilt: t > T.disappearing ? -0.1 : 0 };
      if (inT(t, T.in77 - 0.1, T.inown - 0.1)) return { pos: G(WANG_NURSERY.x, WANG_NURSERY.z), expr: t < T.green ? "smile" : "grin", facing: 0, prop: "sapling", look: 0.3 };
      if (inT(t, T.in04 - 0.1, T.her - 0.1)) return { pos: G(WANG_HILL.x, WANG_HILL.z), expr: t < T.nobel ? "smile" : "laugh", facing: 0, wave: t > T.nobel ? 0.7 + 0.25 * Math.sin(t * 6) : undefined, look: 0.4 };
      return null;
    }, 2.0);
    // the women walking farther for water and firewood, along the dry stream bed (toward x+)
    for (let k = 0; k < 6; k++) P(WOMEN[k], 70 + k, (t) => {
      if (!inT(t, T.in70 - 0.1, T.in77 - 0.1)) return null;
      const x = 284 + k * 1.7 + (t - T.in70) * 0.85 + (k % 2) * 0.4, z = -1.0 + ((k % 3) - 1) * 0.45;
      return { pos: G(x, z), expr: k % 3 ? "neutral" : "stern", facing: 0, prop: k % 2 ? "jerrycan" : "firewood", walk: (t - T.in70) * 1.1 + k * 0.27 };
    }, 1.4);
    // the women of the Green Belt: paid (an envelope each), then digging and planting along the row
    for (let i = 0; i < 5; i++) P(WOMEN[(i + 1) % WOMEN.length], 80 + i, (t) => {
      if (!inT(t, T.in77 - 0.1, T.inown - 0.1)) return null;
      const p = ROW(i), tp = plantT(i);
      const prop = t < T.paid + 0.1 + i * 0.1 ? "sapling" : t < T.plant ? "envelope" : t < tp ? ["spade", 0.5 + 0.5 * Math.sin((t - T.plant) * 9 + i)] : "sapling";
      return { pos: G(p.x - 0.35, p.z + 0.15), expr: t > tp ? "grin" : i % 2 ? "smile" : "neutral", facing: 0, prop: t > tp + 0.5 ? null : prop, wave: t > tp + 0.5 ? 0.6 + 0.3 * Math.sin(t * 6 + i) : undefined, look: 0.3 };
    }, 1.4);
    // women cheering on the green hills
    for (let i = 0; i < 3; i++) P(WOMEN[(i + 3) % WOMEN.length], 90 + i, (t) => {
      if (!inT(t, T.in04 - 0.1, T.her - 0.1)) return null;
      const x = [-1.6, 3.8, -3.4][i], z = [-8.5, -9, -11][i];
      return { pos: G(x, z, t > T.nobel ? 0.1 * Math.max(0, Math.sin(t * 8 + i)) : 0), expr: t > T.nobel ? "laugh" : "smile", facing: 0, wave: t > T.nobel ? 0.6 + 0.3 * Math.sin(t * 7 + i) : undefined, look: 0 };
    }, 1.2);
    for (const p of this.people) this.group.add(p.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush, this.dr.sandHeap);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
