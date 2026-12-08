// Painted Canvas2D textures for the ISS module, the station exterior, the Earth and the stars.
// Style rules from references/reports/textures.md: flat painted colour, seams painted in as dark tints (the ink pass
// does not draw wall joins), saturated accents, no photo noise.
import * as THREE from "three";

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const tex = (c: HTMLCanvasElement, repeat = false) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};

/** A rack face: cream panel, inset hatches, coloured labels, knobs and Velcro. */
export const rackTex = (seed: number) => {
  const [c, g] = canvas(512, 512), r = rng(seed);
  g.fillStyle = "#ece6d6"; g.fillRect(0, 0, 512, 512);
  // soft painted variation
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(${200 + r() * 40},${190 + r() * 40},${170 + r() * 40},0.10)`;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 120, 30 + r() * 90, r() * 3, 0, 7); g.fill();
  }
  // seams (dark tint, not lines)
  g.fillStyle = "rgba(90,80,70,0.30)";
  g.fillRect(0, 0, 512, 6); g.fillRect(0, 506, 512, 6); g.fillRect(0, 0, 6, 512); g.fillRect(506, 0, 6, 512);
  // inset hatches
  const cols = ["#d9d2c0", "#e3dccb", "#cfc8b4"];
  for (let k = 0; k < 3; k++) {
    const x = 26 + r() * 30, y = 30 + k * 160, w = 300 + r() * 150, h = 120;
    g.fillStyle = cols[k % 3]; rr(g, x, y, w, h, 10); g.fill();
    g.strokeStyle = "rgba(80,70,62,0.45)"; g.lineWidth = 4; g.stroke();
    // screws
    g.fillStyle = "#8d8676";
    for (const [sx, sy] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) {
      g.beginPath(); g.arc(sx, sy, 5, 0, 7); g.fill();
    }
    // label
    const lab = ["#f2c230", "#3a7bd5", "#e24b3b", "#38a169", "#f08a2c"][Math.floor(r() * 5)];
    g.fillStyle = lab; g.fillRect(x + 20, y + 22, 70 + r() * 50, 22);
    g.fillStyle = "rgba(255,255,255,0.8)";
    for (let j = 0; j < 4; j++) g.fillRect(x + 20, y + 54 + j * 12, 60 + r() * 120, 5);
    // a knob or a switch row
    if (r() > 0.4) {
      g.fillStyle = "#2f3340";
      for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + w - 40 - j * 34, y + h - 34, 10, 0, 7); g.fill(); }
    }
  }
  // Velcro patches
  g.fillStyle = "#b9ad93";
  for (let k = 0; k < 4; k++) g.fillRect(20 + r() * 460, 20 + r() * 460, 26, 18);
  return tex(c);
};

/** Cargo transfer bag: white cloth, blue straps, a label. */
export const bagTex = (seed: number, strap = "#2f62c4") => {
  const [c, g] = canvas(256, 256), r = rng(seed);
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(150,140,130,0.25)";
  for (let i = 0; i < 6; i++) g.fillRect(0, i * 44 + r() * 8, 256, 3);
  g.fillStyle = strap; g.fillRect(40, 0, 26, 256); g.fillRect(190, 0, 26, 256);
  g.fillStyle = "#f2c230"; g.fillRect(95, 96, 70, 40);
  g.fillStyle = "#2f3340"; for (let j = 0; j < 3; j++) g.fillRect(102, 104 + j * 10, 56, 4);
  return tex(c);
};

/** Exterior thermal blankets: quilted white with dimples and darker seams. */
export const mliTex = () => {
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#e9e6de"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(120,115,110,0.35)";
  for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 3, 0, 6, 512); g.fillRect(0, i * 128 - 3, 512, 6); }
  g.fillStyle = "rgba(160,150,140,0.45)";
  for (let x = 32; x < 512; x += 64) for (let y = 32; y < 512; y += 64) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  const t = tex(c, true); t.repeat.set(3, 3); return t;
};

/** Solar array cells: deep blue grid with gold frame. */
export const solarTex = () => {
  const [c, g] = canvas(512, 1024);
  g.fillStyle = "#c99a2e"; g.fillRect(0, 0, 512, 1024);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 16; y++) {
    const grd = g.createLinearGradient(0, y * 64, 0, y * 64 + 60);
    grd.addColorStop(0, "#2d55b8"); grd.addColorStop(1, "#1d3c8f");
    g.fillStyle = grd; g.fillRect(x * 64 + 4, y * 64 + 4, 56, 56);
  }
  return tex(c);
};

/** Earth: painted oceans, continents and cloud swirls (equirectangular). */
export const earthTex = () => {
  const [c, g] = canvas(2048, 1024), r = rng(11);
  const oc = g.createLinearGradient(0, 0, 0, 1024);
  oc.addColorStop(0, "#2b67c2"); oc.addColorStop(0.5, "#2f86d6"); oc.addColorStop(1, "#2b67c2");
  g.fillStyle = oc; g.fillRect(0, 0, 2048, 1024);
  // shallow water rims + continents as clustered blobs
  const land = (cx: number, cy: number, n: number, s: number) => {
    for (const [col, k] of [["#4fb0e0", 1.25], ["#5aa53c", 1.0], ["#7dbb48", 0.6]] as const) {
      g.fillStyle = col;
      const rr2 = rng(Math.floor(cx * 7 + cy));
      for (let i = 0; i < n; i++) {
        const a = rr2() * 6.283, d = rr2() * s;
        g.beginPath(); g.ellipse(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d, (18 + rr2() * 40) * k * s / 90, (14 + rr2() * 30) * k * s / 90, rr2() * 3, 0, 7); g.fill();
      }
    }
    g.fillStyle = "#d9b25c";
    const rr3 = rng(Math.floor(cx + cy * 3));
    for (let i = 0; i < n / 4; i++) { g.beginPath(); g.ellipse(cx + (rr3() - 0.5) * s, cy + (rr3() - 0.5) * s * 0.5, 14 + rr3() * 22, 10 + rr3() * 14, rr3() * 3, 0, 7); g.fill(); }
  };
  land(420, 360, 60, 140); land(560, 640, 40, 110); land(1100, 330, 80, 200); land(1180, 600, 50, 120); land(1600, 700, 35, 90); land(1500, 380, 40, 120);
  // polar ice
  g.fillStyle = "#f4f7fb"; g.fillRect(0, 0, 2048, 40); g.fillRect(0, 990, 2048, 34);
  // cloud swirls
  for (let i = 0; i < 160; i++) {
    const x = r() * 2048, y = 80 + r() * 860, w = 30 + r() * 140;
    g.fillStyle = `rgba(255,255,255,${0.55 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, w, w * (0.18 + r() * 0.2), (r() - 0.5) * 0.5, 0, 7); g.fill();
  }
  return tex(c);
};

