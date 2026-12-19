# Lot « seo-titres-sitemap » (19/12/2026)

Demande de Sébastien : remonter sur les requêtes « sujet … corrigé 20XX », « lecture pied à coulisse exercice »,
« exercice ajustement ». Plan validé le 19/12 (titres et pages de ressources).

## Fait

- **Titres des annales** (TRAME § 12.1 révisé) : « Sujet {diplôme} {session} {option ou spécialité} {centre hors
  Métropole} corrigé - {système} », 70 caractères au plus (`TITRE_ANNALE_MAX`). Avant : 150 à 250 caractères, le
  système en premier. Ex. « Sujet BTS MS 2025 option D corrigé - Élévateur à ciseaux pour PMR ». Sans origine
  affichée, l'ancien modèle reste.
- **Pages d'une année** : titre et `h1` « Sujets Bac STI2D 2025 corrigés : AC, EE, ITEC, SIN » (avant « Annales STI2D
  2025 : sujets corrigés et interactifs »). Fonction `diplome_public` : « Bac » ajouté devant SI et STI2D.
- **Pages propres des ressources de module** : titre « {Titre}, exercice corrigé — {collection} » (cours, QCM, étude
  de cas selon le type) et bandeau HTML court sous l'en-tête (type, collection, titre, description). Ces pages
  partagent le même fichier, construit en JavaScript : le bandeau leur donne un texte propre, lisible sans JavaScript.
  Corps des fichiers inchangé.
- **Titres de trois fiches** : « Lecture du pied à coulisse à vernier », « Lecture du micromètre », « Ajustements :
  lire le tableau des écarts ».
- **Sitemap** : `lastmod` = date du dernier commit de la fiche et de son fichier HTML (annales, contenus, pages de
  ressources ; l'Action a l'historique complet, `fetch-depth: 0`). Pages de liste sans `lastmod`.
- **Anciennes adresses** (pages de correspondance, dont les 184 redirections de la PR 78) : site indexable, plus de
  `noindex, nofollow` mais une adresse canonique absolue vers la nouvelle page, en plus de la redirection immédiate.
  Search Console du 19/12 : 83 pages indexées, presque toutes aux anciennes adresses ; le canonique aide Google à
  reporter leur indexation sur les nouvelles. En préproduction (`indexable` false), `noindex` reste.
- **Favicon** : lien PNG 192 px ajouté en `rel="icon"` (accueil et enveloppe).

## Testé

- `npm test` complet : vert sauf 3 tests ; 2 échecs dus à une reconstruction de `_site` pendant la passe, 1 vrai
  (titre d'annale sans « — diplôme session » : ancien modèle rétabli). Re-passés après correction : liens, indexation,
  familles, construction, images-annales (77 tests verts).
- Captures 1440 et 360 px de /mecanique/cotation-metrologie/lire-vernier/.

## À faire par Sébastien

- Search Console : renvoyer le sitemap, demander l'indexation de l'accueil, de /annales/ et des pages vernier et
  micromètre.
- Relire les nouveaux titres d'annales en ligne.

## Écarts

- Les fichiers repris gardent leurs propres `<title>`, `<meta description>` et `h1` (règle « corps non modifié ») : le
  titre du site reste le premier de la page, celui que lisent les moteurs.
