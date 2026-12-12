// Animals: jointed quadrupeds (cart horses and dogs) and birds (gulls, pigeons), all built from simple rounded solids
// with toon materials, animated per frame: gaits (walk, trot, gallop), rearing and pawing, paddling in the flood,
// breathing, ear flicks, tail swishes; wings that flap and glide.
import * as THREE from "three";
import { twoTone } from "./lib/shade";

const lam = (col: THREE.ColorRepresentation) => twoTone(new THREE.MeshLambertMaterial({ color: col }), 1);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const capsuleZ = (r: number, len: number) => { const g = new THREE.CapsuleGeometry(r, len, 6, 12); g.rotateX(Math.PI / 2); return g; };
const segY = (r0: number, r1: number, len: number) => { const g = new THREE.CylinderGeometry(r1, r0, len, 10); g.translate(0, -len / 2, 0); return g; };
const hr = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export type QuadKind = "horse" | "dog" | "ox";
export type QuadPose = {
  gait?: number;      // 0 stand .. 1 walk .. 2 trot .. 3 gallop (blend of amplitude and speed)
  phase?: number;     // gait cycle phase, radians
  rear?: number;      // 0..1 rearing up on the hind legs, front legs pawing
  swim?: number;      // 0..1 thrashing / paddling in the flood
  head?: number;      // + head up, - head down (nod)
  yaw?: number;       // head turn
  wag?: number;       // tail wag speed (dogs)
  sniff?: number;     // 0..1 nose up, sniffing the air
};
type Leg = { hip: THREE.Group; knee: THREE.Group; front: boolean; side: number };

