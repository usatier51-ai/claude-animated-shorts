// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, GUARD, SHW, CHART, procAt, DRESS as DR } from "./story";
import { type World } from "./world";

/** no arrival swoop on the tight shots (scoreboard, TV set, wagon wheel, chart, scaffold); the scoreboard holds its size */
export const RIG: RigOpts = { noArrive: [0, 2, 7, 14, 20, 21, 24, 25, 26], noWhip: [3, 28], noPush: [0, 7, 14] };
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "motes"];
export function fxAt(_t: number, set: string, _mood: string) {
  const inside = set === "dress" || set === "home";
  return {
    motes: (inside ? "motes" : "dust") as MoteKind,
    moteAmt: set === "dress" ? 1.0 : inside ? 0.8 : 0.3,
    cloud: "#fff8ee", cloudAmt: inside ? 0 : 0.55,
    moon: 0, moonDir: new THREE.Vector3(0.3, 0.42, -1),
    haze: inside ? 0 : set === "lords" ? 0.12 : 0.16,
    wb: set === "home" ? [1.06, 1.0, 0.88] : set === "dress" ? [1.04, 1.0, 0.92] : set === "lords" ? [1.04, 1.0, 0.93] : [1.02, 1.0, 0.96],
  };
}
/** the batsmen walking back past the pavilion gate, one name each (as cast.ts walks them) */
const NAMES: [string, number][] = [["SRIKKANTH", T.srik], ["AMARNATH", T.amar], ["PATIL", T.patil], ["YASHPAL", T.yash]];
const walker = (k: number) => (t: number): [number, number, number] => { const p = procAt(k, t); return [p.x, 2.12, p.z]; };
export const CHIPS: Chip[] = [
  ...NAMES.map(([text, t0], k): Chip => ({ t0: t0 - 0.05, t1: (NAMES[k + 1]?.[1] ?? T.fiveDown) - 0.12, at: walker(k), text, kind: "tape" })),
  { t0: 14.6, t1: T.then1 - 0.2, at: [GUARD.x + 0.15, 0.95, GUARD.z + 0.25], text: "LBW!", kind: "val" },
  { t0: T.shower + 0.05, t1: T.rushed - 0.2, at: [SHW - 0.45, 1.72, 0.9], text: "17 FOR 5!", kind: "tape" },
  { t0: T.highest + 0.15, t1: T.india2 - 0.2, at: [CHART.x - 1.4, 3.2, CHART.z + 0.4], text: "171*", kind: "val" },
  { t0: T.oneDay + 0.55, t1: T.india2 - 0.2, at: [CHART.x + 1.4, 3.2, CHART.z + 0.4], text: "175*", kind: "tape" },
  { t0: T.getUp - 0.15, t1: T.one75 - 0.2, at: [DR.x + 1.0, 1.72, 1.1], text: "SIT DOWN!", kind: "val" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }
export const INSERTS: Insert[] = [];
export function makeExtras(_world: World) { return { group: new THREE.Group(), update(_t: number, _cam: THREE.Camera) {} }; }
