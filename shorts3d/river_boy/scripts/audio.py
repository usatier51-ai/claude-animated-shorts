"""Sound for DR. DID YOU KNOW: THE RIVER BOY: a room per set (the river at Biaora: lapping water, birds, a distant
town; the Dr.'s studio: a soft shimmer; Moscow: wind and snow; the forum: a murmuring hall), a bright curious pluck
score, SFX on the story beats (times from voice/words.json, the same word times the picture uses), and the ElevenLabs
narration (voice Brian) on top with ducking. Prints voice-over-bed levels per section (target: bed 10+ dB under).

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
T = {k: P(v) for k, v in dict(
    meet="Meet", surendra="Surendra", bittu="Bittu", he21="He's 21", biaora="Biaora", madhya="Madhya", his="His river",
    so="So in January", january="January", tools="basic tools", money="own money", started="he started", day="Day after day",
    filmed="He filmed", millions="Millions", anand="Anand", andThen="And then?", invitation="invitation", russian="Russian",
    destination="Destination", moscow="Moscow!", now="Now he's", n48="48", all="all because", picked="picked up",
    bottle="bottle.", would="Would YOU", done="done it?", comment="Comment below", follow="follow for").items()}
# the sets in film order (the same cuts as story.ts)
SETS = [(0, T["meet"] - 0.1, "river"), (T["meet"] - 0.1, T["his"] - 0.1, "studio"), (T["his"] - 0.1, T["millions"] - 0.1, "river"),
        (T["millions"] - 0.1, T["moscow"] - 0.15, "studio"), (T["moscow"] - 0.15, T["now"] - 0.1, "moscow"),
        (T["now"] - 0.1, T["all"] - 0.1, "forum"), (T["all"] - 0.1, T["would"] - 0.1, "river"), (T["would"] - 0.1, DUR + 1, "studio")]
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
    # the river: lapping water, birds, a far-off town
    lap = bandnoise(N / SR, 120, 1400) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.7 * ts) * np.sin(2 * np.pi * 0.23 * ts + 1)) * 0.5
    trickle = bandnoise(N / SR, 2500, 7000) * (0.3 + 0.3 * np.abs(np.sin(2 * np.pi * 3.1 * ts))) * 0.05
    town = lowpass(bandnoise(N / SR, 80, 900), 500) * 0.12
    birds = Track()
    t = 0.3
    while t < DUR:
        for k in range(rng.integers(2, 5)):
            birds.add(t + k * 0.09, chirp(rng), 0.1)
        t += 0.8 + rng.random() * 1.6
    horn = Track()
    for t in np.arange(3.0, DUR, 7.3):
        horn.add(t, (sine(0.35, 420) + sine(0.35, 530) * 0.6) * env(0.35, 0.02, 0.15), 0.02)
    river = lap + trickle + town + birds.x + horn.x
    # the studio: a soft shimmer
    studio = bandnoise(N / SR, 4000, 9000) * 0.015 + sine(N / SR, 110) * 0.006
    # Moscow: wind and the hush of snow
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.21 * ts) * np.sin(2 * np.pi * 0.07 * ts + 1.3)
    moscow = bandnoise(N / SR, 90, 1200) * 0.55 * gust + bandnoise(N / SR, 3000, 8000) * 0.06
    # the forum: a murmuring hall
    mur = sum(bandnoise(N / SR, 250, 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + k * 0.17) * ts + k)) for k in range(4)) * 0.12
    forum = lowpass(mur, 1500) + bandnoise(N / SR, 40, 200) * 0.05
    return river * mask("river") + studio * mask("studio") + moscow * mask("moscow") + forum * mask("forum")


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 112
    bright = [[62, 66, 69, 74], [57, 61, 64, 69], [59, 62, 66, 71], [55, 59, 62, 67]]    # D: I V vi IV
    cold = [[59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69], [54, 57, 61, 66]]      # Moscow: vi IV V iii
    t, i = 0.35, 0
    while t < DUR - 1.8:
        mos = T["moscow"] - 0.15 <= t < T["now"] - 0.1
        ch = (cold if mos else bright)[(i // 8) % 4]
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
    for k, m in enumerate([62, 66, 69, 74, 78]):  # Moscow arrives
        tr.add(T["moscow"] + k * 0.12, bell(midi(m), 2.0), 0.05)
    for k, m in enumerate([74, 78, 81, 86]):  # start where you are
        tr.add(T["would"] + 0.2 + k * 0.2, bell(midi(m), 2.8), 0.06)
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


def chatter(d=1.2):
    out = np.zeros(int(d * SR))
    for t in np.arange(0, d - 0.03, 1 / 17):
        i = int(t * SR)
        k = bandnoise(0.02, 2000, 6500) * env(0.02, 0.0005, 0.01)
        out[i:i + len(k)] += k[: len(out) - i] * (0.6 + 0.4 * rng.random())
    return out


def applause(d=2.2):
    out = np.zeros(int(d * SR))
    for _ in range(int(d * 260)):
        i = rng.integers(0, len(out) - 400)
        out[i:i + 400] += bandnoise(400 / SR, 800, 6000)[:400] * env(400 / SR, 0.0005, 0.004) * rng.random()
    return out * np.minimum(1, np.linspace(3, 0, len(out)))


def jet(d):
    ts = np.arange(int(d * SR)) / SR
    return (sweepnoise(d, 300, 1400, 0.4) * 0.6 + sine(d, 140, 190) * 0.25) * np.sin(np.pi * ts / d) ** 1.5


def sfx():
    tr = Track()
    tr.add(0.3, S(boing(), whoosh(0.3, 400, 2500) * 0.4), 0.35)                         # the Dr. pops up
    tr.add(T["meet"] - 0.12, whoosh(0.35, 2400, 300), 0.3)                               # cut to the studio
    tr.add(T["meet"] + 0.15, sine(0.4, 1600, 500) * env(0.4, 0.01, 0.35), 0.12)          # the pin falls...
    tr.add(T["meet"] + 0.55, S(thud(0.4), pop(900)), 0.45)                                # ...and lands
    tr.add(T["surendra"] - 0.15, pop(440), 0.35)                                          # Bittu pops up
    tr.add(T["bittu"], ding(1568, 0.9), 0.12)
    tr.add(T["he21"], pop(700), 0.2)
    tr.add(T["biaora"], ding(1175, 1.0), 0.13)
    tr.add(T["madhya"], whoosh(0.4, 600, 1800), 0.12)
    tr.add(T["his"] - 0.12, whoosh(0.5, 2000, 250), 0.3)                                 # back to the river
    tr.add(T["january"] - 0.3, flick(0.12), 0.25)
    for k in range(9):                                                                     # wading in
        tr.add(T["so"] + 0.4 + k * 0.48, splash(0.25), 0.1 + 0.02 * (k > 4))
    for k in range(7):                                                                     # bottles into the sack
        tr.add(T["tools"] + 0.55 + k * 1.31, crinkle(), 0.22)
        tr.add(T["tools"] + 0.4 + k * 1.31, splash(0.2), 0.08)
    for k in range(18):                                                                    # the calendar flips
        tr.add(T["day"] - 0.05 + k * 0.065, flick(), 0.18)
    tr.add(T["filmed"] + 0.1, S(sine(0.12, 1760) * env(0.12, 0.002, 0.08), np.zeros(int(0.2 * SR))), 0.12)   # rec beep
    tr.add(T["millions"] - 0.12, whoosh(0.35, 300, 2600), 0.3)
    for k in range(9):                                                                     # likes and comments
        tr.add(T["millions"] + 0.3 + k * 0.38, pop(1200 + 140 * (k % 3), 0.1), 0.12)
    tr.add(T["anand"] - 0.1, S(ding(1760, 0.8), ding(2349, 0.8) * 0.7), 0.16)            # the share notification
    tr.add(T["andThen"] - 0.1, whoosh(0.5, 250, 2000), 0.3)                               # the envelope flies in
    tr.add(T["invitation"], S(flick(0.2), crinkle(0.3)), 0.25)
    tr.add(T["russian"] + 0.1, thud(0.35, 240), 0.35)
    tr.add(T["destination"] - 0.25, whoosh(0.35, 2000, 400), 0.25)
    tr.add(T["destination"], jet(T["moscow"] - T["destination"] + 0.3), 0.22)           # the flight
    tr.add(T["moscow"] - 0.15, whoosh(0.6, 3000, 200), 0.3)                               # into the snow
    tr.add(T["moscow"] + 0.35, chatter(1.3), 0.12)                                        # the Dr.'s teeth chatter
    tr.add(T["now"] - 0.1, whoosh(0.4, 400, 2400), 0.25)
    tr.add(T["n48"] - 0.1, applause(2.4), 0.22)
    tr.add(T["all"] - 0.15, whoosh(0.5, 4000, 300), 0.3)                                  # flash back to the river
    tr.add(T["picked"] + 0.25, crinkle(0.3), 0.3)
    tr.add(T["bottle"] + 0.1, ding(1568, 1.2), 0.12)
    tr.add(T["would"] - 0.12, whoosh(0.4, 300, 2400), 0.25)
    tr.add(T["would"] + 0.25, pop(620), 0.3)                                              # the banner
    tr.add(T["done"] + 0.02, S(sine(0.25, 1800, 2600) * env(0.25, 0.002, 0.15), pop(1400, 0.08)), 0.2)   # the wink
    tr.add(T["comment"], pop(800, 0.1), 0.15)
    tr.add(T["follow"], pop(1000, 0.1), 0.15)
    return tr.x * 0.6


def voice():
    mp3 = os.path.join(PROJ, "voice", "brian.mp3")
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
