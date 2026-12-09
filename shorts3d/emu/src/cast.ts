// The cast of THE WAR AUSTRALIA LOST... TO BIRDS: the two soldiers at the Lewis gun (firing, the jam, worn out by
// a mountain of cartridges, riding home), Major Meredith (marching up the road, writing his report, saluting his
// dream division of emus), the gunner bouncing on the back of the truck, a veteran farmer and his wife, the farmer
// watching the herd arrive, and the farmers pleading with an official in Perth. Lit cards (cardShade, NOINK, yaw-only
// billboards) with hidden sun-facing twins on layer 6 that cast their shadows. No host.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUN, HOUSE, ROADZ, CAMP, CHASE, PARADE, OFFICE, HOOK_END, truckAt, inT, clamp, type DrPose } from "./story";
import type { World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const KHAKI = "#8a7a52";
const SOLDIER: Outfit[] = [
  { jacket: KHAKI, pants: "#7a6a48", boots: "#2a2018", hat: "slouch", belt: "#6a5434", skin: "#f2c8a2" },
  { jacket: "#94845a", pants: "#7a6a48", boots: "#2a2018", hat: "slouch", belt: "#6a5434", skin: "#e8b890", moustache: "#5a3a22" },
];
const MAJOR: Outfit = { jacket: "#7e7048", pants: "#6e6040", boots: "#3a2414", hat: "slouch", belt: "#5a3a22", buttons: "#e8c45a", skin: "#f2c8a2", moustache: "#4a3020", build: "stout" };
const FARMER: Outfit = { jacket: "#c8b890", pants: "#5a4a3a", boots: "#3a2a1e", hat: "akubra", skin: "#e8b48a", moustache: "#7a5a3a" };
const FARMER2: Outfit = { jacket: "#6a8aa8", pants: "#4a4034", boots: "#3a2a1e", hat: "akubra", cap: "#5a4430", skin: "#f0c09a" };
const FARMER3: Outfit = { jacket: "#a8583a", pants: "#4a4034", boots: "#3a2a1e", hat: "akubra", cap: "#8a6a48", skin: "#d8a07a", build: "stout" };
const WIFE: Outfit = { jacket: "#d8c8a8", pants: "#4a4034", boots: "#3a2a1e", hat: "hair", hair: "#6b4a32", dress: "#7a8a5a", skin: "#f5d0b0" };
const OFFICIAL: Outfit = { jacket: "#2e323a", pants: "#2a2a30", boots: "#141414", hat: "hair", hair: "#3a3430", skin: "#f2d2b6", moustache: "#3a3430", buttons: "#c8c8c8", build: "stout" };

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

const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, dy, z);
/** talking: the mouth flaps between open and a smile */
const talk = (t: number, seed: number, a: Expr = "talk", b: Expr = "smile") => (Math.sin(t * 13 + seed) + Math.sin(t * 7.3 + seed * 2) > 0.2 ? a : b);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const GZ = GUN.z;
    /** the truck tray at a point along the truck (local z, metres; + = toward the cab), with its bounce */
    const onTruck = (t: number, lz: number, lx = 0) => {
      const tr = truckAt(t), c = Math.cos(tr.yaw), s = Math.sin(tr.yaw);
      const by = (this.world?.truck.getObjectByName("body")?.position.y ?? 0);
      return new THREE.Vector3(tr.pos.x + lx * c + lz * s, 1.06 + by, tr.pos.z - lx * s + lz * c);
    };
    const pit = (t: number) => t < T.birds - 0.1 || inT(t, T.everything - 0.1, T.split - 0.3);
    // ---- the gunner: behind the Lewis gun in the pit; on the back of the truck in the chase; worn out; riding home
    P(SOLDIER[0], 1, (t) => {
      if (pit(t)) {
        const jam = inT(t, T.lost - 0.1, T.birds), fire = !jam;
        const ex: Expr = t < HOOK_END ? (Math.sin(t * 9) > 0 ? "yell" : "grin") : jam ? (t > T.theEnemy - 0.1 ? "nervous" : "shock") : t > T.shooting - 0.1 ? "yell" : t > T.everything ? "grin" : "stern";
        return { pos: new THREE.Vector3(GUN.x - 0.45, 0, GZ - 0.4), expr: ex, facing: jam ? 1 : -1, sit: true, look: jam ? 0.6 : -0.3, headTilt: fire && t > T.shooting ? 0.05 * Math.sin(t * 40) : 0 };
      }
      if (inT(t, T.so - 0.1, T.even - 0.1)) return { pos: onTruck(t, -1.55), expr: t > T.faster ? "shock" : t > T.aim - 0.2 ? "pained" : t > T.but ? "nervous" : "yell", facing: 1, look: 0.5, headTilt: 0.12 * Math.sin(t * 9) };
      if (inT(t, T.month - 0.1, T.soldiersSent - 0.1)) return { pos: new THREE.Vector3(GUN.x + 0.7, 0, GZ + 0.85), expr: "dazed", facing: -1, sit: true, look: -0.4, headTilt: 0.1 };
      if (inT(t, T.soldiersSent - 0.1, T.stayed - 0.1)) return { pos: onTruck(t, -2.2, 0.4), expr: "pained", facing: -1, sit: true, look: -0.6 };
      return null;
    }, 2.6);
    // ---- the loader: feeding pans to the gun; the jam; worn out; riding home
    P(SOLDIER[1], 2, (t) => {
      if (pit(t)) {
        const jam = inT(t, T.lost - 0.1, T.birds);
        const ex: Expr = t < HOOK_END ? "grin" : jam ? (t > T.theEnemy - 0.1 ? "shock" : "nervous") : t > T.shooting - 0.1 ? "grin" : "neutral";
        return { pos: new THREE.Vector3(GUN.x + 0.7, 0, GZ - 0.1), expr: ex, facing: jam ? -1 : 1, sit: true, look: jam ? -0.6 : 0.3, wave: t < HOOK_END ? 0.6 + 0.3 * Math.sin(t * 6) : undefined };
      }
      if (inT(t, T.month - 0.1, T.soldiersSent - 0.1)) return { pos: new THREE.Vector3(GUN.x - 0.55, 0, GZ + 0.6), expr: "pained", facing: 1, sit: true, look: 0.4, headTilt: -0.12 };
      if (inT(t, T.soldiersSent - 0.1, T.stayed - 0.1)) return { pos: onTruck(t, -1.3, -0.4), expr: "dazed", facing: -1, sit: true, look: -0.5 };
      return null;
    }, 2.6);
    // ---- Major Meredith: out of the truck and up the road; the report at his camp table; saluting his dream division
    const majorX = (t: number) => Math.max(4.6, 11 - 1.3 * Math.max(0, t - (T.major - 0.2)));
    P(MAJOR, 3, (t) => {
      if (inT(t, T.major - 0.2, T.everything - 0.1)) {
        const x = majorX(t), moving = x > 4.61;
        const ex: Expr = t > T.wrong - 0.15 ? "grin" : t > T.what ? "smile" : "stern";
        return { pos: new THREE.Vector3(x, 0, ROADZ + 1.2), expr: ex, facing: moving ? -1 : 0, walk: moving ? t * 1.6 : undefined, look: moving ? -0.4 : 0.2, wave: t > T.wrong - 0.15 ? 1 : undefined };
      }
      if (inT(t, T.theMajor - 0.1, T.face - 0.5)) return { pos: new THREE.Vector3(CAMP.x, 0.36, CAMP.z - 0.75), expr: t > T.take ? (Math.sin(t * 11) > 0 ? "talk" : "grin") : t > T.said ? "talk" : "stern", facing: 0, sit: true, look: 0.2, headTilt: t > T.take ? 0.06 : 0 };
      if (inT(t, T.face - 0.5, T.month - 0.1)) return { pos: new THREE.Vector3(PARADE.x + 2.3, 0, PARADE.z + 1.6), expr: "grin", facing: -1, wave: 1, look: -0.5 };
      if (inT(t, T.soldiersSent - 0.1, T.stayed - 0.1)) return { pos: onTruck(t, -0.6, 0.2), expr: "stern", facing: -1, sit: true, look: -0.3 };
      return null;
    }, 2.6);
    // the two soldiers behind him with their rifles
    [0, 1].forEach((k) => P({ ...SOLDIER[k], rifle: true }, 4 + k, (t) => {
      if (!inT(t, T.major - 0.2, T.everything - 0.1)) return null;
      const x = Math.max(5.9 + k * 1.2, 12.2 + k * 1.2 - 1.3 * Math.max(0, t - (T.major + 0.1 + k * 0.25))), moving = x > 5.91 + k * 1.2;
      return { pos: new THREE.Vector3(x, 0, ROADZ + 0.5 - k * 0.6), expr: t > T.wrong ? "grin" : "neutral", facing: moving ? -1 : 0, walk: moving ? t * 1.6 + k * 0.5 : undefined, look: -0.3 };
    }, 2.4));
    // ---- the veteran and his wife at their fence
    const atHome = (t: number) => inT(t, T.after - 0.1, T.then - 0.1);
    P(FARMER, 10, (t) => (atHome(t) ? { pos: new THREE.Vector3(HOUSE.x + 2.3, 0, 28.0), expr: t > T.wheat - 0.2 ? "grin" : "smile", facing: 1, look: 0.3, prop: t > T.farmland ? (["spade", 0.2] as Prop) : null } : null), 2.6);
    P(WIFE, 11, (t) => (atHome(t) ? { pos: new THREE.Vector3(HOUSE.x + 3.5, 0, 28.15), expr: "smile", facing: -1, look: -0.4, wave: t > T.western ? 0.5 + 0.3 * Math.sin(t * 5) : undefined } : null), 2.6);
    // the farmer at the edge of the field as the herd pours over the ridge
    P(FARMER, 12, (t) => (inT(t, T.then - 0.1, T.eating - 0.1) ? { pos: new THREE.Vector3(-2.75, 0, -6.4), expr: t > T.emus1 ? "shock" : "neutral", facing: 0, look: 0, wave: t > T.emus1 + 0.3 ? 0.9 : undefined } : null), 2.6);
    // ---- Perth: three farmers plead with an official
    const office = (t: number) => inT(t, T.farmers - 0.1, T.inNov - 0.1);
    const OX = OFFICE.x;
    const plead = (t: number, s: number): Expr => (t > T.send ? "grin" : t > T.answer ? "nervous" : Math.sin(t * 12 + s) + Math.sin(t * 7 + s * 2) > 0.2 ? "yell" : "pained");
    P(FARMER, 20, (t) => (office(t) ? { pos: new THREE.Vector3(OX - 0.95, 0, 0.15), expr: plead(t, 1), facing: 1, look: 0.5, wave: t < T.answer ? 0.6 + 0.4 * Math.sin(t * 7) : undefined } : null), 2.6);
    P(FARMER2, 21, (t) => (office(t) ? { pos: new THREE.Vector3(OX - 0.05, 0, 0.45), expr: plead(t, 2), facing: 1, look: 0.4 } : null), 2.6);
    P(FARMER3, 22, (t) => (office(t) ? { pos: new THREE.Vector3(OX + 2.15, 0, 0.2), expr: plead(t, 3), facing: -1, look: -0.5, wave: inT(t, T.asked, T.answer) ? 0.8 : undefined } : null), 2.6);
    P(OFFICIAL, 23, (t) => (office(t) ? { pos: new THREE.Vector3(OX + 1.0, 0.32, -1.9), expr: t > T.send - 0.1 ? "grin" : t > T.answer - 0.1 ? "stern" : "nervous", facing: 0, sit: true, look: t > T.answer ? 0 : -0.2 } : null), 2.6);
    void CHASE; void clamp;
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
export const drReady = Promise.resolve();
