"""Assemble les phrases WAV en une piste voix avec des silences, et écrit la timeline absolue.
Usage : python3 build_audio.py <sortie_prefix> <indices phrases séparés par des virgules | all> [extra.json]"""
import json, sys, wave

prefix, sel = sys.argv[1], sys.argv[2]
import os
tl = json.load(open(os.environ.get('TL', 'audio/timeline.json')))
if len(sys.argv) > 3:
    tl += json.load(open(sys.argv[3]))
idx = range(len(tl)) if sel == 'all' else [int(i) for i in sel.split(',')]
items = [tl[i] for i in idx]

LEAD, GAP, SCENE_GAP, TAIL = [float(x) for x in os.environ.get('GAPS', '0.5,0.32,0.7,1.2').split(',')]
out = wave.open(f'{prefix}.wav', 'wb')
w0 = wave.open(items[0]['file']); out.setparams(w0.getparams()); rate = w0.getframerate(); w0.close()
sil = lambda s: b'\x00\x00' * int(s * rate)
t, prev, res = LEAD, None, []
out.writeframes(sil(LEAD))
for it in items:
    if prev is not None:
        g = SCENE_GAP if it['scene'] != prev else GAP
        out.writeframes(sil(g)); t += g
    w = wave.open(it['file']); out.writeframes(w.readframes(w.getnframes())); w.close()
    res.append({**it, 'start': round(t, 3)}); t += it['dur']; prev = it['scene']
out.writeframes(sil(TAIL)); t += TAIL
out.close()
json.dump({'duration': round(t, 3), 'items': res}, open(f'{prefix}.json', 'w'), ensure_ascii=False, indent=1)
print(prefix, round(t, 1), 's')
