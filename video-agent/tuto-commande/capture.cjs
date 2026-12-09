// Capture les écrans du parcours de commande (mobile). N'envoie AUCUNE commande : on s'arrête avant « Confirmer ».
// Usage : node capture.cjs
const { chromium, devices } = require('playwright');
const path = require('path'); const D = path.join(__dirname, 'screens') + '/';
const PRODUCT = 'https://djolofboutiksn.com/products/byphasse-serum-illuminateur-vitamine-c-eclat-antioxydant-50-ml';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
  const p = await c.newPage();
  const shot = async (n, extra = {}) => { await p.waitForTimeout(1500);
    await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'sticky') && /livraison gratuite \?/i.test(e.textContent) && e.textContent.length < 200) e.style.display = 'none'; } }); await p.screenshot({ path: D + n + '.png', ...extra }); console.log(n); };
  const box = async (n, loc) => { const r = await loc.boundingBox(); require('fs').writeFileSync(D + n + '.json', JSON.stringify(r)); };
  await p.goto('https://djolofboutiksn.com', { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(3000);
  await shot('01-accueil');
  await p.goto(PRODUCT, { waitUntil: 'load' }); await p.waitForFunction(() => [...document.images].slice(0, 2).every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  // la galerie dépend d'un script externe bloqué ici : on recharge les images à la main
  await p.evaluate(async () => { for (const i of document.images) if (!i.naturalWidth) { const s = i.currentSrc || i.src || i.dataset.src; i.loading = 'eager'; i.removeAttribute('srcset'); i.src = ''; i.src = s; } });
  await p.waitForTimeout(4000); await shot('02-produit-haut');
  const add = p.getByRole('button', { name: /ajouter au panier/i }).first();
  await add.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 120)); await shot('03-produit-bouton'); await box('03-produit-bouton', add);
  await add.click(); await p.waitForTimeout(2000);
  const cmd = p.getByRole('button', { name: /^commander$/i }).or(p.getByRole('link', { name: /^commander$/i })).first();
  await shot('04-panier'); await box('04-panier', cmd);
  await cmd.click(); await p.waitForLoadState('load'); await p.waitForTimeout(5000);
  await shot('05-checkout-vide');
  const fill = async (name, v) => { const l = p.locator(`input[name="${name}"]:visible`).first(); await l.click(); await l.pressSequentially(v, { delay: 20 }); };
  await fill('firstName', 'Awa'); await fill('lastName', 'Diop'); await fill('address1', 'Sacré-Cœur 3, villa 12');
  await fill('address2', 'Près de la pharmacie'); await fill('city', 'Dakar'); await fill('phone', '77 000 00 00');
  await p.locator('input[name="firstName"]:visible').first().scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -160));
  await shot('06-checkout-rempli'); await box('06-tel', p.locator('input[name="phone"]:visible').first());
  await p.evaluate(() => { const h = [...document.querySelectorAll('h2,h3')].find(e => /exp.dition/i.test(e.textContent)); h.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); });
  await shot('07-zones'); await box('07-zones', p.locator('input[name="shipping_methods"]').first());
  const pay = p.getByText('Paiement', { exact: true }).first(); await pay.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -40));
  await shot('08-paiement');
  const conf = p.getByRole('button', { name: /confirmer ma commande/i }).first(); await conf.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 250));
  await shot('09-confirmer'); await box('09-confirmer', conf);
  await b.close(); // pas de clic sur Confirmer
})();
