"""Sous-titres stylés (ASS) : groupes de 2-3 mots, mot prononcé en vert, petit effet « pop ».
Temps = whisper sur la source, recalés sur la coupe (-4.56 s). Usage : python3 captions.py"""
import json, re
A0 = 4.56
FIX = {'grise.': 'grisaille.'}  # « bye bye à la grisaille » (whisper entend « grise »)
w = []
for s in json.load(open('words.json'))['transcription']:
    t, a, b = s['text'].strip(), s['offsets']['from'] / 1000 - A0, s['offsets']['to'] / 1000 - A0
    if a < 0.05 or not t: continue
    if t in ('?', '!', ',', '.') and w: w[-1][2] += t; w[-1][1] = b; continue
    w.append([a, b, FIX.get(t, t)])
groups, cur = [], []
for x in w:
    if cur and (len(' '.join(y[2] for y in cur + [x])) > 17 or len(cur) == 3): groups.append(cur); cur = []
    cur.append(x)
    if re.search(r'[.,?!]$', x[2]): groups.append(cur); cur = []
if cur: groups.append(cur)
ts = lambda t: f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
clean = lambda s: re.sub(r'[,.]$', '', s).upper()
ev = []
for gi, g in enumerate(groups):
    g_end = groups[gi + 1][0][0] if gi + 1 < len(groups) else g[-1][1] + .3
    g_end = min(g_end, g[-1][1] + .45)
    for i, x in enumerate(g):
        a = x[0] if i else max(0, x[0] - .05); b = g[i + 1][0] if i + 1 < len(g) else g_end
        words = ' '.join((r'{\c&H0035C192&}' + clean(y[2]) + r'{\c&H00FFFFFF&}') if j == i else clean(y[2]) for j, y in enumerate(g))
        pop = r'{\fscx82\fscy82\t(0,90,\fscx106\fscy106)\t(90,150,\fscx100\fscy100)}' if i == 0 else ''
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{pop}{words}")
open('captions.ass', 'w').write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display Black,84,&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,-1,0,0,0,100,100,1,0,1,7,4,2,60,60,840,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(ev) + '\n')
print(len(groups), 'groupes', len(ev), 'événements')
print(' | '.join(' '.join(y[2] for y in g) for g in groups))
