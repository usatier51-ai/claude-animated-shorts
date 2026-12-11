// The cast of THE DUCK THAT COST 100: Don Bradman (walking out, at the crease, bowled, walking back, looking up at
// his giant bat on the bar chart), Eric Hollies (running in, bowling), Arthur Morris at the non-striker's end, the
// England fielders (keeper Godfrey Evans crouched behind the stumps; all eleven gathering round Bradman for three
// cheers), the two umpires, and old Bradman in his armchair. Lit cards (cardShade, NOINK, yaw-only billboards) with
// hidden sun-facing twins on layer 6 that cast their shadows. Each person has a heading (dir): when the camera is
// behind them they are drawn from the back (hair, the back of the cap, no face).
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, BEND, HOME, CHART, HOOK_END, bradAt, bowlerAt, delAt, inT, seg, ease, clamp, hrand, type DrPose } from "./story";
import type { World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const BRAD: Outfit = { jacket: "#f4f0e2", pants: "#efe9d8", boots: "#ece6d6", hat: "cap", cap: "#1f4d2b", pads: "#f6f2e6", gloves: "#d9bc8a", collar: true, skin: "#f2c8a2", hair: "#2a2018" };
const MORRIS: Outfit = { ...BRAD, skin: "#eec09a", hair: "#4a3020" };
const ENG = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ jacket: "#f4f1e6", pants: "#eee8d8", boots: "#ece6d6", hat: "cap", cap: "#1c2a4a", collar: true, skin, hair, ...extra });
const HOLLIES = ENG("#f0c4a0", "#3a2a1e");
const EVANS = ENG("#f2c8a8", "#2a2018", { pads: "#f6f2e6", gloves: "#e8dcc0" });
const UMP: Outfit = { jacket: "#f6f4ee", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#ece6d8", skin: "#eec0a0", buttons: "#d8d4c8" };
const OLD: Outfit = { jacket: "#3e4452", pants: "#3a3e48", boots: "#2a1e16", hat: "hair", hair: "#d8d8d8", skin: "#f0c4a2", buttons: "#2a2e38" };
const noCap = (o: Outfit): Outfit => ({ ...o, hat: "hair", hair: o.hair ?? "#3a2a1e" });
const capless = new Map<Outfit, Outfit>();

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

/** dir: the way the person faces (yaw; 0 = +z). With dir the screen-facing side and the back view follow the camera. */
type State = { pos: THREE.Vector3; expr: Expr; dir?: number; fall?: boolean; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit; walk?: number } | null;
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
    // heading: seen from behind? which side of the screen does the face turn to?
    let back = false, facing = s.facing ?? 0;
    if (s.dir !== undefined) {
      const f = new THREE.Vector3(Math.sin(s.dir), 0, Math.cos(s.dir)), ch = new THREE.Vector3(c.x, 0, c.z).normalize();
      back = f.dot(ch) < -0.15;
      if (s.facing === undefined) { const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); right.y = 0; right.normalize(); const fr = f.dot(right) * (back ? -1 : 1); facing = fr > 0.45 ? 1 : fr < -0.45 ? -1 : 0; }
    }
    this.card.mesh.scale.x = s.mirror ? -1 : 1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const o = s.o ?? this.o;
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const tilt = Math.round((s.tilt ?? 0) * 2) / 2;
    const pk = Array.isArray(s.prop) ? `${s.prop[0]}${Math.round(s.prop[1] * 40)}` : String(s.prop);
    const walk = s.walk === undefined ? undefined : Math.round((s.walk % 1) * 16) / 16;
    const key = `${o === this.o ? 0 : o.hat}|${walk}|${s.expr}|${facing}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${Math.round((s.headTilt ?? 0) * 50)}|${s.fall ? 1 : 0}|${back ? 1 : 0}`;
    HAND.on = false;
    this.card.draw(key, (p) => bodyFront(p, o, { hide3d: true, mode: s.fall ? "fall" : s.sit ? "sit" : walk !== undefined ? "march" : "stand", phase: walk ?? 0, expr: s.expr, facing: facing as -1 | 0 | 1, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed, back }));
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

