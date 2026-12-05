// The forest's animals as flat cartoon cards, drawn side-on facing +x with the same Pen (ink outline, flat colour, a
// darker far side) as the people: an elephant, a one-horned rhino and a tiger. phase 0..1 is the walk cycle; the
// near legs are drawn over the body, the far legs (darker) behind it. Canvas y grows down; feet stand on y = GROUND.
import { Pen } from "./lib/toon";

type P2 = [number, number];
export type Kind = "elephant" | "rhino" | "tiger";
export const GROUND = 780;
/** canvas size (px) and metres per px of each card */
export const SPEC: Record<Kind, { w: number; h: number; mpu: number }> = {
  elephant: { w: 1100, h: 800, mpu: 0.0038 },
  rhino: { w: 1100, h: 800, mpu: 0.0026 },
  tiger: { w: 1100, h: 800, mpu: 0.0021 },
};
const TAU = Math.PI * 2;
const quad = (a: P2, c: P2, b: P2, n = 12): P2[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]] as P2; });
/** one leg: hip -> knee -> foot; swing moves the foot fore/aft and lifts it while it travels forward */
const leg = (p: Pen, hip: P2, len: number, w: number, col: string, ph: number, stride: number, bend = 1, foot?: (x: number, y: number) => void) => {
  const s = Math.sin(TAU * ph), lift = Math.max(0, Math.cos(TAU * ph)) * stride * 0.35;
  const fx = hip[0] + s * stride, fy = hip[1] + len - lift;
  const kx = (hip[0] + fx) / 2 + bend * (8 + lift * 0.4), ky = (hip[1] + fy) / 2;
  p.line([hip, [kx, ky], [fx, fy]], col, w);
  foot?.(fx, fy);
};

export function drawAnimal(p: Pen, kind: Kind, ph: number, blink: boolean) {
  if (kind === "elephant") elephant(p, ph, blink);
  else if (kind === "rhino") rhino(p, ph, blink);
  else tiger(p, ph, blink);
}

function elephant(p: Pen, ph: number, blink: boolean) {
  p.ol = 11;
  const G = "#9aa3ad", D = "#7d8692", L = "#b9c0c8", bob = 6 * Math.sin(TAU * ph * 2);
  const by = 400 + bob;
  // far legs
  leg(p, [330, by + 120], 250, 100, D, ph + 0.5, 46, -1, (x, y) => p.ell(x, y - 4, 52, 16, D, 8));
  leg(p, [720, by + 110], 260, 100, D, ph, 46, -1, (x, y) => p.ell(x, y - 4, 52, 16, D, 8));
  // tail
  p.line([[170, by - 40], [130, by + 40], [128, by + 150]], D, 14);
  p.ell(128, by + 160, 12, 22, "#3b3a3a", 4);
  // body
  p.ell(460, by, 320, 215, G);
  p.clip([[140, by - 260], [800, by - 260], [800, by + 260], [140, by + 260]], () => { p.ell(470, by + 110, 300, 90, D, 0); });
  p.ell(460, by, 320, 215, null);
  // near legs
  leg(p, [400, by + 130], 250, 112, G, ph, 46, 1, (x, y) => { p.ell(x, y - 4, 58, 18, G, 9); for (const k of [-24, 0, 24]) p.ell(x + k, y + 4, 9, 6, "#f2eee6", 0); });
  leg(p, [660, by + 120], 260, 112, G, ph + 0.5, 46, 1, (x, y) => { p.ell(x, y - 4, 58, 18, G, 9); for (const k of [-24, 0, 24]) p.ell(x + k, y + 4, 9, 6, "#f2eee6", 0); });
  // head, trunk (swinging), tusk, ear
  const hx = 800, hy = by - 70, sw = 18 * Math.sin(TAU * ph);
  const trunk = quad([hx + 120, hy + 40], [hx + 210 + sw, hy + 170], [hx + 150 + sw * 1.6, hy + 330], 14);
  p.line(trunk, G, 70);
  p.line(quad([hx + 150 + sw * 1.6, hy + 330], [hx + 140 + sw * 1.6, hy + 380], [hx + 190 + sw * 1.4, hy + 370], 6), G, 46);
  for (let k = 3; k < 13; k += 2) { const [x, y] = trunk[k]; p.stroke([[x - 22, y], [x + 22, y + 4]], 4, D); }
  p.ell(hx, hy, 170, 160, G);
  p.line(quad([hx + 70, hy + 80], [hx + 150, hy + 150], [hx + 210, hy + 110], 8), "#fbf7ee", 24);
  p.ell(hx - 70, hy + 10, 130, 165, D, 11, 0, 360, -8);
  p.ell(hx - 64, hy + 14, 92, 125, "#c79aa0", 0, 0, 360, -8);
  // eye + brow
  if (blink) p.stroke([[hx + 60, hy - 40], [hx + 96, hy - 40]], 7);
  else { p.ell(hx + 78, hy - 40, 15, 19, "#ffffff", 5); p.dot(hx + 82, hy - 38, 9); }
  p.stroke(quad([hx + 50, hy - 78], [hx + 80, hy - 92], [hx + 108, hy - 74], 6), 7);
  p.stroke(quad([hx + 96, hy + 14], [hx + 118, hy + 30], [hx + 104, hy + 48], 6), 5);
}

