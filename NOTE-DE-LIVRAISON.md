# Note de livraison — lot 1i : mesure d'audience GoatCounter

Branche `claude/lot-1i-goatcounter`, repartie de `main` (`128d273`). Décision de Sébastien du 10/12/2026 (contexte
projet § 8 et § 10) : GoatCounter à la place d'Umami Cloud (6 mois d'historique en gratuit). `npm test` (suite
complète) : **972 tests, tous verts** (4 min 54 s, sans réseau). `npm run test:critere` : **vert** sur les trois
dépôts factices. **Aucune nouvelle dépendance.**

## Fait

- **`statique/mesure.js`** (nouveau, 71 lignes, servi sous `_/mesure.js`) : compteur GoatCounter écrit pour le site,
  selon l'interface `/count` documentée par GoatCounter (image 1×1 en GET), et la même interface JavaScript que
  `count.js` (`window.goatcounter.count({ path, title, event })`). Une page vue : chemin **sans paramètres ni ancre**
  (le texte d'une recherche `?q=` n'est jamais transmis), titre, provenance **sans paramètres**, taille d'écran,
  marqueur robot de `count.js` (GoatCounter écarte les navigateurs pilotés). Rien n'est envoyé depuis `localhost`,
  `127.0.0.1` ou un fichier local (réglage `allow_local` pour les tests).
- **Balise** (`gabarits/base.html`, `gabarits/_enveloppe.html`, donc aussi contenus repris et annales) :
  `<script src="…/_/mesure.js" data-goatcounter="https://<code>.goatcounter.com/count" defer>`, seulement si
  `site.json` → `goatcounter` contient un code.
- **Événements** (`statique/commun.js`) : les 5 mêmes noms (`annale-entrainement`, `annale-examen`,
  `annale-copie-corrigee`, `annale-impression`, `projeter`), envoyés par `goatcounter.count({ path: nom, title:
  <identifiant de la page>, event: true })`, sans provenance.
- **Construction** (`outils/construire.py`) : `goatcounter` = code du compte (minuscules, chiffres, tirets, sans
  tiret au début ni à la fin) ; `umami` et `umami_script` ne sont plus lus (ignorés s'ils restent dans un
  `site.json`) ; résumé de publication et bilan : « Mesure d'audience : GoatCounter / aucune ».
- **`/admin/`** (Réglages du site) : champ **Code GoatCounter** à la place des deux champs Umami.
- **Mentions légales et À propos** : GoatCounter, sans cookie ni bandeau, hébergé dans l'UE, statistiques globales,
  recherche et paramètres non transmis.
- **Documentation** : `GUIDE-BACK-OFFICE.md` § 7 réécrit (création du compte en 5 étapes, 6 chiffres à lire, export
  CSV trimestriel) ; `TRAME.md` (§ 1, § 2, § 3, § 7 lot 1i, § 8, § 9) ; `CLAUDE.md` (règle « public mineur ») ;
  `DESIGN.md` ; `README.md`.
- `site.json` et `tests/donnees/depot-admin/site.json` : `umami_script` retiré ; `goatcounter` non renseigné (compte
  à créer par Sébastien) : **aucune mesure tant qu'il est vide**.

## Testé

- `tests/goatcounter.spec.js` (remplace `tests/umami.spec.js`, suite « code ») sur un site factice avec un code et un
  compteur simulé : balise sur chaque page, **seul hôte extérieur contacté : `<code>.goatcounter.com`**, une page vue
  par page ; contenu exact d'une page vue (chemin sans `?q=`, provenance sans paramètres, robot signalé, aucune autre
  donnée) ; événement `projeter` ; aucun envoi depuis `127.0.0.1`.
- `tests/construction.spec.js` : balise sur chaque page (contenus repris compris) et `_/mesure.js` copié ; code
  invalide refusé (adresse complète, majuscules, sous-domaine, tiret en tête, `_`, nombre) ; anciens réglages Umami
  ignorés sans erreur.
- `tests/mesure.spec.js` : les 5 événements via `window.goatcounter.count` simulé ; sans GoatCounter, rien ne casse.
- `tests/requetes.spec.js` : sans code, aucune page ne cite `goatcounter`, `mesure.js` ni `umami`.

