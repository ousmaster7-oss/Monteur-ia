// « Le Cadeau Djolof » v3 (retours du propriétaire du 18/12 sur la v2) :
//  - plus de guirlande lumineuse, quelques confettis discrets seulement ;
//  - le camion roule sur une route (tirets qui défilent, roues qui tournent), fond uni derrière lui ;
//  - transitions toujours plein cadre (le « PROMO !!! » ne laisse plus voir de cadre) ;
//  - machine à sous sur 90 % de la largeur : 5 grosses cases jaunes, lettres noires, arrêt une par une ;
//  - nouvelle fin : PROMO DE NOËL, boîte ouverte + étoile -10%, bandeau, bouton, site, petit logo.
// 1080x1920, 30 i/s, 17 s. Un bruitage à chaque coupe, pas de musique (bruitages à -20 LUFS).
// Usage : node cadeau3.cjs   (CODE=DJO10 par défaut)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT7 = b64('fonts/fredoka-latin-700-normal.woff2', 'font/woff2');
const LOGO = b64('../marque/logo-transparent.png');
const CODE = process.env.CODE || 'DJO10';
const C = { orange: '#FF7A1A', jaune: '#FFC21A', rose: '#FF4F8B', rouge: '#E3202F', or: '#F2B830', sapin: '#2F3B28', vert: '#3E8E3A', creme: '#FFF6E5', brun: '#5A0A12', noir: '#141414' };
const FPS = 30, DUR = 17, END = 14.0;

const SHOTS = [ // [début, fin, id, transition]
  [0.00, 0.90, 'arrive', 'none'], [0.90, 1.90, 'frein', 'zoom'], [1.90, 2.50, 'depot', 'rot'], [2.50, 3.10, 'depart', 'zoomOut'],
  [3.10, 3.70, 'tremble', 'zoom'], [3.70, 4.30, 'pop', 'flash'], [4.30, 5.00, 'promo', 'zoomOut'],
  [5.00, 5.80, 'moins10', 'wipeUp'], [5.80, 6.60, 'des15', 'rot'], [6.60, 7.30, 'fcfa', 'slideR'], [7.30, 8.00, 'achat', 'zoom'],
  [8.00, 9.00, 'camionA', 'wipeL'], [9.00, 10.00, 'camionB', 'slideL'],
  [10.00, 10.80, 'code', 'zoomOut'], [10.80, 11.50, 'levier', 'zoom'], [11.50, 12.30, 'rouleaux', 'rot'], [12.30, 13.10, 'stop', 'slideR'], [13.10, 14.00, 'saisir', 'zoomOut'],
  [END, 17.00, 'fin', 'flash'],
];
const STOPS = [11.70, 11.95, 12.20, 12.45, 12.70], JACKPOT = 12.80, LEVER = 10.85;
// fin : chaque élément arrive l'un après l'autre (secondes après END)
const FIN = { promo: .05, noel: .30, boite: .60, etoile: .90, bandeau: 1.20, bouton: 1.50, site: 1.80, logo: 2.10 };
const CUT = { zoom: 'swish', rot: 'whoosh', zoomOut: 'swish', flash: 'whoosh', wipeUp: 'swish', slideR: 'swipe', slideL: 'swipe', wipeL: 'swish' };
const EV = [[0.0, 'moteur_accel'], [0.9, 'freins'], [2.28, 'boum'], [2.45, 'moteur_loin'], [3.12, 'tremble'], [3.70, 'petard'], [3.72, 'pop', 1.2], [3.82, 'foule'],
  [4.32, 'scintille'], [5.02, 'pop', 1.4], [5.85, 'pop'], [6.15, 'pop', 1.2], [6.65, 'pop'], [7.38, 'caisse'], [8.0, 'moteur'], [9.2, 'klaxon'],
  [10.3, 'pop'], [LEVER, 'levier'], [10.95, 'rouleaux'], ...STOPS.map(t => [t, 'clac']), [JACKPOT, 'jackpot'], [13.15, 'pop'],
  [END + .02, 'grelots', .8], ...Object.entries(FIN).filter(([k]) => k !== 'logo').map(([, d], i) => [END + d, 'pop', 1 + (i % 2) * .2]), [END + FIN.logo, 'ding', 1.1]];
