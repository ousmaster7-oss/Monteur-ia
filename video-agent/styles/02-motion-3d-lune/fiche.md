# 02 · Motion design 3D produit (« La Lune Berry »)

Démo du 29/12/2026. Niveau validé par le propriétaire le 29/12/2026. 12,6 s, 1080x1920, 30 i/s. Code : `video-agent/motion-lune/` (`scene.js`, `render.cjs`).

**Idée** : le point du « j » du logo devient une lune, la lune se révèle être le couvercle du pot, il tombe (CLAC), la nuit passe, puis la lune revient se poser sur le « j ». Une seule forme (le rond) relie toutes les scènes.

## Techniques à réutiliser
- Produit reconstruit en vraie 3D (three.js) à partir de la photo : la caméra tourne, plonge, le sol reflète.
- Flou de mouvement réel : 8 à 16 sous-images par image. Flou de profondeur sur les gros plans.
- Lumière de studio (boîtes à lumière), lueur, léger grain, vignettage.
- Texte lettre par lettre, au ressort, au-dessus du produit, jamais dessus.
- Raccords par la forme (rond qui s'ouvre, panoramique filé), transition différente à chaque plan.

## Limites
- Marche bien pour les formes simples (pot, flacon, tube). Une boîte ou une pompe demande plus de travail.
- L'arrière du produit n'existe pas sur la photo : ne pas le montrer.
- Étiquette redessinée : la comparer à la photo avant de livrer.
- Pour une nouvelle vidéo : reprendre les techniques, inventer une autre idée (pas de lune).
