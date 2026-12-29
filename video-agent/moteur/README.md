# Moteur 3D commun

`moteur.js` : scène three.js, textes lettre par lettre, flou de mouvement, lueur. `rendre.cjs` : rendu image par image.

- Installation : `npm i` dans ce dossier.
- Images de contrôle : `Q=.5 N=8 SNAP=1.3,7.7 node rendre.cjs ../takes/<projet>` (dans `stills/`).
- Rendu muet : `node rendre.cjs ../takes/<projet>` (dans `out/muet.mp4`), à lancer en arrière-plan.
- Un projet = `scene.js` (exporte `init`, `frame`, `CUTS`, `DUR`, `FIN`) + `fichiers.json`.
- `FIN` : intervalles de balayage rapide, rendus avec plus d'échantillons et un flou plus court (sinon effet d'escalier).

Exemple : `../takes/celimax/scene.js` (tube, peau en gros plan, crème qui balaie l'écran).
