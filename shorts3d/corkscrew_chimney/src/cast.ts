// Our own cast as lit 2D cards (toon.ts drawings, cardShade lighting, yaw-only billboards on NOINK):
// the rival builder, the young engineer, two crew members, and the park pair for the swing analogy.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, swingKid, headBlob, INK, KID, PARENT, type Outfit, type Expr } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, R, EN, PARK, seg, clamp, lerp, ease } from "./story";

const SU = 0.00216, SU_SWING = 2.3 / 1830;
const RIVAL: Outfit = { jacket: "#4a5160", pants: "#2f3340", boots: "#1f2026", hat: "cap", cap: "#f4f1ea", moustache: "#3a2a20", buttons: "#d9dde0", skin: "#ecd0b6", build: "stout" };
const ENGINEER: Outfit = { jacket: "#f08a2c", pants: "#2f4f8a", boots: "#5a3b2a", hat: "cap", cap: "#f2c230", skin: "#c99067", buttons: "#f4f1ea" };
const CREW_A: Outfit = { jacket: "#3a7bd5", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#f4f1ea", skin: "#f5c9a0" };
const CREW_B: Outfit = { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#f2c230", skin: "#ffe2c2", moustache: "#4a3426" };

class Card {
  cv = document.createElement("canvas"); g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key = "";
  mesh: THREE.Mesh;
  constructor(public w: number, public h: number, public k: number, geo: THREE.BufferGeometry) {
    this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k);
    this.g = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const m = cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.layers.set(NOINK);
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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number } | null;

/** ponytail behind the engineer's head (drawn before the body so the head covers its root) */
const ponytail = (p: Pen, seed: number) => {
  const H = headBlob(seed, 118, 0), HH = 2 * H.b, hc = 975 - 1.4 * HH - 1.1 * HH - H.b;
  p.ell(300 + 108, hc + 40, 34, 74, "#2a1a14", 10, 0, 360, -18);
  p.ell(300 + 84, hc - 10, 22, 22, "#e24b3b", 8);
};

class Person {
  card = new Card(600, 1000, 2.2, bodyGeo());
  group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State, public pony = false) {
    this.group.add(this.card.mesh);
  }
  update(t: number, cam: THREE.Camera) {
    const s = this.fn(t);
    this.group.visible = !!s;
    if (!s) return;
    this.group.position.copy(s.pos);
    const d = cam.position.clone().sub(s.pos); this.group.rotation.set(0, Math.atan2(d.x, d.z), 0);
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const key = `${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${s.tilt ?? 0}`;
    this.card.draw(key, (p) => {
      if (this.pony) ponytail(p, this.seed);
      bodyFront(p, this.o, { mode: "stand", expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt: s.tilt ?? 0, seed: this.seed });
    });
  }
}

const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const inT = (t: number, a: number, b: number) => t >= a && t < b;

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  swingRoot = new THREE.Group();
  kid = new Card(700, 2300, 0.9, (() => { const g = new THREE.PlaneGeometry(700 * SU_SWING, 2300 * SU_SWING); g.translate(0, -(1150 - 20) * SU_SWING, 0); return g; })());
  parent = new Card(600, 1000, 1.6, bodyGeo());
  constructor(public swingPivot: THREE.Vector3) {
    const rival = new Person(RIVAL, 11, (t) => {
      if (t < T.prize) return { pos: V(-0.72, 28.5), expr: t < T.builders + 0.6 ? "smile" : "grin", facing: 1 };
      if (inT(t, T.rivalBuilds - 0.1, T.youngest - 0.1)) return { pos: V(R.x + 11, 14), expr: t < T.less ? "smile" : t < T.says ? "grin" : "smile_closed", facing: t < T.less ? -1 : 0, look: t < T.less ? -0.6 : 0 };
      if (inT(t, T.rivalCalls - 0.1, T.monsoon - 0.05)) return { pos: V(R.x + 11, 14), expr: t < T.waste ? "grin" : "laugh", facing: 1, look: 0.7 };
      return null;
    });
    const eng = new Person(ENGINEER, 23, (t) => {
      if (t < T.prize) return { pos: V(0.72, 28.5), expr: "neutral", facing: -1 };
      if (inT(t, T.youngest - 0.1, T.wraps - 0.1)) return { pos: V(EN.x - 3, 14), expr: t < T.strange ? "neutral" : "smile", look: t < T.strange ? 0 : 0.7, facing: t < T.strange ? 0 : 1, wave: t > T.strange + 0.3 ? 0.2 : undefined };
      if (inT(t, T.crew - 0.1, T.rivalCalls - 0.1)) return { pos: V(EN.x - 2.6, 14.4), expr: "stern" };
      if (inT(t, T.barely - 0.05, T.ugliest - 0.05)) return { pos: V(EN.x - 3, 15.5), expr: "smile_closed", look: 0 };
      return null;
    }, true);
    const crewA = new Person(CREW_A, 31, (t) => {
      if (inT(t, T.crew - 0.1, T.rivalCalls - 0.1)) return { pos: V(EN.x - 3.85, 13.1), expr: t < T.drill ? "grin" : "laugh", facing: 1, tilt: t > T.drill ? 3 * Math.sin(t * 18) : 0 };
      if (inT(t, T.starts - 0.05, T.hour)) return { pos: V(R.x + 8.5, 39 + (t - T.starts) * 1.1), expr: "nervous", look: -0.5 };
      return null;
    });
    const crewB = new Person(CREW_B, 37, (t) => {
      if (inT(t, T.crew - 0.1, T.rivalCalls - 0.1)) return { pos: V(EN.x - 1.35, 13.1), expr: t < T.drill ? "smile" : "laugh", facing: -1, tilt: t > T.drill ? -3 * Math.sin(t * 17) : 0 };
      if (inT(t, T.starts - 0.05, T.hour)) return { pos: V(R.x + 12.5, 41 + (t - T.starts) * 0.9), expr: "shock", look: 0.4 };
      return null;
    });
    this.people = [rival, eng, crewA, crewB];
    for (const p of this.people) this.group.add(p.group);
    // the park swing: kid card hangs from the pivot, the parent pushes from behind
    this.swingRoot.position.copy(swingPivot);
    this.swingRoot.add(this.kid.mesh, this.parent.mesh);
    this.parent.mesh.position.set(-1.55, -swingPivot.y, -0.05);
    this.group.add(this.swingRoot);
  }

  update(t: number, cam: THREE.Camera) {
    for (const p of this.people) p.update(t, cam);
    const on = t > T.like - 0.3 && t < T.starts + 0.2;
    this.swingRoot.visible = on;
    if (!on) return;
    const d = cam.position.clone().sub(this.swingRoot.position); this.swingRoot.rotation.set(0, Math.atan2(d.x, d.z), 0);
    // the swing: pushes at the back of every swing; the timing grows the arc
    const Tp = 2.0, t0 = T.like - 0.6, ph = ((t - t0) * 2 * Math.PI) / Tp;
    const A = (12 + 16 * ease(seg(t, T.like, T.starts))) * Math.PI / 180;
    const th = -A * Math.cos(ph);
    this.kid.mesh.rotation.z = th;
    const kick = 0.5 + 0.5 * Math.sin(ph);
    this.kid.draw(`${Math.round(kick * 8)}`, (p) => swingKid(p, KID, kick, "laugh"));
    const pose = clamp(Math.cos(ph)) ** 3;
    this.parent.draw(`${Math.round(pose * 10)}`, (p) => bodySide(p, PARENT, { mode: "push", pose, expr: "smile", seed: 5 }));
  }
}

export { INK, lerp };
