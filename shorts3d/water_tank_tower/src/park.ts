// The plaza park in front of the two towers (what the ground-level character shots look out over): lawns, round
// trees and palms that bend in the typhoon, flower beds, benches, lamp posts, a fountain, a food cart with an
// umbrella; plus the rooftop garden on the engineer's tower. Units: metres.
import * as THREE from "three";
import { twoTone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { hrand, clamp, deg } from "./story";

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o), 1);
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const grassTex = () => {
  const [c, g] = canvas(256, 256), r = rng(31);
  g.fillStyle = "#7fb84a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${90 + r() * 40},${150 + r() * 40},${50 + r() * 30},0.4)`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 18 + r() * 30, 8 + r() * 14, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(60,110,40,0.5)"; g.lineWidth = 2;
  for (let i = 0; i < 200; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + r() * 3, y - 6 - r() * 5); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const flowerTex = () => {
  const [c, g] = canvas(256, 64), r = rng(33);
  g.fillStyle = "#4f8f3a"; g.fillRect(0, 0, 256, 64);
  const cols = ["#ff5a6e", "#ffd23f", "#ffffff", "#c56bff", "#ff8a3d"];
  for (let i = 0; i < 140; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * 256, r() * 64, 3 + r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
};
const stripeTex = (a: string, b: string, n = 8) => {
  const [c, g] = canvas(256, 32);
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect((i * 256) / n, 0, 256 / n + 1, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); return b; };

const M = {
  trunk: lam({ color: "#7a4b2a" }), leafA: lam({ color: "#4f9a3a" }), leafB: lam({ color: "#69b043" }), leafC: lam({ color: "#3f8a45" }),
  palm: lam({ color: "#a3784c" }), frond: lam({ color: "#4c9a3c", side: THREE.DoubleSide }), wood: lam({ color: "#9a6a3f" }),
  iron: lam({ color: "#2f3440" }), stone: lam({ color: "#c9c1b0" }), hedge: lam({ color: "#4a8a36" }), pot: lam({ color: "#c4673e" }),
};

/** a round tree: trunk + three canopy blobs; sway pivot at the base */
function tree(s: number, seed: number) {
  const g = new THREE.Group(), top = new THREE.Group();
  g.add(cyl(0.18 * s, 0.26 * s, 3.2 * s, M.trunk, 0, 1.6 * s, 0, 10));
  const leaf = [M.leafA, M.leafB, M.leafC][seed % 3];
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.5 + hrand(seed, k) * 0.7) * s, 1), leaf);
    b.position.set((hrand(seed, k + 3) - 0.5) * 1.6 * s, (3.6 + hrand(seed, k + 6) * 1.2) * s, (hrand(seed, k + 9) - 0.5) * 1.6 * s);
    top.add(b);
  }
  g.add(top);
  return g;
}
/** a coconut palm: a curved trunk of tilted segments and a crown of drooping fronds */
function palm(s: number, seed: number) {
  const g = new THREE.Group();
  let x = 0, y = 0;
  const lean = (hrand(seed, 1) - 0.5) * 0.5;
  for (let k = 0; k < 6; k++) {
    const a = lean * (k / 6), h = 1.3 * s;
    const c = cyl(0.17 * s, 0.21 * s, h, M.palm, x + Math.sin(a) * h / 2, y + Math.cos(a) * h / 2, 0, 8); c.rotation.z = -a; g.add(c);
    x += Math.sin(a) * h; y += Math.cos(a) * h;
  }
  const crown = new THREE.Group(); crown.position.set(x, y, 0);
  for (let k = 0; k < 8; k++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 3.2 * s, 4, 1), M.frond);
    f.geometry.translate(0, 1.6 * s, 0); f.scale.set(1, 1, 0.25);
    f.rotation.set(0, (k / 8) * Math.PI * 2 + hrand(seed, 2), 0); f.rotateX(1.95 + hrand(seed, k) * 0.3);
    crown.add(f);
  }
  crown.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 * s, 0), lam({ color: "#6b4a2a" })));
  g.add(crown);
  return g;
}
function bench() {
  const g = new THREE.Group();
  g.add(box(1.8, 0.07, 0.45, M.wood, 0, 0.45, 0), box(1.8, 0.35, 0.06, M.wood, 0, 0.72, -0.22));
  for (const s of [-1, 1]) g.add(box(0.07, 0.45, 0.45, M.iron, s * 0.8, 0.22, 0), box(0.07, 0.4, 0.06, M.iron, s * 0.8, 0.65, -0.22));
  return g;
}
function lampPost() {
  const g = new THREE.Group();
  g.add(cyl(0.06, 0.08, 4.2, M.iron, 0, 2.1, 0, 8), cyl(0.22, 0.16, 0.4, lam({ color: "#f6e9c0" }), 0, 4.3, 0, 10), cyl(0.26, 0.26, 0.06, M.iron, 0, 4.52, 0, 10));
  return g;
}

