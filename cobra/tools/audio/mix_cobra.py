# The Cobra Effect mix: the user's voice + a music bed per beat (ducked under the voice), NO sound effects -> loudnorm -14 LUFS
import sys, subprocess, numpy as np
SR = 48000
CUE, VOICE, OUT = sys.argv[1:4]
def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20)
voice = load(VOICE); DUR = 39.1; N = int(DUR * SR); V = np.zeros((N, 2), np.float32); V[:min(N, len(voice))] = voice[:N]
Bg = lambda n: load(f'{CUE}/bgm/{n}.mp3')
bed = np.zeros_like(V)
def bput(clip, t0, t1, off=0.0, g=0.0, xf=0.3):
    a, b = int(t0 * SR), int(min(DUR, t1) * SR); seg = clip[int(off * SR): int(off * SR) + (b - a)].copy(); L = len(seg); f = min(L // 3, int(xf * SR))
    seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]; bed[a:a + L] += seg * db(g)
bput(Bg('medieval_flute_music'), 0.0, 11.0, 0.0, 1.0)          # snake-charmer flute: the city, the deal, the idea
bput(Bg('02_funny_tension_12-22s'), 10.7, 14.5, 2.0)           # the house fills with snakes
bput(Bg('03_curious_explainer_22-35s'), 14.2, 20.6, 0.0)       # pay day, snake farms
bput(Bg('medieval_drums_music'), 20.3, 25.3, 0.0, 1.0)         # the bills, the yell, CANCELLED
bput(Bg('02_funny_tension_12-22s'), 25.0, 29.1, 12.0)          # worthless snakes, the shrug
bput(Bg('01_epic_comedy_medieval_0-12s'), 28.8, 36.7, 0.0)     # the doors open, the city drowns
bput(Bg('04_medieval_victory_fanfare_end'), 36.4, DUR, 0.0, -1.0)   # the Cobra Effect
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
bed *= (db(-16) * (1 - 0.55 * np.clip(env * 2.2, 0, 1)))[:, None]
out = V + bed; out[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR))[:, None]; peak = np.abs(out).max(); out /= max(1.0, peak / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True)
print('ok', OUT, round(float(peak), 3))
