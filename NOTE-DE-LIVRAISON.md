# Note de livraison — lot 2 : gabarit v2, réponses illisibles avant validation, fiche intégrée, résultats

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`7310250`, après le lot 1g, PR n° 11, et son correctif,
PR n° 12). Pull request du lot : n° 13. Prompt : `prompts/LOT-2.md`. `npm test` (suite complète) : **426 tests, tous verts** (259 « publication »,
167 « code », 2 min 55 s, sans réseau). **Aucune nouvelle dépendance** : `production/proteger.py` n'utilise que la
bibliothèque standard de Python, `outils/charge-annale.js` que Node.

Aucune annale n'est publiée : rien n'a été déposé dans `medias/import/`, aucune fiche créée dans `annales/`. Les
nouveaux tests travaillent sur `tests/donnees/` et des dépôts factices, jamais sur `medias/depots/` ni `annales/`.

## Inventaire de ce qui doit être caché (§ 1)

Établi sur le gabarit et sur l'annale de référence (32 questions, 1 groupe FAST de 7 cases, 4 tracés dont 2 avec un
dessin de correction). Chaque élément caché va dans la charge encodée, sous un identifiant propre, et n'est décodé
qu'au moment indiqué.

| Élément | Où il était (v1) | Ce qu'il révèle | v2 : identifiant dans la charge, décodé quand |
|---|---|---|---|
| Correcteur de chaque question (`grader` : valeur, `absTol`, `relTol`, `abs`, unité, variantes ; mots-clés `any`, `all`, `none`, `forbid` ; `equals`, `contains`, `rejectContains`, `rejectRaw` ; ensemble `intset` ; oui/non ; solides de Chasles) | `window.__QCFG__`, en clair | la réponse attendue, ses tolérances et ses unités | `q:<id>` ; à la validation de la question (entraînement), à la remise (examen) |
| Bloc `.q-expl` de chaque question : `.q-expected` (« Réponse attendue »), `.q-why` (démarche), message d'unité, images | dans la page, masqué par `hidden` | la réponse et la démarche | `q:<id>` (HTML), inséré au même moment |
| Groupe FAST : correcteurs de ses cases et bloc de correction | `__QCFG__` et la page | la fonction de chaque case | `f:<id du groupe>` ; à la validation du groupe, à la remise |
| Tracé : bloc de correction | la page, masqué | la solution graphique | `s:<id du tracé>` ; au dévoilement de la correction (tracé validé et questions de `deps` validées), à la remise |
| Tracé : libellés de la grille d'auto-évaluation | la page et `__SKCFG__[…].criteria` | ce que le tracé doit montrer (« forces horizontales, normales au contact ») | `s:<id>` ; critères retirés de `__SKCFG__` |
| Tracé : dessin de correction superposé (`DECOR[fond].correction`) | code du moteur, en clair | la solution graphique | `d:<fond>` (code de la fonction) ; au dévoilement |
| Tracé : image de correction imprimée | générée au chargement | la solution graphique | générée au dévoilement seulement |
| Autre élément trouvé : commentaires HTML du corps de la page | dans le fichier | notes de production, parfois des réponses | supprimés |

Restent en clair, parce qu'ils ne révèlent rien : énoncés, consignes, libellés, parties et durées (`__PARTS__`),
barème (`pts`), dépendances (`deps`), fonds de tracé et leurs annotations (`DECOR[…].decorate`), `pxPerCm`.

## Choix d'encodage

**XOR avec un flux pseudo-aléatoire, puis base64, décodage synchrone.** Pour chaque élément, le JSON (UTF-8) est
combiné par XOR à un flux mulberry32 amorcé par FNV-1a 32 bits de « clé:identifiant » (`q:Q1_1`, `s:sk_q3_1`…), puis
écrit en base64. La clé (16 octets aléatoires, en hexadécimal) est propre au fichier et tirée à chaque protection. La
charge est un bloc inerte `<script type="application/json" id="charge-industrie-education">{"v":2,"k":…,"q":{…},
"f":{…},"s":{…},"d":{…}}</script>`. Même spécification dans le moteur du gabarit, dans `production/proteger.py` et
dans `outils/charge-annale.js` (contrôle 20/20 côté Node).

Pourquoi pas AES-GCM : WebCrypto est asynchrone. Il aurait fallu rendre asynchrones la validation, la notation, la
remise, le récapitulatif et l'impression (qui lit les corrections au moment de `window.print()`), avec des risques
d'ordre et de double clic, pour une sécurité qui reste nulle face à un programme (la clé est dans le fichier). Le XOR
par élément suffit à l'objectif : rien de lisible à l'inspection. Le flux propre à chaque élément évite qu'un
élément décodé aide à lire les autres. **Limite, écrite telle quelle dans la documentation : « illisible à
l'inspection, pas inviolable ».**

