# Dr. Did You Know: The Duck That Cost 100

A vertical short (1440x2560, 30 fps, ~71 s) about Don Bradman's last Test innings: The Oval, London, August 1948.
He needed four runs to finish with a Test batting average of exactly 100. Eric Hollies bowled him second ball for
a duck, and his average stopped at 99.94. It uses the 3D toon style of the series: three.js, ink outlines, lens blur,
bloom and a colour grade, rendered headless in Chromium (no Blender). No mascot.

- **Story and timing:** `src/story.ts`.
  - Every beat is a word time of the narration (`voice/words.json`, ElevenLabs voice Brian).
  - It holds the three deliveries with their ball clocks (real time, slow motion), Bradman's and the bowler's
    moves, the 23 camera shots, the captions and the on-screen pills.
  - The cold open (0–2.3 s): Bradman at the crease, then the stumps exploding in slow motion.
- **Sets:** `src/world.ts`.
  - The Oval:
    - the striped outfield, the pitch and its creases, the boundary boards;
    - sixteen rows of terraces (two roofed) with about 13,000 instanced painted spectators who sit, clap, rise and
      cheer;
    - the red-brick pavilion with balconies, members' tiers, turrets and the players' gate;
    - the manual scoreboard (its average tiles roll 101.39 → 100.00 → 99.94);
    - the gasholders, terraced streets, plane trees and a hazy skyline.
  - The ball with slow-motion ghosts, flying bails, the knocked stumps, and the googly vs leg-break arrows painted
    on the pitch.
  - A bar chart of giant bats and a cartoon duck.
  - A post office with PO boxes 9900–9999. Box 9994's plate becomes 99.94, and the box opens on a baggy green cap
    and a ball.
  - Old Bradman's sitting room.
- **People:** `src/cast.ts`.
  - Bradman, Hollies, Morris at the non-striker's end, the England fielders (keeper Evans), and the two umpires.
  - The ring of England players giving three cheers.
  - Old Bradman in his armchair.
  - People are camera-facing cards with a heading, so they are drawn from the back when the camera is behind them.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py`.
  - The crowd, applause and cheers, the bat's knock, the slow-motion stumps, quacks, the post office and the room.
  - A nostalgic theme.
  - It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`). Run `./render_all.sh` on its own to render resumable frames only.

Facts were checked against ESPNcricinfo, cricket.com.au, Wikipedia (Fifth Test, 1948 Ashes series), Wisden and
contemporary newspapers (Papers Past). Some details are stylised:
- which stump was hit;
- where the pavilion and gasholders stand;
- the envelope's address format;
- the scoreboard showing a career average (an explanatory device).

That GPO Box 9994 is a deliberate tribute is widely repeated, which is why the narration says "many say".
