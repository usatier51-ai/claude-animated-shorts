# Dr. Did You Know: The Day Boston Drowned in Syrup

A vertical short (1440x2560, 30 fps, ~61 s) in the 3D toon style of the series: three.js + ink outlines, lens blur,
bloom and a colour grade, rendered headless in Chromium.

- **Story / timing:** `src/story.ts`. Every beat is a word time of the narration (`voice/words.json`, ElevenLabs
  voice Brian). It also holds the molasses-wave model: `frontAt` (35 mph at first, then slowing), `floodH` (a crest up
  to 25 ft at the front with a deep flood behind it) and `thickAt` (the molasses stiffening in the cold).
- **Sets:** `src/world.ts`.
  - The North End street in January 1919: brick rows, the elevated railway, wagons and horses, and the riveted tank.
    The tank leaks, is painted brown, then bursts: its plates fall open, the roof drops and rivets fly. The flood is a
    live height field.
  - A candle-lit memorial at night.
  - The same neighbourhood on a summer day today.
- **People:** `src/cast.ts`. The painter, kids catching leaks, lunch workers, runners overtaken by the wave, people
  stuck in the cold sludge, a mourner and a passer-by sniffing the air. The Dr. hosts the hook and the end.
- **Close-ups, holograms, chips:** `src/fxconf.ts`.
  - Close-ups: a leak, rivets popping, a trapped man, a candle.
  - Holograms: a "water" ghost on the wave, an x-ray of the tank's fill, a 25 ft gauge riding the wave front, and
    scent ribbons.
- **Sound:** `scripts/audio.py`. It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

The facts come from the user's script and have not been independently verified.
