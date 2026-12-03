"""Original 60s piano + strings score, synthesized from scratch. Output: score.wav (48k stereo)."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 60.0
BAR = 54.0 / 16          # 16 bars land the final chord exactly on the end card (t=54s)
BEAT = BAR / 4
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(3)
mf = lambda m: 440 * 2 ** ((m - 69) / 12)

def piano(m, t0, dur, vel, pan=0.0):
    f0 = mf(m); n = int(SR * min(dur + 2.8, DUR - t0)); t = np.arange(n) / SR
    sig = np.zeros(n); B = 0.00035
    bright = 0.6 + 0.6 * vel
    for k in range(1, 16):
        fk = f0 * k * np.sqrt(1 + B * k * k)
        if fk > 16000: break
        a = (1 / k ** (2.1 - bright)) * (1 if k == 1 else 0.85)
        tau = 3.2 * (220 / f0) ** 0.45 / (1 + 0.35 * (k - 1))
        env = 0.65 * np.exp(-t / (tau * 0.18)) + 0.35 * np.exp(-t / tau)  # two-stage decay
        det = 1 + rng.uniform(-1, 1) * 0.0005                             # unison string beating
        ph = rng.uniform(0, 6.28)
        sig += a * env * (np.sin(2 * np.pi * fk * t + ph) + 0.6 * np.sin(2 * np.pi * fk * det * t + ph))
    atk = np.clip(t / 0.004, 0, 1)
    rel = np.clip(1 - (t - dur) / 0.35, 0, 1)                               # damper
    hammer = sosfilt(butter(2, [min(f0 * 2, 6000), min(f0 * 8, 15000)], 'band', fs=SR, output='sos'),
                     rng.standard_normal(n)) * np.exp(-t / 0.012) * 0.25
    sig = (sig + hammer) * atk * rel * vel
    i = int(t0 * SR); e = i + n
    L[i:e] += sig * np.sqrt(0.5 - pan / 2); R[i:e] += sig * np.sqrt(0.5 + pan / 2)

def strings(m, t0, dur, vel, pan=0.0):
    f0 = mf(m); n = int(SR * min(dur + 2.0, DUR - t0)); t = np.arange(n) / SR
    sig = np.zeros(n)
    for d in (-0.004, -0.0015, 0.0012, 0.0035):           # ensemble of detuned voices
        vib = 1 + 0.0025 * np.sin(2 * np.pi * (5.1 + d * 200) * t + rng.uniform(0, 6))
        ph = np.cumsum(2 * np.pi * f0 * (1 + d) * vib / SR)
        sig += 2 * (ph / (2 * np.pi) % 1) - 1               # saw
    sig = sosfilt(butter(2, min(f0 * 5, 4000), 'low', fs=SR, output='sos'), sig)
    env = np.clip(t / 1.8, 0, 1) ** 2 * np.clip(1 - (t - dur) / 2.0, 0, 1)
    sig *= env * vel * 0.05
    i = int(t0 * SR); e = i + n
    L[i:e] += sig * np.sqrt(0.5 - pan / 2); R[i:e] += sig * np.sqrt(0.5 + pan / 2)

CH = {'C': (48, 55, 64), 'G/B': (47, 55, 62), 'Am': (45, 52, 60), 'F': (41, 48, 57), 'G': (43, 50, 59), 'Gs': (43, 50, 60)}
prog = ['C', 'G/B', 'Am', 'F', 'C', 'G/B', 'Am', 'F', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Gs', 'C']
dyn = [.32, .34, .36, .36, .42, .44, .46, .46, .52, .55, .58, .60, .64, .68, .62, .55]

# left hand: broken chords (root, fifth, tenth, fifth), humanised
for b, ch in enumerate(prog[:15]):
    r, f, t3 = CH[ch]
    pat = [r, f, t3, f] if b < 8 else [r - 12, f, t3, r + 12]
    for q, m in enumerate(pat):
        tt = b * BAR + q * BEAT + rng.normal(0, 0.008)
        piano(m, max(tt, 0), BEAT * (2.2 if q == 0 else 1.1), dyn[b] * (0.85 if q else 1.0) * 0.8, pan=-0.25)
# bar 15 sus resolves to G on beat 3
piano(47, 14 * BAR + 2 * BEAT, BEAT * 2, .45, -0.25)

mel = {0: [], 1: [(74, 2, 2)], 2: [(72, 0, 2), (76, 2, 2)], 3: [(69, 0, 4)],
       4: [(72, 0, 2), (74, 2, 1), (76, 3, 1)], 5: [(74, 0, 3), (71, 3, 1)], 6: [(72, 0, 2), (76, 2, 2)],
       7: [(77, 0, 2), (76, 2, 1), (72, 3, 1)], 8: [(76, 0, 3), (72, 3, 1)], 9: [(77, 0, 2), (81, 2, 2)],
       10: [(79, 0, 3), (76, 3, 1)], 11: [(74, 0, 4), (79, 0, 4)], 12: [(76, 0, 2), (72, 2, 1), (76, 3, 1)],
       13: [(81, 0, 2), (79, 2, 1), (77, 3, 1)], 14: [(72, 0, 2), (77, 0, 2), (71, 2, 2), (74, 2, 2)]}
for b, notes in mel.items():
    for m, beat, d in notes:
        tt = b * BAR + beat * BEAT + rng.normal(0, 0.01)
        piano(m, tt, d * BEAT * 1.05, dyn[b] * 0.95 + 0.08, pan=0.2)

# strings enter under the aging section (bar 9) and swell into the line "Let us take care of him."
for b in range(8, 15):
    r, f, t3 = CH[prog[b]]
    for m, v in ((r - 12, 1.0), (f, .7), (t3 + 12, .55)):
        strings(m, b * BAR, BAR, (0.5 + 0.12 * (b - 8)) * v, pan=rng.uniform(-.4, .4))

# final chord on the end card: low C, voicing, high C, long ring
T = 15 * BAR
for m, v, p in ((24, .55, 0), (36, .55, -.2), (48, .5, -.2), (55, .45, -.1), (64, .45, .1), (72, .5, .2), (79, .35, .25), (84, .28, .3)):
    piano(m, T + rng.normal(0, 0.006), 5.5, v, p)
strings(36, T, 4.6, 0.6); strings(67, T, 4.6, 0.35, .3)

# hall reverb: decorrelated stereo exponential-noise impulse, damped highs
def ir(seed):
    r2 = np.random.default_rng(seed); n = int(SR * 3.4); t = np.arange(n) / SR
    x = r2.standard_normal(n) * np.exp(-t / 0.75)
    x = sosfilt(butter(1, 5200, 'low', fs=SR, output='sos'), x); x[:int(.02 * SR)] = 0
    return x / np.sqrt(np.sum(x ** 2))
hp = butter(4, 42, 'high', fs=SR, output='sos')
L = sosfilt(hp, L); R = sosfilt(hp, R)
dry = np.stack([L, R])
wet = np.stack([fftconvolve(L, ir(11))[:N], fftconvolve(R, ir(12))[:N]])
mix = dry * 0.78 + wet * 0.55
fade = np.clip((DUR - np.arange(N) / SR) / 1.2, 0, 1); mix *= fade
mix /= np.max(np.abs(mix)) * 1.12
from scipy.io import wavfile
wavfile.write('score.wav', SR, (mix.T * 32767).astype(np.int16))
print('peak ok, seconds', N / SR)