/** Night sky: navy with a faint milky band and sharp stars. */
export const starTex = () => {
  const [c, g] = canvas(2048, 1024), r = rng(5);
  g.fillStyle = "#0b1030"; g.fillRect(0, 0, 2048, 1024);
  const band = g.createLinearGradient(0, 300, 0, 720);
  band.addColorStop(0, "rgba(60,50,120,0)"); band.addColorStop(0.5, "rgba(80,70,150,0.35)"); band.addColorStop(1, "rgba(60,50,120,0)");
  g.fillStyle = band; g.fillRect(0, 300, 2048, 420);
  for (let i = 0; i < 1400; i++) {
    const s = r() < 0.92 ? 1.2 : 2.6;
    g.fillStyle = `rgba(255,255,${220 + r() * 35},${0.5 + r() * 0.5})`;
    g.beginPath(); g.arc(r() * 2048, r() * 1024, s, 0, 7); g.fill();
  }
  return tex(c);
};

/** Laptop screen: a blue map/telemetry UI. */
export const screenTex = () => {
  const [c, g] = canvas(256, 160);
  g.fillStyle = "#123a7a"; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = "#5fd0ff"; g.lineWidth = 3;
  g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 80 + 40 * Math.sin(x / 30)); g.stroke();
  g.fillStyle = "#f2c230"; g.fillRect(12, 12, 60, 12);
  g.fillStyle = "#9fe6a0"; g.fillRect(180, 120, 60, 24);
  return tex(c);
};

/** Soft round puff for the atmosphere glow / light pools (alpha texture). */
export const glowTex = (inner = "rgba(255,255,255,1)") => {
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return tex(c);
};

