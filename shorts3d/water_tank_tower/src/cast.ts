// The cast as lit 2D cards (toon.ts drawings, cardShade lighting, yaw-only billboards on NOINK):
// the rival architect, the young engineer, her boss, and two residents in the apartment set.
import * as THREE from "three";
import { Pen, bodyFront, headBlob, type Outfit, type Expr } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, R, EN, TOWER_H, roomTilt } from "./story";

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

const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
const inT = (t: number, a: number, b: number) => t >= a && t < b;

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  residents: Person[] = [];
  constructor(roomContent: THREE.Object3D) {
    const rival = new Person(RIVAL, 11, (t) => {
      if (inT(t, T.rival - 0.1, T.thicker)) return { pos: V(R.x + 18, 25), expr: "smile", facing: -1, wave: 0.6 + 0.2 * Math.sin(t * 3), look: -0.6 };
      if (inT(t, T.stiff - 0.1, T.young - 0.1)) return { pos: V(R.x + 18, 25), expr: t < T.wind ? "grin" : "smile_closed", facing: 0, wave: t < T.wind ? 0.4 : undefined };
      return null;
    });
    const eng = new Person(ENGINEER, 23, (t) => {
      if (inT(t, T.young - 0.1, T.she - 0.1)) return { pos: V(EN.x - 18, 25), expr: t < T.opposite ? "neutral" : "smile", look: t < T.opposite ? 0 : 0.7, facing: t < T.opposite ? 0 : 1 };
      if (inT(t, T.boss - 0.1, T.arrives - 0.1)) return { pos: V(EN.x - 15.6, 22.5), expr: t < T.youre ? "neutral" : "nervous", facing: 1, look: 0.7 };
      if (inT(t, T.weight - 0.1, T.why - 0.1)) return { pos: V(EN.x + 9, 10.5, TOWER_H + 1.4), expr: "smile_closed", facing: 0 };
      return null;
    }, true);
    const boss = new Person(BOSS, 41, (t) => {
      if (inT(t, T.boss - 0.1, T.arrives - 0.1)) return { pos: V(EN.x - 13, 25), expr: t < T.youre ? "stern" : "shock", facing: -1, look: -0.7, wave: t > T.youre ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : undefined, tilt: t > T.youre ? 4 * Math.sin(t * 11) : 0 };
      return null;
    });
    this.people = [rival, eng, boss];
    for (const p of this.people) this.group.add(p.group);
    // residents live in the apartment set (local coords), so they tilt with the room
    const roomOf = (t: number) => (t >= T.pool - 0.1 && t < T.weight - 0.1 ? "pool" : t >= T.make - 0.1 && t < T.three - 0.1 ? "rival" : null);
    const resA = new Person(RES_A, 51, (t) => {
      const r = roomOf(t);
      if (!r) return null;
      if (r === "pool") return { pos: V(-0.55, -0.25), expr: "smile_closed", sit: true, facing: 1 };
      if (t < T.pass) return { pos: V(0, 0), expr: "dazed", tilt: 6 * Math.sin((t - T.make) * 2.2) };
      if (inT(t, T.residents - 0.1, T.three)) { const k = roomTilt(t, "rival"); return { pos: V(-1.75, -1.3), expr: "shock", facing: -1, wave: 0.8, tilt: -k * 300 }; }
      return null;
    });
    const resB = new Person(RES_B, 57, (t) => {
      const r = roomOf(t);
      if (!r) return null;
      if (r === "pool") return { pos: V(0.95, -0.3), expr: "smile_closed", sit: true, facing: -1, look: -0.4 };
      if (inT(t, T.residents - 0.1, T.three)) { const k = roomTilt(t, "rival"); return { pos: V(-0.15, -2.2), expr: "nervous", facing: 1, wave: 0.9, tilt: -k * 300 }; }
      return null;
    });
    this.residents = [resA, resB];
    for (const p of this.residents) roomContent.add(p.group);
  }
  update(t: number, cam: THREE.Camera) {
    for (const p of this.people) p.update(t, cam);
    for (const p of this.residents) p.update(t, cam);
  }
}
