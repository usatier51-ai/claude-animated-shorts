# Dr. Did You Know: The Woman Who Planted 50 Million Trees (3D)

A ~33 s vertical short: Dr. Did You Know (the user's own character picture, cut out as a flat card) tells how Kenyan
scientist Wangari Maathai saw forests disappearing and women walking farther for water and firewood, started the Green
Belt Movement in 1977 paying women to plant trees, and in 2004 became the first African woman to win the Nobel Peace
Prize. Style: a flat cartoon card in a 3D world. The facts are the user's script, used verbatim and not independently
verified.

Sets (side by side along x, one shown at a time): cracked dry highlands that turn green, a dry stream valley whose
forest falls away, a Green Belt tree nursery, and a map of Kenya where green dots spread.

    npm run bundle
    NODE_PATH=$(npm root -g) node render.mjs stills out/test/r1 60,400 540   # test stills
    ./build.sh                                                                 # full render, mix and encode
    python3 scripts/audio.py out/mix.wav                                       # needs voice/brian.mp3
