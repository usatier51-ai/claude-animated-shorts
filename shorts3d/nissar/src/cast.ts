// The cast of NINE DAYS: Percy Holmes and Herbert Sutcliffe (the Yorkshire openers: walking out at Lord's, the 555
// at Leyton, both bowled by Nissar), Mohammad Nissar (India's fast bowler: the new ball, the two deliveries, the
// celebrations, the five-wicket rack, the walk off), Frank Woolley (run out) and his partner, Douglas Jardine
// (England's captain, digging in), India's keeper and fielders (Essex's at Leyton), a fielder who throws, and two
// umpires in white coats.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, STK, KEEP, UMP, DELS, RO, bowlerAt, swingAt, runU, hookWalk, outWalk, vzWalk, woolleyAt, partnerAt, moodAt, GATE, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
/** 1930s Test whites: long sleeves, collars; England's caps navy, India's a deep blue-green (no badges) */
const WHITES = { jacket: "#f4f2ea", pants: "#eeebe2", boots: "#f2f2f0", collar: true, buttons: "#d8d4c8" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#e8dcc0" };
const ENGCAP = "#1d2a5a", INDCAP = "#1f5a5a", ESSCAP = "#2a3a8a";
const w = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITES, hat: "hair", skin, hair, ...extra });
const HOLMES = { ...w("#eec0a0", "#6a4a30", { hat: "cap", cap: ENGCAP, moustache: "#6a4a30" }), ...PADS };
const SUTCLIFFE = { ...w("#f0c8a8", "#141010", { hat: "hair" }), ...PADS };
const NISSAR: Outfit = w("#a06a46", "#17110d", { hat: "cap", cap: INDCAP, build: "stout" });
const NISSAR_HAT: Outfit = w("#a06a46", "#17110d", { hat: "hair", build: "stout" });
const WOOLLEY = { ...w("#eec0a0", "#8a6a48", { hat: "cap", cap: ENGCAP }), ...PADS };
const PARTNER = { ...w("#e8b894", "#3a2a1c", { hat: "cap", cap: ENGCAP }), ...PADS };
const JARDINE = { ...w("#f0c8a8", "#3a2a1c", { hat: "cap", cap: "#7a2a4a" }), ...PADS };
const KEEPER = w("#9a6444", "#17110d", { hat: "cap", cap: INDCAP, pads: "#f6f2e6", gloves: "#e8dcc0" });
const ESS_KEEPER = w("#eec0a0", "#6a4a30", { hat: "cap", cap: ESSCAP, pads: "#f6f2e6", gloves: "#e8dcc0" });
const UMPIRE: Outfit = { jacket: "#f2f2ee", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#eec0a0", buttons: "#d8d4c8" };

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
/** the phases of the film */
const ley = (t: number) => moodAt(t) === "leyton";
const D1 = DELS[0], D2 = DELS[1];
const KX = STK.x, KZ = STK.z;
/** the runs at Leyton: [from the striker's end, from the bowler's end] */
const runPos = (t: number, fromStriker: boolean, x: number) => { const u = runU(t), z0 = GUARD.z, z1 = BEND - 1.0; return V(x, fromStriker ? z0 + (z1 - z0) * u : z1 + (z0 + 0.6 - z1) * u); };
const running = (t: number) => { const u = runU(t); return u > 0 && u < 1; };
/** India at Lord's: from the walk out (shot 6) to the end of the run out (shot 15), and the close */
const lordsField = (t: number) => (inT(t, c("india1"), c("england")) || t >= c("follow") - 0.03);
/** the walk off after a dismissal: from the crease toward the pavilion */
const walkOff = (t: number, t0: number) => { const d = GATE.clone().sub(GUARD).setY(0).normalize(); return GUARD.clone().addScaledVector(d, 1.0 * Math.max(0, t - t0)); };

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // ---- Herbert Sutcliffe
    P(SUTCLIFFE, 1, (t) => {
      if (t < c("june")) return { pos: hookWalk(t, 0.75), expr: "grin", dir: 0.05, walk: t * 1.3, prop: "batCarry" };
      if (inT(t, c("yorkshire"), c("put"))) return { pos: V(0, 10.7), expr: t > T.sutcliffe ? "grin" : "stern", dir: Math.PI, prop: "batCarry" };
      if (ley(t)) return running(t) || inT(t, c("put"), c("a")) || inT(t, c("against"), c("runs2")) ? { pos: runPos(t, false, 0.95), expr: t > T.n555 ? "laugh" : "stern", dir: Math.PI, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" } : null;
      if (inT(t, c("india1"), D1.hit)) return { pos: GUARD.clone(), expr: "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      if (inT(t, D1.hit, c("indias"))) return { pos: GUARD.clone(), expr: "shock", dir: 0, prop: ["bat", swingAt(t)] as Prop, headTilt: 0.1 };
      if (inT(t, c("indias"), c("holmes2"))) { const p = walkOff(t, c("indias") + 0.2); return { pos: p, expr: "pained", dir: toward(p, GATE), walk: t * 1.2, prop: "batCarry", headTilt: 0.14 }; }
      return null;
    }, 2.6);
    // ---- Percy Holmes
    P(HOLMES, 2, (t) => {
      if (t < c("june")) return { pos: hookWalk(t, -0.75), expr: "smile", dir: -0.05, walk: t * 1.3 + 0.5, prop: "batCarry" };
      if (inT(t, c("yorkshire"), c("put"))) return { pos: V(0, 9.3), expr: t > T.holmes ? "grin" : "stern", dir: 0, prop: "batCarry" };
      if (ley(t)) return running(t) || inT(t, c("put"), c("a")) || inT(t, c("against"), c("runs2")) ? { pos: runPos(t, true, -0.9), expr: t > T.n555 ? "laugh" : "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" } : null;
      if (inT(t, c("india1"), c("holmes2"))) return { pos: NONST.clone(), expr: inT(t, D1.hit, c("holmes2")) ? "shock" : "stern", dir: Math.PI, prop: "batCarry" };
      if (inT(t, c("holmes2"), D2.hit)) return { pos: GUARD.clone(), expr: "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      if (inT(t, D2.hit, c("then"))) return { pos: GUARD.clone(), expr: "shock", dir: 0, prop: ["bat", swingAt(t)] as Prop, headTilt: 0.1 };
      return null;
    }, 2.6);
    // ---- Frank Woolley and his partner: the run out
    P(WOOLLEY, 3, (t) => {
      if (!inT(t, c("then"), c("england"))) return null;
      const p = woolleyAt(t), go = t > RO.go && t < RO.hit + 0.2;
      return { pos: p, expr: t > RO.hit ? "pained" : go ? "stern" : "neutral", dir: 0, walk: go ? t * 2.4 : undefined, prop: "batCarry", headTilt: t > RO.hit + 0.2 ? 0.14 : 0 };
    }, 2.4);
    P(PARTNER, 4, (t) => {
      if (!inT(t, c("then"), c("england"))) return null;
      const p = partnerAt(t), go = t > RO.go + 0.1 && t < RO.hit + 0.1;
      return { pos: p, expr: t > RO.hit ? "shock" : "stern", dir: Math.PI, walk: go ? t * 2.4 : undefined, prop: "batCarry" };
    }, 2.0);
    // ---- Douglas Jardine
    P(JARDINE, 5, (t) => {
      if (!inT(t, c("englands"), c("and"))) return null;
      return { pos: GUARD.clone(), expr: t > T.dug ? "stern" : "neutral", dir: 0, prop: ["bat", 0.06 * Math.max(0, Math.sin(t * 5))] as Prop, look: -1 };
    }, 2.8);
    // ---- Mohammad Nissar
    P(NISSAR, 30, (t) => {
      if (ley(t)) return null;
      if (t < c("june")) return { pos: V(-1.6, 27), expr: "neutral", dir: Math.PI };
      if (inT(t, c("to"), c("india1"))) return { pos: outWalk(t, 0), expr: "grin", dir: 0.05, walk: t * 1.2 };
      if (inT(t, c("india1"), c("sutc2"))) {
        const shine = t > T.ball - 0.1;
        return { pos: V(-0.55, 25.6), expr: t > T.nissar ? "grin" : "stern", dir: Math.PI, prop: (shine ? ["bowl", 0.08 + 0.04 * Math.sin(t * 6)] : null) as Prop };
      }
      if (inT(t, c("indias"), c("holmes2"))) return { pos: V(0.4, 7.4).setY(jump(t, 30)), expr: "yell", dir: Math.PI - 0.4, prop: ["appeal", 1] as Prop };
      if (inT(t, c("then"), c("england"))) return { pos: V(-2.2, 22.5), expr: t > RO.hit ? "laugh" : "stern", dir: Math.PI - 0.3, prop: (t > RO.hit ? ["appeal", 1] : null) as Prop };
      if (inT(t, c("nissar2"), c("theFirst"))) { const yes = t > T.wickets; return { pos: V(KX - 0.75, KZ + 0.3), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }
      if (inT(t, c("theFirst"), c("englands"))) { const k = ease(seg(t, T.theFirst + 0.1, T.haul + 0.2)); return { pos: V(-0.6, 8.4), expr: t > T.haul ? "laugh" : "grin", dir: Math.PI - 0.25, o: k > 0.3 ? NISSAR_HAT : NISSAR, prop: ["cheer", 0.4 + 0.6 * k] as Prop }; }
      if (inT(t, c("but"), c("against"))) { const p = vzWalk(t); return { pos: p, expr: "smile_closed", dir: toward(p, GATE), walk: t * 1.2, headTilt: 0.06 }; }
      const b = bowlerAt(t);
      if (b && inT(t, c("sutc2"), c("then"))) {
        const D = t < 27.6 ? D1 : D2, after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x -= 0.7 * after;
        return { pos, expr: t > D.hit + 0.1 ? "yell" : "stern", dir: Math.PI - 0.15 * after, walk: b.running ? b.phase : undefined, prop: (t > D.hit + 0.15 ? ["appeal", 1] : ["bowl", b.running ? 0 : b.arm]) as Prop };
      }
      if (t >= c("follow") - 0.03) return { pos: V(-1.2, 9.5), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 30)] as Prop };
      if (lordsField(t)) return { pos: V(-1.6, 27 + 0.6 * Math.sin(t * 0.3)), expr: "neutral", dir: Math.PI };
      return null;
    }, 2.6);
    // ---- the keeper (standing back): India's at Lord's, Essex's at Leyton
    P(KEEPER, 48, (t) => {
      if (t < c("june")) return { pos: KEEP.clone(), expr: "neutral", dir: 0 };
      if (ley(t)) return { pos: KEEP.clone(), expr: "neutral", dir: 0, o: ESS_KEEPER };
      if (inT(t, c("to"), c("india1"))) return { pos: outWalk(t, 1), expr: "smile", dir: 0.05, walk: t * 1.2 + 0.3 };
      if (inT(t, c("indias"), c("holmes2"))) return { pos: V(-0.5, 6.9).setY(jump(t, 48)), expr: "laugh", dir: Math.PI + 0.9, prop: ["cheer", 0.8] as Prop };
      if (inT(t, D2.hit + 0.2, c("then"))) return { pos: KEEP.clone(), expr: "laugh", dir: 0, prop: ["appeal", 1] as Prop };
      if (lordsField(t)) { const D = t < 27.6 ? D1 : D2, crouch = inT(t, D.rel - 0.9, D.hit + 0.4); return { pos: KEEP.clone(), expr: "stern", dir: 0, sit: crouch }; }
      return null;
    }, 2.2);
    // ---- the fielders (India's at Lord's, Essex's at Leyton); two leap with Nissar at the first wicket
    const FIELD: [number, number][] = [[3.4, -9.5], [5.2, -8.4], [14, -1], [18, 10], [14, 24], [-10, 26], [-20, 10], [-24, -12]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    const PALE = ["#eec0a0", "#e8b894", "#f0c8a8", "#e4b490", "#eec0a0", "#f2ccb0", "#e8b894", "#f0c8a8"];
    FIELD.forEach(([x, z], i) => {
      const india = w(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: INDCAP, ...(i === 3 ? { moustache: "#17110d" } : {}) });
      const essex = w(PALE[i], i % 2 ? "#6a4a30" : "#3a2a1c", i % 3 ? {} : { hat: "cap", cap: ESSCAP });
      P(india, 40 + i, (t) => {
        if (t < c("june")) return { pos: V(x, z), expr: "neutral", dir: toward(V(x, z), V(0, 6)), prop: ["clap", clapK(t, i)] as Prop };
        if (ley(t)) return { pos: V(x, z), expr: "neutral", dir: toward(V(x, z), GUARD), o: essex };
        if (inT(t, c("to"), c("india1"))) return { pos: outWalk(t, 2 + Math.min(i, 6)), expr: i % 2 ? "smile" : "grin", dir: 0.05, walk: t * 1.2 + i * 0.27 };
        if (inT(t, c("indias"), c("holmes2")) && i < 2) { const P0 = [V(-1.0, 8.2), V(2.4, 8.0)][i]; return { pos: P0.setY(jump(t, 40 + i)), expr: "laugh", dir: [Math.PI - 0.6, Math.PI + 0.2][i], prop: ["appeal", 0.9] as Prop }; }
        if (inT(t, D2.hit + 0.15, c("then")) && i < 2) return { pos: V(x, z), expr: "yell", dir: toward(V(x, z), GUARD), prop: ["appeal", 1] as Prop };
        if (!lordsField(t)) return null;
        if (t >= c("follow") - 0.03) return { pos: V(x * 0.5, z * 0.5 + 5), expr: "smile", dir: toward(V(x, z), V(0, 6)), prop: ["clap", clapK(t, i)] as Prop };
        const pos = V(x, z), dir = toward(pos, GUARD), D = t < 27.6 ? D1 : D2;
        const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
        const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
        return { pos: p2, expr: "neutral", dir, walk: walking ? t * 1.2 + i * 0.3 : undefined };
      }, 1.8);
    });
    // ---- the fielder at cover who runs Woolley out
    P(w("#a87050", "#17110d", { hat: "cap", cap: INDCAP }), 60, (t) => {
      if (!inT(t, c("then"), c("england"))) return null;
      const p = V(RO.from.x + 0.25, RO.from.z - 0.3 - 1.2 * ease(seg(t, RO.go, RO.thr - 0.1)) + 1.2);
      const arm = t < RO.thr - 0.25 ? 0 : clamp((t - (RO.thr - 0.25)) / 0.5);
      return { pos: p, expr: t > RO.hit ? "laugh" : "stern", dir: toward(p, V(0, BEND)), walk: t > RO.go && t < RO.thr - 0.25 ? t * 2.2 : undefined, prop: (t > RO.hit + 0.15 ? ["appeal", 1] : ["bowl", arm]) as Prop };
    }, 2.0);
    // ---- the umpires: the bowler's end and square leg
    P(UMPIRE, 50, (t) => {
      if (inT(t, c("then"), c("england"))) return { pos: V(UMP.x + 1.4, UMP.z + 0.6), expr: "stern", dir: Math.PI - 0.6, wave: t > RO.hit + 0.35 ? clamp((t - RO.hit - 0.35) / 0.3) : undefined };
      return { pos: UMP.clone(), expr: "neutral", dir: Math.PI };
    }, 2.4);
    P(UMPIRE, 51, (t) => { void t; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 1.8);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
void clamp; void hrand; void eout; void T; void KEEP;
export const drReady = Promise.resolve();