La fonction de décodage est privée au moteur (fermeture). Aucun objet global ne contient de données décodées : les
correcteurs décodés restent dans une table interne, les corrections sont insérées dans la page au moment du
dévoilement seulement.

**Taille de l'annale de référence** : 1 856 440 octets (1,77 Mo) en clair, v1 ; **1 943 286 octets (1,85 Mo)**
protégée, v2, avec sa fiche intégrée (+ 4,7 %). Gabarit d'exemple : 119 238 → 119 376 octets.

## Fait

### 1. Gabarit v2 (`production/gabarit-exercice-interactif.html`)

- Commentaire d'en-tête « GABARIT v2 (29/11/2026) », étapes à suivre (dont la protection en dernière étape) et règles
  « NE PAS MODIFIER » conservées ; `<html data-gabarit="2">` posé par le moteur.
- Charge encodée lue par le moteur (`dechiffrer`, `questionSecrete`, `groupeSecret`, `poserCorrection`,
  `Sketch.devoiler`) : décodage de la question validée (entraînement), de tout à la remise (examen). Un fichier en
  clair reste accepté (travail du projet Claude, tests).
- Impression : avant la remise, aucune correction (« Copie non corrigée ») ; après, identique à la v1 (testé).
- Fiche intégrée : bloc `fiche-industrie-education` juste avant `</head>` (format de `FICHE-INTEGREE.md`), aux
  champs vides à remplir : oublié, il ne donne ni identifiant d'exemple commun à tous les fichiers (qui en ferait des
  « nouvelles versions » les uns des autres), ni titre d'exemple ; le site déduit ce qui est vide.
- Ligne de crédit : paragraphe `.home-note.small.home-credit` en bas de l'accueil (classes existantes).
- Accueil statique : `h1`, présentation et les deux cartes de mode écrits dans le HTML (`#home`), visibles sans
  JavaScript.
- Champs : chaque `input`, `select` et `textarea` a un `id` ou un `name` (`nommerChamps` nomme les cases FAST, les
  critères d'auto-évaluation et les cases « Superposer la correction ») ; console sans erreur ni avertissement.
- Résultats : `envoyerResultat` émet `industrie-education:resultat` sur `window` (`{ id, mode, question, note_sur_20,
  parties: [{num, points, obtenus}], duree_s, termine }`) à chaque validation en entraînement et à la remise en
  examen, et le transmet par `postMessage` au parent s'il est dans un cadre. Ni réseau, ni stockage, ni donnée
  personnelle.

### 2. Outil de protection (`production/proteger.py`)

`python3 proteger.py brut.html final.html` ; `--verifier fichier.html` (code 0 si protégé, 1 sinon) ; `--fiche
fiche.json` (ajoute ou remplace la fiche intégrée à partir d'une fiche du site) ; `--gabarit` (autre gabarit v2).
Moteur reconnu à son empreinte (Grading et moteur applicatif, hors parties propres au sujet) : v1 remplacé par le
moteur et le style du gabarit v2 (contenu, `DECOR`, `DR_NAMES`, `CONSEIL_MIN` gardés) ; moteur inconnu refusé avec un
message qui dit quoi faire, rien n'est écrit. Idempotent : un fichier déjà protégé est signalé et recopié tel quel
(seule la fiche intégrée peut changer). Sortie contrôlée par `outils/annale.py`. Compte rendu, par exemple :

```
Fichier protégé : …/levage-dechargement-sacs-linge.html → …/levage-dechargement-sacs-linge-v2.html
  - moteur v1 remplacé par le moteur v2 du gabarit
  - fiche intégrée tirée de …/levage-dechargement-sacs-linge.json
  - 32 questions, 1 groupe(s) FAST (7 cases), 4 tracé(s) protégés, dont 2 dessin(s) de correction
  - taille : 1,77 Mo → 1,85 Mo
  - contrôle du site (outils/annale.py) : aucun problème
  Réponses illisibles à l'inspection, pas inviolables. Relancez le contrôle 20/20 sur ce fichier.
```

### 3. Contrôles du site

- **20/20** : `outils/charge-annale.js` (nouveau) lit la configuration d'un fichier v1 ou v2 (décodage de la charge
  côté Node, même spécification, sans variable globale dans la page) ; `outils/annale-parfaite.js` et
  `outils/verifier-annales.js` s'en servent.
- **« Réponses lisibles à l'inspection : passez le fichier dans production/proteger.py »** : `outils/annale.py`
  (fichier ou fiche), l'import (résumé) et la construction (« À corriger » : brouillons, fiches « à compléter »,
  nouvelles versions), pour un fichier déposé, annale ou exercice. Jamais bloquant. Règle : configuration du gabarit
  sans charge encodée, correcteurs encore dans `__QCFG__` ou correction écrite dans la page (même règle que
  `--verifier`).
