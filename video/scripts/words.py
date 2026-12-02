# Пословные тайминги для субтитров: faster-whisper (word_timestamps) по каждой фразе
import json, sys, subprocess, numpy as np
from faster_whisper import WhisperModel
vj, adir, out = sys.argv[1], sys.argv[2], sys.argv[3]
clip = list(json.load(open(vj)).keys())[0]
lines = json.load(open(vj))[clip]
m = WhisperModel("base.en", device="cpu", compute_type="int8", download_root=sys.argv[4])
res = []
for i, l in enumerate(lines):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{adir}/{l['file']}", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    audio = np.frombuffer(pcm, dtype=np.float32)
    segs, _ = m.transcribe(audio, word_timestamps=True, language="en")
    ws = [w for s in segs for w in s.words]
    # слова из исходного текста (правильное написание), время — от распознавания
    src = l["text"].replace("...", "… ").split()
    words = []
    for j, w in enumerate(src):
        if ws:
            k = min(len(ws) - 1, round(j * (len(ws) - 1) / max(1, len(src) - 1))) if len(ws) != len(src) else j
            a, b = ws[k].start, ws[k].end
        else:
            a = j / len(src) * l["dur"]; b = a + l["dur"] / len(src)
        words.append({"w": w, "s": round(l["fileStart"] + a, 3), "e": round(l["fileStart"] + b, 3)})
    res.append({"line": i, "words": words})
    print(i, len(ws), len(src))
json.dump(res, open(out, "w"), indent=1)
