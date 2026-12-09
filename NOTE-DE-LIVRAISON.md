# Note de livraison — lot 1-A : reprise des anciens dépôts

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`1882dcb`, après le lot 1h, PR n° 14). Pull request du
lot : n° 15. Prompt : `prompts/LOT-1A.md` (décisions de Sébastien du 8/12). `npm test` (suite complète) :
**900 tests, tous verts** (5 min 20 s, sans réseau). Critère d'acceptation (`npm run test:critere`) : **suite
« publication » verte sur les trois dépôts factices**. **Aucune nouvelle dépendance** : `outils/reprendre.py` n'utilise
que la bibliothèque standard de Python, `git` (pour cloner un dépôt public) et l'outil Node existant
`outils/format-donnees.js`.

Les anciens dépôts et l'ancien site ne sont pas touchés (lecture seule, clones dans `.cache/reprise/`, ignoré par git).
Aucun fichier repris n'est modifié : chacun est copié octet pour octet, avec les ressources qu'il charge.

## En chiffres

- **33 dépôts repris** → **33 collections** (une par dépôt ; STATIQUE complète la collection `statique`, qui avait
  déjà `cadre-velo`) et **125 fiches** : 47 pages publiées, 7 pages de module (gros dépôts, sans carte), **68
  exercices de module** (une carte chacun, vers `module/?ex=…`), 3 brouillons. Au total, **115 cartes** de plus au
  catalogue.
- **Retenu** : rien. Aucune fiche retenue, aucune ressource chargée depuis un autre site, aucun lien interne cassé.
- **Brouillons** (3) : `cours-1-2-liaisons-mecaniques`, `cours-2-1-schema-cinematique`, `cours-2-2-schema-cinematique`
  (SchemaCinematique) : pages « en cours d'édition » dans l'ancien dépôt, non publiées.
- **Poids ajouté** : 42 Mo de fichiers repris dans `contenus/` (44,0 millions d'octets) ; site construit : 50 Mo, 114
  pages ; accueil inchangé (123 ko au premier affichage). 11 fichiers dépassent 1 Mo (jusqu'à 4,7 Mo pour
  `rdm/module/`, images intégrées au fichier).
- **Dépôts non repris** (15, décisions du 8/12) : `acc-test2` (supprimé), `RDM-traction` et `RDM-Cisaillement`
  (doublons de RDM), `reseaux-informatiques` (doublon de Reseau-informatique), `QCM-chaine-information` (doublon de
  qcm-chaine-info-et-energie), `schema_chaine-energie-information` (doublon), `statique-potence` (repris dans
  STATIQUE), `force-moment` (repris dans Modelisation-des-actions-mecanique), `test-groupir` et `industrie.education`
  (ancienne vitrine), `carte-vent-arome` (hors sujet), `test-depot-claude` et `efficacit-nerg-tique-r-frig-rateur`
  (vides), `annales-sources` (privé), `industrie-education` (ce dépôt). Ils sont listés dans `outils/reprise.json`
  (« ecartes ») : `reprendre.py` refuse de les reprendre et dit pourquoi.

## Fait

### 1. Outil de reprise (`outils/reprendre.py`, M1 à M7)

- `python3 outils/reprendre.py DEPOT…` ou `--tous` (les 33 dépôts de `outils/reprise.json`) ; `--source DOSSIER` pour
  reprendre des clones déjà présents (tests, sans réseau), sinon clone dans `.cache/reprise/<dépôt>`.
- **Rejouable sans écraser** : `outils/reprise-etat.json` garde, pour chaque fiche, les valeurs écrites et l'empreinte
  du fichier copié. Une relance réécrit seulement les champs encore identiques ; un champ modifié depuis le back-office,
  un `index.html` remplacé par une nouvelle version, une fiche supprimée (jamais recréée) sont respectés et listés.
- **Fichiers** : la page est copiée telle quelle dans `contenus/<collection>/<id>/index.html` ; les ressources
  relatives qu'elle charge (y compris celles d'une feuille CSS, `url()` et `@import`) sont copiées à côté d'elle, avec
  leur chemin relatif d'origine. Les fichiers inutilisés du dépôt (README, images orphelines) ne sont pas copiés.
