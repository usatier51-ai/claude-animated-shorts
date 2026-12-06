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
import { T, VILLAGE, PZ0, carveAt, carveFront, groundY, passFloor, seg, ease, back, inT, lerp, hrand, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";

const SU = 0.00216, SHADOW_LAYER = 6;
const DASH: Outfit = { jacket: "#f4f1ea", pants: "#efe6d2", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#8a5a3c", moustache: "#1d1a18", scarf: "#c94f3a" };
const DASH_OLD: Outfit = { ...DASH, hair: "#a7a19a", moustache: "#e8e4dc" };
const WIFE: Outfit = { jacket: "#d8392d", dress: "#d8392d", pants: "#d8392d", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#9a6544" };
const TOWN: Outfit[] = [
  { jacket: "#f2c230", pants: "#f4f1ea", boots: "#6b4a32", hat: "hair", hair: "#2a2420", skin: "#a8714c", moustache: "#2a2420" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#c48a62" },
  { jacket: "#fbf7ee", pants: "#fbf7ee", boots: "#6b4a32", hat: "hair", hair: "#e8e4dc", skin: "#9a6544", moustache: "#e8e4dc" },
  { jacket: "#2fa36b", dress: "#2fa36b", pants: "#2fa36b", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#b9805a" },
  { jacket: "#2f78c4", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#d8392d", skin: "#a8714c" },
];
const KIDS: Outfit[] = [
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#9a6544", build: "kid" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#a8714c", build: "kid" },
  { jacket: "#f4f1ea", pants: "#2f78c4", boots: "#5a3a22", hat: "hair", hair: "#2a2420", skin: "#8a5a3c", build: "kid" },
  { jacket: "#2fa36b", dress: "#f2c230", pants: "#f2c230", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#b9805a", build: "kid" },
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
  card = new Card(600, 1000, 2.2, bodyGeo());
  group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State) { this.group.add(this.card.mesh, this.card.shadow); }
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
  card: THREE.Mesh; glass: THREE.Group; mound: THREE.Mesh; bush: THREE.Group;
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
    // a pile of rubble hides the cut-off bottom of his card
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), new THREE.MeshLambertMaterial({ color: "#8a7f74" })); this.mound.visible = false;
    this.bush = new THREE.Group();
    const rockM = [new THREE.MeshLambertMaterial({ color: "#9a8e80", flatShading: true }), new THREE.MeshLambertMaterial({ color: "#7f7468", flatShading: true }), new THREE.MeshLambertMaterial({ color: "#b0a392", flatShading: true })];
    for (let k = 0; k < 14; k++) {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockM[k % 3]);
      const a = (k / 14) * Math.PI * 2 + hrand(k, 1);
      b.position.set(Math.cos(a) * (0.35 + 0.55 * hrand(k, 2)) * 1.2, hrand(k, 3) * 0.12, Math.sin(a) * 0.35 + 0.3);
      b.scale.setScalar(0.2 + hrand(k, 4) * 0.2); b.scale.y *= 0.7; b.rotation.set(hrand(k, 5) * 3, hrand(k, 6) * 3, 0);
      b.castShadow = true; b.receiveShadow = true; this.bush.add(b);
    }
    this.body.add(this.card, this.glass);
    this.group.add(this.body);
  }
  update(t: number, cam: THREE.PerspectiveCamera, pose: DrPose | null | undefined, set: string) {
    this.group.visible = !!pose; this.mound.visible = this.bush.visible = false;
    if (!pose) return;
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
      if (pose.mound === "rubble") { this.bush.visible = true; this.bush.position.set(pose.p[0], groundY(pose.p[0], pose.p[2], t), pose.p[2]); this.bush.rotation.y = Math.atan2(c.x, c.z); this.bush.scale.setScalar(h / 2.2); }
    }
  }
}


const G = (x: number, z: number, t: number, dy = 0) => new THREE.Vector3(x, groundY(x, z, t) + dy, z);
/** where he stands to work: just short of the carving front */
const workAt = (t: number) => { const z = Math.max(PZ0 - 2.2, carveFront(carveAt(t)) - 2.2); return G(0.6, z, t); };
const CHARPAI = { x: 1.2, z: -51.8 };

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  dr = new Dr();
  constructor() {
    const dash = new Person(DASH, 31, (t) => {
      // beside his wife's cot
      if (inT(t, T.dashrath - 0.1, T.nearest - 0.1)) return { pos: G(CHARPAI.x - 1.6, CHARPAI.z + 0.3, t), expr: t < T.injured ? "nervous" : "pained", facing: 0, look: 0.4 };
      // picks up the hammer and starts
      if (inT(t, T.so - 0.1, T.for22 - 0.1)) {
        const lift = t < T.picked ? 0 : t < T.hammer ? seg(t, T.picked, T.hammer - 0.05) : -1;
        const k = lift >= 0 ? 1 - lift : 0.5 + 0.5 * Math.sin((t - T.hammer) * 10 - 1.6);
        const expr = t < T.picked ? "stern" : t < T.people ? "stern" : t < T.kept ? "stern" : "stern";
        return { pos: workAt(t), expr, prop: t < T.picked ? null : ["hammer", k], facing: 0, look: -0.3 };
      }
      // for 22 years: always at the front of the cut, greying
      if (inT(t, T.for22 - 0.1, T.about110 - 0.1)) {
        const old = t > T.carved;
        return { pos: workAt(t), o: old ? DASH_OLD : undefined, expr: "stern", prop: ["hammer", 0.5 + 0.5 * Math.sin(t * 14)], facing: 0, scale: 1.1 };
      }
      // the end: grey, watching the children walk home through his pass
      if (inT(t, T.love - 0.1, 99)) return { pos: G(2.1, 17.2, t), o: DASH_OLD, expr: t < T.literally ? "smile" : "grin", facing: 0, look: 0.3 };
      return null;
    });
    const wife = new Person(WIFE, 32, (t) => (inT(t, T.dashrath - 0.1, T.nearest - 0.1) ? { pos: G(CHARPAI.x, CHARPAI.z, t, 0.62), sit: true, expr: "pained", facing: 0, look: -0.3 } : null));
    this.people = [dash, wife];
    // the villagers who laughed at him
    const LAUGH: [number, number, number][] = [[3.6, -47.4, 0], [1.9, -48.6, 1], [5.2, -48.9, 2], [0.3, -47.6, 3]];
    LAUGH.forEach(([x, z, i]) => this.people.push(new Person(TOWN[i], 40 + i, (t) => inT(t, T.people - 0.1, T.kept - 0.1)
      ? { pos: G(x, z, t), expr: (t * 3 + i) % 2 < 1.4 ? "laugh" : "grin", facing: 0, wave: i % 2 === 0 ? 0.5 + 0.4 * Math.abs(Math.sin(t * 7 + i)) : undefined, tilt: 2 * Math.sin(t * 9 + i) } : null)));
    // the children walking home through the pass (toward the camera)
    for (let k = 0; k < 4; k++) this.people.push(new Person(KIDS[k], 50 + k, (t) => {
      if (t < T.love - 0.1) return null;
      const z = 1 + (t - T.love) * 1.2 - k * 2.2 + (k % 2) * 0.6, x = (k % 2 ? 1.2 : -0.4) + 0.3 * Math.sin(k);
      return { pos: G(x, z, t), expr: k % 2 ? "grin" : "smile", walk: (t - T.love) * 1.4 + k * 0.3, facing: 0 };
    }));
    for (const p of this.people) this.group.add(p.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
