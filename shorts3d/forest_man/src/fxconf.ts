// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, set dressing, grade.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip } from "./lib/fx";
import { T, ISLAND, J0, groundY } from "./story";

export const RIG: RigOpts = { noWhip: [5], noArrive: [5] };
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "pollen"];
export function fxAt(t: number, set: string, mood: string) {
  return {
    motes: (set === "studio" ? "none" : mood === "forest" ? "pollen" : "dust") as MoteKind,
    moteAmt: 1,
    cloud: mood === "hot" ? "#fff2e4" : "#ffffff",
    cloudAmt: set === "studio" ? 0 : 1,
    moon: 0, moonDir: undefined as any,
    haze: set === "studio" ? 0 : 0.3,
    wb: set === "studio" ? [1, 1, 1] : mood === "hot" ? [0.87, 0.97, 1.18] : [0.92, 0.98, 1.1],
  };
}
const I = (x: number, y: number, z: number): [number, number, number] => [ISLAND.x + x, ISLAND.y + y + Math.max(0, groundY(ISLAND.x + x, ISLAND.z + z)), ISLAND.z + z];
export const CHIPS: Chip[] = [
  { t0: T.heat - 0.06, t1: T.noTrees - 0.2, at: I(J0.x - 0.2, 1.0, J0.z - 1.2), text: "HEAT", kind: "val" },
  { t0: T.noTrees, t1: T.so - 0.2, at: I(J0.x, 3.5, J0.z), text: "NO TREES", kind: "val" },
  { t0: T.noShade, t1: T.so - 0.2, at: I(J0.x + 6, 2.0, J0.z), text: "", kind: "no" },
  { t0: T.oneSap, t1: T.more - 0.2, at: I(J0.x + 0.3, 1.75, J0.z + 0.6), text: "1 / DAY", kind: "val" },
];
export function DRESS() { return new THREE.Group(); }

// ---------------- macro close-ups and holograms ----------------
import { Holo, Tape, type Insert } from "./lib/fx";
import type { World } from "./world";
const sg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const hr = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const IY = (x: number, z: number) => ISLAND.y + Math.max(0, groundY(ISLAND.x + x, ISLAND.z + z));
export const INSERTS: Insert[] = [
  // macro on a dead snake on the burning sand; focus racks from Jadav behind onto the snake
  { t0: T.snakes - 0.1, t1: T.heat + 0.25, from: [[-5.75, IY(-5.75, -1.1) + 0.38, -1.1], [-6.5, IY(-6.5, 0.1) + 0.05, 0.1]], to: [[-5.95, IY(-5.95, -1.0) + 0.34, -1.0], [-6.5, IY(-6.5, 0.1) + 0.05, 0.1]], focus: [3.3, 1.35], rack: [T.snakes + 0.2, T.snakes + 0.6], cInf: 38 },
];
/** a hologram of the forest to come, rising over the bare island */
export function makeExtras(_world: World) {
  const group = new THREE.Group(), src = new THREE.Group();
  for (let i = 0; i < 70; i++) {
    const a = hr(i, 1) * Math.PI * 2, r = Math.sqrt(hr(i, 2)) * 0.8, x = Math.cos(a) * r * 40, z = Math.sin(a) * r * 18, y = IY(x, z), s = 1.2 + hr(i, 3) * 1.4;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 2.2 * s, 6)); tr.position.set(ISLAND.x + x, y + 1.1 * s, ISLAND.z + z); src.add(tr);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 * s, 0)); cr.position.set(ISLAND.x + x, y + 2.7 * s, ISLAND.z + z); src.add(cr);
  }
  const ghost = new Holo(src, "#7ff7c8", false); group.add(ghost.group);
  return { group, update(t: number, _cam: THREE.Camera) {
    const on = sg(t, T.noTrees + 0.3, T.noTrees + 0.55) * (1 - sg(t, T.so - 0.35, T.so - 0.12));
    ghost.update(t, on, sg(t, T.noTrees + 0.3, T.noShade + 0.3));
  } };
}
