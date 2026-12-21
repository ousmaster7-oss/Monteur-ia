// Promo de Noël v3 : remontage de la vidéo du propriétaire (21/12). 1080x1920, 30 i/s, 19,5 s.
// Gardés à l'identique : la voix off, les prix, le code, les dates, le logo (extrait de sa vidéo), les images.
// Accroche « -10 % avec le code DJO10 » dès la 1re image ; textes calés sur les mots de la voix, chacun ≥ 1,5 s ;
// passage images → fond blanc par glissement de 0,3 s, jamais d'écran blanc vide ; whoosh à chaque transition,
// pop sur chaque chiffre ; musique de fête douce à -18 dB sous la voix ; fin fixe ≥ 2 s.
// Couleurs : blanc, corail #E5604A, vert #1E5A3A. Poppins. Pas d'émoji, pas d'icône.
// Usage : node noel-v3.cjs   (FRAMES=1,2 SNAP=dossier : captures ; CHECK=1 : zone sûre et chevauchements)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname, SRC = path.join(DIR, 'v3src');
const FPS = 30, DUR = 19.5, NIMG = fs.readdirSync(path.join(SRC, 'frames')).length;
const CO = '#E5604A', VE = '#1E5A3A';
// repères (secondes), mesurés sur la voix
const K = { cut1: 2.57, cut2: 3.13, w: 5.60, ab: 10.40, bc: 14.60, still: 17.30,
  n15: 6.54, red: 8.56, n10: 9.26, n30: 10.46, n12: 12.16, liv: 13.08, livSub: 13.45, code: 15.50, url: 16.66 };
