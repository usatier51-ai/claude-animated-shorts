"""Sound for DR. DID YOU KNOW: THE MAN WHO GREW A FOREST: a room per set (the bare sandbar: hot wind, the wide river
lapping, cicadas; the Dr.'s studio: a soft shimmer; today's forest: birdsong, leaves, a far elephant), a bright
curious pluck score that warms up as the forest grows, SFX on the story beats (times from voice/words.json, the same
word times the picture uses), and the ElevenLabs narration (voice Brian) on top with ducking. Prints voice-over-bed
levels per section (target: bed 10+ dB under).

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
    planted=("planted", 0), forest=("forest bigger", 0), in79=("In 1979", 0), teen=("teenager", 0), jadav=("Jadav", 0), found=("found", 0),
    snakes=("snakes", 0), dead=("dead", 0), bare=("bare island", 0), noTrees=("No trees", 0), so=("So he", 0), planting=("planting", 0),
    oneSap=("One sapling a", 0), more=("Then more", 0), decades=("For decades", 0), today=("Today", 0), molai=("Molai", 0), acres=("1,300", 0),
    elephants=("Elephants", 0), rhinos=("rhinos", 0), tigers=("tigers", 0), india=("India gave", 0), padma=("Padma", 0),
    oneMan=("One man", 1), oneIsland=("one island", 0), oneSapling=("one sapling at", 0), follow=("Follow for", 0)).items()}
# the sets in film order (the same cuts as story.ts)
SETS = [(0, T["in79"] - 0.1, "sand"), (T["in79"] - 0.1, T["found"] - 0.15, "studio"), (T["found"] - 0.15, T["today"] - 0.15, "sand"),
        (T["today"] - 0.15, DUR + 1, "forest")]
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


def ambience():
    ts = np.arange(N) / SR
    # the bare sandbar: hot wind over the sand, the river lapping, cicadas
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * ts) * np.sin(2 * np.pi * 0.06 * ts + 1.3)
    wind = bandnoise(N / SR, 150, 1500) * 0.16 * gust
    lap = bandnoise(N / SR, 120, 1200) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.6 * ts) * np.sin(2 * np.pi * 0.21 * ts + 1)) * 0.22
    cic = bandnoise(N / SR, 4200, 6200) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * ts)) * (0.4 + 0.6 * (np.sin(2 * np.pi * 0.13 * ts) > 0)) * 0.035
    sand = wind + lap + cic
    # the studio: a soft shimmer
    studio = bandnoise(N / SR, 4000, 9000) * 0.015 + sine(N / SR, 110) * 0.006
    # today's forest: birdsong, rustling leaves, a far-off trumpet
    birds = Track()
    t = 0.2
    while t < DUR:
        for k in range(rng.integers(2, 6)):
            birds.add(t + k * 0.08, chirp(rng), 0.13)
        t += 0.4 + rng.random() * 0.9
    leaves = bandnoise(N / SR, 1500, 6000) * (0.4 + 0.6 * gust) * 0.05
    forest = birds.x + leaves + lowpass(bandnoise(N / SR, 60, 600), 300) * 0.06
    return sand * mask("sand") + studio * mask("studio") + forest * mask("forest")


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 112
    bright = [[62, 66, 69, 74], [57, 61, 64, 69], [59, 62, 66, 71], [55, 59, 62, 67]]    # D: I V vi IV
    t, i = 0.35, 0
    while t < DUR - 1.8:
        ch = bright[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + (12 if i % 16 >= 8 else 0)
        tr.add(t, pluck(midi(note), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.09)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 24)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.07)
        if i % 2 == 0:  # a light shaker
            tr.add(t, bandnoise(0.06, 5000, 10000) * env(0.06, 0.002, 0.04), 0.035 if i % 4 else 0.05)
        if i % 4 == 0:  # a soft kick
            tr.add(t, sine(0.18, 110, 45) * env(0.18, 0.002, 0.12), 0.1)
        t += beat / 2
        i += 1
    for k, m in enumerate([74, 78, 81, 86]):  # the forest arrives; the salute
        tr.add(T["today"] + k * 0.2, bell(midi(m), 2.8), 0.05)
        tr.add(T["oneMan"] + 0.1 + k * 0.2, bell(midi(m + 5), 2.8), 0.05)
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


def trumpet(d=1.1):
    ts = np.arange(int(d * SR)) / SR
    f = 330 + 140 * np.minimum(ts / 0.25, 1) - 60 * np.maximum(ts - 0.6, 0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h) / h for h in range(1, 7)) + bandnoise(d, 300, 2500) * 0.4
    return lowpass(x, 1800) * env(d, 0.08, d * 0.5)


def growl(d=0.9):
    return lowpass(bandnoise(d, 50, 400) * (0.6 + 0.4 * np.sin(2 * np.pi * 22 * np.arange(int(d * SR)) / SR)), 300) * env(d, 0.1, d * 0.6) * 3


def snort(d=0.35):
    return bandnoise(d, 200, 2500) * env(d, 0.01, d * 0.7)


def sfx():
    tr = Track()
    for k in range(11):   # the hook's saplings pop up round the Dr.
        tr.add(T["planted"] + k * 0.2, pop(700 + 60 * k, 0.1), 0.12)
    tr.add(T["in79"] - 0.12, whoosh(0.35, 2400, 300), 0.3)                                # cut to the studio
    tr.add(T["in79"] + 0.05, sine(0.4, 1600, 500) * env(0.4, 0.01, 0.35), 0.12)            # the pin falls...
    tr.add(T["in79"] + 0.45, S(thud(0.4), pop(900)), 0.45)                                 # ...and lands
    tr.add(T["teen"] - 0.15, pop(440), 0.35)                                              # Jadav pops up
    tr.add(T["jadav"], ding(1568, 0.9), 0.12)
    tr.add(T["found"] - 0.17, whoosh(0.5, 2000, 250), 0.3)                                # to the island
    tr.add(T["dead"], S(sine(0.5, 300, 120) * env(0.5, 0.01, 0.4)), 0.2)                   # sad slide
    tr.add(T["noTrees"] - 0.17, whoosh(0.5, 300, 2000), 0.2)
    for k in range(12):   # digging and planting
        tr.add(T["planting"] + 0.15 + k * 0.7, S(thud(0.2, 220), bandnoise(0.15, 800, 3000) * env(0.15, 0.005, 0.1) * 0.6), 0.25)
    for k in range(10):
        tr.add(T["more"] + k * 0.18, pop(900 + 80 * (k % 5), 0.08), 0.1)
    tr.add(T["decades"], whoosh(1.0, 300, 3000), 0.15)
    tr.add(T["today"] - 0.15, S(whoosh(0.7, 4000, 400), ding(1760, 1.4)), 0.25)           # the forest arrives
    tr.add(T["acres"], pop(800, 0.12), 0.25)
    tr.add(T["elephants"] - 0.05, trumpet(), 0.2)
    tr.add(T["rhinos"], snort(), 0.2)
    tr.add(T["tigers"] + 0.05, growl(), 0.25)
    tr.add(T["padma"] - 0.2, whoosh(0.4, 2000, 600), 0.2)
    tr.add(T["padma"] + 0.2, S(ding(1568, 1.4), ding(2093, 1.4) * 0.6), 0.16)              # the medal lands
    tr.add(T["oneMan"] - 0.12, whoosh(0.4, 300, 2400), 0.25)
    tr.add(T["oneMan"] + 0.15, pop(620), 0.3)                                              # the salute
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
