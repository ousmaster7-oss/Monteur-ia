// Promo de Noël, style « pop » festif (d'après la référence du propriétaire) : 1080x1920, 30 i/s, 128 bpm.
// Couleurs de fête (rouge, or, vert sapin, blanc), coupes sur le temps, confettis, autocollants, bandeaux qui défilent.
// Usage : node fete.cjs [--lancement]   (--lancement : fin « Disponible dès maintenant », à publier dès le 21)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DIR = __dirname, LANC = process.argv.includes('--lancement');
const b64 = (f, m = 'image/png') => `data:${m};base64,` + fs.readFileSync(path.join(DIR, f)).toString('base64');
const FONT_A = b64('fonts/archivo-black-latin-400-normal.woff2', 'font/woff2'), FONT_L = b64('fonts/lilita-one-latin-400-normal.woff2', 'font/woff2');
const FEMME = b64(process.env.PORTRAIT || 'personnes/femme-800.png'), LOGO = b64('../marque/logo-transparent.png');
const OFFRE = { livraisonPrecision: process.env.LIVRAISON_PRECISION ?? 'À DAKAR', date: process.env.DATE_PROMO || '21 DÉC' };

const FPS = 30, B = 60 / 128; // un temps
// scènes : [id, début (temps), fin (temps)]
const SC = [['alerte', 0, 2], ['bang', 2, 3], ['chez', 3, 6], ['remise', 6, 12], ['seuil', 12, 18], ['livraison', 18, 24], ['date', 24, 30], ['final', 30, 37], ['fin', 37, 42]];
const DUR = 42 * B; // 19,7 s
const sfx = [];
SC.forEach(([id, a]) => a && sfx.push([a * B - .12, 'whoosh']));

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;src:url(${FONT_A})} @font-face{font-family:L;src:url(${FONT_L})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:A,sans-serif;text-transform:uppercase}
.sc{position:absolute;inset:0;display:none;overflow:hidden}
.el{position:absolute;left:0;right:0;text-align:center;will-change:transform}
.t{color:#fff;-webkit-text-stroke:14px #111;paint-order:stroke fill;text-shadow:10px 12px 0 #111;line-height:1}
.tb{color:#111;line-height:1}
.tag{display:inline-block;font-family:L;padding:14px 40px 20px;border-radius:14px;box-shadow:8px 10px 0 #111}
.stk{position:absolute;font-family:'Noto Color Emoji';line-height:1;filter:drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff) drop-shadow(8px 12px 0 rgba(0,0,0,.25))}
.rays{position:absolute;left:50%;top:50%;width:3400px;height:3400px;margin:-1700px 0 0 -1700px;border-radius:50%}
.circ{position:absolute;left:50%;width:600px;height:600px;margin-left:-300px;border-radius:50%;border:18px solid #FFD23F;box-shadow:0 0 0 12px #111,14px 18px 0 12px rgba(0,0,0,.35);overflow:hidden;background:#F7C9D3}
.circ img{width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.burst{position:absolute;width:300px;height:300px;display:flex;align-items:center;justify-content:center;font-family:L;font-size:96px;color:#C8102E;
 background:#FFD23F;clip-path:polygon(50% 0,59% 12%,73% 5%,76% 20%,91% 18%,86% 33%,100% 40%,89% 51%,98% 64%,84% 69%,86% 84%,71% 82%,64% 96%,53% 86%,42% 99%,36% 84%,21% 90%,19% 75%,3% 72%,11% 58%,0 46%,13% 37%,6% 22%,21% 21%,23% 6%,37% 14%);filter:drop-shadow(8px 10px 0 #111)}
.tick{position:absolute;left:-200px;width:1500px;height:96px;background:#FFD23F;border-top:6px solid #111;border-bottom:6px solid #111;white-space:nowrap;overflow:hidden;font-family:L;font-size:58px;line-height:84px;color:#111}
.tick span{display:inline-block}
.slot{display:inline-flex;gap:10px;background:#111;padding:14px;border-radius:22px;box-shadow:10px 14px 0 rgba(0,0,0,.35)}
.slot b{display:inline-block;width:112px;height:170px;background:#FFD23F;border-radius:10px;font-family:A;font-size:120px;line-height:170px;color:#111;font-weight:400}
.slot b.sp{width:40px;background:transparent}
canvas{position:absolute;inset:0;pointer-events:none}
</style>
<div id="root"></div><canvas id="cf" width="1080" height="1920"></canvas>`;

function page(cfg) {
  const { B, DUR, SC, FEMME, LOGO, O, LANC } = cfg;
  const root = document.getElementById('root');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const eb = x => { x = clamp(x); const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const stripes = (a, b, w = 70, ang = 45) => `repeating-linear-gradient(${ang}deg,${a} 0 ${w}px,${b} ${w}px ${2 * w}px)`;
  const rays = (a, b) => `<div class="rays" style="background:repeating-conic-gradient(from 0deg,${a} 0 9deg,${b} 9deg 18deg)"></div>`;
  const dots = (bg, dot) => `background:radial-gradient(circle,${dot} 0 13px,transparent 14px) 0 0/76px 76px,radial-gradient(circle,${dot} 0 13px,transparent 14px) 38px 38px/76px 76px,${bg}`;
  const checker = (a, b) => `background:conic-gradient(${a} 25%,${b} 0 50%,${a} 0 75%,${b} 0) 0 0/160px 160px`;
  const TK = (txt) => `<span>${(txt + ' • ').repeat(10)}</span>`;
  const H = {
    alerte: `<div class="sc" style="background:#FFD23F"><div class="el tb" data-a="slam" style="top:800px;font-size:220px;letter-spacing:-4px">ALERTE</div>
      <div class="el" data-a="pop" data-d=".45" style="top:1060px"><span class="tag" style="background:#C8102E;color:#fff;font-size:84px">NOËL 🎄</span></div></div>`,
    bang: `<div class="sc" style="background:#0F8A4A">${rays('rgba(255,255,255,.07)', 'transparent')}<div class="el t" data-a="slam" style="top:760px;font-size:330px">!!!</div>
      <div class="stk" data-a="pop" data-d=".1" style="left:170px;top:520px;font-size:190px">🎉</div><div class="stk" data-a="pop" data-d=".2" style="left:720px;top:1250px;font-size:170px">🎅</div></div>`,
    chez: `<div class="sc" style="background:${stripes('#C8102E', '#fff', 64)}" data-pan="1"><div class="el" data-a="up" style="top:650px"><span class="tag" style="background:#fff;color:#111;font-size:80px;font-family:L">chez</span></div>
      <div class="el" data-a="left" data-d=".15" style="top:800px;transform:rotate(-4deg)"><span class="tag" style="background:#111;color:#FFD23F;font-size:150px;font-family:A;padding:20px 50px">DJOLOF</span></div>
      <div class="el" data-a="right" data-d=".3" style="top:1010px;transform:rotate(3deg)"><span class="tag" style="background:#0F8A4A;color:#fff;font-size:150px;font-family:A;padding:20px 50px">BOUTIK</span></div>
      <div class="stk" data-a="pop" data-d=".55" style="left:760px;top:1300px;font-size:200px">🎁</div><div class="stk" data-a="pop" data-d=".65" style="left:110px;top:430px;font-size:150px">✨</div></div>`,
    remise: `<div class="sc" style="background:#C8102E">${rays('#E01E45', '#C8102E')}
      <div class="circ" data-a="pop" style="top:560px"><img src="${FEMME}"></div>
      <div class="burst" data-a="burst" data-d=".95" style="left:640px;top:420px">-10%</div>
      <div class="stk" data-a="pop" data-d=".3" style="left:120px;top:560px;font-size:120px">✨</div><div class="stk" data-a="pop" data-d=".4" style="left:840px;top:1100px;font-size:110px">✨</div>
      <div class="stk" data-a="pop" data-d=".5" style="left:110px;top:1060px;font-size:140px">🎄</div>
      <div class="el" data-a="up" data-d="1.6" style="top:1290px"><span class="tag" style="background:#111;color:#fff;font-size:72px;font-family:A">SUR VOTRE COMMANDE</span></div></div>`,
    seuil: `<div class="sc" style="${dots('#0F8A4A', 'rgba(255,255,255,.14)')}">
      <div class="tick" data-tk="1" style="top:300px;transform:rotate(-5deg)">${TK('PROMO DE NOËL • -10% • DJOLOF BOUTIK')}</div>
      <div class="tick" data-tk="-1" style="top:1560px;transform:rotate(4deg)">${TK('DJOLOF BOUTIK • -10% • JOYEUX NOËL')}</div>
      <div class="el t" data-a="up" style="top:600px;font-size:120px">DÈS</div>
      <div class="el t" data-a="slam" data-d=".3" style="top:760px;font-size:250px;color:#FFD23F">15.000</div>
      <div class="el t" data-a="up" data-d=".65" style="top:1030px;font-size:150px">FCFA</div>
      <div class="el" data-a="pop" data-d=".95" style="top:1230px"><span class="tag" style="background:#FFD23F;color:#111;font-size:80px;font-family:A">D'ACHAT</span></div>
      <div class="stk" data-a="pop" data-d="1.1" style="left:800px;top:520px;font-size:150px">💸</div><div class="stk" data-a="pop" data-d="1.25" style="left:90px;top:1180px;font-size:150px">💸</div></div>`,
    livraison: `<div class="sc" style="background:${stripes('#0B5E35', '#0F8A4A', 90, -45)}" data-pan="-1">
      <div data-a="drive" style="position:absolute;left:250px;top:400px;width:580px;filter:drop-shadow(12px 14px 0 rgba(0,0,0,.3))"><svg viewBox="0 0 300 180" stroke="#111" stroke-width="9" stroke-linejoin="round"><rect x="10" y="20" width="175" height="115" rx="12" fill="#fff"/><path d="M185 55h55l45 45v35H185z" fill="#C8102E"/><path d="M200 68h34l30 30h-64z" fill="#BFE6F5" stroke-width="7"/><circle cx="62" cy="140" r="26" fill="#333"/><circle cx="62" cy="140" r="9" fill="#ddd" stroke-width="5"/><circle cx="238" cy="140" r="26" fill="#333"/><circle cx="238" cy="140" r="9" fill="#ddd" stroke-width="5"/><path d="M98 20v115M10 78h175" stroke="#C8102E" stroke-width="14"/><path d="M98 20v115M10 78h175" stroke="#FFD23F" stroke-width="5"/></svg></div>
      <div class="el t" data-a="slam" data-d=".3" style="top:830px;font-size:150px">LIVRAISON</div>
      <div class="el t" data-a="slam" data-d=".55" style="top:990px;font-size:190px;color:#FFD23F">OFFERTE</div>
      <div class="el" data-a="pop" data-d=".9" style="top:1240px"><span class="tag" style="background:#C8102E;color:#fff;font-size:76px;font-family:A">DÈS 30.000 FCFA</span></div>
      ${O.livraisonPrecision ? `<div class="el" data-a="up" data-d="1.15" style="top:1400px"><span class="tag" style="background:#fff;color:#111;font-size:60px">${O.livraisonPrecision}</span></div>` : ''}
      <div class="stk" data-a="pop" data-d="1.2" style="left:90px;top:330px;font-size:130px">🎁</div></div>`,
    date: `<div class="sc" style="${checker('#0B5E35', '#0F8A4A')}">
      <div class="el t" data-a="up" style="top:600px;font-size:100px">RENDEZ-VOUS</div>
      <div class="el t" data-a="up" data-d=".12" style="top:720px;font-size:100px">LE</div>
      <div class="el" data-a="pop" data-d=".3" style="top:880px"><div class="slot" id="slot">${[...O.date].map(c => c === ' ' ? '<b class="sp"></b>' : `<b data-c="${c}">${c}</b>`).join('')}</div></div>
      <div class="el" data-a="up" data-d="2.0" style="top:1150px"><span class="tag" style="background:#FFD23F;color:#111;font-size:62px">PROMO DE NOËL 🎄</span></div>
      <div class="stk" data-a="pop" data-d="2.1" style="left:120px;top:400px;font-size:150px">🎉</div><div class="stk" data-a="pop" data-d="2.2" style="left:790px;top:1320px;font-size:150px">⛄</div></div>`,
    final: `<div class="sc" style="background:#C8102E">${rays('#E01E45', '#C8102E')}
      <div class="el t" data-a="slam" style="top:190px;font-size:128px">PROMO</div><div class="el t" data-a="slam" data-d=".12" style="top:330px;font-size:128px;color:#FFD23F">DE NOËL</div>
      <div class="circ" data-a="pop" data-d=".2" style="top:560px;width:520px;height:520px;margin-left:-260px"><img src="${FEMME}"></div>
      <div class="burst" data-a="burst" data-d=".5" style="left:650px;top:500px;width:250px;height:250px;font-size:80px">-10%</div>
      <div class="el" data-a="up" data-d=".7" style="top:1170px;transform:rotate(-2deg)"><span class="tag" style="background:#FFD23F;color:#111;font-size:64px;font-family:A">${LANC ? 'C’EST PARTI !' : 'DÈS LE 21 DÉCEMBRE'}</span></div>
      <div class="el" data-a="pop" data-d="1.0" style="top:1330px"><span class="tag" style="background:#111;color:#fff;font-size:76px;font-family:A;padding:22px 60px">J'EN PROFITE</span></div>
      <div class="el" data-a="up" data-d="1.25" style="top:1510px;font-family:L;font-size:60px;color:#fff;text-transform:none">djolofboutiksn.com</div>
      <div class="stk" data-a="pop" data-d=".8" style="left:90px;top:1610px;font-size:120px">🛍️</div><div class="stk" data-a="pop" data-d=".9" style="left:870px;top:1600px;font-size:120px">🎄</div></div>`,
    fin: `<div class="sc" style="background:#F2DED0;text-transform:none;font-family:'Inter Display',Inter,sans-serif">
      <img data-a="pop" class="el" src="${LOGO}" style="left:210px;right:auto;top:560px;width:660px">
      <div class="el" data-a="up" data-d=".15" style="top:790px;height:4px;width:120px;left:480px;right:auto;background:#6B9A2E;border-radius:4px"></div>
      <div class="el" data-a="up" data-d=".25" style="top:840px;font-size:${LANC ? 66 : 84}px;font-weight:800;color:#0A4025">${LANC ? 'Disponible dès maintenant' : 'Promo de Noël'}</div>
      <div class="el" data-a="up" data-d=".38" style="top:${LANC ? 940 : 960}px;font-size:${LANC ? 54 : 58}px;font-weight:600;font-style:italic;color:#6B9A2E">${LANC ? 'chez' : 'dès le 21 décembre'}</div>
      <div class="el" data-a="pop" data-d=".5" style="top:1070px"><span style="display:inline-block;background:#6B9A2E;color:#fff;font-weight:800;font-size:58px;padding:26px 60px;border-radius:999px">djolofboutiksn.com</span></div>
      <div class="stk" data-a="pop" data-d=".7" style="left:120px;top:380px;font-size:110px">🎄</div><div class="stk" data-a="pop" data-d=".8" style="left:840px;top:1320px;font-size:110px">🎁</div></div>`,
  };
  const scenes = SC.map(([id, a, b]) => { root.insertAdjacentHTML('beforeend', H[id]); const e = root.lastElementChild;
    const els = [...e.querySelectorAll('[data-a]')].map(x => ({ x, a: x.dataset.a, d: +(x.dataset.d || 0), base: x.style.transform || '' }));
    return { id, a: a * B, b: b * B, e, els, tks: [...e.querySelectorAll('[data-tk]')], slot: e.querySelector('#slot') }; });

  // confettis + neige (déterministes)
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const COLS = ['#FFD23F', '#fff', '#0F8A4A', '#C8102E', '#92C135'];
  const conf = Array.from({ length: 90 }, () => ({ x: r() * 1080, y: r() * 1920, w: 10 + r() * 14, h: 6 + r() * 8, v: 160 + r() * 240, sp: r() * 6 - 3, c: COLS[(r() * 5) | 0], ph: r() * 6 }));
  const cv = document.getElementById('cf'), cx = cv.getContext('2d');
  const confetti = (t, on) => { cx.clearRect(0, 0, 1080, 1920); if (!on) return;
    for (const p of conf) { const y = (p.y + t * p.v) % 2000 - 40, x = p.x + Math.sin(t * 2 + p.ph) * 30; cx.save(); cx.translate(x, y); cx.rotate(t * p.sp + p.ph); cx.scale(1, Math.cos(t * 4 + p.ph)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); } };

  const A = (k, lt, base, wob) => { // renvoie [opacité, transform]
    const R = base ? base + ' ' : '';
    if (lt < 0) return [0, R];
    if (k === 'slam') { const p = eo(lt / .22); return [clamp(lt / .06), `${R}scale(${2.3 - 1.3 * p})`]; }
    if (k === 'pop') { const p = eb(lt / .42); return [clamp(lt / .08), `${R}scale(${p}) rotate(${wob ? Math.sin(lt * 3) * 4 : 0}deg)`]; }
    if (k === 'burst') { const p = eb(lt / .45); return [clamp(lt / .08), `${R}scale(${p * (1 + .05 * Math.sin(lt * 9))}) rotate(${-14 + lt * 20}deg)`]; }
    if (k === 'up') { const p = eb(lt / .4); return [clamp(lt / .1), `${R}translateY(${(1 - p) * 140}px)`]; }
    if (k === 'left' || k === 'right') { const p = eo(lt / .32); return [1, `${R}translateX(${(1 - p) * (k === 'left' ? -1200 : 1200)}px)`]; }
    if (k === 'drive') { const p = eo(lt / .5); return [1, `${R}translateX(${(1 - p) * -1300}px) translateY(${Math.abs(Math.sin(lt * 14)) * -10}px)`]; }
    return [1, R];
  };
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  window.frame = t => {
    let cur = null;
    for (const sc of scenes) { const on = t >= sc.a && t < sc.b; sc.e.style.display = on ? 'block' : 'none'; if (on) cur = sc; }
    if (!cur) return;
    const lt = t - cur.a;
    const punch = 1 + .06 * (1 - eo(lt / .25)); // petit zoom à chaque coupe
    const slamT = cur.els.filter(o => o.a === 'slam').map(o => lt - o.d - .2).filter(x => x >= 0 && x < .25);
    const sh = slamT.length ? (1 - slamT[0] / .25) * 14 : 0;
    cur.e.style.transform = `scale(${punch}) translate(${Math.sin(t * 90) * sh}px,${Math.cos(t * 77) * sh}px)`;
    if (cur.e.dataset.pan) cur.e.style.backgroundPosition = `${lt * 120 * cur.e.dataset.pan}px 0`;
    for (const o of cur.els) { const [op, tf] = A(o.a, lt - o.d, o.base, o.x.classList.contains('stk')); o.x.style.opacity = op; o.x.style.transform = tf;
      if (o.x.classList.contains('stk') && lt - o.d > .42) o.x.style.transform = `${o.base} rotate(${Math.sin((lt - o.d) * 3) * 6}deg) translateY(${Math.sin((lt - o.d) * 2.4) * 10}px)`; }
    for (const tk of cur.tks) tk.firstElementChild.style.transform = `translateX(${(-((lt * 260) % 900)) * +tk.dataset.tk - (tk.dataset.tk < 0 ? 900 : 0)}px)`;
    if (cur.slot) [...cur.slot.querySelectorAll('b[data-c]')].forEach((b, i) => { const stop = .45 + i * .2; b.textContent = lt - .3 < stop ? CH[Math.floor((lt * 22 + i * 7)) % CH.length] : b.dataset.c; b.style.background = lt - .3 >= stop && lt - .3 < stop + .12 ? '#fff' : '#FFD23F'; });
    confetti(t, ['remise', 'final', 'bang'].includes(cur.id));
  };
  // instants des bruitages, renvoyés au script
  const fx = [];
  for (const sc of scenes) for (const o of sc.els) { const t0 = sc.a + o.d; fx.push([t0, o.a === 'slam' ? 'slam' : o.a === 'burst' ? 'ding' : o.a === 'drive' ? 'whoosh' : o.x.classList.contains('stk') ? 'pop' : 'pop']); }
  const ds = scenes.find(x => x.id === 'date'); if (ds) { const n = ds.slot.querySelectorAll('b[data-c]').length; for (let k = 0; k < 40; k++) { const tt = ds.a + .3 + k * .045; if (tt < ds.a + .3 + .45 + (n - 1) * .2) fx.push([tt, 'tick']); } fx.push([ds.a + .3 + .45 + (n - 1) * .2, 'ding']); }
  const fn = scenes.find(x => x.id === 'final'); fx.push([fn.a + .5, 'sparkle']);
  return fx;
}

(async () => {
  const out = path.join(DIR, 'out'); fs.mkdirSync(out, { recursive: true });
  const tag = 'fete' + (LANC ? '-lancement' : ''), video = path.join(out, `.${tag}-muet.mp4`), final = path.join(out, `djolof-promo-noel-${tag}.mp4`);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  const fx = await p.evaluate(([fn, cfg]) => (0, eval)('(' + fn + ')')(cfg), [page.toString(), { B, DUR, SC, FEMME, LOGO, O: OFFRE, LANC }]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  // bruitages : on garde les pops espacés d'au moins 0,12 s pour ne pas saturer
  const all = [...sfx, ...fx].sort((a, c) => a[0] - c[0]); const keep = []; const last = {};
  for (const [t, k] of all) { if (k !== 'tick' && last[k] !== undefined && t - last[k] < .12) continue; last[k] = t; keep.push([+t.toFixed(3), k]); }
  const sfxFile = path.join(DIR, 'audio', `${tag}-sfx.json`); fs.mkdirSync(path.dirname(sfxFile), { recursive: true }); fs.writeFileSync(sfxFile, JSON.stringify(keep));
  const wav = path.join(DIR, 'audio', `${tag}.wav`);
  execFileSync('python3', [path.join(DIR, 'musique-pop.py'), wav, String(DUR.toFixed(3)), sfxFile], { stdio: 'inherit' });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS);
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => window.frame(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  const args = ['-v', 'error', '-y', '-i', video, '-i', wav, '-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final];
  execFileSync('ffmpeg', args, { stdio: 'inherit' }); fs.unlinkSync(video);
  console.log('ok', final, DUR.toFixed(2) + ' s');
})();
