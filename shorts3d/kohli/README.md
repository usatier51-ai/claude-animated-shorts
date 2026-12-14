# Dr. Did You Know: The Answer

A vertical short (1440x2560, 30 fps, ~69 s) about Virat Kohli's 136 against Sri Lanka in the 1st ODI at
Visakhapatnam on 13 December 2026, and how it answered the question "is Kohli finished?".
- In New Zealand in November 2026 he made 86 runs in four innings (74, 7, 0, 5).
- With the 2027 World Cup a year away, people asked whether he should still be in the team.
- At Vizag he was dropped early at third man, then made 50 off 41 balls and celebrated with "let the bat do the talking".
- He reached 100 off 83 balls: his 56th ODI hundred and his 11th against Sri Lanka, the most by anyone against one team.
- Counting domestic one-dayers, it was his 61st List A hundred: one more than Sachin Tendulkar's 60.
- Rohit Sharma made 116 off 108; together they added 230. Kohli finished on 136 off 96 balls.
- The twist: India made 340 and still lost. Sri Lanka chased 341, reaching 345/4 in 42.1 overs, with 47 balls to spare.

It uses the 3D toon style of the series: three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless
in Chromium (no Blender). No mascot.

- **Story and timing:** `src/story.ts`.
  - Every beat is a word time of the narration (`voice/words.json`, ElevenLabs voice Brian).
  - It holds:
    - the deliveries and the hits (the edge and the drop, the drive for four, Rohit's push, Sri Lanka's big hit);
    - the runs between the wickets and Kohli's walk off;
    - the 32 camera shots, the captions and the on-screen pills.
  - The hook: behind Kohli as he walks off in New Zealand, the scoreboard flipping from 0 to 5.
- **Sets:** `src/world.ts`.
  - Visakhapatnam:
    - the bowl with its orange upper tier, sail roof, six floodlight pylons and the giant screen;
    - instanced crowds and flags; LED boards (no sponsors);
    - the hills, the city and the sea around it;
    - the record racks on the outfield: one cricket ball for every hundred, with the 61st dropping in last.
  - New Zealand: a small ground with a grass bank, a picket fence, a pavilion and a hand-turned scoreboard.
  - A TV studio ("Cricket Tonight", a made-up show): a video wall that asks the question and finally stamps it ANSWERED.
- **People:** `src/cast.ts`.
  - Kohli, Rohit Sharma, Sri Lanka's bowler, fielders and keeper, Chameera at third man, Mendis and Rathnayake,
    Tendulkar by the racks, India's fielders at night, two umpires, New Zealand's fielders, and a host and pundit.
  - People are camera-facing cards with a heading, so they are drawn from the back when the camera is behind them.
  - Beards and the "bat talk" celebration are drawn in `src/lib/toon.ts`.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py`.
  - It reads the picture's timeline from `scripts/timeline.ts`.
  - New Zealand: a polite crowd, wind and gulls, the scoreboard plates clacking over.
  - The studio: room tone, a sting each time the wall changes, the stamp.
  - Vizag: chants of his name, dhols, the edge, the spill, the four, the hundred, a tock for every ball on the racks.
  - The standing ovation; the floodlights slamming on; the crack of Sri Lanka's big hit.
  - An original tune on a plucked string over a drone with hand drums.
  - It prints the voice-over-bed margin for each section.
- **Build:** `./build.sh` (needs `voice/brian.mp3`). Run `./render_all.sh` on its own to render resumable frames only.

## Facts

Checked against:
- ESPNcricinfo's live score and live blog;
- Outlook (stats review and the New Zealand series guide), myKhel, IANS and ANI;
- CricTracker (the 11th hundred against Sri Lanka, and the celebration);
- Telangana Today, Free Press Journal (the drop), Sportskeeda and india.com;
- Al Jazeera and Asianet (the 341 target and the chase).

Some details are stylised or unconfirmed:
- His score when he was dropped, and the fielder.
- The exact celebration gesture (drawn as pointing at the bat).
- How Kohli got out (not shown).
- The order of his New Zealand scores.
- Which bowlers bowled the deliveries shown.
- Sources differ on India's total (340 is used here, one short of the 341 target).
- The stadium, studio, kit colours and record racks are illustrations.