SHOTS.forEach(([a, , , tr]) => { if (a > 0) EV.push([Math.max(0, a - .03), CUT[tr], .7]); });

const wheel = cx => `<g class="wh" data-cx="${cx}"><circle cx="${cx}" cy="162" r="29" fill="#2a2a2a" stroke="${C.brun}" stroke-width="6"/><circle cx="${cx}" cy="162" r="15" fill="#d9d9d9"/>
 <path d="M${cx} 147v30M${cx - 15} 162h30" stroke="#555" stroke-width="5"/><circle cx="${cx}" cy="162" r="5" fill="#555"/></g>`;
const TRUCK = `<svg viewBox="0 0 340 210" width="640" style="overflow:visible;display:block"><g stroke="${C.brun}" stroke-width="8" stroke-linejoin="round">
 <rect x="10" y="20" width="205" height="135" rx="16" fill="${C.rouge}"/><path d="M215 62h60l54 54v40H215z" fill="#B3121F"/><path d="M231 76h38l40 40h-78z" fill="#CFE8F2" stroke-width="6"/></g>
 <rect x="100" y="24" width="24" height="127" fill="${C.or}"/><rect x="14" y="76" width="197" height="22" fill="${C.or}"/>
 <path d="M112 72c-14-22-40-24-38-10 2 10 24 10 38 10zM112 72c14-22 40-24 38-10-2 10-24 10-38 10z" fill="${C.or}" stroke="#9C7416" stroke-width="4"/>
 <path d="M30 38l14-14 14 14zM170 38l14-14 14 14z" fill="${C.vert}" stroke="${C.brun}" stroke-width="3"/>${wheel(72)}${wheel(272)}</svg>`;
const DEFS = `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#FBE08A"/><stop offset=".5" stop-color="${C.or}"/><stop offset="1" stop-color="#B98A22"/></linearGradient>
 <linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#F0304A"/><stop offset=".7" stop-color="${C.rouge}"/><stop offset="1" stop-color="#A3101C"/></linearGradient></defs>`;
const BODY = `<rect x="40" y="230" width="420" height="320" rx="20" fill="url(#r)" stroke="${C.brun}" stroke-width="6"/><rect x="224" y="233" width="52" height="314" fill="url(#g)"/>`;
const LID = `<rect x="20" y="150" width="460" height="92" rx="18" fill="url(#r)" stroke="${C.brun}" stroke-width="6"/><rect x="221" y="153" width="58" height="86" fill="url(#g)"/>
  <ellipse cx="190" cy="112" rx="78" ry="40" transform="rotate(-18 190 112)" fill="url(#g)" stroke="#9C7416" stroke-width="6"/><ellipse cx="310" cy="112" rx="78" ry="40" transform="rotate(18 310 112)" fill="url(#g)" stroke="#9C7416" stroke-width="6"/>
  <path d="M236 150 L205 205 L228 208 L248 160 Z M264 150 L295 205 L272 208 L252 160 Z" fill="${C.vert}" stroke="${C.brun}" stroke-width="4"/><circle cx="250" cy="138" r="30" fill="url(#g)" stroke="#9C7416" stroke-width="6"/>`;
const BOX = `<svg viewBox="0 0 500 560" width="500" height="560" style="overflow:visible"><g id="body">${BODY}</g><g id="lid">${LID}</g></svg>`;
// boîte ouverte pour la fin : couvercle soulevé et penché, ruban qui dépasse
const BOX_OPEN = `<svg viewBox="0 0 500 560" width="280" height="314" style="overflow:visible"><g>${BODY}
  <path d="M250 232 C 200 160 150 150 120 120 M250 232 C 300 170 350 160 380 128" stroke="${C.or}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <ellipse cx="250" cy="236" rx="206" ry="16" fill="#7A0B14"/></g>
  <g transform="translate(-150 -40) rotate(-24 250 196)">${LID}</g></svg>`;
const STAR = (() => { let d = ''; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + i * Math.PI / 10, r = i % 2 ? 72 : 98; d += (i ? 'L' : 'M') + (100 + r * Math.cos(a)).toFixed(1) + ' ' + (100 + r * Math.sin(a)).toFixed(1); }
  return `<svg viewBox="0 0 200 200" width="200" height="200" style="overflow:visible"><path d="${d}Z" fill="${C.jaune}" stroke="${C.noir}" stroke-width="9" stroke-linejoin="round"/>
  <text x="100" y="122" text-anchor="middle" font-family="F" font-weight="700" font-size="62" fill="${C.noir}" stroke="${C.noir}" stroke-width="3">-10%</text></svg>`; })();