- **« Accueil construit par script : régénérez le fichier sur le gabarit v2 »** : aucun `h1` écrit dans l'accueil
  (`#home`) du fichier, ou nulle part sans `#home`. Mêmes endroits, jamais bloquant.
- **Import** : un objet de la fiche intégrée dont tous les champs sont vides (la `source` du bloc du gabarit laissé
  tel quel) compte comme absent ; la source vient alors du formulaire ou des Réglages (`vide()` dans
  `outils/importer.py`).
- **Mesure d'audience** (`statique/commun.js`) : pour un fichier v2, la copie corrigée est comptée sur l'événement de
  la remise (mode examen, `question` nulle), et non plus sur le clic, qui n'ouvre que la confirmation ; pour un
  fichier v1, détection par libellé inchangée. Noms d'événements Umami inchangés.

### 4. Annale de référence protégée

`tests/donnees/annale-reference/levage-dechargement-sacs-linge-v2.html`, produite par `proteger.py --fiche` à partir
de la copie en clair et de sa fiche figée `levage-dechargement-sacs-linge.json` (copie de la fiche publiée jusqu'au
30/11, dans `tests/donnees/`). La version en clair reste à côté. L'exercice `pied-a-coulisse-et-micrometre.html` est
copié dans `tests/donnees/exercice-cours/` pour les tests d'avertissement.

### 5. Documentation

- `production/INSTRUCTIONS-PROJET.md` en v2 : accueil écrit dans le HTML, ligne de crédit, fiche intégrée, `id` ou
  `name` de chaque champ, résultats, impression, méthode en 5 étapes (fichier en clair, tests, `proteger.py`, 20/20
  sur le fichier protégé, livraison du fichier protégé avec le fichier en clair et le script), limite écrite telle
  quelle, points de vigilance complétés.
- `production/PROMPT-ANNALES-EDUSCOL.md`, bloc A : `FICHE-INTEGREE.md` (joint au projet) comme référence du bloc ;
  champ `collection` (et `niveau`) pour les exercices ; fichier protégé livré avec le fichier en clair ; tests avant
  et après protection.
- `production/LISEZ-MOI.md` : liste exacte des fichiers à charger, avec leur rôle et leur place ; étapes en 4 lignes.
- `production/FICHE-INTEGREE.md` : bloc d'exemple du gabarit v2, `--fiche`, avertissements du lot 2.
- `TRAME.md` : § 4 (fichiers de `production/`, `charge-annale.js`), § 7 (lot 2 livré, ligne « 2b Tracés », filtres de
  l'index au lot 3), § 11 (protection, mise à niveau, avertissements et règle qui pourra devenir bloquante,
  résultats).
- `GUIDE-BACK-OFFICE.md` (les deux avertissements et quoi faire) et `README.md` (commande, fichiers).

## Tests

Nouveaux fichiers, suite « code » (`tests/suites.js`) :

