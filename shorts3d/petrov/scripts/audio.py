"""Sound for DR. DID YOU KNOW: THE MAN WHO SAVED THE WORLD BY DOING NOTHING: the bunker's hum, ventilation and
console beeps, the night compound outside (crickets, wind, a generator), the alarm (a two-tone siren and klaxon
hits, a beep for each missile track), the silence after (just the clock ticking), orbit (a deep drone, glints), the
compound at dawn (birdsong, a breeze); a low pulsing score in D minor that cuts out when nothing hits and turns
hopeful at the end; SFX on the story beats (times from voice/words.json, the same word times the picture uses), and
the ElevenLabs narration (voice Brian) on top with ducking. Prints voice-over-bed levels per section (target: bed
10+ dB under).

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
    nuclear=("nuclear war,", 0), almost=("almost", 0), sept=("September", 0), soviet=("Soviet officer", 0), night=("night", 0),
    suddenly=("Suddenly", 0), alarm=("alarm screams.", 0), computer=("The computer", 0), launched=("launched", 0), another=("another.", 0),
    five=("five.", 0), orders=("His orders", 0), report=("report it,", 0), but=("But something", 0), why=("Why would", 0), so=("So he", 0),
    reports=("reports", 0), falseA=("false alarm,", 0), waits=("waits…", 0), nothing=("Nothing hits.", 0), right=("He was right.", 0),
    theM=('The "missiles"', 0), sunlight=("sunlight", 0), satellite=("satellite", 0), petrov2=("Petrov got", 0), medal=("medal", 0),
    world2=("The world only", 0), y98=("1998.", 0), sometimes=("Sometimes", 0), isNot=("is not", 0), button=("button.", 0),
    follow=("Follow for", 0)).items()}
SETS = [(0, T["sept"] - 0.1, "hook"), (T["sept"] - 0.1, T["soviet"] - 0.1, "night"), (T["soviet"] - 0.1, T["suddenly"] - 0.1, "bunker"),
        (T["suddenly"] - 0.1, T["nothing"] - 0.1, "alarm"), (T["nothing"] - 0.1, T["theM"] - 0.1, "silence"), (T["theM"] - 0.1, T["petrov2"] - 0.1, "space"),
        (T["petrov2"] - 0.1, T["sometimes"] - 0.1, "yard"), (T["sometimes"] - 0.1, DUR + 1, "end")]
CUTS = [T["sept"], T["soviet"], T["night"], T["suddenly"], T["computer"], T["orders"], T["but"], T["so"], T["nothing"], T["theM"], T["petrov2"], T["sometimes"]]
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


# ------------------------------------------------------------------ rooms
def chirp(rr):
    d = 0.05 + rr.random() * 0.06
    f0 = 2600 + rr.random() * 1600
    return sine(d, f0, f0 * (1.15 + rr.random() * 0.3)) * env(d, 0.004, d * 0.8)


def tick(f=3200, d=0.03):
    return S(bandnoise(d, f * 0.6, f * 1.6) * env(d, 0.0005, 0.01), sine(d, f / 3) * env(d, 0.0005, 0.012) * 0.5)


def ambience():
    ts = np.arange(N) / SR
    hum = (np.sin(2 * np.pi * 50 * ts) * 0.5 + np.sin(2 * np.pi * 100 * ts) * 0.25 + np.sin(2 * np.pi * 150 * ts) * 0.1) * 0.05
    vent = lowpass(bandnoise(N / SR, 80, 2000), 900) * 0.06
    beeps = Track()
    t = 0.3
    while t < DUR:
        f = [1200, 1600, 2000, 900][int(rng.random() * 4)]
        beeps.add(t, sine(0.06, f) * env(0.06, 0.003, 0.03), 0.025)
        t += 0.4 + rng.random() * 0.9
    ticks = Track()
    for k in range(int(DUR) + 1):
        ticks.add(k + 0.0, tick(), 0.06)
    room = hum + vent + beeps.x
    crickets = bandnoise(N / SR, 4200, 5200) * 0.03 * (0.5 + 0.5 * (np.sin(2 * np.pi * 14 * ts) > 0.3)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.6 * ts))
    wind = lowpass(bandnoise(N / SR, 60, 1200), 500) * 0.08 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.12 * ts))
    gen = np.sin(2 * np.pi * 30 * ts) * 0.04 + lowpass(bandnoise(N / SR, 40, 300), 120) * 0.04
    night = crickets + wind + gen
    siren_f = 620 + 260 * (np.sin(2 * np.pi * 0.9 * ts) > 0)
    siren = lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(siren_f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(siren_f) / SR), 2500) * 0.045
    alarm = room * 0.7 + siren
    silence = hum * 0.6 + vent * 0.4 + ticks.x * 2.2
    drone = (np.sin(2 * np.pi * 55 * ts) * 0.4 + np.sin(2 * np.pi * 82.5 * ts) * 0.25) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.1 * ts)) * 0.06 + lowpass(bandnoise(N / SR, 40, 600), 200) * 0.04
    birds = Track()
    t = T["petrov2"]
    while t < T["sometimes"]:
        birds.add(t + 0.2, chirp(rng), 0.04 * (0.3 + 0.7 * min(1, max(0, (t - T["world2"]) / 1.5))))
        t += 0.35 + rng.random() * 0.6
    yard = wind * 0.6 + birds.x + crickets * 0.3
    return (room * (mask("hook") * 0.8 + mask("bunker") + mask("end") * 0.7) + night * mask("night") + alarm * mask("alarm")
            + silence * mask("silence") + drone * mask("space") + yard * mask("yard"))


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 96
    t, i = 0.2, 0
    while t < T["nothing"] - 0.2:                                                  # tense pulse in D minor
        hot = T["suddenly"] - 0.1 < t
        if i % 2 == 0:
            tr.add(t, sine(0.25, midi(38), midi(37)) * env(0.25, 0.003, 0.18), 0.12 if hot else 0.07)
        if i % 8 == 0:
            for m in ([50, 53, 57] if (i // 8) % 2 == 0 else [49, 52, 56]):
                tr.add(t, sine(beat * 4, midi(m)) * env(beat * 4, 0.3, beat * 4, 2.0), 0.025 if hot else 0.018)
        if hot and i % 4 == 2:
            tr.add(t, bandnoise(0.05, 5000, 10000) * env(0.05, 0.002, 0.03), 0.03)
        t += beat / 2
        i += 1
    t, i = T["theM"], 0                                                            # orbit: slow bell motif
    while t < T["petrov2"] - 0.3:
        tr.add(t, bell(midi([62, 69, 65, 72][i % 4]), 2.2), 0.03)
        t += beat * 2
        i += 1
    prog = [[50, 57, 62, 66], [55, 59, 62, 67], [47, 54, 59, 62], [52, 55, 59, 64]]   # dawn and the end: hopeful D major
    t, i = T["world2"] - 0.2, 0
    while t < DUR - 1.6:
        ch = prog[(i // 8) % 4]
        tr.add(t, pluck(midi(ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.06)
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


def klaxon(d=0.5):
    ts = np.arange(int(d * SR)) / SR
    x = np.sign(np.sin(2 * np.pi * 330 * ts)) * 0.5 + np.sign(np.sin(2 * np.pi * 415 * ts)) * 0.5
    return lowpass(x, 3000) * env(d, 0.005, d * 0.8)


def blip(f=1800, d=0.12):
    return S(sine(d, f) * env(d, 0.002, 0.06), sine(d, f * 1.5) * env(d, 0.002, 0.04) * 0.4)


def clunk(d=0.2):
    return S(thud(0.15, 300) * 1.5, bandnoise(0.04, 1500, 5000) * env(0.04, 0.001, 0.02))


def sfx():
    tr = Track()
    for k, c in enumerate(CUTS):                                                   # a whoosh on every whip
        tr.add(c - 0.2, whoosh(0.4, 400 if k % 2 else 2400, 2400 if k % 2 else 400), 0.14)
    for k in range(6):                                                             # the hook: tracks flaring on "nuclear war"
        tr.add(T["nuclear"] - 0.3 + k * 0.06, sweepnoise(0.5, 2000, 300, 0.3) * np.hanning(int(0.5 * SR)), 0.04)
    tr.add(T["nuclear"] + 0.1, thud(0.8, 90), 0.3)
    tr.add(T["suddenly"] - 0.05, klaxon(0.45), 0.13)                               # the alarm
    tr.add(T["alarm"] + 0.05, klaxon(0.45), 0.11)
    for k, tt in enumerate([T["launched"], T["another"], T["five"], T["five"] + 0.14, T["five"] + 0.28]):
        tr.add(tt, blip(1800 + 120 * k), 0.13)                                    # a beep for each missile track
    tr.add(T["reports"] - 0.2, clunk(), 0.25)                                      # he picks up the phone
    tr.add(T["reports"] - 0.05, sine(0.4, 425) * env(0.4, 0.01, 0.3) * 0.5, 0.05)
    tr.add(T["falseA"] + 0.1, ding(1320, 0.8), 0.06)
    tr.add(T["waits"] + 0.05, clunk(), 0.3)                                        # and puts it down
    tr.add(T["nothing"] - 0.1, sweepnoise(0.6, 3000, 200, 0.3) * np.hanning(int(0.6 * SR)), 0.08)   # the siren dies
    tr.add(T["right"] + 0.05, S(ding(1568, 1.4), ding(2093, 1.4) * 0.6), 0.14)
    for k in range(7):                                                             # sun glints
        tr.add(T["theM"] + 0.2 + k * 0.33, ding(2600 + 200 * (k % 3), 0.4), 0.035)
    tr.add(T["satellite"], blip(1200, 0.2), 0.08)
    tr.add(T["medal"] + 0.1, thud(0.3, 200), 0.15)
    tr.add(T["y98"] + 0.05, S(ding(1320, 1.4), ding(1760, 1.4) * 0.6), 0.13)
    tr.add(T["isNot"] - 0.05, pop(300, 0.2), 0.12)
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
