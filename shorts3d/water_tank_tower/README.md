# The Tank On The Roof (3D)

A tuned liquid damper, told as a race between two firms building 60-storey towers in a typhoon city.

- Narration: ElevenLabs, voice **Brian** (`eleven_multilingual_v2`), chosen by the user: `voice/brian.mp3`.
  Word times in `voice/words.json` come from ElevenLabs speech-to-text and drive every beat, camera cut,
  sway and caption (`src/story.ts`, `P("phrase")`).
- Picture: three.js + postprocessing, ink outlines, lit 2D character cards (`src/cast.ts`), a procedural city,
  the two towers, the crane and the roof tank with a cutaway of the sloshing water, the apartment set (`src/world.ts`).
- Sound: `scripts/audio.py` (rain and wind, pluck/bell score, SFX, ducking).
- Build: `./build.sh` → `out/water_tank_tower.mp4` (1440x2560, 30 fps, ~83 s, loudnorm -14 LUFS).
