// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth.
import * as THREE from "three";
import { poles, fence, clutter, type RigOpts, type MoteKind, type Chip } from "./lib/fx";
import { T, greenAt, ROW, MEDAL, WANG_HILL, plantT, groundY } from "./story";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["dust", "pollen"];
export function fxAt(t: number, set: string, mood: string) {
  const lush = set === "land" ? greenAt(t) : 0;
  return {
    motes: (set === "map" ? "none" : set === "nursery" || lush > 0.5 ? "pollen" : "dust") as MoteKind,
    moteAmt: 1,
    cloud: mood === "dry" || mood === "stream" ? "#fff3e6" : "#ffffff",
    cloudAmt: set === "map" ? 0 : 1,
    moon: 0, moonDir: undefined as any,
    haze: set === "map" ? 0 : 0.3,
    wb: set === "map" ? [1, 1, 1] : mood === "dry" || mood === "stream" ? [0.86, 0.97, 1.2] : [0.92, 0.98, 1.1],
  };
}
const gy = (x: number, z: number) => { try { return groundY(x, z); } catch { return 0; } };
export const CHIPS: Chip[] = [
  { t0: T.farther + 0.1, t1: T.in77 - 0.15, at: [296.5, gy(296.5, -1) + 1.7, -1], text: "WATER", kind: "val" },
  { t0: T.farther + 0.35, t1: T.in77 - 0.15, at: [299.4, gy(299.4, -1) + 1.7, -1], text: "FIREWOOD", kind: "val" },
  { t0: T.paid + 0.15, t1: T.inown - 0.15, at: [ROW(2).x, gy(ROW(2).x, ROW(2).z) + 1.9, ROW(2).z], text: "PAID ✓", kind: "val" },
  { t0: plantT(4) + 0.2, t1: T.inown - 0.15, at: [ROW(4).x + 0.3, gy(ROW(4).x, ROW(4).z) + 0.9, ROW(4).z], text: "", kind: "ok" },
  { t0: T.nobel + 0.25, t1: T.her - 0.15, at: [MEDAL.x, MEDAL.y + 1.1, MEDAL.z], text: "2004", kind: "val" },
  { t0: T.first + 0.1, t1: T.her - 0.15, at: [WANG_HILL.x - 0.2, gy(WANG_HILL.x, WANG_HILL.z) + 2.6, WANG_HILL.z], text: "1ST", kind: "val" },
];
/** extra set dressing: poles with wires across the valleys, a fence around the nursery, sacks and cans */
export function DRESS() {
  const g = new THREE.Group();
  g.add(poles([[-40, -34], [-20, -36], [0, -37], [20, -36], [40, -34]], gy, 7));
  g.add(fence([592, -7.5], [609, -7.5], gy, "#b89a6a"));
  g.add(fence([592, -7.5], [592, 2], gy, "#b89a6a"));
  g.add(clutter(606.5, -5.5, gy, 3));
  g.add(clutter(286, -4, gy, 5));
  return g;
}
