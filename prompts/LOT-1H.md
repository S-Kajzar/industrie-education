# Lot 1h — Image au dépôt rapide, images bien rangées, publication indépendante du contenu

À coller dans une session Claude Code ouverte sur le dépôt `S-Kajzar/industrie-education`.

> **Décision à confirmer par Sébastien avant de lancer la session** : § 3, ajout des licences Pexels et Unsplash à la
> liste fermée. S'il refuse, supprimer le § 3 et ses tests avant de coller ce prompt.

Tu travailles sur le dépôt `industrie-education`, après le lot 2 (pull request n° 13). Lis d'abord en entier, car ils
font foi :

- `CLAUDE.md`, `TRAME.md` (§ 9, 10, 11), `DESIGN.md` (§ 9) ;
- `NOTE-DE-LIVRAISON.md` : lot 2, correctif du lot 1g (écart n° 2) et lot 1g ;
- `admin/config.yml`, `admin/admin.js`, `outils/importer.py`, `outils/construire.py`, `outils/chaine.js` ;
- `tests/suites.js`, `tests/outils.js`, `tests/admin.spec.js`, `tests/annale.spec.js`, `tests/mesure.spec.js` ;
- les fiches `contenus/exercices/ajustements/contenu.json`, `contenus/exercices/pied-a-coulisse-et-micrometre/contenu.json`
  et `contenus/exercices/ajustements-2/contenu.json`.

Copie ensuite ce prompt dans `prompts/LOT-1H.md`.

## Ce qui s'est passé le 30/11

1. **Image de carte refusée.** Sébastien a choisi une image dans la fiche « Pied à coulisse et micromètre », puis dans
   « Ajustements » (rubrique Contenus). Sveltia l'a enregistrée **à côté de la fiche**
   (`contenus/exercices/<id>/calculatrice-…-18826194.webp`), et la fiche ne contient que le nom du fichier. La
   construction exige une image de `medias/cartes/` ou `medias/illustrations/`. Elle refuse donc l'image (« fichier
   refusé », bandeau de `/admin/`), et la carte garde son bandeau typographique. Le champ déclare pourtant
   `media_folder: /medias/cartes`. Dans la rubrique Annales, le même champ range bien l'image dans `medias/cartes/`
   (lot 1b). Cause probable : la collection Contenus est imbriquée (`path: "{{slug}}/contenu"`, `nested`). À établir.
   Ni crédit ni case de risque n'étaient remplis : même bien rangée, l'image n'aurait pas été publiée. Le nom du
   fichier suggère une photo de banque d'images (§ 3).
2. **Dépôt en double.** Ne voyant pas encore « Ajustements » en ligne (publication en cours), Sébastien a redéposé le
   même fichier. L'import a créé une seconde fiche, `ajustements-2`, en brouillon.
3. **Demande de Sébastien** : pouvoir associer une image à chaque fichier HTML **au moment du dépôt rapide**.
4. **Écart n° 2 du correctif du lot 1g, encore ouvert** : plusieurs tests de la suite « publication » dépendent des
   contenus de démonstration. `contenu.spec.js` utilise `demo-leviers` et `demo-binaire`, et `repris.spec.js`,
   `projeter.spec.js`, `requetes.spec.js` et `mobile.spec.js` utilisent `statique/cadre-velo`. Les supprimer depuis le
   back-office bloquerait la publication. Sébastien veut les retirer avant le lancement.

Propose-moi d'abord un plan court, puis réalise-le étape par étape, tests à l'appui.

## Décisions prises avec Sébastien (30/11, à ne pas rediscuter)

- **Une image s'associe à un fichier HTML dès le dépôt rapide**, avec son crédit ou la case de risque, comme dans une
  fiche. Rien n'y est obligatoire : sans image, la carte garde son bandeau.
- **Les règles des images ne changent pas**, sauf la liste des licences (§ 3).
  - Une image ne retient jamais sa fiche.
  - Sans crédit complet ni case cochée, elle n'est pas publiée.
  - Claude n'ajoute aucune image et ne coche jamais la case. L'import recopie seulement ce que Sébastien a saisi.
- **Un fichier redéposé à l'identique ne crée pas de fiche.**
- **La suite « publication » ne dépend d'aucun contenu.** Elle passe sur un dépôt vide de tout contenu, et un fichier
  déposé ne peut faire échouer aucun test. Au pire, sa fiche est retenue ou signalée.

## À livrer

### 1. Image au dépôt rapide

- **Formulaire** (`admin/config.yml`, collection `depot-rapide`) : le champ `fichiers` (sélection multiple) devient une
  liste `ressources` de 1 à 10 éléments. Chaque élément comprend :
  - `fichier` : le fichier HTML, seul champ obligatoire du dépôt ;
  - `image` : l'image de la carte, facultative, au format JPEG, PNG ou WebP ;
  - les champs de crédit de l'image de carte : `alt`, `licence`, `source`, `auteur`, `reference_autorisation` et
    `risque_accepte`. Réutilise les ancres YAML existantes (`&image-alt`, `&credit-…`), avec les mêmes aides.

  Résumé de chaque élément : le nom du fichier HTML, suivi de « + image » s'il y en a une. Les champs communs au dépôt
  (type, filières, thème, collection, source, case « Déjà relus ») ne changent pas. Mets à jour la description de la
  collection et les aides, en une phrase chacune.
