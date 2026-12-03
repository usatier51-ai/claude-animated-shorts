// The astronaut: a flat 2D cartoon card (toon.ts bodyFront, lit by cardShade) floating in the 3D cabin, plus
//  - real 3D water (metaballs) sitting ON the card's face. Its shader samples the card's own texture through the
//    water's normals, so the eye behind the ball is magnified like a lens, with a fresnel sheen, two glints and a
//    plum ink rim where the ball meets the face;
//  - an overlay card (drink pouch in the hand, gravity arrow + red X, sting marks) and vapour puffs.
// Design space = toon.ts 600 x 1000 (soles at y = 975); SU metres per design unit.
import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { Pen, bodyFront, headBlob, INK, type Outfit } from "./lib/toon";
import { cardShade, CARD_K } from "./lib/cardshade";
import { NOINK } from "./lib/ink";
import { glowTex } from "./paint";
import { C, L, EYE_A, EYE_B, seg, eout, ease, back, lerp, clamp, waterState, pouchState, droplets, faceState, HEAD, type Face } from "./story";

export const SU = 0.00216;
const SEED = 4;
const OUT: Outfit = { jacket: "#2f6fd0", pants: "#b89a6a", boots: "#3b3f52", hat: "hair", hair: "#6b4a32", skin: "#ffdcbc" };

// body geometry (stand / fall share the same head position)
const HB = headBlob(SEED, 118, 0);
const W = 2 * HB.a, HH = 2 * HB.b, u = W / 100;
const torsoBot = 975 - 1.4 * HH, chin = torsoBot - 1.1 * HH, hc = chin - HB.b;
const Ta = (0.4 * W) / 1.06;
const HAND: [number, number] = [300 + 1.3 * Ta + 24 * u, chin + 0.12 * HH - 0.68 * HH]; // fall-mode right hand (viewer's right)
const KX = (13 * u) / 8.5, KY = 3.9, KR = 4.3;
/** 2D head units (tears.py) -> design units */
const D = (x: number, y: number): [number, number] => [300 + x * KX, hc + (y - EYE_A[1]) * KY];
export const EYE_D = D(EYE_A[0], EYE_A[1]);
const toLocal = (dx: number, dy: number) => new THREE.Vector3((dx - 300) * SU, (975 - dy) * SU, 0);

// ---------------- canvas cards ----------------
class CanvasCard {
  cv = document.createElement("canvas");
  g: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  key = "";
  constructor(public k: number) {
    this.cv.width = Math.round(600 * k); this.cv.height = Math.round(1000 * k);
    this.g = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
  }
  draw(key: string, fn: (p: Pen) => void) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    fn(new Pen(g));
    this.tex.needsUpdate = true;
  }
}

const cardGeo = () => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; };

// ---------------- water material ----------------
const WATER_VERT = /* glsl */ `
uniform mat4 toCard;
varying vec3 vN; varying vec3 vV; varying vec3 vCard;
void main() {
  vCard = (toCard * vec4(position, 1.0)).xyz;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const WATER_FRAG = /* glsl */ `
