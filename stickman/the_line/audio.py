"""Synthesize the soundtrack for THE LINE (no samples, numpy only).

    python audio.py out/the_line.wav
"""
import math
import sys
import wave

import numpy as np

import anim as A

SR = 44100
N = int(A.DURATION * SR)
rng = np.random.default_rng(3)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def env(dur, a=0.005, d=None, curve=4.0):
    t = t_axis(dur)
    e = np.minimum(1.0, t / max(a, 1e-4))
    if d is None:
        d = dur
    e *= np.exp(-curve * t / d)
    return e


def bandnoise(dur, lo, hi):
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n)
    return y / (np.abs(y).max() + 1e-9)


def sweepnoise(dur, f0, f1, q=0.25):
    """Noise through a moving band, done in short overlapping chunks."""
    n = int(dur * SR)
    out = np.zeros(n)
    hop = 512
    win = np.hanning(hop * 2)
    for i in range(0, n, hop):
        u = i / max(n - 1, 1)
        fc = f0 * (f1 / f0) ** u
        seg = bandnoise(hop * 2 / SR, fc * (1 - q), fc * (1 + q)) * win
        j = min(n, i + hop * 2)
        out[i:j] += seg[: j - i]
    return out / (np.abs(out).max() + 1e-9)


def sine(dur, f0, f1=None, vib=0.0, vib_rate=6.0):
    t = t_axis(dur)
    f1 = f0 if f1 is None else f1
    f = f0 * (f1 / f0) ** (t / dur) * (1 + vib * np.sin(2 * np.pi * vib_rate * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def pluck(freq, dur, bright=0.5, decay=0.996):
    """Karplus-Strong, vectorised one period at a time."""
    n = int(dur * SR)
    P = max(2, int(SR / freq))
    out = np.zeros(n + P)
    burst = rng.uniform(-1, 1, P)
    # soften the excitation for a rounder tone
    for _ in range(int((1 - bright) * 4)):
        burst = 0.5 * (burst + np.roll(burst, 1))
    out[:P] = burst
    k = P
    while k < n + P:
        prev = out[k - P:k]
        blk = decay * 0.5 * (prev + np.roll(prev, -1))
        m = min(P, n + P - k)
        out[k:k + m] = blk[:m]
        k += P
    y = out[P:P + n]
    y *= np.minimum(1, np.arange(n) / 30)
    return y / (np.abs(y).max() + 1e-9)


def bell(freq, dur=1.2):
    t = t_axis(dur)
    y = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * dcy)
            for r, a, dcy in ((1, 1, 3), (2.76, 0.45, 6), (5.4, 0.25, 10), (8.93, 0.12, 14)))
    return y * np.minimum(1, t / 0.002)


class Track:
    def __init__(self):
        self.x = np.zeros(N + SR * 2)

    def add(self, t, y, gain=1.0):
        i = int(t * SR)
        if i < 0:
            y, i = y[-i:], 0
        j = min(len(self.x), i + len(y))
        self.x[i:j] += gain * y[: j - i]


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ sfx
def foot(surface):
    y = sine(0.09, 140, 80) * env(0.09, 0.002, 0.03)
    y[: int(0.06 * SR)] += bandnoise(0.06, 200, 2500) * env(0.06, 0.001, 0.02) * 0.5
    if surface == "bridge":
        tw = pluck(110 + rng.uniform(-6, 6), 0.5, 0.3, 0.994) * 0.6
        tw[: len(y)] += y
        return tw
    return y


