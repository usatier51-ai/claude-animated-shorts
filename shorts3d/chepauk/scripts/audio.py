"""Sound for DR. DID YOU KNOW: THE KING AND THE FIRST WIN (India v England, fifth Test, Madras, 6-10 February 1952:
King George VI dies on the first day, a rest day, and India's first Test win). No samples, numpy only.
Chepauk: a full house in the February sun, applause for the captains, a hush for the news (they stand in silence),
the rest day (wind off the sea, gulls, crows, an empty ground), Mankad's run-up, the ball dipping onto the pitch and
crashing into the stumps, the roars for the wickets and the hundreds, the scoreboard's plates clacking over, a tock
for every ball on the racks, the roar when India win. Music: an original tune on a plucked string over a drone with
hand drums: a hushed open that bursts into the win, a lament for the King, a ticking build for Mankad, a proud line
for the batting, and a warm close.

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


# the racks (as world.ts stacks them): [first ball, last ball, balls]; the gold ball dropped last
RACKS = [(T["played"], T["tests1"] - 0.1, 24), (T["haul"] - 0.2, T["wickets2"] + 0.2, 12), (T["twenty2"] - 0.1, T["tests2"] + 0.1, 24)]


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


def chirp(rr):
    """a sparrow on the roof of the stand"""
    d = 0.09
    ts = np.arange(int(d * SR)) / SR
    f = (3200 + rr.random() * 900) * (1 + 0.25 * np.sin(np.pi * ts / d))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, 0.005, d * 0.6) * 0.3


def caw(rr):
    """a house crow over the empty ground"""
    d = 0.3
    ts = np.arange(int(d * SR)) / SR
    f = 620 + rr.random() * 120
    x = np.tanh(3 * np.sin(2 * np.pi * f * ts * (1 - 0.15 * ts / d))) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * ts))
    return bandpass(x, 500, 3000) * env(d, 0.01, d * 0.6) * 0.4


def ambience():
    D = N / SR
    birds = Track()
    t = 0.5
    while t < D:
        birds.add(t, chirp(rng), 0.03)
        t += 0.6 + rng.random() * 2.2
    level = curve([(0, 0.8), (SHOT[1], 0.35), (SHOT[2], 1.2), (SHOT[3], 0.8), (SHOT[9], 0.3), (SHOT[10], 0.8), (SHOT[12], 0.6), (SHOT[14], 1.2), (SHOT[16], 0.9), (SHOT[24], 1.3), (SHOT[26], 0.9), (D, 0.9)])
    day = (roar(D, 1) * 0.16 + murmur(D, 4) * 0.45 + applause(D, 300, 5) * 0.1) * level + birds.x * 0.5
    late = (murmur(D, 7) * 0.4 + roar(D, 6) * 0.12 + applause(D, 300, 8) * 0.1) * level + birds.x * 0.6
    # the rest day: wind off the sea, gulls and crows, nobody there
    rr = np.random.default_rng(77)
    sky = Track()
    t = 0.3
    while t < D:
        sky.add(t, gull(rr) if rr.random() < 0.5 else caw(rr), 0.25)
        t += 0.9 + rr.random() * 1.8
    ts = np.arange(N) / SR
    wind = lowpass(bandnoise(D, 60, 1200), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * ts)) * 0.7
    grey = wind + sky.x + birds.x * 0.3
    return day * mask("day") + late * mask("late") + grey * mask("grey")


def crowd_events():
    """cheers, groans and ovations on the beats the picture shows (part of the bed: ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0, cheer=0.0):
        d = b - a
        x = applause(d, dens, seed)
        if cheer:
            x = x + roar(d, seed + 50) * cheer
        tr.add(a, shaped(x, rise, fall), g)

    swell(T["days"] - 0.1, SHOT[3] + 0.3, 0.22, 1700, 0.08, 0.8, 1, 1.0)            # India win (the hook)
    swell(SHOT[7], SHOT[8], 0.1, 1100, 0.4, 0.8, 3, 0.0)                              # the captains walk out
    swell(DELS[0][1] + 0.05, SHOT[16] - 0.1, 0.22, 1700, 0.08, 0.8, 4, 1.0)           # bowled; all out
    swell(SHOT[16], SHOT[17], 0.1, 1200, 0.4, 0.6, 5, 0.0)                            # India's openers
    swell(T["hundred1"] - 0.4, SHOT[19], 0.18, 1600, 0.3, 0.8, 6, 0.7)                # the hundreds
    swell(T["declares"], SHOT[21] - 0.1, 0.1, 1200, 0.3, 0.6, 7, 0.0)                # the declaration
    swell(DELS[1][1] + 0.05, SHOT[22] + 0.2, 0.2, 1700, 0.08, 0.7, 8, 1.0)            # Mankad
    swell(DELS[2][1] + 0.05, SHOT[24] - 0.2, 0.2, 1700, 0.08, 0.7, 9, 1.0)            # Ghulam
    swell(T["india3"] - 0.1, SHOT[26], 0.24, 1800, 0.1, 1.0, 10, 1.1)                 # India win
    swell(SHOT[28] - 0.2, DUR, 0.1, 1500, 0.8, 1.4, 11, 0.3)                          # the close
    return tr.x


