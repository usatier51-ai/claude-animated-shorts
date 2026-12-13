# Dr. Did You Know: The Final With Two Tosses

A vertical short (1440x2560, 30 fps, ~77 s) about MS Dhoni and the 2011 World Cup final, India v Sri Lanka at the
Wankhede Stadium, Mumbai, on 2 April 2011.
- The coin was tossed twice: in the noise, the match referee didn't hear Sangakkara's call.
- Sri Lanka won the re-toss and made 274/6 (Jayawardene 103\*).
- India were 31 for 2 (Sehwag out second ball, Tendulkar 18).
- Dhoni promoted himself ahead of Yuvraj. Tendulkar later said it was his idea.
- Dhoni and Gambhir added 109; Gambhir fell for 97.
- Dhoni finished it with a six off Kulasekara: 91\*. India's first World Cup since 1983.
- The seats where the six landed are now a memorial.

It uses the 3D toon style of the series: three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless
in Chromium (no Blender). No mascot.

- **Story and timing:** `src/story.ts`.
  - Every beat is a word time of the narration (`voice/words.json`, ElevenLabs voice Brian).
  - It holds:
    - the four coin flips (the hook, the bounce, toss 1, toss 2 in slow motion);
    - the seven deliveries and the hits, the bowler's run-up, the runs between the wickets;
    - Dhoni's walk out;
    - the 32 camera shots, the captions and the on-screen pills.
  - The hook: the camera rides with a spinning coin over the packed stands.
- **Sets:** `src/world.ts`.
  - The Wankhede:
    - the outfield, pitch, rope and LED boards (no sponsors);
    - two tiers of instanced India fans who roar, hold their heads and wave flags;
    - the white sail roof, six floodlight pylons and the giant screen (its scores change with the story);
    - the players' tunnel, the black sightscreens, the coin, the ball, stumps and bails;
    - fireworks over the roof after the six.
  - Mumbai round it: the city lit at night, the Arabian Sea and Marine Drive's streetlights.
  - India's dressing room, its glass looking out over the floodlit ground.
  - Today: the empty stand by day, with the five gold memorial seats.
- **People:** `src/cast.ts`.
  - Dhoni, Sangakkara, the match referee, Jayawardene, Sehwag, Tendulkar, Gambhir, Kohli, Yuvraj, India's squad,
    Sri Lanka's bowlers and fielders, and the two umpires.
  - People are camera-facing cards with a heading, so they are drawn from the back when the camera is behind them.
  - The batting helmet with its grille is drawn in `src/lib/toon.ts`.
- **Chips, inserts and grade:** `src/fxconf.ts` (the coin in the grass is a macro insert).
- **Sound:** `scripts/audio.py`.
  - It reads the picture's timeline from `scripts/timeline.ts`.
  - The roaring house, chants and dhols; the coin's ring, spin and landing.
  - The pad, the edge, the stumps and the bat; groans and appeals; the silence at 31 for 2.
  - Studs on the steps; the runs; the dressing room through the glass; the six, the roar, the fireworks.
  - Today: wind, crows and the city.
  - An original tune on a plucked string over a drone with hand drums.
  - It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`). Run `./render_all.sh` on its own to render resumable frames only.

## Facts

Checked against:
- ESPNcricinfo's scorecard and match stories;
- Wisden and The Cricketer (the double toss);
- The Quint and CricTracker (Sangakkara on the crowd noise);
- Onmanorama, Cricket Country and Outlook (Tendulkar on the batting order);
- Deccan Herald and Sportskeeda (the memorial seats).

Details: Sehwag lbw b Malinga 0 (second ball); Tendulkar c Sangakkara b Malinga 18; Kohli c & b Dilshan 35;
Gambhir b Perera 97; India 277/4 in 48.2 overs; won by six wickets with ten balls left.

Some details are stylised or unconfirmed:
- Who suggested the batting order. Tendulkar says it was his idea; other accounts differ.
- Some reports say the stadium was not yet full at the toss.
- The scores on the giant screen between the wickets.
- How the coin fell, its faces, and where people stood at the toss.
- The kit colours, the dressing room, and the fireworks.
- Reports differ on how many seats make up the memorial.
