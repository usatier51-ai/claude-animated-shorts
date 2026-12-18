// The detailed skyline: painted facades in several styles (glass curtain wall, punched masonry, ribbon windows),
// buildings built from a shopfront podium + 1-3 setback tiers with cornices, rooftop clutter (AC units, penthouses,
// little wooden water tanks, antennas), cars parked along the kerbs and street trees. Everything static is merged into
// a handful of meshes: facade tiers per texture, podiums, and one vertex-coloured "solid" mesh.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./lib/shade";
import { hrand } from "./story";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o), 1);

export type Style = "glass" | "punch" | "ribbon";
/** one facade tile, 8 bays (24 m) x 16 floors (52.8 m). Column 0 holds the roof colour (roofs sample it). */
export const facade = (style: Style, wall: string, glass: string, seed: number, roof = "#a7a294", lit = false) => {
  const [c, g] = canvas(256, 512), r = rng(seed);
  const bw = 32, fh = 32;
  g.fillStyle = wall; g.fillRect(0, 0, 256, 512);
  const pane = (x: number, y: number, w: number, h: number) => {
    // glass with a sky reflection: lighter top, a diagonal glint, darker bottom, sometimes a curtain or warm light
    const k = r();
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(0.5, "rgba(255,255,255,0.0)"); gr.addColorStop(1, "rgba(0,0,0,0.18)");
    g.fillStyle = glass; g.fillRect(x, y, w, h);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (k < 0.22) { g.fillStyle = ["#f3e6c4", "#e9d2a8", "#d8e4ec", "#f0c9b4"][Math.floor(r() * 4)]; g.fillRect(x, y, w * (0.3 + r() * 0.4), h); }
    else if (k < 0.3) { g.fillStyle = "rgba(255,226,160,0.85)"; g.fillRect(x + 1, y + 1, w - 2, h - 2); }
  };
  if (style === "glass") {
    for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) pane(col * bw + 2, row * fh + 2, bw - 4, fh - 9);
    // spandrel bands + slim mullions
    g.fillStyle = "rgba(0,0,0,0.16)"; for (let row = 0; row < 16; row++) g.fillRect(0, row * fh + fh - 7, 256, 2);
    g.fillStyle = "rgba(255,255,255,0.25)"; for (let col = 0; col < 8; col++) g.fillRect(col * bw, 0, 2, 512);
    // a big soft diagonal reflection across the whole tile
    g.save(); g.globalAlpha = 0.14; g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(40, 0); g.lineTo(120, 0); g.lineTo(-40, 512); g.lineTo(-120, 512); g.fill(); g.restore();
  } else if (style === "ribbon") {
    for (let row = 0; row < 16; row++) {
      const y = row * fh + 5;
      g.fillStyle = glass; g.fillRect(0, y, 256, 17);
      for (let col = 0; col < 16; col++) pane(col * 16 + 1, y, 14, 17);
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y + 17, 256, 3);
    }
  } else {
    // punched windows with sills and lintels, a pilaster every second bay, the odd balcony
    for (let col = 0; col < 8; col += 2) { g.fillStyle = "rgba(0,0,0,0.07)"; g.fillRect(col * bw, 0, 4, 512); g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(col * bw + 4, 0, 2, 512); }
    for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) {
      const x = col * bw + 8, y = row * fh + 6, w = 16, h = 19;
      g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(x - 2, y - 3, w + 4, 3);                // lintel shadow
      pane(x, y, w, h);
      g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(x - 3, y + h, w + 6, 3);           // sill
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 3, y + h + 3, w + 6, 1);
      if (r() < 0.06) { g.fillStyle = "#c9ccd1"; g.fillRect(x + w - 6, y + h - 7, 9, 6); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x + w - 6, y + h - 1, 9, 1); } // AC unit
      if (r() < 0.08) { g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(x - 5, y + h - 6, w + 10, 2); for (let k = 0; k < 6; k++) g.fillRect(x - 5 + k * 5, y + h - 6, 1.5, 9); g.fillStyle = r() < 0.5 ? "#e05a7a" : "#5fb04a"; g.beginPath(); g.arc(x - 2, y + h - 7, 3, 0, 7); g.fill(); } // balcony rail + plant
    }
    // horizontal string course every 4 floors
    g.fillStyle = "rgba(255,255,255,0.22)"; for (let row = 0; row < 16; row += 4) g.fillRect(0, row * fh, 256, 3);
  }
  if (lit) { const d = g.getImageData(0, 0, 256, 512); for (let i = 0; i < d.data.length; i += 4) if (!(d.data[i] > 230 && d.data[i + 1] > 200)) d.data[i + 3] = 0; g.putImageData(d, 0, 0); }
  else { g.fillStyle = roof; g.fillRect(0, 0, 3, 512); }
  return tex(c);
};
/** a street-level shop band, 24 m x 6 m: big windows, striped awnings, signs, doors */
const shopTex = (wall: string, seed: number) => {
  const [c, g] = canvas(256, 64), r = rng(seed);
  g.fillStyle = wall; g.fillRect(0, 0, 256, 64);
  const aw = [["#e2473f", "#fff4e6"], ["#2f8f6f", "#f6f1e3"], ["#f2b33d", "#ffffff"], ["#3d6fc2", "#f4f4f4"], ["#8c4fb0", "#fbeedd"]];
  for (let k = 0; k < 4; k++) {
    const x = k * 64 + 4, w = 56;
    g.fillStyle = "#24404f"; g.fillRect(x, 26, w, 34);                                         // window
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x, 26, w, 8);
    g.fillStyle = "rgba(255,225,170,0.55)"; for (let i = 0; i < 3; i++) g.fillRect(x + 4 + r() * (w - 14), 40 + r() * 10, 6 + r() * 6, 8); // goods
    g.fillStyle = "#3a2a20"; g.fillRect(x + w - 14, 32, 10, 28);                               // door
    const [a, b] = aw[Math.floor(r() * aw.length)];
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(x + i * 8, 16, 8, 10); }  // awning
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 26, w, 2);
    g.fillStyle = ["#f6efe0", "#1f2a36", "#ffd34a"][Math.floor(r() * 3)]; g.fillRect(x + 8, 4, w - 16, 9); // sign
    g.fillStyle = "rgba(0,0,0,0.5)"; for (let i = 0; i < 5; i++) g.fillRect(x + 12 + i * 7, 7, 4, 3);
  }
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 0, 256, 2);
  return tex(c);
};
export const streetTex = () => {
  // one 40 m city cell: 8 m asphalt road ring with lane dashes + zebra crossings, kerb, tiled pavement
  const [c, g] = canvas(1024, 1024), s = 1024 / 40, r = rng(41);
  g.fillStyle = "#555a62"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},0.05)`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 6, 2 + r() * 6); }
  g.fillStyle = "#e9e5dc"; g.fillRect(4 * s, 4 * s, 32 * s, 32 * s);             // kerb
  g.fillStyle = "#d3ccbd"; g.fillRect(4.4 * s, 4.4 * s, 31.2 * s, 31.2 * s);     // pavement
  g.strokeStyle = "rgba(120,105,85,0.25)"; g.lineWidth = 1.5;
  for (let k = 4.4; k < 35.6; k += 1.2) { g.beginPath(); g.moveTo(k * s, 4.4 * s); g.lineTo(k * s, 35.6 * s); g.moveTo(4.4 * s, k * s); g.lineTo(35.6 * s, k * s); g.stroke(); }
  // lane dashes on the road centre lines (the cell edge)
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 5; g.setLineDash([40, 36]);
  g.beginPath(); g.moveTo(5 * s, 2); g.lineTo(35 * s, 2); g.moveTo(2, 5 * s); g.lineTo(2, 35 * s); g.stroke(); g.setLineDash([]);
  // zebra crossings next to each corner
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (const y0 of [4.6, 33.4]) for (let k = -3.6; k < 3.6; k += 1.2) { g.fillRect((k + 0.1) * s < 0 ? 1024 + (k + 0.1) * s : (k + 0.1) * s, y0 * s, 0.6 * s, 2 * s); }
  for (const x0 of [4.6, 33.4]) for (let k = -3.6; k < 3.6; k += 1.2) { g.fillRect(x0 * s, (k + 0.1) * s < 0 ? 1024 + (k + 0.1) * s : (k + 0.1) * s, 2 * s, 0.6 * s); }
  return tex(c);
};

// ---------------- geometry helpers ----------------
/** a box whose side faces tile a texture of tw x th metres (roof/floor sample u=0.002) */
export const uvBox = (w: number, h: number, d: number, tw = 24, th = 52.8) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i);
    if (f === 2 || f === 3) uv.setXY(i, 0.002, 0.5);
    else uv.setXY(i, (u * (f < 2 ? d : w)) / tw, (v * h) / th);
  }
  return g;
};
/** collects vertex-coloured solids into one geometry */
export class Solids {
  geos: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, col: string | THREE.Color, x: number, y: number, z: number, ry = 0) {
    const g = (geo.index ? geo.toNonIndexed() : geo);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.geos.push(g);
  }
  box(w: number, h: number, d: number, col: string | THREE.Color, x: number, y: number, z: number, ry = 0) { this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, ry); }
  cyl(r0: number, r1: number, h: number, col: string | THREE.Color, x: number, y: number, z: number, seg = 10) { this.add(new THREE.CylinderGeometry(r0, r1, h, seg), col, x, y, z); }
  ball(rad: number, col: string | THREE.Color, x: number, y: number, z: number, detail = 1, sy = 1) { const g = new THREE.IcosahedronGeometry(rad, detail); g.scale(1, sy, 1); this.add(g, col, x, y, z); }
  mesh() { const m = new THREE.Mesh(mergeGeometries(this.geos), lam({ vertexColors: true })); return m; }
}
const shade = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();

// ---------------- palettes ----------------
export const PALS: { style: Style; wall: string; glass: string; roof: string }[] = [
  { style: "glass", wall: "#dfe6ea", glass: "#4f86b8", roof: "#a9adb0" },
  { style: "punch", wall: "#d0845e", glass: "#3c5a78", roof: "#a39b8c" },
  { style: "punch", wall: "#efe3c8", glass: "#4f7895", roof: "#b2aa98" },
  { style: "ribbon", wall: "#f3f0ea", glass: "#3f8fa6", roof: "#aaa79f" },
  { style: "punch", wall: "#e9a8a0", glass: "#41607e", roof: "#a89e94" },
  { style: "glass", wall: "#9fb0c2", glass: "#2f5f93", roof: "#9da3aa" },
  { style: "punch", wall: "#a9c3a0", glass: "#3e6478", roof: "#a3a596" },
  { style: "ribbon", wall: "#f2d58e", glass: "#4d7894", roof: "#b0a790" },
];

/** builds one detailed building into the shared buckets. Returns its roof height (top of the highest tier). */
export class CityKit {
  facadeGeos: THREE.BufferGeometry[][] = PALS.map(() => []);
  shopGeos: THREE.BufferGeometry[][] = PALS.map(() => []);
  solids = new Solids();
  static tx?: { f: THREE.Texture[]; s: THREE.Texture[] };
  facadeTex: THREE.Texture[]; shopTex: THREE.Texture[];
  constructor() {
    CityKit.tx ??= { f: PALS.map((p, i) => facade(p.style, p.wall, p.glass, 11 + i, p.roof)), s: PALS.map((p, i) => shopTex(shade(p.wall, 0.82), 60 + i)) };
    this.facadeTex = CityKit.tx.f; this.shopTex = CityKit.tx.s;
  }

  building(x: number, z: number, w: number, d: number, h: number, pi: number, seed: number, opts: { clutter?: boolean; spire?: boolean } = {}) {
    const P = PALS[pi], S = this.solids, cor = shade(P.wall, 0.72), r = rng(seed);
    const podium = h > 16 ? 6 : 0;
    if (podium) {
      const g = uvBox(w + 1.6, podium, d + 1.6, 24, 6); g.translate(x, podium / 2, z); this.shopGeos[pi].push(g);
      S.box(w + 2.2, 0.7, d + 2.2, cor, x, podium + 0.35, z);
    }
    // tiers: 1 for low, up to 3 setbacks for tall
    const nt = h > 110 ? 3 : h > 55 && r() < 0.6 ? 2 : 1;
    let y0 = podium, tw = w, td = d;
    for (let k = 0; k < nt; k++) {
      const y1 = k === nt - 1 ? h : y0 + (h - y0) * (nt === 3 ? [0.55, 0.65][k] : 0.72);
      const g = uvBox(tw, y1 - y0, td); g.translate(x, (y0 + y1) / 2, z); this.facadeGeos[pi].push(g);
      S.box(tw + 0.9, 0.9, td + 0.9, cor, x, y1 + 0.2, z);                           // cornice
      if (k < nt - 1) { // the terrace of the setback: a parapet + a planter
        S.box(tw, 0.3, td, P.roof, x, y1 + 0.4, z);
      }
      y0 = y1 + 0.6; tw *= 0.74; td *= 0.74;
    }
    const topW = tw / 0.74, topD = td / 0.74, top = h + 0.65;
    if (opts.clutter !== false) {
      // a penthouse plant room, AC units, maybe a little wooden water tank on legs, maybe an antenna
      const px = x + (r() - 0.5) * topW * 0.3, pz = z + (r() - 0.5) * topD * 0.3;
      S.box(topW * 0.34, 3.4, topD * 0.3, shade(P.wall, 0.9), px, top + 1.7, pz);
      S.box(topW * 0.38, 0.4, topD * 0.34, cor, px, top + 3.6, pz);
      const nac = 2 + Math.floor(r() * 3);
      for (let i = 0; i < nac; i++) {
        const ax = x + (r() - 0.5) * topW * 0.7, az = z + (r() - 0.5) * topD * 0.7;
        S.box(2.2, 1.3, 1.6, "#c9ccd0", ax, top + 0.65, az); S.cyl(0.55, 0.55, 0.12, "#5d636b", ax, top + 1.34, az, 10);
      }
      if (h < 70 && r() < 0.45) { // classic rooftop water tank
        const tx = x - topW * 0.25, tz = z + topD * 0.22;
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.box(0.25, 3, 0.25, "#4a4f57", tx + dx * 1.1, top + 1.5, tz + dz * 1.1);
        S.cyl(1.7, 1.7, 3.4, "#9c6a3e", tx, top + 4.7, tz, 14); S.cyl(1.75, 1.75, 0.18, "#4a4f57", tx, top + 4.0, tz, 14); S.cyl(1.75, 1.75, 0.18, "#4a4f57", tx, top + 5.5, tz, 14);
        S.cyl(0.05, 1.9, 1.4, "#6e4a2c", tx, top + 7.1, tz, 14);
      }
      if (opts.spire || (h > 100 && r() < 0.5)) { S.cyl(0.35, 0.6, 18, "#d9dde0", x, top + 3.8 + 9, z, 8); S.cyl(1.2, 1.2, 0.4, "#c94a3a", x, top + 3.8 + 12, z, 10); }
    }
    return top;
  }
  /** a parked car (body + cabin + wheels), length along x when ry = 0 */
  car(x: number, z: number, ry: number, seed: number) {
    const cols = ["#d8433b", "#f2f2ee", "#2f6fc0", "#f1c232", "#3a3f47", "#4aa36c", "#e07b2e", "#9aa3ad", "#6b3fa0"];
    const c = cols[Math.floor(hrand(seed, 1) * cols.length)], S = this.solids, cs = Math.cos(ry), sn = Math.sin(ry);
    const at = (lx: number, lz: number): [number, number] => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    const van = hrand(seed, 2) < 0.15;
    S.box(4.2, 0.85, 1.8, c, x, 0.75, z, ry);
    if (van) S.box(3.2, 1.1, 1.75, c, ...[at(-0.4, 0)[0], 1.7, at(-0.4, 0)[1]] as [number, number, number], ry);
    else { S.box(2.2, 0.7, 1.6, "#2b3a4a", ...[at(-0.2, 0)[0], 1.5, at(-0.2, 0)[1]] as [number, number, number], ry); S.box(2.3, 0.12, 1.66, c, ...[at(-0.2, 0)[0], 1.88, at(-0.2, 0)[1]] as [number, number, number], ry); }
    for (const [lx, lz] of [[-1.35, 0.85], [1.35, 0.85], [-1.35, -0.85], [1.35, -0.85]]) { const [wx, wz] = at(lx, lz); S.box(0.8, 0.8, 0.3, "#1d1f24", wx, 0.4, wz, ry); }
  }
  /** a small street tree on the kerb */
  tree(x: number, z: number, seed: number) {
    const S = this.solids, s = 0.8 + hrand(seed, 3) * 0.5;
    S.cyl(0.18 * s, 0.25 * s, 3 * s, "#6e4a2c", x, 1.5 * s, z, 6);
    const greens = ["#4f9a3a", "#62ad45", "#3f8a45", "#78b84a"];
    S.ball(2.1 * s, greens[Math.floor(hrand(seed, 4) * 4)], x, 4.2 * s, z, 1, 0.9);
    S.ball(1.4 * s, greens[Math.floor(hrand(seed, 5) * 4)], x + 0.8 * s, 5.2 * s, z - 0.4 * s, 1, 0.9);
    S.ball(1.2 * s, greens[Math.floor(hrand(seed, 6) * 4)], x - 0.9 * s, 4.9 * s, z + 0.6 * s, 1, 0.9);
  }
  meshes() {
    const out: THREE.Mesh[] = [];
    PALS.forEach((_, k) => {
      if (this.facadeGeos[k].length) out.push(new THREE.Mesh(mergeGeometries(this.facadeGeos[k]), lam({ map: this.facadeTex[k] })));
      if (this.shopGeos[k].length) out.push(new THREE.Mesh(mergeGeometries(this.shopGeos[k]), lam({ map: this.shopTex[k] })));
    });
    if (this.solids.geos.length) out.push(this.solids.mesh());
    return out;
  }
}
