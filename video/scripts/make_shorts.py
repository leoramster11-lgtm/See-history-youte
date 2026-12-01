#!/usr/bin/env python3
"""Вертикальные шортсы 1080x1920@60 из готового фильма: кроп без вшитых субтитров,
размытый фон, заголовок-хук сверху, крупные субтитры по 2-3 слова с подсветкой."""
import json, re, subprocess, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
SRC = f"{REPO}/media/output/Mariana-The-Last-Dive.mp4"
OUT = f"{REPO}/media/output/mariana-shorts"
os.makedirs(OUT, exist_ok=True)
lines = json.load(open(f"{ROOT}/src/data/mariana.json"))["lines"]

SHORTS = [  # (id, первая фраза-начало, последняя фраза, заголовок сверху)
    ("1-window-cracked", "Nine thousand meters.", "The deepest point on our planet", "THE WINDOW\\NCRACKED AT 9 KM"),
    ("2-nereus-imploded", "In 2014, a robot called Nereus", "Except it's darker", "$8,000,000 ROBOT\\NVS THE DEEP"),
    ("3-plastic-bag", "And in 2019, explorer Victor", "Our trash was", "WHAT HE FOUND\\NAT THE BOTTOM"),
]
HOT = re.compile(r"(\d[\d,]*|nine|ten|thousand|meters|kilometers|crack\w*|imploded|crushed|elephant|million|plastic|bag|trash|deepest|everest|bottom|dollars)", re.I)

def ts(t):
    t = max(t, 0); return f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"

def find(prefix):
    for i, l in enumerate(lines):
        if l["text"].startswith(prefix): return i
    sys.exit(f"not found: {prefix}")

for sid, a, b, head in SHORTS:
    i0, i1 = find(a), find(b)
    t0 = lines[i0]["start"] - 0.25
    t1 = lines[i1]["start"] + lines[i1]["dur"] + 1.2
    ev = []
    for l in lines[i0:i1+1]:
        words = l["text"].split()
        chunks = [words[k:k+3] for k in range(0, len(words), 3)]
        n = sum(len(w) for w in words) or 1
        t = l["start"] - t0
        for c in chunks:
            d = l["dur"] * sum(len(w) for w in c) / n
            txt = " ".join(HOT.sub(lambda m: "{\\c&H00B0FF&}" + m.group(0) + "{\\c&HFFFFFF&}", w.upper()) for w in c)
            ev.append(f"Dialogue: 0,{ts(t)},{ts(t+d)},Sub,,0,0,0,,{{\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)}}{txt}")
            t += d
    ev.append(f"Dialogue: 1,{ts(0)},{ts(t1-t0)},Head,,0,0,0,,{{\\fad(150,0)}}{head}")
    ev.append(f"Dialogue: 1,{ts(t1-t0-2.2)},{ts(t1-t0)},Cta,,0,0,0,,{{\\fad(200,0)}}FULL DIVE ON THE CHANNEL ↑")
    ass = f"""[Script Info]
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,7,4,2,60,60,330,1
Style: Head,Inter,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,3,8,60,60,200,1
Style: Cta,Inter,52,&H0000B0FF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,5,2,2,60,60,150,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"
    ap = f"{OUT}/{sid}.ass"; open(ap, "w").write(ass)
    # кадр 1240x900 (без полосы вшитых субтитров) -> 1080x... по центру, фон — размытый увеличенный кадр
    vf = ("[0:v]crop=1240:900:340:0,split[a][b];"
          "[b]scale=-2:1920,crop=1080:1920,boxblur=30:2,eq=brightness=-0.12[bg];"
          "[a]scale=1080:-2[fg];"  # 1080x784
          "[bg][fg]overlay=0:(H-h)/2-40,"
          f"ass={ap}[v]")
    out = f"{OUT}/Short-{sid}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-t", f"{t1-t0:.3f}", "-i", SRC,
        "-filter_complex", vf, "-map", "[v]", "-map", "0:a", "-r", "60",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "256k", "-af", f"afade=t=out:st={t1-t0-0.6:.2f}:d=0.6", "-movflags", "+faststart", out], check=True)
    print(sid, f"{t1-t0:.1f}s", out)
