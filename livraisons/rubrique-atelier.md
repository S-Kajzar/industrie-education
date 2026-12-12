# Lot « rubrique Atelier » (12/12/2026)

## Fait
- Nouvelle rubrique **Atelier** (`/atelier/`), lien dans la navigation juste après Labo. Même mécanisme que le Labo :
  `catalogue/a-venir.json` → `atelier` → `contenus` (back-office : Pages à venir → Atelier → Outils de la rubrique).
  Section facultative (`A_VENIR_FACULTATIFS`) : un dépôt sans `atelier` se construit comme avant.
- Collection `maquettes-3d` (thème Énergie) : `moteur-4-temps` et `pompe-a-velo`, fichiers autonomes (titre `h1` court
  et cadre plein écran) qui chargent `/_/atelier/maquette.html?m=moteur|pompe`. **Fiches en brouillon** : Sébastien
  les passe en Relu dans le back-office pour les publier.
- `statique/atelier/` : moteur de maquettes adapté d'Inkworks (github.com/Moh4696/inkworks-skill, licence MIT,
  `LICENSE-inkworks`) et three.js r169 minifié (licence MIT, `vendor/three/LICENSE`). Adaptations : textes en français,
  polices système (Google Fonts retiré), thème sombre suivant la clé `ie-theme` (rechargement si le thème change),
  liste fermée des maquettes (`?m=moteur|pompe`). Aucune requête vers un tiers (vérifié au navigateur).

## Testé
- Construction OK ; maquettes vérifiées à 1440 px et 390 px, clair et sombre, sans erreur de page ni hôte tiers.

## Dépendance
- three.js r169 (`three.module.min.js`, 687 Ko non compressé), copié dans le dépôt : nécessaire au rendu 3D, pas de CDN.

## À faire par Sébastien
- Passer les deux fiches en Relu.
- Cartes sans image (bandeau typographique) : une capture de la maquette serait l'image naturelle, mais la licence
  (code MIT d'un tiers) n'est pas dans la liste fermée. À trancher.

## Écarts / à signaler
- La rubrique « Maquettes » (à venir, hors navigation) a une promesse proche de l'Atelier : risque de doublon. À fusionner ou à redéfinir.
- Le chargement de la maquette demande JavaScript (rendu 3D) ; sans JavaScript, l'enveloppe affiche son message habituel.
