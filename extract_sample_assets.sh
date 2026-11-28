#!/usr/bin/env bash
set -e

mkdir -p sample_assets

MOV_PATH=""
if [ -f "1.mov" ]; then
  MOV_PATH="1.mov"
elif [ -f "../1.mov" ]; then
  MOV_PATH="../1.mov"
elif [ -f "$HOME/Desktop/1.mov" ]; then
  MOV_PATH="$HOME/Desktop/1.mov"
elif [ -f "$HOME/Downloads/1.mov" ]; then
  MOV_PATH="$HOME/Downloads/1.mov"
fi

if [ -n "$MOV_PATH" ]; then
  echo "🎬 Found 1.mov at: $MOV_PATH"
  echo "Extracting sample_assets/pw_question.png (frame at 00:00:01)..."
  ffmpeg -y -ss 00:00:01 -i "$MOV_PATH" -vframes 1 -q:v 2 "sample_assets/pw_question.png"

  echo "Extracting sample_assets/pw_audio.mp3 (audio track)..."
  ffmpeg -y -i "$MOV_PATH" -vn -acodec libmp3lame -q:a 2 "sample_assets/pw_audio.mp3"
  echo "✅ Extracted pw_question.png and pw_audio.mp3 from $MOV_PATH"
else
  echo "ℹ️ No 1.mov found, using ready sample_assets/pw_question.png and pw_audio.mp3"
fi

ls -lh sample_assets/
