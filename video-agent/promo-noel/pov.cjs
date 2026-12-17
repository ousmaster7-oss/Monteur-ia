// Vidéo de Noël n°2, v2 : « POV 1 ⚡ POV 2 » (demande du propriétaire du 18/12).
// Accroche : deux POV côte à côte reliés par un éclair, puis « Peu importe ton POV, voici quoi prendre 👇 ».
// Ensuite un problème de peau → « 👉 Prends celui-ci » + la carte produit (étiquette « -10 % », AUCUN prix).
// Fonds chauds et unis, grosses cartes produits, confettis discrets. Aucune photo de personne. Logo seulement à la fin.
// 1080x1920, 30 i/s, 22,3 s. Un bruitage à chaque coupe, pas de musique (bruitages à -20 LUFS).
// Usage : node pov.cjs   (FRAMES=1.2,3.4 SNAP=dossier : captures de contrôle ; CHECK=1 : contrôle de la zone sûre)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT7 = b64('fonts/fredoka-latin-700-normal.woff2', 'font/woff2');
const FONT6 = b64('fonts/fredoka-latin-600-normal.woff2', 'font/woff2');
const LOGO = b64('../marque/logo-transparent.png');
const C = { orange: '#FF7A1A', jaune: '#FFC21A', rose: '#FF4F8B', roseF: '#D81E6A', rouge: '#E3202F', brun: '#5A0A12', vert: '#3E8E3A', noir: '#141414' };
const FPS = 30, DUR = 22.3;

// [id, image, marque, produit, fond, entrée de la carte, problème en grand (lignes), problème en haut (lignes)]
const PROD = [
  ['olay', 'olay.png', 'OLAY', 'Duo Éclat & Anti-Taches', C.rose, 'up',
    ['Tu veux une peau', 'plus nette et un corps', 'qui rayonne,', 'en douceur ? ✨'], ['Tu veux une peau plus nette et un', 'corps qui rayonne, en douceur ? ✨']],
  ['anua', 'anua-double.png', 'ANUA', 'Double Nettoyage', C.jaune, 'zoom',
    ['Tu as de bons soins,', 'mais pas un bon', 'nettoyant ? 🫧'], ['Tu as de bons soins,', 'mais pas un bon nettoyant ? 🫧']],
  ['cica', 'cicaplast-duo.png', 'LA ROCHE-POSAY', 'Cicaplast Duo', C.orange, 'turn',
    ['Ta peau est irritée', 'ou fragilisée ? 🩹', 'Il lui faut un', 'soin apaisant.'], ['Ta peau est irritée ou fragilisée ? 🩹', 'Il lui faut un soin apaisant.']],
  ['effa', 'effaclar-duo.png', 'LA ROCHE-POSAY', 'Effaclar Duo', C.roseF, 'side',
    ['Ton chéri a', 'des boutons mais', 'aucune routine ? 🧔🏾'], ['Ton chéri a des boutons', 'mais aucune routine ? 🧔🏾']],
];
const SHOTS = [ // [début, fin, id, transition]
  [0.00, 1.95, 'hook', 'none'], [1.95, 4.40, 'hook2', 'punch'], [4.40, 5.30, 'peu', 'wipeUp'],
  [5.30, 6.50, 'olayA', 'zoom'], [6.50, 8.30, 'olay', 'rot'],
  [8.30, 9.50, 'anuaA', 'slideL'], [9.50, 11.30, 'anua', 'zoom'],
  [11.30, 12.50, 'cicaA', 'wipeL'], [12.50, 14.30, 'cica', 'rot'],
  [14.30, 15.50, 'effaA', 'flash'], [15.50, 17.30, 'effa', 'zoom'],
  [17.30, 18.10, 'toi', 'slideR'], [18.10, 19.40, 'promo', 'zoomOut'],
  [19.40, 20.40, 'noel', 'wipeUp'], [20.40, 21.30, 'site', 'zoom'], [21.30, 22.30, 'logo', 'flash'],
];
// accroche : deux textes tapés lettre par lettre
const POV1 = ['POV :', 'tu ne sais', 'pas quoi', 'offrir', 'à Noël 😩'];
const POV2 = ['POV :', 'tu veux', 'profiter des', 'promos de', 'décembre,', 'mais tu ne', 'sais pas quoi', 'acheter 🤔'];
const ZIG = [.30, .75];                     // l'éclair se dessine du « 1 » au « 2 »
const T1 = [.85, 36], T2 = [2.02, 50];      // [début, caractères par seconde]
const nch = L => [...L.join('')].length;
const CARD_IN = .12, PILL_IN = .55, TAG_IN = .85; // dans le plan produit

