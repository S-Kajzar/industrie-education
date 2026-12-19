# Consignes pour Claude Code — industrie.education

## Sources de vérité

1. `TRAME.md` : le cahier des charges. Il fait foi.
2. `DESIGN.md` : tout ce qui se voit. Les valeurs sont codées dans `statique/commun.css`, nulle part ailleurs.
3. `prompts/LOT-<n>.md` : le lot de la session.

Ce qui n'est pas décrit n'est pas à faire. Une contradiction entre ces documents et le code se **signale** dans
la note de livraison du lot (`livraisons/<lot>.md`) ; on ne la tranche pas seul. Les décisions se prennent hors de ce dépôt, avec Sébastien.

## Méthode

- Une session = un lot = une pull request. À la fin : tests verts, note de livraison du lot écrite dans
  `livraisons/<lot>.md` (fait, testé, à faire par Sébastien, écarts), puis on s'arrête.
- Notes de livraison : une par lot, dans `livraisons/<lot>.md` (ex. `livraisons/lot-1i.md`), pour éviter les conflits
  entre pull requests. `NOTE-DE-LIVRAISON.md` n'est plus complété : il garde l'historique des lots passés.
- Commencer par lire `TRAME.md`, `DESIGN.md` et le prompt du lot. Proposer un plan court avant d'écrire du code.
- Petites étapes vérifiables ; lancer les tests après chaque étape.

## Règles non négociables

