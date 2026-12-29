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

def moteur_accel(d=1.0):  # moteur qui monte dans les tours
    t = T(d); fr = 45 * (1 + 2.2 * (t / d) ** 1.4); saw = 2 * ((np.cumsum(fr) / SR) % 1) - 1
    s = lp(saw * (1 + .45 * np.sin(2 * np.pi * fr * .5 / SR * np.arange(len(t)))), .06 + .12 * t / d) + lp(NZ[:len(t)], .06) * .35
    return s * np.minimum(1, t / .05) * (.6 + .4 * t / d) * 1.6
def moteur_loin(d=1.0):  # moteur qui s'éloigne
    t = T(d); fr = 110 - 35 * t / d; saw = 2 * ((np.cumsum(fr) / SR) % 1) - 1
    return lp(saw, .1) * np.exp(-t / (d * .4)) * 1.5
def freins(d=.6):  # crissement de pneus
    t = T(d); j = np.cumsum(rng.standard_normal(len(t))) / SR * 900
    s = sum(a * np.sin(2 * np.pi * (fq * t + j * k)) for fq, a, k in ((2750, 1, 1), (3420, .6, 1.3), (5600, .25, 1.7)))
    flut = 1 + .35 * np.sin(2 * np.pi * 38 * t)
    return (s / 1.8 * flut + hp(NZ[:len(t)], .95) * .25) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .12) * .8
def petard():
    t = T(.7); bang = lp(NZ[:len(t)], .5) * np.exp(-t / .045) * 1.6 + np.sin(2 * np.pi * np.cumsum(60 + 90 * np.exp(-t / .02)) / SR) * np.exp(-t / .09)
    cr = np.zeros(len(t))
    for _ in range(26):
        k = int((.05 + rng.random() * .5) * SR); g = hp(NZ[k % 4000:k % 4000 + 300], .7) * np.exp(-np.arange(300) / 40)
        cr[k:k + 300] += g[:len(cr) - k] * (.3 + .4 * rng.random())
    return np.tanh(bang + cr * .8)
def res(x, fc, q=8.0):  # résonateur (formant) à fréquence variable
    y = np.zeros_like(x); y1 = y2 = 0.0
    for i in range(len(x)):
        w = 2 * np.pi * fc[i] / SR; r = 1 - w / q / 2; c = 2 * r * np.cos(w)
        y0 = x[i] * (1 - r) + c * y1 - r * r * y2; y2, y1 = y1, y0; y[i] = y0
    return y
def foule(d=1.1):  # foule qui crie « ouais » (voix synthétiques)
    n = int(SR * d); s = np.zeros(n)
    for v in range(18):
        dur = .45 + rng.random() * .5; m = int(dur * SR); t = np.arange(m) / SR
        p0 = rng.choice([130, 170, 220, 260, 300]) * (1 + .1 * rng.standard_normal())
        f0 = p0 * (1 + .25 * np.minimum(1, t / .15)) * (1 - .12 * t / dur)
        src = (2 * ((np.cumsum(f0) / SR) % 1) - 1) + .15 * rng.standard_normal(m)
        k = np.minimum(1, t / .14)  # « w » -> « è »
        v1 = res(src, 300 + 300 * k, 6) * 1.0 + res(src, 700 + 1150 * k, 9) * .6 + res(src, 2500 + 100 * k, 12) * .25
        e = np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .18).clip(0)
        o = int(rng.random() * .18 * SR); s[o:o + m] += (v1 * e)[:n - o] * (.5 + .5 * rng.random())
    t = T(d); roar = res(NZ[:n] * 1.0, np.full(n, 900.0), 2.5) * np.sin(np.pi * np.minimum(1, t / d)) * .5
    s = s / (np.abs(s).max() + 1e-9) + roar / (np.abs(roar).max() + 1e-9) * .35
    for _ in range(14):
        k = int((.15 + rng.random() * .8) * SR); c = hp(NZ[k % 5000:k % 5000 + 700], .85) * np.exp(-np.arange(700) / 90)
        s[k:k + 700] += c[:n - k] * .25
    return s * .9
