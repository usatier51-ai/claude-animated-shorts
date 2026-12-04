# Why He Drove His Trucks Slower Than Everyone (3D)

Ice-road resonance, told as a winter-long race between two trucking companies hauling fuel across a frozen lake
to a remote mine: the rival floors it, the quiet old driver never goes above 25 km/h.

- Narration: ElevenLabs, voice **Brian**, chosen by the user: `voice/brian.mp3` (narration text in `script.txt`).
  Word times in `voice/words.json` drive every beat, camera cut, wave and caption (`src/story.ts`, `P("phrase")`).
- Picture: three.js + postprocessing, ink outlines, lit 2D character cards with cast shadows (`src/cast.ts`),
  sun shadow maps, a sky with sun glow, stars and aurora, six blended moods (dawn, day, grey, dusk, night, golden),
  snowfall, headlight beams; the lake, two yards, the mine and the under-ice cutaway (`src/world.ts`);
  the tanker trucks with a live speedometer (`src/truck.ts`).
- Sound: `scripts/audio.py` (wind, singing ice, diesel engines, cracks and splash, pluck/bell score, ducking).
- Build: `./build.sh` → `out/ice_road.mp4` (1440x2560, 30 fps, ~85 s, crf 24, loudnorm -14 LUFS).
- Stills: `node render.mjs stills out/test 300,900 540` (`CAM=x,y,z,lx,ly,lz` overrides the camera).
