// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, GUARD, DELS, KEEPER, CATCH, DHONI_T, SANGA_T, CROWE_T, DRESS as DR, TOSS } from "./story";
import { type World } from "./world";

/** no arrival swoop on the screen shots, the aerial, the memorial and the tracking shots; the screen holds its size */
export const RIG: RigOpts = { noArrive: [0, 2, 8, 11, 12, 15, 17, 20, 22, 25, 30], noWhip: [2, 31], noPush: [0, 8, 11, 15, 25] };
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "motes"];
export function fxAt(_t: number, set: string, _mood: string) {
  const inside = set === "dress", night = set === "night";
  return {
    motes: (inside ? "motes" : "dust") as MoteKind,
    moteAmt: inside ? 0.8 : night ? 0.5 : 0.3,
    cloud: set === "dusk" ? "#ffd0b0" : "#fff8ee", cloudAmt: inside || night ? 0 : 0.5,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: inside ? 0 : night ? 0.05 : set === "dusk" ? 0.2 : 0.16,
    wb: inside ? [1.0, 1.0, 1.02] : night ? [0.97, 1.0, 1.06] : set === "dusk" ? [1.06, 1.0, 0.9] : [1.02, 1.0, 0.96],
  };
}
const head = (p: { x: number; z: number }, y = 2.15, dx = 0): [number, number, number] => [p.x + dx, y, p.z];
export const CHIPS: Chip[] = [
  { t0: T.heads - 0.05, t1: T.match - 0.15, at: head(SANGA_T, 2.15, 0.1), text: "HEADS!", kind: "tape" },
  { t0: T.hear - 0.05, t1: T.dhoni0 - 0.15, at: head(CROWE_T, 1.95, 0.42), text: "???", kind: "val" },
  { t0: T.tails - 0.05, t1: T.so - 0.15, at: head(DHONI_T, 2.15, -0.1), text: "TAILS?", kind: "val" },
  { t0: DELS[1].hit + 0.15, t1: T.then - 0.2, at: [GUARD.x + 0.3, 0.55, GUARD.z + 0.25], text: "LBW!", kind: "val" },
  { t0: DELS[2].hit + 0.5, t1: T.n31 - 0.2, at: [KEEPER.x - 0.45, 1.55, KEEPER.z + 0.5], text: "CAUGHT!", kind: "tape" },
  { t0: DELS[3].hit + 0.45, t1: T.everyone - 0.2, at: [CATCH.x + 0.2, 2.2, CATCH.z + 0.3], text: "CAUGHT!", kind: "tape" },
  { t0: T.idea - 0.15, t1: T.dhoni1 - 0.2, at: [DR.x - 1.9, 1.95, 1.0], text: "IDEA!", kind: "tape" },
  { t0: DELS[4].hit + 0.1, t1: T.dhoni2 - 0.2, at: [0.0, 1.05, 0.3], text: "BOWLED!", kind: "tape" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }
/** the second coin in the grass: heads again (a macro insert at the head of shot 9) */
const COIN2 = [TOSS.x + 0.12, 0.004, TOSS.z + 0.32];
export const INSERTS: Insert[] = [
  { t0: T.sri1 - 0.12, t1: T.won0 + 0.15, from: [[COIN2[0] + 0.3, 0.17, COIN2[2] + 0.42], COIN2], to: [[COIN2[0] + 0.22, 0.12, COIN2[2] + 0.32], COIN2], focus: [0.55, 0.4], rack: [T.sri1, T.sri1 + 0.3] },
];
export function makeExtras(_world: World) { return { group: new THREE.Group(), update(_t: number, _cam: THREE.Camera) {} }; }
