# Lot 1g — Dépôt rapide sans aucune saisie

À coller dans une session Claude Code ouverte sur le dépôt `S-Kajzar/industrie-education`. À faire avant le lot 2.

Tu travailles sur le dépôt `industrie-education`, après le lot 1f (pull request n° 10). Lis d'abord en entier, car ils
font foi :

- `CLAUDE.md`, `TRAME.md` (§ 7, 9, 10, 11), `DESIGN.md` ;
- `NOTE-DE-LIVRAISON.md` des lots 1e et 1f ;
- `admin/config.yml`, `outils/importer.py`, `outils/construire.py`, `outils/annale.py` ;
- `production/FICHE-INTEGREE.md`, `production/PROMPT-ANNALES-EDUSCOL.md` ;
- `annales/index.json` et `medias/depots/index.html`.

Copie ensuite ce prompt dans `prompts/LOT-1G.md`.

## Ce qui s'est passé le 29/11

Sébastien a déposé par « Dépôt rapide » un exercice déjà produit et testé en classe : « Réseaux informatiques », filière
SI, fichier `index.html`, sans fiche intégrée. Résultat :

- Identifiant « index », tiré du nom du fichier. Type « annale », appliqué par défaut à un exercice.
- Champs raccourcis à la main pour pouvoir enregistrer :
  - titre ramené de 82 à 70 caractères ;
  - présentation coupée au milieu d'une phrase pour tenir sous 300 caractères.
- Champs obligatoires remplis au hasard, faute de mieux :
  - thème « mecanique » pour un exercice de réseaux ;
  - source inventée : éditeur `https://sssssssssssssssssssssssssssssssssss`, adresse d'un autre sujet éduscol, licence
    CC BY-NC-SA pour une œuvre personnelle.
- Publication bloquée (exécution n° 25). Cet éditeur, une chaîne de 35 caractères sans espace, fait déborder
  `/credits/` de 8 px à 360 px de large, et le test `tests/mobile.spec.js` échoue.

Ce qu'il faut en retenir :

- des champs obligatoires au dépôt produisent des données fausses ;
- une donnée inattendue peut casser une page ;
- et cela suffit à bloquer toute la publication.

Sébastien veut industrialiser : déposer des fichiers déjà vérifiés, sans rien saisir.

**Objectif.** Depuis « Dépôt rapide », il suffit de choisir les fichiers. Tout ce qui est nécessaire est déduit ou
prérempli, le reste est facultatif. Aucun texte saisi ne peut casser une page.

Propose-moi d'abord un plan court. Réalise-le ensuite étape par étape, tests à l'appui.

## Décisions prises avec Sébastien (29/11, à ne pas rediscuter)

- Rien d'obligatoire à remplir pour publier une fiche venue du dépôt rapide.
- Source et origine facultatives, même au statut « relu ». Une annale relue sans source est publiée, et listée
  « source à régulariser » dans le bandeau et le résumé, comme les images à régulariser.
  La licence d'éduscol (attribution obligatoire) reste documentée dans TRAME. Le projet Claude remplit la source dans la
  fiche intégrée.
- Aucune limite de longueur ne bloque un enregistrement. Le site raccourcit lui-même là où c'est nécessaire.
- Ne retiennent plus une fiche que deux cas :
  - un fichier techniquement invalide (ressource extérieure, plus de 5 Mo, structure) ;
  - une annale relue sous 20/20.

  Tout le reste devient un avertissement « à compléter », sans effet sur la publication.

## À livrer

### 1. Rien d'obligatoire dans `/admin/`

- Retire tout `required` et tout motif bloquant des champs éditoriaux : titre, présentation ou description
  (longueurs), source (tous ses champs), origine, filières, thème, notions, collection, image.
- Garde un motif seulement pour le format d'un champ rempli : adresse `https://`, format d'un identifiant. Vérifie dans
  le paquet que Sveltia ne contrôle pas un motif sur un champ facultatif vide.
