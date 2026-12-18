# Musique de Noël originale (libre de droits, générée ici) pour la promo « 21 décembre ».
# Instrumentale, moderne et joyeuse : clochettes, célesta, piano doux, basse pincée, rythme léger.
# Fa majeur, 100 bpm. Accord final + roulement de clochettes à FIN, puis la note s'éteint.
# Usage : python3 musique-noel21.py sortie.wav durée_s fin_s
import sys, numpy as np, wave
SR = 44100
out, DUR, FIN = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
BPM = 100; B = 60 / BPM; N = int(SR * (DUR + 3))
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(21)
f = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(sig, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N or j <= i: return
    s = sig[:j - i] * g
    L[i:j] += s * np.sqrt((1 - pan) / 2) * 1.414; R[i:j] += s * np.sqrt((1 + pan) / 2) * 1.414

def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def celesta(m, dur=1.4):
    n = int(SR * dur); t = np.arange(n) / SR; fr = f(m)
    s = np.sin(2*np.pi*fr*t) + .25*np.sin(2*np.pi*fr*4*t)*np.exp(-t/.08) + .12*np.sin(2*np.pi*fr*3.01*t)*np.exp(-t/.2)
    return s * env(n, .002, .55)

def piano(ms, dur):
    n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        fr = f(m) * (1 + .0007 * rng.standard_normal())
        for k, a in [(1, 1), (2, .4), (3, .15), (4, .07)]:
            s += a * np.sin(2*np.pi*fr*k*t) * np.exp(-t * (1.0 + k*.9))
    return s * env(n, .006, 9) / len(ms)

def pluck(m, dur):
    n = int(SR * dur); t = np.arange(n) / SR; fr = f(m)
    s = np.sin(2*np.pi*fr*t) + .25*np.sin(2*np.pi*2*fr*t) * np.exp(-t/.08)
    return np.tanh(1.3*s) * env(n, .004, .3)

def kick():
    n = int(SR * .3); t = np.arange(n) / SR
    ph = 2*np.pi*np.cumsum(48 + 90*np.exp(-t/.025)) / SR
    return np.sin(ph) * np.exp(-t/.1)

def hpn(n, k):
    x = rng.standard_normal(n); y = np.zeros(n); p = 0; px = 0
    for i in range(n): p = k * (p + x[i] - px); px = x[i]; y[i] = p
    return y

BELLN = hpn(int(SR*.1), .985)
def sleigh(g=1):
    n = len(BELLN); t = np.arange(n)/SR
    jing = sum(np.sin(2*np.pi*fr*t) for fr in (5600, 7100, 8700)) / 3
    return (BELLN*.5 + jing*.45) * np.exp(-t/.03) * g

SNAPN = hpn(int(SR*.12), .93)
def snap():
    t = np.arange(len(SNAPN))/SR
    return SNAPN * np.exp(-t/.03)

def bellroll(d=1.2):  # roulement de clochettes qui s'éteint
    out = np.zeros(int(SR*(d+.2)))
    for k in range(int(d*22)):
        i = int(k/22*SR); s = sleigh(np.exp(-k/14)); out[i:i+len(s)] += s
    return out

# Fa - Rém - Si♭ - Do (4 temps chacun)
chords = [(65, 69, 72), (62, 65, 69), (62, 65, 70), (64, 67, 72)]
roots = [41, 38, 46, 36]
mel = [  # mélodie originale (temps, note, durée) sur 4 mesures
    (0, 77, 1), (1, 81, .5), (1.5, 79, .5), (2, 77, 1), (3, 72, 1),
    (4, 74, 1.5), (5.5, 77, .5), (6, 81, 2),
    (8, 82, 1), (9, 81, .5), (9.5, 79, .5), (10, 77, 1), (11, 74, 1),
    (12, 76, 1), (13, 79, 1), (14, 84, 2),
]
fin_bar = FIN / (4*B)
bars = int(fin_bar) + 1
for bar in range(bars):
    t0 = bar * 4 * B
    if t0 >= FIN - .05: break
    c = bar % 4; soft = bar == 0
    add(piano(chords[c], 4*B), t0, -.25, .5)
    add(piano(chords[c], 1.5*B), t0 + 2.5*B, .25, .2)
    for k in range(8):
        tk = t0 + k*B/2
        if tk < FIN: add(sleigh(), tk, .35, .45 if k % 2 else .28)
    if not soft:
        for k in (0, 2):
            if t0 + k*B < FIN: add(kick(), t0 + k*B, 0, .75)
        for k in (1, 3):
            if t0 + k*B < FIN: add(snap(), t0 + k*B, -.15, .22)
        for k, d in [(0, 1.5), (1.5, .5), (2, 1), (3, 1)]:
            if t0 + k*B < FIN: add(pluck(roots[c] + (7 if k == 3 else 0), d*B), t0 + k*B, 0, .45)
    ph = (bar % 4) * 4
    for (bt, m, d) in mel:
        tt = t0 + (bt - ph)*B
        if ph <= bt < ph + 4 and tt < FIN - .1:
            add(celesta(m), tt, .2, .3 if not soft else .2)
            add(celesta(m + 12, .5), tt + .21, -.35, .06)
# fin : accord de Fa majeur tenu + clochettes + célesta
add(piano((53, 60, 65, 69, 72, 77), 3.0), FIN, 0, 1.1)
add(pluck(29, 1.6), FIN, 0, .6)
add(kick(), FIN, 0, .6)
for k, m in enumerate((77, 81, 84, 89)): add(celesta(m, 2.0), FIN + k*.07, (-.3, .3)[k % 2], .26)
add(bellroll(1.3), FIN, .3, .9)

n = int(SR * DUR); L = L[:n]; R = R[:n]
fade = np.ones(n); fo = int(SR*.35); fade[-fo:] = np.linspace(1, 0, fo); fade[:int(SR*.02)] = np.linspace(0, 1, int(SR*.02))
mx = max(np.abs(L).max(), np.abs(R).max()) or 1
st = np.stack([L*fade, R*fade], 1) / mx * .89
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', out, DUR, 's, fin', FIN)
