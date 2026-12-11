# Lot « photos-familles » : une photo par tuile de famille (11/12/2026)

Demande de Sébastien (11/12/2026) : illustrer les tuiles des familles avec la banque de photos fournie (HERO.zip,
licence Pixabay, déjà dans `medias/illustrations/` pour l'accueil). S'appuie sur les PR 2 et 3 du rangement.

## Fait

- `catalogue/themes.json` → `illustration` de chacune des 19 familles : photo de la banque, crédit Pixabay (adresse et
  auteur repris de `catalogue/accueil.json`), texte alternatif décrivant la photo. Aucune nouvelle image ajoutée.
- Photos à marque lisible écartées (robot à logo visible remplacé).

## Correspondances à revoir (choix faute de mieux)

- Frottement et roulement : train en gare.
- Éco-conception et cycle de vie (ACV de l'alimentation) : éoliennes.
- Rendements et ressources : moteur de voiture.
- La tuile « Annales » des thèmes garde son bandeau typographique.

## Testé

- `npm test` vert.
