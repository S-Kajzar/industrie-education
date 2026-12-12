# Illustrations d'Énergétique (12/12/2026)

Demande de Sébastien : remplacer les scans des cartes Énergétique, jugés bas de gamme, par des photos de sa banque
« banque image IE » (22 photos), et ranger ces photos avec la banque existante pour un usage futur.

## Fait

- **Banque** : 20 photos ajoutées à `medias/illustrations/` (`bandeau-<sujet>-<id>.jpg`, 2560 px, JPEG 85), comme
  la banque HERO. Toutes Pixabay ; auteur et page :

  | Fichier | Auteur Pixabay | Page |
  |---|---|---|
  | bandeau-caliper-4269863.jpg | paul_henri | https://pixabay.com/photos/caliper-4269863/ |
  | bandeau-car-4511117.jpg | dimitrisvetsikas1969 | https://pixabay.com/photos/car-4511117/ |
  | bandeau-central-station-1527780.jpg | pixel2013 | https://pixabay.com/photos/central-station-1527780/ |
  | bandeau-chain-2434934.jpg | funky-noodle | https://pixabay.com/photos/chain-2434934/ |
  | bandeau-clamp-3772153.jpg | cedzak123 | https://pixabay.com/photos/clamp-3772153/ |
  | bandeau-corks-640362.jpg | 783084 | https://pixabay.com/photos/corks-640362/ |
  | bandeau-crane-473712.jpg | blickpixel | https://pixabay.com/photos/crane-473712/ |
  | bandeau-digger-1867268.jpg | pexels | https://pixabay.com/photos/digger-1867268/ |
  | bandeau-elevators-1590608.jpg | 3093594 | https://pixabay.com/photos/elevators-1590608/ |
  | bandeau-gas-spring-3706958.jpg | gasfedershop | https://pixabay.com/photos/gas-spring-3706958/ |
  | bandeau-gas-springs-7655115.jpg | gasspringsshop | https://pixabay.com/photos/gas-springs-7655115/ |
  | bandeau-gondola-8055036.jpg | ignartonosbg | https://pixabay.com/photos/gondola-8055036/ |
  | bandeau-hook-7856669.jpg | wal_172619 | https://pixabay.com/photos/hook-7856669/ |
  | bandeau-loads-2495144.jpg | momentmal | https://pixabay.com/photos/loads-2495144/ |
  | bandeau-lost-places-3994109.jpg | 652234 | https://pixabay.com/photos/lost-places-3994109/ |
  | bandeau-mathematics-6784616.jpg | geralt | https://pixabay.com/photos/mathematics-6784616/ |
  | bandeau-mountain-bike-1679955.jpg | markusspiske | https://pixabay.com/photos/mountain-bike-1679955/ |
  | bandeau-school-6096819.jpg | kerut | https://pixabay.com/photos/school-6096819/ |
  | bandeau-snow-3159384.jpg | nervosa22 | https://pixabay.com/photos/snow-3159384/ |
  | bandeau-stairs-2090389.jpg | 652234 | https://pixabay.com/photos/stairs-2090389/ |

  Non utilisées pour l'instant : central-station (logo DB lisible), elevators, hook, loads, snow.
- **Cartes Énergétique** : les 16 cartes portent une photo recadrée en 16/9 (`medias/cartes/energetique-<id>.jpg`,
  licence `pixabay`) ; les 15 anciens scans `.webp` sont retirés (ils restent dans l'exercice et l'historique git).
  Le formulaire, sans image jusqu'ici, en reçoit une. Roues dentées reprend la photo d'engrenages déjà en banque.
- **Hors Énergétique** : tuile de la famille Frottement (train → étrier de frein de moto) ; carte Statique « Cric
  hydraulique » (sans image → tige de vérin hydraulique) ; carte RDM « Pont transbordeur » (sans image → vue
  d'artiste de la page d'accueil de l'étude sur l'ancien site RDM, `n2-transbordeur`, demandée par Sébastien le 12/12).
- **CLAUDE.md** : exception à la règle des cartes pour les photos Pixabay de la banque fournie par Sébastien.

## Testé

- Construction : voir la PR. Captures avant/après validées par Sébastien dans le fil du projet.

## À faire par Sébastien

- Relire les choix photo ↔ exercice ; retirer ce qui ne convient pas.

## Écarts et points ouverts

- Écartées de la banque : l'image générée par IA (`izhar-ahamed-ai-generated-9025826`, interdite par CLAUDE.md) et
  `Metro-marseille-frein.jpg` (source et licence inconnues, 384 px).
- « Freinage dans une pente » : voiture de rallye couverte de marques (Škoda, Pirelli, Bosch…), gardée sur accord
  explicite de Sébastien ; cadrage large pour les réduire.
- Marques masquées par recadrage : badge DAF du camion, marque de l'étrier du VTT.
- La photo de l'étrier de moto sert deux fois (tuile Frottement et carte « Frein à sabot »), dans deux disciplines.
- Pont transbordeur : la vue d'artiste avait été écartée en PR #35 (auteur inconnu). Reprise sur demande explicite de
  Sébastien, sous la licence `oeuvre-personnelle` comme les autres images de l'ancien site ; à requalifier
  (« autorisation écrite ») si le rendu n'est pas de lui.
- Rendements (moteur) et Éco-conception (éoliennes) : aucune photo de la banque ne correspond, tuiles inchangées.