/** A four-legged animal facing +z, feet on y = 0. */
export class Quad {
  root = new THREE.Group(); body = new THREE.Group(); neckYaw = new THREE.Group(); neck = new THREE.Group(); headG = new THREE.Group();
  tail: THREE.Group[] = []; legs: Leg[] = []; ears: THREE.Group[] = []; chest!: THREE.Mesh;
  legH: number; L: number; r: number;
  constructor(public kind: QuadKind, coat: string, public seed = 1, opts: { mane?: string; socks?: string; blaze?: boolean; harness?: boolean; collar?: string } = {}) {
    const ox = kind === "ox", horse = kind === "horse" || ox;
    const r = (this.r = ox ? 0.44 : horse ? 0.36 : 0.14), L = (this.L = ox ? 1.6 : horse ? 1.55 : 0.5), legH = (this.legH = ox ? 0.72 : horse ? 0.95 : 0.32);
    const cm = lam(coat), dark = lam(opts.mane ?? (horse ? "#2a1e18" : coat)), hoofM = lam("#1e1814"), white = lam("#f4f0e8"), black = lam("#111111");
    // the body pivots at the hips, so rearing lifts the front
    this.body.position.set(0, legH + r * 0.55, -L / 2);
    this.root.add(this.body);
    const torso = mesh(capsuleZ(r, L - r * 1.2), cm, 0, 0, L / 2); torso.scale.set(horse ? 0.92 : 0.85, horse ? 1.05 : 0.92, 1); this.body.add(torso);
    this.chest = mesh(new THREE.SphereGeometry(r * (horse ? 1.08 : 1.0), 14, 10), cm, 0, r * 0.05, L - r * 0.45); this.body.add(this.chest);
    const rump = mesh(new THREE.SphereGeometry(r * (horse ? 1.1 : 0.95), 14, 10), cm, 0, r * 0.12, r * 0.45); this.body.add(rump);
    if (horse) { const belly = mesh(new THREE.SphereGeometry(r * 1.02, 12, 8), cm, 0, -r * 0.12, L * 0.5); belly.scale.set(0.95, 0.9, 1.5); this.body.add(belly); }
    // neck and head
    this.neckYaw.position.set(0, r * (horse ? 0.55 : 0.6), L - r * (horse ? 0.35 : 0.1)); this.body.add(this.neckYaw); this.neckYaw.add(this.neck);
    const nl = ox ? 0.42 : horse ? 0.78 : 0.13;
    const neckM = mesh(new THREE.CylinderGeometry(ox ? 0.24 : horse ? 0.15 : 0.085, ox ? 0.34 : horse ? 0.27 : 0.11, nl, 12), cm, 0, nl / 2, 0); this.neck.add(neckM);
    this.neck.rotation.x = ox ? 1.2 : horse ? 0.55 : 0.95;
    this.headG.position.set(0, nl, 0); this.neck.add(this.headG);
    if (horse) {
      const skull = mesh(capsuleZ(0.16, 0.2), cm, 0, 0.03, 0.1); skull.scale.set(0.9, 1, 1); this.headG.add(skull);
      const jaw = mesh(new THREE.SphereGeometry(0.17, 12, 10), cm, 0, -0.04, 0.06); jaw.scale.set(0.78, 1, 1.05); this.headG.add(jaw);
      const muzzle = mesh(capsuleZ(0.12, 0.26), cm, 0, -0.03, 0.42); muzzle.scale.set(0.85, 1, 1); this.headG.add(muzzle);
      const nose = mesh(new THREE.SphereGeometry(0.115, 12, 8), lam(opts.blaze ? "#e8d8c8" : "#3a2a24"), 0, -0.05, 0.58); nose.scale.set(0.95, 0.85, 0.6); this.headG.add(nose);
      for (const sx of [-1, 1]) this.headG.add(mesh(new THREE.SphereGeometry(0.022, 6, 4), black, sx * 0.05, -0.02, 0.645));
      if (opts.blaze) { const bl = mesh(new THREE.BoxGeometry(0.07, 0.02, 0.42), white, 0, 0.11, 0.3); bl.rotation.x = 0.2; this.headG.add(bl); }
      this.headG.rotation.x = ox ? -0.35 : 0.3;
      // the mane along the back of the neck, a forelock
      if (ox) {
        // horns curving out and up, a broad poll, a dewlap under the neck
        for (const sx of [-1, 1]) { const hg = new THREE.Group(); hg.position.set(sx * 0.12, 0.13, 0.04); hg.rotation.z = -sx * 1.25; this.headG.add(hg);
          const h1 = mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 8), lam("#e8dcc0"), 0, 0.1, 0); hg.add(h1); const h2 = mesh(new THREE.ConeGeometry(0.03, 0.16, 8), lam("#e8dcc0"), 0.0, 0.26, 0); h2.position.x = sx * 0.04; h2.rotation.z = sx * 0.9; hg.add(h2); }
        const poll = mesh(new THREE.SphereGeometry(0.15, 10, 8), cm, 0, 0.1, 0.02); poll.scale.set(1.25, 0.6, 0.9); this.headG.add(poll);
        const dew = mesh(new THREE.SphereGeometry(0.2, 10, 8), cm, 0, -0.12, 0.15); dew.scale.set(0.5, 1, 1.4); this.neck.add(dew);
        const hump = mesh(new THREE.SphereGeometry(r * 0.7, 10, 8), cm, 0, r * 0.62, L * 0.82); hump.scale.set(1, 0.6, 1.2); this.body.add(hump);
      } else for (let k = 0; k < 7; k++) { const u = k / 6; const m = mesh(new THREE.BoxGeometry(0.06, 0.14, 0.12), dark, 0, 0.06 + u * (nl - 0.08), -0.15 + u * 0.06); m.rotation.x = -0.3; this.neck.add(m); }
      if (!ox) { const fl = mesh(new THREE.BoxGeometry(0.11, 0.03, 0.13), dark, 0, 0.17, 0.08); fl.rotation.x = 0.25; this.headG.add(fl); }
    } else {
      const skull = mesh(new THREE.SphereGeometry(0.125, 12, 10), cm, 0, 0.04, 0.04); this.headG.add(skull);
      const snout = mesh(capsuleZ(0.06, 0.12), lam(opts.socks ?? coat), 0, -0.02, 0.17); this.headG.add(snout);
      this.headG.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), black, 0, -0.005, 0.245));
      const tongue = mesh(new THREE.BoxGeometry(0.04, 0.01, 0.06), lam("#e0607a"), 0, -0.07, 0.2); tongue.rotation.x = 0.5; this.headG.add(tongue);
      this.headG.rotation.x = -0.75;
    }
    // eyes: a white with a dark pupil and a glint
    for (const sx of [-1, 1]) {
      const e = horse ? mesh(new THREE.SphereGeometry(0.04, 10, 8), white, sx * 0.13, 0.07, 0.17) : mesh(new THREE.SphereGeometry(0.03, 10, 8), white, sx * 0.065, 0.06, 0.1);
      const p = mesh(new THREE.SphereGeometry(horse ? 0.028 : 0.021, 8, 6), black, sx * (horse ? 0.018 : 0.012), 0, horse ? 0.018 : 0.014); e.add(p);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(horse ? 0.009 : 0.007, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" })); gl.position.set(sx * (horse ? 0.025 : 0.018), 0.012, horse ? 0.035 : 0.026); e.add(gl);
      this.headG.add(e);
      if (horse && opts.harness) { const bk = mesh(new THREE.BoxGeometry(0.015, 0.07, 0.08), lam("#2a1a10"), sx * 0.165, 0.08, 0.1); this.headG.add(bk); }
    }
    // ears: horses' pointed and pricked, dogs' floppy
    for (const sx of [-1, 1]) {
      const eg = new THREE.Group(); eg.position.set(sx * (horse ? 0.08 : 0.08), horse ? 0.14 : 0.09, horse ? 0.02 : 0.0); this.headG.add(eg); this.ears.push(eg); if (!horse) eg.position.set(sx * 0.095, 0.07, -0.01);
      if (ox) { const e = mesh(new THREE.SphereGeometry(0.07, 8, 6), cm, 0, 0, 0); e.scale.set(1.6, 0.5, 0.8); e.position.x = sx * 0.12; eg.add(e); eg.position.y = 0.06; }
      else if (horse) { const e = mesh(new THREE.ConeGeometry(0.045, 0.15, 8), cm, 0, 0.07, 0); e.scale.set(1, 1, 0.6); eg.add(e); eg.rotation.z = -sx * 0.22; }
      else { const e = mesh(new THREE.SphereGeometry(0.05, 8, 6), dark, 0, -0.06, 0); e.scale.set(0.35, 1.2, 0.8); eg.add(e); eg.rotation.z = sx * 0.15; }
    }
    // harness: a padded collar, a saddle pad with straps, the traces back to the wagon
    if (opts.harness) {
      const collar = mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 18), lam("#3a2416"), 0, 0.12, 0); collar.rotation.x = Math.PI / 2 + 0.2; this.neck.add(collar);
      const hames = mesh(new THREE.TorusGeometry(0.29, 0.02, 4, 18, Math.PI), lam("#c9a24a"), 0, 0.14, 0.02); hames.rotation.x = Math.PI / 2 + 0.2; this.neck.add(hames);
      const pad = mesh(new THREE.BoxGeometry(r * 2.15, 0.08, 0.36), lam("#2a1a10"), 0, r * 0.98, L * 0.58); this.body.add(pad);
      const girth = mesh(new THREE.TorusGeometry(r * 1.02, 0.025, 4, 20), lam("#2a1a10"), 0, 0, L * 0.58); girth.rotation.y = Math.PI / 2; girth.scale.set(1, 1.05, 0.92); this.body.add(girth);
      for (const sx of [-1, 1]) { const tr = mesh(new THREE.BoxGeometry(0.03, 0.05, L * 0.95), lam("#2a1a10"), sx * r * 0.98, 0.02, L * 0.5); this.body.add(tr); }
      const bridle = mesh(new THREE.TorusGeometry(0.13, 0.015, 4, 16), lam("#2a1a10"), 0, -0.01, 0.42); bridle.rotation.y = Math.PI / 2; this.headG.add(bridle);
    }
    if (opts.collar) { const c = mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 14), lam(opts.collar), 0, 0.04, 0); c.rotation.x = Math.PI / 2; this.neck.add(c); }
    // legs: hip -> upper -> knee -> lower -> hoof/paw
    const a = ox ? 0.4 : horse ? 0.5 : 0.18, b = ox ? 0.36 : horse ? 0.52 : 0.19;
    for (const [front, side] of [[true, -1], [true, 1], [false, -1], [false, 1]] as [boolean, number][]) {
      const hip = new THREE.Group(); hip.position.set(side * r * 0.52, -r * 0.35, front ? L - r * 0.55 : r * 0.5); this.body.add(hip);
      const up = mesh(segY(horse ? (front ? 0.11 : 0.14) : 0.045, horse ? 0.075 : 0.03, a), cm); hip.add(up);
      if (!front) { const th = mesh(new THREE.SphereGeometry(horse ? 0.16 : 0.07, 10, 8), cm, 0, -0.05, 0); th.scale.set(0.8, 1.3, 1); hip.add(th); }
      const knee = new THREE.Group(); knee.position.set(0, -a, 0); hip.add(knee);
      knee.add(mesh(new THREE.SphereGeometry(horse ? 0.075 : 0.04, 8, 6), cm));
      const sock = opts.socks && (side + (front ? 1 : 0)) % 2 === 0;
      knee.add(mesh(segY(horse ? 0.06 : 0.028, horse ? 0.055 : 0.026, b), sock && horse ? white : cm));
      if (horse) { const fet = mesh(new THREE.SphereGeometry(0.085, 8, 6), sock ? white : dark, 0, -b + 0.06, -0.02); fet.scale.set(1, 0.9, 1.1); knee.add(fet); knee.add(mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.09, 10), hoofM, 0, -b + 0.0, 0.01)); }
      else { const paw = mesh(new THREE.SphereGeometry(0.04, 8, 6), cm, 0, -b, 0.02); paw.scale.set(1, 0.6, 1.3); knee.add(paw); }
      this.legs.push({ hip, knee, front, side });
    }
    // the tail: a chain of segments that swish
    let parent: THREE.Object3D = this.body, py = r * 0.55, pz = -r * 0.05;
    for (let k = 0; k < (horse ? 4 : 3); k++) {
      const g = new THREE.Group(); g.position.set(0, k === 0 ? py : -(horse ? 0.16 : 0.07), k === 0 ? pz : 0); parent.add(g);
      const rr = horse ? 0.07 - k * 0.006 + (k > 1 ? 0.03 : 0) : 0.035 - k * 0.008;
      g.add(mesh(segY(rr, rr * 0.9, horse ? 0.17 : 0.1), k === 0 && horse ? cm : dark));
      this.tail.push(g); parent = g;
    }
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  }

  update(t: number, p: QuadPose) {
    const ox = this.kind === "ox", horse = this.kind === "horse" || ox, s = this.seed, rear = p.rear ?? 0, swim = p.swim ?? 0, gait = p.gait ?? 0;
    const amp = Math.min(1, gait) * (horse ? 0.42 : 0.5) + Math.max(0, gait - 1) * 0.18;
    const ph = p.phase ?? t * (2 + gait * 2.4);
    const breath = Math.sin(t * (1.6 + gait) + s) * 0.015 + swim * 0.03 * Math.sin(t * 9);
    this.chest.scale.setScalar(1 + breath);
    // body: bob with the gait, rock in the flood, pitch up when rearing
    const bob = gait > 0 ? Math.abs(Math.sin(ph)) * 0.035 * Math.min(2, gait) : 0;
    this.body.position.y = this.legH + this.r * 0.55 + bob + rear * 0.05;
    this.body.rotation.x = -rear * (horse ? 0.95 : 0.7) * (0.92 + 0.08 * Math.sin(t * 6)) + swim * (-0.18 + 0.12 * Math.sin(t * 3.1 + s));
    this.body.rotation.z = swim * 0.16 * Math.sin(t * 2.3 + s) + (gait > 0 ? 0.02 * Math.sin(ph) : 0);
    // legs
    for (const [i, L] of this.legs.entries()) {
      const off = (L.front ? 0 : Math.PI) + (L.side > 0 ? Math.PI : 0) + (gait > 2.2 ? (L.front ? 0.6 : -0.6) * (L.side > 0 ? 1 : 0) : 0);
      let hip = amp * Math.sin(ph + off), knee = Math.max(0, Math.sin(ph + off + 0.9)) * amp * 1.4;
      if (rear > 0 && L.front) { const paw = Math.sin(t * 11 + i * 2.2); hip = hip * (1 - rear) + rear * (-1.0 + 0.45 * paw); knee = knee * (1 - rear) + rear * (1.3 + 0.4 * paw); }
      if (rear > 0 && !L.front) { hip = hip * (1 - rear) + rear * (horse ? 0.85 : 0.6); knee = knee * (1 - rear) + rear * 0.2; }
      if (swim > 0) { const sp = Math.sin(t * (7 + hr(s, i) * 3) + i * 1.7); hip = hip * (1 - swim) + swim * (L.front ? -0.5 + 0.7 * sp : 0.3 + 0.6 * sp); knee = knee * (1 - swim) + swim * (0.6 + 0.6 * Math.max(0, sp)); }
      L.hip.rotation.x = hip; L.knee.rotation.x = knee;
    }
    // head: nods with the gait, tosses in panic, up out of the flood, sniffs
    const nod = gait > 0 ? 0.08 * Math.sin(ph * 2) : 0.04 * Math.sin(t * 0.7 + s);
    const toss = (rear + swim) * 0.25 * Math.sin(t * (8 + hr(s, 3) * 3) + s);
    this.neck.rotation.x = (ox ? 1.2 : horse ? 0.55 : 0.95) - (p.head ?? 0) * 0.5 - rear * 0.35 - swim * 0.35 + nod + toss - (p.sniff ?? 0) * 0.4;
    this.headG.rotation.x = (ox ? -0.35 : horse ? 0.3 : -0.75) - (p.sniff ?? 0) * 0.5 + toss * 0.4;
    this.neckYaw.rotation.y = (p.yaw ?? 0) + (gait === 0 && !rear && !swim ? 0.25 * Math.sin(t * 0.37 + s * 2) : 0) + swim * 0.3 * Math.sin(t * 2.7 + s);
    if (p.sniff) this.headG.rotation.z = 0.06 * Math.sin(t * 14) * p.sniff;
    // ears: an occasional flick; pinned back in fear; dogs' bounce
    const flick = (t * 0.6 + hr(s, 5) * 3) % 2.7 < 0.15 ? 0.5 : 0;
    this.ears.forEach((e, k) => {
      if (ox) e.rotation.z = (k ? 1 : -1) * flick * 0.6;
      else if (horse) e.rotation.x = -(rear + swim) * 0.9 + (k ? flick : 0) - 0.1;
      else e.rotation.x = 0.25 * Math.sin(ph * 2 + k) * Math.min(1, gait) + (rear + swim) * 0.4;
    });
    // tail: swish (horses), wag (dogs), streaming out at speed
    this.tail.forEach((g, k) => {
      if (horse) { g.rotation.x = k === 0 ? 0.35 + gait * 0.25 + rear * 0.4 : 0.15 + 0.05 * k; g.rotation.z = 0.25 * Math.sin(t * (1.3 + swim * 4) + s - k * 0.6) * (1 + swim + rear); }
      else { const w = p.wag ?? 1; g.rotation.x = k === 0 ? Math.PI - 0.7 - 0.3 * Math.min(1, w) : -0.25; g.rotation.z = 0.6 * Math.sin(t * (6 + 10 * w) - k * 0.8) * Math.min(1, w + 0.2); }
    });
  }
}

