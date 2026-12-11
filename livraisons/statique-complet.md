# Lot « statique-complet » : ressources manquantes de STATIQUE (11/12/2026)

Demande de Sébastien (11/12/2026) : reprendre tout ce que contient son site STATIQUE (branche `main` du dépôt
S-Kajzar/STATIQUE). S'appuie sur la PR « familles-statique » (champ `partie`).

## Fait

- `python3 outils/reprendre.py STATIQUE --source <clone de main>` : 6 contenus créés (cours de statique graphique,
  panneau solaire, pince de démolition, cric hydraulique, suspension arrière de VTT, déplacer un torseur) ; les
  5 fichiers déjà repris passent à leur version actuelle de `main` (corps non modifié, copie octet pour octet).
  Attention : la branche par défaut du dépôt STATIQUE n'est pas `main` (c'est `claude/dupliquer-gabarit-chaine-5drv55`,
  sans ces pages) ; une reprise sans `--source` ne les voit pas.
- Niveaux et parties repris du site STATIQUE : exercices graphiques (niveau 1, « Statique graphique »), exercices
  analytiques (niveau 2, « Statique analytique » ; le cadre de vélo garde son niveau 3), ordre de la collection
  identique à STATIQUE.
- Images de cartes (vignettes de l'ancien site, licence `oeuvre-personnelle`) : cours de statique graphique,
  panneau solaire, déplacer un torseur.

## Écarts

- Sans image (bandeau) : pince de démolition (logo de marque lisible sur la pelle), suspension de VTT (marque
  lisible sur le vélo), cric hydraulique (photo de produit, auteur inconnu). Sébastien peut fournir des schémas.
- Les 3 cartes « en cours d'édition » de STATIQUE (formulaire, exercice 1.1, étude de cas) ne sont pas reprises : le
  site n'a pas encore de carte d'attente.
