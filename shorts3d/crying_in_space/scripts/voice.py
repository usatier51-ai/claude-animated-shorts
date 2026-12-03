"""Lay out the voice lines (voice/l1..l7.wav) and time every word for the captions.

    python scripts/voice.py      -> audio/voice.wav, src/layout.json

Lines are trimmed and placed with short gaps (the same rules as stickman/space_tears/timing.py, whose CHUNKS keep
driving the animation beats). Word times: each line is split into speech runs at its real pauses; the text is split
at its punctuation; when the counts match, each phrase gets its run, otherwise the whole line is one run. Inside a run
words share the time by a syllable/letter weight, then each start snaps to the nearest dip in the speech energy.
"""
import json
import os
import re
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(ROOT, "..", "..", "stickman", "space_tears"))
from timing import read, trim, resample, weight, CHUNKS  # noqa: E402

SR = 44100
START, GAP, TAIL = 0.45, 0.24, 2.6
SCRIPT = os.path.join(ROOT, "..", "..", "stickman", "space_tears", "script.txt")


def energy(x, win):
    return np.array([np.sqrt(np.mean(x[i:i + win] ** 2) + 1e-12) for i in range(0, len(x) - win, win)])


def runs(x, thresh_db=-36, min_gap=0.09):
    """speech runs [(a, b)] in seconds, split at silences >= min_gap"""
    win = int(0.01 * SR)
    loud = 20 * np.log10(energy(x, win)) > thresh_db
    out, a, quiet = [], None, 0
    for i, v in enumerate(loud):
        if v:
            if a is None:
                a = i
            quiet = 0
        elif a is not None:
            quiet += 1
            if quiet * 0.01 >= min_gap:
                out.append((a * 0.01, (i - quiet + 1) * 0.01))
                a, quiet = None, 0
    if a is not None:
        out.append((a * 0.01, len(loud) * 0.01))
    return out


def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    n = len(re.findall(r"[aeiouy]+", w)) - (1 if w.endswith("e") and not w.endswith("le") and len(w) > 3 else 0)
    return max(1, n)


def wweight(w):
    return 2.2 * syl(w) + 0.35 * len(re.sub(r"[^A-Za-z]", "", w)) + 0.6


def words_for(x, text, t0):
    env = energy(x, int(0.005 * SR))
    sm = np.convolve(env, np.ones(5) / 5, "same")
    R = runs(x)
    phrases = [p.strip() for p in re.split(r"(?<=[,.?])\s+", text) if p.strip()]
    if len(R) != len(phrases):
        # merge the shortest gaps until the counts match (or give up: one run)
        while len(R) > len(phrases) and len(R) > 1:
            gaps = [R[i + 1][0] - R[i][1] for i in range(len(R) - 1)]
            k = int(np.argmin(gaps))
            R = R[:k] + [(R[k][0], R[k + 1][1])] + R[k + 2:]
        if len(R) != len(phrases):
            R, phrases = [(R[0][0], R[-1][1])], [text]
    out = []
    for (a, b), ph in zip(R, phrases):
        ws = ph.split()
        wt = [wweight(w) for w in ws]
        acc = 0.0
        for w, k in zip(ws, wt):
            ts = a + (b - a) * acc / sum(wt)
            if acc > 0:  # snap to the quietest point within +-70 ms
                i0, i1 = int((ts - 0.07) / 0.005), int((ts + 0.07) / 0.005)
                i0, i1 = max(i0, 0), min(i1, len(sm) - 1)
                if i1 > i0:
                    ts = (i0 + int(np.argmin(sm[i0:i1]))) * 0.005
            out.append({"w": w, "t": round(t0 + ts, 3)})
            acc += k
        out[-1]["end"] = round(t0 + b, 3)
    for i in range(1, len(out)):  # monotonic, at least 0.08 s apart
        out[i]["t"] = round(max(out[i]["t"], out[i - 1]["t"] + 0.08), 3)
    return out


def chunk_times(words, chunks):
    """animation beat times: each chunk starts at its first word"""
    cs, i = [], 0
    for c in chunks:
        n = len(c.replace("*", "").split())
        cs.append({"text": c, "t": words[i]["t"]})
        i += n
    return cs


def main():
    lines_txt = [l.strip() for l in open(SCRIPT) if l.strip()]
    t, lines, clips = START, [], []
    for i, text in enumerate(lines_txt, 1):
        sr, x = read(os.path.join(ROOT, "voice", f"l{i}.wav"))
        x = resample(trim(x, sr), sr, SR)
        dur = len(x) / SR
        ws = words_for(x, text, t)
        assert sum(len(c.replace("*", "").split()) for c in CHUNKS[i - 1]) == len(ws), (i, len(ws))
        lines.append({"t0": round(t, 3), "t1": round(t + dur, 3), "chunks": chunk_times(ws, CHUNKS[i - 1]), "words": ws})
        clips.append((t, x))
        t += dur + GAP
    total = lines[-1]["t1"] + TAIL
    v = np.zeros(int(total * SR) + 1)
    for t0, x in clips:
        j = int(t0 * SR)
        v[j:j + len(x)] += x
    v /= np.abs(v).max() + 1e-9
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    with wave.open(os.path.join(ROOT, "audio", "voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((v * 0.95 * 32767).astype(np.int16).tobytes())
    json.dump({"duration": round(total, 3), "lines": lines}, open(os.path.join(ROOT, "src", "layout.json"), "w"), indent=1)
    print(f"duration {total:.2f}s")
    for i, L in enumerate(lines, 1):
        print(i, L["t0"], L["t1"], " ".join(f'{w["w"]}@{w["t"]}' for w in L["words"]))


if __name__ == "__main__":
    main()
