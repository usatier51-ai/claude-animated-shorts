"""Sound for DR. DID YOU KNOW: THE CALL BACK (Gundappa Viswanath recalls Bob Taylor, Golden Jubilee Test, Bombay,
February 1980). No samples, numpy only. The ground by the sea: a full house, gulls, a polite murmur for the Jubilee, a
roar for 58 for 5, Kapil's run-up, the ball past the bat and the pop of the keeper's gloves, the appeal and the finger,
a hush while the captain walks to the umpire, applause when the decision is reversed, the runs, a roar for Botham's
hundred, a tock for each of his 13 wickets on the rack, a groan when England win; then a quiet studio, and the house on
its feet at the end. Music: an original tune on a plucked string over a drone with hand-drum strokes: dark for the hook,
bright for Bombay, a ticking build for the delivery, a hush for the walk, a lift for "not out", driving for the stand,
a lament for the defeat and a warm, broad close.

Every time comes from the picture itself (scripts/timeline.ts prints src/story.ts's beats, cuts and deliveries), and
the ElevenLabs narration (voice/brian.mp3, voice Brian) sits on top with ducking. Prints voice-over-bed levels per
section (target: bed 10+ dB under).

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


def timeline():
    js = subprocess.run(["npx", "esbuild", os.path.join(HERE, "timeline.ts"), "--bundle", "--platform=node", "--log-level=warning"],
                        cwd=PROJ, capture_output=True, check=True, text=True).stdout
    return json.loads(subprocess.run(["node", "-"], input=js, cwd=PROJ, capture_output=True, check=True, text=True).stdout)


TL = timeline()
T = TL["T"]
VOFF, DUR = TL["VOFF"], TL["DUR"]
WS = json.load(open(os.path.join(PROJ, "voice", "words.json")))["words"]
VEND = WS[-1]["end"] + VOFF
N = int(DUR * SR) + SR
CUTS = [c[0] for c in TL["cuts"]][1:]
SETS = [(a, b, s) for (a, s), (b, _) in zip(TL["cuts"], TL["cuts"][1:] + [[DUR + 1, ""]])]
DELS = TL["dels"]          # [release, contact, kind, bowler]
HITS = TL["hits"]          # [t0, t1, along the ground]
RUNS = TL["RUNS"]
SHOT = {i: c[0] for i, c in enumerate(TL["cuts"])}
rng = np.random.default_rng(13)


class Track:
    def __init__(self, n=N):
        self.x = np.zeros(n)

    def add(self, t, y, g=1.0):
        i = int(t * SR)
        if i < 0:
            y, i = y[-i:], 0
        j = min(len(self.x), i + len(y))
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


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4))
    return np.fft.irfft(X, len(x))


def window(a, b, fade=0.06):
    """1 between a and b (film seconds), short crossfades at the edges"""
    return curve([(0, 0), (a - fade, 0), (a, 1), (b, 1), (b + fade, 0), (DUR + 2, 0)])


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


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


def shaped(x, rise, fall):
    ts = np.arange(len(x)) / SR
    d = len(x) / SR
    return x * np.clip(ts / max(rise, 1e-3), 0, 1) * np.clip((d - ts) / max(fall, 1e-3), 0, 1)


# ------------------------------------------------------------------ the ground
def clap(rr):
    d = 0.03 + rr.random() * 0.02
    lo = 700 + rr.random() * 800
    return bandnoise(d, lo, lo * 5) * env(d, 0.0008, d * 0.35)


def applause(dur, density, seed=0):
    """a crowd clapping: a bed of single claps (plus a hiss for the far side of the ground)"""
    rr = np.random.default_rng(seed)
    n = int(dur * SR)
    out = np.zeros(n + SR // 10)
    bank = [clap(rr) for _ in range(40)]
    for i, s in enumerate(rr.integers(0, max(1, n), int(dur * density))):
        c = bank[i % 40] * (0.4 + 0.6 * rr.random())
        out[s:s + len(c)] += c[: len(out) - s]
    out = out[:n] / np.sqrt(max(1.0, density / 40))
    return out + fit(bandnoise(dur, 900, 6000) * 0.2, n)


def murmur(dur, seed=1):
    rr = np.random.default_rng(seed)
    n = int(dur * SR)
    ts = np.arange(n) / SR
    wob = 0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * ts + rr.random() * 6) * np.sin(2 * np.pi * 0.37 * ts + rr.random() * 6)
    return lowpass(bandnoise(dur, 180, 2600) * wob, 1600)


def roar(dur, seed=2):
    """a cheering crowd: a hoarse vowel-ish roar"""
    x = bandnoise(dur, 250, 3200)
    ts = np.arange(int(dur * SR)) / SR
    return bandpass(x, 350, 1500) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.3 * ts + seed))



# ---- music helpers
SCALE = [0, 2, 4, 5, 7, 9, 10, 12]   # a bright scale with a flattened seventh


def drone(d, root, g=1.0):
    """a tanpura-like drone: root and fifth, buzzing, slowly breathing"""
    ts = np.arange(int(d * SR)) / SR
    out = np.zeros(len(ts))
    for m, w in [(root - 12, 1.0), (root - 5, 0.7), (root, 0.8), (root - 12, 0.5)]:
        f = midi(m) * (1 + 0.0015 * rng.standard_normal())
        x = sine(d, f, vib=0.002, vib_rate=0.3) + 0.5 * sine(d, 2 * f) + 0.35 * sine(d, 3 * f) + 0.25 * sine(d, 4 * f * 1.001) + 0.15 * sine(d, 5 * f)
        out += w * x * (0.75 + 0.25 * np.sin(2 * np.pi * (0.25 + 0.07 * rng.random()) * ts + rng.random() * 6))
    a = np.minimum(1, ts / 0.8) * np.minimum(1, (d - ts) / 0.8)
    return lowpass(out * a, 2200) * g / 4


def sitarish(m, d, g=1.0, bend=0.0):
    """a bright plucked string with a little upward slide"""
    f = midi(m)
    x = pluck(f, d, bright=0.85, decay=0.997)
    if bend:
        ts = np.arange(len(x)) / SR
        sl = sine(d, f * (1 - bend), f) * env(d, 0.002, d * 0.7) * 0.4
        x = x + fit(sl, len(x))
    buzz = np.tanh(x * 2.5) * 0.3
    return (x + buzz) * env(d, 0.002, d * 0.8) * g


def bayan(d=0.45, f0=110, slide=1.35):
    """the low drum: a booming stroke whose pitch slides up"""
    return S(sine(d, f0, f0 * slide) * env(d, 0.002, d * 0.5), lowpass(bandnoise(0.03, 60, 600), 300) * env(0.03, 0.001, 0.015) * 0.5)


def dayan(f=520, d=0.22):
    """the high drum: a ringing 'na'"""
    return S((sine(d, f) + 0.5 * sine(d, f * 2.01) + 0.25 * sine(d, f * 2.98)) * env(d, 0.001, d * 0.35), bandnoise(0.01, 2000, 8000) * env(0.01, 0.0005, 0.005) * 0.4)


def tit():
    return bandnoise(0.03, 2500, 9000) * env(0.03, 0.0005, 0.01) * 0.5


THEKA = ["dha", "dhin", "dhin", "dha", "dha", "dhin", "dhin", "dha", "dha", "tin", "tin", "ta", "ta", "dhin", "dhin", "dha"]


def drums(tr, a, b, bpm, g=1.0, dense=False):
    """a sixteen-beat cycle: low and high strokes, with fills when dense"""
    beat = 60 / bpm
    t, i = a, 0
    while t < b - 0.03:
        s = THEKA[i % 16]
        if s in ("dha", "dhin"):
            tr.add(t, bayan(0.4, 98 if s == "dha" else 110), 0.09 * g)
        tr.add(t, dayan(560 if s in ("dha", "ta") else 640, 0.2), (0.05 if s in ("tin", "ta") else 0.04) * g)
        if dense:
            tr.add(t + beat / 2, tit(), 0.04 * g)
            if i % 4 == 3:
                tr.add(t + beat * 0.75, dayan(700, 0.12), 0.03 * g)
        t += beat
        i += 1


def tune(tr, a, b, bpm, key, g=1.0, phrase=None, step=1):
    beat = 60 / bpm
    mel = phrase or [0, 2, 4, 7, 5, 4, 2, 4, 7, 9, 7, 5, 4, 2, 0, -1]
    t, i = a, 0
    while t < b - 0.05:
        n = mel[i % len(mel)]
        if n is not None:
            deg = SCALE[n % 7] + 12 * (n // 7) if n >= 0 else SCALE[n % 7] - 12
            tr.add(t, sitarish(key + 12 + deg, beat * step * 1.6, bend=0.04 if i % 4 == 0 else 0), 0.05 * g)
        t += beat * step
        i += 1



# ---- fx helpers
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, d * 0.5)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, d * 0.4)


def crack():
    """leather on willow, hit hard: a sharp crack with a woody body"""
    return S(sine(0.14, 900, 700) * env(0.14, 0.0004, 0.05), sine(0.1, 1900) * env(0.1, 0.0004, 0.03) * 0.5,
             bandnoise(0.03, 1200, 9000) * env(0.03, 0.0002, 0.012) * 1.1, thud(0.12, 400) * 0.6)


def pad_thud():
    return S(thud(0.25, 300) * 1.2, bandnoise(0.05, 200, 1800) * env(0.05, 0.001, 0.02) * 0.5)


def wood_clatter():
    base = S(sine(0.2, 520, 300) * env(0.2, 0.0005, 0.08), bandnoise(0.06, 600, 6000) * env(0.06, 0.0005, 0.03) * 0.8)
    rat = Track(int(1.0 * SR))
    for k in range(5):
        f = 700 + rng.random() * 500
        rat.add(0.05 + k * 0.06 + rng.random() * 0.03, sine(0.07, f, f * 0.9) * env(0.07, 0.0005, 0.03), 0.6 - 0.1 * k)
    bails = Track(int(1.2 * SR))
    for k in range(3):
        bails.add(0.25 + k * 0.22, sine(0.05, 2600 + rng.random() * 900) * env(0.05, 0.0003, 0.02), 0.5 - 0.12 * k)
    return S(base, rat.x, bails.x)


def footsteps(tr, a, b, rate, g, kind="grass"):
    t = a
    while t < b:
        if kind == "wood":     # studs on the pavilion's wooden steps
            y = S(bandnoise(0.03, 1500, 6000) * env(0.03, 0.0005, 0.01) * 0.7, sine(0.08, 210, 150) * env(0.08, 0.001, 0.03) * 0.6)
        else:
            y = S(lowpass(bandnoise(0.08, 60, 900), 400) * env(0.08, 0.002, 0.03), sine(0.06, 90, 60) * env(0.06, 0.002, 0.03) * 0.4)
        tr.add(t, y, g)
        t += rate * (0.9 + 0.2 * rng.random())


def whirr(d):
    ts = np.arange(int(d * SR)) / SR
    return lowpass(bandnoise(d, 80, 1600), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 22 * ts)) * np.hanning(len(ts))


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




def hrand(i, k):
    x = np.sin(i * 127.1 + k * 311.7) * 43758.5453
    return x - np.floor(x)


# the rack of Botham's wickets (as world.ts stacks it): [first ball, last ball, balls]
RACKS = [(T["n13"] - 0.2, T["wickets1"] + 0.45, 13)]


def gull(rr):
    """a gull over the ground by the sea: a falling cry"""
    d = 0.42
    ts = np.arange(int(d * SR)) / SR
    f = (1500 + rr.random() * 300) * (1 - 0.35 * ts / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x = np.tanh(x * 3) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * ts))
    return bandpass(x, 900, 4000) * env(d, 0.02, d * 0.6) * 0.4


def groan(d=2.2, seed=0):
    """a crowd's 'ohhh': a falling roar"""
    x = roar(d, seed)
    ts = np.arange(len(x)) / SR
    return lowpass(x, 1100) * env(d, 0.12, d * 0.7, 2.0) * (1.0 - 0.3 * ts / d)