/** a pink piggy bank, side-on, facing right, a coin going into the slot (512 x 512, ink outline) */
export function drawPiggy(g: CanvasRenderingContext2D) {
  const INK = "#1d1418";
  const sh = (fn: () => void, fill: string, lw = 14) => { g.beginPath(); fn(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  g.lineJoin = "round"; g.lineCap = "round";
  for (const [x, w] of [[170, 46], [320, 46]]) sh(() => g.roundRect(x, 330, w, 90, 14), "#e98aa6");      // legs
  sh(() => g.ellipse(250, 270, 190, 140, 0, 0, Math.PI * 2), "#f4a6bd");                                    // body
  g.beginPath(); g.ellipse(230, 320, 150, 70, 0, 0, Math.PI); g.fillStyle = "rgba(214,110,140,0.35)"; g.fill();
  sh(() => { g.moveTo(330, 160); g.lineTo(380, 80); g.lineTo(400, 175); g.closePath(); }, "#e98aa6");      // ear
  sh(() => g.ellipse(445, 285, 42, 52, 0, 0, Math.PI * 2), "#f7b8ca");                                     // snout
  for (const y of [268, 302]) { g.beginPath(); g.ellipse(452, y, 8, 11, 0, 0, 7); g.fillStyle = INK; g.fill(); }
  g.beginPath(); g.arc(360, 225, 15, 0, 7); g.fillStyle = INK; g.fill();                                     // eye
  g.beginPath(); g.arc(365, 219, 5, 0, 7); g.fillStyle = "#fff"; g.fill();
  g.beginPath(); g.ellipse(300, 290, 26, 16, 0, 0, 7); g.fillStyle = "rgba(255,120,150,0.6)"; g.fill();   // cheek
  g.lineWidth = 12; g.strokeStyle = INK; g.beginPath(); g.moveTo(60, 250); g.bezierCurveTo(20, 230, 40, 190, 70, 215); g.stroke(); // tail
  g.beginPath(); g.moveTo(200, 140); g.lineTo(290, 136); g.lineWidth = 16; g.stroke();                       // slot
  sh(() => g.ellipse(245, 92, 44, 44, 0, 0, Math.PI * 2), "#f2c230", 10);                                    // the coin
  g.beginPath(); g.ellipse(245, 92, 28, 28, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = "#c99a20"; g.stroke();
  g.fillStyle = "#c99a20"; g.font = "900 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", 245, 94);
  g.beginPath(); g.ellipse(180, 220, 40, 22, -0.5, 0, 7); g.fillStyle = "rgba(255,255,255,0.55)"; g.fill();  // shine
}

/** a seedling in a ball of earth wrapped in burlap, drawn so his fist (near 215,425) holds the ball */
export function drawSapling(g: CanvasRenderingContext2D) {
  const INK = "#1d1418";
  const sh = (fn: () => void, fill: string, lw = 12) => { g.beginPath(); fn(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  g.lineCap = "round"; g.lineJoin = "round";
  // the stem
  g.strokeStyle = INK; g.lineWidth = 26; g.beginPath(); g.moveTo(218, 400); g.bezierCurveTo(212, 300, 236, 200, 226, 90); g.stroke();
  g.strokeStyle = "#5a8a2a"; g.lineWidth = 14; g.beginPath(); g.moveTo(218, 400); g.bezierCurveTo(212, 300, 236, 200, 226, 90); g.stroke();
  // leaves
  const leaf = (x: number, y: number, a: number, s: number, c: string) => {
    g.save(); g.translate(x, y); g.rotate(a);
    sh(() => { g.moveTo(0, 0); g.bezierCurveTo(30 * s, -34 * s, 90 * s, -30 * s, 120 * s, 0); g.bezierCurveTo(90 * s, 30 * s, 30 * s, 34 * s, 0, 0); }, c, 9);
    g.strokeStyle = "rgba(30,70,20,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(8 * s, 0); g.lineTo(104 * s, 0); g.stroke();
    g.restore();
  };
  leaf(222, 300, -2.6, 0.9, "#5fb04a"); leaf(222, 270, -0.5, 0.95, "#6fc45a"); leaf(228, 200, -2.7, 0.85, "#7fd06a");
  leaf(230, 175, -0.35, 0.8, "#5fb04a"); leaf(228, 118, -2.2, 0.7, "#6fc45a"); leaf(228, 100, -0.9, 0.7, "#8fdc72");
  // the root ball in burlap, tied at the neck
  sh(() => { g.ellipse(214, 432, 74, 62, 0, 0, Math.PI * 2); }, "#c9a26a");
  g.strokeStyle = "rgba(120,80,40,0.55)"; g.lineWidth = 4;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(214 + k * 18, 376); g.quadraticCurveTo(214 + k * 22, 432, 214 + k * 18, 490); g.stroke(); }
  sh(() => { g.ellipse(214, 384, 40, 14, 0, 0, Math.PI * 2); }, "#6b4a32", 8);
  g.strokeStyle = "#e94f3a"; g.lineWidth = 9; g.beginPath(); g.moveTo(180, 398); g.quadraticCurveTo(214, 410, 250, 398); g.stroke();
}
