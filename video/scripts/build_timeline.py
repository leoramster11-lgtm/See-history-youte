"""Сценарий (script.json) → озвучка всех фраз → таймлайн сцен (src/data/mariana.json).
python3 -I scripts/build_timeline.py <script.json> <model_dir>"""
import json, os, subprocess, sys
script_path, model_dir = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
sc = json.load(open(script_path))
spoken = [(i, l) for i, l in enumerate(sc["lines"]) if l["text"]]
lines_cfg = {k: sc[k] for k in ("voice", "speed", "pitch", "breath")}
lines_cfg["clips"] = {"M": [{"start": 0, "text": l["text"], **({"speed": l["speed"]} if "speed" in l else {})} for _, l in spoken]}
tmp = os.path.join(root, "scripts", "_lines_M.json"); json.dump(lines_cfg, open(tmp, "w"))
vout = os.path.join(root, "src", "data", "_voiceM.json")
subprocess.run([sys.executable, "-I", os.path.join(here, "tts.py"), tmp, model_dir, os.path.join(root, "public", "audio", "m"), vout], check=True)
voice = json.load(open(vout))["M"]; os.remove(vout); os.remove(tmp)
by_idx = {i: v for (i, _), v in zip(spoken, voice)}

t = 0.6; lines, shots = [], []
for i, l in enumerate(sc["lines"]):
    if l["text"]:
        v = by_idx[i]; start = t; dur = v["dur"]
        lines.append({"text": l["text"], "start": round(start, 3), "dur": dur, "file": "m/" + v["file"], "fileStart": round(start - (v["start"] - v["fileStart"]), 3)})
        end = start + dur + l.get("pause", 0.35)
    else:
        start = t; end = t + l.get("hold", 3)
    # длинные фразы делим на 2 кадра с разными ракурсами
    n = 2 if end - start > 5.8 else 1
    for k in range(n):
        a = start + (end - start) * k / n; b = start + (end - start) * (k + 1) / n
        shots.append({"i": len(shots), "line": i, "kind": l["kind"], "p": l.get("p", {}), "start": round(a, 3), "end": round(b, 3), "part": k,
                      "sfx": l.get("sfx") if k == 0 else None})
    t = end
total = round(t + 0.4, 3)
json.dump({"total": total, "lines": lines, "shots": shots}, open(os.path.join(root, "src", "data", "mariana.json"), "w"), indent=0)
print(f"total {total:.1f}s = {total/60:.2f} min, {len(lines)} lines, {len(shots)} shots")
