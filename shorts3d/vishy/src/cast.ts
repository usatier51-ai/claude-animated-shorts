// The cast of THE CALL BACK: Gundappa Viswanath (India's captain at first slip; the call back, the walk to the umpire,
// the walk off; years later, grey, in a TV studio), Bob Taylor (England's keeper, batting: given out, recalled), Ian
// Botham (the stand, the hundred, the 13 wickets), Kapil Dev (the delivery), India's keeper and fielders in whites,
// two umpires in white coats, and a TV host.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, STUDIO, STK, KEEP, SLIP, UMP, DELS, bowlerAt, swingAt, runU, hookWalk, vishyWalk, vzWalk, GATE, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
/** Test whites: India with navy caps, England with navy caps too (no badges) */
const WHITES = { jacket: "#f4f2ea", pants: "#eeebe2", boots: "#f2f2f0", collar: true, buttons: "#d8d4c8" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#f2eee2" };
const w = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITES, hat: "hair", skin, hair, ...extra });
const VISHY = w("#9a6444", "#17110d", { hat: "curls", hair: "#17110d" });
const VISHY_OLD: Outfit = { jacket: "#2a3550", pants: "#3a3e48", boots: "#2a2420", hat: "curls", hair: "#c8c8c4", skin: "#9a6444", collar: true, buttons: "#d8d4c8" };
const TAYLOR = { ...w("#eec0a0", "#6a4a30", { hat: "cap", cap: "#1d2a5a" }), ...PADS };
const BOTHAM = { ...w("#e8b894", "#c89a52", { hat: "curls", hair: "#c89a52" }), ...PADS };
const BOTHAM_FIELD = w("#e8b894", "#c89a52", { hat: "curls", hair: "#c89a52" });
const KAPIL = w("#8e5a3a", "#17110d", { hat: "curls", moustache: "#17110d" });
const KEEPER = w("#9a6444", "#17110d", { hat: "cap", cap: "#1d2a5a", moustache: "#17110d", pads: "#f6f2e6", gloves: "#e8dcc0" });
const UMPIRE: Outfit = { jacket: "#f2f2ee", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#9a6444", buttons: "#d8d4c8" };
const HOST: Outfit = { jacket: "#c0353a", pants: "#1d2a4a", boots: "#1e1e22", dress: "#c0353a", hat: "hair", hair: "#17110d", skin: "#b07a52" };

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
const studio = (t: number) => inT(t, c("years"), c("some1"));
const ground = (t: number) => !studio(t);
/** where Botham celebrates (a few strides down the pitch) */
const CEL = V(GUARD.x + 0.6, GUARD.z + 2.6);
const KX = STK.x, KZ = STK.z;
/** the runs: [from the striker's end, from the bowler's end] */
const runPos = (t: number, fromStriker: boolean, x: number) => { const u = runU(t), z0 = GUARD.z, z1 = BEND - 1.0; return V(x, fromStriker ? z0 + (z1 - z0) * u : z1 + (z0 + 0.6 - z1) * u); };
const running = (t: number) => { const u = runU(t); return u > 0 && u < 1; };
/** shots 14 and 27: Taylor and Viswanath face to face */
const T14 = V(1.1, -10.8), S27V = V(0, 5.65), S27T = V(0, 6.95);
const HEART = (t: number) => t >= c("some2");

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // ---- Gundappa Viswanath
    P(VISHY, 1, (t) => {
      if (studio(t)) return { pos: new THREE.Vector3(STUDIO.x + 0.55, 0.74, 1.05), expr: t > T.as - 0.1 ? "smile" : t > T.regrets - 0.2 ? "smile_closed" : "talk", facing: -1, sit: true, o: VISHY_OLD, look: t > T.as ? 0 : -1, headTilt: inT(t, T.regrets - 0.2, T.regrets + 0.5) ? 0.05 * Math.sin(t * 9) : 0 };
      if (t < c("bombay")) { const callK = t > T.come - 0.25; return { pos: SLIP.clone(), expr: callK ? "talk" : "stern", dir: 0, wave: callK ? 0.55 + 0.45 * Math.sin(t * 9) : undefined }; }
      if (inT(t, c("england"), c("then"))) return { pos: V(1.6, 6.4).setY(jump(t, 1)), expr: "laugh", dir: Math.PI + 0.5, prop: ["appeal", 0.8 + 0.2 * Math.sin(t * 8)] as Prop };
      if (inT(t, c("appeal"), c("the3"))) return { pos: SLIP.clone(), expr: "yell", dir: 0, prop: ["appeal", 1] as Prop };
      if (inT(t, c("at"), c("he"))) return { pos: SLIP.clone(), expr: t > T.vis ? "stern" : "neutral", dir: 0, headTilt: t > T.vis ? -0.04 : 0 };
      if (inT(t, c("he"), c("so"))) return { pos: SLIP.clone(), expr: t > T.believed ? "smile" : "stern", dir: toward(SLIP, T14), headTilt: t > T.believed ? 0.06 * Math.sin(t * 8) : 0 };
      if (inT(t, c("so"), c("and1"))) { const p = vishyWalk(t); return { pos: p, expr: "stern", dir: 0.02, walk: t * 1.4 }; }
      if (inT(t, c("and1"), c("the4"))) return { pos: V(UMP.x + 0.15, UMP.z - 1.25), expr: t > T.withdrew ? "talk" : "neutral", dir: 0.15, prop: (t > T.withdrew ? "shrug" : null) as Prop };
      if (inT(t, c("the4"), c("taylor3"))) return { pos: V(UMP.x + 0.9, UMP.z - 1.6), expr: "smile", dir: 0.3 };
      if (inT(t, c("taylor3"), c("their"))) return { pos: SLIP.clone(), expr: "smile", dir: 0, prop: ["clap", clapK(t, 1)] as Prop };
      if (inT(t, c("vishys"), c("years"))) { const p = vzWalk(t); return { pos: p, expr: t > T.cost ? "smile_closed" : "neutral", dir: toward(p, GATE), walk: t * 1.2, headTilt: 0.08 }; }
      if (HEART(t)) return { pos: S27V.clone(), expr: "laugh", dir: Math.PI / 2 + 0.3, prop: (t > T.heart ? ["clap", clapK(t, 1)] : null) as Prop };
      return { pos: SLIP.clone(), expr: "neutral", dir: 0 };
    }, 2.8);
    // ---- Bob Taylor
    P(TAYLOR, 2, (t) => {
      if (!ground(t)) return null;
      if (t < c("indias")) return null;
      if (t < c("bombay")) { const turned = t > T.back + 0.1; return { pos: hookWalk(t), expr: turned ? "shock" : "pained", dir: turned ? 0.15 : Math.PI, walk: turned ? undefined : t * 1.3, prop: "batCarry", headTilt: turned ? 0 : 0.16 }; }
      if (t < c("then")) return null;
      if (t < c("they")) return { pos: V(0, 9.3), expr: t > T.dug ? "grin" : "stern", dir: 0, prop: "batCarry" };
      if (t < c("kapil")) return { pos: runPos(t, true, -0.9), expr: "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (t < c("appeal")) return { pos: GUARD.clone(), expr: t > DELS[0].hit + 0.2 ? "shock" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      if (t < c("at")) { const no = t > T.sure - 0.1; return { pos: GUARD.clone(), expr: t < c("but") ? "shock" : no ? "pained" : "shock", dir: 0, prop: "batCarry", headTilt: no ? 0.05 * Math.sin(t * 11) : 0 }; }
      if (inT(t, c("he"), c("so"))) return { pos: T14.clone(), expr: t > T.believed ? "relief" : "nervous", dir: toward(T14, SLIP), prop: "batCarry" };
      if (inT(t, c("taylor3"), c("their"))) return { pos: GUARD.clone(), expr: "smile", dir: 0, prop: ["bat", 0.05 * Math.max(0, Math.sin(t * 5))] as Prop };
      if (inT(t, c("their"), c("botham2"))) return { pos: runPos(t, true, -0.9), expr: "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (inT(t, c("botham2"), c("and2"))) return { pos: NONST.clone(), expr: "laugh", dir: Math.PI, prop: ["clap", clapK(t, 2)] as Prop };
      if (HEART(t)) return { pos: S27T.clone(), expr: "laugh", dir: Math.PI / 2 - 0.3, prop: (t > T.heart - 0.2 ? ["cheer", 0.6 + 0.3 * Math.sin(t * 3)] : "batCarry") as Prop };
      return null;
    }, 2.6);
    // ---- Ian Botham
    P(BOTHAM, 3, (t) => {
      if (!ground(t)) return null;
      if (inT(t, c("then"), c("they"))) return { pos: V(0, 10.7), expr: t > T.botham ? "grin" : "stern", dir: Math.PI, prop: "batCarry" };
      if (inT(t, c("they"), c("kapil"))) return { pos: runPos(t, false, 0.95), expr: "stern", dir: Math.PI, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (inT(t, c("kapil"), c("the3"))) return { pos: NONST.clone(), expr: inT(t, c("appeal"), c("the3")) ? "shock" : "stern", dir: Math.PI, prop: "batCarry" };
      if (inT(t, c("their"), c("botham2"))) return { pos: runPos(t, false, 0.95), expr: "stern", dir: Math.PI, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (inT(t, c("botham2"), c("and2"))) { const k = ease(seg(t, T.n114 - 0.3, T.n114 + 0.25)); return { pos: CEL.clone().setY(t > T.n114 + 0.3 ? jump(t, 3) * 0.7 : 0), expr: t > T.n114 ? "laugh" : "grin", dir: 0.35, prop: ["batUp", k] as Prop, headTilt: -0.08 }; }
      if (inT(t, c("and2"), c("england2"))) { const yes = t > T.wickets1; return { pos: V(KX - 0.75, KZ - 0.45), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, o: BOTHAM_FIELD, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }
      return null;
    }, 2.6);
    // ---- Kapil Dev: running in, the delivery; celebrating 58 for 5; the appeal
    P(KAPIL, 30, (t) => {
      if (!ground(t)) return null;
      if (inT(t, c("england"), c("then"))) return { pos: V(0.4, 7.4).setY(jump(t, 30)), expr: "yell", dir: Math.PI - 0.4, prop: ["appeal", 1] as Prop };
      const b = bowlerAt(t);
      if (b && t < c("the4")) { const after = t > DELS[0].rel ? ease(seg(t, DELS[0].rel, DELS[0].rel + 1.2)) : 0, pos = b.pos.clone(); pos.x -= 0.7 * after;
        return { pos, expr: t > DELS[0].hit + 0.3 ? "yell" : "stern", dir: Math.PI - 0.15 * after, walk: b.running ? b.phase : undefined, prop: (t > T.appeal - 0.1 ? ["appeal", 1] : ["bowl", b.running ? 0 : b.arm]) as Prop }; }
      return { pos: V(-1.6, 27 + 0.6 * Math.sin(t * 0.3)), expr: "neutral", dir: Math.PI };
    }, 2.4);
    // ---- India's keeper (standing back): the crouch, the catch, the appeal
    P(KEEPER, 48, (t) => {
      if (!ground(t)) return null;
      if (inT(t, c("england"), c("then"))) return { pos: V(-0.5, 6.9).setY(jump(t, 48)), expr: "laugh", dir: Math.PI + 0.9, prop: ["cheer", 0.8] as Prop };
      const D = DELS[0], crouch = inT(t, D.rel - 0.9, D.hit + 0.6) || inT(t, c("taylor3"), c("their"));
      if (inT(t, D.hit + 0.6, c("the3"))) return { pos: KEEP.clone(), expr: "yell", dir: 0, prop: ["appeal", 1] as Prop };
      return { pos: KEEP.clone(), expr: "stern", dir: 0, sit: crouch };
    }, 2.2);
    // ---- India's fielders in whites (three of them leap at 58 for 5)
    const FIELD: [number, number][] = [[3.4, -9.5], [9.0, -6.0], [14, -1], [18, 10], [14, 24], [-10, 26], [-20, 10], [-24, -12]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    FIELD.forEach(([x, z], i) => P(w(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: "#1d2a5a" }), 40 + i, (t) => {
      if (!ground(t)) return null;
      if (inT(t, c("england"), c("then")) && i < 2) { const P0 = [V(-1.0, 8.2), V(2.4, 8.0)][i]; return { pos: P0.setY(jump(t, 40 + i)), expr: "laugh", dir: [Math.PI - 0.6, Math.PI + 0.2][i], prop: ["appeal", 0.9] as Prop }; }
      if (inT(t, c("appeal"), c("the3")) && i < 2) return { pos: V(x, z), expr: "yell", dir: toward(V(x, z), GUARD), prop: ["appeal", 1] as Prop };
      if (HEART(t) || inT(t, c("vishys"), c("years"))) return { pos: V(x, z), expr: "smile", dir: toward(V(x, z), V(0, 6)), prop: ["clap", clapK(t, i)] as Prop };
      const pos = V(x, z), dir = toward(pos, GUARD), D = DELS[0];
      const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
      const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
      return { pos: p2, expr: "neutral", dir, walk: walking ? t * 1.2 + i * 0.3 : undefined };
    }, 1.8));
    // ---- the umpires: the bowler's end (the finger, then the decision reversed) and square leg
    P(UMPIRE, 50, (t) => {
      if (!ground(t)) return null;
      if (t < c("indias")) return { pos: UMP.clone(), expr: t > T.out0 - 0.1 ? "stern" : "neutral", dir: Math.PI, wave: t > T.out0 - 0.25 ? clamp((t - (T.out0 - 0.25)) / 0.3) : undefined };
      if (inT(t, c("the3"), c("but"))) return { pos: UMP.clone(), expr: "stern", dir: Math.PI, wave: t > T.finger - 0.15 ? clamp((t - (T.finger - 0.15)) / 0.3) : undefined };
      if (inT(t, c("and1"), c("the4"))) return { pos: UMP.clone(), expr: t > T.appeal2 ? "nervous" : "neutral", dir: Math.PI - 0.5 };
      if (inT(t, c("the4"), c("taylor3"))) return { pos: UMP.clone(), expr: t > T.reversed - 0.1 ? "smile" : "neutral", dir: Math.PI, prop: (t > T.reversed - 0.1 ? "shrug" : null) as Prop };
      return { pos: UMP.clone(), expr: "neutral", dir: Math.PI };
    }, 2.4);
    P(UMPIRE, 51, (t) => { if (!ground(t)) return null; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 1.8);
    // ---- the studio: a host beside old Viswanath
    P(HOST, 70, (t) => {
      if (!studio(t)) return null;
      return { pos: new THREE.Vector3(STUDIO.x - 0.55, 0.74, 1.05), expr: t > T.as ? "smile" : "neutral", facing: 1, sit: true, look: 1 };
    }, 2.4);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
void clamp; void hrand; void eout; void T;
export const drReady = Promise.resolve();
