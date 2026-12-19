# Fiche intégrée : le bloc de métadonnées d'un fichier HTML

Référence pour le projet Claude « Exercices interactifs » (lots 1e et 1g, TRAME § 11). Chaque fichier HTML autonome
qu'il produit (annale ou exercice) contient un **bloc de métadonnées invisible**. Au dépôt sur le site, ce bloc
remplit la fiche : Sébastien n'a rien à saisir.

Depuis le lot 1g, **tout est facultatif sauf `format`**, et le bloc lui-même est facultatif : sans lui, le site
déduit ce qu'il faut du fichier (voir « Ordre de priorité »). Le bloc sert à donner ce que le site ne peut pas deviner :
la **source** d'une annale, son **origine**, les filières, les notions exactes, les requêtes d'élèves.

## Où le placer

Dans le `<head>` du fichier, une seule fois, sous cette forme exacte :

```html
<script type="application/json" id="fiche-industrie-education">{ … }</script>
```

- `type="application/json"` : le navigateur ne l'exécute pas et ne l'affiche pas ; le fichier reste neutre pour
  l'élève.
- Le contenu est un objet JSON valide, en UTF-8 : guillemets droits `"`, aucune virgule finale, aucun commentaire.
- Le bloc ne charge rien et ne contient aucune adresse vers une ressource : la source citée dans `source.url` est une
  simple valeur texte.
- Le gabarit v2 (lot 2) le contient, juste avant `</head>`, avec des champs vides à remplir : un champ laissé vide
  (`""`, `[]`, `null`, ou un objet aux champs vides comme `source`) compte comme absent. `proteger.py` le garde tel quel ;
  avec `--fiche fiche.json`, il l'écrit à partir d'une fiche du site (mise à niveau d'un fichier déjà publié).

## Champs, format 1

| Champ | Obligatoire | Contenu |
|---|---|---|
| `format` | **oui** | `1`. Un autre nombre : le bloc est ignoré, et le fichier est lu comme s'il n'en avait pas. |
| `type` | non | `"annale"` ou `"exercice"`. Absent : le type choisi au dépôt, sinon la valeur par défaut des Réglages (exercice). |
| `id` | non | Identifiant neutre de la page, sans diplôme ni session : minuscules sans accent, chiffres et tirets (`levage-dechargement-sacs-linge`). Il devient l'adresse : `/annales/<id>/`, ou `/<collection>/<id>/`. **Donné, il désigne la fiche** : si elle existe, le fichier devient sa nouvelle version. Absent : tiré du titre. |
| `titre` | non | Titre de la fiche, en entier, neutre. Absent : le `h1` de l'accueil. Aucune longueur maximale : le site raccourcit lui-même son titre de page. Référencement (19/12/2026) : annale « <filière> <année> - <système> » ; cours ou exercice avec le mot que tape l'élève (la notion d'abord : « Torseur d'action mécanique : cours », « Exercices corrigés sur les torseurs »), jamais un nom d'ancien site ni un numéro seul ; pas de tiret long « — » (signalé à la publication). |
| `presentation` | non | Deux ou trois phrases : le système étudié, les parties, la durée (description pour les moteurs de recherche et sur la carte ; le site la raccourcit à 160 caractères). Absente : le premier paragraphe de l'accueil, ou une phrase générée. |
| `publics` | non | Liste d'identifiants de filières : `si`, `sti2d`, `bac-pro-mspc`, `bts-ms` |
| `theme` | non | Un identifiant de thème : `mecanique`, `energie`, `numerique`, `systemes`, `habitat`, `automatisme`. Absent : déduit des mots-clés de chaque thème. |
| `notions` | conseillé | Liste d'identifiants de `catalogue/notions.json` (voir plus bas). Absentes : rapprochées du texte. |
| `notions_proposees` | non | Notions absentes de la liste : `[{"id": "couple-moteur", "nom": "Couple moteur"}]`. Elles ne sont **jamais créées automatiquement** : Sébastien décide. |
| `duree_min` | non | Durée conseillée en minutes, nombre entier (`300`). Absente : la somme des parties du gabarit. |
| `niveau` | non | Exercice : `1`, `2` ou `3` |
| `origine` | non | Annale : `{"diplome": "BTS Maintenance industrielle", "epreuve": "E4", "session": 2013}` : classement interne, jamais affiché tant que Sébastien ne le décide pas |
| `specialite` | **oui** (annale STI2D ou BTS MS) | Bulle de la carte et section de la page de filière : `"EE"` (AC, EE, ITEC, SIN) ou `"Option A · Systèmes de production"`, 60 caractères au plus. Absente : tirée d'`origine.epreuve` pour AC, EE, ITEC, SIN. |
| `lieu` | **oui** (annale) | Filtre de la page de filière : `"Polynésie"`, `"Métropole"`…, 40 caractères au plus. Absent : tiré d'`origine.epreuve`. |
| `afficher_origine` | non | Annale : `true` affiche l'origine (décision de Sébastien du 10/12/2026 pour les annales d'annales-d-pot) ; absent : `false`. |
| `source` | **conseillé** (annale) | `{"editeur": "éduscol STI", "url": "https://…", "licence": "cc-by-nc-sa-2.0-fr", "reference_autorisation": ""}`. **Le projet Claude la remplit** pour tout sujet adapté d'éduscol : l'attribution y est obligatoire (licence). Absente : la source choisie au dépôt, sinon celle des Réglages ; une annale sans source complète est publiée sans ligne de crédit et listée « source à régulariser ». |
| `requetes` | conseillé | 3 à 5 recherches qu'un élève taperait pour trouver ce sujet (`"annale corrigée levage bts ms"`) |
| `pistes_image` | non | 2 ou 3 idées d'illustration, en texte (`"Planche de brevet d'un palan"`) ; jamais d'image générée par IA |
| `collection` | non | Exercice : identifiant de la collection du site où le ranger (`statique`). Absente : celle du dépôt, sinon celle des Réglages (`exercices`) ; une collection inconnue est créée. |

