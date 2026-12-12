"""Sound for DR. DID YOU KNOW: THE INNINGS NOBODY CAN WATCH (Kapil Dev's 175* v Zimbabwe, Tunbridge Wells, 18 June 1983).
No samples, numpy only. The Nevill Ground: a small summer crowd in deckchairs, birdsong and the wind in the trees, a
hush and a run-up for each ball, leather on willow, the pad, the stumps, polite applause and then real cheering as
Kapil attacks; the scoreboard tiles clacking; the shower (water, a door flung open); the hurried walk out (studs on
the pavilion steps, then grass); the run between the wickets; the frozen dressing room (a clock, the crowd roaring
through the wall, a creaking bench); the living-room TV hissing snow; the roar under the Lord's balcony; the empty TV
scaffold (wind, a flapping sheet). Music: an original tune on a plucked string over a drone with hand-drum strokes:
light for June 1983, falling with each wicket, comic in the shower, driving as he attacks, held breath in the dressing
room, full and bright for 175*, stopping at "the twist", warm for the memories.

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
DELS = TL["dels"]          # [release, contact, kind]
HITS = TL["hits"]          # [t0, t1, along the ground]
RUN0, RUN1 = TL["RUN0"], TL["RUN1"]
SHOT = {i: c[0] for i, c in enumerate(TL["cuts"])}
rng = np.random.default_rng(12)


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


def warble(rr):
    """an English garden bird: a quick run of fluting notes"""
    out = []
    f = 1800 + rr.random() * 900
    for _ in range(int(3 + rr.random() * 5)):
        d = 0.05 + rr.random() * 0.07
        f2 = f * (0.85 + rr.random() * 0.35)
        out.append(sine(d, f, f2, vib=0.02, vib_rate=40) * env(d, 0.006, d * 0.7))
        out.append(np.zeros(int((0.015 + rr.random() * 0.03) * SR)))
        f = f2
    return np.concatenate(out)


def coo():
    a = sine(0.22, 420, 380, vib=0.06, vib_rate=28) * env(0.22, 0.03, 0.2)
    b = sine(0.35, 400, 330, vib=0.08, vib_rate=24) * env(0.35, 0.04, 0.3)
    return lowpass(np.concatenate([a, np.zeros(int(0.05 * SR)), b]), 900)


def tick():
    return S(bandnoise(0.012, 2000, 7000) * env(0.012, 0.0005, 0.006), sine(0.04, 1800) * env(0.04, 0.0005, 0.02) * 0.3)


def wind(dur, seed=3):
    """wind in the trees: slow swells of filtered noise"""
    rr = np.random.default_rng(seed)
    ts = np.arange(int(dur * SR)) / SR
    sw = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * ts + rr.random() * 6) * np.sin(2 * np.pi * 0.047 * ts + rr.random() * 6)
    return bandpass(bandnoise(dur, 150, 3000), 250, 1400) * sw


def flap(dur, seed=4):
    """a canvas sheet flapping in the wind"""
    rr = np.random.default_rng(seed)
    tr = Track(int(dur * SR) + SR)
    t = 0.1
    while t < dur:
        d = 0.04 + rr.random() * 0.05
        tr.add(t, lowpass(bandnoise(d, 80, 2000), 900) * env(d, 0.002, d * 0.4), 0.6 + 0.4 * rr.random())
        t += 0.09 + rr.random() * 0.35
    return tr.x[: int(dur * SR)]


def ambience():
    ts = np.arange(N) / SR
    D = N / SR
    # the Nevill: a small crowd talking among itself, hushed for each ball, birds, the wind in the trees
    hush = [(0, 0.5)]
    for rel, hit, _ in DELS:
        hush += [(rel - 1.6, 0.5), (rel - 0.5, 0.22), (hit + 0.5, 0.22), (hit + 1.2, 0.5)]
    hush += [(T["but"] - 0.2, 0.5), (T["but"] + 0.3, 0.3), (T["so2"], 0.3), (T["so2"] + 0.6, 0.5), (D, 0.5)]
    hush.sort()
    talk = murmur(D) * curve(hush)
    birds = Track()
    t = 0.7
    while t < D:
        birds.add(t, warble(rng) if rng.random() < 0.7 else coo(), 0.03 if rng.random() < 0.7 else 0.02)
        t += 0.9 + rng.random() * 1.8
    trees = wind(D) * 0.09
    # the TV scaffold: the wind up there, and the sheet over the camera flapping
    sheet = fit(flap(D), N) * (window(SHOT[24], SHOT[25]) + window(SHOT[26], SHOT[27])) * 0.1
    gust = wind(D, 7) * (window(SHOT[24], SHOT[25]) + window(SHOT[26], SHOT[27])) * 0.12
    nevill = talk * 0.32 + birds.x + trees + sheet + gust
    # the dressing room: a clock, the crowd roaring through the wall (Kapil is out there hitting fours)
    clock = Track()
    t = SHOT[17]
    while t < SHOT[19]:
        clock.add(t, tick(), 0.07)
        t += 0.5
    room = lowpass(bandnoise(D, 30, 400), 120) * 0.05
    through = Track()
    for k, c in enumerate([SHOT[17] + 0.5, T["superst"] - 0.4, T["getUp"] + 0.1]):
        through.add(c, lowpass(S(roar(1.6, 20 + k), applause(1.6, 600, 30 + k) * 0.6), 500) * env(1.6, 0.15, 1.2, 2.5), 0.22)
    # the shower: water hissing on tiles (and splashing on him)
    water = bandpass(bandnoise(D, 600, 9000), 1200, 7000) * (0.85 + 0.15 * np.sin(2 * np.pi * 7 * ts)) * window(SHOT[8], SHOT[9]) * 0.16
    dress = room + clock.x + through.x + water
    # the living room: a mains hum; the TV hissing snow
    static = bandpass(bandnoise(D, 300, 12000), 1500, 9000) * (0.9 + 0.1 * np.sin(2 * np.pi * 50 * ts)) * 0.3
    home = lowpass(bandnoise(D, 40, 200), 110) * 0.05 + static
    # Lord's: a full ground roaring
    lords = (roar(D, 9) * 0.35 + applause(D, 1500, 40) * 0.25) * curve([(0, 1), (SHOT[23], 0.8), (T["cup"], 1.2), (D, 1)])
    return nevill * mask("nevill") + dress * mask("dress") + home * mask("home") + lords * mask("lords")


def crowd_events():
    """applause and cheering on the beats the picture shows (part of the bed: ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0, cheer=0.0):
        d = b - a
        x = applause(d, dens, seed)
        if cheer:
            x = x + roar(d, seed + 50) * cheer
        tr.add(a, shaped(x, rise, fall), g)

    hit0 = DELS[0][1]
    swell(hit0 + 0.05, hit0 + 1.6, 0.2, 900, 0.15, 0.9, 1, 0.5)                       # the hook flies into the trees
    swell(DELS[1][1] + 0.1, T["then1"] + 0.4, 0.08, 400, 0.2, 0.6, 2)                 # polite applause for the wicket
    swell(28.55, 30.4, 0.24, 1400, 0.15, 0.8, 3, 0.6)                                  # the four, the six
    swell(DELS[3][1] + 0.1, DELS[3][1] + 1.3, 0.07, 400, 0.2, 0.6, 4)                  # another wicket
    swell(RUN0 - 0.3, 41.0, 0.12, 800, 0.5, 0.8, 5, 0.3)                               # the stand
    swell(T["one75"] - 0.35, T["sixteen"] + 0.3, 0.28, 1600, 0.25, 0.8, 6, 0.8)        # 175 not out
    swell(T["india2"] - 0.25, T["week"] - 0.05, 0.26, 1500, 0.2, 0.6, 7, 0.8)          # India won
    swell(68.05, 71.3, 0.15, 1200, 0.2, 1.2, 8, 0.6)                                    # the memory six
    swell(T["follow"] - 0.1, DUR, 0.1, 700, 1.0, 1.6, 9)
    # the appeals: the fielders' shout for the lbw and for the bowled
    for c in [DELS[1][1] + 0.08, DELS[3][1] + 0.1]:
        tr.add(c, bandpass(roar(0.7, 11), 400, 1400) * env(0.7, 0.03, 0.5, 2.2), 0.18)
    return tr.x


