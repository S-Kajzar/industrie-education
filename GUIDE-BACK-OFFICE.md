# Guide du back-office

Ce guide explique, pas à pas, comment gérer le site depuis un navigateur, sur ordinateur ou sur téléphone, sans
toucher au code : déposer d'un coup des annales ou des exercices du projet Claude, les tester et les publier, ajouter
une image avec son crédit, gérer les notions et les réglages, suivre la publication et l'audience.

Le back-office est servi par le site lui-même, à l'adresse
**<https://s-kajzar.github.io/industrie-education/admin/>** (logiciel libre Sveltia CMS, en français). Il modifie
directement les fichiers du dépôt GitHub `S-Kajzar/industrie-education` : chaque enregistrement crée un *commit* sur
la branche `main`, puis GitHub importe les fichiers déposés, contrôle les annales, reconstruit le site, lance les
tests et publie la nouvelle version. Une erreur dans une fiche ne retient que cette fiche : tout le reste est publié,
et le bandeau en haut du back-office dit quoi corriger. Il n'y a ni serveur ni base de données à entretenir.

---

## Accès

### Créer le jeton d'accès (une fois, puis à chaque renouvellement)

Le back-office se connecte à GitHub avec un **jeton d'accès personnel**, limité à ce seul dépôt.

1. Sur GitHub, cliquez sur votre photo de profil (en haut à droite) → **Settings** → tout en bas à gauche,
   **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Remplissez :
   - **Token name** : `Back-office industrie.education` ;
   - **Expiration** : 90 jours (notez la date d'expiration dans votre agenda) ;
   - **Resource owner** : `S-Kajzar` ;
   - **Repository access** : **Only select repositories**, puis `industrie-education`, et lui seul ;
   - **Permissions** → **Repository permissions** → **Contents** : **Read and write** (la permission *Metadata* en
     lecture s'ajoute d'elle-même). Ne donnez aucune autre permission.
3. **Generate token**. Le jeton (`github_pat_…`) n'est affiché qu'une fois : copiez-le aussitôt dans votre
   **gestionnaire de mots de passe**.

### Se connecter

1. Ouvrez <https://s-kajzar.github.io/industrie-education/admin/> et **mettez-la en favori**.
2. **Se connecter avec un jeton d'accès** → collez le jeton → **Se connecter**.
3. Le navigateur garde la connexion jusqu'à ce que vous choisissiez **Se déconnecter** (menu du compte, en haut à
   droite).

**Sur téléphone ou tablette** : connecté sur l'ordinateur, ouvrez le menu du compte (en haut à droite) et choisissez
**Se connecter sur mobile** : un code QR s'affiche ; scannez-le avec le téléphone, qui se connecte avec les mêmes
réglages. Ce code QR donne l'accès au dépôt : ne le montrez à personne et n'en faites pas de capture. À défaut,
ouvrez l'adresse sur le téléphone et collez le jeton depuis votre gestionnaire de mots de passe.

### Renouveler ou révoquer le jeton

