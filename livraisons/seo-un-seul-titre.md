# Un seul titre et une seule description par page (19/12/2026, plan SEO, Must)

## Fait
- `outils/construire.py`, `envelopper()` : quand l'enveloppe donne le `<title>` (et la description) de la page, ceux
  de l'en-tête du fichier enveloppé sont retirés. Le corps n'est jamais touché. 522 pages : 0 doublon.
- Tests : `tests/pages.spec.js` (publication) vérifie un seul `<title>` et au plus une description sur chaque page ;
  `tests/annale.spec.js` et `tests/autonomes.spec.js` comparent au fichier d'origine sans ce titre ni cette
  description (`sansTitreDuFichier`, tests/outils.js).

## Écarts
- Second h1 du cartouche des annales (caché à l'accueil du sujet) : laissé, à traiter avec la refonte des annales
  publiées (il faudrait changer le gabarit et ses empreintes).
- En cours de validation par Sébastien : titres de ~15 ressources, titre du site sur les contenus repris.
