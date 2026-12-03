# CRYING IN SPACE — 29 s stickman explainer

Chris Hadfield's tears demonstration on the ISS: he couldn't cry on command, so he
poured drinking water into his eye to show what tears do without gravity. They don't
fall; they stay on the eye as a ball that grows until it crosses the nose into the
other eye, spreads over the cheek, or evaporates. His verdict (from his tweet):
"they stick as a liquid ball... they sting a bit."

- `out/crying_in_space.mp4` — 1080x1920, 30 fps, 29.3 s, voice + music + SFX, -14 LUFS
- `script.txt` — the narration, one line per voice clip
- `voice/` — Piper TTS clips (voice `en-us-lessac-medium`, length_scale 0.88) and the laid-out track
- `timing.py` — trims and places the clips, times the captions (snapped to the pauses in the voice)
- `tears.py` — pycairo renderer (shares helpers with `../the_line/render.py`)
- `tears_audio.py` — music box score ducked under the voice + water SFX
- `build.sh` — everything after the voice clips

To re-voice: `pip install piper-tts`, download `voice-en-us-lessac-medium.tar.gz` from the
rhasspy/piper GitHub releases (v0.0.2), then for each line of script.txt:
`echo "<line>" | piper -m en-us-lessac-medium.onnx --length_scale 0.88 -f voice/lN.wav`.
