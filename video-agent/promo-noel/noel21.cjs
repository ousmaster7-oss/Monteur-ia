// Promo de Noël « 21 décembre » (demande du propriétaire du 18/12) : 1080x1920, 30 i/s, 21,5 s.
// Montée sur la voix off du propriétaire (wolof + français), gardée telle quelle, et sur ses mots exacts.
// 5 plans : accroche -10 % / annonce + calendrier / code promo sur téléphone / livraison à Dakar / fin logo.
// Rouge Noël #C41628, blanc, vert sapin #1E5A3A, touches dorées. Poppins. Pas d'émoji.
// Deux types de transitions seulement : ouverture en cercle et zoom.
// Musique de Noël originale (musique-noel21.py) sous la voix, bruitages générés (bruitages.py).
// Usage : node noel21.cjs   (FRAMES=1.2,3.4 SNAP=dossier : captures ; CHECK=1 : contrôle zone sûre et chevauchements)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const F = w => b64(`fonts/poppins-latin-${w}-normal.woff2`, 'font/woff2');
const LOGO = b64('../marque/noel/logo-noel-bonnet-D.png');
const P = n => b64(`produits/noel21/${n}.png`);
const HERO = P('garnier-gel');
const SHELF = ['effaclar-gel', 'olay-lotion', 'mela-serum', 'garnier-gel', 'topicrem-lait', 'cicaplast-gel', 'boj-serum', 'oxyprolane-lait'].map(P);
const VOIX = path.join(DIR, 'voix/voix-noel.wav');
const FPS = 30, DUR = 21.5;
// plans calés sur la voix : [début, fin, id, transition d'entrée]
const T = { p2: 3.50, p3: 8.52, p4: 13.76, p5: 17.70 };
// sous-titres : le texte exact de la voix off, phrase par phrase (coupé en deux quand la phrase est longue)
const SUBS = [
  [0.00, 3.50, 'Naan ngay def ba meuna calculer moins de <b>10 %</b> sur <b>15 000 francs</b> ?'],
  [3.50, 5.28, 'Attends ! Est-ce que khamon ngani dagni nek en promo'],
  [5.28, 8.52, 'à partir du <b>21 décembre</b> si suñu site internet ak WhatsApp ?'],
  [8.52, 11.45, 'À partir de <b>15 000 francs</b> d\'achat ak sa code promo <b>DJO10</b>,'],
  [11.45, 13.76, 'dinga am réduction moins de <b>10 %</b>'],
  [13.76, 15.60, 'Et à partir de <b>30 000 francs</b> d\'achat'],
  [15.60, 17.70, 'nga am <b>livraison gratuite</b> partout à Dakar'],
  [17.70, 18.70, 'Li mom mossou fi am !'],
  [18.70, 21.30, 'Profite dès maintenant chez djolofboutiksn'],
];
// bruitages [temps, son, gain]
const TYPE0 = 10.72, TYPE_DT = .13, CODE = 'DJO10';
const EV = [
  [0.28, 'whoosh', .8], [0.62, 'pop', .45], [0.70, 'whoosh', .4], [2.95, 'caisse', .9],
  [3.46, 'swish', .8], [5.06, 'pop', .7], [5.55, 'pop', .5], [5.94, 'ding', .8], [6.66, 'pop', .45], [7.20, 'swipe', .6], [7.24, 'pop', .5], [8.02, 'swipe', .6], [8.06, 'pop', .5],
  [8.47, 'whoosh', .9], [9.10, 'pop', .6], ...[...CODE].map((_, k) => [TYPE0 + k * TYPE_DT, 'touche', .9]), [11.48, 'touche', .9], [11.52, 'pop', .4], [11.72, 'swipe', .7], [12.74, 'tampon', 1],
  [13.72, 'swish', .8], [13.80, 'moteur', .45], [14.50, 'pop', .6], [15.95, 'pop', .7], [16.15, 'boing', .35], [16.84, 'pop', .45],
  [17.66, 'whoosh', .9], [17.95, 'scintille', .8], [18.85, 'pop', .6], [20.15, 'pop', .6], [20.45, 'scintille', .5],
];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:500;src:url(${F(500)})}@font-face{font-family:P;font-weight:600;src:url(${F(600)})}
@font-face{font-family:P;font-weight:700;src:url(${F(700)})}@font-face{font-family:P;font-weight:800;src:url(${F(800)})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#fff;font-family:P,sans-serif}
.sc{position:absolute;inset:0;overflow:hidden;display:none}
.cam{position:absolute;inset:0;transform-origin:540px 900px}
.abs{position:absolute}
.t{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1}
.pill{display:inline-block;border-radius:999px;line-height:1}
/* plan 1 */
#s1{background:radial-gradient(ellipse 900px 1100px at 540px 760px,#DA2338 0%,#C41628 45%,#8E0F1D 100%)}
#s1 .flk{position:absolute;border-radius:50%;background:#fff}
#table{position:absolute;left:-60px;width:1200px;top:1130px;height:900px;border-radius:50% 50% 0 0/60px 60px 0 0;
 background:linear-gradient(#FFFFFF 0%,#F4EFEA 40%,#E9E1D9 100%);box-shadow:0 -6px 30px rgba(0,0,0,.18)}
#spot{position:absolute;left:190px;top:560px;width:700px;height:700px;border-radius:50%;background:radial-gradient(circle,rgba(255,236,220,.55),rgba(255,236,220,0) 70%)}
#hero{position:absolute;left:540px;top:0;height:440px;transform-origin:50% 100%}
#heroSh{position:absolute;left:540px;top:1160px;width:300px;height:44px;margin-left:-150px;border-radius:50%;background:radial-gradient(ellipse,rgba(60,20,10,.45),rgba(60,20,10,0) 70%)}
/* plan 2 */
#s2{background:radial-gradient(ellipse 1000px 1200px at 540px 820px,#FFFFFF 0%,#FBF8F3 60%,#F1EBE2 100%)}
#shelf{position:absolute;left:0;top:0;width:2600px;height:1920px}
#shelf img{position:absolute;bottom:${1920 - 1150}px;transform-origin:50% 100%}
#shelf .ref{transform:scaleY(-1);opacity:.10;bottom:auto;top:1150px;-webkit-mask-image:linear-gradient(rgba(0,0,0,.9),transparent 60%)}
#plank{position:absolute;left:-40px;width:1160px;top:1146px;height:10px;border-radius:5px;background:linear-gradient(#fff,#e6dfd5);box-shadow:0 10px 24px rgba(0,0,0,.10)}
#cal{position:absolute;left:390px;top:436px;width:300px;height:300px;perspective:900px}
#cal .pg{position:absolute;inset:0;border-radius:28px;background:#fff;box-shadow:0 18px 40px rgba(30,20,10,.18);overflow:hidden;backface-visibility:hidden;transform-origin:50% 0}
#cal .hd{height:84px;background:#C41628;color:#fff;font:700 40px/84px P;text-align:center;letter-spacing:3px}
#cal .nb{font:800 170px/216px P;color:#1E5A3A;text-align:center;letter-spacing:-4px}
#cal .ring{position:absolute;top:-18px;width:22px;height:44px;border-radius:11px;background:linear-gradient(90deg,#B8892E,#F1D78A,#B8892E);z-index:3}
.btn{position:absolute;top:1196px;height:104px;width:380px;border-radius:52px;color:#fff;font:700 40px/104px P;display:flex;align-items:center;justify-content:center;gap:16px;box-shadow:0 14px 30px rgba(0,0,0,.18)}
/* plan 3 */
#s3{background:radial-gradient(ellipse 900px 1200px at 540px 820px,#26704A 0%,#1E5A3A 50%,#0F3322 100%)}
.bk{position:absolute;border-radius:50%;background:radial-gradient(circle,rgba(241,215,138,.55),rgba(241,215,138,0) 70%)}
#phoneWrap{position:absolute;left:290px;top:400px;width:500px;height:980px;perspective:1600px}
#phone{position:absolute;inset:0;border-radius:72px;background:#111;padding:16px;box-shadow:0 40px 80px rgba(0,0,0,.45),inset 0 0 0 3px #3a3a3a;transform-style:preserve-3d}
#scr{position:relative;width:100%;height:100%;border-radius:58px;background:#F7F5F2;overflow:hidden}
#isl{position:absolute;left:50%;top:14px;width:120px;height:34px;margin-left:-60px;border-radius:17px;background:#111;z-index:5}
.ui{position:absolute;left:28px;right:28px;font-family:P;color:#1d1d1f}
.row{display:flex;justify-content:space-between;font:500 24px/1.2 P;color:#444}
#field{position:absolute;left:28px;width:270px;height:70px;border-radius:16px;border:2px solid #cfcac3;background:#fff;font:700 32px/66px P;padding-left:18px;color:#1d1d1f;letter-spacing:2px}
#apply{position:absolute;right:28px;width:150px;height:70px;border-radius:16px;background:#1E5A3A;color:#fff;font:700 24px/70px P;text-align:center}
#kb{position:absolute;left:0;right:0;bottom:0;height:330px;background:#D3D6DC;padding:14px 6px 0}
.kr{display:flex;justify-content:center;gap:6px;margin-bottom:10px}
.k{width:40px;height:62px;border-radius:8px;background:#fff;box-shadow:0 2px 0 #9a9ea6;font:500 26px/62px P;text-align:center;color:#111}
#tap{position:absolute;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;background:rgba(30,30,30,.28);border:3px solid rgba(255,255,255,.7);z-index:9}
#coupon{position:absolute;left:170px;top:640px;width:740px;height:330px}
#coupon .bd{position:absolute;inset:0;border-radius:30px;background:#fff;box-shadow:0 30px 60px rgba(0,0,0,.35);
 -webkit-mask:radial-gradient(circle 34px at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 34px at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat}
#coupon .dash{position:absolute;inset:24px 58px;border:5px dashed #C41628;border-radius:18px}
#stamp{position:absolute;left:615px;top:540px;width:250px;height:250px;border-radius:50%;border:12px solid #1E5A3A;color:#1E5A3A;display:flex;align-items:center;justify-content:center;
 font:800 84px/1 P;letter-spacing:-2px;background:rgba(255,255,255,.88);box-shadow:inset 0 0 0 6px rgba(255,255,255,.9),inset 0 0 0 12px #1E5A3A}
/* plan 4 */
#s4{background:linear-gradient(#C9798F 0%,#E9A29A 30%,#F6C99B 55%,#FBE3B5 70%)}
#sun{position:absolute;left:600px;top:700px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,#FFF4D6 0%,#FBE0A0 45%,rgba(251,224,160,0) 72%)}
.lay{position:absolute;left:0;top:0;height:1920px;width:6000px}
#road{position:absolute;left:0;top:1240px;width:1080px;height:680px;background:linear-gradient(#7C6A6E,#5D4F55)}
#walk{position:absolute;left:0;top:1206px;width:1080px;height:40px;background:linear-gradient(#E3CBAE,#C9AE8E)}
/* plan 5 */
#s5{background:radial-gradient(ellipse 900px 1100px at 540px 760px,#FFFFFF 0%,#FBF8F3 65%,#F2ECE3 100%)}
#logo{position:absolute;left:190px;top:450px;width:700px}
#url{position:absolute;left:180px;top:1010px;width:720px;height:120px;border-radius:60px;background:#1E5A3A;color:#fff;font:700 52px/120px P;text-align:center;box-shadow:0 18px 36px rgba(30,90,58,.35)}
.sp{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px}
/* transitions et sous-titres */
#ring{position:absolute;inset:0;pointer-events:none;display:none}
#sub{position:absolute;left:90px;width:900px;top:0;height:1560px;display:flex;align-items:flex-end;justify-content:center;pointer-events:none}
#subIn{max-width:900px;padding:16px 30px 18px;border-radius:22px;background:rgba(0,0,0,.52);color:#fff;font:600 40px/1.28 P;text-align:center;white-space:normal}
#subIn b{color:#F6D77E;font-weight:700}
</style></head><body>
<div id="s1" class="sc"><div class="cam" id="c1"><div id="flakes"></div><div id="spot"></div><div id="table"></div><div id="heroSh"></div><img id="hero" src="${HERO}">
 <div class="t" id="t1a" style="top:280px;font:800 190px/1 P;color:#fff;letter-spacing:-4px;text-shadow:0 10px 30px rgba(80,0,10,.35)">-10 %</div>
 <div class="t" id="t1b" style="top:500px;font:700 88px/1 P;color:#fff;text-shadow:0 8px 24px rgba(80,0,10,.35)">sur 15 000 F ?</div>
 <div class="t" id="t1c" style="top:618px"><span class="pill" style="background:linear-gradient(#F6D77E,#D4A84B);color:#7A0B17;font:800 92px/1 P;padding:16px 46px 14px;box-shadow:0 14px 30px rgba(60,0,10,.35)">= 13 500 F</span></div>
</div></div>
<div id="s2" class="sc"><div class="cam" id="c2">
 <div id="shelf"></div><div id="plank"></div>
 <svg id="deco2" class="abs" style="left:0;top:0" width="1080" height="1920"></svg>
 <div class="t" id="t2a" style="top:282px"><span class="pill" style="background:#C41628;color:#fff;font:800 96px/1 P;letter-spacing:6px;padding:20px 54px 16px;box-shadow:0 16px 34px rgba(196,22,40,.35)">PROMO</span></div>
 <div id="cal"><div class="ring" style="left:80px"></div><div class="ring" style="left:198px"></div>
  <div class="pg" id="pg21"><div class="hd">DÉCEMBRE</div><div class="nb">21</div></div>
  <div class="pg" id="pg20"><div class="hd">DÉCEMBRE</div><div class="nb">20</div></div></div>
 <div class="t" id="t2b" style="top:748px;font:600 42px/1 P;color:#1E5A3A">du 21 au 27 décembre</div>
 <div class="btn" id="b1" style="left:104px;background:#C41628"><svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="#fff" stroke-width="3.2"><circle cx="22" cy="22" r="18"/><ellipse cx="22" cy="22" rx="8" ry="18"/><path d="M4 22h36M8 12h28M8 32h28"/></svg>Site internet</div>
 <div class="btn" id="b2" style="left:516px;background:#1E5A3A"><svg width="44" height="44" viewBox="0 0 44 44"><path d="M22 3a19 19 0 0 0-16.4 28.6L3 41l9.7-2.5A19 19 0 1 0 22 3z" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/><path d="M15 13.5c1-.9 2.2-.7 2.7.3l1.6 3.4c.3.7.1 1.4-.4 1.9l-1.2 1.1c1.3 2.7 3.4 4.8 6.1 6.1l1.1-1.2c.5-.5 1.3-.7 1.9-.4l3.4 1.6c1 .5 1.2 1.7.3 2.7-1.6 1.8-4 2.5-6.3 1.5-4.6-2-8.2-5.6-10.2-10.2-1-2.3-.3-4.7 1.5-6.3z" fill="#fff"/></svg>WhatsApp</div>
</div></div>
<div id="s3" class="sc"><div class="cam" id="c3"><div id="bokeh"></div>
 <div class="t" id="t3a" style="top:290px;font:700 62px/1 P;color:#fff">Dès <span style="color:#F6D77E;font-weight:800">15 000 F</span> d'achat</div>
 <div id="phoneWrap"><div id="phone"><div id="scr"><div id="isl"></div>
  <div class="ui" style="top:74px;display:flex;align-items:center;justify-content:space-between"><span style="font:700 30px P">Paiement</span>
   <svg width="26" height="30" viewBox="0 0 26 30"><rect x="2" y="12" width="22" height="16" rx="4" fill="#1E5A3A"/><path d="M7 12V9a6 6 0 0 1 12 0v3" fill="none" stroke="#1E5A3A" stroke-width="3"/></svg></div>
  <div class="ui" style="top:124px;font:500 22px P;color:#888">djolofboutiksn.com</div>
  <div class="ui" style="top:176px;height:2px;background:#e6e1da"></div>
  <div class="ui" style="top:200px;display:flex;gap:16px;align-items:center"><div style="width:96px;height:96px;border-radius:18px;background:#fff;border:1px solid #eee;display:flex;align-items:center;justify-content:center"><img src="${HERO}" style="height:84px"></div>
   <div style="font:600 24px/1.3 P">Mon panier<br><span style="font:500 21px P;color:#888">Soins Djolof Boutik</span></div></div>
  <div class="ui" style="top:322px;font:600 24px P">Code promo</div>
  <div id="field" style="top:362px"><span id="typed"></span><span id="caret" style="display:inline-block;width:3px;height:36px;background:#1E5A3A;vertical-align:-6px;margin-left:2px"></span></div>
  <div id="apply" style="top:362px">Appliquer</div>
  <div class="ui" style="top:456px;height:2px;background:#e6e1da"></div>
  <div class="ui" style="top:478px"><div class="row"><span>Sous-total</span><span>15 000 F</span></div></div>
  <div class="ui" id="redLine" style="top:524px"><div class="row" style="color:#1E5A3A;font-weight:700"><span>Réduction DJO10</span><span>-1 500 F</span></div></div>
  <div class="ui" id="totLine" style="top:578px"><div class="row" style="font:700 30px P;color:#1d1d1f"><span>Total</span><span id="tot">15 000 F</span></div></div>
  <div class="ui" id="payBtn" style="top:650px;height:76px;border-radius:38px;background:#C41628;color:#fff;font:700 28px/76px P;text-align:center">Commander</div>
  <div id="kb"></div><div id="tap"></div>
 </div></div></div>
 <div id="coupon"><div class="bd"></div><div class="dash"></div>
  <div class="t" style="left:0;width:740px;top:72px;font:700 44px/1 P;color:#C41628;letter-spacing:8px">CODE PROMO</div>
  <div class="t" style="left:0;width:740px;top:140px;font:800 130px/1 P;color:#1E5A3A;letter-spacing:6px">DJO10</div></div>
 <div id="stamp">-10 %</div>
</div></div>
<div id="s4" class="sc"><div class="cam" id="c4"><div id="sun"></div>
 <svg class="lay" id="far"></svg><svg class="lay" id="mid"></svg><div id="walk"></div><div id="road"><svg id="dash" width="1080" height="80" style="position:absolute;top:150px"></svg></div>
 <svg class="lay" id="near"></svg>
 <svg id="moto" class="abs" width="560" height="400" viewBox="0 0 560 400" style="left:80px;top:900px;overflow:visible"></svg>
 <svg id="gift" class="abs" width="200" height="200" viewBox="0 0 200 200" style="left:0;top:0;overflow:visible"></svg>
 <div class="t" id="t4a" style="top:290px;font:800 106px/1 P;color:#123D27;letter-spacing:-2px">Dès 30 000 F</div>
 <div class="t" id="t4b" style="top:440px"><span class="pill" style="background:#C41628;color:#fff;font:800 58px/1 P;letter-spacing:2px;padding:20px 40px 16px;box-shadow:0 16px 34px rgba(120,10,20,.35)">LIVRAISON GRATUITE</span></div>
 <div class="t" id="t4c" style="top:578px;font:700 56px/1 P;color:#123D27">partout à Dakar</div>
</div></div>
<div id="s5" class="sc"><div class="cam" id="c5"><div id="sparks"></div><img id="logo" src="${LOGO}">
 <div class="t" id="t5a" style="top:840px;font:800 56px/1 P;color:#C41628;letter-spacing:-1px">Profitez dès maintenant !</div>
 <div id="url">djolofboutiksn.com</div>
 <div class="t" id="t5b" style="top:1170px;font:600 38px/1 P;color:#1E5A3A">Code DJO10 · du 21 au 27 décembre</div>
</div></div>
<svg id="ring" width="1080" height="1920"><circle id="ringC" cx="540" cy="900" r="0" fill="none" stroke="#F1D78A" stroke-width="10"/></svg>
<div id="sub"><div id="subIn"></div></div>
<svg width="0" height="0" style="position:absolute"><defs>
 <radialGradient id="bau" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF5A6A"/><stop offset=".45" stop-color="#D21C30"/><stop offset="1" stop-color="#7A0B17"/></radialGradient>
 <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9781F"/><stop offset=".5" stop-color="#F6D77E"/><stop offset="1" stop-color="#A9781F"/></linearGradient>
 <linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E02A3D"/><stop offset="1" stop-color="#A51222"/></linearGradient>
</defs></svg>
</body></html>`;

// ---------------------------------------------------------------- code exécuté dans la page
function page(cfg) {
  const { T, SUBS, SHELF, TYPE0, TYPE_DT, CODE } = cfg;
  const $ = id => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eb = (x, s = 1.70158) => { x = clamp(x); const c3 = s + 1; return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const NS = 'http://www.w3.org/2000/svg';
  // apparition « rebond » d'un élément : [t0, type]
  const pop = (el, lt, t0, kind = 'bounce', d = .45) => {
    const x = (lt - t0) / d;
    if (x < 0) { el.style.opacity = 0; el.style.transform = ''; return; }
    el.style.opacity = clamp(x * 4);
    if (kind === 'bounce') el.style.transform = `translateY(${(1 - eo(x)) * 40}px) scale(${.35 + .65 * eb(x, 2.4)})`;
    else if (kind === 'zoom') el.style.transform = `scale(${1.6 - .6 * eo(x)})`;
    else if (kind === 'up') el.style.transform = `translateY(${(1 - eo(x)) * 50}px)`;
    else if (kind === 'left') el.style.transform = `translateX(${(1 - eb(x, 1.2)) * -900}px)`;
    else if (kind === 'right') el.style.transform = `translateX(${(1 - eb(x, 1.2)) * 900}px)`;
  };

  // --- plan 1 : flocons
  const FL = [];
  for (let i = 0; i < 70; i++) { const d = document.createElement('div'); d.className = 'flk'; const s = 4 + rnd() * 10;
    Object.assign(d.style, { width: s + 'px', height: s + 'px', opacity: .35 + rnd() * .5, filter: `blur(${s > 10 ? 1.5 : .3}px)` });
    $('flakes').appendChild(d); FL.push([d, rnd() * 1080, rnd() * 2000, 40 + s * 9, rnd() * 6.28, s]); }

  // --- plan 2 : étagère de produits et décor de sapin
  let x = 60;
  SHELF.forEach((src, i) => { const h = [330, 380, 310, 330, 340, 360, 300, 360][i];
    for (const ref of [0, 1]) { const im = document.createElement('img'); im.src = src; im.style.height = h + 'px'; im.style.left = x + 'px'; if (ref) im.className = 'ref'; $('shelf').appendChild(im); }
    x += h * .62 + 70; });
  const deco = $('deco2');
  const sprig = (g, x0, y0, ang, len, sc) => { // branche de sapin : tige + aiguilles
    const gg = document.createElementNS(NS, 'g'); gg.setAttribute('transform', `translate(${x0} ${y0}) rotate(${ang}) scale(${sc})`);
    let d = `M0 0 Q ${len * .5} ${len * .06} ${len} 0`, s = `<path d="${d}" stroke="#4A3524" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    const cols = ['#174A2F', '#1E5A3A', '#2C7550', '#23643F'];
    for (let k = 0; k < 34; k++) { const u = k / 34, px = u * len, py = Math.sin(u * Math.PI) * len * .03, nl = 70 * (1 - u * .55);
      for (const sd of [-1, 1]) { const a = (sd * (48 + rnd() * 14)) * Math.PI / 180;
        s += `<path d="M${px} ${py} q ${Math.cos(a) * nl * .5} ${Math.sin(a) * nl * .5 + sd * 4} ${Math.cos(a) * nl} ${Math.sin(a) * nl}" stroke="${cols[(k + (sd > 0)) % 4]}" stroke-width="${7 - u * 2}" fill="none" stroke-linecap="round"/>`; } }
    gg.innerHTML = s; g.appendChild(gg); };
  const bauble = (g, x0, y0, r) => { const gg = document.createElementNS(NS, 'g');
    gg.innerHTML = `<line x1="${x0}" y1="${y0 - r - 40}" x2="${x0}" y2="${y0 - r}" stroke="#D4A84B" stroke-width="3"/><rect x="${x0 - r * .28}" y="${y0 - r - 12}" width="${r * .56}" height="16" rx="3" fill="url(#gold)"/>
      <circle cx="${x0}" cy="${y0}" r="${r}" fill="url(#bau)"/><ellipse cx="${x0 - r * .35}" cy="${y0 - r * .4}" rx="${r * .28}" ry="${r * .16}" fill="#fff" opacity=".55" transform="rotate(-30 ${x0 - r * .35} ${y0 - r * .4})"/>`;
    g.appendChild(gg); };
  const corner = (cx, cy, base, flipX, flipY) => { const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${cx} ${cy}) scale(${flipX} ${flipY})`);
    sprig(g, -40, 40, base, 420, 1); sprig(g, -60, 160, base - 22, 380, .9); sprig(g, 60, -40, base + 24, 360, .85);
    bauble(g, 150, 250, 38); bauble(g, 270, 130, 28); bauble(g, 70, 360, 24);
    deco.appendChild(g); };
  corner(0, 0, 32, 1, 1); corner(1080, 0, 32, -1, 1); corner(0, 1920, 32, 1, -1); corner(1080, 1920, 32, -1, -1);
  // les boules du bas : remettre le fil vers le haut (le groupe est retourné verticalement → on garde, c'est symétrique et discret)

  // --- plan 3 : bokeh, clavier
  for (let i = 0; i < 16; i++) { const d = document.createElement('div'); d.className = 'bk'; const s = 80 + rnd() * 220;
    Object.assign(d.style, { width: s + 'px', height: s + 'px', left: rnd() * 1080 - s / 2 + 'px', top: 200 + rnd() * 1300 + 'px', opacity: .15 + rnd() * .35 });
    d.dataset.p = rnd() * 6.28; $('bokeh').appendChild(d); }
  const KR = ['1234567890', 'AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'], KEY = {};
  KR.forEach(r => { const row = document.createElement('div'); row.className = 'kr';
    [...r].forEach(ch => { const k = document.createElement('div'); k.className = 'k'; k.textContent = ch; row.appendChild(k); KEY[ch] = k; }); $('kb').appendChild(row); });

  // --- plan 4 : ville de Dakar en fin de journée (couches en parallaxe), moto de livraison, cadeau
  const bld = (svg, x0, n, hMin, hMax, base, cols, win, palm, minaret) => { let s = '', x = x0;
    for (let i = 0; i < n; i++) { const w = 120 + rnd() * 150, h = hMin + rnd() * (hMax - hMin), c = cols[i % cols.length];
      s += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${c}"/>`;
      if (rnd() < .5) s += `<rect x="${x - 6}" y="${base - h - 10}" width="${w + 12}" height="12" fill="${c}" opacity=".9"/>`;
      if (win) for (let yy = base - h + 30; yy < base - 50; yy += 70) for (let xx = x + 22; xx < x + w - 40; xx += 52) s += `<rect x="${xx}" y="${yy}" width="26" height="36" rx="4" fill="${win}"/>`;
      if (minaret && i % 5 === 2) s += `<rect x="${x + w / 2 - 14}" y="${base - h - 190}" width="28" height="190" fill="${c}"/><path d="M${x + w / 2 - 22} ${base - h - 190} h44 l-22 -46 z" fill="${c}"/><circle cx="${x + w / 2}" cy="${base - h - 245}" r="7" fill="${c}"/>`;
      if (palm && i % 3 === 1) { const px = x + w + 18, top = base - h - 120 - rnd() * 80;
        s += `<path d="M${px} ${base} Q ${px - 18} ${(base + top) / 2} ${px + 6} ${top}" stroke="${palm}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
        for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6 + (rnd() - .5) * .3, l = 90 + rnd() * 40;
          s += `<path d="M${px + 6} ${top} q ${Math.cos(a) * l * .5} ${Math.sin(a) * l * .5 - 30} ${Math.cos(a) * l} ${Math.sin(a) * l + 10}" stroke="${palm}" stroke-width="10" fill="none" stroke-linecap="round"/>`; } }
      x += w + 10 + rnd() * 30; }
    svg.innerHTML += s; return x; };
  bld($('far'), -100, 40, 160, 380, 1100, ['#B97A8C', '#C58A98', '#AE6F83'], null, '#9C6478', true);
  bld($('mid'), -100, 34, 220, 420, 1210, ['#EED6B6', '#E4C49C', '#F3E2C8', '#DDB98F'], '#C9A27C', '#5E4A3A', false);
  // façade proche avec la porte (là où la moto s'arrête)
  const DOORX = 2620;
  $('near').innerHTML = `<rect x="${DOORX - 260}" y="780" width="620" height="430" fill="#F1DFC4"/><rect x="${DOORX - 270}" y="770" width="640" height="18" fill="#E2C9A6"/>
    <path d="M${DOORX} 1206 V 930 a 90 90 0 0 1 180 0 V 1206 Z" fill="#2D6CA8"/><path d="M${DOORX + 14} 1206 V 936 a 76 76 0 0 1 152 0 V 1206 Z" fill="none" stroke="#235987" stroke-width="6"/>
    <line x1="${DOORX + 90}" y1="860" x2="${DOORX + 90}" y2="1206" stroke="#235987" stroke-width="6"/><circle cx="${DOORX + 72}" cy="1070" r="7" fill="#F1D78A"/><circle cx="${DOORX + 108}" cy="1070" r="7" fill="#F1D78A"/>
    <circle cx="${DOORX + 90}" cy="920" r="44" fill="none" stroke="#1E5A3A" stroke-width="22"/><path d="M${DOORX + 72} 958 l18 -10 18 10 -6 28 -12 -14 -12 14 z" fill="#C41628"/>
    <rect x="${DOORX - 200}" y="880" width="120" height="150" rx="10" fill="#C9A27C"/><rect x="${DOORX + 260}" y="880" width="80" height="150" rx="10" fill="#C9A27C"/>`;
  // moto de livraison (vue de côté, tournée vers la droite)
  const wheel = (cx, cy) => `<g transform="translate(${cx} ${cy})"><circle r="60" fill="#1b1b1f"/><circle r="40" fill="#cfd2d8"/><g class="spk">${[0, 45, 90, 135].map(a => `<rect x="-38" y="-3" width="76" height="6" rx="3" fill="#8b9099" transform="rotate(${a})"/>`).join('')}</g><circle r="12" fill="#55595f"/></g>`;
  $('moto').innerHTML = `<ellipse cx="270" cy="368" rx="250" ry="18" fill="rgba(40,20,30,.28)"/>
   ${wheel(120, 300)}${wheel(430, 300)}
   <path d="M60 262 Q 62 200 150 188 L 300 188 Q 318 190 318 220 L 318 262 Z" fill="url(#red)"/>
   <path d="M40 270 Q 80 228 150 236 L 170 268 Z" fill="#A51222"/>
   <rect x="168" y="252" width="190" height="22" rx="8" fill="#2a2a30"/>
   <path d="M338 272 L 372 142 Q 380 118 402 116 L 414 116 L 402 160 L 386 272 Z" fill="url(#red)"/>
   <line x1="404" y1="150" x2="432" y2="300" stroke="#8b9099" stroke-width="12" stroke-linecap="round"/>
   <path d="M378 268 Q 430 236 486 268" fill="none" stroke="#A51222" stroke-width="16" stroke-linecap="round"/>
   <circle cx="418" cy="132" r="13" fill="#FFF4C8"/><circle cx="418" cy="132" r="26" fill="#FFF4C8" opacity=".25"/>
   <path d="M150 186 Q 210 166 284 176 L 286 192 L 150 192 Z" fill="#26262b"/>
   <rect x="30" y="84" width="140" height="104" rx="14" fill="url(#red)"/><rect x="30" y="84" width="140" height="16" rx="8" fill="#D4A84B"/>
   <text x="100" y="146" text-anchor="middle" font-family="P" font-weight="800" font-size="22" fill="#fff">DJOLOF</text><text x="100" y="170" text-anchor="middle" font-family="P" font-weight="600" font-size="15" fill="#F6D77E">BOUTIK</text>
   <path d="M236 182 L 272 82 Q 284 66 300 72 L 318 80 Q 312 140 290 190 Z" fill="#1E5A3A"/>
   <path d="M244 186 Q 300 186 330 204 L 344 262 L 322 266 L 310 222 L 250 214 Z" fill="#2B2B33"/>
   <path d="M330 260 l 26 0 l 0 14 l -34 0 z" fill="#111"/>
   <path d="M292 90 Q 340 104 392 110" fill="none" stroke="#1E5A3A" stroke-width="24" stroke-linecap="round"/><circle cx="394" cy="110" r="11" fill="#5A3A2A"/>
   <path d="M378 110 L 404 96" stroke="#2a2a30" stroke-width="8" stroke-linecap="round"/>
   <rect x="284" y="58" width="22" height="22" rx="6" fill="#5A3A2A"/>
   <circle cx="296" cy="34" r="36" fill="#F3F1EE"/><path d="M260 30 a 36 36 0 0 1 72 0 Z" fill="#C41628"/><path d="M304 26 h 30 a 6 6 0 0 1 0 22 h -30 z" fill="#2a3440" opacity=".9"/>`;
  $('gift').innerHTML = `<ellipse cx="100" cy="186" rx="80" ry="12" fill="rgba(40,20,30,.25)"/>
   <rect x="22" y="70" width="156" height="112" rx="10" fill="#FBF7F0"/><rect x="14" y="52" width="172" height="34" rx="8" fill="#FFFFFF" stroke="#E8DED0" stroke-width="2"/>
   <rect x="88" y="52" width="24" height="130" fill="#C41628"/><rect x="22" y="112" width="156" height="20" fill="#C41628" opacity=".0"/>
   <path d="M100 52 C 60 6, 30 40, 96 50 Z" fill="#D21C30"/><path d="M100 52 C 140 6, 170 40, 104 50 Z" fill="#D21C30"/><circle cx="100" cy="50" r="11" fill="#A51222"/>
   <path d="M96 56 L 78 92 L 92 88 Z" fill="#A51222"/><path d="M104 56 L 122 92 L 108 88 Z" fill="#A51222"/>`;
  for (let i = 0; i < 9; i++) { const r = document.createElementNS(NS, 'rect'); r.setAttribute('width', 70); r.setAttribute('height', 10); r.setAttribute('rx', 5); r.setAttribute('fill', '#F3EDE4'); r.setAttribute('y', 30); $('dash').appendChild(r); }

  // --- plan 5 : étincelles dorées
  const SP = [];
  for (let i = 0; i < 14; i++) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-20 -20 40 40'); s.setAttribute('class', 'sp');
    s.innerHTML = `<path d="M0 -18 Q 2 -2 18 0 Q 2 2 0 18 Q -2 2 -18 0 Q -2 -2 0 -18Z" fill="#D4A84B"/>`;
    const a = i / 14 * 6.28, R = 380 + rnd() * 120; s.style.left = 540 + Math.cos(a) * R + 'px'; s.style.top = 600 + Math.sin(a) * R * .42 + 'px';
    $('sparks').appendChild(s); SP.push([s, rnd() * 1.2, .6 + rnd() * .8]); }

  const S = ['s1', 's2', 's3', 's4', 's5'].map($);
  window.frame = t => {
    const k = t < T.p2 ? 0 : t < T.p3 ? 1 : t < T.p4 ? 2 : t < T.p5 ? 3 : 4;
    const starts = [0, T.p2, T.p3, T.p4, T.p5], lt = t - starts[k];
    S.forEach((s, i) => s.style.display = i === k ? 'block' : 'none');
    const sc = S[k]; sc.style.clipPath = 'none'; sc.style.transform = ''; sc.style.filter = 'none';
    $('ring').style.display = 'none';
    // transitions d'entrée : cercle (plans 2 et 4), zoom (plans 3 et 5)
    if (k === 1 || k === 3) { const q = eio(lt / .42);
      if (q < 1) { const r = 30 + q * 1250; sc.style.clipPath = `circle(${r}px at 540px 900px)`;
        // l'ancien plan reste visible autour du cercle
        S[k - 1].style.display = 'block'; S[k - 1].style.zIndex = 0; sc.style.zIndex = 1; drawScene(k - 1, starts[k] - starts[k - 1] + lt, t);
        $('ring').style.display = 'block'; $('ringC').setAttribute('r', r); $('ringC').setAttribute('stroke', k === 1 ? '#FFFFFF' : '#F1D78A'); $('ringC').setAttribute('opacity', 1 - q * .6); } }
    if (k === 2 || k === 4) { const q = eo(lt / .34); if (q < 1) { sc.style.transform = `scale(${1.22 - .22 * q})`; sc.style.filter = `blur(${(1 - q) * 10}px)`; } }
    // juste avant un zoom : l'ancien plan s'enfonce (zoom avant) pendant 0,12 s
    for (const [kk, tt] of [[1, T.p3], [3, T.p5]]) if (k === kk && t > tt - .12) { const q = (t - (tt - .12)) / .12; sc.style.transform = `scale(${1 + .25 * q * q})`; sc.style.filter = `blur(${q * 8}px)`; }
    drawScene(k, lt, t);
    // sous-titres
    const sb = SUBS.find(s => t >= s[0] && t < s[1]), si = $('subIn');
    if (sb) { if (si.dataset.k !== String(sb[0])) { si.innerHTML = sb[2]; si.dataset.k = sb[0]; } const x = (t - sb[0]) / .14; si.style.opacity = clamp(x); si.style.transform = `translateY(${(1 - eo(x)) * 16}px)`; si.style.display = 'block'; }
    else si.style.display = 'none';
  };

  function drawScene(k, lt, t) {
    const cam = document.getElementById('c' + (k + 1));
    if (k === 0) { // ---------------- PLAN 1 : accroche
      cam.style.transform = `scale(${1.0 + .012 * lt})`;
      FL.forEach(([d, x0, y0, v, ph, s]) => { const y = ((y0 + v * (lt + 2)) % 2000) - 40; d.style.transform = `translate(${x0 + Math.sin(lt * 1.3 + ph) * 18}px,${y}px)`; });
      const land = .58, x = clamp(lt / land), hero = $('hero');
      const y = 1170 - 440 - (1 - eio(x)) * 620; const sq = lt > land ? 1 - Math.sin(clamp((lt - land) / .25) * Math.PI) * .03 : 1;
      hero.style.transform = `translate(-50%,${y}px) scale(${2 - sq},${sq})`; hero.style.opacity = clamp(lt / .1);
      $('heroSh').style.opacity = .25 + .75 * eio(x); $('heroSh').style.transform = `scale(${.6 + .4 * eio(x)})`;
      pop($('t1a'), lt, .32, 'bounce', .5); pop($('t1b'), lt, .70, 'bounce', .45); pop($('t1c'), lt, 2.95, 'bounce', .45);
    }
    if (k === 1) { // ---------------- PLAN 2 : annonce
      cam.style.transform = `scale(${1.0 + .008 * lt})`;
      $('shelf').style.transform = `translateX(${-40 - lt * 150}px)`;
      pop($('t2a'), t - T.p2, 5.06 - T.p2, 'bounce', .45);
      const c0 = 5.50 - T.p2; pop($('cal'), lt, c0, 'zoom', .35);
      const fx = clamp((lt - (5.92 - T.p2)) / .38); const p20 = $('pg20');
      p20.style.transform = `rotateX(${eio(fx) * 110}deg)`; p20.style.opacity = fx >= 1 ? 0 : 1;
      $('cal').style.transform += ` rotate(${Math.sin(lt * 2) * 1.2}deg)`;
      pop($('t2b'), lt, 6.66 - T.p2, 'up', .4);
      pop($('b1'), lt, 7.20 - T.p2, 'left', .5); pop($('b2'), lt, 8.02 - T.p2, 'right', .45);
      $('deco2').style.transform = `scale(${1.04 - .02 * lt})`; $('deco2').style.transformOrigin = '540px 960px';
    }
    if (k === 2) { // ---------------- PLAN 3 : code promo
      cam.style.transform = `scale(${1.0 + .01 * lt})`;
      [...document.querySelectorAll('.bk')].forEach((d, i) => d.style.transform = `translate(${Math.sin(lt * .6 + +d.dataset.p) * 30}px,${-lt * (10 + i * 2)}px)`);
      pop($('t3a'), lt, 9.10 - T.p3, 'bounce', .45);
      const ph = $('phone'), ent = eo(lt / .6);
      ph.style.transform = `translateY(${(1 - ent) * 140}px) rotateY(${-14 + 9 * eio(lt / 5)}deg) rotateX(${6 - 4 * eio(lt / 5)}deg)`;
      const typed = clamp(Math.floor((t - TYPE0) / TYPE_DT) + 1, 0, CODE.length); $('typed').textContent = CODE.slice(0, typed);
      $('caret').style.opacity = t > 11.45 ? 0 : (Math.floor(t * 2.2) % 2 ? 1 : .15);
      $('field').style.borderColor = t > TYPE0 - .3 && t < 11.45 ? '#1E5A3A' : '#cfcac3';
      // clavier : monte à 10,3 s, descend après « Appliquer »
      const kbu = eo((t - 10.3) / .3) * (1 - eo((t - 11.6) / .3)); $('kb').style.transform = `translateY(${(1 - kbu) * 340}px)`;
      Object.values(KEY).forEach(e => e.style.background = '#fff');
      const tap = $('tap'); tap.style.opacity = 0;
      for (let i = 0; i < CODE.length; i++) { const tt = TYPE0 + i * TYPE_DT; if (t >= tt - .04 && t < tt + .1) {
        const key = KEY[CODE[i]]; key.style.background = '#B9BEC7'; let sx = key.offsetWidth / 2, sy = key.offsetHeight / 2, n = key;
        while (n && n.id !== 'scr') { sx += n.offsetLeft; sy += n.offsetTop; n = n.offsetParent; }
        tap.style.left = sx + 'px'; tap.style.top = sy + 'px'; tap.style.opacity = 1; tap.style.transform = `scale(${.7 + .3 * clamp((t - tt + .04) / .08)})`; } }
      if (t >= 11.44 && t < 11.62) { tap.style.left = '365px'; tap.style.top = '397px'; tap.style.opacity = 1; tap.style.transform = `scale(${.7 + .5 * clamp((t - 11.44) / .12)})`; }
      $('apply').style.background = t >= 11.44 && t < 11.6 ? '#123D27' : '#1E5A3A';
      const ap = clamp((t - 11.55) / .3); $('redLine').style.opacity = ap; $('redLine').style.transform = `translateY(${(1 - eo(ap)) * 10}px)`;
      $('totLine').style.transform = `translateY(${eo(ap) * 0}px)`; $('tot').textContent = t > 12.74 ? '13 500 F' : '15 000 F';
      $('tot').style.color = t > 12.74 ? '#C41628' : '#1d1d1f';
      $('redLine').style.display = 'block'; if (ap <= 0) $('redLine').style.opacity = 0;
      $('totLine').style.top = ap > 0 ? '578px' : '530px';
      $('payBtn').style.top = ap > 0 ? '650px' : '604px';
      // coupon qui glisse, puis tampon
      const cx = (t - 11.72) / .45, cp = $('coupon');
      cp.style.opacity = cx < 0 ? 0 : 1; cp.style.transform = `translateX(${(1 - eb(cx, 1.1)) * 1100 - 60}px) rotate(${-4 + (1 - eo(cx)) * 8}deg)`;
      const sx2 = (t - 12.62) / .14, st = $('stamp');
      st.style.opacity = sx2 < 0 ? 0 : clamp(sx2 * 3) * .96; st.style.transform = `rotate(-14deg) scale(${sx2 < 1 ? 2.4 - 1.4 * eio(sx2) : 1})`;
      if (t > 12.74 && t < 12.95) { const a = (1 - (t - 12.74) / .21) * 10; cam.style.transform += ` translate(${Math.sin(t * 90) * a}px,${Math.cos(t * 77) * a}px)`; }
    }
    if (k === 3) { // ---------------- PLAN 4 : livraison
      cam.style.transform = `scale(${1.03 - .008 * lt})`;
      const v0 = 900, a1 = 1.75, dd = .6; let s;
      if (lt < a1) s = v0 * lt; else if (lt < a1 + dd) { const u = lt - a1; s = v0 * a1 + v0 * (u - u * u / (2 * dd)); } else s = v0 * (a1 + dd / 2);
      $('far').style.transform = `translateX(${-s * .12}px)`; $('mid').style.transform = `translateX(${-s * .45}px)`; $('near').style.transform = `translateX(${-s}px)`;
      [...$('dash').children].forEach((r, i) => r.setAttribute('x', ((i * 150 - s) % 1350 + 1350) % 1350 - 135));
      $('sun').style.transform = `translateX(${-s * .03}px)`;
      const moving = lt < a1 + dd; const bob = moving ? Math.sin(lt * 18) * 2.5 : 0;
      const mx = 40 + eo(lt / .5) * 40; $('moto').style.transform = `translate(${mx - 80}px,${bob}px) rotate(${moving ? -.4 : 0}deg)`;
      document.querySelectorAll('#moto .spk').forEach(g => g.setAttribute('transform', `rotate(${(s / 60) * 57.3})`));
      // cadeau : saute du coffre jusqu'au pas de la porte
      const gx = (lt - 2.35) / .55, g = $('gift');
      if (gx < 0) g.style.opacity = 0; else { g.style.opacity = 1; const q = eio(gx);
        const x0 = 180, y0 = 950, x1 = 2620 - s + 10, y1 = 1030, hx = x0 + (x1 - x0) * q, hy = y0 + (y1 - y0) * q - Math.sin(Math.PI * clamp(gx)) * 260;
        const sq = gx > 1 ? 1 - Math.sin(clamp((gx - 1) / .5) * Math.PI) * .08 : 1; g.style.transform = `translate(${hx}px,${hy}px) scale(${(2 - sq) * (.7 + .3 * q)},${sq * (.7 + .3 * q)})`; g.style.transformOrigin = '100px 186px'; }
      pop($('t4a'), lt, 14.50 - T.p4, 'bounce', .45); pop($('t4b'), lt, 15.92 - T.p4, 'zoom', .38); pop($('t4c'), lt, 16.84 - T.p4, 'up', .4);
    }
    if (k === 4) { // ---------------- PLAN 5 : fin
      cam.style.transform = `scale(${1 + .01 * lt})`;
      const z = eo(lt / .9); $('logo').style.opacity = clamp(lt / .3); $('logo').style.transform = `scale(${.86 + .14 * z + .015 * lt})`;
      SP.forEach(([s, d, sp]) => { const x = lt - .2 - d; s.style.opacity = x < 0 ? 0 : Math.max(0, Math.sin(x * sp * 3)) * .95; s.style.transform = `scale(${x < 0 ? 0 : .5 + .5 * Math.abs(Math.sin(x * sp * 3))}) rotate(${x * 60}deg)`; });
      pop($('t5a'), lt, 18.85 - T.p5, 'bounce', .45); pop($('url'), lt, 20.15 - T.p5, 'zoom', .35); pop($('t5b'), lt, 20.45 - T.p5, 'up', .35);
    }
  }
}

(async () => {
  const out = path.join(DIR, 'out'), tag = 'noel21';
  const video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const evf = path.join(DIR, 'audio', `${tag}-bruitages.json`), sfx = path.join(DIR, 'audio', `${tag}-bruitages.wav`), mus = path.join(DIR, 'audio', `${tag}-musique.wav`);
  fs.writeFileSync(evf, JSON.stringify(EV.sort((a, b) => a[0] - b[0])));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { T, SUBS, SHELF, TYPE0, TYPE_DT, CODE }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  const NF = Math.round(DUR * FPS);
  if (process.env.CHECK) { // zone sûre des textes : x 80-920, y 250-1450 (sous-titres : bas ≤ 1570) ; chevauchements entre textes
    const bad = {}, over = {};
    for (let i = 0; i < NF; i += 2) { const t = i / FPS; await p.evaluate(t => window.frame(t), t);
      const rs = await p.evaluate(() => [...document.querySelectorAll('.t, .btn, #url, #cal, #subIn, #coupon, #stamp, #logo')].filter(e => {
        let n = e; while (n) { const cs = getComputedStyle(n); if (cs.display === 'none' || +cs.opacity < .5) return false; n = n.parentElement; } return true; })
        .map(e => { let R = e.getBoundingClientRect(); if (e.classList.contains('t')) { const rg = document.createRange(); rg.selectNodeContents(e); R = rg.getBoundingClientRect(); }
          return [(e.id || e.className) + ':' + e.textContent.trim().slice(0, 16), Math.round(R.left), Math.round(R.top), Math.round(R.right), Math.round(R.bottom)]; }));
      for (const [n, l, tp, r, bt] of rs) { const sub = n.startsWith('subIn'); if (l < 80 || r > 1000 || (!sub && r > 920) || tp < 250 || bt > (sub ? 1570 : 1450)) (bad[n] = bad[n] || []).push([+t.toFixed(2), l, tp, r, bt]); }
      for (let a = 0; a < rs.length; a++) for (let c = a + 1; c < rs.length; c++) { const A = rs[a], B = rs[c];
        if (/coupon|stamp/.test(A[0]) && /coupon|stamp/.test(B[0])) continue;
        if (A[1] < B[3] - 4 && B[1] < A[3] - 4 && A[2] < B[4] - 4 && B[2] < A[4] - 4) { const k = A[0] + ' ⟂ ' + B[0]; (over[k] = over[k] || []).push(+t.toFixed(2)); } } }
    for (const [k, v] of Object.entries(bad)) console.log('ZONE', k, v.length, 'images ; ex :', JSON.stringify(v.slice(0, 2)), '…', JSON.stringify(v.slice(-1)));
    for (const [k, v] of Object.entries(over)) console.log('CHEVAUCHE', k, v.length, 'images', v[0], '…', v[v.length - 1]);
    await b.close(); return; }
  if (process.env.FRAMES) { for (const t of process.env.FRAMES.split(',').map(Number)) { await p.evaluate(t => window.frame(t), t); await p.screenshot({ path: path.join(process.env.SNAP || out, `f-${t.toFixed(2)}.png`) }); } await b.close(); return; }
  execFileSync('python3', [path.join(DIR, 'bruitages.py'), sfx, String(DUR), evf, '-27'], { stdio: 'inherit' });
  execFileSync('python3', [path.join(DIR, 'musique-noel21.py'), mus, String(DUR), '20.2'], { stdio: 'inherit' });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < NF; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  // mixage : voix telle quelle (gain 1), musique ~17 dB sous la voix, bruitages ; limiteur de sécurité sur le total
  const MUS_DB = process.env.MUS_DB || '-14.5';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', VOIX, '-i', mus, '-i', sfx, '-filter_complex',
    `[1:a]aresample=48000,aformat=channel_layouts=stereo[v];[2:a]aresample=48000,volume=${MUS_DB}dB[m];[3:a]aresample=48000[s];[v][m][s]amix=inputs=3:normalize=0:duration=first,alimiter=limit=0.94:attack=2:release=50[a]`,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(DUR), '-movflags', '+faststart', final], { stdio: 'inherit' });
  fs.unlinkSync(video); console.log('ok', final);
})();
