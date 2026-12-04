// The cast. Dr. Did You Know is the user's own picture cut out as a flat card (dr.png, plus blink and wink variants
// made by scripts/cutout.py): a host card fixed to the camera, or a card standing in the set whose cut-off bottom is
// sunk under the floor (studio), a snow drift (Moscow) or the bottom of the frame (host). He carries a magnifying
// glass or an umbrella and shivers in the snow. Bittu and everybody else are lit toon.ts cards (cardShade, NOINK,
// yaw-only billboards) with hidden sun-facing twins on layer 6 that cast their shadows.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, type Outfit, type Expr, type Prop } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { T, RIVER, MAPB, MOSCOW, FORUM, WATER_Y, GHAT_TOP, hrand, groundY, seg, ease, back, inT, lerp, type DrPose } from "./story";
import type { World } from "./world";
import DR from "./assets/dr.png";
import DR_BLINK from "./assets/dr_blink.png";
import DR_WINK from "./assets/dr_wink.png";

const SU = 0.00216, SHADOW_LAYER = 6;
const BITTU: Outfit = { jacket: "#fbfbf7", stripes: "#2f62c4", pants: "#3b4a6a", boots: "#5a3a22", hat: "hair", hair: "#1d1a18", skin: "#b9805a" };
const BITTU_COLD: Outfit = { jacket: "#e8732e", puffer: true, scarf: "#d8392d", pants: "#2a2e38", boots: "#1f2026", hat: "beanie", cap: "#2f62c4", hair: "#f4f1ea", skin: "#b9805a" };
const TOWN: Outfit[] = [
  { jacket: "#f2c230", pants: "#f4f1ea", boots: "#6b4a32", hat: "hair", hair: "#2a2420", skin: "#a8714c", moustache: "#2a2420" },
  { jacket: "#e04f9f", dress: "#e04f9f", pants: "#e04f9f", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#c48a62" },
  { jacket: "#fbf7ee", pants: "#fbf7ee", boots: "#6b4a32", hat: "hair", hair: "#e8e4dc", skin: "#9a6544", moustache: "#e8e4dc" },
  { jacket: "#2fa36b", dress: "#2fa36b", pants: "#2fa36b", boots: "#6b4a32", hat: "hair", hair: "#1d1a18", skin: "#b9805a" },
  { jacket: "#2f78c4", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#d8392d", skin: "#a8714c" },
];
const COATS: Outfit[] = [
  { jacket: "#2a2e38", pants: "#3b3f52", boots: "#1f2026", hat: "beanie", cap: "#c9493f", hair: "#f4f1ea", skin: "#f1d2b8", scarf: "#f2c230" },
  { jacket: "#7a2c3a", puffer: true, pants: "#2a2e38", boots: "#1f2026", hat: "beanie", cap: "#f4f1ea", hair: "#c9493f", skin: "#f5d9c0" },
  { jacket: "#3a5a7a", puffer: true, pants: "#2a2e38", boots: "#1f2026", hat: "beanie", cap: "#2a2e38", hair: "#f4f1ea", skin: "#ecd0b6", scarf: "#d8392d" },
];
const SUITS: Outfit[] = [
  { jacket: "#2a2e38", pants: "#2a2e38", boots: "#1f2026", hat: "hair", hair: "#4a3a2a", skin: "#f1d2b8", buttons: "#c9a24a" },
  { jacket: "#1f3b57", pants: "#1f3b57", boots: "#1f2026", hat: "hair", hair: "#1d1a18", skin: "#8a5a3c", buttons: "#c9a24a" },
  { jacket: "#4a4f5a", pants: "#4a4f5a", boots: "#1f2026", hat: "hair", hair: "#c9c4bc", skin: "#f5d9c0", buttons: "#c9a24a", moustache: "#c9c4bc" },
  { jacket: "#7a2c3a", dress: "#7a2c3a", pants: "#7a2c3a", boots: "#1f2026", hat: "hair", hair: "#2a2420", skin: "#c99067" },
  { jacket: "#2f5a4a", pants: "#2a2e38", boots: "#1f2026", hat: "hair", hair: "#1d1a18", skin: "#e8c4a0", buttons: "#c9a24a" },
  { jacket: "#f4f1ea", pants: "#2a2e38", boots: "#1f2026", hat: "hair", hair: "#1d1a18", skin: "#6b4430" },
];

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

type State = { pos: THREE.Vector3; expr: Expr; facing?: -1 | 0 | 1; wave?: number; look?: number; tilt?: number; sit?: boolean; prop?: Prop; mirror?: boolean; headTilt?: number; scale?: number; o?: Outfit } | null;
class Person {
  card = new Card(600, 1000, 2.2, bodyGeo());
  group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public fn: (t: number) => State) { this.group.add(this.card.mesh, this.card.shadow); }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3) {
    const s = this.fn(t);
    this.group.visible = !!s && (s.scale ?? 1) > 0.02;
    if (!s || !this.group.visible) return;
    this.group.position.copy(s.pos); this.group.scale.setScalar(s.scale ?? 1);
    const c = cam.position.clone().sub(s.pos);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    this.card.mesh.scale.x = s.mirror ? -1 : 1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const o = s.o ?? this.o;
    const blink = (t * 0.7 + this.seed * 0.37) % 2.3 < 0.12 ? 1 : 0;
    const wave = s.wave === undefined ? undefined : Math.round(s.wave * 10) / 10;
    const tilt = Math.round((s.tilt ?? 0) * 2) / 2;
    const pk = Array.isArray(s.prop) ? `${s.prop[0]}${Math.round(s.prop[1] * 10)}` : String(s.prop);
    const key = `${o === this.o ? 0 : 1}|${s.expr}|${s.facing ?? 0}|${wave}|${blink}|${s.look ?? 0}|${tilt}|${s.sit}|${pk}|${s.headTilt ?? 0}`;
    this.card.draw(key, (p) => bodyFront(p, o, { mode: s.sit ? "sit" : "stand", expr: s.expr, facing: s.facing ?? 0, wave, blink, look: s.look ?? 0, tilt, prop: s.prop ?? null, headTilt: s.headTilt ?? 0, seed: this.seed }));
  }
}
/** somebody walking back and forth along x (side view, mirrored by direction) in one set */
class Walker {
  card = new Card(600, 1000, 1.3, bodyGeo()); group = new THREE.Group();
  constructor(public o: Outfit, public seed: number, public cx: number, public z: number, public r: number, public v: number, public set: string) { this.group.add(this.card.mesh, this.card.shadow); }
  update(t: number, cam: THREE.Camera, sun: THREE.Vector3, set: string) {
    this.group.visible = set === this.set;
    if (!this.group.visible) return;
    const span = 2 * this.r, d = (hrand(this.seed, 1) * span + Math.abs(this.v) * t) % (2 * span), fwd = d < span;
    const x = this.cx - this.r + (fwd ? d : 2 * span - d), dir = (fwd ? 1 : -1) * Math.sign(this.v);
    this.group.position.set(x, this.set === "river" ? groundY(x, this.z) : 0, this.z);
    const c = cam.position.clone().sub(this.group.position);
    this.card.mesh.rotation.set(0, Math.atan2(c.x, c.z), 0);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    this.card.mesh.scale.x = dir * right.x >= 0 ? 1 : -1;
    this.card.shadow.rotation.set(0, Math.atan2(sun.x, sun.z), 0);
    const ph = Math.round((((Math.abs(this.v) * t) / 1.5) % 1) * 16) / 16;
    this.card.draw(`${ph}`, (p) => bodySide(p, this.o, { mode: "march", phase: ph, stride: 1, expr: "neutral", seed: this.seed }));
  }
}

