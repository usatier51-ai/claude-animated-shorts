#!/usr/bin/env bash
# Render THE LINE: picture + synthesized sound -> out/the_line.mp4
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
python3 audio.py out/the_line.wav
python3 render.py --video out/picture.mp4
ffmpeg -y -loglevel error -i out/picture.mp4 -i out/the_line.wav \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest out/the_line.mp4
rm out/picture.mp4
echo "done: out/the_line.mp4"
