# Pages harmonisées avec l'accueil (11/12/2026)

## Fait

- Annales, pages de filière, Labo, À propos, Mentions légales : bandeau photo (voile sombre, titre en Barlow
  Condensed blanc), fond blanc, corps pleine largeur (marge `--marge`), pied de page pleine largeur.
- Annales : titre « Annales interactives » ; le tableau « Par filière » du bas est remplacé par des vignettes photo
  des filières sous le bandeau, comme les disciplines de l'accueil ; une rangée défilante par filière.
- Page d'une filière : filtres Spécialité, Session et Lieu sur une seule ligne (empilés seulement sous 640 px).
- À propos, Mentions légales : toute la largeur, en grille de rubriques (côte à côte sur grand écran).
- Liste de crédits supprimée des mentions légales (décision de Sébastien) ; `/credits/` redirige vers
  `/mentions-legales/#sources-et-licences`. Le crédit de chaque image reste saisi dans sa fiche. Chaque annale garde
  au bas de sa page la mention de son sujet d'origine : les licences des sujets (CC BY-NC-SA, Licence Ouverte)
  exigent cette attribution. Les textes des licences de Barlow (OFL) et de qrcode-generator (MIT) restent servis
  avec leurs fichiers.
- Photos (`catalogue/accueil.json` → `pages` et `filieres`), prises dans la banque Pixabay du bandeau.
- Défilement automatique lent de toutes les rangées (une carte toutes les 4 s, retour au début ; pause au survol et
  au focus ; arrêt dès que le visiteur fait défiler ; jamais en mouvement réduit ni en projection).
- Accueil : les cartes les mieux illustrées passent devant (note calculée sur l'image : part de couleur et de
  contenu) ; « Derniers contenus ajoutés » ne garde que les cartes illustrées.
- Top 10 du moment (7 jours) et Ressources populaires (30 jours) : nouvelle source de rangée `audience`, vraies
  visites GoatCounter lues par `outils/audience.py` (API `/api/v0/stats/hits`, jeton du secret `GOATCOUNTER_TOKEN`)
  dans `.cache/audience.json`. Une carte compte à partir de 3 visites ; la rangée reste masquée sous 3 cartes. Sans
  jeton ou en cas d'erreur : rien n'est écrit, rangées masquées, la publication continue. « Publier le site » lit
  l'audience avant la construction et tourne aussi chaque nuit (4 h 17 UTC) pour rafraîchir le classement. Aucune
  requête depuis le navigateur, aucun jeton exposé. Les modules (`module/?ex=…`) ne sont pas classés : GoatCounter
  reçoit leur adresse sans paramètre.
- Thème sombre des futurs exercices : `production/gabarit-exercice-interactif.html` porte le repère
  `<meta name="ie-theme" content="clair sombre">`, le script du réglage du site (clé `ie-theme`) et les jetons
  sombres (mêmes valeurs que le site) ; couleurs en dur du `<style>` remplacées par des jetons (rendu clair identique
  au pixel près). L'enveloppe du site passe en sombre quand elle voit le repère. `proteger.py` reconnaît le nouveau
  style (empreinte `v2`, l'ancien devient `v2-2`) et, à la mise à niveau d'un ancien fichier, pose aussi le repère.
  Consignes : CLAUDE.md, DESIGN § 2 bis, production/INSTRUCTIONS-PROJET.md (étape 6), production/LISEZ-MOI.md.
  Aucun contenu publié n'est modifié.

## Testé

- `npm test` et `npm run test:critere` : voir la PR. Nouveau fichier `tests/audience.spec.js` (suite « code ») ;
  `annales-specialites`, `images-annales`, `coherence`, `import` adaptés (vignettes, plus de liste de crédits).

## À faire par Sébastien

- GoatCounter → Settings → API : créer un jeton avec la permission de lecture des statistiques ; GitHub → Settings →
  Secrets and variables → Actions : l'ajouter sous le nom `GOATCOUNTER_TOKEN`.
- Recharger `gabarit-exercice-interactif.html` et `INSTRUCTIONS-PROJET.md` dans le projet Claude de production (et
  dans le dépôt annales-d-pot s'il en garde une copie).