- **Pages de correspondance** : `collection.json → pages_d_origine` associe chaque ancien nom de page au contenu qui la
  remplace (le menu `index.html` : la page de la collection) ; la construction écrit, dans le dossier de chaque contenu
  repris, une page noindex hors du sitemap par ancien nom (`gabarits/correspondance.html`). Les liens relatifs d'origine
  d'un fichier, jamais modifié, mènent ainsi à la bonne page.
- **Gros dépôts** (7 : RDM, CINEMATIQUE, Frottement-et-roulement, Energetique, Habitat-durable, Reseau-informatique,
  Chaine-Fonctionnelle) : la page est copiée une fois dans `<collection>/module/` (fiche `"module": true`, publiée,
  sans carte) ; chaque carte `?ex=` de la page devient une fiche `"ex": "<id>"` sans fichier, avec son titre, son type
  (étiquette de la carte ou rubrique), son niveau (pastille « Niveau 2 » ou suffixe `-n2`) et ses mots-clés. Deux
  cartes au même titre sont distinguées par leur étiquette (« Traction (cours 1.1) »).
- **Métadonnées** : `source` « S-Kajzar/<dépôt> : <fichier> » (`?ex=…` pour un exercice de module), statut `relu`,
  thème et filières au niveau de la collection (`reprise.json`), titre (h1, sinon `<title>` sans le nom du site,
  préfixe « Exercice — » retiré), type (nom de fichier, début du titre, carte), description lue dans la page (meta
  description, présentation, premier paragraphe utile : jamais un fil d'Ariane ni un menu), sinon phrase générée comme
  au dépôt rapide (« Exercice corrigé et interactif : … »). Description de collection : celle de sa page unique, sinon
  celle de la page d'accueil du dépôt, sinon ce qu'elle contient (« 1 cours, 3 exercices et 1 étude de cas »).
- **Notions** : rapprochées par le titre et les mots-clés (`catalogue/notions.json`), seulement dans un thème où la
  notion sert déjà ; les mots-clés sans notion sont listés dans le rapport, **aucune notion n'est créée**.
- **Pas de vignettes** : aucune image n'est ajoutée (bandeau typographique).
- **Contrôles** : chaque fichier repris passe le contrôle des fichiers autonomes (`outils/annale.py`) ; un appel à un
  autre hôte est listé dans le rapport et le contenu est retenu par la construction ; le reste est publié.
- **Rapport** (S1) : `outils/rapport-reprise.md`, régénéré à chaque reprise pour tous les dépôts (dépôts écartés,
  fiches, poids, brouillons, champs gardés, notions, liens cassés, ressources d'autres sites).
- **Identifiants** : uniques sur tout le site (un identifiant pris ailleurs reçoit le nom de sa collection en
  préfixe : aucun cas réel) ; les noms réservés du site (`catalogue`, `annales`…) sont évités.

### 2. Construction (`outils/construire.py`)

- Fiches `ex` (pas de page ; carte et adresse `/<collection>/module/?ex=<id>`) et `module` (page publiée, sans carte) ;
  sans page de module publiée, ses exercices sont retenus (aucune carte vers une page absente). L'identifiant `module`
  se répète d'une collection à l'autre : il échappe à l'unicité des identifiants.
- `pages_d_origine` et pages de correspondance (noindex, `meta refresh`, hors du sitemap, jamais un nom déjà pris).
- `admin/config.yml` : champs cachés `ex` et `module` dans Contenus (le format des données les garde).

### 3. Reprise réelle, en trois lots

1. **Mécanique** (12 dépôts) : STATIQUE, RDM, CINEMATIQUE, Frottement-et-roulement,
   Modelisation-des-actions-mecanique, SchemaCinematique, transmissiondemouvement, transformationdemouvement,
   Ajustement, Specification-geometrique, pied-a-coulisse-lecture-vernier, etude-systeme-dechargement-et-levage-de-linge.
2. **Énergie et habitat** (10) : Energetique, chaine-energie-electricite, solaire-PV,
   refrigirateur-efficacite-energetique, rendement-voiture, ressources-energetique,
   math-conversion-puissancede10-pourcentage, Habitat-durable, Descente-de-charges, resitance-thermique-mur.
3. **Numérique et systèmes** (11) : Reseau-informatique, binaire-hexa-IPv4-IPv6, logique-combinatoire, capteurs, CAN,
   algorithmie, LABO-TP-chaine-information, Chaine-Fonctionnelle, ACV-agroalimentaire,
   chaine-energie-information-diagramme, qcm-chaine-info-et-energie.

Publics : `si` et `sti2d` ; plus `bts-ms` et `bac-pro-mspc` pour pied-a-coulisse-lecture-vernier, Ajustement,
Specification-geometrique, Frottement-et-roulement, transmissiondemouvement.

### 4. À la une et démonstrations (S2, S3)

- `catalogue/a-la-une.json` : six contenus repris, un par thème et une étude : `cours-statique-analytique` et
  `cours-chaine-fonctionnelle` (cours), `rendement-voiture`, `binaire-hexa-ipv4-ipv6`, `descente-de-charges`
  (exercices), `etude-transbordeur` (étude, RDM).
- Démonstrations (`demo-leviers`, `demo-binaire`, `demo-rendement`) : contenus au statut **brouillon**, rien n'est
  supprimé ; leurs collections ne sont plus publiées. Les tests utilisent leur copie figée (`tests/donnees/site-demo/`).

### 5. Tests

- `tests/reprise.spec.js` (suite « code », 9 tests, dépôts factices, sans réseau) : page simple, pages multiples
  (ressources, correspondances, liens cassés), gros dépôt (module, fiches `ex`, ordre, cartes, second gros dépôt),
  gros dépôt sans module publié, ressource d'un autre site, relance (champ modifié, fichier remplacé, fiche supprimée),
  ancien catalogue et noms réservés, cartes étiquetées et descriptions, page seule (type lu dans le titre, notion d'un
  autre thème).
- `tests/liens.spec.js` : les pages de correspondance sont noindex, hors du sitemap, et mènent à une page publiée.
- **Rendus indépendants du contenu repris** (règle du lot 1h : un fichier repris ne fait jamais échouer un test) :
  `tests/outils.js` amorce `Math.random` à l'identique dans l'original et l'enveloppé (un fichier qui tire ses valeurs
  au hasard produisait des éléments différents) ; `tests/pages.spec.js` vérifie le focus visible sur le premier lien
  de l'enveloppe quand le fichier place lui-même le focus dans un champ ; `tests/coherence.spec.js` vérifie les thèmes
  sans contenu sur un dépôt factice (chaque thème du site réel a désormais des contenus).

## Testé

- `npm test` : 900 tests verts. `npm run test:critere` : trois dépôts verts.
- Suite « publication » sur le contenu réel après chaque lot de dépôts : verte (713 tests au dernier lot).
- La chaîne signale 24 fichiers repris qui débordent à 360 px (« à compléter », rien n'est bloqué) : 21 de 4 px,
  `ressources-energetique` (356 px), `binaire-hexa-ipv4-ipv6` (65 px), `modelisation-des-actions-mecanique/cours-torseur`
  (29 px).

## À vérifier en préproduction (10 contenus)

Adresses relatives à la préproduction (`https://s-kajzar.github.io/industrie-education/`) ; à ouvrir aussi sur un
téléphone. Pour chacun : la carte (titre, type, niveau, description), la page, le fil d'Ariane, le bouton Signaler.

1. `rdm/module/?ex=etude-transbordeur` (RDM, gros dépôt ; à la une)
2. `cinematique/module/?ex=cours-cinematique-graphique` (CINEMATIQUE, gros dépôt)
3. `frottement-et-roulement/module/?ex=voiture-pente` (gros dépôt ; filières BTS MS et Bac Pro MSPC)
4. `energetique/module/?ex=wagon-pente` (Energetique, gros dépôt, niveau 2)
5. `habitat-durable/module/?ex=etude-pavillon` (Habitat-durable, gros dépôt)
6. `reseau-informatique/module/?ex=adressage-maison` (Reseau-informatique, gros dépôt)
7. `chaine-fonctionnelle/module/?ex=cours-chaine-fonctionnelle` (Chaine-Fonctionnelle, gros dépôt ; à la une)
8. `statique/potence/` (pages multiples : ses liens vers les autres pages de STATIQUE passent par les pages de
   correspondance)
9. `ressources-energetique/ressources-energetique/` (déborde de 356 px à 360 px)
10. `modelisation-des-actions-mecanique/cours-torseur/` (pages multiples, déborde de 29 px)

## À faire par Sébastien

1. **Vérifier les 10 contenus** ci-dessus.
2. **Thèmes** : l'ancien catalogue n'existant pas, le thème de chaque dépôt est déduit (`outils/reprise.json`, liste
   dans l'écart n° 1). Un thème se corrige dans le back-office (Contenus, fiche de la collection) ; une relance ne le
   touche plus.
3. **Filière Bac Pro MSPC** : inactive (« Bientôt ») alors que 5 collections la visent (11 pages, signalé dans le
   bandeau) : passer `actif` à `true` dans `catalogue/publics.json`, ou retirer la filière de ces collections.
4. **Doublons avec les exercices déposés** : `exercices/ajustements` (et le brouillon `ajustements-2`) et la
   collection `ajustement` ; `exercices/pied-a-coulisse-et-micrometre` et `pied-a-coulisse-lecture-vernier` ;
   `exercices/reseaux-informatiques-…` (brouillon) et `reseau-informatique`. Garder l'un, passer l'autre en brouillon
   ou le supprimer.
5. **Pages « en cours d'édition »** de SchemaCinematique (3 brouillons) : les écrire dans l'ancien dépôt puis relancer
   la reprise (`python3 outils/reprendre.py SchemaCinematique`), ou supprimer leurs fiches.
6. **Ordre de la collection Statique** : il ne contient que `cadre-velo` (champ gardé) ; les 4 contenus repris
   suivent. À compléter dans le back-office (le cours en tête ?).
7. **Collections à un seul contenu** (23 sur 33) : les regrouper par thème, ou non. C'est possible sans redirection
   tant que le domaine n'est pas posé (lot 1-B) ; ensuite, une adresse publiée ne change plus.
8. **Débordements à 360 px** (24 fichiers) et **fichiers lourds** (11 au-dessus de 1 Mo) : à corriger dans les anciens
   dépôts si vous le souhaitez, puis relancer la reprise ; rien n'est bloqué.
9. **LABO-TP-chaine-information** : repris comme contenu (thème numérique), il n'est pas rattaché à la page Labo (« à
   venir »). Le garder ainsi, ou le réserver au Labo.
10. **Notions** : le rapport liste les mots-clés sans notion ; créer les notions utiles dans `catalogue/notions.json`
    (quelques-unes, pas en masse).
11. **Descriptions générées** (« Exercice corrigé et interactif : … », surtout les 68 exercices de module) : à enrichir
    au fil de l'eau ; une relance ne touche plus un champ modifié.
12. **Restes du lot 1h** : sa recette (dépôt rapide d'un fichier avec une image) ; les images
    `calculatrice-scientifique-sur-le-papier-de-cahier-18826194.webp` d'« Ajustements » et « Pied à coulisse » (à garder
    seulement avec la licence Pexels ou Unsplash et l'adresse de leur page).
13. **Trancher** les écarts ci-dessous et ceux des annexes.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

1. **Ancien catalogue absent** (`S-Kajzar/industrie.education` n'existe pas ou n'est pas accessible ; le domaine n'est
   pas acheté) : les thèmes sont déduits du sujet de chaque dépôt, d'après les exemples de `catalogue/themes.json` ;
   titres, types, niveaux, mots-clés et descriptions sont lus dans les dépôts. Thèmes posés : **mécanique**
   (STATIQUE, RDM, CINEMATIQUE, Frottement-et-roulement, Modelisation-des-actions-mecanique, SchemaCinematique,
   transmissiondemouvement, transformationdemouvement, Ajustement, Specification-geometrique,
   pied-a-coulisse-lecture-vernier, etude-systeme-dechargement-et-levage-de-linge) ; **énergie** (Energetique,
   chaine-energie-electricite, solaire-PV, refrigirateur-efficacite-energetique, rendement-voiture,
   ressources-energetique, math-conversion-puissancede10-pourcentage) ; **numérique** (Reseau-informatique,
   binaire-hexa-IPv4-IPv6, logique-combinatoire, capteurs, CAN, algorithmie, LABO-TP-chaine-information) ;
   **systèmes** (Chaine-Fonctionnelle, ACV-agroalimentaire, chaine-energie-information-diagramme,
   qcm-chaine-info-et-energie) ; **habitat** (Habitat-durable, Descente-de-charges, resitance-thermique-mur).
   **À valider.** Une entrée « titre » ou « contenus » ajoutée à un dépôt dans `reprise.json` ferait foi (testé).
2. **Pages de correspondance dans le dossier de chaque contenu**, pas aux anciennes adresses (les pages relais des
   anciens dépôts sont au lot 1-B). Un lien « index.html » d'un fichier repris mène au fichier lui-même (nom déjà
   pris), pas au menu de l'ancien dépôt.
3. **Montage des gros dépôts** : la page du module a le type « activité » (aucun type ne la décrit) et l'adresse
   `/<collection>/module/` ; les champs `ex` et `module` sont cachés dans le back-office. Passer la fiche « module » en
   brouillon retire aussi tous ses exercices. Un dépôt est aussi reconnu « gros » s'il a au moins deux cartes `?ex=`
   (aucun autre que les 7 décidés).
4. **Statut `relu` posé par l'outil** sur les contenus repris (demandé par le lot ; jamais sur une annale ni un
   article). `cadre-velo`, repris au lot 0, a reçu `"statut": "relu"` explicite (même effet qu'avant).
5. **Notion rapprochée seulement dans un thème où elle sert déjà** : trois rapprochements écartés et listés (« liaisons »
   pour deux contenus de réseau, « roulements » pour `roues-dentees`).
6. **Types** : ceux de l'étiquette de chaque carte de l'ancienne page (par exemple, deux QCM d'Energetique sont des
   « activités » parce que leur carte le dit).
7. **Démonstrations en brouillon** : leurs collections disparaissent du site ; la une est remplacée.
8. **Tests rendus indépendants du contenu** (§ 5 de « Fait ») : `autonomes`, `pages` et `coherence`. À valider.
9. **Rapport** : « mises à jour » compte les fiches rejouées, même sans changement.
10. **Poids** : 42 Mo de plus dans le dépôt (50 Mo de site, sous la limite de 1 Go de GitHub Pages). Les fichiers les
    plus lourds se chargent tels quels sur téléphone.

---

# Annexe A : écarts du lot 1h encore ouverts

Ceux du lot 1h (NOTE de la PR n° 14), toujours ouverts.

1. **Tests de site d'essai classés « code »** : `contenu`, `catalogue`, `repris`, et aussi `annale` et `mesure` (déjà
   sur un site d'essai, restés en « publication » au correctif du lot 1g). Ils ne dépendent plus du contenu : un
   commit de contenu seul ne les lance plus, la suite complète (code modifié, pull request) si. **À valider.**
2. **Images d'un dossier de fiche publiées sous `/medias/fiches/<dossier>/`** (adresse nouvelle, « medias » est un
   nom réservé) ; celles de `medias/cartes/` gardent la leur.
3. **Liens du corps d'un fichier autonome plus vérifiés par les tests** : seule l'enveloppe l'est ; un fichier déposé
   est contrôlé au dépôt (`outils/annale.py`), un contenu repris ne l'est plus. Le lien cassé connu de `cadre-velo`
   (annexe J, n° 2 du lot 0) reste, sans exception à tenir à jour (`tests/liens-connus.json` supprimé).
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
12. **Écart n° 2 du correctif du lot 1g** : résolu par le lot 1h (annexe C mise à jour).

---

# Annexe B : écarts du lot 2 encore ouverts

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

# Annexe C : écarts du correctif du lot 1g encore ouverts

Ceux de la note du correctif (PR n° 12).

1. **CLAUDE.md, « Les pages s'affichent sans JavaScript »** : pour un fichier autonome, seule l'enveloppe est garantie
   (avis « sans JavaScript »). Le gabarit des exercices avec cours construit l'accueil par script. **Lot 2** : le
   gabarit v2 a un accueil statique, et l'import signale « accueil construit par script » ; reste à régénérer les
   fichiers concernés (écart n° 1 du lot 2).
2. ~~Tests encore liés au contenu réel dans la suite « publication »~~ : **résolu par le lot 1h** (sites d'essai,
   règle « la suite publication passe sur un dépôt sans contenu », critère d'acceptation sur trois dépôts factices).

---

# Annexe D : écarts du lot 1g encore ouverts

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

# Annexe E : écarts du lot 1f encore ouverts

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
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe G, n° 13), repris dans
    « Vérifier le code ».

# Annexe F : écarts du lot 1e encore ouverts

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

# Annexe G : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe H (double construction dans l'Action) est résolu par le lot 1e.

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

# Annexe H : écarts du lot 1c encore ouverts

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

# Annexe I : écarts du lot 1b encore ouverts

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

# Annexe J : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris. Depuis le lot 1h, les tests ne vérifient plus les liens du corps d'un fichier
  autonome (`tests/liens-connus.json` supprimé). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