function rhino(p: Pen, ph: number, blink: boolean) {
  p.ol = 11;
  const G = "#a3958a", D = "#857669", L = "#c1b4a8", bob = 5 * Math.sin(TAU * ph * 2);
  const by = 470 + bob;
  leg(p, [320, by + 90], 200, 96, D, ph + 0.5, 40, -1, (x, y) => p.ell(x, y - 4, 50, 15, D, 8));
  leg(p, [690, by + 90], 200, 96, D, ph, 40, -1, (x, y) => p.ell(x, y - 4, 50, 15, D, 8));
  p.line([[175, by - 30], [150, by + 30], [150, by + 90]], D, 12);
  // body with the armour-plate folds of the Indian one-horned rhino
  p.ell(470, by, 310, 175, G);
  p.clip([[150, by - 200], [790, by - 200], [790, by + 200], [150, by + 200]], () => { p.ell(470, by + 95, 290, 70, D, 0); });
  p.ell(470, by, 310, 175, null);
  for (const x of [300, 620]) p.stroke(quad([x, by - 170], [x - 30, by], [x + 4, by + 165], 10), 8);
  for (let i = 0; i < 28; i++) { const x = 220 + ((i * 97) % 500), y = by - 110 + ((i * 53) % 200); p.ell(x, y, 9, 9, L, 0); }
  leg(p, [380, by + 100], 200, 106, G, ph, 40, 1, (x, y) => p.ell(x, y - 4, 54, 16, G, 9));
  leg(p, [640, by + 100], 200, 106, G, ph + 0.5, 40, 1, (x, y) => p.ell(x, y - 4, 54, 16, G, 9));
  // head (slung low), the horn, ears
  const hx = 850, hy = by + 10, nod = 8 * Math.sin(TAU * ph * 2);
  p.poly([[hx - 140, hy - 120], [hx + 40, hy - 100 + nod], [hx + 175, hy + 20 + nod], [hx + 160, hy + 80 + nod], [hx + 40, hy + 100], [hx - 120, hy + 110]], G);
  p.poly([[hx + 110, hy - 10 + nod], [hx + 150, hy - 150 + nod], [hx + 178, hy + 10 + nod]], "#efe6d6");
  p.poly([[hx + 40, hy - 82 + nod], [hx + 56, hy - 136 + nod], [hx + 78, hy - 70 + nod]], "#efe6d6", 8);
  p.ell(hx - 110, hy - 140, 34, 58, G, 10, 0, 360, -20);
  p.ell(hx - 108, hy - 136, 18, 36, "#c79aa0", 0, 0, 360, -20);
  if (blink) p.stroke([[hx - 6, hy - 46 + nod], [hx + 22, hy - 46 + nod]], 6);
  else { p.ell(hx + 8, hy - 46 + nod, 12, 15, "#ffffff", 5); p.dot(hx + 11, hy - 45 + nod, 7); }
  p.stroke(quad([hx + 110, hy + 60 + nod], [hx + 130, hy + 74 + nod], [hx + 150, hy + 64 + nod], 5), 5);
}

