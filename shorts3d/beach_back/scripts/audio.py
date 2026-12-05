"""Sound for DR. DID YOU KNOW: THE BEACH THAT CAME BACK TO LIFE: the sea on Versova Beach all the way through (surf,
wind, gulls), a city hum behind the dirty beach, volunteers' chatter as the crowd grows, a calm evening shore for the
turtles; a light plucked score in G that brightens as the beach is cleared and turns tender at the end; SFX on the story
beats (times from voice/words.json, the same word times the picture uses), and the ElevenLabs narration (voice Brian)
on top with ducking. Prints voice-over-bed levels per section (target: bed 10+ dB under).

    python scripts/audio.py out/mix.wav        # needs voice/brian.mp3
"""
import json
import os
import subprocess
import sys
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(PROJ, "..", "..", "stickman", "the_line"))
import numpy as np  # noqa: E402
from audio import pluck, bell, bandnoise, sweepnoise, sine, env, midi, SR  # noqa: E402

VOFF = 0.5
WS = json.load(open(os.path.join(PROJ, "voice", "words.json")))["words"]
norm = lambda s: "".join(c for c in s.lower() if c.isalnum() or c in "'-")  # noqa: E731


def P(phrase, nth=0):
    q = [norm(x) for x in phrase.split()]
    seen = 0
    for i in range(len(WS) - len(q) + 1):
        if all(norm(WS[i + k]["w"]) == x for k, x in enumerate(q)):
            if seen == nth:
                return WS[i]["start"] + VOFF
            seen += 1
    raise KeyError(phrase)


VEND = WS[-1]["end"] + VOFF
DUR = VEND + 2.4
N = int(DUR * SR) + SR
T = {k: P(v, n) for k, (v, n) in dict(
    dirty=("dirty", 0), sand=("sand?", 0), in15=("In 2015,", 0), afroz=("Afroz", 0), lawyer=("lawyer", 0), looked=("looked", 0),
    versova=("Versova", 0), decided=("decided", 0), started=("He started", 0), neighbour=("neighbour.", 0), every=("Every weekend,", 0),
    thousands=("thousands.", 0), they=("They removed", 0), millions=("millions", 0), garbage=("garbage.", 0), un=("The UN", 0),
    champion=("Champion", 0), andThen=("And then,", 0), olive=("olive", 0), hatched=("hatched", 0), first=("first", 0),
    nature=("Nature", 0), home=("home.", 0), follow=("Follow for", 0)).items()}
SETS = [(0, T["started"] - 0.1, "dirty"), (T["started"] - 0.1, T["every"] - 0.1, "clean"), (T["every"] - 0.1, T["un"] - 0.1, "crowd"),
        (T["un"] - 0.1, T["andThen"] - 0.1, "award"), (T["andThen"] - 0.1, DUR + 1, "dusk")]
rng = np.random.default_rng(7)
class Track:
    def __init__(self):
        self.x = np.zeros(N)

    def add(self, t, y, g=1.0):
        i = int(t * SR)
        if i < 0:
            y, i = y[-i:], 0
        j = min(N, i + len(y))
        if j > i:
            self.x[i:j] += g * y[: j - i]


def curve(points):
    ts = np.arange(N) / SR
    return np.interp(ts, [p[0] for p in points], [p[1] for p in points])


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


def mask(name):
    ts = np.arange(0, N / SR, 0.01)
    m = np.array([1.0 if any(a <= t < b and s == name for a, b, s in SETS) else 0.0 for t in ts])
    m = np.convolve(m, np.ones(6) / 6, "same")  # 60 ms crossfades at the cuts
    return np.interp(np.arange(N) / SR, ts, m)


