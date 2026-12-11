#!/usr/bin/env bash
# Build DR. DID YOU KNOW: THE CHICKEN THAT LIVED WITHOUT A HEAD: textures, 1943 Blender (Eevee) frames at 576x1024,
# sound under the ElevenLabs narration (voice/brian.mp3, voice Brian), then captions/pills drawn at 1440x2560 and mux.
#   BPY=/path/to/python-with-bpy ./build.sh       (pip install bpy; headless Eevee needs Mesa EGL: libegl1 libegl-mesa0)
set -euo pipefail
cd "$(dirname "$0")"
BPY=${BPY:-python3}
python3 scripts/tex.py
mkdir -p out/frames
(cd scripts/blender && TAA=4 "$BPY" render.py ../../out/frames 0 1942 2 576 1024)
python3 scripts/audio.py out/mix.wav
python3 scripts/overlay.py | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1440x2560 -framerate 30 -i - -i out/mix.wav \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -af "acompressor=threshold=-22dB:ratio=4:attack=5:release=150:makeup=5,loudnorm=I=-14:TP=-1.5:LRA=2" -c:a aac -b:a 192k -ar 48000 -shortest out/mike.mp4
echo "out/mike.mp4"