Valeurs de `source.licence` (liste fermée) : `cc-by-nc-sa-2.0-fr` (sujets d'éduscol STI), `etalab-2.0` (annales du
bac sur eduscol.education.gouv.fr), `autorisation-ecrite` (avec `reference_autorisation` : qui, quand, par quel
écrit), `oeuvre-personnelle`. L'adresse `source.url` est complète, en `https://`.

**Notions connues** à la date de ce document (la liste fait foi dans `catalogue/notions.json`) : `statique`,
`dynamique`, `cinematique-graphique`, `roulements`, `liaisons`, `pfs`, `solide-deux-forces`. Un identifiant inconnu
placé dans `notions` n'est pas perdu : l'import le déplace dans `notions_proposees`.

**Jamais dans le bloc** : `statut`. Un `statut` présent est ignoré. Une fiche importée est un **brouillon**, sauf si
Sébastien coche, dans le formulaire du dépôt, « Déjà relus et testés : publier dès l'import » (voir plus bas).

## Ordre de priorité (lot 1g)

Pour chaque fichier déposé, chaque valeur de la fiche vient, dans cet ordre :

1. de la **fiche intégrée** (ce bloc) ;
2. des **champs du formulaire « Dépôt rapide »** (type, filières, thème, collection, source), appliqués à tous les
   fichiers d'un même dépôt ;
3. des **valeurs par défaut des Réglages du site** (« Valeurs par défaut du dépôt rapide » : type exercice,
   collection `exercices`, source industrie.education en œuvre personnelle, un thème par défaut) ;
4. d'une **déduction** à partir du fichier :
   - identifiant : tiré du titre, 60 caractères au plus coupés entre deux mots, jamais un nom générique (`index`,
     `exercice`, `sujet`…), rendu unique sur tout le site (`-2`, `-3`…) ;
   - titre : le `h1` de l'accueil, complet ; présentation : le premier paragraphe de l'accueil, complet, ou une phrase
     générée (« Exercice corrigé et interactif : <titre>. 15 questions et 4 tracés, 1 h 15 conseillée. ») ;
   - thème : celui dont les mots-clés (rubrique Thèmes du back-office) reviennent le plus dans le titre, la
     présentation et les titres de parties ; sans mot-clé reconnu, le thème par défaut des Réglages. Pour le thème,
     la déduction passe **avant** la valeur par défaut des Réglages ;
   - notions : celles dont le libellé ou un synonyme figure dans ce texte ;
   - durée : la somme des parties du gabarit (`window.__PARTS__`).

Ce qui est déduit est signalé « à vérifier » dans le résumé de l'import ; rien n'empêche la publication.

## Case « Déjà relus et testés : publier dès l'import »

Dans le formulaire « Dépôt rapide », décochée par défaut. **Cochée par Sébastien seul**, pour des fichiers dont il a
vérifié les réponses : chaque fiche du dépôt passe en « Relu » dès l'import, si son fichier passe les contrôles
techniques et le **20/20** (une copie entièrement juste obtient 20/20 dans les deux modes, sans erreur JavaScript) ;
sinon elle reste en brouillon, avec un avertissement. Un exercice qui n'est pas bâti sur le gabarit interactif n'a
pas de 20/20 : ses contrôles techniques suffisent. Claude ne coche jamais cette case.