# ------------------------------------------------------------------ music
def hit(tr, t, g=0.11, f=60):
    tr.add(t - 0.02, S(bayan(1.6, f, 1.9) * 1.6, sine(1.2, 48, 38) * env(1.2, 0.003, 0.8)), g)


def music():
    tr = Track()
    k = 55
    # the hook: a hushed drone, a heavy stroke on "died", then the win bursts in
    tr.add(0.0, drone(SHOT[2] + 0.3, k - 4), 0.1)
    tr.add(T["died"] - 0.03, S(bayan(1.6, 52, 1.0) * 1.4, sine(1.4, 44, 36) * env(1.4, 0.003, 0.9)), 0.12)
    tr.add(T["stopped"] - 0.03, sitarish(k + 7, 1.4, bend=-0.08), 0.05)
    hit(tr, T["won"], 0.11, 72)
    for i, d in enumerate([0, 4, 7, 12, 16]):
        tr.add(T["won"] + 0.15 + i * 0.09, sitarish(k + 12 + d, 0.8), 0.05)
    # Madras, twenty years, no wins: a steady line, a low stroke on "Not one win"
    tr.add(SHOT[3] - 0.1, drone(SHOT[6] - SHOT[3] + 0.3, k), 0.07)
    tune(tr, SHOT[3] + 0.1, SHOT[5] - 0.1, 96, k, 0.7, [0, 2, 4, 7, 9, 7, 4, 2], 0.5)
    drums(tr, SHOT[3] + 0.1, SHOT[5] - 0.1, 96, 0.5)
    tr.add(T["not"] - 0.03, S(bayan(1.4, 56, 1.0) * 1.3, sitarish(k + 5, 1.4, bend=-0.06)), 0.1)
    # Howard ill, Carr leads them out: lighter
    tr.add(SHOT[6] - 0.1, drone(SHOT[8] - SHOT[6] + 0.3, k + 5), 0.07)
    tune(tr, SHOT[6] + 0.2, SHOT[8] - 0.1, 104, k + 5, 0.7, [0, 4, 7, 9, 7, 4, 2, 4], 0.5)
    drums(tr, SHOT[7], SHOT[8] - 0.1, 104, 0.5)
    # the news, the King, the rest day: a lament
    tr.add(SHOT[8] - 0.1, drone(SHOT[12] - SHOT[8] + 0.3, k - 4), 0.09)
    tune(tr, SHOT[8] + 0.2, SHOT[12] - 0.2, 66, k - 4, 0.6, [7, 5, 4, 2, 0, None, 2, 0], 1)
    tr.add(T["died2"] - 0.03, S(bayan(1.8, 50, 1.0) * 1.4, sine(1.4, 44, 36) * env(1.4, 0.003, 0.9)), 0.11)
    # Mankad waiting: a ticking build into the delivery
    tr.add(SHOT[12] - 0.1, drone(SHOT[15] - SHOT[12] + 0.3, k - 3), 0.09)
    t, gap = SHOT[12] + 0.3, 0.5
    while t < DELS[0][1] - 0.1:
        tr.add(t, bayan(0.25, 66, 1.1), 0.09)
        t += gap
        gap = max(0.15, gap * 0.92)
    for h in [DELS[0][1], DELS[1][1], DELS[2][1]]:
        hit(tr, h, 0.12)
        for i, d in enumerate([0, 4, 7, 12, 16]):
            tr.add(h + 0.15 + i * 0.09, sitarish(k + 12 + d, 0.8), 0.05)
    tr.add(T["n266"] - 0.03, S(*(sitarish(k + 12 + d, 1.6, bend=0.04) for d in [0, 4, 7])), 0.06)
    # India bat: proud
    tr.add(SHOT[15] - 0.1, drone(SHOT[21] - SHOT[15] + 0.3, k), 0.07)
    tune(tr, SHOT[16], SHOT[21] - 0.1, 112, k, 0.8, [0, 4, 7, 12, 11, 9, 7, 9], 0.5)
    drums(tr, SHOT[16], SHOT[21] - 0.1, 112, 0.65)
    for key in ["hundred1", "n130", "n457"]:
        tr.add(T[key] - 0.03, S(bayan(1.2, 72, 1.8) * 1.2, *(sitarish(k + 12 + d, 1.8, bend=0.05) for d in [0, 4, 7, 12])), 0.08)
    # Mankad and Ghulam: driving
    tr.add(SHOT[21] - 0.1, drone(SHOT[24] - SHOT[21] + 0.3, k + 5), 0.07)
    tune(tr, SHOT[21], SHOT[24] - 0.1, 126, k + 5, 0.8, [0, 2, 4, 7, 4, 2, 0, -1], 0.5)
    drums(tr, SHOT[21], SHOT[24] - 0.1, 126, 0.75, True)
    # India win, Mankad's twelve, the series, the gold ball: warm and broad
    hit(tr, T["india3"], 0.13, 74)
    tr.add(SHOT[24] - 0.1, drone(DUR - SHOT[24] + 0.3, k), 0.07)
    tune(tr, SHOT[24] + 0.2, DUR - 0.8, 104, k, 0.75, [0, 4, 7, 9, 12, 9, 7, 4], 0.5)
    drums(tr, SHOT[24] + 0.2, DUR - 0.8, 104, 0.55)
    tr.add(T["victory"] - 0.03, S(bayan(1.8, 70, 1.9) * 1.6, *(sitarish(k + 12 + d, 2.6, bend=0.04) for d in [0, 4, 7, 12, 16])), 0.12)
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


