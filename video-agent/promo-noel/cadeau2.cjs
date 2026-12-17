// « Le Cadeau Djolof » v2 (demande du 18/12) : fonds chauds et festifs (orange, jaune, rose, rouge Noël, à la demande
// expresse du propriétaire), aucun produit, logo seulement à la fin, code secret en machine à sous.
// 1080x1920, 30 i/s, 17 s. Plans de 0,6 à 1 s, un bruitage à chaque coupe, pas de musique (bruitages à -20 LUFS).
// Usage : node cadeau2.cjs   (CODE=DJO10 par défaut)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT7 = b64('fonts/fredoka-latin-700-normal.woff2', 'font/woff2');
const LOGO = b64('../marque/logo-transparent.png');
const CODE = process.env.CODE || 'DJO10';
const C = { orange: '#FF7A1A', jaune: '#FFC21A', rose: '#FF4F8B', rouge: '#E3202F', or: '#F2B830', sapin: '#2F3B28', vert: '#3E8E3A', creme: '#FFF6E5', brun: '#5A0A12' };
const FPS = 30, DUR = 17;

const SHOTS = [ // [début, fin, id, transition]
  [0.00, 0.90, 'arrive', 'none'], [0.90, 1.90, 'frein', 'zoom'], [1.90, 2.50, 'depot', 'rot'], [2.50, 3.10, 'depart', 'zoomOut'],
  [3.10, 3.70, 'tremble', 'zoom'], [3.70, 4.30, 'pop', 'flash'], [4.30, 5.00, 'promo', 'zoomOut'],
  [5.00, 5.80, 'moins10', 'wipeUp'], [5.80, 6.60, 'des15', 'rot'], [6.60, 7.30, 'fcfa', 'slideR'], [7.30, 8.00, 'achat', 'zoom'],
  [8.00, 9.00, 'camionA', 'wipeL'], [9.00, 10.00, 'camionB', 'slideL'],
  [10.00, 10.80, 'code', 'zoomOut'], [10.80, 11.50, 'levier', 'zoom'], [11.50, 12.30, 'rouleaux', 'rot'], [12.30, 13.10, 'stop', 'slideR'], [13.10, 14.00, 'saisir', 'zoomOut'],
  [14.00, 14.80, 'logo', 'flash'], [14.80, 15.70, 'noel', 'wipeUp'], [15.70, 17.00, 'site', 'zoom'],
];
const STOPS = [11.70, 11.95, 12.20, 12.45, 12.70], JACKPOT = 12.80, LEVER = 10.85;
const CUT = { zoom: 'swish', rot: 'whoosh', zoomOut: 'swish', flash: 'whoosh', wipeUp: 'swish', slideR: 'swipe', slideL: 'swipe', wipeL: 'swish' };
const EV = [[0.0, 'moteur_accel'], [0.9, 'freins'], [2.28, 'boum'], [2.45, 'moteur_loin'], [3.12, 'tremble'], [3.70, 'petard'], [3.72, 'pop', 1.2], [3.82, 'foule'],
  [4.32, 'scintille'], [5.02, 'pop', 1.4], [5.85, 'pop'], [6.15, 'pop', 1.2], [6.65, 'pop'], [7.38, 'caisse'], [8.0, 'moteur'], [9.2, 'klaxon'],
  [10.3, 'pop'], [LEVER, 'levier'], [10.95, 'rouleaux'], ...STOPS.map(t => [t, 'clac']), [JACKPOT, 'jackpot'], [13.15, 'pop'],
  [14.02, 'grelots'], [14.85, 'pop'], [15.72, 'ding', 1.1], [15.75, 'grelots', .7]];
SHOTS.forEach(([a, , , tr]) => { if (a > 0) EV.push([Math.max(0, a - .03), CUT[tr], .7]); });

