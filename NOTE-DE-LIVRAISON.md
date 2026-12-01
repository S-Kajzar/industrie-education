# Note de livraison — lot 1h : image au dépôt rapide, images bien rangées, publication indépendante du contenu

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`0e3f070`, après le lot 2, PR n° 13, et les dépôts du
30/11). Pull request du lot : n° 14. Prompt : `prompts/LOT-1H.md` (§ 3, licences Pexels et Unsplash : présent dans le
prompt, donc confirmé par Sébastien). `npm test` (suite complète) : **462 tests, tous verts** (229 « publication »,
233 « code », 3 min 50 s, sans réseau). Critère d'acceptation (`npm run test:critere`) : **suite « publication » verte
sur les trois dépôts factices**. **Aucune nouvelle dépendance.**

Aucune fiche ni aucun contenu réel n'a été supprimé : `contenus/exercices/ajustements-2/` est à supprimer par
Sébastien, depuis le back-office.

## Cause établie (§ 2) et correctif retenu

**Reproduit** dans `tests/admin.spec.js`, sur le dépôt d'essai figé : une image choisie dans la fiche
`contenus/essai/exercice-essai` arrive dans `contenus/essai/exercice-essai/photo-….png`, et la fiche ne garde que
`"fichier": "photo-….png"`. Le même champ, dans une annale, range l'image dans `medias/cartes/`.

**Cause**, lue dans le code de Sveltia 5.0.2 (`src/lib/services/config/folders/assets.js`), deux règles combinées :

1. « When specifying a `path` on an entry collection, `media_folder` defaults to an empty string » : la collection
   Contenus a `path: "{{slug}}/contenu"`, donc un dossier de médias **relatif à chaque fiche** (son dossier) ;
2. un dossier de champ identique au dossier global n'est pas enregistré (`addFolderIfNeeded` : « internalPath ===
   globalMediaFolder ») : le champ « Image » déclare `/medias/cartes`, qui est le `media_folder` global ; il est donc
   ignoré, et c'est le dossier de la collection (la fiche) qui sert.

Les Annales n'ont pas de `path` : elles retombent sur le dossier global, `medias/cartes`, ce qui fonctionnait par
coïncidence. Les planches (Thèmes, Réglages, Labo et Maquettes) déclarent `/medias/illustrations`, différent du dossier
global : leur dossier de champ est enregistré, aucun défaut (vérifié pour un thème).

**Correctif** : `media_folder: /medias/cartes` et `public_folder: /medias/cartes` sur la collection Contenus
(`admin/config.yml`, commenté). Le test passe avec, échoue sans ; le fichier HTML d'un contenu reste rangé dans
`medias/depots/` (vérifié dans le même test).

**Et dans tous les cas**, la construction accepte une image rangée dans le dossier de sa fiche (nom seul, `./nom`, ou
chemin complet à l'intérieur de ce dossier ; JPEG, PNG ou WebP ; jamais hors du dossier) et la traite comme une image
de carte (mêmes recadrage, budgets, crédit, case de risque), publiée sous `/medias/fiches/<dossier de la fiche>/`. Une
image d'un dossier de fiche que ni la fiche ni une page du même dossier ne citent est signalée orpheline. Les fiches
« Ajustements » et « Pied à coulisse » sont reconnues sans retouche : « sans crédit complet (licence manquante) : non
publiée » ; il ne leur manque que le crédit ou la case.

## Fait

### 1. Image au dépôt rapide (§ 1)

- **Formulaire** (`admin/config.yml`) : le champ `fichiers` devient la liste `ressources`, de 1 à 10 éléments :
  `fichier` (HTML, seul champ obligatoire du dépôt), `image` (facultative, JPEG, PNG ou WebP, téléversée dans
  `medias/import/`), puis `alt`, `licence`, `source`, `auteur`, `reference_autorisation`, `risque_accepte` : les ancres
  `&image-alt` et `&credit-…`, mêmes aides que dans une fiche (définies désormais dans cette première rubrique, reprises
  par toutes les autres). Résumé de chaque élément : `{{fields.fichier | nom_fichier}}{{fields.image | ternary(' +
  image', '')}}`, la transformation `nom_fichier` étant enregistrée par `admin/admin.js` (`registerStringTransformation`).
  Description de la collection et aides mises à jour.
- **Import** (`outils/importer.py`) : l'image est rangée dans `medias/cartes/<id>.<ext>` (suffixe `-2`… si le nom est
  pris) ; la fiche reçoit l'objet `image` avec le crédit **tel que saisi** et `risque_accepte` tel que coché. L'avenir
  de l'image est calculé avec les règles de la construction (`construire.Images.diagnostic`) : « crédit complet,
  publiée avec la fiche », « publiée, mais à régulariser », ou « non publiée : raison → correction ». Une nouvelle
  version déposée avec une image remplace celle de la fiche (l'ancienne devient orpheline). Ancien format `fichiers`
  encore lu. Une image déposée seule reste dans `medias/import/` (« image en attente ; elle s'importe avec son fichier
  HTML »).
- **Bandeau de `/admin/`** : rubrique **Dernier import** (compte « Dernier import : N messages », liste avec lien vers
  la fiche). L'import écrit ses lignes à côté de son rapport (`.cache/import.json`) ; la construction les reprend dans
  `_site/admin/etat.json` (`dernier_import`).

### 2. Licences Pexels et Unsplash (§ 3)

`pexels` (« Licence Pexels ») et `unsplash` (« Licence Unsplash ») ajoutées à `LICENCES` et aux listes du back-office.
Crédit complet seulement avec l'adresse de la page de la photo, sur `pexels.com` ou `unsplash.com` (sous-domaines
compris, `notpexels.com` ou `pexels.com.exemple.test` refusés) ; sinon crédit incomplet, case de risque comme
aujourd'hui, et la correction dit où coller l'adresse. Page Crédits : « Photo : <auteur>, Pexels (licence Pexels) »,
lien sur « Pexels » vers la page de la photo (sans auteur : « Photo : Pexels (licence Pexels) »). Aides de la licence,
de la source et de l'auteur ; TRAME § 10, DESIGN § 8 et § 9, CLAUDE.md, guide. La recherche intégrée dans les banques
(`stock_assets`) reste désactivée.

