# Lot « adresses-modules » : une vraie adresse pour chaque ressource des modules

Décision de Sébastien, 14/12/2026 (référencement : les ressources servies en `/<collection>/module/?ex=…` ou
`#ancre` n'avaient ni canonical ni entrée au sitemap ; Google risquait de n'y voir qu'une page).

## Fait

- Chaque exercice, cours ou étude d'un module (fiche avec `ex` ou `ancre`) a sa page `/<collection>/<id>/` : la page du
  module, enveloppée avec la fiche de la ressource (canonical, Open Graph, données structurées, fil d'Ariane), qui
  ouvre directement la ressource. Elle entre au sitemap. 92 pages sur 12 modules (RDM, Énergétique, Cinématique,
  Chaîne fonctionnelle, Habitat durable, Réseau, Frottement, Ajustements, Pied à coulisse, Algorithmie, Spécification
  géométrique, Labo CAN/CNA).
- Corps du fichier du module inchangé. Seuls changent, dans l'en-tête de la copie, le `<title>` et la description
  (ceux de la ressource), et un petit script placé en tête :
  - page de la ressource : sans `?ex=` (ou sans ancre), l'adresse reçoit celle de la ressource, que le moteur du
    module lit ; un lien interne vers une autre ressource (`?ex=Y`) mène à sa page, « ? » à l'accueil du module ;
  - page du module (`/<collection>/module/`, toujours publiée, hors sitemap) : l'ancienne adresse `?ex=X` (ou `#X`
    à l'ouverture) renvoie vers la page de la ressource. Aucune adresse publiée ne casse.
- Les cartes (thème, famille, collection, catalogue, Labo) mènent aux nouvelles adresses.
- Images intégrées des modules (base64) sorties une fois dans `/<collection>/module/i/`, partagées par toutes les
  pages du module (même mécanisme que les annales) : page RDM de 4,7 Mo → 0,8 Mo par ressource.

- Correctif révélé par les nouvelles pages : le module Cinématique emploie sa propre classe « atelier », que les règles
  du site (`:where(.vitrine,.atelier)`) touchaient (couleur des listes déroulantes). Les règles du site visent
  désormais `body.atelier` (`commun.css`), même spécificité.

## Testé

- Navigateur, les 12 modules : chaque page ouvre la bonne ressource ; anciennes adresses `?ex=` et `#ancre`
  redirigées ; liens internes entre ressources et retour à l'accueil du module.
- `npm test` : 1 728 réussis, 4 ignorés. Tests mis à jour : `tests/reprise.spec.js` (une page par exercice, canonical, sitemap,
  table de redirection), `tests/familles.spec.js` (M5 et module à ancres : cartes vers les nouvelles pages,
  ancienne adresse redirigée), `tests/autonomes.spec.js` et `tests/mobile.spec.js` (une ressource de module est
  comparée au fichier du module ouvert sur elle, `autonomes()` dans `tests/outils.js`). Relevé des styles : animations
  et transitions menées à leur fin des deux côtés (une apparition progressive donnait une opacité variable).

## À faire par Sébastien

- Après la mise en ligne : renvoyer le sitemap dans la Search Console (≈ 90 adresses de plus).

## Écarts

- La règle « contenus repris : corps non modifié » est respectée ; l'en-tête de la copie reçoit le titre et la
  description de la ressource, et les images intégrées sont sorties en fichiers (comme pour les annales).
- Redirection côté navigateur (GitHub Pages ne sait pas rediriger selon `?ex=`) ; Google la suit.
