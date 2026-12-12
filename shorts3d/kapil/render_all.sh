#!/usr/bin/env bash
# Render every frame at 1440x2560 in three parallel Chromium processes; each chunk is retried until complete.
set -uo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"
NF=${NF:-2269}; W=${W:-1440}; OUT=${OUT:-out/frames}
mkdir -p "$OUT"
chunk() { local a=$1 b=$2 i=$3
  for try in 1 2 3 4 5 6; do
    node render.mjs video "$OUT" "$a" "$b" "$W" >> "out/r$i.log" 2>&1
    local miss=0; for ((f=a; f<b; f++)); do [ -s "$OUT/$(printf 'f%05d.jpg' $f)" ] || { miss=1; break; }; done
    [ $miss = 0 ] && return 0
    echo "chunk $i retry $try" >> "out/r$i.log"
  done; return 1; }
A=$(( NF / 3 )); B=$(( 2 * NF / 3 ))
chunk 0 $A 0 & chunk $A $B 1 & chunk $B $NF 2 &
wait
ls "$OUT" | wc -l
