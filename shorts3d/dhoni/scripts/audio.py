"""Sound for DR. DID YOU KNOW: THE FINAL WITH TWO TOSSES (MS Dhoni, the World Cup final, Wankhede, Mumbai, 2 April 2011).
No samples, numpy only. The Wankhede: a packed, roaring house: so loud at the toss nobody hears the call; a coin
flicked (a ring, a spin, a soft landing on the grass), twice; dhol drums and chanting in the stands; a hush and a
run-up for each ball; the pad, the edge, the stumps; groans for every wicket, then the stadium falling silent at
31 for 2; the roar as the captain walks out; the run between the wickets; the dressing room (the crowd muffled
through the glass); the four; the held breath; the crack of the six, the roar, fireworks over the roof; and today
the empty stand by day (wind, crows, the city). Music: an original tune on a plucked string over a drone with
hand-drum strokes: festive for the final, a quizzical figure for the toss mix-up, falling with each wicket, cut to
nothing for the silence, lifting as Dhoni walks out, driving for the partnership, a heartbeat for four off eleven,
then everything for the six.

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
FLIPS = TL["flips"]        # [flicked, lands]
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


SIX = T["six"]
BURSTS = [SIX + 0.4 + b * 0.55 + hrand(b, 4) * 0.4 for b in range(22)]   # as world.ts lights them


# ------------------------------------------------------------------ the ground
def chant(dur, seed=0):
    """a stand chanting: a rhythmic two-and-three beat of hoarse voices, with claps on the beats"""
    rr = np.random.default_rng(seed)
    tr = Track(int(dur * SR) + SR)
    beat = 0.36
    pat = [1, 0, 1, 0, 1, 1, 1, 0]     # IN - DI - A . IN DI A
    t, i = 0.0, 0
    while t < dur:
        if pat[i % 8]:
            d = 0.26
            v = bandpass(bandnoise(d, 300, 2400), 420 + 60 * (i % 3), 1300) * env(d, 0.03, 0.18)
            tr.add(t, v, 0.9 + 0.2 * rr.random())
            tr.add(t, applause(0.08, 3000, seed + i % 7), 0.5)
        t += beat
        i += 1
    return tr.x[: int(dur * SR)]


def dhol(tr, a, b, bpm=112, g=1.0):
    """the dhol in the stands: a big bass stroke and a slapped treble, the bhangra skip"""
    beat = 60 / bpm
    t, i = a, 0
    while t < b:
        if i % 2 == 0:
            tr.add(t, bayan(0.32, 72, 1.15), 0.5 * g)
        tr.add(t + beat * 0.5, S(dayan(820, 0.08), tit()), 0.25 * g)
        if i % 4 == 3:
            tr.add(t + beat * 0.75, dayan(900, 0.06), 0.2 * g)
        t += beat
        i += 1


def groan(d=2.2, seed=0):
    """a crowd's 'ohhh': a falling roar"""
    x = roar(d, seed)
    ts = np.arange(len(x)) / SR
    return lowpass(x, 1100) * env(d, 0.12, d * 0.7, 2.0) * (1.0 - 0.3 * ts / d)


def caw(rr):
    """a Mumbai crow"""
    d = 0.32
    f = 520 + rr.random() * 120
    ts = np.arange(int(d * SR)) / SR
    buzz = np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 - 0.25 * ts / d)) / SR))
    return bandpass(buzz, 500, 2600) * env(d, 0.01, d * 0.6) * 0.5


