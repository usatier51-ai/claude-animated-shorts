#!/usr/bin/env bash
# Build CRYING IN SPACE (3D): bundle, render 841 frames at 1440x2560 in headless Chromium, mix sound, mux.
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"   # the pre-installed Playwright
npm install --silent
python3 scripts/voice.py   # lay out voice/l1-l7.wav + word timings for the captions
npm run bundle
rm -rf out/frames && mkdir -p out
node render.mjs video out/frames 0 281 1440 > out/r0.log 2>&1 &
node render.mjs video out/frames 281 562 1440 > out/r1.log 2>&1 &
node render.mjs video out/frames 562 841 1440 > out/r2.log 2>&1 &
wait
python3 scripts/audio.py out/mix.wav
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.jpg -i out/mix.wav \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart \
  -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -shortest out/crying_in_space_3d_captions.mp4
echo "out/crying_in_space_3d_captions.mp4"
