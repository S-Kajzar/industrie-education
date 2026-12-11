# Lot « familles-statique » : rangement par familles, sur le modèle STATIQUE (11/12/2026)

Décisions de Sébastien (fil « Structurer le catalogue par thèmes », 11/12/2026) : un seul chemin (accueil, thème,
famille, ressource) ; catalogue retiré du menu ; pages rangées comme ses sites STATIQUE et Modélisation ; pas de
numérotation ; activités et QCM dans Exercices (« Entraînement ») ; une tuile même pour une famille d'une ressource ;
Statique et Modélisation en deux familles. Arborescence validée : `/mnt/project-files/catalogue/arborescence-proposee.md`
(fichiers du projet).

## Fait

- `catalogue/themes.json` : 19 familles. Mécanique : `statique-actions` remplacée par `modelisation` et `statique` ;
  Systèmes : `chaine-fonctionnelle`, `eco-conception` ; Habitat : `habitat-thermique`, `structure`.
- `SEUIL_FAMILLES` à 0 : les 5 thèmes sont présentés par tuiles.
- Sections des pages de famille et de collection : Cours, Formulaire, Exercices (sous-parties `partie`, puis
  « Entraînement » : activités et QCM), Études de cas (macro `sections_contenus`, `_composants.html`). Plus de numéro
  sur les cartes de la page de collection.
- Nouveau champ facultatif `partie` (contenu.json, `/admin/` → Contenus). Posé sur les 4 exercices de Statique
  (« Statique analytique »).
- Catalogue : lien retiré du menu ; page gardée (résultats de la recherche), `noindex, follow`, hors du sitemap.
- Chaîne fonctionnelle : « Exercices : appliquer les formules » passe de Formulaire à Exercice.

## Testé

- `npm test` vert ; `npm run test:critere` vert. Tests mis à jour : `familles.spec.js` (plus de seuil, sections,
  sous-parties, pas de numéro), `indexation.spec.js` et `construction.spec.js` (catalogue hors sitemap et noindex).

## Écarts et points à voir

- `/mecanique/statique-actions/` n'est plus générée (la famille est scindée ; Statique et Modélisation, d'une seule
  collection chacune, mènent à leur page de collection). Pas de redirection : le site n'a jamais été partagé.
- Les 3 cours « en cours d'édition » de Liaisons (1.2, 2.1, 2.2) ne sont pas des doublons : ce sont des pages
  d'attente au statut brouillon, déjà invisibles. Laissés en place.
- Les rangées « Tout voir » de l'accueil et la recherche mènent encore au catalogue (page de résultats).
- Les sous-parties ne sont posées que sur Statique ; les autres familles ont un seul groupe d'exercices.
