"""Sound for CRYING IN SPACE: voice + a soft music box score (ducked under
the voice) + synthesized water SFX, all keyed to layout.json.

    python tears_audio.py out/mix.wav
"""
import json
import math
import os
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "the_line"))
from audio import pluck, bell, bandnoise, sweepnoise, sine, env, midi, t_axis, SR  # noqa: E402

LAY = json.load(open(os.path.join(HERE, "layout.json")))
DUR = LAY["duration"]
N = int(DUR * SR)


def C(line, i):
    return LAY["lines"][line - 1]["chunks"][i]["t"]


def L(line, k="t0"):
    return LAY["lines"][line - 1][k]


class Track:
    def __init__(self):
        self.x = np.zeros(N + SR * 3)

    def add(self, t, y, g=1.0):
        i = max(0, int(t * SR))
        j = min(len(self.x), i + len(y))
        self.x[i:j] += g * y[: j - i]


def bloop(f0=500, f1=1100, d=0.12):
    return sine(d, f0, f1) * env(d, 0.003, d, 3)


def sfx():
    tr = Track()
    # a tear forms
    tr.add(C(1, 1) + 0.3, bloop(700, 1300, 0.1), 0.25)
    # straining: a little grunt-wobble
    tr.add(L(3) + 0.1, sine(0.6, 160, 140, vib=0.06, vib_rate=14) * env(0.6, 0.05, 0.6, 1.5), 0.15)
    # pouch slides in
    tr.add(C(3, 2) - 0.05, sweepnoise(0.35, 600, 1800) * np.hanning(int(0.35 * SR)), 0.12)
    # squeezes: squish + droplets landing on the eye
    for s0 in (C(3, 3), C(3, 3) + 0.38, C(5, 0) + 0.1, C(5, 2) - 0.12, C(5, 3) - 0.12):
        tr.add(s0, bandnoise(0.18, 300, 2500) * env(0.18, 0.01, 0.18, 3), 0.18)
        for k in range(3):
            tr.add(s0 + 0.32 + 0.07 * k, bloop(500 + 120 * k, 1100 + 150 * k, 0.09), 0.2)
    # gravity arrow, the red X stamp
    tr.add(C(4, 0), sine(0.4, 900, 250) * env(0.4, 0.01, 0.4, 2), 0.1)
    tr.add(C(4, 2), bandnoise(0.07, 100, 2000) * env(0.07, 0.001, 0.03), 0.45)
    tr.add(C(4, 2), sine(0.15, 140, 80) * env(0.15, 0.001, 0.06), 0.5)
    # the wobble: jelly boing
    tr.add(C(4, 4), sine(0.8, 220, 260, vib=0.09, vib_rate=8) * env(0.8, 0.01, 0.8, 2.5), 0.22)
    # bigger, BIGGER: inflating bloops
    tr.add(C(5, 2), bloop(300, 600, 0.3), 0.35)
    tr.add(C(5, 3), bloop(200, 500, 0.45), 0.45)
    # crosses the nose: a slurpy slide
    tr.add(C(6, 0) + 0.1, sweepnoise(1.0, 400, 1400, 0.2) * np.hanning(int(1.0 * SR)), 0.2)
    tr.add(C(6, 2), bloop(400, 800, 0.15), 0.3)
    # rewinds between the outcomes
    for tt in (C(6, 3), C(6, 5)):
        tr.add(tt - 0.04, sweepnoise(0.22, 3000, 500) * np.hanning(int(0.22 * SR)), 0.3)
    # spreads over the cheek: dribble
    tr.add(C(6, 3) + 0.2, sweepnoise(0.9, 1200, 300, 0.2) * np.hanning(int(0.9 * SR)), 0.18)
    # evaporates: fizz
    d = 1.1
    tr.add(C(6, 5) + 0.1, bandnoise(d, 4000, 11000) * np.linspace(1, 0, int(d * SR)) ** 1.5, 0.12)
    # sting: zing
    tr.add(C(7, 4), sine(0.5, 1800, 2600) * env(0.5, 0.002, 0.5, 4), 0.12)
    tr.add(C(7, 4), bandnoise(0.12, 3000, 9000) * env(0.12, 0.001, 0.05), 0.15)
    # title chime
    te = L(7, "t1") + 0.5
    for k, m in enumerate((72, 76, 79, 84)):
        tr.add(te + k * 0.09, bell(midi(m), 1.6), 0.07)
    return tr.x


def music():
    """Music box in A minor -> C, 96 BPM, plucks + a few bells."""
    tr = Track()
    beat = 60 / 96
    prog = [(57, (69, 72, 76)), (53, (69, 72, 77)), (48, (67, 72, 76)), (55, (67, 71, 74))]
    t, b = 0.15, 0
    end = L(7, "t1") + 0.4
    while t < end:
        root, ch = prog[(b // 4) % 4]
        k = b % 4
        if k == 0:
            tr.add(t, pluck(midi(root - 12), 1.6, 0.3, 0.996), 0.22)
        tr.add(t, pluck(midi(ch[k % 3]), 0.9, 0.6, 0.995), 0.10)
        tr.add(t + beat / 2, pluck(midi(ch[(k + 1) % 3] + 12), 0.7, 0.7, 0.994), 0.06)
        b += 1
        t += beat
    te = L(7, "t1") + 0.5
    for k, m in enumerate((48, 55, 60, 64, 67)):
        tr.add(te + k * 0.04, pluck(midi(m), 2.6, 0.5, 0.997), 0.14)
    return tr.x


def voice():
    with wave.open(os.path.join(HERE, "voice", "voice.wav")) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    out = np.zeros(N + SR * 3)
    out[: len(x)] = x
    return out


def main(path):
    v, m, s = voice(), music(), sfx()
    # duck the music under the voice
    k = int(0.05 * SR)
    e = np.sqrt(np.convolve(v ** 2, np.ones(k) / k, "same"))
    duck = 1 - 0.55 * np.clip(e / 0.05, 0, 1)
    duck = np.convolve(duck, np.ones(k * 4) / (k * 4), "same")
    mix = v * 1.0 + m * duck * 0.9 + s
    mix = mix[:N]
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)
    mix *= 10 ** (-1 / 20) / (np.abs(mix).max() + 1e-9)
    f = int(0.45 * SR)
    mix[-f:] *= np.linspace(1, 0, f)
    pcm = (np.stack([mix, mix], 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "mix.wav")
