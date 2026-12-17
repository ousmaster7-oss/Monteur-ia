// « Le Cadeau Djolof » : promo de Noël 1080x1920, 30 i/s, 17 s. Signature Djolof Boutik :
// plans de 0,4 à 1 s, texte animé, un bruitage à chaque coupe, vert sapin / vert clair / crème + rouge et or en accents.
// Aucune musique dans le fichier (le propriétaire ajoute un son tendance dans TikTok/Instagram) ; bruitages à -20 LUFS.
// Usage : node cadeau.cjs [--lancement]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname, LANC = process.argv.includes('--lancement');
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT7 = b64('fonts/fredoka-latin-700-normal.woff2', 'font/woff2'), FONT6 = b64('fonts/fredoka-latin-600-normal.woff2', 'font/woff2');
const LOGO = b64('../marque/logo-transparent.png');
const PROD = [['olay.png', 'Duo Olay Éclat'], ['cicaplast-duo.png', 'Duo Cicaplast'], ['anua-double.png', 'Double nettoyage Anua'], ['effaclar-duo.png', 'Effaclar Duo']]
  .map(([f, n]) => [b64('produits/' + f), n]);
const C = { sapin: '#2F3B28', nuit: '#1F2A18', clair: '#D9E4C8', creme: '#F3F5EE', rouge: '#C8102E', or: '#E9B949' };
const FPS = 30, DUR = 17;

// plans : [début, fin, id, transition d'entrée]  (jamais deux fois la même transition à la suite)
const SHOTS = [
  [0.00, 0.90, 'chute', 'none'], [0.90, 2.00, 'psst', 'zoom'], [2.00, 2.70, 'ruban', 'slideL'], [2.70, 3.40, 'couvercle', 'rot'],
  [3.40, 4.00, 'lumiere', 'zoomOut'], [4.00, 4.90, 'logo', 'flash'], [4.90, 6.00, 'logoBig', 'zoom'],
  [6.00, 6.80, 'moins10', 'wipeUp'], [6.80, 7.60, 'des15', 'rot'], [7.60, 8.40, 'fcfa', 'slideR'], [8.40, 9.00, 'recap', 'zoomOut'],
  [9.00, 9.75, 'p0', 'dealR'], [9.75, 10.50, 'p1', 'dealL'], [10.50, 11.25, 'p2', 'dealR'], [11.25, 12.00, 'p3', 'dealL'],
  [12.00, 12.95, 'camion1', 'wipeL'], [12.95, 14.00, 'camion2', 'zoom'], [14.00, 14.80, 'ferme', 'flash'], [14.80, 15.70, 'promo', 'rot'], [15.70, 17.00, 'site', 'zoomOut'],
];
// bruitages : un à chaque coupe + ceux demandés dans le brief
const CUT = { zoom: 'swish', slideL: 'dechirure', rot: 'whoosh', zoomOut: 'scintille', flash: 'whoosh', wipeUp: 'swish', slideR: 'swish', dealR: 'swipe', dealL: 'swipe', wipeL: 'swish' };
const EV = [[0.0, 'chute'], [0.42, 'boum'], [0.46, 'boing'], [2.72, 'pop', 1.2], [4.30, 'ding'], [6.05, 'pop', 1.3], [6.85, 'pop'], [7.12, 'pop', 1.2],
  [7.65, 'pop'], [7.95, 'pop'], [8.42, 'caisse'], [12.0, 'moteur'], [13.25, 'klaxon'], [14.30, 'boum', .7], [14.52, 'pop', 1.2], [14.55, 'grelots'],
  [15.72, 'ding', 1.1], [15.75, 'grelots', .8], [0.95, 'pop', .7], [1.30, 'pop', .6]];
SHOTS.forEach(([a, , , tr]) => { if (a > 0) EV.push([Math.max(0, a - .04), CUT[tr]]); });

