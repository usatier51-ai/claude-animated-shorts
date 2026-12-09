// Real 3D props for the flat character cards (style study 2, item "objects around the characters in 3D"): the card is
// drawn without its hand prop (bodyFront { hide3d: true } still draws the fist), and a lit, ink-outlined mesh is built
// at the fist instead. Built in card pixels (600 x 1000, sole at y 975, u = head-width percent) and converted to the
// card plane in metres: X = (x - 300) * SU, Y = (975 - y) * SU. Also 3D versions of the Dr.'s magnifier, piggy bank and
// seedling (in his card units: height 1).
import * as THREE from "three";
import type { Prop } from "./toon";

export const PROP3D = new Set(["sapling", "jerrycan", "firewood", "envelope", "sack", "bottle", "rake", "spade", "hammer", "tamp"]);
export const propName = (p: Prop) => (Array.isArray(p) ? p[0] : p) as string | null;
export const is3d = (p: Prop) => { const n = propName(p); return !!n && PROP3D.has(n); };

const mats = new Map<string, THREE.Material>();
const M = (c: string, opts: THREE.MeshLambertMaterialParameters = {}) => {
  const k = c + JSON.stringify(opts);
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.28), ...opts }));
  return mats.get(k)!;
};
const IRON = new THREE.MeshLambertMaterial({ color: "#4a4c52", emissive: new THREE.Color("#14161a") });
function mesh(g: THREE.BufferGeometry, m: THREE.Material) { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; }
/** cylinder from a to b (any units) */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 8) {
  const d = b.clone().sub(a), L = d.length();
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}