def build_sfx():
    tr = Track()

    # pencil: the line being drawn, then the man
    def scratch(t0, dur, gain=0.35):
        y = bandnoise(dur, 1800, 7000)
        tt = t_axis(dur)
        am = 0.55 + 0.45 * np.sin(2 * np.pi * 11 * tt + 3 * np.sin(2 * np.pi * 1.3 * tt))
        e = np.minimum(1, tt / 0.03) * np.minimum(1, (dur - tt) / 0.08)
        tr.add(t0, y * am * e, gain)

    scratch(0.05, 1.7)
    for i, (a, b) in enumerate(((1.3, 1.6), (1.6, 1.85), (1.85, 2.1), (2.12, 2.36), (2.38, 2.62), (2.64, 2.88))):
        scratch(a, b - a, 0.3)

    # footsteps: wherever the walk phase passes a footfall
    prev = None
    fps = 120
    for f in range(int(A.DURATION * fps)):
        t = f / fps
        S = A.scene(t)
        ph = S["phase"]
        if ph is None:
            prev = None
            continue
        k = math.floor(ph / math.pi + 0.5)
        if prev is not None and k != prev:
            run = A.T_RUN[0] <= t <= A.T_RUN[1]
            tr.add(t, foot(S["surface"]), 0.55 if run else 0.4)
        prev = k

    # "?"
    tr.add(A.T_Q, sine(0.22, 420, 760) * env(0.22, 0.01, 0.2, 2), 0.25)
    # run-up crouch + skid
    tr.add(A.T_WINDMILL[0], sweepnoise(0.35, 3000, 900) * env(0.35, 0.005, 0.35, 2.5), 0.45)
    # windmilling arms
    d = A.T_WINDMILL[1] - A.T_WINDMILL[0]
    tt = t_axis(d)
    wm = bandnoise(d, 300, 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 4.1 * tt)) ** 3
    wm *= np.minimum(1, tt / 0.1) * np.minimum(1, (d - tt) / 0.2)
    tr.add(A.T_WINDMILL[0] + 0.05, wm, 0.4)
    # the pebble: tick, long falling whistle, then a tiny far-away tink
    tr.add(A.T_PEBBLE, bandnoise(0.03, 2000, 8000) * env(0.03, 0.001, 0.01), 0.3)
    tr.add(A.T_PEBBLE + 0.1, sine(1.6, 1400, 380) * np.linspace(0.6, 0.05, int(1.6 * SR)), 0.12)
    tk = bell(2600, 0.6)
    tr.add(14.15, tk, 0.05)
    tr.add(14.35, tk, 0.02)
    # head scratch
    for i in range(6):
        tr.add(A.T_SCRATCH[0] + 0.35 + i * 0.13, bandnoise(0.08, 2500, 7000) * env(0.08, 0.005, 0.05), 0.12)
    # "!" idea ding
    tr.add(A.T_IDEA, bell(1318.5, 1.6), 0.28)
    tr.add(A.T_IDEA + 0.06, bell(1975.5, 1.2), 0.15)
    # turn + crouch rustle
    tr.add(A.T_TURN, sweepnoise(0.2, 600, 1500) * env(0.2, 0.02, 0.2, 2), 0.15)
    # hauling the line in: a zip per pull
    pd = (A.T_PULL[1] - A.T_PULL[0]) / A.PULL_COUNT
    for i in range(A.PULL_COUNT):
        z = sweepnoise(0.28, 900, 3200, 0.15) * env(0.28, 0.02, 0.28, 3)
        tr.add(A.T_PULL[0] + i * pd + 0.05, z, 0.32)
        tr.add(A.T_PULL[0] + i * pd + 0.05 + pd / 2, z, 0.2)
    # pick the coil up, wind up, throw
    tr.add(A.T_PICKUP[0] + 0.2, bandnoise(0.25, 400, 3000) * env(0.25, 0.02, 0.2, 3), 0.18)
    for i in range(2):
        tr.add(A.T_WINDUP[0] + 0.12 + i * 0.32, sweepnoise(0.25, 500, 1400) * np.hanning(int(0.25 * SR)), 0.25)
    tr.add(A.T_THROW[0], sweepnoise(0.6, 1800, 400) * np.hanning(int(0.6 * SR)), 0.45)
    # rope lands on the far side
    tr.add(A.T_THROW[1], bandnoise(0.08, 150, 3000) * env(0.08, 0.001, 0.04), 0.5)
    # pulled taut: the bridge twang + sparkle
    tr.add(A.T_BRIDGE, pluck(98, 2.2, 0.6, 0.997), 0.55)
    tr.add(A.T_BRIDGE, pluck(147, 1.6, 0.6, 0.996), 0.25)
    tr.add(A.T_BRIDGE + 0.02, bell(2637, 0.8), 0.06)
    # testing it with a foot
    for tt_ in (23.0, 23.4):
        tr.add(tt_, pluck(123, 0.8, 0.4, 0.995), 0.35)
    # untie squeak, hop
    tt = t_axis(0.5)
    sq = np.sin(2 * np.pi * np.cumsum(900 + 300 * np.sin(2 * np.pi * 9 * tt)) / SR)
    tr.add(A.T_UNTIE[0] + 0.4, sq * np.hanning(len(tt)) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * tt)), 0.07)
    tr.add(A.T_HOP[0], sine(0.35, 300, 700, 0.03, 18) * env(0.35, 0.01, 0.35, 2), 0.18)
    # lift-off wind
    d = A.T_LIFT[1] - A.T_LIFT[0] + 0.6
    tt = t_axis(d)
    tr.add(A.T_LIFT[0], bandnoise(d, 300, 1500) * np.sin(np.pi * tt / d) ** 2, 0.12)
    # POP
    p = bandnoise(0.12, 300, 9000) * env(0.12, 0.0005, 0.03)
    p += sine(0.12, 180, 60) * env(0.12, 0.001, 0.04)
    tr.add(A.T_POP, p, 0.9)
    tr.add(A.T_POP + 0.11, p * 0.25, 0.9)   # a little slap-back
    # falling whistle
    d = A.T_FALL[1] - A.T_FALL[0] + 0.1
    tr.add(A.T_FALL[0] - 0.05, sine(d, 1900, 450) * np.minimum(1, t_axis(d) / 0.05), 0.2)
    # landing: thud + big boing, then two smaller boings as he bounces
    land = A.T_FALL[1]
    tr.add(land, sine(0.25, 120, 45) * env(0.25, 0.001, 0.1), 0.9)
    tr.add(land, bandnoise(0.1, 100, 2500) * env(0.1, 0.001, 0.04), 0.4)
    boing = sine(0.9, 110, 230, vib=0.12, vib_rate=11) * env(0.9, 0.003, 0.9, 3)
    tr.add(land + 0.01, boing, 0.5)
    tr.add(land, pluck(73, 2.0, 0.7, 0.997), 0.5)
    for i, k in enumerate((math.pi / 7.5, 2 * math.pi / 7.5)):
        tr.add(land + k, sine(0.45, 140, 260, 0.1, 11) * env(0.45, 0.003, 0.45, 3), 0.25 / (i + 1))
        tr.add(land + k, foot("line"), 0.3 / (i + 1))
    # shrug: womp womp
    for i, (f0, t0) in enumerate(((midi(55), A.T_SHRUG[0] + 0.1), (midi(52), A.T_SHRUG[0] + 0.45))):
        d = 0.42 if i else 0.3
        y = sine(d, f0, f0 * (0.94 if i else 1.0), 0.01, 5)
        y = np.tanh(2.0 * y) * env(d, 0.02, d, 1.5)
        tr.add(t0, y, 0.18)
    # title: the underline is a pencil stroke
    scratch(A.T_TITLE + 0.45, 0.55, 0.22)
    return tr.x


