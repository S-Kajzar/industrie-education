# Lot 2 — Gabarit v2 : réponses illisibles avant validation, fiche intégrée, résultats

À coller dans une session Claude Code ouverte sur le dépôt `S-Kajzar/industrie-education`.

Tu travailles sur le dépôt `industrie-education`, après le lot 1g (pull request n° 11) et son correctif (pull request
n° 12). Les sources du projet Claude sont dans `production/` (pull request n° 8).

Lis d'abord en entier, car ils font foi :

- `CLAUDE.md`, `TRAME.md` (§ 2, 7, 11, 13), `DESIGN.md` ;
- `NOTE-DE-LIVRAISON.md` : le correctif du lot 1g et le lot 1g, avec leurs écarts ;
- tout le dossier `production/` : `LISEZ-MOI.md`, `INSTRUCTIONS-PROJET.md`, `gabarit-exercice-interactif.html`,
  `PROMPT-ANNALES-EDUSCOL.md`, `FICHE-INTEGREE.md` ;
- `outils/annale.py`, `outils/importer.py`, `outils/annale-parfaite.js`, `outils/verifier-annales.js`,
  `outils/chaine.js` ;
- l'annale de référence, copie figée pour les tests : `tests/donnees/annale-reference/levage-dechargement-sacs-linge.html`.
  Elle n'est plus publiée sur le site : Sébastien a supprimé toutes les annales le 30/11 ;
- un exercice produit récemment par le projet Claude, `medias/depots/pied-a-coulisse-et-micrometre.html` : variante
  « exercice avec cours », dont l'accueil est construit par script (rien ne s'affiche sans JavaScript).

Copie ensuite ce prompt dans `prompts/LOT-2.md`.

## Pourquoi ce lot

Aujourd'hui, un élève lit toutes les réponses d'une annale en deux clics, avant même d'avoir répondu :

- les correcteurs sont en clair dans le code : `window.__QCFG__` contient les valeurs attendues, les tolérances, les
  unités, les mots-clés et les références ;
- les corrections sont déjà dans la page : les blocs `.q-expl` (« Réponse attendue », démarche) sont présents,
  simplement masqués par `hidden`. Il en va de même pour les corrections des tracés.

Sébastien va produire des annales en volume. Il faut corriger le gabarit avant, sinon chaque annale produite devra être
refaite.

**Objectif.** Rien de lisible à l'inspection (F12, onglet Éléments, Ctrl+U, console, onglet Sources) avant que l'élève
ait validé la question en entraînement, ou remis sa copie en examen. L'expérience de l'élève et la notation doivent
rester strictement identiques.

Propose-moi d'abord un plan court, avec en particulier le choix d'encodage et l'inventaire de ce qui doit être caché.
Réalise-le ensuite étape par étape, tests à l'appui.

## Décisions prises avec Sébastien (ne pas rediscuter)

- Site statique, sans serveur ni clé d'API. La protection est donc un encodage, pas une sécurité absolue : la
  correction se fait dans le navigateur, et un élève qui sait programmer pourra toujours retrouver les réponses. Le but
  est qu'aucune réponse ne soit lisible à l'inspection. Écris cette limite telle quelle dans la documentation :
  « illisible à l'inspection, pas inviolable ».
- La protection se fait à la production, jamais par le site. Le site ne modifie jamais un fichier déposé. Le projet
  Claude continue d'écrire le fichier « en clair » (structure actuelle du gabarit), puis le fait passer, en dernière
  étape, dans un outil de protection versé dans `production/`.
- `production/` est la source unique. Le gabarit et ses outils évoluent ici, testés ; Sébastien recharge ensuite les
  fichiers dans le projet Claude.
- Hors de ce lot :
  - l'amélioration des tracés (lot 2b, après retours de classe) ;
  - les filtres de l'index des annales (déplacés au lot 3).

## À livrer

### 1. Inventaire de ce qui doit être caché

