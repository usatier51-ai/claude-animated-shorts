// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, GUN, ROADZ, CAMP, OFFICE } from "./story";
import type { World } from "./world";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "motes"];
export function fxAt(t: number, set: string, _mood: string) {
  const office = set === "office", dream = set === "dream";
  const dusty = !office && (t > T.shooting && t < T.theMajor);
  return {
    motes: (office ? "motes" : "dust") as MoteKind,
    moteAmt: office ? 0.7 : dusty ? 1 : 0.45,
    cloud: dream ? "#fff2dc" : "#ffffff", cloudAmt: office ? 0 : 0.55,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: office ? 0 : 0.12,
    wb: office ? [1.05, 0.99, 0.9] : dream ? [1.06, 1.0, 0.88] : [1.03, 1.0, 0.95],
  };
}
const GZ = GUN.z, OX = OFFICE.x;
export const CHIPS: Chip[] = [
  { t0: T.trampling - 0.05, t1: T.fields + 0.3, at: [2.5, 1.5, -30.4], text: "CRUNCH!", kind: "val" },
  { t0: T.send - 0.05, t1: T.inNov - 0.2, at: [OX + 1.0, 1.55, -1.2], text: "SEND IN THE ARMY!", kind: "tape" },
  { t0: T.major + 0.1, t1: T.twoSold - 0.1, at: [Math.max(4.6, 11 - 1.3 * (T.major + 0.6 - (T.major - 0.2))), 2.25, ROADZ + 1.2], text: "MAJOR MEREDITH", kind: "val" },
  { t0: T.shooting, t1: T.split - 0.35, at: [GUN.x + 0.3, 1.25, GZ - 2.4], text: "BRRRT!", kind: "val" },
  { t0: T.month + 0.2, t1: T.soldiersSent - 0.15, at: [GUN.x + 0.1, 0.95, GZ - 0.15], text: "≈ 10 BULLETS PER EMU", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }
export const INSERTS: Insert[] = [];
export function makeExtras(_world: World) { return { group: new THREE.Group(), update(_t: number, _cam: THREE.Camera) {} }; }
