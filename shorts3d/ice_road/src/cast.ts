// The cast as lit 2D cards (toon.ts drawings, cardShade lighting, yaw-only billboards on NOINK): the rival boss, the
// quiet old driver, the rival's fastest driver (in his cab, then on the ice), and yard workers. Every card has a
// hidden twin turned to face the sun (layer 6: only the shadow camera sees it), so the shadow on the snow is a proper
// silhouette whatever the camera angle.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, RYARD, SYARD, SIGN25, BOARD, ACC, RL, SL, hrand, groundY, seg, ease, inT } from "./story";
import type { World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const BOSS: Outfit = { jacket: "#c2372b", pants: "#2a2e38", boots: "#1f2026", hat: "beanie", cap: "#2a2e38", hair: "#ffd23f", moustache: "#3a2a20", buttons: "#ffd23f", skin: "#ecd0b6", build: "stout" };
const OLD: Outfit = { jacket: "#8a5a34", pants: "#3b4a5a", boots: "#4a3426", hat: "beanie", cap: "#c9493f", hair: "#f4f1ea", moustache: "#ece8e2", buttons: "#f4e6c2", skin: "#f5c9a0" };
const DRIVER: Outfit = { jacket: "#2a2e38", pants: "#3b3f52", boots: "#1f2026", hat: "cap", cap: "#d8392d", skin: "#c99067", buttons: "#ffd23f" };
const WORK_R: Outfit = { jacket: "#f2a33a", pants: "#2a2e38", boots: "#1f2026", hat: "beanie", cap: "#d8392d", hair: "#f4f1ea", skin: "#ffe2c2" };
const WORK_S: Outfit = { jacket: "#f2a33a", pants: "#3b4a5a", boots: "#4a3426", hat: "beanie", cap: "#2f78c4", hair: "#f4f1ea", skin: "#c99067" };
const WORK_S2: Outfit = { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "beanie", cap: "#f2c230", hair: "#3f7a4a", skin: "#ecd0b6" };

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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; seat?: string; headTilt?: number } | null;
class Person {
  card = new Card(600, 1000, 2.2, bodyGeo());
  group = new THREE.Group();
  holder = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State) {
    this.group.add(this.card.mesh, this.card.shadow);
  }
  update(t: number, cam: THREE.Camera, root: THREE.Object3D, world: World, sun: THREE.Vector3) {
    const s = this.fn(t);
    this.group.visible = !!s;
    if (!s) return;
    // in a truck seat: parent to that truck's seat; otherwise to the cast root
    const parent = s.seat ? world.trucks.get(s.seat)?.seat ?? null : root;
    if (!parent) { this.group.visible = false; return; }
    if (this.group.parent !== parent) parent.add(this.group);
    this.group.position.copy(s.pos);
    parent.updateMatrixWorld(true);
    const c = parent.worldToLocal(cam.position.clone()).sub(s.pos);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    this.card.mesh.scale.x = s.mirror ? -1 : 1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    this.card.shadow.visible = !s.seat;
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const tilt = Math.round((s.tilt ?? 0) * 2) / 2;
    const pk = Array.isArray(s.prop) ? `${s.prop[0]}${Math.round(s.prop[1] * 8)}` : String(s.prop);
    const key = `${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${s.headTilt ?? 0}`;
    this.card.draw(key, (p) => bodyFront(p, this.o, { mode: s.sit ? "sit" : "stand", expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed }));
  }
}
/** a yard worker walking back and forth along x (side view, mirrored by direction) */
class Walker {
  card = new Card(600, 1000, 1.3, bodyGeo()); group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public cx: number, public z: number, public r: number, public v: number, public until: number) { this.group.add(this.card.mesh, this.card.shadow); }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3) {
    this.group.visible = t < this.until;
    if (!this.group.visible) return;
    const span = 2 * this.r, d = (hrand(this.seed, 1) * span + Math.abs(this.v) * t) % (2 * span), fwd = d < span;
    const x = this.cx - this.r + (fwd ? d : 2 * span - d), dir = (fwd ? 1 : -1) * Math.sign(this.v);
    this.group.position.set(x, Math.max(0, groundY(x, this.z)), this.z);
    const c = cam.position.clone().sub(this.group.position);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    this.card.mesh.scale.x = dir * right.x >= 0 ? 1 : -1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const ph = Math.round((((Math.abs(this.v) * t) / 1.5) % 1) * 16) / 16;
    this.card.draw(`${ph}`, (p) => bodySide(p, this.o, { mode: "march", phase: ph, stride: 1, expr: "neutral", seed: this.seed }));
  }
}