/** A gull or pigeon: body, head, beak, two flapping wings, tail. Faces +z. */
export class Bird {
  root = new THREE.Group(); wings: THREE.Group[] = []; head = new THREE.Group(); body: THREE.Mesh;
  constructor(public kind: "gull" | "pigeon", public seed = 1) {
    const gull = kind === "gull", s = gull ? 1 : 0.55;
    const bm = lam(gull ? "#f6f6f2" : "#8a8fa0"), wm = lam(gull ? "#c9ced6" : "#6f7484"), tip = lam("#1e1e22");
    this.body = mesh(capsuleZ(0.08 * s, 0.22 * s), bm); this.body.scale.set(1, 0.95, 1); this.root.add(this.body);
    this.head.position.set(0, 0.06 * s, 0.17 * s); this.root.add(this.head);
    this.head.add(mesh(new THREE.SphereGeometry(0.065 * s, 10, 8), gull ? bm : lam("#6a7088")));
    if (!gull) { const neck = mesh(new THREE.SphereGeometry(0.06 * s, 8, 6), lam("#5a8a7a"), 0, -0.04 * s, -0.02 * s); this.head.add(neck); }
    const beak = mesh(new THREE.ConeGeometry(0.018 * s, 0.07 * s, 6), lam(gull ? "#f2c232" : "#3a3434"), 0, -0.005 * s, 0.085 * s); beak.rotation.x = Math.PI / 2; this.head.add(beak);
    for (const sx of [-1, 1]) this.head.add(mesh(new THREE.SphereGeometry(0.012 * s, 6, 4), tip, sx * 0.045 * s, 0.015 * s, 0.035 * s));
    const tail = mesh(new THREE.BoxGeometry(0.1 * s, 0.015 * s, 0.12 * s), gull ? bm : wm, 0, 0.01 * s, -0.2 * s); this.root.add(tail);
    for (const sx of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(sx * 0.06 * s, 0.03 * s, 0.03 * s); this.root.add(w);
      const inner = mesh(new THREE.BoxGeometry(0.22 * s, 0.015 * s, 0.13 * s), wm, sx * 0.11 * s, 0, 0); w.add(inner);
      const outer = new THREE.Group(); outer.position.set(sx * 0.22 * s, 0, 0); w.add(outer); outer.name = "outer";
      outer.add(mesh(new THREE.BoxGeometry(0.22 * s, 0.012 * s, 0.1 * s), wm, sx * 0.11 * s, 0, -0.01 * s));
      outer.add(mesh(new THREE.BoxGeometry(0.08 * s, 0.013 * s, 0.09 * s), tip, sx * 0.2 * s, 0, -0.015 * s));
      this.wings.push(w);
    }
    for (const sx of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.006 * s, 0.006 * s, 0.07 * s, 4), lam("#e07a4a"), sx * 0.03 * s, -0.1 * s, 0); leg.name = "leg"; this.root.add(leg); }
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  }
  /** flap: 0 folded/perched, 1 flapping hard; glide: wings held out; peck: 0..1 head down */
  update(t: number, flap: number, glide: number, peck = 0) {
    const f = Math.sin(t * (this.kind === "gull" ? 9 : 16) + this.seed * 2.1);
    this.wings.forEach((w, k) => {
      const sx = k ? 1 : -1;
      const open = Math.max(flap, glide);
      const a = open > 0.01 ? (flap * 0.75 * f + glide * 0.1 * Math.sin(t * 1.3 + this.seed)) : 0;
      w.rotation.z = sx * a; w.rotation.y = -sx * (1 - open) * 1.35;
      const o = w.getObjectByName("outer")!; o.rotation.z = sx * (flap * 0.4 * Math.sin(t * (this.kind === "gull" ? 9 : 16) + this.seed * 2.1 - 0.8)); o.rotation.y = -sx * (1 - open) * 1.4;
    });
    this.root.traverse((o) => { if (o.name === "leg") o.visible = flap < 0.3 && glide < 0.3; });
    this.head.rotation.x = peck * 1.0;
    this.head.position.y = (this.kind === "gull" ? 0.06 : 0.033) - peck * 0.04;
    this.root.rotation.z = glide * 0.15 * Math.sin(t * 0.8 + this.seed);
  }
}
