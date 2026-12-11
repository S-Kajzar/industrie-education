# Illustrations des cartes de mécanique (11/12/2026)

Demande de Sébastien : reprendre sur industrie.education les illustrations déjà préparées pour ses anciens sites
(RDM, STATIQUE, Modélisation des actions mécaniques, Spécification géométrique).

## Fait

- 27 images de cartes ajoutées dans `medias/cartes/` (WebP, 4 à 35 Ko) et déclarées dans le champ `image` des
  fiches `contenus/<collection>/<id>/contenu.json` :
  - Statique (5) et Modélisation des actions mécaniques (9) : les vignettes de carte des anciens sites
    (`src/images/carte-*`), telles quelles ; la vignette SVG des quatre quadrants est rendue en PNG puis WebP.
  - RDM (12) : l'image de carte de chaque exercice ou cours sur l'ancien site (`EXO_DEFS` / `COURS` de
    `src/generer.py`), complétée d'un fond blanc au format 16/9 pour que le recadrage au centre ne coupe rien.
  - Spécification géométrique (1) : le dessin de définition coté en GPS de la page d'accueil de l'ancien site.
- Crédit de chaque image : licence `oeuvre-personnelle`, auteur « industrie.education », source = la page de
  l'ancien site d'où vient l'image.
- Construction : 33 images traitées (27 nouvelles), toutes publiées et citées sur `/credits/`.
- Tests : `npm test` vert (1006 réussis, 1 ignoré).

## Écarts : images de l'ancien site non reprises

| Fiche | Image de l'ancien site | Raison | Remplacée par |
|---|---|---|---|
| `rdm/traction-n1` | `bp-treuil` (palan électrique) | plaque de marque lisible | `bp-maillon` (maillon coté) |
| `rdm/etude-potence` | `n2-trottinette` | marque lisible sur le plateau | `n2-potence-3d` |
| `rdm/etude-futuroscope` | `n2-futuro-salle` | photo de spectateurs reconnaissables | `n2-futuro-plateforme` |
| `rdm/etude-transbordeur` | `n2-transbordeur` | photo d'un ouvrage réel, auteur inconnu | aucune (bandeau) |
| `rdm/module` | `accueil.png` | la page « module » n'a pas de carte dans le catalogue | aucune |

## À faire par Sébastien

- Confirmer que ces figures sont bien de lui (licence « Œuvre personnelle ») : certaines viennent de ses supports de
  cours (pince, chargeuse, roue hélicoïdale, échelle de pompier…) ; une figure copiée d'un manuel ou d'un site doit
  être retirée ou passer en « autorisation écrite ». En fusionnant la PR, il déclare ces licences.
- Ajuster l'auteur (« industrie.education ») s'il préfère son nom.
- Pont transbordeur : déposer une image dans le back-office s'il en a une à lui.
