// Entry: renderer + composer (RenderPass -> InkPass -> lens blur pre/main -> bloom + Neutral tone map + grade),
// window.renderFrame(f) for the headless driver (render.mjs). Captions, flash and fade are DOM overlays.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, noInkFallback } from "./lib/ink";
import { LensBlur } from "./lib/lensblur";
import { GradeEffect, GRADES } from "./lib/grade";
import { World } from "./world";
import { Cast, drReady } from "./cast";
import { cameraAt, captionAt, hudAt, moodAt, FPS, NF, SHOTS, T } from "./story";
import { MotionBlur, Rig, Clouds, Motes, Chips } from "./lib/fx";
import { RIG, fxAt, CHIPS, MOTE_KINDS, WARM_K, DRESS, INSERTS, makeExtras } from "./fxconf";

const q = new URLSearchParams(location.search);
const WIDTH = Number(q.get("w") ?? 1080), HEIGHT = Math.round((WIDTH * 16) / 9);

const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOV0 = 36;
const cam = new THREE.PerspectiveCamera(FOV0, WIDTH / HEIGHT, 0.1, 14000);
const world = new World();
const cast = new Cast();
const clouds = new Clouds(), motes = new Motes(MOTE_KINDS);
scene.add(world.root, cast.group, clouds.group, motes.group, DRESS());
const rig = new Rig(cameraAt as any, SHOTS, RIG, INSERTS);
const extras = makeExtras(world); scene.add(extras.group); (window as any).extras = extras;
const mblur = new MotionBlur();
const HAZE = new THREE.Color("#b9cce2");

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
const ink = new InkPass(scene, cam, { widthNear: 5.0, widthFar: 2.2, distNear: 4, distFar: 400, fadeNear: 1200, fadeFar: 3000 });
const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.75, luminanceThreshold: 0.97, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 } as any);
const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
const grade = new GradeEffect(GRADES.day, 1);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(ink);
const fxPasses = [new EffectPass(cam, lens.pre), new EffectPass(cam, lens.main), new EffectPass(cam, mblur), new EffectPass(cam, bloom, tone, grade)];
fxPasses.forEach((p) => composer.addPass(p));

const capEl = document.getElementById("cap")!;
capEl.style.fontSize = `${Math.round(WIDTH * 0.122)}px`;
capEl.style.top = `${Math.round(HEIGHT * 0.64)}px`;
const flashEl = document.getElementById("flash")!, fadeEl = document.getElementById("fade")!;
const hudEls = [0, 1].map(() => { const d = document.createElement("div"); d.className = "hud"; d.style.display = "none"; document.body.insertBefore(d, flashEl); return d; });
const fwd = new THREE.Vector3();
const chips = new Chips(CHIPS, WIDTH, HEIGHT, flashEl);

function renderFrame(f: number) {
  const t = f / FPS;
  const c = rig.pose(t);
  rig.apply(cam, c, FOV0);
  const ov = q.get("cam");
  if (ov) { const v = ov.split(",").map(Number); cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); }
  cam.updateMatrixWorld();
  world.update(t, cam, scene, c.set, c.look, c.idx);
  cast.update(t, cam, world, c.set, c.macro ? null : c.dr);
  extras.update(t, cam);
  const fx = fxAt(t, c.set, moodAt(t) as any);
  if (scene.fog instanceof THREE.Fog) { scene.fog.color.lerp(HAZE, fx.haze ?? 0.3); scene.fog.near *= 0.7; scene.fog.far *= 0.78; }
  clouds.update(t, cam, new THREE.Color(fx.cloud ?? "#ffffff"), fx.cloudAmt ?? 1, fx.moon ?? 0, fx.moonDir);
  motes.update(t, cam, fx.motes, fx.moteAmt ?? 1);
  const bd = rig.blur(cam, c, t, FOV0);
  if (SHOTS[c.idx]?.rel) bd.multiplyScalar(0.2);
  mblur.dir = bd; // the camera rides with the subject: only the ground should streak, and lightly
  noInkFallback(scene);
  cam.getWorldDirection(fwd);
  lens.focus = c.focusD ?? Math.max(0.3, c.look.clone().sub(cam.position).dot(fwd));
  lens.maxCoC = c.macro ? 46 : 24;
  // depth precision: wide shots look hundreds of metres away, so push the near plane out (the pitch, its creases
  // and the outfield are millimetres apart and z-fight far away with a 0.1 m near plane)
  const focusD = Math.max(0.3, c.look.clone().sub(cam.position).dot(fwd));
  cam.near = Math.min(4, Math.max(0.1, focusD * 0.025)); cam.updateProjectionMatrix();
  fxPasses.forEach((p) => (p.fullscreenMaterial as any).adoptCameraSettings(cam)); // effect passes copy near/far only at setup
  lens.cInf = c.cInf;
  const m = moodAt(t);
  const warm = (x: string) => (x === "dusk" ? 0.65 : x === "dress" ? 0.35 : x === "night" ? 0.12 : x === "today" ? 0.22 : 0.3);
  grade.set(GRADES.day, GRADES.golden, WARM_K * (warm(m)));
  grade.wb = fx.wb ?? [0.93, 0.99, 1.1];
  composer.render(1 / FPS);
  chips.update(t, cam);
  const cap = captionAt(t);
  capEl.textContent = cap ? cap.word : "";
  capEl.style.color = cap?.hot ? "#ffd84a" : "#ffffff";
  capEl.style.transform = cap ? `scale(${cap.scale.toFixed(3)})` : "none";
  const hs = hudAt(t);
  hudEls.forEach((el, i) => {
    const h = hs[i];
    el.style.display = h ? "block" : "none";
    if (!h) return;
    if (el.dataset.k !== h.text + h.style) { el.dataset.k = h.text + h.style; el.innerHTML = h.text; el.className = "hud " + h.style; }
    el.style.top = `${Math.round(HEIGHT * h.top)}px`; el.style.fontSize = `${Math.round(WIDTH * h.size)}px`;
    el.style.transform = `translateX(-50%) scale(${Math.max(0.01, h.scale).toFixed(3)})`;
  });
  flashEl.style.opacity = String(c.flash);
  fadeEl.style.opacity = String(1 - c.fade);
  return t;
}

(window as any).renderFrame = renderFrame;
(window as any).NF = NF;
(window as any).cast = cast; (window as any).world = world; (window as any).cam = cam; (window as any).SHOTS = SHOTS; (window as any).T = T;
drReady.then(() => {
  (window as any).ready = true;
  const f0 = q.get("f");
  if (f0 !== null) renderFrame(Number(f0));
});
