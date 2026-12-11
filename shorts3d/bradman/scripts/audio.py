"""Sound for DR. DID YOU KNOW: THE DUCK THAT COST 100 (Don Bradman's last Test innings, The Oval, 1948). No samples,
numpy only. The ground: a summer crowd murmuring, rolling applause as Bradman walks out, the whole ground rising
for him, the England players' three cheers, a hush for each ball, the knock of a dead bat, the slow-motion googly
(a heartbeat, the ball's whirr, the clatter of stumps and bails), a duck's quack, the ground falling silent, the
applause as he walks off. Old Bradman's room (a clock, a garden outside), the post office (room tone, ticks as the
box number is spelled out, a creaking brass door, a little chime for the decimal point). Music: a warm, nostalgic
1940s-ish theme (plucks, a soft pad, brushed snare) that swells to triumph at "exactly 100", tightens into suspense
for the two balls, stops dead at the duck and comes back gently for the epilogue. SFX on the story beats (times
from voice/words.json, the same word times the picture uses) and the ElevenLabs narration (voice Brian) on top with
ducking. Prints voice-over-bed levels per section (target: bed 10+ dB under).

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


def P(phrase, nth=0, k=0):
    q = [norm(x) for x in phrase.split()]
    seen = 0
    for i in range(len(WS) - len(q) + 1):
        if all(norm(WS[i + j]["w"]) == x for j, x in enumerate(q)):
            if seen == nth:
                return WS[i + k]["start"] + VOFF
            seen += 1
    raise KeyError(phrase)


VEND = WS[-1]["end"] + VOFF
DUR = VEND + 2.4
N = int(DUR * SR) + SR
T = dict(
    needed=P("needed just"), and0=P("and scored"), zero0=P("zero."), london=P("London,"), don=P("Don Bradman"), walks=P("walks out"),
    very=P("very last"), most=P("Most great"), avg50=P("average about"), bradmans=P("Bradman's"), over=P("over one"), hundred1=P("hundred."),
    fourMore=P("Four more"), exactly=P("exactly"), crowd=P("The crowd"), rises=P("rises"), england=P("England players"), three=P("three cheers."),
    cheers=P("cheers."), first=P("First ball,"), safely=P("safely."), second=P("Second ball"), googly=P("googly."), it=P("It spins"),
    other=P("other way,"), andHits=P("and hits"), stumps=P("stumps."), bowled=P("Bowled for"), duck1=P("duck."), whole=P("The whole"),
    silent=P("silent."), australia=P("Australia won"), never=P("never batted"), career=P("His career"), n99=P("ninety-nine point"),
    n9=P("nine four."), n4=P("nine four.", 0, 1), later=P("Bradman later"), didnt=P("didn't even"), today=P("Today,"), uses=P("uses the"),
    po=P("P.O. Box"), d1=P("nine nine nine four.", 0, 0), d2=P("nine nine nine four.", 0, 1), d3=P("nine nine nine four.", 0, 2),
    d4=P("nine nine nine four.", 0, 3), many=P("Many say"), tribute=P("tribute"), greatest2=P("greatest batsman ever"), duck2=P("duck.", 1),
    follow=P("Follow for"),
)
HOOK_END = 2.3
# the three balls: release, when the ball pitches, when it reaches the bat / stumps (the picture's ball clocks)
REL0, PITCH0, HIT0 = 3.25, 3.94, 4.58
REL1, PITCH1, BAT1 = 28.9, 28.9 + 0.7, 28.9 + 0.82
REL2, PITCH2, HIT2 = 32.3, 33.45, 36.55
SETS = [(0, T["later"] - 0.15, "oval"), (T["later"] - 0.15, T["today"] - 0.12, "home"), (T["today"] - 0.12, T["greatest2"] - 0.15, "post"),
        (T["greatest2"] - 0.15, DUR + 1, "oval")]
CUTS = [HOOK_END, T["and0"] - 0.1, T["london"] - 0.15, T["don"] - 0.12, T["most"] - 0.15, T["fourMore"] - 0.15, T["crowd"] - 0.12,
        T["england"] - 0.22, T["first"] - 0.15, T["second"] - 0.15, T["it"] - 0.1, T["andHits"] - 0.15, T["bowled"] - 0.1, T["whole"] - 0.1,
        T["australia"] - 0.12, T["career"] - 0.12, T["later"] - 0.15, T["today"] - 0.12, T["uses"] - 0.15, T["many"] - 0.15,
        T["greatest2"] - 0.15, T["follow"] - 0.15]
rng = np.random.default_rng(11)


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


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / lo) ** 4))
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


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


# ------------------------------------------------------------------ the ground
def clap(rr):
    """one hand clap: a bright, short burst of noise"""
    d = 0.03 + rr.random() * 0.02
    lo = 700 + rr.random() * 800
    return bandnoise(d, lo, lo * 5) * env(d, 0.0008, d * 0.35)


def applause(dur, density, seed=0):
    """thousands of people clapping: a dense bed of claps (plus a hiss for the far side of the ground)"""
    rr = np.random.default_rng(seed)
    n = int(dur * SR)
    out = np.zeros(n + SR // 10)
    bank = [clap(rr) for _ in range(40)]
    k = int(dur * density)
    starts = rr.integers(0, n, k)
    for i, s in enumerate(starts):
        c = bank[i % 40] * (0.4 + 0.6 * rr.random())
        out[s:s + len(c)] += c[: len(out) - s]
    out = out[:n] / np.sqrt(max(1.0, density / 40))
    hiss = bandnoise(dur, 900, 6000) * 0.25
    return out + fit(hiss, n)


def murmur(dur, seed=1):
    """a crowd talking among itself: band noise with slow, voice-rate wobble"""
    rr = np.random.default_rng(seed)
    n = int(dur * SR)
    ts = np.arange(n) / SR
    x = bandnoise(dur, 180, 2600)
    wob = 0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * ts + rr.random() * 6) * np.sin(2 * np.pi * 0.37 * ts + rr.random() * 6)
    return lowpass(x * wob, 1600)


def roar(dur, seed=2):
    """a cheering crowd: a hoarse vowel-ish roar"""
    x = bandnoise(dur, 250, 3200)
    ts = np.arange(int(dur * SR)) / SR
    return bandpass(x, 350, 1500) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.3 * ts))


def coo():
    """a pigeon: a soft, low 'croo-oo'"""
    a = sine(0.22, 420, 380, vib=0.06, vib_rate=28) * env(0.22, 0.03, 0.2)
    b = sine(0.35, 400, 330, vib=0.08, vib_rate=24) * env(0.35, 0.04, 0.3)
    return lowpass(np.concatenate([a, np.zeros(int(0.05 * SR)), b]), 900)


def chirp(rr):
    d = 0.05 + rr.random() * 0.06
    f0 = 2600 + rr.random() * 1600
    return sine(d, f0, f0 * (1.15 + rr.random() * 0.3)) * env(d, 0.004, d * 0.8)


def tick():
    return S(bandnoise(0.012, 2000, 7000) * env(0.012, 0.0005, 0.006), sine(0.04, 1800) * env(0.04, 0.0005, 0.02) * 0.3)


def ambience():
    ts = np.arange(N) / SR
    D = N / SR
    # the crowd's level over the story: buzzing, hushed for each ball, silent after the duck
    talk = murmur(D) * curve([(0, 0.5), (HOOK_END, 0.35), (T["don"], 0.5), (T["crowd"], 0.5), (T["first"], 0.3), (REL1 - 0.6, 0.12),
                               (BAT1 + 0.4, 0.2), (T["second"], 0.14), (REL2, 0.06), (HIT2, 0.05), (HIT2 + 0.25, 0.4), (T["duck1"], 0.5),
                               (T["whole"] + 0.2, 0.25), (T["silent"], 0.0), (T["australia"] - 0.1, 0.0), (T["australia"] + 0.4, 0.4),
                               (T["career"], 0.3), (D, 0.4)])
    city = lowpass(bandnoise(D, 30, 500), 180) * 0.12
    birds = Track()
    t = 1.1
    while t < D:
        birds.add(t, coo() if rng.random() < 0.4 else chirp(rng), 0.035)
        t += 1.4 + rng.random() * 2.2
    silence = curve([(0, 1), (T["whole"], 1), (T["silent"], 0.15), (T["australia"] - 0.2, 0.15), (T["australia"] + 0.3, 1), (D, 1)])
    oval = (talk * 0.35 + city) * silence + birds.x
    # old Bradman's room: a mantel clock and birds in the garden; the post office: room tone, a slow clock
    clock = Track()
    t = T["later"] - 0.15
    while t < T["today"]:
        clock.add(t, tick(), 0.06)
        t += 0.5
    garden = Track()
    t = T["later"]
    while t < T["today"]:
        garden.add(t, chirp(rng), 0.02)
        t += 0.4 + rng.random() * 0.6
    room = lowpass(bandnoise(D, 30, 400), 120) * 0.04
    home = room + clock.x + garden.x
    hall = bandpass(bandnoise(D, 60, 3000), 120, 900) * 0.05 * (0.9 + 0.1 * np.sin(2 * np.pi * 0.2 * ts))
    pclock = Track()
    t = T["today"]
    while t < T["greatest2"]:
        pclock.add(t, tick(), 0.035)
        t += 1.0
    post = hall + pclock.x
    return oval * mask("oval") + home * mask("home") + post * mask("post")


def crowd_events():
    """applause and cheering on the story's beats (part of the bed, so it is ducked under the voice too)"""
    tr = Track()

    def swell(a, b, g, dens=900, rise=0.8, fall=1.2, seed=0):
        d = b - a
        x = applause(d, dens, seed)
        ts = np.arange(len(x)) / SR
        e = np.clip(ts / rise, 0, 1) * np.clip((d - ts) / fall, 0, 1)
        tr.add(a, x * e, g)

    swell(7.4, 12.6, 0.18, 700, 1.4, 1.5, 1)                                   # he walks out to the wicket
    swell(T["crowd"] - 0.1, T["first"] - 0.1, 0.3, 1600, 0.6, 0.9, 2)         # the whole ground rises
    r = roar(T["first"] - T["crowd"])
    ts = np.arange(len(r)) / SR
    tr.add(T["crowd"], r * np.clip(ts / 0.8, 0, 1) * np.clip((len(r) / SR - ts) / 1.0, 0, 1), 0.07)
    for k, c in enumerate([T["three"] - 0.62, T["three"] - 0.02, T["cheers"] + 0.42]):   # hip, hip, HOORAY
        h = roar(0.55, 10 + k) * env(0.55, 0.06, 0.5, 2.5)
        tr.add(c - 0.1, h, 0.12)
    swell(T["safely"] + 0.25, T["safely"] + 2.0, 0.08, 400, 0.2, 0.8, 3)       # polite applause for the block
    tr.add(HIT2 + 0.15, roar(1.2, 4) * env(1.2, 0.05, 0.9, 3), 0.1)            # the gasp
    swell(T["australia"] + 0.2, T["career"] + 0.6, 0.16, 900, 1.0, 1.4, 5)     # applause as he walks off
    swell(T["greatest2"] - 0.1, DUR, 0.12, 700, 1.4, 1.6, 6)
    return tr.x


