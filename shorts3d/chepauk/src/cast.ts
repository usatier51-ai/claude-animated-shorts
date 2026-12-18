// The cast of THE KING AND THE FIRST WIN: Vinoo Mankad (left-arm spin: at his mark, two deliveries, the rack of 12),
// Ghulam Ahmed (off-spin: one delivery), Vijay Hazare (India's captain: by the rack of Tests, the toss, the balcony,
// the captains at the end), Pankaj Roy and Polly Umrigar (their hundreds), Donald Carr (England's stand-in captain),
// Nigel Howard (ill, wrapped up on the pavilion terrace), England's batsmen, a telegram boy with the news, India's
// keeper and fielders, and two umpires in white coats.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, STK, KEEP, SLIP, UMP, DELS, SHOTS, PAV, BALC, HOWARD as HOWARD_P, pp, msgAt, bowlerAt, swingAt, outWalk, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
/** 1950s Test whites: long sleeves, collars; England's caps navy, India's a deep blue-green (no badges) */
const WHITES = { jacket: "#f4f2ea", pants: "#eeebe2", boots: "#f2f2f0", collar: true, buttons: "#d8d4c8" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#e8dcc0" };
const ENGCAP = "#1d2a5a", INDCAP = "#1f5a5a";
const w = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITES, hat: "hair", skin, hair, ...extra });
const MANKAD: Outfit = w("#9a6444", "#17110d", { hat: "cap", cap: INDCAP, build: "stout" });
const GHULAM: Outfit = w("#a06a46", "#17110d", { hat: "hair" });
const HAZARE: Outfit = w("#946040", "#17110d", { hat: "cap", cap: INDCAP, moustache: "#17110d" });
const HAZARE_B: Outfit = { ...HAZARE, jacket: "#1f3a5a", buttons: "#e8c45a", collar: false };
const ROY: Outfit = { ...w("#8e5a3a", "#17110d", { hat: "cap", cap: INDCAP }), ...PADS };
const UMRIGAR: Outfit = { ...w("#a87050", "#17110d", { hat: "hair", build: "stout" }), ...PADS };
const INDBAT: Outfit = { ...w("#9a6444", "#17110d", { hat: "cap", cap: INDCAP }), ...PADS };
const CARR: Outfit = w("#eec0a0", "#6a4a30", { hat: "cap", cap: ENGCAP });
const CARR_B: Outfit = { ...CARR, jacket: "#1d2a5a", buttons: "#e8c45a", collar: false };
const HOWARD: Outfit = { jacket: "#1d2a5a", pants: "#d8d0bc", boots: "#3a2a1c", hat: "hair", hair: "#8a6a48", skin: "#e8c8b0", scarf: "#e8dcc0", buttons: "#e8c45a" };
const ENGBAT: Outfit = { ...w("#f0c8a8", "#3a2a1c", { hat: "cap", cap: ENGCAP }), ...PADS };
const ENGBAT2: Outfit = { ...w("#e8b894", "#6a4a30", { hat: "cap", cap: ENGCAP }), ...PADS };
const KEEPER = w("#8e5a3a", "#17110d", { hat: "cap", cap: INDCAP, pads: "#f6f2e6", gloves: "#e8dcc0" });
const BOY: Outfit = { jacket: "#c8b48a", pants: "#c8b48a", boots: "#5a3a22", hat: "cap", cap: "#8a6a3a", skin: "#8a5636", belt: "#5a3a22", buttons: "#8a6a3a" };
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
const D1 = DELS[0], D2 = DELS[1], D3 = DELS[2];
const KX = STK.x, KZ = STK.z;
const shotIs = (t: number, i: number) => inT(t, SHOTS[i].t0, SHOTS[i].t1);
/** the shots on the field with England batting (the stoppage, Mankad's and Ghulam's deliveries) */
const engBat = (t: number) => shotIs(t, 1) || inT(t, c("but"), c("england1")) || inT(t, c("mankad"), c("england2"));
/** India's huddle when they win (the hook and the end) */
const huddle = (t: number) => shotIs(t, 2) || shotIs(t, 24);
/** the close: India on the field, clapping */
const close = (t: number) => t >= c("follow") - 0.03;
const PAVDIR = PAV.yaw;
const delNow = (t: number) => (t < 40 ? D1 : t < c("ghulam") ? D2 : D3);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const bowl = (t: number, who: string, D: typeof D1): State => {
      const b = bowlerAt(t);
      if (!b || b.who !== who) return null;
      const after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x += D.side * 0.6 * after;
      return { pos, expr: t > D.hit + 0.1 ? "yell" : "stern", dir: Math.PI + 0.15 * D.side * after, walk: b.running ? b.phase : undefined, mirror: D.side > 0, prop: (t > D.hit + 0.15 ? ["appeal", 1] : ["bowl", b.running ? 0 : b.arm]) as Prop };
    };
    // ---- Vinoo Mankad
    P(MANKAD, 30, (t) => {
      if (shotIs(t, 1)) return { pos: V(0.75, 23.2), expr: "neutral", dir: Math.PI, headTilt: 0.14 };
      if (huddle(t)) return { pos: V(0.4, 7.6).setY(jump(t, 30)), expr: "laugh", dir: Math.PI - 0.3, prop: ["cheer", 0.75 + 0.25 * Math.sin(t * 6)] as Prop };
      if (shotIs(t, 12)) return { pos: V(0.6, 24.6), expr: t > T.spin ? "grin" : "stern", dir: Math.PI, mirror: true, prop: ["bowl", 0.08 + 0.04 * Math.sin(t * 6)] as Prop };
      if (inT(t, c("n8"), c("england1"))) return bowl(t, "mankad", D1);
      if (inT(t, c("mankad"), c("ghulam"))) return bowl(t, "mankad", D2);
      if (shotIs(t, 25)) { const yes = t > T.wickets2; return { pos: V(KX - 0.85, KZ + 0.3), expr: yes ? "laugh" : "grin", dir: Math.PI - 0.2, prop: (yes ? ["cheer", 0.7 + 0.3 * Math.sin(t * 6)] : null) as Prop }; }
      if (close(t)) return { pos: V(-1.2, 9.5), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 30)] as Prop };
      if (engBat(t)) return { pos: V(-5.5, 14), expr: "neutral", dir: toward(V(-5.5, 14), GUARD) };
      return null;
    }, 2.6);
    // ---- Ghulam Ahmed
    P(GHULAM, 31, (t) => {
      if (huddle(t)) return { pos: V(1.7, 8.7).setY(jump(t, 31)), expr: "laugh", dir: Math.PI + 0.5, prop: ["appeal", 0.9] as Prop };
      if (inT(t, c("ghulam"), c("england2"))) return bowl(t, "ghulam", D3);
      if (close(t)) return { pos: V(2.2, 11), expr: "smile", dir: Math.PI - 0.3, prop: ["clap", clapK(t, 31)] as Prop };
      if (engBat(t)) return { pos: V(6.5, 18), expr: "neutral", dir: toward(V(6.5, 18), GUARD) };
      return null;
    }, 2.4);
    // ---- Vijay Hazare
    P(HAZARE, 32, (t) => {
      if (huddle(t)) return { pos: V(-1.3, 8.4).setY(jump(t, 32)), expr: "laugh", dir: Math.PI - 0.8, prop: ["cheer", 0.9] as Prop };
      if (shotIs(t, 4)) return { pos: V(KX - 0.95, KZ + 0.2), expr: t > T.twentyFour ? "pained" : "neutral", dir: Math.PI - 0.15, headTilt: t > T.tests1 ? 0.12 : 0.04 };
      if (shotIs(t, 7)) { const p = outWalk(t, 1, c("so") - 0.6); return { pos: p, expr: "smile", dir: 0.05, walk: t * 1.2 + 0.4, o: HAZARE_B }; }
      if (shotIs(t, 19)) { const k = clamp((t - T.declares + 0.2) / 0.3); return { pos: BALC.clone(), expr: t > T.declares ? "talk" : "stern", dir: PAVDIR, wave: k > 0 ? 0.5 + 0.5 * Math.sin(t * 9) : undefined }; }
      if (shotIs(t, 26)) { const a = pp(-0.85, 13.4), b = pp(0.85, 13.4); return { pos: a, expr: "laugh", dir: toward(a, b), o: HAZARE_B }; }
      if (close(t)) return { pos: V(-3.2, 12), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 32)] as Prop };
      if (engBat(t)) return { pos: V(-14, 3), expr: "neutral", dir: toward(V(-14, 3), GUARD) };
      return null;
    }, 2.6);
    // ---- Donald Carr
    P(CARR, 33, (t) => {
      if (shotIs(t, 7)) { const p = outWalk(t, 0, c("so") - 0.6); return { pos: p, expr: t > T.leads ? "grin" : "smile", dir: 0.05, walk: t * 1.2, o: CARR_B }; }
      if (shotIs(t, 26)) { const a = pp(-0.85, 13.4), b = pp(0.85, 13.4); return { pos: b, expr: "smile", dir: toward(b, a), o: CARR_B, prop: ["clap", clapK(t, 33)] as Prop }; }
      return null;
    }, 2.6);
    // ---- Nigel Howard, ill, wrapped up on the terrace
    P(HOWARD, 34, (t) => (shotIs(t, 6) ? { pos: HOWARD_P.clone(), expr: "pained", dir: PAVDIR, sit: true, headTilt: 0.1 + 0.03 * Math.sin(t * 1.3) } : null), 2.6);
    // ---- the telegram boy
    P(BOY, 35, (t) => {
      if (!shotIs(t, 8)) return null;
      const p = msgAt(t), q = msgAt(t + 0.05);
      return { pos: p, expr: "stern", dir: toward(p, q), walk: t * 2.6, prop: "envelope" };
    }, 2.4);
    // ---- England's striker and non-striker
    P(ENGBAT, 1, (t) => {
      if (shotIs(t, 1)) return { pos: GUARD.clone(), expr: "neutral", dir: 0, prop: ["bat", 0] as Prop, headTilt: 0.14 };
      if (!inT(t, c("n8"), c("england1")) && !inT(t, c("mankad"), c("england2"))) return null;
      const D = delNow(t);
      return { pos: GUARD.clone(), expr: t > D.hit ? "shock" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop, headTilt: t > D.hit + 0.3 ? 0.1 : 0, o: t > c("ghulam") ? ENGBAT2 : ENGBAT };
    }, 2.6);
    P(ENGBAT2, 2, (t) => {
      if (shotIs(t, 1)) return { pos: V(-1.3, BEND - 0.9), expr: "neutral", dir: Math.PI, prop: "batCarry", headTilt: 0.14 };
      if (!engBat(t) || shotIs(t, 12)) return null;
      const D = delNow(t); return { pos: V(-D.side * 1.3, BEND - 0.9), expr: t > D.hit ? "shock" : "neutral", dir: Math.PI, prop: "batCarry", o: t > c("ghulam") ? ENGBAT : ENGBAT2 };
    }, 2.0);
    // ---- India's batsmen: Roy and his partner walking out, Roy's hundred, Umrigar's hundred
    P(ROY, 3, (t) => {
      if (shotIs(t, 16)) { const p = outWalk(t, 0, c("then2") - 1.2); return { pos: p, expr: "stern", dir: 0.05, walk: t * 1.2, prop: "batCarry" }; }
      if (shotIs(t, 17)) { const k = ease(seg(t, T.pankaj - 0.2, T.hundred1)); return { pos: GUARD.clone(), expr: k > 0.5 ? "laugh" : "grin", dir: 0, prop: ["batUp", k] as Prop }; }
      return null;
    }, 2.6);
    P(INDBAT, 4, (t) => {
      if (shotIs(t, 16)) { const p = outWalk(t, 2, c("then2") - 1.2); return { pos: p, expr: "smile", dir: 0.05, walk: t * 1.2 + 0.5, prop: "batCarry" }; }
      if (shotIs(t, 17) || shotIs(t, 18)) return { pos: NONST.clone(), expr: "grin", dir: Math.PI, prop: ["clap", clapK(t, 4)] as Prop };
      return null;
    }, 2.0);
    P(UMRIGAR, 5, (t) => {
      if (!shotIs(t, 18)) return null;
      const k = ease(seg(t, T.hundred2 - 0.4, T.n130));
      return { pos: GUARD.clone(), expr: k > 0.5 ? "laugh" : "grin", dir: 0, prop: ["batUp", k] as Prop };
    }, 2.6);
    // ---- the keeper, standing up to the spinners
    P(KEEPER, 48, (t) => {
      if (huddle(t)) return { pos: V(-0.4, 6.6).setY(jump(t, 48)), expr: "laugh", dir: Math.PI + 0.9, prop: ["cheer", 0.8] as Prop };
      if (close(t)) return { pos: V(0.9, 8.2), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 48)] as Prop };
      if (shotIs(t, 1)) return { pos: KEEP.clone(), expr: "neutral", dir: 0, headTilt: 0.14 };
      if (shotIs(t, 14)) return { pos: KEEP.clone(), expr: "laugh", dir: 0, prop: ["appeal", 1] as Prop };
      return null;
    }, 2.2);
    // ---- the fielders (India's); two leap in the huddle
    const FIELD: [number, number][] = [[2.8, -3.4], [-3.6, 5.2], [5.0, 6.5], [14, -1], [18, 10], [14, 24], [-10, 26], [-20, 10]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    FIELD.forEach(([x, z], i) => {
      const india = w(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: INDCAP, ...(i === 3 ? { moustache: "#17110d" } : {}) });
      P(india, 40 + i, (t) => {
        if (huddle(t) && i < 3) { const P0 = [V(-1.9, 7.0), V(2.6, 7.4), V(0.9, 9.6)][i]; return { pos: P0.setY(jump(t, 40 + i)), expr: "laugh", dir: [Math.PI - 0.6, Math.PI + 0.2, Math.PI][i], prop: ["appeal", 0.9] as Prop }; }
        if (huddle(t)) return { pos: V(x * 0.5, z * 0.5 + 4), expr: "laugh", dir: toward(V(x, z), V(0, 7.6)), walk: t * 2.4 + i };
        if (close(t)) return { pos: V(x * 0.5, z * 0.5 + 5), expr: "smile", dir: toward(V(x, z), V(0, 6)), prop: ["clap", clapK(t, i)] as Prop };
        if (!engBat(t)) return null;
        const pos = V(x, z), dir = toward(pos, GUARD);
        if (shotIs(t, 1)) return { pos, expr: "neutral", dir, headTilt: 0.14 };
        if (i < 3 && (shotIs(t, 13) || shotIs(t, 21) || shotIs(t, 22))) return null;     // the close fielders sit out of the batsman's-eye shots
        const D = delNow(t);
        if (t > D.hit + 0.15 && i < 3) return { pos, expr: "yell", dir, prop: ["appeal", 1] as Prop };
        const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
        const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.6 * ease(seg(t, D.rel - 1.4, D.rel))));
        return { pos: p2, expr: "neutral", dir, walk: walking ? t * 1.2 + i * 0.3 : undefined };
      }, 1.8);
    });
    // ---- the umpires: the bowler's end (on the side away from the bowler) and square leg
    P(UMPIRE, 50, (t) => {
      if (shotIs(t, 1)) return { pos: V(-0.9, UMP.z), expr: "neutral", dir: Math.PI, headTilt: 0.14 };
      if (!engBat(t) && !shotIs(t, 17) && !shotIs(t, 18)) return null;
      const D = delNow(t), up = t > D.hit + 0.5 && engBat(t);
      return { pos: V(-D.side * 0.9, UMP.z), expr: "neutral", dir: Math.PI, wave: up ? clamp((t - D.hit - 0.5) / 0.3) : undefined };
    }, 2.4);
    P(UMPIRE, 51, (t) => (engBat(t) || shotIs(t, 17) || shotIs(t, 18) ? { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 } : null), 1.8);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
void clamp; void hrand; void eout; void T; void KEEP; void NONST; void SLIP;
export const drReady = Promise.resolve();
