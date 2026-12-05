"""Sound for DR. DID YOU KNOW: THE 6-YEAR-OLD WHO BUILT WELLS: an autumn yard in Canada (wind in the leaves, birds,
rustling), a 1998 classroom (room tone, children murmuring, chalk), a hot savanna (dry wind, insects, footsteps), a
school in Uganda (children, birds, the hand pump and gushing water) and the map (soft air); a light plucked score in G
that builds with the donations and lifts at the well; SFX on the story beats (times from voice/words.json, the same word
times the picture uses), and the ElevenLabs narration (voice Brian) on top with ducking. Prints voice-over-bed levels
per section (target: bed 10+ dB under).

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
    six=("6-year-old", 0), changed=("changed", 0), thousands=("thousands", 0), in98=("In 1998,", 0), ryan=("Ryan Hreljac", 0),
    learned=("learned", 0), walked=("walked", 0), hours=("hours", 0), he=("He did", 0), extra=("extra", 0), d70=("70", 0),
    then=("Then he", 0), cost=("cost", 0), d2000=("2,000.", 0), didnt=("didn't", 0), people=("People", 1), helped=("helped.", 0),
    in99=("In 1999,", 0), opened=("opened", 0), uganda=("Uganda.", 0), that=("That grew", 0), ryans=("Ryan's", 0),
    projects=("projects", 0), countries=("countries.", 0), never=("Never", 0), start=("start!", 0), follow=("Follow for", 0)).items()}
SETS = [(0, T["in98"] - 0.1, "home"), (T["in98"] - 0.1, T["walked"] - 0.1, "class"), (T["walked"] - 0.1, T["he"] - 0.1, "sav"),
        (T["he"] - 0.1, T["in99"] - 0.1, "home"), (T["in99"] - 0.1, T["that"] - 0.1, "school"), (T["that"] - 0.1, T["never"] - 0.1, "map"),
        (T["never"] - 0.1, DUR + 1, "school")]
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


def gull(d=0.5):
    ts = np.arange(int(d * SR)) / SR
    f = 1500 - 500 * ts / d + 120 * np.sin(2 * np.pi * 7 * ts)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return lowpass(sum(np.sin(ph * h) / h for h in range(1, 5)), 3500) * env(d, 0.03, d * 0.6)


def kid(rr):
    d = 0.12 + rr.random() * 0.22
    f = 260 + rr.random() * 220
    return lowpass(sine(d, f, f * (0.85 + rr.random() * 0.4)) + bandnoise(d, 500, 3000) * 0.3, 2500) * env(d, 0.02, d * 0.6)


def ambience():
    ts = np.arange(N) / SR
    leaves = lowpass(bandnoise(N / SR, 800, 7000), 5000) * 0.05 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * ts) ** 2)
    wind = bandnoise(N / SR, 150, 1500) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * ts))
    birds = Track()
    t = 0.4
    while t < DUR:
        birds.add(t, chirp(rng), 0.04)
        if rng.random() < 0.4:
            birds.add(t + 0.12, chirp(rng), 0.03)
        t += 0.7 + rng.random() * 1.1
    yard = leaves + wind + birds.x
    room = lowpass(bandnoise(N / SR, 60, 800), 300) * 0.05
    kids = Track()
    t = 0.2
    while t < DUR:
        kids.add(t, kid(rng), 0.018)
        t += 0.18 + rng.random() * 0.3
    classroom = room + kids.x * 0.6
    hot = bandnoise(N / SR, 200, 1200) * 0.07 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * ts))
    insects = bandnoise(N / SR, 4500, 7000) * 0.025 * (0.6 + 0.4 * (np.sin(2 * np.pi * 9 * ts) > 0))
    steps = Track()
    t = T["walked"]
    while t < T["he"]:
        steps.add(t, lowpass(bandnoise(0.08, 200, 3000), 1500) * env(0.08, 0.003, 0.05), 0.06)
        t += 0.27
    sav = hot + insects + steps.x
    school = wind * 0.8 + birds.x + kids.x * 1.4
    air = lowpass(bandnoise(N / SR, 100, 1200), 600) * 0.05
    return yard * mask("home") + classroom * mask("class") + sav * mask("sav") + school * mask("school") + air * mask("map")


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 108
    prog = [[55, 59, 62, 67], [50, 54, 57, 62], [52, 55, 59, 64], [48, 52, 55, 60]]    # G: I V vi IV
    t, i = 0.35, 0
    while t < DUR - 1.8:
        soft = t < T["in98"] - 0.1
        ch = prog[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + (12 if i % 16 >= 8 and not soft else 0)
        tr.add(t, pluck(midi(note), 0.7, bright=0.6) * env(0.7, 0.003, 0.4), 0.05 if soft else 0.08)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 24)) * env(beat * 8, 0.05, beat * 8, 2.5), 0.06)
        if i % 2 == 0 and not soft and t < T["never"]:
            tr.add(t, bandnoise(0.06, 5000, 10000) * env(0.06, 0.002, 0.04), 0.035 if i % 4 else 0.05)
        if i % 4 == 0 and not soft and t < T["never"]:
            tr.add(t, sine(0.18, 110, 45) * env(0.18, 0.002, 0.12), 0.1)
        t += beat / 2
        i += 1
    for k, m in enumerate([74, 79, 83, 86]):
        tr.add(T["opened"] + k * 0.15, bell(midi(m), 2.6), 0.05)
        tr.add(T["never"] + k * 0.22, bell(midi(m - 2), 3.0), 0.05)
    return tr.x * 0.5


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def pop(f=520, d=0.16):
    return sine(d, f, f * 2.2) * env(d, 0.002, 0.08)


def boing(d=0.45):
    return sine(d, 180, 620, vib=0.08, vib_rate=14) * env(d, 0.004, 0.3)


def thud(d=0.5, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.2)


def ding(f=1320, d=1.2):
    return bell(f, d)


def flick(d=0.05):
    return bandnoise(d, 1500, 7000) * env(d, 0.002, 0.03)


def splash(d=0.35):
    return S(bandnoise(d, 300, 3500) * env(d, 0.005, 0.18), lowpass(bandnoise(d, 40, 400), 200) * env(d, 0.004, 0.12) * 0.6)


def crinkle(d=0.25):
    clicks = np.zeros(int(d * SR))
    for _ in range(26):
        i = rng.integers(0, len(clicks) - 200)
        clicks[i:i + 200] += bandnoise(200 / SR, 2500, 9000)[:200] * env(200 / SR, 0.0005, 0.002) * rng.random()
    return clicks


def crinkle(d=0.25):
    clicks = np.zeros(int(d * SR))
    for _ in range(26):
        i = rng.integers(0, len(clicks) - 200)
        clicks[i:i + 200] += bandnoise(200 / SR, 2500, 9000)[:200] * env(200 / SR, 0.0005, 0.002) * rng.random()
    return clicks


def sackthud(d=0.3):
    return S(lowpass(bandnoise(d, 40, 600), 250) * env(d, 0.003, 0.15) * 2, crinkle(0.2) * 0.5)


def sniff(d=0.25):
    return bandnoise(d, 1500, 6000) * env(d, 0.06, 0.12) * 0.7


def coin(f=2400):
    return S(bell(f, 0.35) * 0.5, bell(f * 1.5, 0.25) * 0.3, bandnoise(0.03, 3000, 9000) * env(0.03, 0.001, 0.02) * 0.6)


def chalk(d=0.25):
    return bandnoise(d, 2000, 8000) * env(d, 0.01, 0.15) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * np.arange(int(d * SR)) / SR))


def gush(d=2.0):
    return lowpass(bandnoise(d, 200, 6000), 3000) * env(d, 0.1, 0.8)


def sfx():
    tr = Track()
    for k in range(4):                                                                         # the Dr. shakes his piggy bank
        tr.add(0.35 + k * 0.28, coin(2000 + 200 * k), 0.14)
    tr.add(T["thousands"] - 0.1, S(ding(1568, 1.0), ding(2093, 1.0) * 0.5), 0.1)
    tr.add(T["in98"] - 0.15, whoosh(0.5, 300, 2400), 0.2)                                   # to the classroom
    tr.add(T["ryan"], pop(520), 0.22)
    for k in range(5):                                                                         # chalk on the board
        tr.add(T["learned"] + k * 0.3, chalk(0.22), 0.1)
    tr.add(T["walked"] - 0.15, whoosh(0.5, 2400, 400), 0.2)                                 # to the savanna
    tr.add(T["he"] - 0.15, whoosh(0.5, 400, 2400), 0.2)                                     # back home
    for k in range(int((T["then"] - T["extra"]) / 0.45)):                                   # rake strokes and coins in the jar
        tr.add(T["extra"] + k * 0.45, bandnoise(0.18, 600, 4000) * env(0.18, 0.02, 0.1), 0.07)
        if k % 2:
            tr.add(T["extra"] + k * 0.45 + 0.2, coin(2200 + 150 * (k % 4)), 0.12)
    tr.add(T["d70"], S(ding(1320, 1.0), ding(1760, 1.0) * 0.5), 0.12)                       # $70
    tr.add(T["d2000"], S(sine(0.6, 400, 150) * env(0.6, 0.01, 0.5)), 0.15)                 # $2,000?!
    tr.add(T["d2000"] + 0.05, thud(0.4, 180), 0.25)
    tr.add(T["didnt"], thud(0.3, 220), 0.2)                                                  # he didn't quit
    for k in range(4):                                                                         # neighbours pop in
        tr.add(T["people"] + k * 0.32, pop(560 + 60 * k), 0.16)
    for k in range(int((T["in99"] - T["people"]) / 0.12)):                                 # the donations pour in
        tr.add(T["people"] + 0.2 + k * 0.12, coin(2000 + 300 * (k % 5)), 0.06)
    tr.add(T["in99"] - 0.15, whoosh(0.6, 300, 2400), 0.2)                                   # to Uganda
    for k in range(12):                                                                        # the pump
        tr.add(T["opened"] + k * 0.45, S(thud(0.15, 300) * 0.6, sine(0.12, 300, 200) * env(0.12, 0.003, 0.08) * 0.4), 0.12)
    tr.add(T["opened"], gush(4.0), 0.12)
    tr.add(T["opened"] + 0.1, splash(0.5), 0.2)
    tr.add(T["that"] - 0.15, whoosh(0.5, 2400, 400), 0.2)                                    # to the map
    from_ = T["that"]
    for k in range(16):                                                                        # the drops land
        tt = from_ if k == 0 else T["projects"] - 0.1 + (k - 1) * ((T["countries"] + 0.3 - T["projects"]) / 15)
        tr.add(tt + 0.3, S(pop(900 + 50 * (k % 6), 0.08), splash(0.15) * 0.3), 0.12)
    tr.add(T["never"] - 0.15, whoosh(0.5, 400, 2000), 0.18)
    tr.add(T["never"] + 0.3, splash(0.4), 0.15)
    tr.add(T["start"] + 0.05, pop(1300, 0.08), 0.15)                                          # wink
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