# ------------------------------------------------------------------ music
def pad(notes, d, g=1.0):
    out = np.zeros(int(d * SR))
    for m in notes:
        f = midi(m)
        x = sine(d, f, vib=0.003, vib_rate=4.5) + 0.35 * sine(d, 2 * f * 1.002) + 0.15 * sine(d, 3 * f * 0.999)
        out += x
    a = np.minimum(1, np.arange(len(out)) / (0.6 * SR)) * np.minimum(1, (len(out) - np.arange(len(out))) / (0.8 * SR))
    return lowpass(out * a, 1600) * g / len(notes)


def brush(d=0.18):
    return bandnoise(d, 2500, 9000) * env(d, 0.01, d * 0.7) * 0.6


def kick():
    return sine(0.25, 95, 42) * env(0.25, 0.001, 0.15)


def heartbeat():
    b = sine(0.16, 60, 38) * env(0.16, 0.002, 0.08)
    return S(b, np.pad(b * 0.7, (int(0.22 * SR), 0)))


def theme(tr, a, b, bpm, key, g=1.0, busy=False, drums=True):
    """a warm, nostalgic tune: a plucked melody over walking bass and a soft pad, brushed snare on 2 and 4"""
    beat = 60 / bpm
    prog = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]
    mel = [7, 9, 7, 4, 12, 11, 9, 7, 5, 9, 12, 9, 7, 4, 2, 4]
    t, i = a, 0
    while t < b - 0.05:
        bar = (i // 4) % 4
        ch = prog[bar]
        if i % 4 == 0:
            tr.add(t, pad([key + n for n in ch], beat * 4.2), 0.07 * g)
        tr.add(t, pluck(midi(key - 12 + ch[0] + [0, 7, 12, 7][i % 4]), beat * 0.9, bright=0.3) * env(beat * 0.9, 0.003, beat * 0.6), 0.05 * g)
        if drums and i % 2 == 1:
            tr.add(t, brush(), 0.035 * g)
        if i % 2 == 0 or busy:
            m = mel[(i // (1 if busy else 2)) % len(mel)]
            tr.add(t, pluck(midi(key + 12 + m), beat * 1.4, bright=0.6) * env(beat * 1.4, 0.003, beat * 0.9), 0.06 * g)
        t += beat
        i += 1


def music():
    tr = Track()
    # the hook: a low pulse, a held breath, a hit as the stumps go
    for k in range(5):
        tr.add(0.1 + k * 0.62, heartbeat(), 0.12)
    tr.add(0.0, pad([45, 52, 57], 4.4), 0.08)
    tr.add(HIT0 - 0.02, S(kick() * 1.6, sine(1.6, 55, 40) * env(1.6, 0.003, 1.2)), 0.2)
    # London, 1948: the theme
    theme(tr, T["london"] - 0.1, T["fourMore"] - 0.2, 92, 60, 0.9)
    # four more runs... exactly 100: climbing arpeggios to a big major chord
    beat = 60 / 92
    t, i = T["fourMore"] - 0.15, 0
    while t < T["exactly"] - 0.05:
        tr.add(t, pluck(midi(60 + [0, 4, 7, 12, 16, 19][i % 6] + 2 * (i // 6)), beat * 0.6, bright=0.7) * env(beat * 0.6, 0.002, beat * 0.4), 0.05)
        t += beat / 2
        i += 1
    tr.add(T["exactly"] - 0.05, pad([60, 64, 67, 72, 76], 3.6), 0.13)
    tr.add(T["exactly"] - 0.05, S(*(pluck(midi(m), 1.6, bright=0.8) for m in [72, 76, 79, 84])), 0.04)
    tr.add(T["exactly"] - 0.05, kick(), 0.12)
    # the crowd rises, three cheers: a broad swell
    tr.add(T["crowd"] - 0.1, pad([53, 60, 65, 69, 72], T["first"] - T["crowd"] + 0.2), 0.1)
    theme(tr, T["crowd"], T["first"] - 0.3, 92, 65, 0.6, drums=False)
    # the first ball, the second: suspense (a ticking pluck, a low drone), then near silence in slow motion
    drone = pad([38, 45], HIT2 - T["first"] + 0.3)
    ts = np.arange(len(drone)) / SR
    tr.add(T["first"] - 0.1, drone * np.clip(ts / 1.0, 0, 1), 0.055)
    t, i = T["first"] - 0.1, 0
    while t < REL2 - 0.2:
        tr.add(t, pluck(midi([62, 69, 65, 69][i % 4]), 0.25, bright=0.4) * env(0.25, 0.002, 0.15), 0.03)
        t += 60 / 120 / 2
        i += 1
    t = REL2 - 0.2
    while t < HIT2 - 0.3:                                                     # the slow-motion heartbeat
        tr.add(t, heartbeat(), 0.16)
        t += 0.95
    tr.add(HIT2 - 0.02, S(kick() * 1.8, sine(2.2, 49, 36) * env(2.2, 0.003, 1.6)), 0.22)
    # "a duck": two sorry little notes, then nothing
    tr.add(T["duck1"] + 0.35, pluck(midi(67), 0.5, bright=0.6) * env(0.5, 0.003, 0.3), 0.05)
    tr.add(T["duck1"] + 0.62, pluck(midi(62), 0.9, bright=0.6) * env(0.9, 0.003, 0.6), 0.05)
    # Australia won; he never batted again; 99.94: the theme slow and minor, the bell on the last digit
    tr.add(T["australia"] - 0.1, pad([45, 52, 57, 60], T["career"] - T["australia"] + 0.4), 0.08)
    theme(tr, T["australia"] + 0.3, T["later"] - 0.3, 76, 57, 0.6, drums=False)
    tr.add(T["n4"], S(bell(880, 2.4), bell(1320, 2.0) * 0.4), 0.06)
    # old Bradman, the post office: a music-box version, then the theme back for the tribute
    t, i = T["later"] - 0.15, 0
    while t < T["today"] - 0.2:
        tr.add(t, bell(midi(84 + [0, 4, 7, 12, 7, 4, 2, 7][i % 8]), 0.9), 0.025)
        t += 0.42
        i += 1
    tr.add(T["later"] - 0.15, pad([60, 64, 67], T["today"] - T["later"]), 0.06)
    t, i = T["today"] - 0.1, 0
    while t < T["many"] - 0.2:
        tr.add(t, pluck(midi(72 + [0, 7, 4, 7, 2, 7, 4, 7][i % 8]), 0.3, bright=0.5) * env(0.3, 0.002, 0.2), 0.035)
        if i % 4 == 0:
            tr.add(t, pluck(midi(48 + [0, 5, 7, 0][(i // 4) % 4]), 0.9, bright=0.3) * env(0.9, 0.003, 0.6), 0.05)
        t += 0.3
        i += 1
    tr.add(T["many"] - 0.1, pad([60, 64, 67, 71], T["greatest2"] - T["many"] + 0.3), 0.09)
    theme(tr, T["greatest2"] - 0.15, DUR - 0.8, 92, 60, 0.9)
    tr.add(T["follow"] - 0.1, pad([60, 64, 67, 72], DUR - T["follow"] + 0.5), 0.09)
    return tr.x * 0.55


# ------------------------------------------------------------------ effects
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, 0.08)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.2)


def knock():
    """leather on willow: a hollow 'tock'"""
    return S(sine(0.12, 820, 760) * env(0.12, 0.0005, 0.05), sine(0.09, 1640) * env(0.09, 0.0005, 0.03) * 0.4,
             bandnoise(0.02, 1500, 6000) * env(0.02, 0.0003, 0.01) * 0.5)


def wood_clatter(slow=1.0):
    """the ball into the stumps: a woody crack and the stumps rattling (slow = pitched down, stretched)"""
    d = 0.5 * slow
    base = S(sine(0.2 * slow, 520 / slow, 300 / slow) * env(0.2 * slow, 0.0005, 0.08 * slow),
             bandnoise(0.06 * slow, 600 / slow, 6000 / slow) * env(0.06 * slow, 0.0005, 0.03 * slow) * 0.8)
    rat = Track.__new__(Track)
    rat.x = np.zeros(int(d * SR) + SR)
    for k in range(5):
        tt = (0.05 + k * 0.06 + rng.random() * 0.03) * slow
        f = (700 + rng.random() * 500) / slow
        i = int(tt * SR)
        y = sine(0.07 * slow, f, f * 0.9) * env(0.07 * slow, 0.0005, 0.03 * slow) * (0.6 - 0.1 * k)
        rat.x[i:i + len(y)] += y
    return S(base, rat.x)


def bail_tinkle(slow=1.0):
    out = np.zeros(int(1.2 * slow * SR))
    for k in range(3):
        f = (2600 + rng.random() * 900) / slow
        y = sine(0.05 * slow, f) * env(0.05 * slow, 0.0003, 0.02 * slow)
        i = int((0.25 + k * 0.22) * slow * SR)
        out[i:i + len(y)] += y * (0.7 - 0.15 * k)
    return out


def whirr(d):
    """the spinning ball through the air, slowed: a fluttering hum"""
    ts = np.arange(int(d * SR)) / SR
    return lowpass(bandnoise(d, 80, 1200), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * ts)) * np.hanning(len(ts))


def footsteps(tr, a, b, rate, g):
    t = a
    while t < b:
        tr.add(t, S(lowpass(bandnoise(0.07, 60, 900), 400) * env(0.07, 0.002, 0.03), sine(0.06, 90, 60) * env(0.06, 0.002, 0.03) * 0.4), g)
        t += rate * (0.9 + 0.2 * rng.random())


def quack():
    """a duck: a nasal, buzzy 'quack' (a pulse train through two nasal formants, pitch dropping)"""
    d = 0.24
    ts = np.arange(int(d * SR)) / SR
    f = 520 * (0.8 ** (ts / d))
    ph = np.cumsum(f) / SR
    buzz = (ph % 1.0) < 0.18
    x = buzz.astype(float) - buzz.mean()
    y = bandpass(x, 900, 1600) + 0.7 * bandpass(x, 2200, 3000) + 0.3 * bandpass(x, 400, 700)
    e = np.minimum(1, ts / 0.015) * np.clip((d - ts) / 0.08, 0, 1)
    return y * e / (np.abs(y).max() + 1e-9)


def clack():
    """a scoreboard tile flipping over"""
    return S(sine(0.05, 1100, 800) * env(0.05, 0.0005, 0.02), bandnoise(0.03, 1500, 5000) * env(0.03, 0.0003, 0.012) * 0.6, thud(0.08, 500) * 0.6)


def creak(d=0.6, f0=170):
    ts = np.arange(int(d * SR)) / SR
    f = f0 + 70 * np.sin(2 * np.pi * 1.8 * ts)
    return lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 31 * ts) > 0), 1600) * env(d, 0.03, d * 0.8) * 0.5


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.06)
    tr.add(0.0, S(thud(0.9, 80) * 1.4, sine(0.7, 70, 40) * env(0.7, 0.002, 0.45)), 0.2)   # the cold open
    # the hook's ball: run-up, the whirr in slow motion, the stumps on "zero"
    footsteps(tr, HOOK_END - 0.05, REL0 - 0.1, 0.27, 0.09)
    tr.add(REL0, whirr(HIT0 - REL0), 0.08)
    tr.add(PITCH0, thud(0.3, 260), 0.12)
    tr.add(HIT0, wood_clatter(2.2), 0.3)
    tr.add(HIT0 + 0.05, bail_tinkle(2.2), 0.1)
    # the bar chart: each bat pops up; Bradman's grows and lands with a thunk
    for i in range(4):
        tr.add(T["avg50"] - 0.05 + i * 0.16, pop(380 + i * 60, 0.18), 0.07)
    tr.add(T["over"] - 0.35, sweepnoise(0.9, 200, 1600, 0.3) * np.hanning(int(0.9 * SR)), 0.08)
    tr.add(T["over"] + 0.5, S(thud(0.4, 180) * 1.3, knock() * 0.4), 0.16)
    # the scoreboard tiles: 101.39 -> 100.00 (and a chime), later -> 99.94
    for i in range(6):
        tr.add(T["exactly"] + 0.05 + i * 0.09, clack(), 0.07)
    tr.add(T["exactly"] + 0.6, S(bell(1568, 1.4), bell(2093, 1.2) * 0.5), 0.04)
    for tt in [T["n99"], T["n99"] + 0.06, T["n99"] + 0.12, T["n9"], T["n4"]]:
        tr.add(tt, clack(), 0.08)
    # the first ball: run-up, the dead bat's knock
    footsteps(tr, 26.05, REL1 - 0.1, 0.33, 0.06)
    tr.add(PITCH1, thud(0.2, 300), 0.08)
    tr.add(BAT1, knock(), 0.22)
    # the googly: run-up, a slowed release, the bounce, the whirr past the bat, the stumps in slow motion
    footsteps(tr, 30.7, REL2 - 0.2, 0.3, 0.07)
    tr.add(REL2 - 0.05, whoosh(0.6, 1800, 400), 0.05)
    tr.add(PITCH2, S(thud(0.5, 200) * 1.2, bandnoise(0.15, 300, 2500) * env(0.15, 0.002, 0.08) * 0.3), 0.14)
    tr.add(PITCH2 + 0.1, whirr(HIT2 - PITCH2 - 0.1), 0.09)
    tr.add(HIT2, wood_clatter(2.6), 0.34)
    tr.add(HIT2 + 0.05, bail_tinkle(2.6), 0.12)
    # the duck
    tr.add(T["duck1"] - 0.05, pop(700, 0.1), 0.06)
    tr.add(T["duck1"] + 0.02, quack(), 0.14)
    tr.add(T["duck1"] + 0.32, quack(), 0.1)
    tr.add(T["duck2"] + 0.02, quack(), 0.12)
    tr.add(T["duck2"] + 0.3, quack(), 0.08)
    # the post office: a tick per digit, the brass door, the decimal point
    for k in ["d1", "d2", "d3", "d4"]:
        tr.add(T[k] - 0.02, S(tick(), pop(1500, 0.05) * 0.5), 0.12)
    tr.add(T["tribute"] - 0.02, S(bell(2093, 1.0), bell(3136, 0.8) * 0.4), 0.05)
    tr.add(T["tribute"] + 0.33, creak(0.6, 190), 0.05)
    tr.add(T["tribute"] + 0.9, thud(0.12, 700), 0.05)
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
    marks = [0, HOOK_END, T["don"], T["most"], T["crowd"], T["first"], T["second"], HIT2, T["whole"], T["australia"], T["later"],
             T["today"], T["many"], T["greatest2"], VEND]
    for a, b in zip(marks[:-1], marks[1:]):   # voice over bed, where he speaks
        i, j = int(a * SR), int(b * SR)
        if j - i > SR // 2 and db(v[i:j]) > -60:
            print(f"  {a:5.1f}-{b:5.1f}  voice {db(v[i:j]):6.1f} dB  bed {db(under[i:j]):6.1f} dB  ->  {db(v[i:j]) - db(under[i:j]):5.1f} dB")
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