## À faire par Sébastien

1. Créer le compte GoatCounter et saisir son code dans **Réglages du site** (`GUIDE-BACK-OFFICE.md` § 7).
2. Vérifier dans le tableau de bord qu'une visite depuis le téléphone apparaît, puis un événement (bouton Projeter).
3. Une fois par trimestre : export CSV.
4. À la bascule du domaine : Search Console et Bing Webmaster Tools (lot 1-B) ; **rien à changer** dans GoatCounter.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

1. **`count.js` non utilisé** : le script officiel est chargé depuis `gc.zgo.at` (un second hôte tiers, et un
   programme tiers exécuté sur les pages d'élèves). `mesure.js` reprend son comportement utile (page vue, événements,
   robots, pas de comptage local) en 71 lignes. Contrepartie : pas de comptage automatique des clics
   `data-goatcounter-click` (non utilisé) ni des changements d'adresse sans rechargement (non utilisé : le site est
   statique). Si GoatCounter change son interface `/count`, elle est annoncée stable et une nouvelle adresse serait
   créée.
2. **Recherches du catalogue** : avec Umami, elles se lisaient dans les adresses vues (`?q=`). Elles ne sont plus
   transmises (texte saisi par des élèves) ; les pages de catalogue filtrées comptent comme `/catalogue/`.
3. **Bloqueurs de publicité et filtres d'établissement** : GoatCounter peut y figurer ; c'est un sous-comptage, sans
   effet sur le site.

# Annexe 0 : note de livraison du lot 3a (sous-familles et pages de thème allégées)

Branche `claude/gifted-mccarthy-1rs5w8`, repartie de `main` (`c417e95`, après le lot 1-A, PR n° 15). Pull request du
lot : n° 17. Prompt : `prompts/LOT-3A.md` (décisions de Sébastien du 9/12). `npm test` (suite complète) :
**921 tests, tous verts** (5 min 06 s, sans réseau). Critère d'acceptation (`npm run test:critere`) : **suite « publication » verte sur les trois dépôts factices**. **Aucune nouvelle dépendance.**

## En chiffres

- **Familles déclarées** : 14 (8 en mécanique, 3 en énergie, 3 en numérique), modifiables dans `/admin/` (Thèmes).
- **Thèmes présentés par familles** (plus de 15 contenus publiés) : **Mécanique** (63 contenus) et **Énergie** (22).
  **Numérique** (13 contenus) garde sa page en liste : ses familles sont déclarées et s'afficheront au 16e contenu
  publié (écart n° 1). Systèmes (9) et Habitat (8) : inchangés.
- **Contenus par famille** (contenus publiés, pages de module exclues) :

  | Thème | Famille | Contenus | Répartition | Tuile vers |
  |---|---|---|---|---|
  | Mécanique | Statique et actions mécaniques | 14 | 5 cours · 9 exercices | `/mecanique/statique-actions/` |
  | Mécanique | Résistance des matériaux | 13 | 3 cours · 7 exercices · 3 études de cas | `/rdm/` |
  | Mécanique | Cinématique | 14 | 2 cours · 12 activités | `/cinematique/` |
  | Mécanique | Liaisons et schémas cinématiques | 9 | 1 cours · 8 exercices | `/schemacinematique/` |
  | Mécanique | Frottement et roulement | 7 | 1 cours · 6 activités | `/frottement-et-roulement/` |
  | Mécanique | Cotation et métrologie | 3 | 3 exercices | `/mecanique/cotation-metrologie/` |
  | Mécanique | Transmission et transformation de mouvement | 2 | 2 exercices | `/mecanique/mouvement/` |
  | Mécanique | Études de systèmes | 1 | 1 exercice | `/etude-systeme-dechargement-et-levage-de-linge/` |
  | Énergie | Énergétique | 16 | 1 cours · 1 formulaire · 14 activités | `/energetique/` |
  | Énergie | Rendements et ressources | 4 | 4 exercices | `/energie/rendements-ressources/` |
  | Énergie | Énergie électrique | 2 | 2 exercices | `/energie/energie-electrique/` |
  | Numérique (non affiché) | Réseaux et codage | 8 | 1 cours · 5 exercices · 1 QCM · 1 étude de cas | — |
  | Numérique (non affiché) | Capteurs et conversion | 3 | 3 exercices | — |
  | Numérique (non affiché) | Logique et algorithmique | 2 | 2 exercices | — |

  Aucune collection de Mécanique ni d'Énergie n'est sans famille : pas de tuile « Autres » aujourd'hui.
