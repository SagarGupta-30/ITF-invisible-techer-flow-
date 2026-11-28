#!/usr/bin/env bash
# Extract audio from 1.mov if present in root or parent
if [ -f "1.mov" ]; then
  echo "Found 1.mov in project root. Extracting audio..."
  ffmpeg -y -i "1.mov" -vn -acodec libmp3lame -q:a 2 "frontend/public/sample_audio.mp3"
  echo "Extracted to frontend/public/sample_audio.mp3"
elif [ -f "../1.mov" ]; then
  echo "Found ../1.mov. Extracting audio..."
  ffmpeg -y -i "../1.mov" -vn -acodec libmp3lame -q:a 2 "frontend/public/sample_audio.mp3"
  echo "Extracted to frontend/public/sample_audio.mp3"
else
  echo "No 1.mov found, keeping generated sample_audio.mp3"
fi
