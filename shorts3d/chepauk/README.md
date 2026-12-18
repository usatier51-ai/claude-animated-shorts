# Dr. Did You Know: The King and the First Win

A vertical short (1440x2560, 30 fps, ~68 s) about the fifth Test between India and England at Chepauk, Madras,
6-10 February 1952: the match in which a king died, play stopped for a day, and India won a Test for the first time.
- India had played Test cricket since 1932: 24 Tests, no wins.
- England's captain Nigel Howard was ill, so Donald Carr led England.
- On the first day news arrived that King George VI had died (6 February 1952). The next day, scheduled as the
  second day of play, became the rest day.
- Vinoo Mankad (left-arm spin) took 8 for 55: England 266 all out.
- Pankaj Roy made 111 and Polly Umrigar 130 not out (his first Test hundred); Vijay Hazare declared at 457 for 9.
- Mankad took 4 for 53 and Ghulam Ahmed 4 wickets: England 183 all out.
- India won by an innings and 8 runs, in their 25th Test, twenty years after their first. Mankad took 12 in the
  match, and the series was drawn 1-1.

It uses the 3D toon style of the series (from the `kohli` template, with the day-Test sets of `nissar` as a starting
point): three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless in Chromium. No mascot.

- **Story and timing:** `src/story.ts`. Every beat is a word time of the narration (`voice/words.json`, ElevenLabs
  voice Brian). It holds the flag coming down to half-mast, the three deliveries (two from Mankad, one from Ghulam
  Ahmed), the stumps flying, the telegram boy's run, the 29 camera shots, the captions and the pills.
- **Sets:** `src/world.ts`. Chepauk in three lights (day, the golden afternoon, the grey rest day):
  - a cream colonial pavilion with a veranda, a balcony, a red-tiled roof and a clock tower with a flagpole
    (a made-up club flag);
  - one covered tier of stands with a Madras crowd, a hand-turned scoreboard, painted boards (no sponsors);
  - coconut palms, low whitewashed and pastel houses, the beach and the Bay of Bengal;
  - the covers on the pitch on the rest day; racks of balls on the outfield (India's 24 Tests, Mankad's 12 wickets,
    and the 25th Test as a gold ball).
- **People:** `src/cast.ts`. Mankad (drawn left-handed), Ghulam Ahmed, Hazare, Roy, Umrigar, Carr, Howard, England's
  batsmen, a telegram boy, India's keeper and fielders, two umpires.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py` (crowds, wind, gulls and crows on the rest day, the clatter of the stumps, scoreboard
  plates, tocks on the racks, an original tune on a plucked string over a drone with hand drums). It prints the
  voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

## Facts

Checked against ESPNcricinfo (the scorecard, "A very special golden jubilee", the 1951-52 match reports), Wisden
(Almanack 2023, "The Queen and cricket"), CricketArchive (scorecard), Wikipedia (the 1951-52 tour: the rest day on
7 February), Cricket Country (the unscheduled rest day; India's first Test win), Scroll, Outlook and Sportskeeda.

Stylised or not shown exactly:
- When and how the news reached the ground (some accounts say at tea) and that the crowd stood in silence are drawn,
  not documented; the telegram boy is an illustration.
- Howard is shown wrapped up on the pavilion terrace; where he actually was during the match is not known here.
- The captains walking out together (for the toss) illustrates "Carr leads them out".
- Which dismissals are shown (all bowled) and who the batsmen were are not taken from the scorecard.
- The pavilion, flag, kit colours, caps, scoreboard and boards are illustrations; there are no real logos.