- Dans la construction, les cas suivants deviennent des avertissements, plus des retenues :
  - source absente ;
  - présentation courte ou longue ;
  - filière ou thème absent ;
  - identifiant de filière, de thème ou de notion inconnu : ignoré et signalé.

  Mets à jour le tableau de classement (TRAME, note de livraison).

### 2. Préremplissage complet à l'import

Pour chaque fichier, l'ordre de priorité des valeurs est : fiche intégrée, puis champs du formulaire de dépôt (§ 3),
puis valeurs par défaut des Réglages, puis déduction.

- **Identifiant.** Il est tiré du titre (`h1`), plus du nom du fichier.
  - Un nom générique (`index`, `exercice`, `sujet`, `annale`, `document`, `page`…) n'est jamais utilisé.
  - 60 caractères au plus, coupé entre deux mots.
  - Unique sur tout le site (suffixe `-2`, `-3`… en cas de doublon).
- **Titre** : le `h1` complet, jamais tronqué dans les données.
- **Présentation** (annale) ou **description** (exercice) : le premier paragraphe de l'accueil, complet. S'il est
  absent ou fait moins de 20 caractères, l'import génère une phrase à partir de la configuration du gabarit, par
  exemple « Exercice corrigé et interactif : <titre>. 15 questions et 4 tracés, 1 h 15 conseillée. ».
- **Type** (annale ou exercice) : dans l'ordre de priorité ci-dessus. Valeur par défaut proposée dans les Réglages :
  « exercice ».
- **Collection** (exercice) : dans l'ordre de priorité ci-dessus, avec une collection par défaut dans les Réglages
  (proposée : `exercices`). Si elle n'existe pas, elle est créée (`collection.json` minimal).
- **Thème** :
  - déduit des mots-clés du titre, de la présentation et des titres de parties ;
  - les listes de mots-clés sont propres à chaque thème, dans `catalogue/themes.json`, et modifiables dans `/admin/`
    (rubrique Thèmes). Fournis des listes de départ raisonnables, par exemple réseau, IP, débit, binaire, capteur pour
    « numerique » ;
  - à défaut, la valeur par défaut ;
  - signalé « thème proposé automatiquement : à vérifier ».
