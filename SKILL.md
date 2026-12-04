---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- Captions: ON, one word at a time (user asked for them on CRYING IN SPACE and approved that flow on 2026-12-03; this
  replaces the earlier "no captions or labels" rule). Still no other text labels in the picture.
- Voice: THE USER CHOOSES IT for every short. Ask which voice before generating any voice-over; never pick one yourself.
  (Used so far: Piper `en-us-lessac-medium` on the 2D short, Piper `en-us-ryan-high` x0.86 on CRYING IN SPACE 3D.)
- English only.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## Approved flow for cloud sessions (no Remotion here): CRYING IN SPACE 3D, 2026-12-03
The user said "remember this flow and execute it properly next time". Project: `shorts3d/crying_in_space/` (README there).
Do it end to end without asking once the topic/script is clear, EXCEPT the voice (step 2), which the user picks:
1. **Facts + script**: 25-35 s, 7 lines, one fact per line, a hook first, a punchline last (`script.txt`). Caption/beat
   chunks per line in `CHUNKS` (`*word*` = key word → yellow caption + an animation beat).
2. **Voice**: ASK THE USER which voice to use (they decide; do not choose one). Piper voices come from the rhasspy/piper
   GitHub release v0.0.2 (Hugging Face is blocked); one clip per line:
   `echo "<line>" | piper -m <chosen voice>.onnx --length_scale <pace> -f voice/lN.wav`.
   `python scripts/voice.py` trims + lays out the lines (0.45 s start, 0.24 s gaps, 2.6 s tail) and times every word
   (split at real pauses, syllable weights, snapped to energy dips) → `audio/voice.wav` + `src/layout.json`.
3. **Picture**: plain three.js + postprocessing bundled with esbuild (copy the project; `src/lib/` = templates/bridge
   ink/lensblur/grade/shade/cardshade/toon/lights unchanged). World from primitives + painted canvas textures
   (`paint.ts`, no Kenney kit here); character = toon.ts `bodyFront` card with cardShade on `NOINK`; effects
   (water, props, arrows) as extra cards or shader meshes. EVERY time in `story.ts` is written as `C(line, chunk)` /
   `L(line)` ± offset, never a raw number, so a new voice re-times the whole film.
4. **Shots**: exterior establishing → flash cut in → close-ups on each beat, push-ins on holds, flip kicks on punch
   words, 4-frame white flashes on cuts/rewinds, pull back out at the end, last 0.5 s fades to black. cInf 12-14 CU,
   10-11 MS, 0 wides.
5. **Captions**: DOM overlay in index.html (`#cap`): one uppercase word, Inter Display Black, width x 0.122, white with a
   0.2 em black stroke + drop shadow, centred at 64 % height, 3-frame pop-in, key words #ffd84a.
6. **Stills check**: `NODE_PATH=$(npm root -g) node render.mjs stills <dir> f1,f2,.. 540` (env `CAM=x,y,z,lx,ly,lz`
   overrides the camera) → contact sheet of every beat → fix → repeat. Check exterior framing (vertical frame: pull far back).
7. **Render**: `build.sh` (headless Chromium + SwiftShader, 3 processes, 1440x2560 JPEG frames, ~20 min for 28 s on
   4 CPUs), `scripts/audio.py` (score + SFX keyed to layout.json + whooshes on cuts), ffmpeg x264 crf 17 + loudnorm
   I=-14 TP=-1.5 → measure (-14 LUFS) → contact sheet of the final frames.
8. **Deliver**: SendUserFile the mp4, commit + push source and the mp4 (frames/logs/wav gitignored).

### Lessons from the ElevenLabs shorts (corkscrew chimney, water tank tower), 2026-12-04 — apply every time
The user said "remember this next time". Projects: `shorts3d/corkscrew_chimney/`, `shorts3d/water_tank_tower/`.
- **User-supplied scripts** (with VISUAL notes): narrate the text verbatim (ask before changing any word, even an apparent
  slip); show every VISUAL note.
- **ElevenLabs voice** (when the user picks one): `creative_create_flow`, then `creative_generate_speech`
  (`eleven_multilingual_v2`, `generations_count` 1, never retry), poll `creative_get_flow_run_status`, then
  `creative_transcribe_audio` with `connect_from` the speech node (`eleven_scribe_v1`, free) → save the word times as
  `voice/words.json`. Downloading the mp3 from here is blocked: give the user the flow link and ask them to upload the
  mp3 (`voice/brian.mp3`). Build and time the picture from words.json while waiting. `story.ts` `P("phrase")` = film time.
