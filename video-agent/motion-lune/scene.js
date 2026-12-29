// « La Lune Berry » : motion design 3D (three.js), rendu image par image, déterministe.
import * as THREE from 'three';
const W = 1080, H = 1920;
export const FPS = 30, DUR = 12.6;
const C = { nuit0: '#0d1a12', nuit1: '#1F2A18', sapin: '#2F3B28', vertc: '#D9E4C8', creme: '#F3F5EE', rose: '#D9708F', roseV: '#E9A3B4', berry: '#C9283A', vert: '#6B9A2E' };
// ---------- temps ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = k => 1 - Math.pow(1 - k, 4), ei = k => k * k * k, eio = k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2, sm = k => k * k * (3 - 2 * k);
const spring = (t, f = 2.6, d = 7) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// ---------- rendu ----------
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const Q = +(new URLSearchParams(location.search).get('q') || 1);
renderer.setPixelRatio(1); renderer.setSize(W * Q, H * Q, false); renderer.autoClear = false; document.body.appendChild(renderer.domElement);
const rtOpt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rtOne = new THREE.WebGLRenderTarget(W * Q, H * Q, rtOpt), rtAcc = new THREE.WebGLRenderTarget(W * Q, H * Q, { ...rtOpt, type: THREE.FloatType, depthBuffer: false });
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const fsS = new THREE.Scene().add(fsq), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mAdd = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,v).rgb,vec3(6.))*k,1.);}', uniforms: { a: { value: rtOne.texture }, k: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
// finition : lueur, aberration légère au bord, vignettage, grain
const mFin = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { a: { value: rtAcc.texture }, b: { value: null }, vig: { value: .3 }, bl: { value: .5 }, seed: { value: 0 }, fl: { value: 0 } },
  fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float vig,bl,seed,fl;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
  vec3 tm(vec3 c){float x=max(c.r,max(c.g,c.b));if(x<.8)return c;float d=.2;float n=1.-d*d/(x+d-.8);c*=n/x;float g=1.-1./(.12*(x-n)+1.);return mix(c,vec3(n),g);}
  void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*.006;
  vec3 c=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);c+=texture2D(b,v).rgb*bl;c*=1.-vig*smoothstep(.12,.62,r);
  c=mix(c,vec3(.93,.95,.89),fl);c=tm(c);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*vec2(1080.,1920.))-.5)*.022;gl_FragColor=vec4(c,1.);}` });
const bw = 270, bh = 480, bA = new THREE.WebGLRenderTarget(bw, bh, rtOpt), bB = new THREE.WebGLRenderTarget(bw, bh, rtOpt);
const mBlur = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } },
  fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);vec3 c=texture2D(a,v+d*float(i)).rgb;if(th>0.)c=max(c-th,vec3(0.));s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}' });
const pass = (m, rt) => { fsq.material = m; renderer.setRenderTarget(rt); renderer.render(fsS, fsC); };
// ---------- scènes ----------
const bg = new THREE.Scene(), world = new THREE.Scene(), front = new THREE.Scene();
const ortho = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -2000, 2000); ortho.position.z = 10;
const cam = new THREE.PerspectiveCamera(30, W / H, .05, 100);
// éclairage studio (boîtes à lumière) -> reflets réalistes
const mkEnv = (day) => { const s = new THREE.Scene(); s.background = new THREE.Color(day ? '#b9bfae' : '#0b120d');
  const box = (x, y, z, w, h, col, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-4.6, 1.6, 4.2, 2.4, 7, '#ffffff', day ? 7 : 6.5); box(5.6, 1, 1.4, 1.1, 7, day ? '#fff' : '#ffd9e2', day ? 6 : 7); box(0, 6, 1, 7, 4, '#ffffff', day ? 5 : 2.6); box(1.5, .3, 7, 1.2, 4, '#ffffff', .8); box(0, -5, 0, 9, 9, day ? '#dfe6d2' : '#26351f', day ? 1 : .6); box(0, 1, -7, 9, 5, day ? '#f3f5ee' : '#33472a', 1);
  const p = new THREE.PMREMGenerator(renderer); return p.fromScene(s, .015).texture; };
const ENV = { nuit: mkEnv(false), jour: mkEnv(true) };
const key = new THREE.DirectionalLight('#fff4ee', 1.5); key.position.set(-3, 4, 5); world.add(key);
const rim = new THREE.DirectionalLight('#ffc4d2', 1.6); rim.position.set(4, 2, -4); world.add(rim);
// ---------- pot LANEIGE (dimensions prises sur la photo : largeur = 2) ----------
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const lathe = (pts, n = 128) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); const y = pts.map(p => p[1]), a = Math.min(...y), b = Math.max(...y); const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) - a) / (b - a || 1)); return g; };
const arc = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const PI = Math.PI;
function bodyTex() { const [c, x] = cv(8, 1024); const g = x.createLinearGradient(0, 1024, 0, 0);
  [[0, '#b98a8a'], [.03, '#c9a09e'], [.145, '#d8a8a6'], [.155, '#cf7f80'], [.2, '#e08e8c'], [.42, '#df6468'], [.7, '#d63a45'], [.93, '#c8202f'], [1, '#b71d2b']].forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 8, 1024); return tex(c); }
async function labelTex() { const S = 1100, w = 2 * S, h = 1.28 * S, [c, x] = cv(w, h); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textBaseline = 'alphabetic';
  // largeur en radians -> pixels ; une chaîne calée sur la largeur et la hauteur de la photo
  const line = (s, wt, cap, wide, yc) => { const px = cap * S / .7; x.font = `${wt} ${px}px Jost`; const cs = [...s], ws = cs.map(k => x.measureText(k).width); const sp = (wide * S - ws.reduce((a, b) => a + b, 0)) / (cs.length - 1); let X = w / 2 - wide * S / 2; const Y = h - yc * S + cap * S / 2;
    cs.forEach((k, i) => { if (k === 'Λ') { x.lineWidth = px * .085; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(X + px * .02, Y); x.lineTo(X + ws[i] / 2, Y - cap * S * .97); x.lineTo(X + ws[i] - px * .02, Y); x.stroke(); } else x.fillText(k, X, Y); X += ws[i] + sp; }); };
  await Promise.all(['300', '400', '500'].map(k => document.fonts.load(`${k} 40px Jost`)));
  line('LΛNEIGE', 400, .165, .985, .956); line('LIP SLEEPING MASK', 500, .1, 1.4, .66); line('[BERRY]', 300, .115, .57, .474); line('20 g', 400, .075, .2, .214); return tex(c, false); }
const phys = o => new THREE.MeshPhysicalMaterial({ envMapIntensity: 1, ...o });
const M = {
  body: phys({ map: bodyTex(), roughness: .42, clearcoat: 1, clearcoatRoughness: .1, sheen: .0 }),
  shell: phys({ color: '#ffffff', transparent: true, opacity: .1, roughness: .05, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, depthWrite: false }),
  lid: phys({ color: '#c65f7e', roughness: .36, clearcoat: .55, clearcoatRoughness: .25 }),
  neck: phys({ color: '#b51f30', roughness: .3, clearcoat: 1 }),
  balm: phys({ color: '#e2435a', roughness: .16, clearcoat: 1, clearcoatRoughness: .05, sheen: .3 }),
};
// assombrissement des bords du verre épais, comme sur la photo
M.body.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb*=mix(vec3(1.),vec3(.3,.12,.16),smoothstep(.35,.95,fz));'); };
const jar = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(); jar.add(body, lid);
body.add(new THREE.Mesh(lathe([[0, 0], ...arc(.86, .14, .14, -PI / 2, 0, 10), [1, .2], [1, .5], [1, .9], ...arc(.95, 1.23, .05, 0, PI / 2, 8), [.9, 1.28], [.9, 1.3], [.86, 1.32]]), M.body));
body.add(new THREE.Mesh(lathe([[.9, 1.27], [.9, 1.5], [.875, 1.53], [.84, 1.53], [.82, 1.5], [.82, 1.3]]), M.neck));
// baume : spirale souple
{ const g = new THREE.CircleGeometry(.83, 96, 0); const n = 150, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 160; j++) { const r = .83 * i / n, a = j / 160 * 2 * PI; const sw = Math.sin(a * 2 - r * 13) * .5 + .5; const z = .1 * Math.pow(1 - r / .83, .7) + .055 * Math.pow(sw, 1.6) * Math.sin(PI * clamp(r / .83 * 1.02)) + (r < .1 ? .035 * (1 - r / .1) : 0); pos.push(r * Math.cos(a), z, -r * Math.sin(a)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 160; j++) { const a = i * 161 + j, b = a + 161; idx.push(a, b, a + 1, b, b + 1, a + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, M.balm); M.balm.side = 2; m.position.y = 1.36; body.add(m); }
const label = new THREE.Mesh(new THREE.CylinderGeometry(1.0015, 1.0015, 1.28, 128, 1, true, -1, 2), phys({ color: '#fff', transparent: true, roughness: .4, depthWrite: false, emissive: '#fff', emissiveIntensity: .12 })); label.position.y = .64; body.add(label);
lid.add(new THREE.Mesh(lathe([[.93, 0], [.985, 0], [1, .015], [1, .3], [1, .66], ...arc(.94, .68, .06, 0, PI / 2, 10), [0, .74]]), M.lid)); lid.add(new THREE.Mesh(new THREE.CircleGeometry(.95, 64).rotateX(PI / 2), M.lid));
const LID0 = 1.31;
// face « lune » posée sur le couvercle
const moonMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform float k;float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 q){return n(q)*.5+n(q*2.1)*.25+n(q*4.3)*.125+n(q*8.7)*.0625;}
  float cr(vec2 q,vec2 c,float r){float d=length(q-c)/r;return smoothstep(1.,.75,d)*-.16+smoothstep(.25,.0,abs(d-1.))*.12;}
  void main(){float r=length(p);if(r>1.)discard;float z=sqrt(1.-r*r);vec3 N=vec3(p,z);float l=clamp(dot(N,normalize(vec3(-.55,.5,.75))),0.,1.);
  float m=smoothstep(.36,.62,fb(p*2.6+3.));float c=cr(p,vec2(-.35,.35),.2)+cr(p,vec2(.3,-.2),.27)+cr(p,vec2(.45,.45),.13)+cr(p,vec2(-.2,-.5),.16)+cr(p,vec2(-.62,-.1),.11)+cr(p,vec2(.08,.12),.09)+cr(p,vec2(.1,-.7),.1);
  vec3 a=mix(vec3(.93,.47,.56),vec3(.68,.2,.3),m*.75)+c*vec3(1.,.8,.85);a*=.16+1.15*l;a+=vec3(1.,.55,.65)*pow(1.-z,3.)*.35;gl_FragColor=vec4(a,k);}` });
