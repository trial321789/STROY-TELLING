# Optional WebM-to-MP4 conversion. Requires FFmpeg installed and available on PATH.
import shutil,subprocess,sys
if len(sys.argv)!=3: print('Usage: python render.py input.webm output.mp4');raise SystemExit(2)
ff=shutil.which('ffmpeg')
if not ff: print('FFmpeg not found. Install it and add it to PATH.');raise SystemExit(1)
subprocess.run([ff,'-y','-i',sys.argv[1],'-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[2]],check=True)
print('Created',sys.argv[2])
