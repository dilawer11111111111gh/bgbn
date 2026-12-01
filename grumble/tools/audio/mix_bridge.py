# The Bridge mix: user's voice + cue-pack BGM sections (ducked under the voice) + word-timed SFX -> loudnorm -14 LUFS
import sys, subprocess, numpy as np
SR = 48000
CUE = sys.argv[1]; VOICE = sys.argv[2]; OUT = sys.argv[3]
def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20)
voice = load(VOICE); DUR = 46.26; N = int(DUR * SR); V = np.zeros((N, 2), np.float32); V[:min(N, len(voice))] = voice[:N]
mix = np.zeros_like(V)
def put(clip, t0, gain_db, dur=None, off=0.0, fin=0.01, fout=0.08):
    a = int(t0 * SR); seg = clip[int(off * SR):]
    if dur: seg = seg[:int(dur * SR)]
    seg = seg.copy(); L = len(seg)
    if L == 0 or a >= N: return
    fi, fo = max(1, int(fin * SR)), max(1, int(fout * SR))
    seg[:min(fi, L)] *= np.linspace(0, 1, min(fi, L))[:, None]; seg[-min(fo, L):] *= np.linspace(1, 0, min(fo, L))[:, None]
    b = min(N, a + L); mix[a:b] += seg[:b - a] * db(gain_db)
S = lambda n: load(f'{CUE}/sfx/{n}.mp3'); Bg = lambda n: load(f'{CUE}/bgm/{n}.mp3')
bed = np.zeros_like(V)
def bput(clip, t0, t1, off=0.0, g=0.0, xf=0.3):
    a, b = int(t0 * SR), int(min(DUR, t1) * SR); seg = clip[int(off * SR): int(off * SR) + (b - a)].copy(); L = len(seg); f = int(xf * SR)
    seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]; bed[a:a + L] += seg * db(g)
bput(Bg('01_epic_comedy_medieval_0-12s'), 0.0, 9.9, 0.0)
bput(Bg('medieval_drums_music'), 9.7, 23.86, 0.0, 1.0, xf=0.05)
bput(Bg('02_funny_tension_12-22s'), 24.5, 30.9, 0.0)
bput(Bg('03_curious_explainer_22-35s'), 30.7, 42.2, 0.0)
bput(Bg('medieval_flute_music'), 42.0, DUR, 0.0, 1.0)
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
bed *= (db(-17) * (1 - 0.55 * np.clip(env * 2.2, 0, 1)))[:, None]; mix += bed
boom, thud, thunk = S('impact_hit_cinematic'), S('arrow_hit_cloth_thud'), S('empty_bucket_thunk')
for t in (2.0, 8.54, 9.18): put(boom, t, -6, 1.2)
for t in (1.92, 2.58, 30.76, 44.48): put(S('whoosh_fast_02'), t - 0.1, -14, 0.5)
put(S('whoosh_fast_01'), 2.58, -15, 0.6)
for t in (3.78,): put(thunk, t, -10, 0.4)
put(S('medieval_crowd_cheer'), 7.18, -11, 2.6, fout=0.6); put(S('whoosh_fast_03'), 6.92, -11, 0.4); put(S('cartoon_zip_pop'), 7.16, -8, 0.5); put(thunk, 1.37, -7, 0.4)
for t in (3.34, 3.70, 4.06): put(S('metal_clang'), t, -17, 0.3)
put(S('idea_ding'), 4.3, -14, 0.6); put(S('comedy_boing'), 23.86, -12, 0.6); put(S('steam_puff'), 7.95, -18, 0.3)
put(S('swish_swipe_short'), 6.9, -12, 0.4)
put(S('sword_unsheathe_ching'), 9.84, -14, 1.0)
BEAT, B0 = 0.81, 11.58
n = 0
while True:
    t = B0 + (n - 2) * BEAT
    if t > 23.84: break
    if t >= 9.9: put(thud, t, -9 if t < 14.7 else -6, 0.35); put(thunk, t, -16 if t < 14.7 else -11, 0.3)
    n += 1
for t in (18.3, 19.1, 19.96, 20.6): put(S('comedy_boing'), t, -11, 0.6)
put(S('swish_swipe_short'), 36.6, -12, 0.3)
put(S('tension_riser_short'), 22.16, -14, 1.6)
put(S('record_scratch_panic'), 23.84, -9, 0.8)
put(S('crowd_laugh'), 27.06, -15, 1.8)
put(S('morning_birds_ambience'), 29.28, -18, 1.6, fin=0.3, fout=0.4)
for t in (33.72, 35.32, 36.92): put(S('swish_swipe_short'), t, -15, 0.3)
put(S('comedy_boing'), 37.58, -10, 0.6)
put(S('idea_ding'), 41.64, -9, 1.0)
put(S('cloth_wring_water_splash'), 44.5, -18, 0.9)
put(S('comedy_boing'), 45.78, -14, 0.6)
out = V + mix; peak = np.abs(out).max(); out = out / max(1.0, peak / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True)
print('ok', OUT, peak)