const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
/** the heading from a point toward another */
const toward = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);
const bump = (t: number, c: number, w = 0.28) => Math.max(0, 1 - Math.abs(t - c) / w);
/** three cheers: the caps go up three times */
const CHEERS = [T.three - 0.62, T.three - 0.02, T.cheers + 0.42];
const cheerK = (t: number) => clamp(0.45 + Math.max(...CHEERS.map((c) => bump(t, c, 0.42))) * 0.75);
const ring = (t: number) => inT(t, T.england - 0.22, T.first - 0.15);
/** after the dismissal the fielders stand and some clap him off */
const clapK = (t: number, seed: number) => 0.5 + 0.5 * Math.sin(t * 15 + seed * 2.1);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => any, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const G0 = GUARD.clone();
    // ---- Don Bradman
    P(BRAD, 1, (t) => {
      // the bar chart: standing at the foot of his own giant bat, looking up
      if (inT(t, 12.0, 17.6)) return { pos: V(CHART.x + 3.4, CHART.z + 0.8), expr: t > T.hundred1 - 0.2 ? "grin" : "smile", dir: 0.5, prop: "batCarry", headTilt: -0.12, look: -0.4 };
      const B = bradAt(t);
      if (B.walk) {
        const out = B.dir === 0;
        let ex: Expr = out ? (t > T.very ? "smile_closed" : "smile") : "dazed";
        if (t >= T.greatest2 - 0.2) ex = t > T.duck2 - 0.25 ? "smile" : "smile_closed";
        const look = t > T.duck2 - 0.25 && t >= T.greatest2 ? -0.8 : 0;
        return { pos: B.pos, expr: ex, dir: B.dir, walk: t * 0.95, prop: "batCarry", look, headTilt: t > T.duck2 - 0.25 && t >= T.greatest2 ? 0.12 : 0 };
      }
      // at the crease
      if (ring(t)) return { pos: B.pos, expr: inT(t, CHEERS[0] - 0.2, CHEERS[2] + 0.4) ? "smile" : "smile_closed", dir: 0.25, prop: "batCarry", look: 0.2 };
      const D = delAt(t);
      if (t >= 36.55 && D.id === 2) {
        // bowled: he looks back over his shoulder at the stumps, then stands dazed
        const turn = ease(seg(t, 36.7, 37.5));
        return { pos: B.pos, expr: t > T.duck1 - 0.3 ? "dazed" : "shock", dir: Math.PI * turn, prop: (turn < 0.5 ? ["bat", 2] : "batCarry") as Prop, headTilt: t > T.duck1 - 0.3 ? 0.08 : 0, look: t > T.duck1 + 0.2 ? 0.5 : 0 };
      }
      if (D.id === 0 && t > D.imp!) return { pos: B.pos, expr: "shock", dir: 0, prop: ["bat", 2] as Prop };
      const focus: Expr = t < HOOK_END ? "stern" : D.id === 1 && t > T.safely ? "smile_closed" : "stern";
      return { pos: B.pos, expr: focus, dir: 0, prop: ["bat", Math.max(0, B.bat)] as Prop };
    }, 2.8);
    // ---- Eric Hollies: runs in, bowls, follows through; in the cheering ring
    P(HOLLIES, 2, (t) => {
      if (ring(t)) return eleven(t, 0, HOLLIES);
      if (t < HOOK_END - 0.1 || (t > 5.9 && t < T.first - 0.15)) return null;
      const b = bowlerAt(t);
      if (!b) return null;
      const D = delAt(t), after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0;
      const pos = b.pos.clone(); pos.x -= 0.7 * after;
      const ex: Expr = D.id === 2 && t > 36.55 ? (t > 37.4 ? "grin" : "yell") : D.id === 1 && t > T.safely ? "neutral" : "stern";
      if (D.id === 2 && t > 36.55) return { pos: pos.add(V(-0.3 * ease(seg(t, 36.6, 37.6)), 0)), expr: ex, dir: Math.PI, prop: t < 38.4 ? (["appeal", 1] as Prop) : null };
      return { pos, expr: ex, dir: Math.PI - 0.15 * after, walk: b.running ? b.phase : undefined, prop: ["bowl", b.running ? 0 : b.arm] as Prop };
    }, 2.6);
    // ---- Godfrey Evans, keeping wicket: crouched for each ball, up after it
    P(EVANS, 3, (t) => {
      if (ring(t)) return eleven(t, 1, EVANS);
      if (inT(t, 5.9, T.first - 0.15)) return null;
      const D = delAt(t), up = D.id === 0 ? false : t < D.rel - 0.8 || t > (D.id === 2 ? 36.9 : D.rel + 1.4);
      if (D.id === 2 && t > 36.55) { const k = ease(seg(t, 36.65, 37.4)); return { pos: V(0.25 + 1.3 * k, -1.15 + 0.5 * k), expr: t < 38.6 ? "yell" : "grin", dir: 0.3, prop: (t < 38.6 ? ["appeal", 1] : t > T.australia ? ["clap", clapK(t, 3)] : null) as Prop }; }
      return { pos: V(0.25, -1.15, up ? 0 : 0.05), expr: "stern", dir: 0, sit: !up, prop: null };
    }, 2.6);
    // ---- the other England fielders, set for a leg-spinner to Bradman; they all walk in for the cheers
    const FIELD: [number, number][] = [[2.2, -2.6], [-2.8, 2.6], [6, -2.2], [12, 1.5], [14, 10], [6, 17], [-6, 17], [-16, 12], [-20, -30]];
    FIELD.forEach(([x, z], i) => { const me = ENG(["#f0c4a0", "#e8b890", "#f4d0b0", "#eec0a0", "#f2caa8", "#e6b48c", "#f0c8a8", "#f6d0b0", "#eab894"][i], ["#3a2a1e", "#6a4a2a", "#2a2018", "#8a6a4a", "#4a3a2a", "#1e1a16", "#5a4030", "#7a5a3a", "#3a3030"][i]); P(me, 10 + i, (t) => {
      if (ring(t)) return eleven(t, 2 + i, me);
      if (inT(t, 5.9, T.first - 0.15)) return null;
      const pos = V(x, z), dir = toward(pos, G0);
      const D = delAt(t), walking = t < D.rel - 0.9 ? 0 : t < D.rel + 0.6 ? 1 : 0; // walking in with the bowler
      const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
      if (t > 36.55 && D.id === 2) {
        const close = i < 3;
        return { pos: p2, expr: close ? (t < 38 ? "yell" : "grin") : "neutral", dir, prop: (close && t < 38.2 ? ["appeal", 1] : t > T.australia && hrand(i, 4) < 0.6 ? ["clap", clapK(t, i)] : null) as Prop };
      }
      return { pos: p2, expr: "neutral", dir, walk: walking && t > D.rel - 1.4 ? t * 1.2 + i * 0.3 : undefined };
    }, 2.2); });
    // ---- the umpires
    P(UMP, 30, (t) => { if (inT(t, 5.9, T.england - 0.22)) return null; return { pos: V(1.0, BEND + 2.2), expr: "neutral", dir: Math.PI }; }, 2.2);
    P(UMP, 31, (t) => { if (inT(t, 5.9, T.england - 0.22)) return null; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 2.2);
    // ---- Arthur Morris at the non-striker's end
    P(MORRIS, 32, (t) => {
      if (inT(t, 5.9, T.first - 0.15)) return null;
      const D = delAt(t), backUp = ease(seg(t, D.rel - 0.5, D.rel + 0.4)) * (1 - ease(seg(t, D.rel + 1.6, D.rel + 2.4)));
      const ex: Expr = D.id === 2 && t > 36.55 ? (t > 37.0 ? "dazed" : "shock") : "neutral";
      return { pos: V(1.35, BEND - 0.6 - 1.2 * backUp), expr: ex, dir: Math.PI, prop: "batCarry" };
    }, 2.2);
    // ---- old Bradman in his armchair: he never knew he needed four
    P(OLD, 40, (t) => {
      if (!inT(t, T.later - 0.4, T.today)) return null;
      const ex: Expr = t > T.didnt - 0.1 ? (t > T.needed2 + 0.2 ? "smile" : "relief_open") : "smile_closed";
      return { pos: new THREE.Vector3(HOME.x, 0.43, -0.1), expr: ex, facing: 0, sit: true, prop: inT(t, T.didnt - 0.1, T.needed2 + 0.9) ? "shrug" : null, headTilt: t > T.didnt ? 0.08 : 0, look: 0.3 };
    }, 3.0);
    for (const p of this.people) this.group.add(p.group);

    /** the cheering ring: all eleven England players round Bradman at the crease, caps raised three times */
    function eleven(t: number, i: number, base: Outfit): State {
      const a = (120 + i * 21) * (Math.PI / 180), R = i % 2 ? 3.4 : 2.5;
      const pos = G0.clone().add(V(Math.sin(a) * R, Math.cos(a) * R));
      const k = clamp(cheerK(t) + 0.12 * (hrand(i, 7) - 0.5));
      const loud = k > 0.6;
      return { pos, expr: loud ? "yell" : "grin", dir: toward(pos, G0), prop: ["cheer", k] as Prop, o: capless.get(base) ?? (capless.set(base, noCap(base)), capless.get(base)) };
    }
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
export const drReady = Promise.resolve();