const moon = new THREE.Mesh(new THREE.CircleGeometry(.995, 96).rotateX(-PI / 2), moonMat); moon.position.y = .7415; lid.add(moon);
world.add(jar);
// sol réfléchissant : copie en miroir + plan semi-transparent
const mirror = new THREE.Group(); mirror.scale.y = -1; const jarM = jar.clone(true); mirror.add(jarM); world.add(mirror); const [bodyM, lidM] = jarM.children; lidM.children[2].visible = false;
const floorMat = new THREE.ShaderMaterial({ transparent: true, uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, o: { value: .8 }, sh: { value: .6 }, R: { value: 5 } }, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'varying vec3 w;uniform vec3 c,c2;uniform float o,sh,R;void main(){float r=length(w.xz);float s=exp(-pow(max(r-.8,0.)*1.9,1.2))*sh;vec3 k=mix(c2,c,smoothstep(.5,R,r));gl_FragColor=vec4(k*(1.-s),mix(mix(o,.97,s),1.,smoothstep(R*.8,R*1.6,r))*(1.-smoothstep(R*1.3,R*2.6,r)));}' });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2), floorMat); world.add(floor); floor.renderOrder = 1; 
// framboises + myrtilles
const berries = []; { const drup = new THREE.IcosahedronGeometry(.105, 2), mr = phys({ color: '#c4142c', roughness: .22, clearcoat: 1, clearcoatRoughness: .08, emissive: '#5a0010', emissiveIntensity: .35 }), mb = phys({ color: '#2a2f66', roughness: .5, clearcoat: .3 }), ml = phys({ color: '#5f8f2a', roughness: .5, side: 2 });
  const rasp = () => { const g = new THREE.Group(); const n = 62, im = new THREE.InstancedMesh(drup, mr, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n * .93, r = Math.sqrt(1 - y * y), a = i * 2.39996; const k = 1 + (y > 0 ? .0 : .28); o.position.set(r * Math.cos(a) * .33, -y * .36 * k + .02, r * Math.sin(a) * .33); o.scale.setScalar(.9 + .25 * rnd()); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } g.add(im);
    for (let i = 0; i < 5; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.07, .12, 0, .3); s.quadraticCurveTo(-.07, .12, 0, 0); const l = new THREE.Mesh(new THREE.ShapeGeometry(s), ml); l.rotation.set(-1.15, 0, 0); const h = new THREE.Group(); h.add(l); h.rotation.y = i * 1.2566; h.position.y = .44; g.add(h); } return g; };
  const blue = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.26, 40, 30), mb)); const t = new THREE.Mesh(new THREE.TorusGeometry(.085, .03, 8, 5), mb); t.rotation.x = PI / 2; t.position.y = .25; g.add(t); return g; };
  for (let i = 0; i < 16; i++) { const b = i % 3 === 2 ? blue() : rasp(); const a = i * 2.39996, R = 1.75 + 1.5 * rnd(); b.userData = { a, R, y: -2.1 + 3.9 * ((i * .618) % 1), sp: .5 + rnd(), rx: rnd() * 6, s: .6 + .55 * rnd() }; berries.push(b); world.add(b); } }