const BOX = `<svg viewBox="0 0 500 560" width="500" height="560" style="overflow:visible">
 <defs><linearGradient id="gold" x1="0" x2="1"><stop offset="0" stop-color="#F6D57A"/><stop offset=".5" stop-color="${C.or}"/><stop offset="1" stop-color="#B98A22"/></linearGradient>
 <linearGradient id="red" x1="0" x2="1"><stop offset="0" stop-color="#E0203F"/><stop offset=".7" stop-color="${C.rouge}"/><stop offset="1" stop-color="#9E0C24"/></linearGradient></defs>
 <g id="body"><rect x="40" y="230" width="420" height="320" rx="20" fill="url(#red)"/><rect x="40" y="230" width="420" height="34" fill="#7E0A1D" opacity=".55"/>
  <g id="band"><rect x="224" y="230" width="52" height="320" fill="url(#gold)"/><rect x="232" y="230" width="8" height="320" fill="#fff" opacity=".35"/></g></g>
 <g id="lid"><rect x="20" y="150" width="460" height="92" rx="18" fill="url(#red)"/><rect x="20" y="214" width="460" height="28" rx="10" fill="#9E0C24" opacity=".5"/>
  <g id="lidband"><rect x="221" y="150" width="58" height="92" fill="url(#gold)"/><rect x="229" y="150" width="9" height="92" fill="#fff" opacity=".35"/></g></g>
 <g id="bow"><ellipse cx="190" cy="112" rx="78" ry="40" transform="rotate(-18 190 112)" fill="url(#gold)" stroke="#9C7416" stroke-width="6"/>
  <ellipse cx="310" cy="112" rx="78" ry="40" transform="rotate(18 310 112)" fill="url(#gold)" stroke="#9C7416" stroke-width="6"/>
  <path d="M235 140 L190 205 L215 208 L240 150 Z M265 140 L310 205 L285 208 L260 150 Z" fill="${C.or}" stroke="#9C7416" stroke-width="5"/>
  <circle cx="250" cy="138" r="30" fill="url(#gold)" stroke="#9C7416" stroke-width="6"/></g>
</svg>`;
const TRUCK = `<svg viewBox="0 0 340 200" width="620" style="overflow:visible"><g stroke="${C.nuit}" stroke-width="8" stroke-linejoin="round">
 <rect x="10" y="20" width="200" height="130" rx="16" fill="${C.creme}"/><path d="M210 60h62l52 52v38H210z" fill="${C.rouge}"/><path d="M226 74h40l38 38h-78z" fill="#CFE8F2" stroke-width="6"/>
 <circle cx="70" cy="156" r="28" fill="#222"/><circle cx="70" cy="156" r="10" fill="${C.clair}" stroke-width="5"/><circle cx="268" cy="156" r="28" fill="#222"/><circle cx="268" cy="156" r="10" fill="${C.clair}" stroke-width="5"/></g>
 <rect x="98" y="24" width="24" height="122" fill="${C.or}"/><rect x="14" y="74" width="192" height="22" fill="${C.or}"/>
 <path d="M110 70c-14-22-40-24-38-10 2 10 24 10 38 10zM110 70c14-22 40-24 38-10-2 10-24 10-38 10z" fill="${C.or}" stroke="#9C7416" stroke-width="4"/></svg>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:700;src:url(${FONT7})} @font-face{font-family:F;font-weight:600;src:url(${FONT6})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:F,sans-serif;font-weight:700}
#frame{position:absolute;inset:0;overflow:hidden}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
#glow{position:absolute;left:540px;top:900px;width:0;height:0}
#glow .cone{position:absolute;left:-330px;top:-1100px;width:660px;height:1100px;clip-path:polygon(28% 0,72% 0,92% 100%,8% 100%);background:linear-gradient(to top,rgba(255,214,120,.85),rgba(255,214,120,0))}
#glow .halo{position:absolute;left:-520px;top:-420px;width:1040px;height:620px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,220,130,.9),rgba(255,200,90,.35) 55%,transparent)}
#card{position:absolute;left:540px;top:0;width:720px;margin-left:-360px;padding:46px 40px;background:${C.creme};border-radius:44px;box-shadow:0 30px 60px rgba(0,0,0,.35)}
#card img{width:100%;display:block}
#boxw{position:absolute;left:290px;top:0;width:500px;height:560px;transform-origin:50% 100%}
#boxw g{transform-box:fill-box;transform-origin:50% 50%}
#road{position:absolute;left:0;right:0;top:1180px;height:170px;background:${C.nuit}}
#road i{position:absolute;top:78px;height:14px;width:110px;background:${C.clair};border-radius:7px;opacity:.7}
#truck{position:absolute;left:0;top:930px}
#txt{position:absolute;left:80px;right:160px;top:0;bottom:0}
.w{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1}
.w span{display:inline-block}
.pill{display:inline-block;border-radius:999px;padding:18px 46px 24px}
.emo{font-family:'Noto Color Emoji'}
#deck{position:absolute;inset:0}
.pc{position:absolute;left:540px;top:930px;width:620px;height:820px;margin:-410px 0 0 -310px;background:#fff;border-radius:44px;box-shadow:0 26px 50px rgba(31,42,24,.28);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:40px 30px 46px}
.pc img{max-width:86%;max-height:560px;object-fit:contain;margin-bottom:auto;margin-top:20px}
.pc b{font-size:52px;color:${C.nuit};white-space:nowrap}
#flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
canvas{position:absolute;inset:0;pointer-events:none}
</style>
<div id="frame"><div id="stage"><div id="road"></div><div id="truck">${TRUCK}</div><div id="glow"><div class="halo"></div><div class="cone"></div></div><div id="card"><img src="${LOGO}"></div><div id="boxw">${BOX}</div></div>
<div id="deck"></div><canvas id="fx" width="1080" height="1920"></canvas><div id="txt"></div></div><div id="flash"></div>`;

