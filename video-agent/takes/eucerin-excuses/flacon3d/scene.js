// Tourne-disque du flacon Eucerin : chaque angle est rendu sur fond blanc puis noir pour en tirer un détourage net (voir ../detourer.py).
import { fin, look, vue, rendre } from 'moteur';
import { base, flacon, reglages, setFond } from 'commun';
export const CUTS = [0], DUR = 200, FIN = []; let g;
export async function init() { await base(); g = await flacon(); }
export const frame = (t, N) => rendre(() => { reglages(); g.visible = true; const n = Math.round(t), noir = n >= 100, a = (n % 100) - 14; const c = noir ? '#000000' : '#ffffff'; setFond(c, c, c); fin.vig.value = 0; fin.bl.value = 0; look(0, 0, 15.5, 0, 0, 0); g.position.set(0, 0, 0); g.rotation.set(0, a * 3.4 * Math.PI / 180, 0); }, CUTS.concat(DUR), t, N);