// ---------------- Dr. Did You Know ----------------
const AR = 759 / 720;
const FIST = new THREE.Vector2((140 / 759 - 0.5) * AR, (720 - 520) / 720); // his raised fist, in card units (height 1)
const texes: Record<string, THREE.Texture> = {};
const load = (k: string, url: string) => new Promise<void>((res) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texes[k] = t; res(); }));
export const drReady = Promise.all([load("dr", DR), load("blink", DR_BLINK), load("wink", DR_WINK)]);

class Dr {
  group = new THREE.Group(); body = new THREE.Group();
  card: THREE.Mesh; glass: THREE.Group; umbrella: THREE.Group; hole: THREE.Mesh;
  constructor() {
    const geo = new THREE.PlaneGeometry(AR, 1); geo.translate(0, 0.5, 0);
    this.card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, fog: false }));
    this.card.layers.set(NOINK);
    // the magnifying glass, its handle in his fist
    const gc = document.createElement("canvas"); gc.width = gc.height = 512; const g = gc.getContext("2d")!;
    g.lineCap = "round";
    g.strokeStyle = "#1a1a1a"; g.lineWidth = 50; g.beginPath(); g.moveTo(412, 444); g.lineTo(296, 300); g.stroke();
    g.strokeStyle = "#7a4a26"; g.lineWidth = 36; g.beginPath(); g.moveTo(412, 444); g.lineTo(296, 300); g.stroke();
    g.fillStyle = "rgba(185,228,255,0.38)"; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.fill();
    g.strokeStyle = "#1a1a1a"; g.lineWidth = 34; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.stroke();
    g.strokeStyle = "#c9a24a"; g.lineWidth = 20; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 14; g.beginPath(); g.arc(190, 190, 108, 3.6, 4.5); g.stroke(); g.beginPath(); g.arc(190, 190, 108, 4.75, 4.95); g.stroke();
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const s = 0.9 / 512, gg = new THREE.PlaneGeometry(0.9, 0.9); gg.translate((256 - 412) * s, (444 - 256) * s, 0);
    const gm = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    gm.layers.set(NOINK);
    this.glass = new THREE.Group(); this.glass.add(gm); this.glass.position.set(FIST.x, FIST.y, 0.01);
    // the umbrella: shaft from his fist to a striped canopy over his hair
    this.umbrella = new THREE.Group();
    const top = new THREE.Vector3(0.02, 1.13, 0.06), bot = new THREE.Vector3(FIST.x, FIST.y, 0.03);
    const len = top.distanceTo(bot), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 6), new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
    shaft.position.copy(top).add(bot).multiplyScalar(0.5); shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
    const sc = document.createElement("canvas"); sc.width = 256; sc.height = 16; const sg = sc.getContext("2d")!;
    for (let k = 0; k < 8; k++) { sg.fillStyle = k % 2 ? "#ffffff" : "#d8392d"; sg.fillRect(k * 32, 0, 32, 16); }
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.3, 8, 1, true), new THREE.MeshLambertMaterial({ map: st, side: THREE.DoubleSide }));
    canopy.position.copy(top).add(new THREE.Vector3(0, -0.08, 0)); canopy.rotation.z = -0.15;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.12, 8, 1, true), new THREE.MeshLambertMaterial({ color: "#f6f8fb", side: THREE.DoubleSide }));
    snowCap.position.copy(top).add(new THREE.Vector3(-0.03, 0.02, 0)); snowCap.rotation.z = -0.15;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshLambertMaterial({ color: "#2a2a2a" })); tip.position.copy(top).add(new THREE.Vector3(-0.01, 0.1, 0));
    this.umbrella.add(shaft, canopy, snowCap, tip);
    this.umbrella.traverse((o) => o.layers.set(NOINK));
    this.body.add(this.card, this.glass, this.umbrella);
    this.group.add(this.body);
    // the trapdoor he rises from on the studio floor
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ color: "#0b0f3a", transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    this.hole.rotation.x = -Math.PI / 2; this.hole.layers.set(NOINK);
  }
  update(t: number, cam: THREE.PerspectiveCamera, pose: DrPose | null | undefined, set: string) {
    this.group.visible = !!pose; this.hole.visible = false;
    if (!pose) return;
    const tex = pose.wink !== undefined && t > pose.wink && t < pose.wink + 0.6 ? texes.wink : (t * 0.9 + 0.4) % 3.1 < 0.13 ? texes.blink : texes.dr;
    const m = this.card.material as THREE.MeshBasicMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    const rise = back(seg(t, pose.pop ?? -9, (pose.pop ?? -9) + 0.45));
    const host = pose.mode === "host";
    [this.card, this.glass.children[0] as THREE.Mesh].forEach((o) => { const mm = o.material as THREE.MeshBasicMaterial; mm.depthTest = !host; o.renderOrder = host ? 990 : 0; });
    this.glass.children[0].renderOrder = host ? 991 : 1;
    this.umbrella.visible = pose.prop === "umbrella";
    this.glass.visible = pose.prop === "glass";
    this.glass.rotation.z = 0.1 * Math.sin(t * 1.7) - 0.05;
    const bob = 0.012 * Math.sin(t * 2.3), shake = pose.shiver ? 0.012 * Math.sin(t * 71) : 0;
    this.body.rotation.z = pose.shiver ? 0.025 * Math.sin(t * 53) : 0.02 * Math.sin(t * 1.3);
    this.body.position.set(shake, bob, 0);
    if (host) {
      // camera-fixed: x across the half-width, p[1] = top of his hair in half-heights, d metres ahead; h = frame heights
      const d = pose.p[2], H = d * Math.tan((cam.fov * Math.PI) / 360), W = H * cam.aspect, hm = pose.h * 2 * H;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const yb = pose.p[1] * H - hm - (1 - rise) * (hm * 0.8);
      this.group.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(right, pose.p[0] * W).addScaledVector(up, yb);
      this.group.quaternion.copy(cam.quaternion);
      this.group.scale.setScalar(hm);
    } else {
      const h = pose.h, y = pose.p[1] - (1 - rise) * h * 0.95;
      this.group.position.set(pose.p[0], y, pose.p[2]);
      const c = cam.position.clone().sub(this.group.position);
      this.group.quaternion.setFromEuler(new THREE.Euler(0, Math.atan2(c.x, c.z), 0));
      this.group.scale.set(pose.flip ? -h : h, h, h);
      if (set === "studio" && pose.p[1] < 0) {
        this.hole.visible = true; this.hole.position.set(pose.p[0], 0.01, pose.p[2]);
        this.hole.scale.set(AR * h * 0.62 * Math.min(1, rise * 1.5 + 0.2), h * 0.22, 1);
        this.hole.rotation.set(-Math.PI / 2, 0, -Math.atan2(c.x, c.z));
      }
    }
  }
}