# ------------------------------------------------------------------ music: a plucked string over a drone, hand drums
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


def music():
    tr = Track()
    k = 62   # D
    # the hook: a drone and a low drum pulse; a big stroke as the ball flies
    tr.add(0.0, drone(SHOT[2] + 0.3, k), 0.1)
    for i in range(4):
        tr.add(0.12 + i * 0.66, bayan(0.5, 82, 1.2), 0.11)
    tr.add(DELS[0][1] - 0.02, S(bayan(1.4, 70, 1.6) * 1.4, sine(1.4, 55, 40) * env(1.4, 0.003, 1.0)), 0.16)
    tune(tr, DELS[0][1] + 0.1, SHOT[2], 150, k, 0.8, [7, 9, 11, 14], 0.5)
    # (the TV: no music, only the hiss)
    # June 1983, Tunbridge Wells: the tune, light
    tr.add(SHOT[3] - 0.1, drone(SHOT[5] - SHOT[3] + 0.3, k), 0.07)
    tune(tr, SHOT[3], SHOT[5] - 0.1, 104, k, 0.8)
    drums(tr, SHOT[3] + 60 / 104 * 4, SHOT[5] - 0.1, 104, 0.7)
    # the collapse: the tune falls, a step down on each wicket, a low thump on "five down"
    tr.add(SHOT[5] - 0.1, drone(SHOT[8] - SHOT[5] + 0.2, k - 2), 0.07)
    for j, c in enumerate([T["zero"], T["srik"], T["amar"], T["patil"], T["yash"]]):
        tr.add(c - 0.03, sitarish(k + 12 - 3 * j, 0.9, bend=0.05), 0.06)
        tr.add(c - 0.03, bayan(0.5, 90 - 6 * j, 1.1), 0.07)
    tr.add(T["fiveDown"] - 0.03, S(bayan(1.6, 62, 1.05) * 1.5, sine(1.6, 49, 41) * env(1.6, 0.003, 1.2)), 0.16)
    # the shower: a comic, bouncy little figure; it stops dead at the knock
    t, i = SHOT[8], 0
    while t < T["shower"] - 0.45:
        tr.add(t, sitarish(k + 12 + [0, 7, 4, 7][i % 4], 0.25), 0.04)
        if i % 2 == 0:
            tr.add(t, bayan(0.25, 130, 1.5), 0.05)
        t += 0.24
        i += 1
    tr.add(T["shower"] - 0.42, sweepnoise(0.25, 2400, 300, 0.4) * np.hanning(int(0.25 * SR)), 0.05)
    # rushed out: the drums pick up
    drums(tr, SHOT[9] + 0.1, SHOT[10], 132, 0.8)
    tr.add(SHOT[9], drone(SHOT[14] - SHOT[9], k), 0.06)
    # he attacked: driving, the tune over the drums; accents on the four and the six; a dip for each partner out
    drums(tr, SHOT[10], SHOT[17] - 0.1, 132, 1.0, True)
    tune(tr, SHOT[10], DELS[3][1] - 0.1, 132, k, 0.9, [7, 9, 7, 4, 5, 7, 9, 11, 12, 11, 9, 7, 9, 7, 5, 4], 0.5)
    for c in [DELS[2][1], HITS[2][0]]:
        tr.add(c - 0.02, S(bayan(0.9, 75, 1.7) * 1.3, sitarish(k + 24, 0.9, bend=0.06)), 0.1)
    tr.add(DELS[3][1] - 0.02, S(bayan(1.0, 66, 1.05), sitarish(k + 9, 1.0)), 0.08)
    for c in [T["s78"], T["s140"]]:
        tr.add(c, sitarish(k + 10, 0.8), 0.05)
    # Kirmani: the tune again, climbing, to "unbroken"
    tr.add(SHOT[14], drone(SHOT[17] - SHOT[14], k), 0.06)
    tune(tr, SHOT[15], T["unbroken"] - 0.1, 132, k, 0.9, [4, 5, 7, 9, 7, 9, 11, 12], 0.5)
    tr.add(T["unbroken"] - 0.03, S(*(sitarish(k + 12 + d, 1.6) for d in [0, 4, 7, 12])), 0.05)
    tr.add(T["unbroken"] - 0.03, bayan(1.2, 70, 1.8), 0.12)
    # the dressing room: nobody moves: only the drone and a held, ticking note
    tr.add(SHOT[17], drone(SHOT[19] - SHOT[17] + 0.1, k - 5), 0.05)
    t = SHOT[17] + 0.25
    while t < SHOT[19] - 0.3:
        tr.add(t, sitarish(k + 19, 0.35), 0.018)
        t += 1.0
    # 175 not out: the full tune, bright; on through the records and the win
    tr.add(SHOT[19] - 0.05, S(bayan(1.5, 70, 1.8) * 1.5, *(sitarish(k + 12 + d, 2.0, bend=0.05) for d in [0, 4, 7, 12, 16])), 0.1)
    tr.add(SHOT[19], drone(SHOT[23] - SHOT[19] + 0.4, k), 0.07)
    tune(tr, SHOT[19] + 0.3, SHOT[23] - 0.1, 120, k, 1.0, [7, 9, 11, 12, 11, 9, 7, 9, 11, 12, 14, 12, 11, 9, 7, 4], 0.5)
    drums(tr, SHOT[19] + 0.3, SHOT[23] - 0.1, 120, 0.9, True)
    # Lord's: the swell, the tune an octave up
    tr.add(SHOT[23] - 0.1, drone(SHOT[24] - SHOT[23] + 0.3, k + 5), 0.09)
    tune(tr, SHOT[23], SHOT[24] - 0.25, 120, k + 5, 1.0, [0, 4, 7, 9, 7, 9, 11, 14], 0.5)
    tr.add(T["cup"] - 0.03, S(bayan(1.6, 72, 1.8) * 1.6, *(sitarish(k + 17 + d, 2.2, bend=0.05) for d in [0, 4, 7, 12])), 0.11)
    # but here's the twist: the music stops; a low drone and a sparse, uncertain figure
    tr.add(SHOT[24], S(sine(1.8, 46, 41) * env(1.8, 0.003, 1.2), bayan(1.8, 60, 0.9)), 0.12)
    tr.add(SHOT[24] + 0.2, drone(SHOT[27] - SHOT[24], k - 7), 0.05)
    for j, c in enumerate(np.arange(T["never"], SHOT[27] - 0.6, 1.25)):
        tr.add(c, sitarish(k + 12 + [7, 5, 3, 2, 0, -2][j % 6], 1.1, bend=0.03), 0.028)
    # the memories: warm and slow; a lift for the six; the tune to the end
    tr.add(SHOT[27] - 0.1, drone(DUR - SHOT[27] + 0.2, k), 0.07)
    tune(tr, SHOT[27], DUR - 1.0, 84, k, 0.85)
    drums(tr, 68.0, DUR - 1.0, 84, 0.6)
    tr.add(68.0 - 0.02, S(bayan(1.2, 72, 1.7), sitarish(k + 24, 1.4, bend=0.05)), 0.08)
    tr.add(T["follow"] - 0.05, S(*(sitarish(k + 12 + d, 2.4) for d in [0, 7, 12, 16])), 0.05)
    return tr.x * 0.6


