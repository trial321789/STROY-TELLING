# STORY BASE — Version 1

A lightweight 30-second hybrid voxel + low-poly story prototype.

## Run on Windows
1. Extract the ZIP and open the folder in VS Code.
2. Open Terminal > New Terminal.
3. Run `python -m http.server 5500`.
4. Open `http://localhost:5500` in Chrome or Edge.

## Controls
- Play: start/pause.
- Replay: restart the story.
- Download video: records the full 30-second animation as a WebM file.
- Six camera shots, switching every five seconds.

## Change story content
Edit `env.js` to change the title, duration, camera shots and timed captions. Character actions are currently in `app.js` and must be updated when the story's actions change.

## MP4 conversion (optional)
The browser download is WebM. Install FFmpeg, then run `python render.py input.webm output.mp4`.

## Performance
Low-power WebGL renderer, no real-time shadows or post-processing, 1x pixel ratio, 16:9 preview. Recording is manual; do not record while colleagues need the shared PC. Three.js is loaded from jsDelivr, so internet is required.
