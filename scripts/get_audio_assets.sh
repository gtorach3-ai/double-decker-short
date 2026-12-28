#!/usr/bin/env bash
# Downloads the free audio assets used by audio/build_audio.py
#  - Music: "Emotional Piano" by Centurion_of_war, CC0, OpenGameArt.org
#    https://opengameart.org/content/emotional-piano-0
#  - Voice: Piper voice en_US-norman-medium (public domain dataset)
#  - Font: Anton (SIL Open Font License), Google Fonts
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p audio/music audio/voices film
if [ ! -f audio/music/emotional_piano.ogg ]; then
  curl -fsSL -A "Mozilla/5.0 (double-decker build)" -o audio/music/emotional_piano.ogg \
    "https://opengameart.org/sites/default/files/emotional_piano_2.ogg"
fi
if [ ! -f film/Anton.ttf ]; then
  curl -fsSL -o film/Anton.ttf "https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf"
fi
if [ ! -f audio/voices/en_US-norman-medium.onnx ]; then
  python3 -m piper_tts.download_voices en_US-norman-medium --data-dir audio/voices
fi
ls -la audio/music film | head -20