def ambience():
    ts = np.arange(N) / SR
    D = N / SR
    # the Wankhede by day: a packed house; the roar so loud at the toss nobody hears the call
    level = curve([(0, 0.7), (SHOT[4] - 0.3, 0.75), (SHOT[4], 1.3), (T["referee"], 1.5), (T["dhoni0"], 1.1), (T["so"], 0.9),
                   (T["won0"], 1.1), (SHOT[10], 0.8), (D, 0.8)])
    day = (roar(D, 1) * 0.35 + murmur(D, 2) * 0.4 + applause(D, 700, 3) * 0.2) * level
    dhol_day = Track()
    dhol(dhol_day, SHOT[3] + 0.2, SHOT[10], 112, 0.12)
    day = day + dhol_day.x
    # dusk: the Sri Lankan innings, applause
    dusk = murmur(D, 4) * 0.45 + applause(D, 400, 5) * 0.15
    # the chase under the lights: chanting and dhols, tense; groans; the silence at 31 for 2; back for Dhoni
    lev = curve([(0, 1.0), (SHOT[11], 1.0), (DELS[1][1], 1.0), (DELS[1][1] + 0.3, 0.55), (T["then"], 0.8), (DELS[2][1], 0.8),
                 (DELS[2][1] + 0.4, 0.45), (T["n31"], 0.3), (T["stadium"], 0.15), (T["silent"], 0.035), (SHOT[17] - 0.1, 0.035),
                 (SHOT[17] + 1.2, 0.4), (DELS[3][1], 0.55), (DELS[3][1] + 0.4, 0.35), (T["instead"] - 0.2, 0.4),
                 (T["captain"], 1.3), (SHOT[21], 1.0), (SHOT[22], 0.9), (DELS[4][1], 0.9), (DELS[4][1] + 0.4, 0.6),
                 (T["n97"], 0.9), (T["four"], 0.9), (T["kula"], 0.7), (DELS[6][0], 0.55), (DELS[6][1], 0.55),
                 (SIX - 0.2, 1.0), (SIX + 0.2, 1.9), (SHOT[29] + 1.0, 1.7), (D, 1.5)])
    chants = Track()
    for a, b, seed in [(SHOT[11] + 0.2, T["sehwag"], 10), (SHOT[17] + 1.5, SHOT[19], 11), (SHOT[22], T["gambhir2"], 12),
                       (SHOT[25], SHOT[26], 13), (SHOT[29] + 0.4, SHOT[30], 14), (SHOT[31], D, 15)]:
        chants.add(a, shaped(chant(b - a, seed), 0.6, 0.6), 0.3)
    dhols = Track()
    for a, b in [(SHOT[11], T["sehwag"]), (SHOT[20] + 0.6, SHOT[21]), (SHOT[22], T["gambhir2"]), (SHOT[29] + 0.3, SHOT[30]), (SHOT[31], D)]:
        dhol(dhols, a, b, 118, 0.12)
    hum = lowpass(bandnoise(D, 40, 300), 120) * 0.12          # the floodlights' hum: all that is left in the silence
    night = (roar(D, 6) * 0.32 + murmur(D, 7) * 0.4 + applause(D, 900, 8) * 0.18 + chants.x + dhols.x) * lev + hum
    # the dressing room: the crowd through the glass, room tone
    dress = lowpass(night, 500) * 0.5 + lowpass(bandnoise(D, 30, 400), 120) * 0.05
    # today: the empty stand by day: wind, crows, the city beyond
    crows = Track()
    t = SHOT[30] + 0.3
    while t < SHOT[31]:
        crows.add(t, S(caw(rng), np.zeros(int(0.12 * SR)), caw(rng) * 0.8), 0.06)
        t += 1.1 + rng.random() * 1.2
    city = lowpass(bandnoise(D, 50, 900), 400) * 0.12
    gust = bandpass(bandnoise(D, 150, 3000), 250, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * ts)) * 0.1
    today = city + gust + crows.x
    day_m = mask("day")
    return day * day_m + dusk * mask("dusk") + night * mask("night") + dress * mask("dress") + today * mask("today")


