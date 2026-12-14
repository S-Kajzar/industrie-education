# Annales

Une fiche par annale (TRAME § 11), créée et modifiée dans le back-office (rubrique « Annales ») :

- `annales/<id>.json` : la fiche (titre, présentation, filières, thème, notions, durée, origine, statut…) ;
- le fichier HTML autonome correspondant est téléversé dans `medias/depots/` (champ « fichier »), jamais modifié.

La construction accepte aussi un dossier par annale : `annales/<id>/annale.json` et `annales/<id>/index.html`.
Seules les annales au statut `relu` sont publiées, à l'adresse `/annales/<id>/`.

## Annales masquées

Masquer une annale = passer sa fiche au statut `brouillon` : plus de page, de carte, de lien ni d'entrée au
sitemap ; le fichier de `medias/depots/` reste dans le dépôt. La réactiver = repasser le statut à « Relu » dans le
back-office (Sébastien seul).

- 14/12/2026, à la demande de Sébastien (BTS blanc) : `transbordeur-caisses-ligne-peinture` (BTS MS 2025 Métropole,
  option A) et `presse-a-dechets-aluminium` (BTS MS 2024 Métropole, option A). Ne pas les republier ni les repasser
  en relu sans sa demande. `renovation-energetique-hotel-extension`, masquée le 13/12 par erreur, est remise en ligne.
