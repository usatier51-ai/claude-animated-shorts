"""Sound for DR. DID YOU KNOW: THE ANSWER (Virat Kohli, 136 v Sri Lanka, Visakhapatnam, 13 December 2026).
No samples, numpy only. New Zealand last month: a small ground, a polite crowd, wind and gulls, a groan for the zero,
the scoreboard's plates clacking over; the TV studio: room tone, a sting as the wall changes, the stamp; Vizag by day:
a packed house chanting his name, dhols, the edge, the spill at third man (a groan, then a roar of relief), the four,
the fifty, the bat-talk celebration, the hundred (the house comes down), balls clattering onto the record racks and
one more for No. 61, the runs with Rohit, a standing ovation for the walk off; then the twist: the floodlights
slamming on, a deflated crowd, the crack of Sri Lanka's big hit. Music: an original tune on a plucked string over a
drone with hand-drum strokes: dark for the hook, a ticking question for the studio, a lament for New Zealand, festive
for Vizag and everything for the hundred, the counting of the records, warm for the walk off, cut for the twist,
minor for the chase, then a lift for the answer.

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


# the record racks (as world.ts stacks them): [first ball, last ball, balls]
RACKS = [(T["n56"] - 0.6, T["odi"] + 0.1, 56), (T["eleventh"] - 0.2, T["eleventh"] + 0.55, 11), (T["most"] - 0.05, T["most"] + 0.55, 10),
         (T["most"] + 0.1, T["most"] + 0.6, 8), (T["domestic"] - 0.2, T["n61"] + 1.0, 61), (T["domestic"] - 0.15, T["n61"] + 1.05, 60)]
EXTRA = T["one"] + 0.05


# ------------------------------------------------------------------ the grounds
def chant(dur, seed=0):
    """a stand chanting his name: KOH-LI, KOH-LI, then two claps"""
    rr = np.random.default_rng(seed)
    tr = Track(int(dur * SR) + SR)
    beat = 0.33
    pat = [2, 1, 0, 0, 2, 1, 0, 0]    # KOH li (clap clap)
    t, i = 0.0, 0
    while t < dur:
        p = pat[i % 8]
        if p:
            d = 0.3 if p == 2 else 0.2
            lo = 380 if p == 2 else 520
            v = bandpass(bandnoise(d, 250, 2600), lo, lo * 3.2) * env(d, 0.03, d * 0.7)
            tr.add(t, v, 0.9 + 0.2 * rr.random())
        else:
            tr.add(t, applause(0.08, 3000, seed + i % 7), 0.55)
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


def gull(rr):
    """a gull over the New Zealand ground: a falling cry"""
    d = 0.42
    ts = np.arange(int(d * SR)) / SR
    f = (1500 + rr.random() * 300) * (1 - 0.35 * ts / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x = np.tanh(x * 3) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * ts))
    return bandpass(x, 900, 4000) * env(d, 0.02, d * 0.6) * 0.4


def ambience():
    ts = np.arange(N) / SR
    D = N / SR
    # New Zealand: a small ground, a polite crowd, wind off the hills, gulls
    nz = murmur(D, 2) * 0.25 + applause(D, 120, 3) * 0.08 + bandpass(bandnoise(D, 100, 3000), 200, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * ts)) * 0.12
    gulls = Track()
    t = 0.6
    while t < SHOT[5]:
        gulls.add(t, gull(rng), 0.05)
        t += 1.3 + rng.random() * 1.6
    nz = nz + gulls.x
    # the studio: air-con room tone and a faint hum from the wall
    studio = lowpass(bandnoise(D, 30, 600), 220) * 0.1 + sine(D, 100) * 0.004 + bandnoise(D, 3000, 9000) * 0.004
    # Vizag by day: a packed house; louder for the big moments; chanting his name; dhols
    level = curve([(0, 0.8), (SHOT[7], 0.8), (T["dropped"], 0.8), (T["dropped"] + 0.3, 1.1), (SHOT[11], 0.9), (T["hundred"] - 0.1, 0.9),
                   (T["hundred"] + 0.3, 1.5), (SHOT[16], 1.0), (SHOT[16] + 0.6, 0.75), (SHOT[21], 0.8), (T["madeH"], 1.2), (SHOT[22], 1.0), (D, 1.0)])
    chants = Track()
    for a, b, seed in [(SHOT[7] + 0.3, SHOT[9], 10), (SHOT[13] + 0.2, SHOT[15], 11), (SHOT[16] + 0.4, SHOT[17], 12),
                       (SHOT[19] + 0.3, SHOT[21], 13), (SHOT[23] + 0.3, SHOT[25], 14), (SHOT[31] + 0.2, D, 15)]:
        chants.add(a, shaped(chant(b - a, seed), 0.6, 0.6), 0.28)
    dhols = Track()
    for a, b in [(SHOT[7], SHOT[9]), (SHOT[11] + 0.3, SHOT[15]), (SHOT[16], SHOT[21]), (SHOT[22], SHOT[23])]:
        dhol(dhols, a, b, 116, 0.11)
    day = (roar(D, 1) * 0.3 + murmur(D, 4) * 0.4 + applause(D, 700, 5) * 0.2) * level + chants.x + dhols.x
    # late: the same house on its feet for the walk off
    late = (roar(D, 6) * 0.4 + murmur(D, 7) * 0.3 + applause(D, 1500, 8) * 0.35) * curve([(0, 1.0), (SHOT[24], 1.1), (SHOT[25], 0.9), (D, 0.9)]) + chants.x
    # the night: deflated, a murmur and the floodlights' hum; Sri Lanka's few fans when the ball flies
    lev = curve([(0, 0.6), (SHOT[25], 0.5), (T["lost"], 0.4), (DELS[2][1], 0.4), (DELS[2][1] + 0.3, 0.7), (SHOT[28], 0.45), (SHOT[31], 0.7), (D, 0.8)])
    hum = lowpass(bandnoise(D, 40, 300), 120) * 0.1 * curve([(0, 0), (T["twist"], 0), (T["twist"] + 0.4, 1), (D, 1)])
    night = (roar(D, 9) * 0.2 + murmur(D, 10) * 0.45 + applause(D, 250, 11) * 0.12) * lev + hum + chants.x * 0.6
    return nz * mask("nz") + studio * mask("studio") + day * mask("day") + late * mask("late") + night * mask("night")


def crowd_events():
    """cheers, groans and ovations on the beats the picture shows (part of the bed: ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0, cheer=0.0):
        d = b - a
        x = applause(d, dens, seed)
        if cheer:
            x = x + roar(d, seed + 50) * cheer
        tr.add(a, shaped(x, rise, fall), g)

    tr.add(T["zero"] + 0.05, groan(1.6, 1), 0.08)                                    # New Zealand: the zero
    tr.add(T["five"] + 0.05, groan(1.2, 2), 0.05)                                    # and five
    tr.add(HITS[0][0] + 0.1, bandpass(roar(0.8, 3), 400, 1400) * env(0.8, 0.03, 0.55, 2.2), 0.14)   # the edge: an appeal
    tr.add(HITS[0][1] + 0.05, groan(1.4, 4), 0.14)                                   # ...and it goes down
    swell(HITS[0][1] + 0.35, SHOT[11], 0.14, 1200, 0.15, 0.4, 5, 0.6)                 # the home crowd's relief
    swell(DELS[0][1] + 0.05, DELS[0][1] + 1.8, 0.2, 1400, 0.15, 0.8, 6, 0.7)           # the four
    swell(T["fifty"] - 0.1, T["fifty"] + 1.8, 0.14, 1300, 0.2, 0.9, 7, 0.4)           # fifty
    swell(T["celebration"] - 0.3, SHOT[15] - 0.1, 0.18, 1500, 0.4, 0.8, 8, 0.9)        # the bat does the talking
    swell(T["hundred"] - 0.05, SHOT[16] + 0.6, 0.32, 2000, 0.15, 1.0, 9, 1.3)          # HUNDRED
    swell(T["eleventh"], T["eleventh"] + 1.5, 0.08, 800, 0.3, 0.8, 10, 0.0)            # the records: applause
    swell(T["one"] + 0.1, T["one"] + 1.8, 0.12, 1200, 0.2, 0.8, 11, 0.4)               # one more than Sachin
    swell(T["madeH"] - 0.1, T["madeH"] + 1.5, 0.16, 1400, 0.2, 0.8, 12, 0.6)           # Rohit's hundred
    swell(SHOT[23], SHOT[25] + 0.2, 0.22, 2000, 0.6, 0.5, 13, 1.0)                    # the standing ovation
    tr.add(DELS[2][1] + 0.1, groan(2.4, 14), 0.16)                                   # the six: the home crowd groans
    swell(SHOT[31] + 0.2, DUR, 0.12, 1200, 0.8, 1.4, 15, 0.5)
    return tr.x


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    k = 57   # A
    # the hook: dark: a low drone, heavy strokes; a thud for zero, a lower one for five
    tr.add(0.0, drone(SHOT[2] + 0.3, k - 3), 0.1)
    for c, f in [(T["zero"], 70), (T["five"], 62)]:
        tr.add(c - 0.03, S(bayan(1.4, f, 1.05) * 1.4, sine(1.2, f * 0.66, f * 0.6) * env(1.2, 0.003, 0.9)), 0.13)
    tr.add(T["finished"] - 0.03, sitarish(k + 12 + 6, 1.4, bend=-0.06), 0.06)        # the question hangs
    # the studio: a ticking question
    t = SHOT[2] + 0.2
    while t < SHOT[3] - 0.1:
        tr.add(t, sitarish(k + 24, 0.3), 0.022)
        t += 0.5
    # New Zealand: a lament, slow, minor
    tr.add(SHOT[3] - 0.1, drone(SHOT[5] - SHOT[3] + 0.3, k - 3), 0.07)
    tune(tr, SHOT[3] + 0.2, SHOT[5] - 0.2, 70, k - 3, 0.7, [4, 2, 1, 0, None, 2, 1, -1], 1)
    tr.add(T["n86"] - 0.03, S(bayan(1.0, 64, 1.05) * 1.2, sitarish(k + 3, 1.2, bend=-0.05)), 0.08)
    # the World Cup question, louder: a quickening pulse
    tr.add(SHOT[5] - 0.05, drone(SHOT[7] - SHOT[5] + 0.3, k - 3), 0.07)
    t, gap = SHOT[5] + 0.2, 0.55
    while t < SHOT[7] - 0.2:
        tr.add(t, bayan(0.3, 60, 1.05), 0.1)
        t += gap
        gap = max(0.3, gap * 0.95)
    tr.add(T["louder"] - 0.03, S(bayan(0.9, 70, 1.5) * 1.3, sitarish(k + 15, 0.8, bend=0.05)), 0.09)
    tr.add(T["team"] - 0.03, sitarish(k + 18, 1.0, bend=-0.08), 0.06)
    # Vizag: bright, festive, building
    tr.add(SHOT[7] - 0.1, drone(SHOT[9] - SHOT[7] + 0.4, k), 0.07)
    tune(tr, SHOT[7] + 0.1, SHOT[9] - 0.1, 112, k, 0.7, [0, 2, 4, 7, 9, 7, 4, 2], 0.5)
    drums(tr, SHOT[7] + 60 / 112 * 2, SHOT[9] - 0.1, 112, 0.6)
    tr.add(T["answered1"] - 0.03, S(bayan(1.0, 74, 1.7) * 1.2, *(sitarish(k + 12 + d, 1.4, bend=0.05) for d in [0, 7, 12])), 0.08)
    # the drop: a quizzical figure, then on
    for j, c in enumerate([T["dropped"] + 0.05, T["dropped"] + 0.3]):
        tr.add(c, sitarish(k + 19 + [0, -1][j], 0.5, bend=0.06), 0.05)
    tr.add(SHOT[11] - 0.05, drone(SHOT[16] - SHOT[11] + 0.3, k), 0.07)
    tune(tr, SHOT[11], T["hundred"] - 0.1, 124, k, 0.9, [7, 9, 7, 4, 5, 7, 9, 11, 12, 11, 9, 7, 9, 7, 5, 4], 0.5)
    drums(tr, SHOT[11], T["hundred"] - 0.1, 124, 0.9, True)
    tr.add(DELS[0][1] - 0.02, S(bayan(0.9, 75, 1.7) * 1.2, sitarish(k + 24, 0.9, bend=0.06)), 0.09)      # the four
    tr.add(T["fifty"] - 0.03, S(*(sitarish(k + 12 + d, 1.4, bend=0.05) for d in [0, 4, 7])), 0.06)
    tr.add(T["celebration"] - 0.03, bayan(1.0, 80, 1.6), 0.08)
    # HUNDRED: everything
    tr.add(T["hundred"] - 0.03, S(bayan(1.8, 70, 1.9) * 1.8, *(sitarish(k + 12 + d, 2.4, bend=0.05) for d in [0, 4, 7, 12, 16])), 0.13)
    tune(tr, T["hundred"] + 0.4, SHOT[16] - 0.1, 128, k + 5, 1.0, [0, 4, 7, 9, 7, 9, 11, 14], 0.5)
    drums(tr, T["hundred"] + 0.4, SHOT[16] - 0.1, 128, 1.0, True)
    # the records: a light counting figure; a bell for each total; one more than Sachin
    tr.add(SHOT[16] - 0.05, drone(SHOT[22] - SHOT[16] + 0.3, k + 5), 0.06)
    tune(tr, SHOT[16] + 0.2, SHOT[21] - 0.2, 104, k + 5, 0.55, [0, 2, 4, 2, 4, 7, 4, 2], 0.5)
    drums(tr, SHOT[16] + 0.2, SHOT[21] - 0.2, 104, 0.45)
    for c in [T["odi"], T["eleventh"] + 0.5, T["most"] + 0.6, T["n61"] + 1.0]:
        tr.add(c, sitarish(k + 29, 0.9), 0.04)
    tr.add(EXTRA - 0.03, S(bayan(1.4, 74, 1.8) * 1.3, *(sitarish(k + 17 + d, 2.0, bend=0.05) for d in [0, 4, 7, 12])), 0.1)
    # Rohit, the runs: driving
    tune(tr, SHOT[21], SHOT[23] - 0.1, 128, k + 5, 0.9, [7, 9, 11, 12, 11, 9, 7, 9], 0.5)
    drums(tr, SHOT[21], SHOT[23] - 0.1, 128, 0.9, True)
    # the walk off: warm, broad
    tr.add(SHOT[23] - 0.1, drone(SHOT[25] - SHOT[23] + 0.2, k + 5), 0.08)
    tr.add(SHOT[23] - 0.03, S(*(sitarish(k + 17 + d, 2.2, bend=0.04) for d in [0, 7, 12])), 0.06)
    tune(tr, SHOT[23] + 0.2, T["twist"] - 0.2, 92, k + 5, 0.85, [0, 4, 7, 12, 11, 7, 9, 7, 4, 7, 9, 12], 0.5)
    drums(tr, SHOT[23] + 0.2, T["twist"] - 0.2, 92, 0.7)
    # THE TWIST: the music stops dead; a deep boom with the floodlights
    tr.add(T["twist"] - 0.03, S(bayan(2.2, 52, 1.0) * 1.8, sine(2.2, 41, 35) * env(2.2, 0.003, 1.8)), 0.16)
    # the chase: minor and low
    tr.add(SHOT[26] - 0.1, drone(SHOT[29] - SHOT[26] + 0.3, k - 4), 0.08)
    tune(tr, T["lost"], SHOT[29] - 0.3, 84, k - 4, 0.6, [4, 3, 2, 0, 2, 3, 2, 0], 0.5)
    t = SHOT[26] + 0.2
    while t < SHOT[29] - 0.2:
        tr.add(t, bayan(0.3, 56, 1.05), 0.09)
        t += 0.62
    tr.add(DELS[2][1] - 0.02, S(sitarish(k + 7, 1.6, bend=-0.08), bayan(1.0, 60, 1.0)), 0.08)
    # BUT: a hush, a rising figure, then the answer: a big lift; warm to the end
    for i, d in enumerate([0, 4, 7, 9, 12]):
        tr.add(T["but"] + 0.25 + i * 0.22, sitarish(k + 12 + d, 0.5), 0.035)
    tr.add(T["answered2"] - 0.03, S(bayan(1.8, 72, 1.9) * 1.7, *(sitarish(k + 12 + d, 2.4, bend=0.05) for d in [0, 4, 7, 12, 16])), 0.13)
    tr.add(T["answered2"], drone(DUR - T["answered2"] + 0.2, k), 0.07)
    tune(tr, T["answered2"] + 0.4, DUR - 0.8, 112, k, 0.8, [0, 4, 7, 9, 12, 9, 7, 4], 0.5)
    drums(tr, T["answered2"] + 0.4, DUR - 0.8, 112, 0.7)
    tr.add(T["follow"] - 0.05, S(*(sitarish(k + 12 + d, 2.4) for d in [0, 7, 12, 16])), 0.05)
    return tr.x * 0.6