- **Compatibilité** : l'import accepte toujours une entrée à l'ancien format (`fichiers`), au cas où un dépôt serait en
  attente.
- **Import** (`outils/importer.py`) :
  - l'image est rangée dans `medias/cartes/`, renommée d'après l'identifiant de la fiche (`<id>.<ext>`, avec un
    suffixe si le nom est pris). Les noms d'origine des banques d'images sont longs et sans intérêt ;
  - la fiche créée (annale ou contenu) reçoit l'objet `image` : fichier, alt et crédit **tels que saisis**, et
    `risque_accepte` tel que coché ;
  - **nouvelle version** d'une fiche existante : une image déposée remplace celle de la fiche. L'ancienne devient
    orpheline et est signalée comme aujourd'hui ;
  - **fichier redéposé à l'identique** (§ 4) : une image déposée avec lui est posée sur la fiche existante ;
  - le résumé de l'import et le bandeau de `/admin/` disent ce qui est arrivé à l'image : publiée, « à
    régulariser » ou non publiée, avec la raison.

### 2. Images enregistrées à côté de la fiche

- **Reproduis le problème** dans un test de `/admin/`, sur le dépôt d'essai figé : choisir une image dans une fiche de
  la rubrique Contenus, enregistrer, lire le commit. Corrige ensuite la configuration pour que l'image arrive dans
  `medias/cartes/`. Si Sveltia ne le permet pas pour une collection imbriquée, explique-le dans la note et passe au
  point suivant.
- **Dans tous les cas, la construction accepte une image rangée dans le dossier de sa fiche** : nom seul ou chemin
  relatif au dossier de la fiche, JPEG, PNG ou WebP. Elle la traite comme une image de carte de `medias/cartes/`
  (mêmes recadrage, budgets, crédit et case de risque). La détection des images orphelines en tient compte. Les fiches
  « Ajustements » et « Pied à coulisse » fonctionnent alors sans retouche : il ne leur manque que le crédit ou la case.
- Vérifie les autres champs image (annales, thèmes, réglages, planches) et applique la même règle là où le même défaut
  existe.

### 3. Licences Pexels et Unsplash (décision à confirmer, voir l'encadré en tête)

- **Ajoute deux licences** à la liste fermée (`LICENCES` dans `outils/construire.py`, liste de `admin/config.yml`) :
  `pexels` (« Licence Pexels ») et `unsplash` (« Licence Unsplash »). Ces licences permettent l'usage commercial et la
  modification, sans attribution obligatoire. Le site crédite quand même.
- **Crédit complet** pour ces deux licences : l'adresse de la page de la photo est **obligatoire**, et son hôte doit être
  `pexels.com` ou `unsplash.com` (sous-domaines compris). L'auteur est recommandé. Sans adresse valable, le crédit est
  incomplet et la case de risque s'applique comme aujourd'hui.
- **Ligne de la page Crédits** : « Photo : <auteur>, Pexels (licence Pexels) », avec un lien vers la page de la photo.
  Même forme pour Unsplash.
- **Aide du champ licence**, en une ou deux phrases : pas de personne reconnaissable, pas de marque ni de logo visible,
  pas d'image générée par IA. Toute autre banque d'images reste interdite : Freepik, Adobe Stock, Shutterstock, Pixabay,
  etc.