def plate_clack(rr):
    """a tin number plate hung on the scoreboard"""
    f = 600 + rr.random() * 300
    return S(sine(0.05, f, f * 0.7) * env(0.05, 0.0005, 0.02), bandnoise(0.03, 900, 5000) * env(0.03, 0.0004, 0.012) * 0.7)


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.045)
    tr.add(0.0, S(thud(0.9, 80) * 1.3, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.14)  # the cold open
    tr.add(0.15, whirr(1.2), 0.05)                                                 # the halyard running down
    footsteps(tr, SHOT[7] + 0.1, SHOT[8] - 0.1, 0.45, 0.04)                        # the captains walking out
    footsteps(tr, SHOT[8] + 0.05, SHOT[9] - 0.1, 0.2, 0.06)                        # the telegram boy running
    tr.add(T["george"] - 0.1, whirr(1.4), 0.05)                                    # the flag lowered
    footsteps(tr, SHOT[16] + 0.1, SHOT[17] - 0.1, 0.45, 0.04)                      # India's openers
    for rel, hit_t, _kind, _who in DELS:                                           # the run-up, the bounce, the stumps
        footsteps(tr, rel - 0.8, rel - 0.3, 0.24, 0.05)
        tr.add(rel - 0.05, whoosh(0.3, 1600, 500), 0.03)
        tr.add(rel + 0.8 * (hit_t - rel), thud(0.18, 300), 0.07)
        tr.add(hit_t - 0.08, whoosh(0.2, 900, 3000), 0.05)
        tr.add(hit_t, wood_clatter(), 0.26)
    rr = np.random.default_rng(31)
    for i in [5, 10, 15, 20, 23]:                                                  # the scoreboard plates
        for j in range(3):
            tr.add(SHOT[i] + 0.25 + j * 0.13, plate_clack(rr), 0.07)
    for a, b, n in RACKS:                                                          # a tock for every ball on the racks
        for i in range(n):
            tr.add(a + (b - a) * i / max(1, n - 1), ball_tock(rr), 0.08)
    tr.add(T["victory"] - 0.15 + 0.42, ball_tock(rr), 0.16)                        # the gold ball lands
    tr.add(T["victory"] - 0.1, pop(900, 0.1), 0.06)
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
    held = curve([(0, 0.7), (DELS[0][1] - 0.1, 0.7), (DELS[0][1], 0.55), (SHOT[16], 0.6), (SHOT[16] + 0.3, 0.7), (T["india3"] - 0.1, 0.7), (T["india3"], 0.55), (SHOT[26], 0.6), (DUR + 2, 0.7)])
    under = bed * duck * held + fx * (0.6 + 0.4 * duck) * (0.4 + 0.6 * held)
    mono = under + v
    marks = [0, SHOT[2], SHOT[3], SHOT[6], SHOT[8], SHOT[10], SHOT[12], SHOT[14], SHOT[16], SHOT[19], SHOT[21], SHOT[24], SHOT[26], SHOT[28], VEND]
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
