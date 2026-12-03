"""Sound for the 3D CRYING IN SPACE: the same score and SFX as the 2D short (stickman/space_tears/tears_audio.py),
keyed to the same layout.json, with the camera kicks and flashes given their own whooshes.

    python scripts/audio.py out/mix.wav
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..", "..")
sys.path.insert(0, os.path.join(ROOT, "stickman", "space_tears"))
sys.path.insert(0, os.path.join(ROOT, "stickman", "the_line"))
import numpy as np  # noqa: E402
import tears_audio as A  # noqa: E402
from audio import sweepnoise, SR  # noqa: E402


def use_our_voice():
    """point tears_audio at this project's layout and voice (the new voice timing)"""
    import json
    import wave
    A.LAY = json.load(open(os.path.join(HERE, "..", "src", "layout.json")))
    A.DUR = A.LAY["duration"]
    A.N = int(A.DUR * SR)

    def voice():
        with wave.open(os.path.join(HERE, "..", "audio", "voice.wav")) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
        out = np.zeros(A.N + SR * 3)
        out[: len(x)] = x
        return out
    A.voice = voice


def main(path):
    use_our_voice()
    base_sfx = A.sfx

    def sfx():
        x = base_sfx()
        tr = A.Track()
        tr.x[: len(x)] += x[: len(tr.x)]
        # whooshes into the cuts (exterior -> cabin, pull-back -> close-up, cabin -> exterior)
        for t in (A.C(1, 1) - 0.11, A.L(3) - 0.06, A.L(7, "t1") + 0.54):
            d = 0.5
            tr.add(t - 0.35, sweepnoise(d, 300, 2400, 0.3) * np.hanning(int(d * SR)), 0.18)
        return tr.x

    A.sfx = sfx
    A.main(path)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "mix.wav")
