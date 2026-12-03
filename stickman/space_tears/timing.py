"""Lay the voice lines out on a timeline and time the captions.

Reads voice/l1.wav..l7.wav (Piper TTS of script.txt), trims their silence,
places them with short gaps, writes voice/voice.wav and layout.json.
Caption chunk times are spread over each line in proportion to their
spoken length (characters, plus extra weight for commas and full stops).
"""
import json
import wave

import numpy as np

SR_OUT = 44100
START = 0.45          # first word
GAP = 0.28            # pause between lines
TAIL = 2.6            # end card after the last word

# Caption chunks per line. *word* = highlighted in blue.
CHUNKS = [
    ["In space,", "you can cry.", "But your tears", "*never fall.*"],
    ["Astronaut", "*Chris Hadfield*", "showed it on", "the space station."],
    ["He couldn't cry", "on command,", "so he poured", "*drinking water*", "into his eye."],
    ["With no gravity,", "it doesn't", "*run down.*", "It just sits there,", "a wobbling", "*ball of water.*"],
    ["Keep crying,", "and the ball gets", "*bigger,*", "*and BIGGER,*"],
    ["until it crosses", "your *nose*", "into your *other eye,*", "spreads over", "your *cheek,*", "or *evaporates.*"],
    ["His verdict?", "“They stick as", "a *liquid ball.*", "And they", "*sting a bit.*”"],
]


def read(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
    return sr, x


def trim(x, sr, thresh_db=-42):
    win = int(0.01 * sr)
    e = np.array([np.sqrt(np.mean(x[i:i + win] ** 2) + 1e-12) for i in range(0, len(x), win)])
    on = np.where(20 * np.log10(e) > thresh_db)[0]
    a, b = on[0] * win, min(len(x), (on[-1] + 1) * win + int(0.04 * sr))
    return x[a:b]


def resample(x, sr_in, sr_out):
    n = int(len(x) * sr_out / sr_in)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def pause_ends(x, sr, thresh_db=-38, min_len=0.07):
    """Times (s) where speech resumes after a pause inside a clip."""
    win = int(0.01 * sr)
    e = np.array([np.sqrt(np.mean(x[i:i + win] ** 2) + 1e-12) for i in range(0, len(x), win)])
    quiet = 20 * np.log10(e) < thresh_db
    out, run = [], 0
    for i, q in enumerate(quiet):
        if q:
            run += 1
        else:
            if run * 0.01 >= min_len and i > run:
                out.append(i * 0.01)
            run = 0
    return out


def weight(s):
    s = s.replace("*", "")
    return len(s) + 4 * s.count(",") + 7 * (s.count(".") + s.count("?")) + 2


def main():
    t = START
    lines = []
    clips = []
    for i, chunks in enumerate(CHUNKS, 1):
        sr, x = read(f"voice/l{i}.wav")
        x = resample(trim(x, sr), sr, SR_OUT)
        dur = len(x) / SR_OUT
        pauses = [t + p for p in pause_ends(x, SR_OUT)]
        ws = [weight(c) for c in chunks]
        tot = sum(ws)
        acc = 0.0
        cs = []
        for k, (c, w) in enumerate(zip(chunks, ws)):
            tc = t + dur * acc / tot
            # after a comma / full stop, snap to where speech actually resumes
            if k > 0 and chunks[k - 1].rstrip("*\u201d")[-1:] in ",.?" and pauses:
                near = min(pauses, key=lambda p: abs(p - tc))
                if abs(near - tc) < 0.45:
                    tc = near
            cs.append({"text": c, "t": round(tc, 3)})
            acc += w
        # every caption stays up at least 0.3 s
        for k in range(1, len(cs)):
            cs[k]["t"] = round(max(cs[k]["t"], cs[k - 1]["t"] + 0.3), 3)
        lines.append({"t0": round(t, 3), "t1": round(t + dur, 3), "chunks": cs})
        clips.append((t, x))
        t += dur + GAP
    total = lines[-1]["t1"] + TAIL
    voice = np.zeros(int(total * SR_OUT) + 1)
    for t0, x in clips:
        i = int(t0 * SR_OUT)
        voice[i:i + len(x)] += x
    voice /= np.abs(voice).max() + 1e-9
    with wave.open("voice/voice.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR_OUT)
        w.writeframes((voice * 0.95 * 32767).astype(np.int16).tobytes())
    json.dump({"duration": round(total, 3), "lines": lines}, open("layout.json", "w"), indent=1)
    print(f"duration {total:.2f}s")
    for i, L in enumerate(lines, 1):
        print(i, L["t0"], L["t1"], " | ".join(f'{c["t"]}:{c["text"]}' for c in L["chunks"]))


if __name__ == "__main__":
    main()
