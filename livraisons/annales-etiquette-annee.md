# Lot « annales-etiquette-annee » (14/12/2026)

Demande de Sébastien : sur toutes les cartes d'annales, une étiquette avec l'année de session, en premier à gauche
(comme sur les cartes « en préparation »), les quatre étiquettes (année, Annale, spécialité, thème) sur une ligne
dans la largeur d'une carte, téléphone compris.

## Fait
- `gabarits/_composants.html` : étiquette `badge badge-annee` = `session` de l'annale, avant le type. Absente si
  l'origine n'est pas affichée (session 0), comme le filtre par session.
- `statique/commun.css` : étiquettes des cartes resserrées (11 px, marges 6 px, écart 4 px) ; jeton `--carte-min`
  (272 px) : largeur minimale d'une carte dans les grilles (`.cartes`, rangées, carrousel) et dans les rangées
  défilantes (`.piste`, flèches recalées). Sur téléphone, environ 1,2 carte visible au lieu de 1,6.

## Testé
- Balayage Playwright de 320 à 1920 px (pas de 40 px) sur l'accueil, /annales/, pages filière et session,
  catalogue et pages de thème : toutes les cartes d'annales gardent leurs étiquettes sur une ligne (marge mini 9 px).
- Suite complète `npm test` : 1176 réussis, 4 ignorés.

## Écarts
- Les étiquettes de toutes les cartes (contenus compris) passent de 12 à 11 px, pour rester homogènes.
