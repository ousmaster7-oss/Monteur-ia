# Musique de fêtes originale (libre de droits, générée ici) : pop festive en do majeur, 116 bpm.
# Clochettes en croches, glockenspiel, piano en accords, basse pincée, kick + clap.
# Usage : python3 musique.py sortie.wav [durée_s]
import sys, numpy as np, wave
SR = 44100
out = sys.argv[1]; DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 20.0
BPM = 116; B = 60 / BPM; N = int(SR * (DUR + 2))
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(sig, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N: return
    s = sig[:j - i] * g
    L[i:j] += s * np.sqrt((1 - pan) / 2) * 1.414; R[i:j] += s * np.sqrt((1 + pan) / 2) * 1.414

def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def glock(m, dur=1.2):
    n = int(SR * dur); t = np.arange(n) / SR; fr = f(m)
    s = np.sin(2*np.pi*fr*t) + .35*np.sin(2*np.pi*fr*2.76*t)*np.exp(-t/.15) + .15*np.sin(2*np.pi*fr*5.4*t)*np.exp(-t/.06)
    return s * env(n, .002, .45)

def piano(ms, dur):
    n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        fr = f(m)
        for k, a in [(1, 1), (2, .45), (3, .2), (4, .1)]:
            s += a * np.sin(2*np.pi*fr*k*t) * np.exp(-t * (1.2 + k*.8))
    return s * env(n, .004, 9) / len(ms)

def bass(m, dur):
    n = int(SR * dur); t = np.arange(n) / SR; fr = f(m)
    s = np.sin(2*np.pi*fr*t) + .3*np.sin(2*np.pi*2*fr*t)
    return np.tanh(1.5*s) * env(n, .003, .25)

def kick():
    n = int(SR * .35); t = np.arange(n) / SR
    ph = 2*np.pi*np.cumsum(45 + 110*np.exp(-t/.03)) / SR
    return np.sin(ph) * np.exp(-t/.12)

def hp_noise(n, k=.97):
    x = rng.standard_normal(n); y = np.zeros(n); p = 0; px = 0
    for i in range(n): p = k * (p + x[i] - px); px = x[i]; y[i] = p
    return y

BELL = hp_noise(int(SR*.12), .985)
def sleigh():
    n = len(BELL); t = np.arange(n)/SR
    jing = sum(np.sin(2*np.pi*fr*t) for fr in (5200, 6900, 8400, 9800)) / 4
    return (BELL*.6 + jing*.5) * np.exp(-t/.035)

CLAP = hp_noise(int(SR*.2), .9)
def clap():
    n = len(CLAP); t = np.arange(n)/SR
    e = np.exp(-t/.05) * (1 + .6*np.exp(-((t-.012)**2)/.00001) + .4*np.exp(-((t-.024)**2)/.00001))
    return CLAP * e

# Progression C - G - Am - F (2 temps... 4 temps chacun)
chords = [(60, 64, 67), (59, 62, 67), (57, 60, 64), (57, 60, 65)]
roots = [48, 43, 45, 41]
mel = [  # mélodie originale (temps, note midi, durée en temps) sur 4 mesures
    (0, 76, 1), (1, 79, 1), (2, 84, 1.5), (3.5, 83, .5),
    (4, 79, 1), (5, 74, 1), (6, 79, 2),
    (8, 76, 1), (9, 81, 1), (10, 84, 1), (11, 83, 1),
    (12, 81, 1.5), (13.5, 79, .5), (14, 77, 1), (15, 76, 1),
]
bars = int(DUR / (4*B)) + 1
for bar in range(bars):
    t0 = bar * 4 * B; c = bar % 4; intro = bar == 0
    add(piano(chords[c], 4*B), t0, -.2, .55)
    add(piano(chords[c], 2*B), t0 + 2.5*B, .2, .25)
    for k in range(8): add(sleigh(), t0 + k*B/2, .35, .5 if k % 2 else .32)
    if not intro:
        for k in (0, 2): add(kick(), t0 + k*B, 0, .9)
        add(kick(), t0 + 2.75*B, 0, .45)
        for k in (1, 3): add(clap(), t0 + k*B, -.1, .35)
        for k, d in [(0, 1.5), (1.5, .5), (2, 1), (3, 1)]: add(bass(roots[c] if k != 3 else roots[c] + 7, d*B), t0 + k*B, 0, .5)
    phrase = (bar % 4) * 4
    for (bt, m, d) in mel:
        if phrase <= bt < phrase + 4 and bar > 0:
            add(glock(m), t0 + (bt - phrase)*B, .25, .32)
            add(glock(m + 12, .6), t0 + (bt - phrase)*B + .18, -.4, .07)  # écho

n = int(SR * DUR); L = L[:n]; R = R[:n]
fade = np.ones(n); fo = int(SR*1.2); fade[-fo:] = np.linspace(1, 0, fo); fade[:int(SR*.02)] = np.linspace(0, 1, int(SR*.02))
mx = max(np.abs(L).max(), np.abs(R).max()) or 1
st = np.stack([L*fade, R*fade], 1) / mx * .89
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', out, DUR, 's')