- **Pages créées** : 5 pages de famille (`/mecanique/statique-actions/`, `/mecanique/cotation-metrologie/`,
  `/mecanique/mouvement/`, `/energie/rendements-ressources/`, `/energie/energie-electrique/`) ; les 6 autres familles
  affichées ont une seule collection, leur tuile mène à la page de la collection. Pages `/mecanique/` et `/energie/`
  refaites (tuiles, aucune carte : 6,7 ko et 3,8 ko de HTML). 4 pages de correspondance (doublons). **7 pages de module sorties du
  sitemap** (toujours publiées).
- **Site** : 109 pages, 115 contenus publiés (117 avant : les 2 versions reprises remplacées sont en brouillon).

## Fait

### 1. Familles (M1)

- `catalogue/themes.json` → `familles` : `{id, nom, collections, ordre (facultatif), illustration (facultative)}`,
  rangées par `ordre` puis dans l'ordre du fichier. Rubrique **Thèmes** du back-office : liste **Familles**
  (identifiant au format contrôlé, nom, collections une par ligne, ordre, illustration avec son crédit).
- **Construction arrêtée**, avec la correction à faire (« À faire : … » dans le résumé de publication et la console),
  si une famille cite une collection sans dossier `contenus/<collection>/`, si une collection est rangée dans deux
  familles, ou si un identifiant de famille est invalide, en double, ou `autres` (réservé).
- `contenu.json` → `famille` (champ **Famille** du back-office) : surcharge la famille de la collection (une famille du
  thème du contenu, ou `autres`) ; une famille inconnue est ignorée et signalée « à compléter ». Une collection rangée
  dans une famille d'un autre thème que ses contenus est signalée (« Autres », sans arrêt).
- Données réelles : les familles décidées le 9/12, sous des noms que j'ai choisis (écart n° 2).

### 2. Page du thème à tuiles (M2) et page de famille (M3)