const REEL_CH = ['A', '7', 'K', '3', 'B', '9', 'X', '5', 'M', '2', 'Z', '8'];
const SLOT = `<div id="slot"><div class="crown">JACKPOT</div><div class="frame2"><div class="win">${CODE.split('').map((c, i) =>
  `<div class="reel"><div class="strip" data-i="${i}">${[...REEL_CH, ...REEL_CH, c].map(x => `<div class="sym">${x}</div>`).join('')}</div></div>`).join('')}</div></div>
  <div class="base"></div><div id="lever"><div class="rod"></div><div class="knob"></div></div></div>`;
const ENDHTML = `<div id="end">
  <div class="e" id="eP" style="top:258px"><span class="big" style="color:#fff;font-size:220px">PROMO</span></div>
  <div class="e" id="eN" style="top:452px"><span class="big" style="color:${C.jaune};font-size:180px">DE NOËL</span></div>
  <div class="e" id="eB" style="top:655px">${BOX_OPEN}</div>
  <div id="eS">${STAR}</div>
  <div class="e" id="eD" style="top:990px"><span class="bandeau">DÈS LE 21 DÉCEMBRE</span></div>
  <div class="e" id="eJ" style="top:1110px"><span class="bouton">J’EN PROFITE</span></div>
  <div class="e" id="eW" style="top:1236px"><span class="site">djolofboutiksn.com</span></div>
  <div class="e" id="eL" style="top:1314px"><span class="logo"><img src="${LOGO}"></span></div></div>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:700;src:url(${FONT7})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:F,sans-serif;font-weight:700}
#frame{position:absolute;inset:0;overflow:hidden}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
#road{position:absolute;left:-700px;width:2480px;top:1330px;height:1300px;background:#3B3B40;border-top:14px solid #5E5E66}
#road .dash{position:absolute;left:0;right:0;top:250px;height:20px;background:repeating-linear-gradient(90deg,#fff 0 110px,transparent 110px 200px)}
#road .edge{position:absolute;left:0;right:0;top:420px;height:10px;background:#E8E8E8}
#truck{position:absolute;left:0;top:1110px;width:640px;transform-origin:512px 359px}
.dust{position:absolute;width:90px;height:90px;border-radius:50%;background:rgba(255,246,229,.75)}
#boxw{position:absolute;left:365px;top:0;width:500px;height:560px;transform-origin:50% 100%}
#boxw g{transform-box:fill-box;transform-origin:50% 50%}
#promoTxt{position:absolute;left:0;width:1080px;text-align:center;font-size:200px;transform-origin:50% 50%;color:${C.jaune};-webkit-text-stroke:16px ${C.brun};paint-order:stroke fill;text-shadow:10px 14px 0 ${C.brun};line-height:1;white-space:nowrap}
#slot{position:absolute;left:54px;top:545px;width:972px}
#slot .crown{position:absolute;left:50%;top:-82px;transform:translateX(-50%);padding:6px 46px 14px;border-radius:30px 30px 0 0;background:${C.noir};color:${C.jaune};font-size:66px;letter-spacing:6px;line-height:1}
#slot .frame2{position:relative;padding:22px;border-radius:36px;background:${C.or};border:10px solid ${C.noir};box-shadow:0 18px 0 rgba(60,0,8,.35)}
#slot .win{display:flex;gap:14px;padding:14px;border-radius:22px;background:${C.noir}}
.reel{flex:1;height:240px;overflow:hidden;border-radius:14px;border:8px solid ${C.noir};background:${C.jaune}}
.strip{will-change:transform}
.sym{height:224px;display:flex;align-items:center;justify-content:center;font-size:190px;color:${C.noir};-webkit-text-stroke:6px ${C.noir};line-height:1}
#slot .base{height:40px;margin:0 140px;background:${C.noir};border-radius:0 0 30px 30px}
#lever{position:absolute;right:36px;top:-200px;width:56px;height:200px;transform-origin:50% 100%}
#lever .rod{position:absolute;left:19px;top:40px;width:18px;height:160px;background:#B9BEC4;border:5px solid ${C.noir};border-radius:9px}
#lever .knob{position:absolute;left:0;top:0;width:56px;height:56px;border-radius:50%;background:${C.rouge};border:7px solid ${C.noir}}
#txt,#end{position:absolute;left:80px;right:160px;top:0;bottom:0;transform-origin:50% 50%}
.w,.e{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1}
.w span,.e>span,.e>svg{display:inline-block}
.o{-webkit-text-stroke:12px ${C.brun};paint-order:stroke fill;text-shadow:8px 10px 0 ${C.brun}}
.pill{display:inline-block;border-radius:999px;padding:18px 48px 24px;border:7px solid ${C.brun};box-shadow:8px 10px 0 ${C.brun}}
.emo{font-family:'Noto Color Emoji';-webkit-text-stroke:0;text-shadow:none}
.big{-webkit-text-stroke:18px ${C.noir};paint-order:stroke fill;text-shadow:9px 12px 0 ${C.noir};letter-spacing:2px}
.bandeau{background:${C.jaune};color:${C.noir};font-size:62px;padding:16px 34px 22px;border:7px solid ${C.noir};box-shadow:8px 10px 0 rgba(0,0,0,.35)}
.bouton{background:${C.noir};color:#fff;font-size:72px;padding:18px 62px 26px;border-radius:999px;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.site{color:#fff;font-size:64px;-webkit-text-stroke:10px ${C.noir};paint-order:stroke fill}
.logo{background:#fff;border-radius:26px;padding:12px 26px;box-shadow:0 8px 0 rgba(0,0,0,.25)}
.logo img{width:290px;display:block}
#eS{position:absolute;left:452px;top:640px;width:200px;height:200px}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
canvas{position:absolute;inset:0}
</style>
<svg width="0" height="0" style="position:absolute">${DEFS}</svg><div id="frame"><div id="stage"><div id="road"><div class="dash"></div><div class="edge"></div></div><div id="boxw">${BOX}</div><div id="promoTxt"><span>PROMO !!!</span></div><div id="truck">${TRUCK}</div>${SLOT}</div>
<canvas id="fx" width="1080" height="1920"></canvas>${ENDHTML}<div id="txt"></div></div><div id="flash"></div><div style="position:absolute;left:-2000px;top:0;font-size:100px"><span class="emo">🎰🎄</span></div>`;

