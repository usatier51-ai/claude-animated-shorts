# Dr. Did You Know: The Miracle at Kanpur

A vertical short (1440x2560, 30 fps, ~77 s) about the second Test between India and Australia at Green Park, Kanpur,
19-24 December 1959: India's first Test win over Australia.
- India had never beaten Australia in a Test. Richie Benaud's Australians were the best side in the world.
- Green Park had a newly laid turf pitch. Lala Amarnath, who knew the pitch, had Jasu Patel picked: a 35-year-old
  off-spinner with an unorthodox action.
- India were all out for 152 on day one. At lunch on day two Australia were 128 for 1.
- Patel took 9 for 69 and Australia were all out for 219.
- Alan Davidson took 12 for 124 in the match, but India made 291 in their second innings and set Australia 225.
- On Christmas Eve Australia were all out for 105 (Patel 5/55, Polly Umrigar 4/27). India won by 119 runs.
- Patel's 14/124 stayed India's best match figures for nearly thirty years; his 9/69 stayed the best innings
  figures by an Indian until Anil Kumble's 10/74 in 1999.

It uses the 3D toon style of the series (three.js, ink outlines, lens blur, bloom, a colour grade), rendered headless
in Chromium. It is built from the template of shorts3d/kohli by way of shorts3d/chepauk (the 1950s Test ground). No mascot.

- **Story and timing:** `src/story.ts` (every beat is a word time of `voice/words.json`, ElevenLabs voice Brian):
  the six deliveries (the hook wicket, Patel's action side on, the three quick wickets, the last one on Christmas
  Eve), the 30 camera shots, the captions and the pills.
- **Sets:** `src/world.ts`: Green Park with a cream pavilion, a hand-turned scoreboard, painted boards (no sponsors),
  neem trees, the brick city and its smoking mill chimneys; the racks of balls (Patel's 9 and 14, Kumble's 10).
- **People:** `src/cast.ts`: Patel, Umrigar, Amarnath, Benaud and his Australians, Davidson, Australia's and India's
  batsmen, Kumble, the keeper, the fielders and two umpires.
- **Sound:** `scripts/audio.py` (crowd, the stumps, the scoreboard plates, an original tune on a plucked string over
  a drone and hand drums; it prints the voice-over-bed margin per section).
- **Build:** `./build.sh` (needs `voice/brian.mp3`).

## Facts

Checked against the ESPNcricinfo scorecard (match 62869) and its story "The miracle at Kanpur - forty years on",
Scroll.in ("Rewind: the miracle at Kanpur"), Indian Link, and Wikipedia's pages on Jasu Patel and the 1959-60 tour.

Stylised or unconfirmed:
- "Australia's best team in the world" is the narration's framing.
- Who was out to the wickets shown, and how; Patel's action as drawn; Amarnath at the pitch; the balcony at lunch.
- The pavilion, stands, kit colours, scoreboard and racks are illustrations, not Green Park as it was.
