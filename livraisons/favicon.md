# Favicon « E » (chantier 9, 12/12/2026)

## Fait
- Variante B-b retenue dans le fil du projet : « E » du logo (rail jaune, trois barres encre biseautées) sur fond
  papier, cadre encre, congés légers (4 px pour une icône de 32 px, 0,75 px sur les barres).
- `statique/icones/` (servi sous `_/icones/`) : `favicon.svg`, `favicon.ico` (16, 32, 48 ; le 16 px est redessiné à
  barres droites calées sur la grille pour rester net), `apple-touch-icon.png` (180, fond plein), `icone-192.png`,
  `icone-512.png`, `icone-masquable-512.png` et `manifeste.webmanifest` (nom, couleurs, icônes ; chemins relatifs).
- `gabarits/base.html` et l'enveloppe (`_enveloppe.html`, contenus repris et annales) déclarent ICO, SVG,
  apple-touch-icon et manifeste à la place de l'icône vide `data:,`.
- `outils/construire.py` copie `favicon.ico` à la racine de `_site/` (demandé d'office par certains navigateurs).
- La page de correspondance (redirection immédiate) et `/admin/` gardent l'icône vide.

## Testé
- `npm test` : 1 112 réussis, 4 ignorés. `npm run test:critere` : vert.
- Le test « icône vide » de `tests/coherence.spec.js` devient : chaque page déclare les quatre fichiers et ils
  existent dans le site construit ; `favicon.ico` est présent à la racine.

## Écarts à signaler
- DESIGN § 4 : « pas d'arrondi (au plus 2 px) ». Le favicon arrondi est une exception voulue par Sébastien ; le logo
  de l'en-tête reste carré.
- Les couleurs sont écrites dans les fichiers d'icône et le manifeste (pas de jetons possibles hors CSS).
- Le manifeste ne fait pas du site une PWA installable hors ligne (pas de service worker) : il fournit seulement le
  nom et les icônes pour « Ajouter à l'écran d'accueil ».
- Aucune dépendance ajoutée : les PNG et l'ICO sont générés hors dépôt (script conservé dans les fichiers du projet).

## À faire par Sébastien
- Vérifier l'onglet et l'icône d'écran d'accueil après publication (vider le cache : les navigateurs gardent
  l'ancienne icône longtemps).
