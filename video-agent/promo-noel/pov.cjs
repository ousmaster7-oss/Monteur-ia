// Vidéo de Noël n°2 : « POV : tu ne sais pas quoi offrir à Noël » (demande du propriétaire du 18/12).
// Un cadeau par personne (maman, sœur, meilleure amie, frère/chéri), présenté comme une réponse rapide.
// Fonds chauds et unis (une couleur par personne), grosses cartes produits, SANS prix (choix du propriétaire),
// la promo arrive à la fin. Aucune photo de personne. Logo seulement à la fin.
// 1080x1920, 30 i/s, 22 s. Un bruitage à chaque coupe, pas de musique (bruitages à -20 LUFS).
// Usage : node pov.cjs   (FRAMES=1.2,3.4 SNAP=dossier : captures de contrôle ; CHECK=1 : contrôle de la zone sûre)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT7 = b64('fonts/fredoka-latin-700-normal.woff2', 'font/woff2');
const FONT6 = b64('fonts/fredoka-latin-600-normal.woff2', 'font/woff2');
const LOGO = b64('../marque/logo-transparent.png');
const C = { orange: '#FF7A1A', jaune: '#FFC21A', rose: '#FF4F8B', roseF: '#D81E6A', rouge: '#E3202F', brun: '#5A0A12', vert: '#3E8E3A', creme: '#FFF6E5' };
const FPS = 30, DUR = 22;

// [id, image, marque, produit, personne, emoji, fond, entrée de la carte]
const PERS = [
  ['maman', 'olay.png', 'OLAY', 'Duo Éclat & Anti-Taches', ['Pour ta', 'maman'], '👩🏾', C.rose, 'up'],
  ['soeur', 'cicaplast-duo.png', 'LA ROCHE-POSAY', 'Cicaplast Duo', ['Pour ta', 'sœur'], '👧🏾', C.orange, 'turn'],
  ['amie', 'anua-double.png', 'ANUA', 'Double Nettoyage', ['Pour ta meilleure', 'amie'], '👯‍♀️', C.jaune, 'zoom'],
  ['frere', 'effaclar-duo.png', 'LA ROCHE-POSAY', 'Effaclar Duo', ['Pour ton frère', 'ou ton chéri'], '🧔🏾', C.roseF, 'side'],
];
const SHOTS = [ // [début, fin, id, transition]
  [0.00, 1.50, 'pov', 'none'], [1.50, 2.00, 'pov2', 'zoom'],
  [2.00, 4.40, 'maman', 'wipeUp'], [4.40, 6.00, 'mamanZ', 'rot'],
  [6.00, 8.40, 'soeur', 'slideL'], [8.40, 10.00, 'soeurZ', 'zoom'],
  [10.00, 12.40, 'amie', 'wipeL'], [12.40, 14.00, 'amieZ', 'rot'],
  [14.00, 15.80, 'frere', 'flash'], [15.80, 17.00, 'frereZ', 'zoom'],
  [17.00, 17.90, 'toi', 'slideR'], [17.90, 19.00, 'promo', 'zoomOut'],
  [19.00, 20.10, 'noel', 'wipeUp'], [20.10, 21.00, 'site', 'zoom'], [21.00, 22.00, 'logo', 'flash'],
];
const POV_LINES = ['POV :', 'tu ne sais pas', 'quoi offrir', 'à Noël 😩'];
const TYPE_START = .08, CPS = 28; // vitesse de frappe (caractères par seconde)
const NCHARS = [...POV_LINES.join('')].length;
const CARD_IN = .5; // la carte arrive 0,5 s après le début de la scène de la personne

const CUT = { zoom: 'swish', rot: 'whoosh', zoomOut: 'swish', flash: 'whoosh', wipeUp: 'swish', slideR: 'swipe', slideL: 'swipe', wipeL: 'swish' };
const EV = [];
for (let i = 0; i < Math.ceil(NCHARS / 2); i++) EV.push([TYPE_START + i * 2 / CPS, 'touche', .8 + .3 * ((i * 7) % 3) / 2]);
EV.push([1.52, 'hmm']);
SHOTS.forEach(([a, , id, tr]) => {
  if (a > 0) EV.push([Math.max(0, a - .03), CUT[tr], .7]);
  if (id.endsWith('Z')) EV.push([a + .1, 'pop', 1.2], [a + .14, 'scintille', .7]);
  if (PERS.some(p => p[0] === id)) EV.push([a + .06, 'pop'], [a + CARD_IN, 'whoosh', .8], [a + CARD_IN + .42, 'ding', .9]);
});
EV.push([17.04, 'pop', 1.2], [17.95, 'pop', 1.3], [18.28, 'caisse'], [19.02, 'grelots', .8], [20.15, 'pop'], [21.06, 'ding', 1.1]);