const R = (x: number, z: number, y?: number) => new THREE.Vector3(RIVER.x + x, y ?? groundY(RIVER.x + x, RIVER.z + z), RIVER.z + z);
/** what he stands on at the river: the ghat steps, the bank, or the bed with the water at his knees */
const riverFloor = (x: number, z: number) => {
  if (Math.abs(x + 9) < 6.5 && z < -12.2 && z > -17.6) { const k = Math.max(0, Math.min(6, Math.round((-12.6 - z) / 0.8))); return WATER_Y - 0.12 + 0.28 * k; }
  if (Math.abs(x + 9) < 6.5 && z <= -17.6) return GHAT_TOP;
  return Math.max(groundY(RIVER.x + x, RIVER.z + z), WATER_Y - 0.6);
};
const RF = (x: number, z: number) => new THREE.Vector3(RIVER.x + x, riverFloor(x, z), RIVER.z + z);

export class Cast {
  group = new THREE.Group();
  people: Person[] = [];
  walkers: Walker[] = [];
  dr = new Dr();
  constructor() {
    const bittu = new Person(BITTU, 21, (t) => {
      // the studio: pops up in front of the map
      if (inT(t, T.surendra - 0.15, T.biaora - 0.05)) {
        const k = back(seg(t, T.surendra - 0.15, T.surendra + 0.25));
        const waving = t > T.bittu - 0.1 && t < T.he21 + 0.8;
        return { pos: new THREE.Vector3(MAPB.x + 0.1, 0, MAPB.z + 3.4), expr: t < T.bittu ? "smile" : "grin", wave: waving ? 0.6 + 0.35 * Math.abs(Math.sin(t * 6)) : undefined, scale: 1.55 * k, facing: 0 };
      }
      // January: wades in from the ghat with his sack
      if (inT(t, T.so - 0.1, T.tools - 0.1)) {
        const u = ease(seg(t, T.so - 0.1, T.tools + 0.3)), x = lerp(-9.6, -9.1, u), z = lerp(-17.2, -12.8, u);
        return { pos: RF(x, z), expr: "smile_closed", prop: "sack", facing: 0, tilt: 2 * Math.sin(t * 7) };
      }
      // basic tools, his own money, himself: bottle after bottle into the sack
      if (inT(t, T.tools - 0.1, T.day - 0.1)) {
        const k = Math.abs(Math.sin((t - T.tools) * 2.4));
        return { pos: RF(-3.6, -4.8), expr: t < T.money ? "stern" : t < T.himself ? "smile_closed" : "grin", prop: ["bottle", k], facing: 0 };
      }
      if (inT(t, T.day - 0.1, T.filmed - 0.1)) return { pos: RF(-14.2, -16.0), expr: "smile_closed", prop: "sack", facing: 0, tilt: 2 * Math.sin(t * 7) };
      // he filmed everything
      if (inT(t, T.filmed - 0.1, T.millions - 0.1)) return { pos: R(1.2, -15.2), expr: "grin", prop: "phone", facing: 0, look: 0.3 };
      // Moscow, in a puffer jacket
      if (inT(t, T.moscow - 0.15, T.now - 0.1)) return { pos: new THREE.Vector3(MOSCOW.x - 0.5, 0, MOSCOW.z + 7.5), o: BITTU_COLD, expr: "grin", wave: 0.6 + 0.35 * Math.abs(Math.sin(t * 5)), facing: 0 };
      // among the delegates
      if (inT(t, T.now - 0.1, T.all - 0.1)) return { pos: new THREE.Vector3(FORUM.x - 3.6, 0.75, FORUM.z - 3.1), expr: t < T.n48 ? "smile" : "grin", sit: true, facing: 0, look: t < T.n48 ? -0.3 : 0 };
      // the first bottle
      if (inT(t, T.all - 0.1, T.would - 0.1)) {
        const k = ease(seg(t, T.picked - 0.15, T.bottle + 0.15));
        return { pos: R(7.6, -15.4), expr: k < 0.6 ? "neutral" : "grin", prop: ["bottle", k], facing: 0 };
      }
      return null;
    });
    this.people = [bittu];
    // the delegates (Bittu's seat on the front row is x = -3.6)
    let n = 0;
    for (const [z, y, cnt] of [[-2.2, 0, 7], [-7.2, 0.6, 8]] as const) for (let k = 0; k < cnt; k++) {
      const x = (k - (cnt - 1) / 2) * 3.6; if (Math.abs(x + 3.6) < 0.1 && z === -2.2) continue;
      const i = n++, o = SUITS[i % SUITS.length];
      const exprs: Expr[] = ["smile", "neutral", "smile_closed", "grin"];
      this.people.push(new Person(o, 60 + i, (t) => inT(t, T.now - 0.1, T.all - 0.1) ? { pos: new THREE.Vector3(FORUM.x + x, y + 0.75, FORUM.z + z - 0.9), sit: true, expr: exprs[(i + Math.floor(t / 2.2)) % 4], look: hrand(i, 1) - 0.5, facing: 0, wave: i % 4 === 1 && t > T.n48 ? 0.4 + 0.3 * Math.abs(Math.sin(t * 4 + i)) : undefined } : null));
    }
    for (const p of this.people) this.group.add(p.group);
    // the town on the far bank, Moscow passers-by
    this.walkers = [
      new Walker(TOWN[0], 71, RIVER.x - 20, RIVER.z + 19.6, 9, 1.0, "river"), new Walker(TOWN[1], 72, RIVER.x + 6, RIVER.z + 19.9, 8, -0.9, "river"),
      new Walker(TOWN[2], 73, RIVER.x + 30, RIVER.z + 19.4, 7, 0.7, "river"), new Walker(TOWN[3], 74, RIVER.x - 2, RIVER.z + 20.2, 10, 1.1, "river"),
      new Walker(TOWN[4], 75, RIVER.x - 40, RIVER.z + 19.8, 9, -1.2, "river"), new Walker(TOWN[1], 76, RIVER.x + 18, RIVER.z - 19.5, 5, 0.8, "river"),
      new Walker(COATS[0], 81, MOSCOW.x - 6, MOSCOW.z - 8, 9, 1.2, "moscow"), new Walker(COATS[1], 82, MOSCOW.x + 8, MOSCOW.z - 2, 7, -1.0, "moscow"),
      new Walker(COATS[2], 83, MOSCOW.x - 2, MOSCOW.z - 13, 10, 0.9, "moscow"), new Walker(COATS[0], 84, MOSCOW.x + 14, MOSCOW.z + 2, 6, -1.1, "moscow"),
    ];
    for (const w of this.walkers) this.group.add(w.group);
    this.group.add(this.dr.group, this.dr.hole);
  }
  update(t: number, cam: THREE.PerspectiveCamera, world: World, set: string, dr: DrPose | null | undefined) {
    const sun = world.sun.position.clone().sub(world.sun.target.position).normalize();
    for (const p of this.people) p.update(t, cam, sun);
    for (const w of this.walkers) w.update(t, cam, sun, set);
    this.dr.update(t, cam, dr, set);
  }
}