- **Renouveler** (GitHub prévient par courriel avant l'expiration) : *Fine-grained tokens* → le jeton →
  **Regenerate token** ; enregistrez le nouveau jeton dans le gestionnaire de mots de passe ; dans le back-office,
  **Se déconnecter**, puis reconnectez-vous avec le nouveau jeton.
- **Révoquer** (téléphone perdu, doute sur une fuite) : *Fine-grained tokens* → le jeton → **Delete**. Il ne sert
  plus à rien, immédiatement. Créez-en un autre.

### Après chaque enregistrement

Comptez **environ 2 à 3 minutes** avant que la préproduction soit à jour (un enregistrement de contenu ne relance que
les tests du site construit, depuis le lot 1f). Le **bandeau d'état**, en haut du
back-office, le dit sans aller sur GitHub (partie 8) :

- **Publication en cours** : GitHub importe, contrôle, construit et teste ;
- **En ligne depuis 14:41** : la dernière publication a réussi ;
- **Échec : voir le détail** : une erreur de code a arrêté la publication (partie 9).

Il indique aussi le nombre de **fiches retenues** et d'**images à régulariser** : un clic ouvre la liste, avec la
correction de chaque point. Depuis une fiche publiée, le bouton **Afficher sur le site en ligne** ouvre sa page.

---

## Les rubriques

Dans le menu de gauche (sur téléphone, le menu ☰), de la plus utilisée à la moins utilisée :

| Rubrique | Pour… |
|---|---|
| Dépôt rapide | déposer d'un coup 1 à 10 fichiers HTML du projet Claude : les fiches se créent seules, en brouillon |
| Annales | compléter, relire et publier une annale ; valider une nouvelle version |
| Contenus | toutes les collections en arborescence : ouvrez une collection, puis un contenu ; ou créez un exercice autonome dans une collection |
| Accueil | contenus à la une ; textes de Labo et Maquettes |
| Notions | ajouter une notion ou changer son libellé |
| Thèmes | nom, exemples et planche des cinq thèmes ; leurs familles de collections (lot 3a) |
| Réglages du site | mentions légales, mesure d'audience, ouverture aux moteurs, titres, accroches et planche de l'accueil |

Il n'y a plus de rubrique « Images et crédits » : le crédit d'une image se saisit avec l'image, dans la fiche qui
l'utilise (partie 2). Chaque rubrique rappelle en tête ce qu'elle contient, et chaque champ délicat a une aide en
dessous. L'icône **Ressources** (en haut) montre les dossiers de médias : images de cartes, planches, fichiers HTML
déposés, fichiers du dépôt rapide en attente.

---

## 1. Déposer des fichiers du projet Claude (Dépôt rapide)

Vous avez un ou plusieurs fichiers HTML autonomes livrés par le projet Claude « Exercices interactifs » (un seul
fichier `.html` chacun, images intégrées, **5 Mo au plus**). **Le dépôt se fait en un geste** :

1. **Dépôt rapide** → **Nouveau**.
2. **Ajouter fichier**, puis **Parcourir** : choisissez le fichier HTML. Recommencez pour chaque fichier (de **1 à
   10** par dépôt).
3. **Facultatif, pour chaque fichier** : **Image de la carte** (JPEG, PNG ou WebP) et son crédit, exactement comme
   dans une fiche (texte alternatif, licence, source, auteur, référence d'autorisation, case de risque ; voir la
   partie 2). Le résumé de chaque élément affiche le nom du fichier, suivi de « + image » s'il en a une.
4. **Enregistrer**. C'est tout : aucun autre champ n'est obligatoire.

L'image est rangée dans `medias/cartes/` sous le nom de la fiche (`pied-a-coulisse-et-micrometre.jpg`, par exemple),
et posée sur la fiche avec le crédit tel que vous l'avez saisi. Le résumé de la publication et le bandeau
(**Dernier import**) disent ce qu'il advient de l'image : **publiée** (crédit complet), **à régulariser** (case de
risque cochée) ou **non publiée**, avec la raison. Sans crédit ni case cochée, elle n'est pas publiée, mais la fiche
l'est quand même.

Environ 3 minutes plus tard, chaque fichier a sa fiche, **préremplie** : dans **Contenus** (collection
`exercices`) pour un exercice, dans **Annales** pour une annale. Le fichier est rangé dans `medias/depots/`, sans
être modifié. Chaque valeur vient, dans cet ordre :

1. de la **fiche intégrée** du fichier (`production/FICHE-INTEGREE.md`), écrite par le projet Claude ;
2. des **champs facultatifs du formulaire** de dépôt (type, filières, thème, collection, source), appliqués à tous
   les fichiers de ce dépôt ;
3. des **valeurs par défaut** de **Réglages du site → Valeurs par défaut du dépôt rapide** (type « exercice »,
   collection « exercices », source « industrie.education », œuvre personnelle, un thème par défaut) ;
4. d'une **déduction** : l'identifiant (l'adresse de la page) est tiré du **titre**, jamais du nom du fichier
   (`index.html` ne donne plus « index ») ; le titre et la présentation sont repris **en entier** ; le thème est
   **proposé** d'après les mots-clés de chaque thème (rubrique **Thèmes**), les notions d'après leurs libellés et
   synonymes (rubrique **Notions**) ; la durée est lue dans le fichier. Un identifiant déjà pris reçoit `-2`, `-3`…

**« Déjà relus et testés : publier dès l'import »** : case du formulaire, **décochée** par défaut. Cochez-la seulement
pour des fichiers dont vous avez déjà vérifié les réponses : chaque fiche passe alors en **Relu** dès l'import, si son
fichier passe les contrôles et le **20/20** ; sinon elle reste en brouillon, avec un avertissement dans le résumé.
Décochée, les fiches arrivent **en brouillon**. Claude ne coche jamais cette case.

Le résumé de la publication et le bandeau signalent ce qui reste à vérifier, **sans rien bloquer** :

- **à compléter** : un thème ou des notions proposés automatiquement (« à vérifier »), une fiche sans filière (elle est
  publiée, mais n'apparaît sur aucune page de filière), une présentation courte… ;
- **source à régulariser** : une annale publiée sans source complète (éditeur, adresse, licence) n'a pas de ligne de
  crédit ; complétez **Source et licence du sujet** dès que possible (attribution obligatoire pour un sujet
  d'éduscol) ;
- **notions proposées** : une notion absente de la liste n'est jamais créée seule ; si elle convient, ajoutez-la dans
  **Notions**, choisissez-la dans la fiche, puis retirez-la de « Notions proposées » ;
- fichier **refusé** (ressource extérieure, plus de 5 Mo, document incomplet) : il reste dans **Ressources → Dépôt
  rapide : fichiers en attente**, avec la raison dans « À corriger ». Faites corriger le fichier dans le projet
  Claude, supprimez l'ancien, déposez le nouveau. Les autres fichiers du même dépôt sont importés normalement ;
- **réponses lisibles** et **accueil construit par script** (lot 2) : le fichier n'a pas été protégé, ou il n'est
  pas bâti sur le gabarit v2. Il est importé et publié normalement (rien n'est bloqué), mais un élève peut lire les
  réponses avec F12 : faites-le protéger ou régénérer dans le projet Claude, puis redéposez-le (il arrive en nouvelle
  version à relire).

Aucun texte, même très long, ne peut plus casser une page : le site raccourcit lui-même le titre de l'onglet, la
description pour les moteurs de recherche et le texte des cartes ; la fiche garde le texte entier.

**Sans le back-office** : sur GitHub, ouvrez le dossier `medias/import/` → **Add file** → **Upload files** →
déposez les fichiers → **Commit changes**. L'import est le même, avec les valeurs par défaut des Réglages.

### Dépôt en double

Vous ne voyez pas encore la fiche en ligne (la publication prend environ 3 minutes) ? **Ne redéposez pas le
fichier**. Si vous le faites quand même, rien n'est créé : un fichier **identique** à celui d'une fiche (ou à une
nouvelle version en attente) est retiré du dépôt rapide, avec le message « **Fichier déjà déposé** : <titre>
(<fiche>) : rien de créé » ; l'image déposée avec lui est posée sur la fiche existante. Un fichier **différent** qui
porte le **même titre** qu'une fiche, sans fiche intégrée, crée une seconde fiche (`…-2`), signalée « **Titre déjà
utilisé** par <fiche> » : supprimez la fiche en trop (fiche → menu → Supprimer), ou faites déposer le fichier comme
nouvelle version (fiche intégrée avec le même identifiant).

### Tester un brouillon : « Télécharger pour tester »

Un brouillon n'est jamais publié : on le teste en local.

1. Ouvrez la fiche (**Annales** → la fiche).
2. Champ **Tester le fichier** → **Télécharger pour tester** : le fichier est enregistré sur votre ordinateur
   (dossier Téléchargements), sous le nom `<identifiant>.html`.
3. Ouvrez-le (double-clic) : il s'affiche dans le navigateur, comme pour un élève, et fonctionne sans connexion.
   Faites-le en mode entraînement, avec la fiche de relecture du projet Claude à côté.

Le fichier n'est jamais ouvert dans l'onglet du back-office : un fichier ouvert là aurait accès à votre jeton.
Sur téléphone, le téléchargement fonctionne aussi, mais l'ouverture d'un fichier HTML téléchargé dépend du téléphone :
préférez l'ordinateur pour tester.

### Compléter et publier

1. Vérifiez la fiche et complétez ce que le bandeau signale : **Filières**, **Thème**, **Notions**, **Source et
   licence du sujet** (éditeur, adresse `https://` du document d'origine, licence ; pour une autorisation écrite, sa
   référence), et, si vous le souhaitez, l'**image de la carte** avec son crédit (partie 2). **Aucun champ n'est
   obligatoire** : un enregistrement n'est jamais refusé pour un champ vide ou un texte trop long.
2. Quand toutes les réponses sont vérifiées, passez le **Statut** à **Relu** et enregistrez (ou cochez « Déjà relus
   et testés » au prochain dépôt).
3. Avant chaque publication, GitHub vérifie que chaque annale donne **20/20 quand toutes les réponses sont justes**,
   en entraînement et en examen. Une annale relue qui échoue est **retenue** (non publiée) et signalée, avec les
   questions en cause ; le reste du site est publié. Pour un brouillon, c'est un simple avertissement.

**Saisie à la main** (sans le dépôt rapide) : **Annales** → **Nouveau**, remplissez la fiche et téléversez le fichier
dans **Fichier HTML du sujet**. Pour un exercice : **Contenus** → la collection → **Créer une entrée**.

### Remplacer le fichier d'une annale : valider une nouvelle version

1. Déposez la nouvelle version dans **Dépôt rapide**, avec **le même identifiant dans sa fiche intégrée** (`id`).
   Sans fiche intégrée, un fichier au même titre crée une **nouvelle fiche** (identifiant suffixé `-2`), pas une
   nouvelle version : demandez au projet Claude d'écrire l'`id` de la fiche à remplacer.
2. Elle ne remplace rien tout de suite : la fiche affiche **Nouvelle version à relire** (champ « Tester le
   fichier »), et la version en ligne **reste en ligne**. Le bandeau la compte aussi.
3. **Télécharger la nouvelle version pour tester**, testez-la.
4. Cochez **Valider la nouvelle version**, puis **Enregistrer**. À la publication suivante, la nouvelle version
   remplace l'ancienne, à la même adresse, et l'ancienne est supprimée.

### Contenus repris des anciens dépôts (lot 1-A)

Les cours et exercices des anciens dépôts de GitHub (STATIQUE, RDM, CINEMATIQUE…) sont repris dans **Contenus**, une
collection par dépôt, au statut **Relu**. Leur fichier est publié **tel quel** (jamais modifié) : corrigez-le dans
l'ancien dépôt, puis faites relancer la reprise. Leurs fiches se modifient comme les autres (titre, description,
notions, image, statut…) : **une relance ne touche jamais un champ que vous avez modifié**, ni un fichier remplacé
par une nouvelle version, ni une fiche que vous avez supprimée (elle n'est pas recréée).

Un **gros dépôt** (RDM, CINEMATIQUE, Energetique…) reste une seule page : chaque exercice a sa fiche et sa carte,
qui ouvre la page du module sur cet exercice (adresse en `module/?ex=…`). La fiche « module » de la collection est
la page elle-même : elle n'a pas de carte ; la passer en brouillon retire aussi tous ses exercices.

**Relancer une reprise** (session Claude Code, ou sur un ordinateur avec le dépôt cloné) :

```sh
python3 outils/reprendre.py STATIQUE       # un dépôt (ou plusieurs, séparés par des espaces)
python3 outils/reprendre.py --tous         # tous les dépôts de outils/reprise.json
```

Puis lire `outils/rapport-reprise.md` (contenus créés, champs gardés, fichiers retenus et pourquoi, ressources d'un
autre site, mots-clés sans notion, liens encore cassés) et committer. Un nouveau dépôt se reprend après l'avoir ajouté
à `outils/reprise.json` (avec son thème et ses filières).

---

## 2. Ta première image en 5 minutes

Images acceptées : **domaine public**, **CC0**, **œuvre personnelle** (vos photos et dessins), **autorisation
écrite** du propriétaire, ou, depuis le lot 1h, une photo de **Pexels** ou d'**Unsplash** sous leur licence. **Jamais
d'image générée par IA**, ni d'image d'une autre banque d'images (Freepik, Adobe Stock, Shutterstock, Pixabay…), ni
de copie Gallica. Le back-office ne cherche pas lui-même dans les banques d'images : téléchargez la photo, puis
téléversez-la.

**Minute 1 — trouver.** Sur <https://commons.wikimedia.org>, cherchez par exemple « Encyclopédie Diderot planche
forge », « patent drawing gear » ou le nom d'une machine (les « pistes d'illustration » de la fiche donnent des
idées). Autres sources sûres : les dessins de brevets américains anciens et <https://www.si.edu/openaccess>
(Smithsonian, filtre **CC0**). Sur la page du fichier, lisez la section **Licence** :

| Ce que dit la page | Licence à choisir |
|---|---|
| *Public domain*, *PD-old*, *PD-US*, *PD-Art* | Domaine public |
| *CC0*, *Creative Commons Zero* | CC0 |
| Votre propre photo ou dessin | Œuvre personnelle |
| Accord écrit du propriétaire (constructeur…) | Autorisation écrite, avec sa référence |
| Photo de pexels.com | Licence Pexels, avec l'adresse de la page de la photo (obligatoire) et l'auteur |
| Photo de unsplash.com | Licence Unsplash, avec l'adresse de la page de la photo (obligatoire) et l'auteur |
| *CC BY*, *CC BY-SA*, « tous droits réservés », rien d'indiqué | **Refusée** : cherchez une autre image |

**Minute 2 — télécharger.** Une taille moyenne (1 200 à 2 000 px de large), en JPEG ou PNG. Notez l'adresse de la
page d'origine et l'auteur.

**Minute 3 — téléverser.** Ouvrez la fiche du contenu ou de l'annale ; **Image de la carte** → **Ajouter** :
téléversez l'image (rangée dans `medias/cartes/`, nom nettoyé). Le **texte alternatif** est facultatif : une phrase
qui décrit l'image pour qui ne la voit pas ; laissé vide, l'image est traitée comme décorative, ce qui convient à une
image posée à côté de son titre.

**Minute 4 — créditer, au même endroit.** **Licence de l'image**, **Source** (adresse de la page d'origine),
**Auteur**, et pour une autorisation écrite sa **Référence**. **Enregistrer**.

**Pexels et Unsplash.** Leur licence permet l'usage sur le site sans citer l'auteur ; le site le cite quand même :
« Photo : <auteur>, Pexels (licence Pexels) », sur la page Crédits, avec un lien vers la page de la photo. Collez
donc dans **Source** l'adresse de la **page de la photo** (`https://www.pexels.com/photo/…` ou
`https://unsplash.com/photos/…`) : sans elle, ou avec une adresse d'un autre site, le crédit est incomplet (la case
de risque s'applique). Choisissez une photo **sans personne reconnaissable**, **sans marque ni logo visible**, et
jamais une image générée par IA. **Pixabay** (depuis le 11/12/2026) : même règle, adresse de la page de la photo
(`https://pixabay.com/photos/…`).

**Minute 5 — vérifier.** Le bandeau passe à « En ligne depuis… » (environ 3 minutes) ; la carte affiche l'image,
recadrée au format 16/9 et allégée, et la page **Crédits** la cite.

**Pas encore de crédit ?** Cochez **J'accepte le risque : image publiée sans crédit**. L'image est publiée, absente
de la page Crédits, et listée **Images à régulariser** dans le bandeau jusqu'à ce que vous complétiez le crédit (puis
décochez la case). La case ne couvre que l'absence de crédit : elle ne rend jamais acceptable une image générée par IA
ou sous une licence refusée.

**Ni crédit, ni case cochée** : l'image n'est **pas publiée** (la carte garde son bandeau typographique), la fiche
l'est, et l'image figure dans **À corriger** : « cocher la case ou compléter le crédit ». Une image ne bloque jamais
la publication de sa fiche.

L'image d'origine reste dans le dépôt telle quelle : les versions allégées sont fabriquées à la publication. Pour
revenir au bandeau, retirez l'image de la fiche. Une image téléversée que plus aucune fiche ne cite est signalée
« image orpheline » : supprimez-la dans **Ressources**, ou réutilisez-la.

Avant le lot 1h, une image choisie dans une fiche de la rubrique **Contenus** était enregistrée à côté de la fiche
(par exemple `contenus/exercices/ajustements/calculatrice-….webp`). Elle est désormais rangée dans `medias/cartes/`,
et une image restée à côté de sa fiche est reconnue : il ne lui manque que son crédit ou la case de risque.

---

## 3. Ajouter une planche d'illustration

Planches techniques anciennes du domaine public ou sous CC0 (Encyclopédie, brevets anciens, musées en accès ouvert).

- **Accueil** : **Réglages du site** → **Planche de l'accueil, derrière le titre**.
- **Thème** : **Thèmes** → le thème → **Planche d'illustration**.
- **Labo, Maquettes** : **Accueil** → **Labo et Maquettes (à venir)** → **Planche d'illustration**.

Téléversez la planche (rangée dans `medias/illustrations/`) et remplissez son crédit au même endroit, comme pour une
image de carte (partie 2) ; un texte alternatif vide convient à une planche décorative. À la publication, elle passe
en niveaux de gris sur fond blanc.

---

## 4. Notions

Les notions relient les annales aux cours et exercices (« Pour réviser »). Rubrique **Notions** :

- **ajouter** : **Nouveau**, un identifiant (minuscules sans accent et tirets, ex. `cinematique-graphique`) et son
  libellé avec ses accents (« Cinématique graphique ») ;
- **renommer** : changez seulement le **libellé** ; l'identifiant d'une notion déjà utilisée ne se change pas ;
- **synonymes** (facultatifs, lot 1g) : d'autres façons de la nommer (« PFS », « principe fondamental ») ; à l'import,
  une fiche reçoit les notions dont le libellé ou un synonyme figure dans son titre, sa présentation ou ses titres de
  parties (proposées, à vérifier).

Dans les fiches, les notions se **choisissent dans la liste** : la nouvelle notion y apparaît dès qu'elle est
enregistrée. Les **notions proposées** par le projet Claude attendent votre décision dans chaque fiche importée.

---

## 5. Accueil, Labo et Maquettes, thèmes

- **Contenus à la une** (rubrique **Accueil**) : de 3 à 6 identifiants de contenus publiés, dans l'ordre d'affichage.
  Un contenu qui n'est pas publié (brouillon, retenu) est sauté et signalé.
- **Labo et Maquettes (à venir)** : le titre et la promesse (une phrase, sans date) des pages `/labo/` et
  `/maquettes/` et du bloc « Bientôt » de l'accueil.
- **Thèmes** : nom, nom court, exemples, planche. Un thème sans contenu publié s'affiche « Bientôt » ; il retrouve
  sa page dès qu'un contenu ou une annale de ce thème passe en **Relu**.
- **Mots-clés des thèmes** (lot 1g) : un mot ou une expression par ligne (réseau, débit, capteur…). À l'import d'un
  fichier sans thème, le thème dont les mots-clés reviennent le plus dans le titre, la présentation et les titres de
  parties est proposé. Ajoutez un mot-clé quand un thème est mal deviné.

### Familles d'un thème (lot 3a)

Un thème de **plus de 15 contenus publiés** se présente par **familles** : sa page montre une tuile par famille (nom,
nombre de contenus, répartition cours / exercices / QCM / études, trois titres d'exemple), et chaque famille a sa
page, `/mecanique/rdm/` par exemple, avec ses cours, puis ses exercices et activités du plus simple au plus difficile,
puis ses QCM et ses études de cas. Une famille d'une seule collection n'a pas de page : sa tuile ouvre la page de la
collection. Le catalogue propose alors le filtre **Famille**.

- **Ranger une collection** : **Thèmes** → le thème → **Familles** → la famille → **Collections**, une ligne par
  collection : l'identifiant de son dossier, celui de l'adresse de sa page (`rdm` pour `/rdm/`). Une collection
  sans famille va dans **Autres**.
- **Ajouter une famille** : bouton **Ajouter** sous **Familles** ; identifiant en minuscules sans accent ni espace
  (`rdm`), qui devient l'adresse de sa page : ne plus le changer une fois publié. `autres` est réservé.
- **Ordre des tuiles** : champ **Ordre** (1, 2, 3…) ; vide, la famille suit les familles numérotées, dans l'ordre de
  la liste.
- **Un contenu dans une autre famille** que celle de sa collection : **Contenus** → la fiche → **Famille**
  (l'identifiant d'une famille de son thème, ou `autres`). Une famille inconnue est signalée « à compléter ».

> **Attention : la publication s'arrête** (rien n'est mis en ligne) si une famille cite une collection qui n'existe
> pas (faute de frappe, collection renommée ou supprimée sur GitHub) ou si une collection est rangée dans deux
> familles. Le résumé de la publication dit quoi corriger, dans **Thèmes**. Avant de supprimer ou de renommer une
> collection, retirez-la de sa famille.

### Remplacer une fiche par une autre (anciennes adresses)

Quand un nouveau contenu remplace une fiche publiée (un exercice déposé qui remplace sa version reprise, par
exemple) : passez l'ancienne fiche en **Brouillon**, puis, dans la nouvelle, **Anciennes adresses** → l'adresse de
l'ancienne, sous la forme `collection/identifiant` (`ajustement/ajustement`). L'ancienne adresse mène alors à la
nouvelle page. Tant que l'ancienne fiche est publiée, rien n'est redirigé, et c'est signalé.

---

### Accueil immersif (11/12/2026)

Les photos du bandeau (une tirée au hasard à chaque visite), les vignettes des disciplines et l'ordre des rangées de
cartes sont dans le fichier `catalogue/accueil.json` du dépôt (pas encore dans `/admin/`) :
- `bandeau` : photos du grand bandeau, avec leur crédit (licence, adresse de la page, auteur) ;
- `vignettes` : une photo par thème (`mecanique`, `energie`…), plus `annales`, `labo` et `maquettes` ;
- `rangees` : titre et source de chaque rangée. Sources : `a-la-une`, `type` (avec `types`, ex. `["cours"]`),
  `recents` (premier ajout dans l'historique du dépôt), `annales`, `a-venir`, `notions`, `liste` (avec `contenus`, une
  liste d'identifiants ; `classement: true` affiche les grands chiffres du Top 10). Une rangée vide n'est pas affichée :
  « Top 10 du moment » et « Ressources populaires » attendent leur liste.

**Accroches avec corrections** (Réglages du site → Accroches) : mettez les versions entre crochets, séparées par `|`.
« On regarde comment ça [marche|fonctionne] » tape « marche », l'efface, puis tape « fonctionne ».

## 6. Réglages du site

- **Éditeur** et **Adresse de contact** : les mentions légales. Tant qu'ils sont vides, la page affiche « À
  compléter avant l'ouverture ».
- **Ouvert aux moteurs de recherche** : à cocher seulement à la bascule sur le domaine `industrie.education`. La
  publication le refuse tant que le nom de l'éditeur, le directeur de la publication ou l'adresse de contact
  manquent.
- **Titre d'accueil selon le moment** : un retour à la ligne dans le champ est un retour à la ligne à l'écran.
- **Accroches de l'accueil** : deux listes, « En semaine, 6 h – 18 h » et « Le soir, la nuit et le week-end ». Avec le
  titre du moment, elles forment une liste que l'accueil tape au clavier une par visite, sans redite : aucune ne
  revient avant que toutes aient été vues. Courtes comme les titres (60 caractères au plus) ; un retour à la ligne dans le champ est un retour à la
  ligne à l'écran. Évitez les noms de marque (Netflix…).
- **Planche de l'accueil** : voir la partie 3.
- **Mesure d'audience** (code GoatCounter) : voir la partie 7.
- **Valeurs par défaut du dépôt rapide** (lot 1g) : type, filières, thème, collection et source appliqués aux fichiers
  déposés quand ni leur fiche intégrée ni le formulaire du dépôt n'en décident. Proposées : exercice, collection
  `exercices`, source « industrie.education » en œuvre personnelle ; le thème par défaut sert quand aucun mot-clé n'est
  reconnu, et de classement provisoire pour une fiche sans thème. Une collection inconnue est créée au dépôt.

---

## 7. Mesure d'audience (GoatCounter + Umami)

GoatCounter compte les visites **sans cookie**, sans bandeau et sans donnée personnelle ; les données sont hébergées
dans l'Union européenne et gardées sans limite de durée. Le programme d'envoi (`_/mesure.js`) est servi par le site
lui-même : la seule requête vers un autre site est celle du compteur (`https://<code>.goatcounter.com/count`). En plus
des pages vues, le site compte cinq actions, avec le seul identifiant de la page : annale commencée en entraînement
(`annale-entrainement`) ou en examen (`annale-examen`), copie corrigée (`annale-copie-corrigee`), copie imprimée
(`annale-impression`), page projetée (`projeter`). Le texte des recherches et les paramètres d'adresse (`?q=`,
`?theme=`) ne sont **pas** transmis : une page vue, c'est le chemin seul (`/catalogue/`).

**Mise en place, une seule fois (5 minutes) :**

1. Sur <https://www.goatcounter.com>, cliquez sur **Sign up**. Choisissez le **code** du compte, par exemple
   `industrie-education` : il donne l'adresse du tableau de bord (`industrie-education.goatcounter.com`) et ne se
   change pas facilement. Donnez votre e-mail et un mot de passe, puis validez l'e-mail reçu.
2. Ne copiez **pas** le code de suivi que GoatCounter propose (`<script … src="//gc.zgo.at/count.js">`) : le site a
   déjà le sien.
3. Dans le back-office, **Réglages du site** : **Code GoatCounter** = le code choisi (ex. `industrie-education`,
   sans `https://` ni `.goatcounter.com`). Enregistrez : le site se republie.
4. Ouvrez le site en ligne sur votre téléphone (pas en local : les visites depuis `localhost` ne sont jamais
   comptées), puis le tableau de bord GoatCounter : la page vue apparaît en une minute environ. Un bloqueur de
   publicité ou le filtre d'un réseau d'établissement peut empêcher le comptage : c'est un sous-comptage, pas une
   panne, le site fonctionne pareil.
5. Dans les réglages de GoatCounter (*Settings*), vous pouvez exclure vos propres visites (option d'ignorer votre
   adresse IP) pour ne pas compter vos tests.

Changement d'hébergement ou de domaine (bascule vers `industrie.education`, passage à Cloudflare Pages) : **rien à
refaire**. Le même code continue de compter, quel que soit l'hébergeur.

**Umami Cloud, en parallèle (depuis le 11/12/2026)** : même mesure, envoyée aussi à Umami (gratuit, 6 mois
d'historique, tableau de bord plus lisible). Toujours sans cookie ni bandeau, et sans le script d'Umami : `_/mesure.js`
envoie lui-même chaque page vue et chaque action à `https://gateway.umami.is/api/send`, avec les mêmes données réduites
(chemin sans paramètres, titre, provenance, écran, langue). Toutes les pages du site sont comptées.

1. Sur <https://cloud.umami.is>, créez le compte, puis *Settings* → *Websites* → *Add website* (domaine
   `industrie.education`).
2. Ne collez **pas** le code `<script … src="https://cloud.umami.is/script.js">` dans le site. Copiez seulement le
   **Website ID** (36 caractères, ex. `48645d12-…`).
3. Back-office, **Réglages du site** : **ID du site Umami** = cet ID. Vide = Umami désactivé.
4. Historique limité à 6 mois : exportez les données chaque trimestre si vous voulez les garder ; GoatCounter reste la
   source d'historique complet.

**Les 6 chiffres à regarder une fois par mois** :

| Chiffre | Où dans GoatCounter |
|---|---|
| Visiteurs | tableau de bord, total des visiteurs de la période |
| Pages les plus vues | liste des chemins (*Paths*) |
| Sources d'arrivée | *Referrers* (pages d'où l'on arrive) |
| Annales commencées | chemins `annale-entrainement` + `annale-examen`, marqués comme événements (titre = identifiant de l'annale) |
| Copies corrigées | événement `annale-copie-corrigee` |
| Projections en classe | événement `projeter` |

**Sauvegarde** : une fois par trimestre, exportez les données en CSV (*Settings* → *Export*) et rangez le fichier
hors de GoatCounter : le service gratuit est tenu par une seule personne.

**Conditions** : gratuit pour un usage raisonnable (« petite ou moyenne entreprise » acceptée par GoatCounter ; à
revérifier si le site dépasse plusieurs centaines de milliers de pages vues par mois). Historique sans limite.


### Google Analytics 4, avec consentement (19/12/2026)

Réglage **ID de mesure Google Analytics 4** (`site.json` → `ga4`, ex. `G-78D4LKTWJ8`). Vide : ni bandeau ni Google.
Renseigné : un bandeau en bas de l'écran propose **Refuser** et **Accepter** ; Google Analytics n'est chargé qu'après
Accepter. Le choix est gardé 6 mois ; le bouton **Cookies** du pied de page (et « modifier mon choix » dans les
mentions légales) le rouvre. Le conteneur Google Tag Manager n'est pas utilisé.

À régler une fois dans GA4 (Administration) :
1. **Collecte et conservation des données → Conservation des données** : 2 mois pour les données d'événement et
   d'utilisateur ; « Réinitialiser à chaque nouvelle activité » désactivé.
2. **Collecte des données → Signaux Google** : désactivés. **Données détaillées sur la localisation et l'appareil** :
   désactivées pour toutes les régions.
3. **Personnalisation des annonces** : désactivée pour tous les pays.
4. **Associations de produits** : aucune (pas de Google Ads, pas de Search Console liée tant qu'on n'en a pas besoin).
5. **Paramètres du compte → Partage des données** : tout décocher.
6. **Flux de données → Web → Mesure améliorée** : garder Pages vues et Défilements ; couper Recherche sur le site
   (le texte d'une recherche ne doit pas partir) et Interactions avec les formulaires.

Où lire le temps passé : **Rapports → Engagement → Pages et écrans**, colonne « Durée d'engagement moyenne », et
l'événement `temps_actif` (paramètre `palier_min`). Pour tous les visiteurs, y compris ceux qui refusent :
GoatCounter, événements `temps/<adresse>/<n>min` (nombre de visites qui atteignent 1, 3, 10, 30, 60, 120 min
d'activité sur la page).

---

## 8. Bandeau d'état, « À corriger » et alerte e-mail

**Le bandeau**, en haut du back-office, s'actualise à l'ouverture, quand vous revenez sur l'onglet, une vingtaine de
secondes après un enregistrement, et sur le bouton **Actualiser** (jamais en continu : GitHub limite ces
interrogations à 60 par heure). Il interroge GitHub sans votre jeton.

| Le bandeau dit | Ce que cela veut dire |
|---|---|
| **Publication en cours** | GitHub travaille ; lien « voir l'avancement » |
| **En ligne depuis hh:mm** | La dernière publication a réussi ; c'est l'heure de la version en ligne |
| **Échec : voir le détail** | Une erreur de code a arrêté la publication ; le site en ligne n'a pas changé. Dessous : l'étape en cause, le nom du test s'il s'agit d'un test, et quoi faire (partie 9) |
| (état de GitHub indisponible) | GitHub ne répond pas pour le moment ; l'heure affichée reste juste |
| **N fiches retenues** | Fiches « Relu » non publiées à cause d'une erreur de contenu ; le reste du site est en ligne |
| **N images à régulariser** | Images publiées sans crédit, case de risque cochée |
| **N sources à régulariser** | Annales publiées sans source complète, donc sans ligne de crédit (lot 1g) |
| **N nouvelles versions à relire** | Fichiers déposés pour remplacer une fiche, en attente de validation |

Un clic sur un nombre ouvre la liste **À corriger** : pour chaque point, la fiche, le **nom du champ** à corriger
dans le back-office et la correction en une phrase ; « ouvrir la fiche » mène à une annale. Elle regroupe :

- les **fiches retenues** (marquées « Retirée du site » si elles étaient en ligne avant) ;
- les **avertissements des brouillons** (champs à compléter, 20/20 non atteint…) : rien n'est publié, rien n'est
  bloqué ;
- les **images non publiées** faute de crédit, les **images orphelines** ;
- les fiches publiées **à compléter** (thème proposé, filière absente, présentation courte… : rien n'est bloqué) ;
- les **fichiers déposés non importés**, les **notions proposées**, et le reste (« à la une »…), dont les **tests
  instables** : réussis à la seconde tentative, ils n'ont rien bloqué (partie 9).

Le même résumé est écrit par GitHub à chaque publication : onglet **Actions** → dernière exécution de **Publier le
site** → **Summary**. Il commence par **À corriger**, puis **Images à régulariser**, le rapport d'import et le
tableau de bord éditorial (publiés, brouillons, poids de l'accueil, mentions légales, indexation).

**Être prévenu par e-mail d'un échec** (une fois) : sur GitHub, photo de profil → **Settings** → **Notifications** →
rubrique **Actions** → cochez **Email** et **Only notify for failed workflows**. Vous recevez alors un courriel à
chaque publication arrêtée, et seulement dans ce cas.

**« Vérifier le code »** (lot 1f) est un second workflow : il lance tous les tests sur chaque pull request et sur chaque
modification du code poussée sur `main`. Il ne publie rien et n'empêche pas la publication ; son échec apparaît comme
une croix rouge sur la pull request ou le commit, et dans le même courriel. C'est un signal pour une session Claude
Code, pas pour vos fiches.

---

## 9. En cas de problème

### Une fiche est retenue

Depuis le lot 1g, deux cas seulement retiennent une fiche (elle n'est pas publiée, ou elle est retirée si elle était
en ligne ; tout le reste du site l'est) : un **fichier techniquement invalide**, et une **annale relue sous 20/20**.
S'y ajoutent les conflits d'adresse (identifiant en double ou différent du nom de la fiche), car deux pages ne peuvent
pas partager une adresse. Ouvrez le bandeau → **À corriger** : corrigez ce qui est cité ; la fiche revient en ligne à
la publication suivante.

| Message | Ce qu'il faut faire |
|---|---|
| « … ligne N : ressource extérieure interdite … », « lien vers une page absente du site », « ancre … sans identifiant », « fichier trop lourd » | Le fichier HTML est à corriger dans le projet Claude, puis à déposer comme nouvelle version |
| « une copie entièrement juste n'obtient pas 20/20 » | Faire corriger les questions citées dans le projet Claude |
| « Requête vers <hôte> : fichier non publié, public mineur » (lot 1h) | Le fichier appelle un autre site (script, police, image, mesure d'audience), interdit sur un site pour mineurs : le faire corriger dans le projet Claude, puis le déposer comme nouvelle version |
| « Identifiant en double … », « L'identifiant … doit être le nom de son fichier » | Remettre l'identifiant d'origine, ou créer la fiche sous un autre identifiant |
| « JSON invalide dans … » | Fiche abîmée par une modification sur GitHub : rétablir la version précédente (« Annuler une modification ») |

### « À compléter » et « Source à régulariser » : rien n'est bloqué

Tout le reste est un **avertissement** : la fiche est publiée, et le bandeau la liste pour que vous la complétiez quand
vous le voulez.

| Message | Ce qu'il faut faire |
|---|---|
| « thème proposé automatiquement … : à vérifier », « Aucun thème … classée provisoirement dans … », « Thème inconnu … » | Choisir le **Thème** dans la fiche |
| « Aucune filière … », « Filière inconnue ignorée … » | Choisir les **Filières** |
| « Notion inconnue … ignorée » | Choisir la notion dans la liste, ou l'ajouter dans **Notions** (le message propose les identifiants proches) |
| « Champ « presentation » court / long / vide » (ou « description ») | Si vous le souhaitez, réécrire la présentation ; le site génère une phrase quand elle est vide et raccourcit la description pour les moteurs de recherche |
| **Source à régulariser** : « champ « source » manquant », « licence de la source non acceptée », « autorisation écrite sans référence » | Remplir **Source et licence du sujet** : l'annale retrouve sa ligne de crédit et sa place sur la page Crédits |
| « Réponses lisibles à l'inspection : passez le fichier dans production/proteger.py » (lot 2) | Dans le projet Claude, lancer `python3 proteger.py brut.html final.html` (une ancienne annale : `python3 proteger.py ancien.html nouveau.html --fiche fiche.json`, avec la fiche téléchargée depuis GitHub ; si l'outil refuse un « moteur non reconnu », faire régénérer le fichier sur le gabarit v2), puis déposer le fichier protégé par **Dépôt rapide** : il arrive en nouvelle version à relire, l'ancienne reste en ligne. Protection : « illisible à l'inspection, pas inviolable » |
| « … la page déborde de N px à 360 px de large (téléphone) » (lot 1h) | La page du fichier défile de côté sur téléphone : faire corriger la mise en page dans le projet Claude (largeurs fixes, tableaux ou images trop larges), puis déposer la nouvelle version |
| « Accueil construit par script : régénérez le fichier sur le gabarit v2 » (lot 2) | Faire régénérer le fichier sur le gabarit v2 dans le projet Claude (accueil écrit dans le HTML : sans JavaScript, la page montre au moins le titre et la présentation), puis le déposer |

### La publication échoue (« Échec : voir le détail »)

C'est une **erreur de code** (gabarit, réglages du site, test de page) : rien n'est publié, le site en ligne ne
change pas. Le **Summary** de l'exécution affiche « Publication arrêtée » ; sinon, l'étape en rouge (tests) donne le
détail. Une seule erreur de contenu ne peut pas en être la cause. Exceptions : **« « indexable » ne peut pas valoir
true … »** : remplissez les mentions légales citées, dans **Réglages du site** ; une **famille** qui cite une
collection inconnue, ou une collection rangée dans deux familles (lot 3a) : le Summary affiche **« À faire : … »**,
à corriger dans **Thèmes** → **Familles**. Pour tout le reste, transmettez le message tel quel dans une session
Claude Code.

### La publication s'arrête sur un test (« Arrêt sur un test »)

Le bandeau affiche **« Arrêt sur un test : « nom du test » »** et **« Catégorie : code, et non contenu »** ; le
**Summary** de l'exécution commence par **« Publication arrêtée : un test a échoué »**, avec le même nom. Vos fiches
ne sont pas en cause : le test vérifie le code ou le site construit, et un test peut parfois échouer seul (par exemple
une lecture trop rapide dans le navigateur de test). Le site en ligne n'a pas changé.

1. **Relancez l'exécution** : lien « ouvrir sur GitHub » du bandeau (ou onglet **Actions** → l'exécution en rouge),
   puis bouton **Re-run failed jobs** en haut à droite. Le bandeau passe à « Publication en cours », puis « En ligne ».
2. **Si l'échec se répète** : ouvrez le **Summary** de l'exécution, copiez tout son texte et transmettez-le dans une
   session Claude Code, qui corrigera le code.

Un test qui ne réussit qu'à sa seconde tentative ne bloque rien : il apparaît dans le Summary (« Tests instables : … »)
et dans le bandeau parmi les **autres points à corriger**. Rien à faire pour publier ; s'il revient souvent, transmettez
le Summary dans une session Claude Code.

### « Données à aligner sur le back-office »

Ce paragraphe du Summary signale un fichier de données modifié à la main sur GitHub : une clé que le back-office ne
connaît pas (elle serait perdue au premier enregistrement depuis `/admin/`) ou un format différent (le premier
enregistrement réécrirait tout le fichier). La publication n'est pas arrêtée. Transmettez le paragraphe dans une
session Claude Code.

### Annuler une modification

Chaque enregistrement est un commit, au message en français (« Annale : mise à jour de … »).

1. Pour retrouver l'ancienne valeur : dans la fiche, panneau **Historique** (icône d'horloge, à droite), ou sur
   GitHub, onglet **Code** → **Commits** ; ouvrez le commit : les lignes en rouge sont les anciennes valeurs.
2. Le plus simple : **ressaisissez l'ancienne valeur dans la fiche** et enregistrez.
3. Pour rétablir tout un fichier : sur GitHub, ouvrez le fichier → **History** → l'ancienne version → **View file**
   → copiez son contenu ; revenez au fichier actuel → crayon (**Edit**) → collez → **Commit changes** sur `main`.

### Le back-office ne fonctionne pas : passer par GitHub

Tout ce que fait le back-office se fait aussi sur le site de GitHub, dépôt `S-Kajzar/industrie-education` :

- **déposer des fichiers HTML** du projet Claude : dossier `medias/import/` → **Add file** → **Upload files** →
  **Commit changes** ; l'import crée les fiches en brouillon, comme le dépôt rapide (le site refuse un fichier HTML
  de plus de 5 Mo) ;
- **déposer une image** : dossier `medias/cartes/` ou `medias/illustrations/` → **Add file** → **Upload files**, puis
  citez-la dans la fiche, avec son crédit ;
- **créer ou modifier une fiche** : dossier `annales/` (une fiche `identifiant.json` par annale, sur le modèle de
  l'existante), `contenus/`, `catalogue/` (notions, thèmes, à la une, à venir), `site.json` (réglages) → crayon
  (**Edit**) ou **Add file** → **Create new file** → **Commit changes** ;
- la publication suit le même circuit (Actions, environ 3 minutes).

### Jeton expiré ou refusé

Message « Le jeton fourni n'est pas valide » ou rubriques qui ne se chargent plus : le jeton a expiré, a été révoqué
ou n'a pas la permission *Contents* en lecture et écriture sur ce dépôt. Créez-en un nouveau (partie « Accès »),
puis **Se déconnecter** et reconnectez-vous.

Si GitHub lui-même a une panne (rare), consultez <https://www.githubstatus.com> et réessayez plus tard.

---

## 10. Sécurité

- **Le jeton est un mot de passe** : il donne l'écriture sur le dépôt. Rangez-le dans un gestionnaire de mots de
  passe, ne l'envoyez jamais par courriel ni par messagerie, ne le collez nulle part ailleurs que dans le
  back-office.
- **Appareils personnels seulement** : jamais sur un poste de la salle de classe ou partagé. Après un usage
  exceptionnel sur un autre appareil : **Se déconnecter**, puis renouvelez le jeton.
- **Durée limitée** (90 jours) et **un seul dépôt**, avec la seule permission *Contents* : en cas de doute,
  révoquez-le, cela ne casse rien.

---

## 11. Rappel : le dépôt est public

Une annale, un contenu ou un fichier au statut **Brouillon** est **invisible sur le site**, mais il reste **lisible
sur GitHub** par n'importe qui. N'y déposez rien de confidentiel : pas de sujet sous embargo, pas de copie d'élève,
aucune donnée personnelle.
