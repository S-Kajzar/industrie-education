# Lot « accueil-thematiques » : accueil rangé par thématiques, classé par fréquentation

Décision de Sébastien, 14/12/2026.

## Fait

- Accueil, de haut en bas : bandeau, accroche (hero) et bandeau défilant des disciplines inchangés ; puis le
  « Top 10 du moment » ; puis une rangée par discipline active, avec les cartes de ses **familles** (RDM, Statique,
  Cinématique…), jamais les ressources ; puis les rangées Annales, Labo et Atelier ; « Le site en bref » et la FAQ
  inchangés.
- Retirés de l'accueil : À la une, Les cours incontournables, Derniers contenus ajoutés, Exercices pour s'entraîner,
  Ressources populaires, Ça arrive bientôt, Notions à maîtriser (qui menait au catalogue, hors navigation).
- Nouvelle source de rangée `thematiques` (`catalogue/accueil.json`, `outils/construire.py` → `rangees_thematiques`).
  Rangées et cartes triées par visites GoatCounter sur 30 jours (`.cache/audience.json`, lu chaque nuit par
  `outils/audience.py`, déjà en place pour le Top 10) : une discipline compte sa page, celles de ses familles et de ses
  ressources ; une famille, sa page et ses ressources. Sous 3 visites, un élément compte 0 : l'ordre de
  `catalogue/themes.json` (puis Annales, Labo, Atelier) reste celui par défaut. Aucun script tiers ajouté.
- La carte « Autres » (ressources sans famille) n'est pas montrée à l'accueil (elle reste sur la page du thème).
- « Tout voir » de chaque rangée : page de la discipline, `annales/`, `labo/`, `atelier/` (plus jamais le catalogue).
- Correctif : le texte masqué « N° 1 : » des cartes classées sortait de sa piste et élargissait la page (2 537 px de
  large à 1 440 px) ; chaque carte d'une piste est maintenant positionnée (`commun.css`).

## Testé

- `npm test` : 1 732 réussis, 4 ignorés (après fusion de main et de la PR #72). Nouveaux tests (`tests/audience.spec.js`, suite « code ») : ordre par défaut
  sans audience, cartes de familles et pas de ressources, plus de « Notions à maîtriser » ; avec audience, la
  discipline et la famille les plus visitées passent devant. `tests/coherence.spec.js` : la rangée « Ça arrive
  bientôt » remplacée par les rangées Labo et Atelier.
- Captures (visites simulées) : `/mnt/project-files/maquettes-accueil/thematiques/`.

## À faire par Sébastien

- Rien : le classement se met à jour seul chaque nuit (Action « Publier le site », 4 h 17 UTC).

## Écarts

- Aucun avec TRAME/DESIGN ; la décision du 14/12 remplace la liste de rangées de l'accueil immersif du 11/12.
