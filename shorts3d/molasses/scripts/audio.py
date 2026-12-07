"""Sound for DR. DID YOU KNOW: THE DAY BOSTON DROWNED IN SYRUP: a 1919 street in winter (wind, hooves on cobbles,
wagon wheels, a distant el train, gulls and a ship's horn from the harbour), the tank's groan, rivets popping and the
burst, the roar of the molasses wave (a low rumble that thins to a slow, sticky gurgle in the cold), a hush with a
single bell at the memorial, a summer day today (birds, kids, traffic far off); a ragtime-tinged music-box tune that
turns ominous, a heavy low pulse under the wave, a soft elegy and a light coda; SFX on the story beats (times from
voice/words.json, the same word times the picture uses), and the ElevenLabs narration (voice Brian) on top with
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
    deadly=("deadly", 0), wave=("wave tore", 0), wasnt=("wasn't", 0), molasses=("molasses.", 0), january=("January", 0), huge=("huge", 0),
    two=("2 million", 0), theTank=("The tank had", 0), leaked=("leaked", 0), fix=("fix", 0), paint=("paint", 0), show=("show.", 0),
    around=("Around lunchtime,", 0), explodes=("explodes.", 0), aWave=("A wave of", 0), races=("races", 0), faster=("faster", 0), run=("run.", 0),
    knocks=("knocks", 0), buildings=("buildings", 0), drags=("drags", 0), horses=("horses,", 0), inThe=("In the cold", 0), thicker=("thicker,", 0),
    trapped=("trapped", 0), died=("21 people", 0), injured=("injured.", 0), locals=("Locals", 0), hot=("hot summer", 0), smelled=("smelled", 0),
    sweet=("sweet.", 0), sweetest=("The sweetest", 0), deadliest=("deadliest.", 0), follow=("Follow for", 0)).items()}
TAU0 = T["explodes"]
SETS = [(0, T["january"] - 0.1, "hook"), (T["january"] - 0.1, T["explodes"] - 0.05, "street"), (T["explodes"] - 0.05, T["inThe"] - 0.1, "flood"),
        (T["inThe"] - 0.1, T["died"] - 0.1, "cold"), (T["died"] - 0.1, T["locals"] - 0.1, "memo"), (T["locals"] - 0.1, T["sweetest"] - 0.1, "summer"),
        (T["sweetest"] - 0.1, DUR + 1, "end")]
CUTS = [T["january"], T["huge"], T["theTank"], T["around"], T["aWave"], T["knocks"], T["inThe"], T["died"], T["locals"], T["sweetest"]]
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


def gull(rr):
    d = 0.35 + rr.random() * 0.2
    f = 1500 + rr.random() * 400
    return sine(d, f, f * 0.7) * env(d, 0.02, d * 0.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * np.arange(int(d * SR)) / SR))


def horn(d=1.6, f=110):
    ts = np.arange(int(d * SR)) / SR
    return lowpass(np.sign(np.sin(2 * np.pi * f * ts)) * 0.4 + np.sin(2 * np.pi * f * 1.5 * ts) * 0.3, 700) * env(d, 0.15, d * 0.85)


def roar(n, f0, f1):
    return lowpass(bandnoise(n / SR, f0, f1), f1 * 0.6)


def ambience():
    ts = np.arange(N) / SR
    wind = lowpass(bandnoise(N / SR, 60, 1600), 700) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * ts))
    city = Track()
    t = 0.0
    while t < DUR:                                                                  # hooves, a cart, gulls, now and then a horn
        for k in range(4):
            city.add(t + k * 0.21 + (k % 2) * 0.03, hoof(), 0.05)
        t += 0.84 + rng.random() * 0.2
    t = 0.5
    while t < DUR:
        city.add(t, gull(rng), 0.025)
        t += 1.8 + rng.random() * 2.5
    city.add(T["january"] + 0.4, horn(), 0.05)
    city.add(T["theTank"] + 1.0, horn(1.2, 92), 0.035)
    el = lowpass(bandnoise(N / SR, 40, 900), 300) * 0.05 * np.clip(np.sin(2 * np.pi * (ts - T["january"]) / 9), 0, 1)
    street = wind + city.x + el
    tau = ts - TAU0
    rum = roar(N, 25, 260) * 0.5 + roar(N, 200, 1500) * 0.2
    flood_env = np.where(tau > 0, np.exp(-np.clip(tau, 0, None) / 9) * 0.9 + 0.1, 0)
    gurgle = Track()
    t = T["knocks"]
    while t < T["died"]:
        f = 120 + rng.random() * 160
        gurgle.add(t, sine(0.18, f, f * 1.8) * env(0.18, 0.02, 0.12), 0.05)
        t += 0.12 + rng.random() * 0.35
    flood = rum * flood_env * 0.42 + gurgle.x + wind * 0.5
    hook_rum = roar(N, 25, 300) * 0.25 + wind * 0.6
    cold = wind * 1.4 + gurgle.x * 0.6 + roar(N, 25, 200) * 0.08
    memo = lowpass(bandnoise(N / SR, 40, 800), 300) * 0.03 + wind * 0.25
    birds = Track()
    t = T["locals"]
    while t < T["sweetest"]:
        birds.add(t + 0.1, chirp(rng), 0.035)
        t += 0.25 + rng.random() * 0.5
    kids = lowpass(bandnoise(N / SR, 400, 3000), 2000) * 0.015 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * ts) ** 2)
    traffic = lowpass(bandnoise(N / SR, 40, 700), 250) * 0.05
    summer = birds.x + kids + traffic
    return (hook_rum * mask("hook") + street * mask("street") + flood * mask("flood") + cold * mask("cold") + memo * mask("memo")
            + summer * mask("summer") + (street * 0.5 + flood * 0.3) * mask("end"))


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 100
    # the street: a bright, slightly out-of-tune music-box / ragtime tune in C, that sours as the tank groans
    mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71]
    bass = [48, 55, 52, 55, 50, 57, 53, 57]
    t, i = T["january"] - 0.1, 0
    while t < T["explodes"] - 0.25:
        sour = min(1, max(0, (t - T["around"]) / 1.0))
        tr.add(t, bell(midi(mel[i % 16]) * (1 - 0.03 * sour), 0.6), 0.04)
        if i % 2 == 0:
            tr.add(t, pluck(midi(bass[(i // 2) % 8]), 0.4, bright=0.4) * env(0.4, 0.003, 0.25), 0.05)
        t += beat / 2
        i += 1
    # the hook and the flood: a heavy low pulse in C minor with a rising string-like drone
    for a, b, g in [(0.2, T["january"] - 0.2, 0.7), (T["explodes"] + 0.2, T["inThe"] - 0.2, 0.75)]:
        t, i = a, 0
        while t < b:
            tr.add(t, sine(0.3, midi(36), midi(35)) * env(0.3, 0.003, 0.22), 0.13 * g)
            if i % 8 == 0:
                for m in ([48, 51, 55] if (i // 8) % 2 == 0 else [47, 50, 56]):
                    tr.add(t, sine(beat * 4, midi(m)) * env(beat * 4, 0.3, beat * 4, 2.0), 0.03 * g)
            if i % 4 == 2:
                tr.add(t, bandnoise(0.05, 5000, 10000) * env(0.05, 0.002, 0.03), 0.025 * g)
            t += beat / 2
            i += 1
    # the cold and the memorial: a slow elegy in A minor
    el = [69, 72, 71, 67, 69, 64, 65, 64]
    t, i = T["inThe"], 0
    while t < T["locals"] - 0.3:
        tr.add(t, pluck(midi(el[i % 8]), 1.6, bright=0.3) * env(1.6, 0.01, 1.2), 0.05)
        if i % 2 == 0:
            tr.add(t, sine(beat * 4, midi([45, 41, 43, 40][(i // 2) % 4])) * env(beat * 4, 0.2, beat * 4, 2.5), 0.05)
        t += beat * 1.5
        i += 1
    # summer today and the end: a light, warm plucked loop in F
    prog = [[53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]]
    t, i = T["locals"] - 0.1, 0
    while t < DUR - 1.6:
        ch = prog[(i // 8) % 4]
        tr.add(t, pluck(midi(ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.055)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.05)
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


def creak(d=0.9):
    ts = np.arange(int(d * SR)) / SR
    f = 180 + 120 * np.sin(2 * np.pi * 1.3 * ts)
    return lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 37 * ts) > 0), 1800) * env(d, 0.05, d * 0.8) * 0.5


def sniff():
    return S(lowpass(bandnoise(0.18, 1500, 6000), 4000) * env(0.18, 0.03, 0.1), np.zeros(int(0.08 * SR)))


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every whip
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.12)
    tr.add(T["deadly"] - 0.2, thud(1.2, 70), 0.3)                                  # the hook: the wave's rumble hits
    tr.add(T["wasnt"] + 0.1, splat(0.4), 0.12)
    tr.add(T["molasses"] + 0.05, S(splat(0.5), ding(990, 0.8) * 0.3), 0.18)
    tr.add(T["two"] + 0.05, sweepnoise(0.9, 300, 1800, 0.3) * np.hanning(int(0.9 * SR)), 0.05)  # x-ray fills
    for k in range(5):                                                             # drip, drip
        tr.add(T["leaked"] + 0.1 + k * 0.28, pop(700 - 40 * k, 0.12), 0.07)
    for k in range(6):                                                             # the brush
        tr.add(T["paint"] - 0.2 + k * 0.26, lowpass(bandnoise(0.22, 800, 5000), 3000) * env(0.22, 0.03, 0.15), 0.05)
    tr.add(T["show"] + 0.1, pop(400, 0.2), 0.08)
    tr.add(T["explodes"] - 1.4, groan(1.5), 0.16)                                  # the tank groans, rivets ping, BANG
    for k in range(9):
        tr.add(T["explodes"] - 0.55 + k * 0.06 + rng.random() * 0.03, ping(2200 + rng.random() * 1600), 0.09)
    tr.add(T["explodes"] - 0.02, bang(), 0.55)
    tr.add(T["explodes"] + 0.1, S(splat(0.9) * 1.4, lowpass(bandnoise(1.4, 100, 2500), 1200) * env(1.4, 0.02, 0.9)), 0.3)   # the eruption sloshes out
    rs = np.random.default_rng(11)
    t = T["explodes"] + 0.6
    while t < T["inThe"] - 0.3:                                                   # wet impacts as the wave hits things
        tr.add(t, splat(0.18 + rs.random() * 0.25), 0.05 + rs.random() * 0.06)
        if rs.random() < 0.5:
            tr.add(t + 0.04, bandnoise(0.25, 1500, 6000) * env(0.25, 0.005, 0.18), 0.02)  # spatter
        t += 0.25 + rs.random() * 0.45
    tr.add(T["aWave"] - 0.1, roar(int(1.5 * SR), 40, 900) * np.hanning(int(1.5 * SR)), 0.2)
    tr.add(T["races"], whoosh(0.8, 200, 1200), 0.1)
    tr.add(T["faster"] + 0.1, whoosh(0.5, 1500, 300), 0.08)
    tr.add(T["knocks"] + 0.05, S(thud(0.9, 120) * 1.5, creak(1.0)), 0.25)          # buildings shift, the el bends
    tr.add(T["buildings"] + 0.4, creak(1.3), 0.12)
    for k in range(4):                                                             # wagons, hooves splashing
        tr.add(T["drags"] + k * 0.35, splat(0.3), 0.12)
    tr.add(T["horses"], S(*[hoof() for _ in range(1)]), 0.06)
    tr.add(T["thicker"] - 0.1, sweepnoise(1.2, 1200, 150, 0.3) * np.hanning(int(1.2 * SR)), 0.05)
    tr.add(T["trapped"] + 0.1, splat(0.5), 0.1)
    tr.add(T["died"] - 0.05, S(ding(523, 3.0), ding(784, 3.0) * 0.5), 0.1)          # a single bell at the memorial
    tr.add(T["injured"] + 0.3, ding(392, 2.4), 0.06)
    tr.add(T["smelled"] - 0.15, sniff(), 0.2)
    tr.add(T["smelled"] + 0.2, sniff(), 0.16)
    tr.add(T["sweet"] + 0.05, S(ding(1568, 1.2), ding(2093, 1.2) * 0.5), 0.1)
    tr.add(T["deadliest"], thud(0.6, 110), 0.18)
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
