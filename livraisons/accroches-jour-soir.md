# Livraison — accroches de l'accueil par période

Branche `claude/accroches-jour-soir`, repartie de `main` (`d40a4cf`). Décision de Sébastien du 10/12/2026 : ton
« accueil de Claude » en journée, accroches « fun » le soir et le week-end ; titres du moment gardés. **Aucune
nouvelle dépendance.**

## Fait

- `site.json` → `accroches_accueil` devient un objet à deux listes : `journee` (en semaine, 6 h – 18 h, 12 questions
  courtes validées) et `soir` (le soir, la nuit, le week-end : les 6 accroches gardées). Une liste simple (ancien
  format) vaut pour les deux périodes.
- Titre du soir : « Ce soir, on s'entraîne ! ». Espaces insécables avant « ? », « ! » et « : ».
- `statique/commun.js` : une visite sur deux, accroche tirée dans la liste de la période, sinon titre du moment ;
  frappe inchangée. Le h1 porte `data-accroche="journee|soir"`.
- `outils/construire.py`, `gabarits/accueil.html`, `/admin/` (deux listes dans Réglages du site), `DESIGN.md` § 7,
  `GUIDE-BACK-OFFICE.md`.

## Testé

- `tests/accroche.spec.js` : chaque période ne tire que ses accroches (mercredi 10 h, samedi 10 h) ; faute effacée ;
  rien ne bouge pendant la frappe ; mouvement réduit.
- `npm test` : 998 verts. `npm run test:critere` : vert.

## À faire par Sébastien

- Relire les deux listes dans `/admin/`.

## Écarts

- Aucun. La hauteur réservée du titre est inchangée (captures à 360 et 1280 px).
