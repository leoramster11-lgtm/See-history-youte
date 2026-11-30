#!/usr/bin/env bash
# Рендер всех клипов: 1080p60, затем нормализация громкости под YouTube (-14 LUFS) и финальный x264.
set -euo pipefail
cd "$(dirname "$0")/.."
for id in "$@"; do
  npx remotion render "$id" "out/_raw_$id.mp4" --codec=h264 --crf=14 --log=error
  ffmpeg -hide_banner -loglevel error -y -i "out/_raw_$id.mp4" -c:v copy \
    -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 320k -movflags +faststart "out/$id.mp4"
  rm -f "out/_raw_$id.mp4"
  echo "DONE $id"
done
