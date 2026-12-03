# CRYING IN SPACE (3D)

A 3D remake of `stickman/space_tears` in the repo's reference look: flat 2D bean-head characters as lit cards in a
toon-shaded 3D world, near-black ink outlines on the world, two-tone light, lens blur, bloom, Neutral tone map and
colour grade. The post stack is the `templates/bridge` modules (`src/lib/`).

- 29.4 s, 1440x2560, 30 fps. The voice, timing (`src/layout.json`) and score are the same as the 2D version.
- No captions (the house rule). The story is told with the picture: the tear that will not fall, the pouch of
  drinking water, the gravity arrow crossed out, the ball growing, the three outcomes (other eye, cheek, evaporates)
  and the sting.

## Pieces
- `src/world.ts`: the ISS lab module (racks, handrails, bags, laptop, light strips, window), the station exterior,
  Earth and stars, all built from primitives with painted canvas textures (`src/paint.ts`).
- `src/actor.ts`: the astronaut card (`toon.ts` bodyFront + cardShade), metaball water whose shader looks through the
  ball at the card so the eye is magnified, the pouch / gravity-arrow / sting overlay, vapour puffs.
- `src/story.ts`: water / face / pouch states (ported from `tears.py`), shots, camera keys, kicks, flashes.
- `src/main.ts`: renderer and composer; `render.mjs`: headless Chromium (SwiftShader) frame renderer.
- `scripts/audio.py`: reuses `stickman/space_tears/tears_audio.py`, plus whooshes into the cuts.

## Build
    ./build.sh      # about 25 min on 4 CPUs
