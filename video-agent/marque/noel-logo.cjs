// Logo Djolof Boutik « habillé pour Noël » : le logo d'origine n'est pas redessiné, on ajoute seulement
// des décorations dessinées ici (bonnet, houx, grelots, nœud, étoile, flocons). Aucune image d'une autre marque.
// Sortie : noel/logo-noel-<variante>.png (fond transparent) + noel/planche-logos-noel.png (aperçu).
// Usage : node noel-logo.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DIR = __dirname, OUT = path.join(DIR, 'noel');
fs.mkdirSync(OUT, { recursive: true });
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, 'logo-transparent.png')).toString('base64');
const PAD = { l: 60, t: 230, r: 90, b: 170 }, LW = 1595, LH = 444;
const W = PAD.l + LW + PAD.r, H = PAD.t + LH + PAD.b;
const X = x => x + PAD.l, Y = y => y + PAD.t; // repères du logo → page

const DEFS = `<defs>
 <linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0434C"/><stop offset=".55" stop-color="#D21E2B"/><stop offset="1" stop-color="#8E0F18"/></linearGradient>
 <radialGradient id="fur" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F3F1EE"/><stop offset="1" stop-color="#D9D5CF"/></radialGradient>
 <filter id="fuzz" x="-20%" y="-30%" width="140%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
 <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".22"/></filter>
 <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".35" stop-color="#F2C744"/><stop offset=".7" stop-color="#C8921C"/><stop offset="1" stop-color="#8A5E0E"/></linearGradient>
 <linearGradient id="holly" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3F8A3A"/><stop offset="1" stop-color="#1D5126"/></linearGradient>
 <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6B34"/><stop offset=".6" stop-color="#1F4D25"/><stop offset="1" stop-color="#123218"/></linearGradient>
 <radialGradient id="berry" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FF6B6B"/><stop offset=".45" stop-color="#D61F2C"/><stop offset="1" stop-color="#7E0A12"/></radialGradient>
 <radialGradient id="glow"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".9"/><stop offset="1" stop-color="#FFF3B0" stop-opacity="0"/></radialGradient>
</defs>`;

