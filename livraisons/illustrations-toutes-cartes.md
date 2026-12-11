# Illustrations de toutes les cartes (11/12/2026)

Demande de Sébastien : étendre à toutes les cartes, existantes et à venir, la règle posée pour la mécanique (PR #35) :
une image tirée de l'exercice natif, représentative du système ou de la notion étudiée.

## Fait

- 75 images de cartes ajoutées dans `medias/cartes/` (WebP, complétées en blanc au format 16/9) et déclarées dans le
  champ `image` des fiches, licence `oeuvre-personnelle`, auteur « industrie.education », source = page de l'ancien site.
  - Collections à module (Chaîne fonctionnelle, Cinématique, Énergétique, Frottement et roulement, Habitat durable,
    Réseau informatique) : la vignette de carte de l'ancien site, telle quelle.
  - Fichiers autonomes : le dessin ou schéma principal du fichier.
- Règle écrite pour la suite : `CLAUDE.md` (section Images) et `production/INSTRUCTIONS-PROJET.md` (chaque nouvel
  exercice contient un dessin représentatif, d'où le site tire l'image de carte).
- Construction : 106 images traitées. Tests : voir la PR.

## Écarts : cartes laissées sans image (bandeau)

| Fiche | Raison |
|---|---|
| `cinematique/agv` | photo du train, logo lisible |
| `cinematique/arbre-transmission`, `cinematique/suspension-vtt` | photos de produits, auteur inconnu (marque sur le VTT) |
| `chaine-fonctionnelle/chaines-information-energie` | photo d'un véhicule de marque |
| `chaine-fonctionnelle/qcm-energie` | photo de panneau, auteur inconnu |
| `schemacinematique/exercice-2-grue-camera`, `-imprimante-3d`, `-support-smartphone` | photos de produits (marques) |
| `ressources-energetique` | seuls graphiques : données d'un organisme tiers |
| `binaire-hexa-ipv4-ipv6`, `math-conversion-…`, `schemacinematique/cours-1-2`, `cours-2-1`, `cours-2-2`, `energetique/formulaire-energetique` | aucune image bitmap exploitable (SVG ou texte seul) |
| `rdm/etude-transbordeur` | déjà écarté en PR #35 |

## À faire par Sébastien

- En fusionnant, il déclare ces figures comme ses œuvres personnelles. À vérifier en priorité :
  - Énergétique (15 cartes) : figures scannées, d'aspect manuel (fond jaune) ;
  - Habitat durable (VMC, isolation, solaire thermique), portail de la chaîne fonctionnelle, capteur à ultrasons,
    moteur 3D, barrière de parking (algorithmie), mur en brique, extracteur, rétroviseur, pédale, siège :
    illustrations qui peuvent venir d'un fabricant ou d'un manuel.
  Une figure qui n'est pas de lui se retire de la fiche dans le back-office (la carte reprend son bandeau).
