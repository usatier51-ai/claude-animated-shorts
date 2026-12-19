// The cast of THE MIRACLE AT KANPUR: Jasu Patel (off-spin: the hook ball, his action side on, at his mark, the three
// wickets, Christmas Eve, the racks of 9 and 14), Polly Umrigar (four in the last innings), Lala Amarnath (the selector,
// beside the new pitch), Richie Benaud and his Australians walking out, Alan Davidson (at his mark), two Australians
// on the balcony at lunch, Australia's batsmen, India's batsmen (one trudging off on day one, one batting again),
// Anil Kumble (by the rack of ten), India's keeper and fielders, and two umpires in white coats.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, STK, KEEP, SLIP, UMP, DELS, SHOTS, PAV, BALC, BALC2, AMAR, bowlerAt, swingAt, outWalk, offWalk, delAt, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
/** 1950s Test whites: long sleeves, collars; Australia's caps a deep green, India's a deep blue-green (no badges) */
const WHITES = { jacket: "#f4f2ea", pants: "#eeebe2", boots: "#f2f2f0", collar: true, buttons: "#d8d4c8" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#e8dcc0" };
const AUSCAP = "#1e4a2a", INDCAP = "#1f3f6a";
const w = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITES, hat: "hair", skin, hair, ...extra });
const PATEL: Outfit = w("#9a6444", "#17110d", { hat: "cap", cap: INDCAP });
const UMRIGAR: Outfit = w("#a87050", "#17110d", { hat: "hair", build: "stout" });
const AMARNATH: Outfit = { jacket: "#e8dcc0", pants: "#d8ccb0", boots: "#3a2a1c", hat: "hair", hair: "#d8d4cc", skin: "#9a6444", buttons: "#8a6a3a", moustache: "#d8d4cc" };
const INDBAT: Outfit = { ...w("#8e5a3a", "#17110d", { hat: "cap", cap: INDCAP }), ...PADS };
const INDBAT2: Outfit = { ...w("#a06a46", "#17110d", { hat: "hair" }), ...PADS };
const KUMBLE: Outfit = w("#946040", "#17110d", { hat: "cap", cap: "#1a3a8a" });
const BENAUD: Outfit = w("#eec0a0", "#8a6a48", { hat: "cap", cap: AUSCAP });
const DAVIDSON: Outfit = w("#e8b894", "#3a2a1c", { hat: "cap", cap: AUSCAP, build: "stout" });
const AUSBAT: Outfit = { ...w("#f0c8a8", "#3a2a1c", { hat: "cap", cap: AUSCAP }), ...PADS };
const AUSBAT2: Outfit = { ...w("#e8b894", "#6a4a30", { hat: "cap", cap: AUSCAP }), ...PADS };
const AUSBLAZ: Outfit = { ...w("#eec0a0", "#6a4a30"), jacket: "#1e4a2a", buttons: "#e8c45a", collar: false };
const KEEPER = w("#8e5a3a", "#17110d", { hat: "cap", cap: INDCAP, pads: "#f6f2e6", gloves: "#e8dcc0" });
const UMPIRE: Outfit = { jacket: "#f2f2ee", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#a87050", buttons: "#d8d4c8" };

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
    const key = `${o === this.o ? 0 : JSON.stringify(o)}|${walk}|${s.expr}|${facing}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${Math.round((s.headTilt ?? 0) * 50)}|${s.fall ? 1 : 0}|${back ? 1 : 0}`;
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
const toward = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);
const clapK = (t: number, seed: number) => 0.5 + 0.5 * Math.sin(t * 15 + seed * 2.1);
const jump = (t: number, seed: number) => Math.max(0, Math.sin(t * 7 + seed * 1.7)) * 0.28;
const c = (k: string) => (T as any)[k] - 0.12;
const KX = STK.x, KZ = STK.z;
const shotIs = (t: number, i: number) => inT(t, SHOTS[i].t0, SHOTS[i].t1);
/** the shots on the field with Australia batting (Patel's deliveries) */
const ausBat = (t: number) => shotIs(t, 0) || shotIs(t, 6) || inT(t, SHOTS[12].t0, SHOTS[16].t0) || shotIs(t, 21) || shotIs(t, 22);
/** India's huddle when they win */
const huddle = (t: number) => shotIs(t, 23) || shotIs(t, 24);
/** the close: India on the field, clapping */
const close = (t: number) => t >= c("follow") - 0.03;
const PAVDIR = PAV.yaw;

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const bowl = (t: number): State => {
      const b = bowlerAt(t), D = delAt(t);
      if (!b) return null;
      const after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x += D.side * 0.6 * after;
      const yes = D.wk && t > D.hit + 0.15;
      return { pos, expr: D.wk && t > D.hit + 0.1 ? "yell" : "stern", dir: Math.PI + 0.15 * D.side * after, walk: b.running ? b.phase : undefined, mirror: D.side > 0, prop: (yes ? ["appeal", 1] : ["bowl", b.running ? 0 : b.arm]) as Prop };
    };
    // ---- Jasu Patel
    P(PATEL, 30, (t) => {
      if (huddle(t)) return { pos: V(0.4, 7.6).setY(jump(t, 30)), expr: "laugh", dir: Math.PI - 0.3, prop: ["cheer", 0.75 + 0.25 * Math.sin(t * 6)] as Prop };
      if (shotIs(t, 7)) return { pos: V(-0.6, 24.6), expr: t > T.jasu + 0.3 ? "grin" : "stern", dir: Math.PI, prop: ["bowl", 0.08 + 0.04 * Math.sin(t * 6)] as Prop };
      if (shotIs(t, 17)) { const yes = t > T.n69; return { pos: V(KX - 0.85, KZ + 0.3), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }
      if (shotIs(t, 26)) { const yes = t > T.match; return { pos: V(KX - 0.95, KZ + 0.3), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }
      if (close(t)) return { pos: V(-1.2, 9.5), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 30)] as Prop };
      if (ausBat(t)) return bowl(t);
      return null;
    }, 2.6);
    // ---- Polly Umrigar
    P(UMRIGAR, 31, (t) => {
      if (huddle(t)) return { pos: V(1.6, 8.6).setY(jump(t, 31)), expr: "laugh", dir: Math.PI + 0.5, prop: ["appeal", 0.9] as Prop };
      if (close(t)) return { pos: V(2.2, 11), expr: "smile", dir: Math.PI - 0.3, prop: ["clap", clapK(t, 31)] as Prop };
      if (ausBat(t) && !shotIs(t, 6)) return { pos: V(6.5, 18), expr: "neutral", dir: toward(V(6.5, 18), GUARD) };
      return null;
    }, 2.6);
    // ---- Lala Amarnath, by the new pitch
    P(AMARNATH, 32, (t) => (shotIs(t, 5) ? { pos: AMAR.clone(), expr: t > T.knew ? "grin" : "neutral", dir: toward(AMAR, V(0.2, 11.8)), headTilt: 0.12 } : null), 2.6);
    // ---- Richie Benaud leading Australia out; Davidson at his mark; the other Australians walking out
    P(BENAUD, 33, (t) => (shotIs(t, 3) ? { pos: outWalk(t, 0, c("richie") - 0.6), expr: t > T.best ? "grin" : "smile", dir: 0.05, walk: t * 1.2 } : null), 2.6);
    P(DAVIDSON, 34, (t) => {
      if (shotIs(t, 3)) return { pos: outWalk(t, 1, c("richie") - 0.6), expr: "smile", dir: 0.05, walk: t * 1.2 + 0.4 };
      if (shotIs(t, 18)) return { pos: V(0.6, 24.6), expr: t > T.twelve ? "grin" : "stern", dir: Math.PI, mirror: true, prop: ["bowl", 0.08 + 0.04 * Math.sin(t * 6)] as Prop };
      return null;
    }, 2.6);
    const AUSSKIN = ["#f0c8a8", "#e8b894", "#eec0a0", "#f2ccb0", "#e0b090", "#eec0a0"], AUSHAIR = ["#3a2a1c", "#6a4a30", "#8a6a48", "#2a1e16", "#a07a50", "#3a2a1c"];
    for (let i = 0; i < 6; i++) {
      const o = w(AUSSKIN[i], AUSHAIR[i], i % 2 ? {} : { hat: "cap", cap: AUSCAP });
      P(o, 60 + i, (t) => (shotIs(t, 3) ? { pos: outWalk(t, i + 2, c("richie") - 0.6), expr: i % 3 ? "smile" : "grin", dir: 0.05, walk: t * 1.2 + 0.3 * i } : null), 2.0);
    }
    // ---- two Australians on the balcony at lunch
    P(AUSBLAZ, 35, (t) => (shotIs(t, 10) ? { pos: BALC.clone(), expr: "laugh", dir: PAVDIR, prop: ["clap", clapK(t, 35) * 0.3] as Prop } : null), 2.6);
    P(AUSBAT2, 36, (t) => (shotIs(t, 10) ? { pos: BALC2.clone(), expr: "grin", dir: PAVDIR, wave: 0.5 + 0.5 * Math.sin(t * 7) } : null), 2.6);
    // ---- Australia's striker and non-striker
    P(AUSBAT, 1, (t) => {
      if (!ausBat(t)) return null;
      const D = delAt(t);
      const out = D.wk && t > D.hit;
      return { pos: GUARD.clone(), expr: out ? "shock" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop, headTilt: out && t > D.hit + 0.3 ? 0.1 : 0, o: DELS.indexOf(D) % 2 ? AUSBAT2 : AUSBAT };
    }, 2.6);
    P(AUSBAT2, 2, (t) => {
      if (!ausBat(t) || shotIs(t, 7)) return null;
      const D = delAt(t); return { pos: V(-D.side * 1.3, BEND - 0.9), expr: D.wk && t > D.hit ? "shock" : "neutral", dir: Math.PI, prop: "batCarry", o: DELS.indexOf(D) % 2 ? AUSBAT : AUSBAT2 };
    }, 2.0);
    // ---- India's batsmen: one trudging off on day one, one batting again
    P(INDBAT, 3, (t) => (shotIs(t, 8) ? { pos: offWalk(t, c("day1") - 0.4), expr: "pained", dir: Math.PI, walk: t * 1.0, prop: "batCarry", headTilt: 0.16 } : null), 2.6);
    P(INDBAT2, 4, (t) => {
      if (!shotIs(t, 19)) return null;
      const k = ease(seg(t, T.batted - 0.2, T.again + 0.2));
      return { pos: GUARD.clone(), expr: k > 0.5 ? "grin" : "stern", dir: 0, prop: ["batUp", k] as Prop };
    }, 2.6);
    P(INDBAT, 5, (t) => (shotIs(t, 19) ? { pos: NONST.clone(), expr: "grin", dir: Math.PI, prop: ["clap", clapK(t, 5)] as Prop } : null), 2.0);
    // ---- Anil Kumble, by the rack of ten
    P(KUMBLE, 37, (t) => { if (!shotIs(t, 28)) return null; const yes = t > T.ten; return { pos: V(KX - 0.85, KZ + 0.3), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }, 2.6);
    // ---- the keeper, standing up to the spinner
    P(KEEPER, 48, (t) => {
      if (huddle(t)) return { pos: V(-0.4, 6.6).setY(jump(t, 48)), expr: "laugh", dir: Math.PI + 0.9, prop: ["cheer", 0.8] as Prop };
      if (close(t)) return { pos: V(0.9, 8.2), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 48)] as Prop };
      if (shotIs(t, 13) || shotIs(t, 15) || shotIs(t, 22)) return { pos: KEEP.clone(), expr: "laugh", dir: 0, prop: ["appeal", 1] as Prop };
      if (ausBat(t) && !shotIs(t, 0) && !shotIs(t, 14)) return { pos: KEEP.clone(), expr: "stern", dir: 0 };
      return null;
    }, 2.2);
    // ---- the fielders (India's)
    const FIELD: [number, number][] = [[2.8, -3.4], [-3.6, 5.2], [5.0, 6.5], [14, -1], [18, 10], [14, 24], [-10, 26], [-20, 10]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    FIELD.forEach(([x, z], i) => {
      const india = w(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: INDCAP, ...(i === 3 ? { moustache: "#17110d" } : {}) });
      P(india, 40 + i, (t) => {
        if (huddle(t) && i < 3) { const P0 = [V(-1.9, 7.0), V(2.6, 7.4), V(0.9, 9.6)][i]; return { pos: P0.setY(jump(t, 40 + i)), expr: "laugh", dir: [Math.PI - 0.6, Math.PI + 0.2, Math.PI][i], prop: ["appeal", 0.9] as Prop }; }
        if (huddle(t)) return { pos: V(x * 0.5, z * 0.5 + 4), expr: "laugh", dir: toward(V(x, z), V(0, 7.6)), walk: t * 2.4 + i };
        if (close(t)) return { pos: V(x * 0.5, z * 0.5 + 5), expr: "smile", dir: toward(V(x, z), V(0, 6)), prop: ["clap", clapK(t, i)] as Prop };
        if (!ausBat(t)) return null;
        const pos = V(x, z), dir = toward(pos, GUARD);
        if (i < 3 && (shotIs(t, 0) || shotIs(t, 12) || shotIs(t, 14) || shotIs(t, 21))) return null;     // the close fielders sit out of the batsman's-eye shots
        const D = delAt(t);
        if (D.wk && t > D.hit + 0.15 && i < 3) return { pos, expr: "yell", dir, prop: ["appeal", 1] as Prop };
        const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
        const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.6 * ease(seg(t, D.rel - 1.4, D.rel))));
        return { pos: p2, expr: "neutral", dir, walk: walking ? t * 1.2 + i * 0.3 : undefined };
      }, 1.8);
    });
    // ---- the umpires: the bowler's end (on the side away from the bowler) and square leg
    P(UMPIRE, 50, (t) => {
      if (!ausBat(t) && !shotIs(t, 19)) return null;
      const D = delAt(t), up = D.wk && t > D.hit + 0.5 && ausBat(t);
      return { pos: V(-D.side * 0.9, UMP.z), expr: "neutral", dir: Math.PI, wave: up ? clamp((t - D.hit - 0.5) / 0.3) : undefined };
    }, 2.4);
    P(UMPIRE, 51, (t) => (ausBat(t) || shotIs(t, 19) ? { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 } : null), 1.8);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
void clamp; void hrand; void eout; void T; void KEEP; void NONST; void SLIP; void UMRIGAR;
export const drReady = Promise.resolve();
