# test mix (16.7 - 25.0 s): voice + low war drums + the hits
import sys, subprocess, numpy as np
SR = 48000; T0, DUR = 16.7, 8.3
A, B, OUT = sys.argv[1], sys.argv[2], sys.argv[3]   # A = old cue pack dir, B = user's SFX pack dir
def load(fn, off=0.0, dur=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(off), '-i', fn] + (['-t', str(dur)] if dur else []) + ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20); N = int(DUR * SR)
V = np.zeros((N, 2), np.float32); v = load('stairs/audio/voice_clean.mp3', T0, DUR); V[:len(v)] = v[:N]
mix = np.zeros_like(V)
def put(fn, t, g, dur=1.0):
    a = load(fn); pk = np.abs(a).max() or 1; a = a / pk; env = np.abs(a).max(axis=1); on = np.argmax(env > 0.2) / SR
    a = a[int(on * SR): int((on + dur) * SR)]; f = min(len(a), int(0.06 * SR)); a[-f:] *= np.linspace(1, 0, f)[:, None]
    i = int((t - T0) * SR); j = min(N, i + len(a)); mix[i:j] += a[:j - i] * db(g)
put(f'{A}/sfx/whoosh_fast_02.mp3', 17.30, -16, 0.3); put(f'{A}/sfx/swish_swipe_short.mp3', 18.12, -10, 0.25); put(f'{A}/sfx/metal_clang.mp3', 18.26, -4, 1.2)
put(f'{A}/sfx/comedy_boing.mp3', 19.0, -18, 0.6)
put(f'{A}/sfx/whoosh_fast_03.mp3', 19.78, -15, 0.3); put(f'{A}/sfx/swish_swipe_short.mp3', 20.38, -9, 0.25); put(f'{A}/sfx/metal_clang.mp3', 20.52, -2, 1.4); put(f'{B}/sfx/08-cartoon-twinkle.mp3', 20.9, -16, 0.6)
put(f'{B}/sfx/49-crickets.mp3', 21.2, -20, 0.5)
put(f'{A}/sfx/swish_swipe_short.mp3', 22.3, -16, 0.2); put(f'{B}/sfx/23-cartoon-pop.mp3', 23.28, -6, 0.4)
put(f'{A}/sfx/comedy_boing.mp3', 23.88, -12, 0.6); put(f'{A}/sfx/whoosh_fast_01.mp3', 24.0, -14, 0.4)
for k, t in enumerate([24.12, 24.22, 24.34, 24.44, 24.54, 24.64]): put(f'{A}/sfx/comedy_punch_hit.mp3' if k % 2 == 0 else f'{B}/sfx/07-wood-thud.mp3', t, -10 - k * 0.5, 0.35)
bed = load(f'{A}/bgm/medieval_drums_music.mp3', 0, DUR); bed = bed[:N]; bed = np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
out = V + mix + bed * (db(-20) * (1 - 0.5 * np.clip(env * 2.2, 0, 1)))[:, None]; out[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]; out /= max(1.0, np.abs(out).max() / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True); print('ok')