function tiger(p: Pen, ph: number, blink: boolean) {
  p.ol = 10;
  const O = "#f28a26", D = "#d26d14", W = "#fbf3e4", bob = 5 * Math.sin(TAU * ph * 2);
  const by = 470 + bob;
  const paw = (c: string) => (x: number, y: number) => p.ell(x + 10, y - 6, 40, 18, c, 8);
  leg(p, [330, by + 70], 240, 66, D, ph + 0.5, 60, -1, paw(D));
  leg(p, [690, by + 60], 250, 66, D, ph, 60, -1, paw(D));
  // tail, curling up, striped
  const tail = quad([190, by - 20], [40, by - 40], [80, by - 220], 14);
  p.line(tail, O, 34);
  for (let k = 4; k < 14; k += 3) { const [x, y] = tail[k]; p.stroke([[x - 16, y - 6], [x + 16, y + 6]], 9); }
  p.ell(tail[14][0], tail[14][1], 18, 22, "#2a2020", 0);
  // body, belly, stripes
  p.ell(480, by, 300, 120, O);
  p.clip([[170, by - 130], [790, by - 130], [790, by + 130], [170, by + 130]], () => {
    p.ell(490, by + 92, 260, 54, W, 0);
    for (let i = 0; i < 9; i++) { const x = 240 + i * 58; p.poly([[x - 16, by - 130], [x + 18, by - 130], [x + 4 + (i % 2 ? 12 : -8), by - 10], [x - 6, by + 20]], "#2a2020", 0); }
  });
  p.ell(480, by, 300, 120, null);
  leg(p, [390, by + 70], 240, 74, O, ph, 60, 1, paw(O));
  leg(p, [640, by + 60], 250, 74, O, ph + 0.5, 60, 1, paw(O));
  // head
  const hx = 820, hy = by - 90, nod = 5 * Math.sin(TAU * ph * 2);
  p.ell(hx - 40, hy - 70 + nod, 30, 34, O, 9); p.ell(hx - 40, hy - 66 + nod, 15, 18, "#2a2020", 0);
  p.ell(hx, hy + nod, 110, 96, O);
  p.ell(hx + 70, hy + 40 + nod, 62, 46, W, 9);
  for (const [x, y, a] of [[-60, -40, -0.3], [-30, -60, 0.1], [-70, 10, -0.6], [-40, 50, -0.8]] as const) p.stroke([[hx + x, hy + y + nod], [hx + x + 34 * Math.cos(a), hy + y + 34 * Math.sin(a) + nod]], 10);
  p.ell(hx + 118, hy + 20 + nod, 16, 12, "#2a2020", 0);
  p.stroke(quad([hx + 100, hy + 54 + nod], [hx + 86, hy + 70 + nod], [hx + 64, hy + 62 + nod], 5), 5);
  for (const k of [-1, 1]) p.stroke([[hx + 90, hy + 46 + k * 6 + nod], [hx + 150, hy + 40 + k * 18 + nod]], 3, "#2a2020");
  if (blink) p.stroke([[hx + 34, hy - 22 + nod], [hx + 64, hy - 22 + nod]], 6);
  else { p.ell(hx + 48, hy - 22 + nod, 13, 15, "#f6e04a", 5); p.ell(hx + 51, hy - 21 + nod, 4, 10, "#1a1414", 0); }
}