const CARDS = PERS.map(([id, img, marque, prod]) => `<div class="card" id="c-${id}"><div class="ph"><img src="${b64('produits/' + img)}"></div>
  <div class="ok"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${C.vert}" stroke="#fff" stroke-width="7"/><path d="M28 52l15 15 30-32" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
  <div class="nm"><div class="br">${marque}</div><div class="pr">${prod}</div></div></div>`).join('');

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:700;src:url(${FONT7})}
@font-face{font-family:F;font-weight:600;src:url(${FONT6})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:F,sans-serif;font-weight:700}
#frame{position:absolute;inset:0;overflow:hidden}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
.card{position:absolute;left:120px;top:532px;width:760px;height:895px;border-radius:64px;background:#fff;display:none;
  box-shadow:0 46px 90px rgba(70,0,20,.30),0 12px 24px rgba(70,0,20,.12);transform-origin:50% 60%}
.card .ph{position:absolute;left:28px;right:28px;top:28px;height:712px;border-radius:44px;background:linear-gradient(#FFF8F0,#FFEFE2);display:flex;align-items:center;justify-content:center;overflow:hidden}
.card .ph img{max-width:96%;max-height:94%;object-fit:contain;filter:drop-shadow(0 18px 22px rgba(60,20,0,.22))}
.card .nm{position:absolute;left:20px;right:20px;top:756px;text-align:center;line-height:1}
.card .br{font-weight:600;font-size:36px;letter-spacing:5px;color:#9A7F72}
.card .pr{margin-top:10px;font-size:62px;color:#2A1610;white-space:nowrap}
.card .ok{position:absolute;right:-34px;top:-40px;width:150px;height:150px;opacity:0;filter:drop-shadow(0 10px 14px rgba(0,0,0,.25))}
#txt{position:absolute;left:80px;right:160px;top:0;bottom:0;transform-origin:50% 50%}
.w{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1}
.w>span{display:inline-block}
.o{-webkit-text-stroke:13px ${C.brun};paint-order:stroke fill;text-shadow:8px 10px 0 ${C.brun}}
.pill{display:inline-block;border-radius:999px;padding:18px 48px 24px;border:7px solid ${C.brun};box-shadow:8px 10px 0 ${C.brun}}
.emo{font-family:'Noto Color Emoji';-webkit-text-stroke:0;text-shadow:none}
#type{position:absolute;left:110px;right:160px;top:560px;text-align:left;line-height:1.12}
#type .l{white-space:nowrap;color:#fff;font-size:112px}
#type .l:first-child{color:${C.jaune};font-size:150px;margin-bottom:24px}
#type .h{visibility:hidden}
.caret{display:inline-block;width:12px;height:.9em;margin-left:6px;vertical-align:-.08em;background:#fff;border-radius:4px}
#logo{position:absolute;left:330px;top:1150px;width:340px;padding:16px 26px;background:#fff;border-radius:30px;box-shadow:0 12px 0 rgba(70,0,20,.25);display:none}
#logo img{width:100%;display:block}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
canvas{position:absolute;inset:0}
</style>
<div id="frame"><div id="stage">${CARDS}</div><canvas id="fx" width="1080" height="1920"></canvas><div id="type"></div><div id="logo"><img src="${LOGO}"></div><div id="txt"></div></div><div id="flash"></div>
<div style="position:absolute;left:-3000px;top:0;font-size:100px"><span class="emo">😩👩🏾👧🏾👯‍♀️🧔🏾😏🎄🎁</span></div>`;

function page(cfg) {
  const { SHOTS, C, PERS, POV_LINES, TYPE_START, CPS, CARD_IN } = cfg;
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const eb = (x, c = 2.0) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const el = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * 2.094) + 1;
  const frame = $('#frame'), stage = $('#stage'), txt = $('#txt'), flash = $('#flash'), type = $('#type'), logo = $('#logo');
  const P = Object.fromEntries(PERS.map(p => [p[0], { img: p[1], person: p[4], emo: p[5], bg: p[6], anim: p[7], card: $('#c-' + p[0]) }]));
  // ajuster le nom du produit à la largeur de la carte
  document.querySelectorAll('.card .pr').forEach(e => { let s = 62; while (e.scrollWidth > 700 && s > 30) { s -= 2; e.style.fontSize = s + 'px'; } });
  const pid = id => id.replace(/Z$/, '');
  const BG = { pov: C.rouge, pov2: C.rouge, toi: C.rouge, promo: `radial-gradient(circle at 50% 45%,#F2384A,${C.rouge} 60%,#B8121F)`,
    noel: `linear-gradient(170deg,${C.orange},${C.rouge} 80%)`, site: `linear-gradient(170deg,${C.orange},${C.rouge} 80%)`, logo: `linear-gradient(170deg,${C.orange},${C.rouge} 80%)` };
  PERS.forEach(p => { BG[p[0]] = p[6]; BG[p[0] + 'Z'] = p[6]; });
  const W = (h, a, d, top, style = '', cls = 'o') => ({ h, a, d, top, style, cls });
  const pill = (t, bg, fg, s) => `<span class="pill" style="background:${bg};color:${fg};font-size:${s}px">${t}</span>`;
  const big = (s, c) => `font-size:${s}px;color:${c}`;
  const E = s => `<span class="emo">${s}</span>`;
  const T = {
    pov2: [],
    toi: [W('Et pour', 'slam', .02, 560, big(190, '#fff')), W('toi ? ' + E('😏'), 'bounce', .18, 780, big(220, C.jaune))],
    promo: [W('Et pour toi ? ' + E('😏'), 'still', 0, 290, big(104, '#fff')), W('-10 %', 'slam', .03, 520, big(300, C.jaune)),
      W(pill('dès 15 000 FCFA', '#fff', C.rouge, 92), 'bounce', .25, 900, '', ''), W('d’achat', 'drop', .38, 1090, big(110, '#fff'))],
    noel: [W('Promo de Noël ' + E('🎄'), 'bounce', .04, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun, 80), 'slideL', .22, 760, '', '')],
    site: [W('Promo de Noël ' + E('🎄'), 'still', 0, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun, 80), 'still', 0, 760, '', ''),
      W(pill('djolofboutiksn.com', '#fff', C.rouge, 76), 'zoom', .04, 940, '', '')],
    logo: [W('Promo de Noël ' + E('🎄'), 'still', 0, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun, 80), 'still', 0, 760, '', ''),
      W(pill('djolofboutiksn.com', '#fff', C.rouge, 76), 'still', 0, 940, '', '')],
  };
  PERS.forEach(p => { const [l1, l2] = p[4], c2 = p[6] === C.jaune ? '#fff' : C.jaune;
    T[p[0]] = [W(l1, 'slideL', .02, 258, big(96, '#fff')), W(l2 + ' ' + E(p[5]), 'bounce', .12, 372, big(132, c2))];
    T[p[0] + 'Z'] = [W(l1, 'still', 0, 258, big(96, '#fff')), W(l2 + ' ' + E(p[5]), 'still', 0, 372, big(132, c2))]; });
  // caméra [x, y, échelle] ; gros plan sur la photo du produit pendant les plans « Z »
  const CAM = {}; PERS.forEach(p => { CAM[p[0]] = [540, 960, 1]; CAM[p[0] + 'Z'] = [540, 960, 1]; });

  // confettis discrets
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = ['#fff', C.jaune, C.vert, '#7FD1FF', C.rose];
  const conf = Array.from({ length: 30 }, () => ({ x: r() * 1080, y: r() * 1920, w: 10 + r() * 10, h: 6 + r() * 6, v: 150 + r() * 190, sp: r() * 6 - 3, c: COLS[(r() * 5) | 0], ph: r() * 6 }));
  const burst = Array.from({ length: 60 }, () => ({ a: r() * 6.283, v: 600 + r() * 1000, c: COLS[(r() * 5) | 0], s: 10 + r() * 14, sp: r() * 10 - 5 }));
  const cv = $('#fx'), cx = cv.getContext('2d');
  const fx = (t, id, bg) => { cx.clearRect(0, 0, 1080, 1920);
    if (!id.startsWith('pov')) for (const p of conf) { if (bg === C.jaune && p.c === C.jaune) continue; const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 26;
      cx.save(); cx.globalAlpha = .8; cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
    const bt = id === 'promo' ? t - 17.95 : -1; // gerbe sur le « -10 % »
    if (bt > 0 && bt < 1.1) for (const p of burst) { const d = p.v * bt * (1 - bt / 3); const x = 500 + Math.cos(p.a) * d, y = 640 + Math.sin(p.a) * d + 420 * bt * bt;
      cx.save(); cx.globalAlpha = clamp(1.1 - bt); cx.translate(x, y); cx.rotate(bt * p.sp); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.restore(); }
  };

  const fit = (e, wmax) => { let s = parseFloat(e.style.fontSize || getComputedStyle(e).fontSize); while (e.firstChild.offsetWidth > wmax - 10 && s > 30) { s -= 4; e.style.fontSize = s + 'px'; } };
  let curId = null, words = [];
  const setText = id => { txt.innerHTML = ''; words = (T[id] || []).map(w => { const d = document.createElement('div'); d.className = 'w ' + w.cls; d.style.cssText = `top:${w.top}px;${w.style}`; d.innerHTML = `<span>${w.h}</span>`; txt.appendChild(d); fit(d, txt.clientWidth); return { e: d.firstChild, ...w }; }); };
  const animWord = (w, lt) => { const x = lt - w.d; let o = 1, tf = '';
    if (w.a === 'still') o = 1;
    else if (x < 0) o = 0;
    else if (w.a === 'bounce') { const p = eb(x / .45, 2.6); o = clamp(x / .08); tf = `translateY(${(1 - p) * 160}px) scale(${.6 + .4 * p})`; }
    else if (w.a === 'slam') { const p = eo(x / .2); o = clamp(x / .05); tf = `scale(${2.6 - 1.6 * p}) rotate(${(1 - p) * -8}deg)`; }
    else if (w.a === 'zoom') { const p = el(clamp(x / .6)); o = clamp(x / .08); tf = `scale(${.2 + .8 * p})`; }
    else if (w.a === 'drop') { const p = eb(x / .4, 2.2); o = clamp(x / .06); tf = `translateY(${(1 - p) * -200}px)`; }
    else if (w.a === 'slideL' || w.a === 'slideR') { const p = eb(x / .38, 1.6), s = w.a === 'slideL' ? -1 : 1; tf = `translateX(${(1 - p) * 1100 * s}px) skewX(${(1 - p) * 18 * s}deg)`; }
    w.e.style.opacity = o; w.e.style.transform = tf; };
  // texte tapé lettre par lettre, avec un curseur
  const typeAt = t => { const n = Math.floor((t - TYPE_START) * CPS); let k = 0, h = '';
    POV_LINES.forEach(line => { h += '<div class="l">'; for (const ch of [...line]) { const vis = k < n; const em = /\p{Extended_Pictographic}/u.test(ch);
      h += `<span class="${vis ? '' : 'h'}${em ? ' emo' : ''}">${ch === ' ' ? '&nbsp;' : ch}</span>`; if (k === n - 1) h += `<span class="caret" style="opacity:${Math.floor(t * 4) % 2 ? .25 : 1}"></span>`; k++; }
      h += '</div>'; });
    if (n <= 0) h = h.replace('<div class="l">', `<div class="l"><span class="caret"></span>`);
    type.innerHTML = h; };

  window.frame = t => {
    const si = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [a, , id, tr] = SHOTS[si < 0 ? SHOTS.length - 1 : si]; const lt = t - a;
    if (id !== curId) { curId = id; setText(id); }
    const prev = SHOTS[Math.max(0, si - 1)][2]; document.body.style.background = BG[prev]; frame.style.background = BG[id];
    // --- POV tapé
    const pov = id.startsWith('pov'); type.style.display = pov ? 'block' : 'none';
    if (pov) { typeAt(t); type.style.transform = id === 'pov2' ? `scale(${1 + .06 * el(clamp(lt / .4))})` : ''; }
    // --- carte de la personne en cours
    const pk = pid(id);
    for (const [k, v] of Object.entries(P)) v.card.style.display = k === pk ? 'block' : 'none';
    if (P[pk]) { const c = P[pk].card, start = SHOTS.find(s => s[2] === pk)[0], x = t - start - CARD_IN; let tf = '', o = 1;
      if (x < 0) o = 0;
      else if (P[pk].anim === 'up') { const p = eb(x / .55, 2.4); tf = `translateY(${(1 - p) * 1500}px)`; }
      else if (P[pk].anim === 'turn') { const p = eb(x / .6, 1.8); tf = `translateY(${(1 - p) * 900}px) rotate(${(1 - p) * -28}deg) scale(${.75 + .25 * p})`; }
      else if (P[pk].anim === 'zoom') { const p = el(clamp(x / .7)); o = clamp(x / .06); tf = `scale(${.1 + .9 * p})`; }
      else if (P[pk].anim === 'side') { const p = eb(x / .5, 1.7); tf = `translateX(${(1 - p) * 1300}px) rotate(${(1 - p) * 10}deg)`; }
      const idle = x > .8 ? ` rotate(${Math.sin((t - start) * 2.2) * 1.2}deg)` : '';
      c.style.opacity = o; c.style.transform = tf + idle;
      const ok = c.querySelector('.ok'), zt = SHOTS.find(s => s[2] === pk + 'Z')[0], y = t - zt - .08; // badge ✓ au début du 2e plan
      ok.style.opacity = y < 0 ? 0 : clamp(y / .05); ok.style.transform = `scale(${y < 0 ? 0 : .2 + .8 * el(clamp(y / .55))}) rotate(${y < 0 ? 0 : (1 - eo(y / .4)) * -40 + 8}deg)`;
      if (id.endsWith('Z') && lt < .3) c.style.transform += ` scale(${1 + .05 * Math.sin(Math.PI * lt / .3)})`; }
    // --- logo, seulement à la fin
    logo.style.display = id === 'logo' ? 'block' : 'none';
    if (id === 'logo') { const p = el(clamp((lt - .04) / .6)); logo.style.opacity = clamp((lt - .04) / .06); logo.style.transform = `scale(${.2 + .8 * p})`; }
    // --- caméra + transitions (toujours plein cadre)
    const [fx0, fy0, s] = CAM[id] || [540, 960, 1]; const drift = 1 + (P[pid(id)] ? .008 : .025) * lt;
    const q = eo(lt / .28); let ftf = '', clip = 'none', fl = 0, zs = 1;
    if (tr === 'zoom') ftf = `scale(${1.3 - .3 * q})`; else if (tr === 'zoomOut') zs = .72 + .28 * q;
    else if (tr === 'rot') ftf = `rotate(${(1 - q) * -9}deg) scale(${1.3 - .3 * q})`; else if (tr === 'slideL') ftf = `translateX(${(1 - q) * 1080}px)`;
    else if (tr === 'slideR') ftf = `translateX(${(1 - q) * -1080}px)`; else if (tr === 'wipeUp') clip = `inset(${(1 - q) * 100}% 0 0 0)`;
    else if (tr === 'wipeL') clip = `inset(0 0 0 ${(1 - q) * 100}%)`; else if (tr === 'flash') fl = 1 - clamp(lt / .22);
    // gros plan : la caméra glisse de la carte entière vers la photo du produit
    let S = s, X0 = fx0, Y0 = fy0;
    S *= drift * zs;
    stage.style.transform = `translate(540px,960px) scale(${S}) translate(${-X0}px,${-Y0}px)`;
    txt.style.transform = zs !== 1 ? `scale(${zs})` : '';
    frame.style.transform = ftf; frame.style.clipPath = clip; flash.style.opacity = fl * .9;
    words.forEach(w => animWord(w, lt));
    fx(t, id, BG[id]);
  };
}

(async () => {
  const out = path.join(DIR, 'out'), tag = 'pov';
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}-bruitages.json`), wav = path.join(DIR, 'audio', `${tag}-bruitages.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  if (!process.env.FRAMES && !process.env.CHECK) execFileSync('python3', [path.join(DIR, 'bruitages.py'), wav, String(DUR), evf], { stdio: 'inherit' });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { SHOTS, C, PERS, POV_LINES, TYPE_START, CPS, CARD_IN }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  if (process.env.CHECK) { // chaque texte visible reste-t-il dans la zone sûre ? (x 80-920 ; y 250-1450)
    const bad = {};
    for (let i = 0; i < DUR * FPS; i++) { const t = i / FPS; await p.evaluate(t => window.frame(t), t);
      const rs = await p.evaluate(() => [...document.querySelectorAll('#txt .w>span, #type .l, .card .nm, #logo')].filter(e => {
        let n = e; while (n) { if (getComputedStyle(n).display === 'none') return false; n = n.parentElement; } return +getComputedStyle(e).opacity > .5; })
        .map(e => { const r = e.getBoundingClientRect(); return [e.className + ':' + e.textContent.slice(0, 18), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }));
      for (const [n, l, tp, r, bt] of rs) if (l < 80 || r > 920 || tp < 250 || bt > 1450) (bad[n] = bad[n] || []).push([+t.toFixed(2), l, tp, r, bt]); }
    for (const [k, v] of Object.entries(bad)) console.log(k, v.length, 'images ; ex :', JSON.stringify(v.slice(0, 2)), '…', JSON.stringify(v.slice(-1)));
    await b.close(); return; }
  if (process.env.FRAMES) { for (const t of process.env.FRAMES.split(',').map(Number)) { await p.evaluate(t => window.frame(t), t); await p.screenshot({ path: path.join(process.env.SNAP || out, `f-${t.toFixed(2)}.png`) }); } await b.close(); return; }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < DUR * FPS; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], { stdio: 'inherit' });
  fs.unlinkSync(video); console.log('ok', final);
})();
