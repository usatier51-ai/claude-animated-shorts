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