- `tests/protection.spec.js` (26 tests) :
  - **inspection**, sur le gabarit d'exemple protégé et sur l'annale de référence protégée : les « textes secrets »
    relevés dans la version en clair (valeurs attendues avec virgule et avec point, mots-clés, références, textes de
    `.q-expected`, fragments de `.q-why` et des grilles d'au moins 12 caractères ; 37 groupes, 236 textes et 42
    valeurs de correcteurs pour l'annale) n'apparaissent ni dans le texte brut, ni dans `outerHTML` (au chargement,
    puis après saisie sans validation), ni dans la sérialisation des propriétés de `window` ; après validation de Q1
    en entraînement, seuls ceux de Q1 ; en examen, aucun avant la remise, tous après ;
  - **équivalence v1 / v2** : quatre réponses par question (bonne, fausse, bonne valeur sans unité, avec une
    mauvaise unité), dans les deux modes : statut, points et message identiques, tracés aux mêmes points, note
    globale identique ;
  - **20/20** sur la référence v1, la référence v2, le gabarit et le gabarit protégé ;
  - **console** : zéro erreur, zéro avertissement et zéro problème signalé par Chromium (panneau « Issues ») ;
    chaque champ a un `id` ou un `name` ;
  - **impression** avant la remise (média `print`) : aucune correction visible ; après la remise : copie identique
    entre v1 et v2 ;
  - **accueil statique** sans JavaScript : `h1`, présentation et deux cartes de mode visibles (gabarit, gabarit
    protégé, référence v2) ;
  - **événement** `industrie-education:resultat` : contenu en entraînement et en examen, transmission au parent dans
    un cadre, aucune requête réseau.
- `tests/proteger.spec.js` (5 tests) : empreintes à jour, mise à niveau v1 (compte rendu, `annale.py`,
  `--verifier`), moteur inconnu refusé, idempotence, `--fiche`.

Tests ajoutés à des fichiers existants :

- `tests/import.spec.js` (« code ») : avertissement « réponses lisibles » pour le gabarit en clair, aucun pour un
  fichier protégé ; « accueil construit par script » pour `pied-a-coulisse-et-micrometre.html` (copié dans un dépôt
  factice), aucun pour un fichier v2 ; les deux rangés dans « À corriger » sans rien retenir ; la référence v2 déposée
  comme nouvelle version de la référence v1 publiée (dépôt factice) : rangée à relire, l'ancienne reste en ligne.
- `tests/mesure.spec.js` (« publication », site d'essai) : avec la référence v2, copie corrigée comptée une seule
  fois, à la remise ; une validation en entraînement n'en compte aucune.

## Testé

- `npm test` : **426 tests verts** (34 de plus qu'au correctif du lot 1g : 26 + 5 nouveaux, 3 ajoutés), chaîne comprise.
- Gabarit protégé et référence v2 ouverts tels quels dans Chromium : 20/20 dans les deux modes, console vide, aucun
  champ sans `id` ni `name` (la référence v1 en a 21), 37 événements en entraînement et 5 en examen pour la référence.
- `outils/annale.py` sur les fichiers déposés réels (`medias/depots/`, lecture seule) : « réponses lisibles » pour les
  cinq ; « accueil construit par script » pour `pied-a-coulisse-et-micrometre.html` et `ajustements.html`.
  `proteger.py` refuse ces trois exercices (moteur modifié, écart n° 1).

## Recette à faire par Sébastien

1. **Recharger le projet Claude** selon `production/LISEZ-MOI.md` : champ « Instructions » = `INSTRUCTIONS-PROJET.md`
   puis le bloc A ; connaissances = `gabarit-exercice-interactif.html`, `proteger.py`, `FICHE-INTEGREE.md` (en
   remplaçant les anciennes versions).
2. **Vérifier la protection** : dans la pull request, ouvrir
   `tests/donnees/annale-reference/levage-dechargement-sacs-linge-v2.html`, bouton « Download raw file », puis ouvrir
   le fichier dans le navigateur. Avec F12 (onglet Éléments, puis Ctrl+F) et Ctrl+U, chercher une réponse connue
   avant toute validation : une valeur (« 84,80 », la masse à lever, ou « 831,89 »), un morceau de démarche (« λ·L ») ou de réponse rédigée (« frein convient ») :
   rien ne doit apparaître. Mode entraînement : valider la question, la correction s'affiche. Mode examen : rien
   avant la remise, tout après « J'ai fini, je fais corriger ma copie » puis « Confirmer ».
3. **Produire un exercice court** avec le projet Claude rechargé, puis le déposer par « Dépôt rapide » sans rien
   saisir : la fiche se crée seule, sans avertissement « réponses lisibles » ni « accueil construit par script » dans
   le résumé et le bandeau. Sans JavaScript (paramètres du navigateur), la page de l'exercice montre son titre et sa
   présentation.

## À faire par Sébastien

1. **Recette** ci-dessus.
2. **Exercices déjà en ligne** : après la fusion, le bandeau liste « réponses lisibles » pour « Pied à coulisse et
   micromètre » et « Réseaux informatiques » (et « accueil construit par script » pour le premier), et le brouillon
   « Ajustements ». Leur moteur a été modifié à la main : `proteger.py` les refuse. Les faire régénérer sur le gabarit
   v2 dans le projet Claude, puis les redéposer (nouvelle version à relire). Rien n'est bloqué en attendant.
3. **Annales à venir** : les produire avec le projet rechargé (fichier protégé). Pour remettre en ligne l'annale de
   référence, `python3 production/proteger.py ancien.html nouveau.html --fiche fiche.json` (TRAME § 11), ou
   directement la version de `tests/donnees/annale-reference/…-v2.html`, déposée par « Dépôt rapide ».
4. **Trancher** les écarts ci-dessous, en particulier le n° 1 (variante « exercice avec cours ») et le moment où
   « réponses lisibles » deviendra bloquant (TRAME § 11).

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

1. **Variante « exercice avec cours » non intégrée** : les instructions du projet ne la prévoient pas (aucune mention
   d'un cours ni d'onglets DP et DT dans `INSTRUCTIONS-PROJET.md`), donc, comme le demande le prompt, elle est
   seulement signalée. Les fichiers de cette variante (`pied-a-coulisse-et-micrometre.html`, `ajustements.html`) et
   `reseaux-informatiques-…html` ont un moteur modifié : `proteger.py` les refuse (« moteur non reconnu »). **À
   décider** : ajouter la variante au gabarit v2 (cours, onglets, accueil statique) dans un lot dédié, ou produire ces
   exercices sur le gabarit standard.
2. **Console de l'annale de référence v1 : 21 problèmes, et non 14** : mesurés dans Chromium complet (panneau
   « Issues », « champ de formulaire sans id ni name ») ; le navigateur sans interface des tests n'en signale aucun,
   d'où le test sur Chromium complet (s'il manquait, le test le note et vérifie les champs lui-même). v2 : 0.
3. **Impression en entraînement** : seules les corrections des questions validées s'impriment ; la v1 imprimait aussi
   celles des questions non validées. Les imprimer obligerait à décoder ce que l'élève n'a pas validé. Examen : avant
   la remise, aucune correction (inchangé) ; après, copie identique à la v1 (testé). `INSTRUCTIONS-PROJET.md` est
   mis à jour en conséquence.
4. **Image de correction d'un tracé** : générée au dévoilement de la correction, et non plus au chargement (elle
   révélait la solution) ; imprimée ensuite comme en v1.
