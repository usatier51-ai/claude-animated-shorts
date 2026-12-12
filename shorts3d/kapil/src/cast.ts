// The cast of THE INNINGS NOBODY CAN WATCH: Kapil Dev (batting, in the shower, hurrying out, raising his bat, on the
// Lord's balcony with the trophy), Syed Kirmani, India's other batsmen and players (the openers, the procession back to
// the pavilion, the partner who is bowled, the frozen dressing room, the celebrations), Zimbabwe's bowler, keeper and
// fielders, and the two umpires. Lit cards (cardShade, NOINK, yaw-only billboards) with hidden sun-facing twins on
// layer 6 that cast their shadows. Each person has a heading (dir): from behind they are drawn from the back.
import { buildHandProp, is3d } from "./lib/props3d";
import { hop as fxHop, sinceChange } from "./lib/fx";
import * as THREE from "three";
import { HAND, Pen, bodyFront, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, GUARD, NONST, BEND, SHW, DRESS, LORDS, CHART, DELS, bowlerAt, delAt, swingAt, kapilWalk, procAt, kirmaniWalk, kapilMeet, runU, RUN0, inT, seg, ease, eout, clamp, hrand, type DrPose } from "./story";
import { stepsY, type World } from "./world";

const SU = 0.00216, SHADOW_LAYER = 6;
const WHITE = { jacket: "#f6f3ea", pants: "#efeadc", boots: "#ece6d6", collar: true } as const;
const PADS = { pads: "#f6f2e6", gloves: "#f2eee2" };
const india = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITE, hat: "cap", cap: "#1f2f6a", skin, hair, ...extra });
const unpad = (o: Outfit): Outfit => ({ ...o, pads: undefined, gloves: undefined });
const KAPIL: Outfit = { ...WHITE, hat: "curls", hair: "#17110d", moustache: "#17110d", skin: "#a26a48", ...PADS };
const KAPIL_F = unpad(KAPIL);
const KAPIL_SHOWER: Outfit = { jacket: "#a26a48", stripes: "#a26a48", pants: "#a26a48", boots: "#a26a48", hat: "curls", hair: "#17110d", moustache: "#17110d", skin: "#a26a48" };
const KIRMANI: Outfit = { ...WHITE, hat: null, moustache: "#1a120c", skin: "#93603e", ...PADS, gloves: "#e8dcc0" };
const ZIM = (skin: string, hair: string, extra: Partial<Outfit> = {}): Outfit => ({ ...WHITE, hat: "cap", cap: "#2f5a3c", skin, hair, ...extra });
const UMP: Outfit = { jacket: "#f8f6f0", pants: "#2e2e34", boots: "#1e1e22", hat: "akubra", cap: "#f0ece0", skin: "#eec0a0", buttons: "#d8d4c8" };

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

/** dir: the way the person faces (yaw; 0 = +z). With dir the screen-facing side and the back view follow the camera.
 *  foam / trophy switch on the 3D extras hung on the person (shampoo foam on the head, the World Cup held high) */
