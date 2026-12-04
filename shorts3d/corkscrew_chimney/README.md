# Why She Wrapped A Chimney In A Corkscrew (3D)

Vortex shedding and helical strakes, told as a rivalry between two chimney builders on a windswept coast.

- Narration: ElevenLabs, voice **Brian** (`eleven_multilingual_v2`), chosen by the user. Save the take as
  `voice/brian.mp3`. Word times in `voice/words.json` come from ElevenLabs speech-to-text and drive every beat,
  camera cut and caption (`src/story.ts`, `P("phrase")`).
- Picture: three.js + postprocessing, ink outlines, lit 2D character cards (`src/cast.ts`), painted world
  (`src/world.ts`), top-down flow diagram of the vortex street and the strake-chopped wake.
- Sound: `scripts/audio.py` (wind, pluck/bell score, SFX, ducking, stereo left/right swirls).
- Build: `./build.sh` → `out/corkscrew_chimney.mp4` (1440x2560, 30 fps, ~91 s, loudnorm -14 LUFS).
- Debug stills: `node render.mjs stills <dir> <f1,f2,...> 540` (`CAM=x,y,z,lx,ly,lz` overrides the camera).
