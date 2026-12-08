# Dr. Did You Know: The Man Who Survived an Iron Rod Through His Head

A vertical short (1440x2560, 30 fps, ~86 s) in the 3D toon style of the series: three.js + ink outlines, lens blur,
bloom and a colour grade, rendered headless in Chromium. No mascot.

- **Story / timing:** `src/story.ts`. Every beat is a word time of the narration (`voice/words.json`, ElevenLabs
  voice Brian). It also holds the tamping iron's flight (`rodAt`: up out of the hole and end over end, 25 m down the
  grade, in slow motion in the story), the camera shots and the captions.
- **Sets:** `src/world.ts`.
  - The railroad cut in the Vermont hills, 13 September 1848: rock walls, the ledge with the drill hole, powder kegs,
    the blast (dust, smoke, flying rock, a flash), the flying iron, a 25 m tape, an x-ray of the skull with the iron's
    path, and the ox cart on the road to town.
  - The village: the tavern porch, the doctor's buggy, a brain hologram with its front lit red, a kicked bucket.
  - An Andes road in Chile: a six-horse stagecoach with the scenery scrolling past.
  - A museum room today: the skull and the iron in a case, and a brain hologram lighting up region by region.
- **People:** `src/cast.ts`. Phineas (tamping, blown down, sitting up talking, on the cart, on the porch, bandaged
  and angry, driving the coach), his crew, the ox driver, the doctor, villagers and museum visitors.
- **Close-ups, chips, extras:** `src/fxconf.ts` (the spark close-up, chips, the 1.1 m dimension line).
- **Sound:** `scripts/audio.py`. It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

The facts come from the user's script and have not been independently verified.