def levier():  # manette qui s'abaisse (cliquets) + butée
    s = np.zeros(int(SR * .55))
    for j in range(7):
        t = T(.025); c = np.sin(2 * np.pi * (1900 - j * 90) * t) * np.exp(-t / .005) + hp(NZ[j * 50:j * 50 + len(t)], .8) * np.exp(-t / .004) * .5
        k = int(j * .045 * SR); s[k:k + len(c)] += c * .7
    b = boum()[:int(SR * .25)] * .6; k = int(.34 * SR); s[k:k + len(b)] += b[:len(s) - k]
    return s
def rouleaux(d=1.8):  # rouleaux qui tournent puis ralentissent
    n = int(SR * d); s = np.zeros(n); t0 = 0.0
    while t0 < d:
        rate = 30 * (1 - .55 * (t0 / d) ** 2); t = T(.02)
        c = np.sin(2 * np.pi * 2600 * t) * np.exp(-t / .004) * .5 + hp(NZ[int(t0 * 997) % 9000:int(t0 * 997) % 9000 + len(t)], .7) * np.exp(-t / .003) * .4
        k = int(t0 * SR); s[k:k + len(c)] += c[:n - k]; t0 += 1 / rate
    t = T(d); whir = lp(NZ[:n], .04) * .5
    return (s + whir) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .2).clip(0)
def clac():
    t = T(.18); return np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t / .01) + 180) / SR) * np.exp(-t / .03) + hp(NZ[:len(t)], .6) * np.exp(-t / .006) * .7
def tremble():  # la boîte qui tremble (petits coups)
    s = np.zeros(int(SR * .6))
    for j in range(9):
        t = T(.05); c = np.sin(2 * np.pi * (140 + 30 * (j % 3)) * t) * np.exp(-t / .015) + lp(NZ[j * 90:j * 90 + len(t)], .3) * np.exp(-t / .01) * .5
        k = int(j * .065 * SR); s[k:k + len(c)] += c * (.5 + .1 * (j % 2))
    return s
def jackpot():
    s = np.zeros(int(SR * 1.8))
    for i, m in enumerate((84, 88, 91, 96, 100, 103)):
        g = np.sin(2 * np.pi * f(m) * T(.9)) * np.exp(-T(.9) / .3) + .4 * np.sin(2 * np.pi * f(m) * 2.76 * T(.9)) * np.exp(-T(.9) / .08)
        k = int(i * .07 * SR); s[k:k + len(g)] += g * .45
    for _ in range(40):
        k = int((.2 + rng.random() * 1.3) * SR); c = np.sin(2 * np.pi * (3500 + 2500 * rng.random()) * T(.06)) * np.exp(-T(.06) / .012)
        s[k:k + len(c)] += c[:len(s) - k] * (.15 + .2 * rng.random())
    return s

def touche():  # touche de clavier (clic court + petit choc)
    t = T(.06); hz = 2200 + 1400 * rng.random()
    c = hp(NZ[int(rng.random() * 9000):][:len(t)], .5) * np.exp(-t / .004) * .9 + np.sin(2 * np.pi * hz * t) * np.exp(-t / .006) * .35
    return c + np.sin(2 * np.pi * 180 * t) * np.exp(-t / .012) * .5
def hmm(d=.75):  # « hmm ? » bouche fermée, qui monte comme une question (voix synthétique)
    t = T(d); f0 = 165 * (1 + .45 * np.clip((t - .25) / (d - .3), 0, 1) ** 1.4) * (1 + .01 * np.sin(2 * np.pi * 5.5 * t))
    src = lp(2 * ((np.cumsum(f0) / SR) % 1) - 1, .25) + .03 * NZ[:len(t)]
    v = res(src, np.full(len(t), 260.0), 5) * 1.0 + res(src, np.full(len(t), 1050.0), 10) * .18 + res(src, np.full(len(t), 2300.0), 14) * .08
    e = np.minimum(1, t / .06) * np.clip((d - t) / .12, 0, 1)
    return v / (np.abs(v).max() + 1e-9) * e

