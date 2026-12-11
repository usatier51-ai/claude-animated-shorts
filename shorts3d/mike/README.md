# Dr. Did You Know: The Chicken That Lived Without a Head

A vertical short (1440x2560, 30 fps, ~65 s) about Mike the Headless Chicken (Fruita, Colorado, 1945–47), made in
**Blender** (the `bpy` module, Eevee) with a cel-shaded toon look: a light→ShaderToRGB→stepped-ramp material, inverted-hull
ink outlines (transparent to shadow rays so they don't shadow what they wrap), a sky that is bright to the camera but
lights the scene only faintly so the sun and spot lights shape the shading. Everything is built in Python; no .blend files.
No mascot.

- **Timing:** `scripts/timing.py`: word times of the narration (`voice/words.json`, ElevenLabs voice Brian), the 20
  shots, captions and pills. Picture, sound and captions all read it.
- **Look and helpers:** `scripts/blender/common.py` (toon/glow materials, ink, primitives, signs), `stage.py` (Eevee,
  world, camera, exposure).
- **Characters:** `scripts/blender/characters.py`: Mike (and hens, with heads), the farmer Lloyd Olsen and a crowd,
  all on pivot empties posed per frame.
- **Sets:** `scripts/blender/sets_a.py` (the farm with its red barn under the Colorado National Monument cliffs, an
  x-ray stage, the farm kitchen with the scale), `sets_b.py` (the desert highway and pickup, the sideshow booth, a desk,
  the Arizona motel at night, the motel room, the Fruita festival with Mike's statue).
- **Direction:** `scripts/blender/direct.py`: per-shot staging, poses, camera moves and light. The cold open
  (0–3 s): Mike struts at a low camera, puffs up, "HE LIVED 18 MONTHS LIKE THIS". The axe is only ever a shadow on
  the barn wall.
- **Textures:** `scripts/tex.py` (banner, truck sign, magazine cover, insurance certificate, stamp, festival banner,
  scale dial, wallpaper, gingham, checker).
- **Render:** `scripts/blender/render.py` (576x1024, 4 TAA samples, ~8 s a frame on 4 CPU cores).
- **Overlay:** `scripts/overlay.py` upscales to 1440x2560 and draws captions and pills.
- **Sound:** `scripts/audio.py` (farm, hens, axe, mug, x-ray, dropper, scale, pickup, sideshow, stamp, night, festival;
  a country shuffle). It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

Facts were checked against Guinness World Records, Britannica, Smithsonian Magazine, NPR, Wikipedia and the Fruita
festival site (miketheheadlesschicken.org). The magazine on the desk is a generic "Picture Weekly", not Life's logo.
