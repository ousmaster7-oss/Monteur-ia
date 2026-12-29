// Moteur commun des vidéos motion design 3D (three.js) : rendu image par image, flou de mouvement, lueur, textes lettre par lettre.
import * as THREE from 'three';
export { THREE };
export const W = 1080, H = 1920;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const eo = k => 1 - Math.pow(1 - k, 4), ei = k => k * k * k, eio = k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2, sm = k => k * k * (3 - 2 * k);
export const spring = (t, f = 2.6, d = 7) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t);
export const shake = (t, a) => t < 0 ? [0, 0] : [Math.sin(t * 95) * a * Math.exp(-t * 9), Math.cos(t * 78) * a * Math.exp(-t * 9)];
const Q = +(new URLSearchParams(location.search).get('q') || 1);
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * Q), Math.round(H * Q), false); renderer.autoClear = false; document.body.appendChild(renderer.domElement);
const rtO = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rtOne = new THREE.WebGLRenderTarget(Math.round(W * Q), Math.round(H * Q), rtO), rtAcc = new THREE.WebGLRenderTarget(Math.round(W * Q), Math.round(H * Q), { ...rtO, type: THREE.FloatType, depthBuffer: false });
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene().add(fsq), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mAdd = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,v).rgb,vec3(6.))*k,1.);}', uniforms: { a: { value: rtOne.texture }, k: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const mFin = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { a: { value: rtAcc.texture }, b: { value: null }, vig: { value: .3 }, bl: { value: .4 }, seed: { value: 0 }, fl: { value: 0 }, mv: { value: new THREE.Vector2() }, mb: { value: new THREE.Vector2() }, zm: { value: 1 }, zb: { value: 0 }, ro: { value: 0 } },
  fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float vig,bl,seed,fl,zm,zb,ro;uniform vec2 mv,mb;vec2 mi(vec2 p){return 1.-abs(mod(p,2.)-1.);}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
  vec3 tm(vec3 c){float x=max(c.r,max(c.g,c.b));if(x<.8)return c;float d=.2;float n=1.-d*d/(x+d-.8);c*=n/x;float g=1.-1./(.12*(x-n)+1.);return mix(c,vec3(n),g);}
  void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*.0015;vec3 c;if(zm!=1.||zb>0.||ro!=0.||dot(mv,mv)+dot(mb,mb)>0.){vec2 e=d*vec2(1.,1.7778);float cs=cos(ro),sn=sin(ro);e=mat2(cs,-sn,sn,cs)*e;vec2 p=e/vec2(1.,1.7778)/zm+.5+mv;c=vec3(0.);float j=h(v*913.)-.5;for(int i=0;i<24;i++){float q=(float(i)+j)/23.-.5;vec2 s=mi((p-.5-mv)*(1.+zb*q)+.5+mv+mb*q);c+=texture2D(a,s).rgb+texture2D(b,s).rgb*bl;}c/=24.;}else{c=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);c+=texture2D(b,v).rgb*bl;}c*=1.-vig*smoothstep(.12,.62,r);
  c=mix(c,vec3(1.,.99,.95),fl);c=tm(c);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*vec2(1080.,1920.))-.5)*.008;gl_FragColor=vec4(c,1.);}` });
export const fin = mFin.uniforms;
const bw = 270, bh = 480, bA = new THREE.WebGLRenderTarget(bw, bh, rtO), bB = new THREE.WebGLRenderTarget(bw, bh, rtO);
const mBlur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);vec3 c=texture2D(a,v+d*float(i)).rgb;if(th>0.)c=max(c-th,vec3(0.));s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}' });
const pass = (m, rt) => { fsq.material = m; renderer.setRenderTarget(rt); renderer.render(fsS, fsC); };
export const bg = new THREE.Scene(), world = new THREE.Scene(), front = new THREE.Scene();
const ortho = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -2000, 2000); ortho.position.z = 10;
export const cam = new THREE.PerspectiveCamera(30, W / H, .05, 100);
export const vue = { shift: 0, focus: 6, aperture: 0, t: 0 };
export const look = (px, py, pz, tx, ty, tz, fov = 30, roll = 0) => { cam.position.set(px, py, pz); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.fov = fov; cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); };
// studio : liste de boîtes à lumière [x,y,z,l,h,couleur,intensité]
export const studio = (fond, boites) => { const s = new THREE.Scene(); s.background = new THREE.Color(fond); for (const [x, y, z, w, h, c, i] of boites) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } return new THREE.PMREMGenerator(renderer).fromScene(s, .015).texture; };
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const phys = o => new THREE.MeshPhysicalMaterial(o);
const flat = o => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const FF = { titre: '700 {}px Fredoka', fin: '600 {}px Fredoka', net: '800 {}px Poppins', net7: '700 {}px Poppins' };
export function text(str, { size = 150, color = '#F3F5EE', y = 0, x = -30, f = 'titre', scene = front, track = -.012, order = 20, ombre = 0 } = {}) {
  const [, m] = cv(4, 4), font = FF[f].replace('{}', size); m.font = font; const g = new THREE.Group(), cs = [...str], pos = cs.map((c, i) => m.measureText(str.slice(0, i + 1)).width - m.measureText(c).width + i * size * track), tot = m.measureText(str).width + (cs.length - 1) * size * track;
  if (tot > 850 && ombre) return text(str, { size: size * 848 / tot, color, y, x, f, scene, track, order, ombre });
  if (tot > 850) console.error('TEXTE TROP LARGE', str, Math.round(tot));
  cs.forEach((ch, i) => { if (ch === ' ') return; const w = Math.ceil(m.measureText(ch).width + size * .3), h = Math.ceil(size * 1.4), [c, k] = cv(w * 1.5, h * 1.5); k.scale(1.5, 1.5); k.font = font; k.fillStyle = color; if (ombre) { k.shadowColor = `rgba(8,24,60,${ombre})`; k.shadowBlur = size * .13; k.shadowOffsetY = size * .035; } k.fillText(ch, size * .15, size); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat({ map: tex(c) })); q.userData = { x: pos[i] - tot / 2 + w / 2 - size * .15, y: -(h / 2 - size) - size * .36, i }; q.renderOrder = order; g.add(q); });
  g.position.set(x, y, 0); g.userData = { size, tot }; scene.add(g); return g; }
// e = [entrée, sortie] en secondes de la vidéo
export function anim(g, e, style = 'rise', st = .026) { const t = vue.t - e[0], out = vue.t - (e[1] ?? 99); g.visible = t > 0 && out < .5; if (!g.visible) return; const S = g.userData.size;
  g.children.forEach(q => { const u = q.userData, k = t - u.i * st, s = spring(k, 1.7, 9); let y = 0, x = 0, r = 0, sc = 1, al = seg(k, 0, .09);
    if (style === 'rise') { y = (1 - s) * -S * .95; r = (1 - s) * -.35; } if (style === 'pop') { sc = Math.max(.001, spring(k, 2.1, 9)); r = (1 - s) * .3; } if (style === 'side') x = (1 - eo(seg(k, 0, .45))) * S * 2.4; if (style === 'drop') { y = (1 - s) * S * 1.3; r = (1 - s) * .22; }
    if (style === 'roule' || style === 'rouleD') { const d = style === 'roule' ? 1 : -1, n = g.children.length, k2 = t - (d > 0 ? n - 1 - g.children.indexOf(q) : g.children.indexOf(q)) * st, e = 1 - Math.pow(1 - seg(k2, 0, .62), 3), D = 1150 * (1 - e), re = Math.sin(seg(k2, .55, .85) * Math.PI) * .1; x = -d * D; r = d * D / (S * .46) - d * re; y = Math.abs(Math.sin(seg(k2, .1, .62) * Math.PI * 2)) * S * .16 * (1 - e); al = k2 > 0 ? 1 : 0; }
    if (out > 0) { const e2 = ei(seg(out - u.i * .012, 0, .22)); y += e2 * S * 1.1; al *= 1 - e2; } q.position.set(u.x + x, u.y + y, 0); q.rotation.z = r; q.scale.setScalar(sc); q.material.opacity = al; }); }
export const image = async (url, w, order, scene = front) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * t.image.height / t.image.width), flat({ map: t })); m.renderOrder = order; scene.add(m); return m; };
export const pastille = (w, h, color, order, scene = front, r = h / 2) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r, P = Math.PI; s.absarc(x, -y, r, -P / 2, 0); s.absarc(x, y, r, 0, P / 2); s.absarc(-x, y, r, P / 2, P); s.absarc(-x, -y, r, P, P * 1.5); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), flat({ color })); m.renderOrder = order; scene.add(m); return m; };
export const disque = (color, order, scene = front) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 128), flat({ color })); m.renderOrder = order; scene.add(m); return m; };
// plein écran avec shader (fond ou premier plan)
export const ecran = (frag, uniforms, scene, order, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...o })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
export const cacher = () => { for (const s of [bg, front, world]) s.children.forEach(o => { if (!o.isLight) o.visible = false; }); };
const R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3();
export function rendre(update, CUTS, t, N = 10, shutter = .55, FPS = 30) { let cut = 0; while (cut < CUTS.length - 2 && t >= CUTS[cut + 1] - 1e-6) cut++;
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0, 1); renderer.clear(); mAdd.uniforms.k.value = 1 / N;
  for (let s = 0; s < N; s++) { const jx = ((s * .7548777) % 1) - .5, jy = ((s * .5698403) % 1) - .5; vue.t = Math.min(t + (s / N) * shutter / FPS, CUTS[cut + 1] - 1e-4); vue.shift = 0; vue.aperture = 0; cacher(); update(vue.t, vue.t - CUTS[cut], cut);
    if (vue.aperture) { cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(R, U, F); const r = Math.sqrt((s + .5) / N) * vue.aperture, a = s * 2.39996, p = cam.position.clone().addScaledVector(F, -vue.focus); cam.position.addScaledVector(R, r * Math.cos(a)).addScaledVector(U, r * Math.sin(a)); cam.lookAt(p); }
    cam.setViewOffset(W, H, jx, jy - vue.shift, W, H); ortho.setViewOffset(W, H, jx, jy, W, H); renderer.setRenderTarget(rtOne); renderer.clear(); renderer.render(bg, ortho); renderer.clearDepth(); renderer.render(world, cam); renderer.clearDepth(); renderer.render(front, ortho); pass(mAdd, rtAcc); }
  mBlur.uniforms.a.value = rtAcc.texture; mBlur.uniforms.th.value = .78; mBlur.uniforms.d.value.set(1.6 / bw, 0); pass(mBlur, bA); mBlur.uniforms.a.value = bA.texture; mBlur.uniforms.th.value = 0; mBlur.uniforms.d.value.set(0, 1.6 / bh); pass(mBlur, bB); fin.b.value = bB.texture; fin.seed.value = (t * 37) % 11; pass(mFin, null); }
