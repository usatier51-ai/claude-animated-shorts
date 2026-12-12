# Dr. Did You Know: The Innings Nobody Can Watch

A vertical short (1440x2560, 30 fps, ~76 s) about Kapil Dev's 175 not out against Zimbabwe at the Nevill Ground,
Tunbridge Wells, on 18 June 1983 (World Cup).
- India were 17 for 5, and the captain was still in the shower.
- He made 175\* off 138 balls (16 fours, 6 sixes), with an unbroken 126 for the ninth wicket with Syed Kirmani.
- It was the highest one-day international score at the time.
- India won by 31 runs and, a week later, won the World Cup at Lord's.
- The twist: the match was never televised.

It uses the 3D toon style of the series: three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless
in Chromium (no Blender). No mascot.

- **Story and timing:** `src/story.ts`.
  - Every beat is a word time of the narration (`voice/words.json`, ElevenLabs voice Brian).
  - It holds:
    - the five deliveries and the hits;
    - the bowler's run-up, and the batsmen's walks and runs;
    - the procession of four batsmen;
    - the 29 camera shots, the captions and the on-screen pills.
  - The cold open: the little scoreboard rolling to INDIA 17 for 5, then Kapil hooking a six into the trees.
- **Sets:** `src/world.ts`.
  - The Nevill:
    - an oval of grass ringed by deckchairs (instanced spectators who sit, clap, rise and cheer);
    - rhododendrons, marquees, tall trees and the Kentish hills;
    - the cream timber pavilion with its veranda, steps and gate;
    - a scoreboard hut with rolling tiles;
    - a TV scaffold with a camera under a sheet;
    - the pitch, stumps, bails and ball.
  - A wagon wheel of sixteen fours and six sixes.
  - A bar chart of giant bats: Turner 171\* (1975) and Kapil 175\*.
  - India's dressing room and the shower next door.
  - A living room with an old TV hissing snow.
  - The Lord's pavilion balcony over a standing crowd.
- **People:** `src/cast.ts`.
  - Kapil, Kirmani, India's other batsmen and players, Zimbabwe's bowler, keeper and fielders, and the two umpires.
  - People are camera-facing cards with a heading, so they are drawn from the back when the camera is behind them.
  - The shampoo foam and the World Cup trophy are 3D extras hung on Kapil.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py`.
  - It reads the picture's timeline from `scripts/timeline.ts`.
  - The small crowd, birdsong and wind; leather on willow, the pad and the stumps; the scoreboard tiles.
  - The shower, the steps, the running, the dressing-room clock, the TV static and the roar at Lord's.
  - An original tune on a plucked string over a drone with hand drums.
  - It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`). Run `./render_all.sh` on its own to render resumable frames only.

## Facts

Checked against:
- ESPNcricinfo's scorecard;
- The Cricket Monthly ("Greatest ODIs");
- Kent Cricket and The Cricketer archives;
- The Quint (Sandeep Patil's account), Business Standard, Scroll;
- Wikipedia (Kapil Dev; 1983 World Cup final).

Details: fall of wickets 0, 6, 6, 9, 17 (Gavaskar lbw b Rawson 0); 77, 78, 140; India 266/8 in 60 overs; Zimbabwe 235.

Some details are stylised or unconfirmed:
- Why the BBC was not filming. A strike is the reason usually given, so the narration says "reportedly".
- The empty scaffold and the covered camera are an illustration.
- The directions on the wagon wheel.
- How the other wickets fell, and the procession back to the pavilion.
- The kit and cap colours.
- The flowers in bloom.
