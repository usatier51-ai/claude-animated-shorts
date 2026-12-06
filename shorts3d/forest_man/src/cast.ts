import { buildHandProp, is3d, magnifier3d, piggy3d, sapling3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink, wink and salute
// variants made by scripts/cutout.py and scripts/salute.py): a card standing in the set whose cut-off bottom is sunk
// into a sand mound or a bush. Jadav (a teenager in 1979, older by today) and the animals are lit cards (cardShade,
// NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, MAPB, CLR, J0, groundY, seg, ease, back, inT, lerp, type DrPose } from "./story";
import { drawAnimal, SPEC, GROUND, type Kind } from "./animals";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";
import DR_SALUTE from "./assets/dr_salute.png";

const SU = 0.00216, SHADOW_LAYER = 6;
/** Jadav in 1979: a teenager in a white vest and a checked lungi; today: greying, a moustache and a gamosa */
const JADAV: Outfit = { jacket: "#f4f1ea", pants: "#3f7f8f", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#a8714c", build: "kid" };
const JADAV_OLD: Outfit = { jacket: "#f4f1ea", pants: "#3f7f8f", boots: "#6b4a32", hat: "hair", hair: "#5d5852", skin: "#9a6544", moustache: "#3a3530", scarf: "#d8392d" };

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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit } | null;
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
    const key = `${o === this.o ? 0 : 1}|${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${s.headTilt ?? 0}`;
    HAND.on = false;
    this.card.draw(key, (p) => bodyFront(p, o, { hide3d: true, mode: s.sit ? "sit" : "stand", expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed }));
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
/** an animal card walking along x at its own pace between two times (side view, mirrored by screen direction) */
class Animal {
  card: Card; group = new THREE.Group();
  constructor(public kind: Kind, public seed: number, public path: { x0: number; x1: number; z: number; t0: number; t1: number; vis: [number, number] }) {
    const S = SPEC[kind], geo = new THREE.PlaneGeometry(S.w * S.mpu, S.h * S.mpu); geo.translate(0, (GROUND - S.h / 2) * S.mpu - 0.03, 0);
    this.card = new Card(S.w, S.h, 1.2, geo);
    this.group.add(this.card.mesh, this.card.shadow);
  }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3) {
    const P = this.path;
    this.group.visible = t >= P.vis[0] && t < P.vis[1];
    if (!this.group.visible) return;
    const u = seg(t, P.t0, P.t1), x = lerp(P.x0, P.x1, u), dir = Math.sign(P.x1 - P.x0);
    this.group.position.set(x, groundY(x, P.z), P.z);
    const c = cam.position.clone().sub(this.group.position);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    this.card.mesh.scale.x = dir * right.x >= 0 ? 1 : -1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const S = SPEC[this.kind], walked = Math.abs(P.x1 - P.x0) * u, strideM = (this.kind === "elephant" ? 2.2 : this.kind === "rhino" ? 1.5 : 1.3);
    const ph = Math.round(((walked / strideM + this.seed * 0.13) % 1) * 16) / 16;
    const blink = (t * 0.6 + this.seed * 0.29) % 2.7 < 0.12;
    this.card.draw(`${ph}|${blink}`, (p) => drawAnimal(p, this.kind, ph, blink));
    void S;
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
    // what hides the cut-off bottom of his card: a sand mound (the bare island) or a leafy bush (the forest)
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#e6cf9a" }));
    this.mound.receiveShadow = true;
    this.bush = new THREE.Group();
    const leafM = [new THREE.MeshLambertMaterial({ color: "#4f8f3a" }), new THREE.MeshLambertMaterial({ color: "#3f7a32" }), new THREE.MeshLambertMaterial({ color: "#6aa84a" })];
    for (let k = 0; k < 9; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), leafM[k % 3]);
      const a = (k / 9) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.75 * (k % 2 ? 1 : 0.6), 0.15 + (k % 3) * 0.12, Math.sin(a) * 0.35 + 0.25); b.scale.set(0.55, 0.42, 0.45);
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
    this.body.rotation.z = 0.02 * Math.sin(t * 1.3) + snap;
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
      if (pose.mound === "sand") { this.mound.visible = true; this.mound.position.set(pose.p[0], groundY(pose.p[0], pose.p[2]) - 0.08, pose.p[2] + 0.15); this.mound.scale.set(1.55, 0.6, 0.95); }
      if (pose.mound === "bush") { this.bush.visible = true; this.bush.position.set(pose.p[0], groundY(pose.p[0], pose.p[2]), pose.p[2]); this.bush.scale.setScalar(0.8); this.bush.rotation.y = Math.atan2(c.x, c.z); }
    }
  }
}


