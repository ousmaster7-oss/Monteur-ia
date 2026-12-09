// Calques : petit logo (coin) et carte de fin Djolof Boutik. Usage : node overlays.cjs
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../../marque/logo-transparent.png')).toString('base64');
const base = `*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:'Inter Display','Inter',sans-serif}`;
const pages = {
  bug: `<style>${base}.b{position:absolute;left:44px;top:150px;background:rgba(255,255,255,.88);border-radius:22px;padding:14px 22px;box-shadow:0 6px 20px rgba(0,0,0,.12)}.b img{width:250px;display:block}</style><div class="b"><img src="${LOGO}"></div>`,
  end: `<style>${base} html,body{background:#fff}
.w{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.logo{width:860px}.line{width:160px;height:5px;background:#92C135;border-radius:5px;margin:56px 0 46px}
.prod{font-size:44px;font-weight:600;color:#555;margin-bottom:22px}
.pre{font-size:64px;font-weight:800;color:#0A4025}
.chez{font-size:52px;font-weight:600;color:#0A4025;margin-top:18px;font-style:italic}
.url{margin-top:22px;font-size:54px;font-weight:700;color:#fff;background:#6B9A2E;padding:26px 56px;border-radius:999px}</style>
<div class="w"><img class="logo" src="${LOGO}"><div class="line"></div><div class="prod">Mixa Crème Niacinamide · 400 ml</div><div class="pre">Disponible dès maintenant</div><div class="chez">chez</div><div class="url">djolofboutiksn.com</div></div>`,
};
(async () => {
  fs.mkdirSync(path.join(__dirname, 'overlays'), { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [k, h] of Object.entries(pages)) { await p.setContent(`<!doctype html><meta charset="utf-8">${h}`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(__dirname, 'overlays', k + '.png'), omitBackground: k !== 'end' }); }
  await b.close();
})();
