# Musique pop de fêtes originale à 128 bpm + bruitages calés sur l'image.
# Usage : python3 musique-pop.py sortie.wav durée_s [sfx.json]
#   sfx.json : [[temps_s, "whoosh"|"pop"|"slam"|"tick"|"ding"|"sparkle"], ...]
import sys, json, numpy as np, wave
SR = 44100
out, DUR = sys.argv[1], float(sys.argv[2]); SFX = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else []
BPM = 128; B = 60 / BPM; N = int(SR * (DUR + 2))
M = np.zeros((2, N)); X = np.zeros((2, N))  # musique, bruitages
rng = np.random.default_rng(5)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda n: np.arange(n) / SR

def add(buf, sig, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N or i < 0: return
    s = sig[:j - i] * g
    buf[0, i:j] += s * np.sqrt((1 - pan) / 2) * 1.414; buf[1, i:j] += s * np.sqrt((1 + pan) / 2) * 1.414

def hp(x, k=.97):
    y = np.zeros_like(x); p = px = 0.0
    for i in range(len(x)): p = k * (p + x[i] - px); px = x[i]; y[i] = p
    return y

def lp(x, a=.1):
    y = np.zeros_like(x); p = 0.0
    for i in range(len(x)): p += a * (x[i] - p); y[i] = p
    return y

def glock(m, d=1.0):
    t = T(int(SR * d)); fr = f(m)
    s = np.sin(2*np.pi*fr*t) + .3*np.sin(2*np.pi*fr*2.76*t)*np.exp(-t/.12) + .12*np.sin(2*np.pi*fr*5.4*t)*np.exp(-t/.05)
    return s * np.minimum(1, t/.002) * np.exp(-t/.35)

def saw_chord(ms, d):  # nappe de synthé « supersaw » filtrée, pompée par le kick
    t = T(int(SR * d)); s = np.zeros_like(t)
    for m in ms:
        for det in (-.12, 0, .12):
            ph = (f(m + det) * t) % 1; s += 2*ph - 1
    s = lp(s / (len(ms) * 3), .18)
    pump = np.minimum(1, ((t % B) / (B * .45)) ** .7)
    return s * pump * np.minimum(1, t/.01)

def bass(m, d):
    t = T(int(SR * d)); fr = f(m)
    return np.tanh(2*(np.sin(2*np.pi*fr*t) + .4*np.sin(4*np.pi*fr*t))) * np.minimum(1, t/.004) * np.exp(-t/.18)

def kick():
    t = T(int(SR*.3)); ph = 2*np.pi*np.cumsum(48 + 130*np.exp(-t/.025)) / SR
    return np.tanh(1.6*np.sin(ph)) * np.exp(-t/.11)

NZ = rng.standard_normal(SR)
def hat(d=.05): t = T(int(SR*d)); return hp(NZ[:len(t)], .9) * np.exp(-t/.012)
def clap():
    t = T(int(SR*.22)); e = np.exp(-t/.06) + .7*np.exp(-np.maximum(0, t-.011)/.01)*(t>.011) + .5*np.exp(-np.maximum(0, t-.022)/.01)*(t>.022)
    return hp(NZ[:len(t)], .85) * e * .8
def sleigh():
    t = T(int(SR*.1)); j = sum(np.sin(2*np.pi*q*t) for q in (5300, 7100, 8700, 10100)) / 4
    return (hp(NZ[:len(t)], .985)*.5 + j*.6) * np.exp(-t/.03)

# ---- musique : do majeur, C - Am - F - G, intro 2 temps sans kick
prog = [((60, 64, 67), 48), ((57, 60, 64), 45), ((53, 57, 60), 41), ((55, 59, 62), 43)]
mel = [(0, 79), (.5, 79), (1, 84), (1.5, 83), (2, 81), (3, 79), (3.5, 76),
       (4, 76), (4.5, 79), (5, 81), (6, 84), (7, 83),
       (8, 81), (8.5, 81), (9, 84), (9.5, 86), (10, 88), (11, 84),
       (12, 83), (12.5, 81), (13, 79), (14, 83), (15, 84)]
bars = int(DUR / (4*B)) + 1
for bar in range(bars):
    t0 = bar*4*B; ch, root = prog[bar % 4]
    add(M, saw_chord([m + 12 for m in ch], 4*B), t0, 0, .5)
    for k in range(16):
        tt = t0 + k*B/4
        add(M, sleigh(), tt, .4, .35 if k % 2 else .2)
        if k % 2 == 1: add(M, hat(), tt, -.3, .25)
    for k in range(4):
        add(M, kick(), t0 + k*B, 0, 1.0)
        add(M, bass(root, B/2), t0 + k*B + B/2, 0, .55)
    for k in (1, 3): add(M, clap(), t0 + k*B, .1, .55)
    ph = (bar % 4) * 4
    for (bt, m) in mel:
        if ph <= bt < ph + 4:
            add(M, glock(m), t0 + (bt - ph)*B, .2, .35); add(M, glock(m + 12, .5), t0 + (bt - ph)*B + B*.75, -.4, .07)

# ---- bruitages
def whoosh():
    n = int(SR*.32); t = T(n); x = NZ[:n] * np.sin(np.pi*t/t[-1])**2
    a = .02 + .3*(t/t[-1]); y = np.zeros(n); p = 0.0
    for i in range(n): p += a[i]*(x[i]-p); y[i] = p
    return hp(y, .99) * 2.2
def pop():
    t = T(int(SR*.09)); ph = 2*np.pi*np.cumsum(900*np.exp(-t/.03) + 300)/SR
    return np.sin(ph) * np.exp(-t/.025)
def slam():
    t = T(int(SR*.6)); ph = 2*np.pi*np.cumsum(40 + 90*np.exp(-t/.04))/SR
    return np.tanh(2*np.sin(ph))*np.exp(-t/.2) + lp(NZ[:len(t)], .3)*np.exp(-t/.05)*.8
def tick():
    t = T(int(SR*.03)); return np.sin(2*np.pi*2400*t) * np.exp(-t/.006) + hp(NZ[:len(t)], .8)*np.exp(-t/.004)*.4
def ding():
    t = T(int(SR*1.4)); return sum(np.sin(2*np.pi*f(m)*t)*np.exp(-t/(.5+.1*i)) for i, m in enumerate((84, 88, 91, 96))) / 3
def sparkle():
    s = np.zeros(int(SR*1.2))
    for i, m in enumerate((88, 91, 96, 100, 103)):
        g = glock(m, .8); k = int(i*.05*SR); s[k:k+len(g)] += g[:len(s)-k] * .5
    return s
fx = dict(whoosh=(whoosh, .55), pop=(pop, .5), slam=(slam, .9), tick=(tick, .35), ding=(ding, .45), sparkle=(sparkle, .45))
for t, k in SFX:
    fn, g = fx[k]; add(X, fn(), t, 0, g)

n = int(SR * DUR); M = M[:, :n]; X = X[:, :n]
M /= max(1e-9, np.abs(M).max()); X /= max(1e-9, np.abs(X).max()) if np.abs(X).max() > 1 else 1
mix = M * .62 + X * .55
fade = np.ones(n); fo = int(SR*1.0); fade[-fo:] = np.linspace(1, 0, fo)
mix = np.tanh(mix * 1.15) * fade
mix /= np.abs(mix).max() / .9
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('ok', out, DUR, 's,', len(SFX), 'bruitages')
