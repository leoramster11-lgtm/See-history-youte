#!/usr/bin/env bash
# Рендер куска композиции (для длинных роликов): render_chunk.sh <id> <from> <to> <out>
set -euo pipefail
cd "$(dirname "$0")/.."
npx remotion render "$1" "$4" --frames="$2-$3" --codec=h264 --crf=14 --log=error
echo "DONE $4"