const CUT = { zoom: 'swish', rot: 'whoosh', zoomOut: 'swish', flash: 'whoosh', wipeUp: 'whoosh', slideR: 'swipe', slideL: 'swipe', wipeL: 'swish', punch: 'pop' };
const EV = [[.05, 'pop', 1.1], [.15, 'pop', 1.1], [ZIG[0], 'bzzz'], [ZIG[1], 'clac', 1.2]];
for (let i = 0; i < Math.ceil(nch(POV1) / 2); i++) EV.push([T1[0] + i * 2 / T1[1], 'touche', .8]);
for (let i = 0; i < Math.ceil(nch(POV2) / 3); i++) EV.push([T2[0] + i * 3 / T2[1], 'touche', .8]);
SHOTS.forEach(([a, , id, tr]) => {
  if (a > 0) EV.push([Math.max(0, a - .03), CUT[tr], tr === 'punch' ? 1 : .7]);
  if (id.endsWith('A')) EV.push([a + .06, 'pop']);
  if (PROD.some(p => p[0] === id)) EV.push([a + CARD_IN, 'whoosh', .8], [a + CARD_IN + .4, 'ding', .8], [a + PILL_IN, 'pop', 1.1], [a + TAG_IN, 'pop', 1.3]);
});
EV.push([4.45, 'whoosh', .9], [17.34, 'pop', 1.2], [18.15, 'pop', 1.3], [18.48, 'caisse'], [19.42, 'grelots', .8], [20.45, 'pop'], [21.36, 'ding', 1.1]);

const CARDS = PROD.map(([id, img, marque, prod]) => `<div class="card" id="c-${id}"><div class="ph"><img src="${b64('produits/' + img)}"></div>
  <div class="tag">-10 %</div><div class="nm"><div class="br">${marque}</div><div class="pr">${prod}</div></div></div>`).join('');

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:700;src:url(${FONT7})}
@font-face{font-family:F;font-weight:600;src:url(${FONT6})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:F,sans-serif;font-weight:700}
#frame{position:absolute;inset:0;overflow:hidden}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
.card{position:absolute;left:120px;top:548px;width:760px;height:840px;border-radius:64px;background:#fff;display:none;
  box-shadow:0 46px 90px rgba(70,0,20,.30),0 12px 24px rgba(70,0,20,.12);transform-origin:50% 60%}