- **Living backgrounds**: a character shot must never sit in front of a bare wall or plain buildings. Put nature and
  people doing their daily routine behind them: park with trees and palms, lawns, flower beds, benches, fountain, a food
  cart; a jogger, a dog walker, a parent with a child, someone on a bench (ice cream, reading), a vendor, pigeons
  (`src/park.ts` + the `Extra` walkers in `src/cast.ts`). Aim ground close-ups toward that background, flip the sun
  so faces stay lit (shot `flip`), and keep `cInf` around 5 so the background reads. Empty the park in storms and bend
  the trees. Rooftops get a garden too.
- **Never ship plain boxes** (user: "Bad video … looks cheap/blocky"). A city must use `src/city.ts`'s `CityKit` from
  `shorts3d/water_tank_tower/` (copy it), not one textured box per lot:
  - painted facades in several styles: glass curtain wall with sky glint, punched masonry with sills/lintels/AC
    units/balconies, ribbon windows; 6-8 warm, saturated palettes;
  - each building = shopfront podium (striped awnings, signs) + 1-3 setback tiers with cornices;
  - rooftop clutter: plant room, AC units, little wooden water tanks, antennas;
  - streets with lane dashes, zebra crossings, tiled pavement, kerb trees (icosahedron detail 1, not 0), parked cars;
  - hero buildings get fins, mechanical belts, a lobby canopy and a crown/mast;
  - props get panel/rivet textures, ladders, pipes;
  - rooms get patterned wallpaper, wainscot, a rug, a sideboard with books, plants;
  - hills are smooth domes, not 7-sided cones.
  Merge statics: one mesh per facade texture, plus one vertex-coloured `Solids` mesh.
- **Picture must match the words**: when the narration describes a direction or state ("leans right … sloshes left"),
  hold that state for the whole phrase and change it only on the next phrase.
- **Self-review before delivering**: make 1 fps contact sheets of the WHOLE render and check every shot for:
  - characters cut off or hidden;
  - the camera inside a building or wall;
  - empty backgrounds;
  - payoff visuals too small;
  - picture/narration mismatches.
  Fix them first, then report anything left to the user.
- **Camera paths**: a hold key next to a far key makes the Catmull-Rom spline overshoot (the camera dives into a
  wall); `cameraAt` falls back to linear when a segment is short next to a long one. The 9:16 frame is narrow
  (~20° wide): two people 2 m apart need ~6 m of distance; a 14 m object needs ~45 m.
- **Mix**: measure voice vs bed RMS per section; keep the bed 10+ dB under the voice (storm wind and rain get loud).
- **Size**: export at crf 24 (crf 22 gave 100.4 MB for the water tank) so the mp4 stays under GitHub's 100 MB.
- **Lighting (ice road, user: "do even better … the lighting")**: real sun shadow maps (PCFSoft, 4096, an ortho shadow
  box fitted to the shot's focus, `camera.layers.enableAll()`), a world-fixed sun direction per mood, blended moods
  (dawn/day/grey/dusk/night/golden) with matching grade, sky shader with sun glow/stars/aurora, headlight beams and
  pools, lit windows, floodlights, snowfall. 2D character cards cast shadows through an alpha-tested twin on a layer
  the ink pass skips. A time-lapse (day → dusk → aurora night → sunrise) sells "all winter long".
- **Layout for 9:16**: everything a shot must show has to fit ±0.25·distance sideways. Put the two rivals' stuff
  side by side close (lanes ±12 m, fleets queued on the lane heads, gantry signs), not 100 m apart in wide yards.
  Check with a numeric dump of camera vs subject (`esbuild` a tiny script importing `story.ts`) before rendering.
- **Tracking shots**: track by absolute subject position plus an offset, never by "delta since shot start" when the
  shot's first frame can fall in a different motion phase (the cutaway camera jumped 48 m off the truck).
- **Mountains**: no cones (they read as flat pyramids). Use lobed, flattened hemispheres with vertex-coloured snow/rock.
- **Wide shots glitch (user: "when the camera zooms out the terrain glitches")**: two causes. (1) z-fighting of
  near-coplanar layers (ice / drift / lanes / lakebed) with a 0.1 m near plane and a 14 km far plane: set the near
  plane per frame from the focus distance (min(4, 0.025·d)), call `adoptCameraSettings(cam)` on every postprocessing
  EffectPass after changing it (they copy near/far only at setup), put overlay layers on polygonOffset, sink hidden
  ground well under the surface. (2) Canvas textures that don't wrap show a tile grid from high up: draw every blob /
  stroke at the 9 wrap offsets. Check a high wide shot at full size before every render.
- **Cameras inside props**: after moving props, re-check every shot for a camera inside a post, a marker or a berm.

## Pipeline (Remotion, local machine)
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
