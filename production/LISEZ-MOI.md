# production/ — Sources de la chaîne de production des exercices et annales

Ce dossier est la **source unique** de ce que le projet Claude « Exercices interactifs » utilise pour produire
les fichiers HTML autonomes (annales et exercices). Il n'est pas publié sur le site.

## Fichiers à charger dans le projet Claude (gabarit v2, lot 2)

| Fichier | Rôle | Où le mettre |
|---|---|---|
| `INSTRUCTIONS-PROJET.md` | Instructions v2 : extraction, architecture imposée (accueil écrit dans le HTML, ligne de crédit, fiche intégrée), notation, tracés, méthode en 5 étapes jusqu'au fichier protégé, livraison | Champ « Instructions » du projet |
| `PROMPT-ANNALES-EDUSCOL.md`, **bloc A** seulement | Compléments permanents : sources autorisées, contenus de tiers, crédit, contraintes du site, fiche intégrée (renvoie à `FICHE-INTEGREE.md`) | Champ « Instructions », collé à la suite des instructions |
| `gabarit-exercice-interactif.html` | Gabarit v2 : modes, chronomètre, notation pondérée, tracés, impression, réponses illisibles avant validation, accueil statique, fiche intégrée, envoi des résultats | Connaissances du projet |
| `proteger.py` | Outil de protection (Python 3, bibliothèque standard) : `python3 proteger.py brut.html final.html` ; met aussi à niveau un fichier v1 | Connaissances du projet |
| `FICHE-INTEGREE.md` | Format du bloc de métadonnées invisible (tout facultatif sauf `format`), ordre de priorité au dépôt | Connaissances du projet |

Les blocs B, C et D de `PROMPT-ANNALES-EDUSCOL.md` ne se chargent pas : B et C se collent dans les conversations,
D est pour Sébastien. Ce `LISEZ-MOI.md` ne se charge pas non plus.

## Mettre à jour le projet Claude (après la fusion d'une modification de ce dossier)

1. Champ « Instructions » : remplacer tout le texte par `INSTRUCTIONS-PROJET.md`, puis coller le bloc A à la suite.
2. Connaissances : remplacer l'ancien gabarit, puis ajouter ou remplacer `proteger.py` et `FICHE-INTEGREE.md`.
3. Vérifier qu'il ne reste dans les connaissances aucune autre version de ces trois fichiers.
4. Test : demander un exercice court ; il arrive protégé (compte rendu de `proteger.py`), avec le fichier en clair.

## Règles

- **On modifie ici, puis on recharge dans le projet Claude.** Toute évolution du gabarit, de l'outil ou des
  instructions passe par une pull request de ce dépôt (tests à l'appui), jamais directement dans le projet Claude :
  sinon les versions divergent.
- Le moteur du gabarit (bloc `<style>`, Grading, moteur applicatif) n'est pas modifié dans les fichiers produits :
  `proteger.py` le reconnaît à son empreinte et refuse un moteur modifié à la main. Après une modification du
  gabarit dans ce dépôt, les empreintes `MOTEURS` et `STYLES` de `proteger.py` sont mises à jour (un test le vérifie).
- Thème sombre (11/12/2026) : le gabarit suit le réglage du site (repère `<meta name="ie-theme">`, script de thème,
  jetons sombres). Quand `proteger.py` met à niveau un fichier ancien, il pose aussi le nouveau style et ce repère ; les
  contenus déjà publiés ne repassent pas par l'outil sans demande de Sébastien.
- Protection des réponses : un encodage, pas un chiffrement. Réponses « illisible à l'inspection, pas inviolable ».
- Le format de la fiche intégrée (`<script type="application/json" id="fiche-industrie-education">`) est décrit
  par `FICHE-INTEGREE.md` (lots 1e et 1g ; inchangé au lot 2).
- Prochaine évolution du gabarit : amélioration des tracés (lot 2b).
- Ce dossier ne contient aucune donnée d'élève, aucun sujet source (PDF, Word) et aucune clé.
