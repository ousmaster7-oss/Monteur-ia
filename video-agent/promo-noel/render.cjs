// Vidéos « Promo de Noël » Djolof Boutik : 1080x1920, 30 i/s, motion design dessiné dans Chromium.
// Usage : node render.cjs <variante> [--lancement]
//   annonce   : l'offre complète (-10 % dès 15 000 F, livraison offerte dès 30 000 F), 16 s
//   j4 j3 j2 j1 : compte à rebours avant le 21 décembre, 9 s
//   coffrets  : idées cadeaux (packs à plus de 15 000 F), 17 s
// --lancement : fin « Disponible dès maintenant » (à publier à partir du 21) au lieu de « dès le 21 décembre ».
// Les textes de l'offre sont dans OFFRE : les changer ici seulement.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, f)).toString('base64');

const OFFRE = {
  remise: '-10%', remiseSeuil: 'dès 15 000 F d’achat',
  livraison: 'dès 30 000 F d’achat', livraisonPrecision: process.env.LIVRAISON_PRECISION ?? 'à Dakar',
  debut: 'dès le 21 décembre', periode: process.env.PERIODE ?? '',
};
const variante = process.argv[2] || 'annonce', LANCEMENT = process.argv.includes('--lancement');
const DUREES = { annonce: 16, coffrets: 17, j4: 9, j3: 9, j2: 9, j1: 9 };
if (!DUREES[variante]) throw new Error('variante inconnue : ' + variante);
const DUR = DUREES[variante], FPS = 30;
const PRODUITS = [ // packs dont le prix seul dépasse 15 000 F (vérifié dans Shopify le 17/12)
  ['olay.png', 'Duo Olay Éclat & Anti-Taches'], ['cicaplast-duo.png', 'Duo Cicaplast La Roche-Posay'],
  ['anua-double.png', 'Double nettoyage Anua'], ['medicube-double.png', 'Double nettoyage Medicube'],
  ['effaclar-duo.png', 'Effaclar Duo La Roche-Posay'], ['anua-trio.png', 'Trio Anua Anti-Imperfections'],
];
const P = PRODUITS.map(([f, n]) => [img('produits/' + f), n]);
const LOGO = img('../marque/logo-transparent.png');

const TRUCK = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="M4 16h34v28H4z"/><path d="M38 26h12l10 10v8H38z"/><circle cx="16" cy="46" r="6" fill="#0A4025"/><circle cx="48" cy="46" r="6" fill="#0A4025"/></svg>`;
const GIFT = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="24" width="48" height="12" rx="2"/><path d="M12 36v22h40V36M32 24v34"/><path d="M32 24c-4-10-16-12-16-4 0 4 8 4 16 4zM32 24c4-10 16-12 16-4 0 4-8 4-16 4z"/></svg>`;
const FLAKE = `<svg viewBox="0 0 40 40" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M20 3v34M5 11.5l30 17M5 28.5l30-17M20 3l-4 4M20 3l4 4M20 37l-4-4M20 37l4-4"/></svg>`;

const html = `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:'Inter Display','Inter',sans-serif;color:#F2DED0}
body{background:#0A4025}
#bg{position:absolute;inset:0;background:radial-gradient(ellipse 80% 55% at 50% 38%,#1d6a3c 0,#0f4c2c 45%,#072f1a 100%)}
#rays{position:absolute;left:50%;top:38%;width:2600px;height:2600px;margin:-1300px 0 0 -1300px;
 background:repeating-conic-gradient(from 0deg,rgba(146,193,53,.07) 0 6deg,transparent 6deg 18deg);border-radius:50%;
 -webkit-mask:radial-gradient(circle,#000 0,transparent 60%)}
canvas{position:absolute;inset:0}
.sc{position:absolute;inset:0;opacity:0}
.c{position:absolute;left:0;right:0;text-align:center}
.brand{top:96px;font-size:34px;font-weight:700;letter-spacing:.38em;color:#92C135;text-transform:uppercase}
.brand:before,.brand:after{content:'';display:inline-block;width:70px;height:2px;background:#92C135;vertical-align:middle;margin:0 26px;opacity:.6}
.big{font-weight:900;line-height:.9;letter-spacing:-.02em;color:#fff}
.word{display:inline-block}
.pill{display:inline-block;background:#92C135;color:#0A4025;font-weight:800;border-radius:999px}
.ghost{display:inline-block;border:3px solid rgba(242,222,208,.55);border-radius:999px;font-weight:700;color:#F2DED0}
.flk{position:absolute;color:#F2DED0;opacity:.85}
.card{position:absolute;left:90px;right:90px;border-radius:48px;background:rgba(242,222,208,.08);border:2px solid rgba(242,222,208,.22);backdrop-filter:blur(6px)}
.prod{position:absolute;filter:drop-shadow(0 40px 50px rgba(0,0,0,.45))}
#end{background:#F2DED0;color:#0A4025}
#end .logo{position:absolute;left:50%;top:560px;width:660px;transform:translateX(-50%)}
.line{position:absolute;left:50%;width:120px;height:4px;margin-left:-60px;background:#6B9A2E;border-radius:4px}
</style>
<div id="bg"></div><div id="rays"></div><canvas id="snow" width="1080" height="1920"></canvas>
<div id="root"></div>`;