# ------------------------------------------------------------------ music
BPM = 112
BEAT = 60 / BPM
CHORDS = [(48, (60, 64, 67)), (45, (57, 60, 64)), (41, (57, 60, 65)), (43, (55, 59, 62))]  # C Am F G
SCALE = [60, 62, 64, 67, 69, 72, 74, 76]


def build_music():
    tr = Track()
    t0 = 2.95
    end = A.T_POP - 0.12
    b = 0
    mrng = np.random.default_rng(11)
    last = 64
    while True:
        t = t0 + b * BEAT
        if t >= end:
            break
        bar = b // 4
        root, chord = CHORDS[bar % 4]
        beat = b % 4
        # sections
        suspense = A.T_WALK[1] <= t < A.T_IDEA
        dreamy = t >= A.T_LIFT[0]
        busy = A.T_PULL[0] <= t < A.T_LIFT[0]
        if not dreamy:
            if beat in (0, 2) or (busy and beat == 3):
                tr.add(t, pluck(midi(root - 12 if beat == 0 else root), 1.2, 0.3, 0.995), 0.33 if not suspense else 0.22)
        if not suspense:
            for e in range(2):
                tt = t + e * BEAT / 2
                note = chord[(beat * 2 + e) % 3] + (12 if dreamy else 0)
                tr.add(tt, pluck(midi(note), 0.8, 0.55, 0.994), 0.10 if not dreamy else 0.12)
            # a simple melody that walks the scale on chord tones
            if (beat in (0, 1, 3) or busy) and not dreamy:
                choices = [m for m in SCALE if abs(m - last) <= 4] or SCALE
                tones = [m for m in choices if m % 12 in [c % 12 for c in chord]]
                last = int(mrng.choice(tones if (beat == 0 and tones) else choices))
                tr.add(t, pluck(midi(last + 12), 0.9, 0.7, 0.995), 0.13)
        else:
            # tiptoe: a single high note on beat 1 and a muted tick on the off-beats
            if beat == 0:
                tr.add(t, pluck(midi(chord[2] + 12), 0.9, 0.6, 0.993), 0.1)
            tr.add(t + BEAT / 2, bandnoise(0.03, 3000, 9000) * env(0.03, 0.001, 0.01), 0.04)
        if dreamy:
            tr.add(t, bell(midi(chord[beat % 3] + 24), 1.4), 0.04)
        b += 1
    # ending: a gentle strum of C with a glockenspiel on top as the title lands
    te = A.T_TITLE + 0.4
    for i, m in enumerate((48, 55, 60, 64, 67, 72)):
        tr.add(te + i * 0.035, pluck(midi(m), 2.5, 0.5, 0.997), 0.16)
    tr.add(te + 0.25, bell(midi(84), 2.2), 0.08)
    tr.add(te + 0.55, bell(midi(91), 2.0), 0.05)
    return tr.x


def main(path):
    sfx = build_sfx()
    music = build_music()
    mix = sfx + 0.85 * music
    mix = mix[:N]
    # soft limiter + normalise to -1 dBFS
    mix = np.tanh(mix * 1.3) / np.tanh(1.3)
    mix *= 10 ** (-1 / 20) / (np.abs(mix).max() + 1e-9)
    fade = np.ones(N)
    k = int(0.5 * SR)
    fade[-k:] = np.linspace(1, 0, k)
    mix *= fade
    # slight stereo: music a touch wider via a few ms of delay
    d = int(0.006 * SR)
    left = mix
    right = np.concatenate([mix[:d], (mix[d:] * 0.92 + mix[:-d] * 0.08)])
    st = np.stack([left, right], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "the_line.wav")