def crowd_events():
    """cheers, groans and appeals on the beats the picture shows (part of the bed: ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0, cheer=0.0):
        d = b - a
        x = applause(d, dens, seed)
        if cheer:
            x = x + roar(d, seed + 50) * cheer
        tr.add(a, shaped(x, rise, fall), g)

    swell(T["won0"] - 0.05, T["batted"] + 0.6, 0.12, 900, 0.2, 0.8, 1, 0.4)          # Sri Lanka win the toss (their fans)
    swell(T["hundred"] - 0.1, SHOT[11] - 0.05, 0.14, 1200, 0.2, 0.6, 2, 0.3)          # Jayawardene's hundred
    for c, s in [(DELS[1][1] + 0.12, 3), (DELS[2][1] + 0.12, 4), (DELS[3][1] + 0.12, 5), (DELS[4][1] + 0.12, 6)]:
        tr.add(c, groan(2.0, s), 0.2)                                                  # every wicket: the groan
    for c in [DELS[1][1] + 0.06, DELS[2][1] + 0.06, DELS[3][1] + 0.06, DELS[4][1] + 0.06]:
        tr.add(c, bandpass(roar(0.7, 11), 400, 1400) * env(0.7, 0.03, 0.5, 2.2), 0.14)   # the fielders' appeal
    swell(T["instead"] - 0.1, T["sachin2"] - 0.2, 0.22, 1500, 0.6, 0.6, 7, 0.9)        # the captain walks out
    swell(T["added"] - 0.1, T["n109"] + 0.9, 0.12, 1000, 0.3, 0.7, 8, 0.3)             # the partnership
    swell(T["fell2"], T["n97"] + 1.0, 0.1, 900, 0.4, 0.8, 9, 0.0)                      # applause for 97
    swell(HITS[3][0] + 0.05, HITS[3][0] + 1.6, 0.2, 1400, 0.15, 0.8, 10, 0.7)          # the four
    swell(SIX - 0.25, SHOT[30], 0.32, 2000, 0.3, 0.8, 11, 1.2)                         # SIX: the house comes down
    swell(SHOT[31], DUR, 0.18, 1500, 0.6, 1.6, 12, 0.8)
    return tr.x


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    k = 60   # C
    # the hook: a drone, a shimmer for the spinning coin, low strokes; a stroke as it lands, and again as it goes up
    tr.add(0.0, drone(SHOT[2] + 0.3, k), 0.1)
    for i in range(4):
        tr.add(0.1 + i * 0.7, bayan(0.5, 82, 1.2), 0.1)
    tr.add(FLIPS[0][1] - 0.02, S(bayan(1.0, 70, 1.5) * 1.3, sitarish(k + 19, 0.8, bend=0.05)), 0.12)
    tr.add(FLIPS[1][0] - 0.02, sitarish(k + 24, 0.7, bend=0.06), 0.07)
    # Mumbai, the final: the tune, festive
    tr.add(SHOT[2] - 0.1, drone(SHOT[4] - SHOT[2] + 0.3, k), 0.07)
    tune(tr, SHOT[2], SHOT[4] - 0.1, 112, k, 0.85, [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, 2], 0.5)
    drums(tr, SHOT[2] + 60 / 112 * 2, SHOT[4] - 0.1, 112, 0.7)
    # the roar: the music drowns; a quizzical figure for 'couldn't hear', a question for 'tails'
    tr.add(SHOT[4] - 0.1, drone(SHOT[8] - SHOT[4] + 0.2, k), 0.05)
    for j, c in enumerate([T["hear"], T["hear"] + 0.3]):
        tr.add(c, sitarish(k + 12 + [7, 6][j], 0.5, bend=0.06), 0.05)
    tr.add(T["tails"], sitarish(k + 19, 0.9, bend=-0.08), 0.05)
    tr.add(T["tails"] + 0.35, sitarish(k + 23, 1.1, bend=0.1), 0.05)
    # toss No. 2: held breath, a slow shimmer while it hangs; a stroke as it lands; Sri Lanka's phrase
    tr.add(SHOT[8], drone(SHOT[10] - SHOT[8] + 0.2, k + 5), 0.06)
    for i in range(6):
        tr.add(FLIPS[3][0] + 0.1 + i * 0.4, sitarish(k + 24 + [0, 2, 4, 7, 9, 12][i], 0.5), 0.025)
    tr.add(FLIPS[3][1] - 0.02, S(bayan(1.2, 66, 1.3) * 1.3, sine(1.0, 52, 46) * env(1.0, 0.003, 0.7)), 0.12)
    tune(tr, T["won0"], SHOT[11] - 0.1, 120, k, 0.6, [4, 3, 2, 0, 2, 3, 2, 0], 0.5)
    # 275: tension; the drums start up
    tr.add(SHOT[11] - 0.05, S(bayan(1.6, 62, 1.05) * 1.5, sine(1.6, 49, 41) * env(1.6, 0.003, 1.2)), 0.14)
    tr.add(SHOT[11], drone(SHOT[15] - SHOT[11] + 0.2, k - 2), 0.07)
    drums(tr, SHOT[11] + 0.5, SHOT[13], 124, 0.8)
    # the wickets: a step down each time; 31 for 2: one low thump, and then nothing
    for j, c in enumerate([DELS[1][1], DELS[2][1]]):
        tr.add(c - 0.02, S(sitarish(k + 12 - 4 * j, 1.0, bend=0.05), bayan(0.6, 88 - 8 * j, 1.05)), 0.07)
    tr.add(T["n31"] - 0.03, S(bayan(1.8, 60, 1.0) * 1.5, sine(1.8, 46, 40) * env(1.8, 0.003, 1.4)), 0.16)
    # (the stadium went silent: no music)
    # they dig in: a quiet pulse that slowly returns; Kohli out: a dip
    tr.add(SHOT[17], drone(SHOT[20] - SHOT[17], k - 2), 0.05)
    drums(tr, SHOT[17] + 0.4, SHOT[18], 96, 0.45)
    tr.add(DELS[3][1] - 0.02, S(bayan(1.0, 66, 1.05), sitarish(k + 7, 1.0)), 0.07)
    t = SHOT[19] + 0.2
    while t < T["instead"] - 0.3:                                                     # waiting: a ticking note
        tr.add(t, sitarish(k + 19, 0.35), 0.02)
        t += 0.6
    # Instead... the captain walked out: the lift
    tr.add(T["captain"] - 0.05, S(bayan(1.5, 70, 1.8) * 1.5, *(sitarish(k + 12 + d, 2.0, bend=0.05) for d in [0, 4, 7, 12])), 0.1)
    tr.add(T["captain"], drone(SHOT[23] - T["captain"] + 0.4, k), 0.07)
    tune(tr, T["captain"] + 0.3, SHOT[21] - 0.1, 120, k, 0.9, [7, 9, 11, 12, 11, 9, 7, 9], 0.5)
    drums(tr, T["captain"] + 0.3, SHOT[21] - 0.1, 120, 0.8)
    # Tendulkar's idea: a light, knowing figure
    for i, d in enumerate([7, 9, 12, 9, 12, 14]):
        tr.add(SHOT[21] + 0.2 + i * 0.25, sitarish(k + 12 + d, 0.4), 0.035)
    # the partnership: driving; a dip for Gambhir; on with Dhoni; the four
    tune(tr, SHOT[22], DELS[4][1] - 0.1, 128, k, 1.0, [7, 9, 7, 4, 5, 7, 9, 11, 12, 11, 9, 7, 9, 7, 5, 4], 0.5)
    drums(tr, SHOT[22], DELS[4][1] - 0.1, 128, 1.0, True)
    tr.add(DELS[4][1] - 0.02, S(bayan(1.0, 64, 1.05), sitarish(k + 5, 1.2)), 0.08)
    tune(tr, T["dhoni2"], SHOT[25] - 0.1, 128, k, 0.9, [4, 5, 7, 9, 7, 9, 11, 12], 0.5)
    tr.add(HITS[3][0] - 0.02, S(bayan(0.9, 75, 1.7) * 1.3, sitarish(k + 24, 0.9, bend=0.06)), 0.1)
    # four off eleven: a heartbeat that quickens; a rising sweep as Kulasekara runs in; nothing at the swing
    tr.add(SHOT[25], drone(DELS[6][1] - SHOT[25], k - 1), 0.07)
    t, gap = SHOT[25] + 0.2, 0.8
    while t < DELS[6][1] - 0.4:
        tr.add(t, bayan(0.3, 58, 1.05), 0.12)
        tr.add(t + 0.18, bayan(0.25, 56, 1.05), 0.07)
        t += gap
        gap = max(0.42, gap * 0.94)
    tr.add(T["kula"], sweepnoise(DELS[6][1] - T["kula"], 200, 2400, 0.25) * np.linspace(0, 1, int((DELS[6][1] - T["kula"]) * SR)) ** 2, 0.05)
    # SIX: everything
    tr.add(SIX - 0.03, S(bayan(1.8, 70, 1.9) * 1.8, *(sitarish(k + 12 + d, 2.4, bend=0.05) for d in [0, 4, 7, 12, 16])), 0.13)
    tr.add(SIX, drone(SHOT[30] - SIX + 0.3, k + 5), 0.08)
    tune(tr, SIX + 0.4, SHOT[30] - 0.2, 128, k + 5, 1.0, [0, 4, 7, 9, 7, 9, 11, 14, 12, 11, 9, 7, 9, 11, 12, 14], 0.5)
    drums(tr, SIX + 0.4, SHOT[30] - 0.2, 128, 1.0, True)
    tr.add(T["n28"] - 0.03, S(bayan(1.4, 72, 1.8) * 1.4, *(sitarish(k + 17 + d, 2.0, bend=0.05) for d in [0, 4, 7, 12])), 0.09)
    # today: warm and slow; the end
    tr.add(SHOT[30] - 0.1, drone(DUR - SHOT[30] + 0.2, k), 0.07)
    tune(tr, SHOT[30], DUR - 1.0, 84, k, 0.8)
    tr.add(T["memorial"] - 0.02, S(*(sitarish(k + 12 + d, 2.0) for d in [0, 7, 12])), 0.05)
    drums(tr, SHOT[31], DUR - 1.0, 84, 0.6)
    tr.add(T["follow"] - 0.05, S(*(sitarish(k + 12 + d, 2.4) for d in [0, 7, 12, 16])), 0.05)
    return tr.x * 0.6


# ------------------------------------------------------------------ effects
def ting(f=3400, d=0.9):
    """the coin flicked off a thumbnail: a bright metallic ring"""
    return S(bell(f, d) * 0.6, sine(d, f * 1.51) * env(d, 0.0005, d * 0.3) * 0.25, bandnoise(0.01, 3000, 9000) * env(0.01, 0.0003, 0.004) * 0.5)


def spin(d, rate=14):
    """a coin spinning in the air: a fluttering whir"""
    ts = np.arange(int(d * SR)) / SR
    return bandpass(bandnoise(d, 1500, 9000), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * rate * ts)) ** 2 * np.hanning(len(ts))


def grass_land():
    return S(lowpass(bandnoise(0.08, 100, 1500), 700) * env(0.08, 0.001, 0.03), sine(0.05, 1800, 1500) * env(0.05, 0.0005, 0.015) * 0.3)


def edge_tick():
    return S(sine(0.05, 2600, 2300) * env(0.05, 0.0003, 0.012), bandnoise(0.015, 2000, 8000) * env(0.015, 0.0002, 0.006) * 0.6)


def glove():
    return S(thud(0.12, 500) * 1.1, bandnoise(0.03, 300, 2500) * env(0.03, 0.001, 0.012) * 0.6)


def firework(rr):
    """a shell bursting: a thump, then a crackle of sparks"""
    tr = Track(int(2.0 * SR))
    tr.add(0, S(thud(0.6, 120) * 1.4, bandnoise(0.05, 300, 4000) * env(0.05, 0.001, 0.02)), 1.0)
    for _ in range(26):
        tr.add(0.15 + rr.random() * 1.2, bandnoise(0.008, 2000, 10000) * env(0.008, 0.0002, 0.003), 0.25 + 0.3 * rr.random())
    return tr.x


def screen_chime():
    return S(bell(1318, 0.6) * 0.5, bell(1976, 0.5) * 0.3)


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.045)
    tr.add(0.0, S(thud(0.9, 80) * 1.3, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.16)  # the cold open
    # the coin: flicked, spinning, landing in the grass (the first two: the hook)
    tr.add(0.0, spin(3.1, 6), 0.05)
    tr.add(0.02, ting(3400, 1.2), 0.08)
    for i, (a, b) in enumerate(FLIPS):
        if a > 0.1:
            tr.add(a, ting(3400 + 300 * i, 0.9), 0.09)
            tr.add(a + 0.05, spin(b - a - 0.1, 6 if i == 3 else 14), 0.05)
        tr.add(b, grass_land(), 0.12)
    # each delivery: the run-up, the ball pitching, then bat, pad, edge or stumps
    for rel, hit, kind, _who in DELS:
        footsteps(tr, rel - 2.0, rel - 0.55, 0.28, 0.05)
        tr.add(rel - 0.05, whoosh(0.3, 1600, 500), 0.03)
        tr.add(rel + 0.72 * (hit - rel), thud(0.18, 300), 0.07)
        if kind in ("bat", "return"):
            tr.add(hit, crack(), 0.3 if kind == "bat" else 0.22)
        elif kind == "pad":
            tr.add(hit, pad_thud(), 0.22)
        elif kind == "edge":
            tr.add(hit, edge_tick(), 0.2)
        else:
            tr.add(hit, wood_clatter(), 0.3)
    tr.add(HITS[1][1], glove(), 0.15)                                             # into Sangakkara's gloves
    tr.add(HITS[2][1], glove(), 0.15)                                             # into Dilshan's hands
    tr.add(HITS[2][1] + 0.05, thud(0.3, 200), 0.1)                                # his dive
    for t0, t1, ground in HITS:                                                   # the ball through the air
        if not ground and t1 - t0 > 0.6:
            tr.add(t0 + 0.05, whirr(min(1.8, t1 - t0)), 0.06)
    tr.add(DELS[6][1], crack(), 0.2)                                              # the six: doubled, huge
    tr.add(DELS[6][1], S(thud(0.5, 120) * 1.2, sine(0.6, 60, 45) * env(0.6, 0.002, 0.4)), 0.12)
    tr.add(HITS[4][1], S(thud(0.3, 300), bandnoise(0.05, 400, 3000) * env(0.05, 0.001, 0.02)), 0.08)   # into the seats
    # the runs between the wickets
    for a, b in RUNS:
        footsteps(tr, a, b, 0.19, 0.06)
    # Dhoni walks out: studs down the steps, then the grass
    footsteps(tr, T["instead"] - 0.1, T["captain"], 0.32, 0.05, "wood")
    footsteps(tr, T["captain"], SHOT[21] - 0.1, 0.4, 0.05)
    # the screen shots: a chime as the board changes
    for c in [SHOT[11] + 0.1, SHOT[15] + 0.1, SHOT[25] + 0.1]:
        tr.add(c, screen_chime(), 0.05)
    # fireworks over the roof
    fr = np.random.default_rng(5)
    for b in BURSTS:
        tr.add(b - 0.3, sweepnoise(0.3, 600, 3000, 0.3) * np.hanning(int(0.3 * SR)), 0.025)
        tr.add(b, firework(fr), 0.07)
    # pops for the chips; the memorial's glow; follow
    for c in [T["heads"], T["hear"], T["tails"], T["idea"]]:
        tr.add(c - 0.05, pop(700, 0.1), 0.05)
    tr.add(T["memorial"] - 0.1, S(bell(2093, 1.6), bell(2637, 1.4) * 0.5), 0.035)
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
    # the six and the celebration: he talks straight through them, so the roar sits back under the words
    held = curve([(0, 1), (DELS[6][0], 1), (DELS[6][0] + 0.3, 0.42), (SHOT[30] - 0.3, 0.42), (SHOT[30], 1), (DUR + 2, 1)])
    under = bed * duck * held + fx * (0.6 + 0.4 * duck) * (0.4 + 0.6 * held)
    mono = under + v
    marks = [0, SHOT[2], SHOT[4], SHOT[8], SHOT[11], SHOT[13], SHOT[16], SHOT[17], SHOT[20], SHOT[22], SHOT[25], SHOT[27], SHOT[29], SHOT[30], VEND]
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