### 3. Dépôt en double (§ 4)

- **Fichier identique** (empreinte SHA-256) au fichier d'une fiche ou à une nouvelle version en attente, ou à un
  fichier importé plus tôt dans le même dépôt : aucune fiche, fichier retiré de `medias/import/`, « Fichier déjà
  déposé : <titre> (<fiche>) : rien de créé » (résumé, bandeau, message du commit) ; une image déposée avec lui est
  posée sur la fiche existante.
- **Titre déjà utilisé** (sans accents, casse ni ponctuation), sans identifiant explicite : fiche `-2` comme avant,
  signalée « Titre déjà utilisé par <fiche> : supprimez la fiche en trop, ou déposez le fichier comme nouvelle version
  (fiche intégrée avec le même identifiant) ».

### 4. Publication indépendante du contenu (§ 5)

- **Site d'essai « démonstration »** (`tests/site-demo.js`) : copie figée de `demo-leviers`, `demo-binaire`,
  `demo-rendement` et `statique/cadre-velo` dans `tests/donnees/site-demo/`, avec les réglages et le catalogue du dépôt
  d'essai figé ; construit et servi une fois par processus (`baseURL` le désigne).
- **Contrôle des fichiers déposés dans la chaîne** (`outils/controler-fichiers.js`, appelé par `outils/chaine.js` entre
  le 20/20 et la construction, option `--controles` de la construction) : chaque fichier brut (contenu repris,
  exercice, annale, nouvelle version) ouvert à 360 px sans réseau, puis en entraînement s'il est bâti sur le gabarit.
  Requête vers un autre hôte (même lancée par un script) : fiche **retenue**, « Requête vers <hôte> : fichier non
  publié, public mineur » ; débordement : « à compléter ».
- **Critère d'acceptation** (`outils/critere-publication.js`, `npm run test:critere`, étape de « Vérifier le code »
  après `npm test`) : trois dépôts factices (« vide », « hote », « debordement »), chaîne, état attendu (fiche retenue,
  fiche signalée), puis la suite « publication » (`DEPOT_PUBLICATION`, port à part). Pour cela : `tests/outils.js`
  distingue `CODE` et `DEPOT` (dépôt vérifié), `playwright.config.js` sert le site de `DEPOT_PUBLICATION`,
  `outils/chaine.js` accepte `--racine`, et la construction accepte un dépôt sans dossier `contenus/`.
- Règle ajoutée à la checklist de `CLAUDE.md` : « La suite publication passe sur un dépôt sans contenu ».

## Tests déplacés, suite par suite

**De « publication » vers « code »**, sur un site d'essai :