function page(cfg) {
  const { SHOTS, C, PROD, LANC } = cfg;
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3), ei = x => Math.pow(clamp(x), 2);
  const eb = (x, c = 2.0) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const el = x => x === 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * 2.094) + 1; // élastique
  const frame = $('#frame'), stage = $('#stage'), txt = $('#txt'), deck = $('#deck'), flash = $('#flash');
  const boxw = $('#boxw'), lid = $('#lid'), bow = $('#bow'), band = $('#band'), lidband = $('#lidband'), card = $('#card'), glow = $('#glow'), road = $('#road'), truck = $('#truck');
  for (let i = 0; i < 12; i++) road.insertAdjacentHTML('beforeend', `<i style="left:${i * 200}px"></i>`);
  const BG = { chute: C.nuit, psst: C.nuit, ruban: C.nuit, couvercle: C.nuit, lumiere: C.nuit, logo: C.nuit, logoBig: C.sapin, moins10: C.creme, des15: C.creme, fcfa: C.creme, recap: C.creme,
    p0: C.clair, p1: C.clair, p2: C.clair, p3: C.clair, camion1: C.sapin, camion2: C.sapin, ferme: C.nuit, promo: C.nuit, site: C.nuit };

  // ---- textes par plan : [html, animation, délai, top]  animations : bounce | slam | slideL | slideR | drop | zoom | still
  const W = (h, a, d, top, style = '') => ({ h, a, d, top, style });
  const big = (s, c) => `font-size:${s}px;color:${c}`;
  const pill = (t, bg, fg, s) => `<span class="pill" style="background:${bg};color:${fg};font-size:${s}px">${t}</span>`;
  const T = {
    psst: [W('Psst…', 'bounce', .05, 250, big(150, C.creme)), W('un cadeau', 'slideL', .38, 430, big(110, C.clair)), W('pour toi <span class="emo">🎁</span>', 'slideR', .58, 560, big(110, C.clair))],
    moins10: [W('-10 %', 'slam', 0, 640, big(330, C.rouge) + ';text-shadow:10px 12px 0 ' + C.clair)],
    des15: [W('-10 %', 'still', 0, 300, big(170, C.rouge)), W('dès', 'bounce', .05, 620, big(120, C.sapin)), W('15 000', 'zoom', .32, 760, big(250, C.nuit))],
    fcfa: [W('15 000', 'still', 0, 440, big(250, C.nuit)), W('FCFA', 'drop', .05, 730, big(170, C.sapin)), W("d'achat", 'bounce', .35, 930, big(120, C.rouge))],
    recap: [W('-10 %', 'zoom', 0, 420, big(300, C.rouge)), W(pill('dès 15 000 FCFA d’achat', C.sapin, C.creme, 66), 'bounce', .12, 800)],
    p0: [W('Idées cadeaux <span class="emo">🎄</span>', 'bounce', .05, 260, big(84, C.sapin))],
    camion1: [W('Livraison', 'slideL', .05, 330, big(140, C.creme)), W('offerte', 'slideR', .2, 480, big(150, C.or))],
    camion2: [W('Livraison offerte', 'still', 0, 300, big(96, C.creme)), W(pill('dès 30 000 FCFA', C.rouge, '#fff', 76), 'bounce', .05, 450), W('à Dakar', 'drop', .3, 610, big(84, C.clair))],
    promo: [W('Promo de Noël', 'bounce', .05, 330, big(126, C.creme)), W(pill(LANC ? 'c’est parti !' : 'dès le 21 décembre', C.clair, C.nuit, 70), 'slideL', .3, 520)],
    site: [W('Promo de Noël', 'still', 0, 330, big(100, C.creme)), W(pill('djolofboutiksn.com', C.creme, C.nuit, 76), 'zoom', .08, 500)],
  };
  T.p1 = T.p2 = T.p3 = [W(T.p0[0].h, 'still', 0, 260, T.p0[0].style)];
  // caméra (point visé, échelle) par plan
  const CAM = { chute: [540, 960, 1], psst: [540, 880, 1.2], ruban: [540, 800, 1.9], couvercle: [540, 900, 1.15], lumiere: [540, 940, .92], logo: [540, 900, 1],
    logoBig: [540, 500, 1.2], ferme: [540, 1000, 1.08], promo: [540, 1160, .82], site: [540, 1280, .72], camion1: [540, 960, 1], camion2: [540, 960, 1] };

  // ---- particules : étincelles dorées + confettis (déterministes)
  let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const sparks = Array.from({ length: 70 }, () => ({ x: 380 + r() * 320, v: 260 + r() * 420, ph: r(), s: 6 + r() * 16, dx: (r() - .5) * 260 }));
  const COLS = [C.rouge, C.or, C.clair, '#fff', C.sapin];
  const conf = Array.from({ length: 110 }, () => ({ x: r() * 1080, y: r() * 1920, w: 12 + r() * 14, h: 7 + r() * 8, v: 200 + r() * 260, sp: r() * 8 - 4, c: COLS[(r() * 5) | 0], ph: r() * 6 }));
  const cv = $('#fx'), cx = cv.getContext('2d');
  const star = (x, y, s, a) => { cx.globalAlpha = a; cx.fillStyle = '#FFE7A3'; cx.beginPath(); cx.moveTo(x, y - s); cx.quadraticCurveTo(x, y, x + s, y); cx.quadraticCurveTo(x, y, x, y + s); cx.quadraticCurveTo(x, y, x - s, y); cx.quadraticCurveTo(x, y, x, y - s); cx.fill(); };
  const particles = (t, id, cam) => {
    cx.clearRect(0, 0, 1080, 1920); cx.globalAlpha = 1;
    if (['couvercle', 'lumiere', 'logo', 'logoBig', 'ferme'].includes(id)) {
      const t0 = 2.8; if (t > t0) for (const p of sparks) { const age = ((t - t0) * p.v / 900 + p.ph) % 1; const wy = 880 - age * 900, wx = p.x + p.dx * age;
        const [fx, fy, s] = cam; const X = 540 + (wx - fx) * s, Y = 960 + (wy - fy) * s; star(X, Y, p.s * s * (1 - age * .6), (1 - age) * .95); } }
    if (['recap', 'site', 'ferme', 'promo', 'moins10', 'des15', 'fcfa'].includes(id)) for (const p of conf) { const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 30;
      cx.save(); cx.globalAlpha = 1; cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
  };

  const BOXTOP = 1240 - 560; // la boîte posée : bas à y=1240
  const fit = e => { let s = parseFloat(e.style.fontSize || getComputedStyle(e).fontSize); while (e.scrollWidth > txt.clientWidth && s > 30) { s -= 4; e.style.fontSize = s + 'px'; } };
  let curId = null, words = [];
  const setText = id => { txt.innerHTML = ''; words = (T[id] || []).map(w => { const d = document.createElement('div'); d.className = 'w'; d.style.cssText = `top:${w.top}px;${w.style}`; d.innerHTML = `<span>${w.h}</span>`; txt.appendChild(d); fit(d); return { e: d.firstChild, ...w }; }); };
  const animWord = (w, lt) => { const x = lt - w.d; let o = 1, tf = '';
    if (w.a === 'still') { o = 1; }
    else if (x < 0) o = 0;
    else if (w.a === 'bounce') { const p = eb(x / .45, 2.6); o = clamp(x / .08); tf = `translateY(${(1 - p) * 160}px) scale(${.6 + .4 * p})`; }
    else if (w.a === 'slam') { const p = eo(x / .2); o = clamp(x / .05); tf = `scale(${2.6 - 1.6 * p}) rotate(${(1 - p) * -8}deg)`; }
    else if (w.a === 'zoom') { const p = el(clamp(x / .6)); o = clamp(x / .08); tf = `scale(${.2 + .8 * p})`; }
    else if (w.a === 'drop') { const p = eb(x / .4, 2.2); o = clamp(x / .06); tf = `translateY(${(1 - p) * -200}px)`; }
    else if (w.a === 'slideL' || w.a === 'slideR') { const p = eb(x / .38, 1.6), s = w.a === 'slideL' ? -1 : 1; o = 1; tf = `translateX(${(1 - p) * 1100 * s}px) skewX(${(1 - p) * 18 * s}deg)`; }
    w.e.style.opacity = o; w.e.style.transform = tf; };

  // boîte : état continu selon le temps global
  const boxState = (t, id) => {
    let y = BOXTOP, rot = 0, sx = 1, sy = 1, lidY = 0, lidR = 0, lidO = 1, bowS = 1, bowR = 0, bandO = 1, lidBandO = 1;
    if (t < .42) { y = BOXTOP - 1500 * (1 - ei(t / .42)); }
    else if (t < 1.0) { const k = (t - .42) / .58; sy = 1 - .2 * Math.exp(-k * 6) * Math.cos(k * 18); sx = 2 - sy; y = BOXTOP - 70 * Math.abs(Math.sin(k * Math.PI)) * Math.exp(-k * 2.5); }
    if (t >= .9 && t < 2.0) rot = Math.sin(t * 46) * (2 + 3 * (t - .9));
    if (t >= 2.0) { const k = clamp((t - 2.0) / .55); bowS = 1 - eo(k); bowR = k * 160; lidBandO = 1 - k; bandO = 1 - clamp((t - 2.25) / .4); }
    if (t >= 2.72) { const k = clamp((t - 2.72) / .6); lidY = -1300 * eo(k); lidR = 50 * k; }
    if (id === 'ferme' || id === 'promo' || id === 'site') { // le couvercle revient avec un nœud doré
      const k = clamp((t - 14.0) / .3); lidY = -1300 * (1 - ei(k)); lidR = 20 * (1 - k); lidO = 1; lidBandO = 1; bandO = 1;
      const b = clamp((t - 14.5) / .5); bowS = el(b); bowR = (1 - b) * -90;
      if (t > 14.3 && t < 14.7) { const q = (t - 14.3) / .4; sy = 1 - .12 * Math.exp(-q * 5) * Math.cos(q * 16); sx = 2 - sy; } }
    boxw.style.transform = `translateY(${y}px) rotate(${rot}deg) scale(${sx},${sy})`;
    lid.style.transform = `translateY(${lidY}px) rotate(${lidR}deg)`; lid.style.opacity = lidO;
    bow.style.transform = `translateY(${lidY}px) rotate(${bowR}deg) scale(${bowS})`; band.style.opacity = bandO; lidband.style.opacity = lidBandO;
    // lumière dorée + carte du logo
    const g = id === 'ferme' ? clamp(1 - (t - 14.0) / .3) : clamp((t - 2.85) / .35) * (t < 6 ? 1 : 0);
    glow.style.opacity = g * (.85 + .15 * Math.sin(t * 9)); glow.style.top = BOXTOP + 236 + 'px';
    const cIn = clamp((t - 4.0) / .7), cy = BOXTOP + 260 - 620 * eb(cIn, 1.4);
    card.style.top = cy + 'px'; card.style.transform = `scale(${.45 + .55 * eo(cIn) + (t > 4.9 ? .04 * Math.sin((t - 4.9) * 6) : 0)})`; card.style.opacity = t >= 4.0 && t < 6 ? 1 : 0;
  };

  window.frame = t => {
    const si = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [a, b, id, tr] = SHOTS[si < 0 ? SHOTS.length - 1 : si]; const lt = t - a;
    if (id !== curId) { curId = id; setText(id); }
    const prev = SHOTS[Math.max(0, si - 1)][2];
    document.body.style.background = BG[prev]; frame.style.background = BG[id];
    // éléments visibles selon le plan
    const isBox = ['chute', 'psst', 'ruban', 'couvercle', 'lumiere', 'logo', 'logoBig', 'ferme', 'promo', 'site'].includes(id), isTruck = id.startsWith('camion');
    boxw.style.display = isBox && id !== 'logoBig' ? 'block' : 'none'; glow.style.display = isBox ? 'block' : 'none'; card.style.display = isBox ? 'block' : 'none';
    road.style.display = truck.style.display = isTruck ? 'block' : 'none';
    if (isBox) boxState(t, id);
    if (id === 'logoBig') { card.style.top = (BOXTOP + 260 - 620) + 'px'; card.style.transform = `scale(${1.02 + .03 * Math.sin(lt * 6)}) rotate(${Math.sin(lt * 3) * 1.5}deg)`; card.style.opacity = 1; glow.style.opacity = .9; }
    if (isTruck) { const k = (t - 12.0) / 2.0, x = -700 + 1900 * (k < .45 ? eo(k / .45) * .5 : .5 + ei((k - .45) / .55) * .5);
      truck.style.transform = `translateX(${x}px) translateY(${Math.abs(Math.sin(t * 22)) * -8}px)`;
      road.querySelectorAll('i').forEach((r, i) => r.style.transform = `translateX(${-((t * 900) % 200)}px)`); }
    // produits : cartes distribuées
    if (id[0] === 'p' && id.length === 2) { const n = +id[1];
      if (deck.childElementCount !== n + 1) deck.innerHTML = PROD.slice(0, n + 1).map(([s, nm], i) => `<div class="pc" data-i="${i}"><img src="${s}"><b>${nm}</b></div>`).join('');
      deck.querySelectorAll('.pc').forEach((c, i) => { const side = i % 2 ? -1 : 1, rest = (i % 2 ? -1 : 1) * (2 + i);
        if (i < n) { c.style.transform = `rotate(${rest}deg) scale(.96)`; c.style.filter = 'brightness(.95)'; return; }
        const p = eb(lt / .36, 1.4); c.style.transform = `translateX(${(1 - p) * 1300 * side}px) rotate(${rest + (1 - p) * 25 * side}deg)`; });
    } else if (deck.childElementCount) deck.innerHTML = '';
    // caméra
    const [fx, fy, s] = CAM[id] || [540, 960, 1]; const drift = 1 + .025 * lt;
    stage.style.transform = `translate(540px,960px) scale(${s * drift}) translate(${-fx}px,${-fy}px)`;
    // transition d'entrée du plan
    const q = eo(lt / .28); let ftf = '', clip = 'none', fl = 0;
    if (tr === 'zoom') ftf = `scale(${1.3 - .3 * q})`;
    else if (tr === 'zoomOut') ftf = `scale(${.75 + .25 * q})`;
    else if (tr === 'rot') ftf = `rotate(${(1 - q) * -9}deg) scale(${1.18 - .18 * q})`;
    else if (tr === 'slideL') ftf = `translateX(${(1 - q) * 1080}px)`;
    else if (tr === 'slideR') ftf = `translateX(${(1 - q) * -1080}px)`;
    else if (tr === 'wipeUp') clip = `inset(${(1 - q) * 100}% 0 0 0)`;
    else if (tr === 'wipeL') clip = `inset(0 0 0 ${(1 - q) * 100}%)`;
    else if (tr === 'flash') fl = 1 - clamp(lt / .22);
    frame.style.transform = ftf; frame.style.clipPath = clip; flash.style.opacity = fl * .9;
    words.forEach(w => animWord(w, lt));
    particles(t, id, [fx, fy, s * drift]);
  };
}

(async () => {
  const out = path.join(DIR, 'out'); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.join(DIR, 'audio'), { recursive: true });
  const tag = 'cadeau' + (LANC ? '-lancement' : ''), video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}-bruitages.json`), wav = path.join(DIR, 'audio', `${tag}-bruitages.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  execFileSync('python3', [path.join(DIR, 'bruitages.py'), wav, String(DUR), evf], { stdio: 'inherit' });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { SHOTS, C, PROD, LANC }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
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
