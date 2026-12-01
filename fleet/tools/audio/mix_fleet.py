# The Scarecrow Fleet mix: user's voice + cue-pack music per place (ducked under the voice) + a sound for every gag -> loudnorm -14 LUFS
import sys, subprocess, numpy as np
SR = 48000
CUE, VOICE, OUT = sys.argv[1:4]
import os; NO_SFX = os.environ.get('NO_SFX') == '1'   # the user asked: no sound effects — voice + music only
def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20)
voice = load(VOICE); DUR = 48.06; N = int(DUR * SR); V = np.zeros((N, 2), np.float32); V[:min(N, len(voice))] = voice[:N]; mix = np.zeros_like(V)
def put(clip, t0, g, dur=None, off=0.0, fin=0.01, fout=0.08):
    if NO_SFX: return
    a = int(t0 * SR); seg = clip[int(off * SR):]
    if dur: seg = seg[:int(dur * SR)]
    seg = seg.copy(); L = len(seg)
    if L == 0 or a >= N: return
    fi, fo = max(1, int(fin * SR)), max(1, int(fout * SR)); seg[:min(fi, L)] *= np.linspace(0, 1, min(fi, L))[:, None]; seg[-min(fo, L):] *= np.linspace(1, 0, min(fo, L))[:, None]
    b = min(N, a + L); mix[a:b] += seg[:b - a] * db(g)
S = lambda n: load(f'{CUE}/sfx/{n}.mp3'); Bg = lambda n: load(f'{CUE}/bgm/{n}.mp3')
bed = np.zeros_like(V)
def bput(clip, t0, t1, off=0.0, g=0.0, xf=0.25):
    a, b = int(t0 * SR), int(min(DUR, t1) * SR); seg = clip[int(off * SR): int(off * SR) + (b - a)].copy(); L = len(seg); f = min(L // 3, int(xf * SR))
    seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]; bed[a:a + L] += seg * db(g)
bput(Bg('02_funny_tension_12-22s'), 0.0, 5.5, 4.0)
bput(Bg('01_epic_comedy_medieval_0-12s'), 5.2, 12.2, 0.0)
bput(Bg('medieval_flute_music'), 12.0, 14.8, 6.0, 1.0)
bput(Bg('02_funny_tension_12-22s'), 14.5, 24.4, 20.0)
bput(Bg('medieval_drums_music'), 24.1, 33.1, 0.0, 1.5)
bput(Bg('03_curious_explainer_22-35s'), 32.9, 39.1, 0.0)
bput(Bg('04_medieval_victory_fanfare_end'), 38.9, 45.2, 0.0, 1.0)
bput(Bg('01_epic_comedy_medieval_0-12s'), 45.0, DUR, 30.0)
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
bed *= (db(-17) * (1 - 0.55 * np.clip(env * 2.2, 0, 1)))[:, None]; mix += bed
thud, swish, boing, pop, tick, clang, ding, boom = S('arrow_hit_cloth_thud'), S('swish_swipe_short'), S('comedy_boing'), S('cartoon_zip_pop'), S('thermometer_tick'), S('metal_clang'), S('idea_ding'), S('impact_hit_cinematic')
put(S('castle_wind_ambience'), 0.0, -22, 5.3, fin=0.3, fout=0.4); put(S('castle_wind_ambience'), 14.6, -24, 9.6, 2.0, fin=0.8, fout=0.6)
for i, t in enumerate([3.7, 3.95, 4.2, 4.45]): put(swish, t, -18, 0.25)
put(thud, 4.66, -8, 0.4); put(boing, 4.75, -14, 0.5)
put(pop, 6.9, -10, 0.4); put(S('sword_unsheathe_ching'), 8.28, -12, 0.8); put(boing, 8.5, -11, 0.5)
put(pop, 11.5, -8, 0.4)
for t in (12.6, 13.3): put(swish, t, -12, 0.3)
put(S('cloth_wring_water_splash'), 14.05, -18, 0.5)
put(boing, 18.2, -12, 0.5)
put(swish, 19.2, -14, 0.3); put(S('whoosh_fast_02'), 20.3, -10, 0.5); put(thud, 20.98, -9, 0.4)
for n in range(int(np.ceil(22.9 * 9 / np.pi)), int(24.2 * 9 / np.pi) + 1): put(S('empty_bucket_thunk'), n * np.pi / 9, -11, 0.3)
put(S('tension_riser_short'), 25.2, -14, 0.9)
for i, t in enumerate(np.arange(26.6, 29.0, 0.12)): put(swish if i % 2 else S('whoosh_fast_0' + str(1 + i % 4)), t, -16, 0.25)
for t in np.arange(27.4, 28.9, 0.17): put(thud, t, -15, 0.3)
for t in (29.0, 29.3, 29.76): put(thud, t, -4, 0.4)
put(S('whoosh_fast_03'), 31.82, -9, 0.6); put(boing, 32.46, -10, 0.6)
put(clang, 33.8, -6, 0.6); put(thud, 34.66, -5, 0.4)
put(S('tension_riser_short'), 36.3, -13, 1.6); put(S('record_scratch_panic'), 37.9, -9, 0.8)
for t in np.arange(39.7, 41.5, 0.06): put(tick, t, -20, 0.05)
put(ding, 41.5, -10, 0.8)
put(boing, 44.06, -12, 0.5); put(S('cloth_wring_water_splash'), 44.46, -6, 0.9)
for t in (45.3, 45.6, 45.9, 46.2, 46.5): put(S('whoosh_fast_01'), t, -17, 0.3)
put(S('comedy_punch_hit'), 47.15, -4, 0.6); put(boing, 47.25, -12, 0.6)
out = V + mix; peak = np.abs(out).max(); out = out / max(1.0, peak / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True)
print('ok', OUT, round(float(peak), 3))
