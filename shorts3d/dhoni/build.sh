#!/usr/bin/env bash
# Build DR. DID YOU KNOW: THE FINAL WITH TWO TOSSES (MS Dhoni, World Cup final, Mumbai, 2 April 2011): bundle, render the frames at 1440x2560 in headless Chromium,
# mix sound under the ElevenLabs narration (voice/brian.mp3, voice Brian), mux.
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"   # the pre-installed Playwright
NF=2301
npm install --silent
npm run bundle
mkdir -p out
./render_all.sh            # three parallel Chromium renderers; resumes where a crashed one stopped
python3 scripts/audio.py out/mix.wav
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.jpg -i out/mix.wav \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -af "acompressor=threshold=-22dB:ratio=4:attack=5:release=150:makeup=5,loudnorm=I=-14:TP=-1.5:LRA=2" -c:a aac -b:a 192k -ar 48000 -shortest out/dhoni.mp4
echo "out/dhoni.mp4"