# ------------------------------------------------------------------ effects
def edge_tick():
    return S(sine(0.05, 2600, 2300) * env(0.05, 0.0003, 0.012), bandnoise(0.015, 2000, 8000) * env(0.015, 0.0002, 0.006) * 0.6)


def glove():
    return S(thud(0.12, 500) * 1.1, bandnoise(0.03, 300, 2500) * env(0.03, 0.001, 0.012) * 0.6)


def screen_chime():
    return S(bell(1318, 0.6) * 0.5, bell(1976, 0.5) * 0.3)


def plate():
    """a scoreboard number plate dropped onto its hooks: a woody clack with a rattle"""
    return S(sine(0.12, 420, 300) * env(0.12, 0.0005, 0.05), bandnoise(0.04, 800, 6000) * env(0.04, 0.0005, 0.02) * 0.7,
             thud(0.15, 250) * 0.6)


def ball_tock(rr):
    """a cricket ball dropped onto the stack: a hard, hollow tock"""
    f = 900 + rr.random() * 400
    return S(sine(0.06, f, f * 0.8) * env(0.06, 0.0004, 0.02), bandnoise(0.012, 1500, 7000) * env(0.012, 0.0002, 0.005) * 0.5)


def relay():
    """a floodlight bank switching on: a heavy contactor clunk and a buzz"""
    return S(thud(0.25, 180) * 1.4, sine(0.05, 160, 120) * env(0.05, 0.001, 0.02), bandpass(bandnoise(0.6, 80, 2000), 100, 600) * env(0.6, 0.01, 0.4) * 0.4)


