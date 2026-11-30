# Iron Boat mix: user's voice + cue-pack BGM (ducked under the voice) + word-timed SFX -> loudnorm
import sys, subprocess, numpy as np
SR = 48000
CUE = sys.argv[1]; VOICE = sys.argv[2]; OUT = sys.argv[3]
def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20)
voice = load(VOICE); DUR = 48.06; N = int(DUR * SR); V = np.zeros((N, 2), np.float32); V[:min(N, len(voice))] = voice[:N]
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
# ---------- BGM bed (section cues, crossfaded), ducked under the voice ----------
bed = np.zeros_like(V)
def bput(clip, t0, t1, off=0.0, g=0.0, xf=0.35):
    a, b = int(t0 * SR), int(min(DUR, t1) * SR); seg = clip[int(off * SR): int(off * SR) + (b - a)].copy(); L = len(seg); f = int(xf * SR)
    seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]; bed[a:a + L] += seg * db(g)
bput(Bg('01_epic_comedy_medieval_0-12s'), 0.0, 11.7, 0.0)
bput(Bg('02_funny_tension_12-22s'), 11.4, 27.5, 0.0)
bput(Bg('04_medieval_victory_fanfare_end'), 27.3, 30.3, 0.0, 2.0)
bput(Bg('03_curious_explainer_22-35s'), 30.0, 44.8, 0.0)
bput(Bg('01_epic_comedy_medieval_0-12s'), 44.5, DUR, 20.0)
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
duck = db(-17) * (1 - 0.55 * np.clip(env * 2.2, 0, 1))
bed *= duck[:, None]
mix += bed
# ---------- SFX on the beats ----------
clang, thunk, thud = S('metal_clang'), S('empty_bucket_thunk'), S('impact_hit_cinematic')
for t in (0.3, 0.68, 1.26): put(clang, t, -9, 0.6)
for t in (1.98, 2.12): put(thunk, t, -14, 0.25)
put(thud, 2.44, -5, 1.0)
w = [S(f'whoosh_fast_0{i}') for i in range(1, 5)]
put(w[0], 3.02, -11, 0.6); put(w[1], 3.9, -14, 0.8); put(w[2], 22.34, -8, 0.6); put(w[3], 26.88, -10, 0.6); put(w[1], 44.6, -15, 0.6)
splash = S('cloth_wring_water_splash')
put(splash, 3.1, -16, 0.6); put(splash, 7.62, -12, 0.8); put(splash, 22.94, -5, 1.0); put(splash, 27.38, -2, 1.4); put(splash, 43.2, -13, 0.7); put(splash, 12.9, -14, 0.9)
put(S('morning_birds_ambience'), 3.92, -24, 7.6, fin=0.4, fout=0.6)
sw = S('swish_swipe_short'); [put(sw, 6.86 + i * 0.15, -15, 0.15) for i in range(3)]
put(S('fire_hiss_steam'), 9.2, -18, 1.2, fin=0.1, fout=0.3); put(clang, 9.5, -7, 0.7)
put(S('wet_cloth_slap'), 12.76, -12, 0.5); put(S('comedy_boing'), 12.98, -12, 0.6)
for i in range(10): put(clang, (58 + i) / 4.2, -17, 0.3)
laugh = S('crowd_laugh'); put(laugh, 17.26, -12, 0.7); put(laugh, 20.34, -15, 1.1); put(laugh, 22.96, -16, 0.9)
put(S('cartoon_zip_pop'), 19.62, -14, 0.4)
put(thunk, 25.5, -6, 0.5)
put(S('tension_riser_short'), 25.7, -15, 0.75); put(S('steam_puff'), 26.1, -14, 0.5)
put(S('medieval_crowd_cheer'), 27.9, -12, 2.1, fout=0.4)
put(S('record_scratch_panic'), 28.95, -13, 0.7); put(S('comedy_boing'), 29.36, -11, 0.6)
ding = S('idea_ding'); put(ding, 30.66, -14, 0.8); put(ding, 33.76, -15, 0.8); put(ding, 39.0, -9, 1.0); put(ding, 43.18, -13, 0.8); put(ding, 47.48, -11, 0.9)
put(S('whoosh_fast_01'), 40.78, -15, 0.5)
for n in range(206, 211): put(clang, n / 4.6, -15, 0.25)
put(S('comedy_punch_hit'), 45.74, -5, 0.6); put(S('steam_puff'), 45.85, -14, 0.5)
tick = S('thermometer_tick'); [put(tick, 46.6 + i * 0.27 + 0.2, -9, 0.2) for i in range(5)]
out = V + mix
peak = np.abs(out).max(); out = out / max(1.0, peak / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True)
print('ok', OUT, peak)
