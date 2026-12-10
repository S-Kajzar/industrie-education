# Note de livraison — mode sombre « néon rétro »

Branche `claude/mode-sombre-retro`, repartie de `main` (`d40a4cf`). Retour de Sébastien du 10/12/2026 sur le mode
sombre (PR #26) : remplacer le jaune par un néon rétro (rose, vert, orange) et des nuances de noir, le rendu faisant
« bloc ». **Aucune nouvelle dépendance.** Le mode clair est inchangé (mêmes valeurs).

## Fait

- **Néon rétro** en sombre : rose `#FF4FA3` pour la marque (rails, logo, boutons, badges, onglet actif), vert
  `#39FF88` pour les chiffres sur aplat et les en-têtes de filtre (nouveau jeton `--chiffre`), orange `#FF9F1C` pour
  les titres de bandeau de carte (nouveau jeton `--titre-bandeau`). Halo rose (boutons, logo, carte survolée) et vert
  (chiffres).
- **Nuances de noir** : fond de page `#07080B`, surfaces `#12151B`, aplats `#1C212A`, tableaux et données `#171B22` /
  `#20262F`.
- **Moins « bloc »** : nouveau jeton `--bordure` pour les 44 cadres de 2 px (clair : encre, inchangé ; sombre : gris
  `#2E3540`) ; `--bordure-controle` (`#6B7682`, 3:1) garde un cadre net aux champs et boutons (recherche, boutons,
  interrupteurs).
- `DESIGN.md` § 2 bis réécrit ; `tests/theme.spec.js` : nouveaux couples (chiffres, bandeaux, bordure des contrôles
  3:1 sur les deux fonds).

## Testé

- `npm test` : **996 tests verts** ; `npm run test:critere` : vert.
- Captures (PR) : accueil, catalogue, thème, annales, accueil à 360 px, en sombre ; catalogue en clair (inchangé).

## À faire par Sébastien

- Dire si la répartition des trois couleurs convient (rose marque, vert chiffres, orange bandeaux).

## Écarts

- En sombre, l'orange sert à la fois aux titres de bandeau et à la chaîne d'énergie (DESIGN § 2 : « une couleur par
  sens »). Les deux ne se croisent pas sur une même page aujourd'hui ; à surveiller.
