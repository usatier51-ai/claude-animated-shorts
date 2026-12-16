// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, SLIP } from "./story";
import { type World } from "./world";

/** no arrival swoop on the hook, the aerial, the scoreboard and the tracking shots; the scoreboard holds its size */
export const RIG: RigOpts = { noArrive: [0, 2, 3, 4, 7, 15, 19, 22, 23, 26, 28], noWhip: [2, 28], noPush: [4, 7, 15, 19, 21, 22, 23, 26, 28] };
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "motes"];
export function fxAt(_t: number, set: string, _mood: string) {
  const inside = set === "studio", night = set === "night", nz = set === "nz", late = set === "late";
  return {
    motes: (inside ? "motes" : "dust") as MoteKind,
    moteAmt: inside ? 0.7 : night ? 0.5 : 0.3,
    cloud: nz ? "#e4e8ec" : late ? "#ffd8b8" : "#fff8ee", cloudAmt: inside || night ? 0 : nz ? 1.0 : 0.45,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: inside ? 0 : night ? 0.05 : nz ? 0.26 : late ? 0.2 : 0.16,
    wb: inside ? [1.0, 1.0, 1.03] : night ? [0.97, 1.0, 1.06] : nz ? [0.98, 1.0, 1.04] : late ? [1.06, 1.0, 0.9] : [1.02, 1.0, 0.96],
  };
}
export const CHIPS: Chip[] = [
  { t0: T.slip - 0.05, t1: T.gundappa - 0.2, at: [SLIP.x + 0.35, 1.95, SLIP.z], text: "FIRST SLIP", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }
export const INSERTS: Insert[] = [];
export function makeExtras(_world: World) { return { group: new THREE.Group(), update(_t: number, _cam: THREE.Camera) {} }; }