// poussière / éclats
const DN = 170, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), phys({ color: '#f3b3c2', roughness: .3, emissive: '#d9708f', emissiveIntensity: .5 }), DN); dust.frustumCulled = false; world.add(dust);
const D = Array.from({ length: DN }, () => ({ a: rnd() * 2 * PI, v: 1.6 + 4.2 * rnd(), u: .4 + 3.2 * rnd() * rnd(), s: .008 + .03 * rnd() ** 2 })), DO = new THREE.Object3D();
// ---------- fonds ----------
const bgMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, g: { value: new THREE.Color() }, c: { value: new THREE.Vector2(.5, .5) }, r: { value: .5 }, gk: { value: 0 }, st: { value: 0 }, sc: { value: 0 }, T: { value: 0 } }, vertexShader: vs,
  fragmentShader: `varying vec2 v;uniform vec3 a,b,g;uniform vec2 c;uniform float r,gk,st,sc,T;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec3 k=mix(a,b,smoothstep(0.,1.,v.y));vec2 q=(v-c)*vec2(1.,1.7778);k=mix(k,g,gk*exp(-dot(q,q)/(r*r)));
  vec2 s=(v+vec2(0.,sc))*vec2(26.,46.);vec2 i=floor(s);vec2 f=fract(s)-.5;float n=h(i);vec2 o=(vec2(h(i+7.),h(i+13.))-.5)*.7;float d=length(f-o);k+=st*step(.72,n)*smoothstep(.055*(.4+n*.8),0.,d)*(.5+.5*sin(T*5.+n*90.))*vec3(.9,.95,.8);gl_FragColor=vec4(k,1.);}` });