const TRUCK = `<svg viewBox="0 0 340 210" width="640" style="overflow:visible"><g stroke="${C.brun}" stroke-width="8" stroke-linejoin="round">
 <rect x="10" y="20" width="205" height="135" rx="16" fill="${C.rouge}"/><path d="M215 62h60l54 54v40H215z" fill="#B3121F"/><path d="M231 76h38l40 40h-78z" fill="#CFE8F2" stroke-width="6"/>
 <circle cx="72" cy="162" r="29" fill="#2a2a2a"/><circle cx="72" cy="162" r="10" fill="#ddd" stroke-width="5"/><circle cx="272" cy="162" r="29" fill="#2a2a2a"/><circle cx="272" cy="162" r="10" fill="#ddd" stroke-width="5"/></g>
 <rect x="100" y="24" width="24" height="127" fill="${C.or}"/><rect x="14" y="76" width="197" height="22" fill="${C.or}"/>
 <path d="M112 72c-14-22-40-24-38-10 2 10 24 10 38 10zM112 72c14-22 40-24 38-10-2 10-24 10-38 10z" fill="${C.or}" stroke="#9C7416" stroke-width="4"/>
 <path d="M30 38l14-14 14 14zM170 38l14-14 14 14z" fill="${C.vert}" stroke="${C.brun}" stroke-width="3"/></svg>`;
const BOX = `<svg viewBox="0 0 500 560" width="500" height="560" style="overflow:visible">
 <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#FBE08A"/><stop offset=".5" stop-color="${C.or}"/><stop offset="1" stop-color="#B98A22"/></linearGradient>
 <linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#F0304A"/><stop offset=".7" stop-color="${C.rouge}"/><stop offset="1" stop-color="#A3101C"/></linearGradient></defs>
 <g id="body"><rect x="40" y="230" width="420" height="320" rx="20" fill="url(#r)" stroke="${C.brun}" stroke-width="6"/><rect x="224" y="233" width="52" height="314" fill="url(#g)"/></g>
 <g id="lid"><rect x="20" y="150" width="460" height="92" rx="18" fill="url(#r)" stroke="${C.brun}" stroke-width="6"/><rect x="221" y="153" width="58" height="86" fill="url(#g)"/>
  <g id="bow"><ellipse cx="190" cy="112" rx="78" ry="40" transform="rotate(-18 190 112)" fill="url(#g)" stroke="#9C7416" stroke-width="6"/><ellipse cx="310" cy="112" rx="78" ry="40" transform="rotate(18 310 112)" fill="url(#g)" stroke="#9C7416" stroke-width="6"/>
  <path d="M236 150 L205 205 L228 208 L248 160 Z M264 150 L295 205 L272 208 L252 160 Z" fill="${C.vert}" stroke="${C.brun}" stroke-width="4"/><circle cx="250" cy="138" r="30" fill="url(#g)" stroke="#9C7416" stroke-width="6"/></g></g></svg>`;
