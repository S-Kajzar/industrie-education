# Pages harmonisées avec l'accueil (11/12/2026)

## Fait

- Annales, pages de filière, Labo, À propos, Mentions légales : bandeau photo (voile sombre, titre en Barlow
  Condensed blanc), fond blanc, corps pleine largeur (marge `--marge`), pied de page pleine largeur.
- Annales : le tableau « Par filière » du bas est remplacé par des vignettes photo des filières sous le bandeau,
  comme les disciplines de l'accueil ; une rangée défilante par filière (cartes comme à l'accueil).
- Photos (`catalogue/accueil.json` → `pages` et `filieres`), prises dans la banque Pixabay du bandeau.
- Défilement automatique lent de toutes les rangées (une carte toutes les 4 s, retour au début ; pause au survol et
  au focus ; arrêt dès que le visiteur fait défiler ; jamais en mouvement réduit ni en projection).
- Accueil : les cartes les mieux illustrées passent devant (note calculée sur l'image : part de couleur et de
  contenu) ; « Derniers contenus ajoutés » ne garde que les cartes illustrées.

## Testé

- `npm test` : voir la PR. `annales-specialites.spec.js` réécrit pour les vignettes et rangées de filière.

## À faire par Sébastien

- Valider les captures ; changer une photo de page dans `catalogue/accueil.json` si besoin.
