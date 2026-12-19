# industrie.education — Trame V2.1 (cahier des charges)

Ce document fait foi. Ce qui n'y est pas décrit n'est pas à faire. Une contradiction entre ce document, `DESIGN.md`
et le code se signale dans la note de livraison au lieu de se trancher seule. Les décisions de fond sont prises
dans le projet Claude « industrie.education » ; ce fichier en est la traduction technique.

Version 2.1 (26 novembre 2026) : ajout du back-office, des illustrations, des sections Labo et Maquettes, de la
chaîne de production des annales, du référencement (moteurs de recherche et moteurs d'IA) et des articles Méthodes.
Révision du même jour : image facultative sur chaque carte ; annales produites par le projet Claude « Exercices
interactifs » (fichier HTML autonome) et déposées par le back-office. Lot 1c : source et licence des annales,
notions avec libellés, mesure d'audience, résumé de publication (§ 7, 9, 11, 13). Lot 1d : back-office Sveltia CMS
à l'adresse /admin/ (§ 2, 3, 4, 7, 9). Lot 1e (décisions du 27/11) : une erreur de contenu retient seulement sa
fiche, crédit saisi avec l'image ou case de risque, bandeau d'état dans /admin/, dépôt rapide et import des fichiers
avec leur bloc de métadonnées, nouvelle version à valider (§ 2, 4, 5, 7, 9, 10, 11, 13).

## 1. Objet et priorités

Site de référence de cours, exercices interactifs, études de cas et annales en sciences industrielles (SI, STI2D,
Bac Pro MSPC, BTS MS). Priorités, dans l'ordre : **1. contenu et site de qualité, 2. diffusion auprès des
enseignants et visibilité auprès des élèves (référencement), 3. monétisation (reportée, rien à coder)**.

Le site est **statique, gratuit, sans compte, sans cookie**. Une partie du public est mineure : aucune donnée
personnelle, aucun traceur tiers, aucune ressource chargée depuis un tiers, sauf la requête du compteur de la
mesure d'audience GoatCounter (sans cookie, programme servi par le site).

## 2. Décisions

| Sujet | Décision |
|---|---|
| Dépôt | **Un dépôt unique** `industrie-education`. Les 37 anciens dépôts de cours sont repris dedans (lot 1), puis reçoivent une page relais |
| Hébergement | GitHub Pages, publié par une GitHub Action à chaque envoi sur `main`. Le site généré (`_site/`) n'est jamais versionné |
| Domaine | Préproduction sur `s-kajzar.github.io/industrie-education/`. Le domaine `industrie.education` sera posé sur ce dépôt à la bascule (lot 1) |
| Indexation | **Interdite en préproduction** (`site.json` : `"indexable": false`). Ouverte à la bascule |
| Génération | Python 3 + Jinja2. `outils/construire.py` lit `site.json`, `contenus/`, `annales/`, `methodes/`, `catalogue/` et écrit `_site/` |
| Design | `DESIGN.md` et `statique/commun.css`. Vitrine minimaliste (accueil, service) ; registre « atelier » (catalogue, collections, contenus, annales) |
| Images de cartes | **Facultatives** : chaque contenu ou annale peut recevoir une image, téléversée par le back-office avec son crédit (§ 10) ; sans image, la carte garde le bandeau typographique (thème + collection) |
| Illustrations et images | Planches techniques anciennes du domaine public ou sous CC0 pour l'accueil, les thèmes, Labo, Maquettes et articles ; images de cartes du domaine public, sous CC0, œuvres personnelles de Sébastien ou autorisées par écrit. **Jamais d'image générée par IA** (§ 10) |
| Back-office | **Sveltia CMS** (libre, MIT), servi par le site à l'adresse `/admin/` (lot 1d, remplace Pages CMS) : images, dépôt des contenus et annales autonomes, édition des données et des articles sans toucher au code. Connexion par jeton d'accès GitHub ; chaque enregistrement est un commit sur `main` (§ 9) |
| Back-office dynamique (décision du 27/11) | **Pas de back-office dynamique avant la V2 avec comptes.** La V2 sera une application séparée ; d'ici là, le site reste entièrement statique |
| Publication fiable (décisions du 27/11, lot 1e) | **Une erreur de contenu ne retient que sa fiche** : le reste du site part en ligne, la fiche est signalée « à corriger » (résumé de publication, bandeau de `/admin/`) ; une erreur de code arrête toujours la publication. Contrôles dès la saisie dans `/admin/`, brouillons jamais bloquants. Pas de branche par enregistrement : les commits restent directs sur `main` |
| Annales | Produites hors du dépôt par le **projet Claude « Exercices interactifs »** (gabarit `gabarit-exercice-interactif.html`) : un fichier HTML autonome par sujet. Déposées par le back-office avec une fiche (`annale.json`), enveloppées par le site comme les contenus repris, jamais modifiées. Publication seulement au statut `relu` (§ 11) |
| Référencement | Socle technique dès le lot 1 ; contenus lisibles par les moteurs et les IA ; articles Méthodes relus, publiés à date programmée (§ 12) |
| Mesure d'audience | **GoatCounter** (goatcounter.com, décision du 10/12/2026, lot 1i, à la place d'Umami Cloud et de ses 6 mois d'historique) : gratuit, sans cookie ni bandeau, hébergé dans l'UE, historique sans limite. Code du compte réglable dans `site.json` (`goatcounter`, vide = aucune mesure). Programme d'envoi `statique/mesure.js` servi par le site (pas de `count.js` chargé depuis `gc.zgo.at`) ; seule requête extérieure : `https://<code>.goatcounter.com/count`, avec le chemin sans paramètres, le titre, la provenance sans paramètres et la taille d'écran ; rien depuis `localhost`. Cinq actions comptées comme événements, avec le seul identifiant de la page en titre : annale commencée en entraînement ou en examen, copie corrigée, impression, projection. Export CSV trimestriel par Sébastien. Google Search Console et Bing Webmaster Tools à la bascule. Temps actif par page (19/12/2026) : paliers 1, 3, 10, 30, 60, 120 min envoyés en événements `temps<chemin><n>min`. **Google Analytics 4** (décision du 19/12/2026, remplace « jamais Google Analytics ») : `site.json` → `ga4`, chargé par `mesure.js` seulement après « Accepter » sur le bandeau de consentement (Refuser de même poids, choix gardé 6 mois, bouton « Cookies »), conservation 2 mois, signaux Google coupés ; GoatCounter reste la mesure complète |
| Comptes élève / prof | Hors périmètre (V2 ultérieure) |
| Monétisation, encarts partenaires | Hors périmètre. Principes du financement dans À propos (`#financement`) ; page Partenaires retirée le 11/12/2026 |

## 3. Arborescence et URL

Adresses relatives à la racine du site (préfixe `/industrie-education/` en préproduction, géré par
`site.json` → `base`). Toutes les URL se terminent par `/` (un dossier, un `index.html`).

| Page | URL | Gabarit |
|---|---|---|
| Accueil | `/` | `accueil` |
| Catalogue | Hors du menu depuis le 11/12/2026 (un seul chemin : accueil, thème, famille, contenu) : page des résultats de la recherche, `noindex, follow`, hors du sitemap. `/catalogue/` (filtres dans l'adresse : `?q=`, `public=`, `theme=`, `famille=` (lot 3a, avec son thème : `?theme=mecanique&famille=rdm`), `type=`, `niveau=`) | `catalogue` |
| Public | `/si/`, `/sti2d/`, `/bac-pro-mspc/`, `/bts-ms/` | `liste` |
| Thème | `/mecanique/`, `/energie/`, `/numerique/`, `/systemes/`, `/habitat/` | `liste` ; `theme` (tuiles) si le thème a des familles (lot 3a ; plus de seuil depuis le 11/12/2026) |
| Famille (lot 3a) | `/<theme>/<famille>/` (ex. `/mecanique/rdm/`, `/mecanique/autres/`) : seulement pour un thème présenté par familles, et une famille dont les contenus viennent de plusieurs collections (sinon sa tuile mène à la page de la collection) | `famille` |
| Collection | `/<collection>/` (ex. `/statique/`) | `collection` |
| Contenu | `/<collection>/<contenu>/` (ex. `/statique/cadre-velo/`) | `contenu` |
| Annales | `/annales/`, `/annales/<filiere>/` | `annales` |
| Annale | `/annales/<annale>/` (nom neutre, ex. `/annales/levage-dechargement-sacs-linge/`) | `annale` |
| Labo | `/labo/`, puis `/labo/<tp>/` | `vitrine-section`, puis `labo` |
| Maquettes | `/maquettes/`, puis `/maquettes/<maquette>/` | `vitrine-section`, puis `maquette` |
| Méthodes | `/methodes/`, `/methodes/<article>/` | `methodes`, `article` |
| Service | `/a-propos/`, `/mentions-legales/`. Retirées le 11/12/2026, adresses redirigées : `/enseignants/` → `/a-propos/#partager`, `/partenaires/` → `/a-propos/#financement`, `/credits/` → `/mentions-legales/#sources-et-licences` (liste de crédits supprimée le 11/12/2026) | `service` |
| Back-office (hors du site public) | `/admin/` | `admin` (Sveltia CMS) |
| Erreur | `/404.html` | `service` |

Noms réservés (une collection ne peut pas les prendre, la construction s'arrête sinon) : `catalogue`, `annales`,
`labo`, `maquettes`, `methodes`, `si`, `sti2d`, `bac-pro-mspc`, `bts-ms`, `mecanique`, `energie`, `numerique`,
`systemes`, `habitat`, `enseignants`, `partenaires`, `a-propos`, `mentions-legales`, `credits`, `medias`, `_`,
`admin` (back-office, lot 1d), `classe` et `compte` (gardés pour la V2).

Un thème sans contenu ni annale publiés est traité comme une filière inactive : « Bientôt » sur l'accueil, pas de
page, absent du sitemap, aucun lien vers lui. Le traitement disparaît dès qu'un contenu y est publié (lot 1c).

> Le dossier technique `statique/` du dépôt est publié sous `/_/` (`/_/commun.css`, `/_/polices/…`), pour laisser
> l'adresse `/statique/` à la collection Statique.

## 4. Structure du dépôt

```
CLAUDE.md                consignes pour Claude Code
TRAME.md                 ce document
DESIGN.md                design system
admin/config.yml         configuration du back-office Sveltia CMS, servi à l'adresse /admin/ (§ 9)
site.json                nom, base, indexable, GoatCounter, éditeur, contact, titres et accroches d'accueil
catalogue/
  themes.json            les 5 thèmes (id, nom, exemples, illustration, familles : lot 3a)
  publics.json           les 4 publics (id, nom, actif)
  a-la-une.json          les contenus de l'accueil (identifiants)
  notions.json           les notions (id, nom) : identifiants des fiches, libellés affichés (lot 1c)
  partenaires.json       vide en V1
  a-venir.json           Labo et Maquettes « à venir » : titre, promesse, planche (lot 1c)
contenus/<collection>/   collection.json, puis un dossier par contenu (contenu.json, index.html, ressources)
annales/<annale>.json    fiche de l'annale déposée par le back-office : titre, source, origine, statut, image, notions
                         (§ 11) ; le fichier autonome est dans medias/depots/. Variante : annales/<annale>/annale.json
                         + index.html
production/              source unique du projet Claude « Exercices interactifs » (§ 11 ; LISEZ-MOI.md : quoi charger où)
  INSTRUCTIONS-PROJET.md instructions du projet (v2, lot 2)
  PROMPT-ANNALES-EDUSCOL.md  prompt des annales éduscol (bloc A : compléments permanents)
  gabarit-exercice-interactif.html  gabarit v2 (lot 2)
  proteger.py            protection des réponses, dernière étape de la production (lot 2)
  FICHE-INTEGREE.md      bloc de métadonnées des fichiers HTML du projet Claude « Exercices interactifs » (§ 11)
methodes/<article>.md    articles Méthodes (front matter + Markdown, § 12)
medias/
  illustrations/         originaux des planches (accueil, thèmes, labo, maquettes, articles)
  cartes/                originaux des images de cartes
  depots/                fichiers HTML autonomes des fiches (contenus déposés, annales)
  import/                dépôt rapide : fichiers HTML déposés, en attente d'import (lot 1e)
  a-relire/              nouvelles versions de fichiers, en attente de validation (lot 1e)
gabarits/                gabarits Jinja2
statique/                publié sous /_/ : commun.css, commun.js, projeter.js, polices/, lib/
outils/
  construire.py          génération du site
  reprendre.py           lot 1-A : reprise des anciens dépôts (outils/reprise.json : dépôts et décisions ;
                         outils/reprise-etat.json : valeurs écrites, pour une relance sans écraser ;
                         outils/rapport-reprise.md : rapport régénéré)
  illustrations.py       traitement des illustrations (§ 10)
  annale.py              contrôle d'une annale ou d'un contenu autonome (§ 11)
  importer.py            import des fichiers déposés : fiches en brouillon, nouvelles versions (§ 11, lot 1e)
  verifier-annales.js    contrôle 20/20 des annales avant la construction (code commun : annale-parfaite.js)
  charge-annale.js       lecture des corrections d'un fichier v1 ou v2 protégé, pour le contrôle 20/20 (lot 2)
  chaine.js              chaîne de publication : contrôle 20/20, puis construction
  format-donnees.js      format des données écrit par le back-office ; aligne les fichiers du dépôt (§ 9)
prompts/                 un prompt par lot, plus ANNALE.md et METHODE.md
tests/
.github/workflows/       publier.yml (envoi sur main), quotidien.yml (publication programmée)
```

## 5. Format d'un contenu

`contenu.json` :

```json
{
  "id": "cadre-velo",
  "titre": "Cadre de vélo tout terrain",
  "type": "exercice",
  "niveau": 3,
  "duree_min": 70,
  "mots_cles": ["Statique analytique", "PFS", "Solide soumis à deux forces"],
  "requete_cible": "exercice statique corrigé PFS",
  "description": "Isolements successifs d'un cadre de VTT tout suspendu.",
  "notions": ["pfs", "solide-deux-forces"],
  "image": {"fichier": "medias/cartes/cadre-velo.jpg", "alt": "Cadre de VTT et ses liaisons"},
  "mode": "repris",
  "source": "S-Kajzar/STATIQUE : cadre-velo.html",
  "mis_a_jour": "2026-11-26"
}
```

- `type` ∈ `cours`, `exercice`, `activite`, `etude`, `qcm`, `formulaire`.
- Thème et publics sont hérités de `collection.json` (surchargeables dans `contenu.json`).
- **Familles** (lot 3a) : `catalogue/themes.json` → `familles` : `[{"id": "rdm", "nom": "Résistance des matériaux",
  "collections": ["rdm"], "ordre": 2, "illustration": {…}}]` (`ordre` et `illustration` facultatifs), éditables dans
  `/admin/` (rubrique Thèmes). Une collection appartient à une seule famille ; une collection inconnue (aucun dossier
  `contenus/<collection>/`), rangée dans deux familles, ou un identifiant de famille invalide, en double ou `autres`
  (réservé) **arrêtent la construction**, avec la correction à faire. La famille d'un contenu est celle de sa
  collection dans son thème ; `contenu.json` → `famille` la surcharge (identifiant d'une famille de son thème, ou
  `autres`) ; une famille inconnue est ignorée et signalée « à compléter ». Un thème qui a des familles
  est présenté par tuiles (décision du 11/12/2026 : plus de seuil de 15 contenus, une famille d'une seule ressource a sa tuile) (une par famille, « Autres » pour les contenus sans famille) et
  pages de famille ; sinon, la page du thème reste une liste par collection.
- **Ordre** (lot 3a, revu le 11/12/2026 sur le modèle des sites STATIQUE et Modélisation) d'une collection, d'une
  famille et de leurs pages : sections Cours, Formulaire, Exercices, Études de cas ; la section Exercices est découpée
  en sous-parties : `contenu.json` → `partie` (facultatif, ex. « Statique graphique »), dans l'ordre d'apparition, puis
  les exercices sans partie, puis « Entraînement » (activités et QCM). Pas de numérotation des cartes ; dans chaque type, par niveau croissant (sans niveau en dernier). `collection.json` → `ordre`
  (liste d'identifiants, écrite par la reprise : ordre d'origine du dépôt) ne fait plus que départager les contenus de
  même type et de même niveau ; dans une famille, ensuite, l'ordre des collections de la famille.
- `anciennes_adresses` (lot 3a, facultatif) : adresses (`collection/identifiant`) des fiches que ce contenu remplace,
  passées en brouillon ; la construction y écrit une page de correspondance noindex vers lui (hors du sitemap). Une
  adresse encore prise par une page publiée est laissée telle quelle et signalée.
- `requete_cible` (facultatif) : la recherche principale visée, utilisée pour le titre et la description (§ 12).
- `image` (facultatif) : image de la carte, avec son crédit ou la case de risque (§ 10) ; sans image, bandeau
  typographique.
- `notions` : identifiants de notions partagés entre contenus, annales et articles ; ils servent au maillage interne
  (« Pour s'entraîner », « Tombé à l'examen », « Méthode associée »).
- `mode: "repris"` : `index.html` est un fichier autonome (ancien dépôt, ou nouvel exercice produit par le projet
  Claude « Exercices interactifs »), copié tel quel. La construction l'enveloppe (fil d'Ariane, précédent / suivant,
  Signaler) sans modifier son corps.
- `mode: "natif"` : le corps est écrit pour le gabarit `contenu`.
- **Contenus repris d'un ancien dépôt** (lot 1-A, `outils/reprendre.py`) : `source` « S-Kajzar/<dépôt> : <fichier> »,
  statut `relu`, ressources du fichier à côté de lui (chemin relatif d'origine). `collection.json` reçoit
  `pages_d_origine` (`{"cours-statique-analytique.html": "cours-statique-analytique", "index.html": ""}`) : dans le
  dossier de chaque contenu repris, la construction écrit une **page de correspondance** noindex par ancien nom de
  page (hors du sitemap), qui renvoie vers le contenu qui la remplace (vide ou non publié : la page de la collection) ;
  les liens relatifs d'origine du fichier, jamais modifié, mènent ainsi à la bonne page. Un nom déjà pris dans le
  dossier (`index.html`) est laissé tel quel.
- **Gros dépôt à une seule page** (`?ex=`, lot 1-A) : la page est copiée une fois dans
  `contenus/<collection>/module/` (fiche `"module": true` : page publiée, sans carte, non comptée, hors du sitemap
  depuis le lot 3a) ; chaque exercice a sa fiche
  (`"ex": "<id>"`, sans fichier), dont la carte et l'adresse mènent à `/<collection>/module/?ex=<id>`. Sans page de
  module publiée, ses exercices sont retenus. Découpage en une page par exercice : lot 3.

## 6. Gabarits

| Gabarit | Contenu | Maquette |
|---|---|---|
| `accueil` | Titre évolutif tapé au clavier (ou accroche) sur illustration (DESIGN § 7 et § 9), recherche, index des 5 thèmes (lot 3a : nombre de familles et de contenus d'un thème présenté par familles), 4 publics, contenus à la une, Annales, bloc « Bientôt : Labo et Maquettes » | Canvas, « Accueil retenue — M1 × charte atelier » |
| `catalogue` | Filtres Thème / Famille (lot 3a : pour un thème présenté par familles) / Type / Filière / Niveau ; cartes (image si elle existe, sinon bandeau) ; compteur ; fonctionne sans JavaScript | Canvas, « Catalogue — M1 × charte atelier » |
| `liste` | Public ou thème : titre sur rail, illustration du thème, collections groupées, cartes | — |
| `theme` | Lot 3a, thème présenté par familles : titre sur rail, illustration du thème, une tuile par famille (nom, nombre de contenus, répartition par type, trois titres d'exemple, illustration ou bandeau typographique ; toute la tuile est un lien), « Autres », tuile des annales du thème ; aucune carte de contenu | — |
| `famille` | Lot 3a : fil d'Ariane (thème, famille), titre sur rail, sections Cours, Formulaire, Exercices (sous-parties, puis Entraînement), Études de cas (§ 5, ordre) | — |
| `collection` | Titre, description, contenus par sections comme `famille` (§ 5, ordre), sans numérotation | — |
| `contenu` | Enveloppe des contenus repris ; gabarit complet pour les contenus natifs ; bloc de maillage (§ 12) | Charte atelier existante |
| `annales` | Index par filière, épreuve, session | — |
| `annale` | Enveloppe du fichier autonome (fil d'Ariane, Signaler, annales voisines) + fiche compacte au-dessus du fichier (filières, durée, thème, notions, « Pour réviser », ligne de crédit) ; titre et description de la page générés depuis la fiche | Lot 1b, fiche compacte au lot 1c |
| `vitrine-section` | Labo et Maquettes tant qu'ils sont « à venir » : planche facultative, promesse de `a-venir.json` dans un bloc « Bientôt », sans date ni formulaire | Lot 1c |
| `labo`, `maquette` | TP virtuel ; maquette numérique 3D | Lot 6 |
| `methodes`, `article` | Liste des articles ; article (auteur, date, sommaire, contenus liés) | Lot 4 |
| `service` | À propos (raison d’être : la connaissance pour tous les élèves), Mentions légales (avec les crédits), 404 | — |

## 7. Lots

Chaque lot : une session Claude Code, des tests verts, une pull request, une `NOTE-DE-LIVRAISON.md` à jour
(fait, testé, à faire par Sébastien, écarts). Puis on s'arrête.

| Lot | Contenu | État |
|---|---|---|
| **0 Socle** | Structure, gabarits, construction, démonstrations, 1 contenu repris, publication, tests | **livré** (PR n° 1) |
| **1-A Reprise** | `outils/reprendre.py` : reprise des anciens dépôts de cours de S-Kajzar (sauf exceptions et doublons tranchés le 8/12) en contenus repris, fichiers copiés sans modification, ressources à côté de chaque page, pages de correspondance des anciens noms, gros dépôts à une page avec `?ex=` (une fiche par exercice, un seul fichier `module/`), métadonnées de l'ancien catalogue, contrôles des fichiers autonomes, rapport de reprise ; à la une et démonstrations en brouillon. Prompt : `prompts/LOT-1A.md` | **livré** (PR n° 15) |
| **1-B Bascule** | Pages relais dans les anciens dépôts (y compris `?ex=`) ; socle SEO technique (§ 12.1 et 12.2) ; bascule du domaine, indexation, Search Console (GoatCounter : rien à refaire, lot 1i) | à faire |
| **1b Back-office, images, dépôts** | Pages CMS (§ 9) ; images de cartes et planches (§ 10) ; dépôt des contenus et annales autonomes (§ 11) ; index des annales et première annale ; page Crédits. Prompt : `prompts/LOT-1B.md` | **livré** (PR n° 3) |
| **1c Préproduction montrable** | Corrections du lot 1b (fiche d'annale compacte, filières et thèmes cohérents, notions avec libellés, mentions légales) ; source et licence des annales ; vérification automatique « annale parfaite » ; mesure d'audience (adresse du script, 5 événements) ; résumé de publication ; pages Labo et Maquettes « à venir » ; back-office réordonné. Prompt : `prompts/LOT-1C.md` | **livré** (PR n° 4) |
| **1d Back-office sur le site** | Sveltia CMS à l'adresse `/admin/`, à la place de Pages CMS : connexion par jeton, rubriques reprises, notions choisies dans la liste, une rubrique pour toutes les collections, format des données aligné, guide réécrit. Prompt : `prompts/LOT-1D.md` | **livré** (PR n° 6) |
| **1e Publication fiable et dépôt en un geste** | Une erreur de contenu retient seulement sa fiche ; contrôles dès la saisie ; crédit saisi avec l'image ou case de risque ; brouillons jamais bloquants ; bandeau d'état dans `/admin/` et résumé « À corriger » ; dépôt rapide de 1 à 10 fichiers, import avec le bloc de métadonnées, nouvelle version à valider. Prompt : `prompts/LOT-1E.md` | **livré** (PR n° 9) |
| **1f Publication à l'abri des tests instables** | Lectures du dépôt local des tests de `/admin/` fiabilisées (nouvelles tentatives, attentes explicites) ; tests de `/admin/` sur un dépôt d'essai figé ; conformité des données réelles sans navigateur, signalée sans bloquer ; deux suites (« publication » à chaque enregistrement de contenu, complète dès que le code change, workflow « Vérifier le code » sur les pull requests) ; une nouvelle tentative en CI, tests instables signalés ; échec d'un test expliqué dans le résumé et le bandeau. Prompt : `prompts/LOT-1F.md` | **livré** (PR n° 10) |
| **1g Dépôt rapide sans aucune saisie** | Aucun champ éditorial obligatoire dans `/admin/` ; ne retiennent plus une fiche qu'un fichier techniquement invalide et une annale relue sous 20/20 (plus les conflits d'adresse), le reste devient « à compléter » ou « source à régulariser » ; import qui préremplit tout (fiche intégrée, formulaire, Réglages, déduction : identifiant tiré du titre, thème par mots-clés, notions, durée, source par défaut, collection créée) ; case « Déjà relus et testés » ; aucun texte ne casse une page ; migration de la fiche « index ». Prompt : `prompts/LOT-1G.md` | **livré** (PR n° 11) |
| **1h Image au dépôt, images rangées, publication indépendante du contenu** | Image de la carte (et son crédit) déposée avec chaque fichier du dépôt rapide, rangée dans `medias/cartes/<id>.<ext>` ; images de la rubrique Contenus rangées dans `medias/cartes/` (cause établie, correctif de configuration), et image restée dans le dossier de sa fiche acceptée par la construction ; licences Pexels et Unsplash (avec l'adresse de la photo) ; dépôt en double sans fiche créée, titre déjà utilisé signalé ; suite « publication » indépendante du contenu (sites d'essai, contrôle des fichiers déposés dans la chaîne, critère d'acceptation sur trois dépôts factices). Prompt : `prompts/LOT-1H.md` | **livré** (PR n° 14) |
| **1i Mesure d'audience GoatCounter** | Umami remplacé par GoatCounter : `statique/mesure.js` servi par le site, code du compte dans `site.json` et `/admin/`, 5 événements, mentions légales et À propos, guide du back-office (§ 7), tests « seul hôte extérieur : le compteur » ; compte créé par Sébastien | **livré** (cette PR) |
| **2 Gabarit v2** | Gabarit v2 dans `production/` (source unique du projet Claude) : réponses et corrections illisibles à l'inspection avant validation (entraînement) ou remise (examen), accueil écrit dans le HTML, fiche intégrée et ligne de crédit, `id` ou `name` sur chaque champ, console sans erreur ni avertissement, événement de résultats ; `production/proteger.py` (protection, mise à niveau d'un fichier v1) ; contrôle 20/20 des fichiers v1 et v2 ; avertissements « réponses lisibles » et « accueil construit par script » ; instructions du projet v2. Prompt : `prompts/LOT-2.md` | **livré** (PR n° 13) |
| **2b Tracés** | Amélioration des tracés du gabarit (dans `production/`, puis rechargé dans le projet Claude), puis re-dépôt des fichiers concernés | plus tard |
| **3a Sous-familles** | Familles de collections par thème (`catalogue/themes.json` → `familles`, éditables dans `/admin/`, rubrique Thèmes ; surcharge dans `contenu.json`) ; page de thème à tuiles (une par famille, « Autres » pour les collections sans famille, aucune carte) pour un thème de plus de 15 contenus publiés ; page de famille `/<theme>/<famille>/` (cours, exercices et activités par difficulté, QCM, études) ; filtre « Famille » du catalogue ; pages de module hors du sitemap ; doublons du dépôt rapide remplaçant les versions reprises, avec redirections ; même ordre sur les pages de collection ; familles annoncées sur l'accueil. Prompt : `prompts/LOT-3A.md` | **livré** (PR n° 17) |
| **3 Qualité + maillage** | Une page par contenu pour les gros dépôts ; notions et blocs de maillage ; mode projection ; Signaler relié à un formulaire ; checklist qualité ; filtres de l'index des annales | à faire |
| **3s Signaler relié à un formulaire** | Formulaire « Signaler une erreur » replié en bas de chaque contenu (natif, repris, annale) et dans À propos (remarque générale), sans donnée personnelle ; service de signalement (Cloudflare Worker gratuit, `signalement/`) qui crée un ticket « à trier » dans un dépôt privé ; étiquette « validé » posée par Sébastien → correction par Claude Code (abonnement) et une pull request par ticket ; effacement des tickets six mois après traitement. Décision de Sébastien du 10/12/2026 | **livré** (cette PR) |
| **3t Page Contact** | Page Contact (pied de page, à côté des Mentions), ouverte à tous ; bouton « Signaler / commenter » sous chaque ressource et dans le gabarit de conversion ; motifs (erreur, commentaire sur un sujet, besoin, partenariat, autre), profil facultatif, sujet choisi dans la liste des ressources ; aucun champ d'adresse (réponse : courriel à contact@industrie.education) ; correction automatique réservée aux erreurs et commentaires. Décision de Sébastien du 13/12/2026 | **livré** (cette PR) |
| **4 Méthodes** | Gabarits `methodes` / `article` ; publication programmée (`quotidien.yml`) ; `prompts/METHODE.md` ; 4 premiers articles relus (§ 12.4) | à faire |
| **5 Automatisation** (optionnel) | Production d'une annale lancée depuis GitHub via l'Action Claude Code (clé d'API payante), avec les instructions du projet Claude | plus tard |
| **6 Labo et Maquettes** | Gabarits `labo` et `maquette` (visionneuse 3D auto-hébergée) ; premiers TP et maquettes | plus tard |

## 8. Critères de qualité (tous les lots)

- Accueil : Core Web Vitals en 4G mobile simulée, LCP < 2,5 s et CLS < 0,1 (décision de Sébastien, 11/12/2026 : le
  plafond de 300 Ko est abandonné, le réseau des lycées le permet ; la photo du bandeau est en haute qualité, jusqu'à
  2560 px). Décision de Sébastien du 13/12/2026 : plus aucun plafond de poids des pages (l'ancienne limite de 1 Mo est
  retirée) ; Google retient les Core Web Vitals, pas le poids. Restent : images en WebP, chargement différé hors du
  premier écran, image de carte ≤ 40 Ko.
- Aucune requête vers un tiers, sauf le compteur GoatCounter quand il est configuré (test automatique). Le back-office `/admin/`,
  hors du site public, est une exception documentée (§ 9).
- Aucun lien interne cassé (test automatique).
- Contraste AA (y compris le titre posé sur l'illustration), focus visible, clavier, `lang="fr"`, un seul `h1`.
- Utilisable à 360 px de large, sur tablette, et au vidéoprojecteur.
- Les pages s'affichent sans JavaScript.
- Chaque page publiée a un titre et une description uniques (test automatique, § 12.1).
- **La suite « publication » passe sur un dépôt sans contenu** (lot 1h) : elle ne garde que des règles valables pour
  n'importe quel contenu (liens internes, requêtes vers un autre hôte, `noindex`, poids, un seul `h1`, 360 px, sans
  JavaScript, pour les pages construites par le site ; d'un fichier autonome, seulement l'enveloppe). Les tests de
  comportement qui supposent un contenu précis passent sur des sites d'essai figés (suite « code »). Critère
  d'acceptation, dans « Vérifier le code » (`npm run test:critere`) : la suite passe sur trois dépôts factices, sans
  aucun contenu, avec un fichier qui appelle un autre hôte (fiche retenue), avec un fichier qui déborde à 360 px (fiche
  signalée).

## 9. Back-office (Sveltia CMS, à l'adresse /admin/)

Depuis le lot 1d, le back-office est **Sveltia CMS** (paquet npm `@sveltia/cms`, version figée, licence MIT), servi
par le site lui-même à l'adresse `/admin/`. Il édite directement les fichiers du dépôt par l'API de GitHub : pas de
serveur, pas de base de données ; chaque enregistrement est un commit sur `main`, et la publication suit le circuit
habituel (Action : import, contrôle 20/20, construction, tests, Pages). Il remplace Pages CMS (lots 1b et 1c). Il sert
uniquement à Sébastien.

- **Connexion** : jeton d'accès personnel GitHub à granularité fine, limité à ce dépôt, permission « Contents » en
  lecture et écriture. Ni application OAuth, ni authentificateur tiers. Pas de flux éditorial : le champ `statut`
  gère les brouillons.
- **Script servi par le site** : la construction copie `dist/sveltia-cms.js` et `dist/chunks/` (sans les `.map`),
  la traduction française et `admin/config.yml` dans `_site/admin/`, et génère `admin/index.html`
  (`gabarits/admin.html`). Rien n'est versionné, rien n'est chargé depuis unpkg. Sans le paquet (`npm ci`), la
  construction s'arrête.
- **Hors du site public** : `noindex, nofollow`, absent du sitemap, `Disallow` dans `robots.txt`, aucun lien depuis
  une page publique. Exception documentée à la règle « aucune requête vers un tiers » (CLAUDE.md) : `api.github.com`,
  `avatars.githubusercontent.com` et `cdn.jsdelivr.net` (polices de l'interface) ; un adulte seul s'y connecte.
- **Interface en français**, quelle que soit la langue du navigateur ; utilisable sur ordinateur et sur téléphone
  (connexion sur mobile par QR code).
- **Format des données** : Sveltia écrit les JSON avec 2 espaces, listes et objets développés, clés dans l'ordre de
  la configuration, sans les champs facultatifs vides. Les fichiers du dépôt sont alignés sur ce format
  (`outils/format-donnees.js`, vérifié par les tests) ; les fiches créées par l'import aussi.
- **Bandeau d'état** (lot 1e, `admin/admin.js`) : en haut de `/admin/`, « Publication en cours », « En ligne depuis
  hh:mm » ou « Échec : voir le détail », avec le nombre de fiches retenues et d'images à régulariser, chacun relié à
  sa liste et aux corrections ; lot 1h : « Dernier import », ce que l'import de cette publication a fait des images
  déposées (publiée, « à régulariser » ou non publiée, avec la raison), des fichiers déjà déposés et des titres déjà
  utilisés. Sources : `admin/etat.json`, écrit par la construction, et l'API publique de GitHub,
  sans jeton (au chargement, au retour sur l'onglet, après un enregistrement ; jamais en continu).
- **Tester le fichier** (lot 1e) : depuis une fiche, « Télécharger pour tester » enregistre le fichier HTML sur
  l'ordinateur (jamais ouvert dans `/admin/`) ; une nouvelle version à relire a son propre lien et la case
  « Valider la nouvelle version ».
- **Images rangées dans `medias/`** (lot 1h) : la rubrique Contenus déclare `media_folder: /medias/cartes`. Sans cela,
  Sveltia rangeait l'image d'une fiche de contenu À CÔTÉ de la fiche (une collection à `path` a par défaut un dossier
  de médias relatif à la fiche, et il ignore le dossier d'un champ identique au dossier global). La construction
  accepte aussi une image restée dans le dossier de sa fiche (nom seul ou chemin relatif), traitée comme une image de
  carte ; une image de ce dossier que plus rien ne cite est signalée orpheline.

`admin/config.yml` déclare, dans l'ordre d'usage, chaque rubrique avec sa ligne d'aide en français :

| Rubrique | Fichiers | Champs |
|---|---|---|
| Dépôt rapide (lots 1e, 1g, 1h) | `medias/import/` (une entrée par dépôt, supprimée par l'import) | Liste « ressources » de 1 à 10 éléments : fichier HTML (seul champ obligatoire), et, au choix, l'image de sa carte (JPEG, PNG ou WebP) avec son crédit (texte alternatif, licence, source, auteur, référence d'autorisation, case de risque) ; résumé de chaque élément : nom du fichier, « + image » ; facultatifs, appliqués à tous les fichiers du dépôt : type, filières, thème, collection, source ; case « Déjà relus et testés : publier dès l'import » (décochée) |
| Annales | fiches des annales (`annales/<id>.json`) | Titre, présentation (sans limite de longueur), fichier HTML autonome (téléversé), « Tester le fichier » (téléchargement, validation d'une nouvelle version), image de carte avec son crédit, filières, thème, notions (choisies dans la liste), notions proposées, requêtes d'élèves, pistes d'illustration, durée, origine (diplôme, épreuve, session), affichage de l'origine, source (éditeur, adresse, licence, référence d'autorisation), statut. **Aucun champ éditorial obligatoire** (lot 1g) |
| Contenus | toutes les collections en arborescence (`contenus/<collection>/<id>/contenu.json`) | Titre, type, niveau, durée, description, thème et filières (sinon ceux de la collection), famille et anciennes adresses (lot 3a), mots-clés, requêtes, notions (choisies dans la liste), notions proposées, pistes d'illustration, **image de carte avec son crédit**, fichier HTML autonome (nouveaux contenus), « Tester le fichier », statut. **Aucun champ éditorial obligatoire** (lot 1g) |
| Accueil | `catalogue/a-la-une.json`, `catalogue/a-venir.json` | Contenus à la une ; Labo et Maquettes : titre, promesse, planche |
| Notions | `catalogue/notions.json` (une entrée par notion) | Identifiant, libellé affiché, synonymes (import, lot 1g) |
| Thèmes | `catalogue/themes.json` | Nom, nom court, exemples, illustration avec son crédit, mots-clés (thème proposé à l'import, lot 1g), familles (lot 3a : identifiant, nom, collections, ordre, illustration avec son crédit) |
| Réglages du site | `site.json` | Éditeur, contact, code GoatCounter (lot 1i), indexable, titres de l'accueil par moment, accroches de l'accueil, planche de l'accueil, valeurs par défaut du dépôt rapide (type, filières, thème, collection, source ; lot 1g) |
| Ressources | `medias/cartes/`, `medias/illustrations/` (images), `medias/depots/` (fichiers HTML), `medias/import/` (dépôt rapide en attente) | Téléversement, 5 Mo au plus par fichier, noms nettoyés ; aucune transformation des images, aucune banque d'images |
| Articles (lot 4) | `methodes/*.md` | Titre, résumé, date de publication, statut (brouillon, relu), notions, corps |

Règles (lots 1e et 1g) : la construction ne publie pas un article, un contenu ou une annale au statut `brouillon`.
Depuis le lot 1g, ne **retiennent** plus une fiche (non publiée, retirée si elle était en ligne, erreurs listées avec
le champ et la correction) que : un **fichier techniquement invalide** (ressource extérieure, plus de 5 Mo, structure,
lien interne cassé), une **annale relue sous 20/20**, et un **conflit d'adresse** (identifiant en double, réservé, ou
différent du nom de la fiche ; fiche illisible). **Tout le reste est un avertissement « à compléter »**, sans effet
sur la publication : titre, présentation ou description absents, courts ou longs (une phrase est générée, la
description de la page raccourcie), filière absente (publiée hors des pages de filière), thème absent ou inconnu
(classée provisoirement dans le thème par défaut des Réglages), identifiant de filière, de thème ou de notion inconnu
(ignoré), durée, date ou niveau invalides (ignorés). Une annale relue sans source complète est publiée sans ligne de
crédit et listée « **source à régulariser** », comme une image à régulariser. Pour un brouillon, tout n'est
qu'avertissement. Une image ne retient jamais sa fiche (§ 10). Aucun texte venu des données ne peut casser une page :
il passe à la ligne partout, le titre de page est raccourci (60 caractères, entre deux mots), la description aussi
(160 caractères), les cartes tronquent un texte long à l'affichage. Une **erreur de structure ou de code** (gabarit, `site.json`, catalogue, test de page) arrête la publication,
de même que `indexable: true` tant que le nom de l'éditeur, le directeur de la publication ou le contact sont vides. Le
statut `relu` est posé par Sébastien seul : dans le back-office, ou en cochant « Déjà relus et testés » dans le dépôt
rapide (lot 1g). Chaque publication écrit le résumé de publication dans le récapitulatif de l'Action : « À corriger »
d'abord (dont « À compléter »), puis les images et les sources à régulariser et le tableau de bord (comptes
seulement). Attention : le dépôt étant public, un fichier au statut `brouillon` est invisible sur le site mais
lisible sur GitHub.

Tests de la publication (lot 1f) : un enregistrement de contenu seul ne relance que les tests du site construit (suite
« publication ») ; dès qu'un commit touche au code depuis la dernière mise en ligne, la suite complète tourne avant la
mise en ligne. En intégration continue, chaque test a droit à une nouvelle tentative : un test réussi à la seconde est
« instable », signalé dans le résumé et le bandeau sans rien bloquer. Un test en échec arrête la publication ; le résumé
et le bandeau donnent son nom, la catégorie (code, et non contenu) et quoi faire (relancer l'exécution, puis, si
l'échec se répète, transmettre le résumé à une session Claude Code). Les fichiers de données sont comparés à
`admin/config.yml` sans navigateur : un écart est signalé dans le résumé, sans bloquer.

## 10. Illustrations

- **Crédit saisi avec l'image** (lot 1e) : chaque champ image (cartes des contenus et annales, planches de l'accueil,
  des thèmes, de Labo et Maquettes) est un objet : fichier, texte alternatif, licence, source (adresse), auteur,
  référence d'autorisation, et la case `risque_accepte`. Plus de registre `medias/CREDITS.json` : le résumé de publication est produit à partir des fiches (plus de page de
  crédits depuis le 11/12/2026, décision de Sébastien).
- **Licences acceptées** (liste fermée) : `domaine-public`, `cc0`, `oeuvre-personnelle` (photo ou dessin de
  Sébastien), `autorisation-ecrite` (référence de l'autorisation obligatoire, ex. un constructeur), et, depuis le
  lot 1h (décision du 30/11), `pexels` (« Licence Pexels ») et `unsplash` (« Licence Unsplash ») : usage commercial et
  modification permis, sans attribution obligatoire ; le site crédite quand même. Pour ces deux licences, le crédit
  n'est complet qu'avec l'**adresse de la page de la photo** (champ « source »), sur `pexels.com` ou `unsplash.com`
  (sous-domaines compris) ; l'auteur est recommandé. Sans adresse valable, le crédit est incomplet et la case de
  risque s'applique. Depuis le 11/12/2026 (décision de Sébastien, photos du bandeau et des vignettes de l'accueil),
  `pixabay` (« Licence Pixabay ») aussi, même règle, adresse sur `pixabay.com`. Ni personne reconnaissable, ni marque ou logo visible. Toute autre banque d'images reste interdite
  (Freepik, Adobe Stock, Shutterstock, Pixabay…). Les anciennes vignettes du site ne sont reprises qu'une fois leur
  licence vérifiée et déclarée.
- **Sources d'annales à régulariser** (lot 1g) : sur le modèle des images à régulariser, une annale publiée sans
  source complète est listée « source à régulariser » (bandeau, résumé) et publiée sans ligne de crédit.
- **Case de risque** (V1) : « J'accepte le risque : image publiée sans crédit », décochée par défaut, cochée par
  Sébastien seul. Trois cas : crédit complet (licence de la liste, référence pour une autorisation écrite, adresse de
  la photo pour Pexels et Unsplash) →
  image publiée ; crédit absent ou incomplet et case cochée → image publiée, listée « Images à régulariser » ; ni l'un ni l'autre → image non publiée (bandeau typographique à la
  place), signalée « À corriger ». La case ne couvre que l'absence de crédit : une licence hors liste n'est jamais
  publiée, et **jamais d'image générée par IA**. Une image ne retient jamais sa fiche. Claude n'ajoute aucune image et
  ne coche jamais la case. Une image téléversée que plus aucune fiche ne cite est signalée « image orpheline ».
- **Sources des planches** : œuvres du domaine public (planches de l'Encyclopédie de Diderot et d'Alembert via
  Wikimedia Commons, dessins de brevets américains sans mention de droit d'auteur, gravures techniques anciennes)
  et fichiers sous CC0 (Smithsonian Open Access, autres musées en accès ouvert). **Interdits** : images générées par
  IA, banques d'images à licence propriétaire (sauf Pexels, Unsplash et Pixabay, voir plus haut),
  copies Gallica (réutilisation commerciale payante, incompatible avec une monétisation future).
- **Traitement** (`outils/illustrations.py`, à partir de l'original de `medias/illustrations/`) : niveaux de gris,
  contraste renforcé, fond rendu blanc pur, recadrage, export WebP en plusieurs largeurs (`srcset`). Budgets : 150 Ko
  pour l'illustration d'accueil en grand écran, 60 Ko pour une illustration de thème, 40 Ko pour une image de carte
  (480 px, plus une variante 960 px pour les écrans denses), recadrée au format de la carte.
- **Affichage** : voir DESIGN § 9. Texte alternatif facultatif : laissé vide, l'image est décorative (`alt=""`), ce
  qui convient à une image de carte posée à côté de son titre.
- **Crédits** : plus de liste publique (décision de Sébastien, 11/12/2026) ; le crédit reste saisi dans la fiche. Chaque
  annale cite son sujet d'origine au bas de sa page (attribution exigée par CC BY-NC-SA et Licence Ouverte).
- **Circuit** : Claude propose des planches (lien, licence) ; Sébastien les télécharge et les téléverse par le
  back-office ; la construction les traite et les publie.

## 11. Annales et contenus autonomes : chaîne de production

Les annales et les nouveaux exercices sont produits **hors du dépôt**, dans le projet Claude « Exercices
interactifs ». Ses instructions et son gabarit `gabarit-exercice-interactif.html` (charte, modes entraînement et
examen, chronomètre, notation pondérée, tracés, impression, protection des réponses) font foi pour l'intérieur de ces
fichiers ; leur source unique est le dossier `production/` de ce dépôt (lot 2 ; `production/LISEZ-MOI.md` dit quoi
charger où). Le site ne les modifie jamais : il les range, les enveloppe et les référence. Exemple de référence : l'étude « Système de
levage et de déchargement des sacs de linge » (fichier autonome de 1,8 Mo).

1. **Production** : Sébastien dépose le sujet (PDF ou Word) dans le projet Claude, qui livre un fichier HTML
   autonome et une note de livraison. Sébastien le teste.
2. **Dépôt** (lots 1e, 1g, 1h) : dans le back-office, rubrique **Dépôt rapide**, 1 à 10 fichiers HTML en un seul
   enregistrement, **sans rien saisir** (ou, en repli, sur GitHub, dans `medias/import/`), chacun avec, au choix,
   l'image de sa carte et son crédit. À la publication suivante, `outils/importer.py` crée une fiche préremplie par
   fichier, **en brouillon**, ou en `relu` si Sébastien a coché « Déjà relus et testés » et que le fichier passe les
   contrôles et le 20/20. La saisie à la main (« Nouvelle annale », « Nouveau contenu ») reste possible.
3. **Relecture** : Sébastien télécharge le brouillon depuis sa fiche (« Télécharger pour tester »), le teste en local,
   vérifie ce que l'import a déduit (thème, notions…), complète la fiche (image et crédit…) et passe le statut à
   `relu`.
4. **Construction** : `outils/annale.py` contrôle le fichier (HTML complet, aucune ressource extérieure, liens et
   ancres, poids) ; la construction l'enveloppe et génère la fiche, l'index des annales, les cartes, le sitemap.
5. **Publication** : seulement au statut `relu`.

**Bloc de métadonnées** (lot 1e, revu au lot 1g ; référence pour le projet Claude : `production/FICHE-INTEGREE.md`).
Chaque fichier contient, dans son `<head>`, un bloc invisible `<script type="application/json"
id="fiche-industrie-education">`, format 1, où **tout est facultatif sauf `format`** (1) : `type` (`annale` ou
`exercice`), `id` (neutre, minuscules sans accents, tirets ; donné, il désigne la fiche), `titre` et `presentation`
(en entier, sans limite de longueur), `publics`, `theme`, `notions` (identifiants des listes du site),
`notions_proposees` (`[{id, nom}]`), `duree_min`, `niveau` (exercices, 1 à 3), `origine` (`{diplome, epreuve,
session}`, annales), `source` (`{editeur, url, licence, reference_autorisation}` : le projet Claude la remplit pour
tout sujet adapté), `requetes` (3 à 5 requêtes d'élèves), `pistes_image` (2 ou 3 pistes d'illustration), `collection`
(exercices ; ajout du lot 1e).

**Import** (`outils/importer.py`, lancé par l'Action avant la construction, dans la même exécution) : contrôles de
`outils/annale.py` ; puis **préremplissage complet** (lot 1g), chaque valeur venant, dans cet ordre, de la fiche
intégrée, des champs du formulaire de dépôt, des valeurs par défaut des Réglages (`site.json` → `depot_rapide`), puis
d'une déduction : identifiant tiré du titre (`h1`), 60 caractères au plus coupés entre deux mots, jamais un nom
générique (`index`, `exercice`, `sujet`…), unique sur tout le site (`-2`, `-3`…) ; titre et présentation (premier
paragraphe de l'accueil) complets, ou phrase générée depuis la configuration du gabarit ; type (défaut : exercice) ;
collection d'un exercice (défaut : `exercices`, créée si besoin) ; thème déduit des mots-clés de
`catalogue/themes.json` (titre, présentation, titres de parties), sinon le thème par défaut, toujours signalé « à
vérifier » ; filières (formulaire, puis Réglages ; absentes : publiée sans filière, signalé) ; notions rapprochées des
libellés et synonymes de `catalogue/notions.json` (identifiants connus seulement, signalées « proposées ») ; durée de
la configuration du gabarit ; source (formulaire, puis Réglages : industrie.education, œuvre personnelle) ; origine
vide. Fiche au statut **`brouillon`**, sauf case « Déjà relus et testés » cochée par Sébastien : `relu` si le fichier
passe les contrôles et le 20/20 (`outils/verifier-annales.js --fichiers`), sinon brouillon avec un avertissement ;
Claude ne coche jamais cette case. Fichier rangé dans `medias/depots/<id>.html` sans être modifié ; notions inconnues
dans `notions_proposees`, jamais créées. Un fichier refusé reste dans `medias/import/` et n'empêche pas les autres. Un
seul commit pour tout le dépôt (« Import : 3 fiches créées (toutes en ligne) »). `--reimporter FICHE` réimporte une
fiche existante selon ces règles (migration de la fiche « index », lot 1g).

**Image au dépôt** (lot 1h) : l'image déposée avec un fichier est rangée dans `medias/cartes/<id>.<ext>` (suffixe si
le nom est pris : les noms des banques d'images sont longs et sans intérêt) ; la fiche reçoit l'objet `image` avec le
crédit **tel que saisi** et `risque_accepte` tel que coché (l'import n'ajoute rien, ne coche rien). Le résumé de
l'import et le bandeau disent ce qui arrivera à l'image, avec les règles de la construction : publiée, « à
régulariser » ou non publiée, avec la raison. Une nouvelle version déposée avec une image remplace celle de la fiche
(l'ancienne devient orpheline). L'ancien format d'une entrée (`fichiers`) est encore lu.

**Dépôt en double** (lot 1h) : un fichier identique, octet pour octet, au fichier d'une fiche (`medias/depots/`) ou à
une nouvelle version en attente (`medias/a-relire/`) ne crée aucune fiche ; il est retiré de `medias/import/`
(« Fichier déjà déposé : <titre> (<fiche>) : rien de créé ») et l'image déposée avec lui est posée sur la fiche
existante. Un fichier sans identifiant explicite dont le titre est celui d'une fiche existante crée toujours une fiche
`-2`, signalée « Titre déjà utilisé par <fiche> : supprimez la fiche en trop, ou déposez le fichier comme nouvelle
version (fiche intégrée avec le même identifiant) ». Un fichier identique que plus aucune fiche ne cite (fiche
supprimée) est réimporté normalement.

**Contrôle des fichiers déposés** (lot 1h, chaîne, `outils/controler-fichiers.js`) : avant la construction, le fichier
brut de chaque contenu repris, exercice ou annale est ouvert dans Chromium, à 360 px, sans réseau. Une requête vers un
autre hôte (même lancée par un script) **retient** la fiche (« Requête vers <hôte> : fichier non publié, public
mineur ») ; un débordement horizontal la signale « à compléter », sans effet sur la publication. Un défaut d'un
fichier déposé ne fait ainsi échouer aucun test : la suite « publication » ne vérifie, d'un fichier autonome, que
l'enveloppe (§ 8).

**Nouvelle version** : un fichier dont la fiche intégrée donne l'identifiant d'une fiche existante est rangé dans
`medias/a-relire/<id>.html` et la fiche reçoit `nouvelle_version` (« Nouvelle version à relire ») ; la version en
ligne reste en ligne, la nouvelle n'est publiée nulle part. Quand Sébastien coche « Valider la nouvelle version » et
enregistre, l'import suivant remplace l'ancien fichier par le nouveau (même chemin, même adresse), supprime le fichier
de `medias/a-relire/` et retire les deux champs.

**Origine du sujet.** Les instructions du projet Claude imposent un fichier neutre (ni diplôme, ni session, ni
épreuve), pour servir dans plusieurs filières. La fiche `annale.json` enregistre quand même l'origine (diplôme,
épreuve, session) pour le classement interne, et un champ `afficher_origine` décide si le site l'affiche dans la
fiche, le titre de page et l'index. Valeur par défaut : à trancher par Sébastien (§ 13). Le fichier HTML reste neutre
dans tous les cas.

`annale.json` :

```json
{
  "id": "levage-dechargement-sacs-linge",
  "titre": "Système de levage et de déchargement des sacs de linge",
  "presentation": "…",
  "fichier": "medias/depots/levage-dechargement-sacs-linge.html",
  "image": {"fichier": "medias/cartes/levage-linge.jpg", "alt": "…"},
  "publics": ["bts-ms"], "theme": "mecanique",
  "notions": ["statique", "cinematique-graphique", "roulements"],
  "duree_min": 240,
  "origine": {"diplome": "BTS Maintenance industrielle", "epreuve": "E4", "session": 2013},
  "afficher_origine": false,
  "source": {
    "editeur": "éduscol STI",
    "url": "https://sti.eduscol.education.fr/…/5111-dossier-questionnaire-epreuve-e4-bts-mi-2013-metropole.docx",
    "licence": "cc-by-nc-sa-2.0-fr",
    "reference_autorisation": ""
  },
  "statut": "relu",
  "mis_a_jour": "2026-11-26"
}
```

**Source et licence (lots 1c, 1g).** Depuis le lot 1g, le champ `source` est **facultatif**, même au statut `relu`
(décision du 29/11) : une annale relue sans source complète est publiée sans ligne de crédit et listée « source à
régulariser » dans le bandeau et le résumé ; `outils/annale.py` le rappelle (`python3 outils/annale.py
annales/<id>.json`), sans refuser. **Règle de licence d'éduscol** (inchangée) : un sujet d'éduscol STI est sous CC
BY-NC-SA 2.0 FR et une annale du bac sous Licence Ouverte 2.0 ; les deux imposent l'**attribution** (citer l'éditeur et
le document d'origine), d'où la source que le projet Claude remplit dans la fiche intégrée, et la régularisation à
faire au plus vite pour toute annale d'éduscol listée « source à régulariser ». `licence` prend une valeur de la liste
fermée : `cc-by-nc-sa-2.0-fr` (sujets d'éduscol STI : attribution, usage non commercial, partage dans les mêmes
conditions), `etalab-2.0` (annales du bac sur eduscol.education.gouv.fr), `autorisation-ecrite`
(`reference_autorisation` attendue), `oeuvre-personnelle`. Une source est complète avec l'éditeur (sauf œuvre
personnelle) et, pour les deux licences ouvertes, l'adresse (https). Une source complète donne une **ligne de crédit**
dans la fiche, **indépendamment de `afficher_origine`**, avec un lien sur le nom de l'éditeur :

- CC BY-NC-SA : « D'après un sujet publié par éduscol STI, licence CC BY-NC-SA 2.0 FR. Adaptation interactive :
  industrie.education, sous la même licence. »
- Licence Ouverte : « D'après un document publié par éduscol, Licence Ouverte 2.0. Adaptation : industrie.education. »
- Autorisation écrite : « Reproduit avec l'autorisation de <éditeur>. »
- Œuvre personnelle : « Sujet original : industrie.education. »

Chaque annale cite au bas de sa page son éditeur, le lien source et la licence. Contrôle « annale parfaite »
(lot 1e) : avant la construction, chaque fichier d'annale doit obtenir 20/20 avec une copie entièrement juste, dans
les deux modes, sans erreur JavaScript (`outils/verifier-annales.js`). Une annale relue qui échoue est retenue ; pour
un brouillon ou une nouvelle version, c'est un avertissement. Le test « annale parfaite » vérifie ensuite les annales
publiées, sur leur page enveloppée.

**Protection des réponses (lot 2).** Le gabarit v2 garde les correcteurs et les corrections (réponse attendue,
démarche, grille et dessin de correction des tracés) dans une charge encodée (`<script type="application/json"
id="charge-industrie-education">`), que le moteur ne décode qu'au moment voulu : la question validée en entraînement,
toute la copie à la remise en examen. Avant, ni F12, ni Ctrl+U, ni la console ne montrent une réponse ; l'impression
avant la remise n'en montre aucune. C'est un encodage, pas un chiffrement : réponses « illisible à l'inspection, pas
inviolable ». La protection se fait **à la production**, en dernière étape, par `production/proteger.py` (bibliothèque
standard de Python) : le site ne protège ni ne modifie jamais un fichier déposé. Le moteur v2 lit aussi un fichier en
clair (travail, tests). Le contrôle 20/20 (`outils/charge-annale.js`) lit les fichiers v1 et v2.

**Mise à niveau** d'une annale publiée sur le gabarit v1 : `python3 production/proteger.py ancien.html nouveau.html
--fiche annales/<id>.json` remplace le moteur v1 par celui du gabarit v2 (contenu du sujet gardé), protège les
réponses et écrit la fiche intégrée à partir de la fiche du site ; déposé par « Dépôt rapide », le fichier arrive en
**nouvelle version à relire** (même identifiant), l'ancienne reste en ligne jusqu'à sa validation. Un moteur modifié à
la main est refusé.

**Avertissements (lot 2), jamais bloquants** : pour un fichier HTML déposé (annale ou exercice), `outils/annale.py`,
l'import et la construction signalent « Réponses lisibles à l'inspection : passez le fichier dans
production/proteger.py » (fichier bâti sur le gabarit sans charge encodée) et « Accueil construit par script :
régénérez le fichier sur le gabarit v2 » (aucun `h1` écrit dans l'accueil du fichier). Ils figurent dans le résumé de
l'import et dans « À corriger » (brouillons, fiches « à compléter », nouvelles versions), sans retenir la fiche.
L'avertissement « réponses lisibles » pourra devenir bloquant pour une annale relue, une fois les annales publiées
mises à niveau : décision de Sébastien.

**Résultats** : le gabarit v2 envoie l'événement `industrie-education:resultat` (`{ id, mode, question, note_sur_20,
parties: [{num, points, obtenus}], duree_s, termine }`, aucune donnée personnelle) sur `window` à chaque validation et
à la remise, et au parent par `postMessage` s'il est dans un cadre. `commun.js` s'en sert pour compter la copie
corrigée (mesure d'audience, mêmes noms d'événements) ; pour un fichier v1, il garde la détection par libellé.

Amélioration des tracés du gabarit : lot 2b, dans `production/`, puis rechargée dans le projet Claude et re-dépôt des
fichiers concernés. Plus tard (lot 5), la production pourra être lancée depuis GitHub par l'Action Claude Code.

## 12. Référencement (moteurs de recherche et moteurs d'IA)

Objectif : que les élèves trouvent le site en cherchant « exercice corrigé », « annale corrigée », « cours » +
notion + filière. Le référencement s'ouvre à la bascule ; tout ce qui suit est construit avant.

### 12.1 Socle technique (lot 1)

- Titre et description uniques par page, générés depuis les données. Modèles : contenu « {Titre} — {type} corrigé
  de {collection} ({filières}) | industrie.education » ; annale « Sujet {diplôme} {session} {option ou
  spécialité} {centre hors Métropole} corrigé - {système} » (70 caractères au plus, révisé le 19/12/2026 : les mots
  tapés par les élèves d'abord), ou « {Titre} : sujet corrigé interactif ({filières}) » si `afficher_origine` vaut
  `false` ; page d'une année « Sujets {diplôme} {session} corrigés : {options} » ; page propre d'une ressource de module
  « {Titre}, exercice corrigé — {collection} » avec un bandeau HTML qui lui est propre. Test : aucun doublon, longueur raisonnable.
- URL propres et stables, `canonical` sur chaque page, `sitemap.xml` avec `lastmod`, `robots.txt` à la racine du
  domaine.
- Fil d'Ariane visible sur toutes les pages internes.
- Contenus en **HTML textuel** : énoncés, corrections et articles lisibles sans JavaScript (pas d'image de texte, pas
  de PDF comme page).
- Performance : pages légères (déjà mesuré), images dimensionnées, aucune ressource bloquante tierce.

### 12.2 Données structurées (lot 1)

`Organization` et `WebSite` (accueil), `BreadcrumbList` (pages internes), `LearningResource` (contenus et annales :
niveau, durée, type, notions enseignées), `Article` (méthodes). À ce jour, Google n'affiche plus de résultat enrichi
« exercices » et son carrousel de questions éducatives n'existe pas en français : ces données servent à la bonne
compréhension des pages par les moteurs et les IA, sans promesse d'affichage enrichi. Ne pas en faire plus.

### 12.3 Moteurs d'IA

- Chaque page commence par l'essentiel en une ou deux phrases (définition, réponse, objectif).
- Auteur identifié : page À propos (enseignant agrégé, contenus testés en classe), date de mise à jour sur chaque
  contenu.
- Fichier `/llms.txt` (proposition non standardisée, coût faible) : présentation du site et liens vers les index.
- Les robots des moteurs d'IA ne sont pas bloqués (décision : visibilité).

### 12.4 Articles « Méthodes »

- But : répondre aux vraies questions des élèves (« Comment isoler un solide », « Méthode pour une annale de E41 »,
  « Lire un dessin d'ensemble ») et renvoyer vers les exercices et annales liés.
- **Pas de génération automatique d'articles en masse.** Google considère comme du spam la production de nombreuses
  pages destinées avant tout à manipuler le classement, qu'elles soient écrites par IA ou non. Règle : un brouillon
  rédigé avec Claude (`prompts/METHODE.md`) à partir d'un sujet choisi et de supports de cours réels, relu et corrigé
  par Sébastien (statut `relu`), puis **publié à sa date programmée** par l'Action quotidienne. Rythme cible : 1 à 2
  articles par semaine, à ajuster selon les résultats de Search Console.
- Chaque article : un auteur, une date, un sommaire, au moins trois liens vers des contenus ou annales du site.

### 12.5 Maillage interne et liens entrants

- Maillage : thème → collection → contenu ; sur chaque contenu, « Pour s'entraîner », « Tombé à l'examen »,
  « Méthode associée » (par les `notions`).
- Liens entrants : uniquement par des moyens naturels (sites académiques STI et SII, réseau Canopé, associations de
  professeurs, groupes d'enseignants, établissements partenaires, CCI). Aucun achat ni échange de liens. Suivi dans
  `seo/liens-entrants.md`.
- Mots-clés : un fichier `seo/requetes.md` liste les familles de requêtes (notion × format × filière) ; il est
  réordonné chaque mois à partir des données réelles de Search Console.

## 13. Points en attente (à trancher avant la livraison finale)

Écarts relevés au lot 0 (voir sa note de livraison) : n° 2 liens d'origine des contenus repris, n° 3 hauteur du
titre d'accueil, n° 5 champs ajoutés aux données. Sébastien les tranche avant la livraison finale ; d'ici là, les
choix du lot 0 s'appliquent.

Autre point à trancher : valeur par défaut de `afficher_origine` pour les annales (§ 11).

En attente : autorisation écrite de la DGESCO pour présenter des annales sous licence NC sur un site qui affichera
des partenaires. D'ici là, aucun encart partenaire sur une page qui porte un contenu sous licence NC.

Écarts relevés aux lots 1b à 1e encore ouverts : voir `NOTE-DE-LIVRAISON.md` (section « Écarts » et annexes).

À venir, hors du lot 1e : **bibliothèque d'images libres de droits accessible depuis `/admin/`, avec des crédits
pré-remplis**.

## 14. Hors périmètre

Comptes, base de données, publicité, encarts partenaires, monétisation, réécriture des fichiers autonomes (contenus repris, annales) au-delà de l'enveloppe, génération automatique
d'articles en masse.