const REEL_CH = ['★', 'D', '7', 'J', '🎄', 'O', '1', '❄', '0', 'X', '🎁', 'K'];
const SLOT = `<div id="slot"><div class="crown"><span>JACKPOT</span></div><div class="frame2"><div class="win">${CODE.split('').map((c, i) =>
  `<div class="reel"><div class="strip" data-i="${i}" data-c="${c}">${[...REEL_CH, ...REEL_CH, c].map(x => `<div class="sym">${x}</div>`).join('')}</div></div>`).join('')}<div class="pay"></div></div></div>
  <div class="base"></div><div id="lever"><div class="rod"></div><div class="knob"></div></div></div>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:700;src:url(${FONT7})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:F,sans-serif;font-weight:700}
#frame{position:absolute;inset:0;overflow:hidden}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
#ground{position:absolute;left:-400px;right:-400px;top:1330px;height:900px;background:linear-gradient(rgba(90,10,18,.22),rgba(90,10,18,.05))}
#truck{position:absolute;left:0;top:1000px}
.dust{position:absolute;width:90px;height:90px;border-radius:50%;background:rgba(255,246,229,.75)}
#boxw{position:absolute;left:365px;top:0;width:500px;height:560px;transform-origin:50% 100%}
#boxw g{transform-box:fill-box;transform-origin:50% 50%}
#promoTxt{position:absolute;left:0;width:1080px;text-align:center;font-size:200px;transform-origin:50% 50%;color:${C.jaune};-webkit-text-stroke:16px ${C.brun};paint-order:stroke fill;text-shadow:10px 14px 0 ${C.brun};line-height:1;white-space:nowrap}
#slot{position:absolute;left:70px;top:560px;width:800px}
#slot .crown{height:150px;margin:0 70px;border-radius:120px 120px 0 0;background:linear-gradient(${C.rouge},#B3121F);border:10px solid ${C.brun};border-bottom:none;display:flex;align-items:center;justify-content:center}
#slot .crown span{font-size:84px;color:${C.jaune};-webkit-text-stroke:6px ${C.brun};paint-order:stroke fill;letter-spacing:4px}
#slot .frame2{position:relative;padding:40px 36px;border-radius:40px;background:linear-gradient(135deg,#FFE7A0,${C.or} 40%,#C9921C 70%,#FFE29A);border:10px solid ${C.brun};box-shadow:0 30px 0 rgba(90,10,18,.35)}
#slot .win{position:relative;display:flex;gap:10px;padding:16px;border-radius:24px;background:${C.brun}}
.reel{flex:1;height:200px;overflow:hidden;border-radius:14px;background:linear-gradient(#cfc7b8,#FFF9EE 30%,#FFF9EE 70%,#cfc7b8)}
.strip{will-change:transform}
.sym{height:200px;display:flex;align-items:center;justify-content:center;font-size:130px;color:${C.rouge};line-height:1}
.pay{position:absolute;left:6px;right:6px;top:50%;height:6px;margin-top:-3px;background:rgba(227,32,47,.55);border-radius:3px}
#slot .base{height:90px;margin:0 30px;background:linear-gradient(${C.rouge},#9E0F1B);border:10px solid ${C.brun};border-top:none;border-radius:0 0 40px 40px}
#lever{position:absolute;right:-64px;top:330px;width:60px;height:300px;transform-origin:50% 100%}
#lever .rod{position:absolute;left:22px;top:40px;width:16px;height:260px;background:#9aa0a6;border:4px solid ${C.brun};border-radius:8px}
#lever .knob{position:absolute;left:0;top:0;width:60px;height:60px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff8a95,${C.rouge});border:6px solid ${C.brun}}
.bulb{position:absolute;width:26px;height:26px;border-radius:50%;border:4px solid ${C.brun}}
#card{position:absolute;left:150px;top:380px;width:780px;padding:50px 40px;background:#fff;border-radius:48px;box-shadow:0 24px 0 rgba(90,10,18,.25)}
#card img{width:100%;display:block}
#lights{position:absolute;left:0;top:0;width:1080px;height:260px}
#txt{position:absolute;left:80px;right:160px;top:0;bottom:0}
.w{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1}
.w span{display:inline-block}
.o{-webkit-text-stroke:12px ${C.brun};paint-order:stroke fill;text-shadow:8px 10px 0 ${C.brun}}
.pill{display:inline-block;border-radius:999px;padding:18px 48px 24px;border:7px solid ${C.brun};box-shadow:8px 10px 0 ${C.brun}}
.emo{font-family:'Noto Color Emoji';-webkit-text-stroke:0;text-shadow:none}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
canvas{position:absolute;inset:0}
</style>
<div id="frame"><div id="stage"><div id="ground"></div><div id="boxw">${BOX}</div><div id="promoTxt"><span>PROMO !!!</span></div><div id="truck">${TRUCK}</div>${SLOT}<div id="card"><img src="${LOGO}"></div></div>
<canvas id="fx" width="1080" height="1920"></canvas><svg id="lights" viewBox="0 0 1080 260"></svg><div id="txt"></div></div><div id="flash"></div>`;

