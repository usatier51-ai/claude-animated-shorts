# Style study 2: 11 reference shorts (private study, 2026-12-06)

Private study material. The videos stay in `study2/vids/` (git-ignored) and are never uploaded, published or sent;
contact sheets and stills (`sheets/`, `frames/`) are git-ignored too. Never copy their scripts, characters or
shots, never name the channel, and never copy its watermark, its end-card promo overlay ("COMMENT ... How to make
this style ...") or its "Subscribe" / "More videos" pills. What follows is technique, measured.

Method: `measure.py` reads **every frame at 30 fps** of every video (19,000 frames in total) and records:
- the change from the previous frame, used to find cuts and flashes;
- global camera motion from tracked features: pan in 720p pixels, zoom as a scale ratio, roll in degrees;
- luminance (mean, standard deviation, 2nd and 98th percentiles), saturation and warm/cool balance;
- the colour of the top quarter of the frame (usually the sky).

Per-frame data is in `data/v01..v11.csv` and the per-video summary in `data/summary.json`. `measure_ours.py` runs the
same measurements on our five Dr. shorts (`data/summary_ours.json`). Every video was also read as a 1 fps contact
sheet, and two transitions frame by frame at 30 fps.

Topics: v01 naval mine, v02 bridge tank, v03 tank factory, v04 cosmonauts, v05 AI city, v06 palace guard, v07 rotary
snowplough train, v08 border hedgehog, v09 lost bomb at sea, v10 sand locomotive, v11 hidden gold medals.

## 1. The numbers, theirs against ours

| measure (720p, per frame) | reference (11 videos) | ours (5 Dr. shorts) | gap |
|---|---|---|---|
| length | 41-68 s (median 61) | 32-37 s | - |
| loudness | -14.1 LUFS, **LRA 1.1-2.1 LU** | -14 LUFS (loudnorm LRA 11) | compress harder |
| camera holding still (<0.5 px/f) | 21-73 % of frames (median 51 %) | 52-73 % | similar |
| camera speed, 90th percentile | **3-24 px/f (median 13)** | **1.8-2.5 px/f** | ours ~6x calmer |
| moves per minute | 42-93 | 18-49 (per ~35 s) | similar density |
| move shape (speed over a move, 10 bins) | .34 .47 .55 .60 .64 .63 .62 .56 .47 .37 (ease-in-out, peak mid-move) | smoothstep, the same shape | ok |
| move length | median 20 frames; peak median 17.5 px/f, p90 94 px/f (whips) | longer, slower | faster, shorter moves |
| frames zooming in | **27-48 %** | 13-25 % | push in more |
| slow push-ins (>= 30 frames of steady zoom-in) | 6-15 per video, median length 35-61 frames, ~0.4 %/frame | few | add a push to every hold |
| frames with roll (> 0.05 deg/f) | 13-67 % (95th percentile 0.17-1.1 deg/f) | 14-34 % (only kicks) | bank the camera in moves |
| hard cuts | two modes: **one-take** (v03, v08: 1 cut in 64-68 s) or **cut-paced** (v01, v04, v05, v06: median shot 1.1-1.5 s) | ~10 shots, median ~5 s | pick one mode per film |
| mean luminance | 0.35-0.65 (median 0.42) | 0.56-0.65 | ours brighter and flatter |
| contrast (luminance std) | 0.16-0.26 | 0.17-0.24 | ok |
| darks p2 / highlights p98 | 0.04-0.29 / 0.69-0.93 | 0.034-0.039 / 0.84-0.95 | ok |
| saturation (median) | 0.26-0.66 (median 0.41) | 0.38-0.65 | ok, ours sometimes over |
| warm balance (R-B) | **-0.09 to +0.22 (median +0.03)** | **+0.18 to +0.36** | ours far too orange: cool it down |

## 2. Camera

- **Whip pans are the scene changes.** For a 5-8 frame pan, all one direction, the whole frame streaks with
  directional motion blur. The next set resolves out of the blur, and the light can change across it (day to pink
  sunset in v03). There are no fades and no hard cuts between places in the one-take films.
- **Follow-through moves.** The camera tracks along an object into the next beat: along a locomotive's boiler down to
  its wheels, then pulling back to the yard (v10); down a mine's cable; along a column of tanks.
- **Macro close-ups with very shallow depth of field.** Wheel rims, a watch, a coin in a magnifier, an acid vial,
  sparks off a wheel. The background melts into large soft bokeh, the foreground blurs too, and focus racks between
  depths.
- **Every hold is a slow push-in** (about 0.4 % per frame for 35-60 frames), often with a small drift or roll.
- **Low hero angles on machines** with the camera near the ground, plus high top-downs for maps, plans, columns and
  convoys. Overhead orbits for scale (a whole yard, a valley, a convoy).
- **The camera banks into moves** (roll), like a drone or a handheld camera, rather than staying level.
- **Masks:** binocular view (v08) and an iris circle (v02), each held for about 1 s.
- **Analogy cut-aways:** a wholly different everyday set for the "ever ...?" explanation, such as a kitchen floor
  (v10) or a driveway with a shovel (v07). It is entered and left with a whip.

## 3. Environments and surroundings

The sets are dense and lived-in, never one object on a plane. Recurring surroundings:

- **Ground:** cobblestones, packed dirt with wheel ruts and puddle stains, gravel ballast, grass tufts along fences,
  fallen leaves on the ground, snow with footprints and tire tracks, sand with scrub.
- **Edges of frame:** wooden fences, telegraph poles with sagging wires, flagpoles with waving flags, lamp posts,
  striped border booths and barriers, crates, sacks, barrels, oil stains.
- **Mid-ground:** brick and stucco buildings with arched windows, sheds, gantry cranes with chains, water towers,
  station buildings with glowing windows, palace railings, hedges, rows of trees.
- **Far:** layered hills and mountains fading in aerial haze, forests of instanced trees, sea horizons, city
  skylines with thousands of lit windows.
- **Interiors:** shelves of bottles, lab benches, chalkboards, clocks, globes, wood floors, chandeliers, a warm
  practical light.
- **Particles almost always running:** snow, rain streaks, falling leaves, smoke plumes from chimneys and engines,
  steam, dust kicked up by wheels, sparks, bubbles underwater, light motes in beams.
- **Seasons and weather change inside one film** to mark time: summer, then autumn rain, then winter snow at dawn
  (v03, v06).

## 4. Sky and light

- **Sky:** saturated blue going to pale at the horizon, with **big puffy 3D cumulus clouds** (lit tops, shaded
  bottoms) placed in the scene, not painted on a dome. There are sunsets with pink and violet gradients, night skies
  with a big glowing full moon, and underwater god-rays.
- **Lighting:** a strong low sun with long, crisp shadows; bright rim light on edges; a sun-flare bloom; **aerial
  haze** that lifts and blues the distance.
- **Practical glows** at night or indoors: windows, lamps, screens, embers. Night is blue-violet, not grey.
- **Time-of-day shifts carry the story:** noon, then golden or pink sunset, then blue dawn. A beat change is often a
  lighting change, not a set change.
- **Colour:** neutral to slightly cool overall (median warm balance +0.03), with the warmth confined to the sun-lit
  surfaces. Shadows go blue or violet.

## 5. Characters

- 2D flat cartoon cards, lit by the scene, casting real shadows. The heads are big and round, and the bodies are
  beans or ovals in costumes: uniforms, helmets, caps, kepis, crowns, lab coats.
- **The expression changes on almost every beat:** grin, shock, smug, sweat drop, gritted teeth, laughing, sleepy
  "zzz". Mouths animate while a character "speaks".
- **Motion:**
  - small hops and bobs on each line;
  - arm waves and points at the subject;
  - walking cycles with a bounce;
  - squash on landing.
- **Close-up "talking head" framing:** the character's head and shoulders fill the bottom third, looking at the
  camera, in front of the set.
- Crowds are built from repeated, varied cards: columns of soldiers, a square full of troops.

## 6. On-screen graphics living in the 3D world

- **Diagrams composited into the scene:**
  - X-ray / cutaway views of a machine's inside (a glowing vial, battery plates);
  - cyan translucent "hologram" ghosts of a vehicle showing how it moves (v08, v10);
  - blueprints on a board;
  - a cutaway engine showing coal and water.
- **Chips and pills placed in 3D**, attached to objects: "1 TON", "COAL", "PAID", "GRIP ✗/✓", "HILL 1/2/3", a
  progress gauge at the top, big green ticks and red crosses on objects, a 10:1 counter.
- **Measured overlays:** a tape measure laid along a road ("0.9 MILE"), a dotted route on a map with an X, and a
  grid of percentages that updates (v09).
- **Molecule / atom personification:** spheres with faces doing the chemistry (v11).
- **One archival photo** with a typed caption, framed like a print (v02).
- **Captions:** white bold rounded sans, thin dark shadow, 1-2 words at a time, about 58 % down the frame, with no
  colour highlight.

## 7. Sound

- -14.1 LUFS integrated with a loudness range of only **1.1-2.1 LU**: the mix is heavily compressed and the voice
  sits right on top.
- The bed is continuous: wind, engines, sea and crowd, plus sound effects on every visual hit.

## 8. What we should adopt (ranked by payoff for our pipeline)

1. **Cool the grade.** Move our warm balance from about +0.3 to about +0.05, lower mean luminance from about 0.64
   to about 0.48, and keep the warmth only on sun-lit surfaces, with blue shadows. This is the biggest measurable
   difference. The settings are in `main.ts` (`warm()`) and in the MOODS `lit` / `shade` / `char` values.
2. **Whip-pan transitions with motion blur**, instead of hard cuts between sets:
   - 6 frames of fast pan with directional blur;
   - the scene switches at the middle frame;
   - optionally a lighting change across it.

   This needs a directional-blur pass that takes the camera's screen velocity, and a cameraAt that knows about the
   transition.
3. **A push-in on every hold** (+0.4 % per frame), and **roll** into moves (±1-3°).
4. **Faster, shorter camera moves:** 15-25 frames with peaks of 15-90 px/frame at 720p, instead of our slow 2 px/frame
   glides. Add **macro close-ups** with racked shallow depth of field (we already have LensBlur).
5. **3D puffy clouds** (lit billboards or meshes) and **aerial haze**. Add a big glowing moon for night beats.
6. **Denser set dressing:**
   - fences, poles with wires, flags, crates, stains and ruts, puddles, leaves on the ground, footprints;
   - always-on particles: smoke, dust, leaves, snow, motes;
   - a seasonal or time-of-day change to mark time jumps.
7. **In-world infographic chips** attached to objects (✓/✗, values, "HILL 1"), x-ray and hologram ghosts, and a tape
   measure for distances. These suit the "Did You Know" facts well.
8. **More character acting:** an expression change per beat, hop or bob on lines, talking-head close-ups at the bottom
   of the frame.
9. **Compress the mix harder** to a loudness range of about 2: `loudnorm=I=-14:TP=-1.5:LRA=2` plus a compressor on the
   bed.
10. **Captions:** theirs are white with no highlight. Ours (one word, yellow on hot words) is the user's chosen style,
    so we keep it unless asked.