Établis cet inventaire à partir du gabarit et de l'annale de référence, et reporte-le dans la note de livraison. Il
couvre tout ce qui révèle une réponse et n'est montré qu'après validation ou remise :

- pour chaque question :
  - la partie « réponse » du correcteur : valeur, tolérances, unités acceptées, mots-clés attendus et interdits,
    références, ensembles, oui/non, Chasles…
  - `.q-expected`, `.q-why` et les messages d'unité ;
- les groupes FAST ;
- pour les tracés :
  - le dessin de correction (`DECOR`, superposition) ;
  - l'image de correction imprimée ;
  - la grille d'auto-évaluation, si elle révèle la réponse ;
- tout autre élément de même nature que tu trouves.

Ce qui ne révèle rien reste en clair : libellés, parties, barème, dépendances, fonds de tracé.

### 2. Gabarit v2 (`production/gabarit-exercice-interactif.html`)

- Correcteurs et corrections dans une charge encodée. Le moteur les y lit, et ne décode que :
  - la question validée, en entraînement ;
  - l'ensemble des questions, à la remise de la copie, en examen.

  Aucun objet global ne contient de données décodées. La fonction de décodage reste privée au moteur. L'algorithme est
  sans dépendance : XOR avec une clé propre au fichier et base64, ou AES-GCM de WebCrypto si l'asynchrone ne complique
  rien. Choisis le plus simple qui tienne, et explique ton choix.
- Fichier en clair accepté. Le moteur v2 accepte aussi un fichier non protégé, pour le travail du projet Claude et les
  tests. La publication d'un tel fichier est signalée par le site (§ 4).
- Impression : avant la remise, aucune correction n'est imprimée (règle actuelle) ; après, le résultat est identique
  à la v1.
- Fiche intégrée : emplacement prévu dans le `<head>`, au format de `production/FICHE-INTEGREE.md`.
- Ligne de crédit : un emplacement prévu en bas de l'accueil du fichier, avec les classes existantes.
- Champs de formulaire :
  - chaque champ a un `id` ou un `name`, y compris les cases « Superposer la correction » et la grille
    d'auto-évaluation ;
  - zéro erreur et zéro avertissement dans la console, sur le gabarit d'exemple comme sur l'annale de référence.
    L'annale de référence en compte 14 aujourd'hui.
- Résultats, sans réseau ni stockage :
  - événement `industrie-education:resultat`, envoyé sur `window` ;
  - contenu : `{ id, mode, question, note_sur_20, parties: [{num, points, obtenus}], duree_s, termine }` ;
  - envoyé à chaque validation en entraînement, et à la remise en examen ;
  - également transmis par `postMessage` à la fenêtre parente si le fichier est affiché dans un cadre ;
  - aucune donnée personnelle.
- Accueil statique : le `h1`, la présentation et les cartes des deux modes sont écrits dans le HTML, visibles sans
  JavaScript. Aucun accueil construit par script. Cela vaut aussi pour la variante « exercice avec cours » (cours,
  onglets DP et DT) : intègre-la au gabarit v2 si les instructions du projet la prévoient, sinon signale-la dans la
  note.
- Version : commentaire d'en-tête « gabarit v2 » avec la date. Les règles « NE PAS MODIFIER » pour le projet Claude
  sont conservées.

### 3. Outil de protection : `production/proteger.py`

- Python 3, bibliothèque standard seulement. Utilisation : `python3 proteger.py brut.html final.html`, et une option
  `--verifier` qui dit si un fichier est protégé.
- Entrée : un fichier en clair, bâti sur le gabarit v1 ou v2. Sortie : un fichier v2 protégé.
  - Si le moteur reconnu est celui de la v1, l'outil le remplace par le moteur v2, pris dans
    `production/gabarit-exercice-interactif.html` (source unique). Les annales déjà produites peuvent ainsi être mises
    à niveau.
  - Si le moteur n'est pas reconnu (modifié à la main), l'outil refuse, avec un message clair.
