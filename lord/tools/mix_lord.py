import sys, subprocess, numpy as np
SR = 48000; T0, DUR = 33.3, 7.3; A, B, OUT = sys.argv[1:4]
def load(fn, off=0.0, dur=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(off), '-i', fn] + (['-t', str(dur)] if dur else []) + ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20); N = int(DUR * SR)
V = np.zeros((N, 2), np.float32); v = load('stairs/audio/voice_clean.mp3', T0, DUR); V[:len(v)] = v[:N]; mix = np.zeros_like(V)
def put(fn, t, g, dur=0.6):
    a = load(fn); a = a / (np.abs(a).max() or 1); env = np.abs(a).max(axis=1); on = np.argmax(env > 0.2) / SR; a = a[int(on * SR): int((on + dur) * SR)]
    f = min(len(a), int(0.05 * SR)); a[-f:] *= np.linspace(1, 0, f)[:, None]; i = int((t - T0) * SR); j = min(N, i + len(a)); mix[i:j] += a[:j - i] * db(g)
put(f'{B}/sfx/06-cartoon-boing.mp3', 34.42, -16, 0.5)
for t in (35.48, 35.62, 35.86): put(f'{B}/sfx/23-cartoon-pop.mp3', t, -10, 0.3)
put(f'{B}/sfx/32-wink-ting.mp3', 36.42, -12, 0.5)
put(f'{A}/sfx/swish_swipe_short.mp3', 38.46, -10, 0.2); put(f'{A}/sfx/whoosh_fast_03.mp3', 38.78, -10, 0.4); put(f'{A}/sfx/comedy_boing.mp3', 39.05, -14, 0.5)
put(f'{B}/sfx/08-cartoon-twinkle.mp3', 39.76, -10, 0.8)
bed = load(f'{B}/bgm/B03-curious-marimba.mp3', 0, DUR); bed = np.pad(bed[:N], ((0, max(0, N - len(bed))), (0, 0))); bed /= (np.sqrt(np.mean(bed ** 2)) + 1e-6) / 0.1
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
out = V + mix + bed * (db(-17) * (1 - 0.5 * np.clip(env * 2.2, 0, 1)))[:, None]; out[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]; out /= max(1.0, np.abs(out).max() / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True); print('ok')
