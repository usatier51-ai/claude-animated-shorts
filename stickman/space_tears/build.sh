#!/usr/bin/env bash
# CRYING IN SPACE: voice (Piper TTS, already in voice/) -> layout -> sound -> picture -> mp4
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
python3 timing.py
python3 tears_audio.py out/mix.wav
python3 tears.py --video out/picture.mp4
ffmpeg -y -loglevel error -i out/picture.mp4 -i out/mix.wav -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 44100 -c:a aac -b:a 192k \
  -movflags +faststart -shortest out/crying_in_space.mp4
rm out/picture.mp4 out/mix.wav
echo "done: out/crying_in_space.mp4"
