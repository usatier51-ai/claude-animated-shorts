// Per-short settings for the shared style upgrades (lib/fx.ts): camera rig, particles, clouds, chips, grade warmth,
// macro close-ups and holograms.
import * as THREE from "three";
import { Holo, type RigOpts, type MoteKind, type Chip, type Insert } from "./lib/fx";
import { T, DESK, PHONE, BUTTON, CLOCK, SCREEN, YARD, SAT, PETROV, dawnAt, groundY } from "./story";
import type { World } from "./world";
import { NOINK } from "./lib/ink";

export const RIG: RigOpts = {};
export const WARM_K = 0.35;
export const MOTE_KINDS: Exclude<MoteKind, "none">[] = ["motes", "dust", "pollen"];
export function fxAt(t: number, set: string, mood: string) {
  const d = set === "yard" ? dawnAt(t) : 0;
  return {
    motes: (set === "bunker" ? "motes" : set === "yard" ? (d > 0.5 ? "pollen" : "dust") : "none") as MoteKind,
    moteAmt: set === "yard" && d < 0.5 ? 0.5 : 1,
    cloud: d > 0.3 ? "#ffd8c0" : "#5a6a9a",
    cloudAmt: set === "yard" ? 0.6 + 0.4 * d : 0,
    moon: set === "yard" ? 1 - d : 0, moonDir: new THREE.Vector3(-0.35, 0.38, -1),
    haze: set === "yard" ? 0.15 + 0.2 * d : 0,
    wb: mood === "alarm" ? [1.04, 0.97, 0.96] : set === "bunker" ? [0.92, 1.0, 1.08] : set === "space" ? [0.96, 1.0, 1.06] : d > 0.5 ? [1.0, 0.97, 1.02] : [0.86, 0.95, 1.18],
  };
}
export const CHIPS: Chip[] = [
  { t0: T.early - 0.05, t1: T.suddenly - 0.12, at: [SCREEN.x - 0.6, SCREEN.y - 0.5, SCREEN.z + 0.4], text: "EARLY WARNING", kind: "val" },
  { t0: T.report - 0.05, t1: T.union - 0.1, at: [PHONE.x, PHONE.y + 0.45, PHONE.z], text: "REPORT", kind: "val" },
  { t0: T.fire - 0.05, t1: T.but - 0.15, at: [PHONE.x - 0.1, PHONE.y + 0.45, PHONE.z], text: "WAR?", kind: "val" },
  { t0: T.falseA, t1: T.noProof - 0.05, at: [PHONE.x, PHONE.y + 0.45, PHONE.z], text: "", kind: "ok" },
  { t0: T.noProof - 0.02, t1: T.nothing - 0.15, at: [PHONE.x - 0.25, PHONE.y + 0.12, PHONE.z + 0.15], text: "NO PROOF", kind: "val" },
  { t0: T.right, t1: T.theM - 0.15, at: [PETROV.x + 0.45, 2.45, PETROV.z], text: "", kind: "ok" },
  { t0: T.satellite - 0.05, t1: T.petrov2 - 0.15, at: [SAT.x + 1.6, SAT.y + 0.9, SAT.z + 0.6], text: "SATELLITE", kind: "val" },
  { t0: T.medal - 0.05, t1: T.world2 - 0.1, at: [YARD.x - 1.4, groundY(YARD.x, YARD.z - 2.6) + 1.0, YARD.z - 2.6], text: "MEDAL", kind: "val" },
  { t0: T.time - 0.1, t1: T.world2 - 0.1, at: [YARD.x - 0.85, groundY(YARD.x, YARD.z - 2.6) + 1.05, YARD.z - 2.6], text: "", kind: "no" },
];
/** no extra dressing beyond the sets themselves */
export function DRESS() { return new THREE.Group(); }