const bgM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bgM.frustumCulled = false; bgM.renderOrder = -10; bg.add(bgM);
const setBg = (a, b, g, o = {}) => { const u = bgMat.uniforms; u.a.value.set(a); u.b.value.set(b); u.g.value.set(g); u.gk.value = o.gk ?? 1; u.c.value.set(o.x ?? .5, o.y ?? .5); u.r.value = o.r ?? .45; u.st.value = o.st ?? 0; u.sc.value = o.sc ?? 0; };
// nuages (plusieurs couches)
const cloudT = (() => { const [c, x] = cv(1024, 420); for (let i = 0; i < 70; i++) { const X = 512 + (rnd() - .5) * 700 * (rnd() * .5 + .6), Y = 250 + (rnd() - .5) * 120, R = 50 + rnd() * 110; const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 420); } return tex(c); })();
const clouds = [[-300, -330, 1.5, .9, 60, '#3d5236'], [330, -480, 1.9, .95, -45, '#2c3d28'], [-60, 330, 1.2, .4, 35, '#4a6340'], [120, -760, 2.4, 1, 80, '#1c2a1b'], [-420, -830, 2.2, 1, -70, '#16221a']].map(([x, y, s, o, v, c], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1024, 420), new THREE.MeshBasicMaterial({ map: cloudT, transparent: true, opacity: o, color: c, depthTest: false, depthWrite: false, toneMapped: false })); m.userData = { x, y, s, o, v }; m.renderOrder = 2 + i; front.add(m); return m; });
// ---------- textes : une image par lettre, animée au ressort ----------
const FF = { titre: "700 {}px Fredoka", fin: "600 {}px Fredoka" };
function text(str, { size = 150, color = C.creme, y = 0, x = 0, f = 'titre', scene = front, track = -.012, order = 20 } = {}) {
  const [, m] = cv(4, 4); const font = FF[f].replace('{}', size); m.font = font; const g = new THREE.Group(); const cs = [...str]; const pos = cs.map((_, i) => m.measureText(str.slice(0, i)).width + i * size * track), tot = m.measureText(str).width + (cs.length - 1) * size * track;
  cs.forEach((ch, i) => { if (ch === ' ') return; const w = Math.ceil(m.measureText(ch).width + size * .3), h = Math.ceil(size * 1.4), [c, k] = cv(w * 1.5, h * 1.5); k.scale(1.5, 1.5); k.font = font; k.fillStyle = color; k.textBaseline = 'alphabetic'; k.fillText(ch, size * .15, size * 1.0);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); q.userData = { x: pos[i] - tot / 2 + w / 2 - size * .15, y: -(h / 2 - size * 1.0) - size * .36, i }; q.renderOrder = order; g.add(q); });
  g.position.set(x, y, 0); g.userData = { n: cs.length, size, tot, x, y }; scene.add(g); return g; }
// t = temps depuis l'entrée ; out = temps depuis la sortie (<0 : pas encore)
let VOIX = null, tOut = 0;
const warp = t => { if (!VOIX) return t; const w = VOIX.warp; let i = 0; while (i < w.length - 2 && t >= w[i + 1][0]) i++; const [a, b] = w[i], [c, d] = w[i + 1]; return b + (d - b) * clamp((t - a) / (c - a)); };
function anim(g, t, o = {}) { const v = VOIX && VOIX.txt[Object.keys(T).find(k => T[k] === g)]; v ? anim0(g, tOut - v[0], { ...o, out: tOut - v[1] }) : anim0(g, t, o); }
function anim0(g, t, { out = -1, style = 'rise', st = .028 } = {}) { g.visible = t > 0 && out < .5; if (!g.visible) return; const S = g.userData.size;
  g.children.forEach(q => { const u = q.userData, k = t - u.i * st, s = spring(k, 1.7, 9), a = seg(k, 0, .09); let y = 0, x = 0, r = 0, sc = 1, al = a;
    if (style === 'rise') { y = (1 - s) * -S * .95; r = (1 - s) * -.35; }
    if (style === 'pop') { sc = Math.max(.001, spring(k, 2.1, 9)); r = (1 - s) * .3; }
    if (style === 'side') { x = (1 - eo(seg(k, 0, .45))) * S * 2.4; }
    if (style === 'drop') { y = (1 - s) * S * 1.3; r = (1 - s) * .22; }
    if (out > 0) { const e = ei(seg(out - u.i * .012, 0, .22)); y += e * S * 1.1; al *= 1 - e; }
    q.position.set(u.x + x, u.y + y, 0); q.rotation.z = r; q.scale.setScalar(sc); q.material.opacity = al; }); }
