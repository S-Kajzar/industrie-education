# Voile du bandeau d'accueil un peu plus sombre (18/12/2026)

Décision de Sébastien (18/12/2026) : assombrir légèrement le voile plutôt que retirer la photo du pont.

## Fait
- `statique/commun.css` : `--voile-bandeau-2` passe de 0,55 à 0,66 d'opacité (milieu du dégradé derrière le titre).

## Testé
- tests/titre.spec.js « bandeau » (360 et 1280 px) : 2/2.
- Mesure hors test sur les 29 titres possibles × toutes les photos à 1280 px : pire contraste du titre 2,97
  (« Bien réveillé ? », photo bridge-5201640 : échec de l'Action du 17/12 à 7 h) → 3,92 (seuil 3).
