# Note de livraison — lot 1f : publication à l'abri des tests instables

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`6eafc82`, après le lot 1e, PR n° 9, et les
enregistrements du 29/11) ; pull request à suivre. Prompt : `prompts/LOT-1F.md`. `npm test` (suite complète) :
**359 tests, tous verts** (environ 2 minutes, contrôle 20/20 compris, sans réseau) : 250 dans la suite
« publication », 109 dans la suite « code ».

**Aucune nouvelle dépendance** : `yaml` (déjà en `devDependencies`) lit les workflows dans les tests ; la commande
`gh`, préinstallée sur les machines de GitHub, lit la dernière exécution réussie.

## Point de départ

L'exécution n° 20 (29/11, 14:17) : première tentative en échec sur `tests/bandeau.spec.js:191` (« Valider la nouvelle
version »), `NotReadableError` dans `lireDepotLocal` (`tests/depot-local.js:47`) ; relancée à la main, seconde
tentative verte. La fiche était lue dans l'OPFS juste après « Entrée enregistrée. », pendant que Sveltia l'écrivait.

En corrigeant, une **seconde concurrence** est apparue dans les mêmes tests : Sveltia referme la fiche et revient à la
liste **0 à 250 ms après** « Entrée enregistrée. ». Une navigation lancée dans cet intervalle (aller à la fiche
suivante) est annulée par ce retour, et le test cherche un champ qui n'est plus affiché. Avec le contenu réel, le temps
de lecture des gros fichiers masquait ce risque ; avec le dépôt d'essai, il échouait à coup sûr. Il est corrigé de la
même manière (attente explicite).

## Fait

### 1. Tests fautifs corrigés (`tests/depot-local.js`)

- `lireDepotLocal` et `listerDepotLocal` réessaient sur `NotReadableError` (et les erreurs voisines d'un fichier en
  cours d'écriture) toutes les 100 ms, **5 secondes au plus**, puis échouent avec un message clair : « Lecture de
  annales/essai-version.json : toujours illisible dans le dépôt local du navigateur (OPFS) après 5 s et N essais.
  Sveltia n'a pas fini d'écrire le fichier, ou l'écriture a échoué. Dernière erreur : … ». Une autre erreur (fichier
  absent) n'est pas réessayée.
- `lireJSONDepotLocal` rend `null` tant que le JSON est incomplet, pour `expect.poll`.
- `enregistrerFiche` : clic sur « Enregistrer », « Entrée enregistrée. », puis **retour de Sveltia à la liste**
  attendu avant de rendre la main.
- `admin.spec.js` et `bandeau.spec.js` : **chaque lecture qui suit un enregistrement passe par `expect.poll`** (titre
  modifié, case validée, fichier téléversé, fiche créée depuis le téléphone) ; la valeur « avant » d'un enregistrement
  est lue dans le dépôt d'essai, plus dans l'OPFS.

### 2. Tests du back-office sur un dépôt d'essai figé

- `tests/donnees/depot-admin/` : réglages (`site.json`) et catalogue (copie figée du 29/11), **deux annales** (une
  relue complète, un brouillon), **trois contenus** d'une collection `essai` (natif, exercice, repris), leurs fichiers
  HTML de quelques centaines d'octets, dossiers de médias vides. Plus aucun fichier du contenu réel n'est copié dans le
  navigateur (avant : jusqu'à 2,9 Mo par fichier).
- Les tests de l'interface (chaque fiche de chaque rubrique s'ouvre, un enregistrement ne change que le champ modifié,
  dépôt depuis un téléphone, notions proposées, « Tester le fichier ») y travaillent.
- Les dépôts factices des tests de construction (`depotFactice`) partent aussi de ces réglages et de ce catalogue
  figés, et non plus de `site.json` et `catalogue/` réels, que `/admin/` modifie.
- **Conformité des données réelles, sans navigateur** : `outils/conformite-admin.js` compare chaque fichier que
  `/admin/` modifie à `admin/config.yml` (JSON lisible, objet ou liste, aucune clé inconnue, format du back-office). Il
  remplace l'ouverture de chaque fiche réelle dans Sveltia et deux tests de `admin.spec.js` (« aucune clé absente de la
  configuration », « format du back-office »). Dans « Publier le site », une étape écrit « Données à aligner sur le
  back-office (n'arrêtent pas la publication) » dans le résumé s'il y a des écarts ; elle ne peut pas échouer. Le test
  `conformite.spec.js` (suite « code ») vérifie le contrôle sur le dépôt d'essai (conforme, puis chaque sorte d'écart
  détectée) et le lance sur les données réelles en notant les écarts en annotation, sans échouer (règle du lot 1e).