export class Park {
  group = new THREE.Group();
  sway: { g: THREE.Object3D; ph: number; k: number }[] = [];
  fountainJets: THREE.Mesh[] = [];
  roof = new THREE.Group();
  constructor() {
    const G = this.group;
    // lawns, with paths left between them (the plaza paving shows through)
    const gt = grassTex();
    const lawn = (x0: number, x1: number, z0: number, z1: number) => {
      const t = gt.clone(); t.repeat.set((x1 - x0) / 6, (z1 - z0) / 6); t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), lam({ map: t }));
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.06, (z0 + z1) / 2); G.add(m);
      // a low kerb round it
      for (const [w, d, x, z] of [[x1 - x0, 0.25, (x0 + x1) / 2, z0], [x1 - x0, 0.25, (x0 + x1) / 2, z1], [0.25, z1 - z0, x0, (z0 + z1) / 2], [0.25, z1 - z0, x1, (z0 + z1) / 2]] as const) G.add(box(w, 0.18, d, M.stone, x, 0.09, z));
    };
    lawn(-60, -32, 40, 70); lawn(-60, -32, 76, 130); lawn(-26, -10, 52, 130);
    lawn(10, 24, 52, 130); lawn(30, 62, 40, 70); lawn(30, 62, 76, 130);
    // flower beds in front of each lawn row (low, so they never hide the towers)
    const ft = flowerTex();
    for (const [x, z, w] of [[-27, 36, 14], [27, 36, 14], [-46, 37.5, 24], [46, 37.5, 24], [-18, 49, 14], [17, 49, 12]] as const) {
      const t = ft.clone(); t.repeat.set(w / 4, 1); t.needsUpdate = true;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, 1.4), [M.hedge, M.hedge, lam({ map: t }), M.hedge, M.hedge, M.hedge]);
      b.position.set(x, 0.22, z); G.add(b);
    }
    // round trees and palms (kept out of the sightlines to the towers: lawns sit to the sides)
    let n = 0;
    const plant = (x: number, z: number, isPalm: boolean, s: number) => {
      const t = isPalm ? palm(s, n) : tree(s, n); t.position.set(x, 0, z); t.rotation.y = hrand(n, 4) * 6; G.add(t);
      this.sway.push({ g: t, ph: hrand(n, 5) * 6, k: isPalm ? 1.3 : 0.7 }); n++;
    };
    for (const [x, z] of [[-56, 46], [-38, 58], [-52, 88], [-36, 104], [-55, 122], [-20, 66], [-22, 124]]) plant(x, z, false, 1 + hrand(x, z) * 0.35);
    for (const [x, z] of [[56, 46], [38, 60], [52, 90], [36, 106], [56, 124], [20, 70], [21, 126]]) plant(x, z, false, 1 + hrand(z, x) * 0.35);
    for (const [x, z] of [[-31, 44], [-23, 42], [33, 44], [23, 44], [-44, 74], [44, 74], [-29, 60], [29, 58]]) plant(x, z, true, 1.05 + hrand(x, 9) * 0.25);
    // benches facing the paths
    for (const [x, z, r] of [[-24.5, 47.5, Math.PI], [-31.5, 47.5, Math.PI], [24.5, 47.5, Math.PI], [31.5, 47.5, Math.PI], [-8, 80, -Math.PI / 2], [8, 80, Math.PI / 2]] as const) { const b = bench(); b.position.set(x, 0, z); b.rotation.y = r; G.add(b); }
    // lamp posts along the front path
    for (const x of [-40, -16, 16, 40]) { const l = lampPost(); l.position.set(x, 0, 33); G.add(l); }
    // the fountain at the head of the avenue
    G.add(cyl(4.2, 4.4, 0.6, M.stone, 0, 0.3, 112, 32), cyl(3.7, 3.7, 0.05, lam({ color: "#5fb3e8" }), 0, 0.55, 112, 32), cyl(0.5, 0.7, 1.6, M.stone, 0, 0.8, 112, 12), cyl(1.4, 1.2, 0.25, M.stone, 0, 1.6, 112, 20));
    const jm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.92, 1.0), transparent: true, opacity: 0.75, depthWrite: false });
    for (let k = 0; k < 6; k++) { const j = new THREE.Mesh(new THREE.ConeGeometry(0.12, 2.4, 6, 1, true), jm); j.position.set(Math.cos(k) * 0.9, 2.6, 112 + Math.sin(k) * 0.9); j.layers.set(NOINK); this.fountainJets.push(j); G.add(j); }
    // the food cart with its striped umbrella (near the engineer's side)
    const cart = new THREE.Group(); cart.position.set(30.5, 0, 66);
    cart.add(box(2.2, 1.0, 1.0, lam({ color: "#f4f1ea" }), 0, 0.85, 0), box(2.3, 0.08, 1.1, lam({ color: "#d8432f" }), 0, 1.38, 0));
    for (const s of [-1, 1]) { const w = cyl(0.3, 0.3, 0.1, M.iron, s * 0.8, 0.3, 0.52, 16); w.rotation.x = Math.PI / 2; cart.add(w); }
    cart.add(cyl(0.03, 0.03, 1.6, M.iron, 0, 2.1, 0, 6));
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 8, 1, true), lam({ map: stripeTex("#f4f1ea", "#2f9e8f"), side: THREE.DoubleSide })); umb.position.y = 3.0; cart.add(umb);
    G.add(cart);
    // ---- the rooftop garden on the engineer's tower (local to the tower body: roof at y = H + 1.4) ----
    const R = this.roof;
    const planter = (x: number, z: number, w: number, d: number, kind: number) => {
      R.add(box(w, 0.7, d, M.pot, x, 0.35, z));
      const soil = box(w - 0.15, 0.05, d - 0.15, lam({ color: "#5a3b2a" }), x, 0.7, z); R.add(soil);
      const nb = Math.max(1, Math.round((w * d) / 1.2));
      for (let k = 0; k < nb; k++) {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + hrand(k, kind) * 0.25, 1), [M.leafA, M.leafB, M.hedge][(k + kind) % 3]);
        b.position.set(x + (hrand(k, kind + 1) - 0.5) * (w - 0.6), 1.0 + hrand(k, kind + 2) * 0.2, z + (hrand(k, kind + 3) - 0.5) * (d - 0.6)); R.add(b);
      }
    };
    planter(12.5, 13.8, 5, 1.2, 1); planter(13.8, 6, 1.2, 6, 2); planter(13.8, -3, 1.2, 6, 3); planter(4, 13.8, 5, 1.2, 4);
    const rt = tree(0.7, 7); rt.position.set(13.6, 0.7, 11.2); R.add(rt); R.add(box(1.6, 0.7, 1.6, M.pot, 13.6, 0.35, 11.2));
    const rb = bench(); rb.position.set(9, 0, 13.9); rb.rotation.y = Math.PI; R.add(rb);
  }
  update(t: number, storm: number, night: boolean) {
    for (const s of this.sway) {
      const gust = storm * (0.6 + 0.4 * Math.sin(t * 1.7 + s.ph));
      s.g.rotation.z = -(storm * 7 * s.k + gust * 5 * s.k * Math.sin(t * 5 + s.ph)) * deg - 0.8 * deg * Math.sin(t * 1.3 + s.ph) * (1 - storm);
    }
    for (const j of this.fountainJets) { j.visible = storm < 0.5; j.scale.y = 0.9 + 0.1 * Math.sin(t * 9 + j.position.x * 7); }
    void night; void clamp;
  }
}
