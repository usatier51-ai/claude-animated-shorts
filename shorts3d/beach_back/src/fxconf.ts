// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, set dressing, grade.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip } from "./lib/fx";
import { T, AFROZ, groundY } from "./story";

export const RIG: RigOpts = {};
export const WARM_K = 0.4;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["motes", "dust"];
export function fxAt(t: number, set: string, mood: string) {
  return {
    motes: (mood === "haze" ? "dust" : "motes") as MoteKind,
    moteAmt: mood === "dusk" ? 0.5 : 0.8,
    cloud: mood === "dusk" ? "#ffb8c0" : mood === "gold" ? "#ffe2c8" : mood === "haze" ? "#d8d4cc" : "#ffffff",
    cloudAmt: 1,
    moon: 0, moonDir: undefined as any,
    haze: 0.3,
    wb: mood === "dusk" ? [0.95, 0.98, 1.06] : mood === "gold" ? [0.92, 0.98, 1.1] : [0.9, 0.98, 1.13],
  };
}
const gy = (x: number, z: number) => groundY(x, z);
export const CHIPS: Chip[] = [
  { t0: T.dirty, t1: T.in15 - 0.15, at: [-2.4, gy(-2.4, -15.5) + 0.9, -15.5], text: "", kind: "no" },
  { t0: T.neighbour, t1: T.every - 0.15, at: [AFROZ.x + 1.3, gy(AFROZ.x + 1.3, AFROZ.z) + 2.5, AFROZ.z], text: "2 PEOPLE", kind: "val" },
  { t0: T.hatched, t1: T.first - 0.15, at: [-0.2, gy(-0.2, -6) + 0.7, -6], text: "", kind: "ok" },
];
/** no extra dressing: the beach is already dense with litter, palms and towers */
export function DRESS() {
  const g = new THREE.Group();
  return g;
}

// ---------------- macro close-ups and holograms ----------------
import { Holo, Tape, type Insert } from "./lib/fx";
import type { World } from "./world";
const sg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const hr = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export const INSERTS: Insert[] = [
  // down in the litter at his feet; focus racks from the plastic up to Afroz and his neighbour picking it up
  { t0: T.elderly - 0.2, t1: T.every - 0.15, from: [[3.7, gy(3.7, -9.9) + 0.4, -9.8], [3.2, gy(3.2, -11) + 0.18, -11.0]], to: [[3.55, gy(3.5, -10) + 0.38, -9.95], [3.2, gy(3.2, -11) + 0.2, -11.0]], focus: [1.15, 2.4], rack: [T.elderly + 0.2, T.neighbour + 0.1], cInf: 36 },
];
/** x-ray: the turtle eggs glowing under the sand before they hatch */
export function makeExtras(_world: World) {
  const group = new THREE.Group(), src = new THREE.Group();
  const NESTS = [[-2.2, -9.5], [1.4, -10.4], [-0.2, -12.2], [3.0, -8.6], [-4.0, -11.0]];
  NESTS.forEach(([nx, nz], k) => {
    for (let i = 0; i < 14; i++) { const a = hr(i + k * 20, 1) * 6.28, r = hr(i + k * 20, 2) * 0.22; const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8)); e.position.set(nx + Math.cos(a) * r, gy(nx, nz) - 0.1 - hr(i + k * 20, 3) * 0.12, nz + Math.sin(a) * r); src.add(e); }
  });
  const xr = new Holo(src, "#5ff6ff", true, 3); group.add(xr.group);
  return { group, update(t: number, _cam: THREE.Camera) {
    const on = sg(t, T.andThen + 0.15, T.andThen + 0.4) * (1 - sg(t, T.hatched - 0.1, T.hatched + 0.2));
    xr.update(t, on, sg(t, T.andThen + 0.15, T.andThen + 0.8));
  } };
}
