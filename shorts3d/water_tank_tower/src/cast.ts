// The cast as lit 2D cards (toon.ts drawings, cardShade lighting, yaw-only billboards on NOINK):
// the rival architect, the young engineer, her boss, and two residents in the apartment set.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, headBlob, townsfolk, KID, PARENT, INK, type Outfit, type Expr } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, R, EN, TOWER_H, roomTilt, hrand } from "./story";

const SU = 0.00216;
const RIVAL: Outfit = { jacket: "#3b4252", pants: "#2a2e38", boots: "#1f2026", hat: "cap", cap: "#f4f1ea", moustache: "#3a2a20", buttons: "#d9dde0", skin: "#ecd0b6", build: "stout" };
const ENGINEER: Outfit = { jacket: "#2f9e8f", pants: "#2f4f8a", boots: "#5a3b2a", hat: "cap", cap: "#f2c230", skin: "#c99067", buttons: "#f4f1ea" };
const BOSS: Outfit = { jacket: "#7a2f3a", pants: "#2f3340", boots: "#1f2026", hat: "hair", hair: "#b9b4ac", moustache: "#8a837a", skin: "#f5c9a0", buttons: "#e8c45a", build: "stout" };
const RES_A: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", skin: "#ffe2c2" };
const RES_B: Outfit = { jacket: "#e2a23a", pants: "#3b5b9a", boots: "#4a3426", hat: "hair", hair: "#1f1a18", skin: "#c99067", dress: "#d9604a" };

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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean } | null;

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
    const parent = this.group.parent!;
    const c = parent.worldToLocal(cam.position.clone()).sub(s.pos);
    this.group.rotation.set(0, Math.atan2(c.x, c.z), 0);
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const tilt = Math.round((s.tilt ?? 0) * 2) / 2;
    const key = `${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}`;
    this.card.draw(key, (p) => {
      if (this.pony) ponytail(p, this.seed);
      bodyFront(p, this.o, { mode: s.sit ? "sit" : "stand", expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, seed: this.seed });
    });
  }
}


// ---------------- people going about their day in the park (day only) ----------------
const JOG: Outfit = { jacket: "#e2453c", pants: "#2f3340", boots: "#f4f1ea", hat: "hair", hair: "#2a1a14", skin: "#c99067" };
const DOGGY: Outfit = { jacket: "#3a7bd5", pants: "#5a4a3a", boots: "#4a3426", hat: "cap", cap: "#2f9e8f", skin: "#ffe2c2" };
const VENDOR: Outfit = { jacket: "#f4f1ea", pants: "#3b3f52", boots: "#2a2e38", hat: "cap", cap: "#d8432f", skin: "#ecd0b6", moustache: "#3a2a20", build: "stout" };
const SITTER: Outfit = { ...townsfolk(2), skin: "#f5c9a0" };
const READER: Outfit = { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#b9b4ac", skin: "#ecd0b6", moustache: "#d9d4cc" };
const CUSTOMER: Outfit = { jacket: "#c56bff", pants: "#2f4f8a", boots: "#2a2e38", hat: "hair", hair: "#5a3b2a", skin: "#c99067", dress: "#7b5ac9" };

/** a dog trotting ahead of its walker (drawn into the walker's side-view card, facing screen-right) */
const dog = (p: Pen, ph: number) => {
  const s = Math.sin(ph * Math.PI * 4), y0 = 975, col = "#c98b4a";
  p.stroke([[350, 640], [470, 860]], 4, "#d8432f");                 // the lead from the hand to the collar
  for (const [x, k] of [[440, 1], [470, -1], [530, -1], [555, 1]] as const) p.stroke([[x, 905], [x + 14 * s * k, y0 - 6]], 13, INK);
  p.ell(500, 895, 72, 34, col, 8);
  p.stroke([[430, 880], [400, 850 - 10 * s]], 12, col);              // tail
  p.ell(560, 855, 34, 28, col, 8);
  p.ell(546, 838, 12, 20, "#8a5a2e", 6, 0, 360, -20);               // ear
  p.dot(568, 848, 5); p.dot(592, 862, 7);
};
const pigeon = (p: Pen, peck: number) => {
  p.ell(60, 70, 34, 22, "#8f98a6", 5);
  p.ell(36, 66, 18, 12, "#6f7886", 4);
  const hy = 44 + 18 * peck, hx = 92 + 8 * peck;
  p.ell(hx, hy, 14, 13, "#7f8896", 5);
  p.poly([[hx + 12, hy], [hx + 24, hy + 4], [hx + 12, hy + 6]], "#e8a33a", 3);
  p.dot(hx + 3, hy - 3, 3);
  p.stroke([[54, 90], [52, 99]], 4, "#d8432f"); p.stroke([[68, 90], [70, 99]], 4, "#d8432f");
};

type ExtraState = { pos: THREE.Vector3; key: string; draw: (p: Pen) => void; dirX?: number } | null;
class Extra {
  card: Card; group = new THREE.Group();
  constructor(public fn: (t: number) => ExtraState, small = false) {
    if (small) { const g = new THREE.PlaneGeometry(0.34, 0.28); g.translate(0, 0.14, 0); this.card = new Card(120, 100, 2, g); }
    else this.card = new Card(600, 1000, 1.3, bodyGeo());
    this.group.add(this.card.mesh);
  }
  update(t: number, cam: THREE.Camera) {
    const s = t < T.arrives - 0.1 ? this.fn(t) : null;
    this.group.visible = !!s;
    if (!s) return;
    this.group.position.copy(s.pos);
    const c = cam.position.clone().sub(s.pos);
    this.group.rotation.set(0, Math.atan2(c.x, c.z), 0);
    // side-view drawings face screen-right: mirror the card when the motion is toward screen-left
    if (s.dirX !== undefined) { const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); this.card.mesh.scale.x = s.dirX * right.x >= 0 ? 1 : -1; }
    this.card.draw(s.key, s.draw);
  }
}
const wrap = (v: number, r: number) => ((((v + r) % (2 * r)) + 2 * r) % (2 * r)) - r;
/** a walker looping along x at depth z: centre cx, half range r, speed v (m/s), cycle length per stride (m) */
const walker = (o: Outfit, seed: number, cx: number, z: number, r: number, v: number, cyc: number, withDog = false, stride = 1) =>
  new Extra((t) => {
    const x = cx + wrap(hrand(seed, 1) * 2 * r + v * t, r), ph = Math.round((((Math.abs(v) * t) / cyc) % 1) * 16) / 16;
    return { pos: new THREE.Vector3(x, 0, z), dirX: v, key: `${ph}`, draw: (p) => { if (withDog) dog(p, ph); bodySide(p, o, { mode: "march", phase: ph, stride, expr: "smile", seed }); } };
  });