# ------------------------------------------------------------------ effects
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


def clack():
    """a scoreboard tile flipping over"""
    return S(sine(0.05, 1100, 800) * env(0.05, 0.0005, 0.02), bandnoise(0.03, 1500, 5000) * env(0.03, 0.0003, 0.012) * 0.6, thud(0.08, 500) * 0.6)


def creak(d=0.6, f0=170):
    ts = np.arange(int(d * SR)) / SR
    f = f0 + 70 * np.sin(2 * np.pi * 1.8 * ts)
    return lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 31 * ts) > 0), 1600) * env(d, 0.03, d * 0.8) * 0.5


def whirr(d):
    ts = np.arange(int(d * SR)) / SR
    return lowpass(bandnoise(d, 80, 1600), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 22 * ts)) * np.hanning(len(ts))


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.05)
    tr.add(0.0, S(thud(0.9, 80) * 1.3, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.18)  # the cold open
    # the scoreboard: 9 -> 17, 4 -> 5 wickets; 77 -> 78, 6 -> 7; 78 -> 140, 7 -> 8 (tile by tile, as the board rolls)
    for c in [T["s17"] + 0.12, T["s17"] + 0.22, T["five0"] + 0.05, T["s78"] + 0.1, T["seven"], T["s140"] + 0.05, T["s140"] + 0.15,
              T["s140"] + 0.25, T["eight"]]:
        tr.add(c + 0.12, clack(), 0.1)
    # each delivery: the run-up, the ball pitching, then bat, pad or stumps
    for rel, hit, kind in DELS:
        footsteps(tr, rel - 2.0, rel - 0.55, 0.3, 0.05)
        tr.add(rel - 0.05, whoosh(0.3, 1600, 500), 0.03)
        tr.add(rel + 0.72 * (hit - rel), thud(0.18, 300), 0.07)
        if kind == "bat":
            tr.add(hit, crack(), 0.3)
        elif kind == "pad":
            tr.add(hit, pad_thud(), 0.22)
        else:
            tr.add(hit, wood_clatter(), 0.3)
    tr.add(HITS[2][0], crack(), 0.3)                                               # the six off the next ball
    for t0, t1, ground in HITS:                                                    # the ball through the air
        if not ground:
            tr.add(t0 + 0.05, whirr(min(1.4, t1 - t0)), 0.05)
    # the shower: the door flung open, a slap of wet feet
    tr.add(T["shower"] - 0.55, S(thud(0.4, 220) * 1.3, creak(0.35, 230) * 0.6), 0.14)
    tr.add(T["shower"] - 0.1, pop(900, 0.08), 0.05)
    # rushed out: studs on the wooden steps, then the grass, hurrying
    footsteps(tr, SHOT[9] + 0.05, SHOT[9] + 0.9, 0.24, 0.07, "wood")
    footsteps(tr, SHOT[9] + 0.9, SHOT[10] - 0.1, 0.25, 0.07)
    # Kirmani walks out; gloves touch; they run
    footsteps(tr, SHOT[15] + 0.1, 37.0, 0.42, 0.05)
    tr.add(37.45, S(thud(0.1, 600), bandnoise(0.04, 400, 2500) * env(0.04, 0.001, 0.015) * 0.5), 0.08)
    footsteps(tr, RUN0, RUN1, 0.19, 0.06)
    # the dressing room: the bench creaks as Srikkanth starts to rise (and sits back down)
    tr.add(T["allowed"] - 0.25, creak(0.7, 150), 0.07)
    tr.add(T["getUp"] + 0.3, creak(0.5, 130), 0.06)
    # the wagon wheel: a tick for each four, a pop for each six
    for i in range(16):
        tr.add(T["sixteen"] + 0.02 + i * 0.05, tick(), 0.05)
    for i in range(6):
        tr.add(T["six"] + 0.02 + i * 0.12, pop(600 + i * 70, 0.12), 0.06)
    # the chart: each bat grows with a rising sweep and lands with a thunk; a chime as Kapil's passes the record
    tr.add(T["highest"] - 0.05, sweepnoise(0.55, 200, 1200, 0.3) * np.hanning(int(0.55 * SR)), 0.05)
    tr.add(T["highest"] + 0.5, thud(0.3, 200), 0.12)
    tr.add(T["oneDay"] - 0.2, sweepnoise(0.9, 200, 1800, 0.3) * np.hanning(int(0.9 * SR)), 0.06)
    tr.add(T["oneDay"] + 0.7, S(thud(0.4, 180) * 1.3, bell(1568, 1.2) * 0.3), 0.14)
    # Lord's: the trophy raised: a bright shimmer
    tr.add(T["lords"] + 0.2, S(bell(2093, 1.6), bell(2637, 1.4) * 0.5, bell(3136, 1.2) * 0.3), 0.04)
    # the twist: the TV snaps to static; a channel click
    tr.add(SHOT[2] - 0.02, S(pop(2400, 0.04), bandnoise(0.05, 1000, 8000) * env(0.05, 0.001, 0.02)), 0.08)
    tr.add(SHOT[25] - 0.02, S(pop(2400, 0.04), bandnoise(0.05, 1000, 8000) * env(0.05, 0.001, 0.02)), 0.08)
    tr.add(T["follow"], pop(1000, 0.1), 0.12)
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
    bed = ambience() * 0.3 + crowd_events() + music()
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    under = bed * duck + fx * (0.6 + 0.4 * duck)
    mono = under + v
    marks = [0, SHOT[3], SHOT[5], SHOT[8], SHOT[10], SHOT[15], SHOT[17], SHOT[19], SHOT[23], SHOT[24], SHOT[27], VEND]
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