const at = (x: number, z: number) => new THREE.Vector3(x, Math.max(0, groundY(x, z)), z);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  walkers: Walker[] = [];
  constructor() {
    const boss = new Person(BOSS, 11, (t) => {
      if (inT(t, T.rival - 0.1, T.faster - 0.1)) return { pos: at(RYARD.x + 15.0, RYARD.z + 20.6), expr: t < T.math ? "grin" : "smile", facing: 1, wave: 0.35 + 0.1 * Math.sin(t * 4), look: 0.6 };
      if (inT(t, T.faster - 0.1, T.moreTrips - 0.1)) {
        const k = ease(seg(t, T.faster - 0.05, T.faster + 0.25));
        return { pos: at(RL + 2.0, -29.4), expr: t < T.faster + 0.25 ? "grin" : "laugh", facing: -1, prop: ["slap", k], mirror: true, look: -0.5 };
      }
      if (inT(t, T.laughs - 0.1, T.cant - 0.1)) return { pos: V(-1.15, 3), expr: t < T.summer + 0.3 ? "laugh" : "grin", facing: 1, wave: 0.3 + 0.25 * Math.abs(Math.sin(t * 6)), tilt: 3 * Math.sin(t * 9), look: 0.6 };
      if (inT(t, T.lane - 0.1, T.slowTrucks - 0.1)) return { pos: at(RL - 2.2, -1.6), expr: "pained", facing: 0, headTilt: -6 };
      return null;
    });
    const old = new Person(OLD, 23, (t) => {
      if (inT(t, T.other - 0.1, T.rule - 0.1)) return { pos: at(SL - 2.7, -25.0), expr: "neutral", prop: "stopwatch", facing: 0 };
      if (inT(t, T.rule - 0.1, T.never - 0.1)) return { pos: at(SIGN25.x - 1.45, SIGN25.z + 0.9), expr: "stern", prop: "stopwatch", facing: 1, look: 0.5 };
      if (inT(t, T.ever - 0.1, T.laughs - 0.1)) return { pos: at(SIGN25.x + 1.25, SIGN25.z + 0.7), expr: "stern", prop: "stopwatch", facing: 0 };
      if (inT(t, T.laughs - 0.1, T.cant - 0.1)) return { pos: V(1.15, 3.3), expr: t < T.summer + 0.2 ? "neutral" : "smile_closed", prop: "stopwatch", facing: -1, look: -0.4 };
      if (inT(t, T.tortoise - 0.1, T.why - 0.1)) return { pos: at(BOARD.x + 1.4, BOARD.z + 8.5), expr: "smile", facing: 0, wave: 0.6 + 0.4 * Math.abs(Math.sin(t * 5)) };
      return null;
    });
    const drv = new Person(DRIVER, 37, (t) => {
      if (inT(t, T.fastest - 0.1, T.through + 0.3)) return { pos: new THREE.Vector3(0, 0.05, 0), seat: "r0", sit: true, expr: t < T.builds ? "grin" : t < T.splits ? "nervous" : "shock", facing: 0 };
      if (inT(t, T.through + 0.3, T.lane - 0.1)) return { pos: V(ACC.x + 4.6, ACC.z - 1.5), expr: "shock", facing: -1, wave: 0.9, look: -0.6 };
      return null;
    });
    this.people = [boss, old, drv];
    for (const p of this.people) this.group.add(p.group);
    // yard workers going about their morning (gone once the story moves onto the lake)
    this.walkers = [
      new Walker(WORK_R, 51, RYARD.x + 22, RYARD.z - 8, 5, 1.1, T.cant), new Walker(WORK_R, 52, RYARD.x - 6, RYARD.z + 10, 8, -1.3, T.cant),
      new Walker(WORK_S, 53, SYARD.x - 22, SYARD.z - 8, 5, -1.0, T.cant), new Walker(WORK_S2, 54, SYARD.x + 6, SYARD.z + 10, 8, 1.2, T.cant),
    ];
    for (const w of this.walkers) this.group.add(w.group);
  }
  update(t: number, cam: THREE.Camera, world: World) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, this.group, world, sun);
    for (const w of this.walkers) w.update(t, cam, sun);
  }
}
const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
