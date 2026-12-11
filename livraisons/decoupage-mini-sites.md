# Lot « decoupage-mini-sites » : 4 mini-sites découpés en cartes (11/12/2026)

Décision de Sébastien (arborescence validée le 11/12/2026) : Cotation GPS, Ajustements, Pied à coulisse et
Algorithmie, chacun publié comme une seule carte, deviennent une carte par cours et par exercice. S'appuie sur les
PR « familles-statique » et « statique-complet ».

## Fait

- Mécanisme du module (lot 1-A) réutilisé : la page unique passe dans `contenus/<collection>/module/` (fichier jamais
  modifié, déplacé avec `git mv`), sans carte ; une fiche par cours ou exercice mène dans la page :
  - Ajustements (`?ex=`) : le cours, Lire le tableau des écarts, Basculeur 5 et 4, Basculeur 9 et 2, Moteur asynchrone ;
  - Pied à coulisse (`?ex=`) : Le pied à coulisse à vernier, Le micromètre (cours, avec leur QCM), Lire un vernier,
    Lire un micromètre ;
  - Cotation GPS (nouveau champ `ancre`, `#…`) : La cotation GPS (cours), coulisseau, interprétation, pièce à
    collerette, palier de manipulateur (ouverts en mode entraînement) ;
  - Algorithmie (`ancre`) : niveaux 1, 2 et 3.
- Nouveau champ technique `ancre` (contenu.json, caché dans `/admin/`) : comme `ex`, mais la carte mène à
  `/<collection>/module/#<ancre>`.
- Les anciennes adresses des pages uniques renvoient vers le module (`anciennes_adresses` d'une fiche « module »,
  désormais prise en compte).

## Testé

- `npm test` vert. Nouveau test : module à ancres et ancienne adresse du module (`familles.spec.js`).
- Vérifié à l'écran : chaque carte ouvre le bon cours ou exercice (GPS #coulisseau-entrainement, Ajustements ?ex=2.1,
  Algorithmie #niv2, Pied à coulisse ?ex=cours2).

## Écarts

- Titres et descriptions des nouvelles cartes repris des menus des fichiers ; niveaux de la Cotation GPS non renseignés.
- Seule la première carte de chaque mini-site a une image (celle de l'ancienne carte unique) ; les autres gardent le
  bandeau.
- Une reprise relancée sur ces dépôts (`outils/reprendre.py`) recréerait l'ancienne fiche unique : ne pas la relancer
  sur Cotation GPS et Algorithmie sans adapter `reprise.json`.
