// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth,
// macro close-ups and holograms.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, HOLE, TOWN, CHILE, MUSEUM, ROAD, blastAt } from "./story";
import type { World } from "./world";
import { NOINK } from "./lib/ink";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "pollen", "motes"];
export function fxAt(t: number, set: string, _mood: string) {
  const s = blastAt(t), dusty = set === "cut" && s > 0 && s < 8 && t > T.spark;
  return {
    motes: (set === "cut" ? (dusty ? "dust" : "pollen") : set === "chile" ? "dust" : set === "museum" ? "motes" : "pollen") as MoteKind,
    moteAmt: dusty ? 1 : set === "museum" ? 0.6 : 0.4,
    cloud: set === "chile" ? "#ffffff" : "#f4f6fa", cloudAmt: set === "museum" ? 0 : set === "chile" ? 0.5 : 0.8,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: set === "chile" ? 0.25 : 0.2,
    wb: set === "museum" ? [1.04, 0.99, 0.93] : set === "chile" ? [1.03, 1.0, 0.96] : dusty ? [1.02, 0.99, 0.95] : [0.98, 1.0, 1.02],
  };
}
export const CHIPS: Chip[] = [
  { t0: T.foreman - 0.05, t1: T.job - 0.15, at: [HOLE.x - 0.1, 2.25, HOLE.z], text: "FOREMAN", kind: "val" },
  { t0: T.powder - 0.05, t1: T.longIron - 0.15, at: [HOLE.x + 0.05, 1.55, HOLE.z], text: "BLASTING POWDER", kind: "val" },
  { t0: T.early + 0.1, t1: T.rockets - 0.15, at: [HOLE.x, 3.4, HOLE.z - 0.5], text: "BOOM!", kind: "val" },
  { t0: T.conscious - 0.05, t1: T.within - 0.15, at: [HOLE.x + 0.15, 0.9, HOLE.z + 0.75], text: "STILL CONSCIOUS", kind: "val" },
  { t0: T.ox - 0.05, t1: T.doctor - 0.15, at: [ROAD.x0 + 3.5, 2.4, ROAD.z], text: "OX CART", kind: "val" },
  { t0: T.doctor + 0.05, t1: T.greets - 0.1, at: [TOWN.x + 4.5, 2.6, 5.6], text: "THE DOCTOR", kind: "val" },
  { t0: T.front - 0.05, t1: T.once - 0.15, at: [TOWN.x - 6.75, 2.55, 2.4], text: "FRONT OF THE BRAIN", kind: "val" },
  { t0: T.once - 0.05, t1: T.short - 0.1, at: [TOWN.x - 6, 2.35, 2], text: "POLITE", kind: "val" },
  { t0: T.once + 0.3, t1: T.short - 0.1, at: [TOWN.x - 5.2, 2.35, 2], text: "", kind: "no" },
  { t0: T.crude - 0.1, t1: T.theySaid - 0.1, at: [TOWN.x - 6, 2.4, 2], text: "#@$%!", kind: "val" },
  { t0: T.demanding - 0.05, t1: T.today - 0.15, at: [CHILE.x + 1.6, 3.6, 0], text: "6 HORSES · 100+ MILES", kind: "val" },
  { t0: T.personality - 0.1, t1: T.oneAcc - 0.15, at: [MUSEUM.x + 0.25, 2.85, 0.3], text: "PERSONALITY", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }

// ---------------- macro close-ups ----------------
const H = (x: number, y: number, z: number) => [HOLE.x + x, HOLE.y + y, HOLE.z + z];
export const INSERTS: Insert[] = [
  // a spark where iron strikes rock
  { t0: T.spark - 0.1, t1: T.early + 0.1, from: [H(0.5, 0.36, 0.55), H(0, 0.14, 0)], to: [H(0.4, 0.3, 0.45), H(0, 0.14, 0)], focus: [0.5, 0.42], cInf: 34 },
];
/** a glowing label sprite */
function label(text: string, col: string) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.font = "bold 92px Impact, Arial Black, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 14; g.strokeStyle = "rgba(0,30,40,0.85)"; g.strokeText(text, 256, 66); g.fillStyle = col; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.layers.set(NOINK); s.renderOrder = 60; s.scale.set(4, 1, 1); return s;
}
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export function makeExtras(_world: World) {
  const group = new THREE.Group();
  // "over a meter long": a cyan dimension line beside the iron, 1.1 M
  const dim = new THREE.Group(); group.add(dim);
  const dm = new THREE.MeshBasicMaterial({ color: "#7ff4ff", transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const bar = (w: number, h: number, x: number, y: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dm); m.position.set(x, y, 0); m.layers.set(NOINK); m.renderOrder = 55; dim.add(m); return m; };
  bar(0.012, 1.1, 0, 0.55); bar(0.12, 0.012, 0, 0); bar(0.12, 0.012, 0, 1.1);
  for (let k = 1; k < 11; k++) bar(k % 5 === 0 ? 0.07 : 0.04, 0.006, 0.02, k * 0.1);
  const dl = label("1.1 M", "#9ff8ff"); dl.position.set(0.0, 1.22, 0); dl.scale.set(0.5, 0.125, 1); dim.add(dl);
  const kl = label("6 KG", "#ffd27a"); kl.position.set(0.0, 0.5, 0); kl.scale.set(0.42, 0.105, 1); dim.add(kl);
  return {
    group,
    update(t: number, cam: THREE.Camera) {
      const on = seg(t, T.over - 0.1, T.over + 0.15) * (1 - seg(t, T.spark - 0.35, T.spark - 0.1));
      dim.visible = on > 0.01; dm.opacity = 0.9 * on; (dl.material as THREE.SpriteMaterial).opacity = on; (kl.material as THREE.SpriteMaterial).opacity = on * seg(t, T.six - 0.1, T.six + 0.1);
      if (dim.visible) {
        const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); right.y = 0; right.normalize();
        dim.position.set(HOLE.x, 0.12, HOLE.z).addScaledVector(right, -0.32);
        dim.quaternion.copy((cam as THREE.PerspectiveCamera).quaternion); dim.rotation.set(0, dim.rotation.y, 0);
        const e = new THREE.Euler().setFromQuaternion((cam as THREE.PerspectiveCamera).quaternion, "YXZ"); dim.rotation.set(0, e.y, 0);
      }
    },
  };
}
