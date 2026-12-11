"""Sound for THE CHICKEN THAT LIVED WITHOUT A HEAD: a Colorado farm in 1945 (breeze, hens, a far-off rooster, a screen
door), dusk crickets, an x-ray room hum, a farm kitchen (clock, kettle), the road (an old pickup), a sideshow (crowd,
calliope, coins), a desk (flash, stamp), an Arizona motel at night (crickets, neon buzz) and the Fruita festival (crowd,
party horns). SFX on the story beats from timing.py (the same word times the picture uses); a jaunty banjo-and-bass
country shuffle that stops dead for the axe, turns to a blippy x-ray arpeggio, a carnival waltz at the sideshow, a
music box for the night in Arizona and a bright brass finish. The ElevenLabs narration (voice Brian) on top with
ducking. Prints voice-over-bed levels per section (target: bed 10+ dB under).

    python3 scripts/audio.py out/mix.wav        # needs voice/brian.mp3
"""
import os
import subprocess
import sys
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "stickman", "the_line"))
import numpy as np  # noqa: E402
from audio import pluck, bell, bandnoise, sweepnoise, sine, env, midi, SR  # noqa: E402
import timing  # noqa: E402
from timing import T, SHOTS, DUR, VEND, VOFF, HOOK_END  # noqa: E402

PROJ = timing.PROJ
N = int(DUR * SR) + SR
rng = np.random.default_rng(11)
inT = lambda t, a, b: a <= t < b  # noqa: E731
# sound "places" per shot
PLACE = dict(hook="day", strut="day", dusk="dusk", shadow="dusk", shock="dusk", morning="day", xray="xray", feed="kitchen", named="kitchen",
             scale="kitchen", road="road", tent="tent", magazine="desk", insured="desk", motel="night", room="room", dropper="night",
             fest="fest", legend="fest", end="fest")
SETS = [(a, b, PLACE[n]) for a, b, s, n in SHOTS]
SEC = [(a, b, n) for a, b, s, n in SHOTS]
CUTS = [a for a, b, s, n in SHOTS[1:]]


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


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


def highpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (fc / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X, len(x))


def mask(name):
    ts = np.arange(0, N / SR, 0.01)
    m = np.array([1.0 if any(a <= t < b and s == name for a, b, s in SETS) else 0.0 for t in ts])
    m = np.convolve(m, np.ones(6) / 6, "same")
    return np.interp(np.arange(N) / SR, ts, m)


def S(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[: len(p)] += p
    return out


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, 0.08)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.2)


def tink(f):
    return S(sine(0.18, f, f * 1.003) * env(0.18, 0.0005, 0.08) * 0.6, sine(0.12, f * 2.76) * env(0.12, 0.0005, 0.04) * 0.3)


def tick():
    return S(bandnoise(0.012, 2000, 7000) * env(0.012, 0.0005, 0.006), sine(0.04, 1800) * env(0.04, 0.0005, 0.02) * 0.3)


# ------------------------------------------------------------------ creatures
def cluck(rr, n=None):
    """a hen's 'buk-buk-buk': short, nasal, falling blips"""
    out = []
    for k in range(n or (2 + int(rr.random() * 3))):
        d = 0.06 + rr.random() * 0.04
        f0 = 520 + rr.random() * 180
        x = sine(d, f0 * 1.15, f0 * 0.8, vib=0.05, vib_rate=60)
        x = S(x, sine(d, f0 * 2.3, f0 * 1.7) * 0.4, bandnoise(d, 800, 2500) * 0.25)
        out.append(x * env(d, 0.004, d * 0.7))
        out.append(np.zeros(int((0.06 + rr.random() * 0.06) * SR)))
    if rr.random() < 0.3:   # the drawn-out "ba-gawk"
        d = 0.32
        out.append(S(sine(d, 700, 980, vib=0.04, vib_rate=40), sine(d, 1400, 1900) * 0.3) * env(d, 0.02, d * 0.7))
    return np.concatenate(out)


