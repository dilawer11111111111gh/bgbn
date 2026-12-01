# python3 -I motion_check.py video.mp4 : after rendering, before sending — finds frozen / stuttering frames in the final video.
# A frame that is (almost) identical to the one before it is reported; any hit means a shot is standing still and must be fixed.
import sys, subprocess, numpy as np
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', 'scale=135:240,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
d = np.frombuffer(raw, np.uint8).reshape(-1, 240, 135).astype(np.float32); df = np.abs(d[1:] - d[:-1]).mean(axis=(1, 2))
low = [(i + 1) / 30 for i, v in enumerate(df) if v < 0.6 and (i + 1) / 30 > 0.3]
print('motion check OK: no frozen frames' if not low else 'FROZEN frames at: ' + ' '.join(f'{x:.2f}s' for x in low)); sys.exit(1 if low else 0)