def ambience():
    D = N / SR
    # the studio: air-con room tone and a faint hum from the wall
    studio = lowpass(bandnoise(D, 30, 600), 220) * 0.1 + sine(D, 100) * 0.004 + bandnoise(D, 3000, 9000) * 0.004
    # the ground by day: a full house; up for the wickets and the appeal, hushed for the walk to the umpire
    level = curve([(0, 0.7), (SHOT[2], 0.8), (SHOT[5], 1.1), (SHOT[6], 0.85), (SHOT[10], 1.2), (SHOT[12], 0.9), (SHOT[15], 0.55),
                   (SHOT[17], 0.6), (T["reversed"], 1.0), (SHOT[20], 1.2), (SHOT[21], 0.9), (D, 0.9)])
    gulls = Track()
    t = 0.8
    while t < D:
        gulls.add(t, gull(rng), 0.035)
        t += 2.0 + rng.random() * 2.5
    day = (roar(D, 1) * 0.22 + murmur(D, 4) * 0.45 + applause(D, 400, 5) * 0.15) * level + gulls.x
    # late: the house thinning, then on its feet at the end
    late = (murmur(D, 7) * 0.4 + roar(D, 6) * 0.15 + applause(D, 600, 8) * 0.2) * curve([(0, 0.8), (SHOT[27], 0.8), (SHOT[27] + 0.5, 1.3), (D, 1.2)]) + gulls.x
    return studio * mask("studio") + day * mask("day") + late * mask("late")


