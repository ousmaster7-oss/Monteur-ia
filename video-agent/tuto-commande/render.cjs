// Tutoriel « Comment commander sur djolofboutiksn.com » : 1080x1920, 25 i/s.
// Dessine chaque image dans Chromium (HTML animé par t) et l'envoie à ffmpeg.
// Usage : node render.cjs [voix.mp3]   (sans voix : aperçu muet avec musique)
// Les temps suivent la prise de voix ElevenLabs « Camille » A (42,6 s).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname, S = f => 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, 'screens', f)).toString('base64');
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, '../marque/logo-transparent.png')).toString('base64');
const box = f => JSON.parse(fs.readFileSync(path.join(DIR, 'screens', f + '.json'), 'utf8'));
const FPS = 25, DUR = 43.6, VOICE = process.argv[2];
const MUSIC = path.join(DIR, '../../.claude/skills/short-editing/assets/music/bali.mp3');

// écrans du téléphone : [début, fin, image, zoom {from, to, cx, cy} en px CSS du site (390x844)]
const screens = [
  [0.0, 6.84, '01-accueil.png', { from: 1, to: 1.06, cx: 195, cy: 300 }],
  [6.84, 8.3, '02-produit-haut.png', { from: 1, to: 1.04, cx: 195, cy: 300 }],
  [8.3, 10.6, '03-produit-bouton.png', { from: 1, to: 1.12, cx: 258, cy: 212 }],
  [10.6, 13.72, '04-panier.png', { from: 1, to: 1.1, cx: 214, cy: 420 }],
  [13.72, 22.36, '06-checkout-rempli.png', { from: 1, to: 1.08, cx: 150, cy: 470 }],
  [22.36, 24.6, '07-zones.png', { from: 1, to: 1.06, cx: 195, cy: 250 }],
  [24.6, 32.36, '08-paiement.png', { from: 1, to: 1.14, cx: 195, cy: 470 }],
  [32.36, 35.4, '09-confirmer.png', { from: 1, to: 1.1, cx: 195, cy: 547 }],
  [35.4, DUR, '09-confirmer.png', { from: 1.1, to: 1.1, cx: 195, cy: 547 }],
];
// appuis : [instant du tap, boîte]
const taps = [[9.6, box('03-produit-bouton')], [13.0, box('04-panier')], [33.5, box('09-confirmer')]];
const highlights = [[18.2, 22.3, box('06-tel')]];
const steps = [
  [4.4, 6.84, '1', 'Allez sur le site'], [6.84, 10.6, '2', 'Ajoutez au panier'], [10.6, 13.72, '3', 'Appuyez sur Commander'],
  [13.72, 22.36, '4', 'Vos informations'], [22.36, 24.6, '5', 'Zone de livraison'], [24.6, 32.36, '6', 'Le paiement'],
  [32.36, 35.4, '7', 'Confirmez !'],
];
const caps = [
  [0.36, 1.6, 'Commander sur Djolof Boutik'], [1.68, 3.4, 'ça prend moins de 2 minutes'], [3.41, 4.4, 'Je vous montre !'],
  [4.43, 6.8, 'Allez sur djolofboutiksn.com'], [6.84, 8.1, 'Choisissez votre produit'], [8.16, 10.56, 'puis « Ajouter au panier »'],
  [10.64, 11.95, 'Votre panier s’ouvre'], [12.0, 13.7, 'appuyez sur « Commander »'], [13.76, 15.88, 'Votre prénom, votre nom'],
  [15.92, 17.86, 'votre quartier + un point de repère'], [17.88, 19.45, 'et votre numéro de téléphone'],
  [19.48, 22.36, 'Le livreur vous appelle avant de passer 📞'], [22.4, 24.6, 'Choisissez votre zone de livraison'],
  [24.64, 26.8, 'À Dakar : paiement à la livraison'], [26.85, 29.7, 'Espèces, Wave ou Orange Money'],
  [29.72, 32.36, 'Régions : paiement avant l’envoi'], [32.4, 34.66, 'Appuyez sur « Confirmer ma commande »'],
  [34.68, 35.45, 'et c’est tout ! ✅'], [35.52, 37.7, 'Besoin d’aide ? Écrivez-nous sur WhatsApp'],
  [37.76, 39.22, 'on passe la commande avec vous'], [39.24, 42.8, 'Vos soins préférés, livrés chez vous'],
];