// ---------------- macro close-ups and holograms ----------------
/** macro close-ups with a racked, very shallow focus */
export const INSERTS: Insert[] = [
  // the alarm: the СТАРТ lamp flashing on his desk, focus racks back to Petrov's shocked face
  { t0: T.suddenly - 0.1, t1: T.screams + 0.3, from: [[DESK.x + 0.1, 1.32, DESK.z + 1.45], [DESK.x - 0.35, 1.3, DESK.z + 0.3]], to: [[DESK.x + 0.1, 1.36, DESK.z + 1.3], [DESK.x - 0.05, 1.5, DESK.z - 0.6]], focus: [1.15, 3.2], rack: [T.alarm + 0.05, T.alarm + 0.4], cInf: 36 },
  // the red phone, his sweating face behind it: focus racks from the phone to him
  { t0: T.report - 0.1, t1: T.fire + 0.15, from: [[PHONE.x + 0.55, PHONE.y + 0.22, PHONE.z + 0.75], [PHONE.x, PHONE.y + 0.1, PHONE.z]], to: [[PHONE.x + 0.45, PHONE.y + 0.25, PHONE.z + 0.6], [PHONE.x - 0.3, PHONE.y + 0.55, PHONE.z - 0.6]], focus: [0.9, 1.9], rack: [T.union, T.union + 0.4], cInf: 36 },
  // the wall clock ticking in the silence
  { t0: T.nothing - 0.1, t1: T.hits + 0.35, from: [[CLOCK.x + 0.5, CLOCK.y - 0.1, CLOCK.z + 1.3], [CLOCK.x, CLOCK.y, CLOCK.z]], to: [[CLOCK.x + 0.35, CLOCK.y - 0.05, CLOCK.z + 1.1], [CLOCK.x, CLOCK.y, CLOCK.z]], focus: [1.2, 1.2], cInf: 30 },
  // the big red button under its glass cover: not pressed
  { t0: T.isNot - 0.1, t1: T.button + 0.45, from: [[BUTTON.x + 0.3, BUTTON.y + 0.3, BUTTON.z + 0.55], [BUTTON.x, BUTTON.y + 0.08, BUTTON.z]], to: [[BUTTON.x + 0.22, BUTTON.y + 0.25, BUTTON.z + 0.42], [BUTTON.x, BUTTON.y + 0.08, BUTTON.z]], focus: [1.6, 0.55], rack: [T.isNot, T.isNot + 0.45], cInf: 34 },
];
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** missile arcs as thin tubes: from x0..x1 at the floor of the screen, arcing up */
function arcs(n: number, seed: number, x0: number, x1: number, y0: number, z0: number, hMax: number) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial();
  const r = (k: number) => { const x = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < n; i++) {
    const a = new THREE.Vector3(x0 + r(i * 3) * 2.6, y0 + r(i * 3 + 1) * 1.6, z0 + r(i * 3 + 2) * 0.6), b = new THREE.Vector3(x1 - r(i * 5) * 2.6, y0 + 0.6 + r(i * 5 + 1) * 1.8, z0 + r(i * 5 + 2) * 0.6);
    const c = a.clone().lerp(b, 0.5); c.y += hMax * (0.6 + 0.4 * r(i * 7));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 24, 0.01 + 0.008 * r(i), 4), m); g.add(tube);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), m); head.position.copy(b); g.add(head);
  }
  g.updateMatrixWorld(true);
  return g;
}
/** a small missile shape (body, nose, fins) */
function missile(s: number) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 1.4 * s, 10), m); g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.4 * s, 10), m); nose.position.y = 0.9 * s; g.add(nose);
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.35 * s, 0.25 * s), m); f.position.set(Math.cos(k * 1.57) * 0.14 * s, -0.55 * s, Math.sin(k * 1.57) * 0.14 * s); f.rotation.y = -k * 1.57; g.add(f); }
  return g;
}
export function makeExtras(world: World) {
  const group = new THREE.Group();
  // a real first strike would be hundreds of missiles: a cyan hologram of a sky full of tracks in front of the screen
  const massSrc = arcs(60, 3, -4.0, 4.0, 1.5, SCREEN.z + 0.8, 5.5);
  const mass = new Holo(massSrc, "#6ff4ff", false, 1.2); group.add(mass.group);
  // the hook: the same storm of tracks flaring red over the map on "nuclear war"
  const warSrc = arcs(40, 9, -4.0, 4.0, 1.6, SCREEN.z + 0.7, 2.6);
  const war = new Holo(warSrc, "#ff5a40", false, 1.0); group.add(war.group);
  // the satellite's "missiles": ghost rockets rising off the sun glints, which turn out to be just light
  const ghostSrc = new THREE.Group();
  (world as any).glintAt.forEach((p: THREE.Vector3, k: number) => { const m = missile(1.4); m.position.copy(p).add(new THREE.Vector3(0, 1.2 + (k % 3) * 0.4, 0)); ghostSrc.add(m); });
  ghostSrc.updateMatrixWorld(true);
  const ghosts = new Holo(ghostSrc, "#ff6a50", false, 1.4); group.add(ghosts.group);
  // dashed sight lines from the satellite's telescope down to the glints (x-ray style)
  const dashes = new THREE.Group(); group.add(dashes);
  const dm = new THREE.MeshBasicMaterial({ color: "#8fe8ff", transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const lines: THREE.Mesh[] = [];
  for (let k = 0; k < 4 * 22; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), dm); d.layers.set(NOINK); dashes.add(d); lines.push(d); }
  return {
    group,
    update(t: number, _cam: THREE.Camera) {
      const mOn = seg(t, T.why + 0.35, T.why + 0.6) * (1 - seg(t, T.five2 + 0.2, T.missiles + 0.1));
      mass.update(t, mOn, seg(t, T.why + 0.35, T.why + 1.3));
      const wOn = seg(t, T.nuclear - 0.3, T.nuclear - 0.1) * (1 - seg(t, T.almost + 0.1, T.almost + 0.5));
      war.update(t, wOn, seg(t, T.nuclear - 0.3, T.nuclear + 0.4));
      const gOn = seg(t, T.theM - 0.05, T.theM + 0.2) * (1 - seg(t, T.sunlight + 0.2, T.bouncing + 0.2));
      ghosts.update(t, gOn, seg(t, T.theM - 0.05, T.theM + 0.6));
      const lOn = seg(t, T.satellite, T.satellite + 0.3) * (1 - seg(t, T.petrov2 - 0.4, T.petrov2 - 0.1));
      dashes.visible = lOn > 0.01; dm.opacity = 0.9 * lOn;
      if (dashes.visible) {
        const lens: THREE.Vector3 = (world as any).lensAt, G: THREE.Vector3[] = (world as any).glintAt;
        for (let k = 0; k < 4; k++) {
          const g = G[k * 2], dir = g.clone().sub(lens), L = dir.length(), u = dir.clone().normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
          for (let i = 0; i < 22; i++) {
            const m = lines[k * 22 + i], f0 = ((i + t * 3) % 22) / 22, len = (L / 22) * 0.55;
            m.position.copy(lens).addScaledVector(u, f0 * L + len / 2); m.quaternion.copy(q); m.scale.set(1, len, 1);
            m.visible = f0 < seg(t, T.satellite, T.mistook);
          }
        }
      }
    },
  };
}
