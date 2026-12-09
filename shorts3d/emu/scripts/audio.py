"""Sound for DR. DID YOU KNOW: THE WAR AUSTRALIA LOST... TO BIRDS: the Western Australian wheatbelt in 1932 (hot
wind, flies, cicadas, magpies, a creaking windmill), a Perth office (ceiling fan, a clock), the Major's sepia daydream;
the Lewis gun's bursts, the jam, spent cases tinkling, the army truck's engine and its bumps, emu feet thudding and their
low drumming, a rubber stamp, a puff of feathers; a cheeky military march (snare, tuba, piccolo-ish plucks) that gets
cocky, then frantic in the chase, pompous in the dream, deflates with a sad trombone when the soldiers go home and ends
smug. SFX on the story beats (times from voice/words.json, the same word times the picture uses) and the ElevenLabs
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
PH = dict(lost="lost.", theEnemy="The enemy?", birds="Birds.", after="After World", western="Western Australia", then="Then about",
          n20k="20,000", emus1="emus showed", eating="eating", trampling="trampling", farmers="The farmers,", answer="The answer:",
          send="send in", inNov="In November", nov="November", major="Major Meredith", twoSold="two soldiers,", twoGuns="two machine",
          tenk="10,000 bullets", what="What could", wrong="wrong?", everything="Everything.", moment="The moment", shooting="shooting", split="split",
          so="So they", mount="mount", but="But the", bumpy="bumpy", aim="aim,", emus3="emus are", faster="faster", even="Even when",
          hit="hit,", keep="keep running.", theMajor="The Major later", take="take bullets", face="face any", month="After about",
          fired="fired", roughly="roughly", soldiersSent="The soldiers were", sentHome="sent home.", stayed="The emus stayed.",
          history="History", great="Great Emu", follow="Follow for")
T = {k: P(v) for k, v in PH.items()}
T["tenk2"] = P("10,000 bullets", 1)
HOOK_END = 3.35
SETS = [(0, HOOK_END, "hook"), (HOOK_END, T["farmers"] - 0.1, "farm"), (T["farmers"] - 0.1, T["inNov"] - 0.1, "office"),
        (T["inNov"] - 0.1, T["face"] - 0.5, "farm"), (T["face"] - 0.5, T["month"] - 0.1, "dream"), (T["month"] - 0.1, DUR + 1, "farm")]
CUTS = [HOOK_END, T["lost"] - 0.1, T["birds"] - 0.1, T["after"] - 0.1, T["then"] - 0.1, T["eating"] - 0.1, T["farmers"] - 0.1, T["inNov"] - 0.1,
        T["everything"] - 0.1, T["split"] - 0.3, T["so"] - 0.1, T["even"] - 0.1, T["theMajor"] - 0.1, T["face"] - 0.5, T["month"] - 0.1,
        T["soldiersSent"] - 0.1, T["stayed"] - 0.1, T["follow"] - 0.1]
inT = lambda t, a, b: a <= t < b  # noqa: E731
firing = lambda t: (t < 2.9) if t < HOOK_END else True if inT(t, T["shooting"] - 0.05, T["split"] - 0.3) else (np.sin(t * 2.3) > -0.3) if inT(t, T["mount"], T["even"] - 0.1) else False  # noqa: E731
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


# ------------------------------------------------------------------ places
def chirp(rr):
    d = 0.05 + rr.random() * 0.06
    f0 = 2600 + rr.random() * 1600
    return sine(d, f0, f0 * (1.15 + rr.random() * 0.3)) * env(d, 0.004, d * 0.8)


def magpie(rr):
    """a fluting, gargling warble"""
    out = []
    for k in range(5 + int(rr.random() * 4)):
        d = 0.08 + rr.random() * 0.1
        f0 = 900 + rr.random() * 900
        out.append(sine(d, f0, f0 * (0.8 + rr.random() * 0.5), vib=0.03, vib_rate=30) * env(d, 0.01, d * 0.8))
    return np.concatenate(out)


def creak(d=0.9, f0=180):
    ts = np.arange(int(d * SR)) / SR
    f = f0 + 120 * np.sin(2 * np.pi * 1.3 * ts)
    return lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 37 * ts) > 0), 1800) * env(d, 0.05, d * 0.8) * 0.5


def tick():
    return S(bandnoise(0.012, 2000, 7000) * env(0.012, 0.0005, 0.006), sine(0.04, 1800) * env(0.04, 0.0005, 0.02) * 0.3)


def ambience():
    ts = np.arange(N) / SR
    wind = lowpass(bandnoise(N / SR, 60, 1800), 800) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * ts))
    cicada = bandnoise(N / SR, 4200, 6500) * 0.012 * (0.5 + 0.5 * (np.sin(2 * np.pi * 0.25 * ts) > 0)) * (0.7 + 0.3 * np.sin(2 * np.pi * 48 * ts))
    fly = sine(N / SR, 210, vib=0.06, vib_rate=7) * 0.004 * np.clip(np.sin(2 * np.pi * 0.13 * ts + 1), 0, 1)
    birds = Track()
    t = 0.6
    while t < DUR:
        birds.add(t, magpie(rng) if rng.random() < 0.35 else chirp(rng), 0.025)
        t += 0.6 + rng.random() * 1.6
    mill = Track()
    t = 0.3
    while t < DUR:
        mill.add(t, creak(0.5, 260), 0.012)
        t += 2.6
    farm = wind + cicada + fly + birds.x + mill.x
    fan = lowpass(bandnoise(N / SR, 40, 500), 160) * 0.05 * (0.8 + 0.2 * np.sin(2 * np.pi * 5 * ts / 6.28 * 5))
    clock = Track()
    t = T["farmers"]
    while t < T["inNov"]:
        clock.add(t, tick(), 0.05)
        t += 1.0
    traffic = lowpass(bandnoise(N / SR, 60, 900), 300) * 0.015
    office = fan + clock.x + traffic
    dream = wind * 0.4 + birds.x * 0.3
    hook = wind * 0.6 + cicada * 0.5
    return hook * mask("hook") + farm * mask("farm") + office * mask("office") + dream * mask("dream")


# ------------------------------------------------------------------ music
def tuba(m, d):
    f = midi(m)
    return lowpass(S(sine(d, f), sine(d, 2 * f) * 0.5, sine(d, 3 * f) * 0.25, sine(d, 4 * f) * 0.1), 900) * env(d, 0.02, d * 0.7)


def snare(d=0.14):
    return S(bandnoise(d, 1500, 9000) * env(d, 0.001, d * 0.5), sine(d, 210, 180) * env(d, 0.001, d * 0.3) * 0.5)


def kick():
    return sine(0.2, 110, 45) * env(0.2, 0.001, 0.12)


def roll(d):
    tr = np.zeros(int(d * SR) + SR // 10)
    for k in range(int(d / 0.045)):
        s = snare(0.06) * (0.35 + 0.65 * k / max(1, d / 0.045))
        i = int(k * 0.045 * SR)
        tr[i:i + len(s)] += s[: len(tr) - i]
    return tr


def trombone(m0, m1, d):
    ts = np.arange(int(d * SR)) / SR
    f = midi(m0) * (midi(m1) / midi(m0)) ** (ts / d) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * ts) * (ts > d * 0.4))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph) + 0.25 * np.sin(4 * ph) + 0.12 * np.sin(5 * ph)
    return fit(lowpass(x, 1400), int(d * SR)) * fit(env(d, 0.05, d * 0.9), int(d * SR))


def march(tr, a, b, bpm, key, g=1.0, mel=None, drums=True, busy=False):
    """an oom-pah march: tuba on 1 and 3, chords on 2 and 4, snare, a perky plucked tune on top"""
    beat = 60 / bpm
    prog = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]
    roots = [0, 5, 7, 0, 0, 5, 7, 0]
    mel = mel or [12, 14, 16, 12, 17, 16, 14, 11, 12, 16, 19, 16, 17, 14, 12, 12]
    t, i = a, 0
    while t < b - 0.05:
        bar = (i // 4) % 8
        ch = prog[bar]
        if i % 2 == 0:
            tr.add(t, tuba(key - 12 + roots[bar] + (7 if i % 4 == 2 else 0), beat * 0.9), 0.11 * g)
            if drums:
                tr.add(t, kick(), 0.08 * g)
        else:
            for n in ch:
                tr.add(t, pluck(midi(key + n), beat * 0.6, bright=0.5) * env(beat * 0.6, 0.002, beat * 0.3), 0.025 * g)
            if drums:
                tr.add(t, snare(), 0.07 * g)
        if drums and busy and i % 2 == 1:
            tr.add(t + beat / 2, snare(0.08), 0.04 * g)
        m = mel[i % len(mel)]
        tr.add(t, pluck(midi(key + 12 + m), beat * 0.8, bright=0.8) * env(beat * 0.8, 0.002, beat * 0.5), 0.05 * g)
        if busy:
            tr.add(t + beat / 2, pluck(midi(key + 12 + mel[(i + 3) % len(mel)]), beat * 0.4, bright=0.8) * env(beat * 0.4, 0.002, beat * 0.25), 0.035 * g)
        t += beat
        i += 1


def music():
    tr = Track()
    # the hook: a snare roll into a big brassy hit, then the march kicks in under the gunfire
    tr.add(0.0, roll(0.7), 0.07)
    tr.add(0.7, S(tuba(34, 0.6), tuba(41, 0.6) * 0.6, kick() * 1.5), 0.2)
    march(tr, 0.75, HOOK_END - 0.1, 132, 58, 0.6)
    # "...and lost": the march stumbles into a wonky tuba slide
    tr.add(T["lost"] - 0.05, trombone(46, 40, 0.9), 0.08)
    # "Birds.": a dry pizzicato blink
    tr.add(T["birds"] + 0.7, pluck(midi(84), 0.2, bright=0.9), 0.05)
    # after the war, the wheat farms: a sunny, easy pastoral in F
    beat = 60 / 96
    prog = [[53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]]
    t, i = T["after"] - 0.1, 0
    while t < T["then"] - 0.2:
        ch = prog[(i // 8) % 4]
        tr.add(t, pluck(midi(ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), 0.6, bright=0.5) * env(0.6, 0.003, 0.35), 0.04)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.05)
        t += beat / 2
        i += 1
    # then the emus: a creeping, rising tuba ostinato and timpani rumble
    t, i = T["then"] - 0.1, 0
    while t < T["farmers"] - 0.2:
        tr.add(t, tuba([41, 44, 41, 46][i % 4] + (i // 8), 0.3), 0.1)
        if i % 4 == 0:
            tr.add(t, S(kick(), sine(0.6, 55, 50) * env(0.6, 0.002, 0.4)), 0.09)
        t += 0.3
        i += 1
    # the office: a plinky, pleading little waltz-ish figure; then the stamp and a fanfare stab
    t, i = T["farmers"], 0
    while t < T["send"] - 0.2:
        tr.add(t, pluck(midi([69, 72, 71, 69, 67, 69, 64, 65][i % 8]), 0.4, bright=0.6) * env(0.4, 0.002, 0.25), 0.04)
        if i % 3 == 0:
            tr.add(t, tuba(45 if (i // 3) % 2 == 0 else 40, 0.35), 0.06)
        t += 0.32
        i += 1
    tr.add(T["send"] + 0.05, S(*(tuba(m, 1.1) * 0.6 for m in [46, 50, 53, 58])), 0.12)
    tr.add(T["send"] + 0.05, roll(0.5), 0.05)
    # the army arrives: the march, cocky
    march(tr, T["inNov"], T["everything"] - 0.15, 116, 58, 1.0)
    tr.add(T["wrong"] + 0.15, S(pluck(midi(79), 0.3, bright=0.9), pluck(midi(84), 0.3, bright=0.9)), 0.05)
    # "Everything.": record-scratch stop, then the battle: the march at a frantic gallop
    tr.add(T["everything"] - 0.05, sweepnoise(0.25, 3000, 400, 0.3) * np.hanning(int(0.25 * SR)), 0.08)
    march(tr, T["moment"], T["theMajor"] - 0.2, 168, 57, 0.8, busy=True)
    # the Major's boast and his daydream: grand and pompous
    march(tr, T["theMajor"] - 0.1, T["month"] - 0.2, 100, 58, 1.0, mel=[12, 12, 16, 19, 24, 19, 16, 19, 21, 19, 17, 16, 14, 12, 7, 12])
    tr.add(T["face"] - 0.5, roll(0.6), 0.06)
    # a month later: the deflating sad trombone
    for k, (m0, m1, d) in enumerate([(52, 51, 0.5), (51, 50, 0.5), (50, 49, 0.5), (49, 47, 1.4)]):
        tr.add(T["soldiersSent"] - 0.1 + k * 0.5, trombone(m0, m1, d), 0.09)
    t, i = T["month"], 0
    while t < T["soldiersSent"] - 0.3:
        tr.add(t, tuba([46, 41, 44, 39][i % 4], 0.7), 0.07)
        t += 0.8
        i += 1
    # the emus stayed: a smug, swaggering little tuba-and-snare strut to the end
    beat = 60 / 104
    t, i = T["stayed"], 0
    while t < DUR - 1.4:
        if i % 2 == 0:
            tr.add(t, tuba([46, 53, 51, 53, 46, 53, 49, 50][(i // 2) % 8] - 12, beat * 0.8), 0.11)
        else:
            tr.add(t, snare(0.1), 0.05)
        if i % 4 == 3:
            tr.add(t + beat / 2, pluck(midi(82), 0.2, bright=0.9), 0.04)
        t += beat
        i += 1
    tr.add(T["great"] - 0.05, S(*(tuba(m, 1.6) * 0.6 for m in [46, 50, 53, 58])), 0.13)
    tr.add(T["great"] - 0.05, roll(0.4), 0.05)
    return tr.x * 0.5


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, 0.08)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.2)


def ding(f=1320, d=1.2):
    return bell(f, d)


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


def shot():
    """one round from the Lewis gun: a crack, a chesty thump"""
    return S(bandnoise(0.05, 800, 9000) * env(0.05, 0.0005, 0.02) * 1.2, lowpass(bandnoise(0.12, 30, 900), 400) * env(0.12, 0.001, 0.06) * 1.3,
             sine(0.08, 140, 60) * env(0.08, 0.001, 0.04) * 0.8)


def tink(f):
    return S(sine(0.18, f, f * 1.003) * env(0.18, 0.0005, 0.08) * 0.6, sine(0.12, f * 2.76) * env(0.12, 0.0005, 0.04) * 0.3)


def emu_step():
    return S(lowpass(bandnoise(0.07, 60, 1200), 600) * env(0.07, 0.001, 0.03), sine(0.06, 90, 60) * env(0.06, 0.001, 0.03) * 0.5)


def drum(d=0.5):
    """the emu's low, hollow drumming: a soft 'oom-oom-oom'"""
    ts = np.arange(int(d * SR)) / SR
    return lowpass(np.sin(2 * np.pi * 70 * ts) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * ts)), 300) * env(d, 0.03, d * 0.8)


