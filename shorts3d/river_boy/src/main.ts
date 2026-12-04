// Entry: renderer + composer (RenderPass -> InkPass -> lens blur pre/main -> bloom + Neutral tone map + grade),
// window.renderFrame(f) for the headless driver (render.mjs). Captions, flash and fade are DOM overlays.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, noInkFallback } from "./lib/ink";
import { LensBlur } from "./lib/lensblur";
import { GradeEffect, GRADES } from "./lib/grade";
import { World } from "./world";
import { Cast, drReady } from "./cast";
import { cameraAt, captionAt, moodAt, FPS, NF, T, RIVER, MOSCOW, SHOTS } from "./story";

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
const cam = new THREE.PerspectiveCamera(36, WIDTH / HEIGHT, 0.1, 14000);
const world = new World();
const cast = new Cast();
scene.add(world.root, cast.group);

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
const ink = new InkPass(scene, cam, { widthNear: 5.0, widthFar: 2.2, distNear: 4, distFar: 400, fadeNear: 1200, fadeFar: 3000 });
const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 } as any);
const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
const grade = new GradeEffect(GRADES.day, 1);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(ink);
const fxPasses = [new EffectPass(cam, lens.pre), new EffectPass(cam, lens.main), new EffectPass(cam, bloom, tone, grade)];
fxPasses.forEach((p) => composer.addPass(p));

const capEl = document.getElementById("cap")!;
capEl.style.fontSize = `${Math.round(WIDTH * 0.122)}px`;
capEl.style.top = `${Math.round(HEIGHT * 0.64)}px`;
const flashEl = document.getElementById("flash")!, fadeEl = document.getElementById("fade")!;
const fwd = new THREE.Vector3();

function renderFrame(f: number) {
  const t = f / FPS;
  const c = cameraAt(t);
  cam.position.copy(c.pos);
  cam.up.set(...((c.up ?? [0, 1, 0]) as [number, number, number]));
  cam.lookAt(c.look);
  cam.rotateZ(c.roll);
  const ov = q.get("cam");
  if (ov) { const v = ov.split(",").map(Number); cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); }
  cam.updateMatrixWorld();
  if (c.set === "studio" && t >= T.would - 0.2 && !screensDone) captureScreens();
  const drSpot = c.dr && c.dr.mode === "world" ? { x: c.dr.p[0], z: c.dr.p[2] } : null;
  world.update(t, cam, scene, c.set, c.look, drSpot);
  cast.update(t, cam, world, c.set, c.dr);
  noInkFallback(scene);
  cam.getWorldDirection(fwd);
  lens.focus = Math.max(0.3, c.look.clone().sub(cam.position).dot(fwd));
  // depth precision: wide shots look hundreds of metres away, so push the near plane out (ice, drift, lanes and
  // the lakebed are centimetres apart and z-fight far away with a 0.1 m near plane)
  const focusD = Math.max(0.3, c.look.clone().sub(cam.position).dot(fwd));
  cam.near = Math.min(4, Math.max(0.1, focusD * 0.025)); cam.updateProjectionMatrix();
  fxPasses.forEach((p) => (p.fullscreenMaterial as any).adoptCameraSettings(cam)); // effect passes copy near/far only at setup
  lens.cInf = c.cInf;
  const m = moodAt(t);
  const warm = (x: string) => (x === "india" ? 0.35 : x === "forum" ? 0.15 : 0);
  grade.set(GRADES.day, GRADES.golden, warm(m.a) * (1 - m.k) + warm(m.b) * m.k);
  composer.render(1 / FPS);
  const cap = captionAt(t);
  capEl.textContent = cap ? cap.word : "";
  capEl.style.color = cap?.hot ? "#ffd84a" : "#ffffff";
  capEl.style.transform = cap ? `scale(${cap.scale.toFixed(3)})` : "none";
  flashEl.style.opacity = String(c.flash);
  fadeEl.style.opacity = String(1 - c.fade);
  return t;
}

// the finale's split screen: the river as it was and Moscow in the snow, rendered once into two textures
let screensDone = false;
function captureScreens() {
  screensDone = true;
  const views = [
    { t: T.all + 0.4, set: "river", pos: [RIVER.x - 12, 3.6, RIVER.z - 19], look: [RIVER.x + 2, -0.3, RIVER.z + 2] },
    { t: T.moscow + 1.2, set: "moscow", pos: [MOSCOW.x - 4.5, 3.2, MOSCOW.z + 21], look: [MOSCOW.x + 2.5, 6.5, MOSCOW.z - 10] },
  ];
  views.forEach((v, i) => {
    const rt = new THREE.WebGLRenderTarget(560, 1021, { samples: 4, type: THREE.HalfFloatType });
    const c2 = new THREE.PerspectiveCamera(44, 3.4 / 6.2, 0.3, 3000);
    c2.position.set(v.pos[0], v.pos[1], v.pos[2]); c2.lookAt(v.look[0], v.look[1], v.look[2]); c2.updateMatrixWorld();
    const lk = new THREE.Vector3(v.look[0], v.look[1], v.look[2]);
    world.update(v.t, c2, scene, v.set, lk, null);
    cast.update(v.t, c2, world, v.set, null);
    noInkFallback(scene);
    renderer.setRenderTarget(rt); renderer.render(scene, c2); renderer.setRenderTarget(null);
    world.screenMats[i].map = rt.texture; world.screenMats[i].needsUpdate = true;
  });
}

(window as any).renderFrame = renderFrame;
(window as any).NF = NF;
(window as any).world = world; (window as any).SHOTS = SHOTS;
drReady.then(() => {
  (window as any).ready = true;
  const f0 = q.get("f");
  if (f0 !== null) renderFrame(Number(f0));
});
