// Prints the picture's timeline as JSON for the sound mix (scripts/audio.py): the word beats, the cuts and their sets,
// the deliveries, the coin flips and the hits, so every sound lands on the frame the picture puts it on.
import { T, SHOTS, DELS, HITS, FLIPS, RUNS, DUR, VOFF, NF } from "../src/story";

console.log(JSON.stringify({
  T, DUR, VOFF, NF, RUNS,
  cuts: SHOTS.map((s) => [s.t0, s.set]),
  dels: DELS.map((d) => [d.rel, d.hit, d.kind, d.who]),
  hits: HITS.map((h: any) => [h.t0, h.t1, !!h.ground]),
  flips: FLIPS.map((f: any) => [f.t0, f.t1]),
}));