function page(cfg) {
  const { SHOTS, C, STOPS, JACKPOT, LEVER, END, FIN } = cfg;
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3), ei = x => Math.pow(clamp(x), 2);
  const eb = (x, c = 2.0) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const el = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * 2.094) + 1;
  const frame = $('#frame'), stage = $('#stage'), txt = $('#txt'), flash = $('#flash'), truck = $('#truck'), boxw = $('#boxw'), lid = $('#lid'),
    promo = $('#promoTxt'), slot = $('#slot'), lever = $('#lever'), road = $('#road'), dash = $('#road .dash'), endEl = $('#end');
  const wheels = [...truck.querySelectorAll('.wh')], reels = [...slot.querySelectorAll('.reel')];
  const BG = {
    arrive: C.orange, frein: C.orange, depot: C.orange, depart: C.orange, // fonds unis derrière le camion
    tremble: `radial-gradient(circle at 50% 55%,${C.orange},${C.rouge} 85%)`, pop: `radial-gradient(circle at 50% 55%,#FF9A3D,${C.rouge} 80%)`, promo: `linear-gradient(160deg,${C.rose},${C.rouge})`,
    moins10: C.jaune, des15: `linear-gradient(180deg,#FFD54F,${C.jaune})`, fcfa: `radial-gradient(circle,#FFE07A,${C.jaune} 70%)`, achat: `linear-gradient(200deg,${C.jaune},#FFAE1A)`,
    camionA: C.rose, camionB: C.rose,
    code: `radial-gradient(circle at 50% 45%,#F2384A,${C.rouge} 60%,#B5121F)`, levier: C.rouge, rouleaux: `radial-gradient(circle,#F2384A,#B5121F 80%)`, stop: `radial-gradient(circle,#FF4B5A,${C.rouge} 70%)`, saisir: `linear-gradient(180deg,${C.rouge},#B5121F)`,
    fin: `radial-gradient(circle at 50% 38%,#F23A4C,${C.rouge} 55%,#B8121F)`,
  };
  const W = (h, a, d, top, style = '', cls = 'o') => ({ h, a, d, top, style, cls });
  const pill = (t, bg, fg, s) => `<span class="pill" style="background:${bg};color:${fg};font-size:${s}px">${t}</span>`;
  const big = (s, c) => `font-size:${s}px;color:${c}`;
  const E = s => `<span class="emo">${s}</span>`;
  const SECRET = a => W('Ton code secret ' + E('🎰'), a, .05, 300, big(100, '#fff'));
  const T = {
    frein: [W('Une livraison', 'slideL', .25, 330, big(104, C.creme)), W('spéciale…', 'slideR', .45, 460, big(118, C.jaune))],
    moins10: [W('-10 %', 'slam', 0, 640, big(330, C.rouge) + ';-webkit-text-stroke:16px #fff;text-shadow:12px 14px 0 ' + C.brun)],
    des15: [W('-10 %', 'still', 0, 300, big(180, C.rouge) + ';-webkit-text-stroke:12px #fff;text-shadow:8px 10px 0 ' + C.brun), W('dès', 'bounce', .05, 640, big(120, C.brun), ''), W('15 000', 'zoom', .32, 780, big(250, C.brun), '')],
    fcfa: [W('15 000', 'still', 0, 420, big(250, C.brun), ''), W('FCFA', 'drop', .05, 720, big(180, C.rouge) + ';-webkit-text-stroke:12px #fff;text-shadow:8px 10px 0 ' + C.brun)],
    achat: [W('dès 15 000', 'still', 0, 380, big(150, C.brun), ''), W(pill('FCFA d’achat', C.rouge, '#fff', 96), 'bounce', .05, 620, '', '')],
    camionA: [W('Livraison', 'slideL', .05, 300, big(140, '#fff')), W('offerte', 'slideR', .2, 450, big(160, C.jaune))],
    camionB: [W('Livraison offerte', 'still', 0, 290, big(100, '#fff')), W(pill('dès 30 000 FCFA', C.jaune, C.brun, 80), 'bounce', .05, 440, '', ''), W('à Dakar ' + E('🎄'), 'drop', .3, 610, big(96, '#fff'))],
    code: [SECRET('bounce')], levier: [SECRET('still')], rouleaux: [SECRET('still')],
    stop: [SECRET('still'), W('à saisir', 'bounce', .62, 985, big(130, '#fff')), W('à la commande', 'bounce', .7, 1130, big(118, C.jaune))],
    saisir: [SECRET('still'), W('à saisir', 'still', 0, 985, big(130, '#fff')), W('à la commande', 'still', 0, 1130, big(118, C.jaune))],
  };
  // caméra [x, y, échelle] dans la scène
  const CAM = { arrive: [540, 960, 1], frein: [560, 1160, 1.1], depot: [580, 1150, 1.05], depart: [540, 1060, .95], tremble: [610, 1230, 1.3], pop: [580, 1000, 1], promo: [560, 960, .92],
    camionA: [540, 960, 1], camionB: [540, 960, 1], code: [540, 960, 1], levier: [590, 900, 1.05], rouleaux: [540, 930, 1], stop: [540, 940, 1.02], saisir: [540, 960, 1] };

  // confettis discrets + gerbes (boîte qui s'ouvre, jackpot)
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = ['#fff', C.jaune, C.vert, C.rose, '#7FD1FF'];
  const conf = Array.from({ length: 34 }, () => ({ x: r() * 1080, y: r() * 1920, w: 10 + r() * 10, h: 6 + r() * 6, v: 160 + r() * 200, sp: r() * 6 - 3, c: COLS[(r() * 5) | 0], ph: r() * 6 }));
  const burst = Array.from({ length: 70 }, () => ({ a: r() * 6.283, v: 600 + r() * 1100, c: COLS[(r() * 5) | 0], s: 10 + r() * 14, sp: r() * 10 - 5 }));
  const cv = $('#fx'), cx = cv.getContext('2d');
  const NOCONF = ['arrive', 'frein', 'depot', 'depart', 'tremble', 'camionA', 'camionB'];
  const fx = (t, id, cam) => { cx.clearRect(0, 0, 1080, 1920);
    if (!NOCONF.includes(id)) for (const p of conf) { const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 26;
      cx.save(); cx.globalAlpha = .8; cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
    const boxB = id === 'pop' || id === 'promo', jack = id === 'stop' || id === 'saisir';
    const bt = boxB ? t - 3.7 : jack ? t - JACKPOT : -1;
    if (bt > 0 && bt < 1.4) { const [fx0, fy0, s] = cam; const ox = boxB ? 615 : 540, oy = boxB ? 1090 : 445;
      const X0 = 540 + (ox - fx0) * s, Y0 = 960 + (oy - fy0) * s;
      for (const p of burst) { const d = p.v * bt * (1 - bt / 3); const a = boxB ? p.a : -Math.PI / 2 + (p.a / 6.283 - .5) * 2.4; const x = X0 + Math.cos(a) * d, y = Y0 + Math.sin(a) * d + (boxB ? 500 : 260) * bt * bt;
        cx.save(); cx.globalAlpha = clamp((boxB ? 1.4 : 1.1) - bt); cx.translate(x, y); cx.rotate(bt * p.sp); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.restore(); } }
  };

  const GROUND = 1470, BOXTOP = GROUND - 560; // les roues et la boîte posées sur la route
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
  const dustEls = []; for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'dust'; stage.appendChild(d); dustEls.push(d); }
  // éléments de la fin
  const endItems = { promo: $('#eP>span'), noel: $('#eN>span'), boite: $('#eB>svg'), etoile: $('#eS'), bandeau: $('#eD>span'), bouton: $('#eJ>span'), site: $('#eW>span'), logo: $('#eL>span') };
  const ROT = { etoile: 14, bandeau: -4 };

  window.frame = t => {
    const si = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [a, , id, tr] = SHOTS[si < 0 ? SHOTS.length - 1 : si]; const lt = t - a;
    if (id !== curId) { curId = id; setText(id); }
    const prev = SHOTS[Math.max(0, si - 1)][2]; document.body.style.background = BG[prev]; frame.style.background = BG[id];
    const story = ['arrive', 'frein', 'depot', 'depart', 'tremble', 'pop', 'promo'].includes(id), truckPass = id === 'camionA' || id === 'camionB',
      slotOn = ['code', 'levier', 'rouleaux', 'stop', 'saisir'].includes(id), end = id === 'fin';
    road.style.display = story || truckPass ? 'block' : 'none';
    // --- camion posé sur la route : pas de saut vertical, roues qui tournent selon la distance parcourue
    let tx = -900, trot = 0, tflip = 1, tOn = false;
    if (t < 2.45) { tOn = story; const k = clamp(t / 1.25); tx = -900 + 1210 * (k < .7 ? eo(k / .7) * .92 : .92 + .08 * eo((k - .7) / .3)); trot = t > .9 && t < 1.5 ? 2.2 * Math.sin(Math.PI * (t - .9) / .6) : 0; }
    else if (t < 3.1) { tOn = story; const k = clamp((t - 2.45) / .6); tx = 310 + 1200 * ei(k); }
    if (truckPass) { tOn = true; if (id === 'camionA') tx = -900 + 2400 * eo(clamp((t - 8.0) / 1.0)) * .55; else { tx = 1400 - 2600 * clamp((t - 9.0) / 1.0); tflip = -1; } }
    truck.style.display = tOn ? 'block' : 'none';
    truck.style.transform = `translateX(${tx}px) rotate(${trot}deg) scaleX(${tflip})`;
    const ang = tflip * tx / 54.6 * 57.3; wheels.forEach(w => { const c = w.dataset.cx; w.setAttribute('transform', `rotate(${ang.toFixed(1)} ${c} 162)`); });
    // tirets qui défilent à l'opposé du camion (sensation de vitesse), immobiles quand il s'arrête
    dash.style.backgroundPositionX = (-(tOn ? tx : 310) * 0.9) + 'px';
    dustEls.forEach((d, i) => { const on = story && t > .9 && t < 1.7; const k = (t * 3 + i / 6) % 1; d.style.display = on ? 'block' : 'none';
      d.style.left = (tx + 20 - k * 160) + 'px'; d.style.top = (GROUND - 90 - k * 80 - i * 6) + 'px'; d.style.transform = `scale(${.5 + k * 1.4})`; d.style.opacity = (1 - k) * .8; });
    // --- boîte
    const boxOn = story && t >= 1.9; boxw.style.display = boxOn ? 'block' : 'none';
    if (boxOn) { let y = BOXTOP, x = 0, sx = 1, sy = 1, rot = 0;
      if (t < 2.28) { const k = clamp((t - 1.9) / .38); x = 160 * (1 - k); y = BOXTOP - 260 + 260 * ei(k) - 120 * Math.sin(Math.PI * k); rot = 20 * (1 - k); }
      else if (t < 2.9) { const k = (t - 2.28) / .62; sy = 1 - .18 * Math.exp(-k * 5) * Math.cos(k * 16); sx = 2 - sy; }
      if (t >= 3.1 && t < 3.72) { rot = Math.sin(t * 52) * (2 + 6 * (t - 3.1)); x = Math.sin(t * 37) * 8; }
      boxw.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${sx * .7},${sy * .7})`;
      const lk = clamp((t - 3.7) / .55); lid.style.transform = `translateY(${-1500 * eo(lk)}px) rotate(${-60 * lk}deg)`; }
    // --- PROMO !!! jaillit de la boîte
    const pOn = (id === 'pop' || id === 'promo') && t >= 3.72; promo.style.display = pOn ? 'block' : 'none';
    if (pOn) { const k = t - 3.72, up = eb(k / .45, 1.8); const y = BOXTOP + 280 - 620 * up, s = .15 + .95 * el(clamp(k / .7)) + (k > .7 ? .05 * Math.sin(k * 10) : 0);
      const maxS = 750 / promo.firstChild.offsetWidth; promo.style.top = y + 'px'; promo.style.transform = `scale(${Math.min(s, maxS)}) rotate(${Math.sin(k * 7) * 4}deg)`; }
    // --- machine à sous : cases qui défilent puis s'arrêtent une par une, de gauche à droite
    slot.style.display = slotOn ? 'block' : 'none';
    if (slotOn) { const k = clamp((t - 10.0) / .5); slot.style.transform = `translateY(${(1 - eb(k, 1.6)) * 1300}px)`;
      const lv = t < LEVER ? 0 : t < LEVER + .3 ? eo((t - LEVER) / .3) : t < LEVER + .6 ? 1 - eo((t - LEVER - .3) / .3) : 0; lever.style.transform = `scaleY(${1 - 1.7 * lv})`;
      slot.querySelectorAll('.strip').forEach((s, i) => { const n = 12, H = 224, stopT = STOPS[i], start = LEVER + .1, last = 2 * n; let off;
        if (t < start) off = last * H; // avant la manette : le code est caché derrière des symboles au hasard
        else if (t < stopT - .25) off = ((t - start) * 30 * H) % (n * H);
        else { const q = clamp((t - (stopT - .25)) / .25), from = (n - 3) * H, to = last * H; off = from + (to - from) * el(q * .999 + .001); if (q >= 1) off = to; }
        if (t < start) off = (5 + i * 2) * H;
        s.style.transform = `translateY(${-off}px)`; s.style.filter = t > start && t < stopT - .1 ? 'blur(4px)' : 'none';
        const stopped = t >= stopT, kk = t - stopT, pulse = stopped && kk < .25 ? 1 + .08 * Math.sin(Math.PI * kk / .25) : 1;
        const jk = t >= JACKPOT && t < JACKPOT + .6 && Math.floor((t - JACKPOT) * 12) % 2 === 0;
        reels[i].style.background = jk ? '#FFF6C8' : C.jaune; reels[i].style.transform = `scale(${pulse * (t >= 13.1 ? 1 + .03 * Math.sin((t - 13.1) * 9 - i * .6) : 1)})`; }); }
    // --- fin : chaque élément arrive l'un après l'autre avec un « pop »
    endEl.style.display = end ? 'block' : 'none';
    if (end) { const k = t - END;
      for (const [n, e] of Object.entries(endItems)) { const x = k - FIN[n], rot = ROT[n] || 0;
        if (x < 0) { e.style.opacity = 0; continue; }
        const p = el(clamp(x / .55)); e.style.opacity = clamp(x / .06);
        let extra = ''; if (n === 'bouton' && x > .6) extra = ` scale(${1 + .04 * Math.sin((x - .6) * 8)})`;
        e.style.transform = `rotate(${rot + (1 - p) * (n === 'etoile' ? -40 : 8)}deg) scale(${.2 + .8 * p})${extra}`; } }
    // --- caméra + transitions (toujours plein cadre : le fond reste en place, seul le contenu bouge)
    const [fx0, fy0, s] = CAM[id] || [540, 960, 1]; const drift = 1 + .03 * lt;
    const q = eo(lt / .28); let ftf = '', clip = 'none', fl = 0, zs = 1;
    if (tr === 'zoom') ftf = `scale(${1.3 - .3 * q})`; else if (tr === 'zoomOut') zs = .72 + .28 * q;
    else if (tr === 'rot') ftf = `rotate(${(1 - q) * -9}deg) scale(${1.3 - .3 * q})`; else if (tr === 'slideL') ftf = `translateX(${(1 - q) * 1080}px)`;
    else if (tr === 'slideR') ftf = `translateX(${(1 - q) * -1080}px)`; else if (tr === 'wipeUp') clip = `inset(${(1 - q) * 100}% 0 0 0)`;
    else if (tr === 'wipeL') clip = `inset(0 0 0 ${(1 - q) * 100}%)`; else if (tr === 'flash') fl = 1 - clamp(lt / .22);
    if (id === 'pop' && lt < .5) ftf += ` scale(1.05) translate(${Math.sin(t * 90) * 14 * (1 - lt / .5)}px,${Math.cos(t * 70) * 14 * (1 - lt / .5)}px)`;
    if (id === 'stop' && t > JACKPOT && t < JACKPOT + .4) ftf += ` scale(1.03) translate(${Math.sin(t * 90) * 10}px,0)`;
    const S = s * drift * zs;
    stage.style.transform = `translate(540px,960px) scale(${S}) translate(${-fx0}px,${-fy0}px)`;
    txt.style.transform = zs !== 1 ? `scale(${zs})` : '';
    endEl.style.transform = end ? `scale(${1 + .012 * clamp(lt - 2.2, 0, 1)})` : '';
    frame.style.transform = ftf; frame.style.clipPath = clip; flash.style.opacity = fl * .9;
    words.forEach(w => animWord(w, lt));
    fx(t, id, [fx0, fy0, S]);
  };
}

(async () => {
  const out = path.join(DIR, 'out'), tag = 'cadeau';
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}3-bruitages.json`), wav = path.join(DIR, 'audio', `${tag}3-bruitages.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  execFileSync('python3', [path.join(DIR, 'bruitages.py'), wav, String(DUR), evf], { stdio: 'inherit' });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { SHOTS, C, STOPS, JACKPOT, LEVER, END, FIN }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  if (process.env.CHECK) { // contrôle : chaque texte visible reste-t-il dans la zone sûre ? (x 80-920 ; y 250-1450)
    const bad = {};
    for (let i = 0; i < DUR * FPS; i++) { const t = i / FPS; await p.evaluate(t => window.frame(t), t);
      const rs = await p.evaluate(() => [...document.querySelectorAll('#txt .w>span, #end .e>span, #end .e>svg, #eS, #promoTxt>span, #slot .crown, #slot .win')].filter(e => {
        const cs = getComputedStyle(e); let n = e; while (n) { if (getComputedStyle(n).display === 'none') return false; n = n.parentElement; } return +cs.opacity > .5; })
        .map(e => { const r = e.getBoundingClientRect(); return [e.id || e.className || e.textContent.slice(0, 20), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }));
      for (const [n, l, tp, r, bt] of rs) { const settled = true; if (l < 80 || r > 920 || tp < 250 || bt > 1450) { const k = n + ''; (bad[k] = bad[k] || []).push([+t.toFixed(2), l, tp, r, bt]); } } }
    for (const [k, v] of Object.entries(bad)) console.log(k, v.length, 'images ; ex :', JSON.stringify(v.slice(0, 2)), '…', JSON.stringify(v.slice(-1)));
    await b.close(); return; }
  const only = process.env.FRAMES; // FRAMES=3.8,12.9 : captures de contrôle seulement
  if (only) { for (const t of only.split(',').map(Number)) { await p.evaluate(t => window.frame(t), t); await p.screenshot({ path: path.join(process.env.SNAP || '/tmp', `f-${t.toFixed(2)}.png`) }); } await b.close(); return; }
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
