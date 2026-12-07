// The molasses: a glossy, sticky two-tone material (sun highlight, sky sheen at grazing angles, amber glow where the
// sun shines through thin crests), the curling lip that rides the wave front, and the splashes: crest spray, a burst
// and a crown wherever the wave hits something, and the eruption when the tank bursts. Everything is a function of
// time only (frames render out of order in parallel processes), seeded per particle.
import * as THREE from "three";
import { twoTone } from "./lib/shade";
import { NOINK } from "./lib/ink";
import { T, TANK, tauAt, frontAt, frontX, floodH, hrand, clamp } from "./story";

export const GLOSS = { uSky: { value: new THREE.Color("#c8d4e0") }, uGloss: { value: 1 }, uThick: { value: 0 } };
/** molasses: dark glossy brown; specular sun glints, a sky sheen at grazing angles, amber light through the thin parts */
export function molassesMat(col = "#5e2608", map?: THREE.Texture) {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: col, map, side: THREE.DoubleSide, emissive: new THREE.Color("#2c0e02") }), 0.35);
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, GLOSS);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSky; uniform float uGloss; uniform float uThick;")
      .replace("#include <opaque_fragment>", `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 N = geometryNormal, V = geometryViewDir;
  float nv = clamp( dot( N, V ), 0.0, 1.0 );
  vec3 H = normalize( sunV + V );
  float g = uGloss * ( 1.0 - 0.6 * uThick );
  float spec = pow( max( dot( N, H ), 0.0 ), mix( 220.0, 60.0, uThick ) ) * sunVis;
  float spec2 = pow( max( dot( N, H ), 0.0 ), 18.0 ) * sunVis;
  float fres = pow( 1.0 - nv, 4.0 );
  float through = pow( max( dot( -sunV, V ), 0.0 ), 3.0 ) * ( 1.0 - nv ) ;
  outgoingLight += g * ( vec3( 1.0, 0.9, 0.75 ) * spec * 1.1 + vec3( 0.8, 0.45, 0.18 ) * spec2 * 0.08 + mix( uSky, vec3( 0.9, 0.7, 0.5 ), 0.5 ) * fres * 0.22 )
    + vec3( 0.6, 0.24, 0.03 ) * through * 0.3;
}
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "molasses2";
  return m;
}

const G = 9.8;
const TF = TANK.z + TANK.r;
/** distance from the tank wall at which the front arrives at tau; inverse of frontAt */
export function hitTau(d: number) { for (let s = 0; s < 14; s += 0.02) if (frontAt(s) >= d) return s; return 99; }

type Obstacle = { x: number; z: number; size: number; tau: number };
/** The curling lip, the droplets, the crowns. */
export class Molasses {
  group = new THREE.Group();
  mat: THREE.MeshLambertMaterial;
  lip: THREE.Mesh; lipGeo: THREE.BufferGeometry; NU = 48; NV = 22;
  drops: THREE.InstancedMesh; NDROP = 1800;
  crowns: THREE.Mesh[] = [];
  obstacles: Obstacle[] = [];
  constructor() {
    this.mat = molassesMat("#74300c");
    // the lip: a sheet across the street (u) following a curling profile (v)
    const NU = this.NU, NV = this.NV, pos = new Float32Array((NU + 1) * (NV + 1) * 3), idx: number[] = [];
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    this.lipGeo = new THREE.BufferGeometry(); this.lipGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); this.lipGeo.setIndex(idx);
    this.lip = new THREE.Mesh(this.lipGeo, this.mat); this.lip.frustumCulled = false; this.lip.castShadow = true; this.lip.receiveShadow = true; this.group.add(this.lip);
    // droplets: stretched glossy blobs
    const dropMat = molassesMat("#7c3410"); dropMat.emissive.set("#3c1605");   // lighter, so spray reads as glints, not holes
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), dropMat, this.NDROP); this.drops.frustumCulled = false; this.drops.castShadow = false; this.drops.layers.set(NOINK); this.group.add(this.drops);
    // crowns: open, flared sheets thrown up where the wave hits something
    for (let k = 0; k < 24; k++) {
      const pts: THREE.Vector2[] = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new THREE.Vector2(0.35 + 0.65 * u + 0.25 * u * u * u, u)); }
      const c = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), this.mat); c.visible = false; c.castShadow = true; this.group.add(c); this.crowns.push(c);
    }
  }
  /** an obstacle in the wave's path (x, z, size): when the front reaches it, it bursts */
  addObstacle(x: number, z: number, size: number) {
    const d = Math.abs(x) < 8.2 && z > TF ? z - TF : Math.hypot(x - TANK.x, z - TANK.z) - TANK.r;
    const tau = hitTau(Math.max(0, d));
    if (tau < 11) this.obstacles.push({ x, z, size, tau });
  }

  update(t: number, thick: number) {
    const tau = tauAt(t);
    GLOSS.uThick.value = thick;
    this.group.visible = tau > 0;
    if (!this.group.visible) return;
    this.updateLip(t, tau);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    let n = 0;
    const put = (x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number) => {
      if (n >= this.NDROP || r < 0.01) return;
      v.set(vx, vy, vz); const sp = v.length();
      q.setFromUnitVectors(Z, sp > 0.01 ? v.normalize() : Z);
      s.set(r, r, r * (1 + Math.min(3.5, sp * 0.25)));
      M.compose(p.set(x, y, z), q, s); this.drops.setMatrixAt(n++, M);
    };
    // 1) the tank bursts: a radial eruption of molasses from the opening seams
    for (let i = 0; i < 360; i++) {
      const t0 = hrand(i, 1) * 0.5, a = tau - t0, life = 2.2;
      if (a < 0 || a > life) continue;
      const th = (hrand(i, 2) - 0.5) * Math.PI * 2 * (hrand(i, 9) < 0.6 ? 0.25 : 1), y0 = 1 + hrand(i, 3) * 12;
      const out = 5 + hrand(i, 4) * 11, up = 2 + hrand(i, 5) * 9;
      const R = TANK.r + out * a, y = y0 + up * a - 0.5 * G * a * a;
      if (y < -0.2) continue;
      put(TANK.x + Math.sin(th) * R, y, TANK.z + Math.cos(th) * R, Math.sin(th) * out, up - G * a, Math.cos(th) * out, (0.05 + hrand(i, 6) * 0.17) * (1 - 0.3 * a / life));
    }
    // 2) spray off the running crest: each droplet re-spawns every P seconds at the front where it was then
    const P = 1.15;
    for (let i = 0; i < 230; i++) {
      const ph = hrand(i, 11) * P, cyc = Math.floor((tau - ph) / P), t0 = cyc * P + ph, a = tau - t0;
      if (t0 < 0.15 || t0 > 10.5) continue;
      const x0 = (hrand(i + cyc * 7, 12) - 0.5) * 16, z0 = TF + frontAt(t0) + frontX(x0, t0) - 0.6, tf0 = t < T.january - 0.1 ? t0 - 3.2 : t0 + T.explodes;
      const crest = floodH(x0, z0 - 1.2, tf0);
      const fv = Math.max(2, 15.6 - 1.4 * t0), vz = fv * (0.7 + 0.6 * hrand(i + cyc, 13)), vy = 1.5 + hrand(i + cyc, 14) * 4.5 * Math.min(1, crest / 4), vx = (hrand(i + cyc, 15) - 0.5) * 3;
      const y = crest * (0.85 + 0.2 * hrand(i, 16)) + vy * a - 0.5 * G * a * a;
      const zz = z0 + vz * a, ground = floodH(x0 + vx * a, zz, t);
      if (y < ground - 0.1 || y < 0) continue;
      put(x0 + vx * a, y, zz, vx, vy - G * a, vz, (0.025 + hrand(i, 17) * 0.07) * Math.min(1, crest / 3 + 0.3));
    }
    // 3) a burst at every obstacle the wave hits, and a crown sheet thrown up around it
    let c = 0;
    for (const [k, O] of this.obstacles.entries()) {
      const a = tau - O.tau;
      if (a < 0 || a > 1.8) continue;
      const H = Math.max(1, floodH(O.x, O.z - 1.5, t - a)) * O.size;
      for (let i = 0; i < 34; i++) {
        const th = Math.PI * (0.15 + 0.7 * hrand(k * 40 + i, 21)) * (hrand(k * 40 + i, 27) < 0.5 ? -1 : 1), up = (3 + hrand(k * 40 + i, 22) * 7) * Math.sqrt(O.size), out = 1 + hrand(k * 40 + i, 23) * 4;
        const vx = Math.sin(th) * out, vz = -Math.abs(Math.cos(th)) * out * 0.6 + 2.5, y = H * 0.6 + up * a - 0.5 * G * a * a;
        if (y < 0.2) continue;
        put(O.x + vx * a, y, O.z + vz * a, vx, up - G * a, vz, (0.03 + hrand(k * 40 + i, 24) * 0.08) * Math.sqrt(O.size));
      }
      if (c < this.crowns.length && a < 1.1) {
        const cr = this.crowns[c++], u = a / 1.1;
        cr.visible = true; cr.position.set(O.x, Math.max(0.2, floodH(O.x, O.z, t) * 0.6), O.z);
        const R = (0.5 + 2.2 * Math.sqrt(u)) * O.size, h = (2.6 * Math.sin(Math.PI * Math.min(1, u * 1.2))) * O.size;
        cr.scale.set(R, Math.max(0.05, h), R * 0.8); cr.rotation.x = -0.25;
      }
    }
    for (; c < this.crowns.length; c++) this.crowns[c].visible = false;
    this.drops.count = n;
    this.drops.instanceMatrix.needsUpdate = true;
  }

  /** the curling crest along the front: from the wave's back over the top, out past the face, and curling under */
  updateLip(t: number, tau: number) {
    const NU = this.NU, NV = this.NV, pos = this.lipGeo.attributes.position as THREE.BufferAttribute, arr = pos.array as Float32Array;
    const live = tau > 0.25 && tau < 10.5;
    this.lip.visible = live;
    if (!live) return;
    const F = frontAt(tau), curl = clamp(1.2 - tau / 9, 0.25, 1);
    for (let i = 0; i <= NU; i++) {
      const x = -8.15 + (16.3 * i) / NU, fz = TF + F + frontX(x, tau);
      const H = Math.max(0.4, floodH(x, fz - 2.2, t)), wob = 0.08 * Math.sin(x * 2.3 + t * 7);
      for (let j = 0; j <= NV; j++) {
        const v = j / NV;
        // profile: back slope at the crest (-3H .. 0), over the top, forward to the lip tip, curling down and back
        const ang = -0.3 + v * (Math.PI * 1.35) * curl;
        const R = H * (0.42 - 0.18 * v);
        let dz = -2.4 * H * (1 - v) * (1 - v) + Math.sin(ang) * R * 1.1, dy = H * (0.6 + 0.4 * (1 - v) * (1 - v)) + Math.cos(ang) * R - R;
        dz += v * v * 0.6 * H * curl;
        const k = (i * (NV + 1) + j) * 3;
        arr[k] = x; arr[k + 1] = Math.max(0.05, dy * (1 + wob)); arr[k + 2] = fz - 0.4 * H + dz;
      }
    }
    pos.needsUpdate = true; this.lipGeo.computeVertexNormals(); this.lipGeo.computeBoundingSphere();
  }
}