uniform sampler2D map; uniform float SU; uniform float mag; uniform vec3 ink; uniform float rimW;
varying vec3 vN; varying vec3 vV; varying vec3 vCard;
void main() {
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 V = normalize(-vV);
  float ndv = clamp(dot(n, V), 0.0, 1.0), fres = 1.0 - ndv;
  // lens: look through the ball at the card, pulled toward the ball's centre -> magnified
  vec2 p = vCard.xy - n.xy * mag;
  vec2 uv = vec2((p.x / SU + 300.0) / 600.0, 1.0 - (975.0 - p.y / SU) / 1000.0);
  vec4 tex = texture2D(map, uv);
  vec3 tint = vec3(0.70, 0.88, 1.05);
  vec3 back = tex.rgb * tint * 1.02 + vec3(0.02, 0.05, 0.09);
  float a = tex.a > 0.5 ? 1.0 : 0.0;
  vec3 col = mix(vec3(0.30, 0.62, 0.95), back, a);
  col = mix(col, vec3(0.62, 0.84, 1.0), smoothstep(0.35, 0.95, fres) * 0.65);     // sheen toward the rim
  float g1 = pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.70))), 0.0), 90.0);
  float g2 = pow(max(dot(n, normalize(vec3(0.35, -0.45, 0.82))), 0.0), 160.0);
  col += vec3(1.6) * smoothstep(0.35, 0.55, g1) + vec3(0.9) * smoothstep(0.4, 0.6, g2);
  float alpha = mix(0.55 + 0.4 * fres, 1.0, a);
  float rim = smoothstep(1.0 - rimW * 1.6, 1.0 - rimW * 0.6, fres);
  col = mix(col, ink, rim * 0.95);
  alpha = max(alpha, rim);
  gl_FragColor = vec4(col, alpha);
}`;

export class Actor {
  group = new THREE.Group();
  body = new CanvasCard(2.6);
  over = new CanvasCard(1.3);
  bodyMesh: THREE.Mesh;
  overMesh: THREE.Mesh;
  mc: MarchingCubes;
  wmat: THREE.ShaderMaterial;
  puffs: THREE.Sprite[] = [];
  private S = 170; // metaball box half size (design units)
  private mcCentre: [number, number];

  constructor() {
    const G = this.group;
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: this.body.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.bodyMesh = new THREE.Mesh(cardGeo(), mat);
    this.bodyMesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.bodyMesh.layers.set(NOINK);
    G.add(this.bodyMesh);
    const om = new THREE.MeshBasicMaterial({ map: this.over.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: true });
    this.overMesh = new THREE.Mesh(cardGeo(), om);
    this.overMesh.position.z = 0.004; this.overMesh.renderOrder = 2;
    this.overMesh.layers.set(NOINK);
    G.add(this.overMesh);
    this.wmat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        map: { value: this.body.tex }, SU: { value: SU }, mag: { value: 0.022 }, toCard: { value: new THREE.Matrix4() },
        ink: { value: new THREE.Color("#241726") }, rimW: { value: 0.12 },
      },
    });
    this.mc = new MarchingCubes(56, this.wmat, false, false, 60000);
    this.mc.isolation = 80;
    this.mcCentre = [EYE_D[0] - 20, EYE_D[1] + 40];
    const c = toLocal(this.mcCentre[0], this.mcCentre[1]);
    this.mc.position.set(c.x, c.y, 0);
    this.mc.scale.setScalar(this.S * SU);
    this.mc.renderOrder = 1;
    this.mc.layers.set(NOINK);
    this.mc.frustumCulled = false;
    G.add(this.mc);
    const pm = new THREE.SpriteMaterial({ map: glowTex("rgba(255,255,255,0.95)"), transparent: true, depthWrite: false, color: new THREE.Color(1.15, 1.2, 1.3) });
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(pm.clone());
      s.layers.set(NOINK); s.renderOrder = 3; s.visible = false;
      this.puffs.push(s); G.add(s);
    }
  }

  /** place, billboard and redraw for time t */
  update(t: number, cam: THREE.Camera) {
    const f = faceState(t);
    const G = this.group;
    // float: slow bob + roll; the head stays near HEAD
    const bob = 0.018 * Math.sin(t * 1.3), sway = 0.012 * Math.sin(t * 0.8 + 1);
    const shake = f.shake * 0.006 * Math.sin(t * 70);
    G.position.set(HEAD.x + sway + shake, HEAD.y - (975 - hc) * SU + bob, HEAD.z);
    G.quaternion.copy(cam.quaternion);
    // roll about the head centre (slow drift)
    const roll = 0.05 * Math.sin(t * 0.55) + 0.02;
    const pivot = new THREE.Vector3(0, (975 - hc) * SU, 0);
    G.updateMatrix();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll);
    G.quaternion.multiply(q);
    const off = pivot.clone().applyQuaternion(cam.quaternion).sub(pivot.clone().applyQuaternion(G.quaternion));
    G.position.add(off);

    this.drawBody(f);
    this.drawOver(t);
    this.updateWater(t);
  }

  private drawBody(f: Face) {
    const wave = f.wave === undefined ? undefined : Math.round(f.wave * 12) / 12;
    const key = `${f.expr}|${f.look}|${f.blink}|${f.mode}|${wave}`;
    this.body.draw(key, (p) => bodyFront(p, OUT, {
      mode: f.mode, expr: f.expr, look: f.look, blink: f.blink, wave, light: -2.3, facing: 0, seed: SEED,
    }));
  }

  private pouchTip(sl: number): [number, number] {
    // straw tip of the pouch held in the right hand (same transform as drawOver)
    const a = -0.5, tx = -6 * sl, ty = -112 * sl, [hx, hy] = HAND;
    return [hx + tx * Math.cos(a) - ty * Math.sin(a), hy + tx * Math.sin(a) + ty * Math.cos(a)];
  }

  private drawOver(t: number) {
    const ps = pouchState(t);
    const aIn = eout(seg(t, C(4, 0), C(4, 0) + 0.35)), aOut = 1 - seg(t, C(4, 3) + 0.2, C(4, 3) + 0.5);
    const arrow = aIn > 0 && aOut > 0;
    const sting = t >= C(7, 4) - 0.05 && t < C(7, 4) + 2.2;
    const key = ps || arrow || sting ? `${t.toFixed(3)}` : "none";
    this.over.draw(key, (p) => {
      const g = p.g;
      if (ps && ps.slide > 0.01) {
        const sl = back(ps.slide) * 0.92 + 0.08 * ps.slide, sq = ps.sq;
        const [hx, hy] = HAND;
        g.save();
        g.translate(hx, hy); g.rotate(-0.5); g.scale(sl, sl);
        const w = 34 * (1 - 0.25 * sq), top = -88, bot = 10;
        // foil pouch
        g.beginPath(); g.moveTo(-w, top); g.lineTo(w, top); g.lineTo(w + 4, bot); g.lineTo(-w - 4, bot); g.closePath();
        g.fillStyle = "#d9dde4"; g.fill();
        // clear window with the water level
        g.fillStyle = "#7cc3f2"; g.fillRect(-w + 9, top + 26 + 12 * sq, 2 * w - 18, bot - top - 40 - 12 * sq);
        g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(-w + 13, top + 30 + 12 * sq, 6, 24);
        g.fillStyle = "#e24b3b"; g.fillRect(-w + 6, top + 8, 2 * w - 12, 10);
        g.lineWidth = 7; g.strokeStyle = INK; g.lineJoin = "round";
        g.beginPath(); g.moveTo(-w, top); g.lineTo(w, top); g.lineTo(w + 4, bot); g.lineTo(-w - 4, bot); g.closePath(); g.stroke();
        // straw
        g.lineCap = "round";
        g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(0, top); g.lineTo(0, top - 18); g.lineTo(-6, top - 24); g.stroke();
        g.strokeStyle = "#f2c230"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, top); g.lineTo(0, top - 18); g.lineTo(-6, top - 24); g.stroke();
        // fingers squeezing
        for (const fy of [-50, -30, -10]) {
          g.strokeStyle = INK; g.lineWidth = 13;
          g.beginPath(); g.moveTo(w + 2, fy); g.lineTo(w + 14 - 6 * sq, fy + 4); g.stroke();
          g.beginPath(); g.moveTo(-w - 2, fy); g.lineTo(-w - 14 + 6 * sq, fy + 4); g.stroke();
        }
        g.restore();
        p.dot(hx, hy, 5.5 * u);
      }
      if (arrow) {
        const al = aIn * aOut, x = 470, y0 = hc - 40, y1 = y0 + 190 * aIn;
        g.globalAlpha = al;
        g.strokeStyle = INK; g.lineWidth = 10; g.lineCap = "round";
        g.setLineDash([14, 18]); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(x - 24, y1 - 28); g.lineTo(x, y1); g.lineTo(x + 24, y1 - 28); g.stroke();
        p.ell(x, y0 - 24, 11, 14, "#7cc3f2", 5);
        const xs = back(seg(t, C(4, 2), C(4, 2) + 0.25));
        if (xs > 0) {
          const s = 46 * xs, cy = (y0 + y1) / 2;
          g.lineWidth = 30; g.strokeStyle = INK;
          g.beginPath(); g.moveTo(x - s, cy - s); g.lineTo(x + s, cy + s); g.moveTo(x - s, cy + s); g.lineTo(x + s, cy - s); g.stroke();
          g.lineWidth = 18; g.strokeStyle = "#e23b2e";
          g.beginPath(); g.moveTo(x - s, cy - s); g.lineTo(x + s, cy + s); g.moveTo(x - s, cy + s); g.lineTo(x + s, cy - s); g.stroke();
        }
        g.globalAlpha = 1;
      }
      if (sting) {
        const age = t - C(7, 4), a = age > 1.6 ? clamp(1 - (age - 1.6) / 0.6) : 1;
        g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
        const [ex, ey] = EYE_D;
        for (let k = 0; k < 6; k++) {
          const ang = -0.3 + (k * 2 * Math.PI) / 6 + 0.2 * Math.sin(age * 8);
          const r0 = 52 + 5 * Math.sin(age * 20 + k), r1 = r0 + 26;
          g.beginPath();
          g.moveTo(ex + Math.cos(ang) * r0, ey + Math.sin(ang) * r0);
          g.lineTo(ex + Math.cos(ang + 0.16) * (r0 + 13), ey + Math.sin(ang + 0.16) * (r0 + 13));
          g.lineTo(ex + Math.cos(ang) * r1, ey + Math.sin(ang) * r1);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    });
  }

  private updateWater(t: number) {
    const { blobs, vapour, wob } = waterState(t);
    const mc = this.mc, S = this.S;
    mc.reset();
    const add = (dx: number, dy: number, rD: number, k = 0) => {
      if (rD < 1) return;
      const nx = ((dx - this.mcCentre[0]) / S + 1) / 2, ny = ((this.mcCentre[1] - dy) / S + 1) / 2;
      // wobble: squash the ball with a few drifting satellites
      const rn = rD / (2 * S), sub = 12;
      mc.addBall(nx, ny, 0.5, (mc.isolation + sub) * rn * rn, sub);
      if (wob > 0.07 && rD > 12) {
        for (let j = 0; j < 3; j++) {
          const a = t * (5 + j) + j * 2.1 + k, d = rn * wob * 1.6;
          const s2 = 0.35 * rn;
          mc.addBall(nx + Math.cos(a) * d, ny + Math.sin(a * 1.3) * d, 0.5 + Math.sin(a * 0.7) * d * 0.5, (mc.isolation + sub) * s2 * s2 * 0.6, sub);
        }
      }
    };
    blobs.forEach(([x, y, r], k) => { const [dx, dy] = D(x, y); add(dx, dy, r * KR, k); });
    // droplets flying from the straw to the eye
    const ps = pouchState(t);
    if (ps && ps.slide > 0.5) {
      const tip = this.pouchTip(1);
      for (const [a, r] of droplets(t)) {
        const x = lerp(tip[0], EYE_D[0] + 12, a), y = lerp(tip[1], EYE_D[1] + 8, a) - 18 * Math.sin(Math.PI * a);
        add(x, y, r * 4.5);
      }
    }
    mc.update();
    mc.updateMatrix();
    (this.wmat.uniforms.toCard.value as THREE.Matrix4).copy(mc.matrix);
    // magnification strength follows the biggest ball
    const big = blobs.reduce((m, b) => Math.max(m, b[2]), 0) * KR * SU;
    this.wmat.uniforms.mag.value = big * 0.45;
    this.wmat.uniforms.rimW.value = 0.1;
    // vapour puffs
    this.puffs.forEach((s, i) => {
      const v = vapour[i];
      s.visible = !!v;
      if (!v) return;
      const [dx, dy] = D(v[0], v[1]);
      const pl = toLocal(dx, dy);
      s.position.set(pl.x, pl.y, 0.06);
      s.scale.setScalar(v[2] * KR * SU * 5.5);
      (s.material as THREE.SpriteMaterial).opacity = 0.85 * v[3];
    });
  }
}

export { EYE_B, ease, L };
