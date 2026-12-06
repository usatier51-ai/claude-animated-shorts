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
