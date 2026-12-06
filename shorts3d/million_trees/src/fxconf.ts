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
  { t0: T.paid + 0.15, t1: T.inown - 0.15, at: [ROW(2).x, gy(ROW(2).x, ROW(2).z) + 1.9, ROW(2).z], text: "PAID ✓", kind: "val" },
  { t0: plantT(4) + 0.2, t1: T.inown - 0.15, at: [ROW(4).x + 0.3, gy(ROW(4).x, ROW(4).z) + 0.9, ROW(4).z], text: "", kind: "ok" },
];
/** extra set dressing: poles with wires across the valleys, a fence around the nursery, sacks and cans */
export function DRESS() {
  const g = new THREE.Group();
  g.add(poles([[-14, -20], [-22, -38], [-30, -56], [-38, -74]], gy, 7));
  g.add(fence([592, -7.5], [609, -7.5], gy, "#b89a6a"));
  g.add(fence([592, -7.5], [592, 2], gy, "#b89a6a"));
  g.add(clutter(606.5, -5.5, gy, 3));
  g.add(clutter(286, -4, gy, 5));
  return g;
}

// ---------------- macro close-ups and holograms ----------------
import { Holo, type Insert } from "./lib/fx";
import type { World } from "./world";
const MY = groundY(MEDAL.x, MEDAL.z) + MEDAL.y;
/** macro close-ups with a racked, very shallow focus */
export const INSERTS: Insert[] = [
  // the nursery: down among the seedling pots, focus racks from the seedlings out to the shade net and trees
  { t0: T.y77 + 0.6, t1: T.green - 0.12, from: [[598.7, 0.5, -5.7], [600.4, 0.22, -7.3]], to: [[599.1, 0.46, -5.85], [600.6, 0.22, -7.3]], focus: [1.3, 9], rack: [T.y77 + 1.0, T.y77 + 1.4], cInf: 40 },
  // the Nobel medal turning in close-up, the green hills melting behind it
  { t0: T.nobel + 0.25, t1: T.her - 0.12, from: [[3.1, MY + 0.25, -3.8], [2.0, MY, -6.0]], to: [[2.85, MY + 0.15, -4.0], [2.0, MY, -6.0]], focus: [9, 2.3], rack: [T.nobel + 0.3, T.nobel + 0.75], cInf: 38 },
];
/** a cyan hologram of the forest that stood on the far slopes, rising over the stumps once it has gone */
export function makeExtras(world: World) {
  const group = new THREE.Group();
  const src = new THREE.Group();
  for (const f of (world as any).forest as { tree: THREE.Object3D }[]) { const c = f.tree.clone(); c.rotation.set(0, 0, 0); c.scale.setScalar(1); src.add(c); }
  const ghost = new Holo(src, "#6ff4ff", false);
  group.add(ghost.group);
  return {
    group,
    update(t: number, _cam: THREE.Camera) {
      const on = seg(t, T.forests + 0.2, T.forests + 0.45) * (1 - seg(t, T.women - 0.3, T.women - 0.1));
      ghost.update(t, on, seg(t, T.forests + 0.2, T.forests + 1.1));
    },
  };
}
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