const PW = 660, PH = Math.round(PW * 1992 / 1170), K = PW / 390; // captures iPhone 13 : 390x664 CSS, 1170x1992 px // écran du téléphone, échelle CSS site -> écran
const html = `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:'Inter Display','Inter',sans-serif}
body{background:radial-gradient(circle at 15% 10%,#e4efcf 0,transparent 45%),radial-gradient(circle at 90% 85%,#f2ded0 0,transparent 45%),#F6F8F1}
#logo{position:absolute;top:70px;left:50%;width:330px;transform:translateX(-50%)}
#intro{position:absolute;top:190px;left:0;right:0;text-align:center}
#intro .a{font-size:88px;font-weight:800;color:#0A4025;line-height:1}
#intro .b{font-size:46px;font-weight:600;color:#6B9A2E;margin-top:16px}
#step{position:absolute;top:200px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:22px}
#step .n{width:84px;height:84px;border-radius:50%;background:#6B9A2E;color:#fff;font-size:50px;font-weight:800;display:flex;align-items:center;justify-content:center}
#step .t{font-size:62px;font-weight:800;color:#0A4025}
#phone{position:absolute;left:${(1080 - PW - 32) / 2}px;top:350px;width:${PW + 32}px;height:${PH + 32}px;border-radius:74px;background:#111;padding:16px;box-shadow:0 40px 90px rgba(10,64,37,.25)}
#screen{position:relative;width:${PW}px;height:${PH}px;border-radius:58px;overflow:hidden;background:#fff}
#screen img.s{position:absolute;left:0;top:0;width:${PW}px;height:${PH}px;transform-origin:0 0}
.hl{position:absolute;z-index:5;border:6px solid #92C135;border-radius:18px;box-shadow:0 0 0 9999px rgba(0,0,0,.28)}
.ring{position:absolute;z-index:6;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:8px solid #92C135;background:rgba(146,193,53,.25)}
.dot{position:absolute;z-index:7;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(255,255,255,.85);border:4px solid #0A4025}
#cap{position:absolute;left:60px;right:60px;top:1400px;z-index:9;text-align:center}
#cap span{display:inline-block;background:rgba(10,64,37,.92);color:#fff;font-size:50px;font-weight:700;line-height:1.18;padding:20px 34px;border-radius:26px;max-width:960px}
#wa{position:absolute;z-index:8;left:70px;right:70px;top:640px;background:#fff;border-radius:44px;padding:60px 50px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.18)}
#wa .i{width:150px;height:150px;border-radius:50%;background:#25D366;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:84px}
#wa .h{font-size:64px;font-weight:800;color:#0A4025;margin-top:34px}
#wa .num{display:inline-block;white-space:nowrap;margin-top:26px;font-size:46px;font-weight:800;color:#fff;background:#25D366;padding:18px 40px;border-radius:999px}
#wa .s{font-size:38px;color:#555;margin-top:24px}
#end{position:absolute;inset:0;z-index:10;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}
#end img{width:860px}#end .l{width:160px;height:5px;background:#92C135;border-radius:5px;margin:60px 0 54px}
#end .p{font-size:62px;font-weight:700;color:#0A4025}
#end .u{margin-top:40px;font-size:54px;font-weight:700;color:#fff;background:#6B9A2E;padding:26px 56px;border-radius:999px}
#end .z{margin-top:34px;font-size:38px;color:#555}
</style>
<img id="logo" src="${LOGO}">
<div id="intro"><div class="a">Comment commander ?</div><div class="b">sur djolofboutiksn.com</div></div>
<div id="step"><div class="n"></div><div class="t"></div></div>
<div id="phone"><div id="screen">
${[...new Set(screens.map(s => s[2]))].map(f => `<img class="s" data-f="${f}" src="${S(f)}">`).join('')}
<div class="hl" id="hl"></div><div class="ring" id="ring"></div><div class="dot" id="dot"></div>
</div></div>
<div id="cap"><span></span></div>
<div id="wa"><div class="i">💬</div><div class="h">Besoin d’aide ?</div><div class="num">WhatsApp +221 76 144 23 02</div><div class="s">On passe la commande avec vous</div></div>
<div id="end"><img src="${LOGO}"><div class="l"></div><div class="p">Commandez dès maintenant</div><div class="u">djolofboutiksn.com</div><div class="z">Paiement à la livraison à Dakar</div></div>`;