function page(cfg) {
  const { SHOTS, C, STOPS, JACKPOT, LEVER, CODE } = cfg;
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3), ei = x => Math.pow(clamp(x), 2);
  const eb = (x, c = 2.0) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const el = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * 2.094) + 1;
  const frame = $('#frame'), stage = $('#stage'), txt = $('#txt'), flash = $('#flash'), truck = $('#truck'), boxw = $('#boxw'), lid = $('#lid'),
    promo = $('#promoTxt'), slot = $('#slot'), lever = $('#lever'), card = $('#card'), ground = $('#ground');
  // fonds : aplats ou dégradés chauds, un par scène
  const BG = {
    arrive: `linear-gradient(160deg,#FF9A3D,${C.orange} 60%,#F0600A)`, frein: `radial-gradient(circle at 50% 60%,#FFA24D,${C.orange} 70%)`,
    depot: `linear-gradient(180deg,${C.jaune},${C.orange})`, depart: `linear-gradient(180deg,#FFB21A,${C.orange})`,
    tremble: `radial-gradient(circle at 50% 55%,${C.orange},${C.rouge} 85%)`, pop: `radial-gradient(circle at 50% 55%,#FF9A3D,${C.rouge} 80%)`, promo: `linear-gradient(160deg,${C.rose},${C.rouge})`,
    moins10: C.jaune, des15: `linear-gradient(180deg,#FFD54F,${C.jaune})`, fcfa: `radial-gradient(circle,#FFE07A,${C.jaune} 70%)`, achat: `linear-gradient(200deg,${C.jaune},#FFAE1A)`,
    camionA: `linear-gradient(120deg,${C.rose},#FF77A6)`, camionB: `linear-gradient(240deg,${C.rose},#E83C78)`,
    code: `radial-gradient(circle at 50% 45%,#F2384A,${C.rouge} 60%,#B5121F)`, levier: C.rouge, rouleaux: `radial-gradient(circle,#F2384A,#B5121F 80%)`, stop: `radial-gradient(circle,#FF4B5A,${C.rouge} 70%)`, saisir: `linear-gradient(180deg,${C.rouge},#B5121F)`,
    logo: `linear-gradient(180deg,${C.orange},${C.rouge})`, noel: `linear-gradient(200deg,#FF8A2A,${C.rouge})`, site: `linear-gradient(170deg,${C.orange},${C.rouge} 75%)`,
  };
  const W = (h, a, d, top, style = '', cls = 'o') => ({ h, a, d, top, style, cls });
  const pill = (t, bg, fg, s) => `<span class="pill" style="background:${bg};color:${fg};font-size:${s}px">${t}</span>`;
  const big = (s, c) => `font-size:${s}px;color:${c}`;
  const E = s => `<span class="emo">${s}</span>`;
  const T = {
    frein: [W('Une livraison', 'slideL', .25, 330, big(104, C.creme)), W('spéciale…', 'slideR', .45, 460, big(118, C.jaune))],
    moins10: [W('-10 %', 'slam', 0, 640, big(330, C.rouge) + ';-webkit-text-stroke:16px #fff;text-shadow:12px 14px 0 ' + C.brun)],
    des15: [W('-10 %', 'still', 0, 300, big(180, C.rouge) + ';-webkit-text-stroke:12px #fff;text-shadow:8px 10px 0 ' + C.brun), W('dès', 'bounce', .05, 640, big(120, C.brun), ''), W('15 000', 'zoom', .32, 780, big(250, C.brun), '')],
    fcfa: [W('15 000', 'still', 0, 420, big(250, C.brun), ''), W('FCFA', 'drop', .05, 720, big(180, C.rouge) + ';-webkit-text-stroke:12px #fff;text-shadow:8px 10px 0 ' + C.brun)],
    achat: [W('dès 15 000', 'still', 0, 380, big(150, C.brun), ''), W(pill('FCFA d’achat', C.rouge, '#fff', 96), 'bounce', .05, 620, '', '')],
    camionA: [W('Livraison', 'slideL', .05, 300, big(140, '#fff')), W('offerte', 'slideR', .2, 450, big(160, C.jaune))],
    camionB: [W('Livraison offerte', 'still', 0, 290, big(100, '#fff')), W(pill('dès 30 000 FCFA', C.jaune, C.brun, 80), 'bounce', .05, 440, '', ''), W('à Dakar ' + E('🎄'), 'drop', .3, 610, big(96, '#fff'))],
    code: [W('Ton code secret ' + E('🎰'), 'bounce', .05, 300, big(104, '#fff'))],
    levier: [W('Ton code secret ' + E('🎰'), 'still', 0, 300, big(104, '#fff'))], rouleaux: [W('Ton code secret ' + E('🎰'), 'still', 0, 300, big(104, '#fff'))],
    stop: [W('Ton code secret ' + E('🎰'), 'still', 0, 300, big(104, '#fff'))],
    saisir: [W(pill(CODE, '#fff', C.rouge, 150), 'zoom', .05, 300, '', ''), W('à saisir à la commande', 'bounce', .25, 1330, big(76, '#fff'))],
    noel: [W('Promo de Noël ' + E('🎄'), 'bounce', .05, 820, big(118, '#fff')), W(pill('dès le 21 décembre', C.jaune, C.brun, 74), 'slideL', .3, 1000, '', '')],
    site: [W('Promo de Noël ' + E('🎄'), 'still', 0, 820, big(104, '#fff')), W(pill('djolofboutiksn.com', '#fff', C.rouge, 78), 'zoom', .08, 1000, '', '')],
  };
  const CAM = { arrive: [540, 960, 1], frein: [540, 1100, 1.12], depot: [560, 1100, 1.05], depart: [540, 1000, .95], tremble: [560, 1060, 1.35], pop: [560, 900, 1.05], promo: [540, 900, .92],
    camionA: [540, 960, 1], camionB: [540, 960, 1], code: [470, 900, .95], levier: [560, 900, 1.05], rouleaux: [470, 905, 1.35], stop: [470, 905, 1.25], saisir: [470, 930, .95],
    logo: [540, 960, 1], noel: [540, 900, 1], site: [540, 880, 1] };

  // guirlande lumineuse en haut
  const lights = $('#lights'); let lhtml = `<path d="M-20 60 Q270 200 540 70 T1100 60" fill="none" stroke="${C.sapin}" stroke-width="6"/>`; const LC = [C.jaune, C.rouge, '#fff', C.vert, C.rose];
  const pts = []; for (let i = 0; i <= 14; i++) { const x = -20 + i * 80; const y = x < 540 ? 60 + 140 * Math.sin(Math.PI * (x + 20) / 560) * .9 : 70 + 120 * Math.sin(Math.PI * (x - 540) / 560) * .9; pts.push([x, y]); lhtml += `<g><rect x="${x - 7}" y="${y - 4}" width="14" height="14" fill="${C.sapin}"/><ellipse class="lb" cx="${x}" cy="${y + 26}" rx="15" ry="22" fill="${LC[i % 5]}"/></g>`; }
  lights.innerHTML = lhtml; const bulbs = [...lights.querySelectorAll('.lb')];
  // ampoules autour de la machine à sous
  const fr = slot.querySelector('.frame2'); for (let i = 0; i < 16; i++) { const b = document.createElement('div'); b.className = 'bulb'; const side = i < 8; const k = i % 8;
    b.style.cssText = side ? `left:${-18 + k * 110}px;top:-18px` : `left:${-18 + k * 110}px;bottom:-18px`; fr.appendChild(b); }
  const sbulbs = [...fr.querySelectorAll('.bulb')];
  // particules
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = ['#fff', C.jaune, C.rouge, C.vert, C.rose, '#7FD1FF'];
  const conf = Array.from({ length: 120 }, () => ({ x: r() * 1080, y: r() * 1920, w: 12 + r() * 14, h: 7 + r() * 9, v: 220 + r() * 260, sp: r() * 8 - 4, c: COLS[(r() * 6) | 0], ph: r() * 6 }));
  const sparks = Array.from({ length: 40 }, () => ({ x: 90 + r() * 900, y: 280 + r() * 1300, ph: r() * 6, s: 10 + r() * 22 }));
  const burst = Array.from({ length: 80 }, () => ({ a: r() * 6.283, v: 600 + r() * 1100, c: COLS[(r() * 6) | 0], s: 10 + r() * 14, sp: r() * 10 - 5 }));
  const cv = $('#fx'), cx = cv.getContext('2d');
  const star = (x, y, s, a) => { cx.globalAlpha = a; cx.fillStyle = '#FFF4C2'; cx.beginPath(); cx.moveTo(x, y - s); cx.quadraticCurveTo(x, y, x + s, y); cx.quadraticCurveTo(x, y, x, y + s); cx.quadraticCurveTo(x, y, x - s, y); cx.quadraticCurveTo(x, y, x, y - s); cx.fill(); };
  const fx = (t, id, cam) => { cx.clearRect(0, 0, 1080, 1920);
    if (!['arrive', 'frein', 'depot', 'depart', 'tremble'].includes(id)) for (const p of conf) { const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 30;
      cx.save(); cx.globalAlpha = .95; cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
    for (const p of sparks) { const a = Math.max(0, Math.sin(t * 5 + p.ph)); if (a > .2) star(p.x, p.y, p.s * a, a * .9); }
    const bt = id === 'pop' || id === 'promo' ? t - 3.7 : id === 'stop' || id === 'saisir' ? t - JACKPOT : -1;
    if (bt > 0 && bt < 1.4) { const [fx0, fy0, s] = cam; const ox = id === 'pop' || id === 'promo' ? 560 : 510, oy = id === 'pop' || id === 'promo' ? 900 : 900;
      const X0 = 540 + (ox - fx0) * s, Y0 = 960 + (oy - fy0) * s;
      for (const p of burst) { const d = p.v * bt * (1 - bt / 3); const x = X0 + Math.cos(p.a) * d, y = Y0 + Math.sin(p.a) * d + 500 * bt * bt;
        cx.save(); cx.globalAlpha = clamp(1.4 - bt); cx.translate(x, y); cx.rotate(bt * p.sp); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.restore(); } }
  };

  const GROUND = 1330, BOXTOP = GROUND - 560;
  const fit = e => { let s = parseFloat(e.style.fontSize || getComputedStyle(e).fontSize); while (e.scrollWidth > txt.clientWidth && s > 30) { s -= 4; e.style.fontSize = s + 'px'; } };
  let curId = null, words = [];
  const setText = id => { txt.innerHTML = ''; words = (T[id] || []).map(w => { const d = document.createElement('div'); d.className = 'w ' + w.cls; d.style.cssText = `top:${w.top}px;${w.style}`; d.innerHTML = `<span>${w.h}</span>`; txt.appendChild(d); fit(d); return { e: d.firstChild, ...w }; }); };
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

  window.frame = t => {
    const si = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [a, , id, tr] = SHOTS[si < 0 ? SHOTS.length - 1 : si]; const lt = t - a;
    if (id !== curId) { curId = id; setText(id); }
    const prev = SHOTS[Math.max(0, si - 1)][2]; document.body.style.background = BG[prev]; frame.style.background = BG[id];
    const story = ['arrive', 'frein', 'depot', 'depart', 'tremble', 'pop', 'promo'].includes(id), truckPass = id === 'camionA' || id === 'camionB', slotOn = ['code', 'levier', 'rouleaux', 'stop', 'saisir'].includes(id), end = ['logo', 'noel', 'site'].includes(id);
    ground.style.display = story ? 'block' : 'none';
    // --- camion
    let tx = -900, tyB = 0, trot = 0, tflip = 1, tOn = false;
    if (t < 2.45) { tOn = story; const k = clamp(t / 1.25); tx = -900 + 1210 * (k < .7 ? eo(k / .7) * .92 : .92 + .08 * eo((k - .7) / .3)); trot = t > .9 && t < 1.5 ? 3 * Math.sin(Math.PI * (t - .9) / .6) : 0; }
    else if (t < 3.1) { tOn = story; const k = clamp((t - 2.45) / .6); tx = 310 + 1200 * ei(k); trot = -2 * Math.sin(Math.PI * k); }
    if (truckPass) { tOn = true; const k = (t - 8.0) / 2.0; if (id === 'camionA') tx = -900 + 2400 * eo(clamp((t - 8.0) / 1.0)) * .55; else { tx = 1400 - 2600 * clamp((t - 9.0) / 1.0); tflip = -1; } }
    truck.style.display = tOn ? 'block' : 'none';
    truck.style.transform = `translateX(${tx}px) translateY(${Math.abs(Math.sin(t * 24)) * -7 + tyB}px) rotate(${trot}deg) scaleX(${tflip})`;
    truck.style.top = truckPass ? '1060px' : '1000px';
    dustEls.forEach((d, i) => { const on = story && t > .9 && t < 1.7; const k = (t * 3 + i / 6) % 1; d.style.display = on ? 'block' : 'none';
      d.style.left = (tx + 20 - k * 160) + 'px'; d.style.top = (1150 - k * 80 - i * 6) + 'px'; d.style.transform = `scale(${.5 + k * 1.4})`; d.style.opacity = (1 - k) * .8; });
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
      const maxS = 800 / promo.firstChild.offsetWidth; promo.style.top = y + 'px'; promo.style.transform = `scale(${Math.min(s, maxS)}) rotate(${Math.sin(k * 7) * 4}deg)`; }
    // --- machine à sous
    slot.style.display = slotOn ? 'block' : 'none';
    if (slotOn) { const k = clamp((t - 10.0) / .5); slot.style.transform = `translateY(${(1 - eb(k, 1.6)) * 1300}px)`;
      const lv = t < LEVER ? 0 : t < LEVER + .3 ? eo((t - LEVER) / .3) : t < LEVER + .6 ? 1 - eo((t - LEVER - .3) / .3) : 0; lever.style.transform = `scaleY(${1 - 1.7 * lv})`;
      slot.querySelectorAll('.strip').forEach((s, i) => { const n = 12, H = 200, stopT = STOPS[i], start = LEVER + .1, last = 2 * n; let off;
        if (t < start) off = 0;
        else if (t < stopT - .25) off = ((t - start) * 26 * H) % (n * H);
        else { const k = clamp((t - (stopT - .25)) / .25), from = (n - 3) * H, to = last * H; off = from + (to - from) * el(k * .999 + .001); if (k >= 1) off = to; }
        s.style.transform = `translateY(${-off}px)`; s.style.filter = t > start && t < stopT - .1 ? 'blur(3px)' : 'none'; });
      const jk = t >= JACKPOT; sbulbs.forEach((b, i) => { const on = jk ? (Math.floor(t * 12) + i) % 2 : (Math.floor(t * 4) + i) % 3 === 0; b.style.background = on ? '#FFF6B0' : '#C9921C'; b.style.boxShadow = on ? '0 0 26px #FFF2A0' : 'none'; }); }
    // --- logo (uniquement à la fin)
    card.style.display = end ? 'block' : 'none';
    if (end) { const k = t - 14.0; card.style.transform = id === 'logo' ? `scale(${.2 + .8 * el(clamp(k / .65))}) rotate(${(1 - eo(k / .5)) * -10}deg)` : `translateY(${id === 'noel' ? 0 : 0}px) scale(${.92 + .02 * Math.sin(t * 5)})`; card.style.top = '380px'; }
    // guirlande qui clignote
    bulbs.forEach((b, i) => { const on = (Math.floor(t * 5) + i) % 2; b.style.opacity = on ? 1 : .45; b.style.filter = on ? 'drop-shadow(0 0 10px #fff3a0)' : 'none'; });
    // caméra + transitions
    const [fx0, fy0, s] = CAM[id] || [540, 960, 1]; const drift = 1 + .03 * lt;
    stage.style.transform = `translate(540px,960px) scale(${s * drift}) translate(${-fx0}px,${-fy0}px)`;
    const q = eo(lt / .28); let ftf = '', clip = 'none', fl = 0;
    if (tr === 'zoom') ftf = `scale(${1.3 - .3 * q})`; else if (tr === 'zoomOut') ftf = `scale(${.75 + .25 * q})`;
    else if (tr === 'rot') ftf = `rotate(${(1 - q) * -9}deg) scale(${1.18 - .18 * q})`; else if (tr === 'slideL') ftf = `translateX(${(1 - q) * 1080}px)`;
    else if (tr === 'slideR') ftf = `translateX(${(1 - q) * -1080}px)`; else if (tr === 'wipeUp') clip = `inset(${(1 - q) * 100}% 0 0 0)`;
    else if (tr === 'wipeL') clip = `inset(0 0 0 ${(1 - q) * 100}%)`; else if (tr === 'flash') fl = 1 - clamp(lt / .22);
    if (id === 'pop' && lt < .5) ftf += ` translate(${Math.sin(t * 90) * 14 * (1 - lt / .5)}px,${Math.cos(t * 70) * 14 * (1 - lt / .5)}px)`;
    if (id === 'stop' && t > JACKPOT && t < JACKPOT + .4) ftf += ` translate(${Math.sin(t * 90) * 10}px,0)`;
    frame.style.transform = ftf; frame.style.clipPath = clip; flash.style.opacity = fl * .9;
    words.forEach(w => animWord(w, lt));
    fx(t, id, [fx0, fy0, s * drift]);
  };
}

(async () => {
  const out = path.join(DIR, 'out'), tag = 'cadeau';
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}2-bruitages.json`), wav = path.join(DIR, 'audio', `${tag}2-bruitages.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  execFileSync('python3', [path.join(DIR, 'bruitages.py'), wav, String(DUR), evf], { stdio: 'inherit' });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { SHOTS, C, STOPS, JACKPOT, LEVER, CODE }]);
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