def stamp():
    return S(thud(0.4, 140) * 1.6, bandnoise(0.06, 200, 3000) * env(0.06, 0.001, 0.03) * 0.8, sine(0.3, 80, 50) * env(0.3, 0.002, 0.2))


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.045)
    tr.add(0.0, S(thud(0.9, 80) * 1.3, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.16)  # the cold open
    # New Zealand: his studs on the grass walking off; the plates clack over; the tally
    footsteps(tr, 0.1, SHOT[1], 0.5, 0.035)
    tr.add(T["five"] - 0.22, plate(), 0.14)
    tr.add(T["five"] + 0.0, plate(), 0.1)
    for i, c in enumerate([SHOT[4] + 0.15, SHOT[4] + 0.3, SHOT[4] + 0.45, SHOT[4] + 0.6, T["n86"] - 0.05]):
        tr.add(c, plate(), 0.08 if i < 4 else 0.12)
    # the studio wall: a sting each time it changes; the stamp
    for c in [SHOT[2] + 0.05, T["with0"] - 0.12, T["should"] - 0.12, T["on"], SHOT[29] + 0.05]:
        tr.add(c, S(whoosh(0.3, 3000, 800) * 0.6, screen_chime() * 0.5), 0.05)
    tr.add(T["answered2"] - 0.05, stamp(), 0.2)
    # the edge, the spill
    tr.add(HITS[0][0] - 0.35, thud(0.18, 300), 0.06)
    tr.add(HITS[0][0], edge_tick(), 0.2)
    tr.add(HITS[0][1], glove(), 0.15)
    tr.add(HITS[0][1] + 0.12, thud(0.35, 200), 0.11)                               # the dive, the ball in the grass
    # each delivery: the run-up, the ball pitching, then the bat
    for rel, hit, _kind, _who in DELS:
        footsteps(tr, rel - 1.6, rel - 0.5, 0.28, 0.05)
        tr.add(rel - 0.05, whoosh(0.3, 1600, 500), 0.03)
        tr.add(rel + 0.72 * (hit - rel), thud(0.18, 300), 0.07)
        tr.add(hit, crack(), 0.3)
    for t0, t1, ground in HITS[1:]:                                                # the ball away
        if not ground:
            tr.add(t0 + 0.05, whirr(min(1.8, t1 - t0)), 0.06)
    tr.add(HITS[1][1] - 0.1, thud(0.3, 260), 0.07)                                 # the four: into the rope
    tr.add(DELS[2][1], S(thud(0.5, 120) * 1.2, sine(0.6, 60, 45) * env(0.6, 0.002, 0.4)), 0.1)   # the big hit
    tr.add(HITS[3][1], S(thud(0.3, 300), bandnoise(0.05, 400, 3000) * env(0.05, 0.001, 0.02)), 0.07)   # into the seats
    # the screen: a chime for the fifty and the chase
    for c in [SHOT[12] + 0.1, SHOT[28] + 0.1]:
        tr.add(c, screen_chime(), 0.05)
    # the record racks: a tock for every ball; No. 61 lands heavy, with a glint
    rr = np.random.default_rng(21)
    for a, b, n in RACKS:
        for i in range(n):
            u = i / max(1, n - 1)
            tr.add(a + (b - a) * (1 - (1 - u) ** 1.6), ball_tock(rr), 0.05 if n > 20 else 0.08)
    tr.add(EXTRA + 0.35, S(ball_tock(rr) * 1.5, thud(0.2, 400)), 0.12)
    tr.add(EXTRA + 0.4, S(bell(2637, 1.2), bell(3520, 1.0) * 0.5), 0.04)
    # the runs between the wickets
    for a, b in RUNS:
        footsteps(tr, a, b, 0.19, 0.06)
    # the walk off: studs on the grass
    footsteps(tr, T["kohli2"] - 0.6, SHOT[25], 0.5, 0.04)
    # the floodlights slam on, bank after bank
    for i, d in enumerate([0.0, 0.14, 0.32, 0.47, 0.66, 0.8]):
        tr.add(T["twist"] + d, relay(), 0.16 - 0.015 * i)
    # pops for the chips; follow
    tr.add(T["dropped"] - 0.05, pop(700, 0.1), 0.05)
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
    held = curve([(0, 0.62), (SHOT[2] - 0.2, 0.62), (SHOT[2] + 0.2, 1), (T["hundred"] - 0.2, 1), (T["hundred"] + 0.2, 0.5),
                  (SHOT[16] + 0.6, 0.5), (SHOT[16] + 1.2, 1), (SHOT[23] - 0.2, 1), (SHOT[23] + 0.3, 0.6), (SHOT[25] - 0.4, 0.6),
                  (SHOT[25] - 0.2, 1), (T["twist"] - 0.15, 1), (T["twist"] + 0.1, 0.7), (SHOT[27] - 0.3, 0.7), (SHOT[27], 1), (DUR + 2, 1)])
    under = bed * duck * held + fx * (0.6 + 0.4 * duck) * (0.4 + 0.6 * held)
    mono = under + v
    marks = [0, SHOT[2], SHOT[3], SHOT[5], SHOT[7], SHOT[9], SHOT[11], SHOT[13], SHOT[15], SHOT[16], SHOT[19], SHOT[21], SHOT[23], SHOT[25], SHOT[27], SHOT[29], SHOT[31], VEND]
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