### 3. Deux suites de tests

- `tests/suites.js` : la liste des fichiers de chaque suite, avec une ligne de justification chacun ;
  `playwright.config.js` en fait deux projets, `publication` et `code`. `npm test` lance la suite complète,
  `npm run test:publication` la suite « publication ».
- Deux fichiers mixtes sont scindés : le contrôle 20/20 **avant construction**, sur fichiers factices, passe de
  `annale-parfaite.spec.js` à `chaine.spec.js` ; le site factice **avec Umami** passe de `requetes.spec.js` à
  `umami.spec.js`.
- **« Publier le site »** :
  - récupère l'historique complet (`fetch-depth: 0`) ;
  - nouvelle étape « Choisir la suite de tests » : `outils/suite-tests.js` compare `main` au commit de la **dernière
    exécution réussie** de « Publier le site » (API, permission `actions: read` ajoutée). Rien dans `admin/`,
    `outils/`, `gabarits/`, `statique/`, `tests/`, `production/`, `package.json`, `package-lock.json`,
    `playwright.config.js`, `requirements.txt`, `.github/` : suite « publication ». Sinon, ou sans mise en ligne
    réussie connue, ou lancée à la main : suite complète. Le résumé l'écrit (« Tests : suite « publication » (site
    construit), contenu seul depuis la dernière mise en ligne (depuis 6eafc82). ») ;
  - **garde-fou** : la comparaison part de la dernière mise en ligne, pas du commit précédent. Une exécution annulée
    par la file d'attente (commit de code A), puis une exécution pour un commit de contenu B, publie le code de A :
    elle voit A dans la différence et lance la suite complète. Un code non testé ne part jamais en ligne.
- **« Vérifier le code »** (`.github/workflows/verifier.yml`) : `npm test` complet sur chaque pull request vers `main`,
  et sur une poussée vers `main` qui touche aux mêmes chemins (les deux listes sont comparées par un test). Lecture
  seule (`contents: read`), aucun déploiement, aucun commit ; une nouvelle poussée remplace la vérification en cours.
  Il n'empêche pas la publication : une croix rouge sur la pull request ou le commit, et le courriel d'échec.

### 4. Nouvelle tentative en intégration continue