.card .ph{position:absolute;left:26px;right:26px;top:26px;height:660px;border-radius:44px;background:linear-gradient(#FFF8F0,#FFEFE2);display:flex;align-items:center;justify-content:center;overflow:hidden}
.card .ph img{max-width:96%;max-height:94%;object-fit:contain;filter:drop-shadow(0 18px 22px rgba(60,20,0,.22))}
.card .nm{position:absolute;left:20px;right:20px;top:704px;text-align:center;line-height:1}
.card .br{font-weight:600;font-size:34px;letter-spacing:5px;color:#9A7F72}
.card .pr{margin-top:10px;font-size:58px;color:#2A1610;white-space:nowrap}
.card .tag{position:absolute;right:-14px;top:-30px;padding:10px 26px 16px;background:${C.jaune};color:${C.noir};font-size:62px;line-height:1;border:7px solid ${C.noir};border-radius:20px;box-shadow:6px 8px 0 rgba(0,0,0,.25);opacity:0}
#txt{position:absolute;left:80px;right:160px;top:0;bottom:0;transform-origin:50% 50%}
.w{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1}
.w>span{display:inline-block}
.o{-webkit-text-stroke:13px ${C.brun};paint-order:stroke fill;text-shadow:8px 10px 0 ${C.brun}}
.pill{display:inline-block;border-radius:999px;padding:.2em .55em .28em;border:7px solid ${C.brun};box-shadow:8px 10px 0 ${C.brun}}
.emo{font-family:'Noto Color Emoji';-webkit-text-stroke:0;text-shadow:none}
#hook{position:absolute;inset:0;display:none}
#hook .lab{position:absolute;top:330px;width:400px;text-align:center;font-size:64px;color:#fff;-webkit-text-stroke:10px ${C.noir};paint-order:stroke fill}
#hook .num{position:absolute;top:392px;width:400px;text-align:center;font-size:300px;line-height:1;color:${C.jaune};-webkit-text-stroke:22px ${C.noir};paint-order:stroke fill;text-shadow:10px 14px 0 ${C.noir}}
#hook .col{position:absolute;top:735px;width:400px;text-align:center;line-height:1.22;font-size:66px;color:#fff;-webkit-text-stroke:9px ${C.brun};paint-order:stroke fill}
#hook .col .l{white-space:nowrap}
#hook .col .l:first-child{color:${C.jaune};font-size:1.25em}
#hook .h{visibility:hidden}
#hook svg{position:absolute;left:0;top:0}
.caret{display:inline-block;width:8px;height:.9em;margin-left:4px;vertical-align:-.08em;background:#fff;border-radius:3px;-webkit-text-stroke:0}
#logo{position:absolute;left:330px;top:1150px;width:340px;padding:16px 26px;background:#fff;border-radius:30px;box-shadow:0 12px 0 rgba(70,0,20,.25);display:none}
#logo img{width:100%;display:block}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
canvas{position:absolute;inset:0}
</style>
<div id="frame"><div id="stage">${CARDS}</div><canvas id="fx" width="1080" height="1920"></canvas>
<div id="hook"><div class="lab" style="left:80px">POV</div><div class="lab" style="left:520px">POV</div>
 <div class="num" style="left:80px">1</div><div class="num" style="left:520px">2</div>
 <svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs>
  <polyline id="zg" points="" fill="none" stroke="${C.jaune}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)"/>
  <polyline id="zc" points="" fill="none" stroke="#FFFBE0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/></svg>
 <div class="col" id="col1" style="left:80px"></div><div class="col" id="col2" style="left:520px"></div></div>
<div id="logo"><img src="${LOGO}"></div><div id="txt"></div></div><div id="flash"></div>
<div style="position:absolute;left:-3000px;top:0;font-size:100px"><span class="emo">😩🤔👇👉✨🫧🩹🧔🏾😏🎄</span></div>`;

function page(cfg) {
  const { SHOTS, C, PROD, POV1, POV2, ZIG, T1, T2, CARD_IN, PILL_IN, TAG_IN } = cfg;
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const eb = (x, c = 2.0) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const el = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * 2.094) + 1;
  const frame = $('#frame'), stage = $('#stage'), txt = $('#txt'), flash = $('#flash'), hook = $('#hook'), logo = $('#logo');
  const nums = [...hook.querySelectorAll('.num')], labs = [...hook.querySelectorAll('.lab')], col1 = $('#col1'), col2 = $('#col2');
  const P = Object.fromEntries(PROD.map(p => [p[0], { bg: p[4], anim: p[5], big: p[6], top: p[7], card: $('#c-' + p[0]) }]));
  document.querySelectorAll('.card .pr').forEach(e => { let s = 58; while (e.scrollWidth > 700 && s > 30) { s -= 2; e.style.fontSize = s + 'px'; } });
  const pid = id => id.replace(/A$/, '');
  const fin = `linear-gradient(170deg,${C.orange},${C.rouge} 80%)`;
  const BG = { hook: C.rouge, hook2: C.rouge, peu: C.rouge, toi: C.rouge, promo: `radial-gradient(circle at 50% 45%,#F2384A,${C.rouge} 60%,#B8121F)`, noel: fin, site: fin, logo: fin };
  PROD.forEach(p => { BG[p[0]] = p[4]; BG[p[0] + 'A'] = p[4]; });
  const W = (h, a, d, top, style = '', cls = 'o') => ({ h, a, d, top, style, cls });
  const pill = (t, bg, fg) => `<span class="pill" style="background:${bg};color:${fg}">${t}</span>`;
  const big = (s, c) => `font-size:${s}px;color:${c}`;
  const E = s => s.replace(/(\p{Extended_Pictographic}(\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic}|\ufe0f)*)/gu, '<span class="emo">$1</span>');
  const lines = L => L.map(E).join('<br>');
  const T = {
    peu: [W('Peu importe ton POV,', 'slideL', .04, 640, big(96, '#fff')), W(E('voici quoi prendre 👇'), 'bounce', .2, 790, big(118, C.jaune))],
    toi: [W('Et pour', 'slam', .02, 560, big(190, '#fff')), W(E('toi ? 😏'), 'bounce', .18, 805, big(220, C.jaune))],
    promo: [W(E('Et pour toi ? 😏'), 'still', 0, 290, big(104, '#fff')), W('-10 %', 'slam', .03, 540, big(270, C.jaune)),
      W(pill('dès 15 000 FCFA d’achat', '#fff', C.rouge), 'bounce', .32, 930, 'font-size:72px', '')],
    noel: [W(E('Promo de Noël 🎄'), 'bounce', .04, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun), 'slideL', .22, 760, 'font-size:80px', '')],
    site: [W(E('Promo de Noël 🎄'), 'still', 0, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun), 'still', 0, 760, 'font-size:80px', ''),
      W(pill('djolofboutiksn.com', '#fff', C.rouge), 'zoom', .04, 940, 'font-size:76px', '')],
    logo: [W(E('Promo de Noël 🎄'), 'still', 0, 560, big(114, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun), 'still', 0, 760, 'font-size:80px', ''),
      W(pill('djolofboutiksn.com', '#fff', C.rouge), 'still', 0, 940, 'font-size:76px', '')],
  };
  const PRENDS = (a, d) => W(pill(E('👉 Prends celui-ci'), '#fff', C.noir), a, d, 420, 'font-size:54px;transform-origin:50% 50%', '');
  PROD.forEach(p => { const c = p[4] === C.jaune ? '#fff' : '#fff';
    T[p[0] + 'A'] = [W(lines(p[6]), 'bounce', .05, 640, big(92, c) + ';line-height:1.16')];
    T[p[0]] = [W(lines(p[7]), 'still', 0, 252, big(64, c) + ';line-height:1.16'), PRENDS('pop', PILL_IN)]; });

  // confettis discrets
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = ['#fff', C.jaune, C.vert, '#7FD1FF', C.rose];
  const conf = Array.from({ length: 30 }, () => ({ x: r() * 1080, y: r() * 1920, w: 10 + r() * 10, h: 6 + r() * 6, v: 150 + r() * 190, sp: r() * 6 - 3, c: COLS[(r() * 5) | 0], ph: r() * 6 }));
  const burst = Array.from({ length: 60 }, () => ({ a: r() * 6.283, v: 600 + r() * 1000, c: COLS[(r() * 5) | 0], s: 10 + r() * 14, sp: r() * 10 - 5 }));
  const cv = $('#fx'), cx = cv.getContext('2d');
  const fx = (t, id, bg) => { cx.clearRect(0, 0, 1080, 1920);
    if (!id.startsWith('hook')) for (const p of conf) { if (bg === C.jaune && p.c === C.jaune) continue; const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 26;
      cx.save(); cx.globalAlpha = .8; cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
    const bt = id === 'promo' ? t - 18.15 : -1; // gerbe sur le « -10 % »
    if (bt > 0 && bt < 1.1) for (const p of burst) { const d = p.v * bt * (1 - bt / 3); const x = 500 + Math.cos(p.a) * d, y = 670 + Math.sin(p.a) * d + 420 * bt * bt;
      cx.save(); cx.globalAlpha = clamp(1.1 - bt); cx.translate(x, y); cx.rotate(bt * p.sp); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.restore(); }
  };

  const fit = (e, wmax) => { let s = parseFloat(e.style.fontSize || getComputedStyle(e).fontSize); while (e.firstChild.offsetWidth > wmax - 10 && s > 30) { s -= 2; e.style.fontSize = s + 'px'; } };
  let curId = null, words = [];
  const setText = id => { txt.innerHTML = ''; words = (T[id] || []).map(w => { const d = document.createElement('div'); d.className = 'w ' + w.cls; d.style.cssText = `top:${w.top}px;${w.style}`; d.innerHTML = `<span>${w.h}</span>`; txt.appendChild(d); fit(d, txt.clientWidth); return { e: d.firstChild, ...w }; }); };
  const animWord = (w, lt) => { const x = lt - w.d; let o = 1, tf = '';
    if (w.a === 'still') o = 1;
    else if (x < 0) o = 0;
    else if (w.a === 'bounce') { const p = eb(x / .45, 2.6); o = clamp(x / .08); tf = `translateY(${(1 - p) * 160}px) scale(${.6 + .4 * p})`; }
    else if (w.a === 'slam') { const p = eo(x / .2); o = clamp(x / .05); tf = `scale(${2.2 - 1.2 * p}) rotate(${(1 - p) * -8}deg)`; }
    else if (w.a === 'zoom') { const p = el(clamp(x / .6)); o = clamp(x / .08); tf = `scale(${.2 + .8 * p})`; }
    else if (w.a === 'pop') { const p = el(clamp(x / .5)); o = clamp(x / .05); tf = `scale(${.2 + .8 * p}) rotate(-3deg)`; }
    else if (w.a === 'slideL' || w.a === 'slideR') { const p = eb(x / .38, 1.6), s = w.a === 'slideL' ? -1 : 1; tf = `translateX(${(1 - p) * 1100 * s}px) skewX(${(1 - p) * 18 * s}deg)`; }
    w.e.style.opacity = o; w.e.style.transform = tf; };
  // texte tapé lettre par lettre dans une colonne, avec un curseur
  const typeInto = (el, L, start, cps, t, caretOn) => { const n = Math.floor((t - start) * cps); let k = 0, h = '';
    L.forEach(line => { h += '<div class="l">'; for (const ch of [...line]) { const vis = k < n, em = /\p{Extended_Pictographic}/u.test(ch);
      h += `<span class="${vis ? '' : 'h'}${em ? ' emo' : ''}">${ch === ' ' ? '&nbsp;' : ch}</span>`;
      if (caretOn && k === n - 1) h += `<span class="caret" style="opacity:${Math.floor(t * 4) % 2 ? .25 : 1}"></span>`; k++; }
      h += '</div>'; });
    el.innerHTML = h; };
  // ajuster la taille des colonnes pour que la ligne la plus longue tienne dans 400 px
  [[col1, POV1], [col2, POV2]].forEach(([el, L]) => { typeInto(el, L, -99, 1, 0, false); let s = 66; while ([...el.querySelectorAll('.l')].some(l => l.scrollWidth > 392) && s > 30) { s -= 2; el.style.fontSize = s + 'px'; } });
  // éclair en zigzag entre le « 1 » et le « 2 »
  const zx0 = 368, zx1 = 612, zy = 542, nZ = 9; const pts = [[zx0, zy]];
  for (let i = 1; i < nZ; i++) pts.push([zx0 + (zx1 - zx0) * i / nZ, zy + (i % 2 ? -34 : 34)]); pts.push([zx1, zy]);
  const ptsStr = pts.map(p => p.join(',')).join(' '); const zg = $('#zg'), zc = $('#zc'); zg.setAttribute('points', ptsStr); zc.setAttribute('points', ptsStr);
  const zlen = zc.getTotalLength(); [zg, zc].forEach(z => z.setAttribute('stroke-dasharray', zlen));

  window.frame = t => {
    const si = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [a, , id, tr] = SHOTS[si < 0 ? SHOTS.length - 1 : si]; const lt = t - a;
    if (id !== curId) { curId = id; setText(id); }
    const prev = SHOTS[Math.max(0, si - 1)][2]; document.body.style.background = BG[prev]; frame.style.background = BG[id];
    // --- accroche POV 1 ⚡ POV 2
    const hk = id.startsWith('hook'); hook.style.display = hk ? 'block' : 'none';
    if (hk) {
      nums.forEach((n, i) => { const x = t - [.05, .15][i]; const p = el(clamp(x / .55)); n.style.opacity = x < 0 ? 0 : clamp(x / .05); n.style.transform = `scale(${x < 0 ? 0 : .2 + .8 * p})`; });
      labs.forEach((l, i) => { const x = t - [.1, .2][i]; l.style.opacity = clamp(x / .1); });
      const zp = clamp((t - ZIG[0]) / (ZIG[1] - ZIG[0])); const flick = t > ZIG[1] ? .75 + .25 * Math.abs(Math.sin(t * 37) * Math.sin(t * 23)) : 1;
      [zg, zc].forEach(z => { z.setAttribute('stroke-dashoffset', zlen * (1 - zp)); z.style.opacity = zp > 0 ? flick : 0; });
      typeInto(col1, POV1, T1[0], T1[1], t, t < T2[0]); typeInto(col2, POV2, T2[0], T2[1], t, t >= T2[0]);
      if (t < T2[0]) col2.innerHTML = '';
    }
    // --- carte du produit en cours
    const pk = P[id] ? id : null;
    for (const [k, v] of Object.entries(P)) v.card.style.display = k === pk ? 'block' : 'none';
    if (pk) { const c = P[pk].card, x = lt - CARD_IN; let tf = '', o = 1;
      if (x < 0) o = 0;
      else if (P[pk].anim === 'up') { const p = eb(x / .55, 2.4); tf = `translateY(${(1 - p) * 1500}px)`; }
      else if (P[pk].anim === 'turn') { const p = eb(x / .6, 1.8); tf = `translateY(${(1 - p) * 900}px) rotate(${(1 - p) * -28}deg) scale(${.75 + .25 * p})`; }
      else if (P[pk].anim === 'zoom') { const p = el(clamp(x / .7)); o = clamp(x / .06); tf = `scale(${.1 + .9 * p})`; }
      else if (P[pk].anim === 'side') { const p = eb(x / .5, 1.7); tf = `translateX(${(1 - p) * 1300}px) rotate(${(1 - p) * 10}deg)`; }
      const idle = x > .8 ? ` rotate(${Math.sin(lt * 2.2) * 1}deg)` : '';
      c.style.opacity = o; c.style.transform = tf + idle;
      const tag = c.querySelector('.tag'), y = lt - TAG_IN; // étiquette « -10 % » qui apparaît avec un pop
      tag.style.opacity = y < 0 ? 0 : clamp(y / .05); tag.style.transform = `rotate(12deg) scale(${y < 0 ? 0 : .2 + .8 * el(clamp(y / .5))})`; }
    // --- logo, seulement à la fin
    logo.style.display = id === 'logo' ? 'block' : 'none';
    if (id === 'logo') { const p = el(clamp((lt - .04) / .6)); logo.style.opacity = clamp((lt - .04) / .06); logo.style.transform = `scale(${.2 + .8 * p})`; }
    // --- caméra + transitions (toujours plein cadre)
    const drift = 1 + (pk ? .006 : .02) * lt;
    const q = eo(lt / .28); let ftf = '', clip = 'none', fl = 0, zs = 1;
    if (tr === 'zoom') ftf = `scale(${1.3 - .3 * q})`; else if (tr === 'zoomOut') zs = .72 + .28 * q; else if (tr === 'punch') ftf = `scale(${1.06 - .06 * eo(lt / .2)})`;
    else if (tr === 'rot') ftf = `rotate(${(1 - q) * -9}deg) scale(${1.3 - .3 * q})`; else if (tr === 'slideL') ftf = `translateX(${(1 - q) * 1080}px)`;
    else if (tr === 'slideR') ftf = `translateX(${(1 - q) * -1080}px)`; else if (tr === 'wipeUp') clip = `inset(${(1 - q) * 100}% 0 0 0)`;
    else if (tr === 'wipeL') clip = `inset(0 0 0 ${(1 - q) * 100}%)`; else if (tr === 'flash') fl = 1 - clamp(lt / .22);
    const S = drift * zs;
    stage.style.transform = `translate(540px,960px) scale(${S}) translate(-540px,-960px)`;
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
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { SHOTS, C, PROD, POV1, POV2, ZIG, T1, T2, CARD_IN, PILL_IN, TAG_IN }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const NF = Math.round(DUR * FPS);
  if (process.env.CHECK) { // chaque texte visible reste-t-il dans la zone sûre ? (x 80-920 ; y 250-1450) et ne chevauche-t-il pas un autre ?
    const bad = {}, over = {};
    for (let i = 0; i < NF; i++) { const t = i / FPS; await p.evaluate(t => window.frame(t), t);
      const rs = await p.evaluate(() => [...document.querySelectorAll('#txt .w>span, #hook .col .l, #hook .num, #hook .lab, .card .nm, .card .tag, #logo')].filter(e => {
        let n = e; while (n) { if (getComputedStyle(n).display === 'none') return false; n = n.parentElement; } return +getComputedStyle(e).opacity > .5; })
        .map(e => { const r = e.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(e); const rr = range.getBoundingClientRect();
          const R = e.classList.contains('l') ? rr : r; return [e.className + ':' + e.textContent.slice(0, 18), Math.round(R.left), Math.round(R.top), Math.round(R.right), Math.round(R.bottom)]; }));
      for (const [n, l, tp, r, bt] of rs) if (l < 80 || r > 920 || tp < 250 || bt > 1450) (bad[n] = bad[n] || []).push([+t.toFixed(2), l, tp, r, bt]);
      const tx = rs.filter(x => x[0].startsWith(':') || x[0].startsWith('l:'));
      for (let i2 = 0; i2 < tx.length; i2++) for (let j = i2 + 1; j < tx.length; j++) { const A = tx[i2], B = tx[j];
        if (A[1] < B[3] - 4 && B[1] < A[3] - 4 && A[2] < B[4] - 4 && B[2] < A[4] - 4) { const k = A[0] + ' ⟂ ' + B[0]; (over[k] = over[k] || []).push(+t.toFixed(2)); } } }
    for (const [k, v] of Object.entries(bad)) console.log('ZONE', k, v.length, 'images ; ex :', JSON.stringify(v.slice(0, 2)), '…', JSON.stringify(v.slice(-1)));
    for (const [k, v] of Object.entries(over)) console.log('CHEVAUCHE', k, v.length, 'images', v[0], '…', v[v.length - 1]);
    await b.close(); return; }
  if (process.env.FRAMES) { for (const t of process.env.FRAMES.split(',').map(Number)) { await p.evaluate(t => window.frame(t), t); await p.screenshot({ path: path.join(process.env.SNAP || out, `f-${t.toFixed(2)}.png`) }); } await b.close(); return; }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < NF; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], { stdio: 'inherit' });
  fs.unlinkSync(video); console.log('ok', final);
})();
