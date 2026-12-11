# Annales : index en carrousels par filière (10/12/2026)

Demande de Sébastien (deux captures de /annales/) : sigles de filière plus grands et détaillés, cartes qui défilent en
carrousel (flèches, pavé tactile, molette horizontale), clic sur l'en-tête → page de la filière avec un tri plus fin,
cartes toutes de la même taille.

## Fait
- `/annales/` : en-tête de filière cliquable (sigle en grand sur rail jaune, nom entier, « n sujets · trier et
  filtrer → ») menant à `/annales/<filiere>/`. Nom entier : champ facultatif `nom_long` de `catalogue/publics.json`.
- Une rangée par filière qui défile à l'horizontale (défilement natif avec accroche : pavé tactile, molette
  horizontale, Maj + molette, doigt). Flèches gauche et droite ajoutées par `commun.js`, éteintes aux extrémités et
  masquées si tout tient ; masquées sous 640 px (défilement au doigt). Sans JavaScript : la rangée défile, sans flèches.
- Cartes de même taille dans les carrousels : bulles sur une ligne, titre sur 3 lignes réservées, ligne d'origine sur
  2 lignes réservées. La bulle d'option montre « Option B » (libellé entier en infobulle).
- Page de filière : filtre « Lieu » en plus (Métropole d'abord), champ facultatif `lieu` de la fiche (back-office),
  utilisé seulement si l'origine est affichée. Les 6 fiches publiées le renseignent.

## Testé
- `tests/annales-specialites.spec.js` : flèches, défilement à la molette horizontale, hauteurs égales, sans
  JavaScript, filtre par lieu. `npm test`, `npm run test:critere`.

## Écarts
- DESIGN.md ne décrit pas encore le carrousel ni l'en-tête de filière : à y reporter si Sébastien valide.
- `catalogue/publics.json` n'est pas éditable dans `/admin/` : `nom_long` se change sur GitHub.
