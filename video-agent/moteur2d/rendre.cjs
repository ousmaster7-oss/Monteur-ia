// Moteur 2D (photos, cartes, textes) : rend page.html d'un projet image par image dans Chromium.
// Usage : [Q=1.3333333333] [WK=4] [OUT=muet.mp4] node moteur2d/rendre.cjs takes/<projet>     Contrôle : SNAP=1,2.5 (images dans stills/)
// La page expose window.DUR, window.ready (promesse) et window.frame(t).
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), path = require('path'), http = require('http');
const P = path.resolve(process.argv[2]), Q = +(process.env.Q || 1), WK = +(process.env.WK || 4), FPS = 30, V = path.join(__dirname, '..');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.normalize(u.startsWith('/commun/') ? path.join(V, u.slice(8)) : path.join(P, u)); if (!f.startsWith(V) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const bs = [], mk = async () => { const b = await chromium.launch(); bs.push(b); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: Q }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('ERR', m.text())); await p.goto(`http://localhost:${srv.address().port}/page.html`); await p.evaluate(() => window.ready); return p; };
  const shot = async (p, t) => { await p.evaluate(t => window.frame(t), t); return p.screenshot({ type: 'jpeg', quality: 96 }); };
  if (process.env.SNAP) { const L = process.env.SNAP.split(',').map(Number); let i = 0; fs.mkdirSync(P + '/stills', { recursive: true }); await Promise.all(Array.from({ length: Math.min(WK, L.length) }, async () => { const p = await mk(); while (i < L.length) { const t = L[i++]; fs.writeFileSync(`${P}/stills/${t.toFixed(2).padStart(5, '0')}.jpg`, await shot(p, t)); } })); }
  else { fs.mkdirSync(P + '/out', { recursive: true }); const p0 = await mk(), tot = Math.round(FPS * await p0.evaluate(() => window.DUR)), done = {}, t0 = Date.now(); let next = 0, w = 0;
    const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-vf', `scale=${Math.round(1080 * Q)}:${Math.round(1920 * Q)}:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', P + '/out/' + (process.env.OUT || 'muet.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    await Promise.all(Array.from({ length: WK }, async (_, k) => { const p = k ? await mk() : p0; while (next < tot) { const n = next++; while (n > w + 80) await new Promise(r => setTimeout(r, 20)); done[n] = await shot(p, n / FPS); while (done[w]) { if (!f.stdin.write(done[w])) await new Promise(r => f.stdin.once('drain', r)); delete done[w]; w++; } } }));
    f.stdin.end(); await new Promise(r => f.on('close', r)); console.log('fini', tot, 'images', Math.round((Date.now() - t0) / 1000) + ' s'); }
  await Promise.all(bs.map(b => b.close())); srv.close();
})();