type State = { pos: THREE.Vector3; expr: Expr; dir?: number; fall?: boolean; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit; walk?: number; foam?: boolean; trophy?: boolean } | null;
class Person {
  card: Card;
  group = new THREE.Group();
  extras: Record<string, THREE.Object3D> = {};
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State, k = 2.2) { this.card = new Card(600, 1000, k, bodyGeo()); this.group.add(this.card.mesh, this.card.shadow); }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3) {
    const s = this.fn(t);
    this.group.visible = !!s && (s.scale ?? 1) > 0.02;
    if (!s || !this.group.visible) return;
    this.group.position.copy(s.pos); this.group.scale.setScalar(s.scale ?? 1);
    { const hp = fxHop(sinceChange(this.fn as any, t, s.expr), this.seed, t); this.group.position.y += hp.y * (s.scale ?? 1); this.group.scale.y *= hp.sq; }
    const c = cam.position.clone().sub(s.pos);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    for (const k in this.extras) { const e = this.extras[k]; e.visible = !!(s as any)[k]; if (e.visible) e.rotation.y = Math.atan2(c.x, c.z); }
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
    const key = `${o === this.o ? 0 : JSON.stringify(o).length + (o.hat ?? "") + o.jacket}|${walk}|${s.expr}|${facing}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${Math.round((s.headTilt ?? 0) * 50)}|${s.fall ? 1 : 0}|${back ? 1 : 0}`;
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
/** who is in the middle: India batting (Zimbabwe in the field) */
const indiaBatting = (t: number) => t < 22.4 || inT(t, 25.0, 41.0) || inT(t, T.one75 - 0.15, T.sixteen) || t >= T.so2 - 0.15;
/** the celebration in the middle after the last Zimbabwe wicket */
const celebrating = (t: number) => inT(t, T.india2 - 0.12, T.week - 0.15);
const onLords = (t: number) => inT(t, T.week - 0.15, T.but - 0.12);
const inDressing = (t: number) => inT(t, T.inThe - 0.2, T.one75 - 0.1);
/** Kirmani's walk out to the middle (shot 15) and the one run (shot 16): from the far end down to the striker's end */

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  world: World | null = null;
  constructor() {
    const P = (o: Outfit, seed: number, fn: (t: number) => State, k = 2.2) => { const p = new Person(o, seed, fn, k); this.people.push(p); return p; };
    // ---- Kapil Dev
    const kapil = P(KAPIL, 1, (t) => {
      // the hook: at the crease, the six into the trees
      if (t < T.nobody - 0.1) return { pos: GUARD.clone(), expr: t > DELS[0].hit + 0.05 ? "grin" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      // in the shower, then a knock: 17 for 5
      if (inT(t, T.captain - 0.2, T.rushed - 0.1)) {
        const startled = t > T.shower - 0.12;
        return { pos: V(SHW, -0.12), expr: startled ? "shock" : "relief", facing: startled ? -1 : 0, o: KAPIL_SHOWER, foam: true, headTilt: startled ? 0 : -0.1 };
      }
      // rushed out: down the steps and through the gate, still pulling his gloves on
      if (inT(t, T.rushed - 0.2, T.so - 0.12)) { const p = kapilWalk(t); p.y = stepsY(p.z); return { pos: p, expr: t > T.noTime ? "stern" : "nervous", dir: 0, walk: t * 1.7, prop: "batCarry" }; }
      // batting: the drive for four, the six
      if (inT(t, T.so - 0.12, 30.2)) return { pos: GUARD.clone(), expr: t > 28.5 ? "grin" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      // at the non-striker's end as another partner is bowled
      if (inT(t, 30.2, 32.2)) return { pos: NONST.clone(), expr: t > 31.15 ? "pained" : "stern", dir: Math.PI, prop: "batCarry" };
      // Kirmani joins him; then they run
      if (inT(t, T.then2 - 0.15, T.added - 0.12)) { const meet = t > 37.15 ? Math.sin(Math.PI * seg(t, 37.15, 37.75)) : 0, p = kapilMeet(t), moving = inT(t, 35.5, 37.0); return { pos: p, expr: t > 37.0 ? "grin" : "stern", dir: toward(p, kirmaniWalk(t)), walk: moving ? t * 1.3 : undefined, prop: (meet > 0.02 ? ["batUp", 0.5 * meet] : "batCarry") as Prop }; }
      if (inT(t, T.added - 0.12, 41.0)) { const u = runU(t), z = GUARD.z + (BEND - 1.0 - GUARD.z) * u; return { pos: V(-0.9, z), expr: t > T.unbroken - 0.1 ? "grin" : "stern", dir: 0, walk: u > 0 && u < 1 ? t * 2.4 : undefined, prop: (t < RUN0 - 0.05 ? ["bat", 1 + 2 * eout(seg(t, T.added - 0.1, RUN0 - 0.15))] : "batCarry") as Prop }; }
      // 175 not out: walking off, bat raised to the crowd
      if (inT(t, T.one75 - 0.15, T.sixteen - 0.1)) return { pos: kapilWalk(t), expr: "grin", dir: Math.PI, walk: t * 0.95, prop: ["batUp", ease(seg(t, T.one75 - 0.1, T.one75 + 0.45))] as Prop };
      // beside his own giant bat on the chart, looking up
      if (inT(t, T.highest - 0.15, T.india2 - 0.1)) return { pos: V(CHART.x + 2.6, CHART.z + 1.2), expr: t > T.oneDay + 0.4 ? "grin" : "smile", dir: 0.3, prop: "batCarry", headTilt: -0.12, look: -0.4 };
      if (celebrating(t)) return { pos: V(0.4, 8.6, jump(t, 1)), expr: "yell", dir: 0.4, o: KAPIL_F, prop: ["appeal", 0.7 + 0.3 * Math.sin(t * 7)] as Prop };
      if (onLords(t)) return { pos: V(LORDS.x, 0.75, 5.99), expr: t > T.lords ? "laugh" : "grin", facing: 0, o: KAPIL_F, prop: ["lift", ease(seg(t, T.lords - 0.2, T.wonCup + 0.1))] as Prop, trophy: true };
      if (t >= T.so2 - 0.15) return { pos: GUARD.clone(), expr: t > DELS[4].hit ? "grin" : "stern", dir: 0, prop: ["bat", swingAt(t)] as Prop };
      return null;
    }, 2.8);
    // the shampoo foam on his curls, and the trophy
    { const foam = new THREE.Group(), fm = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#d8e4f0", emissiveIntensity: 0.35 });
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + 0.03 * hrand(i, 1), 10, 8), fm); const a = (i / 9) * Math.PI * 2; b.position.set(Math.cos(a) * 0.13, 1.66 + 0.04 * Math.sin(a * 2) + 0.04 * hrand(i, 2), Math.sin(a) * 0.05 + 0.06); foam.add(b); }
      foam.traverse((m) => m.layers.set(NOINK)); kapil.group.add(foam); kapil.extras.foam = foam;
      const cup = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: "#f2c444", metalness: 0.3, roughness: 0.32, emissive: "#7a5410", emissiveIntensity: 0.55 });
      const prof = [[0, 0], [0.09, 0], [0.09, 0.03], [0.04, 0.06], [0.03, 0.2], [0.05, 0.24], [0.13, 0.3], [0.15, 0.42], [0.14, 0.44], [0.12, 0.44]].map(([x, y]) => new THREE.Vector2(x, y));
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), gold); cup.add(body);
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), gold); h.position.set(s * 0.15, 0.36, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; cup.add(h); }
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), gold); lid.position.y = 0.47; cup.add(lid);
      cup.position.set(0, 1.7, 0.05); cup.scale.setScalar(1.15); cup.traverse((m) => { m.layers.set(NOINK); (m as THREE.Mesh).castShadow = true; }); kapil.group.add(cup); kapil.extras.trophy = cup;
      const glint = new THREE.PointLight("#ffe2a0", 1.5, 2.2, 1.5); glint.position.set(0, 2.3, 0.4); cup.add(glint); }
    // ---- Syed Kirmani
    P(KIRMANI, 2, (t) => {
      if (inT(t, T.then2 - 0.15, T.added - 0.12)) { const p = kirmaniWalk(t), arrived = p.z > 6.95; const meet = t > 37.15 ? Math.sin(Math.PI * seg(t, 37.15, 37.75)) : 0; return { pos: p, expr: arrived ? "grin" : "stern", dir: arrived ? toward(p, kapilMeet(t)) : 0, walk: arrived ? undefined : t * 1.2, prop: (meet > 0.02 ? ["batUp", 0.5 * meet] : "batCarry") as Prop }; }
      if (inT(t, T.added - 0.12, 41.0)) { const u = runU(t), z = BEND - 1.0 + (GUARD.z + 0.6 - (BEND - 1.0)) * u; return { pos: V(0.95, z), expr: t > T.unbroken - 0.1 ? "grin" : "stern", dir: Math.PI, walk: u > 0 && u < 1 ? t * 2.4 : undefined, prop: "batCarry" }; }
      if (inT(t, T.one75 - 0.15, T.sixteen - 0.1)) return { pos: kapilWalk(t).add(V(1.05, 0.7)), expr: "grin", dir: Math.PI, walk: t * 0.95 + 0.4, prop: ["clap", clapK(t, 2)] as Prop };
      if (celebrating(t)) return { pos: V(-0.9, 9.4, jump(t, 2)), expr: "laugh", dir: -0.4, o: { ...KIRMANI, pads: undefined }, prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 6 + 1)] as Prop };
      if (onLords(t)) return { pos: V(LORDS.x - 0.95, 0.85, 5.99), expr: "laugh", facing: 1, o: unpad(KIRMANI), prop: ["clap", clapK(t, 2)] as Prop };
      if (t >= T.so2 - 0.15) return { pos: NONST.clone(), expr: t > DELS[4].hit ? "grin" : "neutral", dir: Math.PI, prop: "batCarry" };
      return null;
    }, 2.6);
    // ---- India's other players: the openers, the procession, the partner bowled, the dressing room, the celebrations
    const IND: { o: Outfit; name: string }[] = [
      { o: india("#9c6442", "#17110d", { moustache: "#17110d", ...PADS }), name: "gav" },
      { o: india("#8e5a3a", "#17110d", PADS), name: "srik" },
      { o: india("#a8724c", "#1e1610", PADS), name: "amar" },
      { o: india("#9a6444", "#17110d", { hat: "hair", ...PADS }), name: "patil" },
      { o: india("#a46a46", "#17110d", PADS), name: "yash" },
      { o: india("#b07a52", "#1e1610", PADS), name: "binny" },
      { o: india("#96603e", "#17110d", { moustache: "#17110d" }), name: "sandhu" },
    ];
    /** where each sits on the dressing-room bench (Srikkanth at the right end, Sandhu beside him) */
    const BENCH: Record<string, number> = { gav: -4.6, amar: -3.6, patil: -2.6, yash: -1.6, binny: -0.6, srik: 0.55, sandhu: 1.35 };
    const FROZEN: Record<string, [Expr, Prop, number]> = { gav: ["stern", null, 0], amar: ["nervous", ["clap", 0.55], 0.05], patil: ["shock", ["bottle", 0.55], -0.06], yash: ["nervous", "shrug", 0], binny: ["stern", null, 0.08], srik: ["pained", null, 0], sandhu: ["stern", null, 0] };
    const PROC = ["srik", "amar", "patil", "yash"];
    IND.forEach(({ o, name }, i) => P(o, 10 + i, (t) => {
      // the openers in the middle (aerial, crane and the lbw)
      if (inT(t, T.june - 0.2, T.then1 - 0.12)) {
        if (name === "gav") { const D = DELS[1], hit = t > D.hit; return { pos: GUARD.clone(), expr: t > T.zero ? "dazed" : hit ? "shock" : "stern", dir: 0, prop: (hit ? ["bat", 1] : ["bat", swingAt(t)]) as Prop }; }
        if (name === "srik") return { pos: NONST.clone(), expr: t > T.zero ? "pained" : "neutral", dir: Math.PI, prop: "batCarry" };
        return null;
      }
      // the procession back to the pavilion
      if (inT(t, T.then1 - 0.15, T.fiveDown - 0.1) && PROC.includes(name)) {
        const k = PROC.indexOf(name), p = procAt(k, t);
        const named = t > [T.srik, T.amar, T.patil, T.yash][k] - 0.05;
        return { pos: p, expr: named ? (k % 2 ? "pained" : "dazed") : "neutral", dir: Math.PI, walk: t * 0.9 + k * 0.3, prop: "batCarry", headTilt: 0.1 };
      }
      // the partners at the other end, and the one who is bowled
      if (name === "binny") {
        if (t < T.nobody - 0.1 || inT(t, T.so - 0.12, 30.2)) return { pos: NONST.clone(), expr: "neutral", dir: Math.PI, prop: "batCarry" };
        if (inT(t, 30.2, 32.2)) { const D = DELS[3], out = t > D.hit; return { pos: GUARD.clone(), expr: out ? (t > D.hit + 0.6 ? "dazed" : "shock") : "stern", dir: out ? Math.PI * ease(seg(t, D.hit + 0.2, D.hit + 0.9)) : 0, prop: (out ? ["bat", 2] : ["bat", swingAt(t)]) as Prop }; }
      }
      // the teammate who bursts into the shower
      if (name === "sandhu" && inT(t, T.captain - 0.2, T.rushed - 0.1)) {
        const k = eout(seg(t, T.shower - 0.55, T.shower - 0.1));
        return { pos: V(SHW - 1.85 + 1.15 * k, 1.2), expr: "yell", dir: Math.PI / 2, scale: k > 0.01 ? 1 : 0, prop: ["appeal", 0.55 + 0.35 * Math.sin(t * 9)] as Prop };
      }
      // the dressing room: nobody moves; Srikkanth tries to get up and is sat back down
      if (inDressing(t)) {
        const [ex, pr, tl] = FROZEN[name], pos = V(DRESS.x + BENCH[name], 1.0, 0.45);
        if (name === "srik") {
          const up = Math.sin(Math.PI * seg(t, T.allowed - 0.25, T.getUp + 0.35)), standing = up >= 0.55;
          return { pos: V(pos.x, 1.0 + 0.15 * up, standing ? 0.04 * up : 0.45 + 0.08 * up), expr: up > 0.2 ? "nervous" : "pained", facing: 0, sit: !standing, prop: null, headTilt: up > 0.2 ? 0 : 0.06 };
        }
        if (name === "sandhu") {
          const glare = t > T.srik2 + 0.3;
          return { pos, expr: glare ? "angry" : ex, facing: glare ? -1 : 0, sit: true, prop: (glare ? ["appeal", 0.15] : null) as Prop, look: glare ? -1 : 0 };
        }
        return { pos, expr: ex, facing: 0, sit: true, prop: pr, tilt: tl, look: 0.3 };
      }
      // the celebration in the middle, and the Lord's balcony
      if (celebrating(t)) { const a = (i / 7) * Math.PI * 2 + 0.4, p = V(Math.sin(a) * 2.6 + 0.0, 9.0 + Math.cos(a) * 2.2, jump(t, 10 + i)); return { pos: p, expr: (["yell", "laugh", "grin"] as Expr[])[i % 3], dir: toward(p, V(0, 9.0)), o: unpad(o), prop: ["appeal", 0.6 + 0.4 * Math.sin(t * 6 + i)] as Prop }; }
      if (onLords(t)) { const xs = [-1.9, 1.0, 1.9, -2.8, 2.8, -3.7, 3.7], x = xs[i]; return { pos: V(LORDS.x + x, 0.8 + (i % 2) * 0.12, 5.99), expr: (["laugh", "grin", "yell"] as Expr[])[i % 3], facing: x < 0 ? 1 : -1, o: unpad(o), prop: (i % 2 ? ["cheer", 0.6 + 0.4 * Math.sin(t * 7 + i)] : ["clap", clapK(t, i)]) as Prop }; }
      return null;
    }, name === "srik" || name === "sandhu" || name === "gav" ? 2.4 : 2.0));
    // ---- Zimbabwe: the bowler, the keeper standing back, the fielders; the umpires
    const BOWLER = ZIM("#f0c4a0", "#5a3a22");
    P(BOWLER, 30, (t) => {
      if (!indiaBatting(t)) return null;
      const b = bowlerAt(t), D = delAt(t);
      if (b) {
        const after = t > D.rel ? ease(seg(t, D.rel, D.rel + 1.2)) : 0, pos = b.pos.clone(); pos.x -= 0.7 * after;
        const appeal = D.kind === "pad" && t > D.hit + 0.08;
        const ex: Expr = appeal ? "yell" : D.kind === "stumps" && t > D.hit ? "grin" : D.kind === "bat" && t > D.hit + 0.3 ? "pained" : "stern";
        if (appeal || (D.kind === "stumps" && t > D.hit + 0.1)) return { pos, expr: ex, dir: Math.PI, prop: ["appeal", 1] as Prop };
        return { pos, expr: ex, dir: Math.PI - 0.15 * after, walk: b.running ? b.phase : undefined, prop: ["bowl", b.running ? 0 : b.arm] as Prop };
      }
      if (inT(t, T.one75 - 0.15, T.sixteen)) return { pos: V(-2.2, 6.5), expr: "smile", dir: Math.PI, prop: ["clap", clapK(t, 30)] as Prop };
      return { pos: V(-1.6, 25.5 + 0.6 * Math.sin(t * 0.3)), expr: "neutral", dir: Math.PI };
    }, 2.2);
    P(ZIM("#f2c8a8", "#2a2018", { pads: "#f6f2e6", gloves: "#e8dcc0" }), 31, (t) => {
      if (!indiaBatting(t)) return null;
      const D = delAt(t), crouch = t > D.rel - 0.9 && t < D.hit + 0.4;
      if (inT(t, T.one75 - 0.15, T.sixteen)) return { pos: V(2.4, -6), expr: "smile", dir: Math.PI * 0.8, prop: ["clap", clapK(t, 31)] as Prop };
      if (D.kind === "pad" && t > D.hit + 0.1 && t < 15.8) return { pos: V(0.3, -10.5), expr: "yell", dir: 0, prop: ["appeal", 1] as Prop };
      return { pos: V(0.3, -10.5, crouch ? 0.0 : 0), expr: "stern", dir: 0, sit: crouch };
    }, 2.0);
    const FIELD: [number, number][] = [[3.4, -8.5], [6.0, -7.2], [12, -2], [18, 8], [12, 22], [-10, 24], [-20, 10], [-26, -14], [24, -16]];
    FIELD.forEach(([x, z], i) => { const me = ZIM(["#f0c4a0", "#e8b890", "#f4d0b0", "#eec0a0", "#f2caa8", "#e6b48c", "#f0c8a8", "#f6d0b0", "#eab894"][i], ["#3a2a1e", "#6a4a2a", "#2a2018", "#8a6a4a", "#4a3a2a", "#1e1a16", "#5a4030", "#7a5a3a", "#3a3030"][i]); P(me, 40 + i, (t) => {
      if (!indiaBatting(t)) return null;
      const pos = V(x, z), dir = toward(pos, GUARD);
      const D = delAt(t);
      if (inT(t, T.one75 - 0.15, T.sixteen)) { const p2 = pos.clone().multiplyScalar(0.4).add(V(0, 2.5)); return { pos: p2, expr: "smile", dir: toward(p2, V(0, 2)), prop: ["clap", clapK(t, 40 + i)] as Prop }; }
      if (D.kind === "pad" && t > D.hit + 0.08 && t < 15.8 && i < 3) return { pos, expr: "yell", dir, prop: ["appeal", 1] as Prop };
      if (D.kind === "stumps" && t > D.hit + 0.1 && t < 33 && i < 3) return { pos, expr: "grin", dir, prop: ["appeal", 1] as Prop };
      const walking = t > D.rel - 1.4 && t < D.rel + 0.5;
      const p2 = pos.clone().add(new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(0.8 * ease(seg(t, D.rel - 1.4, D.rel))));
      // chasing the four (shot 11) and the runs (shot 16)
      if (inT(t, 28.6, 30.2) && i === 6) { const k = seg(t, 28.6, 30.2); return { pos: V(lerpN(-20, -28, k), lerpN(10, -16, k)), expr: "stern", dir: Math.PI + 0.3, walk: t * 2.2 }; }
      if (inT(t, T.added, 41) && (i === 3 || i === 5)) { const k = seg(t, T.added, 41); return { pos: pos.clone().add(V(0, -3 * k)), expr: "stern", dir: Math.PI, walk: t * 2 }; }
      return { pos: p2, expr: "neutral", dir, walk: walking ? t * 1.2 + i * 0.3 : undefined };
    }, 1.8); });
    P(UMP, 50, (t) => { if (!indiaBatting(t) || inT(t, T.one75 - 0.15, T.sixteen)) return null; const out = inT(t, T.zero - 0.05, T.then1 + 0.5); return { pos: V(0.9, BEND + 1.7), expr: out ? "stern" : "neutral", dir: Math.PI, wave: out ? 1 : undefined }; }, 2.2);
    P(UMP, 51, (t) => { if (!indiaBatting(t) || inT(t, T.one75 - 0.15, T.sixteen)) return null; return { pos: V(-17, 1.4), expr: "neutral", dir: Math.PI / 2 }; }, 1.8);
    for (const p of this.people) this.group.add(p.group);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, _set: string, _dr: DrPose | null | undefined) {
    this.world = world;
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
  }
}
const lerpN = (a: number, b: number, u: number) => a + (b - a) * u;
void clamp;
export const drReady = Promise.resolve();
