// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth,
// macro close-ups and holograms.
import * as THREE from "three";
import { Holo, type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, TANK, MEMO, PARK, tauAt, frontAt, floodH } from "./story";
import type { World } from "./world";
import { NOINK } from "./lib/ink";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["snow", "pollen", "dust"];
const TF = TANK.z + TANK.r;
export function fxAt(t: number, set: string, mood: string) {
  const cold = set === "street" && t > T.inThe - 0.1 && t < T.died;
  return {
    motes: (set === "street" ? "snow" : set === "memo" ? "snow" : "pollen") as MoteKind,
    moteAmt: set === "street" ? (cold ? 0.9 : 0.35) : set === "memo" ? 0.5 : 0.6,
    cloud: set === "memo" ? "#4a5478" : set === "park" ? "#ffffff" : "#e8ecf2",
    cloudAmt: set === "memo" ? 0.5 : set === "park" ? 0.6 : 0.95,
    moon: set === "memo" ? 1 : 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: set === "street" ? 0.3 : set === "park" ? 0.2 : 0.05,
    wb: cold ? [0.9, 0.97, 1.12] : mood === "flood" ? [1.0, 0.98, 0.98] : set === "street" ? [0.95, 0.99, 1.08] : set === "memo" ? [1.05, 0.98, 0.94] : [1.02, 1.0, 0.97],
  };
}
export const CHIPS: Chip[] = [
  { t0: T.water - 0.05, t1: T.molasses - 0.1, at: [-2.2, 6.2, 26], text: "WATER", kind: "val" },
  { t0: T.water + 0.35, t1: T.molasses - 0.1, at: [0.6, 6.2, 26], text: "", kind: "no" },
  { t0: T.molasses - 0.05, t1: T.january - 0.12, at: [0, 6.5, 30], text: "MOLASSES", kind: "val" },
  { t0: T.years - 0.05, t1: T.company - 0.1, at: [1.2, 8.6, TF + 0.6], text: "LEAKS", kind: "val" },
  { t0: T.paint - 0.05, t1: T.show - 0.1, at: [-2.5, 11.5, TF + 0.4], text: "BROWN PAINT", kind: "val" },
  { t0: T.show - 0.05, t1: T.around - 0.15, at: [2.4, 7.0, TF + 0.6], text: "LEAKS HIDDEN", kind: "val" },
  { t0: T.explodes + 0.15, t1: T.aWave - 0.15, at: [-6, 17, TANK.z + 4], text: "BANG!", kind: "val" },
  { t0: T.foundations - 0.05, t1: T.drags - 0.1, at: [-14, 15.5, -18], text: "OFF ITS FOUNDATION", kind: "val" },
  { t0: T.thicker - 0.05, t1: T.trapped - 0.12, at: [-1.2, 2.8, 9.5], text: "THICKER IN THE COLD", kind: "val" },
  { t0: T.escape + 0.55, t1: T.died - 0.15, at: [0.6, 2.6, 10], text: "NO ESCAPE", kind: "val" },
  { t0: T.sweet - 0.05, t1: T.sweetest - 0.15, at: [PARK.x + 0.7, 2.3, PARK.z - 1], text: "SWEET", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }

// ---------------- macro close-ups and holograms ----------------
const onTank = (th: number, y: number, out = 0) => [TANK.x + (TANK.r + out) * Math.sin(th), y, TANK.z + (TANK.r + out) * Math.cos(th)];
/** macro close-ups with a racked, very shallow focus */
export const INSERTS: Insert[] = [
  // a leak: molasses oozing from a riveted seam and running down the grey steel
  { t0: T.leaked - 0.1, t1: T.years + 0.55, from: [onTank(0.16, 4.6, 1.5), onTank(0.1, 4.9)], to: [onTank(0.15, 4.2, 1.3), onTank(0.1, 4.2)], focus: [1.55, 1.35], cInf: 34 },
  // the seams give: rivets shoot out toward the lens
  { t0: T.explodes - 0.6, t1: T.explodes + 0.12, from: [onTank(0.5, 1.5, 8), onTank(0.25, 5.5)], to: [onTank(0.52, 1.4, 9.5), onTank(0.25, 6)], focus: [8.5, 10], cInf: 36 },
  // a man stuck to the chest in the cold molasses: focus racks from the sludge to his face
  { t0: T.trapped - 0.1, t1: T.escape + 0.5, from: [[2.5, 1.75, 16.2], [1.4, 0.9, 13.5]], to: [[2.2, 1.7, 15.7], [1.4, 1.3, 13.5]], focus: [1.4, 2.3], rack: [T.trapped + 0.2, T.trapped + 0.7], cInf: 34 },
  // the memorial: a candle flame, then focus racks back to the plaque
  { t0: T.died - 0.1, t1: T.died + 1.15, from: [[MEMO.x + 0.28, 0.3, MEMO.z + 0.5], [MEMO.x, 0.25, MEMO.z - 0.35]], to: [[MEMO.x + 0.22, 0.36, MEMO.z + 0.45], [MEMO.x, 0.6, MEMO.z - 0.9]], focus: [0.82, 1.45], rack: [T.died + 0.35, T.died + 0.8], cInf: 34 },
];
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** a wave profile (side view in z-y) extruded across the street: a curling crest */
function waveGeo(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-6, 0); s.lineTo(1.2, 0); s.bezierCurveTo(1.5, h * 0.4, 1.8, h * 0.8, 1.2, h * 1.02); s.bezierCurveTo(0.4, h * 1.15, -0.8, h * 1.05, -1.6, h * 0.82);
  s.bezierCurveTo(-2.6, h * 0.62, -4, h * 0.5, -6, h * 0.42); s.lineTo(-6, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 16 });
  g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0); // profile now in z (forward = +z), across x
  return g;
}
/** a glowing label sprite */
function label(text: string, col: string) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.font = "bold 92px Impact, Arial Black, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 14; g.strokeStyle = "rgba(0,30,40,0.85)"; g.strokeText(text, 256, 66); g.fillStyle = col; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.layers.set(NOINK); s.renderOrder = 60; s.scale.set(4, 1, 1); return s;
}
export function makeExtras(_world: World) {
  const group = new THREE.Group();
  // the hook: "it wasn't water" - a blue ghost of a water wave rides on the brown one, then winks out
  const wSrc = new THREE.Mesh(waveGeo(15, 6.5)); wSrc.updateMatrixWorld(true);
  const water = new Holo(wSrc, "#6fd8ff", false, 1.3); group.add(water.group);
  // "2 million gallons": an amber x-ray of the molasses inside the tank, filling from the bottom
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(TANK.r - 0.25, TANK.r - 0.25, TANK.h - 1.2, 40, 6)); fill.position.set(TANK.x, (TANK.h - 1.2) / 2 + 0.3, TANK.z); fill.updateMatrixWorld(true);
  const xray = new Holo(fill, "#ffb238", true, 1.1); group.add(xray.group);
  // "25 feet high": a cyan height gauge that rides the front of the wave
  const gauge = new THREE.Group(); group.add(gauge);
  const gm = new THREE.MeshBasicMaterial({ color: "#7ff4ff", transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const bar = (w: number, h: number, x: number, y: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); m.position.set(x, y, 0); m.layers.set(NOINK); m.renderOrder = 55; gauge.add(m); return m; };
  bar(0.12, 7.62, -1.6, 3.81); bar(4.4, 0.1, 0.6, 7.62);
  for (let k = 0; k <= 25; k++) bar(k % 5 === 0 ? 0.9 : 0.45, 0.05, -1.6 + (k % 5 === 0 ? 0.45 : 0.22), k * 0.3048);
  const gl = label("25 FT", "#9ff8ff"); gl.position.set(0.6, 8.4, 0); gl.scale.set(3, 0.75, 1); gauge.add(gl);
  // the sweet smell, decades later: amber scent ribbons curling up through the summer air
  const sSrc = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const x0 = PARK.x - 1.6 + k * 0.55, z0 = PARK.z - 2.4 + (k % 3) * 0.5, pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(x0 + 0.3 * Math.sin(u * 9 + k) + (PARK.x + 0.15 - x0) * u * u, 0.3 + u * 1.65, z0 + 0.25 * Math.cos(u * 7 + k) + (PARK.z - 0.9 - z0) * u * u)); }
    sSrc.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.028, 5)));
  }
  sSrc.updateMatrixWorld(true);
  const scent = new Holo(sSrc, "#ffc860", false, 1.3); group.add(scent.group);
  return {
    group,
    update(t: number, cam: THREE.Camera) {
      const tau = tauAt(t), Fz = TF + frontAt(tau);
      const wOn = seg(t, T.wasnt - 0.1, T.wasnt + 0.15) * (1 - seg(t, T.molasses - 0.25, T.molasses));
      water.group.position.set(0, 0, Fz - 1); water.update(t, wOn, seg(t, T.wasnt - 0.1, T.water));
      const xOn = seg(t, T.two - 0.15, T.two + 0.1) * (1 - seg(t, T.theTank - 0.35, T.theTank - 0.1));
      xray.update(t, xOn, seg(t, T.two - 0.1, T.molasses2 + 0.2));
      const gOn = seg(t, T.twentyfive - 0.1, T.twentyfive + 0.15) * (1 - seg(t, T.thirtyfive - 0.2, T.thirtyfive + 0.1));
      gauge.visible = gOn > 0.01; gm.opacity = 0.9 * gOn; (gl.material as THREE.SpriteMaterial).opacity = gOn;
      if (gauge.visible) { gauge.position.set(0, 0, Fz + 0.5); gauge.quaternion.copy((cam as THREE.PerspectiveCamera).quaternion); gauge.rotation.set(0, gauge.rotation.y, 0); gauge.scale.y = Math.min(1, floodH(0, Fz - 1.5, t) / 7.62) > 0 ? 1 : 1; }
      const sOn = seg(t, T.smelled - 0.4, T.smelled) * (1 - seg(t, T.sweetest - 0.4, T.sweetest - 0.1));
      scent.group.position.y = 0.25 * Math.sin(t * 1.2); scent.update(t, sOn, seg(t, T.smelled - 0.4, T.sweet + 0.3));
    },
  };
}
