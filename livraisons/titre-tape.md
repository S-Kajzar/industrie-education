# Note de livraison — grand titre de l'accueil tapé au clavier

Branche `claude/titre-tape`, repartie de `main` (`74c1a9c`). Correction de Sébastien du 10/12/2026 sur la PR #25 :
l'effet de frappe porte sur le grand titre (« Ce soir, on s'entraîne. »), pas sur une bulle au-dessus. **Aucune
nouvelle dépendance.**

## Fait

- **Bulle retirée** (`gabarits/accueil.html`, `statique/commun.css`).
- **Grand titre tapé** (`statique/commun.js`, `titreEvolutif` et `taper`) : lettre à lettre, faute de trois lettres
  sur des touches voisines, trois effacements, reprise ; curseur de la couleur du texte (clair comme sombre).
- **Turn-over** : une visite sur deux, le titre tapé est une accroche tirée au hasard, sinon le titre du moment.
- **Accroches réécrites au format titre** (`site.json` → `accroches_accueil`, 10, sans nom de marque) : courtes, en
  deux lignes, empilées avec les six titres pour réserver la hauteur. Construction : 60 caractères au plus, retours
  à la ligne gardés. `/admin/` : champ multiligne.
- **Accessibilité** : le h1 porte le texte final dès le chargement ; la frappe est `aria-hidden`. Mouvement réduit,
  mode projection et sans JavaScript : titre affiché d'un coup.
- **Documentation** : `DESIGN.md` § 5 et § 7, `TRAME.md`, `GUIDE-BACK-OFFICE.md`.

## Testé

- `tests/accroche.spec.js` réécrit (suite « publication », valable sans accroche) : titre du moment tapé, texte final
  dans le h1 dès le chargement ; accroche une visite sur deux ; trois lettres fausses effacées une à une puis
  reprise ; rien ne bouge pendant la frappe à 360 et 1280 px ; mouvement réduit sans frappe.
- `tests/titre.spec.js` : hasard figé sur le titre du moment.
- `tests/images-annales.spec.js` (contraste du titre sur la planche) : la frappe est rendue transparente avec le h1
  pour mesurer le fond (sinon le texte en cours de frappe était pris pour le fond). Vert 5 fois de suite.
- `npm test` : 984 verts, 1 ignoré, 1 échec (le contraste ci-dessus), corrigé puis relancé seul. `npm run
  test:critere` : vert sur les trois dépôts factices. Après fusion de `main` (documentation seule) : accroche,
  titre, images-annales et pages relancés, verts.

## À faire par Sébastien

- Relire les 10 accroches dans `/admin/` (Réglages du site).

## Écarts

- Aucun.
