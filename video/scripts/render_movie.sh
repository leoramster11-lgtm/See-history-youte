#!/usr/bin/env bash
# Рендер фильма кусками (можно перезапускать — готовые куски пропускаются), звук отдельно, склейка + громкость YouTube.
set -euo pipefail
cd "$(dirname "$0")/.."
ID=${1:-Mariana}; CH=${2:-3000}
TOTAL=$(npx remotion compositions 2>/dev/null | awk -v id="$ID" '$1==id {print $4}')
mkdir -p out/chunks
n=0
for ((s=0; s<TOTAL; s+=CH)); do
  e=$((s+CH-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1))
  f=$(printf "out/chunks/c%03d.mp4" $n)
  if [ ! -f "$f" ]; then
    npx remotion render "$ID" "$f.part.mp4" --frames=$s-$e --muted --codec=h264 --crf=16 --log=error && mv "$f.part.mp4" "$f"
    echo "chunk $n ($s-$e) done $(date +%T)"
  fi
  n=$((n+1))
done
[ -f out/audio.wav ] || npx remotion render "$ID" out/audio.wav --codec=wav --log=error
ls out/chunks/c*.mp4 | sed "s/^/file '/; s/$/'/; s#out/chunks/#chunks/#" > out/list.txt
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i out/list.txt -i out/audio.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 320k -shortest -movflags +faststart "out/$ID.mp4"
echo "MOVIE DONE out/$ID.mp4"
