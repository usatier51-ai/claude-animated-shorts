"""Sound for WHY SHE WRAPPED A CHIMNEY IN A CORKSCREW: wind, a small pluck/bell score, SFX on the story beats
(times from voice/words.json, the same word times the picture uses), Brian's narration on top with ducking.

    python scripts/audio.py out/mix.wav        # needs voice/brian.mp3 (ElevenLabs, voice Brian)
"""
import json
import os
import subprocess
import sys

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
T = {k: P(*v) if isinstance(v, tuple) else P(v) for k, v in dict(
    builders="Two builders", prize="The prize", test="The test", crack0="single crack", rivalBuilds="The rival builds",
    steel="Perfect steel", says="he says", youngest="The youngest", strange="something strange", wraps="She wraps",
    thread="like the thread", crew="Her own crew", drill="drill bit", rivalCalls="The rival calls", waste="waste of money",
    monsoon="Then the monsoon", trap="And here's the trap", when="When wind flows", peels="peels off",
    left1="One on the left", right1="Then one on the right", left2=("Left", 1), right2=("Right", 1), each="Each swirl",
    push="tiny push", tiny="Tiny but", timed="perfectly timed", like="Like pushing", starts="The smooth chimney starts",
    rock="to rock", hour="A little more", night="By the third", welds="the welds", split="split open",
    cork="The corkscrew tower", chops="The spiral ridge", messy="messy", barely="It barely moves", ugliest="The ugliest",
    standing="still standing", why="And that's why", wear="wear a spiral").items()}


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
    """piecewise-linear gain curve over the film from (t, value) points"""
    ts = np.arange(N) / SR
    return np.interp(ts, [p[0] for p in points], [p[1] for p in points])


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


# ------------------------------------------------------------------ wind
def wind():
    n = N
    base = bandnoise(n / SR, 80, 900)
    gust = bandnoise(n / SR, 400, 2600)
    ts = np.arange(n) / SR
    wob = 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * ts) * np.sin(2 * np.pi * 0.071 * ts + 1)
    lvl = curve([(0, 0.10), (T["monsoon"], 0.12), (T["monsoon"] + 2.5, 0.42), (T["night"], 0.5), (T["split"] + 1.5, 0.55),
                 (T["cork"] - 0.1, 0.5), (T["cork"] + 1.5, 0.16), (DUR, 0.08)])
    park = (ts > T["like"] - 0.05) & (ts < T["starts"] - 0.05)
    lvl[park] = 0.03
    return (base * 0.8 + gust * 0.35 * wob) * wob * lvl


# ------------------------------------------------------------------ music
def music():
    tr = Track()
    beat = 60 / 92
    # key of D: hopeful day; D minor for the storm; back to D major for the resolution
    day = [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]]
    storm = [[50, 53, 57, 62], [46, 50, 53, 58], [48, 52, 55, 60], [45, 49, 52, 57]]
    t, i = 0.3, 0
    while t < DUR - 2:
        stormy = T["monsoon"] <= t < T["cork"] - 0.1
        if T["like"] - 0.05 <= t < T["starts"] - 0.05:
            stormy = False
        ch = (storm if stormy else day)[(i // 8) % 4]
        note = ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]]
        g = 0.10 if stormy else 0.13
        tr.add(t, pluck(midi(note), 0.9, bright=0.35 if stormy else 0.55) * env(0.9, 0.003, 0.5), g)
        if i % 8 == 0:
            tr.add(t, sine(beat * 8, midi(ch[0] - 12)) * env(beat * 8, 0.3, beat * 8, 2.5), 0.07 if stormy else 0.05)
        if stormy and i % 4 == 2:
            tr.add(t, bandnoise(0.08, 60, 180) * env(0.08, 0.002, 0.05), 0.12)
        t += beat / 2
        i += 1
    # resolution: bells on the corkscrew and the last line
    for k, m in enumerate([74, 78, 81, 86]):
        tr.add(T["cork"] + 0.05 + k * 0.18, bell(midi(m), 2.2), 0.08)
    for k, m in enumerate([62, 69, 74, 78, 81]):
        tr.add(T["wear"] + 0.2 + k * 0.22, bell(midi(m), 2.6), 0.07)
    return tr.x


# ------------------------------------------------------------------ sfx
def whoosh(d=0.5, f0=300, f1=2400):
    return sweepnoise(d, f0, f1, 0.3) * np.hanning(int(d * SR))


def clank(f=420):
    d = 0.35
    return (sine(d, f) * 0.6 + sine(d, f * 2.7) * 0.3 + bandnoise(d, 1500, 6000) * 0.3) * env(d, 0.001, 0.12)


