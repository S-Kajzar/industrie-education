# Lot « top10-anciennes-adresses » (19/12/2026)

## Fait

- Le Top 10 de l'accueil avait disparu : les PR #78 (adresses par familles) et #82 (adresse propre des annales) ont
  changé les adresses, et les visites GoatCounter de la semaine restaient sur les anciens chemins. Une seule carte
  atteignait encore le seuil (3 visites sur 7 jours), sous le minimum de 3 cartes : rangée masquée.
- `outils/construire.py` : `visites()` replie chaque ancienne adresse sur l'adresse actuelle
  (`correspondances_audience()` : `catalogue/redirections.json`, renvois `/annales/<id>/`, collections remplacées par
  leur famille, `anciennes_adresses` des fiches et des modules, chaînes de renvois sans boucle). Le tri des rangées
  thématiques en profite aussi.

## Testé

- `tests/audience.spec.js` : 10/10 (nouveau test : anciennes adresses et chaîne de renvois).
- Construction locale avec les données GoatCounter réelles du 19/12 : 18 cartes au-dessus du seuil au lieu d'une.
- « Vérifier le code » vert sur la PR.

## À faire par Sébastien

- Fusionner la PR ; le Top 10 revient à la publication suivante.

## Écarts

- Tout futur changement d'adresse doit passer par une redirection (règle URL de CLAUDE.md), sinon ses visites
  passées ne comptent plus pour le Top 10.
- Les visites d'une page de module (`/<collection>/module/`) ne sont attribuées à aucune carte du Top 10.
