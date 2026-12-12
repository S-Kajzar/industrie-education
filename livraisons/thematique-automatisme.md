# Lot « thématique Automatisme » (12/12/2026)

## Fait

- **Nouvelle discipline « Automatisme »** (`catalogue/themes.json`, décision de Sébastien du 12/12/2026 : discipline à
  part entière, pas une famille d'une discipline existante), avec une famille « Automate programmable » (collection
  `automate-programmable` ; le nom `automatisme` est réservé à la page de la discipline). Vignette de l'accueil et
  tuile de famille : recadrage du pupitre (boutons, arrêt d'urgence) de la photo Pixabay robot-2791670 de la banque HERO.
- **Trois cours interactifs au gabarit v2**, traduits et réorganisés en français à partir d'un guide anglais
  généré par Sébastien (accord écrit dans le fil du projet le 12/12/2026) :
  1. `automate-programmable-logique-contacts` : environnement, langages, blocs, zones mémoire, types, cycle automate,
     contacts, bobines, bascules SR/RS, auto-maintien, fronts (15 questions, 1 h 10) ;
  2. `temporisations-compteurs-automate` : TON, TOF, TP, TONR, instances, clignoteur, mémento de cadence, CTU/CTD/CTUD,
     12 bouteilles par caisse, démarrage en cascade de trois convoyeurs (15 questions, 1 h 10) ;
  3. `traitement-donnees-applications-automate` : comparaisons, calculs, LIMIT/SEL/MUX, transferts, conversions et
     arrondis, NORM_X/SCALE_X, EN/ENO, sauts, logique sur mots, inverseur, étoile-triangle, télérupteur, hystérésis,
     dépannage et bonnes pratiques (18 questions, 1 h 20).
  Fichiers protégés par `production/proteger.py`, rangés dans `medias/depots/`, fiches au statut **brouillon**.
- **Thème sombre** : les trois fichiers gardent le repère `ie-theme`, le script et les jetons du gabarit ; vérifié en
  clair et en sombre, page autonome et page enveloppée (l'enveloppe passe en sombre).
- **Schémas redessinés** (SVG en data URI, fond blanc, aucune marque) : réseaux à contacts, boîtes, chronogrammes,
  cycle automate. Les figures du guide n'ont pas été reprises (générées par IA, libellés anglais).
- Cartes : image tirée du schéma principal de chaque cours (`medias/cartes/automate-programmable-*.webp`, licence
  `oeuvre-personnelle`, auteur « industrie.education »).
- Thème `automatisme` ajouté au back-office (formulaire de dépôt, boutons radio gardés : seuil passé à 7), aux noms
  réservés de `outils/construire.py` et à la liste de `production/FICHE-INTEGREE.md`.

## Testé

- Contrôle 20/20 (`outils/verifier-annales.js`) : 20/20 dans les deux modes pour les trois cours.
- `proteger.py` : aucun problème au contrôle du site. Console sans erreur ni avertissement, clair et sombre ;
  aucun débordement à 360 px.
- `npm test` : 1 112 réussis, 4 ignorés. `npm run test:critere` : vert.

## À faire par Sébastien

- Relire les trois cours, puis passer les fiches en « Relu » dans le back-office : tant qu'elles sont en brouillon,
  la discipline reste « Bientôt » (sans page).
- Prévoir le cours Grafcet (à part, sans le mélanger au schéma à contacts).

## Écarts

- Gabarit v2 prévu pour des exercices : pour un cours, le quatrième chiffre clé de l'accueil est le nombre de
  questions (pas de tracé), le rail des documents porte un mémo (M1), la fiche intégrée a `"type": "cours"`
  (FICHE-INTEGREE ne liste que `annale` et `exercice` ; sans effet ici, les fiches sont écrites à la main).
- La photo de la discipline est la même prise de vue que la vignette « Analyse des systèmes » (recadrée) : faute de
  mieux dans la banque HERO, à remplacer.