- Thème de **plus de 15 contenus publiés** qui a des familles (`SEUIL_FAMILLES`) : nouveau gabarit `theme` — titre sur
  rail (avec « 8 familles · 63 contenus »), planche du thème, **une tuile par famille** ayant des contenus publiés :
  bandeau typographique (ou l'illustration de la famille, publiée au format des cartes, avec son crédit), nom,
  nombre de contenus, répartition par type, trois titres d'exemple ; toute la tuile est un lien. Puis **« Autres »**
  (contenus sans famille), puis une tuile « Annales » si le thème en a. **Aucune carte de contenu.** Sinon, la page du
  thème reste en liste (gabarit `liste`, inchangé).
- **Page de famille** `/<thème>/<famille>/` (gabarit `famille`) : fil d'Ariane (thème, famille), titre sur rail, puis
  les sections **Cours, Formulaires, Exercices et activités, QCM, Études de cas**. Titre « <Famille> — <Thème court> »
  et description générée (thème, répartition, trois titres) : uniques. Dans le sitemap.
- **Famille d'une seule collection** (tous ses contenus publiés en viennent) : pas de page, sa tuile mène à la page de
  la collection.

### 3. Ordre (M3, S1)

- Une collection et une famille suivent le même ordre : cours, formulaires, exercices et activités, QCM, études de
  cas ; dans chaque type, niveau croissant (sans niveau en dernier) ; à égalité, la place dans `ordre` de
  `collection.json` (l'ordre d'origine du dépôt, écrit par la reprise), puis le titre ; dans une famille, ensuite,
  l'ordre des collections de la famille. Précédent / suivant et catalogue suivent.

### 4. Catalogue (M4) et accueil (S2)

- Filtre **Famille**, sous Thème : il n'apparaît que lorsqu'un thème présenté par familles est choisi, avec ses
  familles ; changer de thème retire la famille. Adresse `?theme=mecanique&famille=rdm` ; une famille sans son thème
  (ou d'un autre thème) est ignorée. Sans JavaScript, comme les autres filtres : toutes les cartes, filtres masqués.
- Accueil : sous les exemples d'un thème présenté par familles, « 8 familles · 63 contenus ».
- Correctif au passage : les nombres des filtres ne se coupent plus sur deux lignes (« 1 / 3 »).

### 5. Pages de module (M5)

- Toujours publiées (les adresses `?ex=` fonctionnent), sans carte, non comptées ; **retirées du sitemap**.

### 6. Doublons (M6)

- `exercices/ajustements` → `ajustement/ajustements` ; `exercices/pied-a-coulisse-et-micrometre` →
  `pied-a-coulisse-lecture-vernier/pied-a-coulisse-et-micrometre` (leur surcharge de thème « systèmes » retirée : ils
  prennent celui de leur nouvelle collection, mécanique, famille Cotation et métrologie).
- Versions reprises remplacées (`ajustement/ajustement`, `pied-a-coulisse-lecture-vernier/pied-a-coulisse-lecture-vernier`)
  passées en **brouillon**, pas supprimées. Nouveau champ `anciennes_adresses` (back-office : **Anciennes adresses**) :
  la construction écrit une page de correspondance noindex, hors du sitemap, à l'ancienne adresse de la version
  reprise et à l'adresse `exercices/…` ; une adresse encore publiée n'est pas écrasée, elle est signalée.
- `exercices/reseaux-informatiques-…` → `reseau-informatique/` (toujours en brouillon).
- `exercices/ajustements-2` et `medias/depots/ajustements-2.html` : supprimés. La collection `exercices` reste (vide,
  sans page) : c'est la collection par défaut du dépôt rapide.

### 7. Tests (suite « code », `tests/familles.spec.js`)

- Sur un dépôt factice (catalogue du dépôt d'essai figé, 19 contenus en mécanique, un module, une famille
  d'énergie sous le seuil) : refus de la construction (collection inconnue, rangée deux fois, identifiant réservé ou en
  double), collection d'un autre thème signalée ; tuiles (ordre, comptes, répartition, exemples, liens, tuile
  cliquable, aucune carte, moins de 300 Ko, sans JavaScript) ; thème sous le seuil en liste ; page de famille (fil
  d'Ariane, sections, ordre), page de collection dans le même ordre, « Autres » (surcharge, famille inconnue
  signalée) ; sitemap, titres et descriptions uniques, pas de page pour une famille d'une seule collection ; module
  hors du sitemap et `?ex=` ; filtre Famille ; anciennes adresses ; accueil.
- Suite « publication » : le sitemap exclut les pages de module ; les pages de famille (lues dans l'état de la
  publication) rejoignent les pages de TRAME § 3 vérifiées (h1, langue, titre, description, focus, sans JavaScript).
- Back-office : l'identifiant d'une famille rejoint les motifs admis sur un champ requis (comme l'identifiant d'une
  fiche).

## Testé

- `npm test` : 921 tests, tous verts (5 min 06 s, sans réseau).
- `npm run test:critere` : suite « publication » verte sur les trois dépôts factices.
- À l'œil (Chromium, 1280 et 360 px) : `/mecanique/`, `/mecanique/statique-actions/`,
  `/catalogue/?theme=mecanique&famille=rdm`, accueil.

## À faire par Sébastien

1. **Relire les familles** dans `/admin/` (Thèmes) : noms, ordre des tuiles. Le **seuil de 15** laisse Numérique en
   liste (écart n° 1).
2. **Avant de supprimer ou de renommer une collection** sur GitHub, la retirer de sa famille : sinon la publication
   s'arrête (écart n° 3).
3. **Illustrations des familles** : lot 3b (le champ existe, avec son crédit).
4. **Types de deux QCM d'Énergétique** (« activités » selon l'ancienne carte, écart n° 6 du lot 1-A) : ils
   apparaissent dans « Exercices et activités » ; les passer en QCM dans le back-office si c'est mieux.