const EV = [
  [0.05, 'pop', .5], [K.cut1 - .06, 'whoosh', .45], [K.cut2 - .06, 'whoosh', .45], [K.cut2 + .05, 'pop', .45],
  [K.w - .08, 'whoosh', .6], [K.n15, 'pop', .7], [K.red, 'pop', .6], [K.n10, 'pop', .5],
  [K.ab - .08, 'whoosh', .6], [K.n30, 'pop', .7], [K.n12, 'pop', .7], [K.liv, 'pop', .6],
  [K.bc - .08, 'whoosh', .6], [K.code, 'pop', .7], [K.url, 'pop', .6], [K.still, 'scintille', .35],
];
const F = w => `../fonts/poppins-latin-${w}-normal.woff2`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:500;src:url(${F(500)})}@font-face{font-family:P;font-weight:600;src:url(${F(600)})}
@font-face{font-family:P;font-weight:700;src:url(${F(700)})}@font-face{font-family:P;font-weight:800;src:url(${F(800)})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#fff;font-family:P,sans-serif}
.sc{position:absolute;inset:0;overflow:hidden}
.t{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1}
.cap{font:700 44px/1 P;letter-spacing:7px;color:${VE}}
.sh{color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.45),0 1px 2px rgba(0,0,0,.35)}
.pill{display:inline-block;background:${CO};color:#fff;border-radius:999px;line-height:1}
#img{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover;transform-origin:540px 760px}
#vig{position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 45%,rgba(0,0,0,.28) 100%)}
.wh{background:#fff}
.logo{position:absolute;left:50%;transform:translateX(-50%)}
.n{font:800 1px/1 P;color:${CO};letter-spacing:-3px}
.sep{position:absolute;left:470px;width:140px;height:6px;border-radius:3px;background:${CO};opacity:.35}
</style></head><body>
<div id="I" class="sc"><img id="img"><div id="vig"></div>
 <div class="t" id="hook1" style="top:1010px;font:800 230px/1 P;color:${CO};letter-spacing:-6px;-webkit-text-stroke:8px #fff;paint-order:stroke fill;text-shadow:0 0 2px rgba(0,0,0,.35),0 8px 0 rgba(90,20,10,.35),0 14px 44px rgba(0,0,0,.6)">-10 %</div>
 <div class="t sh" id="hook2" style="top:1262px;font:700 62px/1 P">avec le code <span class="pill" style="font:800 62px/1 P;padding:12px 28px 10px;text-shadow:none;letter-spacing:2px">DJO10</span></div>
 <div class="t" id="dates" style="top:330px"><span class="pill" style="font:700 56px/1 P;padding:20px 40px 16px;box-shadow:0 10px 28px rgba(0,0,0,.25)">Du 21 au 27 décembre</span></div>
</div>
<div id="A" class="sc wh"><img class="logo" src="logo-noel-video.png" style="top:270px;width:540px">
 <div class="t cap" id="a1" style="top:560px">À PARTIR DE</div>
 <div class="t n" id="a2" style="top:625px;font-size:176px">15 000 F</div>
 <div class="t" id="a3" style="top:818px;font:600 52px/1 P;color:${VE}">d'achat</div>
 <div class="sep" style="top:912px"></div>
 <div class="t n" id="a4" style="top:960px;font-size:200px">-10 %</div>
 <div class="t" id="a5" style="top:1176px;font:700 56px/1 P;color:${VE}">de réduction</div>
 <div class="t" id="a6" style="top:1262px;font:600 48px/1 P;color:${VE}">avec le code <span class="pill" style="font:800 48px/1 P;padding:10px 24px 8px;letter-spacing:2px">DJO10</span></div>
</div>
<div id="B" class="sc wh"><img class="logo" src="logo-noel-video.png" style="top:270px;width:540px">
 <div class="t cap" id="b1" style="top:540px">ET À PARTIR DE</div>
 <div class="t n" id="b2" style="top:600px;font-size:160px;color:${VE}">30 000 F</div>
 <div class="t" id="b3" style="top:778px;font:600 50px/1 P;color:${VE}">d'achat</div>
 <div class="sep" style="top:866px"></div>
 <div class="t" id="b4" style="top:906px;font:600 46px/1 P;color:${VE}">Votre commande en moins de</div>
 <div class="t" id="b5" style="top:972px;font:800 120px/1 P;color:${CO};letter-spacing:-2px">12 h <span style="font:700 56px/1 P;color:${VE};letter-spacing:0">à Dakar</span></div>
 <div class="t" id="b6" style="top:1140px"><span class="pill" style="font:800 60px/1 P;padding:22px 40px 18px;letter-spacing:1px">LIVRAISON GRATUITE</span></div>
 <div class="t" id="b7" style="top:1282px;font:600 42px/1 P;color:${VE}">Vous ne payez rien à la livraison</div>
</div>
<div id="C" class="sc wh"><img class="logo" id="clogo" src="logo-noel-video.png" style="top:380px;width:720px">
 <div class="t" id="c1" style="top:700px;font:700 50px/1 P;letter-spacing:8px;color:${CO}">PROMO DE NOËL</div>
 <div class="t" id="c2" style="top:800px;font:700 64px/1 P;color:${VE}">Code <span class="pill" style="font:800 64px/1 P;padding:14px 34px 12px;letter-spacing:2px">DJO10</span></div>
 <div class="t" id="c3" style="top:950px;font:700 64px/1 P;color:${VE}">du 21 au 27 décembre</div>
 <div class="t" id="c4" style="top:1110px"><span class="pill" style="background:${VE};font:700 56px/1 P;padding:26px 50px 22px">djolofboutiksn.com</span></div>
</div>
</body></html>`;

function page(cfg) {
  const { K, NIMG } = cfg;
  const $ = id => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eb = (x, s = 2.2) => { x = clamp(x); const c = s + 1; return 1 + c * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
  // apparition : 'pop' (rebond) ou 'up' (glisse vers le haut) ; avant t0 l'élément est caché
  const show = (id, t, t0, kind = 'pop', d = .4) => { const e = $(id), x = (t - t0) / d;
    if (x < 0) { e.style.opacity = 0; return; }
    e.style.opacity = clamp(x * 3);
    e.style.transform = kind === 'pop' ? `scale(${.4 + .6 * eb(x)})` : kind === 'up' ? `translateY(${(1 - eo(x)) * 34}px)` : '';
  };
  // petit « battement » quand la voix prononce le chiffre déjà affiché
  const beat = (id, t, t0) => { const x = (t - t0) / .35; if (x > 0 && x < 1) $(id).style.transform = `scale(${1 + .12 * Math.sin(Math.PI * x)})`; };
  const IMG = $('img');
  window.frame = async t => {
    // --- partie images (0 → 5,9 s, puis glissement)
    const fi = Math.min(NIMG, Math.max(1, Math.round(t * 30) + 1));
    const inImg = t < K.w + .3;
    $('I').style.display = inImg ? 'block' : 'none';
    if (inImg) {
      const src = `frames/f${String(fi).padStart(4, '0')}.jpg`;
      if (IMG.getAttribute('src') !== src) { IMG.src = src; await IMG.decode(); }
      const c0 = t < K.cut1 ? 0 : t < K.cut2 ? K.cut1 : K.cut2, lt = t - c0;
      const punch = c0 > 0 ? (1 - eo(lt / .25)) * .08 : 0; // petit zoom d'entrée sur les coupes
      // zoom d'appui (origine en haut) pendant que l'ancienne étiquette incrustée traverse le bas de l'image : elle sort du cadre
      const z2 = t < K.cut2 ? 0 : .26 * (eio((t - 3.17) / .12) - eio((t - 3.80) / .25));
      IMG.style.transformOrigin = t < K.cut2 ? '540px 760px' : '520px 0px';
      IMG.style.transform = `scale(${1 + .018 * lt + punch + z2})`;
      // accroche visible dès la 1re image, puis les dates (pastille corail)
      const hk = t < K.cut2 - .1; $('hook1').style.opacity = hk ? 1 : 0; $('hook2').style.opacity = hk ? 1 : 0;
      if (hk) { $('hook1').style.transform = `scale(${1 + .03 * Math.sin(t * 3.2)})`; $('hook2').style.transform = ''; }
      show('dates', t, K.cut2 + .05, 'pop', .4);
    }
    // --- écrans blancs : A (5,9 → 10,4), B (10,4 → 14,6), C (14,6 → fin)
    const scr = [['A', K.w, K.ab], ['B', K.ab, K.bc], ['C', K.bc, 99]];
    for (const [id, a, b] of scr) { const e = $(id), vis = t >= a && t < b + .3; e.style.display = vis ? 'block' : 'none'; e.style.zIndex = 1; e.style.transform = ''; e.style.opacity = 1; }
    // glissement images → A (0,3 s) : le blanc arrive par la droite avec son texte déjà en place
    if (t >= K.w && t < K.w + .3) { const q = eio((t - K.w) / .3); $('A').style.transform = `translateX(${(1 - q) * 1080}px)`; $('I').style.transform = `translateX(${-q * 1080}px)`; $('A').style.zIndex = 2; }
    else $('I').style.transform = '';
    // glissement A → B (0,3 s)
    if (t >= K.ab && t < K.ab + .3) { const q = eio((t - K.ab) / .3); $('B').style.transform = `translateX(${(1 - q) * 1080}px)`; $('A').style.transform = `translateX(${-q * 1080}px)`; $('B').style.zIndex = 2; }
    else if (t >= K.ab + .3) $('A').style.display = 'none';
    // glissement vers le haut B → C (0,3 s)
    if (t >= K.bc && t < K.bc + .3) { const q = eio((t - K.bc) / .3); $('C').style.transform = `translateY(${(1 - q) * 1920}px)`; $('B').style.transform = `translateY(${-q * 1920}px)`; $('C').style.zIndex = 2; }
    else if (t >= K.bc + .3) $('B').style.display = 'none';
    if (t >= K.w) {
      $('a1').style.opacity = 1; show('a2', t, K.n15); show('a3', t, K.n15 + .12, 'up');
      show('a4', t, K.red); beat('a4', t, K.n10); show('a5', t, K.red + .1, 'up'); show('a6', t, K.red + .3, 'up');
    }
    if (t >= K.ab) {
      $('b1').style.opacity = 1; show('b2', t, K.n30); show('b3', t, K.n30 + .12, 'up');
      show('b4', t, K.n12 - .25, 'up'); show('b5', t, K.n12); show('b6', t, K.liv); show('b7', t, K.livSub, 'up');
    }
    if (t >= K.bc) {
      $('c1').style.opacity = 1;
      show('c2', t, K.code); show('c3', t, K.code + .12, 'up'); show('c4', t, K.url);
      const z = t < K.still ? .97 + .03 * eo((t - K.bc) / 1.2) : 1; $('clogo').style.transform = `translateX(-50%) scale(${z})`;
    }
  };
}

(async () => {
  const out = path.join(DIR, 'out'), tag = 'noel-v3';
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}-bruitages.json`), sfx = path.join(DIR, 'audio', `${tag}-bruitages.wav`), mus = path.join(DIR, 'audio', `${tag}-musique.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  const pg = path.join(SRC, 'page.html'); fs.writeFileSync(pg, html);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + pg); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { K, NIMG }]);
  await p.waitForTimeout(400);
  const NF = Math.round(DUR * FPS);
  if (process.env.CHECK) {
    const bad = {}, over = {};
    for (let i = 0; i < NF; i += 2) { const t = i / FPS; await p.evaluate(t => window.frame(t), t);
      const rs = await p.evaluate(() => [...document.querySelectorAll('.t, .logo')].filter(e => {
        let n = e; while (n) { const cs = getComputedStyle(n); if (cs.display === 'none' || +cs.opacity < .5) return false; n = n.parentElement; } return true; })
        .map(e => { let R = e.getBoundingClientRect(); if (e.classList.contains('t')) { const rg = document.createRange(); rg.selectNodeContents(e); R = rg.getBoundingClientRect(); }
          return [(e.id || 'logo') + ':' + e.textContent.trim().slice(0, 16), Math.round(R.left), Math.round(R.top), Math.round(R.right), Math.round(R.bottom)]; }));
      for (const [n, l, tp, r, bt] of rs) if (l < 80 || r > 920 || tp < 250 || bt > 1450) (bad[n] = bad[n] || []).push([+t.toFixed(2), l, tp, r, bt]);
      for (let a = 0; a < rs.length; a++) for (let c = a + 1; c < rs.length; c++) { const A = rs[a], B = rs[c];
        if (A[1] < B[3] - 4 && B[1] < A[3] - 4 && A[2] < B[4] - 4 && B[2] < A[4] - 4) { const k = A[0] + ' ⟂ ' + B[0]; (over[k] = over[k] || []).push(+t.toFixed(2)); } } }
    for (const [k, v] of Object.entries(bad)) console.log('ZONE', k, v.length, 'images ; ex :', JSON.stringify(v.slice(0, 2)), '…', JSON.stringify(v.slice(-1)));
    for (const [k, v] of Object.entries(over)) console.log('CHEVAUCHE', k, v.length, 'images', v[0], '…', v[v.length - 1]);
    await b.close(); return; }
  if (process.env.FRAMES) { for (const t of process.env.FRAMES.split(',').map(Number)) { await p.evaluate(t => window.frame(t), t); await p.screenshot({ path: path.join(process.env.SNAP || out, `g-${t.toFixed(2)}.png`) }); } await b.close(); return; }
  execFileSync('python3', [path.join(DIR, 'bruitages.py'), sfx, String(DUR), evf, '-28'], { stdio: 'inherit' });
  execFileSync('python3', [path.join(DIR, 'musique-noel21.py'), mus, String(DUR), '17.55'], { stdio: 'inherit' });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < NF; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  // voix d'origine telle quelle (gain 1) ; musique réglée 18 dB sous la voix ; bruitages discrets
  const I = f => { const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +r.match(/I:\s+(-?[\d.]+) LUFS\s+Threshold[\s\S]*$/)[1]; };
  const voixI = I(path.join(SRC, 'voix.wav')), musI = I(mus), g = (voixI - 18) - musI;
  console.log('voix', voixI, 'LUFS ; musique', musI, '→ gain', g.toFixed(1), 'dB');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', path.join(SRC, 'voix.wav'), '-i', mus, '-i', sfx, '-filter_complex',
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]aresample=48000,volume=${g.toFixed(2)}dB[m];[3:a]aresample=48000[s];[v][m][s]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.89:attack=2:release=50[a]`,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(DUR), '-movflags', '+faststart', final], { stdio: 'inherit' });
  fs.unlinkSync(video); console.log('ok', final);
})();