5. **Événement de résultats** : envoyé aussi à la validation d'une auto-évaluation de tracé (elle attribue des
   points), en entraînement et en examen après la remise. `note_sur_20` est la note globale pondérée du
   récapitulatif (non-validés comptés zéro), pas la note provisoire du bandeau. `id` : celui de la fiche intégrée,
   sinon le nom du fichier, sinon le titre.
6. **Mesure d'audience** : pour un fichier v2, la copie corrigée est comptée à la remise confirmée ; pour un fichier
   v1, toujours au premier clic sur « J'ai fini… ». Les chiffres des deux versions ne sont donc pas tout à fait
   comparables.
7. **Ce qui reste exposé sans rien révéler** : `window.__QCFG__` (libellés, parties, points), `window.__SKCFG__`
   (fond, dépendances, libellé, partie, points ; critères retirés), `window.__app__` (état de la copie : réponses
   saisies et scores après validation). Gardés pour ne pas changer le moteur au-delà du nécessaire.
8. **Dessin de correction reconstruit par `new Function`** au dévoilement (son code est dans la charge) : incompatible
   avec une politique de sécurité qui interdirait `eval` ; le site n'en a pas.
9. **Commentaires HTML du corps supprimés** par `proteger.py` (ils peuvent contenir des notes de production ou des
   réponses) : le fichier protégé n'est pas une copie exacte du fichier en clair, hors charge.
10. **Ligne de crédit non ajoutée à la mise à niveau d'un fichier v1** : son texte dépend de la source ; la page du
    site affiche déjà sa propre ligne de crédit à partir de la fiche. La référence v2 n'en a donc pas dans son
    accueil.
11. **Détection « accueil construit par script »** : aucun `h1` écrit dans `#home` (scripts, `<template>` et
    `<noscript>` ignorés), ou aucun `h1` dans tout le fichier s'il n'a pas de `#home`. Un fichier non bâti sur le
    gabarit, sans `h1`, est donc signalé aussi.
12. **Test de mesure d'audience dans la suite « publication »** : comme les autres tests de `tests/mesure.spec.js`, il
    porte sur un site d'essai (correctif du lot 1g) et ne dépend d'aucun contenu réel.
13. **Ajouts non demandés** : option `--gabarit` de `proteger.py` (tests, gabarit d'un autre dossier) ; bloc de fiche
    intégrée du gabarit aux champs vides, et règle d'import « un objet aux champs vides compte comme absent » (sinon
    la `source` vide du bloc masquait celle des Réglages) ; correction proposée dans « À corriger » qui renvoie à la
    régénération quand `proteger.py` refuse un moteur modifié.

---

# Annexe A : écarts du correctif du lot 1g encore ouverts

Ceux de la note du correctif (PR n° 12).

1. **CLAUDE.md, « Les pages s'affichent sans JavaScript »** : pour un fichier autonome, seule l'enveloppe est garantie
   (avis « sans JavaScript »). Le gabarit des exercices avec cours construit l'accueil par script. **Lot 2** : le
   gabarit v2 a un accueil statique, et l'import signale « accueil construit par script » ; reste à régénérer les
   fichiers concernés (écart n° 1 du lot 2).
2. **Tests encore liés au contenu réel** dans la suite « publication » : `contenu.spec.js` (collections
   `demo-leviers`, `demo-binaire`), `repris.spec.js`, `projeter.spec.js`, `requetes.spec.js` et `mobile.spec.js`
   (`statique/cadre-velo`). Supprimer ces contenus de démonstration depuis le back-office bloquerait la publication.
   À traiter dans un lot dédié, avec la règle « la suite publication passe sur un dépôt sans contenu ».

---

# Annexe B : écarts du lot 1g encore ouverts

Ceux de la note du lot 1g (PR n° 11), toujours ouverts.

1. **Conflits d'adresse toujours bloquants** : identifiant en double, réservé ou différent du nom de la fiche, et
   fiche illisible, retiennent encore la fiche (deux pages ne peuvent pas partager une adresse). Le prompt ne nommait
   que deux cas ; l'import, lui, ne produit jamais ces conflits (identifiants uniques). **À valider.**
