# Lot « Labo à plat » (12/12/2026)

Demande de Sébastien (12/12/2026) : le Labo « fait un peu pâle » ; sortir chaque poste du laboratoire CAN · CNA en carte
à part, sans sous-thématique pour l'instant. Postes livrés : 1, 2, 4, 5, 6, 7, 8 et « # » ; non livrés : 3, 9, 10, 11
(jugés inutiles) et 12 (éditeur hexadécimal, confirmé hors Labo). Le convertisseur binaire / hexadécimal / ASCII doit
être bien référencé.

## Fait

- `contenus/labo-tp-chaine-information/` devient un module (modèle Cotation GPS) : le fichier repris passe dans
  `module/` (corps inchangé, `module: true`), l'ancienne adresse
  `/labo-tp-chaine-information/labo-tp-chaine-information/` redirige vers `/labo-tp-chaine-information/module/`.
- 7 fiches à ancre, une par poste, chacune avec sa carte : `can-adc8` (#can, poste 1), `echantillonnage-son`
  (#echantillonnage, 2), `roue-codeuse` (#roue, 4), `cna-dac8` (#cna, 5), `cna-moteur` (#moteur, 6), `maquette-r2r`
  (#r2r, 7), `circuit-dac08` (#dac08, 8).
- Poste « # » (bases et table ASCII) extrait en page autonome et indexable :
  `/convertisseur/binaire-hexadecimal-ascii/` (nouvelle collection `convertisseur`, famille « Réseaux et codage »).
  Titre « Convertisseur binaire, hexadécimal, décimal et ASCII », description dédiée, mots-clés et requêtes pour la
  recherche, court paragraphe « Comment convertir à la main » (décimal → binaire, quartets → hexa, ASCII,
  little-endian). Le code du convertisseur est repris tel quel du laboratoire.
- `/labo/` liste à plat : convertisseur en tête, puis les 7 postes, puis l'atelier de construction libre.
- Images des cartes : les vignettes d'aperçu déjà présentes dans le fichier du laboratoire (`window.__PREVIEWS__`),
  converties en WebP (`medias/cartes/labo-tp-chaine-information-<id>.webp`,
  `medias/cartes/convertisseur-binaire-hexadecimal-ascii.webp`), licence œuvre personnelle.

## Testé

- Construction : pages, liens d'ancre de `/labo/`, redirection de l'ancienne adresse, page du convertisseur dans le
  sitemap avec son canonique.
- `npm test` : 1 123 tests verts, 4 ignorés. `npm run test:critere` : vert.

## À faire par Sébastien

- Les postes 3, 9, 10, 11 et 12 restent accessibles depuis le menu interne du laboratoire (`/labo-tp-chaine-information/module/`) :
  le corps d'un fichier repris n'est pas modifié. Pour les retirer, déposer une nouvelle version du fichier sans eux.
- Relire les descriptions des 7 postes (rédigées d'après le code et les aperçus).

## Écarts

- Aucune dépendance ajoutée.
