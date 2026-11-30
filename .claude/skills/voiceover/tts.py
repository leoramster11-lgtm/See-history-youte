"""Озвучка фраз через Kokoro (бесплатно, офлайн) + обработка голоса в стиле документалки.
python3 -I scripts/tts.py <lines.json> <model_dir> <out_audio_dir> <out_json>"""
import json, subprocess, sys, os
import soundfile as sf
from kokoro_onnx import Kokoro

lines_path, model_dir, out_dir, out_json = sys.argv[1:5]
cfg = json.load(open(lines_path))
k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
voice = cfg["voice"]; lang = "en-gb" if voice.startswith("b") else "en-us"
# тёплый, плотный, чуть «напряжённый» документальный голос
FX = ("aresample=48000,highpass=f=70,lowshelf=f=160:g=3,equalizer=f=3200:t=q:w=1.2:g=2.5,"
      "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3,"
      "aecho=0.85:0.5:35|70:0.12|0.07,alimiter=limit=0.9")
os.makedirs(out_dir, exist_ok=True)
result = {}
for clip, items in cfg["clips"].items():
    result[clip] = []
    for i, it in enumerate(items):
        samples, sr = k.create(it["text"], voice=voice, speed=it.get("speed", cfg["speed"]), lang=lang)
        raw = os.path.join(out_dir, f"_raw_{clip}{i}.wav"); sf.write(raw, samples, sr)
        name = f"voice_{clip}{i}.wav"
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", raw, "-af", FX, "-ac", "2",
                        os.path.join(out_dir, name)], check=True)
        os.remove(raw)
        result[clip].append({"text": it["text"], "start": it["start"], "dur": round(len(samples) / sr, 3), "file": name})
json.dump(result, open(out_json, "w"), indent=1)
for c, v in result.items():
    print(c, [(x["start"], x["dur"], round(x["start"] + x["dur"], 2)) for x in v])