const frame = (t, D) => { // exécuté dans la page
  const { screens, taps, highlights, steps, caps, K, DUR } = D;
  const cl = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x), $ = id => document.getElementById(id);
  const win = (a, b, f = .25) => cl((t - a) / f) * cl((b - t) / f);
  // téléphone : entrée par le bas, sortie pendant WhatsApp et la fin
  const enter = ease(cl((t - .2) / .7)), away = ease(cl((t - 35.4) / .5));
  $('phone').style.transform = `translateY(${(1 - enter) * 700 + away * 120}px) scale(${1 - away * .08})`;
  $('phone').style.opacity = 1 - away * .75; $('phone').style.filter = `blur(${away * 6}px)`;
  // écrans + zoom lent
  for (const im of document.querySelectorAll('img.s')) { im.style.opacity = 0; im.style.zIndex = 0; }
  const place = (k, top) => { // affiche l'écran k ; top = au-dessus, avec fondu d'entrée
    const [a, b, f, z] = screens[k], im = document.querySelector(`img.s[data-f="${f}"]`);
    const p = ease(cl((t - a) / (b - a))), s = z.from + (z.to - z.from) * p, cx = z.cx * K, cy = z.cy * K;
    im.style.transform = `translate(${cx - cx * s}px,${cy - cy * s}px) scale(${s})`;
    im.style.opacity = top && k > 0 ? cl((t - a) / .25) : 1; im.style.zIndex = top ? 2 : 1;
    return { s, cx, cy };
  };
  const k = Math.max(0, screens.findIndex(s => t >= s[0] && t < s[1]));
  if (k > 0 && t - screens[k][0] < .25 && screens[k - 1][2] !== screens[k][2]) place(k - 1, false);
  D.cur = place(k, true);
  const map = (x, y) => { const { s, cx, cy } = D.cur; return [cx + (x * K - cx) * s, cy + (y * K - cy) * s]; };
  // surlignage + appui
  let hl = null;
  for (const [tt, b] of taps) if (t > tt - 1.0 && t < tt + .5) hl = [b, win(tt - 1.0, tt + .5, .2)];
  for (const [a, e, b] of highlights) if (t > a && t < e) hl = [b, win(a, e, .25)];
  const H = $('hl'); H.style.opacity = hl ? hl[1] : 0;
  if (hl) { const b = hl[0], [x0, y0] = map(b.x - 6, b.y - 6), [x1, y1] = map(b.x + b.width + 6, b.y + b.height + 6); Object.assign(H.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); }
  const R = $('ring'), Dt = $('dot'); R.style.opacity = 0; Dt.style.opacity = 0;
  for (const [tt, b] of taps) {
    const [x, y] = map(b.x + b.width / 2, b.y + b.height / 2);
    if (t > tt - .5 && t < tt + .1) { Dt.style.opacity = cl((t - tt + .5) / .2); Dt.style.left = x + 'px'; Dt.style.top = y + 'px'; Dt.style.transform = `scale(${t > tt - .08 ? .8 : 1})`; }
    if (t >= tt && t < tt + .6) { const p = (t - tt) / .6; R.style.opacity = 1 - p; R.style.left = x + 'px'; R.style.top = y + 'px'; R.style.transform = `scale(${.5 + p * 1.3})`; }
  }
  // titres
  const io = win(-1, 4.4, .3); $('intro').style.opacity = io; $('intro').style.transform = `translateY(${(1 - io) * -20}px)`;
  const st = steps.find(s => t >= s[0] && t < s[1]), so = st ? win(st[0], st[1], .2) : 0;
  $('step').style.opacity = so; if (st) { $('step').querySelector('.n').textContent = st[2]; $('step').querySelector('.t').textContent = st[3]; $('step').style.transform = `translateY(${(1 - cl((t - st[0]) / .25)) * 24}px)`; }
  $('logo').style.opacity = 1 - cl((t - 39) / .3);
  // sous-titres
  const c = caps.find(c => t >= c[0] && t < c[1] + .05), sp = $('cap').querySelector('span');
  $('cap').style.opacity = c && t < 39.2 ? cl((t - c[0]) / .12) : 0; if (c) sp.textContent = c[2];
  $('cap').style.top = (t > 35.4 ? 1430 : 1400) + 'px';
  // WhatsApp, puis fin
  const w = win(35.45, 39.2, .3); $('wa').style.opacity = w; $('wa').style.transform = `translateY(${(1 - cl((t - 35.45) / .35)) * 60}px) scale(${.96 + .04 * cl((t - 35.45) / .35)})`;
  const e = cl((t - 39.2) / .4); $('end').style.opacity = e; $('end').style.transform = `scale(${1.04 - .04 * ease(cl((t - 39.2) / 4))})`;
};

(async () => {
  fs.mkdirSync(path.join(DIR, 'out'), { recursive: true });
  const video = path.join(DIR, 'out', '.video.mp4');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const D = { screens, taps, highlights, steps, caps, K, DUR };
  const N = Math.round(DUR * FPS);
  for (let i = 0; i < N; i++) {
    await p.evaluate(([fn, t, D]) => { (0, eval)('(' + fn + ')')(t, D); }, [frame.toString(), i / FPS, D]);
    const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 100 === 0) process.stdout.write(`${i}/${N} `);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  // son : voix (si fournie) + musique douce, -14 LUFS
  const out = path.join(DIR, 'out', VOICE ? 'djolof-boutik-comment-commander.mp4' : 'djolof-boutik-comment-commander-apercu-muet.mp4');
  const args = ['-v', 'error', '-y', '-i', video, '-stream_loop', '-1', '-i', MUSIC];
  let fc;
  if (VOICE) { args.push('-i', VOICE); fc = `[1:a]volume=0.13,afade=t=in:d=0.8,afade=t=out:st=${DUR - 1.2}:d=1.2[m];[2:a]adelay=0|0,apad[v];[v][m]amix=inputs=2:duration=shortest:normalize=0,atrim=0:${DUR},loudnorm=I=-14:TP=-1.5:LRA=11[a]`; }
  else fc = `[1:a]volume=0.5,atrim=0:${DUR},afade=t=in:d=0.8,afade=t=out:st=${DUR - 1.2}:d=1.2,loudnorm=I=-16:TP=-1.5[a]`;
  args.push('-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(DUR), '-movflags', '+faststart', out);
  await new Promise((ok, ko) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()));
  console.log('\n' + out);
})();
