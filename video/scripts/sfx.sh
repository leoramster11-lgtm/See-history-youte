#!/usr/bin/env bash
# Синтез звуковых эффектов и фоновой музыки (бесплатно, без лицензий) через ffmpeg.
set -euo pipefail
O="${1:-public/audio}"; mkdir -p "$O"
f(){ ffmpeg -hide_banner -loglevel error -y "$@"; }
# низкий гул глубины (10 c)
f -f lavfi -i "anoisesrc=d=12:c=brown:a=0.6:r=48000" -af "lowpass=f=140,highpass=f=25,volume=2.2,afade=t=in:d=1.5,afade=t=out:st=10.5:d=1.5" -ac 2 "$O/rumble.wav"
# эмбиент-дрон (музыкальная подложка, минор)
f -f lavfi -i "sine=f=55:d=12:r=48000" -f lavfi -i "sine=f=82.4:d=12:r=48000" -f lavfi -i "sine=f=130.8:d=12:r=48000" -f lavfi -i "anoisesrc=d=12:c=pink:a=0.05:r=48000" \
  -filter_complex "[0]volume=0.5[a];[1]volume=0.32,tremolo=f=0.25:d=0.6[b];[2]volume=0.16,tremolo=f=0.4:d=0.5[c];[3]bandpass=f=700:w=500[d];[a][b][c][d]amix=inputs=4:normalize=0,aecho=0.8:0.7:450|900:0.35|0.2,afade=t=in:d=2,afade=t=out:st=10:d=2" -ac 2 "$O/drone.wav"
# свуш (переход)
f -f lavfi -i "anoisesrc=d=1.2:c=pink:a=0.8:r=48000" -af "highpass=f=300,lowpass=f=5000,afade=t=in:d=0.5:curve=exp,afade=t=out:st=0.6:d=0.6,volume=1.4" -ac 2 "$O/whoosh.wav"
# импакт (удар + саб-бас)
f -f lavfi -i "sine=f=48:d=2.5:r=48000" -f lavfi -i "anoisesrc=d=0.4:c=brown:a=1:r=48000" -filter_complex "[0]afade=t=out:st=0.1:d=2.3,volume=2.5[a];[1]lowpass=f=900,afade=t=out:d=0.4,volume=1.5[b];[a][b]amix=inputs=2:normalize=0,aecho=0.8:0.6:120:0.3" -ac 2 "$O/impact.wav"
# сонар
f -f lavfi -i "sine=f=1450:d=0.35:r=48000" -af "afade=t=in:d=0.01,afade=t=out:st=0.05:d=0.3,aecho=0.9:0.8:260|520|780:0.5|0.3|0.15,volume=0.8" -ac 2 "$O/ping.wav"
# пузыри
f -f lavfi -i "anoisesrc=d=2.5:c=white:a=0.5:r=48000" -af "bandpass=f=900:w=600,tremolo=f=11:d=0.95,tremolo=f=3.3:d=0.7,afade=t=in:d=0.3,afade=t=out:st=1.6:d=0.9,volume=1.3" -ac 2 "$O/bubbles.wav"
# всплеск / нырок
f -f lavfi -i "anoisesrc=d=1.8:c=white:a=0.9:r=48000" -af "lowpass=f=2500,afade=t=in:d=0.03,afade=t=out:st=0.1:d=1.6,volume=1.2" -ac 2 "$O/splash.wav"
# волны (поверхность)
f -f lavfi -i "anoisesrc=d=12:c=pink:a=0.5:r=48000" -af "lowpass=f=900,tremolo=f=0.18:d=0.8,afade=t=in:d=1,afade=t=out:st=10.5:d=1.5" -ac 2 "$O/waves.wav"
# напряжённый райзер (3 c)
f -f lavfi -i "aevalsrc='0.35*sin(2*PI*(80*t+40*t*t))*t/3':d=3:s=48000" -f lavfi -i "anoisesrc=d=3:c=pink:a=0.4:r=48000" -filter_complex "[1]highpass=f=1500,afade=t=in:d=3:curve=exp[n];[0][n]amix=inputs=2:normalize=0,afade=t=out:st=2.85:d=0.15" -ac 2 "$O/riser.wav"
# скрип металла (давление)
f -f lavfi -i "aevalsrc='0.4*sin(2*PI*(220+30*sin(2*PI*1.3*t))*t)*exp(-1.2*t)':d=2.5:s=48000" -af "aecho=0.8:0.7:60|140:0.4|0.3,lowpass=f=1800" -ac 2 "$O/creak.wav"
echo ok
