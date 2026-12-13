# Lot « moteurs électriques » de l'Atelier (13/12/2026)

## Fait
- Gabarit commun `statique/atelier/js/mechanisms/moteur-elec.js` : carcasse, arbre, bobines colorées selon le courant
  (rouge sens +, bleu sens -) avec points de courant, lignes de champ et flèches des champs du stator et du rotor,
  stator triphasé à 6 dents partagé.
- Trois maquettes : `moteur-cc` (aimants, rotor 3 dents, collecteur, balais), `asynchrone` (champ tournant, cage,
  glissement réglé par la charge), `brushless` (aimants au rotor, capteurs Hall, commutation 6 pas).
- Panneau « Fiche » (avantages, inconvénients, cas d'usage), bouton dans les calques, champ `fiche` d'une maquette.
- Fiches `maquettes-3d/moteur-courant-continu`, `moteur-asynchrone-3d` (l'identifiant `moteur-asynchrone` est déjà
  pris par un contenu d'Ajustement), `moteur-brushless`, en brouillon, citées dans l'Atelier ; images de carte =
  captures (licence `mit`).

## Testé
- Rendu vérifié à 1440 px, clair et sombre, sans erreur ni hôte tiers ; suite publication verte avec les fiches publiées.

## À faire par Sébastien
- Relire le vocabulaire et les fiches ; passer les trois fiches en Relu.
