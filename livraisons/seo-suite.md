# Lot « SEO, suite » (12/12/2026)

Seconde partie de l'audit SEO du 11/12/2026, validée par Sébastien le 12/12.

## Fait

- **Poids des annales** : à la publication, chaque `<img>` intégrée en base64 de 4 Ko au moins (hors `<script>`) est
  écrite à côté de la page (`annales/<id>/i/<empreinte>.<ext>`) et sa source devient ce fichier ; `loading="lazy"`
  à partir de la troisième image. Pages d'annales : 1 à 2,8 Mo → 0,2 à 0,5 Mo de HTML ; images mises en cache et
  indexables. Le fichier déposé (`medias/depots/`) n'est pas modifié ; les corrections encodées (dans `<script>`) non
  plus. Fonction `externaliser_images` (outils/construire.py).
- **IndexNow** : clé publique dans `site.json` → `indexnow` (champ caché du back-office), fichier `<clé>.txt` et
  `indexnow.json` (empreinte de chaque page du sitemap) écrits quand le site est indexable. Nouveau job « Signaler
  aux moteurs (IndexNow) » après la mise en ligne : `outils/indexnow.py` envoie à api.indexnow.org les seules pages
  créées ou modifiées. Jamais bloquant. Requête faite par l'Action, jamais par un visiteur.

## Testé

- `npm test` vert après adaptation : les contrôles « fichier publié = original + enveloppe » (autonomes.spec.js,
  annale.spec.js) appliquent la même transformation à l'original (`commeExternalise`, tests/outils.js). Nouveaux
  tests : annales sans image intégrée lourde et images servies (publication) ; fichiers IndexNow (construction).
- `npm run test:critere` vert.

## Écarts

- La règle « le corps d'un fichier autonome n'est pas modifié » est assouplie pour les annales : seule la source des
  images change (mêmes pixels, mêmes styles calculés, vérifié par « aucun style écrasé »). À valider par Sébastien.
- Anciens sites s-kajzar.github.io : non traités ici (33 dépôts). Le Google Site du porteur pointe vers 29 d'entre
  eux : le remplacement de ces liens par les pages d'industrie.education rapporte plus, pour moins de travail.
