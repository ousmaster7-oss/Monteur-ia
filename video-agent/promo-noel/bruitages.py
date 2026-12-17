# Bruitages originaux générés ici (aucun son protégé). Pas de musique : le propriétaire ajoute un son tendance dans l'appli.
# Usage : python3 bruitages.py sortie.wav durée_s evenements.json [LUFS_cible=-20]
#   evenements.json : [[temps_s, "nom", gain_optionnel], ...]
# Le niveau visé est -20 LUFS, soit environ 6 dB sous une musique TikTok/Instagram (-14 LUFS).
import sys, json, numpy as np, wave, subprocess, os
SR = 44100
out, DUR, EV = sys.argv[1], float(sys.argv[2]), json.load(open(sys.argv[3]))
CIBLE = float(sys.argv[4]) if len(sys.argv) > 4 else -20.0
N = int(SR * DUR); X = np.zeros((2, N + SR * 3)); rng = np.random.default_rng(3)
T = lambda d: np.arange(int(SR * d)) / SR
NZ = rng.standard_normal(SR * 3)
f = lambda m: 440 * 2 ** ((m - 69) / 12)

def lp(x, a):
    a = np.broadcast_to(a, x.shape); y = np.zeros_like(x); p = 0.0
    for i in range(len(x)): p += a[i] * (x[i] - p); y[i] = p
    return y
def hp(x, k=.97):
    y = np.zeros_like(x); p = px = 0.0
    for i in range(len(x)): p = k * (p + x[i] - px); px = x[i]; y[i] = p
    return y
def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def sweep(f0, f1, d, curve=1.0):
    t = T(d); fr = f0 + (f1 - f0) * (t / d) ** curve; return np.sin(2 * np.pi * np.cumsum(fr) / SR), t

def chute():      # sifflement qui descend
    s, t = sweep(1400, 380, .42, .8); return s * np.minimum(1, t / .05) * .5
def boum():       # impact sourd
    t = T(.45); ph = 2 * np.pi * np.cumsum(45 + 120 * np.exp(-t / .03)) / SR
    return np.tanh(2.2 * np.sin(ph)) * np.exp(-t / .13) + lp(NZ[:len(t)], .25) * np.exp(-t / .03) * .7
def boing():      # ressort
    t = T(.55); fr = 180 + 220 * (1 - np.exp(-t / .05)) + 60 * np.sin(2 * np.pi * 14 * t) * np.exp(-t / .2)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(t, .005, .18)
def swish():      # passage rapide
    t = T(.2); x = NZ[:len(t)] * np.sin(np.pi * t / t[-1]) ** 2
    return hp(lp(x, .05 + .5 * t / t[-1]), .98) * 2.5
def whoosh():
    t = T(.38); x = NZ[:len(t)] * np.sin(np.pi * t / t[-1]) ** 2
    return hp(lp(x, .02 + .25 * t / t[-1]), .99) * 3
def swipe():      # carte qui glisse
    t = T(.16); x = NZ[:len(t)] * np.exp(-((t - .05) / .04) ** 2)
    return hp(lp(x, .35), .9) * 1.6
def dechirure():  # papier qui se déchire
    t = T(.42); grains = (rng.random(len(t)) < .02 + .05 * np.sin(np.pi * t / t[-1])).astype(float)
    g = np.convolve(grains, np.exp(-np.arange(200) / 25), 'same')
    return hp(NZ[:len(t)] * g, .8) * np.sin(np.pi * t / t[-1]) * 1.4
def pop():
    t = T(.09); ph = 2 * np.pi * np.cumsum(950 * np.exp(-t / .025) + 320) / SR; return np.sin(ph) * np.exp(-t / .028)
def ding():       # clochette
    t = T(1.6); return sum(a * np.sin(2 * np.pi * f(m) * t) * np.exp(-t / dd) for m, a, dd in ((88, 1, .7), (95, .5, .45), (100, .25, .3), (107, .12, .15))) / 1.6
def scintille():
    s = np.zeros(int(SR * 1.0))
    for i, m in enumerate((91, 96, 100, 103, 108)):
        t = T(.5); g = np.sin(2 * np.pi * f(m) * t) * np.exp(-t / .12); k = int(i * .06 * SR); s[k:k + len(g)] += g[:len(s) - k] * .45
    return s
