"""Sound for DR. DID YOU KNOW: THE MOUNTAIN MAN: a room per stretch (the village by the rock: dry wind, far birds and
goats; the map look: a soft shimmer; the monsoon: rain and thunder; the night: crickets; the 22 years: a rushing wind;
the evening pass: birds and a breeze), a warm plucked score in D that turns tender at the end, SFX on the story beats
(times from voice/words.json, the same word times the picture uses: knocks on the rock, every hammer strike, the
villagers' laughter, the years ticking over, the routes drawing), and the ElevenLabs narration (voice Brian) on top
with ducking. Prints voice-over-bed levels per section (target: bed 10+ dB under).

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
    broke=("broke", 0), mountain0=("mountain with", 0), chisel=("chisel?", 0), dashrath=("Dashrath", 0), injured=("injured.", 0),
    nearest=("nearest", 0), road=("the road", 0), around=("around", 0), km55=("55", 0), so=("So in", 0), picked=("picked", 0),
    hammer=("hammer", 1), people=("People", 0), crazy=("crazy.", 0), kept=("He kept", 0), going=("going.", 0), for22=("For 22", 0),
    about110=("about 110", 0), m110=("110", 0), wide9=("9", 0), journey=("The journey", 0), km55b=("55", 1), km15=("15", 0),
    love=("Love", 0), literally=("Literally.", 0), follow=("Follow for", 0)).items()}
RAIN0, NIGHT0 = T["kept"] - 0.1, T["going"] + 0.35
# the stretches in film order (the same cuts as story.ts)
SETS = [(0, T["road"] - 0.1, "village"), (T["road"] - 0.1, T["so"] - 0.1, "map"), (T["so"] - 0.1, RAIN0, "village"),
        (RAIN0, NIGHT0, "rain"), (NIGHT0, T["for22"] - 0.1, "night"), (T["for22"] - 0.1, T["journey"] - 0.1, "years"),
        (T["journey"] - 0.1, T["love"] - 0.1, "map"), (T["love"] - 0.1, DUR + 1, "dusk")]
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


def bleat(d=0.5):
    ts = np.arange(int(d * SR)) / SR
    f = 420 * (1 + 0.06 * np.sin(2 * np.pi * 9 * ts))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return lowpass(sum(np.sin(ph * h) / h for h in range(1, 6)), 2200) * env(d, 0.04, d * 0.6)


def ambience():
    ts = np.arange(N) / SR
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * ts) * np.sin(2 * np.pi * 0.06 * ts + 1.3)
    wind = bandnoise(N / SR, 150, 1500) * 0.14 * gust
    birds = Track()
    t = 0.2
    while t < DUR:
        for k in range(rng.integers(1, 4)):
            birds.add(t + k * 0.09, chirp(rng), 0.09)
        t += 0.7 + rng.random() * 1.4
    for tb in (2.2, 9.5, 17.0, 30.5):
        birds.add(tb, bleat(), 0.05)  # a goat somewhere in the village
    village = wind + birds.x
    map_ = bandnoise(N / SR, 4000, 9000) * 0.015 + sine(N / SR, 110) * 0.006
    rain = bandnoise(N / SR, 800, 9000) * 0.1 + lowpass(bandnoise(N / SR, 40, 500), 250) * 0.06
    cr = (np.sin(2 * np.pi * 4300 * ts) * (np.sin(2 * np.pi * 30 * ts) > 0.2) * (np.sin(2 * np.pi * 1.6 * ts) > -0.1)) * 0.03
    night = cr + bandnoise(N / SR, 100, 600) * 0.03
    years = sweepnoise(N / SR, 200, 1800, 0.3) * 0.1 * (0.6 + 0.4 * gust)
    dusk = wind * 0.7 + birds.x * 1.2
    return (village * mask("village") + map_ * mask("map") + rain * mask("rain") + night * mask("night") + years * mask("years")
            + dusk * mask("dusk"))


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 112
    bright = [[62, 66, 69, 74], [57, 61, 64, 69], [59, 62, 66, 71], [55, 59, 62, 67]]    # D: I V vi IV
    t, i = 0.35, 0
    while t < DUR - 1.8:
        dark = RAIN0 <= t < T["for22"] - 0.1
        ch = bright[(i // 8) % 4] if not dark else [[59, 62, 66, 71], [55, 59, 62, 67]][(i // 8) % 2]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + (12 if i % 16 >= 8 and not dark else 0)
        tr.add(t, pluck(midi(note), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.08 if not dark else 0.035)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 24)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.07 if not dark else 0.035)
        if i % 2 == 0 and not dark:
            tr.add(t, bandnoise(0.06, 5000, 10000) * env(0.06, 0.002, 0.04), 0.035 if i % 4 else 0.05)
        if i % 4 == 0:
            tr.add(t, sine(0.18, 110, 45) * env(0.18, 0.002, 0.12), 0.1 if not dark else 0.05)
        t += beat / 2
        i += 1
    for k, m in enumerate([74, 78, 81, 86]):  # the pass opens; love moved a mountain
        tr.add(T["about110"] + k * 0.2, bell(midi(m), 2.8), 0.045)
        tr.add(T["love"] + k * 0.22, bell(midi(m + 5), 3.0), 0.05)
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


def knock(d=0.18):
    return S(lowpass(bandnoise(d, 60, 900), 500) * env(d, 0.001, 0.05) * 2.2, sine(d, 220, 140) * env(d, 0.001, 0.06) * 0.5)


def clink(f=2400, d=0.35):
    return S(bell(f, d) * 0.8, bell(f * 1.47, d * 0.7) * 0.4, bandnoise(0.03, 2000, 9000) * env(0.03, 0.0005, 0.02) * 1.5,
             lowpass(bandnoise(0.12, 60, 800), 300) * env(0.12, 0.001, 0.05) * 1.2)


def haha(f=260, n=4):
    out = np.zeros(int((n * 0.17 + 0.2) * SR))
    for k in range(n):
        d = 0.12
        ts = np.arange(int(d * SR)) / SR
        ph = 2 * np.pi * np.cumsum(f * (1.08 - 0.25 * ts / d) * np.ones_like(ts)) / SR
        y = lowpass(sum(np.sin(ph * h) * (0.9 ** h) for h in range(1, 9)), 2600) + bandnoise(d, 1200, 4000) * 0.3
        i = int(k * 0.17 * SR)
        out[i:i + len(y)] += y * env(d, 0.01, 0.08)
    return out


def thunder(d=2.4):
    return S(lowpass(bandnoise(d, 20, 300), 120) * env(d, 0.05, d * 0.7) * 3, bandnoise(0.3, 300, 3000) * env(0.3, 0.002, 0.2) * 0.5)


def strikes(w, t0, t1, a, phase=-1.6):
    """times the hammer lands: sin((t - a) * w + phase) at its peak"""
    out, n = [], 0
    while True:
        t = a + (np.pi / 2 - phase + 2 * np.pi * n) / w
        n += 1
        if t >= t1:
            return out
        if t >= t0:
            out.append(t)


def sfx():
    tr = Track()
    for tk in (T["broke"], T["mountain0"] + 0.15, T["chisel"]):   # the Dr. knocks on the rock
        tr.add(tk + 0.05, knock(), 0.5)
    tr.add(T["dashrath"] - 0.17, whoosh(0.4, 2000, 300), 0.25)                           # to the village
    tr.add(T["injured"], sine(0.6, 330, 140) * env(0.6, 0.01, 0.5), 0.18)                # sad slide
    tr.add(T["nearest"] - 0.1, whoosh(1.2, 250, 2000), 0.18)                               # up over the ridge
    tr.add(T["road"] - 0.12, whoosh(0.35, 2400, 400), 0.22)                                # to the map
    for k in range(14):                                                                     # the red route draws round
        tr.add(T["around"] + k * ((T["km55"] + 0.2 - T["around"]) / 14), pop(500 + 25 * k, 0.07), 0.08)
    tr.add(T["km55"], ding(1320, 1.0), 0.14)
    tr.add(T["so"] - 0.12, whoosh(0.35, 400, 2400), 0.22)                                  # back to the rock
    tr.add(T["picked"] + 0.1, S(thud(0.2, 300), bandnoise(0.12, 800, 3000) * env(0.12, 0.004, 0.08)), 0.3)
    for k, ts in enumerate(strikes(10, T["hammer"], T["for22"] - 0.1, T["hammer"])):      # every strike, 1960
        tr.add(ts, clink(2300 + 120 * (k % 3)), 0.1 if ts < T["people"] - 0.1 else 0.05)
    for k, f in enumerate([250, 310, 220, 280]):                                            # they laugh at him
        tr.add(T["crazy"] - 0.25 + k * 0.12, haha(f, 4 + k % 2), 0.06)
    tr.add(RAIN0 + 0.15, thunder(), 0.05)
    for k, ts in enumerate(strikes(14, T["for22"] - 0.1, T["about110"] - 0.1, T["hammer"])):  # 22 years of strikes
        tr.add(ts, clink(2400 + 150 * (k % 4), 0.25), 0.06)
    for y in range(1, 23):                                                                  # the years tick over
        ty = T["for22"] + 0.1 + (y / 22.99) * (T["about110"] - 0.3 - T["for22"] - 0.1)
        tr.add(ty, flick(0.04), 0.25)
    tr.add(T["about110"] - 0.2, S(thud(0.6, 120), whoosh(0.6, 1800, 300) * 0.5), 0.35)     # the last rock falls: through
    tr.add(T["m110"], pop(620), 0.25)
    tr.add(T["wide9"], pop(780), 0.25)
    tr.add(T["journey"] - 0.12, whoosh(0.35, 2400, 400), 0.22)                             # to the map
    tr.add(T["km55b"], pop(500, 0.12), 0.2)
    tr.add(T["km15"] - 0.6, sweepnoise(0.7, 600, 3000, 0.3) * np.hanning(int(0.7 * SR)), 0.12)  # the green route
    tr.add(T["km15"] + 0.1, S(ding(1568, 1.2), ding(2093, 1.2) * 0.6), 0.16)
    tr.add(T["love"] - 0.12, whoosh(0.5, 300, 2400), 0.22)                                 # into the pass
    tr.add(T["literally"] + 0.05, pop(1000, 0.1), 0.2)                                     # the wink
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
