// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, GUARD, CHART, bradAt } from "./story";
import { DUCK_OFF, type World } from "./world";

/** no arrival swoop on the stump-camera, chart, scoreboard and post-office shots (they are composed tight) */
export const RIG: RigOpts = { noArrive: [2, 5, 6, 12, 16, 18, 19, 20], noWhip: [3, 14, 22], noPush: [5, 6, 16] };
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "motes"];
export function fxAt(t: number, set: string, _mood: string) {
  const inside = set === "post" || set === "home";
  return {
    motes: (inside ? "motes" : "dust") as MoteKind,
    moteAmt: inside ? 0.8 : 0.35,
    cloud: "#fff6e8", cloudAmt: inside ? 0 : 0.5,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: inside ? 0 : 0.16,
    wb: set === "home" ? [1.06, 1.0, 0.88] : set === "post" ? [1.05, 0.99, 0.9] : [1.03, 1.0, 0.95],
  };
}
const duckAt = (t: number): [number, number, number] => {
  if (t < T.australia - 0.15) return [GUARD.x + 0.62 - 0.3, 0.72, GUARD.z + 0.05];
  const p = bradAt(t).pos; return [p.x + DUCK_OFF.x - 0.3, 0.72, p.z + DUCK_OFF.z];
};
export const CHIPS: Chip[] = [
  { t0: T.avg50 + 0.1, t1: T.fourMore - 0.25, at: [CHART.x - 2.1, 6.0, CHART.z], text: "≈ 50", kind: "val" },
  { t0: T.hundred1 - 0.25, t1: T.fourMore - 0.25, at: [CHART.x + 2.2, 10.9, CHART.z], text: "101.39", kind: "tape" },
  { t0: T.safely, t1: T.second - 0.2, at: [GUARD.x, 2.25, GUARD.z + 0.5], text: "", kind: "ok" },
  { t0: T.spins + 0.1, t1: T.andHits - 0.2, at: [0.5, 0.3, 0.2], text: "LEG-BREAK?", kind: "val" },
  { t0: T.other + 0.15, t1: T.andHits - 0.2, at: [0.27, 0.12, 4.45], text: "GOOGLY!", kind: "tape" },
  { t0: T.duck1 + 0.02, t1: T.duck1 + 0.95, at: duckAt, text: "QUACK!", kind: "val" },
  { t0: T.duck2 + 0.02, t1: T.duck2 + 0.85, at: duckAt, text: "QUACK!", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }
export const INSERTS: Insert[] = [];
export function makeExtras(_world: World) { return { group: new THREE.Group(), update(_t: number, _cam: THREE.Camera) {} }; }
