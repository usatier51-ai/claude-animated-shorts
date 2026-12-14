// Headless renderer: loads dist/index.html in Chromium (SwiftShader WebGL), calls window.renderFrame(f) and
// screenshots each frame.
//   node render.mjs stills out/stills 30,120,300 [width]     -> PNG stills
//   node render.mjs video out/frames <from> <to> [width]      -> JPEG frames out/frames/f00000.jpg ...
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // the pre-installed global Playwright
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [mode, outDir, spec, a4] = process.argv.slice(2);
const width = Number((mode === "video" ? process.argv[6] : a4) ?? 1080), height = Math.round((width * 16) / 9);
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto(`file://${path.join(here, "dist", "index.html")}?w=${width}${process.env.CAM ? "&cam=" + process.env.CAM : ""}`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });

const frames = mode === "video"
  ? (() => { const [a, b] = [Number(spec), Number(process.argv[5])]; return Array.from({ length: b - a }, (_, i) => a + i); })()
  : spec.split(",").map(Number);
let t0 = Date.now();
for (const f of frames) {
  const file = path.join(outDir, mode === "video" ? `f${String(f).padStart(5, "0")}.jpg` : `s${String(f).padStart(5, "0")}.png`);
  if (mode === "video" && fs.existsSync(file) && fs.statSync(file).size > 0) continue; // resume after a crash
  await page.evaluate((fr) => window.renderFrame(fr), f);
  await page.screenshot(mode === "video" ? { path: file, type: "jpeg", quality: 94 } : { path: file });
  const dt = Date.now() - t0; t0 = Date.now();
  if (mode !== "video" || f % 30 === 0) console.log(`frame ${f} ${dt} ms`);
}
await browser.close();
