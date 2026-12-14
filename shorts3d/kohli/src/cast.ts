// The cast of THE ANSWER: Virat Kohli (walking off in New Zealand; at Vizag the guard, the drive, the bat-talk
// celebration, the hundred, the records, the walk off; a fielder in the night), Rohit Sharma (his own hundred, the
// runs), Sri Lanka's bowler and fielders and keeper, Dushmantha Chameera at third man (the drop), Kusal Mendis and
// Pavan Rathnayake (the chase), Sachin Tendulkar by the record racks, India's fielders at night, two umpires, New
// Zealand's fielders, and the two pundits of a TV studio.
// Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
// Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, STUDIO, NZ, STK, TM, DELS, bowlerAt, delAt, swingAt, runU, RUNS, nzWalk, vzWalk, GATE, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const IND_KIT = { jacket: "#2f86d6", pants: "#1d3570", boots: "#f2f2f0", collar: true, buttons: "#f08a2a" } as const;
const SL_KIT = { jacket: "#17246a", pants: "#17246a", boots: "#f2f2f0", collar: true, buttons: "#f2c230" } as const;
const NZ_KIT = { jacket: "#1e1f24", pants: "#1e1f24", boots: "#f2f2f0", collar: true, buttons: "#9adcc8" } as const;
const PADS = { pads: "#f6f2e6", gloves: "#f2eee2" };
const ind = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...IND_KIT, hat: "hair", skin, hair, ...extra });
const sl = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...SL_KIT, hat: "hair", skin, hair, ...extra });
const bat = (o: Outfit, helmet = "#1d3570"): Outfit => ({ ...o, ...PADS, hat: "helmet", cap: helmet });
const bare = (o: Outfit): Outfit => ({ ...o, hat: "hair" });
const KOHLI = ind("#b07a52", "#17110d", { beard: "#3a2a20" }), KOHLI_BAT = bat(KOHLI), KOHLI_BARE = bare(KOHLI_BAT);
const KOHLI_FIELD = ind("#b07a52", "#17110d", { beard: "#3a2a20", hat: "cap", cap: "#1d3570" });
const ROHIT = ind("#a87050", "#17110d", { beard: "#3e3026" }), ROHIT_BAT = bat(ROHIT), ROHIT_BARE = bare(ROHIT_BAT);
const SACHIN: Outfit = { jacket: "#1d2a4a", pants: "#3a3e48", boots: "#2a2420", hat: "curls", hair: "#2a2018", skin: "#a06a46", collar: true, buttons: "#c8a050" };
const UMP: Outfit = { jacket: "#e8eaf0", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#c08a60", buttons: "#d8d4c8" };
const HOST: Outfit = { jacket: "#c0353a", pants: "#1d2a4a", boots: "#1e1e22", dress: "#c0353a", hat: "hair", hair: "#17110d", skin: "#b07a52" };
const PUNDIT: Outfit = { jacket: "#4a4e5c", pants: "#2e3038", boots: "#1e1e22", hat: "hair", hair: "#3a3a3e", skin: "#a87050", moustache: "#2a201a", collar: true, buttons: "#d8d4c8" };
const SL_BOWL = sl("#8e5a3a", "#17110d"), CHAMEERA = sl("#946040", "#17110d", { hat: "cap", cap: "#17246a" });
const MENDIS = bat(sl("#9a6444", "#17110d", { beard: "#231a14" }), "#14285e"), RATH = bat(sl("#8e5a3a", "#17110d"), "#14285e");
const IND_BOWL = ind("#9a6444", "#17110d", { hat: "hair" });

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
/** the phases of the film */
const inNZ = (t: number) => t < T.people - 0.12 || inT(t, T.last - 0.12, T.with0 - 0.12);
const studio = (t: number) => inT(t, T.people - 0.12, T.last - 0.12) || inT(t, T.with0 - 0.12, T.on - 0.12) || t >= T.but - 0.12 && t < T.follow - 0.15;
const vizagDay = (t: number) => t >= T.on - 0.12 && t < T.and4 - 0.12;
const night = (t: number) => t >= T.and4 - 0.12 && !studio(t);
/** the record racks: an interlude on the outfield with only Kohli (and Sachin) about */
const racks = (t: number) => inT(t, T.his56 - 0.12, T.with2 - 0.12);
const play = (t: number) => vizagDay(t) && !racks(t);
/** where Kohli celebrates (a few strides down the pitch) */
const CEL = V(GUARD.x + 0.6, GUARD.z + 2.6);
const KX = STK.x, KZ = STK.z;
/** the partnership runs: [from the striker's end, from the bowler's end] for each run in RUNS */
const runPos = (t: number, fromStriker: boolean, x: number) => { const u = runU(t), z0 = GUARD.z, z1 = BEND - 1.0; return V(x, fromStriker ? z0 + (z1 - z0) * u : z1 + (z0 + 0.6 - z1) * u); };
const running = (t: number) => { const u = runU(t); return u > 0 && u < 1; };

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // ---- Virat Kohli
    P(KOHLI_BAT, 1, (t) => {
      if (t < T.people - 0.12) return { pos: nzWalk(t), expr: "pained", dir: Math.PI, walk: t * 1.3, prop: "batCarry", headTilt: 0.16 };
      if (!vizagDay(t) && !night(t)) return null;
      if (t < T.he1 - 0.12) return { pos: GUARD.clone(), expr: "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      if (t < T.and1 - 0.12) { const look = t > T.answered1 - 0.1; return { pos: GUARD.clone(), expr: "stern", dir: 0, prop: ["bat", look ? 0.04 * Math.max(0, Math.sin(t * 6)) : swingAt(t)] as Prop, headTilt: look ? -0.06 : 0.04 }; }
      if (t < T.fifty - 0.12) { const hit = t > DELS[0].hit + 0.25; return { pos: GUARD.clone(), expr: hit ? "grin" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop }; }
      if (t < T.and2 - 0.12) return { pos: CEL.clone(), expr: "grin", dir: 0.3, prop: "batCarry" };
      if (t < T.then1 - 0.12) {
        // the celebration: the bat up by his face, then the glove pointing at it, tapping
        const k = t < T.let - 0.1 ? 0.62 * ease(seg(t, T.celebration - 0.45, T.celebration + 0.2)) : 0.65 + 0.35 * seg(t, T.let - 0.1, T.talking + 0.5);
        return { pos: CEL.clone(), expr: t > T.bat - 0.1 ? "grin" : "yell", dir: 0.32, prop: ["batTalk", k] as Prop, headTilt: -0.05 };
      }
      if (t < T.his56 - 0.12) { const k = ease(seg(t, T.hundred - 0.25, T.hundred + 0.3)); return { pos: CEL.clone().setY(t > T.hundred + 0.3 ? jump(t, 1) * 0.8 : 0.3 * k * (1 - k) * 4), expr: t > T.hundred ? "laugh" : "yell", dir: 0.35, o: KOHLI_BARE, prop: ["batUp", k] as Prop, headTilt: -0.08 }; }
      if (t < T.his11 - 0.12) return { pos: V(KX - 0.65, KZ - 0.45), expr: "smile", dir: Math.PI - 0.15, o: KOHLI_BARE, prop: "batCarry" };
      if (t < T.and3 - 0.12) return { pos: V(KX + 1.75, KZ - 0.45), expr: t > T.most ? "grin" : "smile", dir: Math.PI + 0.25, o: KOHLI_BARE, prop: "batCarry" };
      if (t < T.with2 - 0.12) { const yes = t > T.one + 0.45; return { pos: V(KX + 1.45, KZ - 0.45), expr: yes ? "laugh" : "smile", dir: Math.PI + 0.2, o: KOHLI_BARE, prop: (yes ? ["batUp", ease(seg(t, T.one + 0.45, T.one + 0.8)) * 0.8] : "batCarry") as Prop }; }
      if (t < T.he3 - 0.12) { const u = ease(seg(t, T.with2 - 0.1, T.madeH)), p = NONST.clone().lerp(V(GUARD.x + 1.35, GUARD.z + 4.0), u); return { pos: p, expr: "laugh", dir: Math.PI - 0.3, walk: u < 1 ? t * 1.8 : undefined, prop: (u < 1 ? "batCarry" : ["clap", clapK(t, 1)]) as Prop }; }
      if (t < T.kohli2 - 0.12) return { pos: runPos(t, false, 0.95), expr: "stern", dir: Math.PI, walk: running(t) ? t * 2.4 : undefined, prop: "batCarry" };
      if (t < T.and4 - 0.12) { const p = vzWalk(t); return { pos: p, expr: "smile", dir: toward(p, GATE), walk: t * 1.3, o: KOHLI_BARE, prop: ["batUp", 0.72 + 0.08 * Math.sin(t * 3)] as Prop }; }
      if (inT(t, T.india - 0.12, T.sri3 - 0.12)) return { pos: V(3.7, 1.2), expr: "pained", dir: Math.PI + 0.6, o: KOHLI_FIELD, headTilt: 0.16 };
      return null;
    }, 2.8);
    // ---- Rohit Sharma: at the other end; his own hundred; the runs
    P(ROHIT_BAT, 2, (t) => {
      if (!vizagDay(t) || racks(t)) return null;
      if (t < T.with2 - 0.12) return { pos: NONST.clone(), expr: t > 20.6 && t < 22 ? "grin" : inT(t, T.celebration - 0.3, T.his56) ? "laugh" : "stern", dir: Math.PI, prop: (inT(t, T.hundred, T.his56) ? ["clap", clapK(t, 2)] : "batCarry") as Prop };
      if (t < T.he3 - 0.12) { const k = ease(seg(t, T.rohit - 0.3, T.rohit + 0.25)); return { pos: V(GUARD.x + 0.2, GUARD.z + 2.7).setY(t > T.madeH ? jump(t, 2) * 0.6 : 0), expr: t > T.rohit ? "laugh" : "grin", dir: 0.4, o: ROHIT_BARE, prop: ["batUp", k] as Prop, headTilt: -0.08 }; }
      if (t < T.kohli2 - 0.12) return { pos: runPos(t, true, -0.9), expr: "stern", dir: 0, walk: running(t) ? t * 2.4 : undefined, prop: (t < RUNS[0][0] - 0.05 ? ["bat", swingAt(t)] : "batCarry") as Prop };
      return null;
    }, 2.6);
    // ---- the bowler: Sri Lanka's by day (walking back to his mark, then running in), India's at night
    P(SL_BOWL, 30, (t) => {
      if (inT(t, T.against - 0.12, T.he1 - 0.12)) { const u = t - (T.against - 0.12); return { pos: V(-0.6, 26.2 + 0.85 * u), expr: "stern", dir: 0.08, walk: t * 1.2, prop: ["bowl", 0.12] as Prop }; }
      if (!(play(t) || night(t)) || inT(t, T.india - 0.12, T.sri3 - 0.12)) return null;
      const b = bowlerAt(t), D = delAt(t), o = D.who === "india" ? IND_BOWL : SL_BOWL;
      if (b) {
        const after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x -= 0.7 * after;
        const ex: Expr = t > D.hit + 0.3 ? "pained" : "stern";
        return { pos, expr: ex, dir: Math.PI - 0.15 * after, o, walk: b.running ? b.phase : undefined, prop: ["bowl", b.running ? 0 : b.arm] as Prop };
      }
      return { pos: V(-1.6, 27 + 0.6 * Math.sin(t * 0.3)), expr: "neutral", dir: Math.PI, o };
    }, 2.4);
    // ---- Dushmantha Chameera at third man: the dive, the spill
    P(CHAMEERA, 31, (t) => {
      if (!play(t) || t >= T.fifty - 0.12) return null;
      const tc = 20.55, run = ease(seg(t, tc - 0.6, tc - 0.12)), dive = t > tc - 0.12;
      if (!dive) return { pos: V(TM.x + 0.9 - 1.1 * run, TM.z - 1.0 + 1.3 * run), expr: "stern", dir: toward(TM, GUARD), walk: t > tc - 0.6 ? t * 2.6 : undefined };
      return { pos: V(TM.x - 0.25, TM.z + 0.35), expr: t > tc + 0.15 ? "shock" : "stern", dir: toward(TM, GUARD) - 0.9, fall: t < tc + 0.55, prop: (t >= tc + 0.55 ? "shrug" : null) as Prop, sit: t >= tc + 0.55 };
    }, 2.4);
    // ---- the fielders: Sri Lanka's by day, India's at night (heads down when Sri Lanka win)
    const FIELD: [number, number][] = [[3.4, -9.5], [6.0, -8.2], [14, -1], [18, 10], [14, 24], [-10, 26], [-20, 10], [-24, -12]];
    const SKIN = ["#9a6444", "#8e5a3a", "#a87050", "#8a5636", "#a06a46", "#946040", "#b07a52", "#9a6444"];
    FIELD.forEach(([x, z], i) => P(sl(SKIN[i], "#17110d"), 40 + i, (t) => {
      if (!(play(t) || night(t))) return null;
      const nightK = night(t), o = nightK ? ind(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: "#1d3570" }) : sl(SKIN[i], "#17110d", i % 3 ? {} : { hat: "cap", cap: "#1f3f94" });
      // India lost: three of them near the pitch, heads down
      if (inT(t, T.india - 0.12, T.sri3 - 0.12) && i < 3) { const P0 = [V(1.6, 5.2), V(5.3, 6.6), V(-1.2, 2.5)][i]; return { pos: P0, expr: "pained", dir: [Math.PI + 0.3, Math.PI - 0.5, 0.4][i], o, sit: i === 1, headTilt: 0.16 }; }
      const pos = V(x, z), dir = toward(pos, GUARD), D = delAt(t);
      if (nightK && t > T.with3) return { pos, expr: "pained", dir: dir + Math.PI, o, sit: i % 2 === 0, headTilt: 0.15 };
      const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
      const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
      if (inT(t, DELS[0].hit, DELS[0].hit + 1.6) && i === 3) { const k = seg(t, DELS[0].hit, DELS[0].hit + 1.6); return { pos: V(18 + 12 * k, 10 + 18 * k), expr: "stern", dir: 0.7, o, walk: t * 2.4 }; }
      return { pos: p2, expr: "neutral", dir, o, walk: walking ? t * 1.2 + i * 0.3 : undefined };
    }, 1.8));
    // ---- the keeper standing back
    P(sl("#9a6444", "#17110d", { pads: "#f6f2e6", gloves: "#e8dcc0", hat: "helmet", cap: "#14285e" }), 48, (t) => {
      if (!(play(t) || night(t)) || inT(t, T.india - 0.12, T.sri3 - 0.12)) return null;
      const D = delAt(t), crouch = t > D.rel - 0.9 && t < D.hit + 0.15, o = night(t) ? ind("#a87050", "#17110d", { pads: "#f6f2e6", gloves: "#e8dcc0", hat: "helmet", cap: "#1d3570" }) : undefined;
      return { pos: V(0.35, -12.5), expr: "stern", dir: 0, o, sit: crouch };
    }, 2.2);
    // ---- Sri Lanka's batters in the night: Mendis's big hit, then the two of them celebrating the win
    P(MENDIS, 60, (t) => {
      if (!night(t)) return null;
      if (inT(t, T.india - 0.12, T.sri3 - 0.12)) return { pos: V(0.6, 10.2).setY(jump(t, 60)), expr: "laugh", dir: Math.PI + 0.5, prop: ["batUp", 1] as Prop };
      if (inT(t, T.sri3 - 0.12, T.with3 - 0.12)) return { pos: GUARD.clone(), expr: t > DELS[2].hit ? "yell" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      return null;
    }, 2.4);
    P(RATH, 61, (t) => {
      if (!night(t)) return null;
      if (inT(t, T.india - 0.12, T.sri3 - 0.12)) return { pos: V(-0.7, 11.0).setY(jump(t, 61)), expr: "yell", dir: Math.PI - 0.3, prop: ["appeal", 1] as Prop };
      if (inT(t, T.sri3 - 0.12, T.with3 - 0.12)) return { pos: NONST.clone(), expr: t > DELS[2].hit + 0.3 ? "laugh" : "stern", dir: Math.PI, prop: "batCarry" };
      return null;
    }, 2.2);
    // ---- Sachin Tendulkar by his own rack of sixty
    P(SACHIN, 9, (t) => {
      if (!inT(t, T.and3 - 0.12, T.with2 - 0.12)) return null;
      const clap = t > T.one + 0.5;
      return { pos: V(KX - 1.45, KZ - 0.45), expr: clap ? "laugh" : "smile", dir: Math.PI - 0.25, prop: (clap ? ["clap", clapK(t, 9)] : null) as Prop };
    }, 2.4);
    // ---- the umpires
    P(UMP, 50, (t) => { if (!(play(t) || night(t))) return null; return { pos: V(0.9, BEND + 1.7), expr: "neutral", dir: Math.PI }; }, 2.2);
    P(UMP, 51, (t) => { if (!(play(t) || night(t))) return null; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 1.8);
    // ---- New Zealand's fielders, spread over their ground
    const NZF: [number, number][] = [[6, -14], [-9, -6], [18, 6], [-22, 18], [10, 30], [-4, 38], [26, 22], [-16, -20], [0.3, 33]];
    NZF.forEach(([x, z], i) => P({ ...NZ_KIT, hat: i % 2 ? "cap" : "hair", cap: "#1e1f24", skin: ["#eec0a0", "#c08a60", "#e8b894", "#8a5636"][i % 4], hair: ["#5a3a22", "#17110d", "#c8a060", "#17110d"][i % 4] }, 80 + i, (t) => {
      if (!inNZ(t)) return null;
      const pos = V(NZ.x + x, z), cheer = t < T.people && i < 3;
      return { pos, expr: cheer ? "laugh" : "neutral", dir: toward(pos, V(NZ.x, 1)), prop: (cheer ? ["appeal", 0.7 + 0.3 * Math.sin(t * 8 + i)] : null) as Prop };
    }, 1.8));
    // ---- the studio: a host and a pundit at the desk
    const loud = (t: number) => inT(t, T.question - 0.1, T.on);
    P(HOST, 70, (t) => {
      if (!studio(t)) return null;
      const turn = t > T.but - 0.12, talk = Math.floor(t * 5) % 3 !== 0;
      return { pos: new THREE.Vector3(STUDIO.x - 0.55, 0.74, 1.05), expr: turn ? (t > T.answered2 ? "shock" : "nervous") : loud(t) ? "angry" : talk && t < T.finished + 0.4 ? "talk" : "neutral", facing: 1, sit: true, look: turn ? 1 : 0, headTilt: turn ? -0.08 : 0 };
    }, 2.4);
    P(PUNDIT, 71, (t) => {
      if (!studio(t)) return null;
      const turn = t > T.but - 0.12;
      return { pos: new THREE.Vector3(STUDIO.x + 0.55, 0.74, 1.05), expr: turn ? (t > T.answered2 ? "shock" : "stern") : loud(t) ? "yell" : t > T.asked ? "talk" : "stern", facing: -1, sit: true, wave: loud(t) ? 0.5 + 0.5 * Math.sin(t * 9) : inT(t, T.virat, T.last) ? 0.6 : undefined, look: turn ? -1 : 0, headTilt: turn ? -0.08 : 0 };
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
