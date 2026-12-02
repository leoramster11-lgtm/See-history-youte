"""Озвучка фраз через Kokoro (бесплатно, офлайн) + обработка «живого» документального голоса.

python3 -I scripts/tts.py <lines.json> <model_dir> <out_audio_dir> <out_json>

lines.json:
{
  "voice": "bm_george:0.65+am_onyx:0.2+am_michael:0.15",   # смесь голосов (или один, напр. "bm_george")
  "speed": 0.9, "pitch": 0.96, "breath": true,
  "clips": {"A": [{"start": 0.5, "text": "...", "speed": 0.92}]}
}
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

lines_path, model_dir, out_dir, out_json = sys.argv[1:5]
cfg = json.load(open(lines_path))
k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))


def voice_style(spec: str):
    parts = [p.split(":") for p in spec.split("+")]
    if len(parts) == 1 and len(parts[0]) == 1:
        return parts[0][0], parts[0][0]
    total = sum(float(w) for _, w in parts)
    style = sum(k.get_voice_style(n) * (float(w) / total) for n, w in parts)
    return style.astype(np.float32), parts[0][0]


style, main = voice_style(cfg["voice"])
lang = "en-gb" if main.startswith("b") else "en-us"
pitch = float(cfg.get("pitch", 1.0))
sr_out = 48000

# «Живая» цепочка: ниже тон без изменения скорости, тепло, разборчивость, лёгкая сатурация,
# компрессия, маленькая комната, лимитер.
def fx_for(pitch):
  return (f"aresample=48000,asetrate={int(48000 * pitch)},aresample=48000,atempo={1 / pitch:.5f},"
      "highpass=f=65,lowshelf=f=140:g=4,equalizer=f=320:t=q:w=1.4:g=-2,equalizer=f=2800:t=q:w=1.0:g=2.5,"
      "equalizer=f=7000:t=q:w=1.5:g=-2.5,"
      "acompressor=threshold=-22dB:ratio=3.5:attack=6:release=140:makeup=4,"
      "aecho=0.9:0.55:23|41|67:0.10|0.07|0.04,alimiter=limit=0.92")
FX = fx_for(pitch)


def breath(path: str):
    # короткий тихий вдох перед фразой — главный признак живого диктора
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                    "anoisesrc=d=0.42:c=pink:a=0.5:r=48000", "-af",
                    "bandpass=f=1600:w=1800,afade=t=in:d=0.22:curve=qsin,afade=t=out:st=0.24:d=0.18,volume=0.07",
                    "-ac", "2", path], check=True)


os.makedirs(out_dir, exist_ok=True)
result = {}
for clip, items in cfg["clips"].items():
    result[clip] = []
    for i, it in enumerate(items):
        # реплики персонажей: свой голос и тон на строку ("voice", "pitch")
        st_i, main_i = voice_style(it["voice"]) if "voice" in it else (style, main)
        lang_i = "en-gb" if main_i.startswith("b") else "en-us"
        samples, sr = k.create(it["text"], voice=st_i, speed=it.get("speed", cfg["speed"]), lang=lang_i,
                               sentence_pause=0.42, clause_pause=0.16)
        raw = os.path.join(out_dir, f"_raw_{clip}{i}.wav")
        sf.write(raw, samples, sr)
        name = f"voice_{clip}{i}.wav"
        voiced = os.path.join(out_dir, f"_fx_{clip}{i}.wav")
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", raw, "-af", fx_for(float(it["pitch"])) if "pitch" in it else FX, "-ac", "2", voiced], check=True)
        if cfg.get("breath", False) and it.get("breath", True):
            b = os.path.join(out_dir, f"_br_{clip}{i}.wav"); breath(b)
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", b, "-i", voiced, "-filter_complex",
                            "[0][1]concat=n=2:v=0:a=1", os.path.join(out_dir, name)], check=True)
            os.remove(b); lead = 0.42
        else:
            os.replace(voiced, os.path.join(out_dir, name)); lead = 0.0
        for f in (raw, voiced):
            if os.path.exists(f): os.remove(f)
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                             os.path.join(out_dir, name)]).decode().strip())
        # start — момент начала РЕЧИ; файл стартует раньше на длину вдоха
        result[clip].append({"text": it["text"], "start": it["start"], "fileStart": round(it["start"] - lead, 3),
                             "speechDur": round(dur - lead, 3), "dur": round(dur - lead, 3), "file": name})
json.dump(result, open(out_json, "w"), indent=1)
for c, v in result.items():
    print(c, [(x["start"], x["dur"], round(x["start"] + x["dur"], 2)) for x in v])