| Fichier | Avant | Maintenant |
|---|---|---|
| `contenu.spec.js` (5 tests) | `demo-leviers`, `demo-binaire` réels | site d'essai « démonstration » |
| `catalogue.spec.js` (9 tests + 1) | cartes réelles (« treuil », « brouette »…) | site d'essai ; plus le test des filtres à 360 px, venu de `mobile.spec.js` |
| `repris.spec.js` (8 tests + 3) | `statique/cadre-velo` réel | site d'essai ; plus le calque Projeter (venu de `projeter.spec.js`), les requêtes en entraînement (venu de `requetes.spec.js`) et le débordement en entraînement (venu de `mobile.spec.js`) |
| `annale.spec.js`, `mesure.spec.js` | déjà sur un site d'essai | reclassés « code » |

**Restent en « publication »**, généralisés à n'importe quel contenu :

| Fichier | Changement |
|---|---|
| `autonomes.spec.js` (nouveau) | pour chaque fichier autonome publié : l'original plus l'enveloppe, à sa place ; aucun style écrasé (venus de `repris.spec.js`) |
| `mobile.spec.js` | une page construite : aucun débordement ; un fichier autonome : l'enveloppe n'ajoute rien au débordement du fichier brut |
| `pages.spec.js` | d'un fichier autonome, seule l'enveloppe (titre et description seulement pour une annale, que l'enveloppe fournit) |
| `liens.spec.js` | d'un fichier autonome, seuls les liens de l'enveloppe ; `tests/liens-connus.json` supprimé |
| `requetes.spec.js` | parcours « Projeter et catalogue filtré », sans contenu précis |
| `projeter.spec.js` | sans le test sur `cadre-velo` |

**Nouveaux tests** (« code ») : `/admin/` (image choisie dans Contenus, Annales et une planche de thème : rangée dans
`medias/`, chemin complet dans la fiche ; formulaire du dépôt rapide : ressources, image, crédit, résumé) ; bandeau
(« Dernier import ») ; import (7 : image et crédit complet, sans crédit avec et sans case, ancien format, nouvelle
version avec image, fichier identique, titre déjà utilisé) ; construction (16 : image du dossier de la fiche, licences
Pexels et Unsplash) ; chaîne (hôte tiers retenu, débordement signalé) ; workflows (étape du critère).

## Testé

- `npm test` : 462 tests verts. `npm run test:critere` : trois dépôts verts (126, 126 et 142 tests « publication »).
- Dépôt réel : la chaîne signale « déborde de 4 px à 360 px » pour `cadre-velo` et l'exercice « Réseaux » (« à
  compléter ») ; les images d'« Ajustements » et « Pied à coulisse » sont reconnues, non publiées faute de crédit.

## Recette à faire par Sébastien

1. **Dépôt rapide d'un fichier HTML avec une image**, licence « Œuvre personnelle » et une source : environ
   3 minutes plus tard, la carte montre l'image, et la page **Crédits** la cite. Le bandeau, **Dernier import**, dit
   « crédit complet, publiée avec la fiche ».
2. **Même dépôt, image sans crédit, case de risque cochée** (un autre fichier) : l'image s'affiche et elle est listée
   **Images à régulariser**.
3. **Redéposer le même fichier** : aucune fiche créée ; **Dernier import** : « Fichier déjà déposé : … : rien de
   créé ».