## Exemple complet (annale)

```html
<script type="application/json" id="fiche-industrie-education">{
  "format": 1,
  "type": "annale",
  "id": "levage-dechargement-sacs-linge",
  "titre": "Système de levage et de déchargement des sacs de linge",
  "presentation": "Étude d'un système de manutention dans une blanchisserie : 5 parties, 5 h de travail conseillées, 39 questions notées et 4 tracés.",
  "publics": ["bts-ms"],
  "theme": "mecanique",
  "notions": ["statique", "cinematique-graphique", "roulements"],
  "notions_proposees": [{"id": "verin-pneumatique", "nom": "Vérin pneumatique"}],
  "duree_min": 300,
  "origine": {"diplome": "BTS Maintenance industrielle", "epreuve": "E4", "session": 2013},
  "source": {
    "editeur": "éduscol STI",
    "url": "https://sti.eduscol.education.fr/sites/eduscol.education.fr.sti/files/concours-examens/5111/5111-dossier-questionnaire-epreuve-e4-bts-mi-2013-metropole.docx",
    "licence": "cc-by-nc-sa-2.0-fr",
    "reference_autorisation": ""
  },
  "requetes": ["annale bts ms e4 corrigée", "exercice statique palan corrigé", "étude de cas levage sacs de linge"],
  "pistes_image": ["Planche de l'Encyclopédie : treuil et palan", "Dessin de brevet américain d'un monte-charge"]
}</script>
```

Un exercice personnel peut se contenter de `{"format": 1, "type": "exercice"}` : tout le reste est déduit.

## Ce que fait le site au dépôt

1. Le fichier est déposé dans la rubrique **Dépôt rapide** du back-office (1 à 10 fichiers par enregistrement), ou
   directement sur GitHub dans `medias/import/`.
2. À la publication suivante (environ 3 minutes), `outils/importer.py` :
   - contrôle le fichier (`outils/annale.py`) : document HTML complet, 5 Mo au plus, aucune ressource extérieure,
     images intégrées, liens internes limités aux ancres du fichier (`#…`) qui existent ;
   - signale, sans rien bloquer (lot 2), un fichier dont les réponses sont lisibles à l'inspection (« passez le
     fichier dans production/proteger.py ») et un accueil construit par script (« régénérez le fichier sur le
     gabarit v2 ») : le site ne protège ni ne corrige jamais un fichier déposé ;
   - préremplit la fiche selon l'ordre de priorité ci-dessus ;
   - crée la fiche (`annales/<id>.json`, ou `contenus/<collection>/<id>/contenu.json`) en brouillon, ou en « Relu »
     si la case « Déjà relus » est cochée et que le 20/20 passe, et range le fichier dans `medias/depots/<id>.html`,
     **sans le modifier** ;
   - fait un seul commit pour tout le dépôt (« Import : 3 fiches créées (toutes en ligne) »).
3. Un fichier refusé (techniquement invalide) reste dans `medias/import/` et figure dans « À corriger », avec la
   raison. Le reste n'est jamais bloquant : ce qui manque est listé « à compléter » ou « source à régulariser ».

**Nouvelle version.** Un fichier dont la fiche intégrée donne l'`id` d'une fiche existante devient la **nouvelle
version à relire** de cette fiche (`medias/a-relire/<id>.html`) : la version en ligne reste en ligne. Sébastien
télécharge la nouvelle version depuis la fiche, la teste, coche « Valider la nouvelle version » et enregistre ;
l'import suivant remplace l'ancien fichier. Les autres champs du bloc d'une nouvelle version ne modifient pas la fiche
existante. Sans `id` dans le bloc, un fichier au même titre crée une nouvelle fiche (identifiant suffixé `-2`).

## Ce que le bloc ne change pas

- L'intérieur du fichier n'est jamais réécrit par le site.
- `afficher_origine` vient de la fiche intégrée (absent : `false`) ; Sébastien peut le changer dans le back-office.
- Annales produites depuis S-Kajzar/annales-d-pot, tant que le site n'est pas ouvert (décision du 10/12/2026, voir
  CLAUDE.md) : le titre commence par « <filière> <année> - » (« BTS MS 2026 - Rénovation énergétique d'un hôtel » ;
  Bac SI, Bac STI2D, BTS MS, Bac Pro MSPC ; 60 caractères au plus ; jamais de tiret long « — », décision du 19/12/2026), l'image de la carte est tirée du sujet (licence du sujet, adresse du sujet en source) et l'annale est
  publiée directement (« Relu »). Sinon, l'image et le statut « Relu » restent des décisions de Sébastien.