def engine(a, b, g, bumpy=False):
    n = int((b - a) * SR)
    ts = np.arange(n) / SR
    f = 32 + 4 * np.sin(2 * np.pi * 0.4 * ts)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = lowpass((np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 2) * 0.4) * (0.7 + 0.3 * np.sin(ph / 4)), 500) + lowpass(bandnoise((b - a), 50, 900), 300) * 0.4
    e = np.clip(np.minimum(ts / 0.4, (b - a - ts) / 0.5), 0, 1)
    return a, x * e * g


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every cut
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.08)
    tr.add(0.0, S(thud(1.0, 80) * 1.6, sine(0.8, 70, 38) * env(0.8, 0.002, 0.5)), 0.25)   # the cold open slams in
    # the Lewis gun: ~9 rounds a second while it fires, cases tinkling
    t, k = 0.02, 0
    while t < DUR:
        if firing(t):
            near = t < HOOK_END or inT(t, T["everything"], T["split"] - 0.3)
            g = 0.15 if t < HOOK_END else 0.26 if near else 0.2 if inT(t, T["so"], T["even"]) else 0.12
            tr.add(t, shot(), g * (0.85 + 0.3 * rng.random()))
            if near and k % 2 == 0:
                tr.add(t + 0.35 + rng.random() * 0.2, tink(3200 + rng.random() * 1800), 0.04)
            k += 1
            t += 0.105 + rng.random() * 0.015
        else:
            t += 0.02
    # the jam: a clack, a dry click-click, a fizzle
    tr.add(T["lost"] + 0.0, S(thud(0.12, 900), bandnoise(0.04, 2000, 8000) * env(0.04, 0.0005, 0.02)), 0.25)
    for k in range(2):
        tr.add(T["lost"] + 0.45 + k * 0.35, S(bandnoise(0.02, 3000, 9000) * env(0.02, 0.0005, 0.01), tink(1800) * 0.4), 0.12)
    tr.add(T["lost"] + 0.2, lowpass(bandnoise(1.2, 300, 3000), 1500) * env(1.2, 0.05, 1.0), 0.04)
    # the hook's emus thud past; "Birds.": a low drum and a blink
    for tc in [0.9, 1.55, 2.2, 2.85]:
        for s in range(6):
            tr.add(tc - 0.35 + s * 0.12, emu_step(), 0.1 if tc in (0.9, 2.85) else 0.05)
    tr.add(T["birds"] - 0.1, drum(0.9), 0.14)
    tr.add(T["birds"] + 0.72, pop(1400, 0.06), 0.05)
    # the herd pours over the ridge: a rumble of thousands of feet
    ts = np.arange(int((T["farmers"] - T["then"]) * SR)) / SR
    rum = fit(lowpass(bandnoise(len(ts) / SR, 30, 900), 350), len(ts)) * np.clip(ts / 1.5, 0, 1) * np.clip((len(ts) / SR - ts) / 0.4, 0, 1)
    tr.add(T["then"], rum, 0.12)
    # pecking, crunching, a fence post kicked over
    for k in range(10):
        tr.add(T["eating"] + 0.1 + k * 0.17, S(bandnoise(0.05, 1500, 6000) * env(0.05, 0.001, 0.025)), 0.05)
    tr.add(T["trampling"] + 0.1, S(thud(0.3, 300), creak(0.3, 120)), 0.22)
    tr.add(T["trampling"] + 0.45, thud(0.4, 200), 0.15)
    # the rubber stamp
    tr.add(T["send"] - 0.03, S(thud(0.35, 260) * 1.5, bandnoise(0.03, 1000, 5000) * env(0.03, 0.0005, 0.015)), 0.35)
    # the truck rolls in; brakes; doors; boots
    a, x = engine(T["inNov"] - 0.6, T["major"] + 0.3, 0.12)
    tr.add(a, x)
    tr.add(T["major"] - 0.35, bandnoise(0.5, 2500, 6000) * env(0.5, 0.02, 0.4), 0.03)
    tr.add(T["major"] - 0.1, thud(0.2, 600), 0.12)
    t = T["major"]
    while t < T["what"]:
        tr.add(t, thud(0.1, 500), 0.06)
        t += 0.38
    # "Everything.": heads pop up, a nervous drum; then they scatter: thousands of thumping feet
    for k in range(5):
        tr.add(T["everything"] + 0.05 + k * 0.05, pop(900 + k * 120, 0.05), 0.03)
    ts = np.arange(int((T["so"] - T["shooting"]) * SR)) / SR
    tr.add(T["shooting"] + 0.1, fit(lowpass(bandnoise(len(ts) / SR, 30, 1200), 500), len(ts)) * np.clip(ts / 0.6, 0, 1) * np.clip((len(ts) / SR - ts) / 0.6, 0, 1), 0.12)
    # the chase: engine roaring, bumps and rattles, emu feet
    a, x = engine(T["so"] - 0.2, T["even"] + 0.1, 0.16)
    tr.add(a, x)
    rb = np.random.default_rng(3)
    t = T["so"]
    while t < T["theMajor"] - 0.2:
        if t < T["even"]:
            tr.add(t, S(thud(0.2, 200), bandnoise(0.08, 1500, 5000) * env(0.08, 0.001, 0.04) * 0.5), 0.12 if t > T["but"] else 0.07)
        t += 0.22 + rb.random() * 0.3
    t = T["so"]
    while t < T["theMajor"] - 0.2:
        tr.add(t, emu_step(), 0.05)
        t += 0.13
    # the hit: a thwack and a puff of feathers, and it keeps running
    tr.add(T["hit"] - 0.02, S(thud(0.15, 900), bandnoise(0.06, 2000, 8000) * env(0.06, 0.001, 0.03)), 0.3)
    tr.add(T["hit"] + 0.02, whoosh(0.5, 3000, 800), 0.1)
    tr.add(T["keep"] + 0.5, pop(1400, 0.06), 0.04)
    # the report: a pen scratching
    tr.add(T["theMajor"] + 0.2, bandnoise(1.6, 2500, 7000) * env(1.6, 0.05, 1.4) * (0.5 + 0.5 * np.sin(np.arange(int(1.6 * SR)) / SR * 2 * np.pi * 6)), 0.015)
    # the casings: a mountain of brass, settling
    for k in range(12):
        tr.add(T["month"] + 0.1 + k * 0.08 + rng.random() * 0.05, tink(2800 + rng.random() * 2400), 0.05)
    tr.add(T["tenk2"], pop(700, 0.12), 0.06)
    # the truck drives off home
    a, x = engine(T["sentHome"] - 0.5, T["stayed"] + 1.5, 0.12)
    tr.add(a, x * np.linspace(1, 0.2, len(x)))
    # the end: a smug drum from the emu in the hat, the title, follow
    tr.add(T["stayed"] + 0.3, drum(0.8), 0.12)
    tr.add(T["great"], S(ding(1047, 1.5), ding(1568, 1.5) * 0.5), 0.06)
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