def sfx():
    tr = Track()
    # paper flutter on the contract
    tr.add(T["prize"] - 0.1, bandnoise(0.6, 1200, 6000) * env(0.6, 0.05, 0.4) * (0.5 + 0.5 * np.sin(np.arange(int(0.6 * SR)) / SR * 2 * np.pi * 23)), 0.12)
    # thud on "single crack" + building clanks
    tr.add(T["crack0"], bandnoise(0.25, 60, 400) * env(0.25, 0.002, 0.12), 0.25)
    for k in range(6):
        tr.add(T["rivalBuilds"] + 0.3 + k * 0.42, clank(380 + 40 * (k % 3)), 0.09)
    # welding zaps while the strakes spiral up
    rng = np.random.default_rng(9)
    t = T["wraps"] + 0.25
    while t < T["thread"] - 0.1:
        d = 0.06 + rng.random() * 0.1
        tr.add(t, bandnoise(d, 2500, 9000) * env(d, 0.001, d * 0.6), 0.07)
        t += 0.09 + rng.random() * 0.12
    # crew laughter-ish clank on "drill bit"
    tr.add(T["drill"], clank(620), 0.08)
    # thunder + gust into the monsoon
    tr.add(T["monsoon"] - 0.05, lowpass(bandnoise(3.0, 30, 400), 250) * env(3.0, 0.02, 2.0, 3), 0.55)
    tr.add(T["monsoon"] - 0.35, whoosh(0.7, 200, 1800), 0.2)
    # the swirls: left/right whooshes, panned later
    pans = []
    for tt, s in [(T["peels"] + 0.5, -1), (T["left1"] + 0.35, -1), (T["right1"] + 0.4, 1), (T["left2"], -1), (T["right2"], 1),
                  (T["each"] + 0.6, -1), (T["push"] + 0.2, 1), (T["tiny"], -1), (T["timed"], 1)]:
        pans.append((tt - 0.2, s))
    # flashes: cut whooshes
    for tt in (T["like"] - 0.05, T["starts"] - 0.05, T["cork"] - 0.05):
        tr.add(tt - 0.35, whoosh(), 0.16)
    # swing squeak in the park
    for k in range(4):
        tt = T["like"] - 0.6 + k * 2.0 + 1.0
        if tt < T["starts"] - 0.1:
            tr.add(tt, sine(0.25, 1400, 1100) * env(0.25, 0.03, 0.2), 0.03)
    # metal creaks as the smooth chimney rocks
    t = T["starts"] + 0.6
    while t < T["split"] - 0.3:
        u = (t - T["starts"]) / (T["split"] - T["starts"])
        d = 0.7
        tr.add(t, sine(d, 90 + 30 * u, 70, vib=0.05, vib_rate=11) * env(d, 0.15, d, 2) * (0.6 + bandnoise(d, 200, 900) * 0.4), 0.10 + 0.15 * u)
        t += 1.3
    # the split: crack, groan, crash
    tr.add(T["split"] - 0.02, bandnoise(0.15, 1500, 9000) * env(0.15, 0.001, 0.05), 0.5)
    tr.add(T["split"] + 0.1, sine(1.0, 120, 50) * env(1.0, 0.05, 0.8), 0.25)
    tr.add(T["split"] + 1.0, lowpass(bandnoise(2.5, 20, 900), 300) * env(2.5, 0.005, 1.0, 3), 0.8)
    tr.add(T["split"] + 1.02, bandnoise(1.2, 800, 6000) * env(1.2, 0.002, 0.4), 0.18)
    return tr.x, pans


def voice():
    mp3 = os.path.join(PROJ, "voice", "brian.mp3")
    if not os.path.exists(mp3):
        print("WARNING: voice/brian.mp3 missing - mixing without narration", file=sys.stderr)
        return np.zeros(N)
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
    fx, pans = sfx()
    bed = wind() * 0.8 + music()
    # duck the bed under the voice (smoothed envelope)
    e = np.abs(v)
    k = int(0.15 * SR)
    e = np.convolve(e, np.ones(k) / k, "same")
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1)
    L = bed * duck + fx * (0.6 + 0.4 * duck) + v
    R = L.copy()
    for tt, s in pans:  # stereo whooshes for the left/right swirls
        w = whoosh(0.55, 250, 2000) * 0.22
        i = int(tt * SR)
        j = min(N, i + len(w))
        L[i:j] += w[: j - i] * (1.0 if s < 0 else 0.25)
        R[i:j] += w[: j - i] * (0.25 if s < 0 else 1.0)
    ts = np.arange(N) / SR
    fade = np.clip((DUR - ts) / 1.2, 0, 1)
    st = np.stack([L * fade, R * fade], 1)[: int(DUR * SR)]
    st /= np.abs(st).max() / 0.89
    import wave
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print(path, f"{DUR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "mix.wav")