// --- décorations (dessinées dans un repère local, puis placées avec translate/rotate/scale)
const hat = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" filter="url(#soft)">
  <path d="M-118 -20 C -105 -105 -40 -175 50 -182 C 108 -186 150 -150 162 -78 L 140 -72 C 128 -110 98 -126 70 -112 C 40 -96 36 -55 58 -18 Z" fill="url(#red)"/>
  <path d="M-60 -30 C -50 -95 0 -140 55 -150" stroke="#8E0F18" stroke-width="7" fill="none" opacity=".35" stroke-linecap="round"/>
  <path d="M70 -112 C 98 -126 128 -110 140 -72" stroke="#FFFFFF" stroke-width="4" fill="none" opacity=".25"/>
  <rect x="-140" y="-38" width="232" height="58" rx="29" fill="url(#fur)" filter="url(#fuzz)"/>
  <circle cx="152" cy="-64" r="30" fill="url(#fur)" filter="url(#fuzz)"/></g>`;
const hollyLeaf = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
  <path d="M0 0 C 10 -6 14 -18 12 -28 C 22 -26 30 -34 32 -44 C 40 -38 52 -42 58 -52 C 62 -42 74 -40 84 -44 C 82 -32 92 -24 104 -24 C 96 -14 98 -2 108 6
    C 92 6 82 14 80 26 C 72 18 58 18 50 26 C 46 14 34 10 24 14 C 26 4 18 -2 0 0 Z" fill="url(#holly)" stroke="#123218" stroke-width="2"/>
  <path d="M4 0 C 40 -14 70 -16 104 2" stroke="#9BCB7E" stroke-width="3" fill="none" opacity=".7"/></g>`;
const berries = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[[0, 0], [20, -8], [14, 16]].map(([a, b]) =>
  `<circle cx="${a}" cy="${b}" r="13" fill="url(#berry)" stroke="#5E0710" stroke-width="1.5"/><circle cx="${a - 4}" cy="${b - 5}" r="3.5" fill="#fff" opacity=".75"/>`).join('')}</g>`;
const holly = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" filter="url(#soft)">${hollyLeaf(0, 0, 1, -150)}${hollyLeaf(0, 0, 1, -20)}${berries(-6, -4, 1)}</g>`;
const bell = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
  <path d="M0 -44 C 26 -44 34 -20 34 6 C 34 22 42 30 50 36 L -50 36 C -42 30 -34 22 -34 6 C -34 -20 -26 -44 0 -44 Z" fill="url(#gold)" stroke="#7A520C" stroke-width="2.5"/>
  <rect x="-52" y="32" width="104" height="10" rx="5" fill="url(#gold)" stroke="#7A520C" stroke-width="2"/>
  <circle cx="0" cy="50" r="10" fill="url(#gold)" stroke="#7A520C" stroke-width="2"/>
  <path d="M-16 -30 C -24 -10 -24 10 -22 24" stroke="#FFF7C8" stroke-width="6" fill="none" opacity=".7" stroke-linecap="round"/>
  <circle cx="0" cy="-48" r="7" fill="none" stroke="#7A520C" stroke-width="4"/></g>`;
const redBow = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 0 C -30 -34 -70 -30 -66 -4 C -62 18 -28 12 0 0 Z M0 0 C 30 -34 70 -30 66 -4 C 62 18 28 12 0 0 Z" fill="url(#red)" stroke="#7E0A12" stroke-width="2.5"/>
  <path d="M-4 4 L -26 48 L -12 44 L -4 56 Z M4 4 L 26 48 L 12 44 L 4 56 Z" fill="url(#red)" stroke="#7E0A12" stroke-width="2"/>
  <ellipse cx="0" cy="2" rx="12" ry="11" fill="#B5141F" stroke="#7E0A12" stroke-width="2"/></g>`;
const bells = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#soft)">
  <path d="M0 0 C -8 30 -30 48 -38 70 M0 0 C 8 30 30 48 38 70" stroke="#B5141F" stroke-width="6" fill="none"/>
  ${hollyLeaf(-6, 4, .55, -160)}${hollyLeaf(6, 4, .55, -20)}${bell(-40, 112, 1, 14)}${bell(40, 112, 1, -14)}${redBow(0, 0, 1)}${berries(-8, 14, .55)}</g>`;
const velvetBow = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#soft)">
  <path d="M-6 6 C -40 40 -70 58 -96 64 L -84 44 L -110 40 C -80 32 -44 18 -10 0 Z" fill="url(#velvet)" stroke="#C9A23A" stroke-width="2"/>
  <path d="M6 6 C 40 40 70 58 96 64 L 84 44 L 110 40 C 80 32 44 18 10 0 Z" fill="url(#velvet)" stroke="#C9A23A" stroke-width="2"/>
  <path d="M0 0 C -40 -46 -118 -48 -112 -4 C -106 30 -42 22 0 0 Z M0 0 C 40 -46 118 -48 112 -4 C 106 30 42 22 0 0 Z" fill="url(#velvet)" stroke="#C9A23A" stroke-width="2.5"/>
  <path d="M-14 -6 C -40 -26 -80 -30 -94 -12 M14 -6 C 40 -26 80 -30 94 -12" stroke="#6FA86A" stroke-width="3" fill="none" opacity=".5"/>
  <ellipse cx="0" cy="0" rx="20" ry="17" fill="url(#velvet)" stroke="#C9A23A" stroke-width="2.5"/>${berries(-12, 26, .7)}</g>`;