def crowd_events():
    """cheers, groans and ovations on the beats the picture shows (part of the bed: ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0, cheer=0.0):
        d = b - a
        x = applause(d, dens, seed)
        if cheer:
            x = x + roar(d, seed + 50) * cheer
        tr.add(a, shaped(x, rise, fall), g)

    tr.add(T["out0"] + 0.05, groan(1.2, 1), 0.05)                                    # the hook: given out
    swell(SHOT[5], SHOT[6] + 0.3, 0.22, 1500, 0.15, 0.8, 2, 1.0)                     # 58 for 5: the house goes up
    swell(T["n85"], T["n85"] + 1.4, 0.07, 700, 0.2, 0.8, 3, 0.0)                     # the stand: polite applause
    tr.add(T["appeal"] - 0.05, bandpass(roar(1.4, 3), 400, 1400) * env(1.4, 0.03, 1.0, 2.0), 0.24)   # HOWZAT
    swell(T["finger"] + 0.1, SHOT[12] + 0.4, 0.16, 1400, 0.1, 0.6, 4, 0.9)           # the finger: up they go
    tr.add(SHOT[16] + 0.2, murmur(2.0, 5) * env(2.0, 0.3, 1.0), 0.12)                # a buzz: what's he doing?
    swell(T["reversed"] - 0.05, SHOT[19] - 0.1, 0.11, 1500, 0.3, 0.9, 6, 0.3)        # not out: applause for the gesture
    swell(T["n171"] - 0.2, T["n171"] + 1.4, 0.08, 900, 0.3, 0.8, 7, 0.0)
    swell(T["n114"] - 0.1, SHOT[21] + 0.4, 0.2, 1600, 0.15, 0.8, 8, 0.9)             # Botham's hundred
    swell(T["wickets1"], T["wickets1"] + 1.4, 0.08, 900, 0.3, 0.8, 9, 0.0)
    tr.add(T["won"], groan(2.2, 10), 0.12)                                           # England win: a groan
    swell(SHOT[27] - 0.2, DUR, 0.12, 1800, 0.8, 1.4, 11, 0.6)                        # won in the heart: on its feet
    return tr.x


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    k = 57
    # the hook: dark: a low drone, a heavy stroke for "out", a question for "come back"
    tr.add(0.0, drone(SHOT[2] + 0.3, k - 3), 0.1)
    tr.add(T["out0"] - 0.03, S(bayan(1.2, 62, 1.0) * 1.4, sine(1.0, 52, 40) * env(1.0, 0.003, 0.7)), 0.12)
    tr.add(T["come"] - 0.03, sitarish(k + 12 + 3, 1.4, bend=0.06), 0.06)
    # Bombay, the Jubilee: bright, festive
    tr.add(SHOT[2] - 0.1, drone(SHOT[5] - SHOT[2] + 0.3, k), 0.07)
    tune(tr, SHOT[2] + 0.1, SHOT[5] - 0.1, 104, k, 0.7, [0, 2, 4, 7, 9, 7, 4, 2], 0.5)
    drums(tr, SHOT[2] + 60 / 104 * 2, SHOT[5] - 0.1, 104, 0.6)
    tr.add(T["golden"] - 0.03, S(*(sitarish(k + 12 + d, 1.6, bend=0.04) for d in [0, 4, 7])), 0.06)
    # 58 for 5: a big stroke, then the stand: steady
    tr.add(T["n58"] - 0.03, S(bayan(1.4, 70, 1.6) * 1.5, *(sitarish(k + 12 + d, 1.4, bend=0.05) for d in [0, 7])), 0.1)
    tr.add(SHOT[6] - 0.1, drone(SHOT[8] - SHOT[6] + 0.3, k + 5), 0.07)
    tune(tr, SHOT[6] + 0.1, SHOT[8] - 0.1, 104, k + 5, 0.65, [0, 2, 4, 5, 7, 5, 4, 2], 0.5)
    drums(tr, SHOT[6] + 0.1, SHOT[8] - 0.1, 104, 0.5)
    # Kapil runs in: a ticking build, quickening into the catch
    tr.add(SHOT[8] - 0.1, drone(SHOT[10] - SHOT[8] + 0.2, k - 3), 0.09)
    t, gap = SHOT[8], 0.42
    while t < HITS[0][1] - 0.1:
        tr.add(t, bayan(0.25, 66, 1.1), 0.09)
        t += gap
        gap = max(0.16, gap * 0.86)
    # the appeal and the finger: two heavy strokes
    tr.add(T["appeal"] - 0.03, S(bayan(1.4, 60, 1.8) * 1.6, sitarish(k + 12 + 6, 1.2, bend=0.08)), 0.11)
    tr.add(T["finger"] - 0.03, S(bayan(2.0, 52, 1.0) * 1.8, sine(1.6, 44, 36) * env(1.6, 0.003, 1.2)), 0.14)
    # the hush: Taylor sure, the captain at slip; a sparse minor line
    tr.add(SHOT[12] - 0.1, drone(SHOT[15] - SHOT[12] + 0.3, k - 4), 0.07)
    tune(tr, SHOT[12] + 0.2, SHOT[15] - 0.2, 72, k - 4, 0.55, [4, 3, 2, 0, None, 2, 3, None], 1)
    tr.add(T["believed"] - 0.03, sitarish(k + 12 + 7, 1.4, bend=0.04), 0.06)
    # the walk to the umpire: a rising figure; the appeal withdrawn: a warm chord
    tr.add(SHOT[15] - 0.1, drone(SHOT[17] - SHOT[15] + 0.3, k), 0.07)
    for i, d in enumerate([0, 2, 4, 5, 7, 9]):
        tr.add(SHOT[15] + 0.2 + i * 0.36, sitarish(k + 12 + d, 0.5), 0.04)
    tr.add(T["withdrew"] - 0.03, S(*(sitarish(k + 12 + d, 2.0, bend=0.03) for d in [0, 4, 7, 12])), 0.06)
    # NOT OUT: a lift, then the stand: driving
    tr.add(T["reversed"] - 0.03, S(bayan(1.6, 72, 1.9) * 1.5, *(sitarish(k + 12 + d, 2.2, bend=0.05) for d in [0, 4, 7, 12, 16])), 0.11)
    tr.add(SHOT[18] - 0.1, drone(SHOT[22] - SHOT[18] + 0.3, k + 5), 0.07)
    tune(tr, SHOT[18], SHOT[22] - 0.1, 120, k + 5, 0.85, [0, 4, 7, 9, 7, 9, 11, 12, 11, 9, 7, 4], 0.5)
    drums(tr, SHOT[18], SHOT[22] - 0.1, 120, 0.85, True)
    tr.add(T["n114"] - 0.03, S(bayan(1.4, 74, 1.8) * 1.4, *(sitarish(k + 17 + d, 1.6, bend=0.05) for d in [0, 4, 7])), 0.1)
    # England win; the cost: a falling figure, a lament
    tr.add(T["won"] - 0.03, S(bayan(1.6, 56, 1.0) * 1.4, sitarish(k + 7, 1.6, bend=-0.08)), 0.1)
    tr.add(SHOT[22] + 0.2, drone(SHOT[24] - SHOT[22] + 0.3, k - 4), 0.08)
    tune(tr, SHOT[23], SHOT[24] - 0.2, 70, k - 4, 0.6, [7, 5, 4, 2, 0, None, 2, 0], 1)
    # the studio: soft and warm
    tr.add(SHOT[24] - 0.05, drone(SHOT[26] - SHOT[24] + 0.3, k), 0.06)
    tune(tr, SHOT[24] + 0.2, SHOT[26] - 0.2, 80, k, 0.5, [0, 4, 7, 4, 9, 7, 4, 2], 1)
    tr.add(T["right"] - 0.03, S(*(sitarish(k + 12 + d, 1.8) for d in [0, 4, 7])), 0.05)
    # won in the heart: a build, a big warm chord, warm to the end
    tr.add(SHOT[26] - 0.05, drone(DUR - SHOT[26] + 0.2, k), 0.07)
    for i, d in enumerate([0, 4, 7, 9, 12]):
        tr.add(SHOT[26] + 0.3 + i * 0.4, sitarish(k + 12 + d, 0.6), 0.04)
    tr.add(T["heart"] - 0.03, S(bayan(1.8, 72, 1.9) * 1.6, *(sitarish(k + 12 + d, 2.6, bend=0.04) for d in [0, 4, 7, 12, 16])), 0.12)
    tune(tr, T["heart"] + 0.4, DUR - 0.8, 104, k, 0.75, [0, 4, 7, 9, 12, 9, 7, 4], 0.5)
    drums(tr, T["heart"] + 0.4, DUR - 0.8, 104, 0.6)
    tr.add(T["follow"] - 0.05, S(*(sitarish(k + 12 + d, 2.4) for d in [0, 7, 12, 16])), 0.05)
    return tr.x * 0.6


# ------------------------------------------------------------------ effects
def glove():
    return S(thud(0.12, 500) * 1.1, bandnoise(0.03, 300, 2500) * env(0.03, 0.001, 0.012) * 0.6)


def screen_chime():
    return S(bell(1318, 0.6) * 0.5, bell(1976, 0.5) * 0.3)


def ball_tock(rr):
    """a cricket ball dropped onto the stack: a hard, hollow tock"""
    f = 900 + rr.random() * 400
    return S(sine(0.06, f, f * 0.8) * env(0.06, 0.0004, 0.02), bandnoise(0.012, 1500, 7000) * env(0.012, 0.0002, 0.005) * 0.5)


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.045)
    tr.add(0.0, S(thud(0.9, 80) * 1.3, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.16)  # the cold open
    footsteps(tr, SHOT[1], SHOT[2] - 0.6, 0.5, 0.035)                              # Taylor walking off
    # the delivery: the run-up, the ball pitching, past the bat, the pop of the gloves
    for rel, hit, _kind, _who in DELS:
        footsteps(tr, rel - 1.9, rel - 0.5, 0.28, 0.05)
        tr.add(rel - 0.05, whoosh(0.3, 1600, 500), 0.03)
        tr.add(rel + 0.72 * (hit - rel), thud(0.18, 300), 0.07)
        tr.add(hit - 0.08, whoosh(0.2, 900, 3000), 0.06)
    tr.add(HITS[0][1], glove(), 0.22)
    # the scoreboard: a chime each time it shows
    for c in [SHOT[3] + 0.4, SHOT[4] + 0.1, SHOT[22] + 0.1, SHOT[26] + 0.1]:
        tr.add(c, screen_chime(), 0.05)
    # the runs; the captain's walk to the umpire; the walk off
    for a, b in RUNS:
        footsteps(tr, a, b, 0.19, 0.06)
    footsteps(tr, SHOT[15] + 0.1, SHOT[16], 0.45, 0.05)
    footsteps(tr, SHOT[23] + 0.1, SHOT[24] - 0.2, 0.5, 0.04)
    # the rack: a tock for every wicket
    rr = np.random.default_rng(21)
    for a, b, n in RACKS:
        for i in range(n):
            u = i / max(1, n - 1)
            tr.add(a + (b - a) * (1 - (1 - u) ** 1.6), ball_tock(rr), 0.08)
    # pops for the chip and the pills; follow
    tr.add(T["slip"] - 0.05, pop(700, 0.1), 0.05)
    tr.add(T["reversed"] - 0.05, pop(900, 0.1), 0.06)
    tr.add(T["follow"], pop(1000, 0.1), 0.12)
    return tr.x * 0.6


def main(path):
    v = voice()
    fx = sfx()
    bed = ambience() * 0.3 + crowd_events() + music()
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    # the hundred and the ovation: he talks straight through them, so the roar sits back under the words
    # the big roars sit back under the words
    held = curve([(0, 0.62), (SHOT[2] - 0.2, 0.62), (SHOT[2] + 0.2, 1), (SHOT[5], 1), (SHOT[5] + 0.2, 0.6), (SHOT[6], 0.6), (SHOT[6] + 0.3, 1),
                  (T["appeal"] - 0.2, 1), (T["appeal"], 0.6), (SHOT[12] + 0.3, 0.6), (SHOT[12] + 0.6, 1), (T["n114"] - 0.2, 1), (T["n114"], 0.6),
                  (SHOT[21] + 0.6, 0.6), (SHOT[21] + 1.0, 1), (SHOT[27] - 0.3, 1), (SHOT[27], 0.6), (DUR + 2, 0.6)])
    under = bed * duck * held + fx * (0.6 + 0.4 * duck) * (0.4 + 0.6 * held)
    mono = under + v
    marks = [0, SHOT[2], SHOT[5], SHOT[6], SHOT[8], SHOT[10], SHOT[12], SHOT[15], SHOT[17], SHOT[19], SHOT[21], SHOT[22], SHOT[24], SHOT[26], SHOT[27], SHOT[28], VEND]
    worst = 99
    for a, b in zip(marks[:-1], marks[1:]):   # voice over bed, where he speaks
        i, j = int(a * SR), int(b * SR)
        if j - i > SR // 2 and db(v[i:j]) > -60:
            gap = db(v[i:j]) - db(under[i:j])
            worst = min(worst, gap)
            print(f"  {a:5.1f}-{b:5.1f}  voice {db(v[i:j]):6.1f} dB  bed {db(under[i:j]):6.1f} dB  ->  {gap:5.1f} dB")
    if worst < 99:
        print(f"  smallest voice-over-bed gap: {worst:.1f} dB")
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
