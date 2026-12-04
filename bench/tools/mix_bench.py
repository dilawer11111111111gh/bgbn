# test mix (16.7 - 25.0 s): voice + low war drums + the hits
import sys, subprocess, numpy as np
SR = 48000; T0, DUR = 21.6, 4.8
A, B, OUT = sys.argv[1], sys.argv[2], sys.argv[3]   # A = old cue pack dir, B = user's SFX pack dir
def load(fn, off=0.0, dur=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(off), '-i', fn] + (['-t', str(dur)] if dur else []) + ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20); N = int(DUR * SR)
V = np.zeros((N, 2), np.float32); v = load('bench/audio/voice_clean.mp3', T0, DUR); V[:len(v)] = v[:N]
mix = np.zeros_like(V)
def put(fn, t, g, dur=1.0):
    a = load(fn); pk = np.abs(a).max() or 1; a = a / pk; env = np.abs(a).max(axis=1); on = np.argmax(env > 0.2) / SR
    a = a[int(on * SR): int((on + dur) * SR)]; f = min(len(a), int(0.06 * SR)); a[-f:] *= np.linspace(1, 0, f)[:, None]
    i = int((t - T0) * SR); j = min(N, i + len(a)); mix[i:j] += a[:j - i] * db(g)
put(f'{A}/sfx/whoosh_fast_02.mp3', 22.1, -20, 0.3)
put(f'{B}/sfx/23-cartoon-pop.mp3', 23.28, -5, 0.4); put(f'{A}/sfx/comedy_boing.mp3', 23.34, -15, 0.5)
put(f'{B}/sfx/08-cartoon-twinkle.mp3', 23.86, -14, 0.5)
put(f'{A}/sfx/whoosh_fast_01.mp3', 24.05, -12, 0.4); put(f'{A}/sfx/comedy_punch_hit.mp3', 24.34, -6, 0.4); put(f'{A}/sfx/metal_clang.mp3', 24.36, -14, 0.5)
for k, t in enumerate([24.6, 24.74, 24.88, 25.02, 25.16]): put(f'{B}/sfx/07-wood-thud.mp3' if k % 2 else f'{A}/sfx/comedy_punch_hit.mp3', t, -9 - k * 0.6, 0.3)
put(f'{A}/sfx/impact_hit_cinematic.mp3', 25.55, -10, 0.8); put(f'{A}/sfx/metal_clang.mp3', 25.9, -8, 0.9)
bed = load(f'{A}/bgm/medieval_drums_music.mp3', 0, DUR); bed = bed[:N]; bed = np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
out = V + mix + bed * (db(-20) * (1 - 0.5 * np.clip(env * 2.2, 0, 1)))[:, None]; out[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]; out /= max(1.0, np.abs(out).max() / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True); print('ok')