- **Mets à jour** : TRAME § 10, DESIGN § 9 (« pas d'image de banque sous licence propriétaire, sauf Pexels et Unsplash
  avec l'adresse de la photo »), la règle « Images » de `CLAUDE.md` et le guide du back-office.

### 4. Dépôt en double

- **Fichier identique.** Un fichier HTML déposé, identique octet pour octet à un fichier de `medias/depots/` ou à une
  nouvelle version en attente, ne crée aucune fiche. Il est supprimé de `medias/import/`. Le résumé et le bandeau
  disent : « Fichier déjà déposé : <titre> (<fiche>) : rien de créé ».
- **Titre déjà utilisé.** Un fichier sans fiche intégrée dont le titre est celui d'une fiche existante crée toujours une
  fiche `-2`, comme aujourd'hui. Il est signalé : « Titre déjà utilisé par <fiche> : supprimez la fiche en trop, ou
  déposez le fichier comme nouvelle version (fiche intégrée avec le même identifiant) ».
- Ne supprime pas toi-même la fiche `ajustements-2` : c'est à Sébastien de le faire, depuis le back-office.

### 5. Publication indépendante du contenu

- **Suite « publication »** : elle ne garde que les règles valables pour n'importe quel contenu.
  - Liens internes et requêtes vers un autre hôte.
  - `noindex`, poids, un seul `h1`, lisibilité à 360 px et affichage sans JavaScript des pages construites par le
    site.
  - Pour un fichier autonome, seule l'enveloppe est vérifiée (correctif du lot 1g).

  Tout test de comportement qui s'appuie sur un contenu précis passe sur un site d'essai, comme `annale.spec.js` et
  `mesure.spec.js`. Cela vaut au minimum pour `contenu.spec.js`, `repris.spec.js`, `projeter.spec.js`, le parcours
  « contenu repris » de `requetes.spec.js` et celui de `mobile.spec.js`, et pour les filtres du catalogue s'ils
  supposent des cartes précises. Range-les dans les suites (`tests/suites.js`). La copie de `statique/cadre-velo` qu'il
  leur faut va dans `tests/donnees/`, comme l'annale de référence.
- **Contrôles des fichiers déposés, dans la chaîne** (`outils/chaine.js`, avant la construction), sur le fichier brut
  de chaque contenu repris, exercice ou annale. Un défaut du fichier ne fait plus échouer de test :
  - **requête vers un autre hôte** : la fiche est **retenue** (« Requête vers <hôte> : fichier non publié, public
    mineur »). La règle de `CLAUDE.md` est inchangée : le fichier n'est pas publié, mais le reste du site l'est ;
  - **débordement horizontal à 360 px** : la fiche est signalée « à compléter », sans effet sur la publication. Le test
    de l'enveloppe vérifie seulement qu'elle n'ajoute aucun débordement à celui du fichier brut.
- **Critère d'acceptation**, dans « Vérifier le code » : la suite « publication » passe, sur des dépôts factices,
  1. sans aucun contenu (ni démonstration, ni exercice, ni annale) ;
  2. avec un fichier déposé qui appelle un autre hôte : fiche retenue, suite verte ;
  3. avec un fichier qui déborde à 360 px : fiche signalée, suite verte.

  Écris la règle dans la checklist de `CLAUDE.md` : « La suite publication passe sur un dépôt sans contenu ».

### 6. Documentation et note

- **Guide du back-office** : déposer un fichier avec son image, les deux nouvelles licences (si § 3) et le dépôt en
  double.
- **TRAME** : § 9 (dépôt rapide), § 10 (images), § 7 (lot 1h livré).
- **Note de livraison**, rubriques habituelles :
  - la cause établie au § 2 et le correctif retenu ;
  - la liste des tests déplacés, suite par suite ;
  - une recette pour Sébastien.

  La recette comprend au minimum :
  1. **Dépôt rapide** d'un fichier HTML avec une image, la licence « Œuvre personnelle » et une source. Environ
     3 minutes plus tard, la carte montre l'image, et la page Crédits la cite.
  2. **Même dépôt, image sans crédit, case de risque cochée** : l'image s'affiche et elle est listée « à
     régulariser ».
  3. **Redépôt du même fichier** : aucune fiche créée, message « Fichier déjà déposé ».
  4. **Fiches « Ajustements » et « Pied à coulisse »** : l'image enregistrée à côté de la fiche est reconnue. Une fois
     le crédit complété ou la case cochée, elle s'affiche.
  5. **Facultatif** : supprimer la collection `demo-rendement` depuis le back-office. La publication passe.

## Tests à ajouter ou adapter

- **`/admin/`, sur le dépôt d'essai figé** :
  - formulaire du dépôt rapide : liste de 1 à 10 ressources, fichier HTML seul obligatoire ;
  - champs d'image et de crédit présents ;
  - image choisie dans une fiche Contenus : rangée dans `medias/cartes/`, ou, à défaut, reconnue par la construction.
- **Import** :
  - HTML et image avec crédit complet : image renommée `<id>.<ext>` dans `medias/cartes/`, objet `image` dans la
    fiche ;
  - HTML et image sans crédit, case cochée : `risque_accepte` vrai ;
  - même chose sans case : image non publiée, fiche publiable ;
  - ancien format `fichiers` accepté ;
  - nouvelle version avec image : l'image remplace l'ancienne, qui est signalée orpheline ;
  - fichier identique : aucune fiche, image posée sur la fiche existante ;
  - titre déjà utilisé : fiche `-2` et signalement.
- **Construction** :
  - image rangée dans le dossier de la fiche : publiée si le crédit est complet, et non signalée orpheline ;
  - licences `pexels` et `unsplash` (si § 3) : crédit complet seulement avec une adresse du bon hôte ; ligne de la
    page Crédits ; hôte étranger traité comme crédit incomplet.
- **Chaîne** : fichier qui appelle un autre hôte : fiche retenue, site publié ; fichier qui déborde à 360 px : fiche
  signalée.
- **Critère d'acceptation du § 5** : les trois dépôts factices.
- Tous les tests existants restent verts. Aucun ne lit `medias/depots/`, `annales/` ou `contenus/` pour un contenu
  précis.

## Hors périmètre

- **Recherche d'images Pexels ou Unsplash depuis `/admin/`** (bibliothèque d'images à crédits pré-remplis) : lot
  ultérieur. Elle ajouterait des hôtes autorisés au back-office.
- **Régénération des exercices** sur le gabarit v2 : à faire dans le projet Claude, par Sébastien.
- **Suppression de fiches ou de contenus réels**, quels qu'ils soient.

## Fin de session

Tests verts (`npm test`), note de livraison à jour, pull request ouverte. Ensuite, arrête-toi.
