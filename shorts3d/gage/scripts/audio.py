"""Sound for DR. DID YOU KNOW: THE MAN WHO SURVIVED AN IRON ROD THROUGH HIS HEAD: the Vermont hills in 1848 (wind,
birds, a river, picks ringing up the cut), the tamping iron's clinks, a spark and the blast, the rod's whoosh and its
thunk into the dirt, an ox cart's creak, a village street (hooves, a buggy, chatter), a six-horse stagecoach on an
Andes road (galloping hooves, wheels, wind), a quiet museum room today; a fiddle-and-banjo-ish folk tune that turns
tense, a low pulse under the blast, a hopeful tune in Chile and a soft, wondering coda; SFX on the story beats (times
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
    rod=("iron rod", 0), skull=("skull", 0), satUp=("sat up", 0), sept=("September", 0), job=("His job", 0), pack=("pack", 0),
    longIron=("long iron", 0), spark=("A spark", 0), sets=("sets off", 0), early=("early.", 0), rockets=("The rod rockets", 0),
    entering=("entering", 0), cheek=("cheekbone", 0), bursting=("bursting", 0), lands=("It lands", 0), m25=("25 meters", 0),
    andP=("And Phineas", 0), within=("Within", 0), rides=("He rides", 0), doctor=("When the doctor", 0), arrives=("arrives,", 0),
    here=("Here is", 0), survived=("He survived,", 0), rodHad=("The rod had", 0), front=("front", 0), once=("once-polite", 0),
    crude=("crude.", 0), noLonger=("no longer", 0), twist=("But here's", 0), stagecoach=("stagecoach", 0), today=("Today,", 0),
    harvard=("Harvard.", 0), scientists=("scientists", 0), personality=("personality.", 0), oneAcc=("One accident", 0),
    forever=("forever.", 0), follow=("Follow for", 0)).items()}
HOOK = T["rod"] - 0.35
HOOK_X = 1.7
SETS = [(0, T["sept"] - 0.1, "hook"), (T["sept"] - 0.1, T["early"] - 0.05, "hills"), (T["early"] - 0.05, T["andP"] - 0.1, "blast"),
        (T["andP"] - 0.1, T["rides"] - 0.1, "hills"), (T["rides"] - 0.1, T["doctor"] - 0.1, "road"), (T["doctor"] - 0.1, T["twist"] - 0.1, "village"),
        (T["twist"] - 0.1, T["today"] - 0.1, "andes"), (T["today"] - 0.1, DUR + 1, "museum")]
CUTS = [HOOK_X, T["sept"], T["job"], T["spark"], T["rockets"], T["entering"], T["lands"], T["andP"], T["rides"], T["doctor"], T["survived"],
        T["once"], T["twist"], T["today"], T["oneAcc"]]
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


def hoof():
    return S(lowpass(bandnoise(0.05, 300, 3000), 1500) * env(0.05, 0.001, 0.025), sine(0.05, 420) * env(0.05, 0.001, 0.02) * 0.4)


def clink(f=2400):
    return S(bandnoise(0.02, 3000, 9000) * env(0.02, 0.0005, 0.01), sine(0.3, f, f * 0.99) * env(0.3, 0.001, 0.2) * 0.5, sine(0.3, f * 2.7) * env(0.3, 0.001, 0.1) * 0.2)


def roar(n, f0, f1):
    return lowpass(bandnoise(n / SR, f0, f1), f1 * 0.6)


def creak(d=0.9):
    ts = np.arange(int(d * SR)) / SR
    f = 180 + 120 * np.sin(2 * np.pi * 1.3 * ts)
    return lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 37 * ts) > 0), 1800) * env(d, 0.05, d * 0.8) * 0.5


def ambience():
    ts = np.arange(N) / SR
    wind = lowpass(bandnoise(N / SR, 60, 1600), 700) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * ts))
    river = lowpass(bandnoise(N / SR, 300, 4000), 2200) * 0.02
    birds = Track()
    t = 0.2
    while t < DUR:
        birds.add(t, chirp(rng), 0.03)
        t += 0.3 + rng.random() * 0.7
    picks = Track()
    t = 0.4
    while t < DUR:                                                                 # distant picks ringing up the cut
        picks.add(t, clink(1800 + rng.random() * 600), 0.012)
        t += 0.7 + rng.random() * 0.6
    hills = wind + river + birds.x + picks.x
    tau = ts - T["early"]
    blast = wind * 0.5 + roar(N, 25, 260) * 0.15 * np.where(tau > 0, np.exp(-np.clip(tau, 0, None) / 4), 0) + birds.x * 0.2
    cart = Track()
    t = T["rides"]
    while t < T["doctor"]:
        cart.add(t, creak(0.6), 0.03)
        for k in range(2):
            cart.add(t + 0.3 + k * 0.4, hoof(), 0.03)
        t += 0.8 + rng.random() * 0.2
    road = wind * 0.8 + birds.x + cart.x
    street = Track()
    t = T["doctor"]
    while t < T["twist"]:
        for k in range(4):
            street.add(t + k * 0.2, hoof(), 0.025)
        t += 1.6 + rng.random() * 0.8
    chatter = lowpass(bandnoise(N / SR, 250, 2500), 1400) * 0.012 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * ts) ** 2)
    village = wind * 0.5 + birds.x * 0.6 + street.x + chatter
    gallop = Track()
    t = T["twist"]
    while t < T["today"]:
        for k in range(6):
            for j in range(3):
                gallop.add(t + k * 0.03 + j * 0.09, hoof(), 0.035)
        t += 0.42
    wheels = lowpass(bandnoise(N / SR, 80, 1200), 500) * 0.05
    andes = wind * 1.6 + gallop.x + wheels
    room = lowpass(bandnoise(N / SR, 40, 600), 200) * 0.02 + lowpass(bandnoise(N / SR, 500, 3000), 1500) * 0.003
    hook = wind * 0.5 + birds.x * 0.4 + picks.x * 0.6
    return (hook * mask("hook") + hills * mask("hills") + blast * mask("blast") + road * mask("road") + village * mask("village")
            + andes * mask("andes") + room * mask("museum"))


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 104
    # the hills: a bright folk tune in G, plucked, with a bass
    mel = [67, 71, 74, 71, 72, 76, 74, 71, 67, 71, 74, 79, 78, 74, 72, 69]
    bass = [43, 50, 48, 50, 43, 50, 45, 50]
    t, i = T["sept"] - 0.1, 0
    while t < T["early"] - 0.25:
        tense = min(1, max(0, (t - T["spark"] + 1.2) / 1.0))
        if tense < 1:
            tr.add(t, pluck(midi(mel[i % 16]), 0.5, bright=0.6) * env(0.5, 0.003, 0.3), 0.08 * (1 - tense))
        if i % 2 == 0:
            tr.add(t, pluck(midi(bass[(i // 2) % 8]), 0.4, bright=0.4) * env(0.4, 0.003, 0.25), 0.05)
        t += beat / 2
        i += 1
    # the hook and the blast: a heavy low pulse in E minor
    for a, b, g in [(0.0, T["sept"] - 0.2, 0.4), (T["early"] + 0.4, T["andP"] - 0.2, 0.5)]:
        t, i = a, 0
        while t < b:
            tr.add(t, sine(0.3, midi(40), midi(39)) * env(0.3, 0.003, 0.22), 0.13 * g)
            if i % 8 == 0:
                for m in ([52, 55, 59] if (i // 8) % 2 == 0 else [51, 54, 59]):
                    tr.add(t, sine(beat * 4, midi(m)) * env(beat * 4, 0.3, beat * 4, 2.0), 0.03 * g)
            if i % 4 == 2:
                tr.add(t, bandnoise(0.05, 5000, 10000) * env(0.05, 0.002, 0.03), 0.025 * g)
            t += beat / 2
            i += 1
    # he lives: a gentle, wry tune (C), through the cart and the doctor
    prog = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]]
    t, i = T["andP"] + 1.0, 0
    while t < T["survived"] - 0.3:
        ch = prog[(i // 8) % 4]
        tr.add(t, pluck(midi(ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), 0.6, bright=0.5) * env(0.6, 0.003, 0.35), 0.045)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.05)
        t += beat / 2
        i += 1
    # he changed: a darker A minor, slow
    el = [69, 72, 71, 67, 69, 64, 65, 64]
    t, i = T["survived"], 0
    while t < T["twist"] - 0.3:
        tr.add(t, pluck(midi(el[i % 8]), 1.4, bright=0.3) * env(1.4, 0.01, 1.0), 0.05)
        if i % 2 == 0:
            tr.add(t, sine(beat * 3, midi([45, 41, 43, 40][(i // 2) % 4])) * env(beat * 3, 0.2, beat * 3, 2.5), 0.05)
        t += beat
        i += 1
    # Chile: a driving, hopeful gallop in D
    prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]
    t, i = T["twist"] - 0.1, 0
    while t < T["today"] - 0.3:
        ch = prog[(i // 8) % 4]
        tr.add(t, pluck(midi(ch[[1, 2, 3, 2][i % 4]] + 12), 0.4, bright=0.7) * env(0.4, 0.003, 0.2), 0.07)
        if i % 2 == 0:
            tr.add(t, pluck(midi(ch[0]), 0.4, bright=0.4) * env(0.4, 0.003, 0.25), 0.05)
        t += beat / 3
        i += 1
    # the museum and the end: soft, wondering bells over a pad in F
    prog = [[53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]]
    t, i = T["today"] - 0.1, 0
    while t < DUR - 1.6:
        ch = prog[(i // 8) % 4]
        if i % 2 == 0:
            tr.add(t, bell(midi(ch[[0, 2, 1, 3][(i // 2) % 4]] + 24), 0.9), 0.025)
        if i % 8 == 0:
            for m in ch:
                tr.add(t, sine(beat * 8, midi(m)) * env(beat * 8, 0.4, beat * 8, 2.5), 0.02)
        t += beat / 2
        i += 1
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


def ping(f):
    return S(bandnoise(0.03, 3000, 9000) * env(0.03, 0.0005, 0.015), sine(0.25, f, f * 0.96) * env(0.25, 0.001, 0.15) * 0.6)


def groan(d=1.6):
    ts = np.arange(int(d * SR)) / SR
    f = 55 + 25 * ts / d + 6 * np.sin(2 * np.pi * 3 * ts)
    return lowpass(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sign(np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)), 500) * env(d, 0.4, d * 0.9)


def bang():
    return S(lowpass(bandnoise(2.5, 20, 6000), 2500) * env(2.5, 0.002, 0.8) * 1.4, thud(1.6, 70) * 2.5, sine(1.2, 50, 30) * env(1.2, 0.002, 0.6))


def splat(d=0.25):
    return S(lowpass(bandnoise(d, 80, 900), 500) * env(d, 0.01, d * 0.6), sine(d, 140, 70) * env(d, 0.005, d * 0.5) * 0.6)


def sniff():
    return S(lowpass(bandnoise(0.18, 1500, 6000), 4000) * env(0.18, 0.03, 0.1), np.zeros(int(0.08 * SR)))


def zap(d=0.6):
    return sweepnoise(d, 800, 6000, 0.3) * np.hanning(int(d * SR)) * 0.6


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every whip
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.1)
    tr.add(0.0, S(thud(1.0, 80) * 1.6, sine(0.8, 70, 38) * env(0.8, 0.002, 0.5)), 0.3)   # the cold open: a bass hit and the x-ray zap
    tr.add(0.0, zap(0.5), 0.07)
    tr.add(0.1, whoosh(1.1, 300, 2500), 0.06)                                       # the iron slides through
    for a, b in [(HOOK_X + 0.05, HOOK - 0.4), (T["job"], T["spark"] - 0.2)]:                 # the tamping iron: clink, clink
        t = a
        while t < b:
            tr.add(t, clink(2200 + rng.random() * 200), 0.05)
            t += 0.36
    for s0, s1 in [(HOOK - 0.35, HOOK), (T["sets"] - 0.15, T["early"])]:              # the spark fizzes, then BANG
        tr.add(s0, bandnoise(s1 - s0 + 0.05, 3000, 10000) * env(s1 - s0 + 0.05, 0.01, (s1 - s0) * 0.9), 0.08)
        tr.add(s0, clink(3200), 0.1)
    tr.add(HOOK - 0.02, bang(), 0.36)
    tr.add(T["early"] - 0.02, bang(), 0.4)
    tr.add(HOOK + 0.1, whoosh(0.9, 300, 3500), 0.14)                                 # the rod flies
    tr.add(T["rockets"] - 0.1, whoosh(1.4, 200, 3000), 0.15)
    rs = np.random.default_rng(11)
    for k in range(14):                                                             # rocks patter down
        tr.add(T["early"] + 0.9 + rs.random() * 2.4, thud(0.15, 900), 0.06)
    tr.add(T["entering"] - 0.1, zap(0.7), 0.06)                                     # the x-ray scans on
    tr.add(T["cheek"], S(thud(0.3, 300), bandnoise(0.2, 2000, 6000) * env(0.2, 0.002, 0.1)), 0.18)
    tr.add(T["bursting"] + 0.05, whoosh(0.5, 1500, 5000), 0.12)
    tr.add(T["lands"] - 0.4, whoosh(0.6, 3000, 400), 0.12)                           # it falls, and thunks into the dirt
    tr.add(T["m25"] + 0.15, S(thud(0.5, 160) * 1.5, clink(900) * 0.5), 0.28)
    tr.add(T["satUp"] - 0.1, pop(420, 0.15), 0.08)
    tr.add(T["within"] - 0.1, pop(520, 0.15), 0.08)
    tr.add(T["here"] - 0.15, pop(700, 0.12), 0.06)
    tr.add(T["arrives"] - 0.6, S(*[hoof() for _ in range(1)]), 0.06)
    for k in range(4):
        tr.add(T["arrives"] - 1.2 + k * 0.22, hoof(), 0.05)
    tr.add(T["rodHad"] - 0.1, zap(0.8), 0.07)                                         # the brain x-ray; the front glows red
    tr.add(T["front"], S(ding(330, 1.4), ding(311, 1.4) * 0.6), 0.06)
    tr.add(T["crude"] - 0.15, S(thud(0.25, 500), creak(0.3)), 0.2)                    # the bucket, kicked
    tr.add(T["crude"] + 0.5, thud(0.3, 400), 0.12)
    tr.add(T["noLonger"] - 0.1, thud(0.6, 110), 0.14)
    tr.add(T["stagecoach"] - 0.2, S(ding(1568, 0.5) * 0.5, whoosh(0.5, 400, 2000)), 0.06)   # a whip crack
    tr.add(T["stagecoach"] + 0.2, bandnoise(0.03, 2000, 9000) * env(0.03, 0.0005, 0.015), 0.25)
    tr.add(T["today"] + 0.2, ding(1320, 1.6), 0.05)
    tr.add(T["scientists"] - 0.2, zap(0.7), 0.06)
    for k in range(5):                                                              # the brain lights up, part by part
        tr.add(T["scientists"] + 1.0 + k * 0.55, ding(784 * 2 ** (k / 6), 0.6), 0.04)
    tr.add(T["personality"], S(ding(1047, 1.5), ding(1568, 1.5) * 0.5), 0.07)
    tr.add(T["forever"], thud(0.6, 110), 0.15)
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