def caisse():     # « tiroir-caisse » : clic + clochette + pièces
    t = T(.9); clic = hp(NZ[:int(SR * .03)], .7) * np.exp(-T(.03) / .005)
    s = np.zeros(len(t)); s[:len(clic)] += clic * .8
    b = sum(np.sin(2 * np.pi * fr * t) for fr in (2093, 2637, 3136)) * np.exp(-t / .35) / 3; k = int(.06 * SR); s[k:] += b[:len(s) - k] * .9
    for j in range(7):
        k = int((.12 + j * .045 + rng.random() * .02) * SR); c = np.sin(2 * np.pi * (3800 + 900 * rng.random()) * T(.05)) * np.exp(-T(.05) / .01); s[k:k + len(c)] += c * .35
    return s
def moteur(d=1.9):  # petit moteur de camion qui passe
    t = T(d); fr = 55 + 10 * np.sin(2 * np.pi * .7 * t)
    saw = 2 * ((np.cumsum(fr) / SR) % 1) - 1
    s = lp(saw * (1 + .5 * np.sin(2 * np.pi * 27 * t)), .08) + lp(NZ[:len(t)], .05) * .3
    return s * np.sin(np.pi * t / t[-1]) ** .6 * 1.3
def klaxon():
    s = np.zeros(int(SR * .45))
    for k0, d in ((0, .12), (.18, .2)):
        t = T(d); sq = np.sign(np.sin(2 * np.pi * 415 * t)) + np.sign(np.sin(2 * np.pi * 523 * t))
        k = int(k0 * SR); s[k:k + len(t)] += lp(sq, .25) * np.minimum(1, t / .005) * np.minimum(1, (d - t) / .01) * .4
    return s
def grelots(d=1.3):
    s = np.zeros(int(SR * d))
    for j in range(int(d / .11)):
        t = T(.12); jg = sum(np.sin(2 * np.pi * q * t) for q in (5200, 6900, 8300, 9900)) / 4
        g = (hp(NZ[j * 300:j * 300 + len(t)], .985) * .4 + jg * .6) * np.exp(-t / .03) * (.6 if j % 2 else 1)
        k = int(j * .11 * SR); s[k:k + len(g)] += g[:len(s) - k]
    return s * np.linspace(1, .6, len(s))

SONS = dict(chute=chute, boum=boum, boing=boing, swish=swish, whoosh=whoosh, swipe=swipe, dechirure=dechirure, pop=pop,
            ding=ding, scintille=scintille, caisse=caisse, moteur=moteur, klaxon=klaxon, grelots=grelots)
GAIN = dict(chute=.7, boum=1, boing=.8, swish=.6, whoosh=.7, swipe=.7, dechirure=.8, pop=.55, ding=.6, scintille=.45, caisse=.8, moteur=.7, klaxon=.6, grelots=.5)
for e in EV:
    t, k = e[0], e[1]; g = (e[2] if len(e) > 2 else 1) * GAIN[k]; s = SONS[k]() * g
    i = int(t * SR); pan = {'swipe': .3, 'moteur': 0, 'swish': -.2}.get(k, 0)
    X[0, i:i + len(s)] += s * (1 - pan) ** .5; X[1, i:i + len(s)] += s * (1 + pan) ** .5
X = X[:, :N]; X[:, -int(SR * .05):] *= np.linspace(1, 0, int(SR * .05))
X /= np.abs(X).max() / .7
tmp = out + '.brut.wav'
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((X.T * 32767).astype('<i2').tobytes())
# niveau : -20 LUFS intégré, crête vraie max -3 dBTP (deux passes loudnorm pour être précis)
COMP = 'acompressor=threshold=0.06:ratio=5:attack=1:release=80:makeup=3,alimiter=limit=0.7:attack=1:release=40'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', COMP, tmp + '.c.wav'], check=True); os.replace(tmp + '.c.wav', tmp)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', f'loudnorm=I={CIBLE}:TP=-3:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
js = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = f"loudnorm=I={CIBLE}:TP=-3:LRA=20:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:linear=true"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', af, '-ar', str(SR), out], check=True); os.remove(tmp)
print('ok', out, len(EV), 'bruitages')
