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

// ---------------- macro close-ups and holograms ----------------
import { Holo, Tape, type Insert } from "./lib/fx";
import type { World } from "./world";
const sg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const hr = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const JY = JAR.y + 0.3;
export const INSERTS: Insert[] = [
  // coins dropping into the jar, close and shallow; the porch melts behind
  { t0: T.d70 + 0.1, t1: T.well + 0.3, from: [[3.3, JY + 0.4, -3.45], [2.4, JY + 0.1, -5.2]], to: [[3.15, JY + 0.35, -3.6], [2.4, JY + 0.1, -5.2]], focus: [6, 1.95], rack: [T.d70 + 0.2, T.d70 + 0.6], cInf: 38 },
  // the first water out of the spout
  { t0: T.opened + 0.05, t1: T.school + 0.35, from: [[899.15, 1.2, -2.25], [900.0, 0.85, -3.45]], to: [[899.3, 1.15, -2.4], [900.0, 0.85, -3.45]], focus: [6, 1.45], rack: [T.opened + 0.1, T.opened + 0.45], cInf: 36 },
];
/** an x-ray of the well: the pipe going down through the ground to the water underneath */
export function makeExtras(_world: World) {
  const group = new THREE.Group(), src = new THREE.Group(), y0 = gy(PUMP.x, PUMP.z);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 7.5, 14)); pipe.position.set(PUMP.x, y0 - 3.5, PUMP.z); src.add(pipe);
  const aq = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12)); aq.scale.set(5.5, 0.8, 4); aq.position.set(PUMP.x, y0 - 7.6, PUMP.z); src.add(aq);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 18)); r.rotation.x = Math.PI / 2; r.position.set(PUMP.x, y0 - 0.6 - i * 1.15, PUMP.z); src.add(r); }
  const xr = new Holo(src, "#6ff4ff", true, 1.6); group.add(xr.group);
  return { group, update(t: number, _cam: THREE.Camera) {
    const on = sg(t, T.y1999 + 0.2, T.y1999 + 0.45) * (1 - sg(t, T.opened - 0.25, T.opened - 0.02));
    xr.update(t, on, sg(t, T.y1999 + 0.2, T.y1999 + 1.0));
  } };
}
