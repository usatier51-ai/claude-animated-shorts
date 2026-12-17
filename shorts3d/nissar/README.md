# Dr. Did You Know: Nine Days

A vertical short (1440x2560, 30 fps, ~59 s) about India's first Test match, at Lord's on 25 June 1932, and its first
over-and-a-bit of Test bowling.
- On 16 June 1932, at Leyton, Yorkshire's openers Percy Holmes (224*) and Herbert Sutcliffe (313) put on 555 against
  Essex: a world-record opening stand.
- Nine days later the same two walked out at Lord's against India, playing their first Test.
- Mohammad Nissar bowled Sutcliffe (3), India's first Test wicket, and then Holmes (6).
- Frank Woolley was run out. England were 19 for 3 inside half an hour.
- Nissar took 5 for 93, the first five-wicket haul by an Indian in Tests.
- Douglas Jardine (79 and 85*) rescued England, who won by 158 runs.
- The pair it took 555 runs to part at Leyton were parted at Lord's with 8 on the board.

It uses the 3D toon style of the series (from the `kohli` template, with the day-Test sets of `vishy` as a starting
point): three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless in Chromium. No mascot.

- **Story and timing:** `src/story.ts`. Every beat is a word time of the narration (`voice/words.json`, ElevenLabs
  voice Brian). It holds the two deliveries, the stumps flying, the run out, the runs at Leyton, the 26 camera shots,
  the captions and the pills.
- **Sets:** `src/world.ts`. One ground dressed two ways:
  - Lord's: a red-brick pavilion with two towers and members on its terraces, a covered tier of benches, white
    sightscreens, a hand-turned scoreboard, London's brick streets, spires and plane trees.
  - Leyton: a small weatherboard pavilion, a thinner crowd, its own boards.
  - The red ball, the stumps (cartwheeling), a rack of Nissar's five wickets.
- **People:** `src/cast.ts`. Holmes, Sutcliffe, Nissar, Woolley and his partner, Jardine, India's keeper and
  fielders (Essex's at Leyton), the fielder who throws, two umpires.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py` (crowds, birds, the clatter of the stumps, scoreboard plates, an original tune on a
  plucked string over a drone with hand drums). It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

## Facts

Checked against ESPNcricinfo (scorecard, match report and photo captions), Wisden (the Sutcliffe clip and the
"fewer than ten days" link to the 555), CricketArchive (scorecards for both matches, fall of wickets), Cricket
Country (the 555), and 1932 newspaper cables on Papers Past ("Sutcliffe, Holmes and Woolley out within half an hour
for 19").

Stylised or not shown exactly:
- The order of the balls, the line of each delivery and how the stumps fell are drawn, not known.
- Who Woolley's partner was, and the fielder who ran him out, are not named (one source says he ran into Lall Singh's arm).
- The total of 8 when Sutcliffe fell comes from the fall-of-wickets list (1-8, 2-11, 3-19).
- Kit colours, caps, the pavilion, the scoreboard and the boards are illustrations; there are no real logos.