const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, groundY(x, z) + dy, z);
/** the spots he plants at during the time-lapse (near the first saplings, then further out) */
const hop = (t: number) => { const k = Math.floor(t * 4.5), a = k * 2.4, r = 2 + (k % 5) * 1.6 + seg(t, T.more, T.today) * 9; return G(J0.x + Math.cos(a) * r, J0.z + Math.sin(a) * r * 0.7); };

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  animals: Animal[] = [];
  dr = new Dr();
  constructor() {
    const jadav = new Person(JADAV, 16, (t) => {
      // the studio: pops up beside the map
      if (inT(t, T.teen - 0.15, T.found - 0.15)) {
        const k = back(seg(t, T.teen - 0.15, T.teen + 0.25));
        const waving = t > T.jadav - 0.05;
        return { pos: new THREE.Vector3(MAPB.x - 1.05, 0, MAPB.z + 3.2), expr: t < T.jadav ? "smile" : "grin", wave: waving ? 0.6 + 0.35 * Math.abs(Math.sin(t * 6)) : undefined, scale: 1.5 * k, facing: 0 };
      }
      // the dead snakes on the hot sand
      if (inT(t, T.found - 0.15, T.noTrees - 0.15)) return { pos: G(J0.x, J0.z), expr: t < T.snakes + 0.2 ? "nervous" : t < T.bare ? "pained" : "nervous", facing: 0, look: 0, tilt: t < T.bare ? 2 : 0 };
      if (inT(t, T.noTrees - 0.15, T.so - 0.15)) return { pos: G(J0.x, J0.z), expr: "pained", facing: 0 };
      // so he started planting: dig, plant, dig ...
      if (inT(t, T.so - 0.15, T.more - 0.1)) {
        const dig = t < T.planting ? 0 : 0.5 + 0.5 * Math.sin((t - T.planting) * 9);
        return { pos: G(J0.x + 0.3, J0.z + 0.6), expr: t < T.planting ? "smile_closed" : "smile", prop: ["spade", dig], facing: 0 };
      }
      // then more, for decades: hopping from spot to spot (time-lapse), growing older
      if (inT(t, T.more - 0.1, T.today - 0.15)) {
        const old = t > T.decades + 0.3;
        return { pos: hop(t), o: old ? JADAV_OLD : undefined, expr: "smile", prop: ["spade", 0.5 + 0.5 * Math.sin(t * 11)], facing: 0, scale: old ? 1.05 : 1 };
      }
      // India gave him the Padma Shri
      if (inT(t, T.india - 0.15, T.oneMan - 0.15)) return { pos: G(CLR.x - 2.2, CLR.z), o: JADAV_OLD, expr: t < T.padma ? "smile" : "grin", facing: 0, scale: 1.05, wave: t > T.padma + 0.3 ? 0.5 + 0.3 * Math.abs(Math.sin(t * 5)) : undefined };
      // the finale: beside the Dr., a sapling in his hands
      if (inT(t, T.oneMan - 0.15, 99)) return { pos: G(CLR.x - 2.7, CLR.z + 0.2), o: JADAV_OLD, expr: t < T.follow ? "grin" : "laugh", prop: "sapling", facing: 0, scale: 1.35 };
      return null;
    });
    this.people = [jadav];
    for (const p of this.people) this.group.add(p.group);
    // elephants, rhinos and even tigers: a little parade through the meadow, right to left
    const vis: [number, number] = [T.elephants - 0.15, T.india - 0.15];
    this.animals = [
      new Animal("elephant", 1, { x0: CLR.x + 8, x1: CLR.x + 0.5, z: CLR.z + 3.2, t0: T.elephants - 0.4, t1: T.india - 0.1, vis }),
      new Animal("rhino", 2, { x0: CLR.x + 8, x1: CLR.x + 2.8, z: CLR.z + 0.4, t0: T.rhinos - 0.6, t1: T.india - 0.1, vis }),
      new Animal("tiger", 3, { x0: CLR.x + 7.0, x1: CLR.x + 3.6, z: CLR.z - 2.6, t0: T.tigers - 1.0, t1: T.india - 0.1, vis }),
    ];
    for (const a of this.animals) this.group.add(a.group);
    this.group.add(this.dr.group, this.dr.mound, this.dr.bush);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    for (const a of this.animals) a.update(t, cam, sun);
    this.dr.update(t, cam, dr, set);
  }
}
