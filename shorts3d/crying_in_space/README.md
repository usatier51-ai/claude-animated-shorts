# CRYING IN SPACE (3D)

A 3D remake of `stickman/space_tears` in the repo's reference look: flat 2D bean-head characters as lit cards in a
toon-shaded 3D world, near-black ink outlines on the world, two-tone light, lens blur, bloom, Neutral tone map and
colour grade. The post stack is the `templates/bridge` modules (`src/lib/`).

- 28.0 s, 1440x2560, 30 fps: `out/crying_in_space_3d_captions.mp4` (current). `out/crying_in_space_3d.mp4` is the
  first cut (2D version's voice, no captions).
- Voice: Piper `en-us-ryan-high` (rhasspy/piper GitHub release v0.0.2), `--length_scale 0.86`, one clip per line of
  `stickman/space_tears/script.txt` in `voice/`. `scripts/voice.py` lays them out and times every word.
- Captions (asked for on this video): one word at a time, white Inter Display Black with a black outline, centred at
  64 % of the height, 3-frame pop-in; the story's key words (the *starred* words in timing.py CHUNKS) in yellow.
- Every story beat, cut and flash is keyed to `src/layout.json`, so a new voice re-times the whole film.

## Re-voicing
    echo "<line>" | piper -m <voice>.onnx --length_scale 0.86 -f voice/lN.wav   # for N = 1..7
    ./build.sh

## Pieces
- `src/world.ts`: the ISS lab module (racks, handrails, bags, laptop, light strips, window), the station exterior,
  Earth and stars, all built from primitives with painted canvas textures (`src/paint.ts`).
- `src/actor.ts`: the astronaut card (`toon.ts` bodyFront + cardShade), metaball water whose shader looks through the
  ball at the card so the eye is magnified, the pouch / gravity-arrow / sting overlay, vapour puffs.
- `src/story.ts`: water / face / pouch states (ported from `tears.py`), shots, camera keys, kicks, flashes.
- `src/main.ts`: renderer and composer; `render.mjs`: headless Chromium (SwiftShader) frame renderer.
- `scripts/voice.py`: voice layout + word timings. `scripts/audio.py`: reuses `stickman/space_tears/tears_audio.py`, plus whooshes into the cuts.

## Build
    ./build.sh      # about 25 min on 4 CPUs
