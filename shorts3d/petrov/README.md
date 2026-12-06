# Dr. Did You Know: The Man Who Saved the World by Doing Nothing (3D)

A ~60 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells how, on
26 September 1983, Soviet officer Stanislav Petrov saw the early-warning system report American missile launches,
judged five missiles too few for a real first strike, reported a false alarm without proof, and was right: the
satellite had mistaken sunlight off clouds for launches. His story only came out in 1998. Style: a flat cartoon
card in a 3D world. The facts are the user's script, used verbatim and not independently verified.

Sets (side by side along x, one shown at a time): the early-warning bunker (giant wall map, consoles, Petrov's desk
with the red phone and the big red button, a wall clock, red alarm beacons), the bunker compound outside at night and
dawn (blockhouse, radar dish, masts, pines, fence, searchlight, moon), and orbit (the warning satellite over the
Earth, sun glints on clouds). Close-ups: the СТАРТ lamp, the red phone, the clock, the button. Holograms: the storm of
missile tracks over the map, a real attack's hundreds of tracks, the ghost "missiles" rising off the glints, and the
satellite's sight lines.

    npm run bundle
    NODE_PATH=$(npm root -g) node render.mjs stills out/test/r1 60,400 540   # test stills
    ./build.sh                                                                 # full render, mix and encode
    python3 scripts/audio.py out/mix.wav                                       # needs voice/brian.mp3