def S(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[: len(p)] += p
    return out


# ------------------------------------------------------------------ rooms
def chirp(rr):
    d = 0.05 + rr.random() * 0.06
    f0 = 2600 + rr.random() * 1600
    return sine(d, f0, f0 * (1.15 + rr.random() * 0.3)) * env(d, 0.004, d * 0.8)


def gull(d=0.5):
    ts = np.arange(int(d * SR)) / SR
    f = 1500 - 500 * ts / d + 120 * np.sin(2 * np.pi * 7 * ts)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return lowpass(sum(np.sin(ph * h) / h for h in range(1, 5)), 3500) * env(d, 0.03, d * 0.6)


def ambience():
    ts = np.arange(N) / SR
    # the surf: each wave a slow swell of noise, breaking and hissing up the sand
    surf = np.zeros(N)
    per = 1 / 0.32
    for k in range(int(DUR / per) + 2):
        t0 = k * per - 0.5
        i = int(max(0, t0) * SR)
        d = 2.6
        y = lowpass(bandnoise(d, 80, 5000), 2500) * env(d, 0.9, 1.6) * 0.5
        surf[i:i + len(y)] += y[: max(0, min(len(y), N - i))]
    wind = bandnoise(N / SR, 150, 1500) * 0.06 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * ts))
    gulls = Track()
    t = 0.6
    while t < DUR:
        gulls.add(t, gull(0.35 + rng.random() * 0.3), 0.05)
        if rng.random() < 0.5:
            gulls.add(t + 0.25, gull(0.3), 0.04)
        t += 1.6 + rng.random() * 2.5
    sea = surf * 0.5 + wind + gulls.x
    city = lowpass(bandnoise(N / SR, 40, 600), 250) * 0.08 + bandnoise(N / SR, 300, 2000) * 0.012
    chat = Track()
    t = T["every"]
    while t < T["un"]:
        dens = 1 if t < T["thousands"] else 4
        for _ in range(dens):
            d = 0.15 + rng.random() * 0.25
            f = 140 + rng.random() * 200
            chat.add(t + rng.random() * 0.3, lowpass(sine(d, f, f * (0.9 + rng.random() * 0.3)) + bandnoise(d, 300, 2500) * 0.4, 1800) * env(d, 0.02, d * 0.6), 0.02)
        t += 0.12
    calm = surf * 0.32 + wind * 0.5
    birds = Track()
    t = T["andThen"]
    while t < DUR:
        birds.add(t, chirp(rng), 0.04)
        t += 0.9 + rng.random() * 1.2
    return (sea * (mask("dirty") + mask("clean") + mask("crowd") + mask("award")) + city * mask("dirty") + chat.x * mask("crowd")
            + (calm + birds.x) * mask("dusk"))


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 108
    prog = [[55, 59, 62, 67], [50, 54, 57, 62], [52, 55, 59, 64], [48, 52, 55, 60]]    # G: I V vi IV
    t, i = 0.35, 0
    while t < DUR - 1.8:
        soft = t < T["started"] - 0.1
        ch = prog[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + (12 if i % 16 >= 8 and not soft else 0)
        tr.add(t, pluck(midi(note), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.05 if soft else 0.08)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 24)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.06)
        if i % 2 == 0 and not soft and t < T["andThen"]:
            tr.add(t, bandnoise(0.06, 5000, 10000) * env(0.06, 0.002, 0.04), 0.035 if i % 4 else 0.05)
        if i % 4 == 0 and not soft and t < T["andThen"]:
            tr.add(t, sine(0.18, 110, 45) * env(0.18, 0.002, 0.12), 0.1)
        t += beat / 2
        i += 1
    for k, m in enumerate([74, 79, 83, 86]):
        tr.add(T["champion"] + k * 0.15, bell(midi(m), 2.6), 0.05)
        tr.add(T["nature"] + k * 0.22, bell(midi(m - 2), 3.0), 0.05)
    return tr.x * 0.5


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, 0.08)


def boing(d=0.45):
    return sine(d, 180, 620, vib=0.08, vib_rate=14) * env(d, 0.004, 0.3)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.2)


def ding(f=1320, d=1.2):
    return bell(f, d)


def flick(d=0.05):
    return bandnoise(d, 1500, 7000) * env(d, 0.002, 0.03)


def splash(d=0.35):
    return S(bandnoise(d, 300, 3500) * env(d, 0.005, 0.18), lowpass(bandnoise(d, 40, 400), 200) * env(d, 0.004, 0.12) * 0.6)


def crinkle(d=0.25):
    clicks = np.zeros(int(d * SR))
    for _ in range(26):
        i = rng.integers(0, len(clicks) - 200)
        clicks[i:i + 200] += bandnoise(200 / SR, 2500, 9000)[:200] * env(200 / SR, 0.0005, 0.002) * rng.random()
    return clicks


def crinkle(d=0.25):
    clicks = np.zeros(int(d * SR))
    for _ in range(26):
        i = rng.integers(0, len(clicks) - 200)
        clicks[i:i + 200] += bandnoise(200 / SR, 2500, 9000)[:200] * env(200 / SR, 0.0005, 0.002) * rng.random()
    return clicks


def sackthud(d=0.3):
    return S(lowpass(bandnoise(d, 40, 600), 250) * env(d, 0.003, 0.15) * 2, crinkle(0.2) * 0.5)


def sniff(d=0.25):
    return bandnoise(d, 1500, 6000) * env(d, 0.06, 0.12) * 0.7