const sitter = (o: Outfit, seed: number, x: number, z: number, ice: boolean) =>
  new Extra((t) => {
    const lick = ice && (t * 0.6 + seed) % 2.2 < 0.5, blink = (t * 0.7 + seed) % 2.6 < 0.12;
    return { pos: new THREE.Vector3(x, 0, z), key: `${lick}|${blink}`, draw: (p) => bodyFront(p, o, { mode: "sit", expr: lick ? "lick" : "smile_closed", prop: ice ? "icecream" : null, blink, seed }) };
  });
const stander = (o: Outfit, seed: number, x: number, z: number, facing: -1 | 0 | 1, waving: boolean) =>
  new Extra((t) => {
    const w = waving ? Math.round((0.5 + 0.5 * Math.sin(t * 5)) * 4) / 4 : undefined, blink = (t * 0.7 + seed) % 2.4 < 0.12;
    return { pos: new THREE.Vector3(x, 0, z), key: `${w}|${blink}`, draw: (p) => bodyFront(p, o, { mode: "stand", expr: "smile", facing, wave: w, blink, look: facing * 0.6, seed }) };
  });
const bird = (seed: number, x: number, z: number) =>
  new Extra((t) => {
    const peck = Math.max(0, Math.sin(t * (5 + hrand(seed, 2) * 3) + seed * 2)) ** 3, hop = Math.sin(t * 0.7 + seed) * 0.25;
    return { pos: new THREE.Vector3(x + hop, 0, z), key: `${Math.round(peck * 4)}`, draw: (p) => pigeon(p, peck), dirX: hrand(seed, 3) < 0.5 ? 1 : -1 };
  }, true);

