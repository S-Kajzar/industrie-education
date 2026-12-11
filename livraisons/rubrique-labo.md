# Rubrique Labo (chantier 7, 11/12/2026)

## Fait
- `/labo/` n'est plus une page « Bientôt » : elle liste les cartes des outils cités dans `catalogue/a-venir.json` →
  `labo` → `contenus` (identifiants de contenus publiés, dans l'ordre d'affichage). Premiers outils :
  `labo-tp-chaine-information` (laboratoire virtuel CAN · CNA) et `atelier-libre` (atelier de construction libre :
  feuille vierge, règle, équerre, compas, vecteurs).
- Les contenus gardent leur adresse dans le catalogue : la rubrique les regroupe, aucune URL ne change.
- Lien « Labo » dans la navigation principale, après « Annales » (seul changement de navigation, la refonte de
  l'accueil est un autre chantier).
- Accueil : le bloc « Bientôt » ne montre plus que les sections encore à venir (Maquettes).
- Back-office : champ « Outils de la rubrique » (liste d'identifiants, facultatif) dans Accueil → Labo et Maquettes.
  Même mécanisme pour Maquettes le jour où des maquettes seront publiées.
- Identifiant inconnu ou contenu non publié : non affiché, signalé dans le résumé (jamais bloquant).
- Promesse du Labo réécrite : « Des outils de TP à ouvrir en classe ou à la maison : laboratoires virtuels et
  feuilles de tracé vierges. » (modifiable dans le back-office).
- À 360 px, écart de la navigation réduit à 16 px : avec un lien de plus, l'en-tête passait sur trois lignes.

## Testé
- `npm test` : 1014 réussis, 2 ignorés. `npm run test:critere` : vert sur les trois dépôts factices.
- Tests « Labo et Maquettes » réécrits : ils suivent l'état de `a-venir.json` (rubrique ou « à venir ») au lieu de le figer.

## À faire par Sébastien
- Relire la liste des outils et la promesse ; ajouter d'autres outils de TP par leur identifiant dans le back-office.
- Seuls outils de tracé vierge trouvés : l'atelier de construction libre (cinématique). Aucun autre outil vierge
  (statique graphique, courbes) n'existe dans le dépôt.

## Écarts
- TRAME § 3 et § 6 prévoient un gabarit `labo` (TP virtuel) au lot 6. Ici, `/labo/` utilise un gabarit de liste
  (`rubrique.html`) qui renvoie vers les contenus existants. TRAME et DESIGN (bloc « Bientôt ») sont à mettre à jour si
  ce choix est retenu.
