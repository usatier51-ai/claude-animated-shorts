"""Sound for WHY HE DROVE HIS TRUCKS SLOWER: polar wind and singing lake ice, diesel engines (a roar for the fast
fleet, a low patient rumble for the slow one), a pluck/bell score (bright, then minor and tense in week three,
resolved at the end), SFX on the story beats (times from voice/words.json, the same word times the picture uses),
and the ElevenLabs narration (voice Brian) on top with ducking.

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
    mine="A mine", two="Two trucking", whoever="Whoever delivers", rival="The rival boss", math="does the math",
    faster="Faster trucks", moreTrips="More trips mean", floor="His drivers", other="The other company",
    rule="He sets one", never="never above", not26="Not 26", empty="Not on an", ever="Not ever",
    laughs="The rival laughs", pace="At that pace", cant="But here's", floats="Ice floats", every="Every truck",
    wave="sends a wave", slowly="Drive slowly", particular="But at one", together="move together",
    rides="The truck rides", higher="pushing it higher", week="Week three", fastest="The rival's fastest",
    exact="exact speed", builds="The wave builds", reaches="reaches the shoreline", bounces="bounces back",
    splits="The ice splits", through="The truck goes", lane="The rival's lane", slowTrucks="The slow trucks",
    winter="all winter", tortoise="The tortoise", why="And that's why", limits="speed limits").items()}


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


def under(t):  # the under-ice cutaway (sound muffled, a deep water hum)
    return (T["floats"] - 0.1 <= t < T["week"] - 0.1) or (T["builds"] - 0.1 <= t < T["splits"] - 0.1)


def mask(fn, on=1.0, off=0.0):
    ts = np.arange(0, N / SR, 0.01)
    m = np.array([on if fn(t) else off for t in ts])
    m = np.convolve(m, np.ones(8) / 8, "same")  # 80 ms crossfades
    return np.interp(np.arange(N) / SR, ts, m)


# ------------------------------------------------------------------ ambience
def ambience():
    ts = np.arange(N) / SR
    wind = bandnoise(N / SR, 70, 1100)
    hiss = bandnoise(N / SR, 3000, 9000)
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * ts) * np.sin(2 * np.pi * 0.047 * ts + 1.3)
    storm = curve([(0, 0.6), (T["week"] - 0.2, 0.6), (T["week"] + 0.5, 0.85), (T["slowTrucks"] - 0.2, 0.85), (T["slowTrucks"] + 0.6, 0.7), (DUR, 0.5)])
    air = (wind * 0.5 * gust + hiss * 0.05) * storm
    hum = lowpass(bandnoise(N / SR, 20, 300), 120) * 0.18 + sine(N / SR, 55) * 0.008
    u = mask(under)
    return air * (1 - 0.85 * u) + hum * u


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 92
    day = [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]]      # D major: I vi IV V
    tense = [[50, 53, 57, 62], [46, 50, 53, 58], [48, 52, 55, 60], [45, 49, 52, 57]]    # D minor
    t, i = 0.4, 0
    while t < DUR - 2:
        st = T["week"] - 0.1 <= t < T["lane"] - 0.1
        quiet = T["splits"] - 0.1 <= t < T["lane"] - 0.1
        ch = (tense if st else day)[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]]
        if not quiet:
            tr.add(t, pluck(midi(note), 0.9, bright=0.3 if st else 0.55) * env(0.9, 0.003, 0.5), 0.08 if st else 0.11)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.3, beat * 8, 2.5), 0.08 if st else 0.05)
        if st and not quiet and i % 2 == 0:   # a heartbeat pulse in week three
            tr.add(t, lowpass(bandnoise(0.12, 30, 200), 120) * env(0.12, 0.002, 0.08), 0.14)
        t += beat / 2
        i += 1
    for k, m in enumerate([62, 69, 74, 78, 81]):          # the tortoise won: a rising bell chord
        tr.add(T["tortoise"] + k * 0.18, bell(midi(m), 2.6), 0.08)
    for k, m in enumerate([74, 78, 81, 86]):
        tr.add(T["limits"] + 0.3 + k * 0.22, bell(midi(m), 2.8), 0.06)
    return tr.x * 0.5


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def clank(f=420, d=0.35):
    return (sine(d, f) * 0.6 + sine(d, f * 2.7) * 0.3 + bandnoise(d, 1500, 6000) * 0.3) * env(d, 0.001, 0.12)


def thud(d=0.6, fc=160):
    return lowpass(bandnoise(d, 20, 400), fc) * env(d, 0.003, 0.25)


def engine(d, f0, f1=None, rough=0.5):
    """a diesel: low harmonic drone with a firing-rate buzz and some grit"""
    f1 = f0 if f1 is None else f1
    n = int(d * SR)
    f = np.linspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.3 + np.sin(3 * ph + 1) * 0.18 + np.sign(np.sin(ph * 0.5)) * 0.08
    x *= 1 + rough * 0.4 * np.sin(ph * 0.25)
    x = lowpass(x + bandnoise(d, 80, 900) * rough * 0.6, 600)
    a = int(min(0.25, d / 4) * SR)
    w = np.ones(n)
    w[:a] = np.linspace(0, 1, a)
    w[-a:] = np.linspace(1, 0, a)
    return x * w * 0.1


def ice_ping(d=1.6, f0=None, rng=None):
    """the 'pew' of lake ice singing: a falling chirp with a long dispersive tail"""
    f0 = f0 or 1800 + rng.random() * 1400
    n = int(d * SR)
    ts = np.arange(n) / SR
    f = f0 * np.exp(-ts * 2.4) + 180
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-ts * 2.8)
    return x


def crack(d=0.5, rng=None):
    x = bandnoise(d, 800, 9000) * env(d, 0.0005, 0.06) + lowpass(bandnoise(d, 20, 500), 200) * env(d, 0.002, 0.35) * 1.4
    for k in range(5):
        i = int((0.02 + rng.random() * 0.2) * SR)
        x[i:i + 300] += bandnoise(300 / SR, 2000, 9000) * np.linspace(1, 0, 300) * 0.8
    return x


def S(*parts):
    """sum sounds of different lengths"""
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[: len(p)] += p
    return out


def sfx():
    tr = Track()
    rng = np.random.default_rng(7)
    # ice singing on the open lake (not in the yard, not under water)
    for tt in np.arange(1.2, DUR - 1, 3.1):
        tt = tt + rng.random() * 1.4
        if not under(tt) and not (T["rival"] - 0.1 <= tt < T["other"] - 0.1) and not (T["rule"] - 0.1 <= tt < T["ever"] + 0.6):
            tr.add(tt, ice_ping(1.6, rng=rng), 0.035)
    # dawn: far-off convoys
    tr.add(0.2, engine(T["two"] - 0.2, 38, 40, 0.3), 0.05)
    # the boss slaps the truck: a hollow metal whack
    tr.add(T["faster"] + 0.25, S(thud(0.4, 600), clank(160, 0.5) * 0.5, bandnoise(0.05, 1000, 5000) * env(0.05, 0.0005, 0.02)), 0.6)
    # in the rival's cab: the engine revving up with the needle
    tr.add(T["moreTrips"] - 0.1, engine(T["floor"] - T["moreTrips"], 48, 78, 0.6), 0.32)
    # his drivers floor it: roaring past, a whoosh as each truck passes the camera
    tr.add(T["floor"] - 0.2, engine(T["other"] - T["floor"] + 0.2, 70, 86, 0.8), 0.4)
    tr.add(T["other"] - 0.9, whoosh(0.8, 120, 1400), 0.2)
    # the stopwatch: ticking under "one rule ... never above 25", a click on "Not 26 / Not ever"
    t0 = T["rule"] - 0.05
    while t0 < T["never"] + 1.2:
        tr.add(t0, sine(0.03, 3200) * env(0.03, 0.0005, 0.01) + bandnoise(0.03, 3000, 8000) * env(0.03, 0.0005, 0.006) * 0.6, 0.14)
        t0 += 0.5
    tr.add(T["rule"] + 0.25, thud(0.3, 300), 0.3)  # the MAX 25 sign plants in the snow
    # in the old driver's cab: a low patient rumble
    tr.add(T["not26"] - 0.1, engine(T["ever"] - T["not26"] + 0.6, 34, 35, 0.35), 0.3)
    # the rival laughs: trucks race out past the old man
    tr.add(T["laughs"], engine(2.8, 62, 82, 0.8), 0.35)
    tr.add(T["laughs"] + 1.4, whoosh(0.9, 140, 1600), 0.22)
    # the dive under the ice: a splashy plunge, then the muffled world
    tr.add(T["cant"] + 0.3, engine(T["floats"] - T["cant"], 34, 34, 0.3), 0.18)
    tr.add(T["floats"] - 0.45, whoosh(0.7, 2000, 200), 0.25)
    tr.add(T["floats"] - 0.12, lowpass(bandnoise(1.2, 100, 3000), 900) * env(1.2, 0.005, 0.6), 0.35)
    # every truck pushes the ice down: a deep groan; the wave: soft swells
    tr.add(T["every"] + 0.2, lowpass(sine(1.4, 70, 45) * env(1.4, 0.2, 1.4, 2), 300), 0.08)
    for k, tt in enumerate([T["wave"], T["wave"] + 1.1, T["wave"] + 2.2]):
        tr.add(tt, lowpass(sweepnoise(1.2, 200, 600, 0.4), 700) * np.hanning(int(1.2 * SR)), 0.12 - k * 0.03)
    # critical speed: a rising groan as the crest grows
    d = T["week"] - T["together"]
    tr.add(T["together"] - 0.2, lowpass(S(sine(d, 50, 110, vib=0.03, vib_rate=5) * env(d, 0.5, d, 2), sweepnoise(d, 80, 500, 0.4)[: int(d * SR)] * 0.6 * np.linspace(0.2, 1, len(sweepnoise(d, 80, 500, 0.4)[: int(d * SR)]))), 600), 0.08)
    # week three: snow wind gust and the fastest driver's engine
    tr.add(T["week"] - 0.4, whoosh(1.2, 200, 1500), 0.2)
    tr.add(T["fastest"] - 0.1, engine(T["builds"] - T["fastest"], 74, 80, 0.8), 0.42)
    # the wave builds, hits the shore with a boom, comes back
    d = T["reaches"] - T["builds"] + 0.9
    tr.add(T["builds"], lowpass(sine(d, 45, 90) * env(d, 0.4, d, 2), 300), 0.1)
    tr.add(T["reaches"] + 0.9, thud(1.6, 120), 0.5)
    tr.add(T["reaches"] + 0.95, ice_ping(2.0, 1200), 0.12)
    tr.add(T["bounces"], lowpass(sweepnoise(1.4, 600, 150, 0.4), 700) * np.hanning(int(1.4 * SR)), 0.12)
    # the ice splits: a run of cracks racing toward the truck; then it goes through: crunch + big splash
    for k in range(7):
        tr.add(T["splits"] - 0.05 + k * 0.16, crack(0.5, rng), 0.3 - k * 0.02)
    tr.add(T["splits"], thud(1.2, 90), 0.45)
    tr.add(T["through"], S(crack(0.8, rng), thud(1.0, 140)), 0.6)
    sp = 2.2
    tr.add(T["through"] + 0.15, lowpass(bandnoise(sp, 150, 6000), 2500) * env(sp, 0.01, 1.2), 0.35)
    tr.add(T["through"] + 0.6, lowpass(bandnoise(2.4, 60, 900), 400) * env(2.4, 0.2, 2.0), 0.12)  # gurgle
    # lane shut: barrier clank and the lamps' beeping
    tr.add(T["lane"] + 0.05, S(clank(260, 0.6), thud(0.4, 300)), 0.4)
    for k in range(6):
        tr.add(T["lane"] + 0.4 + k * 0.45, sine(0.12, 1400) * env(0.12, 0.002, 0.08), 0.05)
    # the slow trucks keep rolling: steady low rumble through the time-lapse, wind dropping at night
    tr.add(T["slowTrucks"] - 0.1, engine(T["tortoise"] - T["slowTrucks"], 34, 34, 0.35), 0.22)
    # the end: a blue truck rolls past the MAX 25 sign
    tr.add(T["why"], engine(DUR - T["why"], 33, 35, 0.35), 0.26)
    # cut whooshes
    for tt in (T["two"], T["rival"], T["other"], T["laughs"], T["week"], T["lane"], T["slowTrucks"], T["tortoise"], T["why"]):
        tr.add(tt - 0.45, whoosh(), 0.08)
    return tr.x * 0.6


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