const star = (x, y, s = 1, r = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 15 : 36; d += (i ? 'L' : 'M') + (rr * Math.cos(a)).toFixed(1) + ' ' + (rr * Math.sin(a)).toFixed(1); }
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><circle r="60" fill="url(#glow)"/><path d="${d}Z" fill="url(#gold)" stroke="#8A5E0E" stroke-width="2" stroke-linejoin="round"/></g>`; };
const sparkle = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -26 Q 3 -3 26 0 Q 3 3 0 26 Q -3 3 -26 0 Q -3 -3 0 -26 Z" fill="#E7B93A"/></g>`;
const flake = (x, y, s = 1, c = '#8CC7E8') => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none">${[0, 60, 120].map(a =>
  `<g transform="rotate(${a})"><path d="M0 -26 V 26 M0 -16 l -7 -7 M0 -16 l 7 -7 M0 16 l -7 7 M0 16 l 7 7"/></g>`).join('')}</g>`;

// repères utiles du logo (pixels du logo d'origine)
const J_DOT = [366, 77], I_DOT = [1398, 98], LINE_L = [846, 343], LINE_R = [1592, 343], LEAF_BASE = [40, 262];
const VARIANTES = {
  'bonnet-j': ['Bonnet sur le « j »', hat(X(J_DOT[0]) + 4, Y(J_DOT[1]) - 8, .42, -12)],
  'bonnet-D': ['Bonnet sur le « D »', hat(X(150), Y(14), .95, -14)],
  'houx-feuille': ['Houx sur la feuille', holly(X(LEAF_BASE[0]) + 16, Y(LEAF_BASE[1]) - 6, 1.05, 10)],
  'grelots': ['Grelots dorés au bout de la ligne', bells(X(LINE_R[0]) + 8, Y(LINE_R[1]) - 4, 1)],
  'noeud-vert': ['Nœud de velours vert au début de la ligne', velvetBow(X(LINE_L[0]) + 30, Y(LINE_L[1]) + 4, .9)],
  'etoile': ['Étoile dorée et flocons', star(X(I_DOT[0]), Y(I_DOT[1]) - 4, 1, 0) + sparkle(X(860), Y(-6), .9) + sparkle(X(1520), Y(30), .6) + flake(X(1290), Y(-40), .9) + flake(X(560), Y(-20), .7) + flake(X(1560), Y(200), .6)],
  'complet': ['Bonnet + houx + grelots', hat(X(J_DOT[0]) + 4, Y(J_DOT[1]) - 8, .42, -12) + holly(X(LEAF_BASE[0]) + 16, Y(LEAF_BASE[1]) - 6, 1.05, 10) + bells(X(LINE_R[0]) + 8, Y(LINE_R[1]) - 4, 1)],
  'bonnet-D-houx': ['Bonnet sur le « D » + houx', hat(X(150), Y(14), .95, -14) + holly(X(LINE_L[0]) - 10, Y(LINE_L[1]) + 2, .8, 0)],
};

const page = deco => `<!doctype html><meta charset="utf-8"><style>*{margin:0}html,body{width:${W}px;height:${H}px;background:transparent}
 img{position:absolute;left:${PAD.l}px;top:${PAD.t}px;width:${LW}px;height:${LH}px}svg{position:absolute;left:0;top:0}</style>
 <img src="${LOGO}"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}${deco}</svg>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const [k, [, deco]] of Object.entries(VARIANTES)) {
    await p.setContent(page(deco)); await p.waitForTimeout(100);
    // recadrer au plus juste autour du logo et des décorations
    const box = await p.evaluate(() => { const r = document.querySelector('img').getBoundingClientRect(); let L = r.left, T = r.top, R = r.right, B = r.bottom;
      document.querySelectorAll('svg > g').forEach(g => { const q = g.getBoundingClientRect(); L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); });
      return { x: Math.max(0, Math.floor(L - 12)), y: Math.max(0, Math.floor(T - 12)), width: Math.ceil(R - L + 24), height: Math.ceil(B - T + 24) }; });
    box.width = Math.min(box.width, W - box.x); box.height = Math.min(box.height, H - box.y);
    await p.screenshot({ path: path.join(OUT, `logo-noel-${k}.png`), omitBackground: true, clip: box });
  }
  await b.close(); console.log('ok', Object.keys(VARIANTES).length, 'variantes');
})();
