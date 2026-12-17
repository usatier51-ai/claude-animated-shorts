#!/usr/bin/env bash
# Build DR. DID YOU KNOW: NINE DAYS (Mohammad Nissar bowls Holmes and Sutcliffe, Lord's, 25 June 1932): bundle, render the frames at 1440x2560 in headless Chromium,
# mix sound under the ElevenLabs narration (voice/brian.mp3, voice Brian), mux.
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"   # the pre-installed Playwright
NF=1784
npm install --silent
npm run bundle
mkdir -p out
./render_all.sh            # three parallel Chromium renderers; resumes where a crashed one stopped
python3 scripts/audio.py out/mix.wav
# two passes at a fixed bitrate: the packed stands come out at ~180 MB at crf 24, so this keeps it under 100 MB
V="-c:v libx264 -preset slow -b:v 9300k -maxrate 14M -bufsize 20M -pix_fmt yuv420p"
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.jpg $V -pass 1 -passlogfile out/x264pass -an -f null /dev/null
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%05d.jpg -i out/mix.wav $V -pass 2 -passlogfile out/x264pass -movflags +faststart \
  -af "acompressor=threshold=-22dB:ratio=4:attack=5:release=150:makeup=5,loudnorm=I=-14:TP=-1.5:LRA=2" -c:a aac -b:a 192k -ar 48000 -shortest out/nissar.mp4
rm -f out/x264pass*
echo "out/nissar.mp4"
