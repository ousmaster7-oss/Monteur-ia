// Dessine les calques texte (PNG transparents 1080x1920) avec Chromium. Usage : node overlays.cjs
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'overlays');
const ORANGE = '#E8862E', INK = '#2B2B2B';
const base = `*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:'Inter Display','Inter',sans-serif}`;
const step = (n, title, sub) => `<style>${base}
.card{position:absolute;left:72px;top:300px;max-width:820px;background:rgba(255,255,255,.93);border-radius:28px;padding:30px 40px 32px;box-shadow:0 12px 40px rgba(0,0,0,.12)}
.k{font-size:30px;font-weight:600;letter-spacing:6px;color:${ORANGE};text-transform:uppercase}
.t{font-size:58px;font-weight:700;color:${INK};line-height:1.08;margin-top:10px}
.s{font-size:34px;font-weight:500;color:#666;margin-top:10px}</style>
<div class="card"><div class="k">Étape ${n}</div><div class="t">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
const pages = {
  hook: `<style>${base}
.w{position:absolute;left:0;right:0;top:330px;text-align:center}
.b{display:inline-block;background:${INK};color:#fff;font-size:40px;font-weight:600;letter-spacing:5px;padding:16px 34px;border-radius:999px;text-transform:uppercase}
.t{margin:26px auto 0;width:820px;font-size:88px;font-weight:800;line-height:1.04;color:#fff;background:rgba(25,20,18,.72);border-radius:36px;padding:34px 20px 40px}
.t span{color:#FFB25B}</style>
<div class="w"><div class="b">Routine éclat</div><div class="t">Ta peau<br><span>Vitamine C</span><br>en 4 étapes</div></div>`,
  step1: step(1, 'Solution micellaire', 'Vitamine C · démaquille & nettoie'),
  step2: step(2, 'Masque tissu', 'Hydrate & repose la peau'),
  step3: step(3, 'Sérum illuminateur', 'Vitamine C · revitalisant'),
  step4: step(4, 'Crème illuminatrice', 'Vitamine C + E'),
  final: `<style>${base}
.w{position:absolute;left:0;right:0;top:300px;text-align:center}
.box{display:inline-block;background:rgba(25,20,18,.62);border-radius:32px;padding:26px 50px 32px}.t{font-size:88px;font-weight:800;color:#fff}
.s{font-size:42px;font-weight:600;color:#FFB25B;margin-top:6px}</style>
<div class="w"><div class="box"><div class="t">Peau éclatante ✨</div><div class="s">La routine complète</div></div></div>`,
  end: `<style>${base} html,body{background:#fff}
.w{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.pre{font-size:36px;font-weight:500;letter-spacing:4px;color:#8a8a8a;text-transform:uppercase}
.logo{font-size:118px;font-weight:800;letter-spacing:14px;color:${INK};margin-top:28px;line-height:1}
.logo2{font-size:50px;font-weight:300;letter-spacing:30px;color:${ORANGE};margin-top:18px;padding-left:30px}
.line{width:180px;height:4px;background:${ORANGE};border-radius:4px;margin:46px 0}
.cta{font-size:42px;font-weight:600;color:#fff;background:${INK};padding:22px 48px;border-radius:999px}
.sub{font-size:32px;color:#777;margin-top:24px}</style>
<div class="w"><div class="pre">Soins Byphasse disponibles chez</div><div class="logo">DJOLOF</div><div class="logo2">BOUTIK</div><div class="line"></div><div class="cta">Commandez en message privé</div></div>`,
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [k, html] of Object.entries(pages)) {
    await p.setContent(`<!doctype html><meta charset="utf-8">${html}`); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `${k}.png`), omitBackground: k !== 'end' });
  }
  await b.close(); console.log('ok');
})();
