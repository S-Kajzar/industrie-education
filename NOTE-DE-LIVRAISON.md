# Note de livraison — correctif du lot 1g : une suppression ou un dépôt ne bloque plus la publication

Branche `correctif-publication-sans-contenu`, repartie de `main` (`67366ef`, après la PR n° 11 et les dépôts du 30/11).
Correctif hors lot, demandé par Sébastien le 30/11 : deux publications de contenu arrêtées par des tests (exécutions
n° 27 et n° 30 de « Publier le site »). `npm test` (suite complète) : **392 tests, tous verts** (3 min 25 s, sans
réseau). **Aucune nouvelle dépendance.**

## Point de départ

- **Suppression des annales** (`7bdb4bf`, plus aucune annale) : les trois tests de `tests/mesure.spec.js` prenaient la
  première annale publiée du contenu réel (`annales()[0]`) ; sans annale, `TypeError` et publication arrêtée. Le site
  en ligne gardait donc l'annale supprimée.
- **Exercice « Pied à coulisse et micromètre »** (`7e576aa`, statut `relu`) : `tests/pages.spec.js` exigeait un `h1`
  visible sans JavaScript. Ce fichier (comme `ajustements.html`, encore en brouillon) construit son accueil par
  script : sans JavaScript, son corps n'affiche rien. Son corps n'est pas modifiable (fichier autonome).
- **Même défaut ailleurs** : `tests/coherence.spec.js` exigeait au moins une annale publiée ; `tests/annale.spec.js`
  lisait le fichier publié `medias/depots/levage-dechargement-sacs-linge.html`, devenu orphelin, que le back-office peut
  supprimer.

## Fait

1. **Annale de référence figée pour les tests** : copie dans `tests/donnees/annale-reference/` ; `tests/annale.spec.js`
   la lit (constante `ANNALE_REFERENCE` de `tests/outils.js`), plus jamais `medias/depots/`.
2. **`tests/mesure.spec.js` sur un site d'essai** (même méthode que `tests/annale.spec.js`) : l'annale de référence et
   un exercice factice ; recherche « cadre » au lieu de « statique » et « brouette » (contenus de démonstration).
3. **Sans JavaScript, un fichier autonome est jugé sur l'enveloppe** (`tests/pages.spec.js`) : en-tête et fil
   d'Ariane visibles, avis « sans JavaScript » visible, au plus un `h1`. Les autres pages gardent la règle entière.
4. **Avis « sans JavaScript »** dans l'en-tête de l'enveloppe (`gabarits/_enveloppe.html`, `<noscript>`), style
   `.enveloppe-sans-js` dans `statique/commun.css` (jetons seulement), ligne ajoutée au tableau de `DESIGN.md`.
5. **`tests/coherence.spec.js`** : « aucune annale publiée » est un état normal ; la ligne de crédit reste vérifiée sur
   les annales d'essai.

## Testé

- `npm test` : 392 tests verts, avec le contenu actuel (aucune annale, l'exercice « Pied à coulisse » publié).
- Fichiers déposés ouverts tels quels (sans enveloppe) : aucune requête vers un autre hôte ; `ajustements.html` et
  `pied-a-coulisse-et-micrometre.html` sans `h1` visible sans JavaScript (accueil construit par script), les trois
  autres avec. Page de l'exercice sans JavaScript à 360 px : en-tête, avis, aucun défilement horizontal.

## À faire par Sébastien

- Fusionner la pull request : « Publier le site » repart ; l'annale supprimée disparaît, l'exercice paraît.
- Facultatif : supprimer les fichiers orphelins `medias/depots/levage-dechargement-sacs-linge.html` (1,9 Mo) et
  `medias/depots/test-taille-3mo.html` (2,9 Mo). Les tests ne les lisent plus.

## Écarts

1. **CLAUDE.md, « Les pages s'affichent sans JavaScript »** : pour un fichier autonome, seule l'enveloppe est garantie
   (avis « sans JavaScript »). Le gabarit des exercices avec cours construit l'accueil par script : à corriger côté
   production (gabarit v2, lot 2) avec un accueil statique.
2. **Tests encore liés au contenu réel** dans la suite « publication » : `contenu.spec.js` (collections
   `demo-leviers`, `demo-binaire`), `repris.spec.js`, `projeter.spec.js`, `requetes.spec.js` et `mobile.spec.js`
   (`statique/cadre-velo`). Supprimer ces contenus de démonstration depuis le back-office bloquerait la publication.
   À traiter dans un lot dédié, avec la règle « la suite publication passe sur un dépôt sans contenu ».

---

# Note de livraison — lot 1g : dépôt rapide sans aucune saisie

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`4893862`, après le lot 1f, PR n° 10, et les dépôts du
29/11) ; pull request n° 11. Prompt : `prompts/LOT-1G.md`. `npm test` (suite complète) : **391 tests, tous verts**
(environ 2 min 15 s, contrôle 20/20 compris, sans réseau) : 257 dans la suite « publication », 134 dans la suite
« code ».