- Option `--fiche <fichier.json>` : ajoute ou remplace la fiche intégrée à partir d'une fiche du site, pour la mise à
  niveau.
- Idempotent : un fichier déjà protégé est signalé et laissé tel quel.
- La sortie passe `outils/annale.py` : 5 Mo au plus, aucune ressource extérieure, ancres valides.
- L'outil affiche un compte rendu court : questions et tracés protégés, taille avant et après.

### 4. Contrôles du site

- Contrôle 20/20 : `outils/annale-parfaite.js` et `outils/verifier-annales.js` savent vérifier un fichier v1 (en
  clair) et un fichier v2 (protégé). Pour la v2, ils décodent la charge avec la même spécification, côté Node, sans
  exiger de variable globale dans la page.
- Réponses lisibles : `outils/annale.py` et l'import signalent un fichier déposé (annale ou exercice) dont les réponses
  sont lisibles à l'inspection, par l'avertissement « Réponses lisibles à l'inspection : passez le fichier dans
  production/proteger.py ». Pour l'instant, c'est un avertissement dans « À corriger », qui ne retient pas la fiche.
  Note dans TRAME que cette règle pourra devenir bloquante.
- Accueil vide sans JavaScript : l'import signale aussi un fichier déposé dont l'accueil ne montre aucun `h1` sans
  JavaScript (« Accueil construit par script : régénérez le fichier sur le gabarit v2 »). C'est un avertissement, qui
  ne retient pas la fiche ; l'enveloppe affiche déjà l'avis « sans JavaScript ».
- Événements Umami : l'enveloppe (`commun.js`) s'appuie sur l'événement `industrie-education:resultat` quand il
  existe, et garde la détection actuelle par les libellés de boutons pour les fichiers v1. Les noms d'événements Umami
  ne changent pas.

### 5. Mise à niveau de l'annale de référence

- Produis la version protégée de la copie de référence, avec sa fiche intégrée :
  `tests/donnees/annale-reference/levage-dechargement-sacs-linge-v2.html`. La version en clair reste à côté, pour les
  tests d'équivalence.
- Aucune annale n'est publiée sur le site. N'en dépose aucune dans `medias/import/`, et ne crée aucune fiche dans
  `annales/`.

### 6. Instructions du projet Claude (source unique)

- `production/INSTRUCTIONS-PROJET.md` passe en v2. Méthode :
  1. produire le fichier en clair sur le gabarit v2, avec la fiche intégrée et la ligne de crédit ;
  2. tester (20/20, aucune erreur ni aucun avertissement dans la console) ;
  3. lancer `python3 proteger.py` ;
  4. relancer le 20/20 sur le fichier protégé ;
  5. livrer le fichier protégé, et garder le fichier en clair et le script de génération pour les corrections
     ultérieures.

  La limite (« illisible, pas inviolable ») y figure.
- `production/PROMPT-ANNALES-EDUSCOL.md`, bloc A : renvoie à `FICHE-INTEGREE.md` (joint au projet) comme référence du
  bloc, au lieu d'en recopier le format. Ajoute le champ `collection` pour les exercices.
- `production/LISEZ-MOI.md` : la liste exacte des fichiers à charger dans le projet Claude, avec leur rôle, et les
  étapes pour Sébastien, en 5 lignes au plus :
  - champ « Instructions » : `INSTRUCTIONS-PROJET.md` et le bloc A ;
  - connaissances : le gabarit v2, `proteger.py`, `FICHE-INTEGREE.md`.
- TRAME :
  - § 7 : lot 2 livré, ligne « 2b tracés », filtres de l'index au lot 3 ;
  - § 11 : protection, mise à niveau, avertissement « réponses lisibles ».

### 7. Note de livraison du lot 2

Rubriques habituelles (fait, testé, écarts), plus :

- l'inventaire du § 1 ;
- le choix d'encodage ;
- la taille de l'annale de référence avant et après ;
- une recette pour Sébastien.