const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
const inT = (t: number, a: number, b: number) => t >= a && t < b;

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  residents: Person[] = [];
  extras: Extra[] = [];
  constructor(roomContent: THREE.Object3D) {
    const rival = new Person(RIVAL, 11, (t) => {
      if (inT(t, T.rival - 0.1, T.thicker)) return { pos: V(R.x + 18, 25), expr: "smile", facing: -1, wave: 0.6 + 0.2 * Math.sin(t * 3), look: -0.6 };
      if (inT(t, T.stiff - 0.1, T.young - 0.1)) return { pos: V(R.x + 18, 25), expr: t < T.wind ? "grin" : "smile_closed", facing: 0, wave: t < T.wind ? 0.4 : undefined };
      return null;
    });
    const eng = new Person(ENGINEER, 23, (t) => {
      if (inT(t, T.young - 0.1, T.she - 0.1)) return { pos: V(EN.x - 18, 25), expr: t < T.opposite ? "neutral" : "smile", look: t < T.opposite ? 0 : 0.7, facing: t < T.opposite ? 0 : 1 };
      if (inT(t, T.boss - 0.1, T.arrives - 0.1)) return { pos: V(EN.x - 14.25, 25.5), expr: t < T.youre ? "neutral" : "nervous", facing: 1, look: 0.7 };
      if (inT(t, T.weight - 0.1, T.why - 0.1)) return { pos: V(EN.x + 3.2, 11.0, TOWER_H + 1.4), expr: "smile_closed", facing: 0 };
      return null;
    }, true);
    const boss = new Person(BOSS, 41, (t) => {
      if (inT(t, T.boss - 0.1, T.arrives - 0.1)) return { pos: V(EN.x - 12.95, 25), expr: t < T.youre ? "stern" : "shock", facing: -1, look: -0.7, wave: t > T.youre ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : undefined, tilt: t > T.youre ? 4 * Math.sin(t * 11) : 0 };
      return null;
    });
    this.people = [rival, eng, boss];
    for (const p of this.people) this.group.add(p.group);
    // residents live in the apartment set (local coords), so they tilt with the room
    const roomOf = (t: number) => (t >= T.pool - 0.1 && t < T.weight - 0.1 ? "pool" : t >= T.make - 0.1 && t < T.three - 0.1 ? "rival" : null);
    const resA = new Person(RES_A, 51, (t) => {
      const r = roomOf(t);
      if (!r) return null;
      if (r === "pool") return { pos: new THREE.Vector3(-0.42, 0.42, -0.36), expr: "smile_closed", sit: true, facing: 1, look: 0.4 };
      if (t < T.pass) return { pos: V(0, 0), expr: "dazed", tilt: 6 * Math.sin((t - T.make) * 2.2) };
      if (inT(t, T.residents - 0.1, T.three)) { const k = roomTilt(t, "rival"); return { pos: V(-1.25, -2.3), expr: "shock", facing: -1, wave: 0.8, tilt: -k * 300 }; }
      return null;
    });
    const resB = new Person(RES_B, 57, (t) => {
      const r = roomOf(t);
      if (!r) return null;
      if (r === "pool") return { pos: new THREE.Vector3(0.86, 0.42, -0.36), expr: "smile_closed", sit: true, facing: -1, look: -0.4 };
      if (inT(t, T.residents - 0.1, T.three)) { const k = roomTilt(t, "rival"); return { pos: V(0.15, -2.3), expr: "nervous", facing: 1, wave: 0.9, tilt: -k * 300 }; }
      return null;
    });
    this.residents = [resA, resB];
    // the park: around the rival's spot (x ~ -27) and the engineer's (x ~ 27..32); they loop, so they are always about
    this.extras = [
      walker(townsfolk(1), 61, -27, 45, 9, -1.3, 1.6), walker(JOG, 62, -30, 57, 13, 3.0, 2.1, false, 1.3), sitter(SITTER, 63, -24.5, 47.3, true),
      sitter(READER, 64, -31.5, 47.3, false), bird(65, -26.2, 30.5), bird(66, -27.4, 31.2), bird(67, -28.3, 30.2),
      walker(DOGGY, 71, 28.5, 43.5, 10, -1.2, 1.6, true), walker(PARENT, 72, 29, 52, 12, 1.1, 1.6), walker(KID, 73, 29, 52.6, 12, 1.1, 1.2),
      walker(JOG, 74, 30, 60, 14, -3.2, 2.1, false, 1.3), sitter(READER, 75, 24.5, 47.3, false), sitter(SITTER, 76, 31.5, 47.3, true),
      stander(VENDOR, 77, 30.5, 66.9, 0, true), stander(CUSTOMER, 78, 29.2, 65.0, -1, false),
      bird(79, 28.4, 31.0), bird(80, 29.6, 30.4), bird(81, 30.3, 31.4),
    ];
    for (const e of this.extras) this.group.add(e.group);
    for (const p of this.residents) roomContent.add(p.group);
  }
  update(t: number, cam: THREE.Camera) {
    for (const p of this.people) p.update(t, cam);
    for (const p of this.residents) p.update(t, cam);
    for (const e of this.extras) e.update(t, cam);
  }
}