- **Public mineur** : aucun cookie, aucune donnée personnelle, aucune requête vers un tiers. Seule exception :
  le compteur GoatCounter (lot 1i), et seulement si `site.json` → `goatcounter` contient un code : `_/mesure.js`,
  servi par le site, envoie une image 1×1 à `https://<code>.goatcounter.com/count` (chemin sans paramètres, titre,
  provenance sans paramètres, taille d'écran ; événements : nom et identifiant de page). Même exception pour Umami Cloud
  si `site.json` → `umami` contient l'ID du site : le même `mesure.js` envoie les mêmes données en POST à
  `https://gateway.umami.is/api/send` (plus la langue). Jamais de script tiers (`cloud.umami.is/script.js`,
  `gc.zgo.at`). Google Analytics 4 (décision de Sébastien du 19/12/2026, qui remplace « jamais de cookie ni de bandeau,
  jamais Google Analytics ») : seulement si `site.json` → `ga4` contient un ID de mesure, et seulement après « Accepter »
  sur le bandeau de `mesure.js` (« Refuser » aussi simple, choix gardé 6 mois sans cookie, bouton « Cookies » pour le
  changer). Avant la réponse ou après un refus : aucune requête vers Google, pas de mode consentement avancé. C'est le
  seul script tiers (`googletagmanager.com/gtag/js`), adresse de page sans paramètres, signaux Google coupés. Aucun
  autre cookie, aucun autre traceur. Lot 3s : le formulaire « Signaler une erreur »
  envoie, au seul clic sur « Envoyer », la page, le type, l'endroit et le message à l'adresse de `site.json` →
  `signalement` (service `signalement/`), et rien d'autre ; aucune requête au chargement. Pas de Google Fonts, pas de CDN : les
  polices et bibliothèques sont copiées dans le dépôt. Le back-office `/admin/` (Sveltia CMS) est une exception
  documentée, hors du site public : un adulte seul s'y connecte, sans aucune donnée de visiteur. Ses seuls hôtes
  autorisés sont `api.github.com` (lecture et commits), `avatars.githubusercontent.com` (avatar du compte connecté)
  et `cdn.jsdelivr.net` (polices de l'interface) ; tout le reste est servi par le site ou coupé (`gabarits/admin.html`).
- **Préproduction non indexée** tant que `site.json` → `indexable` vaut `false`.
- **Jamais de couleur, police ou épaisseur de trait en dur** dans un gabarit : uniquement les jetons de
  `commun.css`. Jamais de texte jaune sur fond clair.
- **Contenus repris** : le corps d'un `index.html` repris n'est pas modifié (seulement enveloppé, voir TRAME § 5).
- **URL** : une fois le domaine posé (lot 1), aucune URL publiée ne change. Ajouter une redirection si besoin.
- Le dossier `_site/` est généré : ne jamais le modifier à la main ni le versionner.
- Pas de nouvelle dépendance sans la justifier dans la note de livraison.
- **Images** (lot 1e) : chaque image porte son crédit dans la fiche qui l'utilise, sous la liste fermée de
  licences : domaine public, CC0, œuvre personnelle de Sébastien, autorisation écrite (avec sa référence), ou, depuis
  le lot 1h, licence Pexels ou Unsplash (avec l'adresse de la page de la photo sur pexels.com ou unsplash.com), et depuis
  le 11/12/2026 licence Pixabay (adresse sur pixabay.com ; photos de l'accueil fournies par Sébastien). À
  défaut, Sébastien peut cocher la case « J'accepte le risque : image publiée sans crédit » : l'image est publiée et
  listée « à régulariser ». La case ne couvre que l'absence de crédit : jamais d'image générée par IA, ni d'autre
  banque d'images que Pexels, Unsplash et Pixabay (Freepik, Adobe Stock, Shutterstock…), ni de copie Gallica. Claude
  n'ajoute aucune image lui-même et ne coche jamais cette case. Une image ne retient jamais sa fiche : sans crédit ni
  case cochée, elle n'est pas publiée (bandeau typographique).
  Exception (décision de Sébastien, 10/12/2026) : l'image de carte d'une annale est tirée du sujet lui-même (photo ou
  rendu 3D en couleur d'une partie technique du système, sans logo, marque lisible ni personne reconnaissable). Claude
  la choisit et la pose, sous la licence du sujet (`cc-by-nc-sa-2.0-fr` ou `etalab-2.0`), avec l'adresse du sujet
  d'origine en source.
  Règle des cartes (décision de Sébastien, 11/12/2026, PR #35 puis lot « illustrations-toutes-cartes ») : toute carte
  de contenu, existante ou à venir, porte une image tirée de l'exercice natif (son fichier HTML ou l'ancien site
  d'origine), représentative du système ou de la notion étudiée : de préférence la vignette de carte de l'ancien
  site, sinon le dessin ou schéma principal de l'exercice. Claude la choisit et la pose (`medias/cartes/<collection>-<id>.webp`,
  complétée en blanc au format 16/9), licence `oeuvre-personnelle`, auteur « industrie.education », source = page de
  l'ancien site. Sont écartées : photos de produits ou d'ouvrages réels (auteur inconnu), images avec marque ou logo
  lisible, personnes reconnaissables, graphiques repris d'un organisme tiers. Sans image conforme, la carte garde son
  bandeau. Chaque ajout est listé dans la PR pour que Sébastien retire ce qui ne serait pas de lui.
  Exception (décision de Sébastien, 12/12/2026, lot « illustrations-energetique ») : quand le schéma de l'exercice fait
  « scan bas de gamme », la carte peut porter une photo Pixabay de la banque fournie par Sébastien
  (`medias/illustrations/bandeau-*.jpg`), représentative du système ou de la notion. Claude la recadre en 16/9
  (`medias/cartes/<collection>-<id>.jpg`, marques masquées autant que possible), licence `pixabay`, auteur = compte
  Pixabay, source = page de la photo sur pixabay.com. Les photos de la banque ne servent qu'à ça et aux tuiles ;
  jamais d'image générée par IA, même déposée dans la banque.
- **Annales, jusqu'à un nombre critique de sujets en ligne** (décision de Sébastien du 10/12/2026, maintenue après
  l'ouverture aux moteurs le 12/12/2026) : une annale produite depuis S-Kajzar/annales-d-pot qui passe les contrôles
  et le 20/20 est publiée directement, sans relecture préalable. Claude la verse sur `main` (fiche au statut `relu`,
  ou dépôt avec « Déjà relus et testés » coché), sans pull request ni validation dans le back-office. Sébastien relit
  en ligne et signale les corrections. Le titre de la fiche commence par la filière et l'année (« Bac STI2D 2025 - Station
  d'épuration et dégrilleur », 60 caractères au plus, décision de Sébastien du 19/12/2026) ; le fichier HTML, lui, reste neutre. Quand Sébastien estime
  le nombre critique atteint, il le dit et la règle ci-dessous redevient la seule.
- **Relecture humaine** : une annale ou un article au statut `brouillon` n'est jamais publié. Les réponses
  attendues d'une annale ne sont jamais publiées sans le statut `relu` posé par Sébastien. Claude ne pose jamais le
  statut `relu`. Seul Sébastien le pose, depuis le back-office. L'import des fichiers déposés (`outils/importer.py`)
  ne pose `relu` que si Sébastien a coché la case « Déjà relus et testés : publier dès l'import » dans le dépôt (et
  si le fichier passe les contrôles et le 20/20) ; Claude ne la coche jamais. Sinon, l'import crée des brouillons.
- **Référencement** : aucune page créée seulement pour se classer ; aucune génération d'articles en masse. Titres des
  fiches (19/12/2026) : annale « <filière> <année> - <système> » (l'adresse sujet-corrige-… en est tirée), cours ou
  exercice avec le mot que tape l'élève, notion d'abord (« Torseur d'action mécanique : cours »). Tout nouveau champ
  d'une fiche se déclare dans `admin/config.yml` (champ caché au besoin), sinon l'alignement de l'import le supprime.
- **Thème sombre des exercices** (décision de Sébastien, 11/12/2026) : tout exercice ou annale produit à partir de
  `production/gabarit-exercice-interactif.html` garde le repère `<meta name="ie-theme" content="clair sombre">`, le script
  de thème et les jetons sombres du gabarit, sans couleur en dur dans le contenu (DESIGN § 2 bis). Les contenus déjà
  publiés ne sont pas transformés tant que Sébastien ne l'a pas demandé.

## Langue

- **Pas de tiret long** (décision de Sébastien, 19/12/2026) : le tiret cadratin « — » passe pour une signature d'IA et
  ne se tape pas au clavier. Dans tout texte visible produit à partir de maintenant (titres et descriptions des fiches,
  gabarits, exercices, cours, annales, documentation), on écrit le tiret simple « - ». Le corps des contenus repris
  reste inchangé.

Interface, contenus, documentation, messages de commit et commentaires : en français. Noms de fichiers et
d'identifiants : minuscules, sans accent, avec des tirets.

## Commandes

```sh
pip install -r requirements.txt     # Jinja2, Pillow
npm install                         # Playwright, @fontsource/barlow-condensed
python3 outils/construire.py        # écrit _site/ (sans le contrôle 20/20)
node outils/chaine.js               # contrôle 20/20 des annales, puis construction (comme l'Action)
python3 outils/importer.py          # importe les fichiers de medias/import/ (l'Action le fait, avec --commit)
python3 -m http.server -d _site 8000
npm test                            # suite complète : chaîne (20/20 + construction), puis tous les tests
npm run test:publication            # chaîne, puis la suite « publication » seule (site construit)
npx playwright test --project=code  # suite « code » seule (après une chaîne ou une construction)
npm run test:critere                # suite « publication » sur trois dépôts factices (sans contenu, hôte tiers, débordement)
```

Deux suites de tests (lot 1f, `tests/suites.js`) : « publication » vérifie le site construit avec le contenu réel,
seulement par des règles valables pour n'importe quel contenu (lot 1h : liens, requêtes, `noindex`, poids, `h1`,
360 px, sans JavaScript ; d'un fichier autonome, seulement l'enveloppe) ; « code » vérifie le code sur des données
d'essai (`/admin/`, bandeau, import, construction, outils de l'intégration continue, et les tests de comportement sur
les sites d'essai : `tests/site-demo.js`, annale de référence). La chaîne contrôle chaque fichier déposé
(`outils/controler-fichiers.js`) : un appel à un autre hôte retient la fiche, un débordement à 360 px la signale. « Publier le site » lance la suite « publication » pour un commit de contenu seul, la suite complète dès
que le code change ; « Vérifier le code » lance la suite complète sur chaque pull request et chaque poussée de code.

## Checklist avant de livrer

- [ ] Tests verts (`npm test`), y compris : aucun lien cassé, aucune requête tierce, LCP et CLS de l'accueil.
- [ ] La suite publication passe sur un dépôt sans contenu (`npm run test:critere`, lot 1h) : aucun test de la suite
      « publication » ne suppose un contenu précis ; un test de comportement passe sur un site d'essai.
- [ ] Chaque nouveau fichier de tests est classé « publication » ou « code » dans `tests/suites.js` (lot 1f) ; les tests
      de `/admin/` travaillent sur le dépôt d'essai figé `tests/donnees/depot-admin/`, jamais sur le contenu réel.
- [ ] Aucun test ne dépend d'un choix éditorial modifiable dans `/admin/` (lot 1e) : une erreur de contenu retient sa
      fiche (construction), elle ne fait jamais échouer un test.
- [ ] Chaque page : un seul `h1`, `lang="fr"`, focus visible, lisible à 360 px.
- [ ] Les pages s'affichent sans JavaScript.
- [ ] `livraisons/<lot>.md` écrit (jamais `NOTE-DE-LIVRAISON.md`).