2. **Annale sans source complète : aucune ligne de crédit** (plutôt qu'une ligne partielle) ; TRAME disait la ligne
   « toujours affichée ». Pour un sujet d'éduscol, c'est une attribution manquante tant que la source n'est pas
   régularisée (décision du 29/11).
3. **Thème par défaut des Réglages : « systemes »** (Analyse des systèmes) : le prompt n'en proposait pas. Il sert
   quand aucun mot-clé n'est reconnu, et de classement provisoire d'une fiche sans thème. **À choisir.**
4. **Source d'un exercice** : rangée dans le champ caché `source` de la fiche de contenu (un objet), qui contenait
   jusqu'ici la provenance d'un contenu repris (un texte). Elle n'est pas affichée : les contenus n'ont pas de ligne de
   crédit. **À valider.**
5. **Nouvelle version seulement par identifiant explicite** : sans `id` dans la fiche intégrée, un fichier au même titre
   crée une nouvelle fiche suffixée (`-2`), comme le demande le prompt (« doublon suffixé »). Pour remplacer un fichier
   en ligne, le projet Claude écrit l'`id` de la fiche.
6. **« Déjà relus » pour un exercice hors gabarit interactif** : pas de 20/20 possible, il passe en « Relu » sur ses
   seuls contrôles techniques. Une annale hors gabarit reste en brouillon (elle serait retenue par la chaîne). **À
   valider.**
7. **Collection créée par l'import** : thème et filières de son premier exercice ; elle n'a pas de page tant qu'aucun
   de ses contenus n'est publié (règle nouvelle, valable pour toute collection).
8. **Titre d'onglet d'un contenu natif** : « titre — collection » est raccourci d'un seul tenant (60 caractères) ; la
   collection peut donc disparaître de l'onglet d'un titre long.
9. **Ajouts non demandés** : `--reimporter` (migration reproductible et testée) ; champs Thème et Filières des contenus
   dans `/admin/` ; adresse du script Umami facultative ; pas de page pour une collection vide.
10. **Mots-clés de départ** : volontairement sans mots trop génériques (« système », « données », « structure »,
    « cadre »…), qui faisaient classer un sujet de levage en « Analyse des systèmes ». À enrichir par Sébastien.
11. **Notions d'un exercice de réseaux** : aucune n'est proposée, car le catalogue ne contient encore que des notions
    de mécanique.

---

# Annexe C : écarts du lot 1f encore ouverts

Ceux du lot 1f (NOTE de la PR n° 10), tous encore ouverts.

1. **`coherence.spec.js` dans la suite « code »** : absent de la liste « publication » du prompt. Il teste surtout
   des règles de construction sur des dépôts factices ; ses quelques vérifications du site réel (libellés de notions,
   thèmes « Bientôt », ligne de crédit de chaque annale) portent sur le rendu de ces règles. Elles ne tournent donc plus
   à chaque enregistrement de contenu. **À valider.**
2. **Dépôts factices sur les réglages et le catalogue figés** (`depotFactice`) : non demandé, mais même règle que le
   § 2 ; un changement de `site.json` ou du catalogue dans `/admin/` ne peut plus faire échouer un test de code.
3. **« Chaque fiche réelle s'ouvre dans Sveltia »** n'est plus vérifié dans le navigateur : la comparaison sans
   navigateur couvre les clés et le format, pas une valeur d'un type inattendu pour un widget (la construction contrôle
   les types des champs publiés). **À valider.**
4. **Base de comparaison** : le commit de la dernière exécution réussie de « Publier le site », lu par l'API (permission
   `actions: read`). L'API indisponible → suite complète (plus lent, jamais moins sûr).
5. **Poussée de code sur `main`** : la suite complète tourne deux fois (« Vérifier le code » et le garde-fou de
   « Publier le site »). C'est voulu par le prompt ; coût : quelques minutes d'Actions par modification de code.
6. **Tests instables de « Vérifier le code »** : listés dans le résumé de cette vérification, pas dans le bandeau (qui ne
   lit que « Publier le site »).
7. **Nom du test dans le bandeau** : tiré des annotations de GitHub (première ligne du message de Playwright, préfixée
   du projet, par exemple « [code] › bandeau.spec.js:191:3 › … ») ; GitHub en garde 10 par étape.
8. **Ordre du résumé** : « À corriger » reste en tête ; la ligne de la suite choisie et le rapport des tests (arrêt,
   instables) viennent après, dans l'ordre des étapes.
9. **Rapport des tests absent** (tests jamais lancés) : expliqué comme un échec de test seulement si l'étape de tests a
   tourné ; un échec plus tôt (construction) garde son propre message.
10. **`retries: 1` aussi pour la suite complète et pour « Vérifier le code »** (`CI` y est défini) : un test instable de
    code ne bloque pas non plus une publication de code ; il est signalé de la même manière.
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe E, n° 13), repris dans
    « Vérifier le code ».

# Annexe D : écarts du lot 1e encore ouverts

