# Dr. Did You Know: The Mountain Man (3D)

A ~36 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells the
story of Dashrath Manjhi, who carved a path through a rock ridge in Bihar with a hammer and chisel over 22 years.
Style: a flat cartoon card in a 3D world. The facts are the user's script, used as given (not verified).

- `src/story.ts`: word-timed beats (voice/words.json), shots, captions, on-screen titles, the carving progress.
- `src/world.ts`: the ridge, village, hospital, road, map routes, rain/night/dusk moods.
- `src/cast.ts`: Dashrath, his wife, the villagers, the children, the Dr.
- `scripts/audio.py`: ambience, score, SFX and the narration mix.
- `./build.sh`: render 1094 frames at 1440x2560 and encode `out/mountain_man.mp4`.