- **Filières** : formulaire de dépôt, puis Réglages. Absentes, la fiche est publiée sans filière et signalée.
- **Notions** : rapprochement des noms (et d'un champ facultatif de synonymes) de `catalogue/notions.json` avec le
  texte. Seuls des identifiants connus sont retenus, et ils sont signalés comme proposés.
- **Durée** : lue dans la configuration du gabarit.
- **Source** : formulaire de dépôt, puis Réglages, avec une source par défaut proposée (éditeur « industrie.education »,
  licence « œuvre personnelle »). Une annale sans source est publiée et signalée « source à régulariser ».
- **Origine** : vide, facultative.

### 3. Formulaire « Dépôt rapide » et Réglages

- Seul champ requis : les fichiers (1 à 10).
- Champs facultatifs, appliqués à tous les fichiers du dépôt, sauf si leur fiche intégrée en décide autrement : type,
  filières, thème, collection, source (éditeur, adresse, licence).
- Case « Déjà relus et testés : publier dès l'import », décochée par défaut.
  - Cochée par Sébastien : l'import pose `relu` sur les fiches de ce dépôt, sous réserve des contrôles techniques et du
    20/20. En cas d'échec, la fiche reste en brouillon, avec un avertissement.
  - Mets à jour la règle de `CLAUDE.md` : « l'import ne pose `relu` que si Sébastien a coché cette case dans le dépôt ;
    Claude ne la coche jamais ».
- Réglages du site : un groupe « Valeurs par défaut du dépôt rapide » (type, filières, thème, collection, source).

### 4. Aucun texte ne casse une page

- Tout texte venu des données passe à la ligne, sur tous les types de page : titres, présentations, crédits, sources,
  adresses, noms de fichiers, notions, mentions légales, `/credits/`, fiche d'annale, cartes, catalogue, listes.
  Utilise `overflow-wrap: anywhere` et `min-width: 0` dans `commun.css`, en jetons et en classes communes, sans valeur
  en dur.
- Balise `<title>` : titre raccourci automatiquement entre deux mots (60 caractères au plus, plus le suffixe du site).
  Meta description : 160 caractères au plus, coupée entre deux mots ou en fin de phrase. Cartes : texte long tronqué à
  l'affichage (CSS).

### 5. La fiche « index » existante

Migre-la selon les nouvelles règles, comme si elle venait d'être déposée :

- identifiant tiré du titre, type et collection d'exercice ;
- titre et description rétablis en entier depuis le fichier ;
- thème déduit ;
- source inventée remplacée par la source par défaut ;
- statut brouillon, pour que Sébastien la repasse lui-même en « Relu ».

Décris la migration dans la note.

### 6. Fiche intégrée et projet Claude

- `production/FICHE-INTEGREE.md` : tous les champs sont facultatifs sauf `format`. Décris l'ordre de priorité du § 2
  et la case « déjà relus ».
- `production/PROMPT-ANNALES-EDUSCOL.md` : même alignement, sans recopier le format.

### 7. Documentation et note

- Guide du back-office : dépôt rapide en un geste, valeurs par défaut, case « déjà relus », avertissements
  « à compléter » et « source à régulariser ».
- TRAME : § 7 (ligne « 1g »), § 9, § 10, § 11, et la règle de licence d'éduscol.
- Note de livraison du lot 1g : fait, testé, écarts, et une recette pour Sébastien. Les écarts encore ouverts des lots
  1e et 1f vont en annexe.

La recette comprend :

1. Déposer 3 fichiers déjà produits, dont un nommé `index.html`, sans rien remplir d'autre et avec la case « déjà
   relus » cochée. Ils doivent être en ligne en 3 minutes environ, avec des identifiants, des types, des thèmes et des
   descriptions cohérents, sans aucune retouche.
2. Refaire le dépôt sans la case cochée : les fiches doivent arriver en brouillon.
3. Sur téléphone, vérifier `/credits/` et une fiche.

## Tests à ajouter ou adapter

- Configuration de `/admin/` : aucun champ éditorial requis ; dans « Dépôt rapide », seul le champ fichiers est
  requis ; les motifs ne portent que sur des champs de format facultatifs.
- Import :
  - avec les fichiers seuls : fiches complètes ;
  - identifiant tiré du titre, y compris pour `index.html` ;
  - doublon suffixé ;
  - priorités respectées (fiche intégrée, formulaire, Réglages, déduction) ;
  - thème déduit : un exercice de réseaux donne « numerique », un sujet de statique donne « mecanique », aucun
    mot-clé donne la valeur par défaut ;
  - source par défaut appliquée ;
  - case « déjà relus » cochée : `relu` si le 20/20 et les contrôles passent, sinon brouillon et avertissement ; case
    décochée : brouillon.
- Construction :
  - une annale relue sans source est publiée et signalée « source à régulariser » ;
  - un titre de 150 caractères et une présentation de 500 sont publiés, avec `<title>` et meta description
    raccourcis ;
  - un identifiant de thème, de filière ou de notion inconnu est ignoré et signalé.
- Débordement, sur une fiche d'essai extrême : chaîne de 200 caractères sans espace dans chaque champ éditable, titre
  de 150 caractères, présentation de 500. Sur chaque type de page, à 360 px de large : aucun défilement horizontal.
- Migration de la fiche « index ».
- Tous les tests existants restent verts, et chaque nouveau test est classé dans la suite « publication » ou « code »
  (lot 1f).

## Hors périmètre

- Le gabarit d'exercice et la protection des réponses (lot 2).
- La reprise des 37 dépôts et le référencement (lot 1).
- Toute nouvelle dépendance non justifiée dans la note.

## Fin de session

`npm test` est vert, la note de livraison est à jour et la pull request est ouverte. Ensuite, arrête-toi.
