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
