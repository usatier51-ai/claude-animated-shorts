"""Sound for THE TANK ON THE ROOF: rain and wind, a pluck/bell score (bright by day, minor in the typhoon, resolved
at the end), SFX on the story beats (times from voice/words.json, the same word times the picture uses), and the
ElevenLabs narration (voice Brian) on top with ducking.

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
T = {k: P(v) for k, v in dict(
    twoFirms="Two firms", rule="The rule", make="make a single", seasick="seasick", pass_="Pass", rival="The rival goes",
    thicker="Thicker", more="More steel", young="The young engineer", she="She hoists", roof="onto the roof",
    hundreds="Hundreds", boss="Her boss", youre="You're making", arrives="The typhoon arrives", every="Every tall",
    rivals="And the rival's", rocks="rocks back", metronome="metronome", upstairs="Upstairs", residents="Residents grab",
    three="Three families", families="families", out="move out", now="Now look inside", leansR="When the tower leans",
    leansL="When it leans", everySwing="Every swing", fights="The water fights", dies="dies out", pool="In the pool",
    tea="the tea in", weight="The weight everyone", why="And that's why", hide="hide a tank").items()}
T["pass"] = T.pop("pass_")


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


def indoor(t):
    return (T["make"] - 0.1 <= t < T["pass"] - 0.1) or (T["upstairs"] - 0.1 <= t < T["three"] - 0.1) or (T["pool"] - 0.1 <= t < T["weight"] - 0.1)


# ------------------------------------------------------------------ ambience
def ambience():
    ts = np.arange(N) / SR
    city = bandnoise(N / SR, 120, 1500) * 0.03
    wind = bandnoise(N / SR, 80, 900)
    rain = bandnoise(N / SR, 2500, 9000)
    wob = 0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * ts) * np.sin(2 * np.pi * 0.061 * ts + 1)
    storm = curve([(0, 0), (T["arrives"] - 0.15, 0), (T["arrives"] + 0.6, 1), (T["weight"] - 0.4, 1), (T["weight"] + 0.6, 0), (DUR, 0)])
    ind = np.array([0.35 if indoor(t) else 1.0 for t in ts[::441]])
    ind = np.repeat(ind, 441)[:N]
    if len(ind) < N:
        ind = np.pad(ind, (0, N - len(ind)), constant_values=1)
    calm = 1 - storm
    return (city * calm + (wind * 0.45 * wob + rain * 0.18) * storm) * ind


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 96
    day = [[64, 68, 71, 76], [61, 64, 68, 73], [57, 61, 64, 69], [59, 63, 66, 71]]      # E major
    storm = [[52, 55, 59, 64], [48, 52, 55, 60], [50, 53, 57, 62], [47, 50, 54, 59]]    # E minor
    t, i = 0.3, 0
    while t < DUR - 2:
        st = T["arrives"] - 0.1 <= t < T["weight"] - 0.1
        ch = (storm if st else day)[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]]
        tr.add(t, pluck(midi(note), 0.9, bright=0.35 if st else 0.6) * env(0.9, 0.003, 0.5), 0.09 if st else 0.12)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.3, beat * 8, 2.5), 0.07 if st else 0.05)
        if st and i % 4 == 2:
            tr.add(t, bandnoise(0.08, 60, 180) * env(0.08, 0.002, 0.05), 0.1)
        t += beat / 2
        i += 1
    for k, m in enumerate([76, 80, 83, 88]):
        tr.add(T["weight"] - 0.05 + k * 0.2, bell(midi(m), 2.4), 0.08)
    for k, m in enumerate([64, 71, 76, 80, 83]):
        tr.add(T["hide"] + 0.1 + k * 0.2, bell(midi(m), 2.6), 0.07)
    return tr.x


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def clank(f=420, d=0.35):
    return (sine(d, f) * 0.6 + sine(d, f * 2.7) * 0.3 + bandnoise(d, 1500, 6000) * 0.3) * env(d, 0.001, 0.12)


def thud(d=0.6, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.25)


def sfx():
    tr = Track()
    rng = np.random.default_rng(4)
    # the timelapse build: a run of construction clanks
    t = T["twoFirms"] + 0.3
    while t < T["twoFirms"] + 2.6:
        tr.add(t, clank(300 + rng.random() * 400, 0.25), 0.06)
        t += 0.11 + rng.random() * 0.1
    # the seasick resident: a queasy wobble
    tr.add(T["make"], sine(1.4, 220, 180, vib=0.06, vib_rate=3) * env(1.4, 0.2, 1.4, 2), 0.05)
    # twenty golden towers pop: a rising run of chimes
    for k in range(20):
        tr.add(T["pass"] + 0.2 + k * 0.085, bell(midi(76 + (k % 8) * 2), 0.6), 0.035)
    # thicker columns: a heavy steel thunk; more steel: rivet-gun clanks climbing
    tr.add(T["thicker"], thud(0.7, 200), 0.6)
    tr.add(T["thicker"], clank(140, 0.6), 0.12)
    for k in range(5):
        tr.add(T["more"] + k * 0.22, clank(520 + k * 60), 0.08)
    # the crane winch while the tank goes up, then the landing thud
    d = T["roof"] + 0.85 - T["she"]
    tr.add(T["she"], (sine(d, 90, 140) * 0.6 + bandnoise(d, 300, 900) * 0.4) * np.minimum(1, np.minimum(np.arange(int(d * SR)) / (0.3 * SR), (int(d * SR) - np.arange(int(d * SR))) / (0.3 * SR))), 0.07)
    tr.add(T["roof"] + 0.85, thud(0.9, 120), 0.9)
    tr.add(T["roof"] + 0.87, clank(180, 0.5), 0.1)
    # the boss: a table slam on "You're"
    tr.add(T["youre"], thud(0.35, 400), 0.35)
    # the typhoon arrives: thunder and a gust
    tr.add(T["arrives"] - 0.1, lowpass(bandnoise(3.2, 25, 400), 220) * env(3.2, 0.02, 2.2, 3), 0.7)
    tr.add(T["arrives"] - 0.45, whoosh(0.8, 200, 1800), 0.22)
    # metronome ticks on every swing of the rival tower (period 3 s: a tick at each extreme)
    t0 = T["arrives"] + 0.75
    while t0 < T["upstairs"] - 0.2:
        if t0 > T["rivals"] - 0.2:
            tr.add(t0, sine(0.05, 1800) * env(0.05, 0.001, 0.02) + bandnoise(0.05, 2000, 6000) * env(0.05, 0.001, 0.01) * 0.5, 0.16)
        t0 += 1.5
    # creaks of the stiff tower
    t0 = T["rivals"] + 0.4
    while t0 < T["three"]:
        dd = 0.8
        tr.add(t0, sine(dd, 95, 75, vib=0.05, vib_rate=11) * env(dd, 0.15, dd, 2) * (0.6 + bandnoise(dd, 200, 900) * 0.4), 0.08)
        t0 += 3.0
    # chandelier crystals jingling
    for k in range(18):
        tr.add(T["upstairs"] + 0.1 + k * 0.09 + rng.random() * 0.05, bell(midi(96 + rng.integers(0, 6)), 0.35), 0.02)
    # residents: a picture frame rattle
    for k in range(4):
        tr.add(T["residents"] + 0.2 + k * 0.18, clank(900 + 100 * k, 0.12), 0.04)
    # three lights switching off
    for tt in (T["three"] + 0.15, T["families"] + 0.2, P("out") + 0.1):
        tr.add(tt, bandnoise(0.03, 1500, 5000) * env(0.03, 0.001, 0.01), 0.18)
    # the cutaway: a reveal whoosh, then water sloshing in time with the swing
    tr.add(T["now"] - 0.4, whoosh(), 0.16)
    # slosh hits: the lean reaches right, flips left, then rocks every 1.2 s until the water kills it (0.7 s lag)
    hits = [T["leansR"] + 0.35 + 0.5, T["leansL"] + 0.35 + 0.5]
    t2 = T["everySwing"] - 0.3
    k = 1
    while t2 + k * 1.2 < T["dies"] + 0.6:
        hits.append(t2 + k * 1.2 + 0.7)
        k += 1
    for tt in hits:
        damp = 1 - 0.85 * min(1, max(0, (tt - T["fights"]) / (T["dies"] + 0.4 - T["fights"])))
        dd = 1.3
        sl = lowpass(bandnoise(dd, 80, 2500), 700) * np.sin(np.linspace(0, np.pi, int(dd * SR))) ** 2
        tr.add(tt - 0.45, sl, 0.32 * damp)
    # tea: a spoon clink
    tr.add(T["tea"] + 0.2, bell(midi(100), 0.4), 0.05)
    tr.add(T["tea"] + 0.45, bell(midi(103), 0.35), 0.03)
    # cut whooshes
    for tt in (T["upstairs"] - 0.1, T["pool"] - 0.1, T["weight"] - 0.1, T["why"] - 0.1):
        tr.add(tt - 0.35, whoosh(), 0.1)
    return tr.x


def voice():
    mp3 = os.path.join(PROJ, "voice", "brian.mp3")
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    out = np.zeros(N)
    i = int(VOFF * SR)
    j = min(N, i + len(x))
    out[i:j] = x[: j - i]
    return out


def main(path):
    v = voice()
    fx = sfx()
    bed = ambience() * 0.3 + music()
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    mono = bed * duck + fx * (0.6 + 0.4 * duck) + v
    # a touch of width: the ambience decorrelated between channels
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