Ceux du lot 1e (NOTE de la PR n° 9). Le lot 1g en règle deux : le **n° 2** (présentation ou description de 20 à 300
caractères) n'est plus qu'un avertissement, et le **n° 1** (champ `collection`) a une valeur par défaut (la collection
des Réglages, créée si besoin). Le **n° 12** est encore atténué : plus aucun texte venu des données ne peut casser une
page (lot 1g), et un test en échec est expliqué (lot 1f).

1. **Champ `collection` ajouté au bloc de métadonnées** (exercices) : le format 1 ne dit pas où ranger un exercice ;
   sans collection connue, le fichier est refusé et signalé. **À valider.**
2. **Présentation (annale) ou description (contenu) : 20 caractères au moins**, présentation de 300 au plus :
   devenues des règles de contenu (fiche retenue), car le test de page « description de plus de 20 caractères »
   bloquait toute la publication. Le titre de 70 caractères au plus n'est exigé que dans /admin/. **À valider.**
3. **Crédit complet** = licence de la liste fermée, plus la référence pour une autorisation écrite ; la source et
   l'auteur sont affichés s'ils sont donnés, mais non exigés (comme l'ancien `CREDITS.json`). Le crédit perd le titre
   de l'œuvre, la date, l'usage et la case « décorative » de l'ancien registre (le texte alternatif vide la
   remplace) ; `/credits/` affiche les usages à la place du titre. **À valider.**
