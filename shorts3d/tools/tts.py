"""One ElevenLabs take with word timings: voice Brian, eleven_multilingual_v2.

    python3 shorts3d/tools/tts.py script.txt shorts3d/<name>/voice

Writes brian.mp3 and words.json ({"words": [{"w", "start", "end"}]}) from the character alignment
the API returns with the audio. ONE call per short: never re-run it for the same short (each call
spends credits). The key is injected by the session's network proxy for api.elevenlabs.io.
"""
import base64, json, os, sys, urllib.request

VOICE, MODEL = "nPczCjzI2devNBz1zQrb", "eleven_multilingual_v2"
text = open(sys.argv[1]).read().strip()
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
    data=json.dumps({"text": text, "model_id": MODEL}).encode(),
    headers={"xi-api-key": "proxy-injected", "Content-Type": "application/json"})
d = json.load(urllib.request.urlopen(req, timeout=300))
open(os.path.join(out, "brian.mp3"), "wb").write(base64.b64decode(d["audio_base64"]))
a = d.get("normalized_alignment") or d["alignment"]
ch, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
words, cur, s0, e0 = [], "", None, None
for c, s, e in zip(ch, st, en):
    if c.isspace():
        if cur: words.append({"w": cur, "start": round(s0, 3), "end": round(e0, 3)}); cur = ""
        continue
    if not cur: s0 = s
    cur += c; e0 = e
if cur: words.append({"w": cur, "start": round(s0, 3), "end": round(e0, 3)})
json.dump({"text": text, "words": words}, open(os.path.join(out, "words.json"), "w"), indent=1)
print(f"{len(words)} words, {words[-1]['end']:.2f}s")