// ---------- scènes (code exécuté dans la page) ----------
function page(cfg) {
  const { V, DUR, O, P, LOGO, TRUCK, GIFT, FLAKE, LANC } = cfg;
  const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const root = document.getElementById('root');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3), eb = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const prog = (t, a, d) => clamp((t - a) / d);
  const S = {}; // scènes : [début, fin, élément]
  const scene = (id, a, b, inner, extra = '') => { const e = $(`<div class="sc" id="${id}" ${extra}>${inner}</div>`); root.appendChild(e); S[id] = [a, b, e]; return e; };
  const vis = (t, id, fi = .25, fo = .25) => { const [a, b, e] = S[id]; const o = Math.min(prog(t, a, fi), 1 - prog(t, b - fo, fo)); e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden'; return t - a; };
  const tr = (el, o, x, y, s = 1, r = 0) => { el.style.opacity = o; el.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`; };
  const words = (txt) => txt.split(' ').map(w => `<span class="word">${w}</span>`).join(' ');
  const stagger = (el, lt, a, step = .09, dy = 90) => el.querySelectorAll('.word').forEach((w, i) => { const p = eo((lt - a - i * step) / .5); tr(w, p, 0, (1 - p) * dy); });

  // flocons de neige (déterministes)
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flakes = Array.from({ length: 140 }, () => ({ x: rnd() * 1080, y: rnd() * 1920, r: .8 + rnd() * 4.2, v: 30 + rnd() * 70, w: rnd() * 6.28, a: .25 + rnd() * .6 }));
  const cv = document.getElementById('snow'), cx = cv.getContext('2d');
  const snow = t => { cx.clearRect(0, 0, 1080, 1920); for (const f of flakes) { const y = (f.y + t * f.v * (f.r / 3)) % 1960 - 20, x = f.x + Math.sin(t * .8 + f.w) * 22; cx.globalAlpha = f.a; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x, y, f.r, 0, 6.283); cx.fill(); } };

  // fin commune
  const endTxt = LANC ? ['Disponible dès maintenant', 'chez'] : ['Promo de Noël', O.debut];
  scene('end', DUR - 3.2, DUR + 1, `
    <img class="logo" src="${LOGO}">
    <div class="line" style="top:770px"></div>
    <div class="c" id="e1" style="top:830px;font-size:${LANC ? 66 : 84}px;font-weight:800">${endTxt[0]}</div>
    <div class="c" id="e2" style="top:${LANC ? 930 : 950}px;font-size:${LANC ? 54 : 58}px;font-weight:600;font-style:italic;color:#6B9A2E">${endTxt[1]}</div>
    <div class="c" id="e3" style="top:1060px"><span class="pill" style="font-size:58px;padding:26px 60px;background:#6B9A2E;color:#fff">djolofboutiksn.com</span></div>
    <div class="c" id="e4" style="top:1700px;font-size:30px;font-weight:600;color:#0A4025;opacity:.75">WhatsApp +221 76 144 23 02</div>`);
  const endAnim = t => { const lt = vis(t, 'end', .35, .01); const e = S.end[2];
    tr(e.querySelector('.logo'), eo(lt / .6), 0, (1 - eo(lt / .6)) * 40, .92 + .08 * eo(lt / .6)); e.querySelector('.logo').style.transform += ' translateX(-50%)';
    e.querySelector('.logo').style.transform = `translateX(-50%) translateY(${(1 - eo(lt / .6)) * 40}px) scale(${.92 + .08 * eo(lt / .6)})`;
    ['e1', 'e2', 'e3', 'e4'].forEach((id, i) => { const p = eo((lt - .25 - i * .14) / .5); tr(e.querySelector('#' + id), p, 0, (1 - p) * 50, id === 'e3' ? .85 + .15 * eb((lt - .5) / .6) : 1); }); };

  // bandeau marque en haut
  const top = $(`<div class="c brand">Djolof Boutik</div>`); root.appendChild(top);
  const flk = [[110, 260, 70, 0], [900, 340, 56, 1.2], [170, 1500, 48, 2.1], [930, 1430, 80, .6]].map(([x, y, s, ph]) => { const e = $(`<div class="flk" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px">${FLAKE}</div>`); root.appendChild(e); return [e, ph]; });

  const offerCards = (id, a, b) => scene(id, a, b, `
    <div class="card" id="${id}a" style="top:640px;height:300px;display:flex;align-items:center;padding:0 60px;gap:44px">
      <div style="font-size:170px;font-weight:900;color:#fff;letter-spacing:-.04em">${O.remise}</div>
      <div style="font-size:48px;font-weight:700;line-height:1.15">sur votre commande<br><span style="color:#92C135">${O.remiseSeuil}</span></div></div>
    <div class="card" id="${id}b" style="top:990px;height:300px;display:flex;align-items:center;padding:0 60px;gap:44px">
      <div style="width:170px;height:170px;color:#92C135;flex:none">${TRUCK}</div>
      <div style="font-size:48px;font-weight:700;line-height:1.15"><span style="font-size:60px;font-weight:900;color:#fff">Livraison offerte</span><br><span style="color:#92C135">${O.livraison}</span>${O.livraisonPrecision ? `<br><span style="font-size:38px;font-weight:600;opacity:.8">${O.livraisonPrecision}</span>` : ''}</div></div>`);
  const offerAnim = (t, id) => { const lt = vis(t, id); const e = S[id][2];
    [id + 'a', id + 'b'].forEach((k, i) => { const p = eb((lt - i * .28) / .6); tr(e.querySelector('#' + k), clamp(p), (1 - p) * (i ? 700 : -700), 0); }); };

  let anim;
  if (V === 'annonce') {
    scene('s1', 0, 2.9, `<div class="c big" id="t1" style="top:640px;font-size:230px">${words('PROMO')}</div>
      <div class="c big" id="t2" style="top:860px;font-size:150px;color:#92C135">${words('DE NOËL')}</div>
      <div class="c" id="t3" style="top:1100px"><span class="ghost" style="font-size:46px;padding:20px 48px">${O.debut}</span></div>`);
    scene('s2', 2.75, 6.6, `<div class="c" style="top:470px;font-size:54px;font-weight:700">Profitez de</div>
      <div class="c big" id="pc" style="top:560px;font-size:420px;color:#fff">${O.remise}</div>
      <div class="c" id="ps" style="top:1060px;font-size:60px;font-weight:700">sur votre commande</div>
      <div class="c" id="pt" style="top:1160px"><span class="pill" style="font-size:58px;padding:22px 56px">${O.remiseSeuil}</span></div>`);
    scene('s3', 6.45, 10.4, `<div class="c" id="tk" style="top:460px"><div style="display:inline-block;width:300px;height:300px;color:#92C135">${TRUCK}</div></div>
      <div class="c big" id="l1" style="top:820px;font-size:132px">${words('LIVRAISON')}</div>
      <div class="c big" id="l2" style="top:960px;font-size:150px;color:#92C135">${words('OFFERTE')}</div>
      <div class="c" id="l3" style="top:1170px"><span class="pill" style="font-size:58px;padding:22px 56px">${O.livraison}</span></div>
      ${O.livraisonPrecision ? `<div class="c" id="l4" style="top:1300px;font-size:44px;font-weight:600;opacity:.85">${O.livraisonPrecision}</div>` : '<i id="l4"></i>'}`);
    scene('s4', 10.25, 13.2, P.slice(0, 5).map(([src], i) => `<img class="prod" id="p${i}" src="${src}">`).join('') +
      `<div class="c big" id="g1" style="top:400px;font-size:96px">${words('Vos soins préférés')}</div>
       <div class="c" id="g2" style="top:1430px"><span class="ghost" style="font-size:50px;padding:22px 52px">${O.periode || O.debut}</span></div>`);
    anim = t => {
      let lt = vis(t, 's1', .01); stagger(S.s1[2].querySelector('#t1'), lt, .1, .1, 160); stagger(S.s1[2].querySelector('#t2'), lt, .45, .12, 160);
      { const p = eo((lt - 1.0) / .5); tr(S.s1[2].querySelector('#t3'), p, 0, (1 - p) * 40); }
      lt = vis(t, 's2'); { const e = S.s2[2], p = eb((lt - .1) / .7); tr(e.querySelector('#pc'), clamp(p * 1.5), 0, 0, .4 + .6 * p + .03 * Math.sin(lt * 4)); const q = eo((lt - .6) / .5); tr(e.querySelector('#ps'), q, 0, (1 - q) * 40); const r = eb((lt - .85) / .6); tr(e.querySelector('#pt'), clamp(r), 0, 0, .7 + .3 * r); }
      lt = vis(t, 's3'); { const e = S.s3[2], p = eo((lt - .05) / .8); tr(e.querySelector('#tk'), p, (1 - p) * -900, 0); stagger(e.querySelector('#l1'), lt, .35, .1, 120); stagger(e.querySelector('#l2'), lt, .55, .1, 120); const r = eb((lt - .95) / .6); tr(e.querySelector('#l3'), clamp(r), 0, 0, .7 + .3 * r); const q = eo((lt - 1.2) / .5); tr(e.querySelector('#l4'), q, 0, (1 - q) * 30); }
      lt = vis(t, 's4'); { const e = S.s4[2]; stagger(e.querySelector('#g1'), lt, .05, .1, 80);
        const pos = [[60, 760, 330, -8], [740, 760, 300, 8], [230, 700, 330, -3], [540, 690, 330, 4], [395, 800, 300, 0]];
        pos.forEach(([x, y, h, r], i) => { const im = e.querySelector('#p' + i); im.style.height = h * 1.6 + 'px'; im.style.left = x + 'px'; im.style.top = y + 'px'; const p = eb((lt - .1 - i * .09) / .7); tr(im, clamp(p * 1.4), 0, (1 - p) * 500 + Math.sin(lt * 1.6 + i) * 8, .9 + .1 * p, r); });
        const q = eo((lt - .9) / .5); tr(e.querySelector('#g2'), q, 0, (1 - q) * 40); }
      endAnim(t);
    };
  } else if (V === 'coffrets') {
    scene('s1', 0, 3.1, `<div class="c" id="gi" style="top:470px"><div style="display:inline-block;width:260px;height:260px;color:#92C135">${GIFT}</div></div>
      <div class="c big" id="h1" style="top:800px;font-size:124px">${words('Idées cadeaux')}</div>
      <div class="c big" id="h2" style="top:930px;font-size:124px;color:#92C135">${words('de Noël')}</div>
      <div class="c" id="h3" style="top:1130px;font-size:52px;font-weight:600">Un seul coffret suffit pour avoir</div>
      <div class="c" id="h4" style="top:1215px"><span class="pill" style="font-size:60px;padding:20px 54px">${O.remise} sur la commande</span></div>`);
    const per = 2.0, t0 = 2.95;
    P.slice(0, 5).forEach(([src, name], i) => scene('p' + i, t0 + i * per, t0 + (i + 1) * per + .15, `
      <img class="prod" id="im" src="${src}" style="left:50%;top:430px;height:860px;transform-origin:50% 100%">
      <div class="c" id="nm" style="top:1360px;font-size:56px;font-weight:800;color:#fff;padding:0 80px">${name}</div>
      <div class="c" id="bd" style="top:1470px"><span class="ghost" style="font-size:40px;padding:16px 40px">${O.remise} dès 15 000 F</span></div>`));
    const tEnd = t0 + 5 * per;
    offerCards('of', tEnd, DUR - 3.05);
    anim = t => {
      let lt = vis(t, 's1', .01); { const e = S.s1[2], p = eb(lt / .7); tr(e.querySelector('#gi'), clamp(p), 0, 0, .3 + .7 * p, (1 - p) * -30); stagger(e.querySelector('#h1'), lt, .3, .1, 120); stagger(e.querySelector('#h2'), lt, .5, .1, 120);
        const q = eo((lt - 1.1) / .5); tr(e.querySelector('#h3'), q, 0, (1 - q) * 40); const r = eb((lt - 1.35) / .6); tr(e.querySelector('#h4'), clamp(r), 0, 0, .7 + .3 * r); }
      P.slice(0, 5).forEach((_, i) => { const id = 'p' + i; const lt = vis(t, id, .18, .18); if (lt < -.5 || lt > per + 1) return; const e = S[id][2];
        const im = e.querySelector('#im'), p = eb(lt / .55), dir = i % 2 ? 1 : -1;
        im.style.opacity = clamp(p * 1.5); im.style.transform = `translateX(-50%) translateX(${(1 - p) * dir * 600}px) scale(${.96 + .06 * (lt / per)}) rotate(${(1 - p) * dir * 10}deg)`;
        const q = eo((lt - .2) / .45); tr(e.querySelector('#nm'), q, 0, (1 - q) * 40); const r = eo((lt - .35) / .45); tr(e.querySelector('#bd'), r, 0, (1 - r) * 30); });
      offerAnim(t, 'of'); endAnim(t);
    };
  } else { // compte à rebours j4..j1
    const n = V.slice(1);
    scene('s1', 0, 3.5, `<div class="c" id="k0" style="top:520px;font-size:56px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Plus que</div>
      <div class="c big" id="k1" style="top:600px;font-size:560px;color:#fff;letter-spacing:-.05em">${n === '1' ? 'J-1' : 'J-' + n}</div>
      <div class="c" id="k2" style="top:1150px;font-size:64px;font-weight:800">avant la <span style="color:#92C135">Promo de Noël</span></div>
      <div class="c" id="k3" style="top:1270px"><span class="ghost" style="font-size:46px;padding:18px 46px">${O.debut}</span></div>`);
    offerCards('of', 3.35, DUR - 3.05);
    anim = t => {
      const lt = vis(t, 's1', .01); { const e = S.s1[2]; const q = eo(lt / .4); tr(e.querySelector('#k0'), q, 0, (1 - q) * 30);
        const p = eb((lt - .15) / .7); tr(e.querySelector('#k1'), clamp(p * 1.4), 0, 0, 1.6 - .6 * p + .02 * Math.sin(lt * 5));
        const r = eo((lt - .7) / .5); tr(e.querySelector('#k2'), r, 0, (1 - r) * 40); const s = eo((lt - 1.0) / .5); tr(e.querySelector('#k3'), s, 0, (1 - s) * 30); }
      offerAnim(t, 'of'); endAnim(t);
    };
  }
  window.frame = t => {
    snow(t); document.getElementById('rays').style.transform = `rotate(${t * 6}deg)`;
    const endOn = t > DUR - 3.2; top.style.opacity = endOn ? 1 - clamp((t - (DUR - 3.2)) / .3) : clamp(t / .4);
    flk.forEach(([e, ph]) => { e.style.transform = `rotate(${t * 25 + ph * 60}deg) scale(${1 + .08 * Math.sin(t * 2 + ph)})`; e.style.opacity = endOn ? 0 : .5 + .3 * Math.sin(t + ph); });
    anim(t);
  };
}

(async () => {
  const out = path.join(DIR, 'out'), tag = variante + (LANCEMENT ? '-lancement' : '');
  fs.mkdirSync(out, { recursive: true });
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => { (0, eval)('(' + fn + ')')(cfg); }, [page.toString(), { V: variante, DUR, O: OFFRE, P, LOGO, TRUCK, GIFT, FLAKE, LANC: LANCEMENT }]);
  await p.waitForTimeout(400);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS);
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  const music = path.join(DIR, 'audio/fetes.wav');
  const args = ['-v', 'error', '-y', '-i', video, '-i', music, '-filter_complex', `[1:a]atrim=0:${DUR},afade=t=out:st=${DUR - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final];
  await new Promise((ok, ko) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()));
  fs.unlinkSync(video);
  console.log('ok', final);
})();
