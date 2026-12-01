// V2, style « explainer illustré » : fond blanc, un plan toutes les ~2-3 s (poses du personnage, texte tapé, bulle de pensée).
// Usage : node render2.cjs <prefix audio> <16x9|9x16> <sortie.mp4> [musique.mp3]   (STILLS=t1,t2 pour des images fixes)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const [prefix, layout, outFile, music] = process.argv.slice(2);
const FPS = 30, V = layout === '9x16', W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const SK = path.resolve(__dirname, '../../.claude/skills/short-editing');
const tl = JSON.parse(fs.readFileSync(`${prefix}.json`, 'utf8'));
const script = JSON.parse(fs.readFileSync(path.join(__dirname, 'script.json'), 'utf8'));
const extra = fs.existsSync(path.join(__dirname, 'scenes-extra.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'scenes-extra.json'), 'utf8')) : [];
const allScenes = [...script.scenes, ...extra];

const POSES = ['idris', 'pose-buste-34g', 'pose-pied-face', 'pose-buste-34d', 'pose-buste-profil', 'pose-pied-34g', 'pose-pied-34d'];
const FULL = n => n.startsWith('pose-pied');

// Découpe chaque phrase en morceaux (ponctuation), un plan par morceau d'au moins ~1,5 s
const shots = [];
let poseI = 0, seenScene = new Set();
for (const it of tl.items) {
  const sc = allScenes[it.scene];
  const parts = it.text.split(/(?<=[,.:;!?])\s+/).filter(Boolean);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let t = it.start, groups = [], cur = '', curD = 0;
  for (const p of parts) {
    const d = it.dur * p.length / total;
    cur = cur ? cur + ' ' + p : p; curD += d;
    if (curD >= 1.5) { groups.push([cur, curD]); cur = ''; curD = 0; }
  }
  if (cur) { if (groups.length) { groups[groups.length - 1][0] += ' ' + cur; groups[groups.length - 1][1] += curD; } else groups.push([cur, curD]); }
  groups.forEach(([text, d], gi) => {
    const first = !seenScene.has(it.scene); seenScene.add(it.scene);
    const words = text.split(/\s+/).length;
    let type;
    if (first && sc.tag) type = 'card';
    else if (words <= 6 && shots.length % 3 === 2) type = 'type';
    else type = 'pose';
    const shot = { type, text: text.replace(/[«»]/g, ''), start: t, end: t + d, label: sc.title, tag: sc.tag, icon: sc.icon };
    if (type === 'pose') { shot.pose = POSES[poseI++ % POSES.length]; shot.bubble = (shots.length % 2 === 0); shot.side = (shots.length % 4 < 2) ? 0 : 1; }
    shots.push(shot); t += d;
  });
}
shots.forEach((s, i) => { s.start = i === 0 ? 0 : s.start; s.end = i + 1 < shots.length ? shots[i + 1].start : tl.duration; });

// Sous-titres (9:16 seulement)
const subs = [];
if (V) for (const it of tl.items) {
  const words = it.text.replace(/[«»]/g, '').split(/\s+/); const chunks = []; let c = [];
  for (const w of words) { c.push(w); if (c.length >= 3 || /[.,:;!?]$/.test(w)) { chunks.push(c.join(' ')); c = []; } }
  if (c.length) chunks.push(c.join(' '));
  const tot = chunks.reduce((a, x) => a + x.length, 0); let t = it.start;
  for (const x of chunks) { const d = it.dur * x.length / tot; subs.push({ text: x.replace(/[.,;]$/, ''), start: t, end: t + d }); t += d; }
}

const f = n => 'file://' + path.join(SK, 'engine/fonts', n);
const img = n => 'file://' + path.join(__dirname, 'assets', n + '.png');
const icon = n => 'file://' + path.join(SK, 'assets/icons/svg', n + '.svg');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:M;src:url(${f('Montserrat.ttf')})}
@font-face{font-family:T;src:url(${f('JetBrainsMono.ttf')})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#fff}
#stage{position:absolute;inset:0;transform-origin:50% 60%}
#char{position:absolute;transform-origin:50% 100%}
#label{position:absolute;font-family:M;font-weight:800;color:#111;${V ? 'font-size:76px;left:60px;right:60px;top:200px;text-align:center' : 'font-size:64px;top:48px'}}
#bubble{position:absolute;width:${V ? 300 : 260}px;height:${V ? 230 : 200}px}
#bubble .c{position:absolute;inset:0;border:5px solid #222;border-radius:50%;background:#fff}
#bubble .d1,#bubble .d2{position:absolute;border:4px solid #222;border-radius:50%;background:#fff}
#bubble .d1{width:38px;height:38px;bottom:-34px}#bubble .d2{width:22px;height:22px;bottom:-64px}
#bubble img{position:absolute;width:55%;left:22.5%;top:12%}
#type{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 ${V ? 80 : 220}px;
  font-family:T;font-weight:500;color:#E00000;font-size:${V ? 70 : 64}px;line-height:1.3}
#card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 120px;font-family:T;color:#1530D8}
#card .n{font-size:${V ? 64 : 56}px}#card .t{font-size:${V ? 84 : 76}px;margin-top:10px}
#sub{position:absolute;left:50px;right:50px;top:1430px;text-align:center}
#sub span{display:inline-block;font-family:M;font-weight:800;font-size:68px;color:#111;background:#FFD23F;padding:8px 22px;border-radius:14px;box-shadow:0 6px 0 #111}
</style></head><body>
<div id="stage"><img id="char"><div id="label"></div><div id="bubble"><div class="c"></div><div class="d1"></div><div class="d2"></div><img></div></div>
<div id="type"></div><div id="card"><div class="n"></div><div class="t"></div></div>
${V ? '<div id="sub"><span></span></div>' : ''}
<script>
const S=${JSON.stringify(shots)}, SUB=${JSON.stringify(subs)}, V=${V}, W=${W}, H=${H};
const IMG=${JSON.stringify(Object.fromEntries(POSES.map(p => [p, img(p)])))};
const ICON=${JSON.stringify(Object.fromEntries([...new Set(shots.map(s => s.icon))].map(n => [n, icon(n)])))};
const FULL=${JSON.stringify(Object.fromEntries(POSES.map(p => [p, FULL(p)])))};
const $=id=>document.getElementById(id), cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eb=x=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
let last=-1;
window.render=t=>{
  const k=Math.max(0,S.findIndex(s=>t>=s.start&&t<s.end)), s=S[k], lt=t-s.start, d=s.end-s.start;
  const stage=$('stage'), ty=$('type'), cd=$('card');
  if(k!==last){ last=k;
    stage.style.display=s.type==='pose'?'block':'none'; ty.style.display=s.type==='type'?'flex':'none'; cd.style.display=s.type==='card'?'flex':'none';
    if(s.type==='pose'){
      const c=$('char'); c.src=IMG[s.pose]; const full=FULL[s.pose];
      const h=V?(full?1250:1250):(full?960:860); c.style.height=h+'px';
      const cx=V?W/2:(s.side?W*0.58:W*0.42);
      c.onload=null; c.style.left=(cx)+'px'; c.style.bottom=(V?(full?60:0):(full?-40:0))+'px'; c.style.marginLeft='0px';
      c.dataset.cx=cx;
      $('label').textContent=s.label; if(!V){ $('label').style.left='0'; $('label').style.right='0'; $('label').style.textAlign='center'; }
      const b=$('bubble'); b.style.display=s.bubble?'block':'none'; b.querySelector('img').src=ICON[s.icon];
    }
    if(s.type==='card'){ cd.querySelector('.n').textContent=s.tag; cd.querySelector('.t').textContent=s.label; }
  }
  if(s.type==='pose'){
    const c=$('char'); const w=c.getBoundingClientRect().width/ (c._sc||1);
    c.style.marginLeft=(-c.offsetWidth/2)+'px';
    const zoom=1+0.05*(lt/d)+0.04*(1-eb(lt/0.18)); stage.style.transform='scale('+zoom+')';
    const b=$('bubble'), cx=+c.dataset.cx, top=c.offsetTop;
    b.style.left=(V?cx+120:(s.side?cx-c.offsetWidth/2-200:cx+c.offsetWidth/2-60))+'px'; b.style.top=(V?Math.max(330,top-120):Math.max(150,top-40))+'px';
    b.style.transform='scale('+eb((lt-0.2)/0.35)+')';
  }
  if(s.type==='type'){ const n=Math.floor(s.text.length*cl(lt/Math.min(0.9,d*0.6))); ty.textContent=s.text.slice(0,n); }
  if(s.type==='card'){ const full=(s.tag+' '+s.label).length, n=Math.floor(full*cl(lt/Math.min(1.1,d*0.7)));
    cd.querySelector('.n').textContent=s.tag.slice(0,n); cd.querySelector('.t').textContent=s.label.slice(0,Math.max(0,n-s.tag.length-1)); }
  if(V){ const sb=SUB.find(x=>t>=x.start&&t<x.end), sp=$('sub').firstChild;
    if(sb&&s.type==='pose'){sp.style.visibility='visible';sp.textContent=sb.text;sp.style.transform='scale('+(0.9+0.1*eb((t-sb.start)/0.12))+')';} else sp.style.visibility='hidden'; }
};
</script></body></html>`;
const htmlFile = path.join(__dirname, `.render2-${layout}.html`);
fs.writeFileSync(htmlFile, html);

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto('file://' + htmlFile);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  // précharge toutes les images de poses et d'icônes
  await page.evaluate(urls => Promise.all(urls.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; }))), [...POSES.map(img), ...[...new Set(shots.map(s => s.icon))].map(icon)]);
  const frame = async t => { await page.evaluate(t => window.render(t), t); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r()))); await page.evaluate(t => window.render(t), t); };
  if (process.env.STILLS) {
    for (const t of process.env.STILLS.split(',').map(Number)) { await frame(t); await page.screenshot({ path: `stills/v2-${layout}-${t}.jpg`, type: 'jpeg', quality: 80 }); }
    console.log(shots.length, 'plans, moyenne', (tl.duration / shots.length).toFixed(2), 's');
    await browser.close(); return;
  }
  const inputs = ['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', `${prefix}.wav`];
  let filter = '[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0[v]';
  if (music) { inputs.push('-stream_loop', '-1', '-i', music); filter += `;[2:a]aresample=48000,volume=0.09,afade=t=out:st=${(tl.duration - 2).toFixed(2)}:d=2[m];[v][m]amix=inputs=2:duration=first:normalize=0[mx];[mx]loudnorm=I=-14:TP=-1.5:LRA=11[a]`; }
  else filter += ';[v]loudnorm=I=-14:TP=-1.5:LRA=11[a]';
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', tl.duration.toFixed(3), '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.ceil(tl.duration * FPS), t0 = Date.now();
  for (let i = 0; i < total; i++) {
    await frame(i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 600 === 0) console.log(`${layout} ${i}/${total} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
  console.log('ok', outFile, shots.length, 'plans', ((Date.now() - t0) / 1000).toFixed(0), 's');
})();
