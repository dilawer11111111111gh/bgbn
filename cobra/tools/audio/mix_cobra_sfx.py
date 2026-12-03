# The Cobra Effect, full mix: the user's voice + the user's BGM pack (B01-B08) + the user's SFX pack (01-50), every sound on its cue.
# usage: python3 mix_cobra_sfx.py <pack_dir with sfx/ and bgm/> <voice_clean.mp3> <out.mp3>
import sys, subprocess, numpy as np
SR = 48000
PACK, VOICE, OUT = sys.argv[1:4]
def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
db = lambda d: 10 ** (d / 20)
import glob, os
def find(kind, num):
    pat = f'{PACK}/{kind}/{num:02d}-*.mp3' if kind == 'sfx' else f'{PACK}/{kind}/B{num:02d}-*.mp3'
    return glob.glob(pat)[0]
DUR = 39.1; N = int(DUR * SR)
voice = load(VOICE); V = np.zeros((N, 2), np.float32); V[:min(N, len(voice))] = voice[:N]
sfx = np.zeros_like(V); amb = np.zeros_like(V); bed = np.zeros_like(V)
_cache = {}
def clip(num):
    if num not in _cache:
        a = load(find('sfx', num)); pk = np.abs(a).max()
        a = a / pk * db(-1) if pk > 1e-4 else a                                    # every SFX normalised to -1 dBFS peak
        env = np.abs(a).max(axis=1); hit = np.argmax(env > 0.2 * env.max()) if env.max() > 0 else 0
        _cache[num] = (a, hit / SR)                                                 # onset: where the sound really starts
    return _cache[num]
def put(num, t, g, dur=None, align=True, fin=0.01, fout=None, into=None):
    a, on = clip(num); start = t - (on if align else 0.0); off = 0
    if start < 0: off = int(-start * SR); start = 0
    seg = a[off:].copy()
    if dur: seg = seg[:int((dur + (on if align else 0)) * SR)]
    L = len(seg)
    if L == 0: return
    fo = fout if fout is not None else min(0.15, L / SR / 3)
    fi, fo = max(1, int(fin * SR)), max(1, int(fo * SR)); seg[:min(fi, L)] *= np.linspace(0, 1, min(fi, L))[:, None]; seg[-min(fo, L):] *= np.linspace(1, 0, min(fo, L))[:, None]
    i0 = int(start * SR); i1 = min(N, i0 + L); (into if into is not None else sfx)[i0:i1] += seg[:i1 - i0] * db(g)
def bed_put(num, t0, t1, g=0.0, off=0.0, xf=0.35):
    a = load(find('bgm', num)); rms = np.sqrt(np.mean(a[int(off * SR):int((off + 8) * SR)] ** 2)) + 1e-6; a = a * (0.1 / rms)   # every bed to the same loudness
    i0, i1 = int(t0 * SR), int(min(DUR, t1) * SR); seg = a[int(off * SR): int(off * SR) + (i1 - i0)].copy(); L = len(seg); f = min(L // 3, int(xf * SR))
    seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]; bed[i0:i0 + L] += seg * db(g)

