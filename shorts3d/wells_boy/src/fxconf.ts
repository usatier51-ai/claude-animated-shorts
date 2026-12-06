// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, set dressing, grade.
import * as THREE from "three";
import { poles, fence, clutter, type RigOpts, type MoteKind, type Chip } from "./lib/fx";
import { T, JAR, PUMP, RYAN_HOME, groundY } from "./story";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["motes", "dust"];
export function fxAt(t: number, set: string, mood: string) {
  return {
    motes: (set === "home" || set === "class" ? "motes" : set === "map" ? "none" : "dust") as MoteKind,
    moteAmt: set === "school" ? 0.6 : 1,
    cloud: mood === "autumn" ? "#fff1e4" : "#ffffff",
    cloudAmt: set === "map" || set === "class" ? 0 : 1,
    moon: 0, moonDir: undefined as any,
    haze: set === "map" || set === "class" ? 0 : 0.3,
    wb: set === "map" ? [1, 1, 1] : mood === "hot" || mood === "autumn" ? [0.87, 0.97, 1.18] : [0.92, 0.98, 1.1],
  };
}
const gy = (x: number, z: number) => groundY(x, z);
export const CHIPS: Chip[] = [
  { t0: T.hours, t1: T.he - 0.15, at: [600.5, gy(600.5, -2) + 2.4, -2], text: "HOURS", kind: "val" },
  { t0: T.clean + 0.1, t1: T.he - 0.15, at: [602.0, gy(602, -2) + 1.6, -2], text: "", kind: "no" },
  { t0: T.helped, t1: T.in99 - 0.15, at: [JAR.x - 0.6, JAR.y + 0.9, JAR.z], text: "", kind: "ok" },
  { t0: T.first + 0.1, t1: T.that - 0.15, at: [PUMP.x, gy(PUMP.x, PUMP.z) + 2.4, PUMP.z], text: "WELL #1", kind: "val" },
];
void RYAN_HOME;
/** extra set dressing: a yard fence, poles with wires over the savanna, crates at the school */
export function DRESS() {
  const g = new THREE.Group();
  g.add(fence([-7, -9.5], [11, -9.5], gy, "#d9c7a4"));
  g.add(poles([[613, -8], [614.5, -22], [616, -36]], gy, 7));
  g.add(clutter(905.5, -6.5, gy, 4));
  g.add(poles([[880, -26], [897, -28], [914, -28], [931, -26]], gy, 7));
  return g;
}
