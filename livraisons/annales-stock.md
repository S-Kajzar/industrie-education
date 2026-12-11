# Annales : filières et sujets en préparation (11/12/2026)

## Fait

- Vignettes des filières (page Annales) : plus aucun nombre de sujets ; « Bac SI » et « Bac STI2D » (champ
  `nom_annales` de `catalogue/publics.json`, aussi dans le titre des rangées et des pages de filière).
- Nouvelles filières, encore « bientôt » (`actif: false`) : BTS CPI, BTS CPRP, BTS Électrotechnique, avec une photo
  Pixabay de la banque du bandeau (`catalogue/accueil.json` → `filieres`) et leur page `/annales/<id>/`. Ajoutées aussi
  aux choix « Filières » du back-office (la liste passe en menu déroulant au-delà de cinq choix : test adapté).
- Sujets en stock : `catalogue/annales-en-preparation.json` (54 sujets, tirés de `inventaire.json` du dépôt
  annales-d-pot, statut « stock », doublons de titre retirés). Chaque sujet devient une carte sans lien, titre et
  année, « Work in progress » à la place de l'image : à la suite des annales publiées dans la rangée de sa filière, et
  dans une section « En préparation » de la page de la filière (hors filtres). Un sujet dont le titre est déjà publié
  est écarté.
- Pages de filière : la ligne du bandeau donne le nom long de la filière au lieu du nombre de sujets.

## Testé

- `npm test` : 1090 réussis, 1 échec (`admin.spec.js`, menu déroulant des filières) corrigé et relancé seul : vert.
  `annales-specialites.spec.js` complété (cartes en préparation), relancé : vert. `npm run test:critere` : vert.

## À faire

- Tenir `catalogue/annales-en-preparation.json` à jour quand une annale est publiée (la session des annales peut le
  faire ; un titre publié identique est déjà écarté automatiquement).