- `retries: 1` quand `CI` est défini, `0` en local. En CI, Playwright écrit aussi `.cache/resultats-tests.json`.
- `outils/rapport-tests.js`, nouvelle étape « Rapport des tests » (après les tests, qu'ils aient réussi ou non) :
  un test réussi à la seconde tentative est listé dans le résumé (« Tests instables : `fichier:ligne` › nom. ») et
  ajouté à `_site/admin/etat.json` parmi les « autres » points à corriger, avant la mise en ligne : le bandeau le
  compte dans « N autres points à corriger », avec sa correction (« Rien à faire pour publier… »).

### 5. Message d'échec utile

- **Résumé** : « ## Publication arrêtée : un test a échoué », « **Catégorie : code, et non contenu.** … », la liste des
  tests en échec (`fichier:ligne` › nom : première ligne de l'erreur), puis « Que faire : 1. Relancez l'exécution :
  onglet Actions de GitHub → cette exécution → bouton Re-run failed jobs. 2. Si l'échec se répète : copiez ce résumé
  (toute cette page) dans une session Claude Code, qui corrigera le code. » Tests qui n'ont pas pu se lancer : même
  explication.
- **Bandeau de `/admin/`** (« Échec : voir le détail ») : il lit l'étape en échec de l'exécution, puis, pour une étape de
  tests, les annotations du test en échec (API publique, sans jeton, deux requêtes au plus par exécution en échec,
  gardées en mémoire). Il affiche « Arrêt sur un test : « [publication] › … » », « Catégorie : code, et non contenu.
  Vos fiches ne sont pas en cause ; le site en ligne n'a pas changé. », puis les deux actions numérotées. Échec pendant
  la construction : « erreur de code ou de structure… le résumé dit quoi corriger » ; autre étape : « incident
  technique probable », avec les deux actions.
- **Guide** (`GUIDE-BACK-OFFICE.md`, partie 9) : « La publication s'arrête sur un test », « Données à aligner sur le
  back-office » ; partie 8 : tests instables et « Vérifier le code ».

### 6. Documentation

`CLAUDE.md` (commandes des deux suites, checklist : chaque nouveau test classé dans `tests/suites.js`), TRAME § 7
(ligne « 1f ») et § 9 (tests de la publication), guide, cette note.

## Classement des tests

Règle : **publication** = vérifie le site construit avec le contenu réel (ce qu'un enregistrement de fiche peut
changer) ; **code** = ne dépend que du code, sur des données d'essai, des dépôts factices ou des réponses simulées.

| Fichier | Suite | Tests | Justification |
|---|---|---|---|
| `pages.spec.js` | publication | 73 | Chaque page construite : `h1`, `lang`, titre, description, focus, sans JavaScript |
| `liens.spec.js` | publication | 1 | Liens de chaque page construite |
| `requetes.spec.js` | publication | 38 | Aucune requête tierce sur chaque page construite (sans Umami) |
| `poids.spec.js` | publication | 35 | Poids de l'accueil (illustration choisie dans /admin/) et des pages |
| `indexation.spec.js` | publication | 2 | `noindex`, `robots.txt`, sitemap du site construit |
| `annale.spec.js` | publication | 7 | Enveloppe de l'annale de référence : son fichier HTML réel, qu'une nouvelle version validée change |
| `annale-parfaite.spec.js` | publication | 2 | Chaque annale publiée à 20/20, enveloppée |
| `catalogue.spec.js` | publication | 9 | Filtres et recherche sur les cartes publiées |
| `contenu.spec.js` | publication | 5 | Contenus natifs publiés |
| `mobile.spec.js` | publication | 39 | 360 px sur chaque page construite |
| `repris.spec.js` | publication | 10 | Contenu repris enveloppé |
| `titre.spec.js` | publication | 20 | Titres de l'accueil (saisis dans Réglages du site) |
| `projeter.spec.js` | publication | 4 | Calque Projeter sur les pages construites |
| `mesure.spec.js` | publication | 5 | Événements de mesure sur l'annale et les pages publiées |
| `admin.spec.js` | code | 20 | `admin/config.yml`, `_site/admin/` copié du paquet, interface de Sveltia sur le dépôt d'essai |
| `bandeau.spec.js` | code | 11 | `admin/admin.js`, état et API simulés, dépôt d'essai |
| `import.spec.js` | code | 4 | `outils/importer.py` sur dépôts factices |
| `construction.spec.js` | code | 19 | Règles de `outils/construire.py` sur dépôts factices |
| `images-annales.spec.js` | code | 20 | Images, crédits, annales et dépôts sur un site factice illustré |
| `chaine.spec.js` | code | 1 | Contrôle 20/20 avant construction, fichiers factices (venu de `annale-parfaite.spec.js`) |
| `umami.spec.js` | code | 1 | Site factice avec Umami configuré (venu de `requetes.spec.js`) |
| `coherence.spec.js` | code | 19 | Règles de construction (filières, notions, thèmes « Bientôt », mentions, sources) : surtout des dépôts factices ; ses vérifications du site réel portent sur le rendu de ces règles, pas sur un contenu (écart n° 1) |
| `conformite.spec.js` | code | 3 | Contrôle de conformité au back-office : code testé sur le dépôt d'essai ; données réelles en annotation seulement |
| `outils-ci.spec.js` | code | 11 | Classement, choix de la suite, workflows lus en YAML, rapport des tests, nouvelles tentatives de l'OPFS |

## Durée de « Construire et tester » (enregistrement de contenu seul)

| Mesure | Chaîne (20/20 + construction) | Tests | Total |
|---|---|---|---|
| **Avant**, GitHub, exécutions n° 16, 18, 19, 20 (2e tentative), toutes de contenu seul | 10 à 17 s (moyenne 14 s) | 85 à 108 s (moyenne 100 s) | **114 s** en moyenne |
| **Avant**, ici, mêmes réglages qu'en CI (4 cœurs, 2 processus, `CI` défini) | 20,1 s | 97,0 s (343 tests) | **117,1 s** |
| **Après**, ici, mêmes réglages, suite « publication » | 19,6 s | 58,2 s (250 tests) | **77,8 s** (**–34 %** ; tests seuls –40 %) |

La chaîne ne change pas : elle contrôle le contenu (20/20 de chaque annale, construction). Sur GitHub, le gain
attendu est du même ordre (environ 114 s → 75 s) ; il se lira dans le résumé du premier enregistrement après la fusion
(« Tests (suite « publication ») : N réussis, en N s. »). Les nouvelles étapes coûtent environ 1 s ; l'historique
complet ajoute quelques secondes à la récupération du dépôt, hors chaîne et tests.

## Testé

- `npm test` : **359 tests verts**. Suite « publication » seule (`npx playwright test --project=publication`) :
  250 verts ; suite « code » : 109.
- **Tests du back-office répétés 20 fois de suite** (`npx playwright test tests/admin.spec.js tests/bandeau.spec.js
  --repeat-each=20`, 2 processus, sans nouvelle tentative) : **620 exécutions, toutes vertes** (31 tests : 20 de `admin.spec.js`, 11 de `bandeau.spec.js`, chacun 20 fois),
  en 4 min 11 s, sans aucune nouvelle tentative (`retries` vaut 0 en local). Avant la correction, la seconde
  concurrence (retour de Sveltia à la liste) faisait échouer « enregistrement : seul le champ modifié change » à chaque
  passage sur le dépôt d'essai.
- Choix de la suite sur l'historique réel : depuis `8e1d037` ou `b37cca0` (enregistrements du 29/11) → suite
  « publication » ; depuis `2c09a1f` ou `2d3949b` (avant la fusion du lot 1e) → suite complète (`admin/`, `outils/`,
  `.github/`… modifiés). Un dépôt git d'essai vérifie le cas « exécution annulée » dans `outils-ci.spec.js`.
- Workflows : **lus en YAML par `outils-ci.spec.js`** (déclencheurs, permissions, ordre des étapes, commande de test
  selon la suite, garde-fou, chemins identiques à ceux de `outils/suite-tests.js`, aucune étape de publication dans
  « Vérifier le code »). Ils ne peuvent pas tourner depuis cette session : leur premier passage réel est la recette.
- Rapport des tests : un échec, un test instable et l'absence de rapport, sur des rapports JSON construits par le test ;
  le rapport réel de la mesure « avant » (343 tests) donne « Tests (suite complète) : 343 réussis, en 96 s. ».
- Bandeau : échec sur un test (nom, catégorie, deux actions, deux requêtes sans jeton, une seule fois), échec de
  construction, test instable compté parmi les autres points, sur des réponses simulées reprises de l'exécution n° 20.

## Recette à faire par Sébastien

1. Sur la pull request : la coche **« Vérifier le code / Tests complets »** apparaît et passe au vert.
2. Après la fusion : la première publication (code modifié) lance la **suite complète** ; son résumé le dit
   (« Tests : suite complète (code et site), code modifié : … »).
3. Enregistrer une fiche dans `/admin/` : la publication suivante dit « Tests : suite « publication » (site
   construit), contenu seul… » ; noter la durée de « Construire et tester » (attendu : environ 40 s de moins qu'avant).
4. Facultatif : déposer un brouillon de contenu sur une branche et ouvrir une pull request : seule « Vérifier le
   code » tourne (« Publier le site » ne tourne que sur `main`).

## À faire par Sébastien

1. **Recette** ci-dessus.
2. Le courriel « Only notify for failed workflows » (partie 8 du guide) couvre aussi « Vérifier le code » : rien à
   régler.
3. **Trancher** les écarts ci-dessous et ceux des annexes.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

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
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe B, n° 13), repris dans
    « Vérifier le code ».

---

# Annexe A : écarts du lot 1e encore ouverts

Ceux du lot 1e (NOTE de la PR n° 9), tous encore ouverts. Le n° 12 (tests de page bloquants) est atténué : un contenu
imprévu qui casse une page arrête toujours la publication, mais le résumé et le bandeau le disent désormais (test en
échec, catégorie code, relancer puis transmettre).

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

# Annexe B : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe C (double construction dans l'Action) est résolu par le lot 1e.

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

# Annexe C : écarts du lot 1c encore ouverts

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

# Annexe D : écarts du lot 1b encore ouverts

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

# Annexe E : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris (exception de `tests/liens-connus.json`). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