/** Build the 3D prop held at card pixel (hx, hy); rot = the upper-body rotation [rad, cx, cy] the card was drawn with. */
export function buildHandProp(prop: Prop, hx: number, hy: number, u: number, SU: number, rot: [number, number, number] | null) {
  const g = new THREE.Group();
  const n = propName(prop), k = Array.isArray(prop) ? Math.min(1, Math.max(0, prop[1])) : 0;
  const R = (x: number, y: number): [number, number] => {
    if (!rot) return [x, y];
    const [a, cx, cy] = rot, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  };
  const P = (x: number, y: number, z = 0) => { const [X, Y] = R(x, y); return new THREE.Vector3((X - 300) * SU, (975 - Y) * SU, z * u * SU); };
  const U = u * SU;
  const box = (w: number, h: number, d: number, at: THREE.Vector3, m: THREE.Material, rz = 0) => { const o = mesh(new THREE.BoxGeometry(w * U, h * U, d * U), m); o.position.copy(at); o.rotation.z = rz - (rot ? rot[0] : 0); return o; };
  if (n === "sapling") {
    const ball = mesh(new THREE.SphereGeometry(13 * U, 12, 9), M("#7a5434")); ball.scale.set(1, 0.85, 1); ball.position.copy(P(hx, hy + 6 * u)); g.add(ball);
    g.add(rod(P(hx, hy - 2 * u), P(hx + 2 * u, hy - 50 * u), 1.6 * U, M("#4f7a2a")));
    for (const [lx, ly, a] of [[-11, -30, -0.6], [12, -38, 0.6], [-9, -48, -0.4], [8, -55, 0.3], [0, -60, 0]] as const) {
      const lf = mesh(new THREE.SphereGeometry(1, 10, 6), M("#5fb04a")); lf.scale.set(10 * U, 5 * U, 3 * U); lf.position.copy(P(hx + lx * u, hy + ly * u, 1)); lf.rotation.z = -a - (rot ? rot[0] : 0); g.add(lf);
    }
  } else if (n === "jerrycan") {
    const c = P(hx, hy + 30 * u, 0);
    g.add(box(46, 56, 22, c, M("#f2c230")));
    g.add(box(48, 4, 23, P(hx, hy + 20 * u), M("#d9a820")));
    g.add(box(48, 4, 23, P(hx, hy + 44 * u), M("#d9a820")));
    const cap = mesh(new THREE.CylinderGeometry(6 * U, 6 * U, 8 * U, 10), M("#2f78c4")); cap.position.copy(P(hx + 12 * u, hy - 2 * u)); g.add(cap);
    const hnd = mesh(new THREE.TorusGeometry(8 * U, 2.4 * U, 6, 12, Math.PI), M("#d9a820")); hnd.position.copy(P(hx - 4 * u, hy + 2 * u)); g.add(hnd);
  } else if (n === "firewood") {
    const cols = ["#8a5a34", "#a8784a", "#6b4a32"];
    for (let q = 0; q < 7; q++) { const o = (q - 3) * 4.5; g.add(rod(P(hx - 46 * u, hy - 26 * u + o * u, (q % 3 - 1) * 4), P(hx + 46 * u, hy + 18 * u + o * u, ((q + 1) % 3 - 1) * 4), 2.6 * U, M(cols[q % 3]), 6)); }
    g.add(box(6, 40, 16, P(hx, hy), M("#d9c9a0"), 0.45));
  } else if (n === "envelope") {
    g.add(box(38, 24, 1.6, P(hx + 15 * u, hy - 10 * u, 1), M("#fbf7ee")));
    const seal = mesh(new THREE.CylinderGeometry(4 * U, 4 * U, 1.2 * U, 12), M("#e94f3a")); seal.rotation.x = Math.PI / 2; seal.position.copy(P(hx + 15 * u, hy - 8 * u, 2)); g.add(seal);
  } else if (n === "sack") {
    const s = mesh(new THREE.SphereGeometry(1, 14, 10), M("#d9c9a0")); s.scale.set(23 * U, 27 * U, 16 * U); s.position.copy(P(hx, hy + 28 * u)); g.add(s);
    const tie = mesh(new THREE.CylinderGeometry(7 * U, 10 * U, 8 * U, 10), M("#c4b285")); tie.position.copy(P(hx, hy + 2 * u)); g.add(tie);
    g.add(rod(P(hx + 6 * u, hy + 2 * u), P(hx + 9 * u, hy - 12 * u), 3.5 * U, M("#5aa0d8"), 8));
    g.add(rod(P(hx - 7 * u, hy + 2 * u), P(hx - 12 * u, hy - 8 * u), 3.5 * U, M("#e94f6a"), 8));
  } else if (n === "bottle") {
    const b = mesh(new THREE.CylinderGeometry(6.5 * U, 6.5 * U, 28 * U, 12), M("#bfe3f5", { transparent: true, opacity: 0.85 })); b.position.copy(P(hx, hy - 17 * u)); g.add(b);
    const lab = mesh(new THREE.CylinderGeometry(6.8 * U, 6.8 * U, 7 * U, 12), M("#e94f3a")); lab.position.copy(P(hx, hy - 16 * u)); g.add(lab);
    const cap = mesh(new THREE.CylinderGeometry(3.2 * U, 3.2 * U, 8 * U, 10), M("#2f7fd0")); cap.position.copy(P(hx, hy - 35 * u)); g.add(cap);
  } else if (n === "rake") {
    const bx = hx + (10 + 26 * k) * u, by = 975 - 8 * u;
    g.add(rod(P(hx - 30 * u, hy - 50 * u), P(bx, by - 6 * u), 2.1 * U, M("#b8864e")));
    g.add(box(44, 6, 7, P(bx, by - 5 * u), M("#7d848c")));
    for (let q = -20; q <= 20; q += 8) g.add(rod(P(bx + q * u, by - 3 * u), P(bx + q * u, by + 6 * u, 3), 1 * U, M("#5d636b"), 5));
  } else if (n === "tamp") {
    // the tamping iron: 1.1 m of round iron, 3.2 cm thick, tapering to a point at the top; its butt in the drill hole
    const top = P(hx, 975 - 1.1 / SU + 0.0), bot = P(hx, 975 + 0.08 / SU);
    g.add(rod(bot, P(hx, 975 - 0.85 / SU), 0.016, IRON));
    const cone = mesh(new THREE.CylinderGeometry(0.004, 0.016, 0.25, 8), IRON); cone.position.copy(top).add(new THREE.Vector3(0, -0.125, 0)); g.add(cone);
  } else if (n === "spade") {
    const bx = hx + 14 * u, by = 975 - 26 * u + 18 * u * k;
    g.add(rod(P(hx - 2 * u, hy - 16 * u), P(bx, by - 26 * u), 2.3 * U, M("#9a6a3a")));
    g.add(box(14, 4, 4, P(hx - 2 * u, hy - 16 * u), M("#9a6a3a")));
    const bl = mesh(new THREE.BoxGeometry(26 * U, 32 * U, 2 * U), M("#9aa3ad")); bl.position.copy(P(bx, by - 12 * u)); bl.rotation.set(0.25, 0, -(rot ? rot[0] : 0)); g.add(bl);
  } else if (n === "hammer") {
    const ang = ((-70 + 105 * k) * Math.PI) / 180;
    const rp = (x: number, y: number): [number, number] => [hx + (x - hx) * Math.cos(ang) - (y - hy) * Math.sin(ang), hy + (x - hx) * Math.sin(ang) + (y - hy) * Math.cos(ang)];
    const a = rp(hx, hy + 12 * u), b = rp(hx, hy - 44 * u), h = rp(hx + 4 * u, hy - 50 * u);
    g.add(rod(P(a[0], a[1]), P(b[0], b[1]), 2.6 * U, M("#8a5a34")));
    g.add(box(34, 16, 14, P(h[0], h[1]), M("#7d848c"), -ang));
  }
  return g;
}

