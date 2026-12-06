#!/usr/bin/env bash
# Build DR. DID YOU KNOW: THE WOMAN WHO PLANTED 50 MILLION TREES: bundle, render 993 frames at 1440x2560 in headless Chromium,
# mix sound under the ElevenLabs narration (voice/brian.mp3, voice Brian), mux.
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"   # the pre-installed Playwright
NF=993
npm install --silent
npm run bundle
rm -rf out/frames && mkdir -p out
A=$(( NF / 3 )); B=$(( 2 * NF / 3 ))
node render.mjs video out/frames 0 $A 1440 > out/r0.log 2>&1 &
node render.mjs video out/frames $A $B 1440 > out/r1.log 2>&1 &
node render.mjs video out/frames $B $NF 1440 > out/r2.log 2>&1 &
wait
python3 scripts/audio.py out/mix.wav
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.jpg -i out/mix.wav \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -af "acompressor=threshold=-22dB:ratio=4:attack=5:release=150:makeup=5,loudnorm=I=-14:TP=-1.5:LRA=2" -c:a aac -b:a 192k -ar 48000 -shortest out/million_trees.mp4
echo "out/million_trees.mp4"
