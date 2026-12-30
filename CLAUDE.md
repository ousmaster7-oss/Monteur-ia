# Djolof Boutik : règles de travail

Boutique de cosmétiques en ligne à Dakar : https://djolofboutiksn.com (Shopify, thème en ligne « storytheme-new »).

## Règle n°1 : ne jamais publier sans accord
- Toute modification de la boutique se prépare d'abord, puis on demande « Je publie ? » au propriétaire et on attend son oui.
- Thème : `theme_commit` est permis (rien n'est visible), `theme_publish` seulement après un oui explicite dans la conversation en cours.
- Données de la boutique (pages, produits, prix, stocks, menus) : une mutation GraphQL est visible tout de suite, c'est donc une publication. Montrer le texte ou la valeur avant/après, attendre le oui, puis écrire.

## Marque
- Couleurs du site : vert #6B9A2E, vert clair #92C135, vert foncé #0A4025, crème #F2DED0. Pas d'orange.
- Logo : video-agent/marque/logo-transparent.png.
- Livraison Dakar : moins de 12h (lun-sam, hors dimanches et jours fériés). Régions : 48h. Paiement à la livraison à Dakar (espèces, Wave, Orange Money), avant l'envoi dans les régions. WhatsApp : +221 76 144 23 02.
- Fin des vidéos : logo + « Disponible dès maintenant » + djolofboutiksn.com. Prix seulement si le propriétaire le demande.

## Signature vidéo Djolof Boutik (promos)
Demandée par le propriétaire le 17/12/2026 pour toutes les futures promos.
- Rythme rapide : plans de 0,4 à 1 s, texte animé (rebond, zoom, glissement). Transitions variées, jamais deux fois la même à la suite.
- Un bruitage à chaque changement de plan. Bruitages générés ici (video-agent/promo-noel/bruitages.py), aucun son protégé.
- Pas de musique dans le fichier : le propriétaire ajoute un son tendance dans TikTok/Instagram. Bruitages vers -20 LUFS (environ 6 dB sous la musique).
- Couleurs vidéo : vert sapin #2F3B28 / #1F2A18, vert clair #D9E4C8, crème #F3F5EE. Accents selon l'occasion (rouge et or à Noël). Jamais d'orange.
- Police des titres épaisse et arrondie (Fredoka 700, video-agent/promo-noel/fonts/). Texte toujours lisible, jamais coupé, dans la zone sûre (x 80 à 920, y 250 à 1450 sur 1080x1920), loin des boutons TikTok/Instagram.
- Pas de logo au début (demande du 29/12/2026). Fin : voir « Règles visuelles » ci-dessous.
- Un NOUVEAU concept à chaque vidéo, adapté à l'occasion (Tabaski, Saint-Valentin, Black Friday, nouveautés…). Ne jamais recopier une vidéo de référence ni une vidéo précédente scène par scène.
- Avant de livrer : planche contact (1 image/s) de la vidéo et de la référence, et vérification qu'aucune scène ne la copie.
- Exemple : video-agent/promo-noel/cadeau.cjs (« Le Cadeau Djolof »).

## Bibliothèque de styles (demande du propriétaire du 21/12/2026)
- Quand le propriétaire envoie une vidéo dont il aime le montage : l'analyser (planche contact, structure minutée, typo, couleurs, transitions, son) et l'enregistrer dans `video-agent/styles/NN-nom/` (`fiche.md` + planches + vidéo), puis ajouter une ligne au tableau de `video-agent/styles/README.md`.
- Avant chaque nouvelle vidéo : relire `video-agent/styles/README.md` et proposer le style qui convient. S'inspirer des techniques, jamais recopier les scènes, textes ou l'identité d'une autre marque.

## Recevoir les vidéos du propriétaire (depuis le 29/12/2026)
- Petites vidéos : envoyées directement dans la conversation depuis le téléphone.
- Vidéos lourdes ou nombreuses : lien Google Drive (« Tous les utilisateurs disposant du lien »), puis `bash video-agent/recevoir.sh "<lien>" nom-du-projet`.
- Montage : mélanger ses vraies images avec le motion design du style 02 (video-agent/styles/02-motion-3d-lune), niveau validé par le propriétaire le 29/12/2026.

## Règles de contenu des vidéos (demande du propriétaire du 29/12/2026)
- Jamais de prix dans les vidéos : envoyer les clients sur djolofboutiksn.com.
- Si le propriétaire ne donne pas le nom ou les infos du produit : les chercher sur le site (fiche produit), ne rien inventer.
- Deux sortes de vidéos : voix off en français (voix de synthèse ElevenLabs) et voix off en wolof enregistrée par le propriétaire. Pour le wolof : montage seulement, la voix est gardée telle quelle.
- Voix ElevenLabs : le plan gratuit n'a pas de licence commerciale. Ne pas livrer pour publication une voix faite sur le plan gratuit.
- Caler les textes sur les mots de la voix : exemple `video-agent/motion-lune/voix.json`. Mixage : voix -16 LUFS, bruitages environ 10 dB dessous.

## Règles visuelles (retours du propriétaire du 29/12/2026, vidéo Celimax)
- Début : montrer tout de suite le vrai problème sur une vraie personne, visible sans réfléchir. Pas de peau en image de synthèse.
- Montrer une personne qui utilise le produit quand les images existent.
- Fonds blancs ou très clairs derrière les produits. Pas de noir ni de vert foncé.
- Logo toujours sans fond ni carré blanc (`marque/logo-transparent.png`).
- Fin, de haut en bas : logo, « Disponible dès maintenant », djolofboutiksn.com, puis WhatsApp et le numéro 76 144 23 02 bien visible (au Sénégal, les clientes appellent ou écrivent au numéro). « Disponible dès maintenant » et WhatsApp : même étiquette vert foncé #0A4025, texte blanc, taille de la version 3 de Celimax.
- Quand la voix parle d'un autre produit (crème solaire…), montrer ce produit-là, pris sur le site et en stock, pas le produit principal.
- Images d'autres créatrices : prévenir le propriétaire (accord nécessaire), cadrer sur le visage et le cou, ne jamais présenter leur peau comme un résultat du produit.
- Netteté : rendu en 1440x2560 (`Q=1.3333333333`), et petits extraits (moins de 1080 de large) agrandis avec `video-agent/outils/nettete.py`, mélange 0,6 pour garder les vraies marques de la peau. Mieux : demander la vidéo d'origine du téléphone, pas un téléchargement TikTok.

## Liberté de création dans les vidéos (demande du propriétaire du 29/12/2026, prioritaire sur les règles vidéo plus anciennes)
- Montage vidéo : travailler directement jusqu'au bout, sans demander d'accord à chaque étape. (La règle n°1 reste valable pour tout ce qui touche la boutique.)
- Dans la vidéo, choisir les couleurs, les effets et les enchaînements dont le sujet a besoin (ex. ciel bleu et vrai soleil pour une crème solaire). Les couleurs de la marque ne sont obligatoires que sur l'écran de fin.
- Police nette et très lisible : Poppins 800, texte clair (blanc, deuxième ligne jaune) avec ombre douce. Exemple : `video-agent/takes/eucerin-oil/scene.js`.

## Choix du propriétaire du 29/12/2026 (soir, prioritaires)
- Voix off en français : toujours la voix Émilie (`video-agent/voix-officielle.json`). Pour qu'elle sonne vraie (mesuré sur ses références le 30/12/2026) : phrases courtes et complètes, presque pas de virgules au milieu, 2,7 à 3,1 mots par seconde, respirations de 0,3 à 0,4 s **entre** les phrases. Ne plus couper les pauses du fichier. Dire « sur Djolof Boutik », le site est écrit à l'écran.
- Style de toutes les vidéos : motion design 3D animé (moteur `video-agent/moteur/`), mélangé à ses vraies images.
- Début : une scène qui intrigue tout de suite (ex. personnage 3D qui réfléchit, bulle de pensée), puis les mots arrivent en roulant (`anim(..., 'roule')`). Modèle : `video-agent/takes/spf-gardien/scene.js`.
- Pas d'objet symbolique difficile à comprendre (la boule à facettes de l'Eucerin n'a pas été comprise) : montrer le vrai geste ou le vrai problème sur une personne.
- Images filmées : celles que le propriétaire crée et met sur Drive. Catalogue : `video-agent/takes/bibliotheque/README.md`.

## Style préféré du propriétaire (30/12/2026)
- Modèle : `video-agent/takes/eucerin-excuses/` (moteur `video-agent/moteur2d/`, style 05) : vraies photos de peaux foncées en cartes, cercles sur le problème, sous-titres calés sur la voix, flacon 3D, fonds clairs animés.
- Photos et vidéos libres pour la publicité : Pexels (`images.pexels.com/photos/ID/pexels-photo-ID.jpeg?w=2200`, trouver l'ID avec une recherche web), Unsplash, Pixabay : autorisés dans l'environnement. Pas de photos Pinterest dans une publicité sans connaître leur auteur.
- Ne jamais modifier la peau des personnes ni présenter une photo comme un résultat du produit. Cacher les produits d'autres marques.