def bzzz(d=.5):  # courant électrique : bourdonnement qui grésille + petites étincelles
    t = T(d); fr = 95 * (1 + .04 * np.sin(2 * np.pi * 31 * t))
    saw = 2 * ((np.cumsum(fr) / SR) % 1) - 1; am = .55 + .45 * (rng.random(len(t)) > .35).astype(float)
    am = np.convolve(am, np.ones(220) / 220, 'same')
    s = np.tanh(3 * saw) * am * .6 + hp(NZ[:len(t)], .6) * am * .35
    for _ in range(14):
        k = int(rng.random() * (len(t) - 900)); c = hp(NZ[k:k + 900], .5) * np.exp(-np.arange(900) / 120); s[k:k + 900] += c * .5
    return s * np.minimum(1, t / .02) * np.clip((d - t) / .05, 0, 1)

def tampon():  # tampon encreur posé fort : choc sourd + claquement de papier
    t = T(.4); ph = 2 * np.pi * np.cumsum(70 + 90 * np.exp(-t / .02)) / SR
    th = np.sin(ph) * np.exp(-t / .09)
    sl = hp(NZ[:len(t)], .8) * np.exp(-t / .012) * .55
    return np.tanh(1.6 * (th + sl))

def frappe():  # ballon frappé
    t = T(.16); ph = 2 * np.pi * np.cumsum(95 + 210 * np.exp(-t / .012)) / SR
    return np.sin(ph) * np.exp(-t / .035) + lp(NZ[int(rng.random() * 9000):][:len(t)], .4) * np.exp(-t / .006) * .5
def filet():  # ballon dans le filet
    t = T(.35); return hp(lp(NZ[:len(t)], .3), .9) * np.exp(-t / .09) * 1.6 + np.sin(2 * np.pi * 85 * t) * np.exp(-t / .07) * .8
def sifflet():  # sifflet d'arbitre
    t = T(.42); r = np.sin(2 * np.pi * 38 * t); ph = 2 * np.pi * np.cumsum(2750 + 90 * r) / SR
    return (np.sin(ph) + .4 * np.sin(1.31 * ph)) * (.65 + .35 * r) * np.minimum(1, t / .012) * np.clip((.42 - t) / .05, 0, 1) * .5
def tic():  # chronomètre
    t = T(.04); return np.sin(2 * np.pi * 2900 * t) * np.exp(-t / .004) + np.sin(2 * np.pi * 900 * t) * np.exp(-t / .006) * .5

SONS = dict(frappe=frappe, filet=filet, sifflet=sifflet, tic=tic, chute=chute, boum=boum, boing=boing, swish=swish, whoosh=whoosh, swipe=swipe, dechirure=dechirure, pop=pop,
            ding=ding, scintille=scintille, caisse=caisse, moteur=moteur, klaxon=klaxon, grelots=grelots,
            moteur_accel=moteur_accel, moteur_loin=moteur_loin, freins=freins, petard=petard, foule=foule, levier=levier, rouleaux=rouleaux, clac=clac, tremble=tremble, jackpot=jackpot, touche=touche, hmm=hmm, bzzz=bzzz, tampon=tampon)
GAIN = dict(frappe=.6, filet=.8, sifflet=.45, tic=.4, chute=.7, boum=1, boing=.8, swish=.6, whoosh=.7, swipe=.7, dechirure=.8, pop=.55, ding=.6, scintille=.45, caisse=.8, moteur=.7, klaxon=.6, grelots=.5,
            moteur_accel=.8, moteur_loin=.6, freins=.55, petard=.9, foule=.7, levier=.7, rouleaux=.5, clac=.75, tremble=.7, jackpot=.6, touche=.5, hmm=.8, bzzz=.6, tampon=1)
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
