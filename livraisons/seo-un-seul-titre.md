# Un seul titre et une seule description par page, titres des ressources (19/12/2026, plan SEO, Must)

## Fait
- `outils/construire.py`, `envelopper()` : quand l'enveloppe donne le `<title>` (et la description) de la page, ceux
  de l'en-tête du fichier enveloppé sont retirés. Le corps n'est jamais touché. 522 pages : 0 doublon.
- Tests : `tests/pages.spec.js` (publication) vérifie un seul `<title>` et au plus une description sur chaque page ;
  `tests/annale.spec.js` et `tests/autonomes.spec.js` comparent au fichier d'origine sans ce titre ni cette
  description (`sansTitreDuFichier`, tests/outils.js).

- Contenus repris et fichiers autonomes (hors page de module) : titre et description de la fiche en tête de
  `<head>` (« {titre}, {type} - {collection} », type omis si le titre le dit déjà) ; l'en-tête du fichier les perd.
- Titres validés par Sébastien : 15 ressources de mécanique, 7 d'énergie, numérique et automatisme.
- Tests : `npm test` 1 592 verts, 56 en échec (comparaison « original + enveloppe » qui n'attendait pas le titre de
  la fiche sur les contenus repris) ; tests mis à jour, puis autonomes, repris et pages relancés : verts.

## Écarts
- Second h1 du cartouche des annales (caché à l'accueil du sujet) : laissé, à traiter avec la refonte des annales
  publiées (il faudrait changer le gabarit et ses empreintes).
- Pages /<collection>/module/ (hors sitemap) : gardent le titre de leur fichier.
