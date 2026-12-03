// The ISS lab module (interior racks, handrails, bags, laptop, light strips), its end window, the station exterior,
// the Earth and the stars. Units: metres. The module runs along z; its window end is at z = -6.
// World materials are twoTone (shade.ts); sky, stars, glows and light strips are self-lit and live on NOINK.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { rackTex, bagTex, mliTex, solarTex, earthTex, starTex, screenTex, glowTex } from "./paint";

export const HALF = 1.1;            // interior half size (2.2 m square cross-section)
export const Z_FRONT = -6.0;        // window end
export const Z_BACK = 6.0;
export const WIN = { y: 0.12, h: 0.5 }; // window centre height and half size
export const EARTH = { c: new THREE.Vector3(0, -62, -95), r: 55 };

const lam = (o: THREE.MeshLambertMaterialParameters, lift = 1) => twoTone(new THREE.MeshLambertMaterial(o), lift);

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.5);
  earth!: THREE.Mesh;
  floaters: { m: THREE.Object3D; p: THREE.Vector3; w: number; ph: number }[] = [];

  constructor() {
    const R = this.root;
    R.add(this.sun, this.sun.target, this.hemi);
    this.buildInterior();
    this.buildExterior();
    this.buildSpace();
  }

  private buildInterior() {
    const R = this.root;
    const racks = [0, 1, 2, 3, 4, 5].map((i) => rackTex(10 + i));
    const rackMats = racks.map((t) => lam({ map: t }));
    const frame = lam({ color: "#b9b4a8" });
    const n = 6, L = (Z_BACK - Z_FRONT) / n;
    // four rack walls of 6 racks each; each rack is its own box so the ink pass finds their edges
    for (let i = 0; i < n; i++) {
      const z = Z_FRONT + L * (i + 0.5);
      const m = rackMats[i % 6], m2 = rackMats[(i + 3) % 6];
      R.add(box(0.12, 1.7, L - 0.06, m, -HALF, 0, z));                // left
      R.add(box(0.12, 1.7, L - 0.06, m2, HALF, 0, z));                // right
      R.add(box(1.7, 0.12, L - 0.06, rackMats[(i + 1) % 6], 0, HALF, z));  // ceiling
      R.add(box(1.7, 0.12, L - 0.06, rackMats[(i + 4) % 6], 0, -HALF, z)); // floor
    }
    // corner standoffs (45 deg) with light strips on the two upper ones
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.9), toneMapped: true });
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const c = box(0.42, 0.1, Z_BACK - Z_FRONT, frame, sx * (HALF - 0.2), sy * (HALF - 0.2), 0);
      c.rotation.z = (sx * sy > 0 ? -1 : 1) * Math.PI / 4;
      R.add(c);
      if (sy > 0) {
        const s = box(0.18, 0.02, Z_BACK - Z_FRONT - 0.6, strip, sx * (HALF - 0.235), sy * (HALF - 0.235), 0);
        s.rotation.z = c.rotation.z;
        s.layers.set(NOINK);
        R.add(s);
      }
    }
    // end walls: back is a hatch, front has the window (square hole)
    const endMat = lam({ color: "#d8d1bf" });
    R.add(box(2.3, 2.3, 0.1, endMat, 0, 0, Z_BACK));
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), lam({ color: "#c7c1b2" }));
    hatch.rotation.x = Math.PI / 2; hatch.position.set(0, 0, Z_BACK - 0.08); R.add(hatch);
    const y0 = WIN.y - WIN.h, y1 = WIN.y + WIN.h;
    R.add(box(2.3, 1.15 - y1 + 0.05, 0.1, endMat, 0, (y1 + 1.15) / 2, Z_FRONT));
    R.add(box(2.3, y0 + 1.15, 0.1, endMat, 0, (y0 - 1.15) / 2, Z_FRONT));
    R.add(box(1.15 - WIN.h, 2 * WIN.h, 0.1, endMat, -(WIN.h + 1.15) / 2, WIN.y, Z_FRONT));
    R.add(box(1.15 - WIN.h, 2 * WIN.h, 0.1, endMat, (WIN.h + 1.15) / 2, WIN.y, Z_FRONT));
    // window frame (a short tunnel through both walls) + a round bezel
    const fr = lam({ color: "#5d6f8f" }), d = 0.34, zc = Z_FRONT - 0.06;
    R.add(box(2 * WIN.h + 0.16, 0.08, d, fr, 0, y1 + 0.04, zc));
    R.add(box(2 * WIN.h + 0.16, 0.08, d, fr, 0, y0 - 0.04, zc));
    R.add(box(0.08, 2 * WIN.h, d, fr, -WIN.h - 0.04, WIN.y, zc));
    R.add(box(0.08, 2 * WIN.h, d, fr, WIN.h + 0.04, WIN.y, zc));
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(WIN.h * 1.22, 0.05, 12, 48), lam({ color: "#3f4f6e" }));
    bezel.position.set(0, WIN.y, Z_FRONT + 0.07); R.add(bezel);
    // handrails (yellow), a few per wall
    const rail = lam({ color: "#f2c230" });
    const railAt = (x: number, y: number, z: number, horiz: boolean) => {
      const g = new THREE.Group();
      const bar = box(horiz ? 0.035 : 0.035, horiz ? 0.035 : 0.035, 0.5, rail, 0, 0, 0);
      const l1 = box(0.035, 0.035, 0.035, rail, 0, 0, -0.25), l2 = box(0.035, 0.035, 0.035, rail, 0, 0, 0.25);
      g.add(bar, l1, l2);
      g.position.set(x, y, z);
      R.add(g);
    };
    for (const z of [-4.6, -2.6, -0.4, 1.8, 3.9]) { railAt(-HALF + 0.12, 0.62, z, true); railAt(HALF - 0.12, -0.55, z + 0.6, true); railAt(0.5, HALF - 0.11, z + 0.3, true); }
    // cargo bags strapped to the walls (blue, white, orange straps)
    const bags: [number, number, number, number, number, number, string][] = [
      [-HALF + 0.24, -0.45, -3.6, 0.3, 0.42, 0.55, "#2f62c4"], [HALF - 0.24, 0.35, -2.2, 0.3, 0.5, 0.6, "#e24b3b"],
      [-HALF + 0.24, 0.3, 0.9, 0.3, 0.45, 0.5, "#f08a2c"], [HALF - 0.24, -0.4, 2.6, 0.3, 0.4, 0.55, "#2f62c4"],
      [-0.4, -HALF + 0.24, -1.2, 0.5, 0.3, 0.6, "#38a169"],
    ];
    bags.forEach(([x, y, z, w, h, dd, col], i) => R.add(box(w, h, dd, lam({ map: bagTex(30 + i, col) }), x, y, z)));
    // laptop on an arm (right wall)
    const lap = new THREE.Group();
    lap.add(box(0.36, 0.02, 0.26, lam({ color: "#2f3340" }), 0, 0, 0));
    const scr = box(0.36, 0.24, 0.015, lam({ color: "#2f3340" }), 0, 0.12, -0.13);
    scr.rotation.x = -0.25; lap.add(scr);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ map: screenTex(), color: new THREE.Color(1.4, 1.4, 1.4) }));
    face.position.set(0, 0.12, -0.12); face.rotation.x = -0.25; face.layers.set(NOINK); lap.add(face);
    lap.position.set(HALF - 0.45, 0.05, -3.3); lap.rotation.y = -Math.PI / 2 + 0.3;
    R.add(lap);
    // cables
    const cable = lam({ color: "#2a2d38" }), cable2 = lam({ color: "#f08a2c" });
    const tube = (pts: number[][], m: THREE.Material, r = 0.015) => {
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      R.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 8), m));
    };
    tube([[HALF - 0.08, 0.6, -4.5], [HALF - 0.2, 0.35, -3.8], [HALF - 0.35, 0.12, -3.35]], cable);
    tube([[-HALF + 0.08, -0.8, -5.5], [-HALF + 0.3, -0.6, -4.2], [-HALF + 0.1, -0.7, -2.8], [-HALF + 0.25, -0.9, -1.5]], cable2, 0.02);
    tube([[0.6, HALF - 0.08, -5.0], [0.3, HALF - 0.25, -3.6], [0.7, HALF - 0.1, -2.0]], cable);
    // floating things: an orange pen, a silver drink pouch, a wrench
    const pen = box(0.012, 0.012, 0.16, lam({ color: "#f08a2c" }), 0, 0, 0);
    const pouch = box(0.1, 0.14, 0.03, lam({ color: "#c9ccd2" }), 0, 0, 0);
    const wrench = box(0.02, 0.18, 0.01, lam({ color: "#8d949c" }), 0, 0, 0);
    this.float(pen, new THREE.Vector3(0.55, 0.45, -3.2), 0.7, 0);
    this.float(pouch, new THREE.Vector3(-0.6, -0.35, -4.2), 0.5, 2);
    this.float(wrench, new THREE.Vector3(0.45, -0.5, 0.6), 0.6, 4);
  }

  private float(m: THREE.Object3D, p: THREE.Vector3, w: number, ph: number) {
    this.root.add(m);
    this.floaters.push({ m, p, w, ph });
  }

  private buildExterior() {
    const R = this.root;
    const mli = lam({ map: mliTex() });
    const E = HALF + 0.12, side = THREE.FrontSide;
    // outer shell faces (front-facing only, so they vanish from inside)
    const plane = (w: number, h: number, pos: number[], rot: number[]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mli);
      (mli as THREE.MeshLambertMaterial).side = side;
      m.position.set(pos[0], pos[1], pos[2]); m.rotation.set(rot[0], rot[1], rot[2]);
      R.add(m);
    };
    const len = Z_BACK - Z_FRONT + 0.3;
    plane(len, 2 * E, [E, 0, 0], [0, Math.PI / 2, 0]);
    plane(len, 2 * E, [-E, 0, 0], [0, -Math.PI / 2, 0]);
    plane(2 * E, len, [0, E, 0], [-Math.PI / 2, 0, 0]);
    plane(2 * E, len, [0, -E, 0], [Math.PI / 2, 0, 0]);
    // front cap with the window hole
    const zf = Z_FRONT - 0.17, y0 = WIN.y - WIN.h - 0.08, y1 = WIN.y + WIN.h + 0.08;
    const cap = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mli);
      m.position.set(x, y, zf); m.rotation.y = Math.PI; R.add(m);
    };
    cap(2 * E, E - y1, 0, (y1 + E) / 2); cap(2 * E, y0 + E, 0, (y0 - E) / 2);
    cap(E - WIN.h - 0.08, y1 - y0, -(E + WIN.h + 0.08) / 2, WIN.y); cap(E - WIN.h - 0.08, y1 - y0, (E + WIN.h + 0.08) / 2, WIN.y);
    // a node at the back, a truss across the top and four solar wings
    const node = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 32), mli);
    node.rotation.x = Math.PI / 2; node.position.set(0, 0, Z_BACK + 1.6); R.add(node);
    const truss = lam({ color: "#d7d2c4" });
    R.add(box(26, 0.7, 0.7, truss, 0, 2.6, 2));
    R.add(box(0.5, 1.4, 0.5, truss, 0, 1.75, 2));
    const solar = lam({ map: solarTex() });
    for (const sx of [-1, 1]) for (const dz of [-2.4, 2.4]) {
      const w = box(3.6, 0.04, 9, solar, sx * 11, 2.6, 2 + dz * 1.0);
      w.rotation.x = 0.35; R.add(w);
    }
    // radiators (white)
    const rad = lam({ color: "#f1eee6" });
    for (const sx of [-1, 1]) R.add(box(1.0, 0.5, 1.0, rad, sx * 6.5, 2.6, 2));
  }

  private buildSpace() {
    const R = this.root;
    const stars = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshBasicMaterial({ map: starTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
    stars.layers.set(NOINK); stars.renderOrder = -10;
    R.add(stars);
    const em = lam({ map: earthTex() });
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH.r, 96, 48), em);
    this.earth.position.copy(EARTH.c);
    this.earth.rotation.set(0.4, 1.2, 0.2);
    R.add(this.earth);
    // atmosphere rim: a soft blue glow just outside the limb
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("rgba(120,190,255,0.9)"), color: new THREE.Color(1.3, 1.5, 2.0), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(EARTH.r * 2.5);
    glow.position.copy(EARTH.c).add(new THREE.Vector3(0, 0, -20));
    glow.layers.set(NOINK); glow.renderOrder = -5;
    R.add(glow);
  }

  /** Per-frame: sun (frozen per shot, given as a world direction toward the sun), uniforms, floaters. */
  update(t: number, sunDir: THREE.Vector3, focus: THREE.Vector3) {
    // light preset: "day" values from lights.ts, cooled a little for a cabin
    this.sun.color.set("#fff1dc"); this.sun.intensity = 2.8;
    this.sun.position.copy(focus).addScaledVector(sunDir, 40); this.sun.target.position.copy(focus);
    TONE.uLitCol.value.set(1.55, 1.47, 1.32); TONE.uShadeCol.value.set(0.42, 0.4, 0.62); TONE.uShadeLift.value.set(0.05, 0.06, 0.12);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.84; TONE.uTerm.value = 0.25; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = 1.12;
    CHAR.uCharTint.value.set(1.0, 0.95, 0.93); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.2;
    CHAR.uSideTint.value.set(0.9, 0.88, 0.97);
    for (const f of this.floaters) {
      f.m.position.copy(f.p).add(new THREE.Vector3(Math.sin(t * 0.4 + f.ph) * 0.08, Math.sin(t * 0.55 + f.ph) * 0.06, Math.cos(t * 0.3 + f.ph) * 0.05));
      f.m.rotation.set(t * 0.3 * f.w + f.ph, t * 0.5 * f.w, t * 0.2 * f.w);
    }
    this.earth.rotation.y = 1.2 + t * 0.004;
  }
}

export { untone };