const img = async (url, w, scene, order) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * t.image.height / t.image.width), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = order; scene.add(m); return m; };
const disc = (col, order, scene = front) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true, toneMapped: false })); m.renderOrder = order; scene.add(m); return m; };
let T = {}, trou, irisR, logo, dot, dotE, iris, pill, pillT;
export async function init() {
  if (new URLSearchParams(location.search).get('voix')) VOIX = await (await fetch('/voix.json')).json();
  await Promise.all(['600', '700'].map(k => document.fonts.load(`${k} 40px Fredoka`)));
  label.material.alphaMap = await labelTex(); label.material.needsUpdate = true; label.renderOrder = 0; bodyM.children[3].material = label.material;
  logo = await img('/logo.png', 750, front, 31); iris = disc(C.creme, 30); dot = disc(C.rose, 33); irisR = disc('#c9405c', 29); trou = new THREE.Mesh(new THREE.RingGeometry(1, 400, 160, 1), new THREE.MeshBasicMaterial({ color: C.creme, depthTest: false, depthWrite: false, toneMapped: false, transparent: true })); trou.renderOrder = 30; front.add(trou); 
  const X = -30;
  T = {
    a1: text('Cette nuit,', { size: 150, y: 640, x: X }), a2: text('regarde la lune.', { size: 112, y: 505, x: X, color: C.roseV }),
    b1: text('Regarde mieux…', { size: 116, y: 600, x: X }),
    c1: text('CLAC', { size: 330, y: 345, x: X, scene: bg, color: '#f0c3cd', order: 5 }),
    d1: text('Ton masque', { size: 128, y: 645, x: X }), d2: text('de nuit', { size: 250, y: 460, x: X, color: C.roseV }), d3: text('pour les lèvres', { size: 104, y: 290, x: X }),
    e1: text('FRUITS', { size: 250, y: 610, x: X, color: '#ffe9ec' }), e2: text('ROUGES', { size: 212, y: 415, x: X, color: '#ffc3ce' }),
    f1: text('Karité', { size: 210, y: 620, x: X, color: '#fff3f0' }), f2: text('+ coco', { size: 210, y: 420, x: X, color: '#ffd9dd' }),
    g1: text('Tu dors.', { size: 200, y: 520, x: X }), g2: text('Il hydrate.', { size: 175, y: 520, x: X, color: '#1F2A18' }),
    h1: text('Au réveil,', { size: 140, y: 600, x: X, color: C.sapin }), h2: text('lèvres douces', { size: 126, y: 445, x: X, color: '#b8344f' }),
    i1: text('Disponible dès maintenant', { size: 58, y: 290, x: -25, f: 'fin', color: C.creme, order: 41 }), i2: text('djolofboutiksn.com', { size: 88, y: -290, x: -10, color: C.sapin, order: 41 }),
  };
  const s = new THREE.Shape(), pw = 800, ph = 116, r = 58; s.moveTo(-pw / 2 + r, -ph / 2); s.lineTo(pw / 2 - r, -ph / 2); s.absarc(pw / 2 - r, 0, r, -PI / 2, PI / 2); s.lineTo(-pw / 2 + r, ph / 2); s.absarc(-pw / 2 + r, 0, r, PI / 2, PI * 1.5);
  pill = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshBasicMaterial({ color: C.sapin, depthTest: false, transparent: true, toneMapped: false })); pill.renderOrder = 40; front.add(pill);
}
// ---------- montage ----------
export const CUTS = [0, .85, 2.35, 3.3, 4.25, 5.55, 6.6, 7.65, 9.3, 10.75, DUR];
const LX = (365 / 1595 - .5) * 750, LY = (.5 - 78.5 / 444) * 750 * 444 / 1595, LR = 21.5 / 1595 * 750;   // point du « j » dans le logo
const shake = (t, a) => { const k = a * Math.exp(-t * 9); return [Math.sin(t * 95) * k, Math.cos(t * 78) * k]; };
const look = (px, py, pz, tx, ty, tz, fov = 30, roll = 0) => { cam.position.set(px, py, pz); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.fov = fov; cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); };
let focus = 6, aperture = 0, shift = 0;
const env = (n, i = 1) => { world.environment = ENV[n]; world.environmentIntensity = i; };
const flo = (c, c2, o, sh, R = 5) => { floor.visible = mirror.visible = true; floorMat.uniforms.c.value.set(c); floorMat.uniforms.c2.value.set(c2); floorMat.uniforms.o.value = o; floorMat.uniforms.sh.value = sh; floorMat.uniforms.R.value = R; };
function update(t, cut) {
  let i = cut; const l = t - CUTS[i];
  clouds.forEach(c => (i === 7 ? bg : front).add(c)); [bg, front].forEach(s => s.children.forEach(o => { if (o !== bgM) o.visible = false; })); world.children.forEach(o => { if (!o.isLight) o.visible = false; });
  jar.position.set(0, 0, 0); jar.rotation.set(0, 0, 0); jar.scale.setScalar(1); lid.position.set(0, LID0, 0); lid.rotation.set(0, 0, 0); body.visible = lid.visible = true; moonMat.uniforms.k.value = 0; key.intensity = 1.5; rim.intensity = 1.6; key.position.set(-3, 4, 5); key.color.set('#fff4ee');
  aperture = 0; shift = 210; mFin.uniforms.vig.value = .35; mFin.uniforms.bl.value = .45; mFin.uniforms.fl.value = 0; bgMat.uniforms.T.value = t; env('nuit');
  const night = (o = {}) => setBg(C.nuit0, '#101c14', '#3a5232', { gk: .9, y: .5, r: .5, st: 1.1, sc: t * .006, ...o });
  const cl = (k, dy = 0, op = 1) => clouds.forEach(c => { const u = c.userData; c.visible = true; c.position.set(u.x + u.v * (t - 1.6) * 1.4, u.y + dy * u.s, 0); c.scale.set(u.s * k, u.s * k, 1); c.material.opacity = u.o * op; });
  const lidMoon = (x, y, z, s, tilt, spin = 0) => { jar.visible = true; body.visible = false; jar.position.set(x, y, z); jar.scale.setScalar(s); lid.position.set(0, 0, 0); lid.rotation.set(tilt, spin, 0, 'XYZ'); };
  // la lune vue de face : le dessus du couvercle regarde la caméra
  if (i === 0) { // logo -> le point du « j » grandit et devient la lune
    shift = 0; night(); const g = eio(seg(l, .42, .85)); const s = lerp(.82, 1, eo(seg(l, 0, .5))); logo.visible = trou.visible = true; logo.scale.setScalar(s * (1 + g * .5)); logo.position.set(0, 0, 0); logo.material.opacity = 1 - seg(l, .46, .58);
    dot.visible = l > .1; const p = spring(l - .12, 2.4, 8); const R0 = LR * s * lerp(1, 1.0, p), sx = LX * s * (1 + g * .5), sy = LY * s * (1 + g * .5);
    dot.position.set(lerp(sx, 0, g), lerp(sy, 40, g), 0); dot.scale.setScalar(lerp(R0 * lerp(1, 1.35, Math.sin(PI * seg(l, .18, .42))), 330, g)); dot.material.opacity = seg(l, .12, .22);
    const hole = eio(seg(l, .46, .85)); trou.position.copy(dot.position); trou.scale.setScalar(4 + hole * 1300); trou.visible = hole < 1; if (g > 0) { lidMoon(0, .0, 0, 1, PI / 2); moonMat.uniforms.k.value = 1; look(0, 0.02, 11.7, 0, -.0, 0); jar.position.y = .12; dot.material.opacity *= 1 - seg(l, .7, .84); } cl(1, -300 * (1 - g), seg(l, .6, .85)); }
  if (i === 1) { night(); shift = 90 * sm(l / 1.5); const k = l / 1.5; lidMoon(0, .12 + .1 * k, 0, 1, PI / 2, 0); moonMat.uniforms.k.value = 1; look(0, .02, lerp(11.7, 10.4, sm(k)), 0, 0, 0, 30, lerp(0, .05, k)); cl(1 + .25 * k, -40 * k); anim(T.a1, l - .02, { style: 'rise', out: l - 1.3 }); anim(T.a2, l - .32, { style: 'rise', out: l - 1.34 }); }
  if (i === 2) { shift = 90; night({ r: .4 }); const k = eio(seg(l, .12, .88)); const w = l - .12; lidMoon(0, lerp(.22, .15, k), 0, 1, lerp(PI / 2, .3, k), lerp(0, PI * 1.2, k)); moonMat.uniforms.k.value = 1 - seg(k, .2, .75); look(0, lerp(.02, .3, k), lerp(10.4, 8.3, k), 0, lerp(0, .25, k), 0, 30, lerp(.05, -.06, k)); cl(1.25 + k * .7, -40 - 300 * k, 1 - .8 * k); anim(T.b1, l - .02, { style: 'side', st: .014, out: l - .78 }); rim.intensity = lerp(1.2, 4, k); }
  if (i === 3) { // chute puis CLAC
    const hit = .34; const f = seg(l, 0, hit); setBg('#0c1710', '#16241a', '#4a6340', { gk: .9, y: .42, r: .42, st: .7, sc: l < hit ? f * f * .5 : .5 }); jar.visible = true; const after = l - hit; lid.position.y = after < 0 ? lerp(5.4, LID0, f * f) : LID0 + .1 * Math.exp(-after * 13) * Math.abs(Math.sin(after * 24)); lid.rotation.set(after < 0 ? .3 * (1 - f) : 0, lerp(2.4, 0, Math.min(1, f)), after < 0 ? -.18 * (1 - f) : 0);
    const sq = after > 0 ? .07 * Math.exp(-after * 11) * Math.cos(after * 42) : 0; jar.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6); const [sx, sy] = after > 0 ? shake(after, .11) : [0, 0]; const cy = lerp(4.6, 1.02, eo(seg(l, .04, hit + .05)));
    look(sx + .5, cy + 1.0 + sy, lerp(8, 10.4, eo(seg(l, .2, .6))) - .5 * seg(l, .5, .95), sx * .5, cy - .02 + sy, 0, 30, .05 * Math.exp(-Math.max(0, after) * 5)); flo('#0f1b13', '#2b3d25', .78, .75);
    if (after > 0) { anim(T.c1, after + .03, { style: 'pop', st: .012, out: l - .84 }); dust.visible = true; mFin.uniforms.fl.value = .16 * Math.exp(-after * 26); D.forEach((d, n) => { const q = 1 - Math.exp(-after * 3.4), r = .95 + d.v * q * .75; DO.position.set(Math.cos(d.a) * r, Math.max(.02, LID0 * .0 + 1.3 + d.u * q * 1.1 - 2.4 * after * after), Math.sin(d.a) * r); DO.scale.setScalar(d.s * (1 - seg(after, .3, .62))); DO.updateMatrix(); dust.setMatrixAt(n, DO.matrix); }); dust.instanceMatrix.needsUpdate = true; } }
  if (i === 4) { // plan héros : panoramique filé puis orbite
    setBg('#111d15', '#1c2b1e', '#58754a', { gk: .85, y: .47, r: .4 }); jar.visible = true; const w = eo(seg(l, 0, .5)), a = lerp(-1.9, -.1, w) + l * .22; const d = lerp(7, 10.2, w) - l * .25; look(Math.sin(a) * d, lerp(.5, 1.5, w), Math.cos(a) * d, 0, 1.0, 0, 30, lerp(.25, 0, w)); jar.rotation.y = lerp(-.9, -.02, w); flo('#111d15', '#33472a', .74, .75);
    key.position.set(lerp(-7, 5, seg(l, .2, 1.2)), 3.5, 4.5); key.intensity = 2.4; anim(T.d1, l - .2, { style: 'drop', st: .02, out: l - 1.12 }); anim(T.d2, l - .34, { style: 'pop', st: .03, out: l - 1.12 }); anim(T.d3, l - .52, { style: 'rise', st: .018, out: l - 1.12 }); }
  if (i === 5) { shift = 270; // fruits rouges : pluie de fruits autour du pot, ralenti
    setBg('#7d1023', '#b32640', '#e0566d', { gk: 1, y: .5, r: .42 }); jar.visible = true; const w = eo(seg(l, 0, .4)); const s = lerp(.3, 1, w); jar.position.y = .15 * Math.sin(l * 2.4) + lerp(-2.6, 0, w); jar.rotation.set(.1 * Math.sin(l * 2), lerp(-2.2, .12, eo(seg(l, 0, .75))) , lerp(.5, -.1, w)); look(0, 1.1, 10.6 - l * .55, 0, .85, 0, 30, lerp(-.14, .05, sm(l / 1.05)));
    berries.forEach((b, n) => { const u = b.userData; b.visible = true; const q = eo(seg(l, 0, .5)), a = u.a + l * .22 * u.sp; const r = u.R * lerp(.15, 1, q), cote = Math.sin(u.a) > -.35 && u.y > -1.1 ? (Math.cos(u.a) < 0 ? -1 : 1) * 1.5 * q : 0; b.position.set(cote ? cote + Math.cos(a) * r * .22 : Math.cos(a) * r * .82, u.y + lerp(-3.4, 0, q) - l * .55 * u.sp + .2, Math.sin(a) * r * 1.15); b.rotation.set(u.rx + l * 1.7 * u.sp, u.rx * 2 + l, l * u.sp); b.scale.setScalar(u.s); });
    env('jour', .85); focus = 10; aperture = .1; mFin.uniforms.vig.value = .45; anim(T.e1, l - .1, { style: 'pop', st: .025, out: l - .92 }); anim(T.e2, l - .28, { style: 'pop', st: .025, out: l - .92 }); }
  if (i === 6) { // dévissage puis plongée dans le baume
    setBg('#8c1a2e', '#c43f55', '#ef8796', { gk: 1, y: .4, r: .45 }); env('jour', .9); jar.visible = true; const u = ei(seg(l, 0, .34)), k = eio(seg(l, .02, .62)); lid.position.set(u * 2.1, LID0 + .18 * seg(l, 0, .16) + u * 2.6, u * 1.2); lid.rotation.set(u * .9, -l * 9, -u * 1.3); jar.rotation.y = l * .9;
    look(0, lerp(2.0, 9.6, k) - l * .55, lerp(9.4, 1.3, k), 0, lerp(1.0, 1.3, k), lerp(0, -.36, k), 30, 0); flo('#a32a40', '#cf5267', .86, .55, 7); key.position.set(-3, 3, 2 + l); key.intensity = 2.2; focus = lerp(9.4, 7.2, k); aperture = .03 * k; anim(T.f1, l - .28, { style: 'drop', st: .022, out: l - .95 }); anim(T.f2, l - .46, { style: 'drop', st: .022, out: l - .95 }); }
  if (i === 7) { // la nuit passe : lever de soleil accéléré
    const k = eio(seg(l, .55, 1.35)); const mix = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); setBg(mix('#101c14', C.creme), mix('#0c1710', '#cddcb8'), mix('#2f4429', '#fffbe9'), { gk: 1, y: lerp(.2, .72, k), x: lerp(.2, .62, k), r: lerp(.3, .6, k), st: 1.1 * (1 - k), sc: l * .25 });
    if (k > 0) env('jour', lerp(.35, .95, k)); else env('nuit', .7); jar.visible = true; const a = lerp(.32, -.12, sm(l / 1.65)); look(Math.sin(a) * 10.2, lerp(1.1, 1.7, l / 1.65), Math.cos(a) * 10.2, 0, 1.0, 0); flo(mix('#101c14', '#e4ebd8'), mix('#22331d', '#f3f5ee'), lerp(.75, .84, k), lerp(.75, .42, k)); key.position.set(lerp(-6, 4, k), lerp(.8, 5, k), 4); key.intensity = lerp(.5, 2, k); key.color.set(mix('#9db8c9', '#fff1dc')); mFin.uniforms.vig.value = lerp(.45, .1, k); jar.rotation.y = a * .5;
    if (k < 1) { clouds.slice(0, 3).forEach((c, n) => { c.visible = true; const u = c.userData; c.position.set(u.x + u.v * l * 16 - 300 * Math.sign(u.v), 520 + n * 130, 0); c.scale.set(1.3, 1.1, 1); c.material.opacity = .5 * (1 - k); }); }
    anim(T.g1, l - .06, { style: 'rise', st: .03, out: l - .66 }); anim(T.g2, l - .92, { style: 'rise', st: .022, out: l - 1.48 }); }
  if (i === 8) { // matin
    setBg(C.creme, '#d3e0bf', '#ffffff', { gk: .9, y: .5, r: .5 }); env('jour', .95); jar.visible = true; const e = spring(l, 1.5, 6); jar.rotation.y = lerp(-1.2, -.06, eo(seg(l, 0, .7))); const o = eio(seg(l, 1.1, 1.45)); look(lerp(-.6, 0, sm(l / 1.4)), 1.55, lerp(8.8, 10.2, eo(seg(l, 0, .5))) - l * .2, 0, 1.0, 0); flo('#e4ebd8', '#f3f5ee', .84, .42); key.intensity = 2; key.position.set(lerp(-4, 3, l / 1.4), 5, 4); mFin.uniforms.vig.value = .1; mFin.uniforms.bl.value = .15;
    dust.visible = true; D.forEach((d, n) => { DO.position.set(Math.cos(d.a) * (1.3 + d.v * .35), .1 + ((d.u * .9 + l * .35) % 3.4), Math.sin(d.a) * (1.3 + d.v * .35)); DO.scale.setScalar(d.s * .7 * seg(l, 0, .3)); DO.updateMatrix(); dust.setMatrixAt(n, DO.matrix); }); dust.instanceMatrix.needsUpdate = true;
    anim(T.h1, l - .08, { style: 'drop', st: .022, out: l - 1.02 }); anim(T.h2, l - .26, { style: 'rise', st: .022, out: l - 1.04 });
    const o2 = eio(seg(l, .98, 1.32)); if (o2 > 0) { irisR.visible = true; irisR.scale.setScalar(o2 * 1250); irisR.position.set(0, -210, 0); } if (o > 0) { iris.visible = true; iris.material.opacity = 1; iris.scale.setScalar(o * 1250); iris.position.set(0, -210, 0); } }
  if (i === 9) { setBg(C.creme, C.creme, C.creme); iris.visible = true; iris.position.set(0, 0, 0); iris.scale.setScalar(1250); iris.material.opacity = 1; mFin.uniforms.vig.value = 0; mFin.uniforms.bl.value = 0; logo.visible = true; const s = spring(l - .06, 1.4, 7); logo.position.set(0, 0, 0); logo.scale.setScalar(lerp(.7, 1, s)); logo.material.opacity = seg(l, .06, .16);
    // la lune revient se poser sur le « j »
    dot.visible = true; const g = eo(seg(l, .0, .55)); const b = l < .55 ? 0 : .28 * Math.exp(-(l - .55) * 7) * Math.cos((l - .55) * 26); dot.position.set(lerp(330, LX, g), lerp(1050, LY, g) + Math.sin(PI * g) * 60, 0); dot.scale.setScalar(lerp(150, LR * 1.06, g) * (1 + b)); dot.material.opacity = 1;
    const p = spring(l - .5, 1.7, 8); pill.visible = l > .5; pill.position.set(-25, 290, 0); pill.scale.set(Math.max(.001, p), Math.max(.001, lerp(.6, 1, p)), 1); anim(T.i1, l - .6, { style: 'rise', st: .008 }); anim(T.i2, l - .82, { style: 'pop', st: .016 }); }
  if (mirror.visible) { jarM.position.copy(jar.position); jarM.rotation.copy(jar.rotation); jarM.scale.copy(jar.scale); lidM.position.copy(lid.position); lidM.rotation.copy(lid.rotation); bodyM.visible = body.visible; }
}
const cutAt = t => { let i = 0; while (i < CUTS.length - 2 && t >= CUTS[i + 1] - 1e-6) i++; return i; };
const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
export function frame(t, N = 10, shutter = .55) {
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0, 1); renderer.clear(); const cut = cutAt(warp(t)); mAdd.uniforms.k.value = 1 / N;
  for (let s = 0; s < N; s++) { const h2 = (s * .5 + .25) % 1, jx = ((s * .7548777) % 1) - .5, jy = ((s * .5698403) % 1) - .5; tOut = t + (s / N) * shutter / FPS; update(Math.min(warp(tOut), CUTS[cut + 1] - 1e-4), cut);
    if (aperture) { cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(right, up, fwd); const r = Math.sqrt((s + .5) / N) * aperture, a = s * 2.39996; const p = cam.position.clone().addScaledVector(fwd, -focus); cam.position.addScaledVector(right, r * Math.cos(a)).addScaledVector(up, r * Math.sin(a)); cam.lookAt(p); }
    cam.setViewOffset(W, H, jx, jy - shift, W, H); ortho.setViewOffset(W, H, jx, jy, W, H);
    renderer.setRenderTarget(rtOne); renderer.clear(); renderer.render(bg, ortho); renderer.clearDepth(); renderer.render(world, cam); renderer.clearDepth(); renderer.render(front, ortho); pass(mAdd, rtAcc); }
  mBlur.uniforms.a.value = rtAcc.texture; mBlur.uniforms.th.value = .72; mBlur.uniforms.d.value.set(1.6 / bw, 0); pass(mBlur, bA); mBlur.uniforms.a.value = bA.texture; mBlur.uniforms.th.value = 0; mBlur.uniforms.d.value.set(0, 1.6 / bh); pass(mBlur, bB);
  mFin.uniforms.b.value = bB.texture; mFin.uniforms.seed.value = (t * 37) % 11; pass(mFin, null); }
