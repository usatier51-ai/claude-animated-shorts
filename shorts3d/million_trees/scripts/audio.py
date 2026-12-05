"""Sound for DR. DID YOU KNOW: THE WOMAN WHO PLANTED 50 MILLION TREES: hot dry wind and insects over cracked land,
the dry stream valley (wind, a few birds, footsteps, trees falling), a busy tree nursery (birds, digging, water), the
map (soft air), and the highlands turned green (birdsong, a breeze in the leaves); a light plucked score in G that
blooms as the land turns green; SFX on the story beats (times from voice/words.json, the same word times the picture
uses), and the ElevenLabs narration (voice Brian) on top with ducking. Prints voice-over-bed levels per section
(target: bed 10+ dB under).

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
    trees=("trees?", 0), in70=("In the 1970s,", 0), wangari=("Wangari", 0), saw=("saw", 0), forests=("forests", 0), women=("women walking", 0),
    in77=("In 1977,", 0), green=("Green Belt", 0), paid=("paid", 0), plant=("plant trees", 0), inown=("in their own", 0), in04=("In 2004,", 0),
    y04=("2004,", 0), first=("first", 0), nobel=("Nobel", 0), her=("Her advice?", 0), start=("Start small.", 0), plantOne=("Plant one", 0),
    tree=("tree.", 0), another=("another.", 0), follow=("Follow for", 0)).items()}
SETS = [(0, T["in70"] - 0.1, "dry"), (T["in70"] - 0.1, T["in77"] - 0.1, "stream"), (T["in77"] - 0.1, T["inown"] - 0.1, "nursery"),
        (T["inown"] - 0.1, T["in04"] - 0.1, "map"), (T["in04"] - 0.1, T["nobel"] - 0.6, "dry"), (T["nobel"] - 0.6, DUR + 1, "lush")]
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
    hot = bandnoise(N / SR, 200, 1200) * 0.07 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * ts))
    insects = bandnoise(N / SR, 4500, 7000) * 0.02 * (0.6 + 0.4 * (np.sin(2 * np.pi * 9 * ts) > 0))
    dry = hot + insects
    birds = Track()
    t = 0.4
    while t < DUR:
        birds.add(t, chirp(rng), 0.045)
        if rng.random() < 0.5:
            birds.add(t + 0.12, chirp(rng), 0.035)
        t += 0.5 + rng.random() * 0.8
    few = Track()
    t = 0.8
    while t < DUR:
        few.add(t, chirp(rng), 0.03)
        t += 1.6 + rng.random() * 1.5
    steps = Track()
    t = T["in70"]
    while t < T["in77"]:
        steps.add(t, lowpass(bandnoise(0.08, 200, 3000), 1500) * env(0.08, 0.003, 0.05), 0.05)
        t += 0.3
    stream = hot * 0.8 + few.x + steps.x
    leaves = lowpass(bandnoise(N / SR, 800, 7000), 5000) * 0.05 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * ts) ** 2)
    nursery = leaves * 0.6 + birds.x * 0.7
    lush = leaves + birds.x
    air = lowpass(bandnoise(N / SR, 100, 1200), 600) * 0.05
    return dry * mask("dry") + stream * mask("stream") + nursery * mask("nursery") + air * mask("map") + lush * mask("lush")


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 108
    prog = [[55, 59, 62, 67], [50, 54, 57, 62], [52, 55, 59, 64], [48, 52, 55, 60]]    # G: I V vi IV
    t, i = 0.35, 0
    while t < DUR - 1.8:
        soft = t < T["in04"] - 0.1
        ch = prog[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + (12 if i % 16 >= 8 and not soft else 0)
        tr.add(t, pluck(midi(note), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.05 if soft else 0.08)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 24)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.06)
        if i % 2 == 0 and not soft and t < T["her"]:
            tr.add(t, bandnoise(0.06, 5000, 10000) * env(0.06, 0.002, 0.04), 0.035 if i % 4 else 0.05)
        if i % 4 == 0 and not soft and t < T["her"]:
            tr.add(t, sine(0.18, 110, 45) * env(0.18, 0.002, 0.12), 0.1)
        t += beat / 2
        i += 1
    for k, m in enumerate([74, 79, 83, 86]):
        tr.add(T["nobel"] + k * 0.15, bell(midi(m), 2.6), 0.05)
        tr.add(T["plantOne"] + k * 0.22, bell(midi(m - 2), 3.0), 0.05)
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


def creak_fall(d=0.9):
    """a tree going over: a creak, a swish, a soft thump"""
    ts = np.arange(int(d * SR)) / SR
    creak = lowpass(np.sin(2 * np.pi * (180 + 60 * np.sin(2 * np.pi * 7 * ts)) * ts) * (ts < 0.35) * env(d, 0.02, 0.3), 1200)
    swish = bandnoise(d, 500, 4000) * np.clip((ts - 0.25) / 0.4, 0, 1) * (ts < 0.7) * 0.4
    thump = np.zeros(len(ts)); i = int(0.7 * SR); y = thud(0.2, 150); thump[i:i + len(y)] += y[: len(ts) - i]
    return S(creak * 0.5, swish, thump)


def dig(d=0.18):
    return S(lowpass(bandnoise(d, 100, 2500), 1200) * env(d, 0.005, 0.1), thud(0.12, 250) * 0.5)


def sfx():
    tr = Track()
    tr.add(0.3, S(sine(0.4, 300, 200) * env(0.4, 0.01, 0.3)) * 0.4, 0.1)
    for k in range(14):                                                                        # shoots burst out of the clods
        tr.add(T["trees"] - 0.1 + k * 0.035, pop(700 + 40 * (k % 6), 0.07), 0.09)
    tr.add(T["in70"] - 0.15, whoosh(0.5, 300, 2400), 0.2)                                   # to the valley
    tr.add(T["wangari"], pop(520), 0.2)
    for k in range(6):                                                                         # the forest falls
        tr.add(T["forests"] + k * 0.28, creak_fall(), 0.1)
    tr.add(T["in77"] - 0.15, whoosh(0.5, 400, 2400), 0.2)                                    # to the nursery
    tr.add(T["green"] - 0.05, S(ding(1320, 1.0), ding(1760, 1.0) * 0.5), 0.12)
    for k in range(5):                                                                         # digging, then each sapling in
        tr.add(T["plant"] + k * 0.2, dig(), 0.12)
        tr.add(T["plant"] + 0.2 + k * 0.22 + 0.05, pop(800 + 60 * k, 0.08), 0.12)
    tr.add(T["inown"] - 0.15, whoosh(0.5, 2400, 400), 0.14)                                   # to the map
    for k in range(20):                                                                        # the dots spread
        tr.add(T["inown"] + 0.05 + k * 0.07, pop(900 + 40 * (k % 8), 0.05), 0.03)
    tr.add(T["in04"] - 0.15, whoosh(0.6, 300, 2400), 0.2)                                    # to the hills
    tr.add(T["y04"] + 0.2, sweepnoise(1.6, 300, 4000, 0.3) * np.hanning(int(1.6 * SR)), 0.1)  # the green spreads
    tr.add(T["nobel"] - 0.3, sweepnoise(0.5, 400, 4000, 0.3) * np.hanning(int(0.5 * SR)), 0.14)
    tr.add(T["nobel"] + 0.05, S(ding(1568, 1.4), ding(2093, 1.4) * 0.6), 0.16)              # the medal
    tr.add(T["her"] - 0.15, whoosh(0.4, 400, 2000), 0.18)
    tr.add(T["tree"] - 0.1, S(dig(), pop(900, 0.08)), 0.15)                                  # his first seedling
    tr.add(T["another"] - 0.05, S(dig(), pop(1100, 0.08)), 0.15)                            # and another
    tr.add(T["another"] + 0.15, pop(1300, 0.08), 0.12)                                       # wink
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