def crow():
    """a distant rooster: cock-a-doodle-doo, in four rising/falling glides"""
    parts = []
    for f0, f1, d in [(600, 700, 0.14), (700, 760, 0.14), (780, 900, 0.18), (900, 620, 0.75)]:
        x = S(sine(d, f0, f1, vib=0.03, vib_rate=35), sine(d, f0 * 2, f1 * 2) * 0.35, bandnoise(d, 900, 3000) * 0.15)
        parts.append(x * env(d, 0.01, d * 0.85))
    return lowpass(np.concatenate(parts), 2500)


def flap(d=0.6, rate=14):
    ts = np.arange(int(d * SR)) / SR
    return bandnoise(d, 300, 3500) * np.clip(np.sin(2 * np.pi * rate * ts), 0, 1) ** 3 * env(d, 0.01, d * 0.9)


def scratch():
    return bandnoise(0.05, 1500, 6000) * env(0.05, 0.001, 0.03)


def step():
    return S(lowpass(bandnoise(0.08, 60, 1500), 700) * env(0.08, 0.001, 0.04), bandnoise(0.03, 2000, 6000) * env(0.03, 0.001, 0.015) * 0.3)


def engine(a, b, g):
    n = int((b - a) * SR)
    ts = np.arange(n) / SR
    f = 30 + 5 * np.sin(2 * np.pi * 0.3 * ts)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = lowpass((np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 2) * 0.4) * (0.7 + 0.3 * np.sin(ph / 4)), 500) + lowpass(bandnoise((b - a), 50, 900), 300) * 0.4
    e = np.clip(np.minimum(ts / 0.3, (b - a - ts) / 0.3), 0, 1)
    return a, x * e * g


# ------------------------------------------------------------------ places
def ambience():
    ts = np.arange(N) / SR
    breeze = lowpass(bandnoise(N / SR, 60, 1800), 700) * 0.07 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.08 * ts))
    birds = Track()
    t = 0.4
    while t < DUR:
        d = 0.05 + rng.random() * 0.07
        f0 = 2800 + rng.random() * 1500
        birds.add(t, sine(d, f0, f0 * 1.2) * env(d, 0.004, d * 0.8), 0.02)
        t += 0.4 + rng.random() * 1.4
    hens = Track()
    t = 0.3
    while t < DUR:
        hens.add(t, cluck(rng), 0.035)
        t += 0.9 + rng.random() * 1.6
    crick = Track()
    t = 0.0
    while t < DUR:
        f = 4300 + rng.random() * 400
        for k in range(3):
            crick.add(t + k * 0.045, sine(0.03, f) * env(0.03, 0.003, 0.02), 0.012)
        t += 0.32 + rng.random() * 0.25
    day = breeze + birds.x + hens.x
    dusk = breeze * 0.7 + crick.x + hens.x * 0.4
    hum = (sine(N / SR, 60) * 0.03 + sine(N / SR, 120) * 0.015 + bandnoise(N / SR, 3000, 8000) * 0.003)
    clock = Track()
    t = 0.0
    while t < DUR:
        clock.add(t, tick(), 0.05)
        t += 0.5
    kitchen = clock.x + lowpass(bandnoise(N / SR, 40, 400), 200) * 0.02 + birds.x * 0.25
    road = lowpass(bandnoise(N / SR, 80, 3000), 1200) * 0.09
    murmur = Track()
    t = 0.0
    while t < DUR:
        d = 0.3 + rng.random() * 0.5
        f0 = 140 + rng.random() * 120
        murmur.add(t, lowpass(S(sine(d, f0, f0 * (0.9 + rng.random() * 0.25), vib=0.08, vib_rate=5), bandnoise(d, 300, 2000) * 0.3), 1500) * env(d, 0.05, d * 0.7), 0.02)
        t += 0.05 + rng.random() * 0.12
    tent = murmur.x + breeze * 0.4
    desk = lowpass(bandnoise(N / SR, 40, 400), 200) * 0.02 + clock.x * 0.5
    buzz = (np.sign(np.sin(2 * np.pi * 120 * ts)) * 0.004 + bandnoise(N / SR, 2000, 6000) * 0.0015) * (0.7 + 0.3 * (np.sin(2 * np.pi * 0.7 * ts) > 0))
    night = crick.x * 1.2 + buzz + breeze * 0.4
    room = buzz * 1.4 + crick.x * 0.4
    cheer = murmur.x * 2.2 + breeze * 0.4
    return (day * mask("day") + dusk * mask("dusk") + hum * mask("xray") + kitchen * mask("kitchen") + road * mask("road") + tent * mask("tent")
            + desk * mask("desk") + night * mask("night") + room * mask("room") + cheer * mask("fest"))