4. **Licence hors liste** : l'image n'est pas publiée, même case cochée (la case ne couvre que l'absence de crédit).
5. **Statut inconnu** (fichier modifié sur GitHub) : la fiche est traitée comme un brouillon et signalée.
6. **Liste des annales** : pas de mention « nouvelle version à relire » dans le résumé de la liste (Sveltia refuse un
   résumé qui cite un champ caché) ; la fiche, le bandeau et le résumé de publication la signalent.
7. **Bandeau** : fixé en haut de /admin/, il décale l'interface de Sveltia par une règle CSS sur une classe interne
   (`.sui.app-shell`). À revérifier à chaque mise à jour de Sveltia (le test « l'interface de Sveltia commence sous le
   bandeau » le surveille).
8. **Requêtes vers l'API de GitHub** : bandeau et téléchargement partagent la limite de 60 requêtes par heure et par
   adresse IP, sans jeton. Usage normal : quelques requêtes par heure.
9. **Exécutions en file d'attente** : GitHub ne garde qu'une exécution en attente ; les intermédiaires sont annulées
   (« cancelled »), sans perte, puisque chaque exécution construit la dernière version de `main`. Le bandeau les saute.
10. **Première publication du lot 1e** : la version en ligne n'a pas encore d'`etat.json` ; aucune fiche ne peut donc
    être marquée « retirée » cette fois-là.
11. **Annale de référence** : ses tests portent désormais sur une copie figée de sa fiche ; le fichier HTML reste celui
    du dépôt. Une nouvelle version validée qui changerait le gabarit (documents, tracés, impression) pourrait faire
    échouer ces tests : ce serait alors à traiter comme une évolution du gabarit (lot 2).
12. **Tests de page encore bloquants** : un contenu imprévu qui casserait une page malgré les contrôles (par exemple
    une fiche d'annale trop haute à 360 px avec un très grand nombre de notions) arrête la publication comme une
    erreur de code. Les cas connus (description, liens, ressources extérieures, 20/20, crédits) sont désormais des
    erreurs de contenu.
13. **Requêtes d'élèves** (`requetes`) : stockées dans les fiches et ajoutées au texte de recherche du catalogue ;
    `pistes_image` est seulement affiché dans /admin/.

# Annexe E : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe F (double construction dans l'Action) est résolu par le lot 1e.

1. **Titres et planche de l'accueil déplacés de la rubrique « Accueil » vers « Réglages du site »**.
   - Ils sont dans `site.json`, comme les réglages. Avec deux rubriques sur ce même fichier, Sveltia réécrivait, en
     enregistrant l'une, des valeurs vides gardées en mémoire de l'autre (essai).
   - Une seule rubrique par fichier évite ce risque, et un test le vérifie.
   - « Accueil » garde « à la une » et « à venir », comme le demande le prompt.
   - Autre solution possible : un fichier `catalogue/accueil.json` à part, qui change la structure des données.
   - **À valider.**
2. **Format des données aligné** (commit à part) :
   - les champs facultatifs vides disparaissent : `"image": {"fichier": null, "alt": ""}`,
     `"reference_autorisation": ""`, l'éditeur vide, `"contact": ""`, `"umami": ""` ;
   - des clés de `site.json` changent d'ordre ;
   - certaines listes passent sur plusieurs lignes.

   Aucune donnée réelle ne change ; la construction accepte un éditeur absent. **À valider.**
3. **Chemins des médias écrits avec une barre oblique initiale** (`/medias/depots/x.html`) : c'est imposé par
   Sveltia (`public_folder`). La construction accepte les deux formes ; les fiches existantes gardent la leur
   jusqu'au premier changement d'image ou de fichier.
4. **Nouveaux contenus** : créés dans leur collection, sous la forme `<id>/contenu.json`, avec leur fichier HTML
   dans `medias/depots/`. Les fiches « à plat » (`<collection>/<id>.json`) créées par Pages CMS restent acceptées
   par la construction mais n'apparaissent pas dans le back-office ; il n'en existe aucune.
5. **Messages de commit** : « Annale : … » (libellé au singulier) plutôt que « Annales : … » ; position dans la
   liste pour Notions, Thèmes et crédits (vérification n° 5).
6. **Base dans `preview_path`** (`industrie-education/`), comme `site_url` : à changer à la bascule du domaine ;
   un test le rappelle.
7. **Polices de jsDelivr et avatar GitHub** : exceptions restantes de `/admin/` (tableau des hôtes).
8. **Bandeau « Sveltia CMS is now available in English (US)! »** : il s'affiche seulement avec un navigateur réglé
   dans une autre langue que le français, et se ferme d'un clic (« Later ») ; son état est gardé par Sveltia dans
   IndexedDB.
9. **Stockage dans le navigateur** : sur `/admin/` seulement, Sveltia garde le jeton et ses préférences dans le
   navigateur (localStorage, IndexedDB). C'est une exception à « aucun stockage », documentée, pour un adulte seul.
10. **Fichier `sveltia-cms.js`** : il garde sa ligne `//# sourceMappingURL=…`, et les `.map` ne sont pas copiés.
    Seuls les outils de développement, s'ils sont ouverts, réclament ce fichier (erreur 404 sans effet).
11. **Mode « Travailler avec un dépôt local »** : Sveltia ne le propose que sur `localhost` ou `127.0.0.1`. Il sert
    aux tests et à un usage sur ordinateur avec une copie du dépôt ; il est absent en préproduction.
12. **« À la une »** : reste une liste d'identifiants (l'ordre d'affichage compte), et non une relation.
13. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20, voir le correctif du lot 1c) : inchangé.

# Annexe F : écarts du lot 1c encore ouverts

À trancher : **n° 1** annales sur les pages de filière et de thème ; **n° 2** bandeau des cartes tramé ; **n° 9**
`catalogue/a-venir.json` en objet `{labo, maquettes}` sans date ; **n° 11** titre « Crédits ».

Pour information :
- **Comptage et adresse** :
  - n° 3, bouton « Commencer » supprimé ;
  - n° 4, `annale-copie-corrigee` compté au premier clic ;
  - n° 5, propriété `page` ;
  - n° 6, adresse du catalogue réécrite après 800 ms ;
  - n° 7, poids de l'accueil estimé dans le résumé.
- **Règles et réglages** :
  - n° 8, règles ajoutées à la source ;
  - n° 10, champ facultatif vide masqué en production ;
  - n° 13, hôte d'envoi d'Umami Cloud à vérifier ;
  - n° 14, limites du plan gratuit d'Umami à vérifier ;
  - n° 15, double construction dans l'Action ;
  - n° 16, adresse du script Umami.

**N° 12**, notions en saisie libre : **résolu** par le lot 1d.

À faire depuis le lot 1c :
- confirmer l'annale existante (origine, source, statut `relu`, `afficher_origine`) ;
- remplir les mentions légales ;
- créer le compte Umami ;
- ajouter les premières images ;
- dans le projet Claude, `id` ou `name` des champs du gabarit et ligne de crédit dans le fichier ;
- autorisation de la DGESCO (TRAME § 13).

# Annexe G : écarts du lot 1b encore ouverts

- **n° 2 `catalogue/a-la-une.json`** en `{"contenus": […]}` (l'ancien format reste accepté). **À valider.**
- **n° 3 Bandeau des cartes en 16/9** au lieu de 16/7. **À trancher.**
- **n° 4 Champs ajoutés** :
  - lot 1b : `decorative`, `illustration_accueil`, `illustration` des thèmes, `statut` et `fichier` des contenus ;
  - lot 1c : `umami_script` et `source`.

  **À valider.**
- **Pour information** :
  - n° 5, type « Annale » dans le catalogue ;
  - n° 6, deux `<title>` sur une page d'annale ;
  - n° 9, « Pour réviser » limité à `cadre-velo` ;
  - n° 10, données structurées au lot 1 ;
  - n° 11, niveaux 1 à 3 ;
  - n° 12, format de l'origine ;
  - n° 13, couche CSS de la fiche.

Les limites de Pages CMS de l'annexe A du lot 1c sont traitées au point 3 de « Fait » ci-dessus.

# Annexe H : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris (exception de `tests/liens-connus.json`). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
