# Dr. Did You Know: The Beach That Came Back to Life (3D)

A ~31 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells how Afroz
Shah and his elderly neighbour started clearing the plastic from Versova Beach in Mumbai, thousands joined, and olive
ridley turtles hatched there again. Style: a flat cartoon card in a 3D world. The facts are the user's script, used
as given (not verified).

- `src/story.ts`: word-timed beats (voice/words.json), shots, captions, on-screen titles, clean-up progress.
- `src/world.ts`: the beach, sea and waves, the litter, the skyline, boats, sack mountain, crowd, award, turtles.
- `src/cast.ts`: Afroz, his neighbour, the volunteers, the Dr. (in a heap of plastic; in clean sand, in tears).
- `scripts/audio.py`: ambience, score, SFX and the narration mix.
- `./build.sh`: render 949 frames at 1440x2560 and encode `out/beach_back.mp4`.
