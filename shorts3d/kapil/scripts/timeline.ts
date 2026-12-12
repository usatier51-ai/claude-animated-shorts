// Prints the picture's timeline as JSON for the sound mix (scripts/audio.py): the word beats, the cuts and their sets,
// the deliveries and the hits, so every sound lands on the frame the picture puts it on.
import { T, SHOTS, DELS, HITS, DUR, VOFF, NF, RUN0, RUN1 } from "../src/story";

console.log(JSON.stringify({
  T, DUR, VOFF, NF, RUN0, RUN1,
  cuts: SHOTS.map((s) => [s.t0, s.set]),
  dels: DELS.map((d) => [d.rel, d.hit, d.kind]),
  hits: HITS.map((h) => [h.t0, h.t1, !!h.ground]),
}));
