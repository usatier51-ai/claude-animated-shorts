// The cast of THE FINAL WITH TWO TOSSES: MS Dhoni (the toss, walking out at number five, the four, THE SIX, the
// celebration), Kumar Sangakkara (the call, the fist, keeping wicket), the match referee, Mahela Jayawardene (the
// hundred), India's batsmen (Sehwag, Tendulkar, Gambhir, Kohli, Yuvraj) and the dressing room, Sri Lanka's bowlers
// (one card that changes into Malinga, Dilshan, Perera, Kulasekara; Zaheer at dusk), the fielders, and two umpires.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, DRESS, DELS, KEEPER, CATCH, DHONI_T, SANGA_T, CROWE_T, bowlerAt, delAt, swingAt, runU, RUNS, dhoniWalk, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const IND_KIT = { jacket: "#2f86d6", pants: "#1d3570", boots: "#f2f2f0", collar: true, buttons: "#f08a2a" } as const;
const SL_KIT = { jacket: "#1f3f94", pants: "#1f3f94", boots: "#f2f2f0", collar: true, buttons: "#f2c230" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#f2eee2" };
const ind = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...IND_KIT, hat: "hair", skin, hair, ...extra });
const sl = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...SL_KIT, hat: "hair", skin, hair, ...extra });
const bat = (o: Outfit, helmet = "#1d3570"): Outfit => ({ ...o, ...PADS, hat: "helmet", cap: helmet });
const unpad = (o: Outfit): Outfit => ({ ...o, pads: undefined, gloves: undefined, hat: o.hat === "helmet" ? "hair" : o.hat });
const DHONI = ind("#a06a46", "#17110d"), DHONI_BAT = bat(DHONI);
const SANGA = sl("#9a6444", "#17110d"), SANGA_KEEP: Outfit = { ...SANGA, pads: "#f6f2e6", gloves: "#e8dcc0", hat: "helmet", cap: "#14285e" };
const CROWE: Outfit = { jacket: "#1d2a4a", pants: "#6a6e78", boots: "#1e1e22", hat: "hair", hair: "#eceae4", skin: "#eec0a0", buttons: "#c8a050", collar: false };
const UMP: Outfit = { jacket: "#e8eaf0", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#c08a60", buttons: "#d8d4c8" };
const BOWLERS: Record<string, Outfit> = {
  zak: ind("#9a6444", "#17110d", { moustache: "#17110d" }),
  malinga: sl("#8a5636", "#c8a050", { hat: "curls" }),
  dilshan: sl("#946040", "#17110d", { hat: null }),
  perera: sl("#8e5a3a", "#17110d"),
  kula: sl("#9a6444", "#17110d"),
};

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
/** the phases of the day */
const atToss = (t: number) => t < T.jaya - 0.12;
const dusk = (t: number) => inT(t, T.jaya - 0.12, T.india1 - 0.12);
const chase = (t: number) => t >= T.india1 - 0.12 && t < T.today - 0.15;
const inDress = (t: number) => inT(t, T.everyone - 0.15, T.instead - 0.1) || inT(t, T.sachin2 - 0.15, T.dhoni1 - 0.1);
/** after the six: India's players pour onto the field and gather round Dhoni */
const won = (t: number) => t >= T.six - 0.1 && (t < T.today - 0.15 || t >= T.follow - 0.2);
const POST = (t: number) => t >= T.today - 0.15 && t < T.follow - 0.2;
/** the partnership runs: [from the striker's end, from the bowler's end] for each run in RUNS */
const runPos = (t: number, fromStriker: boolean, x: number) => { const u = runU(t), z0 = GUARD.z, z1 = BEND - 1.0; return V(x, fromStriker ? z0 + (z1 - z0) * u : z1 + (z0 + 0.6 - z1) * u); };
const running = (t: number) => { const u = runU(t); return u > 0 && u < 1; };

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    const huddle = (i: number, t: number): THREE.Vector3 => {
      // run from the pavilion end to a ring round Dhoni, then jump
      const a = (i / 8) * Math.PI * 2 + 0.3, end = V(GUARD.x + Math.sin(a) * 1.5, GUARD.z + 1.0 + Math.cos(a) * 1.3), start = V(-6 + i * 2.2, -24 - (i % 3) * 3);
      const u = ease(seg(t, T.six + 0.6 + i * 0.08, T.six + 3.4 + i * 0.1));
      return start.clone().lerp(end, u);
    };
    // ---- MS Dhoni
    P(DHONI, 1, (t) => {
      if (atToss(t)) {
        const flick = (t0: number) => inT(t, t0 - 0.35, t0 + 0.45) ? ["slap", seg(t, t0 - 0.35, t0) * 0.6 + 0.2 * (1 - seg(t, t0, t0 + 0.45))] as Prop : null;
        const pr = flick(0.15) ?? flick(11.95) ?? flick(17.55) ?? (inT(t, T.tails - 0.3, T.so - 0.12) ? (["slap", 0.45] as Prop) : null);
        const ex: Expr = inT(t, T.dhoni0 - 0.2, T.so) ? (t > T.tails - 0.2 ? "talk" : "nervous") : t > T.won0 ? "smile" : inT(t, 12, 14.6) ? "neutral" : "stern";
        return { pos: DHONI_T.clone(), expr: ex, dir: toward(DHONI_T, SANGA_T) - 0.6, prop: pr, headTilt: inT(t, 0, 3.3) || inT(t, 17.5, 20.2) ? -0.12 : 0, look: t < 3.3 || inT(t, 17.5, 20.2) ? -0.6 : 0 };
      }
      if (inDress(t) && t < T.instead) { const up = seg(t, T.instead - 0.6, T.instead - 0.15); return { pos: V(DRESS.x + 2.6, 1.6, 0.45 * (1 - up)), expr: "stern", facing: -1, sit: up < 0.5, o: DHONI_BAT, prop: up >= 0.5 ? "batCarry" : null }; }
      if (inT(t, T.instead - 0.15, T.sachin2 - 0.1)) return { pos: dhoniWalk(t), expr: "stern", dir: 0, walk: t * 1.6, o: DHONI_BAT, prop: "batCarry" };
      if (inT(t, RUNS[1][0] - 1, T.gambhir2 - 0.12)) return { pos: runPos(t, false, 0.95), expr: "stern", dir: running(t) ? Math.PI : Math.PI, walk: running(t) ? t * 2.4 : undefined, o: DHONI_BAT, prop: "batCarry" };
      if (inT(t, T.gambhir2 - 0.12, T.dhoni2 - 0.12)) return { pos: NONST.clone(), expr: t > DELS[4].hit ? "pained" : "stern", dir: Math.PI, o: DHONI_BAT, prop: "batCarry" };
      if (inT(t, T.dhoni2 - 0.12, T.six - 0.1)) return { pos: GUARD.clone(), expr: t > 62.9 ? "yell" : t > DELS[5].hit && t < 58 ? "grin" : "stern", dir: 0, o: DHONI_BAT, prop: ["bat", swingAt(t)] as Prop };
      if (won(t)) { const k = ease(seg(t, T.six + 0.2, T.six + 1.0)); return { pos: GUARD.clone().add(V(0, 0.4 * k, t > T.six + 3.5 ? jump(t, 1) : 0)), expr: t > T.india2 ? "laugh" : "grin", dir: 0.5, o: DHONI_BAT, prop: ["batUp", k] as Prop }; }
      return null;
    }, 2.8);
    // ---- Kumar Sangakkara: the call, the fist; keeping wicket
    P(SANGA, 2, (t) => {
      if (atToss(t)) {
        const calling = inT(t, T.called - 0.2, T.hear + 0.3), fist = t > T.won0 - 0.1;
        return { pos: SANGA_T.clone(), expr: fist ? "laugh" : calling ? "yell" : inT(t, T.hear, T.so) ? "talk" : "neutral", dir: toward(SANGA_T, DHONI_T) + 0.6, prop: (fist ? ["cheer", ease(seg(t, T.won0 - 0.1, T.won0 + 0.25))] : calling ? ["slap", 0.3] : null) as Prop, headTilt: t < 3.3 || inT(t, 17.5, 20.2) ? -0.12 : 0, look: t < 3.3 || inT(t, 17.5, 20.2) ? 0.6 : 0 };
      }
      if (chase(t) && t > T.secondBall - 0.5) {
        const D = delAt(t), crouch = t > D.rel - 0.9 && t < D.hit + 0.15;
        if (inT(t, DELS[2].hit + 0.4, T.n31)) return { pos: KEEPER.clone(), expr: "yell", dir: 0, o: SANGA_KEEP, prop: ["appeal", 1] as Prop };
        if (won(t)) return { pos: KEEPER.clone().add(V(0.4, 1.5)), expr: "pained", dir: 0.2, o: SANGA_KEEP, sit: true };
        return { pos: KEEPER.clone(), expr: "stern", dir: 0, o: SANGA_KEEP, sit: crouch };
      }
      return null;
    }, 2.4);
    // ---- the match referee: cupping an ear, shrugging
    P(CROWE, 3, (t) => {
      if (!atToss(t)) return null;
      const lost = inT(t, T.hear - 0.3, T.so + 0.4);
      return { pos: CROWE_T.clone(), expr: lost ? (t > T.dhoni0 ? "nervous" : "shock") : "neutral", dir: 0, prop: (lost ? "shrug" : null) as Prop, headTilt: lost ? 0.12 : t < 3.3 || inT(t, 17.5, 20.2) ? -0.12 : 0, look: lost ? -1 : 0 };
    }, 2.2);
    // ---- Mahela Jayawardene: the drive, the bat raised for the hundred
    P(bat(sl("#9a6444", "#17110d"), "#14285e"), 4, (t) => {
      if (!dusk(t)) return null;
      const up = t > T.hundred - 0.2;
      return { pos: GUARD.clone(), expr: up ? "grin" : "stern", dir: 0, prop: (up ? ["batUp", ease(seg(t, T.hundred - 0.2, T.hundred + 0.35))] : ["bat", swingAt(t)]) as Prop, headTilt: up ? -0.1 : 0 };
    }, 2.6);
    // ---- the openers walking out (shot 12), Sehwag lbw, Tendulkar caught behind
    const walkOut = (t: number, x: number) => V(x, -6.6 + Math.max(0, t - T.noTeam) * 1.05);
    P(bat(ind("#a87050", "#17110d")), 5, (t) => {          // Sehwag
      if (inT(t, T.noTeam - 0.15, T.secondBall - 0.12)) return { pos: walkOut(t, 0.6), expr: "stern", dir: 0, walk: t * 1.4, prop: "batCarry" };
      if (inT(t, T.secondBall - 0.12, T.then - 0.12)) { const D = DELS[1], hit = t > D.hit; return { pos: GUARD.clone(), expr: t > T.out1 ? "dazed" : hit ? "shock" : "stern", dir: t > T.out1 + 0.3 ? Math.PI * ease(seg(t, T.out1 + 0.3, T.out1 + 0.9)) : 0, prop: (hit ? ["bat", 1] : ["bat", swingAt(t)]) as Prop }; }
      if (won(t)) { const p = huddle(1, t); return { pos: p.clone().setY(t > T.six + 3.6 ? jump(t, 5) : 0), expr: "laugh", dir: toward(p, GUARD), o: unpad(ind("#a87050", "#17110d")), walk: t < T.six + 3.5 ? t * 2.4 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 7)] as Prop }; }
      return null;
    }, 2.2);
    const SACHIN = ind("#a06a46", "#1e1610", { hat: "curls" });
    P(bat(SACHIN), 6, (t) => {                                 // Tendulkar
      if (inT(t, T.noTeam - 0.15, T.secondBall - 0.12)) return { pos: walkOut(t, 1.75), expr: "stern", dir: 0, walk: t * 1.4 + 0.5, prop: "batCarry" };
      if (inT(t, T.secondBall - 0.12, T.then - 0.12)) return { pos: NONST.clone(), expr: t > DELS[1].hit + 0.3 ? "pained" : "neutral", dir: Math.PI, prop: "batCarry" };
      if (inT(t, T.then - 0.12, T.n31 - 0.12)) {
        const D = DELS[2], hit = t > D.hit;
        if (t > T.gone + 0.2) { const s = t - (T.gone + 0.2); return { pos: GUARD.clone().add(V(0.3, -1.1 * s)), expr: "pained", dir: Math.PI, walk: t * 1.0, prop: "batCarry", headTilt: 0.14 }; }
        return { pos: GUARD.clone(), expr: hit ? "shock" : "stern", dir: 0, prop: (hit ? ["bat", 1.6] : ["bat", swingAt(t)]) as Prop };
      }
      if (inDress(t) && t > T.sachin2 - 0.2) { const idea = t > T.idea - 0.3; return { pos: V(DRESS.x - 1.9, 1.0, 0.45), expr: idea ? "grin" : "smile", facing: 1, sit: true, o: SACHIN, prop: (idea ? ["slap", 0.2] : null) as Prop, headTilt: -0.05 }; }
      if (inDress(t)) return { pos: V(DRESS.x - 1.9, 1.0, 0.45), expr: "stern", facing: 1, sit: true, o: SACHIN };
      if (won(t)) { const p = huddle(0, t); return { pos: p.clone().setY(t > T.six + 3.6 ? jump(t, 6) : 0), expr: "laugh", dir: toward(p, GUARD), o: SACHIN, walk: t < T.six + 3.5 ? t * 2.4 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 7 + 1)] as Prop }; }
      return null;
    }, 2.4);
    // ---- Gambhir: at the other end, the runs with Kohli and Dhoni, bowled for 97
    const GAMB = ind("#a87050", "#17110d");
    P(bat(GAMB), 7, (t) => {
      if (inT(t, T.then - 0.12, T.n31 - 0.12)) return { pos: NONST.clone(), expr: t > DELS[2].hit + 0.3 ? "pained" : "neutral", dir: Math.PI, prop: "batCarry" };
      if (inT(t, T.gambhir - 0.12, T.when2 - 0.12)) return { pos: runPos(t, true, -0.9), expr: "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: (t < RUNS[0][0] - 0.05 ? ["bat", 1 + 2 * eout(seg(t, RUNS[0][0] - 0.6, RUNS[0][0] - 0.15))] : "batCarry") as Prop };
      if (inT(t, T.when2 - 0.12, T.everyone - 0.12)) return { pos: NONST.clone(), expr: t > DELS[3].hit + 0.3 ? "pained" : "stern", dir: Math.PI, prop: "batCarry" };
      if (inT(t, RUNS[1][0] - 1, T.gambhir2 - 0.12)) return { pos: runPos(t, true, -0.9), expr: "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: (t < RUNS[1][0] - 0.05 ? ["bat", 1 + 2 * eout(seg(t, RUNS[1][0] - 0.6, RUNS[1][0] - 0.15))] : "batCarry") as Prop };
      if (inT(t, T.gambhir2 - 0.12, T.dhoni2 - 0.12)) { const D = DELS[4], out = t > D.hit; return { pos: GUARD.clone(), expr: out ? (t > D.hit + 0.6 ? "dazed" : "shock") : "stern", dir: out ? Math.PI * ease(seg(t, D.hit + 0.5, D.hit + 1.2)) : 0, prop: ["bat", swingAt(t)] as Prop }; }
      if (won(t)) { const p = huddle(2, t); return { pos: p.clone().setY(t > T.six + 3.6 ? jump(t, 7) : 0), expr: "yell", dir: toward(p, GUARD), o: unpad(GAMB), walk: t < T.six + 3.5 ? t * 2.4 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 6 + 2)] as Prop }; }
      return null;
    }, 2.4);
    // ---- Kohli: the runs with Gambhir, caught and bowled
    const KOHLI = ind("#b07a52", "#17110d");
    P(bat(KOHLI), 8, (t) => {
      if (inT(t, T.gambhir - 0.12, T.when2 - 0.12)) return { pos: runPos(t, false, 0.95), expr: "stern", dir: Math.PI, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (inT(t, T.when2 - 0.12, T.everyone - 0.12)) { const D = DELS[3], hit = t > D.hit + 0.3; return { pos: GUARD.clone(), expr: hit ? "shock" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop }; }
      if (won(t)) { const p = huddle(3, t); return { pos: p.clone().setY(t > T.six + 3.6 ? jump(t, 8) : 0), expr: "laugh", dir: toward(p, GUARD), o: unpad(KOHLI), walk: t < T.six + 3.5 ? t * 2.4 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 7 + 3)] as Prop }; }
      return null;
    }, 2.2);
    // ---- Yuvraj: padded up and next in... sits back down; at the other end for the finish; the hug
    const YUVI = ind("#a87050", "#17110d"), YUVI_BAT = bat(YUVI);
    P(YUVI_BAT, 9, (t) => {
      if (inDress(t) && t < T.instead) { const up = ease(seg(t, T.everyone - 0.1, T.everyone + 0.45)); return { pos: V(DRESS.x + 0.2, 1.0, 0.45 * (1 - up)), expr: t > T.yuvraj ? "stern" : "neutral", facing: 0, sit: up < 0.5, o: { ...YUVI_BAT, hat: "hair" }, prop: up >= 0.5 ? "batCarry" : null }; }
      if (inT(t, T.sachin2 - 0.15, T.dhoni1 - 0.1)) return { pos: V(DRESS.x + 0.6, 1.0, 0.45), expr: "smile", facing: -1, sit: true, o: { ...YUVI_BAT, hat: "hair" } };
      if (inT(t, T.dhoni2 - 0.12, T.six - 0.1)) return { pos: NONST.clone(), expr: t > 62.9 ? "yell" : "stern", dir: Math.PI, prop: "batCarry" };
      if (won(t)) { const k = ease(seg(t, T.six, T.six + 2.2)), p = NONST.clone().lerp(GUARD.clone().add(V(0.7, 0.6)), k); return { pos: p.clone().setY(t > T.six + 2.4 ? jump(t, 9) : 0), expr: "laugh", dir: toward(p, GUARD), walk: k < 1 ? t * 2.6 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 6 + 4)] as Prop }; }
      return null;
    }, 2.4);
    // ---- the rest of the dressing room, who pour onto the field at the end
    const MATES: Outfit[] = [ind("#9a6444", "#17110d", { hat: "wrap", cap: "#1d3570", moustache: "#17110d" }), ind("#b07a52", "#17110d"), ind("#9a6444", "#17110d", { moustache: "#17110d" }), ind("#a87050", "#1e1610")];
    const BENCH = [-3.3, -0.9, 1.6, 3.2];
    MATES.forEach((o, i) => P(o, 20 + i, (t) => {
      if (inDress(t)) { const watch = t > T.instead - 0.3 && t < T.instead + 0.5; return { pos: V(DRESS.x + BENCH[i], 1.0, 0.45), expr: watch ? "shock" : (["stern", "nervous", "neutral", "stern"] as Expr[])[i], facing: BENCH[i] < 0 ? 1 : -1, sit: true, prop: (i === 1 ? ["clap", 0.4] : null) as Prop }; }
      if (won(t)) { const p = huddle(4 + i, t); return { pos: p.clone().setY(t > T.six + 3.6 ? jump(t, 20 + i) : 0), expr: (["yell", "laugh", "grin", "laugh"] as Expr[])[i], dir: toward(p, GUARD), walk: t < T.six + 3.5 ? t * 2.4 : undefined, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 6 + i)] as Prop }; }
      return null;
    }, 2.0));
    // ---- the bowler: one card for every delivery (Zaheer at dusk; then Malinga, Dilshan, Perera, Kulasekara)
    P(BOWLERS.malinga, 30, (t) => {
      if (atToss(t) || POST(t) || inDress(t)) return null;
      const b = bowlerAt(t), D = delAt(t), o = BOWLERS[D.who];
      if (inT(t, D.hit, D.hit + 1.6) && D.kind === "return") {
        // Dilshan dives to his left for the return catch, comes up with it
        const dive = seg(t, D.hit - 0.05, D.hit + 0.25), up = t > D.hit + 0.75;
        return { pos: up ? CATCH.clone().setY(0).add(V(0.2, 0.3)) : V(-0.55 + (CATCH.x + 0.55) * dive, 18.2 - (18.2 - CATCH.z) * dive), expr: up ? "yell" : "stern", dir: Math.PI, fall: !up && dive > 0.3, o, prop: (up ? ["appeal", 1] : null) as Prop };
      }
      if (b) {
        const after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x -= 0.7 * after;
        const appeal = (D.kind === "pad" || D.kind === "edge" || D.kind === "stumps") && t > D.hit + 0.08;
        const ex: Expr = appeal ? "yell" : D.kind === "bat" && t > D.hit + 0.3 ? "pained" : "stern";
        if (appeal) return { pos, expr: ex, dir: Math.PI, o, prop: ["appeal", 1] as Prop };
        return { pos, expr: ex, dir: Math.PI - 0.15 * after, o, walk: b.running ? b.phase : undefined, prop: ["bowl", b.running ? 0 : b.arm] as Prop };
      }
      if (won(t)) return { pos: V(-1.2, 17.5), expr: "pained", dir: Math.PI, o: BOWLERS.kula, sit: true };
      return { pos: V(-1.6, 27 + 0.6 * Math.sin(t * 0.3)), expr: "neutral", dir: Math.PI, o };
    }, 2.4);
    // ---- the fielders (India's at dusk, Sri Lanka's in the chase) and the umpires
    const FIELD: [number, number][] = [[3.4, -9.5], [6.0, -8.2], [12, -2], [18, 8], [12, 22], [-10, 24], [-20, 10], [-26, -14]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    FIELD.forEach(([x, z], i) => P(sl(SKIN[i], "#17110d"), 40 + i, (t) => {
      if (atToss(t) || POST(t) || inDress(t)) return null;
      const o = dusk(t) ? ind(SKIN[i], "#17110d") : sl(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: "#1f3f94" });
      const pos = V(x, z), dir = toward(pos, GUARD), D = delAt(t);
      if (won(t)) return { pos, expr: "pained", dir: dir + Math.PI, o, sit: i % 2 === 0, headTilt: 0.15 };
      if (t > D.hit + 0.08 && t < D.hit + 1.6 && D.kind !== "bat" && i < 3) return { pos, expr: "yell", dir, o, prop: ["appeal", 1] as Prop };
      const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
      const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
      if (inT(t, DELS[5].hit, DELS[5].hit + 1.4) && i === 5) { const k = seg(t, DELS[5].hit, DELS[5].hit + 1.4); return { pos: V(-10 - 4 * k, 24 + 20 * k), expr: "stern", dir: 0.2, o, walk: t * 2.2 }; }
      if (inT(t, DELS[0].hit, DELS[0].hit + 1.5) && i === 2) { const k = seg(t, DELS[0].hit, DELS[0].hit + 1.5); return { pos: V(12 + 8 * k, -2 + 20 * k), expr: "stern", dir: 0.6, o, walk: t * 2.2 }; }
      return { pos: p2, expr: "neutral", dir, o, walk: walking ? t * 1.2 + i * 0.3 : undefined };
    }, 1.8));
    P(UMP, 50, (t) => { if (atToss(t) || POST(t) || inDress(t)) return null; const out = inT(t, T.out1 - 0.05, T.then - 0.2) || inT(t, T.gone - 0.1, T.n31); return { pos: V(0.9, BEND + 1.7), expr: out ? "stern" : "neutral", dir: Math.PI, wave: out ? 1 : undefined }; }, 2.2);
    P(UMP, 51, (t) => { if (atToss(t) || POST(t) || inDress(t)) return null; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 1.8);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
void clamp; void hrand; void clapK;
export const drReady = Promise.resolve();
