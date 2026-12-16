# Dr. Did You Know: The Call Back

A vertical short (1440x2560, 30 fps, ~64 s) about the Golden Jubilee Test at the Wankhede Stadium, Bombay, in
February 1980, when India's captain Gundappa Viswanath withdrew an appeal against England's Bob Taylor.
- India made 242. England fell to 58 for 5.
- Ian Botham and the wicketkeeper Bob Taylor rebuilt; they had added 85 when Taylor was given out caught behind off Kapil Dev.
- Taylor was sure he had not touched it. Viswanath, at slip, believed him, went to the umpire and withdrew the appeal.
  The decision was reversed.
- The stand grew to 171 (England's best sixth-wicket stand against India). Botham made 114 and took 13 wickets
  in the match (6/58 and 7/48). England won by ten wickets.
- Viswanath later said he had no regrets: as captain he did what was right.

It uses the 3D toon style of the series: three.js, ink outlines, lens blur, bloom and a colour grade, rendered headless
in Chromium (no Blender). No mascot. Made from the `kohli` short's pipeline.

- **Story and timing:** `src/story.ts`.
  - Every beat is a word time of the narration (`voice/words.json`, ElevenLabs voice Brian), plus VOFF 0.5 s.
  - It holds Kapil's delivery (past the bat into the keeper's gloves), the two sets of runs, the captain's walk to
    the umpire, the walk off, the 29 camera shots, the captions and the on-screen pills.
  - The hook: the umpire's finger goes up; then, behind Taylor walking off, the captain at slip waves him back.
- **Sets:** `src/world.ts`.
  - Bombay: a two-tier bowl by the sea with sail roofs, a green 1980-style scoreboard, painted boards (no sponsors),
    instanced crowds with flags, city blocks, hills, gulls; a rack of 13 balls on the outfield for Botham's wickets.
  - A TV studio ("Cricket Stories", a made-up show) with a video wall: a sepia frame of the ground, "NO REGRETS".
- **People:** `src/cast.ts`: Viswanath (young, and grey in the studio), Taylor, Botham, Kapil Dev, India's keeper and
  fielders in Test whites, two umpires in white coats, a host.
- **Chips and grade:** `src/fxconf.ts`.
- **Sound:** `scripts/audio.py` (reads the picture's timeline from `scripts/timeline.ts`; prints the voice-over-bed
  margin for each section).
- **Build:** `./build.sh` (needs `voice/brian.mp3`). Run `./render_all.sh` on its own to render resumable frames only.

## Facts

Checked against:
- ESPNcricinfo ("Botham steals the Golden Jubilee limelight", the match report and the scorecard);
- Wisden (commemorative Tests; sporting gestures) and the Wisden blog on the 1980 Jubilee Test;
- Outlook ("The spirit of cricket") and Sportskeeda (throwback on the recall);
- Mid-Day 2011 via Cricket Country (Viswanath: "As a captain, I did what was right").

Some details are stylised or unconfirmed:
- Sources differ on the umpire who gave the decision (S. N. Hanumantha Rao in most; J. D. Ghosh in one), so the
  umpire is not named.
- Whether Taylor had started to walk off, and exactly what Viswanath and Taylor said to each other.
- The exact score when Taylor was given out (85 added after 58/5, i.e. about 143/5, per Wisden and Outlook).
- The players' kit, caps and looks, the stadium, the scoreboard, the studio and the rack of balls are illustrations.
