# Dr. Did You Know: The War Australia Lost… to Birds

A vertical short (1440x2560, 30 fps, ~79 s) about the Great Emu War of 1932, in the 3D toon style of the series:
three.js + ink outlines, lens blur, bloom and a colour grade, rendered headless in Chromium. No mascot.

- **Story / timing:** `src/story.ts`. Every beat is a word time of the narration (`voice/words.json`, ElevenLabs
  voice Brian). It also holds the army truck's moves (`truckAt`), the 19 camera shots, captions and on-screen pills.
  The cold open (0–3.35 s): a Lewis gun hammering over the wheat as emus streak across its line of fire.
- **Sets:** `src/world.ts`.
  - The Western Australian wheatbelt: red earth, wheat fields, a homestead with a windmill and water tank, gum trees,
    fences, the sandbagged gun pit with a Lewis gun, the army camp and truck, the bumpy chase paddock.
  - 1,600 instanced emus (on the horizon, pouring over the ridge, grazing, scattering in groups) and 12 jointed
    hero emus (`src/emu.ts`), some in slouch hats.
  - A government office in Perth with a map of Western Australia and a rubber stamp.
  - The Major's sepia daydream of an emu division marching.
- **People:** `src/cast.ts`. The two soldiers at the gun, Major Meredith, the gunner on the truck, a veteran farmer
  and his wife, farmers pleading with an official.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py` (Lewis gun, truck, emu feet and drumming, a comic march). It prints the
  voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

Facts were checked against Britannica, Wikipedia, National Geographic and Mental Floss. The "≈ 10 bullets per emu"
figure rests on Major Meredith's own kill claim (986 birds, 9,860 rounds), which the narration says he "claimed".
