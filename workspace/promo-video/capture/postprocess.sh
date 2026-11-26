#!/usr/bin/env bash
# Raw MediaRecorder output is variable frame rate. Convert each take to CFR 30 fps H.264 (video only)
# plus a separate 48 kHz PCM WAV, so Remotion frames and clicks.json timestamps line up exactly.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/capture
for f in capture/raw/*.mp4 capture/raw/*.webm; do
  [ -e "$f" ] || continue
  n=$(basename "${f%.*}")
  ffmpeg -v error -y -i "$f" -vf "fps=30,scale=1920:1200:flags=lanczos,format=yuv420p" -fps_mode cfr -r 30 \
    -c:v libx264 -preset slow -crf 12 -an -movflags +faststart "public/capture/$n.mp4"
  ffmpeg -v error -y -i "$f" -vn -ac 2 -ar 48000 -c:a pcm_s16le "public/capture/$n.wav"
  printf '%s  video %s  audio %ss\n' "$n" \
    "$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "public/capture/$n.mp4")" \
    "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "public/capture/$n.wav")"
done