4. **Fiches « Ajustements » et « Pied à coulisse »** : le bandeau cite leur image (« sans crédit complet (licence
   manquante) : non publiée ») ; complétez le crédit (si c'est une photo Pexels, licence « Licence Pexels » et
   l'adresse de sa page) ou cochez la case : elle s'affiche à la publication suivante.
5. **Facultatif** : supprimer la collection `demo-rendement` depuis le back-office ; la publication passe.

## À faire par Sébastien

1. **Recette** ci-dessus.
2. **Supprimer la fiche `ajustements-2`** (brouillon créé par le dépôt en double du 30/11), depuis le back-office.
3. Les images `calculatrice-scientifique-sur-le-papier-de-cahier-18826194.webp` (nom d'une photo de banque) : ne les
   garder que si elles viennent de Pexels ou Unsplash, avec l'adresse de leur page ; sinon les retirer des fiches.
4. Nouveaux signalements « à compléter » : `cadre-velo` et « Réseaux » débordent de 4 px à 360 px (défaut des
   fichiers, connu pour `cadre-velo`) ; rien n'est bloqué.
5. **Trancher** les écarts ci-dessous.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

1. **Tests de site d'essai classés « code »** : `contenu`, `catalogue`, `repris`, et aussi `annale` et `mesure` (déjà
   sur un site d'essai, restés en « publication » au correctif du lot 1g). Ils ne dépendent plus du contenu : un
   commit de contenu seul ne les lance plus, la suite complète (code modifié, pull request) si. **À valider.**
2. **Images d'un dossier de fiche publiées sous `/medias/fiches/<dossier>/`** (adresse nouvelle, « medias » est un
   nom réservé) ; celles de `medias/cartes/` gardent la leur.
3. **Liens du corps d'un fichier autonome plus vérifiés par les tests** : seule l'enveloppe l'est ; un fichier déposé
   est contrôlé au dépôt (`outils/annale.py`), un contenu repris ne l'est plus. Le lien cassé connu de `cadre-velo`
   (annexe I, n° 2 du lot 0) reste, sans exception à tenir à jour (`tests/liens-connus.json` supprimé).
4. **Titre, description, langue et `h1` d'un fichier autonome** (hors annale) plus vérifiés par `pages.spec.js` : ce
   sont ceux du fichier. Un exercice déposé n'a pas de titre ni de description fournis par l'enveloppe, contrairement
   à une annale (à voir avec le référencement, lot 3 ou 4).
5. **« Dernier import »** : il reflète l'import de la publication qui a construit la version en ligne ; une
   publication suivante sans dépôt le vide (le résumé de chaque exécution sur GitHub garde l'historique).
6. **Fichier identique dont la fiche a été supprimée** : réimporté normalement (son nom est réutilisé), et non
   « déjà déposé ».
7. **Image choisie dans la médiathèque** (`medias/cartes/`, déjà citée par une fiche) : gardée telle quelle, ni
   déplacée ni renommée ; non citée, elle est déplacée et renommée comme une image téléversée.
8. **Fichier refusé à l'import** : son image reste dans `medias/import/` (« image en attente ») ; l'entrée du
   formulaire étant supprimée, il faut redéposer les deux.
9. **Contrôle des fichiers** : au chargement, puis en mode entraînement (gabarit) ; une requête ou un débordement
   provoqués par une autre action ne sont pas vus. Le seuil est de 1 px (`cadre-velo` et « Réseaux » signalés pour
   4 px).
10. **Critère d'acceptation hors de `npm test`** : lancé par « Vérifier le code » (environ 1,5 min de plus) et par
    `npm run test:critere`.
11. **Résumé des éléments du dépôt rapide** : sans la transformation `nom_fichier` (script `admin/admin.js` absent),
    Sveltia afficherait le chemin complet ; rien d'autre ne change.
12. **Écart n° 2 du correctif du lot 1g** : résolu par ce lot (annexe B mise à jour).

---

# Annexe A : écarts du lot 2 encore ouverts

Ceux de la note du lot 2 (PR n° 13), tous encore ouverts.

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
12. ~~Test de mesure d'audience dans la suite « publication »~~ : `tests/mesure.spec.js` est classé « code » depuis le
    lot 1h (écart n° 1 du lot 1h).
13. **Ajouts non demandés** : option `--gabarit` de `proteger.py` (tests, gabarit d'un autre dossier) ; bloc de fiche
    intégrée du gabarit aux champs vides, et règle d'import « un objet aux champs vides compte comme absent » (sinon
    la `source` vide du bloc masquait celle des Réglages) ; correction proposée dans « À corriger » qui renvoie à la
    régénération quand `proteger.py` refuse un moteur modifié.

---

# Annexe B : écarts du correctif du lot 1g encore ouverts

Ceux de la note du correctif (PR n° 12).

1. **CLAUDE.md, « Les pages s'affichent sans JavaScript »** : pour un fichier autonome, seule l'enveloppe est garantie
   (avis « sans JavaScript »). Le gabarit des exercices avec cours construit l'accueil par script. **Lot 2** : le
   gabarit v2 a un accueil statique, et l'import signale « accueil construit par script » ; reste à régénérer les
   fichiers concernés (écart n° 1 du lot 2).
2. ~~Tests encore liés au contenu réel dans la suite « publication »~~ : **résolu par le lot 1h** (sites d'essai,
   règle « la suite publication passe sur un dépôt sans contenu », critère d'acceptation sur trois dépôts factices).

---

# Annexe C : écarts du lot 1g encore ouverts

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

# Annexe D : écarts du lot 1f encore ouverts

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
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe F, n° 13), repris dans
    « Vérifier le code ».

# Annexe E : écarts du lot 1e encore ouverts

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

# Annexe F : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe G (double construction dans l'Action) est résolu par le lot 1e.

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

# Annexe G : écarts du lot 1c encore ouverts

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

# Annexe H : écarts du lot 1b encore ouverts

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

# Annexe I : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris. Depuis le lot 1h, les tests ne vérifient plus les liens du corps d'un fichier
  autonome (`tests/liens-connus.json` supprimé). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