La recette comprend au minimum :

1. Recharger les fichiers dans le projet Claude (selon `LISEZ-MOI.md`).
2. Télécharger depuis la pull request la version protégée de l'annale de référence
   (`tests/donnees/annale-reference/levage-dechargement-sacs-linge-v2.html`, bouton « Download raw file »), puis
   l'ouvrir dans le navigateur. Avec F12 et Ctrl+U, chercher une réponse connue (une valeur, un mot-clé, une phrase de
   démarche) avant toute validation : rien ne doit apparaître. Valider la question : la correction s'affiche. Mode
   examen : rien avant la remise, tout après.
3. Produire un exercice court avec le projet Claude v2, le déposer par « Dépôt rapide » : fiche créée seule, aucun
   avertissement « réponses lisibles » ni « accueil construit par script ». Sans JavaScript, la page montre le titre
   et la présentation de l'exercice.

## Tests à ajouter ou adapter

- Inspection. Sur le gabarit d'exemple protégé et sur l'annale de référence protégée, relève dans la version en clair
  les « textes secrets » de chaque question : valeurs attendues (avec virgule et avec point), mots-clés, références,
  textes de `.q-expected` et fragments de `.q-why` d'au moins 12 caractères. Aucun ne doit apparaître :
  - dans le texte brut du fichier ;
  - dans `document.documentElement.outerHTML` au chargement, puis après saisie sans validation ;
  - dans la sérialisation des propriétés énumérables de `window`.

  Après validation de Q1 en entraînement, seuls les textes de Q1 apparaissent. En examen, aucun avant la remise, tous
  après.
- Équivalence v1 et v2 sur l'annale de référence. Pour chaque question, essayer quatre réponses : la bonne, une fausse,
  la bonne valeur sans unité, la bonne valeur avec une mauvaise unité. Statut, points et message doivent être
  identiques entre v1 et v2. Les tracés donnent les mêmes points, la note globale est identique dans les deux modes.
- 20/20 : sur le fichier v1 et sur le fichier v2.
- Console : zéro erreur et zéro avertissement. Chaque `input`, `select` et `textarea` a un `id` ou un `name`.
- Impression avant la remise (média `print`) : aucune correction visible.
- `proteger.py` :
  - moteur v1 remplacé ;
  - moteur inconnu refusé ;
  - idempotence ;
  - option `--fiche` ;
  - sortie acceptée par `outils/annale.py`.
- Import : avertissement « réponses lisibles » pour un fichier en clair ; aucun avertissement pour un fichier protégé.
  Un fichier protégé déposé comme nouvelle version d'une annale publiée (dépôt factice) est rangé en nouvelle version à
  relire ; l'ancienne reste publiée.
- Accueil statique : gabarit v2 et annale de référence v2, sans JavaScript : un `h1` visible, la présentation et les
  deux cartes de mode visibles.
- Import : avertissement « accueil construit par script » pour `pied-a-coulisse-et-micrometre.html` (copié dans un
  dépôt factice), aucun pour un fichier v2.
- Événement `industrie-education:resultat` : contenu attendu en entraînement et en examen, aucune requête réseau.
- Tous les tests existants restent verts. Aucun ne dépend d'un choix éditorial modifiable dans `/admin/` : les nouveaux
  tests travaillent sur `tests/donnees/` et des dépôts factices, jamais sur `medias/depots/` ni `annales/`.

## Hors périmètre

- L'amélioration des tracés (lot 2b).
- Les filtres de l'index des annales (lot 3).
- Toute correction côté serveur, tout appel réseau, tout stockage dans le navigateur.
- La reprise des 37 dépôts et le référencement (lot 1).
- Toute modification de la page du site autour d'une annale, sauf le branchement des événements.
- Toute nouvelle dépendance non justifiée dans la note.

## Fin de session

Tests verts (`npm test`), note de livraison à jour, pull request ouverte. Ensuite, arrête-toi.
