# Lot « réorganisation des disciplines » (18/12/2026)

Demande de Sébastien du 18/12/2026 : supprimer la discipline « Analyse des systèmes » et redistribuer son contenu.
Plan détaillé et liste des adresses : Claude Doc « Réorganisation des catégories et adresses lisibles ».

## Fait

- `catalogue/themes.json` : discipline `systemes` retirée ; Énergie = Énergétique, **Chaîne d'énergie** (nouvelle),
  **ACV et éco-conception** (nouvelle) ; Information et numérique = Réseaux et codage, **Chaîne d'information**
  (nouvelle), Logique et algorithmique ; Mécanique sans « Études de systèmes ». Familles retirées : Rendements et
  ressources, Énergie électrique, Capteurs et conversion, Chaîne fonctionnelle, Éco-conception, Études de systèmes.
- Construction (`outils/construire.py`) :
  - `aussi_dans` (contenu.json) : la carte est montrée aussi dans d'autres familles (« thème/famille »), sans page en
    double. Utilisé pour le cours « La chaîne fonctionnelle » (+ Chaîne d'information), « Décrire le fonctionnement
    d'un système automatique » (+ Chaîne d'information), Transmission et Transformation de mouvement (+ Chaîne
    d'énergie). Famille inconnue : signalée.
  - `section` (contenu.json) : la section de la page de famille l'emporte sur le type ; nouvelle section **Labo**
    (postes du labo CAN · CNA) ; le convertisseur binaire/hexa/ASCII est rangé en Cours.
  - `ouvrir_ancre` (contenu.json) : un fichier repris à plusieurs vues est ouvert sur l'une d'elles (titre et
    description de la fiche en tête de `<head>`, fichier inchangé). Le formulaire de la chaîne de puissance donne deux
    fiches : « Formulaire de la chaîne d'énergie » (#formulaire, section Formulaire) et « Exercices : appliquer les
    formules » (#exercices). Le fichier est copié tel quel dans `formulaire-chaine-energie/`.
  - `catalogue/redirections.json` : renvois (page noindex, renvoi immédiat) pour les pages qui ne sont pas des fiches
    (discipline, familles et collections supprimées, carte remplacée par une annale). Cible inexistante ou adresse
    encore occupée : signalée et sautée.
  - Tuile Annales des pages de discipline : photo du bandeau de la page Annales (`accueil.json` → `pages.annales`).
- Supprimés : collections `chaine-energie-information-diagramme` et `qcm-chaine-info-et-energie` (doublons),
  `etude-systeme-dechargement-et-levage-de-linge` (sujet publié en annale `levage-dechargement-sacs-linge`) ; leurs
  adresses renvoient vers les versions gardées ; `outils/reprise.json` les range dans les dépôts écartés.
- 9 annales du thème `systemes` rangées en Mécanique ; valeur par défaut du dépôt rapide (`site.json`) : Mécanique ;
  option retirée de `/admin/`.
- Tests : `tests/outils.js` et `tests/autonomes.spec.js` connaissent les fiches à vue (`ouvrir_ancre`).

## Testé

- `npm test` : 1 816 réussis, 4 en échec avant l'adaptation des tests aux fiches à vue, puis ces 4 relancés : verts.
- Captures : `/mnt/project-files/reorganisation/captures/` (Énergie, Chaîne d'énergie, Chaîne d'information).

## À faire par Sébastien

- Valider le plan d'adresses lisibles (même lot, à venir) ou le refuser.
- Vérifier le classement des 9 annales passées en Mécanique.
- Après fusion : renvoyer le sitemap dans la Search Console.

## Écarts et limites

- Le formulaire copié fait deux pages au contenu HTML identique (vues différentes) : Google peut en garder une seule.
- Le bouton interne « Retour au menu » du formulaire reste visible sur les deux fiches.
- Les consignes de conversion d'annales qui citent le thème `systemes` (prompt éduscol v2) sont à mettre à jour ;
  `outils/importer.py` ignore déjà un thème inconnu et le déduit des mots-clés.
- Conversion de l'ACV agroalimentaire au gabarit v2 : hors lot, à planifier.