// ---------------------------------------------------------------- the Dr.'s props (card units, height 1)
/** magnifying glass: grip at the origin (his fist), lens up and to the left like the 2D one */
export function magnifier3d() {
  const g = new THREE.Group();
  const lens = new THREE.Vector3(-0.39, 0.447, 0.02), edge = new THREE.Vector3(-0.204, 0.253, 0.02);
  g.add(rod(new THREE.Vector3(0.02, -0.03, 0.02), edge, 0.032, M("#7a4a26"), 10));
  g.add(rod(edge.clone().lerp(lens, 0.12), edge, 0.024, M("#c9a24a"), 8));
  const rim = mesh(new THREE.TorusGeometry(0.264, 0.026, 10, 40), M("#c9a24a")); rim.position.copy(lens); g.add(rim);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.018, 36), new THREE.MeshPhongMaterial({ color: "#b9e4ff", transparent: true, opacity: 0.32, shininess: 120, specular: new THREE.Color("#ffffff"), depthWrite: false }));
  glass.rotation.x = Math.PI / 2; glass.position.copy(lens); g.add(glass);
  return g;
}
/** piggy bank held in the fist, a coin in its slot */
export function piggy3d() {
  const g = new THREE.Group(), pink = M("#f2a6c8"), dark = M("#d97ca8");
  const body = mesh(new THREE.SphereGeometry(0.2, 18, 12), pink); body.scale.set(1.25, 1, 1); body.position.set(-0.02, 0.2, 0.08); g.add(body);
  const snout = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.07, 14), dark); snout.rotation.z = Math.PI / 2; snout.position.set(-0.29, 0.2, 0.1); g.add(snout);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.05, 0.09, 4), dark); ear.position.set(-0.15, 0.37, 0.08 + s * 0.07); g.add(ear);
    for (const fx of [-0.14, 0.12]) { const leg = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), dark); leg.position.set(fx, 0.03, 0.08 + s * 0.09); g.add(leg); }
  }
  const eye = mesh(new THREE.SphereGeometry(0.018, 8, 6), M("#1a1a1a")); eye.position.set(-0.2, 0.28, 0.2); g.add(eye);
  const coin = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 16), M("#f2c230", { emissive: "#5a4000" })); coin.rotation.x = Math.PI / 2; coin.position.set(0.02, 0.43, 0.08); coin.name = "coin"; g.add(coin);
  return g;
}
/** seedling in a ball of earth, held up in the fist */
export function sapling3d() {
  const g = new THREE.Group();
  const ball = mesh(new THREE.SphereGeometry(0.11, 14, 10), M("#6b4a2e")); ball.scale.set(1.15, 0.9, 1); ball.position.set(0.04, 0.08, 0.06); g.add(ball);
  g.add(rod(new THREE.Vector3(0.04, 0.12, 0.06), new THREE.Vector3(0.07, 0.48, 0.06), 0.012, M("#4f7a2a")));
  for (const [x, y, a] of [[-0.03, 0.27, 0.6], [0.13, 0.33, -0.6], [-0.01, 0.41, 0.4], [0.12, 0.45, -0.3], [0.07, 0.51, 0]] as const) {
    const lf = mesh(new THREE.SphereGeometry(1, 10, 6), M("#5fb04a")); lf.scale.set(0.07, 0.033, 0.022); lf.position.set(x, y, 0.07); lf.rotation.z = a; g.add(lf);
  }
  return g;
}
