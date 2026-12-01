// Rendu d'une vidéo voix off + personnage : HTML piloté image par image dans Chromium, encodé par ffmpeg.
// Usage : node render.cjs <prefix audio> <16x9|9x16> <sortie.mp4> [musique.mp3] [fps]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const [prefix, layout, outFile, music, fpsArg] = process.argv.slice(2);
const FPS = Number(fpsArg || 30);
const V = layout === '9x16';
const W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const SK = path.resolve(__dirname, '../../.claude/skills/short-editing');
const tl = JSON.parse(fs.readFileSync(`${prefix}.json`, 'utf8'));
const script = JSON.parse(fs.readFileSync(path.join(__dirname, 'script.json'), 'utf8'));
const extraScenes = fs.existsSync(path.join(__dirname, 'scenes-extra.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'scenes-extra.json'), 'utf8')) : [];
const allScenes = [...script.scenes, ...extraScenes];

// Scènes présentes, avec leurs bornes
const order = [...new Set(tl.items.map(i => i.scene))];
const scenes = order.map((si, k) => {
  const its = tl.items.filter(i => i.scene === si);
  const sc = allScenes[si];
  return { tag: sc.tag, title: sc.title, icon: sc.icon, num: (sc.tag.match(/\d+/) || [''])[0], start: Math.max(0, its[0].start - 0.45) };
});
scenes.forEach((s, k) => { s.end = k + 1 < scenes.length ? scenes[k + 1].start : tl.duration; });

// Sous-titres : morceaux de 1 à 4 mots, coupés à la ponctuation, temps au prorata des lettres
const subs = [];
for (const it of tl.items) {
  const words = it.text.replace(/[«»]/g, '').split(/\s+/).filter(Boolean);
  const chunks = []; let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 4 || /[.,:;!?]$/.test(w)) { chunks.push(cur.join(' ')); cur = []; }
  }
  if (cur.length) chunks.push(cur.join(' '));
  const total = chunks.reduce((a, c) => a + c.length, 0);
  let t = it.start;
  for (const c of chunks) { const d = it.dur * c.length / total; subs.push({ text: c.replace(/[.,;]$/, ''), start: t, end: t + d }); t += d; }
}
const speaking = tl.items.map(i => [i.start, i.start + i.dur]);

const font = f => 'file://' + path.join(SK, 'engine/fonts', f);
const icon = n => 'file://' + path.join(SK, 'assets/icons/svg', n + '.svg');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:M;src:url(${font('Montserrat.ttf')})}
@font-face{font-family:P;src:url(${font('Poppins-SemiBold.ttf')})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#F3EEE4}
#bg{position:absolute;inset:0;background:radial-gradient(ellipse at 70% 30%,#FBF8F2 0%,#F3EEE4 55%,#E9E1D2 100%)}
#grain{position:absolute;inset:0;opacity:.35;mix-blend-mode:multiply}
#ghost{position:absolute;font-family:M;font-weight:900;color:#1d1d1f;opacity:.05;line-height:1;
  ${V ? 'font-size:900px;right:-40px;top:120px' : 'font-size:1000px;right:20px;top:-120px'}}
#char{position:absolute;bottom:0;transform-origin:50% 100%;-webkit-mask-image:radial-gradient(ellipse 62% 70% at 50% 45%,#000 80%,transparent 100%);
  ${V ? 'height:840px;left:50%;margin-left:-314px' : 'height:1000px;left:10px'}}
