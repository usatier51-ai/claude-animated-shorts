// The cast of THE MAN WHO SURVIVED AN IRON ROD THROUGH HIS HEAD: Phineas Gage (tamping the charge, blown down, sitting
// up talking, riding the ox cart, on the tavern porch, bandaged and changed, on a coach box in Chile), his railroad
// crew, the ox driver, the doctor, the villagers, and two visitors in the museum today. Lit cards (cardShade, NOINK,
// yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows. No host.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, HOLE, ROAD, TOWN, CHILE, MUSEUM, HOOK_BLAST, blastAt, inT, hrand, type DrPose } from "./story";
import type { World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const PH: Outfit = { jacket: "#4a6a8a", pants: "#4a3a2e", boots: "#2a2018", hat: "cap", cap: "#5a4632", skin: "#f2c8a2", scarf: "#a83a2a" };
const PH_BAND: Outfit = { ...PH, hat: "hair", hair: "#3a2618", bandage: true, scarf: undefined };
const PH_CHILE: Outfit = { jacket: "#6a4a30", pants: "#3a3430", boots: "#2a2018", hat: "cap", cap: "#2a2420", skin: "#e8b88e", scarf: "#c8a040" };
const CREW: Outfit[] = [
  { jacket: "#8a5a3a", pants: "#3e3a34", boots: "#2a2018", hat: "cap", cap: "#4a3a2a", skin: "#f5c9a0", moustache: "#5a3a22" },
  { jacket: "#d8d0bc", pants: "#4a4034", boots: "#2a2018", hat: "cap", cap: "#6a5a40", skin: "#ecd0b6" },
  { jacket: "#5a6a4a", pants: "#3a3430", boots: "#2a2018", hat: "hair", hair: "#7a4a2a", skin: "#f0c8a4", build: "stout" },
  { jacket: "#7a3a30", pants: "#3a3430", boots: "#2a2018", hat: "cap", cap: "#2e323a", skin: "#d8a888", moustache: "#2a1a10" },
];
const DOCTOR: Outfit = { jacket: "#22242c", pants: "#2a2a30", boots: "#141414", hat: "tophat", skin: "#f5c9a0", moustache: "#6a5a4a", build: "stout" };
const FOLK: Outfit[] = [
  { jacket: "#6a3a3a", pants: "#3a3430", boots: "#2a2420", hat: "bonnet", dress: "#4a5a7a", hair: "#6b4a32", skin: "#ffe2c2", scarf: "#e8dcc0" },
  { jacket: "#5a4a3a", pants: "#3a3430", boots: "#2a2420", hat: "cap", cap: "#4a4038", skin: "#f5c9a0", moustache: "#8a6a4a" },
  { jacket: "#4a5a7a", pants: "#3a3430", boots: "#2a2420", hat: "cap", cap: "#c8322a", skin: "#f5c9a0", build: "kid" },
  { jacket: "#3a4a3a", pants: "#2e2e34", boots: "#1e1a18", hat: "tophat", skin: "#ecd0b6", moustache: "#3a2a1a" },
];
const VISIT: Outfit[] = [
  { jacket: "#e8a63a", pants: "#2a3a5a", boots: "#f4f4f4", hat: "hair", hair: "#2a1a10", skin: "#c89a78" },
  { jacket: "#3a7ab8", pants: "#d8cfc0", boots: "#5a3a22", hat: "hair", hair: "#a8743a", skin: "#ffe2c2" },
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

const G = (x: number, z: number, dy = 0) => new THREE.Vector3(x, dy, z);
/** talking: the mouth flaps between open and a smile */
const talk = (t: number, seed: number, a: Expr = "talk", b: Expr = "smile") => (Math.sin(t * 13 + seed) + Math.sin(t * 7.3 + seed * 2) > 0.2 ? a : b);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const CUT = (t: number) => t < T.rides - 0.1;
    // ---- Phineas
    P(PH, 1, (t) => {
      const hook = t < T.sept - 0.1, s = blastAt(t);
      if (hook || t < T.rides - 0.1) {
        if (s < 0) return { pos: G(HOLE.x - 0.1, HOLE.z + 0.04), expr: hook ? "whistle" : t > T.spark - 0.3 ? "neutral" : "smile", facing: 0, prop: ["tamp", 0.5 + 0.5 * Math.sin(t * 5.5)] as Prop, look: -0.4, headTilt: 0.12 };
        // blown down: flat on his back, then (in the hook at once, in the story after "Within minutes") sitting up talking
        const sitAt = hook ? T.satUp - 0.15 : T.within - 0.1;
        if (t < sitAt) return { pos: G(HOLE.x + 0.15, HOLE.z + 0.75), expr: s < 0.6 ? "shock" : t < (hook ? 99 : T.stays) ? "dazed" : "neutral", facing: 0, fall: true, look: 0 };
        return { pos: G(HOLE.x + 0.15, HOLE.z + 0.75), expr: talk(t, 1), facing: 0, sit: true, look: 0.3, wave: hook ? undefined : 0.4 + 0.2 * Math.sin(t * 3) };
      }
      if (t < T.doctor - 0.1) { const w = this.world; if (!w) return null; return { pos: w.cartSeat(t), expr: t < T.upright ? "talk" : "smile", facing: 0, sit: true, look: 0.4, scale: 1 }; }
      if (t < T.survived - 0.1) return { pos: G(TOWN.x - 0.4, 1.4, 0.45), expr: inT(t, T.here - 0.05, T.you + 0.3) ? talk(t, 2, "grin", "talk") : "smile", facing: 1, sit: true, look: 0.5 };
      return null;
    }, 2.6);
    // later: bandaged over his left eye, changed
    P(PH_BAND, 2, (t) => {
      if (!inT(t, T.survived - 0.1, T.twist - 0.1)) return null;
      const angry = t > T.once - 0.1;
      const ex: Expr = angry ? talk(t, 3, "yell", "angry") : t > T.changed ? "stern" : "neutral";
      return { pos: G(TOWN.x - 6, 2), expr: ex, facing: angry ? 1 : 0, wave: angry ? 0.5 + 0.5 * Math.sin(t * 6) : undefined, look: angry ? 0.5 : -0.2, headTilt: angry ? 0.08 * Math.sin(t * 5) : 0 };
    }, 2.6);
    // in Chile, years later, up on the box with the reins
    P(PH_CHILE, 3, (t) => {
      if (!inT(t, T.twist - 0.1, T.today - 0.1)) return null;
      const w = this.world; if (!w) return null;
      return { pos: w.driverSeat(), expr: t > T.recovered - 0.2 ? "grin" : "smile", facing: 1, sit: true, look: 0.6 };
    }, 2.2);
    // ---- the crew at the cut
    const CR: [number, number, number, Prop | null][] = [[-2.1, -1.6, 0, ["hammer", 0]], [2.0, -2.4, 1, ["spade", 0]], [-3.6, -5.0, 2, ["spade", 0.5]], [3.2, -8.5, 3, ["hammer", 0]]];
    CR.forEach(([x, z, k, prop]) => P(CREW[k], 10 + k, (t) => {
      if (!CUT(t)) return null;
      const s = blastAt(t), hook = t < T.sept - 0.1;
      const work = Array.isArray(prop) ? [prop[0], 0.5 + 0.5 * Math.sin(t * (prop[0] === "hammer" ? 4 : 2.5) + k)] as Prop : prop;
      if (s < 0) return { pos: G(x, z), expr: k % 2 ? "whistle" : "neutral", facing: x > 0 ? -1 : 1, prop: work, look: x > 0 ? -0.4 : 0.4 };
      const run = !hook && t > T.stays;
      const near = run ? Math.min(1, (t - T.stays) * 0.6) : 0;
      return { pos: G(x + (HOLE.x + (x > 0 ? 1.2 : -1.2) - x) * near * 0.8, z + (HOLE.z + 0.4 - z) * near * 0.8), expr: s < 2 ? "shock" : t > T.within + 0.4 ? (k % 2 ? "relief_open" : "shock") : "nervous", facing: x > 0 ? -1 : 1, look: x > 0 ? -0.5 : 0.5, wave: s < 1.5 ? 0.9 : undefined, walk: run && near < 1 ? t * 1.6 : undefined };
    }, 1.9));
    // more men along the grade for the wide shot, swinging picks
    for (let k = 0; k < 6; k++) P(CREW[k % 4], 20 + k, (t) => (CUT(t) && !inT(t, T.rockets - 0.1, T.andP - 0.1) ? { pos: G((k % 2 ? 1 : -1) * (1.5 + (k % 3) * 0.6), -14 - k * 6), expr: "neutral", facing: k % 2 ? -1 : 1, prop: ["hammer", 0.5 + 0.5 * Math.sin(t * 3.6 + k)] as Prop } : null), 1.6);
    // the ox driver walking beside the team with his goad
    P(CREW[1], 30, (t) => { if (!inT(t, T.rides - 0.2, T.doctor)) return null; const w = this.world; if (!w) return null; const x = w.cartX(t) + 3.0; return { pos: G(x, ROAD.z + 1.25), expr: "neutral", facing: 1, walk: t * 1.1, prop: ["rake", 0.3] as Prop }; }, 1.9);
    // ---- the village
    P(DOCTOR, 40, (t) => {
      if (!inT(t, T.doctor - 0.1, T.survived - 0.1)) return null;
      const w = this.world; if (!w) return null;
      const off = T.arrives + 0.4;
      if (t < off) return { pos: new THREE.Vector3(w.buggyX(t) - 0.3, 1.25, 5.6), expr: "neutral", facing: -1, sit: true, scale: 0.95 };
      const u = Math.min(1, (t - off) / 2.0), x = TOWN.x + 5.6 - 4.9 * u, z = 4.9 - 1.0 * u;
      return { pos: G(x, z), expr: t > T.here + 0.1 ? "shock" : t > T.greets ? "neutral" : "stern", facing: -1, walk: u < 1 ? t * 1.7 : undefined, look: -0.5, prop: null };
    }, 2.4);
    P(FOLK[1], 41, (t) => (inT(t, T.doctor - 0.1, T.survived - 0.1) ? { pos: G(TOWN.x - 3.2, 1.6, 0.45), expr: t > T.here + 0.2 ? "laugh" : "nervous", facing: 1, look: 0.5 } : null), 2.2);
    P(FOLK[0], 42, (t) => (inT(t, T.doctor - 0.1, T.survived - 0.1) ? { pos: G(TOWN.x - 5.0, 1.2, 0.45), expr: "nervous", facing: 1, look: 0.6 } : null), 2.2);
    // the villagers who see the change in him
    const SEE: [number, number, number, boolean][] = [[-3.6, 3.6, 1, false], [-8.6, 3.0, 0, true], [-9.6, 4.2, 2, true], [-2.8, 5.2, 3, false]];
    SEE.forEach(([dx, z, k, left]) => P(FOLK[k], 50 + k, (t) => {
      if (!inT(t, T.survived - 0.1, T.twist - 0.1)) return null;
      const angry = t > T.once - 0.1, back = angry ? Math.min(1, (t - T.once) * 0.5) : 0;
      return { pos: G(TOWN.x + dx + (left ? -1 : 1) * back * 1.2, z + back * 0.6), expr: angry ? (k === 2 ? "pained" : "shock") : t > T.friends ? "nervous" : "neutral", facing: left ? 1 : -1, look: left ? 0.6 : -0.6, headTilt: angry ? 0 : 0.1 };
    }, 2.2));
    // ---- the museum today
    P(VISIT[0], 60, (t) => (t > T.today - 0.1 ? { pos: G(MUSEUM.x - 2.7, 1.9), expr: t > T.personality - 0.2 ? "shock" : "smile", facing: 1, look: 0.6, headTilt: -0.05 } : null), 2.2);
    P(VISIT[1], 61, (t) => (t > T.today - 0.1 ? { pos: G(MUSEUM.x + 3.2, 1.2), expr: t > T.harvard ? "smile_closed" : "neutral", facing: -1, look: -0.6 } : null), 2.2);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
export const drReady = Promise.resolve();
void hrand; void CHILE; void HOOK_BLAST; void NOINK;