**Aucune nouvelle dépendance.** L'import appelle le contrôle 20/20 existant (`outils/verifier-annales.js`, Playwright
déjà installé) ; il lit la liste des noms réservés dans `outils/construire.py`.

## Point de départ

Le 29/11, Sébastien a déposé par « Dépôt rapide » un exercice déjà testé en classe (`index.html`, « Réseaux
informatiques », filière SI, sans fiche intégrée). L'import en a fait une **annale** d'identifiant **« index »** ; pour
pouvoir enregistrer, il a dû raccourcir le titre (82 → 70 caractères) et couper la présentation au milieu d'une
phrase, choisir un thème au hasard (« mecanique ») et inventer une source (éditeur
`https://sssssssssssssssssssssssssssssssssss`, adresse d'un autre sujet, licence CC BY-NC-SA). Une fois la fiche en
« relu », l'éditeur (35 caractères sans espace) a fait déborder `/credits/` de 8 px à 360 px : `tests/mobile.spec.js` a
échoué et l'exécution n° 25 a bloqué toute la publication. La fiche n'a jamais été en ligne : l'exécution n° 24 ne la
publiait qu'en brouillon.

## Fait

### 1. Rien d'obligatoire dans `/admin/`

- `admin/config.yml` : `required: false` sur tous les champs éditoriaux (titre, présentation, description, filières,
  thème, notions, source et ses sous-champs, origine, image, durée…) et plus aucun motif de longueur (titre 70,
  présentation 20 à 300, description 20). Restent des motifs de **format** seulement : identifiant, adresse
  `https://` (source, image), courriel, identifiant et adresse Umami ; l'adresse du script Umami devient facultative
  (la construction applique déjà sa valeur par défaut).
- **Vérifié dans le paquet** (`@sveltia/cms` 5.0.2, `dist/sveltia-cms.js`) : la validation d'un champ teste le motif
  (`patternMismatch`), puis, si le champ est vide, remet `patternMismatch`, `tooShort`, `rangeUnderflow` et
  `typeMismatch` à faux, et `valueMissing` aussi quand le champ n'est pas requis (`T&&M4e(w, …)`). Un champ facultatif
  vide n'est donc jamais bloqué par son motif. Le test « téléphone » de `admin.spec.js` le confirme dans le navigateur :
  une annale sans source, adresse vide, s'enregistre.
- Thème facultatif : Sveltia l'affichait en liste déroulante (cinq thèmes plus « (Aucun) ») ; `dropdown_threshold: 6`
  garde les boutons radio d'avant.
- Les contenus gagnent les champs **Thème** et **Filières** (facultatifs, sinon ceux de la collection) : la
  construction les lisait déjà, mais un enregistrement dans `/admin/` les aurait perdus.

### 2. Construction : deux cas seulement retiennent une fiche

Voir le tableau de classement ci-dessous. Nouveautés :

- `Controle.avertir` et `Controle.doux` : un avertissement ne retient pas la fiche ; une valeur invalide est ignorée.
- Repli d'affichage : thème absent ou inconnu → thème par défaut des Réglages (« classée provisoirement ») ; filières
  absentes → aucune (la fiche n'apparaît sur aucune page de filière ; son fil d'Ariane et son titre s'en passent) ;
  titre absent → l'identifiant ; présentation ou description vide → une phrase générée.
- **« À compléter »** (`a_corriger.a_completer`) : les fiches publiées avec leurs avertissements, comptées parmi les
  « autres points » du bandeau et listées dans le résumé (« À compléter (fiches publiées, rien n'est bloqué) »).
- **« Sources à régulariser »** (`sources_a_regulariser`, `comptes.sources_a_regulariser`) : une annale relue sans
  source complète est publiée **sans ligne de crédit** et absente de la section « Annales » de `/credits/` ; le bandeau
  l'affiche comme les images à régulariser (« N sources à régulariser », liste reliée à la fiche), le résumé a sa
  section « Sources à régulariser ».
- `outils/annale.py` : la source d'une fiche n'est plus qu'un rappel (« source à régulariser »), jamais un refus.
- Une collection sans contenu publié n'a plus de page (comme un thème sans contenu) : la collection « exercices »,
  créée par la migration avec un seul exercice en brouillon, n'apparaît pas en ligne.

### 3. Import en un geste (`outils/importer.py`)

Pour chaque fichier, chaque valeur vient de la **fiche intégrée**, puis du **formulaire du dépôt**, puis des
**Réglages** (`site.json` → `depot_rapide`), puis d'une **déduction** :

| Valeur | Déduction (dernier recours) |
|---|---|
| Identifiant | Tiré du titre (`h1` de l'accueil), 60 caractères au plus coupés entre deux mots ; jamais un nom générique (`index`, `exercice`, `sujet`, `annale`, `document`, `page`…, liste `NOMS_GENERIQUES`) ; sans titre, le nom du fichier s'il n'est pas générique, sinon `depot-<date>` ; unique sur tout le site (annales, contenus, collections, noms réservés) : `-2`, `-3`… |
| Titre | Le `h1` complet, jamais tronqué |
| Présentation / description | Le premier paragraphe de l'accueil, complet ; absent ou de moins de 20 caractères : « Exercice corrigé et interactif : <titre>. 15 questions et 4 tracés, 1 h 15 conseillée. » |
| Type | Réglages (proposé : exercice), sinon exercice |
| Collection (exercice) | Réglages (proposée : `exercices`), sinon `exercices` ; créée si elle n'existe pas (`collection.json` : titre, thème et filières du premier exercice, description) |
| Thème | Fiche intégrée, formulaire, puis **mots-clés** de `catalogue/themes.json` (titre × 3, présentation × 2, titres de parties × 1, mot entier, singulier ou pluriel, sans accents), puis thème par défaut des Réglages ; toujours signalé « à vérifier » |
| Filières | Fiche intégrée, formulaire, Réglages ; absentes : publiée sans filière, signalé |
| Notions | Fiche intégrée (identifiants connus ; les autres dans `notions_proposees`), sinon libellés et **synonymes** de `catalogue/notions.json` retrouvés dans le titre, la présentation et les titres de parties, signalées « proposées automatiquement » |
| Durée | Fiche intégrée, sinon somme des parties du gabarit |
| Source | Fiche intégrée, formulaire, Réglages (industrie.education, œuvre personnelle) |
| Origine | Fiche intégrée seulement (annale) |

- **Case « Déjà relus et testés : publier dès l'import »** (champ `deja_relus` du formulaire) : après l'import, les
  fichiers concernés passent le contrôle 20/20 (`node outils/verifier-annales.js --fichiers …`, nouvelle option) ;
  réussi → `relu` ; échoué ou impossible → brouillon, avec « **Attention** : … la fiche reste en brouillon » dans le
  rapport. Un exercice hors gabarit interactif n'a pas de 20/20 : « contrôle 20/20 sans objet », relu.
- **Nouvelle version** : seulement quand la fiche intégrée donne explicitement l'`id` d'une fiche existante ; un
  identifiant déduit est rendu unique (nouvelle fiche, écart n° 5).
- Rapport : « Fiche créée en ligne (« Relu ») » ou « en brouillon », « À compléter dans /admin/ : thème proposé
  automatiquement « numerique » : à vérifier ; filières (publiée sans filière) », source appliquée, collection créée.
  Message de commit : « Import : 3 fiches créées (toutes en ligne) », « … (2 en ligne, 1 en brouillon) », « … en
  brouillon ».
- `--reimporter annales/<id>.json` (ajout) : remet le fichier d'une fiche dans `medias/import/` avec ses filières et
  supprime la fiche ; l'import la recrée selon les règles actuelles, en brouillon. Sert à la migration (§ 5).

### 4. Formulaire « Dépôt rapide », Réglages, Thèmes, Notions

- **Dépôt rapide** : seul le champ Fichiers (1 à 10) est requis ; facultatifs : type, filières, thème, collection,
  source (éditeur, adresse, licence), case « Déjà relus et testés : publier dès l'import » (décochée).
- **Réglages du site → Valeurs par défaut du dépôt rapide** : type, filières, thème, collection, source. Valeurs
  posées : exercice, aucune filière, thème « systemes » (écart n° 3), collection `exercices`, source industrie.education
  en œuvre personnelle.
- **Thèmes → Mots-clés** (liste de départ, modifiable) ; **Notions → Synonymes** (facultatifs ; posés pour statique,
  cinématique graphique, roulements, liaisons, PFS, solide soumis à deux forces).
- `CLAUDE.md` : « l'import ne pose `relu` que si Sébastien a coché cette case dans le dépôt (et si le fichier passe
  les contrôles et le 20/20) ; Claude ne la coche jamais ».

### 5. Aucun texte ne casse une page

- `commun.css` : jeton `--coupure: anywhere`, hérité par tout le site (`body.vitrine`, `body.atelier`) et par les
  pièces de l'enveloppe (en-tête, fiche, pied, calque Projeter), jamais par le corps d'un fichier autonome ;
  `min-width: 0` sur les éléments des grilles et des flex communs (cartes, fiches, listes, en-têtes de groupe, fil
  d'Ariane…). Cartes : titre tronqué à 4 lignes, collection et sous-titre à 2 (jetons `--lignes-carte-titre`,
  `--lignes-carte-texte`), la page garde le texte entier.
- `<title>` : titre raccourci entre deux mots (`couper`, 60 caractères au plus, « … »), puis le suffixe du site ; meta
  description : 160 caractères au plus, coupée en fin de phrase (si une phrase remplit au moins les deux tiers) ou
  entre deux mots. Pour une annale, même règle sur son titre avant « : sujet corrigé interactif (filières) ».
- Fiche d'annale et page Crédits : sans filière ni source, plus de surtitre « · » vide, de « Filière : » vide ni de
  ligne de crédit vide.

### 6. Migration de la fiche « index »

Faite par l'import lui-même (§ 3), comme un dépôt rapide **sans case cochée**, en gardant la filière SI choisie par
Sébastien ; `--reimporter annales/index.json` la reproduit à l'identique (vérifié en repartant de `main`) :

| | Avant (29/11) | Après |
|---|---|---|
| Fiche | `annales/index.json` (annale) | `contenus/exercices/reseaux-informatiques-debit-topologies-routage-adressage-ip/contenu.json` (exercice) |
| Identifiant | `index` | `reseaux-informatiques-debit-topologies-routage-adressage-ip` (59 caractères, coupé entre deux mots) |
| Fichier | `medias/depots/index.html` | `medias/depots/reseaux-informatiques-debit-topologies-routage-adressage-ip.html` (même contenu, octet pour octet) |
| Titre | raccourci à 70 caractères | « Réseaux informatiques : débit, topologies, routage, adressage IP et encapsulation » (81 caractères, en entier) |
| Présentation | coupée au milieu d'une phrase | description complète (le paragraphe d'accueil, 307 caractères) |
| Thème | mecanique (au hasard) | numerique (déduit : réseau, débit, topologie, routage, IP, encapsulation) |
| Source | inventée (éditeur `https://sss…`, sujet d'un autre fichier) | industrie.education, œuvre personnelle (Réglages) |
| Durée | 75 min | 75 min (parties du gabarit) |
| Statut | relu | **brouillon** : à repasser en « Relu » par Sébastien |

Collection `contenus/exercices/collection.json` créée (« Exercices », thème numérique, filière SI). Aucune adresse
publiée ne change : `/annales/index/` n'a jamais été en ligne.

### 7. Fiche intégrée, projet Claude, documentation

- `production/FICHE-INTEGREE.md` : tout facultatif sauf `format` ; ordre de priorité ; case « Déjà relus » ; titre et
  présentation sans limite de longueur ; la source, conseillée, est remplie par le projet Claude.
- `production/PROMPT-ANNALES-EDUSCOL.md`, bloc A : renvoie à `FICHE-INTEGREE.md` (joint au projet) au lieu d'en
  recopier le format ; bloc D : dépôt en un geste, case « Déjà relus ». `production/LISEZ-MOI.md` : `FICHE-INTEGREE.md`
  dans la liste des fichiers du projet.
- `GUIDE-BACK-OFFICE.md` : dépôt en un geste, ordre des valeurs, case « Déjà relus », « À compléter » et « Source à
  régulariser » (partie 9, deux tableaux), Thèmes (mots-clés), Notions (synonymes), Réglages (valeurs par défaut).
- TRAME : § 7 (ligne « 1g »), § 9 (rubriques, règles, tableau), § 10 (sources à régulariser), § 11 (dépôt, fiche
  intégrée, import, source facultative et **règle de licence d'éduscol** : attribution obligatoire) ; DESIGN § 6
  (textes longs) ; README.
- Dépôt d'essai figé des tests (`tests/donnees/depot-admin/`) : réglages et catalogue recopiés (mots-clés, synonymes,
  valeurs par défaut).

## Classement des contrôles (TRAME § 9)

| Cas | Avant (lot 1e) | Lot 1g |
|---|---|---|
| Fichier techniquement invalide (ressource extérieure, plus de 5 Mo, structure, lien ou ancre cassés) | retenue | **retenue** |
| Annale relue sous 20/20 | retenue | **retenue** |
| Identifiant en double, réservé, différent du nom de la fiche ; fiche illisible (JSON) | retenue | **retenue** (conflit d'adresse, écart n° 1) |
| Source absente ou incomplète (annale relue) | retenue | publiée sans ligne de crédit, **source à régulariser** |
| Présentation ou description absente, courte (< 20) ou longue (> 300) | retenue | avertissement ; phrase générée si vide ; description de page raccourcie |
| Titre absent | retenue | avertissement ; l'identifiant sert de titre |
| Filière absente | retenue (annale) | avertissement ; publiée hors des pages de filière |
| Filière, thème ou notion inconnus | retenue | avertissement ; valeur ignorée (thème : thème par défaut) |
| Thème absent | retenue | avertissement ; classée provisoirement dans le thème par défaut |
| Type de contenu inconnu ; niveau, durée, date, requêtes invalides ; `afficher_origine` invalide | retenue | avertissement ; valeur ignorée (type : exercice) |
| Collection : titre, description, thème, filières manquants ou inconnus | collection entière retenue | avertissement ; repli (nom du dossier, description générée, thème par défaut) |
| Collection : nom réservé ou invalide, `collection.json` illisible | retenue | **retenue** |
| Brouillon | avertissements | avertissements |
| Image sans crédit | jamais retenue | jamais retenue (inchangé) |

## Tests

| Fichier | Suite | Ajouté ou adapté |
|---|---|---|
| `admin.spec.js` | code | « aucun champ éditorial requis ; des motifs seulement de format, sur des champs facultatifs » ; « Dépôt rapide » (seuls les fichiers requis, champs facultatifs, Réglages, mots-clés, synonymes) ; téléphone : une annale sans source s'enregistre |
| `import.spec.js` | code | 8 tests : fichiers seuls (fiches complètes, `index.html`, source par défaut, collection créée, fichier invalide) ; doublon suffixé, unicité sur le site, nom générique ; priorités ; thème déduit (réseaux, statique, défaut) et notions ; case « déjà relus » (relu après 20/20, brouillon si échec, exercice hors gabarit, décochée) ; migration de « index » ; nouvelle version ; `--commit` |
| `construction.spec.js` | code | cas devenus « à compléter » (type, filières et thème inconnus ou absents, description courte ou absente) : fiche publiée ; retrait du site (`--precedent`) sur une erreur qui retient encore |
| `coherence.spec.js` | code | notion inconnue ignorée ; annale relue sans source : publiée, « source à régulariser », sans ligne de crédit ; `annale.py` : rappel |
| `debordement.spec.js` (nouveau) | code | site factice extrême (mots de 200 caractères dans chaque champ, titre de 150, présentation de 500) : rien de retenu ; `<title>` et description raccourcis ; 16 types de page sans défilement horizontal à 360 px (vérifié : sans le jeton `--coupure`, 10 pages débordent, jusqu'à 5 019 px) |
| `bandeau.spec.js` | code | « N sources à régulariser » et « À compléter » dans le bandeau |
| `annale.spec.js` | publication | description de la page raccourcie à 160 caractères |
| `tests/outils.js` | — | pages attendues : seulement les contenus publiés, et la collection s'il y en a un |

## Testé

- `npm test` : **391 tests verts** (257 « publication », 134 « code »), chaîne comprise.
- Import en un geste sur une copie du dépôt : `index.html`, l'annale du levage (renommée « Annale levage.html ») et le
  gabarit, case cochée, filière SI au formulaire : trois exercices en ligne, identifiants tirés des titres, thèmes
  numérique, mécanique et analyse des systèmes (défaut), collection créée, en 18 s (20/20 compris).
- Migration reproduite par `--reimporter` à partir de `main` : fiche, collection et fichier identiques.

## Recette à faire par Sébastien

1. **Déposer 3 fichiers** déjà produits, dont un nommé `index.html`, **sans rien remplir d'autre**, case « Déjà relus
   et testés » **cochée**. Environ 3 minutes plus tard : trois fiches en ligne (bandeau « En ligne depuis… »), avec des
   identifiants tirés des titres (jamais « index »), le type « exercice » (ou celui de la fiche intégrée), un thème et
   une description cohérents, sans retouche. Le résumé de la publication dit ce qui a été déduit (« à vérifier »).
2. **Refaire le dépôt sans cocher la case** : les fiches arrivent **en brouillon**. Un fichier sans fiche intégrée crée
   une nouvelle fiche suffixée `-2` ; un fichier dont la fiche intégrée donne un `id` déjà publié devient la
   « nouvelle version à relire » de cette fiche (écart n° 5).
3. **Sur téléphone**, ouvrir `/credits/` et une fiche d'annale : rien ne déborde, aucun défilement horizontal.
4. Ouvrir la fiche « Réseaux informatiques » (Contenus → Exercices), la vérifier, la passer en **Relu**.
5. Dans **Réglages du site → Valeurs par défaut du dépôt rapide**, choisir le thème par défaut qui vous convient, et
   les filières si la plupart de vos dépôts visent les mêmes.

## À faire par Sébastien

1. **Attention, `annales/test-taille-3mo.json`** : cette fiche d'essai est au statut « relu » sans source. Jusqu'ici
   retenue, elle **sera publiée** à la fusion (`/annales/test-taille-3mo/`, « source à régulariser ») : si ce n'est
   qu'un essai, repassez-la en brouillon ou supprimez-la avant de fusionner.
2. **Recette** ci-dessus.
3. **Recharger dans le projet Claude** : `FICHE-INTEGREE.md` (connaissances) et le bloc A de
   `PROMPT-ANNALES-EDUSCOL.md` (instructions).
4. Compléter les **mots-clés des thèmes** au fil des dépôts mal devinés (rubrique Thèmes).
5. **Trancher** les écarts ci-dessous et ceux des annexes.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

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

# Annexe A : écarts du lot 1f encore ouverts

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
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe C, n° 13), repris dans
    « Vérifier le code ».

# Annexe B : écarts du lot 1e encore ouverts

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

# Annexe C : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe D (double construction dans l'Action) est résolu par le lot 1e.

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

# Annexe D : écarts du lot 1c encore ouverts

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

# Annexe E : écarts du lot 1b encore ouverts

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

# Annexe F : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris (exception de `tests/liens-connus.json`). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