def sfx():
    tr = Track()
    tr.add(0.3, crinkle(0.5), 0.35)                                                          # the Dr. in the plastic
    tr.add(T["dirty"], S(sine(0.5, 330, 140) * env(0.5, 0.01, 0.4)), 0.16)                 # eww
    tr.add(T["in15"] - 0.15, whoosh(0.6, 300, 2400), 0.22)                                  # up over the sea
    tr.add(T["lawyer"] - 0.12, whoosh(0.35, 2400, 400), 0.2)
    tr.add(T["afroz"], pop(520), 0.25)
    tr.add(T["looked"] + 0.1, sine(0.4, 700, 300) * env(0.4, 0.01, 0.3), 0.12)            # his shock
    tr.add(T["decided"] - 0.12, whoosh(0.4, 400, 2000), 0.18)
    tr.add(T["decided"] + 0.4, thud(0.3, 200), 0.3)                                        # decided
    for k in range(int((T["every"] - T["started"]) / 0.75)):                               # bottles into the sack
        tr.add(T["started"] + 0.3 + k * 0.75, S(crinkle(0.15), pop(900 + 60 * (k % 3), 0.06) * 0.6), 0.22)
    for k in range(6):                                                                      # the first volunteers arrive
        tr.add(T["every"] + 0.15 + k * 0.32, pop(560 + 50 * k), 0.18)
    tr.add(T["thousands"] - 0.2, sweepnoise(1.0, 300, 3000, 0.3) * np.hanning(int(1.0 * SR)), 0.14)
    for k in range(16):                                                                      # the crowd pops in
        tr.add(T["thousands"] - 0.1 + k * 0.06, pop(700 + 40 * (k % 6), 0.06), 0.07)
    tr.add(T["they"] - 0.12, whoosh(0.4, 2400, 400), 0.2)
    for k in range(14):                                                                      # the sacks pile up
        tr.add(T["they"] + 0.1 + k * 0.17, sackthud(), 0.16)
    tr.add(T["un"] - 0.12, whoosh(0.35, 400, 2400), 0.2)
    tr.add(T["champion"] - 0.3, sweepnoise(0.5, 400, 4000, 0.3) * np.hanning(int(0.5 * SR)), 0.14)
    tr.add(T["champion"] + 0.1, S(ding(1568, 1.4), ding(2093, 1.4) * 0.6), 0.16)            # the award
    tr.add(T["andThen"] - 0.12, whoosh(0.6, 2000, 300), 0.18)                              # to the evening
    for k in range(18):                                                                      # little ones digging out
        tr.add(T["andThen"] + 0.2 + k * 0.3, bandnoise(0.12, 600, 3500) * env(0.12, 0.01, 0.08), 0.06)
    tr.add(T["hatched"], pop(1200, 0.08), 0.15)
    tr.add(T["nature"] - 0.12, whoosh(0.4, 400, 2000), 0.18)
    tr.add(T["nature"] + 0.6, sniff(), 0.18)                                                 # the Dr. sniffs back a tear
    tr.add(T["follow"], pop(1000, 0.1), 0.15)
    return tr.x * 0.6


def voice():
    mp3 = os.path.join(PROJ, "voice", "brian.mp3")
    if not os.path.exists(mp3):
        print("  (no voice/brian.mp3 yet: mixing without the narration)")
        return np.zeros(N)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    out = np.zeros(N)
    i = int(VOFF * SR)
    j = min(N, i + len(x))
    out[i:j] = x[: j - i]
    return out


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def main(path):
    v = voice()
    fx = sfx()
    bed = ambience() * 0.22 + music()
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    under = bed * duck + fx * (0.6 + 0.4 * duck)
    mono = under + v
    for a, b, s in SETS:   # voice over bed, where he speaks
        i, j = int(a * SR), int(min(b, VEND) * SR)
        if j - i > SR // 2:
            print(f"  {a:5.1f}-{min(b, VEND):5.1f} {s:7s} voice {db(v[i:j]):6.1f} dB  bed {db(under[i:j]):6.1f} dB  ->  {db(v[i:j]) - db(under[i:j]):5.1f} dB")
    amb2 = np.roll(bed, int(0.011 * SR)) * duck
    L = mono
    R = mono - bed * duck * 0.25 + amb2 * 0.25
    ts = np.arange(N) / SR
    fade = np.clip((DUR - ts) / 1.2, 0, 1)
    st = np.stack([L * fade, R * fade], 1)[: int(DUR * SR)]
    st /= np.abs(st).max() / 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print(path, f"{DUR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "mix.wav")