5. **Restes du lot 1-A** : vérifier les 10 contenus repris listés au lot 1-A ; filière Bac Pro MSPC inactive alors que
   des pages la visent (signalé dans le bandeau) ; 3 brouillons de SchemaCinematique ; débordements à 360 px et
   fichiers lourds des anciens dépôts ; LABO-TP-chaine-information (contenu ou Labo) ; notions des mots-clés sans
   notion ; descriptions générées. Les images `calculatrice-scientifique-…webp` d'« Ajustements » et « Pied à coulisse »
   (non publiées, sans crédit) : à garder seulement avec la licence Pexels ou Unsplash et l'adresse de leur page.
6. **Correction de la note du lot 1-A** : le thème d'une collection ne se corrige **pas** dans le back-office
   (`collection.json` n'y est pas éditable) : sur GitHub, ou, pour un contenu, champ Thème de sa fiche. L'« ordre de la
   collection Statique » (point 6 du lot 1-A) est sans objet : l'ordre est désormais automatique (cours d'abord).
7. **Trancher** les écarts ci-dessous et ceux des annexes.

## Écarts avec TRAME, DESIGN, CLAUDE.md et le prompt

1. **Numérique sous le seuil** : 13 contenus publiés (le prompt l'annonçait parmi les thèmes de plus de 15). Règle
   appliquée à la lettre : pas de tuiles pour Numérique ; ses familles sont déclarées et apparaîtront au 16e contenu
   publié (par exemple en publiant le brouillon des réseaux informatiques, puis deux autres). Le seuil est une
   constante (`SEUIL_FAMILLES` dans `outils/construire.py`) : à changer si vous le souhaitez.
2. **Noms des familles** choisis par moi (le prompt donnait les identifiants) : Statique et actions mécaniques,
   Résistance des matériaux, Cinématique, Liaisons et schémas cinématiques, Frottement et roulement, Cotation et
   métrologie, Transmission et transformation de mouvement, Études de systèmes, Énergétique, Rendements et
   ressources, Énergie électrique, Réseaux et codage, Capteurs et conversion, Logique et algorithmique. Modifiables
   dans le back-office.
3. **Une erreur de famille arrête la publication**, comme demandé (« fait échouer la construction ») ; c'est la seule
   saisie du back-office qui puisse le faire, contrairement à la règle du lot 1e (une erreur de contenu retient sa
   fiche). Le message dit quoi corriger, et le guide prévient. Alternative possible : ignorer la collection inconnue
   et la signaler.
4. **Formulaires** (non cités par le prompt) : rangés juste après les cours, dans leur propre section.
5. **`ordre` de `collection.json`** ne fait plus que départager (type et niveau d'abord, S1) : l'ordre écrit par la
   reprise ne fait plus passer un QCM avant un exercice, et `cadre-velo` (en tête de Statique) vient après les cours.
   Un contenu sans niveau passe après ceux qui en ont un : `cadre-velo` (niveau 3), seul exercice de Statique à niveau,
   reste le premier des exercices.
6. **Tuile « Annales »** sur la page d'un thème à familles qui a des annales (aucune aujourd'hui), vers `/annales/` :
   l'ancienne page de thème montrait les cartes de ses annales.
7. **Fil d'Ariane des contenus** inchangé (thème, collection, contenu) : il ne passe pas par la famille.
8. **Illustration d'une famille** publiée au format des cartes (16/9, sans traitement en niveaux de gris) : le
   traitement définitif est au lot 3b.
9. **Pages de module** hors du sitemap mais toujours indexables (pas de `noindex`) quand le site le sera ; le prompt
   ne demandait que le sitemap.
10. **Anciennes adresses** : champ visible du back-office (pour les prochains doublons), au format
    `collection/identifiant` ; une redirection ne vise qu'un contenu qui a sa page (pas un exercice `?ex=`).
11. **Résumé d'une publication arrêtée** : une erreur qui porte sa correction (une famille) affiche « À faire : … »
    au lieu de « à transmettre telle quelle dans une session Claude Code ».

---

# Annexe A : écarts du lot 1-A encore ouverts

Note du lot 1-A (PR n° 15), section « Écarts ». Le n° 7 du lot 1-A (démonstrations en brouillon) reste valable.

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

# Annexe B : écarts du lot 1h encore ouverts

Ceux du lot 1h (NOTE de la PR n° 14), toujours ouverts.

1. **Tests de site d'essai classés « code »** : `contenu`, `catalogue`, `repris`, et aussi `annale` et `mesure` (déjà
   sur un site d'essai, restés en « publication » au correctif du lot 1g). Ils ne dépendent plus du contenu : un
   commit de contenu seul ne les lance plus, la suite complète (code modifié, pull request) si. **À valider.**
2. **Images d'un dossier de fiche publiées sous `/medias/fiches/<dossier>/`** (adresse nouvelle, « medias » est un
   nom réservé) ; celles de `medias/cartes/` gardent la leur.