# ------------------------------------------------------------------ music
def bass(m, d):
    f = midi(m)
    return lowpass(S(sine(d, f), sine(d, 2 * f) * 0.35, sine(d, 3 * f) * 0.1), 600) * env(d, 0.005, d * 0.5)


def banjo(m, d=0.25):
    return pluck(midi(m), d, bright=0.85) * env(d, 0.001, d * 0.5)


def brush():
    return bandnoise(0.09, 2500, 9000) * env(0.09, 0.003, 0.05)


def kick():
    return sine(0.2, 110, 45) * env(0.2, 0.001, 0.12)


def shuffle(tr, a, b, bpm=124, key=55, g=1.0, roll=True):
    """country shuffle: bass on 1 & 3 (root-fifth), banjo roll in eighths, brushes on 2 & 4"""
    beat = 60 / bpm
    prog = [0, 0, 5, 5, 0, 0, 7, 7, 0, 0, 5, 5, 7, 7, 0, 0]
    pat = [0, 4, 7, 12, 7, 4, 7, 12]
    t, i = a, 0
    while t < b - 0.05:
        r = prog[(i // 2) % 16]
        if i % 2 == 0:
            tr.add(t, bass(key - 12 + r + (7 if i % 4 == 2 else 0), beat * 0.8), 0.16 * g)
        else:
            tr.add(t, brush(), 0.05 * g)
        if roll:
            for h in range(2):
                tr.add(t + h * beat / 2 + (0.03 if h else 0), banjo(key + 12 + r + pat[(2 * i + h) % 8], beat * 0.6), 0.04 * g * (1.0 if h == 0 else 0.7))
        t += beat
        i += 1


def music():
    tr = Track()
    beat = 60 / 124
    # the hook: a twangy banjo run up and a stomp on "lost his head", then the shuffle
    for k, m in enumerate([67, 71, 74, 79, 83]):
        tr.add(0.05 + k * 0.07, banjo(m, 0.3), 0.06)
    tr.add(0.45, S(bass(43, 0.6), kick() * 1.4), 0.22)
    tr.add(T["lost"], S(kick() * 1.6, bass(43, 0.4)), 0.2)
    shuffle(tr, 0.5, T["swung"] - 0.25, 124, 55, 0.9)
    # the axe: music cuts out; a held low note under the shadow; a comic plunk-plunk-boing on "didn't die"
    tr.add(T["swung"] - 0.1, sine(T["but"] - T["swung"] + 0.4, midi(31)) * env(T["but"] - T["swung"] + 0.4, 0.3, 1.0), 0.12)
    tr.add(T["die"] - 0.05, banjo(62, 0.3), 0.07)
    tr.add(T["die"] + 0.15, banjo(57, 0.3), 0.07)
    tr.add(T["die"] + 0.35, sine(0.5, 300, 900, vib=0.1, vib_rate=14) * env(0.5, 0.005, 0.4), 0.05)
    # next morning: the shuffle again, lighter
    shuffle(tr, T["next"] - 0.1, T["axe2"] - 0.2, 124, 55, 0.7)
    tr.add(T["peck"] + 0.4, S(banjo(55, 0.4), banjo(54, 0.4)), 0.06)
    # x-ray: a glassy, blippy arpeggio and a pulse
    t, i = T["axe2"] - 0.1, 0
    while t < T["so"] - 0.2:
        ch = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]][(i // 16) % 4]
        tr.add(t, sine(0.15, midi(ch[i % 4] + 12)) * env(0.15, 0.003, 0.1), 0.03)
        if i % 8 == 0:
            tr.add(t, sine(1.0, midi(ch[0] - 12)) * env(1.0, 0.05, 0.9), 0.06)
        t += 0.125
        i += 1
    # feeding, naming, growing: the shuffle builds; a ding on "Mike", a rising run on the weight
    shuffle(tr, T["so"] - 0.1, T["tour"] - 0.1, 124, 55, 0.75)
    tr.add(T["mike"], S(bell(1568, 1.0), bell(2093, 1.0) * 0.5), 0.05)
    for k in range(10):
        tr.add(T["two"] + 0.2 + k * (T["eight"] - T["two"]) / 10, banjo(67 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][k], 0.3), 0.05)
    # the tour: faster, with a train-beat
    shuffle(tr, T["tour"] - 0.1, T["people"] - 0.1, 144, 57, 0.9)
    # the sideshow: a calliope waltz
    t, i = T["people"] - 0.1, 0
    wb = 0.24
    mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 77, 74]
    while t < T["life"] - 0.15:
        r = [48, 53, 55, 48][(i // 3) % 4]
        tr.add(t, bass(r, wb * 0.9) if i % 3 == 0 else S(sine(wb * 0.6, midi(r + 16)), sine(wb * 0.6, midi(r + 19))) * env(wb * 0.6, 0.003, wb * 0.3), 0.1 if i % 3 == 0 else 0.025)
        tr.add(t, S(sine(wb * 0.9, midi(mel[i % 16])), sine(wb * 0.9, midi(mel[i % 16]) * 2) * 0.3) * env(wb * 0.9, 0.01, wb * 0.6), 0.035)
        t += wb
        i += 1
    # magazine, insurance: the shuffle, proud
    shuffle(tr, T["life"] - 0.1, T["but47"] - 0.15, 124, 55, 0.8)
    # Arizona, 1947: a slow music box in A minor, sparse
    t, i = T["but47"], 0
    box = [69, 72, 76, 72, 71, 74, 77, 74, 69, 72, 76, 79, 77, 76, 74, 71]
    while t < T["today"] - 0.3:
        tr.add(t, bell(midi(box[i % 16] + 12), 1.2), 0.03)
        if i % 4 == 0:
            tr.add(t, sine(1.8, midi([45, 41, 43, 40][(i // 4) % 4])) * env(1.8, 0.2, 1.6), 0.05)
        t += 0.42
        i += 1
    # the festival: bright brass-ish fanfare, then the shuffle big to the end
    for k, m in enumerate([67, 72, 76, 79]):
        tr.add(T["today"] + 0.05 + k * 0.1, S(sine(0.5, midi(m)), sine(0.5, midi(m) * 2) * 0.5, sine(0.5, midi(m) * 3) * 0.25) * env(0.5, 0.02, 0.4), 0.05)
    shuffle(tr, T["today"] + 0.45, DUR - 1.0, 124, 55, 1.0)
    tr.add(T["legend"] - 0.05, S(*(S(sine(1.8, midi(m)), sine(1.8, midi(m) * 2) * 0.4) * env(1.8, 0.03, 1.6) for m in [55, 59, 62, 67])), 0.06)
    tr.add(DUR - 1.05, S(banjo(67, 0.5), banjo(71, 0.5), banjo(74, 0.5), bass(43, 0.8), kick()), 0.12)
    return tr.x * 0.5


# ------------------------------------------------------------------ sfx
def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.06)
    tr.add(0.0, S(thud(0.8, 90) * 1.4, sine(0.6, 75, 40) * env(0.6, 0.002, 0.4)), 0.2)
    # the hook: Mike's feet scratch along, a flap as he puffs up; the hens' squawk of surprise
    t = 0.1
    while t < 2.3:
        tr.add(t, step(), 0.08)
        t += 0.18
    tr.add(2.35, flap(0.5), 0.09)
    tr.add(2.5, cluck(np.random.default_rng(1), 3), 0.07)
    # the strut: steps
    t = HOOK_END
    while t < T["farm"] - 0.2:
        tr.add(t, step(), 0.05)
        t += 0.2
    # dusk: boots crunch, a screen door, the grab and a squawk
    tr.add(T["lloyd"] - 0.8, S(bandnoise(0.25, 800, 3000) * env(0.25, 0.01, 0.2), thud(0.15, 500)), 0.08)
    t = T["lloyd"] - 0.6
    while t < T["picked"]:
        tr.add(t, step(), 0.09)
        t += 0.4
    tr.add(T["picked"] + 0.45, S(cluck(np.random.default_rng(2), 2), flap(0.6)), 0.1)
    t = T["picked"] + 0.9
    while t < T["swung"] - 0.2:
        tr.add(t, step(), 0.08)
        t += 0.4
    # the axe: a swish and a hard THUNK into the block, then silence
    tr.add(T["axe"] - 0.18, whoosh(0.2, 600, 3000), 0.12)
    tr.add(T["axe"], S(thud(0.4, 400) * 1.6, bandnoise(0.05, 1500, 7000) * env(0.05, 0.0005, 0.03) * 0.8, sine(0.25, 220, 140) * env(0.25, 0.001, 0.15) * 0.4), 0.35)
    # "...didn't die.": flap flap flap, a hop, scratchy feet
    tr.add(T["die"] - 0.15, flap(0.9), 0.12)
    tr.add(T["die"] + 0.65, thud(0.1, 600), 0.08)
    for k in range(5):
        tr.add(T["die"] + 0.8 + k * 0.2, step(), 0.05)
    # morning: a far-off rooster, pecking taps, the coffee mug smashes on the porch
    tr.add(T["next"] + 0.1, crow(), 0.035)
    t = T["next"] + 0.3
    while t < T["peck"] + 0.4:
        tr.add(t, scratch(), 0.05)
        t += 0.17 + rng.random() * 0.25
    tr.add(T["peck"] + 0.42, S(bandnoise(0.35, 1200, 9000) * env(0.35, 0.001, 0.25), *(tink(2400 + 900 * k) * 0.5 for k in range(4)), thud(0.15, 700)), 0.2)
    # x-ray: a scanner sweep, beeps on the jugular and the brain stem, breaths, heartbeats, footsteps
    tr.add(T["axe2"] - 0.1, sweepnoise(0.8, 200, 3000, 0.2) * np.hanning(int(0.8 * SR)), 0.04)
    for a in (T["jugular"], T["brain"]):
        tr.add(a, S(sine(0.12, 1760), sine(0.12, 2640) * 0.4) * env(0.12, 0.002, 0.08), 0.05)
        tr.add(a + 0.16, S(sine(0.12, 1760), sine(0.12, 2640) * 0.4) * env(0.12, 0.002, 0.08), 0.05)
    tr.add(T["jugular"] + 0.6, S(sine(0.3, 300, 200) * env(0.3, 0.005, 0.25)), 0.05)
    for k in range(3):
        tr.add(T["breathing"] - 0.05 + k * 1.26, lowpass(bandnoise(0.6, 200, 2500), 1500) * np.hanning(int(0.6 * SR)), 0.04)
    t = T["heartbeat"]
    while t < T["so"] - 0.2:
        tr.add(t, S(thud(0.12, 120) * 2, sine(0.1, 60, 40) * env(0.1, 0.002, 0.06)), 0.18)
        tr.add(t + 0.2, S(thud(0.1, 120) * 1.5), 0.12)
        t += 0.7
    t = T["walking2"]
    while t < T["so"] - 0.2:
        tr.add(t, step(), 0.05)
        t += 0.35
    # feeding: a drop every 1.26 s (the picture's dropper period), a tiny bloop
    t0 = T["so"] - 0.1
    per = 2 * np.pi / 5
    t = (np.ceil(t0 / per) + 0.32) * per
    while t < T["named"] - 0.2:
        tr.add(t, sine(0.09, 900, 1600) * env(0.09, 0.002, 0.05), 0.04)
        t += per
    # "They named him Mike": a little flap
    tr.add(T["mike"] + 0.02, flap(0.5), 0.07)
    # the scale: the hop, the platform clunk, the needle ticking up
    tr.add(T["two"] - 0.25, thud(0.2, 700), 0.1)
    t = T["two"] + 0.2
    while t < T["eight"] + 0.2:
        tr.add(t, tick(), 0.06)
        t += 0.09
    tr.add(T["eight"] + 0.25, bell(2093, 0.8), 0.05)
    tr.add(T["eight"] + 0.05, flap(0.6), 0.07)
    # on tour: the pickup, a honk
    a, x = engine(T["tour"] - 0.2, T["people"], 0.12)
    tr.add(a, x)
    tr.add(T["america"] + 0.1, S(sine(0.25, 392), sine(0.25, 494), sine(0.25, 784) * 0.3) * env(0.25, 0.01, 0.2), 0.05)
    tr.add(T["america"] + 0.45, S(sine(0.35, 392), sine(0.35, 494), sine(0.35, 784) * 0.3) * env(0.35, 0.01, 0.3), 0.05)
    # the sideshow: coins dropped into the box
    for k in range(6):
        tr.add(T["cents"] - 0.25 + k * 0.32 + 0.33, tink(3000 + 500 * (k % 3)), 0.07)
    # Life magazine: a flashbulb pop and whine; the insurance stamp
    tr.add(T["life"] - 0.05, S(bandnoise(0.08, 1000, 9000) * env(0.08, 0.0005, 0.05), sine(0.6, 3000, 8000) * env(0.6, 0.01, 0.5) * 0.2), 0.12)
    tr.add(T["insured"] - 0.1, bandnoise(0.3, 2000, 8000) * env(0.3, 0.02, 0.25), 0.03)
    tr.add(T["tenk"] - 0.05, S(thud(0.35, 260) * 1.5, bandnoise(0.03, 1000, 5000) * env(0.03, 0.0005, 0.015)), 0.32)
    tr.add(T["tenk"] + 0.25, S(bell(1319, 1.0), bell(1976, 1.0) * 0.5), 0.04)
    # Arizona: a truck door, a motel door
    tr.add(T["motel"] - 0.4, thud(0.2, 500), 0.07)
    # in the night: a flutter in the crate, the lamp switch
    tr.add(T["choked"] + 0.1, flap(0.8, 10), 0.06)
    tr.add(T["night"] - 0.1, S(bandnoise(0.02, 2000, 6000) * env(0.02, 0.0005, 0.01), thud(0.05, 900)), 0.12)
    # the festival: cheers, a party horn, balloons
    tr.add(T["today"] + 0.1, lowpass(bandnoise(1.6, 300, 4000), 3000) * env(1.6, 0.2, 1.3), 0.08)
    tr.add(T["festival"] + 0.2, S(sine(0.5, 440, 470, vib=0.02, vib_rate=25), sine(0.5, 880, 940) * 0.4) * env(0.5, 0.01, 0.4), 0.04)
    tr.add(T["legend"] + 0.1, S(bell(1568, 1.5), bell(2349, 1.5) * 0.5), 0.05)
    # the end: Mike struts in under his statue and flaps; follow
    t = T["follow"] - 0.1
    while t < T["follow"] + 1.5:
        tr.add(t, step(), 0.05)
        t += 0.2
    tr.add(T["follow"] + 1.8, flap(0.8), 0.08)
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
    bed = ambience() * 0.22 + music()
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    under = bed * duck + fx * (0.6 + 0.4 * duck)
    mono = under + v
    for a, b, s in SEC:
        i, j = int(a * SR), int(min(b, VEND) * SR)
        if j - i > SR // 2 and np.any(v[i:j]):
            print(f"  {a:5.1f}-{min(b, VEND):5.1f} {s:8s} voice {db(v[i:j]):6.1f} dB  bed {db(under[i:j]):6.1f} dB  ->  {db(v[i:j]) - db(under[i:j]):5.1f} dB")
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
