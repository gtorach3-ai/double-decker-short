# How a Double Decker Bus Works - 30 s 3D YouTube Short

A 30 second, 1080x1920 (9:16), 30 fps 3D explainer video. Every frame is rendered by three.js in headless Chrome inside GitHub Actions; the sound track is built from a free Piper voice, original synthesized sound effects and CC0 music.

## How it is made

1. `film/script.json` - the 12 shots, the 12 narrator lines and the title card.
2. `audio/build_audio.py` - makes the voiceover (Piper TTS), sound effects (`audio/sfx.py`) and music, mixes them to `out/audio.wav` and writes caption timings to `film/lines.json`.
3. `engine/` - the 3D scene:
   - `base.js` - helpers, pixel textures, sky, street, lights and camera.
   - `bus.js` - the double-decker bus model: body, two decks, seats, stairs, driver cab, engine, gearbox, driveshaft, frame, air tanks, fuel tank, wheels. Parts can be hidden for cutaway views and highlighted.
   - `shots.js` - the 12 camera shots: cutaway views, highlights, labels and motion.
   - `main.js` - subtitles, labels, title card and `window.frame(t)`.
   - `render.mjs` - pipes frames from headless Chrome into ffmpeg (H.264).
4. `tools/thumbnail.py` - adds the title text to a rendered still to make `out/thumbnail.jpg`.

## Run it yourself

- GitHub Actions: Actions -> "Render Double Decker Bus Short" -> Run workflow -> mode `full` (or `test` for the first 6 s).
  The MP4 and the thumbnail are attached to a GitHub Release named `build-<run number>` and uploaded as a workflow artifact.
- Locally: `npm install`, `bash scripts/get_audio_assets.sh`, `pip install piper-tts pillow`, `python3 audio/build_audio.py`, `node engine/render.mjs out/video.mp4 1080 1920 30`, then mux with ffmpeg.

See `CREDITS.md` for all assets and licences.
