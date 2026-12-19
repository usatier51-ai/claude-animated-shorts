// Prints the picture's timeline as JSON for the sound mix (scripts/audio.py): the word beats, the cuts and their sets,
// the deliveries, the hits and the runs, so every sound lands on the frame the picture puts it on.
import { T, SHOTS, DELS, HITS, RUNS, DUR, VOFF, NF } from "../src/story";

console.log(JSON.stringify({
  T, DUR, VOFF, NF, RUNS,
  cuts: SHOTS.map((s) => [s.t0, s.set]),
  dels: DELS.map((d) => [d.rel, d.hit, d.kind, d.who]),
  hits: HITS.map((h: any) => [h.t0, h.t1, !!h.ground]),
}));
