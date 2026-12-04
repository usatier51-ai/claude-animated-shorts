# Dr. Did You Know: The River Boy (3D)

A ~48 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells the
story of Bittu Tabahi, who cleaned the Ajnar river at Biaora by hand and ended up at an international forum in
Moscow. Style: a flat cartoon card in a 3D world. The facts are the user's script, used as given.

- Narration: ElevenLabs, voice **Brian**, chosen by the user: `voice/brian.mp3` (narration text in `script.txt`).
  Word times in `voice/words.json` drive every beat, camera cut and caption (`src/story.ts`, `P("phrase")`).
- The Dr.: `public/dr.png` (the user's picture) → `scripts/cutout.py` → `src/assets/dr.png`, `dr_blink.png`,
  `dr_wink.png`, bundled as data URLs. In `src/cast.ts` he is a camera-fixed host card or a card standing in the set,
  his cut-off bottom hidden under the studio floor, a snow drift or the frame edge; magnifying glass, umbrella, shiver.
- Sets (`src/world.ts`), each in its own corner of the world: the river and the town on its far bank (trash that
  thins as he cleans, water from murky to blue, the January 2026 calendar), the blue studio (India map with the pin,
  the flight to Moscow, the giant phone, the invitation, the split screens), Red Square in snow, the forum hall.
- Sound: `scripts/audio.py` (a room per set, pluck score, SFX on the beats, ducking, voice-over-bed check).
- Build: `./build.sh` → `out/river_boy.mp4` (1440x2560, 30 fps, crf 24, loudnorm -14 LUFS).
- Stills: `node render.mjs stills out/test 300,900 540` (`?cam=x,y,z,lx,ly,lz` overrides the camera).
