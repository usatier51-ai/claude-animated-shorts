// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, set dressing, grade.
import * as THREE from "three";
import { fence, clutter, type RigOpts, type MoteKind, type Chip } from "./lib/fx";
import { T, VILLAGE, HOSP, groundY } from "./story";

export const RIG: RigOpts = {};
export const WARM_K = 0.4;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "rain", "motes"];
export function fxAt(t: number, set: string, mood: string) {
  return {
    motes: (mood === "rain" ? "rain" : mood === "night" ? "none" : "dust") as MoteKind,
    moteAmt: mood === "night" ? 0.5 : 1,
    cloud: mood === "dusk" ? "#ffcfc4" : mood === "night" ? "#55669a" : mood === "rain" ? "#8f9bab" : "#ffffff",
    cloudAmt: mood === "night" ? 0.55 : 1,
    moon: mood === "night" ? 1 : 0, moonDir: new THREE.Vector3(-0.3, 0.2, 1),
    haze: mood === "night" ? 0.1 : 0.3,
    wb: mood === "dusk" ? [0.92, 0.98, 1.1] : mood === "night" ? [0.95, 1, 1.05] : [0.88, 0.97, 1.16],
  };
}
const gy = (x: number, z: number) => groundY(x, z);
export const CHIPS: Chip[] = [
  { t0: T.doctor, t1: T.road - 0.15, at: [HOSP.x, gy(HOSP.x, HOSP.z) + 6, HOSP.z], text: "DOCTOR", kind: "val" },
  { t0: T.across, t1: T.road - 0.15, at: [VILLAGE.x, gy(VILLAGE.x, VILLAGE.z) + 5, VILLAGE.z], text: "HOME", kind: "val" },
];
/** extra set dressing: a fence and some sacks and pots by the hut */
export function DRESS() {
  const g = new THREE.Group();
  g.add(fence([-7, -60], [-7, -47], gy, "#a88a62"));
  g.add(clutter(-3.2, -55.5, gy, 6));
  g.add(clutter(7.5, -47, gy, 2));
  return g;
}

// ---------------- macro close-ups and holograms ----------------
import { Holo, Tape, type Insert } from "./lib/fx";
import type { World } from "./world";
const sg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const hr = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const DY = groundY(0.6, -40.2, T.hammer + 0.1);
export const INSERTS: Insert[] = [
  // the hammer biting the rock: close on his hands, the rock face sharp behind, then focus pulls to the hammer
  { t0: T.hammer + 0.02, t1: T.people - 0.12, from: [[-0.6, DY + 1.25, -42.6], [0.45, DY + 1.35, -40.1]], to: [[-0.4, DY + 1.2, -42.45], [0.45, DY + 1.35, -40.1]], focus: [5, 2.6], rack: [T.hammer + 0.08, T.hammer + 0.35], cInf: 36 },
];
/** x-ray: the straight way through the mountain (dashes through the rock) while the road goes round; a tape
 *  measure along the finished pass and across it */
export function makeExtras(_world: World) {
  const group = new THREE.Group(), src = new THREE.Group(), yv = gy(0, -50) + 2.5;
  for (let z = -50; z <= 50; z += 4) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 2.4)); d.position.set(0, yv, z); src.add(d); }
  const xr = new Holo(src, "#6ff4ff", true, 1.6); group.add(xr.group);
  const segs: Tape[] = [];
  const N = 8;
  for (let i = 0; i < N; i++) { const z0 = -38 + (76 * i) / N, z1 = -38 + (76 * (i + 1)) / N; const a = new THREE.Vector3(-2.6, gy(-2.6, z0) + 0.06, z0), b = new THREE.Vector3(-2.6, gy(-2.6, z1) + 0.06, z1); const tp = new Tape(a, b, 1.0); segs.push(tp); group.add(tp.mesh); }
  const wide = new Tape(new THREE.Vector3(-4.4, gy(-4.4, 0) + 0.1, 0), new THREE.Vector3(4.4, gy(4.4, 0) + 0.1, 0), 1.0); group.add(wide.mesh);
  return { group, update(t: number, _cam: THREE.Camera) {
    const on = sg(t, T.doctor, T.doctor + 0.25) * (1 - sg(t, T.road - 0.3, T.road - 0.1));
    xr.update(t, on, sg(t, T.doctor, T.across + 0.3));
    const u = sg(t, T.m110 - 0.1, T.m110 + 0.9) * (t < T.journey - 0.1 ? 1 : 0);
    segs.forEach((s, i) => s.update(Math.min(1, Math.max(0, u * N - i))));
    wide.update(sg(t, T.wide9 - 0.1, T.wide9 + 0.5) * (t < T.journey - 0.1 ? 1 : 0));
  } };
}
