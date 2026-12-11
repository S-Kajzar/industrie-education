# Umami Cloud en plus de GoatCounter (11/12/2026)

## Fait
- PR #36 : `site.json` → `goatcounter` = `industrieeducation`, `umami` = ID du site ; `_/mesure.js` envoie aussi chaque
  page vue et chaque événement à Umami, sans le script d'Umami, sans cookie, chemins sans paramètres ; champ du
  back-office ; mentions légales, guide § 7, `CLAUDE.md`.
- Correctif : Umami ne comptait rien. L'adresse d'envoi d'Umami Cloud est `https://gateway.umami.is/api/send` (et non
  `cloud.umami.is/api/send`), avec les en-têtes `x-umami-website-id` et `x-umami-hostname`, comme le script officiel.

## Testé
- Suites `construction`, `mesure`, `goatcounter`, `requetes` en local.

## À faire par Sébastien
- Après publication, ouvrir le site en ligne et vérifier la visite dans Umami (une minute environ).

## Écarts
- Aucun.
