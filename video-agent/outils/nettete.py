"""Agrandit des images x4 en gardant la vraie texture (modèle libre Real-ESRGAN general-x4v3, licence BSD), puis mélange avec l'original.
Usage : python3 -I nettete.py modele.pth modele-wdn.pth sortie/ LARGEUR MELANGE x0,y0,x1,y1 image1.png image2.png ...
  x0,y0,x1,y1 : zone visible à l'écran (0 à 1) ; le reste est agrandi simplement, pour gagner du temps.
  MELANGE : part de l'image IA (0 à 1). Garder 0,6 à 0,8 : au-delà, la peau devient lisse et fausse.
Modèles : github.com/xinntao/Real-ESRGAN, version v0.2.5.0 (realesr-general-x4v3.pth et realesr-general-wdn-x4v3.pth)."""
import sys, os, zipfile, pickle, collections, numpy as np, onnx, onnxruntime as ort
from onnx import helper as h, numpy_helper as nh, TensorProto as T
from PIL import Image, ImageFilter

def poids(p):
    z = zipfile.ZipFile(p); base = next(n for n in z.namelist() if n.endswith('data.pkl'))[:-8]
    class U(pickle.Unpickler):  # n'accepte que des tableaux de nombres
        def find_class(self, m, n):
            if (m, n) == ('collections', 'OrderedDict'): return collections.OrderedDict
            if n == '_rebuild_tensor_v2': return lambda s, off, size, stride, *a: s[off:off + int(np.prod(size))].reshape(size)
            if n == '_rebuild_parameter': return lambda d, *a: d
            if n == 'FloatStorage': return np.float32
            raise pickle.UnpicklingError(f'{m}.{n}')
        def persistent_load(self, i): return np.frombuffer(z.read(base + 'data/' + i[2]), i[1])
    d = U(z.open(base + 'data.pkl')).load(); return d.get('params', d)

def session(g, w, force=.35):
    a, b = poids(g), poids(w); P = {k: force * a[k] + (1 - force) * b[k] for k in a}
    n = max(int(k.split('.')[1]) for k in P); nodes, init, x = [], [], 'x'
    for i in range(n + 1):
        k = f'body.{i}.'
        if k + 'bias' in P:
            init += [nh.from_array(P[k + 'weight'].astype('f4'), k + 'w'), nh.from_array(P[k + 'bias'].astype('f4'), k + 'b')]
            nodes.append(h.make_node('Conv', [x, k + 'w', k + 'b'], [f'y{i}'], pads=[1, 1, 1, 1]))
        else:
            init.append(nh.from_array(P[k + 'weight'].astype('f4').reshape(-1, 1, 1), k + 'w')); nodes.append(h.make_node('PRelu', [x, k + 'w'], [f'y{i}']))
        x = f'y{i}'
    init.append(nh.from_array(np.array([1, 1, 4, 4], 'f4'), 's'))
    nodes += [h.make_node('DepthToSpace', [x], ['d'], blocksize=4, mode='CRD'), h.make_node('Resize', ['x', '', 's'], ['u'], mode='nearest', coordinate_transformation_mode='asymmetric', nearest_mode='floor'), h.make_node('Add', ['d', 'u'], ['o'])]
    G = h.make_graph(nodes, 'g', [h.make_tensor_value_info('x', T.FLOAT, [1, 3, None, None])], [h.make_tensor_value_info('o', T.FLOAT, [1, 3, None, None])], init)
    m = h.make_model(G, opset_imports=[h.make_opsetid('', 17)]); m.ir_version = 8
    return ort.InferenceSession(m.SerializeToString(), providers=['CPUExecutionProvider'])

if __name__ == '__main__':
    g, w, out, L, mel = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), float(sys.argv[5]); S = session(g, w); os.makedirs(out, exist_ok=True)
    B = [float(v) for v in sys.argv[6].split(',')]
    for f in sys.argv[7:]:
        q = os.path.join(out, os.path.splitext(os.path.basename(f))[0] + '.jpg')
        if os.path.exists(q): continue
        im = Image.open(f).convert('RGB'); W, H = im.size; k = L / W; size = (L, round(H * k))
        b = [int(B[0] * W), int(B[1] * H), min(W, int(B[2] * W) + 1), min(H, int(B[3] * H) + 1)]; z = im.crop(b)
        y = S.run(None, {'x': np.asarray(z, 'f4').transpose(2, 0, 1)[None] / 255})[0][0].transpose(1, 2, 0).clip(0, 1)
        d = [round(v * k) for v in b]; ds = (d[2] - d[0], d[3] - d[1]); g = im.resize(size, Image.LANCZOS)
        o = np.asarray(g.crop(d), 'f4'); fl = np.asarray(g.crop(d).filter(ImageFilter.GaussianBlur(L / 430)), 'f4'); ia = np.asarray(Image.fromarray((y * 255).round().astype('u1')).resize(ds, Image.LANCZOS), 'f4')
        r = mel * ia + (1 - mel) * o + .55 * (o - fl)  # les détails de la vraie image (taches, pores) sont remis par-dessus
        g.paste(Image.fromarray(r.round().clip(0, 255).astype('u1')), d[:2]); g.save(q + '.tmp', 'JPEG', quality=93, subsampling=0); os.replace(q + '.tmp', q)