#panel{position:absolute;${V ? 'left:70px;right:70px;top:250px;text-align:center' : 'left:780px;right:90px;top:200px'}}
#tag{display:inline-block;font-family:P;font-size:${V ? 44 : 38}px;color:#fff;background:#E4572E;padding:10px 30px;border-radius:999px;letter-spacing:1px;text-transform:uppercase}
#title{font-family:M;font-weight:800;color:#1d1d1f;line-height:1.08;margin-top:28px;${V ? 'font-size:92px' : 'font-size:86px'}}
#icon{position:absolute;${V ? 'width:220px;left:50%;margin-left:-110px;top:640px' : 'width:240px;left:790px;top:560px'}}
#sub{position:absolute;${V ? 'left:60px;right:60px;top:930px' : 'left:780px;right:420px;top:870px'};text-align:${V ? 'center' : 'left'}}
#sub span{display:inline-block;font-family:M;font-weight:800;font-size:${V ? 66 : 54}px;color:#1d1d1f;background:#FFD23F;padding:8px 22px;border-radius:14px;box-shadow:0 6px 0 #1d1d1f}
#dots{position:absolute;${V ? 'top:120px;left:0;right:0;justify-content:center' : 'top:90px;left:780px'};display:flex;gap:14px}
#dots i{width:46px;height:10px;border-radius:5px;background:#1d1d1f;opacity:.12}
#dots i.on{background:#E4572E;opacity:1}
#name{position:absolute;font-family:P;font-size:30px;color:#1d1d1f;opacity:.55;${V ? 'bottom:40px;right:50px' : 'bottom:36px;right:60px'}}
</style></head><body>
<div id="bg"></div>
<svg id="grain" width="${W}" height="${H}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .35  0 0 0 0 .3  0 0 0 .5 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<div id="ghost"></div>
<div id="dots">${[1, 2, 3, 4, 5].map(() => '<i></i>').join('')}</div>
<img id="char" src="file://${path.join(__dirname, 'assets/idris.png')}">
<div id="panel"><div id="tag"></div><div id="title"></div></div>
<img id="icon">
<div id="sub"><span></span></div>
<div id="name">Idris</div>
<script>
const S=${JSON.stringify(scenes)}, SUB=${JSON.stringify(subs)}, SP=${JSON.stringify(speaking)}, V=${V};
const ICON=${JSON.stringify(Object.fromEntries(scenes.map(s => [s.icon, icon(s.icon)])))};
const $=id=>document.getElementById(id);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eo=x=>1-Math.pow(1-cl(x),3);
const eb=x=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
let last=-1;
window.render=t=>{
  const k=S.findIndex(s=>t>=s.start&&t<s.end), s=S[Math.max(0,k)], lt=t-s.start, rem=s.end-t;
  if(k!==last){last=k;$('tag').textContent=s.tag;$('tag').style.display=s.tag?'inline-block':'none';
    $('title').textContent=s.title;$('icon').src=ICON[s.icon];$('ghost').textContent=s.num||'';
    [...$('dots').children].forEach((d,i)=>d.className=(String(i+1)===s.num)?'on':'');}
  const out=cl(1-rem/0.35);
  const p=$('panel'); p.style.opacity=eo(lt/0.4)*(1-out); p.style.transform='translate('+(-60*out)+'px,'+(40*(1-eo(lt/0.45)))+'px)';
  const ic=$('icon'); const sc=eb((lt-0.25)/0.55)*(1-out*0.6);
  ic.style.opacity=cl((lt-0.25)/0.15)*(1-out); ic.style.transform='scale('+sc+') translateY('+(10*Math.sin(t*1.8))+'px) rotate('+(3*Math.sin(t*1.3))+'deg)';
  $('ghost').style.opacity=0.06*eo(lt/0.8)*(1-out);
  const talking=SP.some(([a,b])=>t>=a&&t<b);
  const enter=eo(t/0.7), bob=talking?3*Math.abs(Math.sin(t*6.5)):0, br=1+0.007*Math.sin(t*2*Math.PI/3.4);
  $('char').style.transform='translate('+(V?0:-260*(1-enter))+'px,'+((V?300:0)*(1-enter)-bob)+'px) scale('+br+')';
  const sb=SUB.find(x=>t>=x.start&&t<x.end), sp=$('sub').firstChild;
  if(sb){sp.style.visibility='visible';sp.textContent=sb.text;const a=cl((t-sb.start)/0.12);sp.style.transform='scale('+(0.9+0.1*eb(a))+')';}
  else sp.style.visibility='hidden';
};
</script></body></html>`;
const htmlFile = path.join(__dirname, `.render-${layout}.html`);
fs.writeFileSync(htmlFile, html);

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto('file://' + htmlFile);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  if (process.env.STILLS) {
    for (const t of process.env.STILLS.split(',').map(Number)) { await page.evaluate(t => window.render(t), t); await page.screenshot({ path: `stills/${layout}-${t}.jpg`, type: 'jpeg', quality: 80 }); }
    await browser.close(); return;
  }
  const total = Math.ceil(tl.duration * FPS);
  const inputs = ['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', `${prefix}.wav`];
  let filter = '[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0[v]';
  if (music) { inputs.push('-stream_loop', '-1', '-i', music); filter += `;[2:a]aresample=48000,volume=0.10,afade=t=out:st=${(tl.duration - 2).toFixed(2)}:d=2[m];[v][m]amix=inputs=2:duration=first:normalize=0[mx];[mx]loudnorm=I=-14:TP=-1.5:LRA=11[a]`; }
  else filter += ';[v]loudnorm=I=-14:TP=-1.5:LRA=11[a]';
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', tl.duration.toFixed(3), '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < total; f++) {
    await page.evaluate(t => window.render(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`${layout} ${f}/${total} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('ok', outFile, ((Date.now() - t0) / 1000).toFixed(0), 's');
})();