# ---------------- BGM (B01 - B08) ----------------
bed_put(1, 0.0, 10.95); bed_put(2, 10.75, 14.5); bed_put(3, 14.2, 17.85); bed_put(4, 17.65, 20.55, -1)
bed_put(5, 20.3, 25.35); bed_put(6, 25.0, 29.05, 1); bed_put(7, 28.75, 36.75); bed_put(8, 36.35, DUR, 2)
# ---------------- ambience ----------------
put(1, 0.0, -22, 10.9, align=False, fin=0.3, fout=0.4, into=amb); put(1, 14.28, -24, 3.5, align=False, fin=0.3, fout=0.3, into=amb)
put(1, 20.44, -26, 4.7, align=False, fin=0.3, fout=0.3, into=amb); put(1, 28.9, -25, 10.2, align=False, fin=0.3, fout=0.6, into=amb)
put(33, 17.72, -19, 2.75, align=False, fin=0.3, fout=0.3, into=amb)
put(2, 0.1, -19, 1.9, align=False, fin=0.2, fout=0.4, into=amb); put(2, 17.9, -24, 2.4, align=False, fin=0.3, fout=0.4, into=amb); put(2, 25.2, -25, 2.0, align=False, fin=0.3, fout=0.4, into=amb)
# ---------------- the square: the city, the deal, the idea ----------------
put(3, 1.00, -13, 0.8); put(5, 1.08, -11, 1.0); put(6, 1.12, -13, 0.6); put(4, 1.25, -14, 1.0); put(7, 1.38, -9, 0.6)
put(8, 1.96, -15, 0.8); put(9, 2.50, -13, 0.6); put(10, 3.30, -14, 0.9)
put(11, 4.42, -13, 0.8); put(12, 5.18, -9, 0.8); put(12, 5.45, -17, 0.35)                    # 13 (coin bite) is silent in the pack -> a soft coin clink
put(14, 5.75, -21, 1.8); put(15, 6.40, -13, 0.5); put(16, 6.80, -9, 0.7); put(17, 7.20, -10, 0.6)
put(18, 7.70, -15, 1.2); put(19, 8.52, -10, 1.0); put(20, 9.04, -15, 0.95)
for t in (9.20, 9.55, 9.85): put(21, t, -13, 0.35)
put(22, 10.05, -10, 0.5); put(22, 10.25, -13, 0.4); put(23, 10.45, -10, 0.4)
# ---------------- his house ----------------
for t in (10.70, 14.15, 17.60, 20.30, 24.98, 28.78): put(24, t, -20, 0.5, align=False, fin=0.05)   # soft whoosh on every dissolve
put(25, 10.90, -11, 0.8); put(26, 11.0, -16, 1.3, fout=0.4); put(27, 12.20, -14, 0.7); put(28, 12.80, -17, 0.7, align=False, fin=0.05, fout=0.25)
put(23, 13.60, -10, 0.4); put(4, 13.70, -19, 0.5)
# ---------------- pay day, the farms, the bills ----------------
for t in (14.32, 14.48, 14.64, 14.80): put(29, t, -14, 0.3)
put(30, 15.22, -7, 0.6); put(31, 15.60, -12, 0.8)
for t in (16.85, 16.98, 17.11, 17.24, 17.37, 17.50): put(32, t, -15, 0.35)
put(34, 20.62, -13, 1.25); put(35, 20.78, -11, 0.6)
put(7, 22.45, -10, 0.5); put(37, 22.50, -18, 1.3)                                          # 36 (fist slam) is silent in the pack -> the wood thud
put(38, 24.08, -7, 0.5); put(39, 24.60, -8, 0.6); put(24, 24.80, -21, 0.4, align=False)
# ---------------- worthless snakes ----------------
put(40, 25.55, -16, 2.0, fout=0.5); put(41, 26.82, -12, 0.4); put(42, 28.08, -11, 0.7)
# ---------------- the doors, the flood, the ring, the Cobra Effect ----------------
put(43, 28.95, -10, 1.2); put(44, 29.20, -9, 2.0); put(44, 30.30, -12, 2.0); put(45, 29.6, -19, 2.7, align=False, fin=0.4, fout=0.6)
put(47, 31.10, -15, 0.6); put(46, 31.35, -11, 1.0); put(48, 32.40, -16, 2.05, fout=0.3); put(4, 32.50, -20, 1.8, fout=0.5)
put(49, 36.05, -17, 0.55, align=False, fin=0.1, fout=0.2); put(3, 37.00, -14, 0.6); put(50, 37.94, -11, 0.9)

# ---------------- mix: music + ambience duck under the voice; SFX duck a little on the two quoted lines ----------------
env = np.abs(V).max(axis=1); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, mode='same'); env /= max(1e-6, env.max())
duck = 1 - 0.55 * np.clip(env * 2.2, 0, 1)
bed *= (db(-15) * duck)[:, None]; amb *= (0.75 + 0.25 * duck)[:, None]
q = np.ones(N, np.float32)
for a, b in ((21.84, 23.80), (34.52, 36.58)): q[int(a * SR):int(b * SR)] = db(-5)
sfx *= (q * (0.62 + 0.38 * duck))[:, None]   # SFX sit ~4 dB lower while the narrator speaks, so no word gets covered
out = V + bed + amb + sfx; out[-int(0.35 * SR):] *= np.linspace(1, 0, int(0.35 * SR))[:, None]; peak = np.abs(out).max(); out /= max(1.0, peak / 0.97)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-b:a', '192k', OUT], input=out.astype(np.float32).tobytes(), check=True)
print('ok', OUT, round(float(peak), 3))
