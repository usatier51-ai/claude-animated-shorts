# THE LINE — a 38 s stickman short

A stick figure walks along the only line on a blank page, until the line ends.
Across the gap there's a red balloon. He hauls in the line he's already walked,
throws it across as a rope bridge, crosses, unties the balloon and floats away…
then the balloon pops off-screen and he drops back onto his own bridge.

- `out/the_line.mp4` — 1080x1920, 30 fps, with sound
- `anim.py` — the whole story as a function of time (poses, camera, beats)
- `render.py` — pycairo renderer (hand-drawn line boil, paper texture)
- `audio.py` — every sound effect and the plucked score, synthesized with numpy
- `build.sh` — renders picture + sound and muxes them

Rebuild: `pip install pycairo numpy` (plus ffmpeg), then `./build.sh` (~40 s on 4 cores).
Check stills: `python3 render.py --stills 8.9,22.6,35.5 --out stills`