3. **Liens du corps d'un fichier autonome plus vérifiés par les tests** : seule l'enveloppe l'est ; un fichier déposé
   est contrôlé au dépôt (`outils/annale.py`), un contenu repris ne l'est plus. Le lien cassé connu de `cadre-velo`
   (annexe K, n° 2 du lot 0) reste, sans exception à tenir à jour (`tests/liens-connus.json` supprimé).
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
12. **Écart n° 2 du correctif du lot 1g** : résolu par le lot 1h (annexe D mise à jour).

---

# Annexe C : écarts du lot 2 encore ouverts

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

# Annexe D : écarts du correctif du lot 1g encore ouverts

Ceux de la note du correctif (PR n° 12).

1. **CLAUDE.md, « Les pages s'affichent sans JavaScript »** : pour un fichier autonome, seule l'enveloppe est garantie
   (avis « sans JavaScript »). Le gabarit des exercices avec cours construit l'accueil par script. **Lot 2** : le
   gabarit v2 a un accueil statique, et l'import signale « accueil construit par script » ; reste à régénérer les
   fichiers concernés (écart n° 1 du lot 2).
2. ~~Tests encore liés au contenu réel dans la suite « publication »~~ : **résolu par le lot 1h** (sites d'essai,
   règle « la suite publication passe sur un dépôt sans contenu », critère d'acceptation sur trois dépôts factices).

---

# Annexe E : écarts du lot 1g encore ouverts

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

# Annexe F : écarts du lot 1f encore ouverts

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
11. **Avertissement de l'Action** sur `actions/cache@v4` (Node.js 20) : toujours là (annexe H, n° 13), repris dans
    « Vérifier le code ».

# Annexe G : écarts du lot 1e encore ouverts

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

# Annexe H : écarts du lot 1d encore ouverts

Ceux du lot 1d (NOTE de la PR n° 6), toujours ouverts. Le n° 15 de l'annexe I (double construction dans l'Action) est résolu par le lot 1e.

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

# Annexe I : écarts du lot 1c encore ouverts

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
  - n° 15, double construction dans l'Action.

**N° 13, 14 et 16** (Umami) : **sans objet** depuis le lot 1i (GoatCounter).

**N° 12**, notions en saisie libre : **résolu** par le lot 1d.

À faire depuis le lot 1c :
- confirmer l'annale existante (origine, source, statut `relu`, `afficher_origine`) ;
- remplir les mentions légales ;
- créer le compte GoatCounter (lot 1i, guide § 7) ;
- ajouter les premières images ;
- dans le projet Claude, `id` ou `name` des champs du gabarit et ligne de crédit dans le fichier ;
- autorisation de la DGESCO (TRAME § 13).

# Annexe J : écarts du lot 1b encore ouverts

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

# Annexe K : écarts du lot 0 encore ouverts (TRAME § 13)

- **n° 2 Liens d'origine des contenus repris** : `cadre-velo.html` cite `cours-statique-analytique.html`, cassé
  tant que le cours n'est pas repris. Depuis le lot 1h, les tests ne vérifient plus les liens du corps d'un fichier
  autonome (`tests/liens-connus.json` supprimé). **À trancher pour le lot 1.**
- **n° 3 Hauteur du titre d'accueil** : hauteur du plus long des six titres, sans saut. **À choisir.**
- **n° 5 Champs ajoutés au lot 0** : `origine`, `hebergeur`, `editeur` en objet (désormais facultatif),
  `court`, `niveau` et `duree_min` facultatifs. **À valider.**
