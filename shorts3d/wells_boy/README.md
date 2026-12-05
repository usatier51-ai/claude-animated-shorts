# Dr. Did You Know: The 6-Year-Old Who Built Wells (3D)

A ~35 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells how
six-year-old Ryan Hreljac learned in 1998 that children walk for hours for clean water, did extra chores to raise $70,
kept going when a well cost $2,000, and with help from others opened his first well at a school in Uganda in 1999,
growing into Ryan's Well Foundation. Style: a flat cartoon card in a 3D world. The facts are the user's script, used
verbatim and not independently verified.

Sets (side by side along x, one shown at a time): an autumn backyard in Canada (the jar of coins), a 1998 classroom,
a savanna path, a school in Uganda with the new hand pump, and a map of Africa where water drops land.

    npm run bundle
    NODE_PATH=$(npm root -g) node render.mjs stills out/test/r1 60,400 540   # test stills
    ./build.sh                                                                 # full render, mix and encode
    python3 scripts/audio.py out/mix.wav                                       # needs voice/brian.mp3
